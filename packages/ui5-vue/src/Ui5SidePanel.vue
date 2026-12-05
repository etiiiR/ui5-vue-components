<script setup lang="ts">
import type { VNode } from 'vue'
import type { Ui5MenuEvent } from './ui5Menu'
import type { Ui5MenuItemPublicApi, Ui5MenuItemSettings } from './ui5MenuItem'
import type { Ui5SidePanelItemInfo, Ui5SidePanelProps, Ui5SidePanelToggleEvent } from './ui5SidePanel'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { cloneVNode, computed, h, nextTick, onBeforeUnmount, onMounted, onUpdated, ref, useId, watch } from 'vue'
import { announce } from './internal/invisibleMessage'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import Ui5Button from './Ui5Button.vue'
import { isUi5PhoneDevice } from './ui5Device'
import { sapIconRegistry } from './ui5IconRegistry'
import { getUi5IconInfo } from './ui5IconTexts'
import Ui5Menu from './Ui5Menu.vue'
import { ui5ShellMessages } from './ui5ShellMessages'
import { createUi5SidePanelToggleEvent, UI5_SIDE_PANEL_POSITION_INITIAL, UI5_SIDE_PANEL_POSITION_MAX_WIDTH, UI5_SIDE_PANEL_POSITION_MIN_WIDTH, UI5_SIDE_PANEL_SPLIT_BREAKPOINT, ui5SidePanelCloseIcon, ui5SidePanelExpandIcon, ui5SidePanelNavigationIndex, ui5SidePanelOverflowLayout, ui5SidePanelPixelWidth, ui5SidePanelVisibleItems } from './ui5SidePanel'
import Ui5SidePanelItem from './Ui5SidePanelItem.vue'
import { getUi5SidePanelMessage } from './ui5SidePanelMessages'
import Ui5Title from './Ui5Title.vue'

/**
 * sap.f.SidePanel (SAPUI5 1.153 SidePanel and SidePanelRenderer): the main content (mainContent slot) next to an action
 * bar of SidePanelItems (default slot). Selecting an item opens its content in the side panel (with a header: icon,
 * title and close button); the action bar expands to show the item texts, items that do not fit go to an overflow menu,
 * and a resizable side panel gets a splitter (drag, double click, keyboard and a context menu).
 */
const props = withDefaults(defineProps<Ui5SidePanelProps>(), {
  id: undefined,
  actionBarExpanded: false,
  ariaLabel: '',
  sidePanelResizable: false,
  sidePanelWidth: '20rem',
  sidePanelMinWidth: '15rem',
  sidePanelMaxWidth: '90%',
  sidePanelResizeStep: 10,
  sidePanelResizeLargerStep: 100,
  sidePanelPosition: 'Right',
  selectedItem: null,
})
const emit = defineEmits<{
  'toggle': [event: Ui5SidePanelToggleEvent]
  'update:actionBarExpanded': [value: boolean]
  'update:selectedItem': [value: string | null]
  'update:sidePanelWidth': [value: string]
}>()
const slots = defineSlots<{ default?: () => unknown, mainContent?: () => unknown }>()
const generatedId = useId()
const id = computed(() => props.id ?? `ui5-side-panel-${generatedId}`)
const text = getUi5SidePanelMessage
const messages = useUi5Messages(ui5ShellMessages)
const phone = typeof navigator !== 'undefined' && isUi5PhoneDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints > 0)

// Local copies of the properties the control changes itself (setActionBarExpanded, setAssociation, setProperty).
const actionBarExpanded = ref(props.actionBarExpanded)
watch(() => props.actionBarExpanded, value => actionBarExpanded.value = value)
function setActionBarExpanded(value: boolean) {
  if (actionBarExpanded.value === value)
    return
  actionBarExpanded.value = value
  emit('update:actionBarExpanded', value)
}
// The selectedItem property is applied by SidePanel#setSelectedItem below (it selects and opens the item).
const selectedId = ref<string | null>(null)
function setSelectedAssociation(value: string | null) {
  if (selectedId.value === value)
    return
  selectedId.value = value
  emit('update:selectedItem', value)
}
const sidePanelWidth = ref(props.sidePanelWidth)
watch(() => props.sidePanelWidth, value => sidePanelWidth.value = value)
function setSidePanelWidthSilently(value: string) {
  sidePanelWidth.value = value
  emit('update:sidePanelWidth', value)
}
/** ItemNavigation: announce "Selected" when focus lands on the selected item (not right after selecting it). */
let announceSelected = true
/** The side content control focused before Ctrl+Right (Ctrl+Left returns to it). */
let contentControlToFocus: HTMLElement | null = null
/** The hidden sideContentExpanded property. */
const sideContentExpanded = ref(false)

/** The SidePanelItems of the default slot. */
function itemNodes(): VNode[] {
  return ui5SlotChildren(slots.default?.()).filter(node => node.type === Ui5SidePanelItem)
}
function itemInfo(node: VNode, index: number): Ui5SidePanelItemInfo {
  const p = (node.props ?? {}) as Record<string, unknown>
  return { id: typeof p.id === 'string' ? p.id : `${id.value}-item${index}`, key: typeof p.key === 'string' ? p.key : null, text: typeof p.text === 'string' ? p.text : '', icon: typeof p.icon === 'string' ? p.icon : '', enabled: p.enabled !== false && p.enabled !== 'false' }
}
const items = computed(() => itemNodes().map(itemInfo))
const singleItem = computed(() => items.value.length === 1)
function itemSlot(index: number, name: 'default' | 'title'): VNode[] {
  const children = itemNodes()[index]?.children as Record<string, (() => unknown) | undefined> | null | undefined
  return ui5SlotChildren(children?.[name]?.())
}

/** SidePanel#onBeforeRendering: a single item opens with the action bar. */
watch([singleItem, actionBarExpanded], ([single, expanded]) => {
  if (!single)
    return
  sideContentExpanded.value = expanded
  setSelectedAssociation(expanded ? items.value[0]?.id ?? null : null)
}, { immediate: true })
/** SidePanel#setSelectedItem */
watch(() => props.selectedItem, (value, previous) => {
  // An initial null selectedItem is no setSelectedItem call (SAPUI5 only applies settings that are given).
  if (!value && previous === undefined)
    return
  if (!value) {
    const current = items.value.find(item => item.id === selectedId.value)
    if (current)
      toggleItemSelection(current)
    return
  }
  const item = items.value.find(entry => entry.id === value)
  if (item && item.enabled && value !== selectedId.value) {
    toggleItemSelection(item)
    setSelectedAssociation(item.id)
  }
}, { immediate: true })

const selectedIndex = computed(() => items.value.findIndex(item => item.id === selectedId.value))
const selected = computed(() => selectedIndex.value < 0 ? null : items.value[selectedIndex.value]!)

function fireToggle(item: Ui5SidePanelItemInfo, expanded: boolean) {
  contentControlToFocus = null
  const event = createUi5SidePanelToggleEvent(item, expanded)
  emit('toggle', event)
  return !event.isDefaultPrevented()
}
function setSideContentExpanded(value: boolean) {
  if (singleItem.value)
    setActionBarExpanded(value)
  sideContentExpanded.value = value
}

const overflowItemId = computed(() => `${id.value}-overflowItem`)
/** SidePanel#_toggleItemSelection */
function toggleItemSelection(item: Ui5SidePanelItemInfo | 'overflow') {
  if (item === 'overflow') {
    toggleOverflowMenu()
    return
  }
  if (!item.enabled)
    return
  const current = selectedId.value
  const toggleDifferent = item.id !== current
  if (current) {
    const currentItem = items.value.find(entry => entry.id === current)
    if (currentItem && !fireToggle(toggleDifferent ? currentItem : item, false))
      return
  }
  const next = toggleDifferent ? item : null
  setSelectedAssociation(next?.id ?? null)
  if (next) {
    announceSelected = false
    if (!fireToggle(next, true)) {
      setSideContentExpanded(false)
      return
    }
  }
  if (!phone && actionBarExpanded.value)
    setActionBarExpanded(false)
  setSideContentExpanded(Boolean(next))
}
/** SidePanel#_closeSideContent */
function closeSideContent() {
  if (selected.value && !fireToggle(selected.value, false))
    return
  setSideContentExpanded(false)
  setSelectedAssociation(null)
  if (singleItem.value)
    setTimeout(() => element('expandCollapseButton')?.focus(), 0)
}
/** SidePanel#_toggleActionBarExpanded (the expand / collapse button) */
function toggleActionBarExpanded() {
  if (!singleItem.value) {
    setActionBarExpanded(!actionBarExpanded.value)
    return
  }
  const item = !actionBarExpanded.value ? items.value[0]! : null
  if (item && !fireToggle(item, true))
    return
  setSelectedAssociation(item?.id ?? null)
  setSideContentExpanded(Boolean(item))
  setTimeout(() => element('closeButton')?.focus(), 0)
}

const root = ref<HTMLElement | null>(null)
function element(suffix: string) {
  return typeof document === 'undefined' ? null : document.getElementById(`${id.value}-${suffix}`)
}
function onCloseButtonPress() {
  announceSelected = false
  if (!singleItem.value && selected.value) {
    const itemElement = document.getElementById(selected.value.id)
    ;(itemElement?.style.display === 'none' ? document.getElementById(overflowItemId.value) : itemElement)?.focus()
  }
  closeSideContent()
}

// Icons (sap.ui.core.Icon via IconPool.createControlByURI / RenderManager#icon).
const language = () => (typeof document !== 'undefined' ? document.documentElement.lang : '') || (typeof navigator !== 'undefined' ? navigator.language : '') || 'en'
function icon(src: string, options: { label?: boolean, className?: string } = {}) {
  const name = src.startsWith('sap-icon://') ? src.slice('sap-icon://'.length) : ''
  const info = sapIconRegistry[name]
  const label = options.label ? (getUi5IconInfo(src, language())?.text || name) : undefined
  return h('span', { 'role': 'presentation', 'aria-hidden': 'true', 'aria-label': label, 'data-sap-ui-icon-content': info?.content, 'class': ['sapUiIcon', options.className, { sapUiIconMirrorInRTL: info && !info.suppressMirroring }], 'style': 'font-family: SAP-icons;' })
}

// Overflow (SidePanel#_initItemNavigation, #_toggleOverflowMenu).
const visibleItems = ref(0)
const layout = computed(() => ui5SidePanelOverflowLayout(items.value.length, visibleItems.value))
/** The item styles written by _initItemNavigation (none before the first measurement). */
const navigationReady = computed(() => !phone && !singleItem.value && visibleItems.value > 0)
const overflowMenuOpened = ref(false)
const overflowMenuItems = ref<Ui5MenuItemSettings[]>([])
const overflowMenuTargets = new Map<string, Ui5SidePanelItemInfo>()
const overflowMenu = ref<InstanceType<typeof Ui5Menu> | null>(null)
const overflowMenuMounted = ref(false)
function toggleOverflowMenu() {
  const opener = document.getElementById(overflowItemId.value)
  if (!opener)
    return
  if (overflowMenuOpened.value) {
    overflowMenuOpened.value = false
    overflowMenu.value?.close()
    return
  }
  overflowMenuOpened.value = true
  overflowMenuTargets.clear()
  overflowMenuItems.value = items.value.slice(layout.value.maxItems).map((item, index) => {
    const menuItemId = `${id.value}-overflowMenu-item${index}`
    overflowMenuTargets.set(menuItemId, item)
    return { id: menuItemId, text: item.text, icon: item.icon, enabled: item.enabled }
  })
  overflowMenuMounted.value = true
  setTimeout(() => overflowMenu.value?.openBy(opener), 0)
}
function onOverflowMenuSelect(event: Ui5MenuEvent<'itemSelected', { item: Ui5MenuItemPublicApi }>) {
  const item = overflowMenuTargets.get(event.getParameter('item').getId())
  if (item)
    toggleItemSelection(item)
}
function onOverflowMenuClosed() {
  setTimeout(() => overflowMenuOpened.value = false, 100)
}
const overflowItemText = computed(() => text(overflowMenuOpened.value ? 'SIDEPANEL_SHOW_LESS_TEXT' : 'SIDEPANEL_MORE_ACTIONS_TEXT'))

// ItemNavigation over the shown enabled items and the overflow item.
const focusedIndex = ref(0)
function navigationTargets(): HTMLElement[] {
  if (!navigationReady.value)
    return []
  const targets = items.value.slice(0, layout.value.maxItems).filter(item => item.enabled).map(item => document.getElementById(item.id))
  if (layout.value.showOverflow)
    targets.push(document.getElementById(overflowItemId.value))
  return targets.filter((target): target is HTMLElement => Boolean(target))
}
const navigationIds = computed(() => {
  if (!navigationReady.value)
    return []
  const ids = items.value.slice(0, layout.value.maxItems).filter(item => item.enabled).map(item => item.id)
  return layout.value.showOverflow ? [...ids, overflowItemId.value] : ids
})
function tabindexFor(itemId: string) {
  const index = navigationIds.value.indexOf(itemId)
  if (index < 0)
    return undefined
  return index === Math.min(focusedIndex.value, navigationIds.value.length - 1) ? 0 : -1
}
function focusItem(index: number) {
  const target = navigationTargets()[index]
  if (!target)
    return
  focusedIndex.value = index
  target.focus()
}
function onListFocusIn(event: FocusEvent) {
  const index = navigationIds.value.indexOf((event.target as HTMLElement).id)
  if (index < 0)
    return
  focusedIndex.value = index
  // SidePanel#_onItemNavigationAfterFocus
  if (navigationIds.value[index] === selectedId.value && announceSelected)
    announce(text('SIDEPANEL_NAV_ITEM_SELECTED'), 'Polite')
  announceSelected = true
}
function itemFromTarget(target: EventTarget | null): Ui5SidePanelItemInfo | 'overflow' | null {
  const li = (target as HTMLElement | null)?.closest?.('li')
  if (!li || !root.value?.querySelector('.sapFSPActionBarList')?.contains(li))
    return null
  return li.id === overflowItemId.value ? 'overflow' : items.value.find(item => item.id === li.id) ?? null
}

// Keyboard (SidePanel#onkeydown / #onkeyup).
let previousFocusedMainElement: HTMLElement | null = null
function focusMain() {
  if (previousFocusedMainElement) {
    previousFocusedMainElement.focus()
    return
  }
  root.value?.querySelector<HTMLElement>('.sapFSPMain')?.querySelector<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])')?.focus()
}
function focusSideContent() {
  (contentControlToFocus ?? element('closeButton'))?.focus()
}
function directionModifier() {
  const rtl = root.value ? getComputedStyle(root.value).direction === 'rtl' : false
  const modifier = props.sidePanelPosition === 'Right' ? 1 : -1
  return rtl ? -modifier : modifier
}
function onKeydown(event: KeyboardEvent) {
  const target = event.target as HTMLElement
  const ctrl = event.ctrlKey || event.metaKey
  const sideExpanded = actionBarExpanded.value || sideContentExpanded.value
  const splitterFocused = document.activeElement === element('resizeSplitter')
  if (ctrl && event.key === 'ArrowLeft') {
    event.preventDefault()
    if (sideContentExpanded.value)
      focusSideContent()
  }
  else if (ctrl && event.key === 'ArrowRight' && sideContentExpanded.value) {
    contentControlToFocus = document.activeElement as HTMLElement | null
    navigationTargets()[focusedIndex.value]?.focus()
  }
  else if (ctrl && event.shiftKey && event.key.toLowerCase() === 'p') {
    event.preventDefault()
    toggleActionBarExpanded()
    if (!sideExpanded) {
      void nextTick(() => navigationTargets()[focusedIndex.value]?.focus())
    }
    else {
      if (sideContentExpanded.value)
        setActionBarExpanded(false)
      closeSideContent()
      focusMain()
    }
  }
  else if (event.key === 'Escape') {
    event.preventDefault()
    setActionBarExpanded(false)
    closeSideContent()
    focusMain()
  }
  else if (splitterFocused) {
    onSplitterKeydown(event)
  }
  const list = root.value?.querySelector('.sapFSPActionBarList')
  if (!list || !list.contains(target) || target === list)
    return
  const index = navigationIds.value.indexOf(target.id)
  const next = index < 0 ? undefined : ui5SidePanelNavigationIndex(event, index, navigationIds.value.length, layout.value.maxItems)
  if (next !== undefined) {
    event.preventDefault()
    focusItem(next)
    return
  }
  if (event.key === 'Enter') {
    event.preventDefault()
    const item = itemFromTarget(target)
    item && toggleItemSelection(item)
  }
  else if (event.key === ' ') {
    event.preventDefault()
  }
}
function onKeyup(event: KeyboardEvent) {
  if (event.key !== ' ')
    return
  const item = itemFromTarget(event.target)
  item && toggleItemSelection(item)
}
function onClick(event: MouseEvent) {
  const item = itemFromTarget(event.target)
  item && toggleItemSelection(item)
}
function onOverflowMenuKeydown(event: KeyboardEvent) {
  // SidePanel#_overflowMenuOnkeydown
  if (event.key === 'ArrowRight') {
    event.preventDefault()
    closeOverflowMenu()
    document.getElementById(overflowItemId.value)?.focus()
  }
  else if (event.key === 'ArrowLeft' && !(event.ctrlKey || event.metaKey)) {
    event.preventDefault()
    closeOverflowMenu()
    setActionBarExpanded(false)
    focusMain()
  }
}
function closeOverflowMenu() {
  if (!overflowMenuOpened.value)
    return
  overflowMenuOpened.value = false
  overflowMenu.value?.close()
}

// Widths and resizing (SidePanel#_fixSidePanelWidth, #_updateAriaValues, splitter handlers).
const resizable = computed(() => props.sidePanelResizable && !phone && (actionBarExpanded.value || sideContentExpanded.value))
const sideStyle = ref<Record<string, string>>({})
const splitView = ref(false)
const ariaValues = ref<{ now?: number, min?: number, max?: number }>({})
let initialSidePanelWidth = ''
function controlWidth() {
  return root.value ? Number.parseInt(getComputedStyle(root.value).width) || 0 : 0
}
function pixelWidth(value: string) {
  return ui5SidePanelPixelWidth(value, controlWidth())
}
function sideElement() {
  return root.value?.querySelector<HTMLElement>('.sapFSPSide') ?? null
}
function measuredSideWidth() {
  const side = sideElement()
  return side ? Number.parseInt(getComputedStyle(side).width) || 0 : 0
}
function updateSplitView() {
  splitView.value = measuredSideWidth() > UI5_SIDE_PANEL_SPLIT_BREAKPOINT
}
function updateAriaValues() {
  const width = controlWidth()
  const measure = (selector: string) => Number.parseInt(getComputedStyle(root.value!.querySelector(selector)!).width) || 0
  if (!width || !root.value?.querySelector('.sapFSPMinWidth'))
    return
  ariaValues.value = { now: Math.round(measuredSideWidth() / width * 100), min: Math.round(measure('.sapFSPMinWidth') / width * 100), max: Math.round(measure('.sapFSPMaxWidth') / width * 100) }
}
async function fixSidePanelWidth() {
  const side = sideElement()
  if (!side)
    return
  const width = controlWidth()
  const resize = width < measuredSideWidth()
  sideStyle.value = { width: resize ? `${width}px` : pixelWidth(sidePanelWidth.value), minWidth: resize ? `${width}px` : pixelWidth(props.sidePanelMinWidth), maxWidth: pixelWidth(props.sidePanelMaxWidth) }
  await nextTick()
  updateSplitView()
  if (props.sidePanelResizable)
    updateAriaValues()
}
function setResizePosition(position: number) {
  const positions = [pixelWidth(props.sidePanelMinWidth), initialSidePanelWidth, pixelWidth(props.sidePanelMaxWidth)]
  setSidePanelWidthSilently(positions[position] ?? initialSidePanelWidth)
  void fixSidePanelWidth()
}
async function moveResizePosition(step: number) {
  const width = measuredSideWidth()
  if (!step || !width)
    return
  setSidePanelWidthSilently(`${width + step}px`)
  sideStyle.value = { ...sideStyle.value, width: `${width + step}px` }
  await nextTick()
  updateAriaValues()
}
let resizePosition = UI5_SIDE_PANEL_POSITION_INITIAL
function onSplitterKeydown(event: KeyboardEvent) {
  const modifier = directionModifier()
  const step = event.shiftKey ? props.sidePanelResizeLargerStep : props.sidePanelResizeStep
  switch (event.key) {
    case 'Enter': setResizePosition(UI5_SIDE_PANEL_POSITION_INITIAL)
      break
    case 'End': setResizePosition(UI5_SIDE_PANEL_POSITION_MAX_WIDTH)
      break
    case 'Home': setResizePosition(UI5_SIDE_PANEL_POSITION_MIN_WIDTH)
      break
    case 'ArrowLeft': void moveResizePosition(step * modifier)
      break
    case 'ArrowUp': void moveResizePosition(step)
      break
    case 'ArrowRight': void moveResizePosition(-step * modifier)
      break
    case 'ArrowDown': void moveResizePosition(-step)
      break
    case 'F10':
      if (event.shiftKey) {
        event.preventDefault()
        contextMenuFromSplitter = true
        showResizeContextMenu(event)
      }
      break
  }
}
let resizeStarted = false
let startX = 0
function onSplitterStart(event: MouseEvent | TouchEvent) {
  event.preventDefault()
  if ('touches' in event || event.button === 0) {
    if (!('touches' in event))
      element('resizeSplitter')?.focus()
    resizeStarted = true
    startX = 'touches' in event ? event.touches[0]!.pageX : event.pageX
  }
}
function onSplitterEnd(event: Event) {
  if (resizeStarted)
    event.preventDefault()
  resizeStarted = false
}
async function onSplitterMove(event: MouseEvent | TouchEvent) {
  if (!resizeStarted)
    return
  const current = 'touches' in event ? event.touches[0]!.pageX : event.pageX
  let delta = startX - current
  if (props.sidePanelPosition === 'Left')
    delta = -delta
  if (root.value && getComputedStyle(root.value).direction === 'rtl')
    delta = -delta
  event.preventDefault()
  const width = measuredSideWidth()
  if (!width)
    return
  setSidePanelWidthSilently(`${width + delta}px`)
  sideStyle.value = { ...sideStyle.value, width: `${width + delta}px` }
  startX = current
  await nextTick()
  updateSplitView()
  updateAriaValues()
}
function onSplitterDblClick(event: MouseEvent) {
  event.preventDefault()
  resizePosition = resizePosition >= UI5_SIDE_PANEL_POSITION_MAX_WIDTH ? UI5_SIDE_PANEL_POSITION_MIN_WIDTH : resizePosition + 1
  setResizePosition(resizePosition)
}

// The resize context menu (SidePanel#_getContextMenu, #oncontextmenu, #_showResizeContextMenu).
const contextMenu = ref<InstanceType<typeof Ui5Menu> | null>(null)
const contextMenuMounted = ref(false)
let contextMenuFromSplitter = false
const contextMenuItems = computed<Ui5MenuItemSettings[]>(() => [
  { id: `${id.value}-contextMenu-max`, text: text('SIDEPANEL_CONTEXTMENU_MAXIMUM_WIDTH') },
  { id: `${id.value}-contextMenu-min`, text: text('SIDEPANEL_CONTEXTMENU_MINIMUM_WIDTH') },
  { id: `${id.value}-contextMenu-default`, text: text('SIDEPANEL_CONTEXTMENU_DEFAULT_WIDTH') },
])
function showResizeContextMenu(event: MouseEvent | KeyboardEvent, skipOpener = false) {
  resizeStarted = false
  contextMenuMounted.value = true
  void nextTick(() => {
    if (contextMenuFromSplitter)
      contextMenu.value?.openBy(root.value?.querySelector<HTMLElement>('.sapFSPSplitterBarGrip') ?? null)
    else
      contextMenu.value?.openAsContextMenu(event, skipOpener ? null : root.value)
  })
}
function onContextMenu(event: MouseEvent) {
  const splitterFocused = document.activeElement === element('resizeSplitter')
  if (splitterFocused || (event.target as HTMLElement).closest('.sapFSPSide.sapFSPResizable')) {
    event.preventDefault()
    if (splitterFocused)
      contextMenuFromSplitter = true
    showResizeContextMenu(event, !splitterFocused)
  }
}
function onContextMenuSelect(event: Ui5MenuEvent<'itemSelected', { item: Ui5MenuItemPublicApi }>) {
  const itemId = event.getParameter('item').getId()
  setResizePosition(itemId.endsWith('-max') ? UI5_SIDE_PANEL_POSITION_MAX_WIDTH : itemId.endsWith('-min') ? UI5_SIDE_PANEL_POSITION_MIN_WIDTH : UI5_SIDE_PANEL_POSITION_INITIAL)
}
function onContextMenuClosed() {
  if (contextMenuFromSplitter) {
    contextMenuFromSplitter = false
    element('resizeSplitter')?.focus()
  }
}

// Phone: scrolling the main content collapses / expands the action bar (SidePanel#_handleScroll).
let lastScrollPosition = 0
let scrolling = false
function onMainScroll(event: Event) {
  if (!phone || scrolling)
    return
  scrolling = true
  const top = Number.parseInt(String((event.target as HTMLElement).scrollTop))
  setTimeout(() => {
    const forward = top > lastScrollPosition
    const backward = top < lastScrollPosition
    if (!singleItem.value)
      setActionBarExpanded(!forward || backward)
    lastScrollPosition = top
    scrolling = false
  }, 100)
}
function onMainFocusOut(event: FocusEvent) {
  if (!phone)
    previousFocusedMainElement = event.target as HTMLElement
}

/** SidePanel#onAfterRendering and #_onResize */
function determineVisibleItems() {
  const list = root.value?.querySelector<HTMLElement>('.sapFSPActionBarList')
  const inner = root.value?.querySelector<HTMLElement>('.sapFSPSideInner')
  const overflowItem = root.value?.querySelector<HTMLElement>('.sapFSPOverflowItem')
  if (!list || !inner || singleItem.value)
    return
  const style = getComputedStyle(list)
  const gap = Number.parseInt(style.gap) || 0
  const height = inner.clientHeight - (Number.parseInt(style.marginBottom) || 0) - (Number.parseInt(style.marginTop) || 0)
  visibleItems.value = ui5SidePanelVisibleItems(height, gap, overflowItem?.clientHeight ?? 0)
}
function afterRendering() {
  if (phone) {
    if (root.value?.querySelector('.sapFSPMain')?.scrollTop === 0 && !singleItem.value)
      setActionBarExpanded(true)
  }
  else {
    determineVisibleItems()
  }
  if (!initialSidePanelWidth && root.value)
    initialSidePanelWidth = pixelWidth(sidePanelWidth.value)
}
let resizeObserver: ResizeObserver | undefined
onMounted(() => {
  afterRendering()
  if (!phone && sideContentExpanded.value && items.value.length)
    void fixSidePanelWidth()
  if (typeof ResizeObserver !== 'undefined' && root.value) {
    let initial = true
    resizeObserver = new ResizeObserver(() => {
      if (initial) {
        initial = false
        return
      }
      if (!items.value.length || phone)
        return
      determineVisibleItems()
      if (sideContentExpanded.value)
        void fixSidePanelWidth()
    })
    resizeObserver.observe(root.value)
  }
})
onBeforeUnmount(() => resizeObserver?.disconnect())
// The side panel is re-rendered with its new state: measure again like onAfterRendering.
watch([sideContentExpanded, actionBarExpanded, () => items.value.length], async () => {
  await nextTick()
  if (phone)
    return
  determineVisibleItems()
  if (sideContentExpanded.value && items.value.length) {
    void fixSidePanelWidth()
  }
  else {
    sideStyle.value = {}
    splitView.value = false
  }
})
onUpdated(() => {
  if (!phone && navigationReady.value && focusedIndex.value >= navigationIds.value.length)
    focusedIndex.value = 0
})

/** The aside width (SidePanelRenderer#renderSide), then the fixed widths of _fixSidePanelWidth. */
const asideStyle = computed(() => {
  if (!sideContentExpanded.value || phone)
    return undefined
  return Object.keys(sideStyle.value).length ? sideStyle.value : { width: root.value ? pixelWidth(sidePanelWidth.value) : sidePanelWidth.value }
})
const arrowAriaExpanded = computed(() => phone || (singleItem.value && actionBarExpanded.value) ? undefined : String(actionBarExpanded.value))
const closeAriaExpanded = computed(() => !phone && singleItem.value && actionBarExpanded.value ? 'true' : undefined)

/** SidePanel#_getSideContentHeaderTitle: the item's title, else a Title with the item text. */
const contentTitleId = computed(() => `${id.value}-contentTitle`)
function headerTitle(): { node: VNode, id: string, text: string } | null {
  const item = selected.value
  if (!item)
    return null
  const own = itemSlot(selectedIndex.value, 'title')[0]
  if (own) {
    const ownId = typeof own.props?.id === 'string' ? own.props.id : contentTitleId.value
    return { node: own.props?.id ? own : cloneVNode(own, { id: ownId }), id: ownId, text: String(own.props?.text ?? '') }
  }
  return { node: h(Ui5Title, { id: contentTitleId.value, text: item.text, tooltip: item.text }), id: contentTitleId.value, text: item.text }
}

defineExpose({
  getId: () => id.value,
  getDomRef: () => root.value,
  getActionBarExpanded: () => actionBarExpanded.value,
  setActionBarExpanded: (value: boolean) => setActionBarExpanded(value),
  getSelectedItem: () => selectedId.value,
  setSelectedItem: (value: string | null) => {
    const item = value ? items.value.find(entry => entry.id === value) : null
    if (!value) {
      selected.value && toggleItemSelection(selected.value)
    }
    else if (item && item.enabled && value !== selectedId.value) {
      toggleItemSelection(item)
      setSelectedAssociation(item.id)
    }
  },
  getSidePanelWidth: () => sidePanelWidth.value,
  getItems: () => items.value,
})
</script>

<template>
  <div
    :id="id"
    ref="root"
    :data-sap-ui="id"
    class="sapFSP"
    :class="{ sapFSPLeft: !phone && sidePanelPosition === 'Left', sapFSPSingleItem: singleItem, sapFSPActionBarExpanded: actionBarExpanded && items.length !== 1, sapFSPSideContentExpanded: sideContentExpanded }"
    @keydown="onKeydown"
    @keyup="onKeyup"
    @click="onClick"
    @contextmenu="onContextMenu"
    @mouseup="onSplitterEnd"
    @mousemove="onSplitterMove"
  >
    <div class="sapFSPMain" data-sap-ui-fastnavgroup="true" @scroll="onMainScroll" @focusout="onMainFocusOut">
      <slot name="mainContent" />
    </div>
    <aside v-if="items.length" class="sapFSPSide" :class="{ sapFSPResizable: resizable, sapFSPSplitView: splitView }" data-sap-ui-fastnavgroup="true" role="region" :aria-label="ariaLabel || text('SIDEPANEL_DEFAULT_ARIA_LABEL')" :style="asideStyle">
      <div class="sapFSPSideInner">
        <div class="sapFSPActionBar">
          <Ui5Button v-if="!phone" :id="`${id}-expandCollapseButton`" class="sapFSPExpandCollapse" type="Transparent" :icon="ui5SidePanelExpandIcon(sidePanelPosition, actionBarExpanded)" :tooltip="singleItem ? items[0]!.text : `${text('SIDEPANEL_EXPAND_BUTTON_TEXT')}/${text('SIDEPANEL_COLLAPSE_BUTTON_TEXT')}`" :aria-expanded="arrowAriaExpanded" @press="toggleActionBarExpanded" />
          <div class="sapFSPActionBarListWrapper" :class="{ sapFSPExpanded: actionBarExpanded }" role="toolbar">
            <ul :id="`${id}-ActionBarList`" class="sapFSPActionBarList" :class="{ sapFSPCenteredItems: items.length < 4 }" aria-multiselectable="false" :aria-label="messages.actions" role="listbox" :tabindex="navigationReady ? -1 : undefined" @focusin="onListFocusIn">
              <template v-if="phone || items.length > 1">
                <li
                  v-for="(item, index) in items"
                  :id="item.id"
                  :key="item.id"
                  :title="actionBarExpanded ? undefined : item.text"
                  class="sapFSPItem"
                  :class="{ sapFSPDisabled: !item.enabled, sapFSPSelected: selectedId === item.id }"
                  :aria-selected="selectedId === item.id"
                  role="option"
                  :aria-posinset="index + 1"
                  :style="navigationReady ? { display: index < layout.maxItems ? 'flex' : 'none' } : undefined"
                  :tabindex="tabindexFor(item.id)"
                >
                  <component :is="icon(index === 0 && singleItem && phone ? 'sap-icon://navigation-up-arrow' : item.icon)" />
                  <span v-if="(singleItem && phone) || (!singleItem && actionBarExpanded)" class="sapFSPItemText">{{ item.text }}</span>
                </li>
                <li
                  v-if="!phone"
                  :id="overflowItemId"
                  :key="overflowItemId"
                  :title="actionBarExpanded ? undefined : overflowItemText"
                  class="sapFSPItem sapFSPOverflowItem"
                  :class="{ sapFSPSelected: overflowMenuOpened }"
                  :aria-expanded="overflowMenuOpened"
                  aria-haspopup="menu"
                  role="button"
                  :style="navigationReady ? { visibility: layout.showOverflow ? 'visible' : 'hidden' } : undefined"
                  :tabindex="tabindexFor(overflowItemId)"
                >
                  <component :is="icon('sap-icon://overflow')" />
                  <span v-if="actionBarExpanded" class="sapFSPItemText">{{ overflowItemText }}</span>
                </li>
              </template>
            </ul>
          </div>
        </div>
        <div v-if="selected && sideContentExpanded" class="sapFSPSideContent" data-sap-ui-fastnavgroup="true" role="region" :aria-label="headerTitle()?.text">
          <div :id="`${id}-header`" class="sapFSPSideContentHeader">
            <component :is="icon(selected.icon, { label: true })" v-if="selected.icon" />
            <component :is="headerTitle()?.node" />
            <Ui5Button :id="`${id}-closeButton`" type="Transparent" :tooltip="text('SIDEPANEL_CLOSE_BUTTON_TEXT')" :icon="ui5SidePanelCloseIcon(singleItem, phone, sidePanelPosition)" :aria-expanded="closeAriaExpanded" @press="onCloseButtonPress" />
          </div>
          <div class="sapFSPSideContentInner" :aria-labelledby="headerTitle()?.id">
            <component :is="node" v-for="(node, index) in itemSlot(selectedIndex, 'default')" :key="index" />
          </div>
        </div>
        <div
          v-if="resizable"
          :id="`${id}-resizeSplitter`"
          class="sapFSPSplitterBar"
          tabindex="0"
          role="separator"
          aria-orientation="vertical"
          aria-roledescription="splitter"
          :aria-valuenow="ariaValues.now"
          :aria-valuemin="ariaValues.min"
          :aria-valuemax="ariaValues.max"
          :title="text('SIDEPANEL_RESIZE_SPLITTER_TITLE')"
          @mousedown="onSplitterStart"
          @touchstart="onSplitterStart"
          @touchend="onSplitterEnd"
          @touchmove="onSplitterMove"
          @dblclick="onSplitterDblClick"
        >
          <div class="sapFSPSplitterBarDecorationBefore" />
          <div class="sapFSPSplitterBarGrip">
            <component :is="icon('sap-icon://vertical-grip', { label: true, className: 'sapFSPSplitterBarGripIcon' })" />
          </div>
          <div class="sapFSPSplitterBarDecorationAfter" />
        </div>
      </div>
    </aside>
    <template v-if="!phone">
      <div class="sapFSPMinWidth" :style="{ width: sidePanelMinWidth }" />
      <div class="sapFSPMaxWidth" :style="{ width: sidePanelMaxWidth }" />
    </template>
    <Ui5Menu v-if="!phone && overflowMenuMounted" ref="overflowMenu" class="sapFSPOverflowMenu" :items="overflowMenuItems" @item-selected="onOverflowMenuSelect" @closed="onOverflowMenuClosed" @keydown="onOverflowMenuKeydown" />
    <Ui5Menu v-if="contextMenuMounted" ref="contextMenu" :items="contextMenuItems" @item-selected="onContextMenuSelect" @closed="onContextMenuClosed" />
  </div>
</template>
