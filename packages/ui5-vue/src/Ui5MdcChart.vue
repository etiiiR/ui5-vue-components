<script setup lang="ts">
import type { ODataFilterDescriptor } from '@ui5-vue/odata/model'
import type { Ui5MdcChartDelegate, Ui5MdcChartProperty, Ui5MdcChartRow, Ui5MdcChartVisualization } from './ui5MdcChart'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { computed, shallowRef, useId, watch } from 'vue'
import { ui5FioriAnalyticalChartLocaleMessages, ui5FioriAnalyticalChartMessages } from './ui5FioriAnalyticalChartMessages'
import Ui5InteractiveDonutChart from './Ui5InteractiveDonutChart.vue'
import Ui5LineMicroChart from './Ui5LineMicroChart.vue'
import Ui5MessageStrip from './Ui5MessageStrip.vue'

const props = defineProps<{
  header: string
  delegate: Ui5MdcChartDelegate
  dimensionKeys?: readonly string[]
  measureKeys?: readonly string[]
  filters?: readonly ODataFilterDescriptor[]
  searchText?: string
  noDataText?: string
  ariaLabelledBy?: readonly string[]
  visualization?: Ui5MdcChartVisualization
}>()
const emit = defineEmits<{
  dataLoadComplete: [rows: readonly Ui5MdcChartRow[]]
  selectionChange: [event: { key: string, row: Ui5MdcChartRow, selected: boolean }]
  error: [error: unknown]
}>()
const selection = defineModel<string[]>('selectedKeys', { default: () => [] })
const titleId = useId()
const messages = useUi5Messages(ui5FioriAnalyticalChartMessages, ui5FioriAnalyticalChartLocaleMessages)
const properties = shallowRef<readonly Ui5MdcChartProperty[]>([])
const rows = shallowRef<readonly Ui5MdcChartRow[]>([])
const metadataPending = shallowRef(true)
const dataPending = shallowRef(false)
const metadataError = shallowRef<unknown>()
const dataError = shallowRef<unknown>()
const reload = shallowRef(0)

watch(() => props.delegate, async (delegate, _, cleanup) => {
  const controller = new AbortController()
  cleanup(() => controller.abort())
  properties.value = []
  metadataError.value = undefined
  metadataPending.value = true
  try {
    const discovered = await delegate.fetchProperties(controller.signal)
    if (!controller.signal.aborted) {
      if (new Set(discovered.map(property => property.key)).size !== discovered.length)
        throw new TypeError('The chart delegate returned duplicate property keys.')
      properties.value = discovered
    }
  }
  catch (error) {
    if (!controller.signal.aborted) {
      metadataError.value = error
      emit('error', error)
    }
  }
  finally {
    if (!controller.signal.aborted)
      metadataPending.value = false
  }
}, { immediate: true, flush: 'sync' })

const dimensionProperties = computed(() => properties.value.filter(property => property.kind === 'dimension'))
const measureProperties = computed(() => properties.value.filter(property => property.kind === 'measure'))
function selectProperties<T extends Ui5MdcChartProperty>(properties: readonly T[], keys?: readonly string[]) {
  return keys
    ? [...new Set(keys)].flatMap((key) => {
        const property = properties.find(item => item.key === key)
        return property ? [property] : []
      })
    : properties.slice(0, 1)
}
const dimensions = computed(() => selectProperties(dimensionProperties.value, props.dimensionKeys))
const measures = computed(() => selectProperties(measureProperties.value, props.measureKeys))
const fields = computed(() => [...dimensions.value, ...measures.value])
const pending = computed(() => metadataPending.value || dataPending.value)
const isCircular = computed(() => props.visualization === 'Donut' || props.visualization === 'Pie')
const error = computed(() => metadataError.value ?? dataError.value)

watch(() => [props.delegate, dimensions.value, measures.value, props.filters, props.searchText, reload.value] as const, async ([delegate, dimensions, measures, filters, searchText], _, cleanup) => {
  const controller = new AbortController()
  cleanup(() => controller.abort())
  rows.value = []
  dataError.value = undefined
  dataPending.value = false
  if (!dimensions.length || !measures.length)
    return
  dataPending.value = true
  try {
    const result = await delegate.fetchData({ dimensions, measures, filters, searchText, signal: controller.signal })
    if (!controller.signal.aborted) {
      rows.value = result
      emit('dataLoadComplete', result)
    }
  }
  catch (error) {
    if (!controller.signal.aborted) {
      dataError.value = error
      emit('error', error)
    }
  }
  finally {
    if (!controller.signal.aborted)
      dataPending.value = false
  }
}, { immediate: true })

function numeric(value: unknown) {
  return value !== null && (typeof value === 'number' || typeof value === 'string') && value !== '' && Number.isFinite(Number(value)) ? Number(value) : 0
}
const bounds = computed(() => {
  let low = 0
  let high = 0
  for (const row of rows.value) {
    for (const measure of measures.value) {
      const value = numeric(row[measure.key])
      low = Math.min(low, value)
      high = Math.max(high, value)
    }
  }
  return { low, span: high - low || 1 }
})
function barStyle(row: Ui5MdcChartRow, measure: string, index: number) {
  const value = numeric(row[measure])
  const { low, span } = bounds.value
  const start = `${(Math.min(0, value) - low) / span * 100}%`
  const size = `${Math.abs(value) / span * 100}%`
  const backgroundColor = `var(--sapChart_OrderedColor_${index % 11 + 1}, #0064d9)`
  return props.visualization === 'Column'
    ? { insetBlockEnd: start, blockSize: size, backgroundColor }
    : { insetInlineStart: start, inlineSize: size, backgroundColor }
}
function keyFor(row: Ui5MdcChartRow) {
  const units = new Set(measures.value.flatMap(measure => measure.unitPath ? [measure.unitPath] : []))
  return JSON.stringify([...dimensions.value.map(({ key }) => row[key]), ...[...units].map(path => row[path])])
}
function categoryFor(row: Ui5MdcChartRow) {
  return dimensions.value.map(({ key }) => row[key] ?? messages.value.unassigned).join(' / ')
}
function measureText(row: Ui5MdcChartRow, field: Ui5MdcChartProperty) {
  const value = row[field.key]
  const unit = field.unitPath && row[field.unitPath]
  return value == null ? '—' : unit ? `${value} ${unit}` : value
}
const lineSeries = computed(() => measures.value.map((measure, index) => ({
  points: rows.value.map((row, x) => ({ x, y: row[measure.key] == null ? null : numeric(row[measure.key]) })),
  color: `var(--sapChart_OrderedColor_${index % 11 + 1}, #0064d9)`,
})))
function donutSegments(measure: Ui5MdcChartProperty) {
  return rows.value.map(row => ({ key: keyFor(row), label: categoryFor(row), value: row[measure.key] == null ? null : numeric(row[measure.key]), displayedValue: String(measureText(row, measure)) }))
}
function selectKey(key: string) {
  const row = rows.value.find(row => keyFor(row) === key)
  if (row)
    select(row)
}
function select(row: Ui5MdcChartRow) {
  const key = keyFor(row)
  const selected = !selection.value.includes(key)
  selection.value = selected ? [...selection.value, key] : selection.value.filter(value => value !== key)
  emit('selectionChange', { key, row, selected })
}

defineExpose({
  refresh: () => { reload.value++ },
  getPropertyInfo: () => [...properties.value],
  getRows: () => [...rows.value],
})
</script>

<template>
  <section class="mdc-chart" :data-visualization="visualization ?? 'Bar'" :aria-labelledby="ariaLabelledBy?.join(' ') || titleId" :aria-busy="pending">
    <h2 :id="titleId">
      {{ header }}
    </h2>
    <Ui5MessageStrip v-if="error" type="Error" :text="error instanceof Error ? error.message : String(error)" show-icon />
    <p v-else-if="!pending && !rows.length" role="status">
      {{ noDataText ?? messages.noData }}
    </p>
    <template v-else-if="rows.length">
      <slot name="plot" :rows="rows" :measures="measures" :dimensions="dimensions" :selection="selection" :select="select" :key-for="keyFor" :category-for="categoryFor">
        <div v-if="isCircular" class="mdc-chart__donuts">
          <Ui5InteractiveDonutChart
            v-for="measure in measures" :key="measure.key" :aria-label="measure.label" :segments="donutSegments(measure)"
            :displayed-segments="rows.length" :selected-keys="selection" :filled="visualization === 'Pie'" @selection-changed="selectKey($event.key)"
          />
        </div>
        <Ui5LineMicroChart
          v-if="visualization === 'Line'" :aria-label="header" :lines="lineSeries"
          :left-bottom-label="rows[0] && categoryFor(rows[0])" :right-bottom-label="rows.at(-1) && categoryFor(rows.at(-1)!)"
          :show-threshold-line="false" is-responsive
        />
        <ul v-if="!isCircular" class="mdc-chart__groups" :class="{ 'mdc-chart__groups--column': visualization === 'Column', 'mdc-chart__groups--line': visualization === 'Line' }">
          <li v-for="row in rows" :key="keyFor(row)" class="mdc-chart__group">
            <button type="button" class="mdc-chart__label" :aria-pressed="selection.includes(keyFor(row))" @click="select(row)">
              {{ categoryFor(row) }}
            </button>
            <div v-if="visualization !== 'Line'" class="mdc-chart__measures" aria-hidden="true">
              <div v-for="(measure, index) in measures" :key="measure.key" class="mdc-chart__measure">
                <span>{{ measure.label }}</span>
                <span class="mdc-chart__track">
                  <span class="mdc-chart__bar" :style="barStyle(row, measure.key, index)" />
                </span>
                <span>{{ measureText(row, measure) }}</span>
              </div>
            </div>
          </li>
        </ul>
        <details>
          <summary>Chart data</summary>
          <table class="mdc-chart__data">
            <caption>{{ header }}</caption>
            <thead>
              <tr>
                <th v-for="field in fields" :key="field.key" scope="col">
                  {{ field.label }}
                </th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="row in rows" :key="keyFor(row)">
                <td v-for="field in fields" :key="field.key">
                  {{ measureText(row, field) }}
                </td>
              </tr>
            </tbody>
          </table>
        </details>
      </slot>
    </template>
  </section>
</template>

<style scoped>
.mdc-chart__groups {
  list-style: none;
  padding: 0;
  margin-block: 0 1rem;
}
.mdc-chart__group {
  display: grid;
  grid-template-columns: minmax(6rem, 1fr) 4fr;
  gap: 1rem;
  align-items: center;
  margin-block: 0.5rem;
}
.mdc-chart__label {
  font: inherit;
  border: 1px solid transparent;
  background: transparent;
  color: var(--sapLinkColor, #0056a3);
  padding: 0.375rem;
  text-align: start;
}
.mdc-chart__label[aria-pressed='true'] {
  background: var(--sapList_SelectionBackgroundColor);
  border-color: var(--sapContent_FocusColor);
}
.mdc-chart__measure {
  display: grid;
  grid-template-columns: minmax(4rem, 1fr) 4fr minmax(3rem, max-content);
  gap: 0.5rem;
  align-items: center;
  min-height: 1.5rem;
}
.mdc-chart__track {
  position: relative;
  block-size: 0.5rem;
  background: var(--sapNeutralBackground);
}
.mdc-chart__bar {
  position: absolute;
  display: block;
  block-size: 100%;
  background: var(--sapChart_OrderedColor_1, #0064d9);
}
.mdc-chart__groups--column,
.mdc-chart__groups--line,
.mdc-chart__donuts {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}
.mdc-chart__groups--column .mdc-chart__group {
  display: flex;
  flex-direction: column-reverse;
  align-items: stretch;
  gap: 0.25rem;
}
.mdc-chart__groups--column .mdc-chart__measures {
  display: flex;
  gap: 0.25rem;
}
.mdc-chart__groups--column .mdc-chart__measure {
  grid-template-columns: minmax(2rem, auto);
  justify-items: center;
}
.mdc-chart__groups--column .mdc-chart__track {
  block-size: 6rem;
  inline-size: 1rem;
}
.mdc-chart__groups--column .mdc-chart__bar {
  inline-size: 100%;
}
.mdc-chart__groups--line .mdc-chart__group {
  display: block;
}
.mdc-chart__data {
  border-collapse: collapse;
  margin-block-start: 0.5rem;
}
.mdc-chart__data th,
.mdc-chart__data td {
  border: 1px solid var(--sapList_BorderColor, #89919a);
  padding: 0.375rem 0.75rem;
  text-align: start;
}
</style>
