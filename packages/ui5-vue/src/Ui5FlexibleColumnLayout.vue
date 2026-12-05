<script setup lang="ts">
import type { Ui5FlexibleColumn, Ui5FlexibleColumnDistributionChange, Ui5FlexibleColumnLayoutProps, Ui5FlexibleColumnLayoutSlotContext, Ui5FlexibleColumnLayoutType, Ui5FlexibleColumnNavigationEvent, Ui5FlexibleColumnStateChange, Ui5FlexibleColumnWidths } from './ui5FlexibleColumnLayout'
import type { Ui5NavContainerEvent, Ui5NavContainerPublicApi, Ui5NavPage } from './ui5NavContainer'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { useElementSize } from '@vueuse/core'
import { computed, nextTick, onMounted, shallowReactive, shallowRef, useId, useTemplateRef, watch } from 'vue'
import Ui5FlexibleColumnSeparator from './internal/Ui5FlexibleColumnSeparator.vue'
import { flexibleColumns, getFlexibleColumnActions, getFlexibleColumnCapacity, getFlexibleColumnWidths } from './ui5FlexibleColumnLayout'
import { ui5FlexibleColumnLayoutMessages } from './ui5FlexibleColumnLayoutMessages'
import Ui5NavContainer from './Ui5NavContainer.vue'

const props = withDefaults(defineProps<Ui5FlexibleColumnLayoutProps>(), {
  autoFocus: true,
  visible: true,
  backgroundDesign: 'Transparent',
})
const emit = defineEmits<{
  'update:beginColumnPages': [pages: Ui5NavPage[]]
  'update:midColumnPages': [pages: Ui5NavPage[]]
  'update:endColumnPages': [pages: Ui5NavPage[]]
  'stateChange': [event: Ui5FlexibleColumnStateChange]
  'columnResize': [event: { beginColumn: boolean, midColumn: boolean, endColumn: boolean }]
  'columnsDistributionChange': [event: Ui5FlexibleColumnDistributionChange]
  'beginColumnNavigate': [event: Ui5FlexibleColumnNavigationEvent]
  'midColumnNavigate': [event: Ui5FlexibleColumnNavigationEvent]
  'endColumnNavigate': [event: Ui5FlexibleColumnNavigationEvent]
  'afterBeginColumnNavigate': [event: Ui5FlexibleColumnNavigationEvent]
  'afterMidColumnNavigate': [event: Ui5FlexibleColumnNavigationEvent]
  'afterEndColumnNavigate': [event: Ui5FlexibleColumnNavigationEvent]
}>()
defineSlots<{
  begin?: (scope: { page?: Ui5NavPage, active: boolean, visible: readonly Ui5FlexibleColumn[] }) => unknown
  mid?: (scope: { page?: Ui5NavPage, active: boolean, visible: readonly Ui5FlexibleColumn[] }) => unknown
  end?: (scope: { page?: Ui5NavPage, active: boolean, visible: readonly Ui5FlexibleColumn[] }) => unknown
  navigation?: (scope: Ui5FlexibleColumnLayoutSlotContext) => unknown
}>()
const layout = defineModel<Ui5FlexibleColumnLayoutType>('layout', { default: 'OneColumn' })
const id = props.id || `ui5-fcl-${useId()}`
const root = useTemplateRef<HTMLElement>('root')
const { width: measuredWidth } = useElementSize(root, { width: 1280, height: 0 })
const width = computed(() => measuredWidth.value || 1280)
const capacity = computed(() => getFlexibleColumnCapacity(width.value, props.phoneBreakpoint, props.tabletBreakpoint))
const media = computed(() => capacity.value === 3 ? 'desktop' : 'tablet')
const navs = shallowReactive<Partial<Record<Ui5FlexibleColumn, Ui5NavContainerPublicApi>>>({})
const pages = computed(() => ({ begin: props.beginColumnPages, mid: props.midColumnPages, end: props.endColumnPages }))
const initialPages = computed(() => ({ begin: props.initialBeginColumnPage, mid: props.initialMidColumnPage, end: props.initialEndColumnPage }))
const transitions = computed(() => ({ begin: props.defaultTransitionNameBeginColumn, mid: props.defaultTransitionNameMidColumn, end: props.defaultTransitionNameEndColumn }))
const messages = useUi5Messages(ui5FlexibleColumnLayoutMessages)
const labels = computed(() => ({
  begin: props.landmarkInfo?.firstColumnLabel || messages.value.beginColumn,
  mid: props.landmarkInfo?.middleColumnLabel || messages.value.midColumn,
  end: props.landmarkInfo?.lastColumnLabel || messages.value.endColumn,
}))
const remembered = shallowReactive<Record<string, Ui5FlexibleColumnWidths>>({})
const sizeKey = computed(() => `${media.value}:${layout.value}`)
type SeparatorPosition = 'begin' | 'end'
const drag = shallowRef<{ pointer: number, target: HTMLElement, position: SeparatorPosition, index: number, x: number, delta: number, before: Ui5FlexibleColumnWidths, next: Ui5FlexibleColumnWidths }>()
const defaults = computed(() => getFlexibleColumnWidths(layout.value, capacity.value, props.layoutData, props.phoneColumn, width.value - 32))
const widths = computed(() => drag.value?.next ?? (capacity.value > 1 ? remembered[sizeKey.value] : undefined) ?? defaults.value)
const visibleColumns = computed(() => flexibleColumns.filter((_, index) => widths.value[index]! > 0))
const logicalColumns = computed(() => {
  const full = getFlexibleColumnWidths(layout.value, 3)
  return flexibleColumns.filter((_, index) => full[index]! > 0 || (index === 2 && layout.value.startsWith('Three')))
})
const layoutScope = computed(() => ({ columns: logicalColumns.value, visible: visibleColumns.value, widths: widths.value, layout: layout.value, maxColumnsCount: capacity.value }))
const layoutActions = computed(() => capacity.value > 1 ? getFlexibleColumnActions(layout.value) : {})

const separators = computed(() => (['begin', 'end'] as const).flatMap((position) => {
  const target = layoutActions.value[position]
  if (!target)
    return []
  const end = position === 'end'
  const boundary = end ? 'mid' : 'begin'
  const index = visibleColumns.value.indexOf(boundary)
  const startDirection = end
    ? layout.value !== 'ThreeColumnsEndExpanded'
    : layout.value === 'TwoColumnsBeginExpanded' || layout.value === 'ThreeColumnsBeginExpandedEndHidden'
  const landmark = props.landmarkInfo
  const label = end
    ? (startDirection ? landmark?.middleColumnBackArrowLabel : landmark?.lastColumnForwardArrowLabel)
    : (startDirection ? landmark?.firstColumnBackArrowLabel : landmark?.middleColumnForwardArrowLabel)
  return [{ position, target, boundary, index, startDirection, label: label ?? (startDirection ? messages.value.expandFollowing : messages.value.expandPreceding) }]
}))

onMounted(() => stateChanged(false, false))
watch(capacity, () => stateChanged(false, true))
watch([layout, capacity], () => {
  drag.value = undefined
})
watch(() => props.layoutData, () => Object.keys(remembered).forEach(key => delete remembered[key]), { deep: true })
watch([widths, width], ([value, pixels], [previous, oldPixels]) => {
  if (drag.value)
    return
  const changed = value.map((size, index) => size * pixels !== previous[index]! * oldPixels)
  if (changed.some(Boolean))
    emit('columnResize', { beginColumn: changed[0]!, midColumn: changed[1]!, endColumn: changed[2]! })
}, { flush: 'post' })

function stateChanged(isNavigationArrow: boolean, isResize: boolean, next = layout.value) {
  emit('stateChange', { layout: next, maxColumnsCount: capacity.value, isNavigationArrow, isResize })
}

function updateLayout(next: Ui5FlexibleColumnLayoutType) {
  layout.value = next
  stateChanged(true, false, next)
}

function resizedWidths(index: number, before: Ui5FlexibleColumnWidths, delta: number): Ui5FlexibleColumnWidths {
  const left = flexibleColumns.indexOf(visibleColumns.value[index]!)
  const right = flexibleColumns.indexOf(visibleColumns.value[index + 1]!)
  if (left < 0 || right < 0)
    return before
  const currentLeft = before[left]!
  const total = currentLeft + before[right]!
  const minimum = Math.min(total / 2, 31200 / Math.max(1, width.value - separators.value.length * 16))
  const nextLeft = Math.round(Math.min(total - minimum, Math.max(minimum, currentLeft + delta)) * 100) / 100
  const next: [number, number, number] = [...before]
  next[left] = nextLeft
  next[right] = Math.round((total - nextLeft) * 100) / 100
  return next
}

function snapLayout(position: SeparatorPosition, before: Ui5FlexibleColumnWidths, delta: number) {
  if (position === 'begin' && layout.value === 'ThreeColumnsMidExpanded'
    && (capacity.value === 2 ? delta >= 2 : before[0] + delta >= 33)) {
    return 'ThreeColumnsMidExpandedEndHidden'
  }
  if (layout.value === 'ThreeColumnsMidExpandedEndHidden'
    && ((position === 'begin' && before[0] + delta < 33) || (position === 'end' && delta <= -2))) {
    return 'ThreeColumnsMidExpanded'
  }
}

function commitResize(position: SeparatorPosition, before: Ui5FlexibleColumnWidths, next: Ui5FlexibleColumnWidths, delta: number) {
  const snap = snapLayout(position, before, delta)
  if (snap) {
    updateLayout(snap)
    return
  }
  saveWidths(next)
}

function saveWidths(value: Ui5FlexibleColumnWidths) {
  const beginWider = value[0] >= value[1]
  const nextLayout = layout.value.startsWith('TwoColumns')
    ? (beginWider ? 'TwoColumnsBeginExpanded' : 'TwoColumnsMidExpanded')
    : layout.value.endsWith('EndHidden')
      ? (beginWider ? 'ThreeColumnsBeginExpandedEndHidden' : 'ThreeColumnsMidExpandedEndHidden')
      : (value[2] > value[1] ? 'ThreeColumnsEndExpanded' : 'ThreeColumnsMidExpanded')
  if (value.every((size, index) => size === widths.value[index]))
    return
  remembered[`${media.value}:${nextLayout}`] = value
  if (nextLayout !== layout.value)
    updateLayout(nextLayout)
  emit('columnsDistributionChange', { layout: nextLayout, media: media.value, columnsSizes: value.join('/') })
}

function direction(element: Element) {
  return getComputedStyle(element).direction === 'rtl' ? -1 : 1
}

function startDrag(event: PointerEvent, position: SeparatorPosition, index: number) {
  if (event.button !== 0 || drag.value)
    return
  const target = event.currentTarget as HTMLElement
  drag.value = { pointer: event.pointerId, target, position, index, x: event.clientX, delta: 0, before: widths.value, next: widths.value }
  target.setPointerCapture?.(event.pointerId)
}

function moveDrag(event: PointerEvent) {
  const current = drag.value
  if (current?.pointer !== event.pointerId)
    return
  const delta = (event.clientX - current.x) * direction(current.target) * 100 / Math.max(1, width.value - separators.value.length * 16)
  drag.value = { ...current, delta, next: resizedWidths(current.index, current.before, delta) }
}

function stopDrag(event: PointerEvent) {
  const current = drag.value
  if (current?.pointer !== event.pointerId)
    return
  drag.value = undefined
  if (event.type === 'pointerup')
    commitResize(current.position, current.before, current.next, current.delta)
}

function resizeWithKeys(event: KeyboardEvent, position: SeparatorPosition, index: number, target: Ui5FlexibleColumnLayoutType) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    updateLayout(target)
    return
  }
  const step = (event.shiftKey ? 1 : 20) * 100 / Math.max(1, width.value - separators.value.length * 16)
  const horizontal = (event.key === 'ArrowRight' ? step : -step) * direction(event.currentTarget as Element)
  const delta = { ArrowLeft: horizontal, ArrowRight: horizontal, ArrowUp: -step, ArrowDown: step, Home: -100, End: 100 }[event.key]
  if (delta === undefined)
    return
  event.preventDefault()
  commitResize(position, widths.value, resizedWidths(index, widths.value, delta), delta)
}

const focusHistory = new Map<string, HTMLElement>()
function onNavigate(column: Ui5FlexibleColumn, event: Ui5NavContainerEvent) {
  const details = { ...event, column }
  if (event.type === 'navigate') {
    if (column === 'begin')
      emit('beginColumnNavigate', details)
    else if (column === 'mid')
      emit('midColumnNavigate', details)
    else
      emit('endColumnNavigate', details)
  }
  else if (column === 'begin') {
    emit('afterBeginColumnNavigate', details)
  }
  else if (column === 'mid') {
    emit('afterMidColumnNavigate', details)
  }
  else {
    emit('afterEndColumnNavigate', details)
  }
  if (!props.restoreFocusOnBackNavigation || event.isDefaultPrevented())
    return
  if (event.type === 'navigate') {
    const active = root.value?.ownerDocument.activeElement
    if (active instanceof HTMLElement && navs[column]?.getDomRef()?.contains(active))
      focusHistory.set(`${column}:${event.parameters.fromId}`, active)
  }
  else if (!event.parameters.isTo && visibleColumns.value.includes(column)) {
    void nextTick(() => nextTick(() => focusHistory.get(`${column}:${event.parameters.toId}`)?.focus()))
  }
}

function updatePages(column: Ui5FlexibleColumn, value: Ui5NavPage[]) {
  if (column === 'begin')
    emit('update:beginColumnPages', value)
  else if (column === 'mid')
    emit('update:midColumnPages', value)
  else
    emit('update:endColumnPages', value)
}

function pageColumn(pageId: string) {
  return flexibleColumns.find(column => navs[column]?.getPage(pageId))
}
function to(pageId: string, transition?: string, data?: unknown) {
  const column = pageColumn(pageId)
  if (column)
    navs[column]?.to(pageId, transition, data)
}
function backToPage(pageId: string, data?: unknown) {
  const column = pageColumn(pageId)
  if (column)
    navs[column]?.backToPage(pageId, data)
}

const columnApi = Object.fromEntries(flexibleColumns.map(column => [column, {
  pages: () => navs[column]?.getPages() ?? [],
  currentPage: () => navs[column]?.getCurrentPage() ?? null,
  addPage: (page: Ui5NavPage) => navs[column]?.addPage(page),
  insertPage: (page: Ui5NavPage, index: number) => navs[column]?.insertPage(page, index),
  removePage: (page: Ui5NavPage | string | number) => navs[column]?.removePage(page) ?? null,
  removeAllPages: () => navs[column]?.removeAllPages() ?? [],
  to: (page: string, transition?: string, data?: unknown) => navs[column]?.to(page, transition, data),
  back: (data?: unknown) => navs[column]?.back(data),
  backToPage: (page: string, data?: unknown) => navs[column]?.backToPage(page, data),
  backToTop: (data?: unknown) => navs[column]?.backToTop(data),
}]))
const begin = columnApi.begin!
const mid = columnApi.mid!
const end = columnApi.end!
defineExpose({
  getId: () => id,
  getDomRef: () => root.value,
  getLayout: () => layout.value,
  setLayout: (value: Ui5FlexibleColumnLayoutType) => { layout.value = value },
  getMaxColumnsCount: () => capacity.value,
  getVisibleColumns: () => visibleColumns.value,
  getColumnWidths: () => widths.value,
  getBeginColumnPages: begin.pages,
  getMidColumnPages: mid.pages,
  getEndColumnPages: end.pages,
  addBeginColumnPage: begin.addPage,
  addMidColumnPage: mid.addPage,
  addEndColumnPage: end.addPage,
  insertBeginColumnPage: begin.insertPage,
  insertMidColumnPage: mid.insertPage,
  insertEndColumnPage: end.insertPage,
  removeBeginColumnPage: begin.removePage,
  removeMidColumnPage: mid.removePage,
  removeEndColumnPage: end.removePage,
  removeAllBeginColumnPages: begin.removeAllPages,
  removeAllMidColumnPages: mid.removeAllPages,
  removeAllEndColumnPages: end.removeAllPages,
  getCurrentBeginColumnPage: begin.currentPage,
  getCurrentMidColumnPage: mid.currentPage,
  getCurrentEndColumnPage: end.currentPage,
  to,
  toBeginColumnPage: begin.to,
  toMidColumnPage: mid.to,
  toEndColumnPage: end.to,
  backToPage,
  backBeginColumn: begin.back,
  backMidColumn: mid.back,
  backEndColumn: end.back,
  backBeginColumnToPage: begin.backToPage,
  backMidColumnToPage: mid.backToPage,
  backEndColumnToPage: end.backToPage,
  backToTopBeginColumn: begin.backToTop,
  backToTopMidColumn: mid.backToTop,
  backToTopEndColumn: end.backToTop,
})
</script>

<template>
  <div v-show="visible" :id="id" ref="root" class="sapFFCL ui5-flexible-column-layout" :class="[`sapFFCLBackgroundDesign${backgroundDesign}`, { 'ui5-flexible-column-layout--dragging': drag }]">
    <slot name="navigation" v-bind="layoutScope" />
    <div class="ui5-flexible-column-layout__body">
      <template v-for="(column, index) in flexibleColumns" :key="column">
        <div
          v-show="visibleColumns.includes(column)"
          :id="`${id}-${column}Column`"
          class="sapFFCLColumn ui5-flexible-column-layout__column"
          :class="[`sapFFCLColumn${column.charAt(0).toUpperCase() + column.slice(1)}`, { sapFFCLColumnActive: visibleColumns.includes(column) }]"
          :style="{ flexGrow: widths[index] }"
          :role="labels[column] ? 'region' : undefined"
          :aria-label="labels[column]"
        >
          <div class="sapFFCLColumnContent ui5-flexible-column-layout__content">
            <Ui5NavContainer
              :ref="instance => { navs[column] = (instance as Ui5NavContainerPublicApi | null) ?? undefined }"
              :pages="pages[column]"
              :initial-page="initialPages[column]"
              :auto-focus="autoFocus && visibleColumns.includes(column)"
              :default-transition-name="transitions[column]"
              @update:pages="updatePages(column, $event)"
              @navigate="onNavigate(column, $event)"
              @after-navigate="onNavigate(column, $event)"
            >
              <template #beforeContent>
                <slot v-if="!(navs[column]?.getPages() ?? pages[column])?.length" :name="column" :active="visibleColumns.includes(column)" :visible="visibleColumns" />
              </template>
              <template #page="{ page, active }">
                <slot :name="column" :page="page" :active="active && visibleColumns.includes(column)" :visible="visibleColumns">
                  {{ page.title || page.id }}
                </slot>
              </template>
            </Ui5NavContainer>
          </div>
        </div>

        <Ui5FlexibleColumnSeparator
          v-for="separator in separators.filter(item => item.boundary === column)"
          :id="`${id}-separator-${separator.position}`"
          :key="separator.position"
          :controls="`${id}-${column}Column`"
          :label="separator.label"
          :value="widths[index]"
          :start-direction="separator.startDirection"
          @resize-start="startDrag($event, separator.position, separator.index)"
          @resize-move="moveDrag"
          @resize-stop="stopDrag"
          @resize-key="resizeWithKeys($event, separator.position, separator.index, separator.target)"
          @change-layout="updateLayout(separator.target)"
        />
      </template>
    </div>
  </div>
</template>

<style scoped>
.ui5-flexible-column-layout.sapFFCL {
  display: flex;
  flex-direction: column;
  overflow: hidden;
  height: 100%;
  min-height: 0;
  width: 100%;
}
.ui5-flexible-column-layout__body {
  display: flex;
  flex: 1;
  min-height: 0;
  overflow: hidden;
}
.ui5-flexible-column-layout__body > .ui5-flexible-column-layout__column {
  position: relative;
  min-width: 0;
  min-height: 0;
  flex-basis: 0;
  overflow: hidden;
  transition: flex-grow 0.35s ease;
}
.ui5-flexible-column-layout--dragging .ui5-flexible-column-layout__body > .ui5-flexible-column-layout__column {
  transition: none;
}
@media (prefers-reduced-motion: reduce) {
  .ui5-flexible-column-layout__body > .ui5-flexible-column-layout__column {
    transition: none;
  }
}
.ui5-flexible-column-layout__column > .ui5-flexible-column-layout__content {
  position: relative;
  height: 100%;
  overflow: auto;
  background: var(--sapBackgroundColor);
}
.sapFFCLBackgroundDesignTransparent .ui5-flexible-column-layout__content {
  background: transparent;
}
.sapFFCLBackgroundDesignTranslucent .ui5-flexible-column-layout__content {
  background: var(--sapGroup_ContentBackground);
}
</style>
