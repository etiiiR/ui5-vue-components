<script setup lang="ts">
import type { ODataAnalyticalChartConfig } from '@ui5-vue/odata/analyticalSeries'
import type { ODataControlDescriptor } from '@ui5-vue/odata/controlMetadata'
import type { ODataFilterDescriptor, ODataListParameters } from '@ui5-vue/odata/model'
import type { ODataV4Model } from '@ui5-vue/odata/v4'
import type { Ui5FioriV2AnalyticalChartConfig } from '../ui5FioriFloorplans'
import type { useODataTableSettings } from '../useODataTableSettings'
import type { resolveUi5FioriV2Chart } from './ui5FioriV2Analytical'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { useODataAnalyticalSeries } from '@ui5-vue/odata/analyticalSeries'
import { filterConditionOptions, getFilterFieldConditions, validateFilterConditions } from '@ui5-vue/odata/filterConditions'
import { ODataV2Model } from '@ui5-vue/odata/v2'
import { computed } from 'vue'
import Ui5Button from '../Ui5Button.vue'
import { ui5FioriAnalyticalChartLocaleMessages, ui5FioriAnalyticalChartMessages } from '../ui5FioriAnalyticalChartMessages'
import Ui5MessageStrip from '../Ui5MessageStrip.vue'
import Ui5Panel from '../Ui5Panel.vue'
import Ui5Text from '../Ui5Text.vue'
import { useUi5FioriV2Series } from './ui5FioriV2Analytical'

const props = defineProps<{
  model: ODataV2Model | ODataV4Model
  chart: ODataAnalyticalChartConfig | Ui5FioriV2AnalyticalChartConfig
  v2Chart?: Awaited<ReturnType<typeof resolveUi5FioriV2Chart>>
  tableParameters?: ODataListParameters
  dimensionField?: ODataControlDescriptor
  settings: ReturnType<typeof useODataTableSettings>
  filters?: readonly ODataFilterDescriptor[]
  searchText?: string
}>()
const messages = useUi5Messages(ui5FioriAnalyticalChartMessages, ui5FioriAnalyticalChartLocaleMessages)
const filters = computed(() => props.filters ?? props.settings.filters.value)
const series = props.model instanceof ODataV2Model
  ? useUi5FioriV2Series(props.model, () => props.v2Chart, () => filters.value, () => props.tableParameters, () => props.searchText)
  : useODataAnalyticalSeries(props.model, () => ({ ...props.chart as ODataAnalyticalChartConfig, filters: filters.value, searchText: props.searchText }))
const { loading, error } = series
const points = computed<readonly { category: unknown, value: number, unit?: string }[]>(() => series.points.value)
const maximum = computed(() => Math.max(1, ...points.value.map(point => Math.abs(point.value))))
const canSelect = computed(() => !!props.dimensionField && filterConditionOptions(props.dimensionField).operators.includes('EQ'))
const selected = computed(() => {
  if (!props.dimensionField)
    return ''
  const criteria = getFilterFieldConditions(props.dimensionField, props.settings.filterValues.value, props.settings.filterConditions.value)
  return criteria.length === 1 && criteria[0]?.operator === 'EQ' && !criteria[0].exclude ? criteria[0].value : ''
})

function select(category: unknown) {
  const field = props.dimensionField
  if (!field || !canSelect.value || category == null)
    return
  const key = String(category ?? '')
  const criteria = key === selected.value ? [] : [{ operator: 'EQ' as const, value: key }]
  if (validateFilterConditions(field, criteria))
    return
  const values = { ...props.settings.filterValues.value }
  const conditions = { ...props.settings.filterConditions.value }
  delete values[field.path]
  conditions[field.path] = criteria
  props.settings.setFilters(values, conditions)
}
</script>

<template>
  <slot :points="points" :loading="loading" :error="error" :selected="selected" :select="select" :chart="chart">
    <Ui5Panel :header-text="chart.title" :busy="loading" class="sapUiSmallMarginBottom">
      <Ui5MessageStrip v-if="error" :text="String(error)" type="Error" show-icon />
      <Ui5Text v-else-if="!points.length && !loading" :text="messages.noData" />
      <ul v-else class="ui5-fiori-chart" :aria-label="chart.title">
        <li v-for="point in points" :key="JSON.stringify([point.category, point.unit])" class="ui5-fiori-chart__row">
          <Ui5Button
            v-if="point.category != null && canSelect"
            :text="String(point.category)"
            :type="selected === String(point.category) ? 'Emphasized' : 'Transparent'"
            @press="select(point.category)"
          />
          <Ui5Text v-else :text="String(point.category ?? messages.unassigned)" />
          <div class="ui5-fiori-chart__track" aria-hidden="true">
            <span class="ui5-fiori-chart__bar" :style="{ inlineSize: `${Math.abs(point.value) / maximum * 100}%` }" />
          </div>
          <Ui5Text :text="point.unit ? `${point.value} ${point.unit}` : String(point.value)" />
        </li>
      </ul>
    </Ui5Panel>
  </slot>
</template>

<style scoped>
.ui5-fiori-chart {
  list-style: none;
  margin: 0;
  padding: 0;
}
.ui5-fiori-chart__row {
  display: grid;
  grid-template-columns: minmax(6rem, 1fr) 3fr minmax(3rem, max-content);
  align-items: center;
  gap: 1rem;
}
.ui5-fiori-chart__track {
  height: 0.75rem;
  background: var(--sapNeutralBackground);
}
.ui5-fiori-chart__bar {
  display: block;
  height: 100%;
  background: var(--sapChart_OrderedColor_1, var(--sapHighlightColor));
}
</style>
