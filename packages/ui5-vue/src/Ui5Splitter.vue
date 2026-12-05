<script setup lang="ts">
import type { VNode } from 'vue'
import type { Ui5SplitterAreaLayout, Ui5SplitterLayoutData, Ui5SplitterOrientation, Ui5SplitterProps, Ui5SplitterPublicApi, Ui5SplitterResizeEvent } from './ui5Splitter'
import { cloneVNode, computed, getCurrentInstance, h, inject, nextTick, onBeforeUnmount, onMounted, provide, ref, useId, useSlots, watch } from 'vue'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import Ui5SplitterBar from './internal/Ui5SplitterBar.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { splitterCalculateSizes, splitterResizeLayouts, toSplitterAreaLayout, ui5SplitterResizeKey } from './ui5Splitter'
import { ui5SplitterMetadata } from './ui5SplitterMetadata'

/**
 * sap.ui.layout.Splitter (SplitterRenderer): content areas in <section>s separated by splitbars. After rendering
 * Splitter#_resize calculates the px size of every area from its SplitterLayoutData (layoutData prop) and sizes the bars
 * to the cross size; bars resize the neighbouring areas by mouse / touch (live) and keyboard and update the layout data.
 */
const props = withDefaults(defineProps<Ui5SplitterProps>(), { id: undefined, orientation: 'Horizontal', width: '100%', height: '100%', associative: false, barTitles: undefined })
const emit = defineEmits<{
  'resize': [event: Ui5SplitterResizeEvent]
  'update:orientation': [value: Ui5SplitterOrientation]
  'update:width': [value: string]
  'update:height': [value: string]
}>()
const slots = useSlots()
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-splitter-${generatedId}`)
const root = ref<HTMLElement | null>(null)
const orientation = ref(props.orientation)
const width = ref(props.width)
const height = ref(props.height)
watch(() => props.orientation, value => orientation.value = value)
watch(() => props.width, value => width.value = value)
watch(() => props.height, value => height.value = value)
const horizontal = computed(() => orientation.value === 'Horizontal')
const sizeType = computed(() => horizontal.value ? 'width' : 'height')

/** The SplitterLayoutData of each area: created from the child's layoutData, then owned (and resized) by the Splitter. */
const layouts = ref<Ui5SplitterAreaLayout[]>([])
const layoutSources: string[] = []
function areaNodes(): VNode[] {
  return ui5SlotChildren(slots.default?.())
}
function syncLayouts(nodes: VNode[]) {
  let changed = nodes.length !== layouts.value.length
  const next = nodes.map((node, index) => {
    // Compared by value: inline layoutData objects are new on every render.
    const source = JSON.stringify(node.props?.layoutData ?? node.props?.['layout-data'] ?? null)
    if (layoutSources[index] === source && layouts.value[index])
      return layouts.value[index]!
    layoutSources[index] = source
    changed = true
    return toSplitterAreaLayout((node.props?.layoutData ?? node.props?.['layout-data']) as Ui5SplitterLayoutData | undefined)
  })
  layoutSources.length = nodes.length
  if (changed) {
    layouts.value = next
    delayedResize()
  }
}

const calculatedSizes = ref<number[]>([])
/** Inline styles Splitter#_resize / _resizeBars and the drag handling put on the DOM. */
const liveSizes = ref<Record<number, string>>({})
const barCrossSize = ref<number | null>(null)
const barState = ref<Array<{ noResize: boolean, tabindex: number }>>([])
const overlayVisible = ref(false)
const overlayBarPosition = ref<number | null>(null)
const draggedBar = ref<number | null>(null)
const keyboardEnabled = ref(true)
const liveResize = ref(true)
let autoResize = true

function totalSize() {
  const element = root.value
  return element ? (horizontal.value ? element.clientWidth : element.clientHeight) : 0
}
function barsSize() {
  let size = 0
  for (let index = 0; index < layouts.value.length - 1; index++) {
    const rect = document.getElementById(`${controlId.value}-splitbar-${index}`)?.getBoundingClientRect()
    size += rect ? (horizontal.value ? rect.width : rect.height) : 0
  }
  return size
}
function availableSize() {
  return totalSize() - barsSize()
}

/** Splitter#_resize */
function resize() {
  const element = root.value
  if (!element || element.scrollHeight === 0 || element.scrollWidth === 0)
    return
  const sizes = splitterCalculateSizes(layouts.value, availableSize(), props.associative)
  if (!sizes.some(size => size !== 0)) {
    delayedResize(100)
    return
  }
  const old = calculatedSizes.value
  calculatedSizes.value = sizes
  resizeTick.value++
  liveSizes.value = {}
  let lastResizable = true
  barState.value = layouts.value.slice(1).map((layout, index) => {
    const previous = index === 0 ? layouts.value[0]!.resizable : lastResizable
    const resizable = layout.resizable && previous
    lastResizable = layout.resizable
    return { noResize: !resizable, tabindex: resizable && keyboardEnabled.value ? 0 : -1 }
  })
  barCrossSize.value = horizontal.value ? element.clientHeight : element.clientWidth
  if (old.length !== sizes.length || old.some((size, index) => size !== sizes[index])) {
    const parameters = Object.freeze({ id: controlId.value, oldSizes: [...old], newSizes: [...sizes] })
    emit('resize', { type: 'resize', parameters, getParameter: name => parameters[name] })
  }
}
/**
 * SAPUI5's ResizeHandler polls every control, so a nested splitter notices when its area got its size. ResizeObserver only
 * reports on rendered frames: a parent resize also tells the nested splitters to measure again.
 */
const resizeTick = ref(0)
provide(ui5SplitterResizeKey, resizeTick)
const parentResizeTick = inject(ui5SplitterResizeKey, null)
if (parentResizeTick)
  watch(parentResizeTick, () => void nextTick(() => delayedResize(0)))
let resizeTimer: ReturnType<typeof setTimeout> | undefined
function delayedResize(delay = 0) {
  if (!root.value)
    return
  clearTimeout(resizeTimer)
  resizeTimer = setTimeout(resize, delay)
}

/** Splitter#_resizeContents: live (percent styles in the DOM) or final (new layout data, then a resize). */
function resizeContents(bar: number, pixels: number, final: boolean, start = { c1: calculatedSizes.value[bar]!, c2: calculatedSizes.value[bar + 1]! }) {
  if (Number.isNaN(pixels))
    return
  const base = [...calculatedSizes.value]
  base[bar] = start.c1
  base[bar + 1] = start.c2
  const result = splitterResizeLayouts(layouts.value, bar, pixels, base, availableSize())
  if (final) {
    layouts.value = result.layouts
    delayedResize()
  }
  else {
    const total = totalSize()
    liveSizes.value = { ...liveSizes.value, [bar]: `${(result.size1 * 100) / total}%`, [bar + 1]: `${(result.size2 * 100) / total}%` }
  }
}

let move: { start: number, relStart: number, bar: number, c1: number, c2: number, c1Min: number, c2Min: number } | null = null
const coordinate = (event: MouseEvent | Touch) => horizontal.value ? event.pageX : event.pageY
const rtl = () => typeof document !== 'undefined' && document.documentElement.dir === 'rtl'
function barIndex(target: EventTarget | null) {
  const match = (target as HTMLElement | null)?.closest?.(`[id^="${controlId.value}-splitbar-"]`)?.id.slice(`${controlId.value}-splitbar-`.length)
  return match === undefined ? null : Number.parseInt(match)
}
/** Splitter#_onBarMoveStart */
function onPointerStart(event: MouseEvent | TouchEvent) {
  const index = barIndex(event.target)
  if (index === null)
    return
  lastClickedBar = index
  const point = 'changedTouches' in event ? event.changedTouches[0] : event
  if (!point)
    return
  const first = layouts.value[index]!
  const second = layouts.value[index + 1]!
  if (!first.resizable || !second.resizable) {
    if (!('changedTouches' in event))
      event.preventDefault()
    return
  }
  autoResize = false
  const barRect = document.getElementById(`${controlId.value}-splitbar-${index}`)!.getBoundingClientRect()
  const barSize = horizontal.value ? barRect.width : barRect.height
  let relStart = -barSize
  for (let position = 0; position <= index; position++)
    relStart += calculatedSizes.value[position]! + barSize
  move = { start: coordinate(point), relStart, bar: index, c1: calculatedSizes.value[index]!, c2: calculatedSizes.value[index + 1]!, c1Min: first.minSize, c2Min: second.minSize }
  overlayVisible.value = true
  draggedBar.value = index
  document.addEventListener('mousemove', onPointerMove)
  document.addEventListener('mouseup', onPointerEnd)
  document.addEventListener('touchmove', onPointerMove)
  document.addEventListener('touchend', onPointerEnd)
  onPointerMove(event)
}
function delta(point: MouseEvent | Touch) {
  const value = coordinate(point) - move!.start
  return horizontal.value && rtl() ? -value : value
}
/** Splitter#_onBarMove */
function onPointerMove(event: MouseEvent | TouchEvent) {
  if (!move)
    return
  if (!('changedTouches' in event))
    event.preventDefault()
  const point = 'changedTouches' in event ? event.changedTouches[0] : event
  if (!point)
    return
  const offset = delta(point)
  const size1 = move.c1 + offset
  const size2 = move.c2 - offset
  if (size1 >= 0 && size2 >= 0 && size1 >= move.c1Min && size2 >= move.c2Min) {
    overlayBarPosition.value = move.relStart + offset
    if (liveResize.value)
      resizeContents(move.bar, offset, false, { c1: move.c1, c2: move.c2 })
  }
}
/** Splitter#_onBarMoveEnd */
function onPointerEnd(event: MouseEvent | TouchEvent) {
  if (!move)
    return
  const point = 'changedTouches' in event ? event.changedTouches[0] : event
  const current = move
  move = null
  if (point)
    resizeContents(current.bar, delta2(point, current), true, { c1: current.c1, c2: current.c2 })
  overlayVisible.value = false
  draggedBar.value = null
  document.removeEventListener('mousemove', onPointerMove)
  document.removeEventListener('mouseup', onPointerEnd)
  document.removeEventListener('touchmove', onPointerMove)
  document.removeEventListener('touchend', onPointerEnd)
  autoResize = true
  document.getElementById(`${controlId.value}-splitbar-${current.bar}`)?.focus()
}
function delta2(point: MouseEvent | Touch, current: NonNullable<typeof move>) {
  const value = coordinate(point) - current.start
  return horizontal.value && rtl() ? -value : value
}
/** Splitter#_onKeyboardResize: arrows by 20px, page up / down by 200px, home / end to the limits. */
function onKeydown(event: KeyboardEvent) {
  const index = barIndex(event.target)
  if (index === null || !keyboardEnabled.value || (event.target as HTMLElement).id !== `${controlId.value}-splitbar-${index}`)
    return
  const modifier = event.ctrlKey || event.metaKey || event.shiftKey || event.altKey
  // AssociativeSplitter: arrows are "more" (2 * 10px), modified arrows 1px, page up / down 20px.
  const steps: Record<string, number> = props.associative
    ? { ArrowRight: modifier ? 1 : 20, ArrowDown: modifier ? 1 : 20, ArrowLeft: modifier ? -1 : -20, ArrowUp: modifier ? -1 : -20, PageUp: -20, PageDown: 20, End: 999999, Home: -999999 }
    : { ArrowRight: 20, ArrowDown: 20, ArrowLeft: -20, ArrowUp: -20, PageUp: -200, PageDown: 200, End: 999999, Home: -999999 }
  const step = steps[event.key]
  if (step === undefined)
    return
  event.preventDefault()
  resizeContents(index, step, true)
}

/** AssociativeSplitter#ondblclick: collapse the area before the bar, a second double click restores its size. */
const lastPositions: Record<number, number | null> = {}
let lastClickedBar: number | null = null
function onDoubleClick(event: MouseEvent) {
  if (!props.associative || lastClickedBar === null || !(event.target as HTMLElement).closest(`[id="${controlId.value}-splitbar-${lastClickedBar}"]`))
    return
  const bar = lastClickedBar
  const current = calculatedSizes.value[bar]!
  lastPositions[bar] ??= current
  if (current === lastPositions[bar]) {
    resizeContents(bar, -current, true)
  }
  else {
    resizeContents(bar, lastPositions[bar]!, true)
    lastPositions[bar] = null
  }
}

let observer: ResizeObserver | undefined
onMounted(() => {
  syncLayouts(areaNodes())
  void nextTick(resize)
  if (typeof ResizeObserver !== 'undefined' && root.value) {
    observer = new ResizeObserver(() => autoResize && delayedResize(0))
    observer.observe(root.value)
  }
})
onBeforeUnmount(() => {
  observer?.disconnect()
  clearTimeout(resizeTimer)
  document.removeEventListener('mousemove', onPointerMove)
  document.removeEventListener('mouseup', onPointerEnd)
})
watch(orientation, () => {
  calculatedSizes.value = []
  barCrossSize.value = null
  void nextTick(resize)
})

function Areas() {
  const nodes = areaNodes()
  syncLayouts(nodes)
  const children: VNode[] = []
  nodes.forEach((node, index) => {
    const calculated = calculatedSizes.value[index]
    // Splitter#_resize writes every calculated size in px (0px too); before the first resize the renderer uses the layout size.
    const size = liveSizes.value[index] ?? (calculated !== undefined ? `${calculated}px` : layouts.value[index]?.size ?? '0')
    const content = node.props?.layoutData || node.props?.['layout-data'] ? cloneVNode(node, { 'layoutData': undefined, 'layout-data': undefined }) : node
    children.push(h('section', { id: `${controlId.value}-content-${index}`, class: 'sapUiLoSplitterContent', style: { [sizeType.value]: size } }, [content]))
    if (index < nodes.length - 1) {
      const state = barState.value[index]
      const style: Record<string, string> = {}
      if (barCrossSize.value !== null)
        style[horizontal.value ? 'height' : 'width'] = `${barCrossSize.value}px`
      if (draggedBar.value === index)
        style.visibility = 'hidden'
      children.push(h(Ui5SplitterBar, {
        id: `${controlId.value}-splitbar-${index}`,
        horizontal: horizontal.value,
        barClass: state?.noResize ? 'sapUiLoSplitterBar sapUiLoSplitterNoResize' : 'sapUiLoSplitterBar',
        title: props.barTitles?.[index],
        tabindex: state?.tabindex ?? 0,
        style: Object.keys(style).length ? style : undefined,
      }))
    }
  })
  return children
}

let exposed: Ui5SplitterPublicApi
function setter<T>(target: { value: T }, event: string) {
  return (value: T) => {
    target.value = value
    ;(emit as (name: string, value: T) => void)(event, value)
    return exposed
  }
}
const api: Ui5SplitterPublicApi = {
  getId: () => controlId.value,
  getDomRef: suffix => suffix ? document.getElementById(`${controlId.value}-${suffix}`) : root.value,
  getMetadata: () => ui5SplitterMetadata,
  isA: name => Array.isArray(name) ? name.some(type => ui5SplitterMetadata.isA(type)) : ui5SplitterMetadata.isA(name),
  getOrientation: () => orientation.value,
  setOrientation: setter(orientation, 'update:orientation'),
  getWidth: () => width.value,
  setWidth: setter(width, 'update:width'),
  getHeight: () => height.value,
  setHeight: setter(height, 'update:height'),
  triggerResize: forceDirectly => forceDirectly ? resize() : delayedResize(),
  resetContentAreasSizes() {
    layouts.value = layouts.value.map(layout => ({ ...layout, size: 'auto' }))
    delayedResize()
  },
  getCalculatedSizes: () => calculatedSizes.value,
  enableAutoResize() {
    autoResize = true
    delayedResize()
  },
  disableAutoResize() {
    autoResize = false
  },
  enableLiveResize() {
    liveResize.value = true
  },
  disableLiveResize() {
    liveResize.value = false
  },
  enableKeyboardSupport() {
    keyboardEnabled.value = true
    barState.value = barState.value.map(state => ({ ...state, tabindex: 0 }))
  },
  disableKeyboardSupport() {
    keyboardEnabled.value = false
    barState.value = barState.value.map(state => ({ ...state, tabindex: -1 }))
  },
  getContentAreaLayouts: () => layouts.value.map(layout => ({ ...layout })),
  getFocusDomRef: () => document.getElementById(`${controlId.value}-splitbar-0`) ?? root.value,
}
exposed = withUi5ControlBase(api, ui5SplitterMetadata, { instance: getCurrentInstance() }) as Ui5SplitterPublicApi
defineExpose(exposed)
</script>

<template>
  <div :id="controlId" ref="root" class="sapUiLoSplitter" :class="[horizontal ? 'sapUiLoSplitterH' : 'sapUiLoSplitterV', { sapUiLoSplitterAnimated: !liveResize }]" :style="{ width, height }" @mousedown="onPointerStart" @touchstart="onPointerStart" @keydown="onKeydown" @dblclick="onDoubleClick">
    <Areas />
    <div :id="`${controlId}-overlay`" class="sapUiLoSplitterOverlay" :style="overlayVisible ? { display: 'block' } : undefined">
      <Ui5SplitterBar :id="`${controlId}-overlayBar`" :horizontal="horizontal" bar-class="sapUiLoSplitterOverlayBar" :style="overlayBarPosition === null ? undefined : { [horizontal ? 'left' : 'top']: `${overlayBarPosition}px` }" />
    </div>
  </div>
</template>
