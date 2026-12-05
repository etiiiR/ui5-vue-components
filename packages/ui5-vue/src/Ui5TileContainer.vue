<script setup lang="ts">
import type { VNode } from 'vue'
import { cloneVNode, computed, h, nextTick, onBeforeUnmount, onMounted, ref, useId, useSlots } from 'vue'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import { UI5_TILE_PAGER_HEIGHT, ui5TileContainerIndexAt, ui5TileContainerLayout, ui5TileContainerNavigate, ui5TileContainerPosition } from './ui5Tile'

/**
 * sap.m.TileContainer (deprecated since SAPUI5 1.50, use GridContainer): the tiles (default slot) are laid out page by
 * page in a grid of 210x242px slots, with the pager dots, the edges and the left / right scrollers of the SAPUI5 1.153
 * renderer. Keyboard handling follows 1.153: arrows / Home / End / Page Up / Page Down move the focus, and in `editable`
 * mode Ctrl+arrow / Ctrl+Home / Ctrl+End move the tile (`tileMove`) and Delete removes it (`tileDelete`). Tiles are
 * dragged to a new slot in edit mode (`tileMove`), and a horizontal drag on empty space or touch swipes the page. The
 * slot order is owned by the parent: handle `tileMove` ({ tile, newIndex }) by reordering the tiles. `allowAdd` and
 * `tileAdd` are declared for API parity; as in SAPUI5 1.153 they have no behavior.
 */
defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{
  id?: string
  width?: string
  height?: string
  editable?: boolean
  allowAdd?: boolean
}>(), { id: undefined, width: '100%', height: '100%', editable: false, allowAdd: false })
const emit = defineEmits<{ tileDelete: [event: { tile: VNode, index: number }], tileMove: [event: { tile: VNode, newIndex: number }], tileAdd: [] }>()
const slots = useSlots()
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-tile-container-${generatedId}`)
const root = ref<HTMLElement | null>(null)
const size = ref({ width: 0, height: 0 })
const page = ref(0)
const focusedIndex = ref(0)
let observer: ResizeObserver | null = null

const tiles = computed(() => ui5SlotChildren(slots.default?.()))
const layout = computed(() => ui5TileContainerLayout(size.value.width, size.value.height, tiles.value.length))
const currentPage = computed(() => Math.min(page.value, layout.value.pageCount - 1))
const scrollHeight = computed(() => Math.max(0, size.value.height - UI5_TILE_PAGER_HEIGHT))

function measure() {
  if (root.value)
    size.value = { width: root.value.clientWidth, height: root.value.clientHeight }
}
onMounted(() => {
  measure()
  if (typeof ResizeObserver !== 'undefined') {
    observer = new ResizeObserver(measure)
    if (root.value)
      observer.observe(root.value)
  }
})
onBeforeUnmount(() => observer?.disconnect())
function scrollTo(next: number) {
  page.value = Math.max(0, Math.min(layout.value.pageCount - 1, next))
}
function pageOf(index: number) {
  return Math.floor(index / layout.value.perPage)
}
/** Scrolls to the page of the tile at `index` (SAPUI5 scrollIntoView). */
function scrollIntoView(index: number) {
  scrollTo(pageOf(index))
}
function getPageCount() {
  return layout.value.pageCount
}
function getCurrentPage() {
  return currentPage.value
}
function focusTile(index: number) {
  focusedIndex.value = index
  scrollIntoView(index)
  void nextTick(() => root.value?.querySelectorAll<HTMLElement>('.sapMTCCnt > [role="option"]')[index]?.focus())
}
function tileIdOf(index: number) {
  const id = tiles.value[index]?.props?.id
  return typeof id === 'string' ? id : undefined
}
function moveTile(index: number, newIndex: number) {
  if (newIndex !== index)
    emit('tileMove', { tile: tiles.value[index], newIndex })
}
function onKeydown(event: KeyboardEvent) {
  const target = (event.target as HTMLElement).closest('[role="option"]')
  if (!target || tiles.value.length === 0)
    return
  const current = Array.from(target.parentElement?.children ?? []).indexOf(target)
  if (event.key === 'Delete') {
    if (props.editable && current >= 0) {
      event.preventDefault()
      emit('tileDelete', { tile: tiles.value[current], index: current })
      focusTile(Math.min(current, tiles.value.length - 2))
    }
    return
  }
  const next = ui5TileContainerNavigate(layout.value, tiles.value.length, current, event.key, event.ctrlKey)
  if (next === undefined)
    return
  event.preventDefault()
  if (event.ctrlKey && props.editable && event.key !== 'PageUp' && event.key !== 'PageDown') {
    moveTile(current, next)
    focusedIndex.value = next
    scrollIntoView(next)
    void nextTick(() => root.value?.querySelectorAll<HTMLElement>('.sapMTCCnt > [role="option"]')[next]?.focus())
    return
  }
  focusTile(next)
}
// Dragging: a tile in edit mode follows the pointer and is dropped on the slot below it; empty space / touch swipes pages.
const drag = ref<{ index: number, startX: number, startY: number, dx: number, dy: number, started: boolean } | null>(null)
const swipe = ref<{ startX: number, dx: number } | null>(null)
function onPointerDown(event: PointerEvent) {
  if (event.button !== 0 && event.pointerType === 'mouse')
    return
  const target = event.target as HTMLElement
  const tileElement = target.closest<HTMLElement>('[role="option"]')
  if (tileElement && props.editable) {
    if (target.closest('.sapMTCRemove'))
      return
    const index = Array.from(tileElement.parentElement?.children ?? []).indexOf(tileElement)
    drag.value = { index, startX: event.clientX, startY: event.clientY, dx: 0, dy: 0, started: false }
  }
  else {
    swipe.value = { startX: event.clientX, dx: 0 }
  }
  document.addEventListener('pointermove', onPointerMove)
  document.addEventListener('pointerup', onPointerUp)
  document.addEventListener('pointercancel', onPointerUp)
}
function onPointerMove(event: PointerEvent) {
  if (drag.value) {
    drag.value.dx = event.clientX - drag.value.startX
    drag.value.dy = event.clientY - drag.value.startY
    if (!drag.value.started && Math.abs(drag.value.dx) > 5)
      drag.value.started = true
  }
  else if (swipe.value) {
    swipe.value.dx = event.clientX - swipe.value.startX
  }
}
function onPointerUp() {
  document.removeEventListener('pointermove', onPointerMove)
  document.removeEventListener('pointerup', onPointerUp)
  document.removeEventListener('pointercancel', onPointerUp)
  if (drag.value?.started) {
    const { index, dx, dy } = drag.value
    const origin = ui5TileContainerPosition(layout.value, size.value.width, index)
    const target = ui5TileContainerIndexAt(layout.value, tiles.value.length, currentPage.value, origin.x - currentPage.value * size.value.width + dx, origin.y + dy)
    moveTile(index, target)
  }
  else if (swipe.value && Math.abs(swipe.value.dx) > 50) {
    scrollTo(currentPage.value + (swipe.value.dx < 0 ? 1 : -1))
  }
  drag.value = null
  swipe.value = null
}
onBeforeUnmount(() => {
  document.removeEventListener('pointermove', onPointerMove)
  document.removeEventListener('pointerup', onPointerUp)
  document.removeEventListener('pointercancel', onPointerUp)
})
defineExpose({ scrollIntoView, getPageCount, getCurrentPage })
function renderTiles() {
  return tiles.value.map((tile, index) => {
    const base = ui5TileContainerPosition(layout.value, size.value.width, index)
    const dragged = drag.value?.started && drag.value.index === index ? drag.value : null
    const position = dragged ? { x: base.x + dragged.dx, y: base.y + dragged.dy } : base
    return cloneVNode(tile, {
      'role': 'option',
      'aria-roledescription': 'Tile',
      'aria-posinset': index + 1,
      'aria-setsize': tiles.value.length,
      'tabindex': index === Math.min(focusedIndex.value, tiles.value.length - 1) ? 0 : -1,
      'style': { transform: `translate3d(${position.x}px, ${position.y}px, 0px)`, ...(dragged ? { zIndex: 1 } : {}) },
      'onFocusin': () => { focusedIndex.value = index },
      'onRemove': () => {
        if (props.editable)
          emit('tileDelete', { tile, index })
      },
    })
  })
}
const Tiles = () => renderTiles()
function Pager() {
  return h('div', { id: `${controlId.value}-pager`, class: 'sapMTCPager', style: { display: layout.value.pageCount > 1 ? 'block' : 'none' } }, Array.from({ length: layout.value.pageCount }, (_, index) => h('span', { class: index === currentPage.value ? 'sapMTCActive' : undefined, onClick: () => scrollTo(index) })))
}
</script>

<template>
  <div
    :id="controlId"
    ref="root"
    v-bind="$attrs"
    tabindex="-1"
    :aria-readonly="!editable || undefined"
    role="listbox"
    aria-multiselectable="false"
    class="sapMTC"
    :class="{ sapMTCEditable: editable }"
    :style="{ height, width }"
    :aria-activedescendant="tileIdOf(Math.min(focusedIndex, tiles.length - 1))"
    @keydown="onKeydown"
    @pointerdown="onPointerDown"
  >
    <div :id="`${controlId}-scrl`" class="sapMTCScrl" :style="{ height: `${scrollHeight}px`, overflow: 'hidden', width: `${size.width}px` }">
      <div :id="`${controlId}-blind`" class="sapMTCBlind" :style="{ top: '0px', left: '0px', right: 'auto', width: `${size.width}px`, height: `${scrollHeight}px` }" />
      <div :id="`${controlId}-cnt`" role="group" class="sapMTCCnt" :style="{ height: '0px', width: '0px', transform: `translate3d(${-currentPage * size.width}px, 0px, 0px)` }">
        <Tiles />
      </div>
    </div>
    <Pager />
    <div :id="`${controlId}-leftedge`" class="sapMTCEdgeLeft" :style="{ top: '0px', left: '0px', right: 'auto', height: `${scrollHeight}px` }" />
    <div :id="`${controlId}-rightedge`" class="sapMTCEdgeRight" :style="{ top: '0px', right: '0px', left: 'auto', height: `${scrollHeight}px` }" />
    <div :id="`${controlId}-leftscroller`" tabindex="-1" class="sapMTCScroller sapMTCLeft" :style="{ left: '-100px', display: currentPage > 0 ? 'block' : 'none' }" @click="scrollTo(currentPage - 1)">
      <div class="sapMTCInner" />
    </div>
    <div :id="`${controlId}-rightscroller`" tabindex="-1" class="sapMTCScroller sapMTCRight" :style="{ right: '1rem', display: currentPage < layout.pageCount - 1 ? 'block' : 'none' }" @click="scrollTo(currentPage + 1)">
      <div class="sapMTCInner" />
    </div>
  </div>
</template>
