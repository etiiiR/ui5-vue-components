<script setup lang="ts">
import type { Ui5FacetFilterListDataType, Ui5FacetFilterListEvent, Ui5FacetFilterListProps, Ui5FacetFilterListPublicApi } from './ui5FacetFilterList'
import type { Ui5ListMode } from './ui5ListBase'
import { computed, provide, ref } from 'vue'
import { syncUi5PropChanges } from './internal/useUi5PropState'
import { ui5FacetFilterListWordWrapKey } from './ui5FacetFilterItem'
import { ui5FacetFilterListMetadata } from './ui5FacetFilterListMetadata'
import Ui5List from './Ui5List.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5FacetFilterListProps>(), {
  title: null,
  wordWrap: false,
  multiSelect: true,
  active: true,
  enableCaseInsensitiveSearch: false,
  allCount: null,
  sequence: -1,
  facetKey: null,
  showRemoveFacetIcon: true,
  retainListSequence: false,
  dataType: 'String',
  mode: 'MultiSelect',
  backgroundDesign: 'Solid',
  visible: true,
})
const emit = defineEmits<{
  'listOpen': [event: Ui5FacetFilterListEvent]
  'listClose': [event: Ui5FacetFilterListEvent]
  'search': [event: Ui5FacetFilterListEvent]
  'update:title': [value: string | null]
  'update:wordWrap': [value: boolean]
  'update:multiSelect': [value: boolean]
  'update:active': [value: boolean]
  'update:enableCaseInsensitiveSearch': [value: boolean]
  'update:allCount': [value: number | null]
  'update:sequence': [value: number]
  'update:facetKey': [value: string | null]
  'update:showRemoveFacetIcon': [value: boolean]
  'update:retainListSequence': [value: boolean]
  'update:dataType': [value: Ui5FacetFilterListDataType]
  'update:mode': [value: Ui5ListMode]
}>()
// Dynamic dispatch for event names computed at runtime (typed emit cannot express a union name).
const emitDynamic = emit as unknown as (event: string, ...args: unknown[]) => void
const list = ref<InstanceType<typeof Ui5List> | null>(null)
const values = ref({ ...props })
provide(ui5FacetFilterListWordWrapKey, computed(() => Boolean(values.value.wordWrap)))
syncUi5PropChanges(props, values.value)
const mode = computed<Ui5ListMode>(() => values.value.mode === 'MultiSelect' || values.value.mode === 'SingleSelectMaster' ? values.value.mode : values.value.multiSelect ? 'MultiSelect' : 'SingleSelectMaster')
let api!: Ui5FacetFilterListPublicApi
function update<K extends keyof Ui5FacetFilterListProps>(key: K, value: Ui5FacetFilterListProps[K]) {
  if (key === 'mode') {
    const validMode = value === 'MultiSelect' || value === 'SingleSelectMaster'
    if (!validMode)
      return api
    values.value.mode = value as Ui5ListMode
    values.value.multiSelect = value === 'MultiSelect'
    emit('update:multiSelect', values.value.multiSelect)
  }
  else {
    Object.assign(values.value, { [key]: value })
  }
  emit(`update:${key}` as never, value as never)
  return api
}
function onModeUpdate(value: Ui5ListMode | undefined) {
  if (value === 'MultiSelect' || value === 'SingleSelectMaster') {
    update('mode', value)
    return
  }
  list.value?.setMode(mode.value)
}
type FacetListener = Parameters<Ui5FacetFilterListPublicApi['detachSearch']>[0]
const listeners = new Map<Ui5FacetFilterListEvent['type'], Array<{ handler: FacetListener, listener: unknown, data: unknown }>>()
function attach(type: Ui5FacetFilterListEvent['type'], ...args: [FacetListener, unknown?] | [unknown, FacetListener, unknown?]) {
  const [data, handler, listener] = typeof args[0] === 'function'
    ? [undefined, args[0] as FacetListener, args[1]]
    : args as [unknown, FacetListener, unknown?]
  listeners.set(type, [...(listeners.get(type) ?? []), { data, handler, listener }])
  return api
}

function detach(type: Ui5FacetFilterListEvent['type'], handler: FacetListener, listener?: unknown) {
  const entries = listeners.get(type)
  const index = entries?.findIndex(entry => entry.handler === handler && entry.listener === listener) ?? -1
  if (index >= 0)
    entries?.splice(index, 1)
  return api
}

function makeEvent(type: Ui5FacetFilterListEvent['type'], parameters: Record<string, unknown> = {}) {
  let prevented = false
  const event: Ui5FacetFilterListEvent = {
    type,
    target: api,
    parameters,
    getSource: () => api,
    getParameter: name => parameters[name],
    getParameters: () => parameters,
    preventDefault: () => { prevented = true },
    isDefaultPrevented: () => prevented,
  }
  for (const { handler, listener, data } of [...(listeners.get(type) ?? [])])
    handler.call(listener ?? api, event, data)
  emitDynamic(type, event)
  return event
}
api = new Proxy({
  attachListOpen: (...args: [FacetListener, unknown?] | [unknown, FacetListener, unknown?]) => attach('listOpen', ...args),
  detachListOpen: (handler: FacetListener, listener?: unknown) => detach('listOpen', handler, listener),
  attachListClose: (...args: [FacetListener, unknown?] | [unknown, FacetListener, unknown?]) => attach('listClose', ...args),
  detachListClose: (handler: FacetListener, listener?: unknown) => detach('listClose', handler, listener),
  attachSearch: (...args: [FacetListener, unknown?] | [unknown, FacetListener, unknown?]) => attach('search', ...args),
  detachSearch: (handler: FacetListener, listener?: unknown) => detach('search', handler, listener),
  getMetadata: () => ui5FacetFilterListMetadata,
  getMode: () => mode.value,
  setMode: (value: Ui5ListMode) => update('mode', value),
  getMultiSelect: () => mode.value === 'MultiSelect',
  setMultiSelect: (value: boolean) => update('mode', value ? 'MultiSelect' : 'SingleSelectMaster'),
} as unknown as Ui5FacetFilterListPublicApi, {
  get(_target, property) {
    if (typeof property === 'string' && Object.hasOwn(_target, property))
      return Reflect.get(_target, property)
    if (property === 'getMetadata')
      return () => ui5FacetFilterListMetadata
    if (property === 'isA')
      return (name: string | string[]) => Array.isArray(name) ? name.some(value => ui5FacetFilterListMetadata.isA(value)) : ui5FacetFilterListMetadata.isA(name)
    if (property === 'getMode')
      return () => mode.value
    if (property === 'setMode')
      return (value: Ui5ListMode) => update('mode', value)
    if (property === 'getMultiSelect')
      return () => mode.value === 'MultiSelect'
    if (property === 'setMultiSelect')
      return (value: boolean) => update('mode', value ? 'MultiSelect' : 'SingleSelectMaster')
    if (property === 'fireListOpen') {
      return (parameters?: Record<string, unknown>) => {
        makeEvent('listOpen', parameters)
        return api
      }
    }
    if (property === 'fireListClose') {
      return (parameters?: Record<string, unknown>) => {
        makeEvent('listClose', parameters)
        return api
      }
    }
    if (property === 'fireSearch') {
      return (parameters?: { term?: string }) => {
        makeEvent('search', parameters)
        return api
      }
    }
    if (typeof property === 'string' && property.startsWith('get') && property.length > 3) {
      const key = property[3]!.toLowerCase() + property.slice(4)
      if (key in values.value) {
        return () => values.value[key as keyof typeof values.value]
      }
      if (key === 'key') {
        return () => values.value.facetKey
      }
    }
    if (typeof property === 'string' && property.startsWith('set') && property.length > 3) {
      const key = property[3]!.toLowerCase() + property.slice(4)
      if (key in values.value) {
        return (value: unknown) => update(key as keyof Ui5FacetFilterListProps, value as never)
      }
      if (key === 'key') {
        return (value: string | null) => update('facetKey', value)
      }
    }
    const child = list.value as unknown as Record<PropertyKey, unknown> | null
    const delegated = child?.[property]
    return typeof delegated === 'function' ? delegated.bind(child) : delegated
  },
  has(_target, property) {
    return typeof property === 'string'
  },
  getOwnPropertyDescriptor(_target, property) {
    return Reflect.getOwnPropertyDescriptor(_target, property) ?? (typeof property === 'string' ? { configurable: true, enumerable: true } : undefined)
  },
})
defineExpose(api)
</script>

<template>
  <Ui5List ref="list" v-bind="{ ...$attrs, ...props }" :mode="mode" :aria-role="mode === 'MultiSelect' ? 'listbox' : 'list'" class="sapMFFList" @update:mode="onModeUpdate">
    <template v-if="$slots.itemControls" #itemControls>
      <slot name="itemControls" />
    </template>
    <template v-if="$slots.header" #header="slotProps">
      <slot name="header" v-bind="slotProps" />
    </template>
    <template v-if="$slots.headerToolbar" #headerToolbar="slotProps">
      <slot name="headerToolbar" v-bind="slotProps" />
    </template>
    <template v-if="$slots.infoToolbar" #infoToolbar="slotProps">
      <slot name="infoToolbar" v-bind="slotProps" />
    </template>
    <template v-if="$slots.item" #item="slotProps">
      <slot name="item" v-bind="slotProps" />
    </template>
    <template v-if="$slots.noData" #noData="slotProps">
      <slot name="noData" v-bind="slotProps" />
    </template>
    <template v-if="$slots.footer" #footer="slotProps">
      <slot name="footer" v-bind="slotProps" />
    </template>
  </Ui5List>
</template>
