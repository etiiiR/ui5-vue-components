<script setup lang="ts">
import type { ODataAnalyticalChartConfig } from '@ui5-vue/odata/analyticalSeries'
import type { ODataContext } from '@ui5-vue/odata/model'
import type { ODataV4Model } from '@ui5-vue/odata/v4'
import type { Ui5FioriAnalyticalViewMode, Ui5FioriAnalyticalViewSwitcherScope, Ui5FioriListReportProps, Ui5FioriV2AnalyticalChartConfig } from './ui5FioriFloorplans'
import type { ODataTableVariantCollection } from './ui5ODataTableVariants'
import { useODataControlMetadata } from '@ui5-vue/odata/controlMetadata'
import { ODataV2Model } from '@ui5-vue/odata/v2'
import { computed, ref, shallowRef, watch } from 'vue'
import Ui5FioriAnalyticalChart from './internal/Ui5FioriAnalyticalChart.vue'
import { resolveUi5FioriV2Chart } from './internal/ui5FioriV2Analytical'
import { useUi5FioriFloorplanMessages } from './ui5FioriFloorplanMessages'
import { resolveAnalyticalViewMode } from './ui5FioriFloorplans'
import Ui5FioriListReport from './Ui5FioriListReport.vue'
import Ui5MessageStrip from './Ui5MessageStrip.vue'
import Ui5SegmentedButton from './Ui5SegmentedButton.vue'
import Ui5Text from './Ui5Text.vue'

const props = withDefaults(defineProps<Omit<Ui5FioriListReportProps, 'model' | 'showResults'> & {
  model: ODataV2Model | ODataV4Model
  chart?: ODataAnalyticalChartConfig | Ui5FioriV2AnalyticalChartConfig | false
  showViewSwitcher?: boolean
}>(), { chart: undefined, showViewSwitcher: true, showFilters: true, adaptFilters: true, draftEditingStatus: true, basicSearch: undefined, useAnnotatedFilters: true, variantManagement: undefined })
const emit = defineEmits<{ open: [context: ODataContext], error: [error: unknown] }>()
const variants = defineModel<ODataTableVariantCollection>('variants')
const viewMode = defineModel<Ui5FioriAnalyticalViewMode>('viewMode', { default: 'hybrid' })
const isV2 = computed(() => props.model instanceof ODataV2Model)
const { analyticalChart, analyticalChartError, loading: chartMetadataLoading } = useODataControlMetadata(() => !isV2.value && props.chart === undefined
  ? { ...props.metadata, properties: [], discoverActions: false }
  : undefined)
const v2Chart = shallowRef<Awaited<ReturnType<typeof resolveUi5FioriV2Chart>>>()
const v2ChartError = ref<string>()
const v2ChartLoading = ref(false)
watch(() => [props.model, { ...props.metadata }, props.chart, props.table?.path] as const, async ([model, metadata, chart, bindingPath], _, cleanup) => {
  let active = true
  cleanup(() => {
    active = false
  })
  v2Chart.value = undefined
  v2ChartError.value = undefined
  v2ChartLoading.value = model instanceof ODataV2Model && chart !== false
  if (!(model instanceof ODataV2Model) || chart === false)
    return
  try {
    if (chart && !chart.measure)
      throw new Error('An OData V2 chart requires a measure declared by the analytical service.')
    const result = await resolveUi5FioriV2Chart(model, metadata, chart?.measure ? { ...chart, measure: { path: chart.measure.path } } : undefined, bindingPath)
    if (active)
      v2Chart.value = result
  }
  catch (error) {
    if (active)
      v2ChartError.value = error instanceof Error ? error.message : String(error)
  }
  finally {
    if (active)
      v2ChartLoading.value = false
  }
}, { immediate: true })
const chartConfig = computed(() => isV2.value ? v2Chart.value?.config : props.chart === false ? undefined : props.chart ?? analyticalChart.value)
const chartError = computed(() => isV2.value ? v2ChartError.value : analyticalChartError.value)
const chartKey = ref(0)
watch(() => props.model, () => {
  chartKey.value++
})
const activeMode = computed(() => chartConfig.value ? viewMode.value : 'table')
const messages = useUi5FioriFloorplanMessages()
const viewOptions = computed(() => [
  { key: 'hybrid', text: messages.value.chartAndTable },
  { key: 'chart', text: messages.value.chart },
  { key: 'table', text: messages.value.table },
])
function selectView(mode: string) {
  viewMode.value = resolveAnalyticalViewMode(mode, viewMode.value)
}
const switcherScope = computed<Ui5FioriAnalyticalViewSwitcherScope>(() => ({ mode: activeMode.value, select: selectView }))
watch(chartError, (message) => {
  if (message)
    emit('error', new Error(message))
})
const report = computed(() => {
  const { chart, showViewSwitcher: _showViewSwitcher, viewMode: _viewMode, viewModeModifiers: _viewModeModifiers, variants: _variants, variantsModifiers: _variantsModifiers, ...page }
    = props as typeof props & Partial<Record<'viewMode' | 'viewModeModifiers' | 'variants' | 'variantsModifiers', unknown>>
  const waitingForChart = viewMode.value === 'chart' && (isV2.value ? v2ChartLoading.value : chartMetadataLoading.value)
  const supportsSearch = chartConfig.value && 'supportsSearch' in chartConfig.value && chartConfig.value.supportsSearch
  return { ...page, showResults: activeMode.value !== 'chart' && !waitingForChart, basicSearch: isV2.value || chart === false || supportsSearch ? page.basicSearch : false }
})
</script>

<template>
  <Ui5FioriListReport v-model:variants="variants" v-model:variant-view-mode="viewMode" v-bind="report" @open="emit('open', $event)" @error="emit('error', $event)">
    <template #beforeResults="scope">
      <slot v-if="chartConfig && showViewSwitcher" name="viewSwitcher" v-bind="switcherScope">
        <Ui5SegmentedButton class="sapUiSmallMarginBottom" :aria-label="messages.resultsView" :items="viewOptions" :selected-key="activeMode" @update:selected-key="selectView" />
      </slot>
      <Ui5MessageStrip v-if="chartError" :text="chartError" type="Error" show-icon />
      <Ui5Text
        v-if="activeMode === 'chart' && !scope.resultsReady && (!liveMode || scope.missingRequiredFilters.length)"
        :text="scope.missingRequiredFilters.length ? messages.enterRequiredFilters : messages.pressGo"
      />
      <Ui5FioriAnalyticalChart
        v-if="scope.resultsReady && chartConfig && activeMode !== 'table'"
        :key="chartKey"
        :model="model"
        :chart="chartConfig"
        :v2-chart="v2Chart"
        :table-parameters="table?.listParameters"
        :settings="scope.settings"
        :dimension-field="scope.availableFilterFields.find(field => field.path === chartConfig?.dimension)"
        :filters="scope.resultSearch?.filters"
        :search-text="scope.resultSearchText"
      >
        <template v-if="$slots.chart" #default="chartScope">
          <slot name="chart" v-bind="chartScope" />
        </template>
      </Ui5FioriAnalyticalChart>
      <slot name="beforeResults" v-bind="scope" />
    </template>
    <template v-for="name in Object.keys($slots).filter(name => name !== 'chart' && name !== 'beforeResults' && name !== 'viewSwitcher')" #[name]="scope">
      <slot :name="name" v-bind="scope ?? {}" />
    </template>
  </Ui5FioriListReport>
</template>
