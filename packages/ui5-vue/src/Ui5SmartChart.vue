<script setup lang="ts">
import type { Ui5MdcChartDelegate, Ui5MdcChartRow } from './ui5MdcChart'
import type { Ui5SmartChartBindingParams, Ui5SmartChartMetadata, Ui5SmartChartProps, Ui5SmartChartRebindEvent } from './ui5SmartChart'
import { serializeODataFilterInput } from '@ui5-vue/odata/model'
import { computed, nextTick, shallowRef, useTemplateRef, watch } from 'vue'
import Ui5MdcChart from './Ui5MdcChart.vue'
import Ui5MessageStrip from './Ui5MessageStrip.vue'
import { readUi5SmartChartMetadata, readUi5SmartChartRows } from './ui5SmartChart'

const props = withDefaults(defineProps<Ui5SmartChartProps>(), { pageSize: 100 })
const emit = defineEmits<{
  initialise: []
  beforeRebindChart: [event: Ui5SmartChartRebindEvent]
  dataReceived: [rows: readonly Ui5MdcChartRow[]]
  selectionChange: [event: { key: string, row: Ui5MdcChartRow, selected: boolean }]
  error: [error: unknown]
}>()
const dimensions = defineModel<readonly string[]>('dimensions')
const measures = defineModel<readonly string[]>('measures')
const selection = defineModel<string[]>('selectedKeys', { default: () => [] })
const chart = useTemplateRef<InstanceType<typeof Ui5MdcChart>>('chart')
const metadata = shallowRef<Ui5SmartChartMetadata>()
const metadataLoading = shallowRef(false)
const metadataError = shallowRef<unknown>()
const path = computed(() => props.entitySet ? `/${props.entitySet.replace(/^\/+|\/+$/g, '')}` : '')
const dimensionKeys = computed(() => dimensions.value ?? metadata.value?.dimensionKeys ?? [])
const measureKeys = computed(() => measures.value ?? metadata.value?.measureKeys ?? [])
const applied = shallowRef<{ delegate: Ui5MdcChartDelegate, dimensions: readonly string[], measures: readonly string[] }>()
let hasBound = false

watch([() => props.model, path, () => props.chartQualifier], async ([model, path, qualifier], _, cleanup) => {
  const controller = new AbortController()
  cleanup(() => controller.abort())
  metadata.value = undefined
  metadataError.value = undefined
  metadataLoading.value = Boolean(model && path)
  applied.value = undefined
  if (!model || !path)
    return
  try {
    const next = await readUi5SmartChartMetadata(model, path, qualifier)
    if (!controller.signal.aborted) {
      metadata.value = next
      emit('initialise')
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
      metadataLoading.value = false
  }
}, { immediate: true })

function rebindChart() {
  const source = metadata.value
  if (!source)
    return false
  const model = props.model
  const bar = props.smartFilterBar
  const search = bar?.getBasicSearchValue?.().trim()
  const bindingParams: Ui5SmartChartBindingParams = {
    path: props.chartBindingPath || bar?.getParameterBindingPath?.() || path.value,
    filters: [...bar?.getFilters() ?? [], ...props.filters ?? []],
    sorter: [],
    parameters: { countMode: 'Inline', ...props.listParameters },
  }
  if (search)
    bindingParams.parameters.custom = { ...bindingParams.parameters.custom, search }
  emit('beforeRebindChart', {
    bindingParams,
    preventDefault: () => {
      bindingParams.preventChartBind = true
    },
  })
  if (bindingParams.preventChartBind)
    return false

  const delegate: Ui5MdcChartDelegate = {
    fetchProperties: () => source.properties,
    fetchData({ dimensions, measures, signal }) {
      const parameters = bindingParams.parameters
      const base = parameters.$filter ?? parameters.filter
      const filter = serializeODataFilterInput(bindingParams.filters, '2.0')
      const order = bindingParams.sorter.map(({ path, descending }) => {
        if (!/^[a-z_]\w*(?:\/[a-z_]\w*)*$/i.test(path))
          throw new TypeError('Invalid SmartChart sort property.')
        return `${path}${descending ? ' desc' : ' asc'}`
      }).join(',')
      const query = {
        ...bindingParams,
        parameters: {
          ...parameters,
          $filter: base && filter ? `(${base}) and (${filter})` : base || filter || undefined,
          $orderby: order || parameters.$orderby || parameters.orderby,
        },
      }
      const pageSize = parameters.pageSize ?? props.pageSize
      if (!Number.isSafeInteger(pageSize) || pageSize < 1)
        throw new RangeError('SmartChart page size must be a positive integer.')
      return readUi5SmartChartRows(model, query, [...dimensions, ...measures], pageSize, signal)
    },
  }
  hasBound = true
  applied.value = { delegate, dimensions: [...dimensionKeys.value], measures: [...measureKeys.value] }
  return true
}

watch([metadata, () => props.enableAutoBinding, () => props.chartBindingPath, () => props.listParameters, () => props.pageSize, () => JSON.stringify([dimensionKeys.value, measureKeys.value, props.filters])], async ([source], _, cleanup) => {
  let cancelled = false
  cleanup(() => {
    cancelled = true
  })
  if (!source || (!hasBound && !props.enableAutoBinding))
    return
  await nextTick()
  if (!cancelled)
    rebindChart()
}, { immediate: true })
watch(() => props.smartFilterBar, (bar, _, cleanup) => {
  const detach = bar?.attachSearch?.(() => {
    rebindChart()
  })
  if (detach)
    cleanup(detach)
}, { immediate: true })

const title = computed(() => props.header ?? metadata.value?.title ?? props.entitySet)
const type = computed(() => props.chartType ?? metadata.value?.chartType ?? 'Bar')
defineExpose({
  rebindChart,
  getChart: () => chart.value ?? null,
  getChartType: () => type.value,
  getVisibleDimensions: () => [...dimensionKeys.value],
  setVisibleDimensions: (keys: readonly string[]) => { dimensions.value = [...keys] },
  getVisibleMeasures: () => [...measureKeys.value],
  setVisibleMeasures: (keys: readonly string[]) => { measures.value = [...keys] },
  getPropertyInfo: () => [...metadata.value?.properties ?? []],
})
</script>

<template>
  <div class="ui5-smart-chart" :aria-busy="metadataLoading || undefined">
    <slot name="toolbar" :dimensions="dimensionKeys" :measures="measureKeys" />
    <Ui5MessageStrip v-if="metadataError" type="Error" :text="metadataError instanceof Error ? metadataError.message : String(metadataError)" show-icon />
    <Ui5MdcChart
      v-else-if="applied"
      ref="chart"
      v-model:selected-keys="selection"
      :header="title"
      :delegate="applied.delegate"
      :dimension-keys="applied.dimensions"
      :measure-keys="applied.measures"
      :visualization="type"
      :no-data-text="noData"
      @data-load-complete="emit('dataReceived', $event)"
      @selection-change="emit('selectionChange', $event)"
      @error="emit('error', $event)"
    />
    <h2 v-else-if="title">
      {{ title }}
    </h2>
  </div>
</template>
