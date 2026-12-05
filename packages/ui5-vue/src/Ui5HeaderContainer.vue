<script setup lang="ts">
import type { VNode, VNodeChild } from 'vue'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5HeaderContainerAggregation, Ui5HeaderContainerBackgroundDesign, Ui5HeaderContainerOrientation, Ui5HeaderContainerProperty, Ui5HeaderContainerProps, Ui5HeaderContainerPublicApi, Ui5HeaderContainerScrollEvent, Ui5HeaderContainerScrollEventHandler } from './ui5HeaderContainer'
import { useUi5ModelContext } from '@ui5-vue/core/ui5ModelContext'
import { computed, defineComponent, getCurrentInstance, h, nextTick, onMounted, onUnmounted, reactive, ref, shallowRef, toRaw, useId, useSlots, watch } from 'vue'
import Ui5Button from './Ui5Button.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { createUi5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import { isUi5CssSize } from './ui5CssSize'
import { isUi5MobileDevice } from './ui5Device'
import { getTooltipAsString, getTooltipText } from './ui5ElementTooltip'
import { useUi5HeaderContainerMessages } from './ui5HeaderContainerMessages'
import { ui5HeaderContainerMetadata } from './ui5HeaderContainerMetadata'
import { sapIconRegistry } from './ui5IconRegistry'
import Ui5LocalBusyIndicator from './Ui5LocalBusyIndicator.vue'
import { useUi5LocalBusyIndicatorTexts } from './ui5LocalBusyIndicatorMessages'
import { getRtlScrollPositions } from './utils/rtlScroll'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5HeaderContainerProps>(), {
  visible: true,
  blocked: false,
  busy: false,
  busyIndicatorDelay: 1000,
  busyIndicatorSize: 'Medium',
  fieldGroupIds: () => [],
  dependents: () => [],
  customData: () => [],
  dragDropConfig: () => [],
  orientation: 'Horizontal',
  backgroundDesign: 'Transparent',
  showDividers: true,
  showOverflowItem: true,
  scrollStep: 300,
  scrollStepByItem: 1,
  scrollTime: 500,
  gridLayout: false,
  snapToRow: false,
})

const emit = defineEmits<{
  'update:visible': [value: boolean]
  'update:blocked': [value: boolean]
  'update:busy': [value: boolean]
  'update:busyIndicatorDelay': [value: number]
  'update:busyIndicatorSize': [value: Ui5HeaderContainerProps['busyIndicatorSize']]
  'update:fieldGroupIds': [value: string[]]
  'update:orientation': [value: Ui5HeaderContainerOrientation]
  'update:backgroundDesign': [value: Ui5HeaderContainerBackgroundDesign]
  'update:showDividers': [value: boolean]
  'update:showOverflowItem': [value: boolean]
  'update:scrollStep': [value: number]
  'update:scrollStepByItem': [value: number]
  'update:scrollTime': [value: number]
  'update:width': [value: string | undefined]
  'update:height': [value: string | undefined]
  'update:gridLayout': [value: boolean]
  'update:snapToRow': [value: boolean]
  'update:ariaLabelledBy': [value: string[]]
  'update:tooltip': [value: Ui5ElementTooltip]
  'update:layoutData': [value: unknown]
  'update:customData': [value: unknown[]]
  'update:dragDropConfig': [value: unknown[]]
  'update:content': [value: VNodeChild[]]
  'scroll': [event: Ui5HeaderContainerScrollEvent]
}>()

const { label: busyLabel, valueText: busyValueText } = useUi5LocalBusyIndicatorTexts()

const root = ref<HTMLElement | null>(null)
const parent = shallowRef<unknown>(null)
const styleClasses = ref<string[]>([])
const modelContext = useUi5ModelContext()
const tooltipValue = shallowRef<Ui5ElementTooltip>(props.tooltip ?? null)
const layoutDataValue = shallowRef<unknown>(props.layoutData ?? null)
const dependents = shallowRef<unknown[]>([...(props.dependents ?? [])])
const customData = shallowRef<unknown[]>([...(props.customData ?? [])])
const dragDropConfig = shallowRef<unknown[]>([...(props.dragDropConfig ?? [])])
const fieldHelpDisplay = shallowRef<unknown>(props.fieldHelpDisplay ?? null)
const visible = ref(props.visible)
const busyIndicatorVisible = ref(false)
let busyIndicatorTimer: ReturnType<typeof setTimeout> | undefined
let focusBeforeBusy: HTMLElement | null = null
let restoreBusyFocus = false
const state = reactive({
  orientation: props.orientation,
  backgroundDesign: props.backgroundDesign,
  showDividers: props.showDividers,
  showOverflowItem: props.showOverflowItem,
  scrollStep: props.scrollStep,
  scrollStepByItem: props.scrollStepByItem,
  scrollTime: props.scrollTime,
  width: props.width,
  height: props.height,
  gridLayout: props.gridLayout,
  snapToRow: props.snapToRow,
  blocked: props.blocked,
  busy: props.busy,
  busyIndicatorDelay: props.busyIndicatorDelay,
  busyIndicatorSize: props.busyIndicatorSize,
  fieldGroupIds: [...(props.fieldGroupIds ?? [])],
})
const viewport = ref<HTMLElement | null>(null)
const slots = useSlots()
const contentOverride = shallowRef<VNodeChild[] | null>(props.content ? [...props.content] : null)
const HeaderContainerItem = defineComponent({
  props: { vnode: { type: Object, required: true }, position: { type: Number, required: true }, setSize: { type: Number, required: true }, labelledBy: { type: String, default: undefined }, hidden: { type: Boolean, default: false }, tabbable: { type: Boolean, default: false } },
  setup(itemProps) {
    // HeaderContainerItemContainer renderer; ItemNavigation keeps one item in the tab chain (roving tabindex).
    return () => h('div', { 'class': ['sapMHdrCntrItemCntr sapMHrdrCntrInner', itemProps.hidden && 'sapMHdrCntrOverflowHidden'], 'tabindex': itemProps.tabbable ? 0 : -1, 'role': 'option', 'aria-setsize': itemProps.setSize, 'aria-posinset': itemProps.position, 'aria-labelledby': itemProps.labelledBy }, [itemProps.vnode as VNode])
  },
})
const slotItems = computed(() => contentOverride.value ?? slots.default?.() ?? [])
const generatedId = useId()
const id = computed(() => props.id || `ui5-header-container-${generatedId}`)
const horizontal = computed(() => state.orientation === 'Horizontal')
const canBack = ref(false)
const focusedItemIndex = ref(0)
// HeaderContainer#init: desktop renders Button arrows, phone/tablet render Icon arrows.
const desktop = typeof navigator === 'undefined' || !isUi5MobileDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints > 0)
function onItemFocusIn(event: FocusEvent) {
  const item = (event.target as Element | null)?.closest<HTMLElement>('.sapMHdrCntrItemCntr')
  const items = viewport.value ? [...viewport.value.querySelectorAll<HTMLElement>('.sapMHdrCntrItemCntr')] : []
  const index = item ? items.indexOf(item) : -1
  if (index >= 0)
    focusedItemIndex.value = index
}
const canForward = ref(false)
const hiddenOverflowItems = ref<number[]>([])
const labelledBy = ref([...(props.ariaLabelledBy || [])])
const messages = useUi5HeaderContainerMessages()
let scrollAnimationFrame: number | undefined
const rootClasses = computed(() => [
  'sapMHdrCntr',
  state.orientation,
  state.snapToRow && 'sapMHdrCntrSnapToRow',
  state.showDividers && 'sapMHrdrCntrDvdrs',
  canBack.value && (horizontal.value ? 'sapMHrdrLeftPadding' : 'sapMHrdrTopPadding'),
  canForward.value && (horizontal.value ? 'sapMHrdrRightPadding' : 'sapMHrdrBottomPadding'),
  busyIndicatorVisible.value && 'sapUiLocalBusy',
])
const scrollAreaClasses = computed(() => ['sapMHdrCntrCntr', state.orientation, `sapMHdrCntrBG${state.backgroundDesign}`])
const rootStyle = computed(() => ({ width: state.width || (horizontal.value ? '100%' : 'auto'), height: state.height || (horizontal.value ? 'auto' : '100%') }))
let api!: Ui5HeaderContainerPublicApi
const scrollHandlers: Array<{ handler: Ui5HeaderContainerScrollEventHandler, data: unknown, listener: unknown }> = []
const styleClassApi = createUi5ControlStyleClassApi(
  () => styleClasses.value,
  value => styleClasses.value = value,
  () => root.value,
  () => api,
)

function setTooltip(value: Ui5ElementTooltip) {
  const normalized = toRaw(value ?? null)
  if (Object.is(tooltipValue.value, normalized))
    return api
  setManagedChildParent(normalized, api, 'tooltip')
  setManagedChildParent(tooltipValue.value, null, 'tooltip')
  tooltipValue.value = normalized
  emit('update:tooltip', normalized)
  return api
}
function setManagedChildParent(value: unknown, parent: Ui5HeaderContainerPublicApi | null, aggregationName: 'tooltip' | 'layoutData' | Ui5HeaderContainerChildList) {
  if (!value || typeof value !== 'object')
    return
  const child = toRaw(value) as { getParent?: () => unknown, setParent?: (parent: unknown, aggregationName?: string, suppressInvalidate?: boolean) => unknown }
  const currentParent = child.getParent?.()
  if (parent && currentParent && currentParent !== api)
    throw new Error(`${aggregationName} already belongs to another parent`)
  if (!parent && currentParent !== api)
    return
  child.setParent?.(parent, parent ? aggregationName : undefined, true)
}
function setLayoutData(value: unknown) {
  const next = toRaw(value ?? null)
  if (Object.is(layoutDataValue.value, next))
    return api
  setManagedChildParent(next, api, 'layoutData')
  setManagedChildParent(layoutDataValue.value, null, 'layoutData')
  layoutDataValue.value = next
  emit('update:layoutData', next)
  return api
}
function getDependents() {
  return getChildList('dependents')
}
function addDependent(value: unknown) {
  return addChild('dependents', value)
}
function indexOfDependent(value: unknown) {
  return indexOfChild('dependents', value)
}
function insertDependent(value: unknown, index: number) {
  return insertChild('dependents', value, index)
}
function removeDependent(value: unknown | number) {
  return removeChild('dependents', value)
}
function removeAllDependents() {
  return removeAllChildren('dependents')
}
function destroyDependents() {
  destroyChildren('dependents')
  return api
}
type Ui5HeaderContainerChildList = 'dependents' | 'customData' | 'dragDropConfig'
function childListRef(name: Ui5HeaderContainerChildList) {
  return name === 'dependents' ? dependents : name === 'customData' ? customData : dragDropConfig
}
function getChildList(name: Ui5HeaderContainerChildList) {
  return [...childListRef(name).value]
}
function setChildList(name: Ui5HeaderContainerChildList, next: unknown[]) {
  const target = childListRef(name)
  const previous = target.value
  const rawNext = next.filter(value => value != null).map(value => toRaw(value as object))
  rawNext.forEach(child => setManagedChildParent(child, api, name))
  previous.forEach((child) => {
    if (!rawNext.includes(child as object))
      setManagedChildParent(child, null, name)
  })
  target.value = rawNext
  emit(`update:${name}` as never, [...rawNext] as never)
  return api
}
function addChild(name: Ui5HeaderContainerChildList, value: unknown) {
  if (value != null && !childListRef(name).value.includes(toRaw(value)))
    setChildList(name, [...getChildList(name), value])
  return api
}
function insertChild(name: Ui5HeaderContainerChildList, value: unknown, index: number) {
  if (value == null)
    return api
  const next = getChildList(name)
  const existing = next.indexOf(toRaw(value))
  if (existing >= 0)
    next.splice(existing, 1)
  next.splice(Math.max(0, Math.min(next.length, Number.isFinite(index) ? Math.trunc(index) : next.length)), 0, value)
  return setChildList(name, next)
}
function indexOfChild(name: Ui5HeaderContainerChildList, value: unknown) {
  return childListRef(name).value.indexOf(toRaw(value))
}
function removeChild(name: Ui5HeaderContainerChildList, value: unknown | number) {
  const next = getChildList(name)
  const index = typeof value === 'number' ? value : next.indexOf(toRaw(value))
  if (!Number.isInteger(index) || index < 0 || index >= next.length)
    return null
  const [removed] = next.splice(index, 1)
  setChildList(name, next)
  return removed ?? null
}
function removeAllChildren(name: Ui5HeaderContainerChildList) {
  const previous = getChildList(name)
  setChildList(name, [])
  return previous
}
function destroyChildren(name: Ui5HeaderContainerChildList) {
  removeAllChildren(name).forEach((child) => {
    if (child && typeof child === 'object' && 'destroy' in child && typeof child.destroy === 'function')
      child.destroy()
  })
  return api
}
function getAggregation(name: Ui5HeaderContainerAggregation, defaultValue?: unknown) {
  const value = name === 'content'
    ? getContent()
    : name === 'tooltip'
      ? tooltipValue.value
      : name === 'layoutData'
        ? layoutDataValue.value
        : getChildList(name)
  return value ?? defaultValue ?? null
}
function setAggregation(name: Ui5HeaderContainerAggregation, value: unknown) {
  if (name === 'content')
    return setContent(Array.isArray(value) ? value as VNodeChild[] : value == null ? [] : [value as VNodeChild])
  if (name === 'tooltip')
    return setTooltip(value as Ui5ElementTooltip)
  if (name === 'layoutData')
    return setLayoutData(value)
  return setChildList(name, Array.isArray(value) ? value : value == null ? [] : [value])
}
function destroyAggregation(name: Ui5HeaderContainerAggregation) {
  if (name === 'content')
    return api.destroyContent()
  if (name === 'tooltip')
    return destroyTooltip()
  if (name === 'layoutData')
    return api.destroyLayoutData()
  return destroyChildren(name)
}
function addAggregation(name: Ui5HeaderContainerAggregation, value: unknown) {
  if (name === 'content')
    return addContent(value as VNodeChild)
  if (name === 'tooltip' || name === 'layoutData')
    throw new Error(`Aggregation "${name}" is not multiple in sap.m.HeaderContainer`)
  return addChild(name, value)
}
function insertAggregation(name: Ui5HeaderContainerAggregation, value: unknown, index: number) {
  if (name === 'content')
    return insertContent(value as VNodeChild, index)
  if (name === 'tooltip' || name === 'layoutData')
    throw new Error(`Aggregation "${name}" is not multiple in sap.m.HeaderContainer`)
  return insertChild(name, value, index)
}
function removeAggregation(name: Ui5HeaderContainerAggregation, value: unknown | number) {
  if (name === 'content')
    return removeContent(value as VNodeChild | number)
  if (name === 'tooltip' || name === 'layoutData') {
    if (value !== 0 && value !== getAggregation(name))
      return null
    const previous = getAggregation(name)
    setAggregation(name, null)
    return previous
  }
  return removeChild(name, value)
}
function removeAllAggregation(name: Ui5HeaderContainerAggregation) {
  if (name === 'content')
    return removeAllContent()
  if (name === 'tooltip' || name === 'layoutData') {
    const previous = getAggregation(name)
    setAggregation(name, null)
    return previous == null ? [] : [previous]
  }
  return removeAllChildren(name)
}
function indexOfAggregation(name: Ui5HeaderContainerAggregation, value: unknown) {
  if (name === 'content')
    return indexOfContent(value as VNodeChild)
  if (name === 'tooltip' || name === 'layoutData')
    return getAggregation(name) === value ? 0 : -1
  return indexOfChild(name, value)
}
function destroyTooltip() {
  const current = tooltipValue.value
  setTooltip(null)
  if (current && typeof current !== 'string')
    current.destroy?.()
  return api
}

function updateOverflow() {
  const el = viewport.value
  if (!el)
    return
  const horizontalOverflow = el.scrollWidth > el.clientWidth + 1
  const verticalOverflow = el.scrollHeight > el.clientHeight + 1
  const isRtl = horizontal.value && getComputedStyle(el).direction === 'rtl'
  const rtlPositions = isRtl ? getRtlScrollPositions(el) : undefined
  canBack.value = horizontal.value ? (rtlPositions ? rtlPositions.right > 1 : el.scrollLeft > 1) : el.scrollTop > 1
  canForward.value = horizontal.value
    ? horizontalOverflow && (rtlPositions ? rtlPositions.left > 1 : el.scrollLeft + el.clientWidth < el.scrollWidth - 1)
    : verticalOverflow && el.scrollTop + el.clientHeight < el.scrollHeight - 1
  if (state.showOverflowItem) {
    hiddenOverflowItems.value = []
    return
  }
  const viewportRect = el.getBoundingClientRect()
  const rtl = horizontal.value && getComputedStyle(el).direction === 'rtl'
  const items = [...el.querySelectorAll<HTMLElement>('.sapMHdrCntrItemCntr')]
  const overflowIndex = items.findIndex((item) => {
    const rect = item.getBoundingClientRect()
    if (horizontal.value)
      return rtl ? rect.left < viewportRect.left && rect.right > viewportRect.left : rect.right > viewportRect.right && rect.left < viewportRect.right
    return rect.bottom > viewportRect.bottom && rect.top < viewportRect.bottom
  })
  hiddenOverflowItems.value = overflowIndex < 0 ? [] : items.slice(overflowIndex).map((_, index) => overflowIndex + index)
}
function cancelScrollAnimation() {
  if (scrollAnimationFrame !== undefined) {
    cancelAnimationFrame(scrollAnimationFrame)
    scrollAnimationFrame = undefined
  }
}
function scrollBy(el: HTMLElement, amount: number, isHorizontal: boolean, duration: number) {
  cancelScrollAnimation()
  if (duration <= 0) {
    el.scrollBy(isHorizontal ? { left: amount, behavior: 'auto' } : { top: amount, behavior: 'auto' })
    return
  }

  const startPosition = isHorizontal ? el.scrollLeft : el.scrollTop
  let startTime: number | undefined
  const animate = (time: number) => {
    startTime ??= time
    const progress = Math.min(1, (time - startTime) / duration)
    const eased = 0.5 - Math.cos(Math.PI * progress) / 2
    if (isHorizontal)
      el.scrollLeft = startPosition + amount * eased
    else
      el.scrollTop = startPosition + amount * eased
    if (progress === 1) {
      scrollAnimationFrame = undefined
      return
    }
    scrollAnimationFrame = requestAnimationFrame(animate)
  }
  scrollAnimationFrame = requestAnimationFrame(animate)
}
function scroll(direction: 'backward' | 'forward') {
  const el = viewport.value
  if (!el)
    return api
  let amount = state.scrollStep
  if (state.scrollStepByItem > 0) {
    const items = [...el.querySelectorAll<HTMLElement>('.sapMHdrCntrItemCntr')]
    const viewportRect = el.getBoundingClientRect()
    const rtl = horizontal.value && getComputedStyle(el).direction === 'rtl'
    const start = (rect: DOMRect) => horizontal.value ? (rtl ? viewportRect.right - rect.right : rect.left - viewportRect.left) : rect.top - viewportRect.top
    const end = (rect: DOMRect) => horizontal.value ? (rtl ? viewportRect.right - rect.left : rect.right - viewportRect.left) : rect.bottom - viewportRect.top
    const currentIndex = items.findIndex(item => end(item.getBoundingClientRect()) > 0)
    if (items.length && currentIndex >= 0) {
      const targetIndex = Math.max(0, Math.min(items.length - 1, currentIndex + (direction === 'forward' ? state.scrollStepByItem : -state.scrollStepByItem)))
      amount = start(items[targetIndex]!.getBoundingClientRect()) + (targetIndex === 0 ? 0 : 10)
      if (rtl)
        amount *= -1
      if (amount === 0 && ((direction === 'forward' && canForward.value) || (direction === 'backward' && canBack.value)))
        amount = (direction === 'forward' ? 1 : -1) * state.scrollStep
    }
  }
  scrollBy(el, amount, horizontal.value, state.scrollTime)
  nextTick(updateOverflow)
  fireScroll()
  return api
}
function onKeydown(event: KeyboardEvent) {
  if (busyIndicatorVisible.value || state.blocked)
    return
  if (!viewport.value || !(event.target instanceof Element) || !viewport.value.contains(event.target))
    return
  const item = event.target.closest<HTMLElement>('.sapMHdrCntrItemCntr')
  if (item && event.target === item) {
    const items = [...viewport.value.querySelectorAll<HTMLElement>('.sapMHdrCntrItemCntr')]
    const index = items.indexOf(item)
    if (event.key === 'Home' || event.key === 'End') {
      const target = event.key === 'Home' ? items[0] : items.at(-1)
      if (target) {
        event.preventDefault()
        target.focus()
      }
      return
    }
    const rtl = getComputedStyle(viewport.value).direction === 'rtl'
    const nextKey = rtl ? 'ArrowLeft' : 'ArrowRight'
    const previousKey = rtl ? 'ArrowRight' : 'ArrowLeft'
    const isNext = event.key === nextKey || event.key === 'ArrowDown'
    const isPrevious = event.key === previousKey || event.key === 'ArrowUp'
    if (isNext || isPrevious) {
      event.preventDefault()
      const nextIndex = index + (isNext ? 1 : -1)
      const next = items[nextIndex]
      if (next)
        next.focus()
      else
        scroll(isNext ? 'forward' : 'backward')
      return
    }
  }
  if (event.key === 'Home' || event.key === 'End') {
    const items = [...viewport.value.querySelectorAll<HTMLElement>('.sapMHdrCntrItemCntr')]
    const item = event.key === 'Home' ? items[0] : items.at(-1)
    if (!item)
      return
    const focusTarget = item.querySelector<HTMLElement>('a[href],button:not(:disabled),input:not(:disabled),select:not(:disabled),textarea:not(:disabled),[tabindex]:not([tabindex="-1"])') ?? item
    event.preventDefault()
    focusTarget.focus()
    return
  }
  const forwardKey = horizontal.value ? 'ArrowRight' : 'ArrowDown'
  const backwardKey = horizontal.value ? 'ArrowLeft' : 'ArrowUp'
  if (event.key !== forwardKey && event.key !== backwardKey)
    return
  if (!event.target.closest('.sapMHdrCntrItemCntr'))
    return
  const canScroll = event.key === forwardKey ? canForward.value : canBack.value
  if (!canScroll)
    return
  event.preventDefault()
  scroll(event.key === forwardKey ? 'forward' : 'backward')
}
function update<K extends Exclude<Ui5HeaderContainerProperty, 'visible'>>(key: K, value: Ui5HeaderContainerProps[K]) {
  if (Object.is(state[key], value))
    return api
  state[key] = (key === 'fieldGroupIds' && Array.isArray(value) ? [...value] : value) as never
  if (key === 'showOverflowItem' && value === true)
    hiddenOverflowItems.value = []
  emit(`update:${key}` as never, value as never)
  return api
}
function setAriaLabelledBy(value: string[]) {
  labelledBy.value = [...value]
  emit('update:ariaLabelledBy', [...value])
  return api
}
function getProperty(name: Ui5HeaderContainerProperty) {
  if (!ui5HeaderContainerMetadata.getManagedProperty(name))
    throw new Error(`Property "${name}" does not exist in ${api}.`)
  return name === 'visible' ? visible.value : name === 'fieldGroupIds' ? [...state.fieldGroupIds] : state[name as Exclude<Ui5HeaderContainerProperty, 'visible'>]
}
function setProperty(name: Ui5HeaderContainerProperty, value: unknown) {
  const metadata = ui5HeaderContainerMetadata.getManagedProperty(name)
  if (!metadata)
    throw new Error(`Property "${name}" does not exist in ${api}.`)
  const normalized = value ?? ui5HeaderContainerMetadata.getPropertyDefaults()[name]
  const validEnums: Partial<Record<Ui5HeaderContainerProperty, readonly unknown[]>> = {
    orientation: ['Horizontal', 'Vertical'],
    backgroundDesign: ['Transparent', 'Solid', 'Translucent'],
    busyIndicatorSize: ['Small', 'Medium', 'Large', 'Auto', 'Section'],
  }
  if (validEnums[name]?.includes(normalized) === false)
    throw new TypeError(`Property "${name}" of sap.m.HeaderContainer has an invalid ${metadata.type}`)
  if (metadata.type === 'boolean' && typeof normalized !== 'boolean')
    throw new TypeError(`Property "${name}" of sap.m.HeaderContainer must be a boolean`)
  if (metadata.type === 'int' && (typeof normalized !== 'number' || !Number.isInteger(normalized)))
    throw new TypeError(`Property "${name}" of sap.m.HeaderContainer must be an integer`)
  if (name === 'fieldGroupIds' && (!Array.isArray(normalized) || !normalized.every(id => typeof id === 'string')))
    throw new TypeError('Property "fieldGroupIds" of sap.m.HeaderContainer must be an array of strings')
  if (metadata.type === 'sap.ui.core.CSSSize' && normalized != null && !isUi5CssSize(String(normalized)))
    throw new TypeError(`Property "${name}" of sap.m.HeaderContainer must be sap.ui.core.CSSSize`)
  if (name === 'visible') {
    if (typeof normalized !== 'boolean')
      throw new TypeError('Property "visible" of sap.m.HeaderContainer must be a boolean')
    if (visible.value === normalized)
      return api
    visible.value = normalized as boolean
    emit('update:visible', visible.value)
    return api
  }
  return update(name as Exclude<Ui5HeaderContainerProperty, 'visible'>, normalized as never)
}
function getContent() {
  return [...(contentOverride.value ?? slots.default?.() ?? [])]
}
function setContent(value: VNodeChild[]) {
  contentOverride.value = [...value]
  emit('update:content', [...contentOverride.value])
  return api
}
function addContent(content: VNodeChild) {
  return setContent([...getContent(), content])
}
function insertContent(content: VNodeChild, index: number) {
  const next = getContent()
  next.splice(Math.max(0, Math.min(index, next.length)), 0, content)
  return setContent(next)
}
function removeContent(content: VNodeChild | number) {
  const next = getContent()
  const index = typeof content === 'number' ? content : next.indexOf(content)
  if (index < 0 || index >= next.length)
    return null
  const [removed] = next.splice(index, 1)
  setContent(next)
  return removed ?? null
}
function removeAllContent() {
  const previous = getContent()
  setContent([])
  return previous
}
function indexOfContent(content: VNodeChild) {
  return getContent().indexOf(content)
}
function attachScroll(dataOrHandler: unknown, handlerOrListener?: unknown, explicitListener?: unknown) {
  const handler = typeof dataOrHandler === 'function' ? dataOrHandler : handlerOrListener
  if (typeof handler !== 'function')
    throw new TypeError('attachScroll requires an event handler.')
  const data = typeof dataOrHandler === 'function' ? undefined : dataOrHandler
  const listener = typeof dataOrHandler === 'function'
    ? (handlerOrListener ?? api)
    : (explicitListener ?? api)
  scrollHandlers.push({ handler: handler as Ui5HeaderContainerScrollEventHandler, data, listener })
  return api
}
function detachScroll(handler: Ui5HeaderContainerScrollEventHandler, listener: unknown = api) {
  const index = scrollHandlers.findIndex(entry => entry.handler === handler && entry.listener === listener)
  if (index >= 0)
    scrollHandlers.splice(index, 1)
  return api
}
function fireScroll() {
  const parameters = Object.freeze({})
  let defaultPrevented = false
  const event: Ui5HeaderContainerScrollEvent = Object.freeze({
    type: 'scroll',
    target: api,
    parameters,
    getSource: () => api,
    getId: () => 'scroll',
    getParameters: () => parameters,
    preventDefault: () => defaultPrevented = true,
    isDefaultPrevented: () => defaultPrevented,
  })
  emit('scroll', event)
  for (const entry of [...scrollHandlers])
    entry.handler.call(entry.listener, event, entry.data)
  return api
}
api = {
  ...styleClassApi,
  getId: () => id.value,
  getParent: () => parent.value,
  setParent(value) {
    parent.value = value
    return api
  },
  getDomRef: () => root.value,
  getVisible: () => visible.value,
  setVisible: (value) => {
    visible.value = value
    emit('update:visible', value)
    return api
  },
  getProperty,
  setProperty,
  getMetadata: () => ui5HeaderContainerMetadata,
  isA: name => ui5HeaderContainerMetadata.isA(name),
  toString: () => `Element sap.m.HeaderContainer#${id.value}`,
  getAccessibilityInfo: () => null,
  getBlocked: () => state.blocked,
  setBlocked: value => setProperty('blocked', value),
  getBusy: () => state.busy,
  setBusy: value => setProperty('busy', value),
  isBusy: () => state.busy,
  getBusyIndicatorDelay: () => state.busyIndicatorDelay,
  setBusyIndicatorDelay: value => setProperty('busyIndicatorDelay', value),
  getBusyIndicatorSize: () => state.busyIndicatorSize,
  setBusyIndicatorSize: value => setProperty('busyIndicatorSize', value),
  getFieldGroupIds: () => [...state.fieldGroupIds],
  setFieldGroupIds: value => setProperty('fieldGroupIds', value),
  checkFieldGroupIds(ids) {
    const expected = typeof ids === 'string' ? ids.split(',').filter(Boolean) : ids
    return expected ? expected.every(id => state.fieldGroupIds.includes(id)) : state.fieldGroupIds.length > 0
  },
  getModel: modelContext.getModel,
  setModel(model, modelName) {
    modelContext.setModel(model, modelName)
    return api
  },
  hasModel: modelContext.hasModel,
  getOwnModels: modelContext.getOwnModels,
  getBindingContext: modelContext.getBindingContext,
  setBindingContext(context, modelName) {
    modelContext.setBindingContext(context, modelName)
    return api
  },
  getBindingContextPath: modelName => modelContext.getBindingContext(modelName)?.getPath(),
  getTooltip: () => tooltipValue.value,
  setTooltip,
  getTooltip_AsString: () => getTooltipAsString(tooltipValue.value),
  getTooltip_Text: () => getTooltipText(tooltipValue.value),
  destroyTooltip,
  getLayoutData: () => layoutDataValue.value,
  setLayoutData,
  destroyLayoutData() {
    const current = layoutDataValue.value
    setLayoutData(null)
    if (current && typeof current === 'object' && 'destroy' in current && typeof current.destroy === 'function')
      current.destroy()
    return api
  },
  getDependents,
  addDependent,
  insertDependent,
  indexOfDependent,
  removeDependent,
  removeAllDependents,
  destroyDependents,
  getCustomData: () => getChildList('customData'),
  addCustomData: value => addChild('customData', value),
  insertCustomData: (value, index) => insertChild('customData', value, index),
  indexOfCustomData: value => indexOfChild('customData', value),
  removeCustomData: value => removeChild('customData', value),
  removeAllCustomData: () => removeAllChildren('customData'),
  destroyCustomData: () => destroyChildren('customData'),
  getDragDropConfig: () => getChildList('dragDropConfig'),
  addDragDropConfig: value => addChild('dragDropConfig', value),
  insertDragDropConfig: (value, index) => insertChild('dragDropConfig', value, index),
  indexOfDragDropConfig: value => indexOfChild('dragDropConfig', value),
  removeDragDropConfig: value => removeChild('dragDropConfig', value),
  removeAllDragDropConfig: () => removeAllChildren('dragDropConfig'),
  destroyDragDropConfig: () => destroyChildren('dragDropConfig'),
  getFieldHelpDisplay: () => fieldHelpDisplay.value,
  setFieldHelpDisplay(value) {
    fieldHelpDisplay.value = value
    return api
  },
  getAggregation,
  setAggregation,
  destroyAggregation,
  addAggregation,
  insertAggregation,
  removeAggregation,
  removeAllAggregation,
  indexOfAggregation,
  getOrientation: () => state.orientation,
  setOrientation: value => update('orientation', value),
  getBackgroundDesign: () => state.backgroundDesign,
  setBackgroundDesign: value => update('backgroundDesign', value),
  getShowDividers: () => state.showDividers,
  setShowDividers: value => update('showDividers', value),
  getShowOverflowItem: () => state.showOverflowItem,
  setShowOverflowItem: value => update('showOverflowItem', value),
  getScrollStep: () => state.scrollStep,
  setScrollStep: value => update('scrollStep', value),
  getScrollStepByItem: () => state.scrollStepByItem,
  setScrollStepByItem: value => update('scrollStepByItem', value),
  getScrollTime: () => state.scrollTime,
  setScrollTime: value => update('scrollTime', value),
  getWidth: () => state.width,
  setWidth: value => update('width', value),
  getHeight: () => state.height,
  setHeight: value => update('height', value),
  getGridLayout: () => state.gridLayout,
  setGridLayout: value => update('gridLayout', value),
  getSnapToRow: () => state.snapToRow,
  setSnapToRow: value => update('snapToRow', value),
  getContent,
  addContent,
  insertContent,
  removeContent,
  removeAllContent,
  destroyContent: () => setContent([]),
  indexOfContent,
  getAriaLabelledBy: () => [...labelledBy.value],
  setAriaLabelledBy,
  addAriaLabelledBy(value) {
    if (!labelledBy.value.includes(value)) {
      setAriaLabelledBy([...labelledBy.value, value])
    }
    return api
  },
  removeAllAriaLabelledBy() {
    const previous = [...labelledBy.value]
    setAriaLabelledBy([])
    return previous
  },
  removeAriaLabelledBy(value) {
    const index = typeof value === 'number' ? value : labelledBy.value.indexOf(value)
    if (index < 0 || index >= labelledBy.value.length)
      return null
    const [removed] = labelledBy.value.splice(index, 1)
    setAriaLabelledBy(labelledBy.value)
    return removed ?? null
  },
  scroll,
  attachScroll,
  detachScroll,
  fireScroll,
}
watch(() => props.ariaLabelledBy, value => labelledBy.value = [...(value || [])])
watch(() => props.tooltip, value => setTooltip(value ?? null))
watch(() => props.layoutData, value => setLayoutData(value ?? null))
watch(() => props.dependents, (value) => {
  setChildList('dependents', value ?? [])
})
watch(() => props.customData, value => setChildList('customData', value ?? []))
watch(() => props.dragDropConfig, value => setChildList('dragDropConfig', value ?? []))
watch(() => props.fieldHelpDisplay, value => fieldHelpDisplay.value = value ?? null)
watch(() => props.content, value => contentOverride.value = value ? [...value] : null)
watch(() => props.visible, value => visible.value = value ?? true)
watch(() => props.blocked, value => state.blocked = value ?? false)
watch(() => props.busy, value => state.busy = value ?? false)
watch(() => props.busyIndicatorDelay, value => state.busyIndicatorDelay = value ?? 1000)
watch(() => props.busyIndicatorSize, value => state.busyIndicatorSize = value ?? 'Medium')
watch(() => props.fieldGroupIds, value => state.fieldGroupIds = [...(value ?? [])])
watch(() => props.orientation, value => state.orientation = value ?? 'Horizontal')
watch(() => props.backgroundDesign, value => state.backgroundDesign = value ?? 'Transparent')
watch(() => props.showDividers, value => state.showDividers = value ?? true)
watch(() => props.showOverflowItem, value => state.showOverflowItem = value ?? true)
watch(() => props.scrollStep, value => state.scrollStep = value ?? 300)
watch(() => props.scrollStepByItem, value => state.scrollStepByItem = value ?? 1)
watch(() => props.scrollTime, value => state.scrollTime = value ?? 500)
watch(() => props.width, value => state.width = value)
watch(() => props.height, value => state.height = value)
watch(() => props.gridLayout, value => state.gridLayout = value ?? false)
watch(() => props.snapToRow, value => state.snapToRow = value ?? false)
watch([() => state.busy, () => state.busyIndicatorDelay], ([isBusy, delay]) => {
  if (busyIndicatorTimer) {
    clearTimeout(busyIndicatorTimer)
    busyIndicatorTimer = undefined
  }
  if (!isBusy) {
    const indicator = root.value?.querySelector<HTMLElement>('.sapUiLocalBusyIndicator')
    restoreBusyFocus = Boolean(indicator && root.value?.ownerDocument.activeElement === indicator)
    busyIndicatorVisible.value = false
    return
  }
  const activeElement = root.value?.ownerDocument.activeElement
  focusBeforeBusy = typeof HTMLElement !== 'undefined' && activeElement instanceof HTMLElement && root.value?.contains(activeElement) ? activeElement : null
  if (busyIndicatorVisible.value)
    return
  if (delay <= 0) {
    busyIndicatorVisible.value = true
    return
  }
  busyIndicatorTimer = setTimeout(() => {
    busyIndicatorTimer = undefined
    if (state.busy)
      busyIndicatorVisible.value = true
  }, delay)
}, { immediate: true })
watch(busyIndicatorVisible, async (shown) => {
  await nextTick()
  if (shown) {
    root.value?.querySelector<HTMLElement>('.sapUiLocalBusyIndicator')?.focus({ preventScroll: true })
  }
  else if (restoreBusyFocus && !state.blocked) {
    if (focusBeforeBusy?.isConnected)
      focusBeforeBusy.focus({ preventScroll: true })
    else
      viewport.value?.focus({ preventScroll: true })
    focusBeforeBusy = null
    restoreBusyFocus = false
  }
  else if (!shown) {
    focusBeforeBusy = null
    restoreBusyFocus = false
  }
})
watch(() => state.showOverflowItem, async () => {
  await nextTick()
  updateOverflow()
})
let resizeObserver: ResizeObserver | undefined
function observeRoot() {
  resizeObserver?.disconnect()
  if (typeof ResizeObserver === 'undefined' || !root.value)
    return
  resizeObserver = new ResizeObserver(updateOverflow)
  resizeObserver.observe(root.value)
  if (viewport.value)
    resizeObserver.observe(viewport.value)
  const scrollContent = viewport.value?.querySelector<HTMLElement>('.sapMScrollContScroll')
  if (scrollContent)
    resizeObserver.observe(scrollContent)
}
onMounted(() => {
  observeRoot()
  updateOverflow()
})
watch(visible, async (value) => {
  if (!value) {
    resizeObserver?.disconnect()
    return
  }
  await nextTick()
  observeRoot()
  updateOverflow()
})
onUnmounted(() => {
  cancelScrollAnimation()
  if (busyIndicatorTimer)
    clearTimeout(busyIndicatorTimer)
  busyIndicatorTimer = undefined
  resizeObserver?.disconnect()
  parent.value = null
  setManagedChildParent(tooltipValue.value, null, 'tooltip')
  setManagedChildParent(layoutDataValue.value, null, 'layoutData')
  dependents.value.forEach(child => setManagedChildParent(child, null, 'dependents'))
  customData.value.forEach(child => setManagedChildParent(child, null, 'customData'))
  dragDropConfig.value.forEach(child => setManagedChildParent(child, null, 'dragDropConfig'))
})
defineExpose(withUi5ControlBase(api, ui5HeaderContainerMetadata, { instance: getCurrentInstance(), modelContext }))
</script>

<template>
  <span
    v-if="!visible"
    :id="`sap-ui-invisible-${id}`"
    :data-sap-ui="`sap-ui-invisible-${id}`"
    aria-hidden="true"
    class="sapUiHiddenPlaceholder"
  />
  <div
    v-else
    :id="id" ref="root" :class="[rootClasses, styleClasses]" :style="rootStyle" :title="getTooltipAsString(tooltipValue) || undefined" :aria-busy="busyIndicatorVisible || undefined"
    v-bind="$attrs" @keydown="onKeydown"
  >
    <div :id="`${id}-scroll-area`" :class="scrollAreaClasses" :inert="busyIndicatorVisible || state.blocked || undefined">
      <div :id="`${id}-scrl-cntnr`" ref="viewport" class="sapMScrollCont" :class="horizontal ? 'sapMScrollContH' : 'sapMScrollContV'" style="width: 100%; height: 100%" @scroll="updateOverflow">
        <div :id="`${id}-scrl-cntnr-scroll`" class="sapMScrollContScroll" :role="desktop ? 'listbox' : undefined" :class="{ sapMHdrCntrGridLayout: state.gridLayout }" @focusin="onItemFocusIn">
          <HeaderContainerItem v-for="(item, index) in slotItems" :key="(item as VNode).key ?? index" :vnode="item as VNode" :position="index + 1" :set-size="slotItems.length" :labelled-by="labelledBy[index]" :hidden="hiddenOverflowItems.includes(index)" :tabbable="desktop && index === Math.min(focusedItemIndex, slotItems.length - 1)" />
        </div>
      </div>
    </div>
    <div :id="`${id}-prev-button-container`" class="sapMHdrCntrBtnCntr sapMHdrCntrLeft" :class="state.orientation" :inert="busyIndicatorVisible || state.blocked || undefined" :style="{ display: canBack ? 'block' : 'none' }">
      <Ui5Button v-if="desktop" :id="`${id}-scrl-prev-button`" class="sapMHdrCntrBtn sapMHdrCntrLeft" :icon="horizontal ? 'sap-icon://slim-arrow-left' : 'sap-icon://slim-arrow-up'" type="Transparent" :tooltip="messages.previous" :tab-index="-1" @click.stop="scroll('backward')" />
      <span v-else :id="`${id}-scrl-prev-button`" role="presentation" aria-hidden="true" class="sapUiIcon sapUiIconMirrorInRTL sapMHdrCntrBtn sapMHdrCntrLeft sapMHdrCntrBtnIcon" :data-sap-ui-icon-content="sapIconRegistry[horizontal ? 'slim-arrow-left' : 'slim-arrow-up']?.content" style="font-family: 'SAP-icons'" />
    </div>
    <div :id="`${id}-next-button-container`" class="sapMHdrCntrBtnCntr sapMHdrCntrRight" :class="state.orientation" :inert="busyIndicatorVisible || state.blocked || undefined" :style="{ display: canForward ? 'block' : 'none' }">
      <Ui5Button v-if="desktop" :id="`${id}-scrl-next-button`" class="sapMHdrCntrBtn sapMHdrCntrRight" :icon="horizontal ? 'sap-icon://slim-arrow-right' : 'sap-icon://slim-arrow-down'" type="Transparent" :tooltip="messages.next" :tab-index="-1" @click.stop="scroll('forward')" />
      <span v-else :id="`${id}-scrl-next-button`" role="presentation" aria-hidden="true" class="sapUiIcon sapUiIconMirrorInRTL sapMHdrCntrBtn sapMHdrCntrRight sapMHdrCntrBtnIcon" :data-sap-ui-icon-content="sapIconRegistry[horizontal ? 'slim-arrow-right' : 'slim-arrow-down']?.content" style="font-family: 'SAP-icons'" />
    </div>
    <div :id="`${id}-after`" tabindex="0" :inert="busyIndicatorVisible || state.blocked || undefined" />
    <Ui5LocalBusyIndicator
      v-if="busyIndicatorVisible"
      :id="`${id}-busyIndicator`"
      class="sapUiBlockLayer"
      :size="state.busyIndicatorSize"
      :label="busyLabel"
      :value-text="busyValueText"
    />
    <div v-else-if="state.blocked" :id="`${id}-blockedLayer`" class="sapUiBlockLayer sapUiBlockLayerOnly" tabindex="0" />
  </div>
</template>

<style scoped>
:deep(.sapMHdrCntrOverflowHidden > *) {
  visibility: hidden;
}
</style>
