<script setup lang="ts">
import type { ODataListBinding, ODataListBindingEvent, ODataListParameters } from '@ui5-vue/odata/model'
import type { ODataTableVariantCollection } from './ui5ODataTableVariants'
import type { Ui5SmartTableBindingParams, Ui5SmartTableDataReceived, Ui5SmartTableProps, Ui5SmartTableRebindEvent } from './ui5SmartTable'
import type { ODataTableSettingsState } from './useODataTableSettings'
import { useODataControlMetadata } from '@ui5-vue/odata/controlMetadata'
import { serializeODataFilterInput } from '@ui5-vue/odata/model'
import { computed, nextTick, onScopeDispose, shallowRef, useTemplateRef, watch } from 'vue'
import Ui5MacroTable from './Ui5MacroTable.vue'
import Ui5MessageStrip from './Ui5MessageStrip.vue'
import Ui5ODataTableVariants from './Ui5ODataTableVariants.vue'
import { createUi5SmartTableLocalVariantStore } from './ui5SmartTable'
import { useODataTableSettings } from './useODataTableSettings'

const props = withDefaults(defineProps<Ui5SmartTableProps>(), {
  tableType: 'Table',
  pageSize: 20,
  showRowCount: true,
  useVariantManagement: true,
  enableExport: true,
})
const emit = defineEmits<{
  initialise: []
  beforeRebindTable: [event: Ui5SmartTableRebindEvent]
  dataRequested: [event: ODataListBindingEvent]
  dataReceived: [event: Ui5SmartTableDataReceived]
  afterVariantInitialise: []
  afterVariantApply: [event: { currentVariantId: string }]
  error: [error: unknown]
}>()
const currentVariantId = defineModel<string>('currentVariantId')
const table = useTemplateRef<InstanceType<typeof Ui5MacroTable>>('table')
const metadataRequest = computed(() => props.model && props.entitySet
  ? {
      version: 2 as const,
      model: props.model,
      path: `/${props.entitySet.replace(/^\/+|\/+$/g, '')}`,
      discoverActions: false,
    }
  : undefined)
const lines = useODataControlMetadata(() => metadataRequest.value)
const discovered = useODataControlMetadata(() => metadataRequest.value && { ...metadataRequest.value, discoverProperties: true })
const metadataLoading = computed(() => lines.loading.value || discovered.loading.value)
const metadataError = computed(() => lines.error.value ?? discovered.error.value)
function fieldNames(value?: readonly string[] | string) {
  return (typeof value === 'string' ? value.split(',') : value ?? []).map(name => name.trim()).filter(Boolean)
}
const fields = computed(() => {
  const ignored = new Set(fieldNames(props.ignoredFields))
  const columns = new Map(discovered.fields.value.map(field => [field.path, field]))
  for (const field of lines.fields.value)
    columns.set(field.path, field)
  return [...columns.values()].filter(field => !field.hidden && !ignored.has(field.path))
})
const initialFields = computed(() => {
  const explicit = fieldNames(props.initiallyVisibleFields)
  const configured = explicit.length ? explicit : lines.fields.value.map(field => field.path)
  const available = fields.value.map(field => field.path)
  const ordered = [...new Set([...configured.filter(path => available.includes(path)), ...available])]
  const visible = new Set(configured.length ? configured : available)
  return ordered.map(key => ({ key, visible: visible.has(key) }))
})
const standardState = computed<ODataTableSettingsState>(() => ({ columns: initialFields.value, filters: {}, sorters: lines.defaultSorters.value }))
const settings = useODataTableSettings(fields, fields, () => lines.defaultSorters.value)
const overrides = computed(() => ({ fields: fields.value }))
const binding = shallowRef<ODataListBinding | null>(null)
const rebindError = shallowRef<unknown>()
const persistenceError = shallowRef<unknown>()
const failure = computed(() => rebindError.value ?? metadataError.value ?? persistenceError.value)
const variantsReady = shallowRef(false)
const variants = shallowRef<ODataTableVariantCollection>({ items: [] })
const defaultStore = createUi5SmartTableLocalVariantStore()
const store = computed(() => props.variantStore ?? defaultStore)
let storedVariant: string | undefined
let generation = 0
let variantGeneration = 0
let appliedVariantKey: string | undefined
const pendingSaves = new Map<string, Promise<void>>()

watch([() => props.persistencyKey, store], async ([key, backend], _, onCleanup) => {
  let cancelled = false
  onCleanup(() => {
    cancelled = true
  })
  const sequence = ++variantGeneration
  variantsReady.value = false
  variants.value = { items: [] }
  storedVariant = undefined
  persistenceError.value = undefined
  try {
    if (key) {
      await pendingSaves.get(key)
      const result = await backend.load(key)
      if (!cancelled && result) {
        storedVariant = result.currentVariantId
        variants.value = result
      }
    }
  }
  catch (error) {
    if (!cancelled) {
      persistenceError.value = error
      emit('error', error)
    }
  }
  finally {
    if (!cancelled && sequence === variantGeneration) {
      variantsReady.value = true
      emit('afterVariantInitialise')
    }
  }
}, { immediate: true })

const activeVariant = computed(() => {
  const key = currentVariantId.value ?? storedVariant ?? variants.value.defaultKey
  return variants.value.items.some(variant => variant.key === key) ? key! : 'standard'
})
const ready = computed(() => variantsReady.value && !metadataLoading.value && !!metadataRequest.value && !metadataError.value)
let initialized = false
watch([ready, standardState], ([isReady]) => {
  if (!isReady)
    return
  const variant = variants.value.items.find(item => item.key === activeVariant.value)
  settings.applyState(variant?.state ?? standardState.value)
  appliedVariantKey = activeVariant.value
  if (!initialized) {
    initialized = true
    emit('initialise')
  }
}, { immediate: true })

function persist() {
  const key = props.persistencyKey
  if (!key || !variantsReady.value)
    return
  const backend = store.value
  const state = { ...variants.value, currentVariantId: activeVariant.value }
  const previous = pendingSaves.get(key) ?? Promise.resolve()
  const next = previous.then(() => backend.save(key, state)).catch((error: unknown) => {
    if (props.persistencyKey === key) {
      persistenceError.value = error
      emit('error', error)
    }
  })
  pendingSaves.set(key, next)
  void next.finally(() => {
    if (pendingSaves.get(key) === next)
      pendingSaves.delete(key)
  })
}

function updateVariants(value: ODataTableVariantCollection) {
  variants.value = value
  persist()
}
function updateVariantId(key: string | undefined) {
  storedVariant = key
  currentVariantId.value = key
  persist()
}
function onVariantApplied(key: string) {
  appliedVariantKey = key
  emit('afterVariantApply', { currentVariantId: key })
}
watch(activeVariant, (key) => {
  if (!ready.value || key === appliedVariantKey)
    return
  settings.applyState(variants.value.items.find(item => item.key === key)?.state ?? standardState.value)
  onVariantApplied(key)
})

function saveVariant(key: string, name: string, setDefault = false) {
  if (!ready.value || !key || key === 'standard' || !name.trim())
    return false
  const previous = variants.value.items.find(item => item.key === key)
  const item = { ...previous, key, name: name.trim(), state: settings.getState() }
  updateVariants({
    items: previous ? variants.value.items.map(value => value.key === key ? item : value) : [...variants.value.items, item],
    defaultKey: setDefault ? key : variants.value.defaultKey,
  })
  updateVariantId(key)
  return true
}
function setCurrentVariantId(key = 'standard') {
  if (!ready.value || (key !== 'standard' && !variants.value.items.some(item => item.key === key)))
    return false
  updateVariantId(key)
  return true
}

const path = computed(() => props.tableBindingPath || metadataRequest.value?.path)
const requestFields = computed(() => fieldNames(props.requestAtLeastFields))
const derivedSelect = computed(() => {
  if (!requestFields.value.length || !metadataRequest.value)
    return undefined
  const meta = props.model.getMetaModel().getMetaContext(metadataRequest.value.path)?.getObject<{ key?: { propertyRef?: { name?: string }[] } }>()
  const keys = meta?.key?.propertyRef?.flatMap(reference => reference.name ? [reference.name] : []) ?? []
  const visible = settings.columns.value.flatMap(({ field, visible }) => visible ? [field.path, field.textPath, field.unitPath].filter((name): name is string => !!name) : [])
  return [...new Set([...keys, ...visible, ...requestFields.value])]
})
const sorters = computed(() => props.tableType === 'ResponsiveTable' ? settings.querySorters.value : settings.appliedSorters.value)
function filterExpression(parameters: ODataListParameters, filters: Ui5SmartTableBindingParams['filters']) {
  const base = parameters.$filter ?? parameters.filter
  const applied = serializeODataFilterInput(filters, '2.0')
  return base && applied ? `(${base}) and (${applied})` : base || applied || undefined
}

async function rebindTable() {
  if (!ready.value || !path.value)
    return
  const filterBar = props.smartFilterBar
  const search = filterBar?.getBasicSearchValue?.().trim()
  const parameters: ODataListParameters = {
    countMode: 'Inline',
    $select: derivedSelect.value,
    ...props.listParameters,
    pageSize: props.listParameters?.pageSize ?? props.pageSize,
  }
  if (search)
    parameters.custom = { ...parameters.custom, search }
  const bindingParams: Ui5SmartTableBindingParams = {
    path: props.tableBindingPath || filterBar?.getParameterBindingPath?.() || path.value,
    filters: [...filterBar?.getFilters() ?? [], ...settings.filters.value],
    sorter: sorters.value.map(sorter => ({ ...sorter })),
    parameters,
    events: {},
  }
  emit('beforeRebindTable', {
    bindingParams,
    preventDefault: () => {
      bindingParams.preventTableBind = true
    },
  })
  if (bindingParams.preventTableBind)
    return

  const requestGeneration = ++generation
  rebindError.value = undefined
  binding.value?.destroy()
  binding.value = null
  try {
    const options = bindingParams.parameters
    const orderby = bindingParams.sorter.map((sorter) => {
      if (!/^[a-z_]\w*(?:\/[a-z_]\w*)*$/i.test(sorter.path))
        throw new TypeError('Invalid SmartTable sort property.')
      return `${sorter.path}${sorter.descending ? ' desc' : ' asc'}`
    }).join(',')
    const next = props.model.bindList(bindingParams.path, {
      ...options,
      $filter: filterExpression(options, bindingParams.filters),
      $orderby: orderby || options.$orderby || options.orderby,
    })
    if (bindingParams.events.dataRequested)
      next.attachDataRequested(bindingParams.events.dataRequested)
    if (bindingParams.events.dataReceived)
      next.attachDataReceived(bindingParams.events.dataReceived)
    next.attachDataRequested(event => emit('dataRequested', event))
    next.attachDataReceived((event) => {
      const { data, error } = event.getParameters()
      emit('dataReceived', {
        contexts: next.getAllCurrentContexts(),
        count: next.isLengthFinal() ? next.getCount() : undefined,
        data,
        error,
      })
    })
    binding.value = next
    await next.requestContexts(0, options.pageSize)
  }
  catch (error) {
    if (requestGeneration === generation) {
      rebindError.value = error
      emit('error', error)
    }
  }
}

let hasBound = false
watch([() => props.model, path], () => {
  generation++
  binding.value?.destroy()
  binding.value = null
}, { flush: 'sync' })
watch([ready, path, () => props.model, () => props.listParameters, () => props.pageSize, () => props.enableAutoBinding, () => JSON.stringify([sorters.value, settings.filters.value, derivedSelect.value])], async ([isReady], _, cleanup) => {
  let cancelled = false
  cleanup(() => {
    cancelled = true
  })
  if (!isReady || (!props.enableAutoBinding && !hasBound))
    return
  await nextTick()
  if (!cancelled)
    await rebindTable()
}, { immediate: true })
watch(binding, (current) => {
  if (current)
    hasBound = true
}, { flush: 'sync' })
watch(() => props.smartFilterBar, (filterBar, _, cleanup) => {
  const detach = filterBar?.attachSearch?.(() => {
    void rebindTable()
  })
  if (detach)
    cleanup(detach)
}, { immediate: true })
watch(metadataError, (error) => {
  if (error)
    emit('error', error)
})
onScopeDispose(() => {
  generation++
  binding.value?.destroy()
})

defineExpose({
  rebindTable,
  getTable: () => table.value?.getTable() ?? null,
  getTableBinding: () => binding.value,
  getEntitySet: () => props.entitySet,
  getSettings: () => settings,
  getCurrentVariantId: () => activeVariant.value,
  setCurrentVariantId,
  saveVariant,
})
</script>

<template>
  <Ui5MessageStrip v-if="failure" :text="failure instanceof Error ? failure.message : String(failure)" type="Error" show-icon />
  <Ui5MacroTable
    v-if="metadataRequest"
    ref="table"
    :metadata="metadataRequest"
    :model="model"
    :list-binding="binding"
    :renderer="tableType === 'ResponsiveTable' ? 'responsive' : 'grid'"
    :title="header ?? entitySet"
    :show-row-count="showRowCount"
    :row-key="rowKey ?? 'ID'"
    :page-size="pageSize"
    :settings="settings"
    :overrides="overrides"
    :column-overrides="columnOverrides"
    :enable-export="enableExport"
    :deferred-search-text="initialNoDataText"
    :annotation-actions="false"
    :draft-row-status="false"
    :show-filter-action="false"
    @error="emit('error', $event)"
  >
    <template #variants>
      <span v-if="useVariantManagement && ready">
        <Ui5ODataTableVariants
          :model-value="variants"
          :selected-key="activeVariant"
          :settings="settings"
          :standard-state="standardState"
          @update:model-value="updateVariants"
          @update:selected-key="updateVariantId"
        />
      </span>
    </template>
    <template v-if="$slots.cell" #cell="scope">
      <slot name="cell" v-bind="scope" />
    </template>
    <template v-if="$slots.actions" #actions="scope">
      <slot name="actions" v-bind="scope" />
    </template>
  </Ui5MacroTable>
</template>
