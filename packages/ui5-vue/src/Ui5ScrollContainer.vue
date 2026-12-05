<script setup lang="ts">
import type { CSSProperties, VNodeChild } from 'vue'
import type { Ui5CustomDataSettings } from './ui5CustomData'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5BusyIndicatorSize, Ui5EventDelegate, Ui5FieldGroupControlHandle } from './ui5InputBase'
import type { Ui5ScrollContainerBrowserEventHandler, Ui5ScrollContainerElement, Ui5ScrollContainerManagedEvent, Ui5ScrollContainerManagedEventHandler, Ui5ScrollContainerProperty, Ui5ScrollContainerProps, Ui5ScrollContainerPublicApi } from './ui5ScrollContainer'
import { computed, defineComponent, getCurrentInstance, nextTick, onBeforeUnmount, onBeforeUpdate, onMounted, onUpdated, reactive, ref, shallowRef, toRaw, useId, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { createUi5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import { isUi5CssSize } from './ui5CssSize'
import { Ui5CustomData } from './ui5CustomData'
import { getTooltipAsString, getTooltipText } from './ui5ElementTooltip'
import Ui5LocalBusyIndicator from './Ui5LocalBusyIndicator.vue'
import { useUi5LocalBusyIndicatorTexts } from './ui5LocalBusyIndicatorMessages'
import { isUi5IOSDevice } from './ui5ScrollContainer'
import { ui5ScrollContainerMetadata } from './ui5ScrollContainerMetadata'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5ScrollContainerProps>(), {
  visible: true,
  blocked: false,
  busy: false,
  busyIndicatorDelay: 1000,
  busyIndicatorSize: 'Medium',
  width: 'auto',
  height: 'auto',
  horizontal: true,
  vertical: false,
  focusable: false,
  tooltip: null,
  layoutData: null,
  customData: () => [],
})

const emit = defineEmits<{
  'update:visible': [value: boolean]
  'update:blocked': [value: boolean]
  'update:busy': [value: boolean]
  'update:busyIndicatorDelay': [value: number]
  'update:busyIndicatorSize': [value: Ui5BusyIndicatorSize]
  'update:width': [value: string]
  'update:height': [value: string]
  'update:horizontal': [value: boolean]
  'update:vertical': [value: boolean]
  'update:focusable': [value: boolean]
  'update:content': [value: Ui5ScrollContainerProps['content']]
  'update:tooltip': [value: Ui5ElementTooltip]
  'update:layoutData': [value: unknown]
  'update:fieldGroupIds': [value: string[]]
  'update:customData': [value: Ui5CustomData[]]
  'validateFieldGroup': [event: Ui5ScrollContainerManagedEvent]
}>()

const { label: busyLabel, valueText: busyValueText } = useUi5LocalBusyIndicatorTexts()

const generatedId = useId()
const id = computed(() => props.id || `ui5-scroll-container-${generatedId}`)
const instance = getCurrentInstance()
const root = ref<HTMLElement | null>(null)
const destroyed = ref(false)
const styleClasses = ref<string[]>([])
const fieldGroupIds = ref([...(props.fieldGroupIds ?? [])])
const customDataItems = shallowRef<Ui5CustomData[]>([])
const customDataRevision = ref(0)
const customDataUnsubscribes = new Map<Ui5CustomData, () => void>()
const busyIndicatorVisible = ref(false)
let busyIndicatorTimer: ReturnType<typeof setTimeout> | undefined
let scrollX = 0
let scrollY = 0
let pendingNormalizedScrollX: number | null = null
let rtlScrollStartsAtZero: boolean | undefined
let scrollAnimationFrame: number | undefined
const values = reactive({
  width: props.width,
  height: props.height,
  horizontal: props.horizontal,
  vertical: props.vertical,
  focusable: props.focusable,
  visible: props.visible,
  blocked: props.blocked,
  busy: props.busy,
  busyIndicatorDelay: props.busyIndicatorDelay,
  busyIndicatorSize: props.busyIndicatorSize,
})
const ScrollContentItem = defineComponent({
  props: { item: { type: null, required: true } },
  setup(itemProps) {
    return () => itemProps.item as VNodeChild
  },
})
const localContent = shallowRef<unknown[]>([...(props.content || [])])
const tooltipValue = shallowRef<Ui5ElementTooltip>(toRawTooltip(props.tooltip))
const layoutDataValue = shallowRef<unknown>(toRaw(props.layoutData ?? null))
const tooltipText = computed(() => getTooltipText(tooltipValue.value) || '')
const rootClasses = computed(() => [
  'sapMScrollCont',
  values.vertical ? (values.horizontal ? 'sapMScrollContVH' : 'sapMScrollContV') : 'sapMScrollContH',
  { sapUiLocalBusy: busyIndicatorVisible.value },
  ...styleClasses.value,
])
const iosDevice = typeof navigator !== 'undefined' && isUi5IOSDevice(navigator.userAgent, navigator.platform)
const scrollStyle = computed<CSSProperties>(() => ({
  width: values.width,
  height: values.height,
  overflowX: values.horizontal ? (iosDevice ? 'scroll' : 'auto') : 'hidden',
  overflowY: values.vertical ? (iosDevice ? 'scroll' : 'auto') : 'hidden',
  WebkitOverflowScrolling: iosDevice ? 'touch' : undefined,
}))
const customDataDomAttributes = computed(() => {
  void customDataRevision.value
  const attributes: Record<string, string> = {}
  for (const item of customDataItems.value) {
    const key = item.getKey()
    const value = item.getValue()
    if (!item.getWriteToDom() || typeof key !== 'string' || typeof value !== 'string')
      continue
    const isFastNavigationData = key === 'sap-ui-fastnavgroup'
    if ((!/^[-\w.]+$/.test(key) || key.includes(':')) && !isFastNavigationData)
      continue
    if (key.startsWith('sap-ui') && !isFastNavigationData)
      continue
    attributes[`data-${key}`] = isFastNavigationData ? (/^\s*(?:x|true)\s*$/i.test(value) ? 'true' : 'false') : value
  }
  return attributes
})
const contentStyle = computed(() => ({ display: values.vertical && !values.horizontal ? 'block' : undefined }))
let api!: Ui5ScrollContainerPublicApi
let allowTextSelection = true
interface ManagedEventRegistration {
  handler: Ui5ScrollContainerManagedEventHandler
  originalHandler: Ui5ScrollContainerManagedEventHandler
  data: unknown
  listener: unknown
  once: boolean
  originalListener: unknown
}
const managedEventHandlers = new Map<string, ManagedEventRegistration[]>()
interface BrowserEventBinding {
  eventType: string
  eventNames: string[]
  handler: Ui5ScrollContainerBrowserEventHandler
  listener: unknown
  proxy: EventListener
}
interface EventDelegateRegistration {
  delegate: Ui5EventDelegate
  listener: unknown
  nativeListeners: { type: string, handler: EventListener }[]
}
const browserEventBindings: BrowserEventBinding[] = []
const eventDelegateRegistrations: EventDelegateRegistration[] = []
let browserEventElement: HTMLElement | null = null
let eventDelegateElement: HTMLElement | null = null
const styleClassApi = createUi5ControlStyleClassApi(
  () => styleClasses.value,
  next => styleClasses.value = next,
  () => root.value,
  () => api,
)

function update<K extends 'width' | 'height' | 'horizontal' | 'vertical' | 'focusable'>(key: K, value: Ui5ScrollContainerProps[K]) {
  if (values[key] === value)
    return api
  values[key] = value as never
  emit(`update:${key}` as never, value as never)
  return api
}
function setSize(name: 'width' | 'height', value: string | null) {
  const normalized = value ?? 'auto'
  if (!isUi5CssSize(normalized))
    throw new TypeError(`"${normalized}" is not a valid sap.ui.core.CSSSize for property "${name}" of Element sap.m.ScrollContainer#${id.value}`)
  return update(name, normalized)
}
function cancelScrollAnimation() {
  if (scrollAnimationFrame === undefined)
    return
  root.value?.ownerDocument.defaultView?.cancelAnimationFrame(scrollAnimationFrame)
  scrollAnimationFrame = undefined
}
function setContent(value: unknown[] = []) {
  localContent.value = [...(value || [])]
  emit('update:content', [...localContent.value])
  return api
}
function indexOfContent(value: unknown) {
  return localContent.value.indexOf(toRaw(value))
}
function insertContent(value: unknown, index: number) {
  if (value == null)
    return api
  const content = [...localContent.value]
  const existingIndex = content.indexOf(toRaw(value))
  if (existingIndex !== -1)
    content.splice(existingIndex, 1)
  const insertIndex = Math.max(0, Math.min(Math.trunc(index), content.length))
  content.splice(insertIndex, 0, toRaw(value))
  return setContent(content)
}
function addContent(value: unknown) {
  if (value == null)
    return api
  return insertContent(value, localContent.value.length)
}
function removeContent(value: unknown | number | string) {
  const content = [...localContent.value]
  let index = -1
  if (typeof value === 'number') {
    index = Number.isInteger(value) ? value : -1
  }
  else if (typeof value === 'string') {
    index = content.findIndex((item) => {
      const itemApi = item as { getId?: () => string } | null
      return itemApi?.getId?.() === value
    })
  }
  else {
    index = content.indexOf(toRaw(value))
  }
  if (index < 0 || index >= content.length)
    return null
  const [removed] = content.splice(index, 1)
  setContent(content)
  return removed ?? null
}
function destroyContent() {
  const content = [...localContent.value]
  setContent([])
  for (const item of content) {
    const child = item as { destroy?: () => unknown } | null
    child?.destroy?.()
  }
  return api
}
function setTooltip(value: Ui5ElementTooltip) {
  const next = toRawTooltip(value)
  if (Object.is(tooltipValue.value, next))
    return api
  setManagedAggregationParent(next, api, 'tooltip')
  setManagedAggregationParent(tooltipValue.value, null, 'tooltip')
  tooltipValue.value = next
  emit('update:tooltip', next)
  return api
}
function syncTooltip(value: Ui5ElementTooltip) {
  const next = toRawTooltip(value)
  if (Object.is(tooltipValue.value, next))
    return
  setManagedAggregationParent(next, api, 'tooltip')
  setManagedAggregationParent(tooltipValue.value, null, 'tooltip')
  tooltipValue.value = next
}
function setLayoutData(value: unknown) {
  const next = toRaw(value ?? null)
  if (Object.is(layoutDataValue.value, next))
    return api
  setManagedAggregationParent(next, api, 'layoutData')
  setManagedAggregationParent(layoutDataValue.value, null, 'layoutData')
  layoutDataValue.value = next
  emit('update:layoutData', next)
  return api
}
function syncLayoutData(value: unknown) {
  const next = toRaw(value ?? null)
  if (Object.is(layoutDataValue.value, next))
    return
  setManagedAggregationParent(next, api, 'layoutData')
  setManagedAggregationParent(layoutDataValue.value, null, 'layoutData')
  layoutDataValue.value = next
}
function setManagedAggregationParent(value: unknown, parent: Ui5ScrollContainerPublicApi | null, aggregationName: 'tooltip' | 'layoutData') {
  if (!value || typeof value !== 'object')
    return
  const child = value as { getParent?: () => unknown, setParent?: (parent: unknown, aggregationName?: string, suppressInvalidate?: boolean) => unknown }
  const currentParent = child.getParent?.()
  if (parent && currentParent && currentParent !== parent)
    throw new Error(`${aggregationName} already belongs to another parent`)
  if (!parent && currentParent !== api)
    return
  child.setParent?.(parent, parent ? aggregationName : undefined, true)
}
function getAggregation(name: 'content' | 'tooltip' | 'layoutData' | 'customData') {
  if (name === 'content')
    return [...localContent.value]
  if (name === 'customData')
    return getCustomData()
  return name === 'tooltip' ? tooltipValue.value : layoutDataValue.value
}
function setAggregation(name: 'content' | 'tooltip' | 'layoutData' | 'customData', value: unknown) {
  if (name === 'content')
    return setContent((value as unknown[] | null) ?? [])
  if (name === 'customData') {
    publishCustomData((value as Array<Ui5CustomData | Ui5CustomDataSettings> | null) ?? [])
    return api
  }
  return name === 'tooltip' ? setTooltip(value as Ui5ElementTooltip) : setLayoutData(value)
}
function destroyAggregation(name: 'content' | 'tooltip' | 'layoutData' | 'customData') {
  if (name === 'content')
    return destroyContent()
  if (name === 'customData')
    return destroyCustomData()
  const value = name === 'tooltip' ? tooltipValue.value : layoutDataValue.value
  if (name === 'tooltip')
    setTooltip(null)
  else
    setLayoutData(null)
  if (value && typeof value === 'object' && 'destroy' in value && typeof value.destroy === 'function')
    value.destroy()
  return api
}
function destroy() {
  if (destroyed.value)
    return
  destroyed.value = true
  cancelScrollAnimation()
  clearTimeout(busyIndicatorTimer)
  rebindBrowserEvents(null)
  rebindEventDelegates(null)
  browserEventBindings.length = 0
  eventDelegateRegistrations.length = 0
  managedEventHandlers.clear()
  destroyCustomData()
  destroyContent()
  for (const [value, aggregationName] of [[tooltipValue.value, 'tooltip'], [layoutDataValue.value, 'layoutData']] as const) {
    setManagedAggregationParent(value, null, aggregationName)
    if (value && typeof value === 'object' && 'destroy' in value && typeof value.destroy === 'function')
      value.destroy()
  }
}
function applyScrollTo(left: number, top: number, time = 0) {
  scrollX = left
  scrollY = top
  pendingNormalizedScrollX = null
  const container = root.value
  if (!container)
    return
  cancelScrollAnimation()
  const view = container.ownerDocument.defaultView
  if (!(time > 0)) {
    if (typeof container.scrollTo === 'function') {
      container.scrollTo({ left, top, behavior: 'auto' })
    }
    else {
      container.scrollLeft = left
      container.scrollTop = top
    }
    return
  }
  if (!view?.requestAnimationFrame) {
    container.scrollLeft = left
    container.scrollTop = top
    return
  }

  const startLeft = container.scrollLeft
  const startTop = container.scrollTop
  const startTime = view.performance.now()
  const animate = (currentTime: number) => {
    if (root.value !== container) {
      scrollAnimationFrame = undefined
      return
    }
    const progress = Math.min((currentTime - startTime) / time, 1)
    const easedProgress = 0.5 - Math.cos(progress * Math.PI) / 2
    container.scrollLeft = startLeft + (left - startLeft) * easedProgress
    container.scrollTop = startTop + (top - startTop) * easedProgress
    if (progress < 1)
      scrollAnimationFrame = view.requestAnimationFrame(animate)
    else
      scrollAnimationFrame = undefined
  }
  scrollAnimationFrame = view.requestAnimationFrame(animate)
}
function denormalizeRtlScrollLeft(normalized: number, element: HTMLElement) {
  if (rtlScrollStartsAtZero === undefined) {
    const probe = document.createElement('div')
    probe.innerHTML = '<div dir="rtl"><div><span></span><span></span></div></div>'
    const container = probe.firstElementChild as HTMLElement
    const content = container.firstElementChild as HTMLElement
    container.style.cssText = 'width:1px;height:1px;position:fixed;top:0;left:0;overflow:hidden'
    content.style.width = '2px'
    for (const child of [...content.children])
      (child as HTMLElement).style.cssText = 'display:inline-block;width:1px'
    document.documentElement.append(probe)
    rtlScrollStartsAtZero = container.scrollLeft === 0
    probe.remove()
  }
  return rtlScrollStartsAtZero ? -normalized : element.scrollWidth - element.clientWidth - normalized
}
function scrollTo(x: number, y: number, time = 0) {
  if (!root.value) {
    scrollX = x
    scrollY = y
    pendingNormalizedScrollX = x
    return api
  }
  const left = getComputedStyle(root.value).direction === 'rtl'
    ? denormalizeRtlScrollLeft(x, root.value)
    : x
  applyScrollTo(left, y, time)
  return api
}
function scrollToElement(target: Ui5ScrollContainerElement, time = 0) {
  const element = 'getDomRef' in target ? target.getDomRef() : target
  const container = root.value
  if (!element || !container || !container.contains(element) || element.style.display === 'none' || !element.offsetParent || element.offsetParent.nodeName.toUpperCase() === 'HTML')
    return api
  const elementRect = element.getBoundingClientRect()
  const containerRect = container.getBoundingClientRect()
  applyScrollTo(
    container.scrollLeft + elementRect.left - containerRect.left,
    container.scrollTop + elementRect.top - containerRect.top,
    time,
  )
  return api
}
function onKeydown(event: KeyboardEvent) {
  const container = root.value
  const target = event.target
  if (!container || (target instanceof HTMLElement && (target.isContentEditable || target.matches('input, textarea') || target.closest('.sapMSlt'))))
    return

  let left = container.scrollLeft
  let top = container.scrollTop
  let shouldScroll = false
  if (event.altKey && values.horizontal && (event.key === 'PageUp' || event.key === 'PageDown')) {
    left += (event.key === 'PageDown' ? 1 : -1) * container.clientWidth
    shouldScroll = true
  }
  else if (event.ctrlKey && !event.altKey) {
    switch (event.key) {
      case 'ArrowUp':
        if (values.vertical) {
          top -= container.clientHeight * 0.9
          shouldScroll = true
        }
        break
      case 'ArrowDown':
        if (values.vertical) {
          top += container.clientHeight * 0.9
          shouldScroll = true
        }
        break
      case 'ArrowLeft':
        if (values.horizontal) {
          left -= container.clientWidth
          shouldScroll = true
        }
        break
      case 'ArrowRight':
        if (values.horizontal) {
          left += container.clientWidth
          shouldScroll = true
        }
        break
      case 'Home':
        if (values.horizontal) {
          left = 0
          shouldScroll = true
        }
        if (values.vertical) {
          top = 0
          shouldScroll = true
        }
        break
      case 'End':
        left = container.scrollWidth - container.clientWidth
        top = container.scrollHeight - container.clientHeight
        if (!values.horizontal)
          top = container.scrollTop
        if (!values.vertical) {
          const rtl = container.dir.toLowerCase() === 'rtl' || getComputedStyle(container).direction === 'rtl'
          left = rtl ? container.clientWidth - container.scrollWidth : container.scrollLeft
        }
        shouldScroll = true
        break
    }
  }

  if (shouldScroll) {
    event.preventDefault()
    applyScrollTo(left, top)
  }
}
function setVisible(value: boolean) {
  if (values.visible === value)
    return api
  rememberScrollPosition()
  values.visible = value
  emit('update:visible', value)
  return api
}
function setControlProperty(name: 'blocked' | 'busy' | 'busyIndicatorDelay' | 'busyIndicatorSize', value: unknown) {
  const normalized = normalizeControlProperty(name, value)
  if (Object.is(values[name], normalized))
    return api
  values[name] = normalized as never
  emit(`update:${name}` as never, normalized as never)
  return api
}
function setBlocked(value: boolean) {
  return setControlProperty('blocked', value)
}
function setBusy(value: boolean) {
  return setControlProperty('busy', value)
}
function setBusyIndicatorDelay(value: number) {
  return setControlProperty('busyIndicatorDelay', value)
}
function setBusyIndicatorSize(value: Ui5BusyIndicatorSize) {
  return setControlProperty('busyIndicatorSize', value)
}
function rememberScrollPosition() {
  if (root.value) {
    scrollX = root.value.scrollLeft
    scrollY = root.value.scrollTop
    pendingNormalizedScrollX = null
  }
}
function restoreScrollPosition() {
  if (root.value) {
    if (pendingNormalizedScrollX !== null) {
      scrollX = getComputedStyle(root.value).direction === 'rtl'
        ? denormalizeRtlScrollLeft(pendingNormalizedScrollX, root.value)
        : pendingNormalizedScrollX
      pendingNormalizedScrollX = null
    }
    root.value.scrollLeft = scrollX
    root.value.scrollTop = scrollY
  }
}
function getProperty(name: Ui5ScrollContainerProperty) {
  if (name === 'fieldGroupIds')
    return getFieldGroupIds()
  normalizeControlProperty(name, values[name])
  return values[name]
}
function normalizeControlProperty(name: Ui5ScrollContainerProperty, value: unknown) {
  const property = ui5ScrollContainerMetadata.getManagedProperty(name)
  if (!property)
    throw new Error(`Property "${name}" does not exist in ${api}`)
  if (value == null)
    return ui5ScrollContainerMetadata.getPropertyDefaults()[name]
  if (property.type === 'boolean' && typeof value !== 'boolean')
    throw new TypeError(`"${String(value)}" is of type ${typeof value}, expected boolean for property "${name}" of ${api}`)
  if (property.type === 'int' && (typeof value !== 'number' || !Number.isInteger(value)))
    throw new TypeError(`"${String(value)}" is of type ${typeof value}, expected int for property "${name}" of ${api}`)
  if (property.type === 'sap.ui.core.BusyIndicatorSize' && !['Small', 'Medium', 'Large', 'Auto', 'Section'].includes(String(value)))
    throw new TypeError(`"${String(value)}" is of type ${typeof value}, expected sap.ui.core.BusyIndicatorSize for property "${name}" of ${api}`)
  return value
}
function getParent() {
  let parent = instance?.parent
  while (parent) {
    const exposed = parent.exposed as { getMetadata?: unknown } | null
    if (typeof exposed?.getMetadata === 'function')
      return exposed
    parent = parent.parent
  }
  return null
}
function getFieldGroupIds() {
  return [...fieldGroupIds.value]
}
function normalizeCustomData(value: Ui5CustomData | Ui5CustomDataSettings) {
  const rawValue = toRaw(value)
  return rawValue instanceof Ui5CustomData ? rawValue : new Ui5CustomData(rawValue)
}
function syncCustomData(valuesToSet: Array<Ui5CustomData | Ui5CustomDataSettings>) {
  for (const [item, unsubscribe] of customDataUnsubscribes) {
    unsubscribe()
    item.setParent(null)
  }
  customDataUnsubscribes.clear()
  customDataItems.value = valuesToSet.map(normalizeCustomData)
  for (const item of customDataItems.value) {
    item.setParent(api)
    customDataUnsubscribes.set(item, item.onChange(() => customDataRevision.value++))
  }
  customDataRevision.value++
}
function publishCustomData(valuesToSet: Array<Ui5CustomData | Ui5CustomDataSettings>) {
  syncCustomData(valuesToSet)
  emit('update:customData', [...customDataItems.value])
}
function getCustomData() {
  return [...customDataItems.value]
}
function indexOfCustomData(value: Ui5CustomData | string) {
  const rawValue = typeof value === 'string' ? value : toRaw(value)
  return customDataItems.value.findIndex(item => item === rawValue || item.getId() === rawValue)
}
function addCustomData(value: Ui5CustomData | Ui5CustomDataSettings) {
  const item = normalizeCustomData(value)
  publishCustomData([...customDataItems.value.filter(existing => existing !== item), item])
  return api
}
function insertCustomData(value: Ui5CustomData | Ui5CustomDataSettings, index: number) {
  const item = normalizeCustomData(value)
  const next = customDataItems.value.filter(existing => existing !== item)
  next.splice(Math.max(0, Math.min(next.length, Math.trunc(index) || 0)), 0, item)
  publishCustomData(next)
  return api
}
function removeCustomData(value: Ui5CustomData | string | number) {
  const index = typeof value === 'number' ? value : indexOfCustomData(value)
  if (!Number.isInteger(index) || index < 0 || index >= customDataItems.value.length)
    return null
  const next = [...customDataItems.value]
  const [removed] = next.splice(index, 1)
  removed?.setParent(null)
  publishCustomData(next)
  return removed ?? null
}
function removeAllCustomData() {
  const removed = [...customDataItems.value]
  for (const item of removed)
    item.setParent(null)
  publishCustomData([])
  return removed
}
function destroyCustomData() {
  for (const item of removeAllCustomData())
    item.destroy()
  return api
}
function setCustomDataValue(key: string, value: unknown, writeToDom = false) {
  const existing = customDataItems.value.find(item => item.getKey() === key)
  if (value === null) {
    if (existing) {
      removeCustomData(existing)
      existing.destroy()
    }
  }
  else if (existing) {
    existing.setValue(value)
    existing.setWriteToDom(writeToDom)
  }
  else {
    addCustomData({ key, value, writeToDom })
  }
  return api
}
function data(...args: unknown[]): unknown {
  if (!args.length) {
    return Object.fromEntries(customDataItems.value.map(item => [item.getKey(), item.getValue()]))
  }
  if (args.length === 1) {
    const [keyOrMap] = args
    if (keyOrMap === null)
      return destroyCustomData()
    if (typeof keyOrMap === 'string')
      return customDataItems.value.find(item => item.getKey() === keyOrMap)?.getValue() ?? null
    if (typeof keyOrMap === 'object') {
      for (const key in keyOrMap)
        setCustomDataValue(key, (keyOrMap as Record<string, unknown>)[key])
      return api
    }
    throw new TypeError(`When data() is called with one argument, the argument must be a string, object, or null (on ${api})`)
  }
  if (args.length === 2 || args.length === 3) {
    if (typeof args[0] !== 'string')
      throw new TypeError(`When data() is called with multiple arguments, the first argument must be a string (on ${api})`)
    return setCustomDataValue(args[0], args[1], args[2] === true)
  }
  throw new TypeError(`data() may only be called with 0-3 arguments (on ${api})`)
}
function onSelectStart(event: Event) {
  if (!allowTextSelection) {
    event.preventDefault()
    event.stopPropagation()
  }
}
function isFocusable() {
  const element = root.value
  if (!element || !values.visible || !element.isConnected || element.tabIndex < 0 || element.closest('[inert], [aria-hidden="true"]'))
    return false
  const style = element.ownerDocument.defaultView?.getComputedStyle(element)
  return style?.display !== 'none' && style?.visibility !== 'hidden'
}
function focus(options?: FocusOptions) {
  root.value?.focus(options)
}
function getEffectiveFieldGroupIds() {
  if (fieldGroupIds.value.length)
    return fieldGroupIds.value
  const parent = getParent() as { getFieldGroupIds?: () => string[] } | null
  return parent?.getFieldGroupIds?.() ?? []
}
function setFieldGroupIds(ids: string[]) {
  if (!Array.isArray(ids) || ids.some(id => typeof id !== 'string'))
    throw new TypeError('Property "fieldGroupIds" of sap.m.ScrollContainer must be a string array')
  if (ids.length === fieldGroupIds.value.length && ids.every((id, index) => id === fieldGroupIds.value[index]))
    return api
  fieldGroupIds.value = [...ids]
  emit('update:fieldGroupIds', [...fieldGroupIds.value])
  return api
}
function checkFieldGroupIds(ids?: string | string[]) {
  const expected = typeof ids === 'string' ? (ids ? ids.split(',') : []) : ids
  const actual = getEffectiveFieldGroupIds()
  if (Array.isArray(expected))
    return expected.every(id => actual.includes(id))
  return actual.length > 0
}
function getControlsByFieldGroupId(ids?: string | string[]): Ui5FieldGroupControlHandle[] {
  const descendants = root.value?.querySelectorAll<HTMLElement>('[data-ui5-field-group-ids]') ?? []
  return [...descendants].flatMap((element) => {
    const getIds = () => element.dataset.ui5FieldGroupIds?.split(',') ?? []
    const check = (value?: string | string[]) => {
      const expected = typeof value === 'string' ? (value ? value.split(',') : []) : value
      const actual = getIds()
      return Array.isArray(expected) ? expected.every(id => actual.includes(id)) : actual.length > 0
    }
    return check(ids) ? [{ getId: () => element.id, getDomRef: () => element, getFieldGroupIds: getIds, checkFieldGroupIds: check }] : []
  })
}
function attachValidateFieldGroup(...args: unknown[]) {
  return attachEvent('validateFieldGroup', ...args)
}
function detachValidateFieldGroup(handler: Ui5ScrollContainerManagedEventHandler, listener?: unknown) {
  return detachEvent('validateFieldGroup', handler, listener)
}
function fireValidateFieldGroup(parameters: { fieldGroupIds: string[] }) {
  return fireEvent('validateFieldGroup', { fieldGroupIds: [...parameters.fieldGroupIds] }) as Ui5ScrollContainerPublicApi
}
function triggerValidateFieldGroup(ids: string[]) {
  return fireValidateFieldGroup({ fieldGroupIds: [...ids] })
}
function registerManagedEvent(eventId: string, args: unknown[], once: boolean) {
  if (!eventId)
    throw new TypeError(`EventProvider.${once ? 'attachEventOnce' : 'attachEvent'}: sEventId must be a non-empty string`)
  const [dataOrHandler, handlerOrListener, listener] = args
  const hasData = typeof dataOrHandler !== 'function'
  const handler = (hasData ? handlerOrListener : dataOrHandler) as Ui5ScrollContainerManagedEventHandler
  if (typeof handler !== 'function')
    throw new TypeError(`EventProvider.${once ? 'attachEventOnce' : 'attachEvent'}: fnFunction must be a function`)
  const contextValue = hasData ? listener : handlerOrListener
  const context = contextValue === api ? undefined : contextValue
  const registration: ManagedEventRegistration = {
    handler,
    originalHandler: handler,
    data: hasData ? dataOrHandler : undefined,
    listener: once ? undefined : context,
    originalListener: context,
    once,
  }
  const registrations = managedEventHandlers.get(eventId) ?? []
  registrations.push(registration)
  managedEventHandlers.set(eventId, registrations)
  return api
}
function attachEvent(eventId: string, ...args: unknown[]) {
  return registerManagedEvent(eventId, args, false)
}
function attachEventOnce(eventId: string, ...args: unknown[]) {
  return registerManagedEvent(eventId, args, true)
}
function detachEvent(eventId: string, handler: Ui5ScrollContainerManagedEventHandler, listener?: unknown) {
  const context = listener === api ? undefined : listener
  const registrations = managedEventHandlers.get(eventId)
  const registration = registrations?.find(item => !item.once && item.handler === handler && item.listener === context)
    ?? registrations?.find(item => item.once && item.originalHandler === handler && item.originalListener === context)
  if (registration) {
    const index = registrations!.indexOf(registration)
    registrations!.splice(index, 1)
    if (!registrations!.length)
      managedEventHandlers.delete(eventId)
  }
  return api
}
function fireEvent(eventId: string, parameters: Record<string, unknown> | boolean = {}, allowPreventDefault = false, _enableEventBubbling = false) {
  if (typeof parameters === 'boolean') {
    allowPreventDefault = parameters
    parameters = {}
  }
  const eventParameters = Object.freeze({ ...(parameters as Record<string, unknown>) })
  let defaultPrevented = false
  const event: Ui5ScrollContainerManagedEvent = {
    type: eventId,
    target: api,
    parameters: eventParameters,
    getId: () => eventId,
    getSource: () => api,
    getParameter: name => eventParameters[name],
    getParameters: () => eventParameters,
    cancelBubble: () => undefined,
    preventDefault: () => { defaultPrevented = true },
    isDefaultPrevented: () => defaultPrevented,
  }
  dispatchManagedEvent(eventId, event)
  if (eventId === 'validateFieldGroup')
    emit('validateFieldGroup', event)
  return allowPreventDefault ? !defaultPrevented : api
}
function hasListeners(eventId: string) {
  if (destroyed.value || typeof eventId !== 'string' || !eventId)
    return false
  const vueEventHandler = eventId === 'validateFieldGroup' ? instance?.vnode.props?.onValidateFieldGroup : undefined
  return Boolean(managedEventHandlers.get(eventId)?.length || vueEventHandler)
}
function dispatchManagedEvent(eventId: string, event: Ui5ScrollContainerManagedEvent) {
  for (const registration of [...(managedEventHandlers.get(eventId) ?? [])]) {
    if (registration.once) {
      const current = managedEventHandlers.get(eventId)
      const index = current?.indexOf(registration) ?? -1
      if (current && index >= 0)
        current.splice(index, 1)
      if (current?.length === 0)
        managedEventHandlers.delete(eventId)
    }
    const context = registration.once ? registration.originalListener : registration.listener
    registration.handler.call(context || api, event, registration.data)
  }
}
function onFocusout(event: FocusEvent) {
  const groups = getEffectiveFieldGroupIds()
  if (!groups.length)
    return
  const target = event.relatedTarget instanceof Element
    ? event.relatedTarget.closest<HTMLElement>('[data-ui5-field-group-ids]')
    : null
  const targetGroups = target?.dataset.ui5FieldGroupIds?.split(',') ?? []
  const leaving = groups.filter(group => !targetGroups.includes(group))
  if (leaving.length)
    triggerValidateFieldGroup(leaving)
}
function normalizedBrowserEventNames(eventType: string) {
  return eventType.trim().split(/\s+/).filter(Boolean).map(name => name.split('.')[0] ?? '').filter(Boolean)
}
function bindBrowserEvent(element: HTMLElement, binding: BrowserEventBinding) {
  for (const name of binding.eventNames)
    element.addEventListener(name, binding.proxy)
}
function unbindBrowserEvent(element: HTMLElement, binding: BrowserEventBinding) {
  for (const name of binding.eventNames)
    element.removeEventListener(name, binding.proxy)
}
function rebindBrowserEvents(element: HTMLElement | null) {
  if (browserEventElement === element)
    return
  if (browserEventElement) {
    for (const binding of browserEventBindings)
      unbindBrowserEvent(browserEventElement, binding)
  }
  browserEventElement = element
  if (browserEventElement) {
    for (const binding of browserEventBindings)
      bindBrowserEvent(browserEventElement, binding)
  }
}
function attachBrowserEvent(eventType: string, handler: Ui5ScrollContainerBrowserEventHandler, listener?: unknown) {
  if (typeof eventType !== 'string' || !eventType || typeof handler !== 'function')
    return api
  const eventNames = normalizedBrowserEventNames(eventType)
  if (!eventNames.length)
    return api
  const context = listener || api
  const binding: BrowserEventBinding = { eventType, eventNames, handler, listener: context, proxy: handler.bind(context) as EventListener }
  browserEventBindings.push(binding)
  if (root.value && root.value !== browserEventElement)
    rebindBrowserEvents(root.value)
  else if (browserEventElement)
    bindBrowserEvent(browserEventElement, binding)
  return api
}
function detachBrowserEvent(eventType: string, handler: Ui5ScrollContainerBrowserEventHandler, listener?: unknown) {
  if (typeof eventType !== 'string' || !eventType || typeof handler !== 'function')
    return api
  const context = listener || api
  for (let index = browserEventBindings.length - 1; index >= 0; index--) {
    const binding = browserEventBindings[index]
    if (binding?.eventType !== eventType || binding.handler !== handler || binding.listener !== context)
      continue
    if (browserEventElement)
      unbindBrowserEvent(browserEventElement, binding)
    browserEventBindings.splice(index, 1)
  }
  return api
}
function attachEventDelegate(registration: EventDelegateRegistration, element = root.value) {
  if (!element)
    return
  for (const eventName of Object.keys(registration.delegate)) {
    const method = registration.delegate[eventName]
    if (!/^on[a-z]/.test(eventName) || typeof method !== 'function')
      continue
    const type = eventName.slice(2).toLowerCase()
    const handler: EventListener = event => (method as (event: Event) => unknown).call(registration.listener, event)
    element.addEventListener(type, handler)
    registration.nativeListeners.push({ type, handler })
  }
}
function detachEventDelegate(registration: EventDelegateRegistration, element = root.value) {
  for (const { type, handler } of registration.nativeListeners)
    element?.removeEventListener(type, handler)
  registration.nativeListeners.length = 0
}
function rebindEventDelegates(element: HTMLElement | null) {
  if (eventDelegateElement === element)
    return
  for (const registration of eventDelegateRegistrations)
    detachEventDelegate(registration, eventDelegateElement)
  eventDelegateElement = element
  for (const registration of eventDelegateRegistrations)
    attachEventDelegate(registration, element)
}
function addEventDelegate(delegate: Ui5EventDelegate, listener?: unknown) {
  if (!delegate || typeof delegate !== 'object')
    throw new TypeError('An event delegate object is required.')
  removeEventDelegate(delegate)
  const registration: EventDelegateRegistration = { delegate, listener: listener ?? delegate, nativeListeners: [] }
  eventDelegateRegistrations.push(registration)
  if (eventDelegateElement === root.value)
    attachEventDelegate(registration, root.value)
  else
    rebindEventDelegates(root.value)
  return api
}
function removeEventDelegate(delegate: Ui5EventDelegate) {
  for (let index = eventDelegateRegistrations.length - 1; index >= 0; index--) {
    const registration = eventDelegateRegistrations[index]!
    if (registration.delegate !== delegate)
      continue
    detachEventDelegate(registration, eventDelegateElement)
    eventDelegateRegistrations.splice(index, 1)
  }
  return api
}
function notifyEventDelegates(methodName: 'onBeforeRendering' | 'onAfterRendering') {
  for (const registration of [...eventDelegateRegistrations]) {
    const method = registration.delegate[methodName]
    if (typeof method === 'function')
      (method as () => unknown).call(registration.listener)
  }
}
function setProperty(name: Ui5ScrollContainerProperty, value: boolean | string | number | string[] | Ui5BusyIndicatorSize | null) {
  if (name === 'fieldGroupIds')
    return setFieldGroupIds((value as string[] | null) ?? [])
  if (name === 'visible')
    return setVisible(value == null ? true : Boolean(value))
  if (name === 'blocked' || name === 'busy' || name === 'busyIndicatorDelay' || name === 'busyIndicatorSize')
    return setControlProperty(name, value)
  if (name === 'width' || name === 'height')
    return setSize(name, value == null ? null : String(value))
  return update(name, Boolean(value))
}
function toRawTooltip(value: Ui5ElementTooltip): Ui5ElementTooltip {
  return value && typeof value === 'object' ? toRaw(value) : value
}
// attach*/detach*/fire* methods for metadata events are generated in the loop below.
type ScrollContainerEventMethodName = Extract<keyof Ui5ScrollContainerPublicApi, `${'attach' | 'detach' | 'fire'}${'ValidationSuccess' | 'ValidationError' | 'ParseError' | 'FormatError' | 'ModelContextChange'}`>
const baseApi: Omit<Ui5ScrollContainerPublicApi, ScrollContainerEventMethodName> & Partial<Pick<Ui5ScrollContainerPublicApi, ScrollContainerEventMethodName>> = {
  getId: () => id.value,
  getIdForLabel: () => id.value,
  getInterface: () => api,
  isDestroyed: () => destroyed.value,
  destroy,
  getDomRef: () => root.value,
  focus,
  isFocusable,
  allowTextSelection(value) {
    allowTextSelection = Boolean(value)
    return api
  },
  getVisible: () => values.visible,
  setVisible,
  getBlocked: () => values.blocked,
  setBlocked,
  getBusy: () => values.busy,
  setBusy,
  isBusy: () => values.busy,
  getBusyIndicatorDelay: () => values.busyIndicatorDelay,
  setBusyIndicatorDelay,
  getBusyIndicatorSize: () => values.busyIndicatorSize,
  setBusyIndicatorSize,
  getProperty,
  setProperty,
  getMetadata: () => ui5ScrollContainerMetadata,
  isA: name => ui5ScrollContainerMetadata.isA(name),
  toString: () => `Element sap.m.ScrollContainer#${id.value}`,
  getParent,
  getFieldGroupIds,
  setFieldGroupIds,
  checkFieldGroupIds,
  getControlsByFieldGroupId,
  getCustomData,
  addCustomData,
  insertCustomData,
  indexOfCustomData,
  removeCustomData,
  removeAllCustomData,
  destroyCustomData,
  data: data as Ui5ScrollContainerPublicApi['data'],
  attachValidateFieldGroup,
  detachValidateFieldGroup,
  fireValidateFieldGroup,
  triggerValidateFieldGroup,
  attachEvent,
  attachEventOnce,
  detachEvent,
  fireEvent,
  hasListeners,
  attachBrowserEvent,
  detachBrowserEvent,
  addEventDelegate,
  removeEventDelegate,
  ...styleClassApi,
  getWidth: () => values.width,
  setWidth: value => setSize('width', value),
  getHeight: () => values.height,
  setHeight: value => setSize('height', value),
  getHorizontal: () => values.horizontal,
  setHorizontal: value => update('horizontal', value),
  getVertical: () => values.vertical,
  setVertical: value => update('vertical', value),
  getFocusable: () => values.focusable,
  setFocusable: value => update('focusable', value),
  getContent: () => [...localContent.value],
  setContent,
  addContent,
  insertContent,
  indexOfContent,
  removeContent,
  removeAllContent() {
    const previous = [...localContent.value]
    setContent([])
    return previous
  },
  destroyContent,
  getTooltip: () => tooltipValue.value,
  setTooltip,
  getTooltip_AsString: () => getTooltipAsString(tooltipValue.value),
  getTooltip_Text: () => getTooltipText(tooltipValue.value),
  destroyTooltip: () => destroyAggregation('tooltip'),
  getLayoutData: () => layoutDataValue.value,
  setLayoutData,
  destroyLayoutData: () => destroyAggregation('layoutData'),
  getAggregation,
  setAggregation,
  destroyAggregation,
  scrollTo,
  scrollToElement,
}
api = baseApi as Ui5ScrollContainerPublicApi
for (const eventId of Object.keys(ui5ScrollContainerMetadata.getAllEvents()).filter(eventId => eventId !== 'validateFieldGroup')) {
  const suffix = `${eventId[0]!.toUpperCase()}${eventId.slice(1)}`
  Object.assign(api, {
    [`attach${suffix}`]: (...args: unknown[]) => attachEvent(eventId, ...args),
    [`detach${suffix}`]: (handler: Ui5ScrollContainerManagedEventHandler, listener?: unknown) => detachEvent(eventId, handler, listener),
    [`fire${suffix}`]: (parameters: Record<string, unknown> = {}) => fireEvent(eventId, parameters),
  })
}
syncCustomData(props.customData ?? [])
watch(() => props.content, value => localContent.value = [...(value || [])])
watch(() => props.width, value => values.width = value)
watch(() => props.height, value => values.height = value)
watch(() => props.horizontal, value => values.horizontal = value)
watch(() => props.vertical, value => values.vertical = value)
watch(() => props.focusable, value => values.focusable = value)
watch(() => props.blocked, value => values.blocked = value)
watch(() => props.busy, value => values.busy = value)
watch(() => props.busyIndicatorDelay, value => values.busyIndicatorDelay = value)
watch(() => props.busyIndicatorSize, value => values.busyIndicatorSize = value)
watch(() => [values.busy, values.busyIndicatorDelay, values.visible, destroyed.value] as const, ([busy, delay, visible, isDestroyed]) => {
  clearTimeout(busyIndicatorTimer)
  busyIndicatorTimer = undefined
  busyIndicatorVisible.value = false
  if (!busy || !visible || isDestroyed)
    return
  if (delay <= 0)
    busyIndicatorVisible.value = true
  else
    busyIndicatorTimer = setTimeout(() => busyIndicatorVisible.value = true, delay)
}, { immediate: true })
watch(() => values.visible, (visible) => {
  if (visible)
    nextTick(restoreScrollPosition)
})
watch(() => props.visible, (value) => {
  if (value === false)
    rememberScrollPosition()
  values.visible = value ?? true
})
watch(() => props.tooltip, syncTooltip)
watch(() => props.layoutData, syncLayoutData)
watch(() => props.fieldGroupIds, value => fieldGroupIds.value = [...(value ?? [])])
watch(() => props.customData, value => syncCustomData(value ?? []))
watch(root, (element) => {
  rebindBrowserEvents(element)
  rebindEventDelegates(element)
}, { flush: 'post' })
onMounted(() => notifyEventDelegates('onAfterRendering'))
onBeforeUpdate(() => notifyEventDelegates('onBeforeRendering'))
onUpdated(() => notifyEventDelegates('onAfterRendering'))
onBeforeUnmount(() => {
  destroy()
})
setManagedAggregationParent(tooltipValue.value, api, 'tooltip')
setManagedAggregationParent(layoutDataValue.value, api, 'layoutData')
defineExpose(withUi5ControlBase(api, ui5ScrollContainerMetadata, { instance }))
</script>

<template>
  <span
    v-if="!destroyed && !values.visible"
    :id="`sap-ui-invisible-${id}`"
    :data-sap-ui="`sap-ui-invisible-${id}`"
    aria-hidden="true"
    class="sapUiHiddenPlaceholder"
  />
  <div
    v-else-if="!destroyed"
    :id="id" ref="root" class="sapUiScrollDelegate" :class="rootClasses" :title="tooltipText || undefined"
    :tabindex="values.focusable ? 0 : undefined" :data-ui5-field-group-ids="getEffectiveFieldGroupIds().join(',') || undefined" :aria-busy="busyIndicatorVisible || undefined" :style="[scrollStyle, busyIndicatorVisible || values.blocked ? { position: 'relative' } : undefined]" v-bind="{ ...customDataDomAttributes, ...$attrs }" @keydown="onKeydown" @focusout="onFocusout" @scroll="rememberScrollPosition" @selectstart="onSelectStart"
  >
    <div :id="`${id}-scroll`" class="sapMScrollContScroll" :style="contentStyle" :inert="busyIndicatorVisible || values.blocked">
      <slot><ScrollContentItem v-for="(contentNode, index) in localContent" :key="index" :item="contentNode" /></slot>
    </div>
    <Ui5LocalBusyIndicator v-if="busyIndicatorVisible" :id="`${id}-busyIndicator`" class="sapUiBlockLayer" :size="values.busyIndicatorSize" :label="busyLabel" :value-text="busyValueText" />
    <div v-else-if="values.blocked" :id="`${id}-blockedLayer`" class="sapUiBlockLayer" tabindex="0" />
  </div>
</template>
