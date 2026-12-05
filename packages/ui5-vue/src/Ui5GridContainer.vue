<script setup lang="ts">
import type { VNode } from 'vue'
import type { Ui5GridContainerColumnsChangeEvent, Ui5GridContainerDropEvent, Ui5GridContainerItemLayoutData, Ui5GridContainerLayoutChangeEvent, Ui5GridContainerLayoutName, Ui5GridContainerProps, Ui5GridContainerPublicApi } from './ui5GridContainer'
import { computed, nextTick, onBeforeUnmount, onBeforeUpdate, onMounted, ref, useId, useSlots, watch } from 'vue'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import { getUi5FioriFMessage } from './ui5FioriFMessages'
import { ui5ActiveGridSettings, ui5ActualRows, ui5ComputedColumnsCount, ui5CoreDropPosition, ui5GetGridDragSession, ui5GridContainerLayoutFor, ui5GridContainerStyles, ui5GridDropBeforeOrAfter, ui5HasAutoHeight, ui5RowsForItem, ui5SetGridDragSession } from './ui5GridContainer'

/**
 * sap.f.GridContainer (SAPUI5 1.153): a CSS grid of items in responsive layouts (XS to XL, by the window width, or by the
 * container width with containerQuery). An item's layoutData is the GridContainerItemLayoutData (columns, rows, minRows).
 * With `dragAndDrop`, items are reordered by dragging or with Ctrl/Cmd+arrow keys (GridKeyboardDragAndDrop); `drop` reports
 * the move like sap.f.dnd.GridDropInfo and the parent reorders the slotted items. While dragging (dropPosition Between,
 * dropLayout Horizontal) the GridDragOver `.sapUiDnDGridIndicator` placeholder (the dragged item's spans or
 * `dropIndicatorSize`) moves through the grid after the pointer rests 200ms on a position and the dragged item is hidden;
 * items can also be dragged in from another GridContainer (`sourceContainerId`). On / OnOrBetween and Vertical use the
 * sap.ui.core drop positions without the grid indicator. The drag preview is the browser's image of the dragged item.
 */
const props = withDefaults(defineProps<Ui5GridContainerProps>(), {
  id: undefined,
  width: '',
  minHeight: '2rem',
  containerQuery: false,
  snapToRow: false,
  allowDenseFill: false,
  inlineBlockLayout: false,
  tooltip: null,
  layout: null,
  layoutXS: null,
  layoutS: null,
  layoutM: null,
  layoutL: null,
  layoutXL: null,
  ariaLabelledBy: () => [],
  ariaDescribedBy: () => [],
  dropIndicatorSize: null,
  dropPosition: 'Between',
  dropLayout: 'Horizontal',
})
const emit = defineEmits<{ layoutChange: [event: Ui5GridContainerLayoutChangeEvent], columnsChange: [event: Ui5GridContainerColumnsChangeEvent], drop: [event: Ui5GridContainerDropEvent] }>()
const slots = useSlots()
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-grid-container-${generatedId}`)
const root = ref<HTMLElement | null>(null)
const grid = ref<HTMLElement | null>(null)

const slotVersion = ref(0)
onBeforeUpdate(() => slotVersion.value++)
interface GridItem { node: VNode, key: string, layoutData: Ui5GridContainerItemLayoutData | null, visible: boolean }
const items = computed<GridItem[]>(() => {
  void slotVersion.value
  return ui5SlotChildren(slots.default?.()).map((node, index) => {
    const p = (node.props ?? {}) as Record<string, unknown>
    const id = typeof p.id === 'string' ? p.id : `${controlId.value}-child${index}`
    return {
      node,
      key: id,
      layoutData: (p.layoutData ?? p['layout-data'] ?? null) as Ui5GridContainerItemLayoutData | null,
      visible: p.visible !== false,
    }
  })
})
const Render = (p: { node: VNode }) => p.node

// GridContainer#_detectActiveLayout: the window width, or the container width with containerQuery.
const activeLayout = ref<Ui5GridContainerLayoutName | null>(null)
function detect() {
  const width = props.containerQuery ? root.value?.getBoundingClientRect().width ?? 0 : window.innerWidth
  if (!width)
    return false
  const next = ui5GridContainerLayoutFor(width)
  if (next === activeLayout.value)
    return false
  activeLayout.value = next
  emit('layoutChange', { layout: next })
  return true
}
const settings = computed(() => ui5ActiveGridSettings(props, activeLayout.value))
const gridStyle = computed(() => ({ ...ui5GridContainerStyles(settings.value, props.inlineBlockLayout), ...(props.minHeight ? { 'min-height': props.minHeight } : {}) }))

const remPx = () => Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16
const maxColumns = ref(0)
const autoRows = ref<Record<string, number>>({})
let lastColumns = -1
function applyAutoRows() {
  if (props.inlineBlockLayout || !grid.value)
    return
  const next: Record<string, number> = {}
  for (const item of items.value) {
    if (!ui5HasAutoHeight(item.layoutData))
      continue
    const wrapper = [...grid.value.querySelectorAll<HTMLElement>('[data-item-key]')].find(el => el.dataset.itemKey === item.key)
    const child = wrapper?.firstElementChild as HTMLElement | null
    const rows = child ? ui5RowsForItem(settings.value, Math.round(child.getBoundingClientRect().height), remPx()) : 0
    if (rows)
      next[item.key] = Math.max(rows, ui5ActualRows(item.layoutData))
  }
  autoRows.value = next
}
function check() {
  if (!grid.value)
    return
  const inner = grid.value.clientWidth
  const columns = ui5ComputedColumnsCount(settings.value, inner, remPx())
  if (columns && columns !== lastColumns) {
    lastColumns = columns
    emit('columnsChange', { columns })
  }
  maxColumns.value = columns || 0
  applyAutoRows()
}
let observer: ResizeObserver | null = null
function onResize() {
  detect()
  void nextTick(check)
}
onMounted(() => {
  detect()
  void nextTick(check)
  window.addEventListener('resize', onResize)
  if (typeof ResizeObserver !== 'undefined' && root.value) {
    observer = new ResizeObserver(onResize)
    observer.observe(root.value)
    for (const el of grid.value?.children ?? []) {
      if (el.firstElementChild)
        observer.observe(el.firstElementChild)
    }
  }
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', onResize)
  observer?.disconnect()
})
watch([() => props.containerQuery, () => props.inlineBlockLayout, settings], () => nextTick(check))

function wrapperStyle(item: GridItem): Record<string, string> {
  const style: Record<string, string> = {}
  const ld = item.layoutData
  if (ld) {
    let columns = ld.columns ?? 1
    const total = settings.value.columns
    if (columns && total)
      columns = Math.min(columns, total)
    if (maxColumns.value)
      columns = Math.min(columns, maxColumns.value)
    style['grid-column'] = `span ${columns}`
    if (props.inlineBlockLayout)
      style['grid-row'] = 'span 1'
    else if (ld.rows || ld.minRows)
      style['grid-row'] = `span ${ui5ActualRows(ld)}`
  }
  if (!ld && maxColumns.value)
    style['grid-column'] = 'span 1'
  const auto = autoRows.value[item.key]
  if (auto && ui5HasAutoHeight(ld) && !props.inlineBlockLayout)
    style['grid-row'] = `span ${auto}`
  return style
}

// GridContainerItemNavigation (no cycling, table mode): arrow keys move across the item wrappers.
function wrappers() {
  return [...(grid.value?.querySelectorAll<HTMLElement>(':scope > .sapFGridContainerItemWrapper') ?? [])]
}
function onKeydown(event: KeyboardEvent) {
  const list = wrappers()
  const at = list.findIndex(w => w === event.target)
  if (at < 0)
    return
  const columns = Math.max(1, maxColumns.value || 1)
  const step = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: columns, ArrowUp: -columns }[event.key]
  if (event.ctrlKey || event.metaKey) {
    // GridKeyboardDragAndDrop: Ctrl/Cmd+arrow drops the focused item after the next / before the previous one.
    const target = step ? at + step : -1
    if (props.dragAndDrop && step && target >= 0 && target < list.length) {
      event.preventDefault()
      emit('drop', { draggedIndex: at, droppedIndex: target, dropPosition: step > 0 ? 'After' : 'Before' })
      void nextTick(() => wrappers()[target]?.focus())
    }
    return
  }
  if (event.altKey)
    return
  if (step) {
    event.preventDefault()
    list[at + step]?.focus()
  }
  else if (event.key === 'Home') {
    event.preventDefault()
    list[0]?.focus()
  }
  else if (event.key === 'End') {
    event.preventDefault()
    list.at(-1)?.focus()
  }
}
// sap.f.dnd.GridDropInfo / GridDragOver: the drop indicator placeholder, the hidden dragged item and the suggested position.
interface DropSuggestion { target: number | null, position: 'Before' | 'After' }
const gridEnhanced = computed(() => props.dropPosition === 'Between' && props.dropLayout === 'Horizontal')
/** The slot (0..items.length) before which the indicator is rendered, and its grid spans. */
const indicator = ref<{ at: number, style: Record<string, string> } | null>(null)
const hiddenIndex = ref<number | null>(null)
let suggestion: DropSuggestion | null = null
let holdStart = 0
let freeze: { x: number, y: number } | null = null
let dragFromIndex: number | null = null
function wrapperOf(node: Element | null) {
  const wrapper = node?.closest<HTMLElement>('.sapFGridContainerItemWrapper, .sapUiDnDGridIndicator')
  return wrapper && wrapper.parentElement === grid.value ? wrapper : null
}
function itemFromPoint(x: number, y: number) {
  return typeof document.elementFromPoint === 'function' ? wrapperOf(document.elementFromPoint(x, y)) : null
}
/** GridDragOver#_findClosestItem: up to 4 steps of 80px to the left (After it), then 20px up. */
function closestItem(x: number, y: number): { target: HTMLElement, after: boolean } | null {
  const rtl = document.documentElement.dir === 'rtl'
  const step = 80 * (rtl ? -1 : 1)
  let probeX = x - step
  for (let tries = 0; probeX > 0 && tries < 4; tries++, probeX -= step) {
    const found = itemFromPoint(probeX, y)
    if (found)
      return { target: found, after: true }
  }
  const above = y - 20 > 0 ? itemFromPoint(x, y - 20) : null
  return above ? { target: above, after: false } : null
}
function calculateDropPosition(event: DragEvent): DropSuggestion | null {
  const session = ui5GetGridDragSession()
  let target = itemFromPoint(event.clientX, event.clientY)
  let position: 'Before' | 'After' | undefined
  if (!target) {
    const close = closestItem(event.clientX, event.clientY)
    target = close?.target ?? null
    if (close?.after)
      position = 'After'
  }
  const list = wrappers()
  if (!target) {
    target = list.at(-1) ?? null
    position = 'After'
  }
  if (!target)
    return { target: null, position: 'After' }
  if (target.classList.contains('sapUiDnDGridIndicator'))
    return null
  const index = list.indexOf(target)
  if (!position) {
    const rect = target.getBoundingClientRect()
    position = ui5GridDropBeforeOrAfter({ isDraggedItem: session?.containerId === controlId.value && session.index === index, dragWidth: session?.rect.width ?? 0, targetLeft: rect.left, targetWidth: rect.width, cursorX: event.clientX, dragFromIndex, targetIndex: index })
  }
  return { target: index, position }
}
function showIndicator(next: DropSuggestion) {
  const session = ui5GetGridDragSession()
  const size = session && props.dropIndicatorSize ? props.dropIndicatorSize(session.index) : null
  const style = size
    ? { 'grid-row-start': `span ${size.rows}`, 'grid-column-start': `span ${size.columns}` }
    : { 'grid-column-start': session?.columnsSpan ?? 'span 1', 'grid-row-start': session?.rowsSpan ?? 'span 1' }
  const at = next.target === null ? items.value.length : next.position === 'Before' ? next.target : next.target + 1
  indicator.value = { at, style }
  dragFromIndex = at
}
/** GridDragOver#handleDragOver: freeze within 20px, move the indicator after the position is held for 200ms. */
function handleGridDragOver(event: DragEvent) {
  if (freeze && Math.abs(freeze.x - event.clientX) < 20 && Math.abs(freeze.y - event.clientY) < 20)
    return
  const next = calculateDropPosition(event)
  if (!next)
    return
  if (!suggestion || suggestion.target !== next.target || suggestion.position !== next.position) {
    suggestion = next
    holdStart = Date.now()
    return
  }
  if (Date.now() - holdStart <= 200)
    return
  const session = ui5GetGridDragSession()
  const sameContainer = session?.containerId === controlId.value
  if (sameContainer && next.target === session?.index)
    return
  if (sameContainer)
    hiddenIndex.value = session!.index
  showIndicator(next)
  freeze = { x: event.clientX, y: event.clientY }
}
function endDrag() {
  indicator.value = null
  hiddenIndex.value = null
  suggestion = null
  freeze = null
  dragFromIndex = null
}
const draggedIndex = ref<number | null>(null)
function onDragStart(index: number, event: DragEvent) {
  draggedIndex.value = index
  const wrapper = event.currentTarget as HTMLElement
  const style = getComputedStyle(wrapper)
  const rect = wrapper.getBoundingClientRect()
  ui5SetGridDragSession({ containerId: controlId.value, index, rect: { width: rect.width, height: rect.height }, columnsSpan: style.gridColumnStart || 'span 1', rowsSpan: style.gridRowStart || 'span 1' })
  dragFromIndex = index
  event.dataTransfer?.setData('text/plain', String(index))
}
function onDragEnd() {
  draggedIndex.value = null
  endDrag()
  ui5SetGridDragSession(null)
}
function onGridDragOver(event: DragEvent) {
  const session = ui5GetGridDragSession()
  if (!props.dragAndDrop || !session)
    return
  event.preventDefault()
  // A drag from another container has no index here until the indicator is shown (_bIsInSameContainer).
  if (session.containerId !== controlId.value && !indicator.value)
    dragFromIndex = null
  if (gridEnhanced.value)
    handleGridDragOver(event)
}
/** GridDragOver#_onDragLeave: leaving the container hides the indicator and shows the dragged item again. */
function onGridDragLeave(event: DragEvent) {
  const related = event.relatedTarget as Node | null
  if (related && root.value?.contains(related))
    return
  const session = ui5GetGridDragSession()
  endDrag()
  if (session?.containerId === controlId.value)
    dragFromIndex = session.index
}
function onGridDrop(event: DragEvent) {
  const session = ui5GetGridDragSession()
  if (!props.dragAndDrop || !session)
    return
  event.preventDefault()
  const sourceContainerId = session.containerId !== controlId.value ? session.containerId : undefined
  const list = wrappers()
  let result: { droppedIndex: number, dropPosition: 'Before' | 'After' | 'On' } | null = null
  if (gridEnhanced.value && suggestion) {
    result = { droppedIndex: suggestion.target ?? -1, dropPosition: suggestion.position }
  }
  else {
    // Without a suggested position (no dragover yet) or for On / OnOrBetween / Vertical: the item under the drop.
    const target = wrapperOf(event.target as Element | null)
    const index = target ? list.indexOf(target) : -1
    if (index >= 0) {
      const rect = target!.getBoundingClientRect()
      const position = rect.width > 0
        ? ui5CoreDropPosition(props.dropPosition, props.dropLayout, rect, event.clientX, event.clientY)
        : props.dropPosition === 'On' ? 'On' : (sourceContainerId || session.index < index ? 'After' : 'Before')
      result = { droppedIndex: index, dropPosition: position }
    }
    else if (!list.length) {
      result = { droppedIndex: -1, dropPosition: 'After' }
    }
  }
  endDrag()
  draggedIndex.value = null
  ui5SetGridDragSession(null)
  if (!result || (!sourceContainerId && result.droppedIndex === session.index))
    return
  emit('drop', { draggedIndex: session.index, ...result, ...(sourceContainerId ? { sourceContainerId } : {}) })
}
function onRootFocus(event: FocusEvent) {
  if (event.target === root.value)
    wrappers()[0]?.focus()
}

defineExpose<Ui5GridContainerPublicApi>({
  getId: () => controlId.value,
  getDomRef: () => root.value,
  getActiveLayout: () => activeLayout.value,
  focusItem: index => wrappers()[index]?.focus(),
})
</script>

<template>
  <div
    :id="controlId" ref="root" class="sapFGridContainer" :class="activeLayout ? `sapFGridContainer${activeLayout.replace('layout', 'Layout')}` : undefined"
    :style="width ? { width } : undefined" tabindex="0" @focus="onRootFocus"
  >
    <div :id="`${controlId}-before`" :tabindex="items.length > 0 ? 0 : -1" role="none" class="sapFGridContainerDummyArea" />
    <div
      :id="`${controlId}-listUl`" ref="grid" role="list" :aria-roledescription="getUi5FioriFMessage('GRIDCONTAINER_ROLEDESCRIPTION')"
      class="sapFGridContainerListUl" :class="{ sapFGridContainerSnapToRow: snapToRow, sapFGridContainerDenseFill: allowDenseFill }" :style="gridStyle"
      :title="tooltip || undefined" :aria-labelledby="ariaLabelledBy.join(' ') || undefined" :aria-describedby="ariaDescribedBy.join(' ') || undefined"
      @keydown="onKeydown" @dragover="onGridDragOver" @dragleave="onGridDragLeave" @drop="onGridDrop"
    >
      <template v-for="(item, index) in items" :key="item.key">
        <div v-if="indicator?.at === index" class="sapUiDnDGridIndicator" :style="indicator.style" />
        <div
          :id="`${controlId}-item-${item.key}`" :data-item-key="item.key" tabindex="-1" role="listitem"
          :draggable="dragAndDrop ? 'true' : undefined" class="sapFGCFocusable sapFGridContainerItemWrapper" :class="[{ sapFGridContainerItemFixedRows: item.layoutData && !ui5HasAutoHeight(item.layoutData), sapFGridContainerInvisiblePlaceholder: !item.visible }]"
          :style="[wrapperStyle(item), hiddenIndex === index ? { display: 'none' } : {}]"
          @dragstart="dragAndDrop && onDragStart(index, $event)"
          @dragend="onDragEnd"
        >
          <Render :node="item.node" />
        </div>
      </template>
      <div v-if="indicator && indicator.at >= items.length" class="sapUiDnDGridIndicator" :style="indicator.style" />
    </div>
    <div :id="`${controlId}-after`" tabindex="0" role="none" class="sapFGridContainerDummyArea" />
  </div>
</template>
