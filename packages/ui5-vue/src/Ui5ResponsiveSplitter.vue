<script setup lang="ts">
import type { VNode } from 'vue'
import type { Ui5ResponsiveSplitterContainer, Ui5ResponsiveSplitterPageContent, Ui5ResponsiveSplitterPane, Ui5ResponsiveSplitterProps, Ui5ResponsiveSplitterPublicApi } from './ui5ResponsiveSplitter'
import type { Ui5SplitterLayoutData, Ui5SplitterOrientation } from './ui5Splitter'
import { cloneVNode, computed, getCurrentInstance, h, nextTick, onBeforeUnmount, onMounted, ref, useId, useSlots, watch } from 'vue'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import { withUi5ControlBase } from './ui5ControlBase'
import { getUi5LayoutMessage } from './ui5LayoutMessages'
import Ui5PaneContainer from './Ui5PaneContainer.vue'
import { arrangeResponsiveSplitter, responsiveSplitterIntervals } from './ui5ResponsiveSplitter'
import { ui5ResponsiveSplitterMetadata } from './ui5ResponsiveSplitterMetadata'
import Ui5SplitPane from './Ui5SplitPane.vue'
import Ui5Splitter from './Ui5Splitter.vue'

/**
 * sap.ui.layout.ResponsiveSplitter (ResponsiveSplitterRenderer): the Ui5PaneContainer / Ui5SplitPane tree of the default
 * slot becomes nested AssociativeSplitters. Panes whose requiredParentWidth exceeds the width move to pages of their own
 * (ResponsiveSplitterPage), switched with the paginator; inactive pages render SAPUI5's invisible placeholder.
 */
const props = withDefaults(defineProps<Ui5ResponsiveSplitterProps>(), { id: undefined, width: '100%', height: '100%', defaultPane: undefined })
const emit = defineEmits<{ 'update:width': [value: string], 'update:height': [value: string], 'update:defaultPane': [value: string | undefined] }>()
const slots = useSlots()
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-responsive-splitter-${generatedId}`)
const root = ref<HTMLElement | null>(null)
const width = ref(props.width)
const height = ref(props.height)
const defaultPane = ref(props.defaultPane)
watch(() => props.width, value => width.value = value)
watch(() => props.height, value => height.value = value)
watch(() => props.defaultPane, value => defaultPane.value = value)

const MAX_VISIBLE_BUTTONS = 7

/** The PaneContainer / SplitPane tree from the slot vnodes. */
function parse(node: VNode, path: string): Ui5ResponsiveSplitterContainer | Ui5ResponsiveSplitterPane | null {
  const nodeProps = (node.props ?? {}) as Record<string, unknown>
  const childSlots = node.children && typeof node.children === 'object' && !Array.isArray(node.children) ? node.children as { default?: () => unknown[] } : {}
  const children = ui5SlotChildren(childSlots.default?.())
  if (node.type === Ui5PaneContainer) {
    return {
      kind: 'container',
      id: (nodeProps.id as string | undefined) ?? path,
      orientation: (nodeProps.orientation as Ui5SplitterOrientation | undefined) ?? 'Horizontal',
      layoutData: (nodeProps.layoutData ?? nodeProps['layout-data']) as Ui5SplitterLayoutData | undefined,
      panes: children.map((child, index) => parse(child, `${path}-${index}`)).filter(pane => pane !== null),
      onResize: nodeProps.onResize as ((event: unknown) => void) | undefined,
    }
  }
  if (node.type === Ui5SplitPane) {
    const content = children[0] ?? null
    return {
      kind: 'pane',
      id: (nodeProps.id as string | undefined) ?? undefined,
      demandPane: nodeProps.demandPane !== false && nodeProps['demand-pane'] !== false,
      requiredParentWidth: Number(nodeProps.requiredParentWidth ?? nodeProps['required-parent-width'] ?? 800),
      content,
      layoutData: (nodeProps.layoutData ?? nodeProps['layout-data'] ?? content?.props?.layoutData) as Ui5SplitterLayoutData | undefined,
    }
  }
  return null
}
function rootContainer() {
  const node = ui5SlotChildren(slots.default?.())[0]
  const parsed = node ? parse(node, `${controlId.value}-pc`) : null
  return parsed?.kind === 'container' ? parsed : null
}

/** The arrangement depends on the slot (read at render time, slots are not reactive) and the measured width. */
const measuredWidth = ref<number | null>(null)
const activePage = ref(0)
const focusedButton = ref(0)
const firstVisibleButton = ref(0)

function getLayout() {
  const container = rootContainer()
  const intervals = responsiveSplitterIntervals(container)
  const maxPageCount = intervals.reduce((max, interval) => Math.max(max, interval.pagesCount), 0)
  const width = measuredWidth.value
  const interval = width === null ? null : intervals.find(item => item.from < width && width <= item.to) ?? null
  const arrangement = container && interval ? arrangeResponsiveSplitter(container, interval.from, maxPageCount, defaultPane.value) : null
  return { container, maxPageCount, interval, arrangement }
}
/** ResponsiveSplitter#_onParentResize: a new interval re-arranges the content and activates the default page. */
let currentInterval: string | null = null
function onLayout(layout: ReturnType<typeof getLayout>) {
  const key = layout.interval ? `${layout.interval.from}:${layout.maxPageCount}` : null
  if (key === currentInterval)
    return
  currentInterval = key
  const index = layout.arrangement?.defaultPageIndex ?? 0
  activePage.value = index
  focusedButton.value = index
  firstVisibleButton.value = 0
}

function measure() {
  measuredWidth.value = root.value?.clientWidth ?? null
}
let observer: ResizeObserver | undefined
onMounted(() => {
  measure()
  if (typeof ResizeObserver !== 'undefined' && root.value) {
    observer = new ResizeObserver(measure)
    observer.observe(root.value)
  }
})
onBeforeUnmount(() => observer?.disconnect())

/** ResponsiveSplitter#_setSplitterBarsTooltips: "Resize between pane 1 and pane 2" (nested: "2.1" and "2.2"). */
function barTitles(count: number, parent?: number) {
  return Array.from({ length: Math.max(count - 1, 0) }, (_, index) => {
    const label = (position: number) => parent ? `${parent}.${position}` : String(position)
    return getUi5LayoutMessage('RESPONSIVE_SPLITTER_RESIZE', label(index + 1), label(index + 2))
  })
}
function paneContent(pane: Ui5ResponsiveSplitterPane, withLayoutData: boolean) {
  if (!pane.content)
    return null
  if (withLayoutData && pane.layoutData && !pane.content.props?.layoutData)
    return cloneVNode(pane.content, { layoutData: pane.layoutData })
  return pane.content
}
function renderSplitter(content: Extract<Ui5ResponsiveSplitterPageContent, { kind: 'splitter' }>, parent?: number): VNode {
  const container = content.container
  return h(Ui5Splitter, {
    key: container.id,
    id: `${container.id}-splitter`,
    orientation: container.orientation,
    height: '100%',
    associative: true,
    barTitles: barTitles(content.areas.length, parent),
    layoutData: container.layoutData,
    onResize: (event: { parameters: { oldSizes: number[], newSizes: number[] } }) => container.onResize?.({ oldSizes: event.parameters.oldSizes, newSizes: event.parameters.newSizes }),
  }, {
    default: () => content.areas.map((area, index) => 'pane' in area ? paneContent(area.pane, true) : renderSplitter(area.splitter, index + 1)),
  })
}
function Pages() {
  const layout = getLayout()
  onLayout(layout)
  const { arrangement, maxPageCount } = layout
  if (!arrangement)
    return []
  return Array.from({ length: maxPageCount }, (_, index) => {
    const pageId = `${controlId.value}-page${index}`
    const content = arrangement.pages[index]
    if (index !== activePage.value)
      return h('span', { 'id': `sap-ui-invisible-${pageId}`, 'aria-hidden': 'true', 'class': 'sapUiHiddenPlaceholder', 'key': pageId })
    return h('div', { id: pageId, class: 'sapUiResponsiveSplitterPage', key: pageId }, content ? [content.kind === 'splitter' ? renderSplitter(content) : paneContent(content.pane, false)] : [])
  })
}

/** ResponsiveSplitter#_setPaginatorVisibility / _activatePage / _updatePaginatorButtonsTooltips. */
function paginatorState(layout: ReturnType<typeof getLayout>) {
  const { arrangement, maxPageCount } = layout
  const pageCount = (arrangement?.hiddenPanes.length ?? 0) + 1
  const visible = maxPageCount > 1 && pageCount > 1
  const showNavButtons = pageCount < MAX_VISIBLE_BUTTONS
  const visibleCount = visible ? Math.min(pageCount, MAX_VISIBLE_BUTTONS) : 0
  const homeCount = arrangement?.pages[0]?.kind === 'splitter' ? arrangement.pages[0].areas.length : 1
  let homeTitle = `${getUi5LayoutMessage('RESPONSIVE_SPLITTER_HOME')} `
  for (let index = 1; index <= homeCount; index++) {
    homeTitle += index
    if (index < homeCount - 1)
      homeTitle += ', '
    else if (index === homeCount - 1)
      homeTitle += ` ${getUi5LayoutMessage('RESPONSIVE_SPLITTER_AND')} `
  }
  const visibleIndexes: number[] = []
  const buttons = Array.from({ length: maxPageCount }, (_, index) => {
    const shown = index >= firstVisibleButton.value && index < firstVisibleButton.value + visibleCount
    if (shown)
      visibleIndexes.push(index)
    return { index, shown }
  })
  return {
    visible,
    showNavButtons,
    withNavButtons: visible && !showNavButtons,
    buttons: buttons.map(({ index, shown }) => {
      const position = visibleIndexes.indexOf(index)
      return {
        index,
        shown,
        selected: index === activePage.value,
        tabindex: shown ? (index === focusedButton.value ? 0 : -1) : 0,
        title: !shown ? undefined : position === 0 ? homeTitle : `${getUi5LayoutMessage('RESPONSIVE_SPLITTER_GOTO')} ${homeCount + position}`,
      }
    }),
    visibleIndexes,
  }
}
function Paginator() {
  const layout = getLayout()
  if (!layout.arrangement || layout.maxPageCount <= 1)
    return null
  const state = paginatorState(layout)
  lastPaginator = state
  const navClass = (direction: string) => ['sapUiResponsiveSplitterPaginatorNavButton', { sapUiResponsiveSplitterHiddenPaginatorButton: !state.withNavButtons }, `sapUiResponsiveSplitterPaginatorButton${direction}`]
  return h('div', { class: ['sapUiResponsiveSplitterPaginator', { sapUiResponsiveSplitterWithNavButtons: state.withNavButtons }], role: 'navigation', tabindex: '-1', onKeydown: onPaginatorKeydown }, [
    h('div', { class: navClass('Back'), onClick: back }),
    h('div', { 'role': 'listbox', 'aria-multiselectable': 'true', 'aria-label': getUi5LayoutMessage('RESPONSIVE_SPLITTER_ARIA_PAGINATOR_LABEL'), 'aria-controls': controlId.value, 'class': 'sapUiResponsiveSplitterPaginatorButtons' }, state.buttons.map(button => h('div', {
      'key': button.index,
      'tabindex': button.tabindex,
      'page-index': button.index,
      'role': 'option',
      'aria-selected': button.selected ? 'true' : 'false',
      'class': ['sapUiResponsiveSplitterPaginatorButton', { sapUiResponsiveSplitterHiddenElement: !button.shown, sapUiResponsiveSplitterPaginatorSelectedButton: button.selected }],
      'title': button.title,
      'onClick': () => activate(button.index),
    }))),
    h('div', { class: navClass('Forward'), onClick: forward }),
  ])
}
let lastPaginator: ReturnType<typeof paginatorState> | null = null
function paginatorVisible() {
  const layout = getLayout()
  return layout.maxPageCount > 1 && ((layout.arrangement?.hiddenPanes.length ?? 0) + 1) > 1
}

function activate(index: number) {
  activePage.value = index
  focusedButton.value = index
}
/** _handlePaginatorForward / _handlePaginatorBack: scroll the visible buttons window. */
function forward() {
  const hiddenCount = getLayout().arrangement?.hiddenPanes.length ?? 0
  if (firstVisibleButton.value + MAX_VISIBLE_BUTTONS <= hiddenCount)
    firstVisibleButton.value++
}
function back() {
  if (firstVisibleButton.value > 0)
    firstVisibleButton.value--
}
function onPaginatorKeydown(event: KeyboardEvent) {
  const visible = lastPaginator?.visibleIndexes ?? []
  const current = visible.indexOf(focusedButton.value)
  if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
    const next = visible[current + (event.key === 'ArrowRight' ? 1 : -1)]
    if (next === undefined) {
      if (event.key === 'ArrowRight')
        forward()
      else
        back()
      return
    }
    event.preventDefault()
    focusedButton.value = next
    void nextTick(() => root.value?.querySelector<HTMLElement>(`[page-index="${next}"]`)?.focus())
  }
  else if (event.key === 'Enter' || event.key === ' ') {
    const index = Number((event.target as HTMLElement).getAttribute('page-index'))
    if (!Number.isNaN(index)) {
      event.preventDefault()
      activate(index)
    }
  }
}

let exposed: Ui5ResponsiveSplitterPublicApi
const api: Ui5ResponsiveSplitterPublicApi = {
  getId: () => controlId.value,
  getDomRef: () => root.value,
  getMetadata: () => ui5ResponsiveSplitterMetadata,
  isA: name => Array.isArray(name) ? name.some(type => ui5ResponsiveSplitterMetadata.isA(type)) : ui5ResponsiveSplitterMetadata.isA(name),
  getWidth: () => width.value,
  setWidth(value) {
    width.value = value
    emit('update:width', value)
    return exposed
  },
  getHeight: () => height.value,
  setHeight(value) {
    height.value = value
    emit('update:height', value)
    return exposed
  },
  getDefaultPane: () => defaultPane.value,
  setDefaultPane(value) {
    defaultPane.value = typeof value === 'string' ? value : value.getId()
    emit('update:defaultPane', defaultPane.value)
    return exposed
  },
}
exposed = withUi5ControlBase(api, ui5ResponsiveSplitterMetadata, { instance: getCurrentInstance() }) as Ui5ResponsiveSplitterPublicApi
defineExpose(exposed)
</script>

<template>
  <div :id="controlId" ref="root" class="sapUiResponsiveSplitter" :class="{ sapUiRSVisiblePaginator: measuredWidth !== null && paginatorVisible() }" :style="{ width, height }">
    <Pages />
    <Paginator />
  </div>
</template>
