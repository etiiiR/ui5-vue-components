<script setup lang="ts">
import type { Ui5FeedContentPressEvent, Ui5FeedContentPressHandler, Ui5FeedContentProperty, Ui5FeedContentProps, Ui5FeedContentPublicApi, Ui5FeedContentSize, Ui5FeedContentValueColor } from './ui5FeedContent'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5TextPublicApi } from './ui5Text'
import { computed, getCurrentInstance, ref, shallowRef, toRaw, useId, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { createUi5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import { feedContentAltText, resolveFeedContentTooltip, truncateFeedValue } from './ui5FeedContent'
import { ui5FeedContentMetadata } from './ui5FeedContentMetadata'
import Ui5Text from './Ui5Text.vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5FeedContentProps>(), {
  id: undefined,
  size: 'Auto',
  contentText: null,
  subheader: null,
  value: null,
  valueColor: null,
  truncateValueTo: 4,
  tooltip: '{AltText}',
  visible: true,
})
const emit = defineEmits<{
  'press': [event: Ui5FeedContentPressEvent]
  'update:size': [value: Ui5FeedContentSize]
  'update:contentText': [value: string | null]
  'update:subheader': [value: string | null]
  'update:value': [value: string | null]
  'update:valueColor': [value: Ui5FeedContentValueColor | null]
  'update:truncateValueTo': [value: number]
  'update:tooltip': [value: string | null]
  'update:visible': [value: boolean]
  'update:layoutData': [value: unknown]
}>()

const instance = getCurrentInstance()
const generatedId = useId()
const root = ref<HTMLDivElement | null>(null)
const contentTextControl = ref<Ui5TextPublicApi | null>(null)
const defaultContentTextAggregation = Symbol('sap.m.FeedContent._contentTextAgr')
const contentTextAggregation = shallowRef<Ui5TextPublicApi | null | typeof defaultContentTextAggregation>(defaultContentTextAggregation)
const defaultContentTextDestroyed = ref(false)
const styleClasses = ref<string[]>([])
const size = ref(props.size)
const contentText = ref(props.contentText)
const subheader = ref(props.subheader)
const value = ref(props.value)
const valueColor = ref(props.valueColor)
const truncateValueTo = ref(props.truncateValueTo)
const tooltip = ref(props.tooltip)
const visible = ref(props.visible)
const layoutData = shallowRef<unknown>(toRaw(props.layoutData ?? null))
const apiRevision = ref(0)
const pressListeners: Array<{ handler: Ui5FeedContentPressHandler, listener?: unknown, data?: unknown }> = []
const controlId = computed(() => props.id || `ui5-feed-content-${generatedId}`)
const aggregationText = computed(() => {
  const aggregation = contentTextAggregation.value
  if (aggregation === defaultContentTextAggregation)
    return contentText.value
  return aggregation?.getText() ?? null
})
const altText = computed(() => feedContentAltText(aggregationText.value, subheader.value, value.value))
const tooltipText = computed(() => resolveFeedContentTooltip(tooltip.value, altText.value))
const displayValue = computed(() => truncateFeedValue(value.value, truncateValueTo.value))
const hasPressHandler = computed(() => Boolean(instance?.vnode.props?.onPress || (apiRevision.value >= 0 && pressListeners.length > 0)))

watch(() => props.size, next => size.value = next)
watch(() => props.contentText, next => contentText.value = next)
watch(() => props.subheader, next => subheader.value = next)
watch(() => props.value, next => value.value = next)
watch(() => props.valueColor, next => valueColor.value = next)
watch(() => props.truncateValueTo, next => truncateValueTo.value = next)
watch(() => props.tooltip, next => tooltip.value = next)
watch(() => props.visible, next => visible.value = next)
watch(() => props.layoutData, next => layoutData.value = toRaw(next ?? null))

let publicApi!: Ui5FeedContentPublicApi

function setSize(next: Ui5FeedContentSize) {
  size.value = next
  emit('update:size', next)
  return publicApi
}
function setContentText(next: string | null) {
  contentText.value = next
  emit('update:contentText', next)
  return publicApi
}
function setSubheader(next: string | null) {
  subheader.value = next
  emit('update:subheader', next)
  return publicApi
}
function setValue(next: string | null) {
  value.value = next
  emit('update:value', next)
  return publicApi
}
function setValueColor(next: Ui5FeedContentValueColor | null) {
  valueColor.value = next
  emit('update:valueColor', next)
  return publicApi
}
function setTruncateValueTo(next: number) {
  if (!Number.isInteger(next))
    throw new TypeError('sap.m.FeedContent truncateValueTo must be an integer')
  truncateValueTo.value = next
  emit('update:truncateValueTo', next)
  return publicApi
}
function setTooltip(next: string | null) {
  tooltip.value = next
  emit('update:tooltip', next)
  return publicApi
}
function setVisible(next: boolean) {
  visible.value = next
  emit('update:visible', next)
  return publicApi
}
function setLayoutData(next: unknown) {
  layoutData.value = toRaw(next ?? null)
  emit('update:layoutData', layoutData.value)
  return publicApi
}
function getProperty(name: Ui5FeedContentProperty) {
  return ({ size: size.value, contentText: contentText.value, subheader: subheader.value, value: value.value, valueColor: valueColor.value, truncateValueTo: truncateValueTo.value, tooltip: tooltip.value, visible: visible.value })[name]
}
function setProperty(name: Ui5FeedContentProperty, next: unknown) {
  if (name === 'size')
    return setSize(next as Ui5FeedContentSize)
  if (name === 'contentText')
    return setContentText(next as string | null)
  if (name === 'subheader')
    return setSubheader(next as string | null)
  if (name === 'value')
    return setValue(next as string | null)
  if (name === 'valueColor')
    return setValueColor(next as Ui5FeedContentValueColor | null)
  if (name === 'truncateValueTo')
    return setTruncateValueTo(next as number)
  if (name === 'visible')
    return setVisible(Boolean(next))
  return setTooltip(next as string | null)
}
function makePressEvent(): Ui5FeedContentPressEvent {
  const parameters = Object.freeze({}) as Readonly<Record<string, never>>
  return { type: 'press', target: publicApi, parameters, getId: () => 'press', getSource: () => publicApi, getParameter: () => undefined, getParameters: () => parameters }
}
function firePress() {
  const event = makePressEvent()
  for (const listener of [...pressListeners])
    listener.handler.call(listener.listener, event, listener.data)
  emit('press', event)
  return publicApi
}
function attachPress(...args: [Ui5FeedContentPressHandler, unknown?] | [unknown, Ui5FeedContentPressHandler, unknown?]) {
  const [dataOrHandler, handlerOrListener, listener] = args
  const handler = typeof dataOrHandler === 'function' ? dataOrHandler as Ui5FeedContentPressHandler : handlerOrListener as Ui5FeedContentPressHandler
  pressListeners.push({ handler, listener: typeof dataOrHandler === 'function' ? handlerOrListener : listener, data: typeof dataOrHandler === 'function' ? undefined : dataOrHandler })
  apiRevision.value++
  return publicApi
}
function detachPress(handler: Ui5FeedContentPressHandler, listener?: unknown) {
  const index = pressListeners.findIndex(item => item.handler === handler && item.listener === listener)
  if (index >= 0) {
    pressListeners.splice(index, 1)
    apiRevision.value++
  }
  return publicApi
}
function showTooltip() {
  if (root.value)
    root.value.title = tooltipText.value
}
function hideTooltip() {
  root.value?.removeAttribute('title')
}
function getAggregation(name: '_contentTextAgr'): Ui5TextPublicApi | null
function getAggregation(name: 'layoutData'): unknown
function getAggregation(name: string): unknown
function getAggregation(name: string): unknown {
  if (name === 'layoutData')
    return layoutData.value
  if (name !== '_contentTextAgr' || defaultContentTextDestroyed.value)
    return null
  return contentTextAggregation.value === defaultContentTextAggregation ? contentTextControl.value : contentTextAggregation.value
}
function setAggregation(name: string, value: unknown) {
  if (name === 'layoutData')
    return setLayoutData(value)
  if (name !== '_contentTextAgr')
    throw new Error(`Aggregation "${name}" does not exist in sap.m.FeedContent`)
  if (value !== null && (!value || typeof value !== 'object' || !('isA' in value) || typeof value.isA !== 'function' || !value.isA('sap.m.Text') || !('getText' in value) || typeof value.getText !== 'function' || !('setText' in value) || typeof value.setText !== 'function'))
    throw new TypeError('Aggregation "_contentTextAgr" of sap.m.FeedContent requires a sap.m.Text control or null')
  if (value === getAggregation(name))
    return publicApi
  contentTextAggregation.value = value as Ui5TextPublicApi | null
  return publicApi
}
function destroyAggregation(name: string) {
  if (name === 'layoutData') {
    const aggregation = removeAggregation(name) as { destroy?: () => unknown } | null
    aggregation?.destroy?.()
    return publicApi
  }
  if (name !== '_contentTextAgr')
    throw new Error(`Aggregation "${name}" does not exist in sap.m.FeedContent`)
  const aggregation = getAggregation(name)
  if (!aggregation)
    return publicApi
  if (contentTextAggregation.value === defaultContentTextAggregation) {
    defaultContentTextDestroyed.value = true
  }
  else {
    const destroy = (aggregation as Ui5TextPublicApi & { destroy?: () => unknown }).destroy
    destroy?.call(aggregation)
  }
  contentTextAggregation.value = null
  return publicApi
}
function removeAggregation(name: string, value?: unknown) {
  if (name === 'layoutData') {
    const current = layoutData.value
    if (current == null || (value !== undefined && value !== current))
      return null
    setLayoutData(null)
    return current
  }
  if (name === '_contentTextAgr') {
    const current = getAggregation(name)
    if (!current || (value !== undefined && value !== current))
      return null
    contentTextAggregation.value = null
    return current
  }
  return null
}
function onKeydown(event: KeyboardEvent) {
  if (hasPressHandler.value && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault()
    firePress()
  }
}

publicApi = {
  getId: () => controlId.value,
  getDomRef: () => root.value,
  getMetadata: () => ui5FeedContentMetadata as Ui5ManagedObjectMetadata,
  isA: name => ui5FeedContentMetadata.isA(name),
  toString: () => `Element sap.m.FeedContent#${controlId.value}`,
  getSize: () => size.value,
  setSize,
  getContentText: () => contentText.value,
  setContentText,
  getSubheader: () => subheader.value,
  setSubheader,
  getValue: () => value.value,
  setValue,
  getValueColor: () => valueColor.value,
  setValueColor,
  getTruncateValueTo: () => truncateValueTo.value,
  setTruncateValueTo,
  getTooltip: () => tooltip.value,
  setTooltip,
  getVisible: () => visible.value,
  setVisible,
  getLayoutData: () => layoutData.value,
  setLayoutData,
  destroyLayoutData: () => destroyAggregation('layoutData'),
  getTooltip_AsString: () => tooltipText.value,
  getAltText: () => altText.value,
  getAggregation,
  setAggregation,
  destroyAggregation,
  removeAggregation,
  getProperty,
  setProperty,
  firePress,
  attachPress: attachPress as Ui5FeedContentPublicApi['attachPress'],
  detachPress,
  ...createUi5ControlStyleClassApi(() => styleClasses.value, value => styleClasses.value = value, () => root.value, () => publicApi),
}

defineExpose(withUi5ControlBase(publicApi, ui5FeedContentMetadata, { instance }))
</script>

<template>
  <span v-if="!visible" :id="`sap-ui-invisible-${controlId}`" :data-sap-ui="`sap-ui-invisible-${controlId}`" aria-hidden="true" class="sapUiHiddenPlaceholder" />
  <div
    v-else
    :id="controlId"
    ref="root"
    v-bind="$attrs"
    class="sapMFC"
    :class="[{ sapMPointer: hasPressHandler }, styleClasses]"
    role="presentation"
    :aria-label="tooltipText"
    :tabindex="hasPressHandler ? 0 : undefined"
    @click="firePress"
    @keydown="onKeydown"
    @mouseenter="showTooltip"
    @mouseleave="hideTooltip"
  >
    <div v-if="value" :id="`${controlId}-value`" class="sapMFCValue" :class="valueColor || undefined">
      {{ displayValue }}
    </div>
    <div class="sapMFCCTxt">
      <Ui5Text v-if="!defaultContentTextDestroyed" :id="`${controlId}-content-text`" ref="contentTextControl" :text="contentText" :max-lines="2" />
    </div>
    <div :id="`${controlId}-subheader`" class="sapMFCSbh">
      {{ subheader }}
    </div>
  </div>
</template>
