<script setup lang="ts">
import type { ODataContext, ODataFilterInput, ODataListBinding, ODataListParameters, ODataSorter } from '@ui5-vue/odata/model'
import type { ODataV2Model } from '@ui5-vue/odata/v2'
import type { Ui5ListEvent, Ui5ListPublicApi } from './ui5List'
import type { Ui5SmartListBindingParams, Ui5SmartListDataReceived, Ui5SmartListRebindEvent } from './ui5SmartList'
import { formatODataControlText, useODataControlMetadata } from '@ui5-vue/odata/controlMetadata'
import { serializeODataFilterInput } from '@ui5-vue/odata/model'
import { computed, onBeforeUnmount, onMounted, shallowRef, useTemplateRef, watch } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5List from './Ui5List.vue'
import Ui5MessageStrip from './Ui5MessageStrip.vue'

const props = withDefaults(defineProps<{
  model: ODataV2Model
  entitySet: string
  listBindingPath?: string
  header?: string
  titlePath?: string
  descriptionPath?: string
  selectFields?: string | string[]
  expandFields?: string | string[]
  enableAutoBinding?: boolean
  showRowCount?: boolean
  pageSize?: number
  filters?: ODataFilterInput | null
  sorters?: readonly ODataSorter[]
}>(), { enableAutoBinding: false, showRowCount: true, pageSize: 20 })
const emit = defineEmits<{
  initialise: []
  beforeRebindList: [event: Ui5SmartListRebindEvent]
  dataReceived: [event: Ui5SmartListDataReceived]
  navigate: [event: { context: ODataContext, path: string }]
  error: [error: unknown]
}>()
const list = useTemplateRef<Ui5ListPublicApi>('list')
const binding = shallowRef<ODataListBinding>()
const rebinding = shallowRef(false)
const failure = shallowRef<unknown>()
let generation = 0
const path = computed(() => props.listBindingPath || `/${props.entitySet.replace(/^\//, '')}`)
const { fields } = useODataControlMetadata(() => props.titlePath ? undefined : { version: 2, model: props.model, path: path.value, discoverProperties: true })
const contexts = computed(() => binding.value?.contexts.value.filter((context): context is ODataContext => !!context) ?? [])
const count = computed(() => binding.value?.length.value)
const pending = computed(() => rebinding.value || Boolean(binding.value?.loading.value))
const canLoadMore = computed(() => Boolean(binding.value?.hasMore.value))
const listHeader = computed(() => {
  const title = props.header ?? props.entitySet
  return props.showRowCount && count.value !== undefined ? `${title} (${count.value})` : title
})

function text(context: ODataContext, fieldPath?: string) {
  if (!fieldPath)
    return undefined
  const field = fields.value.find(item => item.path === fieldPath)
  return formatODataControlText(field, context.getProperty(fieldPath), context)
}
const items = computed(() => contexts.value.map(context => ({
  id: context.getPath(),
  title: text(context, props.titlePath ?? fields.value[0]?.path) ?? context.getPath(),
  description: text(context, props.descriptionPath),
  type: 'Navigation',
})))

async function rebindList() {
  const params: Ui5SmartListBindingParams = {
    path: path.value,
    filters: Array.isArray(props.filters) ? [...props.filters] : props.filters,
    sorters: (props.sorters ?? []).map(sorter => ({ ...sorter })),
    parameters: { $select: props.selectFields, $expand: props.expandFields, pageSize: props.pageSize },
  }
  const event = { bindingParams: params, preventDefault: () => {
    params.preventListBind = true
  } }
  emit('beforeRebindList', event)
  if (params.preventListBind)
    return

  const current = ++generation
  rebinding.value = true
  failure.value = undefined
  binding.value?.destroy()
  binding.value = undefined
  try {
    const model = props.model
    await model.metadataLoaded(true)
    if (generation !== current)
      return
    const parameters: ODataListParameters = {
      ...params.parameters,
      $filter: serializeODataFilterInput(params.filters, '2.0') ?? params.parameters.$filter,
      $orderby: params.sorters.length ? params.sorters.map(sorter => `${sorter.path} ${sorter.descending ? 'desc' : 'asc'}`).join(',') : params.parameters.$orderby,
    }
    const next = model.bindList(params.path, parameters)
    binding.value = next
    await next.requestContexts(0, parameters.pageSize)
    if (generation === current)
      emit('dataReceived', { contexts: contexts.value, count: count.value })
  }
  catch (error) {
    if (generation === current) {
      failure.value = error
      emit('dataReceived', { contexts: contexts.value, count: count.value, error })
      emit('error', error)
    }
  }
  finally {
    if (generation === current)
      rebinding.value = false
  }
}

async function loadMore() {
  const current = binding.value
  if (!current || pending.value)
    return
  try {
    await current.requestContexts(current.getLoadedContextCount(), current.parameters.pageSize)
    if (current === binding.value) {
      failure.value = undefined
      emit('dataReceived', { contexts: contexts.value, count: count.value })
    }
  }
  catch (error) {
    if (current === binding.value) {
      failure.value = error
      emit('error', error)
    }
  }
}

function navigate(event: Ui5ListEvent) {
  const pressed = event.parameters.listItem as { id?: string } | undefined
  const context = contexts.value.find(item => item.getPath() === pressed?.id)
  if (context)
    emit('navigate', { context, path: context.getPath() })
}

onMounted(() => {
  emit('initialise')
  if (props.enableAutoBinding)
    void rebindList()
})
watch([() => props.model, path, () => props.enableAutoBinding, () => JSON.stringify([props.filters, props.sorters, props.selectFields, props.expandFields, props.pageSize])], () => {
  if (props.enableAutoBinding)
    void rebindList()
})
onBeforeUnmount(() => {
  generation++
  binding.value?.destroy()
})
defineExpose({ rebindList, getList: () => list.value, getBinding: () => binding.value, getListBindingPath: () => path.value })
</script>

<template>
  <section>
    <Ui5MessageStrip v-if="failure" type="Error" :text="failure instanceof Error ? failure.message : String(failure)" show-icon />
    <Ui5List ref="list" :header-text="listHeader" :items="items" :busy="pending" @item-press="navigate" />
    <Ui5Button v-if="canLoadMore" text="Load more" :enabled="!pending" @press="loadMore" />
  </section>
</template>
