<script setup lang="ts">
import type { ODataAnalyticalChartConfig } from '@ui5-vue/odata/analyticalSeries'
import type { ODataContext } from '@ui5-vue/odata/model'
import type { ODataV4Model } from '@ui5-vue/odata/v4'
import type { Ui5FioriAnalyticalViewMode, Ui5FioriAnalyticalViewSwitcherScope, Ui5FioriListReportProps } from './ui5FioriFloorplans'
import type { ODataTableVariantCollection } from './ui5ODataTableVariants'
import { useODataControlMetadata } from '@ui5-vue/odata/controlMetadata'
import { computed, watch } from 'vue'
import Ui5FioriAnalyticalChart from './internal/Ui5FioriAnalyticalChart.vue'
import { useUi5FioriFloorplanMessages } from './ui5FioriFloorplanMessages'
import { resolveAnalyticalViewMode } from './ui5FioriFloorplans'
import Ui5FioriListReport from './Ui5FioriListReport.vue'
import Ui5MessageStrip from './Ui5MessageStrip.vue'
import Ui5SegmentedButton from './Ui5SegmentedButton.vue'
import Ui5Text from './Ui5Text.vue'

const props = withDefaults(defineProps<Omit<Ui5FioriListReportProps, 'model' | 'showResults'> & {
  model: ODataV4Model
  chart?: ODataAnalyticalChartConfig | false
  showViewSwitcher?: boolean
}>(), { chart: undefined, showViewSwitcher: true, showFilters: true, adaptFilters: true, draftEditingStatus: true, basicSearch: undefined, useAnnotatedFilters: true, variantManagement: undefined })
const emit = defineEmits<{ open: [context: ODataContext], error: [error: unknown] }>()
const variants = defineModel<ODataTableVariantCollection>('variants')
const viewMode = defineModel<Ui5FioriAnalyticalViewMode>('viewMode', { default: 'hybrid' })
const { analyticalChart, analyticalChartError, loading: chartMetadataLoading } = useODataControlMetadata(() => props.chart === undefined
  ? { ...props.metadata, properties: [], discoverActions: false }
  : undefined)
const chartConfig = computed(() => props.chart === false ? undefined : props.chart ?? analyticalChart.value)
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
watch(analyticalChartError, (message) => {
  if (message)
    emit('error', new Error(message))
})
const report = computed(() => {
  const { chart, showViewSwitcher: _showViewSwitcher, viewMode: _viewMode, viewModeModifiers: _viewModeModifiers, variants: _variants, variantsModifiers: _variantsModifiers, ...page }
    = props as typeof props & Partial<Record<'viewMode' | 'viewModeModifiers' | 'variants' | 'variantsModifiers', unknown>>
  const waitingForChart = viewMode.value === 'chart' && chartMetadataLoading.value
  return { ...page, showResults: activeMode.value !== 'chart' && !waitingForChart, basicSearch: chart === false || chartConfig.value?.supportsSearch ? page.basicSearch : false }
})
</script>

<template>
  <Ui5FioriListReport v-model:variants="variants" v-model:variant-view-mode="viewMode" v-bind="report" @open="emit('open', $event)" @error="emit('error', $event)">
    <template #beforeResults="scope">
      <slot v-if="chartConfig && showViewSwitcher" name="viewSwitcher" v-bind="switcherScope">
        <Ui5SegmentedButton class="sapUiSmallMarginBottom" :aria-label="messages.resultsView" :items="viewOptions" :selected-key="activeMode" @update:selected-key="selectView" />
      </slot>
      <Ui5MessageStrip v-if="analyticalChartError" :text="analyticalChartError" type="Error" show-icon />
      <Ui5Text
        v-if="activeMode === 'chart' && !scope.resultsReady && (!liveMode || scope.missingRequiredFilters.length)"
        :text="scope.missingRequiredFilters.length ? messages.enterRequiredFilters : messages.pressGo"
      />
      <Ui5FioriAnalyticalChart
        v-if="scope.resultsReady && chartConfig && activeMode !== 'table'"
        :model="model"
        :chart="chartConfig"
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
