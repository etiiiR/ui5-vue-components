<script setup lang="ts">
import type { Ui5MdcChartDelegate, Ui5MdcChartProperty, Ui5MdcChartRow, Ui5MdcChartVisualization } from './ui5MdcChart'
import type { Ui5VizDataset, Ui5VizFeed, Ui5VizField, Ui5VizFrameProps, Ui5VizProperties, Ui5VizType } from './ui5VizFrame'
import { computed, shallowRef, watch } from 'vue'
import Ui5VizColumns from './internal/Ui5VizColumns.vue'
import Ui5MdcChart from './Ui5MdcChart.vue'

const props = withDefaults(defineProps<Ui5VizFrameProps>(), { vizType: 'column', legendVisible: true })
const emit = defineEmits<{
  renderComplete: []
  selectData: [event: { data: Ui5MdcChartRow[] }]
  deselectData: [event: { data: Ui5MdcChartRow[] }]
}>()

const dataset = shallowRef(props.dataset)
const feeds = shallowRef<readonly Ui5VizFeed[]>(props.feeds ?? [])
const properties = shallowRef(props.vizProperties)
const vizType = shallowRef(props.vizType)
const legendVisible = shallowRef(props.legendVisible)
const selectedKeys = shallowRef<string[]>([])
watch(() => props.dataset, value => dataset.value = value)
watch(() => props.feeds, value => feeds.value = value ?? [])
watch(() => props.vizProperties, value => properties.value = value)
watch(() => props.vizType, value => vizType.value = value)
watch(() => props.legendVisible, value => legendVisible.value = value)

const visualizations: Record<Ui5VizType, Ui5MdcChartVisualization> = { bar: 'Bar', column: 'Column', line: 'Line', donut: 'Donut', pie: 'Pie' }
const dimensions = computed(() => feedFields(dataset.value?.dimensions, 'Dimension'))
const measures = computed(() => feedFields(dataset.value?.measures, 'Measure'))
const title = computed(() => properties.value?.title?.text ?? 'Chart')
const palette = computed(() => Object.fromEntries((properties.value?.plotArea?.colorPalette ?? []).slice(0, 11).map((color, index) => [`--sapChart_OrderedColor_${index + 1}`, color])))

function feedFields(fields: readonly Ui5VizField[] | undefined, type: Ui5VizFeed['type']) {
  if (!fields)
    return []
  const requested = new Set(feeds.value.filter(feed => feed.type === type).flatMap(feed => feed.values))
  return requested.size ? [...requested].flatMap(name => fields.find(field => field.name === name) ?? []) : [...fields]
}

function resolveValue(field: Ui5VizField, row: Readonly<Record<string, unknown>>) {
  const accessor = field.value
  const value = typeof accessor === 'function'
    ? accessor(row)
    : accessor.replace(/^\{([^}]+)\}$/, '$1').split('/').reduce<unknown>((source, path) => source && typeof source === 'object' ? (source as Record<string, unknown>)[path] : undefined, row)
  return typeof value === 'number' || typeof value === 'string' || typeof value === 'boolean' ? value : null
}

const delegate = computed<Ui5MdcChartDelegate>(() => {
  const dimensionsSnapshot = dimensions.value
  const measuresSnapshot = measures.value
  const rows = dataset.value?.data ?? []
  const fields = [...dimensionsSnapshot, ...measuresSnapshot]
  const chartRows = rows.map(row => Object.fromEntries(fields.map(field => [field.name, resolveValue(field, row)])))
  const chartProperties: Ui5MdcChartProperty[] = [
    ...dimensionsSnapshot.map(field => ({ key: field.name, label: field.name, path: field.name, kind: 'dimension' as const })),
    ...measuresSnapshot.map(field => ({ key: field.name, label: field.name, path: field.name, kind: 'measure' as const })),
  ]
  return {
    fetchProperties: () => chartProperties,
    fetchData: () => chartRows,
  }
})

function onSelect({ key, row, selected }: { key: string, row: Ui5MdcChartRow, selected: boolean }) {
  const mode = properties.value?.interaction?.selectability?.mode
  if (mode === 'none') {
    selectedKeys.value = []
    return
  }
  if (selected) {
    if (mode === 'single')
      selectedKeys.value = [key]
    emit('selectData', { data: [row] })
  }
  else {
    emit('deselectData', { data: [row] })
  }
}

const api = {
  getDataset: () => dataset.value,
  setDataset(value: Ui5VizDataset) {
    dataset.value = value
    selectedKeys.value = []
    return api
  },
  getFeeds: () => [...feeds.value],
  addFeed(value: Ui5VizFeed) {
    feeds.value = [...feeds.value, value]
    return api
  },
  removeAllFeeds() {
    const removed = [...feeds.value]
    feeds.value = []
    return removed
  },
  getVizType: () => vizType.value,
  setVizType(value: Ui5VizType) {
    vizType.value = value
    return api
  },
  getVizProperties: () => properties.value,
  setVizProperties(value: Ui5VizProperties) {
    properties.value = value
    return api
  },
  getLegendVisible: () => legendVisible.value,
  setLegendVisible(value: boolean) {
    legendVisible.value = value
    return api
  },
}
defineExpose(api)
</script>

<template>
  <div class="ui5-viz-frame" :class="{ 'ui5-viz-frame--no-title': properties?.title?.visible === false, 'ui5-viz-frame--column': vizType === 'column' }" :style="{ width, height, ...palette }">
    <Ui5MdcChart
      v-model:selected-keys="selectedKeys"
      :header="title"
      :delegate="delegate"
      :dimension-keys="dimensions.map(field => field.name)"
      :measure-keys="measures.map(field => field.name)"
      :visualization="visualizations[vizType]"
      :no-data-text="noDataText"
      @selection-change="onSelect"
      @data-load-complete="emit('renderComplete')"
    >
      <template v-if="vizType === 'column'" #plot="{ rows, measures: chartMeasures, dimensions: chartDimensions, selection, select, keyFor, categoryFor }">
        <Ui5VizColumns
          :title="properties?.title?.visible === false ? undefined : title"
          :category-title="chartDimensions.map(field => field.label).join(' / ')"
          :value-title="chartMeasures.map(field => field.label).join(' / ')"
          :series="chartMeasures.map(field => field.label)"
          :palette="properties?.plotArea?.colorPalette"
          :categories="rows.map(row => ({ key: keyFor(row), label: categoryFor(row), values: chartMeasures.map(field => Number(row[field.key] ?? 0)), selected: selection.includes(keyFor(row)) }))"
          :selection-enabled="properties?.interaction?.selectability?.mode !== 'none'"
          @select="index => rows[index] && select(rows[index])"
        />
      </template>
    </Ui5MdcChart>
    <ul v-if="legendVisible && properties?.legend?.visible !== false && measures.length" class="ui5-viz-frame__legend" aria-label="Chart legend">
      <li v-for="(measure, index) in measures" :key="measure.name">
        <span :style="{ backgroundColor: `var(--sapChart_OrderedColor_${index % 11 + 1}, #0064d9)` }" aria-hidden="true" />
        {{ measure.name }}
      </li>
    </ul>
  </div>
</template>

<style>
.ui5-viz-frame {
  overflow: auto;
}
.ui5-viz-frame--column {
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.ui5-viz-frame--column .mdc-chart {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.ui5-viz-frame--column:has(.ui5-viz-columns) .mdc-chart > h2 {
  position: absolute;
  clip-path: inset(50%);
}

.ui5-viz-frame--no-title .mdc-chart > h2 {
  display: none;
}
.ui5-viz-frame__legend {
  display: flex;
  flex-wrap: wrap;
  gap: 0.375rem 1rem;
  padding: 0;
  list-style: none;
}

.ui5-viz-frame__legend li {
  display: inline-flex;
  align-items: center;
  gap: 0.375rem;
}

.ui5-viz-frame__legend span {
  width: 0.75rem;
  height: 0.75rem;
  border-radius: 0.125rem;
}
</style>
