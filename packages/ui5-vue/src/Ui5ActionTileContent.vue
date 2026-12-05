<script setup lang="ts">
import type { VNode } from 'vue'
import type { Ui5ActionTileContentLinkPressEvent, Ui5ActionTileContentPressHandler, Ui5ActionTileContentProps, Ui5ActionTileContentPublicApi } from './ui5ActionTileContent'
import type { Ui5TileContentPriority } from './ui5TileContent'
import { computed, getCurrentInstance, ref, shallowRef, toRaw, useId, watch } from 'vue'
import { ui5ActionTileContentMetadata } from './ui5ActionTileContentMetadata'
import { withUi5ControlBase } from './ui5ControlBase'
import { createUi5ControlStyleClassApi } from './ui5ControlStyleClassApi'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5ActionTileContentProps>(), {
  id: undefined,
  priority: 'None',
  priorityText: null,
  tooltip: null,
  visible: true,
  headerLink: null,
  attributes: () => [],
})
const emit = defineEmits<{
  'update:priority': [value: Ui5TileContentPriority]
  'update:priorityText': [value: string | null]
  'linkPress': [event: Ui5ActionTileContentLinkPressEvent]
  'update:visible': [value: boolean]
  'update:layoutData': [value: unknown]
}>()
const instance = getCurrentInstance()
const root = ref<HTMLDivElement | null>(null)
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-action-tile-content-${generatedId}`)
const priority = ref<Ui5TileContentPriority>(props.priority)
const priorityText = ref<string | null>(props.priorityText)
const visible = ref(props.visible)
const layoutData = shallowRef<unknown>(toRaw(props.layoutData ?? null))
const styleClasses = ref<string[]>([])
const headerLink = shallowRef<VNode | null>(props.headerLink ?? null)
const attributes = shallowRef<VNode[]>([...props.attributes])
const linkPressHandlers: Array<{ handler: Ui5ActionTileContentPressHandler, listener?: unknown, data?: unknown }> = []
watch(() => props.priority, value => priority.value = value)
watch(() => props.priorityText, value => priorityText.value = value ?? null)
watch(() => props.visible, value => visible.value = value ?? true)
watch(() => props.layoutData, value => layoutData.value = toRaw(value ?? null))
watch(() => props.headerLink, value => headerLink.value = value ?? null)
watch(() => props.attributes, value => attributes.value = [...value])

let api!: Ui5ActionTileContentPublicApi
function setPriority(value: Ui5TileContentPriority) {
  priority.value = value
  emit('update:priority', value)
  return api
}
function setPriorityText(value: string | null) {
  priorityText.value = value
  emit('update:priorityText', value)
  return api
}
function setVisible(value: boolean) {
  visible.value = value
  emit('update:visible', value)
  return api
}
function setLayoutData(value: unknown) {
  layoutData.value = toRaw(value ?? null)
  emit('update:layoutData', layoutData.value)
  return api
}
function fireLinkPress(parameters: Partial<Ui5ActionTileContentLinkPressEvent['parameters']> = {}): boolean {
  const values = Object.freeze({ ctrlKey: Boolean(parameters.ctrlKey), metaKey: Boolean(parameters.metaKey), attribute: parameters.attribute ?? null, link: parameters.link ?? null })
  const event: Ui5ActionTileContentLinkPressEvent = {
    type: 'linkPress',
    target: api,
    parameters: values,
    defaultPrevented: false,
    preventDefault() { event.defaultPrevented = true },
    getId: () => 'linkPress',
    getSource: () => api,
    getParameter: name => values[name],
    getParameters: () => values,
  }
  for (const item of [...linkPressHandlers])
    item.handler.call(item.listener ?? api, event, item.data)
  emit('linkPress', event)
  return !event.defaultPrevented
}
function attachLinkPress(...args: [Ui5ActionTileContentPressHandler, unknown?] | [unknown, Ui5ActionTileContentPressHandler, unknown?]) {
  const [first, second, third] = args
  const handler = typeof first === 'function' ? first as Ui5ActionTileContentPressHandler : second as Ui5ActionTileContentPressHandler
  const data = typeof first === 'function' ? undefined : first
  const listener = typeof first === 'function' ? second : third
  if (!linkPressHandlers.some(item => item.handler === handler && item.listener === listener))
    linkPressHandlers.push({ handler, listener, data })
  return api
}
function detachLinkPress(handler: Ui5ActionTileContentPressHandler, listener?: unknown) {
  const index = linkPressHandlers.findIndex(item => item.handler === handler && item.listener === listener)
  if (index >= 0)
    linkPressHandlers.splice(index, 1)
  return api
}
function getHeaderLink() {
  return headerLink.value ?? (instance?.slots.headerLink?.()[0] as VNode | undefined) ?? null
}
function setHeaderLink(value: VNode | null) {
  headerLink.value = value
  return api
}
function getAttributes() {
  return instance?.slots.default ? instance.slots.default() : attributes.value
}
function addAttribute(value: VNode) {
  attributes.value = [...attributes.value, value]
  return api
}
function insertAttribute(value: VNode, index: number) {
  const next = [...attributes.value]
  next.splice(Math.max(0, Math.min(index, next.length)), 0, value)
  attributes.value = next
  return api
}
function removeAttribute(value: VNode | number) {
  const index = typeof value === 'number' ? value : attributes.value.indexOf(value)
  if (index < 0 || index >= attributes.value.length)
    return null
  const next = [...attributes.value]
  const [removed] = next.splice(index, 1)
  attributes.value = next
  return removed ?? null
}
function removeAllAttributes() {
  const removed = attributes.value
  attributes.value = []
  return removed
}
function destroyAttributes() {
  attributes.value = []
  return api
}
function getAggregation(name: 'headerLink' | 'attributes'): VNode | VNode[] | null
function getAggregation(name: 'layoutData'): unknown
function getAggregation(name: string): unknown
function getAggregation(name: string): unknown {
  if (name === 'headerLink')
    return getHeaderLink()
  if (name === 'attributes')
    return getAttributes()
  if (name === 'layoutData')
    return layoutData.value
  return null
}
function setAggregation(name: string, value: unknown) {
  if (name === 'headerLink')
    return setHeaderLink(value as VNode | null)
  if (name === 'attributes')
    attributes.value = value == null ? [] : Array.isArray(value) ? [...value as VNode[]] : [value as VNode]
  else if (name === 'layoutData')
    return setLayoutData(value)
  else
    throw new Error(`Aggregation "${name}" does not exist in sap.m.ActionTileContent`)
  return api
}
function getProperty(name: 'priority' | 'priorityText' | 'visible') {
  if (name === 'priority')
    return priority.value
  if (name === 'priorityText')
    return priorityText.value
  return visible.value
}
function setProperty(name: 'priority' | 'priorityText' | 'visible', value: Ui5TileContentPriority | string | boolean | null) {
  if (name === 'priority')
    return setPriority(value as Ui5TileContentPriority)
  if (name === 'priorityText')
    return setPriorityText(value as string | null)
  return setVisible(Boolean(value))
}
function removeAggregation(name: string, value?: unknown) {
  if (name === 'headerLink') {
    const current = getHeaderLink()
    if (current == null || (value !== undefined && value !== current))
      return null
    setHeaderLink(null)
    return current
  }
  if (name === 'attributes') {
    if (value === undefined)
      return removeAllAttributes()
    return removeAttribute(value as VNode | number)
  }
  if (name === 'layoutData') {
    const current = layoutData.value
    if (current == null || (value !== undefined && value !== current))
      return null
    setLayoutData(null)
    return current
  }
  return null
}
function destroyAggregation(name: string) {
  if (name === 'headerLink')
    return setHeaderLink(null)
  if (name === 'attributes')
    return destroyAttributes()
  if (name === 'layoutData') {
    const value = removeAggregation(name) as { destroy?: () => unknown } | null
    value?.destroy?.()
  }
  return api
}
function onClick(event: MouseEvent) {
  const target = event.target
  const link = target instanceof Element ? target.closest('a') : null
  const attribute = link?.closest('.sapMElementWrapper')
  if (!link || !attribute || !root.value?.contains(attribute))
    return
  const defaultNotPrevented = fireLinkPress({
    ctrlKey: event.ctrlKey,
    metaKey: event.metaKey,
    attribute: { getId: () => attribute.id, getLabel: () => attribute.querySelector('.sapMATCLabel')?.textContent ?? null },
    link: { getText: () => link.textContent?.trim() ?? '', getHref: () => link.getAttribute('href') },
  })
  // Match OpenUI5's allowPreventDefault event: a listener can cancel the Link's navigation.
  if (!defaultNotPrevented)
    event.preventDefault()
}
function getAltText() {
  const headerLink = root.value?.querySelector('.sapMATCHeaderLink')
  const heading = headerLink
    ? headerLink.textContent ?? ''
    : priority.value !== 'None' ? priorityText.value : null
  const attributes = [...(root.value?.querySelectorAll<HTMLElement>('.sapMContainer .sapMElementWrapper') ?? [])]
    .flatMap((attribute) => {
      const label = attribute.querySelector('.sapMATCLabel')?.textContent
      const value = attribute.querySelector('.sapMATCValue')?.textContent
      return [label, value].filter((text): text is string => text !== null && text !== undefined)
    })
  return [...(heading === null ? [] : [heading]), ...attributes].join('\n')
}
api = {
  getId: () => controlId.value,
  getDomRef: () => root.value,
  getVisible: () => visible.value,
  setVisible,
  ...createUi5ControlStyleClassApi(
    () => styleClasses.value,
    value => styleClasses.value = value,
    () => root.value,
    () => api,
  ),
  getMetadata: () => ui5ActionTileContentMetadata,
  isA: name => (Array.isArray(name) ? name : [name]).some(type => ui5ActionTileContentMetadata.isA(type)),
  getPriority: () => priority.value,
  setPriority,
  getPriorityText: () => priorityText.value,
  setPriorityText,
  getAltText,
  getProperty,
  setProperty,
  getHeaderLink,
  setHeaderLink,
  getAttributes,
  addAttribute,
  insertAttribute,
  removeAttribute,
  removeAllAttributes,
  destroyAttributes,
  getAggregation,
  setAggregation,
  removeAggregation,
  destroyAggregation,
  getLayoutData: () => layoutData.value,
  setLayoutData,
  destroyLayoutData: () => destroyAggregation('layoutData'),
  fireLinkPress,
  attachLinkPress,
  detachLinkPress,
}
defineExpose(withUi5ControlBase(api, ui5ActionTileContentMetadata, { instance }))
</script>

<template>
  <span v-if="!visible" :id="`sap-ui-invisible-${controlId}`" :data-sap-ui="`sap-ui-invisible-${controlId}`" aria-hidden="true" class="sapUiHiddenPlaceholder" />
  <div v-else :id="controlId" ref="root" v-bind="$attrs" class="sapMATC" :class="styleClasses" :title="tooltip || undefined" @click="onClick">
    <div v-if="$slots.headerLink || headerLink" :id="`${controlId}-header-link`" class="sapMTilePriorityValue sapMATCHeaderLink">
      <slot name="headerLink" />
      <component :is="headerLink" v-if="!$slots.headerLink && headerLink" />
    </div>
    <div v-else-if="priority !== 'None' && priorityText" :id="`${controlId}-priority-value`" class="sapMTilePriorityValue" :class="priority">
      {{ priorityText }}
    </div>
    <div :id="`${controlId}-contentContainer`" class="sapMContainer">
      <slot v-if="$slots.default" />
      <component :is="attribute" v-for="(attribute, index) in attributes" v-else :key="attribute.key ?? index" />
    </div>
  </div>
</template>
