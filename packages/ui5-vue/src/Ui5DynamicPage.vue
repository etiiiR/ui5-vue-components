<script setup lang="ts">
import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { Component } from 'vue'
import type { Ui5DynamicPageAggregationName, Ui5DynamicPageAggregationValue, Ui5DynamicPageAssociationState, Ui5DynamicPageAssociationValue, Ui5DynamicPageBreakpointChangeEvent, Ui5DynamicPageBrowserEventHandler, Ui5DynamicPageEvent, Ui5DynamicPageEventHandler, Ui5DynamicPageFocusInfo, Ui5DynamicPageLandmarkInfo, Ui5DynamicPageMediaRange, Ui5DynamicPagePropertyName, Ui5DynamicPageProps, Ui5DynamicPagePublicApi } from './ui5DynamicPage'
import type { Ui5DynamicPagePartsContext } from './ui5DynamicPageParts'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { useUi5ModelContext } from '@ui5-vue/core/ui5ModelContext'
import { computed, getCurrentInstance, isVNode, nextTick, onBeforeUnmount, onBeforeUpdate, onMounted, onUpdated, reactive, ref, shallowReactive, shallowRef, useId, useSlots, watch } from 'vue'
import Ui5DynamicPagePartHost from './internal/Ui5DynamicPagePartHost.vue'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import { applyUi5PropChanges } from './internal/useUi5PropState'
import Ui5Button from './Ui5Button.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { applyUi5DocumentEnvironment } from './ui5DocumentEnvironment'
import AggregationRenderer from './ui5DynamicPageAggregationRenderer'
import FooterRenderer from './ui5DynamicPageFooterRenderer'
import Ui5DynamicPageHeader from './Ui5DynamicPageHeader.vue'
import { getUi5DynamicPageMessage } from './ui5DynamicPageMessages'
import { ui5DynamicPageMetadata } from './ui5DynamicPageMetadata'
import Ui5DynamicPageTitle from './Ui5DynamicPageTitle.vue'
import Ui5ToggleButton from './Ui5ToggleButton.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5DynamicPageProps>(), {
  visible: true,
  tooltip: null,
  toggleHeaderOnTitleClick: true,
  showFooter: false,
  headerExpanded: true,
  headerPinned: false,
  preserveHeaderStateOnScroll: false,
  fitContent: false,
  headerPinnable: true,
  backgroundDesign: 'Standard',
  stickySubheaderProvider: null,
  landmarkInfo: null,
})
const emit = defineEmits<{
  'update:visible': [value: boolean]
  'update:tooltip': [value: Ui5DynamicPageAggregationValue]
  'update:customData': [value: readonly unknown[]]
  'update:layoutData': [value: unknown]
  'update:dependents': [value: readonly unknown[]]
  'update:dragDropConfig': [value: readonly unknown[]]
  'update:toggleHeaderOnTitleClick': [value: boolean]
  'update:showFooter': [value: boolean]
  'update:headerExpanded': [value: boolean]
  'update:headerPinned': [value: boolean]
  'update:preserveHeaderStateOnScroll': [value: boolean]
  'update:fitContent': [value: boolean]
  'update:backgroundDesign': [value: Ui5DynamicPageProps['backgroundDesign']]
  'update:stickySubheaderProvider': [value: string | null]
  'update:title': [value: Ui5DynamicPageAggregationValue]
  'update:header': [value: Ui5DynamicPageAggregationValue]
  'update:content': [value: Ui5DynamicPageAggregationValue]
  'update:footer': [value: Ui5DynamicPageAggregationValue]
  'update:landmarkInfo': [value: Ui5DynamicPageLandmarkInfo | Ui5DynamicPageAggregationValue]
  'pinnedStateChange': [event: Ui5DynamicPageEvent]
  'breakpointChange': [event: Ui5DynamicPageBreakpointChangeEvent]
}>()
const HEADER_CONTENT_PADDING_BOTTOM = 16
const slots = useSlots()
const slotNames = ['title', 'header', 'default', 'footer'] as const
const slotSnapshot = shallowRef({ ...slots })
onBeforeUpdate(() => {
  if (slotNames.some(name => slotSnapshot.value[name] !== slots[name]))
    slotSnapshot.value = { ...slots }
})
const modelContext = useUi5ModelContext()
function singlePart(value: Ui5DynamicPageAggregationValue, component: Component) {
  const nodes = ui5SlotChildren(value)
  return nodes.length === 1 && nodes[0]?.type === component ? nodes[0] : undefined
}
const generatedId = useId()
const id = computed(() => props.id || `ui5-dynamic-page-${generatedId}`)
const localeLanguage = useUi5LocaleLanguage()
const expandHeaderText = computed(() => getUi5DynamicPageMessage(localeLanguage.value, 'EXPAND_HEADER_BUTTON_TOOLTIP'))
const collapseHeaderText = computed(() => getUi5DynamicPageMessage(localeLanguage.value, 'COLLAPSE_HEADER_BUTTON_TOOLTIP'))
const pinHeaderText = computed(() => getUi5DynamicPageMessage(localeLanguage.value, 'PIN_HEADER'))
const unpinHeaderText = computed(() => getUi5DynamicPageMessage(localeLanguage.value, 'UNPIN_HEADER'))
const dynamicPageRoleDescription = computed(() => props._ariaRoleDescription ?? getUi5DynamicPageMessage(localeLanguage.value, 'DYNAMIC_PAGE_ROLE_DESCRIPTION'))
const root = ref<HTMLElement | null>(null)
const fixedHeaderTarget = ref<HTMLElement | null>(null)
const contentWrapper = ref<HTMLElement | null>(null)
const values = reactive({ ...props })
const associationValues = reactive(new Map<string, Ui5DynamicPageAssociationState>())
associationValues.set('stickySubheaderProvider', values.stickySubheaderProvider ?? null)
const styleClasses = ref<string[]>([])
const aggregationValues = shallowReactive({
  title: null as Ui5DynamicPageAggregationValue,
  header: null as Ui5DynamicPageAggregationValue,
  content: null as Ui5DynamicPageAggregationValue,
  footer: null as Ui5DynamicPageAggregationValue,
  landmarkInfo: null as Ui5DynamicPageLandmarkInfo | Ui5DynamicPageAggregationValue,
  tooltip: null as Ui5DynamicPageAggregationValue,
  customData: [] as unknown[],
  layoutData: null as unknown,
  dependents: [] as unknown[],
  dragDropConfig: [] as unknown[],
})
const aggregationOverrides = reactive({ title: false, header: false, content: false, footer: false, landmarkInfo: false, tooltip: false, customData: false, layoutData: false, dependents: false, dragDropConfig: false })
const headerHiddenWithoutScroll = ref(false)
const pageHeight = ref(0)
const measuredHeaderHeight = ref(0)
const measuredTitleHeight = ref(0)
const measuredTitleContentHeight = ref(0)
const mediaRange = ref<Ui5DynamicPageMediaRange | undefined>()
const verticalScrollbarWidth = ref(0)
const needsVerticalScroll = ref(false)
watch(() => ({ ...props }), (value, previous) => {
  const headerExpandedChanged = previous.headerExpanded !== value.headerExpanded && values.headerExpanded !== value.headerExpanded
  applyUi5PropChanges(value, previous, values)
  if (previous.stickySubheaderProvider !== value.stickySubheaderProvider)
    associationValues.set('stickySubheaderProvider', value.stickySubheaderProvider ?? null)
  if (headerExpandedChanged)
    void nextTick(() => syncHeaderExpandedScroll(value.headerExpanded))
})
const titleAggregation = computed(() => aggregationOverrides.title ? aggregationValues.title : slotSnapshot.value.title?.() ?? null)
const headerAggregation = computed(() => aggregationOverrides.header ? aggregationValues.header : slotSnapshot.value.header?.() ?? null)
const titlePart = computed(() => singlePart(titleAggregation.value, Ui5DynamicPageTitle))
const headerPart = computed(() => singlePart(headerAggregation.value, Ui5DynamicPageHeader))
const contentAggregation = computed(() => aggregationOverrides.content ? aggregationValues.content : slotSnapshot.value.default?.() ?? null)
const footerAggregation = computed(() => aggregationOverrides.footer ? aggregationValues.footer : slotSnapshot.value.footer?.() ?? null)
const tooltipAggregation = computed(() => aggregationOverrides.tooltip ? aggregationValues.tooltip : values.tooltip)
const hasTitle = computed(() => hasAggregation(titleAggregation.value))
const hasHeader = computed(() => hasAggregation(headerAggregation.value))
const hasFooter = computed(() => hasAggregation(footerAggregation.value))
const headerFitsDynamicPageLimit = computed(() => {
  if (!pageHeight.value)
    return true
  return measuredHeaderHeight.value + measuredTitleContentHeight.value <= pageHeight.value * 0.6
})
const preserveHeaderState = computed(() => values.preserveHeaderStateOnScroll && headerFitsDynamicPageLimit.value)
const isHeaderPinned = computed(() => values.headerPinned
  && values.headerExpanded
  && !preserveHeaderState.value
  && headerFitsDynamicPageLimit.value
  && Boolean(root.value?.querySelector('.sapFDynamicPageHeaderPinButton')))
/** DynamicPageHeader `_getState().headerPinnable` (no pinning on phones) while the header scrolls with the content. */
const headerPinnableState = computed(() => props.headerPinnable !== false && headerPart.value?.props?.pinnable !== false && hasHeader.value && !preserveHeaderState.value && !isPhoneDevice())
/** `_updateToggleHeaderVisualIndicators`. */
const showCollapseButton = computed(() => values.toggleHeaderOnTitleClick && hasTitle.value && hasHeader.value && values.headerExpanded)
const showExpandButton = computed(() => values.toggleHeaderOnTitleClick && hasTitle.value && hasHeader.value && !values.headerExpanded)
const headerSectionAttrs = computed(() => ({
  'id': `${id.value}-header-section`,
  'role': 'region',
  'tabindex': '-1',
  'aria-label': values.headerExpanded
    ? (headerContentLabel() || getUi5DynamicPageMessage(localeLanguage.value, 'EXPANDED_HEADER'))
    : getUi5DynamicPageMessage(localeLanguage.value, 'SNAPPED_HEADER'),
}))
const partContext: Ui5DynamicPagePartsContext = {
  titleId: computed(() => `${id.value}-title`),
  headerId: computed(() => {
    const headerId = headerPart.value?.props?.id
    return typeof headerId === 'string' ? headerId : `${id.value}-header-section`
  }),
  expanded: computed(() => values.headerExpanded),
  pinned: isHeaderPinned,
  pinnable: headerPinnableState,
  toggleEnabled: computed(() => values.toggleHeaderOnTitleClick && hasTitle.value && hasHeader.value),
  phone: computed(() => mediaRange.value === 'Phone' || isPhoneDevice()),
  headerLabel: computed(() => headerSectionAttrs.value['aria-label']),
  headerHidden: computed(() => headerHiddenWithoutScroll.value),
  toggle(source) {
    if (source === 'indicator')
      void toggleHeaderByIndicator()
    else
      toggleHeaderFromTitle()
  },
  hoverIndicator: setVisualIndicatorHover,
}
const headerSectionClasses = computed(() => ['sapContrastPlus', 'sapFDynamicPageHeader', 'sapFDynamicPageHeaderWithContent', headerPinnableState.value && 'sapFDynamicPageHeaderPinnable'])
function isPhoneDevice() {
  return typeof window !== 'undefined' && typeof navigator !== 'undefined' && /Android.*Mobile|iPhone|iPod/i.test(navigator.userAgent)
}
function toggleHeaderFromFocusSpan() {
  if (values.toggleHeaderOnTitleClick && hasTitle.value && hasHeader.value)
    void toggleHeaderByIndicator()
}
const headerClasses = computed(() => ({
  sapFDynamicPageHeaderHidden: headerHiddenWithoutScroll.value,
}))
const classes = computed(() => [
  'sapFDynamicPage',
  ...styleClasses.value,
  values.toggleHeaderOnTitleClick && hasTitle.value && hasHeader.value && 'sapFDynamicPageTitleClickEnabled',
  values.showFooter && hasFooter.value && 'sapFDynamicPageFooterVisible',
  isHeaderPinned.value && 'sapFDynamicPageHeaderPinned',
  needsVerticalScroll.value && 'sapFDynamicPageWithScroll',
  needsVerticalScroll.value && verticalScrollbarWidth.value === 0 && 'sapFDynamicPageWithOverlayScrollbar',
  mediaRange.value && `sapFDynamicPage-Std-${mediaRange.value === 'DesktopExtraLarge' ? 'Desktop-XL' : mediaRange.value}`,
])
let api!: Ui5DynamicPagePublicApi
let resizeObserver: ResizeObserver | undefined
let scrollAnimationFrame: number | undefined
let scrollEndCallback: (() => void) | undefined
let currentRange: Ui5DynamicPageMediaRange | undefined
type DynamicPageEventName = 'pinnedStateChange' | 'breakpointChange'
interface DynamicPageEventListener {
  handler: Ui5DynamicPageEventHandler<Ui5DynamicPageEvent | Ui5DynamicPageBreakpointChangeEvent>
  data: unknown
  listener: unknown
  once: boolean
}
interface DynamicPageBrowserEventBinding {
  eventType: string
  eventNames: string[]
  handler: Ui5DynamicPageBrowserEventHandler
  listener: unknown
  proxy: EventListener
}
const eventListeners: Partial<Record<string, DynamicPageEventListener[]>> & Record<DynamicPageEventName, DynamicPageEventListener[]> = { pinnedStateChange: [], breakpointChange: [] }
// Inherited events (e.g. validateFieldGroup) get their registry on first use.
const listenersFor = (name: string) => eventListeners[name] ??= []
const browserEventBindings: DynamicPageBrowserEventBinding[] = []
let browserEventElement: HTMLElement | null = null

function setBindingContext(context: Ui5ModelBindingContext | null | undefined, modelName?: string) {
  modelContext.setBindingContext(context, modelName)
  return api
}

const scrollDelegate = {
  getScrollTop: () => contentWrapper.value?.scrollTop ?? 0,
  getScrollLeft: () => contentWrapper.value?.scrollLeft ?? 0,
  getScrollHeight: () => contentWrapper.value?.scrollHeight ?? 0,
  getMaxScrollTop: () => contentWrapper.value ? contentWrapper.value.scrollHeight - contentWrapper.value.clientHeight : -1,
  getContainerDomRef: () => contentWrapper.value,
  scrollTo(x: number, y: number, time = 0, callback?: () => void) {
    const scroller = contentWrapper.value
    if (!scroller)
      return scrollDelegate
    if (scrollAnimationFrame !== undefined) {
      cancelAnimationFrame(scrollAnimationFrame)
      scrollAnimationFrame = undefined
      scrollEndCallback?.()
      scrollEndCallback = undefined
    }
    if (!(time > 0)) {
      scroller.scrollLeft = x
      scroller.scrollTop = y
      callback?.()
      return scrollDelegate
    }
    const startLeft = scroller.scrollLeft
    const startTop = scroller.scrollTop
    const startTime = performance.now()
    scrollEndCallback = callback
    const animate = (now: number) => {
      const progress = Math.min(1, (now - startTime) / time)
      const eased = (1 - Math.cos(progress * Math.PI)) / 2
      scroller.scrollLeft = startLeft + (x - startLeft) * eased
      scroller.scrollTop = startTop + (y - startTop) * eased
      if (progress < 1) {
        scrollAnimationFrame = requestAnimationFrame(animate)
        return
      }
      scrollAnimationFrame = undefined
      const onScrollEnd = scrollEndCallback
      scrollEndCallback = undefined
      onScrollEnd?.()
    }
    scrollAnimationFrame = requestAnimationFrame(animate)
    return scrollDelegate
  },
}

function hasAggregation(value: Ui5DynamicPageAggregationValue) {
  return Array.isArray(value) ? value.length > 0 : value !== null
}
function associationId(value: Ui5DynamicPageAssociationValue) {
  return typeof value === 'string' ? value : value.getId()
}
function getAssociation(name: string, defaultForCreation?: null | string[]): Ui5DynamicPageAssociationState {
  let value = associationValues.get(name)
  if (!value) {
    value = defaultForCreation || null
    associationValues.set(name, value)
  }
  return Array.isArray(value) ? [...value] : value
}
function setAssociation(name: string, value: Ui5DynamicPageAssociationValue | null, _suppressInvalidate = false) {
  const next = value == null ? null : associationId(value)
  if (associationValues.get(name) === next)
    return api
  associationValues.set(name, next)
  if (name === 'stickySubheaderProvider') {
    values.stickySubheaderProvider = next
    emit('update:stickySubheaderProvider', next)
  }
  return api
}
function addAssociation(name: string, value: Ui5DynamicPageAssociationValue, _suppressInvalidate = false) {
  const id = associationId(value)
  const current = associationValues.get(name)
  if (!current) {
    associationValues.set(name, [id])
  }
  else if (Array.isArray(current)) {
    associationValues.set(name, [...current, id])
  }
  else {
    throw new TypeError('Association value does not support addAssociation.')
  }
  return api
}
function removeAssociation(name: string, valueOrIndex: Ui5DynamicPageAssociationValue | number, _suppressInvalidate = false) {
  const current = associationValues.get(name)
  if (!current)
    return null
  let target: Ui5DynamicPageAssociationValue | number = valueOrIndex
  if (typeof target === 'object' && target.getId)
    target = target.getId()
  const items = current as unknown as string[]
  if (typeof target === 'string') {
    for (let index = 0; index < items.length; index++) {
      if (items[index] === target) {
        target = index
        break
      }
    }
  }
  if (typeof target !== 'number' || target < 0 || target >= items.length)
    return null
  const [removed] = items.splice(target, 1)
  associationValues.set(name, items)
  return removed ?? null
}
function removeAllAssociation(name: string, _suppressInvalidate = false) {
  const current = associationValues.get(name)
  if (!current) {
    associationValues.delete(name)
    return []
  }
  if (name === 'stickySubheaderProvider' && current.length > 0)
    setAssociation(name, null)
  associationValues.delete(name)
  return current as unknown as string[]
}
function getProperty(name: Ui5DynamicPagePropertyName) {
  return values[name]
}
function setProperty(name: Ui5DynamicPagePropertyName, value: unknown) {
  const property = ui5DynamicPageMetadata.getManagedProperty(name)
  const nextValue = value ?? property?.defaultValue
  if (property?.type === 'boolean' && typeof nextValue !== 'boolean')
    throw new TypeError(`Property "${name}" must be a boolean.`)
  if (name === 'backgroundDesign' && !['Standard', 'List', 'Solid', 'Transparent'].includes(String(nextValue)))
    throw new TypeError(`Property "${name}" has an invalid value.`)
  if (name === 'headerExpanded' && isHeaderPinned.value)
    return api
  if (values[name] === nextValue)
    return api
  if (name === 'headerExpanded')
    headerHiddenWithoutScroll.value = false
  Object.assign(values, { [name]: nextValue })
  emit(`update:${name}` as never, nextValue as never)
  if (name === 'headerExpanded')
    void nextTick(() => syncHeaderExpandedScroll(Boolean(nextValue)))
  return api
}
function styleClassTokens(name: string) {
  return typeof name === 'string' && !/["']/.test(name) ? name.trim().split(/\s+/).filter(Boolean) : []
}
function addStyleClass(name: string) {
  const additions = styleClassTokens(name).filter(token => !styleClasses.value.includes(token))
  if (additions.length)
    styleClasses.value = [...styleClasses.value, ...additions]
  return api
}
function removeStyleClass(name: string) {
  const removals = new Set(styleClassTokens(name))
  if (removals.size)
    styleClasses.value = styleClasses.value.filter(token => !removals.has(token))
  return api
}
function hasStyleClass(name: string) {
  const tokens = styleClassTokens(name)
  return tokens.length > 0 && tokens.every(token => styleClasses.value.includes(token))
}
function toggleStyleClass(name: string, force?: boolean) {
  return (force ?? !hasStyleClass(name)) ? addStyleClass(name) : removeStyleClass(name)
}
function focus(focusInfo?: Ui5DynamicPageFocusInfo) {
  root.value?.focus(focusInfo)
}
function normalizedBrowserEventNames(eventType: string) {
  return eventType.trim().split(/\s+/).filter(Boolean).map(name => name.split('.')[0] ?? '').filter(Boolean)
}
function bindBrowserEvent(element: HTMLElement, binding: DynamicPageBrowserEventBinding) {
  for (const name of binding.eventNames)
    element.addEventListener(name, binding.proxy)
}
function unbindBrowserEvent(element: HTMLElement, binding: DynamicPageBrowserEventBinding) {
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
function attachBrowserEvent(eventType: string, handler: Ui5DynamicPageBrowserEventHandler, listener: unknown = api) {
  if (typeof eventType !== 'string' || !eventType || typeof handler !== 'function')
    return api
  const eventNames = normalizedBrowserEventNames(eventType)
  if (!eventNames.length)
    return api
  const context = listener || api
  const binding = { eventType, eventNames, handler, listener: context, proxy: handler.bind(context) as EventListener }
  browserEventBindings.push(binding)
  if (root.value && root.value !== browserEventElement)
    rebindBrowserEvents(root.value)
  else if (browserEventElement)
    bindBrowserEvent(browserEventElement, binding)
  return api
}
function detachBrowserEvent(eventType: string, handler: Ui5DynamicPageBrowserEventHandler, listener: unknown = api) {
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
function setHeaderPinned(value: boolean) {
  return setProperty('headerPinned', value)
}
function attachEvent(name: string, ...args: unknown[]) {
  if (!ui5DynamicPageMetadata.getEvent(name))
    return api
  const handler = (typeof args[0] === 'function' ? args[0] : args[1]) as DynamicPageEventListener['handler'] | undefined
  if (typeof handler !== 'function')
    return api
  const data = typeof args[0] === 'function' ? undefined : args[0]
  const listener = (typeof args[0] === 'function' ? args[1] : args[2]) ?? api
  listenersFor(name).push({ handler, data, listener, once: false })
  return api
}
function attachEventOnce(name: string, ...args: unknown[]) {
  const listeners = listenersFor(name)
  const previousLength = listeners.length
  attachEvent(name, ...args)
  const last = listeners?.at(-1)
  if (listeners && listeners.length > previousLength && last)
    last.once = true
  return api
}
function detachEvent(name: string, ...args: unknown[]) {
  if (!ui5DynamicPageMetadata.getEvent(name))
    return api
  const handler = (typeof args[0] === 'function' ? args[0] : args[1]) as DynamicPageEventListener['handler'] | undefined
  const data = typeof args[0] === 'function' ? undefined : args[0]
  const listener = (typeof args[0] === 'function' ? args[1] : args[2]) ?? api
  if (typeof handler === 'function') {
    const registrations = listenersFor(name)
    const index = registrations.findIndex(item => item.handler === handler && item.listener === listener && (data === undefined || item.data === data))
    if (index >= 0)
      registrations.splice(index, 1)
  }
  return api
}
function fireEvent(name: string, parameters: Record<string, unknown> = {}) {
  if (!ui5DynamicPageMetadata.getEvent(name))
    return api
  const eventParameters = Object.freeze({ ...parameters })
  const event = {
    type: name,
    target: api,
    parameters: eventParameters,
    getId: () => name,
    getSource: () => api,
    getParameters: () => eventParameters,
    getParameter: (parameterName: string) => eventParameters[parameterName],
  } as Ui5DynamicPageEvent | Ui5DynamicPageBreakpointChangeEvent
  if (name === 'pinnedStateChange')
    emit('pinnedStateChange', event as Ui5DynamicPageEvent)
  else if (name === 'breakpointChange')
    emit('breakpointChange', event as Ui5DynamicPageBreakpointChangeEvent)
  const registrations = listenersFor(name)
  for (const registration of [...registrations]) {
    registration.handler.call(registration.listener ?? api, event, registration.data)
    if (registration.once)
      detachEvent(name, registration.data, registration.handler, registration.listener)
  }
  return api
}
function firePinnedStateChange(parameters: { pinned: boolean }) {
  fireEvent('pinnedStateChange', parameters)
  return api
}
function dispatchPinnedStateChange(pinned: boolean) {
  firePinnedStateChange({ pinned })
  return api
}
function fireBreakpointChange(parameters: { currentRange: Ui5DynamicPageMediaRange, currentWidth: number }) {
  fireEvent('breakpointChange', parameters)
  return api
}
function attachPinnedStateChange(handler: Ui5DynamicPageEventHandler<Ui5DynamicPageEvent>, listener?: unknown): Ui5DynamicPagePublicApi
function attachPinnedStateChange(data: unknown, handler: Ui5DynamicPageEventHandler<Ui5DynamicPageEvent>, listener?: unknown): Ui5DynamicPagePublicApi
function attachPinnedStateChange(...args: unknown[]) {
  return attachEvent('pinnedStateChange', ...args)
}
function detachPinnedStateChange(handler: Ui5DynamicPageEventHandler<Ui5DynamicPageEvent>, listener?: unknown): Ui5DynamicPagePublicApi
function detachPinnedStateChange(data: unknown, handler: Ui5DynamicPageEventHandler<Ui5DynamicPageEvent>, listener?: unknown): Ui5DynamicPagePublicApi
function detachPinnedStateChange(...args: unknown[]) {
  return detachEvent('pinnedStateChange', ...args)
}
function attachBreakpointChange(handler: Ui5DynamicPageEventHandler<Ui5DynamicPageBreakpointChangeEvent>, listener?: unknown): Ui5DynamicPagePublicApi
function attachBreakpointChange(data: unknown, handler: Ui5DynamicPageEventHandler<Ui5DynamicPageBreakpointChangeEvent>, listener?: unknown): Ui5DynamicPagePublicApi
function attachBreakpointChange(...args: unknown[]) {
  return attachEvent('breakpointChange', ...args)
}
function detachBreakpointChange(handler: Ui5DynamicPageEventHandler<Ui5DynamicPageBreakpointChangeEvent>, listener?: unknown): Ui5DynamicPagePublicApi
function detachBreakpointChange(data: unknown, handler: Ui5DynamicPageEventHandler<Ui5DynamicPageBreakpointChangeEvent>, listener?: unknown): Ui5DynamicPagePublicApi
function detachBreakpointChange(...args: unknown[]) {
  return detachEvent('breakpointChange', ...args)
}
function onPinButtonClick(event: MouseEvent) {
  if (!(event.target instanceof Element) || !event.target.closest('.sapFDynamicPageHeaderPinButton'))
    return
  if (!values.headerExpanded || preserveHeaderState.value || !headerFitsDynamicPageLimit.value)
    return
  event.preventDefault()
  event.stopPropagation()
  const pinned = !values.headerPinned
  setHeaderPinned(pinned)
  dispatchPinnedStateChange(pinned)
  void nextTick(() => root.value?.querySelector<HTMLElement>('.sapFDynamicPageHeaderPinButton')?.focus({ preventScroll: true }))
}
function toggleHeader(event: MouseEvent) {
  if (event.target instanceof Element && event.target.closest('button, input, select, textarea, a, [role="button"]'))
    return
  toggleHeaderFromTitle()
}
function toggleHeaderFromTitle() {
  if (values.toggleHeaderOnTitleClick && hasTitle.value && hasHeader.value) {
    if (isHeaderPinned.value) {
      setHeaderPinned(false)
      dispatchPinnedStateChange(false)
    }
    setProperty('headerExpanded', !values.headerExpanded)
  }
}
async function toggleHeaderByIndicator() {
  if (!values.toggleHeaderOnTitleClick || !hasTitle.value || !hasHeader.value)
    return
  if (isHeaderPinned.value) {
    setHeaderPinned(false)
    dispatchPinnedStateChange(false)
  }
  setProperty('headerExpanded', !values.headerExpanded)
  await nextTick()
  root.value?.querySelector<HTMLButtonElement>('.sapFDynamicPageToggleHeaderIndicator:not(.sapUiHidden)')?.focus()
}
function setVisualIndicatorHover(hovered: boolean) {
  root.value?.classList.toggle('sapFDynamicPageTitleForceHovered', hovered)
}
function onContentScroll() {
  const scroller = contentWrapper.value
  if (!scroller || !hasHeader.value || isHeaderPinned.value || preserveHeaderState.value)
    return
  const snappingHeight = getSnappingHeight()
  const maxScrollPosition = scroller.scrollHeight - scroller.clientHeight
  const scrollTop = scroller.scrollTop
  const canSnapOnScroll = snappingHeight > 0 && maxScrollPosition > snappingHeight
  if (values.headerExpanded && canSnapOnScroll && scrollTop >= snappingHeight) {
    Object.assign(values, { headerExpanded: false })
    emit('update:headerExpanded', false)
  }
  else if (!values.headerExpanded && canSnapOnScroll && (scrollTop === 0 || scrollTop < snappingHeight)) {
    Object.assign(values, { headerExpanded: true })
    emit('update:headerExpanded', true)
  }
}
function getSnappingHeight() {
  const header = root.value?.querySelector<HTMLElement>('.sapFDynamicPageHeader')
  const headerHeight = header?.getBoundingClientRect().height || header?.scrollHeight || 0
  return Math.max(0, Math.ceil(headerHeight) - HEADER_CONTENT_PADDING_BOTTOM)
}
function canSnapHeaderOnScroll() {
  const scroller = contentWrapper.value
  const snappingHeight = getSnappingHeight()
  return Boolean(scroller && snappingHeight > 0 && scroller.scrollHeight - scroller.clientHeight > snappingHeight)
}
function syncHeaderExpandedScroll(expanded: boolean, initialState = false) {
  const scroller = contentWrapper.value
  if (!scroller || !hasHeader.value || isHeaderPinned.value)
    return
  if (expanded) {
    headerHiddenWithoutScroll.value = false
    if (!preserveHeaderState.value && canSnapHeaderOnScroll() && scroller.scrollTop >= getSnappingHeight())
      scroller.scrollTop = 0
    return
  }
  if (preserveHeaderState.value || !canSnapHeaderOnScroll()) {
    headerHiddenWithoutScroll.value = true
    return
  }
  headerHiddenWithoutScroll.value = false
  const snappingHeight = getSnappingHeight()
  scroller.scrollTop = snappingHeight ? snappingHeight + (initialState ? 0 : HEADER_CONTENT_PADDING_BOTTOM) : 0
}
function getSlot(name: 'title' | 'header' | 'footer' | 'landmarkInfo') {
  if (name !== 'landmarkInfo' && aggregationOverrides[name])
    return aggregationValues[name]
  return slots[name]?.()?.[0] ?? null
}
function landmarkInfo() {
  return aggregationOverrides.landmarkInfo ? aggregationValues.landmarkInfo : values.landmarkInfo ?? getSlot('landmarkInfo')
}
function getAggregation(name: Ui5DynamicPageAggregationName, defaultValue?: unknown) {
  const metadata = ui5DynamicPageMetadata.getAggregation(name)
  if (!metadata)
    throw new Error(`Unknown DynamicPage aggregation: ${name}`)
  let value: unknown
  if (name === 'title')
    value = aggregationOverrides.title ? aggregationValues.title : slots.title?.()?.[0] ?? null
  else if (name === 'header')
    value = aggregationOverrides.header ? aggregationValues.header : slots.header?.()?.[0] ?? null
  else if (name === 'content')
    value = aggregationOverrides.content ? aggregationValues.content : slots.default?.()?.[0] ?? null
  else if (name === 'footer')
    value = aggregationOverrides.footer ? aggregationValues.footer : slots.footer?.()?.[0] ?? null
  else if (name === 'landmarkInfo')
    value = landmarkInfo()
  else if (name === 'tooltip')
    value = tooltipAggregation.value
  else if (name === 'layoutData')
    value = aggregationValues.layoutData
  else
    value = aggregationValues[name]
  if (value == null && defaultValue !== undefined) {
    value = defaultValue
    aggregationValues[name] = value as never
    aggregationOverrides[name] = true
  }
  const result = value ?? defaultValue ?? (metadata.multiple ? [] : null)
  return metadata.multiple && Array.isArray(result) ? [...result] : result
}
function writeAggregation(name: Ui5DynamicPageAggregationName, value: unknown) {
  if (name === 'tooltip' && !aggregationOverrides.tooltip)
    aggregationValues.tooltip = values.tooltip
  aggregationValues[name] = value as never
  if (name === 'tooltip')
    values.tooltip = typeof value === 'string' ? value : null
  aggregationOverrides[name] = true
  emit(`update:${name}` as never, value as never)
  return api
}
function setAggregation(name: Ui5DynamicPageAggregationName, value: unknown, _suppressInvalidate = false) {
  const metadata = ui5DynamicPageMetadata.getAggregation(name)
  if (!metadata)
    throw new Error(`Unknown DynamicPage aggregation: ${name}`)
  if (metadata.multiple)
    throw new Error(`Use addAggregation or insertAggregation for multiple aggregation: ${name}`)
  if (getAggregation(name) === value)
    return api
  return writeAggregation(name, value)
}
function setLandmarkInfo(value: Ui5DynamicPageLandmarkInfo | Ui5DynamicPageAggregationValue) {
  return setAggregation('landmarkInfo', value)
}
function destroyAggregation(name: Ui5DynamicPageAggregationName, _suppressInvalidate = false) {
  const metadata = ui5DynamicPageMetadata.getAggregation(name)
  if (!metadata)
    throw new Error(`Unknown DynamicPage aggregation: ${name}`)
  const current = getAggregation(name)
  if (metadata.multiple ? !Array.isArray(current) || current.length === 0 : current == null)
    return api
  return writeAggregation(name, metadata.multiple ? [] : null)
}
function multipleAggregationValues(name: 'customData' | 'dependents' | 'dragDropConfig') {
  const value = getAggregation(name)
  return Array.isArray(value) ? value : []
}
function addAggregation(name: Ui5DynamicPageAggregationName, value: unknown, _suppressInvalidate = false) {
  const metadata = ui5DynamicPageMetadata.getAggregation(name)
  if (!metadata?.multiple)
    throw new Error(`DynamicPage aggregation is not multiple: ${name}`)
  if (!value)
    return api
  const items = [...multipleAggregationValues(name as 'customData' | 'dependents' | 'dragDropConfig')]
  const existingIndex = items.indexOf(value)
  if (existingIndex >= 0)
    items.splice(existingIndex, 1)
  items.push(value)
  return writeAggregation(name, items)
}
function insertAggregation(name: Ui5DynamicPageAggregationName, value: unknown, index: number, _suppressInvalidate = false) {
  const metadata = ui5DynamicPageMetadata.getAggregation(name)
  if (!metadata?.multiple)
    throw new Error(`DynamicPage aggregation is not multiple: ${name}`)
  if (!value)
    return api
  const items = [...multipleAggregationValues(name as 'customData' | 'dependents' | 'dragDropConfig')]
  items.splice(Math.max(0, Math.min(index, items.length)), 0, value)
  return writeAggregation(name, items)
}
function indexOfAggregation(name: Ui5DynamicPageAggregationName, value: unknown) {
  const metadata = ui5DynamicPageMetadata.getAggregation(name)
  if (!metadata)
    throw new Error(`Unknown DynamicPage aggregation: ${name}`)
  if (!metadata.multiple)
    return -2
  return multipleAggregationValues(name as 'customData' | 'dependents' | 'dragDropConfig').indexOf(value)
}
function removeAggregation(name: Ui5DynamicPageAggregationName, valueOrIndex?: unknown, _suppressInvalidate = false) {
  const metadata = ui5DynamicPageMetadata.getAggregation(name)
  if (!metadata)
    throw new Error(`Unknown DynamicPage aggregation: ${name}`)
  if (!metadata.multiple)
    throw new Error(`removeAggregation can only be used with multiple aggregations: ${name}`)
  const items = [...multipleAggregationValues(name as 'customData' | 'dependents' | 'dragDropConfig')]
  const index = typeof valueOrIndex === 'number'
    ? valueOrIndex
    : items.findIndex((item) => {
        if (item === valueOrIndex)
          return true
        if (typeof valueOrIndex === 'string' && typeof item === 'string')
          return item === valueOrIndex
        if (!item || typeof item !== 'object')
          return false
        const candidate = item as { getId?: () => string, props?: { id?: unknown } }
        return candidate.getId?.() === valueOrIndex || candidate.props?.id === valueOrIndex
      })
  if (index < 0 || index >= items.length)
    return null
  const [removed] = items.splice(index, 1)
  writeAggregation(name, items)
  return removed ?? null
}
function removeAllAggregation(name: Ui5DynamicPageAggregationName, _suppressInvalidate = false) {
  const metadata = ui5DynamicPageMetadata.getAggregation(name)
  if (!metadata)
    throw new Error(`Unknown DynamicPage aggregation: ${name}`)
  if (!metadata.multiple)
    throw new Error(`removeAllAggregation can only be used with multiple aggregations: ${name}`)
  const removed = [...multipleAggregationValues(name as 'customData' | 'dependents' | 'dragDropConfig')]
  if (!removed.length)
    return removed
  writeAggregation(name, [])
  return removed
}
function landmarkValue(part: 'Root' | 'Header' | 'Content' | 'Footer', field: 'Role' | 'Label') {
  const info = landmarkInfo() as (Record<string, unknown> & { props?: Record<string, unknown> }) | null
  if (!info)
    return undefined
  const getter = info[`get${part}${field}`]
  if (typeof getter === 'function')
    return getter.call(info)
  const property = `${part[0]!.toLowerCase()}${part.slice(1)}${field}`
  return info[property] ?? info.props?.[property] ?? info.props?.[`${part.toLowerCase()}-${field.toLowerCase()}`]
}
function headerContentLabel() {
  const info = landmarkInfo()
  const label = isVNode(info)
    ? info.props?.headerContentLabel ?? info.props?.['header-content-label']
    : info && typeof info === 'object' && 'headerContentLabel' in info ? info.headerContentLabel : undefined
  return typeof label === 'string' ? label : undefined
}
function ariaLandmarkRole(part: 'Root' | 'Header' | 'Content' | 'Footer') {
  const role = landmarkValue(part, 'Role')
  return typeof role === 'string' && role !== 'None' ? role.toLowerCase() : undefined
}
function ariaLandmarkLabel(part: 'Root' | 'Header' | 'Content' | 'Footer') {
  const role = landmarkValue(part, 'Role')
  const label = landmarkValue(part, 'Label')
  if (typeof label === 'string' && label)
    return label
  if (part === 'Header' && (!landmarkInfo() || (typeof role === 'string' && role !== 'None')))
    return root.value?.querySelector('.sapFDynamicPageTitle')?.textContent?.trim() || undefined
  return undefined
}
function landmarkTag(part: 'Header' | 'Footer') {
  return ariaLandmarkRole(part) ? 'div' : part === 'Header' ? 'header' : 'footer'
}
function getRange(width: number): Ui5DynamicPageMediaRange | null {
  if (width <= 0)
    return null
  if (width <= 600)
    return 'Phone'
  if (width <= 1024)
    return 'Tablet'
  if (width <= 1439)
    return 'Desktop'
  return 'DesktopExtraLarge'
}
function updateBreakpoint(width: number) {
  const nextRange = getRange(width)
  if (!nextRange || nextRange === currentRange)
    return
  currentRange = nextRange
  mediaRange.value = nextRange
  fireBreakpointChange({ currentRange: nextRange, currentWidth: Math.round(width) })
}
function updateMeasurements() {
  const page = root.value
  if (!page)
    return
  const rect = page.getBoundingClientRect()
  pageHeight.value = rect.height
  measuredHeaderHeight.value = page.querySelector<HTMLElement>('.sapFDynamicPageHeader')?.getBoundingClientRect().height ?? 0
  measuredTitleHeight.value = page.querySelector<HTMLElement>('.sapFDynamicPageTitleWrapper')?.getBoundingClientRect().height ?? 0
  measuredTitleContentHeight.value = page.querySelector<HTMLElement>('.sapFDynamicPageTitle')?.getBoundingClientRect().height || measuredTitleHeight.value
  const scroller = contentWrapper.value
  needsVerticalScroll.value = Boolean(scroller && scroller.scrollHeight > scroller.clientHeight)
  verticalScrollbarWidth.value = scroller ? scroller.offsetWidth - scroller.clientWidth : 0
  updateBreakpoint(rect.width)
}
onMounted(() => {
  applyUi5DocumentEnvironment()
  if (!root.value)
    return
  updateMeasurements()
  if (!values.headerExpanded)
    void nextTick(() => syncHeaderExpandedScroll(false, true))
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => updateMeasurements())
    resizeObserver.observe(root.value)
    const title = root.value.querySelector<HTMLElement>('.sapFDynamicPageTitleWrapper')
    const header = root.value.querySelector<HTMLElement>('.sapFDynamicPageHeaderWrapper')
    const headerContent = root.value.querySelector<HTMLElement>('.sapFDynamicPageHeader')
    const content = root.value.querySelector<HTMLElement>('.sapFDynamicPageContent')
    if (title)
      resizeObserver.observe(title)
    if (header)
      resizeObserver.observe(header)
    if (headerContent)
      resizeObserver.observe(headerContent)
    if (content)
      resizeObserver.observe(content)
  }
})
onUpdated(() => rebindBrowserEvents(root.value))
onBeforeUnmount(() => {
  rebindBrowserEvents(null)
  browserEventBindings.length = 0
  resizeObserver?.disconnect()
  if (scrollAnimationFrame !== undefined)
    cancelAnimationFrame(scrollAnimationFrame)
  scrollAnimationFrame = undefined
  scrollEndCallback = undefined
})
api = {
  getId: () => id.value,
  getDomRef: () => root.value,
  getFocusDomRef: () => root.value || null,
  getFocusInfo: () => ({ id: id.value }),
  applyFocusInfo(focusInfo?: Ui5DynamicPageFocusInfo) {
    focus(focusInfo)
    return api
  },
  getIdForLabel: () => id.value,
  getScrollDelegate: () => scrollDelegate,
  getMetadata: () => ui5DynamicPageMetadata,
  isA: name => ui5DynamicPageMetadata.isA(name),
  getModel: (modelName?: string) => modelContext.getModel(modelName),
  setModel(model: Ui5ModelInstance | null | undefined, modelName?: string) {
    modelContext.setModel(model, modelName)
    return api
  },
  hasModel: (modelName?: string) => modelContext.hasModel(modelName),
  getOwnModels: () => modelContext.getOwnModels(),
  getBindingContext: (modelName?: string) => modelContext.getBindingContext(modelName),
  setBindingContext,
  getBindingContextPath: (modelName?: string) => modelContext.getBindingContext(modelName)?.getPath(),
  getVisible: () => values.visible,
  setVisible: value => setProperty('visible', value),
  addStyleClass,
  removeStyleClass,
  hasStyleClass,
  toggleStyleClass,
  attachBrowserEvent,
  detachBrowserEvent,
  attachEvent: attachEvent as Ui5DynamicPagePublicApi['attachEvent'],
  attachEventOnce: attachEventOnce as Ui5DynamicPagePublicApi['attachEventOnce'],
  detachEvent: detachEvent as Ui5DynamicPagePublicApi['detachEvent'],
  fireEvent,
  attachPinnedStateChange,
  detachPinnedStateChange,
  firePinnedStateChange,
  attachBreakpointChange,
  detachBreakpointChange,
  fireBreakpointChange,
  getProperty,
  setProperty,
  getToggleHeaderOnTitleClick: () => values.toggleHeaderOnTitleClick,
  setToggleHeaderOnTitleClick: value => setProperty('toggleHeaderOnTitleClick', value),
  getShowFooter: () => values.showFooter,
  setShowFooter: value => setProperty('showFooter', value),
  getHeaderExpanded: () => values.headerExpanded,
  setHeaderExpanded: value => setProperty('headerExpanded', value),
  getHeaderPinned: () => values.headerPinned,
  setHeaderPinned,
  getPreserveHeaderStateOnScroll: () => values.preserveHeaderStateOnScroll,
  setPreserveHeaderStateOnScroll: value => setProperty('preserveHeaderStateOnScroll', value),
  getFitContent: () => values.fitContent,
  setFitContent: value => setProperty('fitContent', value),
  getBackgroundDesign: () => values.backgroundDesign,
  setBackgroundDesign: value => setProperty('backgroundDesign', value),
  getStickySubheaderProvider: () => getAssociation('stickySubheaderProvider') as string | null,
  setStickySubheaderProvider: value => setAssociation('stickySubheaderProvider', value),
  getTitle: () => getAggregation('title'),
  setTitle: value => setAggregation('title', value),
  getHeader: () => getAggregation('header'),
  setHeader: value => setAggregation('header', value),
  getContent: () => getAggregation('content'),
  setContent: value => setAggregation('content', value),
  getFooter: () => getAggregation('footer'),
  setFooter: value => setAggregation('footer', value),
  getLandmarkInfo: landmarkInfo,
  setLandmarkInfo,
  getAggregation,
  setAggregation,
  addAggregation,
  insertAggregation,
  removeAggregation,
  removeAllAggregation,
  indexOfAggregation,
  destroyAggregation,
  getAssociation,
  setAssociation,
  addAssociation,
  removeAssociation,
  removeAllAssociation,
  destroyTitle: () => destroyAggregation('title'),
  destroyHeader: () => destroyAggregation('header'),
  destroyContent: () => destroyAggregation('content'),
  destroyFooter: () => destroyAggregation('footer'),
  destroyLandmarkInfo: () => destroyAggregation('landmarkInfo'),
  getTooltip: () => getAggregation('tooltip') as Ui5DynamicPageAggregationValue | null,
  setTooltip: value => setAggregation('tooltip', value),
  getTooltip_AsString: () => typeof getAggregation('tooltip') === 'string' ? getAggregation('tooltip') as string : undefined,
  getTooltip_Text: () => {
    const tooltip = getAggregation('tooltip') as { getText?: () => unknown, props?: Record<string, unknown> } | string | null
    if (tooltip && typeof tooltip === 'object' && typeof tooltip.getText === 'function')
      return tooltip.getText()
    return typeof tooltip === 'object' && tooltip !== null && 'text' in (tooltip.props ?? {}) ? tooltip.props?.text : tooltip
  },
  destroyTooltip: () => destroyAggregation('tooltip'),
  getLayoutData: () => getAggregation('layoutData'),
  setLayoutData: value => setAggregation('layoutData', value),
  destroyLayoutData: () => destroyAggregation('layoutData'),
  getCustomData: () => getAggregation('customData') as readonly unknown[],
  addCustomData: (value, suppressInvalidate) => addAggregation('customData', value, suppressInvalidate),
  insertCustomData: (value, index, suppressInvalidate) => insertAggregation('customData', value, index, suppressInvalidate),
  removeCustomData: (valueOrIndex, suppressInvalidate) => removeAggregation('customData', valueOrIndex, suppressInvalidate),
  removeAllCustomData: () => removeAllAggregation('customData'),
  indexOfCustomData: value => indexOfAggregation('customData', value),
  getDependents: () => getAggregation('dependents') as readonly unknown[],
  addDependent: (value, suppressInvalidate) => addAggregation('dependents', value, suppressInvalidate),
  insertDependent: (value, index, suppressInvalidate) => insertAggregation('dependents', value, index, suppressInvalidate),
  removeDependent: (valueOrIndex, suppressInvalidate) => removeAggregation('dependents', valueOrIndex, suppressInvalidate),
  removeAllDependents: () => removeAllAggregation('dependents'),
  indexOfDependent: value => indexOfAggregation('dependents', value),
  getDragDropConfig: () => getAggregation('dragDropConfig') as readonly unknown[],
  addDragDropConfig: (value, suppressInvalidate) => addAggregation('dragDropConfig', value, suppressInvalidate),
  insertDragDropConfig: (value, index, suppressInvalidate) => insertAggregation('dragDropConfig', value, index, suppressInvalidate),
  removeDragDropConfig: (valueOrIndex, suppressInvalidate) => removeAggregation('dragDropConfig', valueOrIndex, suppressInvalidate),
  removeAllDragDropConfig: () => removeAllAggregation('dragDropConfig'),
  indexOfDragDropConfig: value => indexOfAggregation('dragDropConfig', value),
  focus,
}
defineExpose(withUi5ControlBase(api, ui5DynamicPageMetadata, { instance: getCurrentInstance(), modelContext }))
</script>

<template>
  <span v-if="!values.visible" :id="`sap-ui-invisible-${id}`" :data-sap-ui="`sap-ui-invisible-${id}`" aria-hidden="true" class="sapUiHiddenPlaceholder" />
  <article v-else v-bind="$attrs" :id="id" ref="root" :class="classes" :title="typeof tooltipAggregation === 'string' ? tooltipAggregation : undefined" :aria-roledescription="dynamicPageRoleDescription" :role="ariaLandmarkRole('Root')" :aria-label="ariaLandmarkLabel('Root')" tabindex="-1" @click="onPinButtonClick">
    <!-- DynamicPageRenderer: title wrapper with the DynamicPageTitle and, when preserved, the header. -->
    <component :is="landmarkTag('Header')" :id="`${id}-header`" class="sapContrastPlus sapFDynamicPageTitleWrapper" :class="{ sapFDynamicPageTitleSnapped: !values.headerExpanded, sapFDynamicPageTitleOnly: !hasHeader }" :style="needsVerticalScroll ? { right: `${verticalScrollbarWidth || 12}px` } : undefined" :role="ariaLandmarkRole('Header')" :aria-label="ariaLandmarkLabel('Header')" data-sap-ui-customfastnavgroup="true">
      <Ui5DynamicPagePartHost v-if="titlePart" :value="titlePart" :context="partContext" />
      <div v-else-if="hasTitle" :id="`${id}-title`" class="sapFDynamicPageTitle" @click="toggleHeader">
        <span :id="`${id}-title-focusSpan`" class="sapFDynamicPageTitleFocusSpan" role="button" :aria-expanded="values.headerExpanded" tabindex="0" @keydown.enter.prevent="toggleHeaderFromFocusSpan" @keydown.space.prevent="toggleHeaderFromFocusSpan" />
        <div v-if="$slots.breadcrumbs" class="sapFDynamicPageTitleTop sapFDynamicPageTitleTopBreadCrumbsOnly">
          <div class="sapFDynamicPageTitleTopLeft">
            <slot name="breadcrumbs" />
          </div>
        </div>
        <div :id="`${id}-title-main`" class="sapFDynamicPageTitleMain" :class="{ sapFDynamicPageTitleMainNoContent: !$slots.titleMainContent && !$slots.titleActions }">
          <div class="sapFDynamicPageTitleMainInner">
            <div :id="`${id}-title-left-inner`" class="sapFDynamicPageTitleMainHeading" style="flex-shrink: 1;">
              <div class="sapFDynamicPageTitleHeading-CTX sapFDynamicPageTitleMainHeadingInner">
                <AggregationRenderer :value="titleAggregation" />
              </div>
              <div v-if="$slots.titleContent" class="sapFDynamicPageTitleMainHeadingSnappedExpandContent" :class="values.headerExpanded ? 'sapFDynamicPageTitleMainExpandContentVisible' : 'sapFDynamicPageTitleMainSnapContentVisible'">
                <slot name="titleContent" />
              </div>
            </div>
            <div :id="`${id}-title-content`" class="sapFDynamicPageTitleMainContent sapFDynamicPageTitleContent-CTX" :class="{ sapFDynamicPageTitleMainContentHasContent: !!$slots.titleMainContent }" style="flex-shrink: 1.6;">
              <slot name="titleMainContent" />
            </div>
            <div :id="`${id}-title-mainActions`" class="sapFDynamicPageTitleMainActions" :class="{ sapFDynamicPageTitleMainActionsHasContent: !!$slots.titleActions }" style="flex-shrink: 1.6;">
              <slot name="titleActions" />
            </div>
          </div>
        </div>
        <Ui5Button
          :id="`${id}-title-expandBtn`"
          class="sapFDynamicPageToggleHeaderIndicator"
          :class="{ sapUiHidden: !showExpandButton }"
          icon="sap-icon://slim-arrow-down"
          type="Default"
          :tooltip="expandHeaderText"
          :aria-label="expandHeaderText"
          @press="toggleHeaderByIndicator"
          @mouseover="setVisualIndicatorHover(true)"
          @mouseout="setVisualIndicatorHover(false)"
        />
      </div>
      <div :id="`${id}-stickyPlaceholder`" ref="fixedHeaderTarget" :class="{ sapFDynamicPageHeaderHidden: preserveHeaderState && !values.headerExpanded }" :aria-hidden="preserveHeaderState ? !values.headerExpanded : undefined" :inert="preserveHeaderState && !values.headerExpanded" />
    </component>
    <div :id="`${id}-contentWrapper`" ref="contentWrapper" class="sapFDynamicPageContentWrapper" :class="`sapFDynamicPageContentWrapper${values.backgroundDesign}`" :style="{ paddingTop: `${measuredTitleHeight}px`, scrollPaddingTop: `${measuredTitleHeight}px` }" @scroll="onContentScroll">
      <div :id="`${id}-headerWrapper`" class="sapFDynamicPageHeaderWrapper" :class="{ sapFDynamicPageHeaderSolid: !values.headerExpanded }" :aria-hidden="!values.headerExpanded" :inert="!values.headerExpanded">
        <!-- Move the same header controls when pinning; retain their local state and focus. -->
        <Teleport :to="fixedHeaderTarget || 'body'" :disabled="!fixedHeaderTarget || !(preserveHeaderState || isHeaderPinned)">
          <Ui5DynamicPagePartHost v-if="headerPart" :value="headerPart" :context="partContext" />
          <section v-else-if="hasHeader" v-bind="headerSectionAttrs" :class="[headerSectionClasses, headerClasses]">
            <div class="sapFDynamicPageHeaderContent">
              <AggregationRenderer :value="headerAggregation" />
            </div>
            <Ui5Button :id="`${id}-header-collapseBtn`" class="sapFDynamicPageToggleHeaderIndicator" :class="{ sapUiHidden: !showCollapseButton }" icon="sap-icon://slim-arrow-up" type="Default" :tooltip="collapseHeaderText" :aria-label="collapseHeaderText" @press="toggleHeaderByIndicator" @mouseover="setVisualIndicatorHover(true)" @mouseout="setVisualIndicatorHover(false)" />
            <Ui5ToggleButton v-if="headerPinnableState" :id="`${id}-header-pinBtn`" class="sapFDynamicPageHeaderPinButton" :class="{ sapUiHidden: !values.headerExpanded }" :pressed="isHeaderPinned" :icon="isHeaderPinned ? 'sap-icon://pushpin-on' : 'sap-icon://pushpin-off'" :tooltip="isHeaderPinned ? unpinHeaderText : pinHeaderText" :aria-label="isHeaderPinned ? unpinHeaderText : pinHeaderText" :aria-controls="`${id}-header-section`" />
          </section>
        </Teleport>
      </div>
      <div :id="`${id}-content`" class="sapFDynamicPageContent" :class="{ 'ui5-dynamic-page-flow-content': !values.fitContent }" :role="ariaLandmarkRole('Content')" :aria-label="ariaLandmarkLabel('Content')">
        <div :id="`${id}-contentFitContainer`" :class="{ sapFDynamicPageContentFitContainer: values.fitContent, sapFDynamicPageContentFitContainerFooterVisible: hasFooter && values.showFooter }">
          <AggregationRenderer :value="contentAggregation" />
        </div>
      </div>
    </div>
    <component :is="landmarkTag('Footer')" v-if="hasFooter" :id="`${id}-footerWrapper`" class="sapContrast sapContrastPlus sapFDynamicPageFooter sapMFooter-CTX" :class="{ sapUiHidden: !values.showFooter }" :role="ariaLandmarkRole('Footer')" :aria-label="ariaLandmarkLabel('Footer')">
      <FooterRenderer :value="footerAggregation" />
    </component>
    <slot name="landmarkInfo" />
  </article>
</template>

<style scoped>
/* Keep scrollable headers and sticky descendants below the fixed title. */
.sapFDynamicPageContentWrapper {
  isolation: isolate;
}

/* The header must retain its measured height when content overflows the flex scroller. */
.sapFDynamicPageHeaderWrapper {
  flex-shrink: 0;
}

/* Keep natural content in flow so measuring overflow cannot change the page's intrinsic height. */
.ui5-dynamic-page-flow-content {
  display: flex;
  flex-direction: column;
}

.ui5-dynamic-page-flow-content > div {
  flex: 1 0 auto;
}
</style>
