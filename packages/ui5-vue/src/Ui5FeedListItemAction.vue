<script setup lang="ts">
import type { Ui5FeedListItemPublicApi } from './ui5FeedListItem'
import type { Ui5FeedListItemActionEvent, Ui5FeedListItemActionEventHandler, Ui5FeedListItemActionProps, Ui5FeedListItemActionPublicApi } from './ui5FeedListItemAction'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import { computed, getCurrentInstance, reactive, useId, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { ui5FeedListItemActionMetadata } from './ui5FeedListItemActionMetadata'

const props = withDefaults(defineProps<Ui5FeedListItemActionProps>(), {
  id: undefined,
  icon: '',
  text: '',
  visible: true,
  itemKey: '',
  enabled: true,
})
const emit = defineEmits<{
  'update:icon': [value: string]
  'update:text': [value: string]
  'update:visible': [value: boolean]
  'update:itemKey': [value: string]
  'update:enabled': [value: boolean]
  'press': [event: Ui5FeedListItemActionEvent]
}>()
const generatedId = useId()
const values = reactive({ ...props })
watch(() => ({ ...props }), next => Object.assign(values, next))
const id = computed(() => values.id || `ui5-feed-list-item-action-${generatedId}`)
const pressListeners: Array<{ handler: Ui5FeedListItemActionEventHandler, listener?: unknown, data?: unknown }> = []

let api!: Ui5FeedListItemActionPublicApi
function getProperty(name: 'icon' | 'text' | 'visible' | 'key' | 'enabled') {
  return name === 'key' ? values.itemKey : values[name]
}
function setProperty(name: 'icon' | 'text' | 'visible' | 'key' | 'enabled', value: string | boolean) {
  if (name === 'visible' || name === 'enabled') {
    if (typeof value !== 'boolean')
      throw new TypeError(`${name} must be a boolean.`)
  }
  else if (typeof value !== 'string') {
    throw new TypeError(`${name} must be a string.`)
  }
  const property = name === 'key' ? 'itemKey' : name
  Object.assign(values, { [property]: value })
  emit(`update:${property}` as never, value as never)
  return api
}
function firePress(parameters: { item?: Ui5FeedListItemPublicApi } = {}) {
  const eventParameters = Object.freeze({ ...parameters })
  const event: Ui5FeedListItemActionEvent = {
    type: 'press',
    target: api,
    parameters: eventParameters,
    getId: () => 'press',
    getSource: () => api,
    getParameter: name => eventParameters[name],
    getParameters: () => eventParameters,
  }
  emit('press', event)
  for (const entry of [...pressListeners])
    entry.handler.call(entry.listener ?? api, event, entry.data)
  return api
}
function attachPress(dataOrHandler: unknown, handlerOrListener?: unknown, listener?: unknown) {
  const handler = typeof dataOrHandler === 'function' ? dataOrHandler as Ui5FeedListItemActionEventHandler : handlerOrListener as Ui5FeedListItemActionEventHandler
  const data = typeof dataOrHandler === 'function' ? undefined : dataOrHandler
  const actualListener = typeof dataOrHandler === 'function' ? handlerOrListener : listener
  if (typeof handler !== 'function')
    throw new TypeError('press handler must be a function.')
  if (!pressListeners.some(entry => entry.handler === handler && entry.listener === actualListener && entry.data === data))
    pressListeners.push({ handler, listener: actualListener, data })
  return api
}
function detachPress(handler: Ui5FeedListItemActionEventHandler, listener?: unknown) {
  for (let index = pressListeners.length - 1; index >= 0; index--) {
    const entry = pressListeners[index]!
    if (entry.handler === handler && (listener === undefined || listener === entry.listener))
      pressListeners.splice(index, 1)
  }
  return api
}

api = {
  getId: () => id.value,
  getMetadata: () => ui5FeedListItemActionMetadata as Ui5ManagedObjectMetadata,
  isA: name => ui5FeedListItemActionMetadata.isA(name),
  toString: () => `Element sap.m.FeedListItemAction#${id.value}`,
  getProperty,
  setProperty,
  getIcon: () => values.icon,
  setIcon: value => setProperty('icon', value),
  getText: () => values.text,
  setText: value => setProperty('text', value),
  getVisible: () => values.visible,
  setVisible: value => setProperty('visible', value),
  getKey: () => values.itemKey,
  setKey: value => setProperty('key', value),
  getEnabled: () => values.enabled,
  setEnabled: value => setProperty('enabled', value),
  attachPress: ((dataOrHandler: unknown, handlerOrListener?: unknown, listener?: unknown) => attachPress(dataOrHandler, handlerOrListener, listener)) as Ui5FeedListItemActionPublicApi['attachPress'],
  detachPress,
  firePress,
}
defineExpose(withUi5ControlBase(api, ui5FeedListItemActionMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <span v-if="false" />
</template>
