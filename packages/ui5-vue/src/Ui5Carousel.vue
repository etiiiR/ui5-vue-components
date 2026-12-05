<script setup lang="ts">
import type { Ui5CarouselLayout, Ui5CarouselPage, Ui5CarouselPageChangedEvent, Ui5CarouselProperty, Ui5CarouselProps, Ui5CarouselPublicApi } from './ui5Carousel'
import { useUi5LocaleDirection } from '@ui5-vue/core/ui5Locale'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, toRaw, useAttrs, useId, watch } from 'vue'
import Ui5CarouselArrow from './Ui5CarouselArrow.vue'
import Ui5CarouselIndicator from './Ui5CarouselIndicator.vue'
import { ui5CarouselMessages } from './ui5CarouselMessages'
import { ui5CarouselMetadata } from './ui5CarouselMetadata'
import { withUi5ControlBase } from './ui5ControlBase'
import { isUi5CssSize } from './ui5CssSize'
import Ui5IllustratedMessage from './Ui5IllustratedMessage.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5CarouselProps>(), {
  height: '100%',
  width: '100%',
  loop: false,
  showPageIndicator: true,
  pageIndicatorPlacement: 'Bottom',
  showBusyIndicator: true,
  arrowsPlacement: 'Content',
  backgroundDesign: 'Translucent',
  pageIndicatorBackgroundDesign: 'Solid',
  pageIndicatorBorderDesign: 'Solid',
  pages: () => [],
  ariaLabelledBy: () => [],
  visible: true,
})
const emit = defineEmits<{
  'update:height': [value: string]
  'update:width': [value: string]
  'update:loop': [value: boolean]
  'update:showPageIndicator': [value: boolean]
  'update:pageIndicatorPlacement': [value: Ui5CarouselProps['pageIndicatorPlacement']]
  'update:showBusyIndicator': [value: boolean]
  'update:arrowsPlacement': [value: Ui5CarouselProps['arrowsPlacement']]
  'update:backgroundDesign': [value: Ui5CarouselProps['backgroundDesign']]
  'update:pageIndicatorBackgroundDesign': [value: Ui5CarouselProps['pageIndicatorBackgroundDesign']]
  'update:pageIndicatorBorderDesign': [value: Ui5CarouselProps['pageIndicatorBorderDesign']]
  'update:pages': [value: Ui5CarouselPage[]]
  'update:activePage': [value: string]
  'pageChanged': [event: Ui5CarouselPageChangedEvent]
  'beforePageChanged': [event: Ui5CarouselPageChangedEvent]
}>()
const messages = useUi5Messages(ui5CarouselMessages)
const attrs = useAttrs()
const id = props.id || `ui5-carousel-${useId()}`
const root = ref<HTMLElement | null>(null)
const containerWidth = ref(0)
const current = ref({ height: props.height, width: props.width, loop: props.loop, showPageIndicator: props.showPageIndicator, pageIndicatorPlacement: props.pageIndicatorPlacement, showBusyIndicator: props.showBusyIndicator, arrowsPlacement: props.arrowsPlacement, backgroundDesign: props.backgroundDesign, pageIndicatorBackgroundDesign: props.pageIndicatorBackgroundDesign, pageIndicatorBorderDesign: props.pageIndicatorBorderDesign, customLayout: props.customLayout ?? null, pages: [...props.pages], activeIndex: 0 })
const focusedPageIndex = ref(-1)
const activePageId = ref<string | null>(typeof props.activePage === 'string' ? props.activePage : props.activePage?.id ?? null)
const pointerStart = shallowRef<{ x: number, y: number, id: number } | null>(null)
const dragOffset = shallowRef(0)
const dragging = shallowRef(false)
const showArrows = shallowRef(false)
const rtl = useUi5LocaleDirection()
const lastFocusedElements = new Map<number, HTMLElement>()
let tabDirection: boolean | undefined
let dragCanceled = false
let arrowPressed = false
const pageCount = computed(() => current.value.pages.length)
const visiblePagesCount = computed(() => {
  const layout = current.value.customLayout
  if (!layout?.responsive)
    return Math.max(1, Math.min(pageCount.value || 1, Math.floor(layout?.visiblePagesCount ?? 1)))
  const pageWidth = Math.max(16, Math.floor(layout.minPageWidth ?? 148)) + 16
  const responsiveCount = containerWidth.value ? Math.floor(containerWidth.value / pageWidth) : 1
  return Math.max(1, Math.min(pageCount.value || 1, responsiveCount))
})
const lastActiveIndex = computed(() => Math.max(0, pageCount.value - visiblePagesCount.value))
// SAP renders responsive navigation before the first size measurement.
const navigationVisiblePages = shallowRef(1)
const navigationPageCount = computed(() => current.value.customLayout?.responsive ? navigationVisiblePages.value : visiblePagesCount.value)
const indicatorCount = computed(() => Math.max(0, pageCount.value - navigationPageCount.value + 1))
const loopEnabled = computed(() => current.value.loop && (!current.value.customLayout || (!current.value.customLayout.responsive && visiblePagesCount.value === 1)))
const pageWidth = computed(() => `calc((100% - ${(visiblePagesCount.value - 1) * 16}px) / ${visiblePagesCount.value})`)
const trackStyle = computed(() => {
  const direction = rtl.value ? 1 : -1
  const offset = current.value.activeIndex
  return { transform: `translateX(calc(${direction * offset * 100 / visiblePagesCount.value}% + ${direction * offset * 16 / visiblePagesCount.value + dragOffset.value}px))` }
})
const indicatorSettings = computed(() => ({
  id,
  placement: current.value.pageIndicatorPlacement,
  arrows: current.value.arrowsPlacement === 'PageIndicator',
  showIndicator: current.value.showPageIndicator,
  background: current.value.pageIndicatorBackgroundDesign,
  border: current.value.pageIndicatorBorderDesign,
  pageCount: pageCount.value,
  indicatorCount: indicatorCount.value,
  activeIndex: current.value.activeIndex,
  first: !loopEnabled.value && current.value.activeIndex === 0,
  last: !loopEnabled.value && current.value.activeIndex === lastActiveIndex.value,
}))
const showControls = computed(() => indicatorCount.value > 1 && (current.value.showPageIndicator || current.value.arrowsPlacement === 'PageIndicator'))
const offsetClasses = computed(() => ({
  sapMCrslInnerNoPages: !pageCount.value,
  sapMCrslBottomOffset: showControls.value && current.value.pageIndicatorPlacement === 'Bottom',
  sapMCrslTopOffset: showControls.value && current.value.pageIndicatorPlacement === 'Top',
  sapMCrslBottomArrowsOffset: showControls.value && current.value.arrowsPlacement === 'PageIndicator' && current.value.pageIndicatorPlacement === 'Bottom',
  sapMCrslTopArrowsOffset: showControls.value && current.value.arrowsPlacement === 'PageIndicator' && current.value.pageIndicatorPlacement === 'Top',
}))
let api!: Ui5CarouselPublicApi
function pageId(page: Ui5CarouselPage | undefined) {
  return page?.id ?? ''
}
function getProperty(name: Ui5CarouselProperty) {
  if (!ui5CarouselMetadata.getManagedProperty(name))
    throw new Error(`Property "${name}" does not exist in ${api}`)
  return current.value[name]
}
function normalizeProperty(name: Ui5CarouselProperty, value: unknown) {
  const property = ui5CarouselMetadata.getManagedProperty(name)
  if (!property)
    throw new Error(`Property "${name}" does not exist in ${api}`)
  if (value == null)
    return ui5CarouselMetadata.getPropertyDefaults()[name]
  if (property.type === 'boolean' && typeof value !== 'boolean')
    throw new TypeError(`"${String(value)}" is of type ${typeof value}, expected boolean for property "${name}" of ${api}`)
  if (property.type === 'sap.ui.core.CSSSize') {
    const cssSize = typeof value === 'string' ? value : String(value)
    if (!isUi5CssSize(cssSize))
      throw new TypeError(`"${String(value)}" is of type ${typeof value}, expected sap.ui.core.CSSSize for property "${name}" of ${api}`)
    return cssSize
  }
  const enumValues: Record<string, string[]> = {
    'sap.m.CarouselPageIndicatorPlacementType': ['Top', 'Bottom', 'OverContentTop', 'OverContentBottom'],
    'sap.m.CarouselArrowsPlacement': ['Content', 'PageIndicator'],
    'sap.m.BackgroundDesign': ['Solid', 'Transparent', 'Translucent'],
    'sap.m.BorderDesign': ['Solid', 'None'],
  }
  const allowed = enumValues[property.type]
  if (allowed && (typeof value !== 'string' || !allowed.includes(value)))
    throw new TypeError(`"${String(value)}" is of type ${typeof value}, expected ${property.type} for property "${name}" of ${api}`)
  return value
}
function setProperty(name: Ui5CarouselProperty, value: unknown) {
  const next = normalizeProperty(name, value) as typeof current.value[Ui5CarouselProperty]
  if (Object.is(current.value[name], next))
    return api
  current.value[name] = next as never
  emit(`update:${name}` as never, next as never)
  return api
}
function getHeight() {
  return current.value.height
}
function setHeight(value: string | null) {
  return setProperty('height', value)
}
function getWidth() {
  return current.value.width
}
function setWidth(value: string | null) {
  return setProperty('width', value)
}
function getLoop() {
  return current.value.loop
}
function setLoop(value: boolean | null) {
  return setProperty('loop', value)
}
function getShowPageIndicator() {
  return current.value.showPageIndicator
}
function setShowPageIndicator(value: boolean | null) {
  return setProperty('showPageIndicator', value)
}
function getPageIndicatorPlacement() {
  return current.value.pageIndicatorPlacement
}
function setPageIndicatorPlacement(value: Ui5CarouselProps['pageIndicatorPlacement'] | null) {
  return setProperty('pageIndicatorPlacement', value)
}
function getArrowsPlacement() {
  return current.value.arrowsPlacement
}
function setArrowsPlacement(value: Ui5CarouselProps['arrowsPlacement'] | null) {
  return setProperty('arrowsPlacement', value)
}
function getBackgroundDesign() {
  return current.value.backgroundDesign
}
function setBackgroundDesign(value: Ui5CarouselProps['backgroundDesign'] | null) {
  return setProperty('backgroundDesign', value)
}
function getPageIndicatorBackgroundDesign() {
  return current.value.pageIndicatorBackgroundDesign
}
function setPageIndicatorBackgroundDesign(value: Ui5CarouselProps['pageIndicatorBackgroundDesign'] | null) {
  return setProperty('pageIndicatorBackgroundDesign', value)
}
function getPageIndicatorBorderDesign() {
  return current.value.pageIndicatorBorderDesign
}
function setPageIndicatorBorderDesign(value: Ui5CarouselProps['pageIndicatorBorderDesign'] | null) {
  return setProperty('pageIndicatorBorderDesign', value)
}
function makeEvent(type: 'pageChanged' | 'beforePageChanged', oldIndex: number, newIndex: number): Ui5CarouselPageChangedEvent {
  const oldActivePageId = pageId(current.value.pages[oldIndex])
  const newActivePageId = pageId(current.value.pages[newIndex])
  const parameters = Object.freeze({ oldActivePageId, newActivePageId, activePages: Array.from({ length: visiblePagesCount.value }, (_, offset) => newIndex + offset).filter(index => index < pageCount.value) })
  return { type, target: api, parameters, getId: () => type, getSource: () => api, getParameters: () => parameters }
}
watch(() => props.height, value => current.value.height = value)
watch(() => props.width, value => current.value.width = value)
watch(() => props.loop, value => current.value.loop = value)
watch(() => props.showPageIndicator, value => current.value.showPageIndicator = value)
watch(() => props.pageIndicatorPlacement, value => current.value.pageIndicatorPlacement = value)
watch(() => props.showBusyIndicator, value => current.value.showBusyIndicator = value)
watch(() => props.arrowsPlacement, value => current.value.arrowsPlacement = value)
watch(() => props.backgroundDesign, value => current.value.backgroundDesign = value)
watch(() => props.pageIndicatorBackgroundDesign, value => current.value.pageIndicatorBackgroundDesign = value)
watch(() => props.pageIndicatorBorderDesign, value => current.value.pageIndicatorBorderDesign = value)
watch(() => props.customLayout, (value) => {
  current.value.customLayout = value ?? null
  if (containerWidth.value)
    navigationVisiblePages.value = visiblePagesCount.value
  current.value.activeIndex = Math.min(current.value.activeIndex, lastActiveIndex.value)
})
watch(visiblePagesCount, () => {
  current.value.activeIndex = Math.min(current.value.activeIndex, lastActiveIndex.value)
  activePageId.value = pageId(current.value.pages[current.value.activeIndex]) || null
})
watch(() => props.pages, (value) => {
  current.value.pages = [...value]
  if (activePageId.value) {
    current.value.activeIndex = resolveIndex(activePageId.value)
  }
  else {
    current.value.activeIndex = 0
    activePageId.value = pageId(value[0]) || null
  }
})
watch(() => props.activePage, (value) => {
  activePageId.value = typeof value === 'string' ? value : value?.id ?? null
  current.value.activeIndex = Math.min(resolveIndex(activePageId.value), lastActiveIndex.value)
})
function resolveIndex(page: string | null) {
  const index = page ? current.value.pages.findIndex(item => item.id === page) : -1
  return Math.max(0, index)
}
current.value.activeIndex = Math.min(resolveIndex(activePageId.value), lastActiveIndex.value)
if (!activePageId.value && current.value.pages.length)
  activePageId.value = pageId(current.value.pages[0]) || null
function setActivePage(page: string | Ui5CarouselPage | null) {
  const nextPageId = typeof page === 'string' ? page : page?.id ?? null
  if (!nextPageId) {
    activePageId.value = null
    return api
  }
  const index = resolveIndex(nextPageId)
  if (!pageCount.value) {
    activePageId.value = nextPageId
    return api
  }
  const targetIndex = Math.min(index, lastActiveIndex.value)
  if (nextPageId === activePageId.value && targetIndex === current.value.activeIndex)
    return api
  const oldIndex = current.value.activeIndex
  if (targetIndex !== oldIndex)
    emit('beforePageChanged', makeEvent('beforePageChanged', oldIndex, targetIndex))
  current.value.activeIndex = targetIndex
  focusedPageIndex.value = targetIndex
  activePageId.value = nextPageId
  emit('update:activePage', activePageId.value)
  if (targetIndex !== oldIndex)
    emit('pageChanged', makeEvent('pageChanged', oldIndex, targetIndex))
  return api
}
function setActivePageIndex(index: number) {
  const page = current.value.pages[Math.max(0, Math.min(pageCount.value - 1, index))]
  if (page)
    setActivePage(page)
  return api
}
function move(direction: -1 | 1) {
  if (!pageCount.value)
    return api
  const step = current.value.customLayout?.scrollMode === 'VisiblePages' ? visiblePagesCount.value : 1
  let next = current.value.activeIndex + direction * step
  if (loopEnabled.value)
    next = (next + pageCount.value) % pageCount.value
  else
    next = Math.max(0, Math.min(lastActiveIndex.value, next))
  const previousFocus = focusedPageIndex.value
  const active = root.value?.contains(document.activeElement) ?? false
  let focusIndex = previousFocus
  if (current.value.customLayout?.scrollMode === 'VisiblePages')
    focusIndex = direction > 0 ? next : next + visiblePagesCount.value - 1
  else if ((direction > 0 && previousFocus === current.value.activeIndex) || (direction < 0 && previousFocus === current.value.activeIndex + visiblePagesCount.value - 1))
    focusIndex += direction
  setActivePageIndex(next)
  focusedPageIndex.value = Math.max(next, Math.min(next + visiblePagesCount.value - 1, focusIndex))
  if (active)
    focusKeyboardPage(focusedPageIndex.value)
  return api
}
function next() {
  return move(1)
}
function previous() {
  return move(-1)
}
function addPage(page: Ui5CarouselPage) {
  current.value.pages.push(toRaw(page))
  emit('update:pages', current.value.pages.map(toRaw))
  return api
}
function insertPage(page: Ui5CarouselPage, index: number) {
  current.value.pages.splice(Math.max(0, Math.min(pageCount.value, index)), 0, toRaw(page))
  emit('update:pages', current.value.pages.map(toRaw))
  return api
}
function indexOfPage(page: Ui5CarouselPage | string) {
  const pageId = typeof page === 'string' ? page : page.id
  return current.value.pages.findIndex(item => item.id === pageId)
}
function removePage(page: Ui5CarouselPage | string) {
  const index = indexOfPage(page)
  if (index < 0 || index >= pageCount.value)
    return null
  const removed = current.value.pages.splice(index, 1)[0] ?? null
  if (index < current.value.activeIndex)
    current.value.activeIndex -= 1
  else if (current.value.activeIndex >= pageCount.value)
    current.value.activeIndex = Math.max(0, pageCount.value - 1)
  emit('update:pages', current.value.pages.map(toRaw))
  return removed ? toRaw(removed) : null
}
function removeAllPages() {
  const removed = current.value.pages.splice(0).map(toRaw)
  current.value.activeIndex = 0
  emit('update:pages', [])
  return removed
}
function destroyPages() {
  removeAllPages()
  return api
}
function getCustomLayout() {
  return current.value.customLayout ? toRaw(current.value.customLayout) : null
}
function setCustomLayout(layout: Ui5CarouselLayout | null) {
  current.value.customLayout = layout
  if (containerWidth.value)
    navigationVisiblePages.value = visiblePagesCount.value
  current.value.activeIndex = Math.min(current.value.activeIndex, lastActiveIndex.value)
  const page = current.value.pages[current.value.activeIndex]
  if (page)
    activePageId.value = page.id
  return api
}
function isSlideTarget(target: EventTarget | null): target is HTMLElement {
  return target instanceof HTMLElement
    && target.id.endsWith('slide')
    && target.parentElement === root.value?.querySelector('.sapMCrslInner')
}
function focusKeyboardPage(index: number) {
  focusedPageIndex.value = index
  void nextTick(() => {
    const page = root.value?.querySelectorAll<HTMLElement>('.sapMCrslItem')[index]
    page?.focus({ preventScroll: true })
  })
}
function pageTabbables() {
  return Array.from(getFocusDomRef()?.querySelectorAll<HTMLElement>('a[href],button,input,textarea,select,[tabindex],[contenteditable="true"]') ?? [])
    .filter(element => element.tabIndex >= 0 && !element.matches(':disabled,[hidden]'))
}
function onKeydown(event: KeyboardEvent) {
  if (event.key === 'F7') {
    const remembered = lastFocusedElements.get(current.value.activeIndex)
    if (isSlideTarget(event.target) && remembered?.isConnected)
      remembered.focus()
    else
      getFocusDomRef()?.focus()
    return
  }
  if (event.key === 'Tab') {
    tabDirection = !event.shiftKey
    const tabbables = pageTabbables()
    if ((event.shiftKey && (isSlideTarget(event.target) || event.target === getFocusDomRef()))
      || (!event.shiftKey && (!tabbables.length || event.target === tabbables.at(-1)))) {
      Array.from(root.value?.children ?? []).find((element): element is HTMLElement => element instanceof HTMLElement && element.id === `${id}-${event.shiftKey ? 'before' : 'after'}`)?.focus()
    }
    return
  }
  if (!isSlideTarget(event.target) || event.altKey || event.metaKey)
    return
  const focusedIndex = focusedPageIndex.value >= 0 ? focusedPageIndex.value : current.value.activeIndex
  let offset: number | undefined
  let preventLoop = false
  if (event.ctrlKey) {
    if (event.key === 'ArrowRight' || event.key === 'ArrowUp')
      offset = 10
    else if (event.key === 'ArrowLeft' || event.key === 'ArrowDown')
      offset = -10
    preventLoop = true
  }
  else {
    switch (event.key) {
      case 'ArrowRight':
        offset = rtl.value ? -1 : 1
        break
      case 'ArrowLeft':
        offset = rtl.value ? 1 : -1
        break
      case 'ArrowDown': case '+': case '=':
        offset = 1
        break
      case 'ArrowUp': case '-':
        offset = -1
        break
      case 'PageUp':
        offset = 10
        preventLoop = true
        break
      case 'PageDown':
        offset = -10
        preventLoop = true
        break
      case 'Home':
        offset = -focusedIndex
        preventLoop = true
        break
      case 'End':
        offset = pageCount.value - focusedIndex - 1
        preventLoop = true
        break
    }
  }
  if (offset === undefined)
    return
  event.preventDefault()
  let focusIndex = focusedIndex + offset
  if (loopEnabled.value && !preventLoop)
    focusIndex = (focusIndex + pageCount.value) % pageCount.value
  else
    focusIndex = Math.max(0, Math.min(pageCount.value - 1, focusIndex))
  if (focusIndex < current.value.activeIndex || focusIndex >= current.value.activeIndex + visiblePagesCount.value) {
    let nextIndex = current.value.activeIndex + offset
    if (loopEnabled.value && !preventLoop)
      nextIndex = (nextIndex + pageCount.value) % pageCount.value
    setActivePageIndex(Math.max(0, Math.min(lastActiveIndex.value, nextIndex)))
  }
  focusKeyboardPage(focusIndex)
}
function onFocusIn(event: FocusEvent) {
  const target = event.target
  if (!(target instanceof HTMLElement))
    return
  if ((target.id === `${id}-before` || target.id === `${id}-after`)
    && (!(event.relatedTarget instanceof Node) || !root.value?.contains(event.relatedTarget))) {
    const focusTarget = target.id === `${id}-after` ? pageTabbables().at(-1) ?? getFocusDomRef() : getFocusDomRef()
    focusTarget?.focus()
    return
  }
  showArrows.value = isSlideTarget(target)
  const page = target.closest('.sapMCrslItem')
  if (page && root.value?.contains(page)) {
    const index = Array.from(root.value.querySelectorAll('.sapMCrslItem')).indexOf(page)
    focusedPageIndex.value = index
    if (tabDirection !== undefined && target !== page)
      lastFocusedElements.set(index, target)
  }
  tabDirection = undefined
}
function navigate(direction: -1 | 1) {
  direction === 1 ? next() : previous()
  if (arrowPressed)
    focusKeyboardPage(focusedPageIndex.value)
  arrowPressed = false
}
function onPointerDown(event: PointerEvent) {
  const target = event.target
  if (target instanceof HTMLElement && target.closest('.sapMCrslArrow')) {
    arrowPressed = true
    event.preventDefault()
    return
  }
  if (event.button > 0 || !(target instanceof HTMLElement)
    || target.closest('input,textarea,select,[contenteditable="true"],[role="slider"],[role="switch"],.sapMCrslArrow')) {
    return
  }
  pointerStart.value = { x: event.clientX, y: event.clientY, id: event.pointerId }
  dragCanceled = false
  dragging.value = true
}
function onPointerMove(event: PointerEvent) {
  const start = pointerStart.value
  if (!start || event.pointerId !== start.id || dragCanceled)
    return
  const x = event.clientX - start.x
  const y = event.clientY - start.y
  if (Math.abs(y) > Math.abs(x) && Math.abs(y) > 10) {
    dragCanceled = true
    dragOffset.value = 0
  }
  else if (Math.abs(x) > 10 && Math.abs(x) > Math.abs(y)) {
    root.value?.setPointerCapture?.(event.pointerId)
    dragOffset.value = x
  }
}
function cancelPointer() {
  const pointerId = pointerStart.value?.id
  if (pointerId !== undefined && root.value?.hasPointerCapture?.(pointerId))
    root.value.releasePointerCapture(pointerId)
  pointerStart.value = null
  dragOffset.value = 0
  dragging.value = false
}
function onPointerUp(event: PointerEvent) {
  if (!pointerStart.value || event.pointerId !== pointerStart.value.id)
    return
  const delta = dragOffset.value
  cancelPointer()
  if (!dragCanceled && Math.abs(delta) > 20)
    (delta < 0) !== rtl.value ? next() : previous()
}
function getActivePage() {
  return activePageId.value
}
function getShowBusyIndicator(): false {
  console.warn('sap.m.Carousel: Deprecated function \'getShowBusyIndicator\' called. Does nothing.')
  return false
}
function setShowBusyIndicator() {
  console.warn('sap.m.Carousel: Deprecated function \'setShowBusyIndicator\' called. Does nothing.')
  return api
}
function getFocusDomRef() {
  if (!root.value)
    return null
  if (!pageCount.value)
    return root.value.querySelector<HTMLElement>('.sapMCrslNoDataItem')
  return root.value.querySelectorAll<HTMLElement>('.sapMCrslItem')[focusedPageIndex.value] ?? null
}
let resizeObserver: ResizeObserver | undefined
watch(root, (element) => {
  resizeObserver?.disconnect()
  if (!element)
    return
  const updateWidth = () => {
    const previousWidth = containerWidth.value
    containerWidth.value = element.clientWidth
    if (previousWidth && previousWidth !== containerWidth.value)
      navigationVisiblePages.value = visiblePagesCount.value
  }
  updateWidth()
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(updateWidth)
    resizeObserver.observe(element)
  }
}, { flush: 'post' })
onMounted(() => {
  if (pageCount.value && focusedPageIndex.value < 0)
    focusedPageIndex.value = current.value.activeIndex
})
onBeforeUnmount(() => resizeObserver?.disconnect())
api = {
  getId: () => id,
  getDomRef: () => root.value,
  getMetadata: () => ui5CarouselMetadata,
  isA: name => ui5CarouselMetadata.isA(name),
  getProperty,
  setProperty,
  getHeight,
  setHeight,
  getWidth,
  setWidth,
  getLoop,
  setLoop,
  getShowPageIndicator,
  setShowPageIndicator,
  getPageIndicatorPlacement,
  setPageIndicatorPlacement,
  getArrowsPlacement,
  setArrowsPlacement,
  getBackgroundDesign,
  setBackgroundDesign,
  getPageIndicatorBackgroundDesign,
  setPageIndicatorBackgroundDesign,
  getPageIndicatorBorderDesign,
  setPageIndicatorBorderDesign,
  getPages: () => current.value.pages.map(toRaw),
  getCustomLayout,
  setCustomLayout,
  addPage,
  insertPage,
  indexOfPage,
  removePage,
  removeAllPages,
  destroyPages,
  getActivePage,
  setActivePage,
  getShowBusyIndicator,
  setShowBusyIndicator,
  next,
  previous,
  getFocusDomRef,
}
defineExpose(withUi5ControlBase(api, ui5CarouselMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <div v-if="props.visible" :id="id" ref="root" v-bind="attrs" class="sapMCrsl sapMCrslFluid" :class="[`sapMCrslBackground-${current.backgroundDesign}`, { sapMCrslShowArrows: showArrows, sapMCrslDragging: dragging }]" :style="{ height: current.height, width: current.width }" role="region" :aria-roledescription="messages.roleDescription" :aria-labelledby="props.ariaLabelledBy.join(' ') || undefined" data-sap-ui-customfastnavgroup="true" data-sap-ui-fastnavgroup="true" @keydown="onKeydown" @focusin="onFocusIn" @focusout="showArrows = false" @pointerdown="onPointerDown" @pointermove="onPointerMove" @pointerup="onPointerUp" @pointercancel="cancelPointer">
    <div :id="`${id}-before`" class="sapMCrslDummyArea" role="none" tabindex="0" />
    <Ui5CarouselIndicator v-if="showControls && current.pageIndicatorPlacement.endsWith('Top')" v-bind="indicatorSettings" @navigate="navigate" />
    <div class="sapMCrslList" role="list" :aria-label="messages.pages">
      <div class="sapMCrslInner" :class="offsetClasses" :style="pageCount ? trackStyle : undefined">
        <div v-if="!pageCount" :id="`${id}-noData`" class="sapMCrslNoDataItem" role="listitem" :aria-label="messages.noData" tabindex="0">
          <Ui5IllustratedMessage illustration-type="sapIllus-NoData" :enable-vertical-responsiveness="true" />
        </div>
        <div v-for="(page, index) in current.pages" :id="`${id}-${page.id}-slide`" :key="page.id" class="sapMCrslItem" :class="{ sapMCrslActive: index >= current.activeIndex && index < current.activeIndex + visiblePagesCount }" :style="{ width: pageWidth }" role="listitem" :aria-posinset="index + 1" :aria-setsize="pageCount" :aria-hidden="index < current.activeIndex || index >= current.activeIndex + visiblePagesCount" :tabindex="index === focusedPageIndex ? 0 : -1">
          <div class="sapMScrollCont sapMScrollContH" style="width: 100%; height: 100%">
            <div class="sapMScrollContScroll">
              <div class="sapMCrslItemTable">
                <div class="sapMCrslItemTableCell">
                  <slot name="page" :page="page" :index="index" :active="index === current.activeIndex">
                    {{ page.title || page.id }}
                  </slot>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div v-if="pageCount > navigationPageCount && current.arrowsPlacement === 'Content'" :id="`${id}-hud`" class="sapMCrslHud" :class="[`sapMCrslHud${current.showPageIndicator ? current.pageIndicatorPlacement : 'Middle'}`, { sapMCrslLeftmost: !loopEnabled && current.activeIndex === 0, sapMCrslRightmost: !loopEnabled && current.activeIndex === lastActiveIndex }]">
        <Ui5CarouselArrow :id="id" direction="previous" :boundary="!loopEnabled && current.activeIndex === 0" @navigate="navigate(-1)" />
        <Ui5CarouselArrow :id="id" direction="next" :boundary="!loopEnabled && current.activeIndex === lastActiveIndex" @navigate="navigate(1)" />
      </div>
    </div>
    <Ui5CarouselIndicator v-if="showControls && current.pageIndicatorPlacement.endsWith('Bottom')" v-bind="indicatorSettings" @navigate="navigate" />
    <div :id="`${id}-after`" class="sapMCrslDummyArea" role="none" tabindex="0" />
  </div>
</template>

<style scoped>
.sapMCrsl {
  touch-action: pan-y;
}
</style>
