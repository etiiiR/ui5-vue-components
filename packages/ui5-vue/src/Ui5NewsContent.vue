<script setup lang="ts">
import type { ComponentInternalInstance, VNode } from 'vue'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5NewsContentPressEvent, Ui5NewsContentPressHandler, Ui5NewsContentProps, Ui5NewsContentPublicApi } from './ui5NewsContent'
import { computed, getCurrentInstance, onBeforeUnmount, onBeforeUpdate, onMounted, onUpdated, ref, shallowRef, toRaw, useId, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { formatNewsContentHtml } from './ui5NewsContent'
import { ui5NewsContentMetadata } from './ui5NewsContentMetadata'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5NewsContentProps>(), { id: undefined, visible: true, contentText: null, subheader: null, size: 'Auto', tooltip: '{AltText}' })
const emit = defineEmits<{ 'press': [event: Ui5NewsContentPressEvent], 'update:visible': [value: boolean], 'update:contentText': [value: string | null], 'update:subheader': [value: string | null], 'update:size': [value: Ui5NewsContentProps['size']], 'update:tooltip': [value: string | null], 'update:layoutData': [value: unknown] }>()
const instance = getCurrentInstance()
const generatedId = useId()
const root = ref<HTMLDivElement | null>(null)
const visible = ref(props.visible)
const contentText = ref(props.contentText)
const subheader = ref(props.subheader)
const size = ref(props.size)
const tooltip = ref(props.tooltip)
const layoutData = shallowRef<unknown>(toRaw(props.layoutData ?? null))
const pressListeners: Array<{ handler: Ui5NewsContentPressHandler, listener?: unknown, data?: unknown }> = []
const pressListenerCount = ref(0)
const controlId = computed(() => props.id || `ui5-news-content-${generatedId}`)
const hasVuePressListener = ref(Boolean(instance?.vnode.props?.onPress))
const hasPressHandler = computed(() => hasVuePressListener.value || pressListenerCount.value > 0)
let maxLinesTimer: ReturnType<typeof setTimeout> | undefined
const altText = computed(() => [contentText.value, subheader.value].filter(Boolean).join('\n'))
const tooltipText = computed(() => {
  const value = tooltip.value
  if (typeof value !== 'string')
    return ''
  return value.split('{AltText}').join(altText.value).split('((AltText))').join(altText.value)
})
const contentHtml = computed(() => formatNewsContentHtml(contentText.value))
const subheaderHtml = computed(() => formatNewsContentHtml(subheader.value === null ? 'null' : subheader.value))
watch(() => props.contentText, value => contentText.value = value)
watch(() => props.visible, value => visible.value = value)
watch(() => props.subheader, value => subheader.value = value)
watch(() => props.size, value => size.value = value)
watch(() => props.tooltip, value => tooltip.value = value)
watch(() => props.layoutData, value => layoutData.value = toRaw(value ?? null))
onBeforeUpdate(() => {
  const pendingInstance = instance as (ComponentInternalInstance & { next?: VNode }) | null
  const nextProps = pendingInstance?.next?.props ?? instance?.vnode.props
  hasVuePressListener.value = Boolean(nextProps?.onPress)
})

let publicApi!: Ui5NewsContentPublicApi
function setContentText(value: string | null) {
  contentText.value = value
  emit('update:contentText', value)
  return publicApi
}
function setVisible(value: boolean) {
  visible.value = value
  emit('update:visible', value)
  return publicApi
}
function setSubheader(value: string | null) {
  subheader.value = value
  emit('update:subheader', value)
  return publicApi
}
function setTooltip(value: string | null) {
  tooltip.value = value
  emit('update:tooltip', value)
  return publicApi
}
function setSize(value: Ui5NewsContentProps['size']) {
  size.value = value ?? 'Auto'
  emit('update:size', value)
  return publicApi
}
function setLayoutData(value: unknown) {
  layoutData.value = toRaw(value ?? null)
  emit('update:layoutData', layoutData.value)
  return publicApi
}
function getAggregation(name: 'layoutData'): unknown
function getAggregation(name: 'tooltip'): string | null
function getAggregation(name: string): unknown
function getAggregation(name: string): unknown {
  if (name === 'layoutData')
    return layoutData.value
  if (name === 'tooltip')
    return tooltip.value
  return null
}
function setAggregation(name: string, value: unknown) {
  if (name === 'layoutData')
    return setLayoutData(value)
  if (name === 'tooltip')
    return setTooltip(value as string | null)
  throw new Error(`Aggregation "${name}" does not exist in sap.m.NewsContent`)
}
function removeAggregation(name: string, value?: unknown) {
  if (name !== 'layoutData' && name !== 'tooltip')
    return null
  const current = getAggregation(name)
  if (current == null || (value !== undefined && value !== current))
    return null
  if (name === 'layoutData')
    setLayoutData(null)
  else
    setTooltip(null)
  return current
}
function destroyAggregation(name: string) {
  if (name === 'layoutData') {
    const current = removeAggregation(name) as { destroy?: () => unknown } | null
    current?.destroy?.()
  }
  else if (name === 'tooltip') {
    setTooltip(null)
  }
  return publicApi
}
function makePressEvent(): Ui5NewsContentPressEvent {
  const parameters = Object.freeze({}) as Readonly<Record<string, never>>
  return { type: 'press', target: publicApi, parameters, getId: () => 'press', getSource: () => publicApi, getParameter: () => undefined, getParameters: () => parameters }
}
function firePress() {
  const event = makePressEvent()
  for (const item of [...pressListeners]) item.handler.call(item.listener, event, item.data)
  emit('press', event)
  return publicApi
}
function attachPress(...args: [Ui5NewsContentPressHandler, unknown?] | [unknown, Ui5NewsContentPressHandler, unknown?]) {
  const [dataOrHandler, handlerOrListener, listener] = args
  const handler = typeof dataOrHandler === 'function' ? dataOrHandler as Ui5NewsContentPressHandler : handlerOrListener as Ui5NewsContentPressHandler
  pressListeners.push({ handler, listener: typeof dataOrHandler === 'function' ? handlerOrListener : listener, data: typeof dataOrHandler === 'function' ? undefined : dataOrHandler })
  pressListenerCount.value = pressListeners.length
  return publicApi
}
function detachPress(handler: Ui5NewsContentPressHandler, listener?: unknown) {
  const index = pressListeners.findIndex(item => item.handler === handler && item.listener === listener)
  if (index >= 0) {
    pressListeners.splice(index, 1)
    pressListenerCount.value = pressListeners.length
  }
  return publicApi
}
function getProperty(name: 'visible' | 'contentText' | 'subheader' | 'size' | 'tooltip'): boolean | string | null {
  if (name === 'visible')
    return visible.value
  if (name === 'contentText')
    return contentText.value
  if (name === 'subheader')
    return subheader.value
  if (name === 'size')
    return size.value ?? 'Auto'
  return tooltip.value
}
function setProperty(name: 'visible' | 'contentText' | 'subheader' | 'size' | 'tooltip', value: boolean | string | null) {
  if (name === 'visible')
    return setVisible(value == null ? true : Boolean(value))
  if (name === 'contentText')
    return setContentText(value as string | null)
  if (name === 'subheader')
    return setSubheader(value as string | null)
  if (name === 'size')
    return setSize(value as Ui5NewsContentProps['size'])
  return setTooltip(value as string | null)
}
function getTooltipAsString() {
  return tooltipText.value
}
function onKeydown(event: KeyboardEvent) {
  if (hasPressHandler.value && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault()
    firePress()
  }
}
function showTooltip() {
  if (root.value)
    root.value.title = tooltipText.value
}
function hideTooltip() {
  if (root.value)
    root.value.removeAttribute('title')
}
function setMaxLines() {
  if (maxLinesTimer)
    clearTimeout(maxLinesTimer)
  maxLinesTimer = setTimeout(() => {
    const control = root.value
    if (!control)
      return
    const view = control.ownerDocument.defaultView
    if (!view)
      return
    const title = control.querySelector<HTMLElement>('.sapMNwCCTxt')
    const subheader = control.querySelector<HTMLElement>('.sapMNwCSbh')
    const requiredElement = title?.classList.contains('sapMNwCExtend') ? title : subheader
    const innerElement = requiredElement?.querySelector<HTMLElement>('.sapMFT')
    if (!requiredElement || !innerElement)
      return

    const height = Number.parseFloat(view.getComputedStyle(requiredElement).height)
    const fontSize = Number.parseFloat(view.getComputedStyle(innerElement).fontSize)
    const computedLineHeight = view.getComputedStyle(innerElement).lineHeight
    const lineHeight = computedLineHeight === 'normal'
      ? 1.2
      : computedLineHeight.endsWith('px')
        ? Number.parseFloat(computedLineHeight) / fontSize
        : Number.parseFloat(computedLineHeight)
    const totalLines = Math.floor(height / (fontSize * lineHeight))
    if (Number.isFinite(totalLines) && totalLines > 0)
      innerElement.style.webkitLineClamp = String(totalLines)
  }, 0)
}

onMounted(setMaxLines)
onUpdated(setMaxLines)
onBeforeUnmount(() => {
  if (maxLinesTimer)
    clearTimeout(maxLinesTimer)
})

publicApi = {
  getId: () => controlId.value,
  getDomRef: () => root.value,
  getMetadata: () => ui5NewsContentMetadata as Ui5ManagedObjectMetadata,
  isA: name => ui5NewsContentMetadata.isA(name),
  toString: () => `Element sap.m.NewsContent#${controlId.value}`,
  getVisible: () => visible.value,
  setVisible,
  getContentText: () => contentText.value,
  setContentText,
  getSubheader: () => subheader.value,
  setSubheader,
  getAltText: () => altText.value,
  getTooltip: () => tooltip.value,
  setTooltip,
  getSize: () => size.value ?? 'Auto',
  setSize,
  getProperty,
  setProperty,
  getLayoutData: () => layoutData.value,
  setLayoutData,
  destroyLayoutData: () => destroyAggregation('layoutData'),
  getAggregation,
  setAggregation,
  removeAggregation,
  destroyAggregation,
  firePress,
  attachPress: attachPress as Ui5NewsContentPublicApi['attachPress'],
  detachPress,
} as Ui5NewsContentPublicApi
Object.assign(publicApi, { getTooltip_AsString: getTooltipAsString })
defineExpose(withUi5ControlBase(publicApi, ui5NewsContentMetadata, { instance }))
</script>

<template>
  <span
    v-if="!visible"
    :id="`sap-ui-invisible-${controlId}`"
    :data-sap-ui="`sap-ui-invisible-${controlId}`"
    aria-hidden="true"
    class="sapUiHiddenPlaceholder"
  />
  <div
    v-else
    :id="controlId" ref="root" v-bind="$attrs" class="sapMNwC" :class="{ sapMPointer: hasPressHandler }"
    role="presentation" :aria-label="tooltipText" :tabindex="hasPressHandler ? 0 : undefined"
    @click="firePress" @keydown="onKeydown" @mouseenter="showTooltip" @mouseleave="hideTooltip"
  >
    <div :id="`${controlId}-title`" class="sapMNwCCTxt" :class="{ sapMNwCExtend: !subheader }">
      <div :id="`${controlId}-content-text`" class="sapMFT" :class="{ sapMPointer: hasPressHandler }" v-html="contentHtml" />
    </div>
    <div :id="`${controlId}-subheader`" class="sapMNwCSbh sapMNwCExtend">
      <div :id="`${controlId}-subheader-text`" class="sapMFT" v-html="subheaderHtml" />
    </div>
  </div>
</template>

<style scoped>
.sapMNwC {
  display: inline-block;
  outline: none;
  width: 100%;
  height: 3.625rem;
  color: var(--sapTile_TextColor);
  background-color: hsl(from var(--sapTile_Background) h s l / 0.6);
}
.sapMNwCCTxt {
  min-height: fit-content;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: var(--sapFontFamily);
  font-weight: normal;
  margin-top: 0.1875rem;
  max-width: 20.5rem;
}
.sapMNwCCTxt .sapMText {
  display: inline;
  line-height: 1.1875rem;
}
.sapMNwCCTxt .sapMPointer * {
  cursor: pointer;
}
.sapMNwCCTxt .sapMText,
.sapMNwCCTxt .sapMFT {
  font-size: var(--sapFontSize);
  color: var(--sapContent_ContrastTextColor);
  overflow-wrap: break-word;
  white-space: pre-line;
}
.sapMNwCSbh {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  font-family: var(--sapFontFamily);
  font-weight: normal;
  max-width: 20.5rem;
  width: 100%;
  display: inline-block;
  line-height: 1.1875rem;
  color: var(--sapTile_TextColor);
  font-size: var(--sapFontSize);
}
.sapMNwC:focus {
  outline: var(--sapContent_FocusWidth) var(--sapContent_FocusStyle) var(--sapContent_FocusColor);
  outline-offset: 1px;
}
:deep(.TwoByOne .sapMNwCCTxt) {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
}
:deep(.Stretch .sapMNwC) {
  height: 100%;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}
:deep(.Stretch .sapMNwCCTxt) {
  max-width: none;
}
:deep(.Stretch .sapMNwCCTxt .sapMFT) {
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  font-weight: bold;
  overflow: hidden;
}
:deep(.Stretch .sapMNwCExtend) {
  height: 100%;
}
:deep(.Stretch .sapMNwCExtend .sapMFT) {
  display: -webkit-box;
  -webkit-line-clamp: 1;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
:deep(.Stretch .sapMNwCSbh) {
  max-width: none;
  padding-top: 0.25rem;
}
:deep(.Stretch .sapMNwCSbh .sapMFT) {
  word-wrap: break-word;
  white-space: normal;
}
</style>
