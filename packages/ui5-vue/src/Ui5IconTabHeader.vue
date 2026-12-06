<script setup lang="ts">
import type { Ui5IconTabHeaderProps, Ui5IconTabHeaderPublicApi, Ui5IconTabItem, Ui5IconTabSelectEvent } from './ui5IconTabHeader'
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref, useId, watch, watchEffect } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { sapIconRegistry } from './ui5IconRegistry'
import { ui5IconTabFirstVisibleItem, ui5IconTabLastVisibleItem } from './ui5IconTabHeader'
import { getUi5IconTabHeaderMessage } from './ui5IconTabHeaderMessages'
import { ui5IconTabHeaderMetadata } from './ui5IconTabHeaderMetadata'
import Ui5ResponsivePopover from './Ui5ResponsivePopover.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5IconTabHeaderProps>(), {
  selectedKey: null,
  visible: true,
  enabled: true,
  mode: 'Standard',
  showSelection: true,
  showOverflowSelectList: false,
  backgroundDesign: 'Solid',
  enableTabReordering: false,
  maxNestingLevel: 0,
  tabDensityMode: 'Cozy',
  ariaTexts: null,
  tabsOverflowMode: 'End',
  items: () => [],
})
const emit = defineEmits<{
  'update:selectedKey': [value: string]
  'update:items': [value: Ui5IconTabItem[]]
  'select': [event: Ui5IconTabSelectEvent]
  /** Internal: the already selected tab was pressed again (IconTabBar toggles its content). */
  'selectedItemPress': [item: Ui5IconTabItem]
}>()
const id = props.id || `ui5-icon-tab-header-${useId()}`
const root = ref<HTMLElement | null>(null)
const inheritedCompact = ref(false)
const compactTabs = computed(() => props.tabDensityMode === 'Compact' || (props.tabDensityMode === 'Inherit' && inheritedCompact.value))
watchEffect((onCleanup) => {
  const parent = root.value?.parentElement
  if (props.tabDensityMode !== 'Inherit' || !parent)
    return

  function syncDensity() {
    const scope = parent?.closest('.sapUiSizeCompact, .sapUiSizeCozy, .sapUiSizeCondensed')
    inheritedCompact.value = scope?.classList.contains('sapUiSizeCompact') ?? false
  }
  syncDensity()
  if (typeof MutationObserver === 'undefined')
    return

  const observer = new MutationObserver(syncDensity)
  for (let ancestor: HTMLElement | null = parent; ancestor; ancestor = ancestor.parentElement)
    observer.observe(ancestor, { attributes: true, attributeFilter: ['class'] })
  onCleanup(() => observer.disconnect())
}, { flush: 'post' })
const tabRefs = ref<HTMLButtonElement[]>([])
const items = ref([...props.items])
const initialSelectedKey = props.items.some(item => item.key === props.selectedKey && item.visible !== false && !item.separator)
  ? props.selectedKey ?? ''
  : props.items.find(item => item.enabled !== false && item.visible !== false && !item.separator)?.key ?? ''
const selectedKey = ref(initialSelectedKey)
const enabledItems = computed(() => items.value.filter(item => item.visible !== false && !item.separator))
const selectedIndex = computed(() => enabledItems.value.findIndex(item => item.key === selectedKey.value))
let api!: Ui5IconTabHeaderPublicApi
watch(() => props.items, value => items.value = [...value])
/**
 * ItemNavigation: a selection set after rendering (setSelectedKey, a press) focuses the selected tab, which then keeps
 * tabindex 0; a selection given before rendering leaves all tabs at -1.
 */
const navigationActive = ref(false)
watch(() => props.selectedKey, (value) => {
  if (value !== null && (items.value.some(item => item.key === value) || items.value.some(item => item.items?.some(sub => sub.key === value)))) {
    selectedKey.value = value ?? ''
    navigationActive.value = true
  }
})
watch(selectedKey, () => navigationActive.value = true)
function makeSelectEvent(item: Ui5IconTabItem, previousKey: string): Ui5IconTabSelectEvent {
  const parameters = Object.freeze({ item, key: item.key, previousKey })
  return { type: 'select', target: api, parameters, getId: () => 'select', getSource: () => api, getParameters: () => parameters }
}
function setSelectedKey(key: string) {
  if (!items.value.some(item => item.key === key && item.visible !== false && !item.separator))
    return api
  selectedKey.value = key
  emit('update:selectedKey', key)
  return api
}
function selectItem(item: Ui5IconTabItem) {
  if (!props.enabled || item.enabled === false || item.separator)
    return
  const previousKey = selectedKey.value
  // IconTabHeader#setSelectedItem: a click on the selected tab lets the parent IconTabBar expand/collapse its content.
  if (previousKey === item.key) {
    emit('selectedItemPress', item)
    return
  }
  selectedKey.value = item.key
  emit('update:selectedKey', item.key)
  emit('select', makeSelectEvent(item, previousKey))
}
/** sap.ui.core.delegate.ItemNavigation on the header: arrows/Home/End move focus (no wrap), Enter/Space select. */
function moveFocus(index: number) {
  const target = enabledItems.value[index]
  if (target)
    tabRefs.value[items.value.indexOf(target)]?.focus()
}
function onRootFocusin(event: FocusEvent) {
  if (event.target === event.currentTarget)
    moveFocus(Math.max(0, selectedIndex.value))
}
function onKeydown(event: KeyboardEvent, item: Ui5IconTabItem, index: number) {
  const last = enabledItems.value.length - 1
  const keys: Record<string, number> = { ArrowRight: Math.min(last, index + 1), ArrowDown: Math.min(last, index + 1), ArrowLeft: Math.max(0, index - 1), ArrowUp: Math.max(0, index - 1), Home: 0, End: last }
  if (event.key in keys) {
    event.preventDefault()
    moveFocus(keys[event.key]!)
  }
  else if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    selectItem(item)
  }
}
/** IconTabHeaderRenderer: _checkTextOnly, _checkNoText and _checkInLine over the tab filters. */
const filters = computed(() => items.value.filter(item => !item.separator))
const textOnly = computed(() => filters.value.every(item => !item.icon))
const noText = computed(() => filters.value.every(item => !item.text))
const inLine = computed(() => props.mode === 'Inline' || filters.value.every(item => !item.icon && !item.count))
const visibleFilters = computed(() => filters.value.filter(item => item.visible !== false))
/**
 * IconTabHeader#_setItemsForStrip (End overflow): when the tabs do not fit the -head, the selected tab is reserved first, the
 * other tabs fill the remaining width in order and the rest get sapMITBFilterHidden; the overflow tab becomes visible and
 * lists the hidden tabs in an IconTabBarSelectList. StartAndEnd keeps the order: the tabs before the strip go into the
 * start overflow tab, those after it into the end overflow tab (_updateStartAndEndOverflow).
 */
const hiddenIndices = ref<Set<number>>(new Set())
const overflowVisible = ref(false)
/** The StartAndEnd start overflow tab (sapMITHOverflowVisible on -startOverflow). */
const startOverflowVisible = ref(false)
/** Which overflow tab's IconTabBarSelectList popover is open. */
const overflowSide = ref<'start' | 'end'>('end')
const overflowPopoverOpen = ref(false)
const overflowElement = ref<HTMLElement | null>(null)
let measuring = false
let resizeObserver: ResizeObserver | undefined
function itemSize(element: HTMLElement) {
  const style = getComputedStyle(element)
  return element.offsetWidth + (Number.parseInt(style.marginLeft) || 0) + (Number.parseInt(style.marginRight) || 0)
}
/** Shows the start / end overflow tabs and returns the -head width they leave (the overflow tabs take strip space). */
async function headWidthWith(start: boolean, end: boolean) {
  startOverflowVisible.value = start
  overflowVisible.value = end
  await nextTick()
  return root.value?.querySelector<HTMLElement>(`#${CSS.escape(id)}-head`)?.offsetWidth ?? 0
}
async function setItemsForStrip() {
  if (measuring || !root.value)
    return
  measuring = true
  hiddenIndices.value = new Set()
  overflowVisible.value = false
  startOverflowVisible.value = false
  await nextTick()
  const head = root.value?.querySelector<HTMLElement>(`#${CSS.escape(id)}-head`)
  const entries = items.value
    .map((item, index) => ({ index, item, element: root.value?.querySelector<HTMLElement>(`#${CSS.escape(filterId(index))}`) ?? null }))
    .filter((entry): entry is { index: number, item: Ui5IconTabItem, element: HTMLElement } => !!entry.element)
  measuring = false
  if (!head || !entries.length || entries.reduce((sum, entry) => sum + itemSize(entry.element), 0) <= head.offsetWidth)
    return
  // _getSelectedItemIndexAndSize: the selected tab (and a separator right before it) is reserved and taken out of the list.
  const selectedEntryIndex = Math.max(0, entries.findIndex(entry => entry.item.key === selectedKey.value && !entry.item.separator))
  let selectedWidth = itemSize(entries[selectedEntryIndex]!.element)
  let selectedIndex = selectedEntryIndex
  const candidates = entries.filter((_, index) => index !== selectedEntryIndex)
  const previous = entries[selectedEntryIndex - 1]
  if (previous?.item.separator) {
    selectedWidth += itemSize(previous.element)
    candidates.splice(candidates.indexOf(previous), 1)
    selectedIndex--
  }
  const strip = candidates.map(entry => ({ size: itemSize(entry.element), separator: Boolean(entry.item.separator) }))
  const hide = (from: number, to: number) => candidates.slice(Math.max(from, 0), Math.max(to, 0)).map(entry => entry.index)
  if (props.tabsOverflowMode !== 'StartAndEnd') {
    // _updateEndOverflow
    const tabStripWidth = await headWidthWith(false, true)
    const lastVisible = ui5IconTabLastVisibleItem(strip, tabStripWidth, selectedWidth)
    hiddenIndices.value = new Set(hide(lastVisible + 1, candidates.length))
    return
  }
  // _updateStartAndEndOverflow with _hasStartOverflow / _hasEndOverflow (each retried with the other overflow tab shown).
  const baseWidth = head.offsetWidth
  const leftWidth = strip.slice(0, selectedIndex).reduce((sum, item) => sum + item.size, 0)
  const rightWidth = strip.slice(selectedIndex).reduce((sum, item) => sum + item.size, 0)
  let hasStart = selectedIndex !== 0 && baseWidth < leftWidth + selectedWidth
  if (selectedIndex !== 0 && !hasStart)
    hasStart = await headWidthWith(false, true) < leftWidth + selectedWidth
  let hasEnd = selectedIndex < strip.length && baseWidth < rightWidth + selectedWidth
  if (selectedIndex < strip.length && !hasEnd)
    hasEnd = await headWidthWith(true, false) < rightWidth + selectedWidth
  if (!hasStart) {
    const lastVisible = ui5IconTabLastVisibleItem(strip, await headWidthWith(false, true), selectedWidth)
    hiddenIndices.value = new Set(hide(lastVisible + 1, candidates.length))
    return
  }
  if (!hasEnd) {
    const firstVisible = ui5IconTabFirstVisibleItem(strip, await headWidthWith(true, false), selectedWidth)
    hiddenIndices.value = new Set(hide(0, firstVisible))
    return
  }
  const tabStripWidth = await headWidthWith(true, true)
  const firstVisible = ui5IconTabFirstVisibleItem(strip, tabStripWidth, selectedWidth, selectedIndex - 1)
  const lastVisible = ui5IconTabLastVisibleItem(strip, tabStripWidth, selectedWidth, firstVisible)
  hiddenIndices.value = new Set([...hide(0, firstVisible), ...hide(lastVisible + 1, candidates.length)])
}
/** IconTabHeader#_getItemsForOverflow: the hidden tabs (separators included) in their order. */
const hiddenEntries = computed(() => items.value.map((item, index) => ({ item, index })).filter(entry => hiddenIndices.value.has(entry.index) && entry.item.visible !== false))
/** StartAndEnd: the start overflow lists the hidden tabs before the strip, the end overflow those after it. */
const firstStripIndex = computed(() => items.value.findIndex((item, index) => item.visible !== false && !hiddenIndices.value.has(index)))
const startOverflowItems = computed(() => props.tabsOverflowMode === 'StartAndEnd' ? hiddenEntries.value.filter(entry => entry.index < firstStripIndex.value) : [])
const endOverflowItems = computed(() => props.tabsOverflowMode === 'StartAndEnd' ? hiddenEntries.value.filter(entry => entry.index > firstStripIndex.value) : hiddenEntries.value)
const overflowItems = computed(() => overflowSide.value === 'start' ? startOverflowItems.value : endOverflowItems.value)
const overflowTabId = computed(() => `${id}-${overflowSide.value === 'start' ? 'startOverflow' : 'overflow'}`)
/**
 * IconTabFilter#_updateTabCountText: in StartAndEnd mode an overflow tab reads "+N" (its hidden tab filters) instead of
 * "More"; the text change re-renders the header, so the strip is measured again with the new widths.
 */
const startOverflowCount = ref<number | null>(null)
const endOverflowCount = ref<number | null>(null)
watch(hiddenIndices, () => {
  if (props.tabsOverflowMode !== 'StartAndEnd')
    return
  const count = (entries: Array<{ item: Ui5IconTabItem }>) => entries.filter(entry => !entry.item.separator).length
  const start = startOverflowVisible.value ? count(startOverflowItems.value) : startOverflowCount.value
  const end = overflowVisible.value ? count(endOverflowItems.value) : endOverflowCount.value
  if (start === startOverflowCount.value && end === endOverflowCount.value)
    return
  startOverflowCount.value = start
  endOverflowCount.value = end
  void nextTick(setItemsForStrip)
})
const startOverflowText = computed(() => startOverflowCount.value === null ? moreText.value : `+${startOverflowCount.value}`)
const endOverflowText = computed(() => endOverflowCount.value === null ? moreText.value : `+${endOverflowCount.value}`)
const overflowListTextOnly = computed(() => overflowItems.value.every(entry => entry.item.separator || !entry.item.icon))
/** _adaptPositionParams: the popover's end docks to the overflow tab's end, 5px below it (4px in compact); the Popover adds 1px itself. */
const overflowPopoverOffsetY = ref(4)
/** IconTabFilter#_expandButtonPress for the overflow tab. */
function toggleOverflowPopover(side: 'start' | 'end' = 'end') {
  if (overflowPopoverOpen.value && overflowSide.value !== side)
    overflowPopoverOpen.value = false
  overflowSide.value = side
  overflowElement.value = root.value?.querySelector<HTMLElement>(`#${CSS.escape(overflowTabId.value)}`) ?? null
  overflowPopoverOffsetY.value = compactTabs.value ? 3 : 4
  overflowPopoverOpen.value = !overflowPopoverOpen.value
}
function onOverflowKeydown(event: KeyboardEvent, side: 'start' | 'end' = 'end') {
  if (event.key === 'Enter' || event.key === ' ' || event.key === 'ArrowDown') {
    event.preventDefault()
    toggleOverflowPopover(side)
  }
}
/** IconTabFilter items: the filter is selected when it or one of its sub tabs is. */
function hasSubItems(item: Ui5IconTabItem) {
  return Boolean(item.items?.some(sub => sub.visible !== false))
}
function isSelected(item: Ui5IconTabItem) {
  return item.key === selectedKey.value || Boolean(item.items?.some(sub => sub.key === selectedKey.value))
}
/** IconTabFilter#_expandButtonPress: the sub tabs in an IconTabBarSelectList popover below the filter. */
const subItemsOwner = ref<number | null>(null)
const subItemsElement = ref<HTMLElement | null>(null)
const subItems = computed(() => subItemsOwner.value === null ? [] : (items.value[subItemsOwner.value]?.items ?? []).filter(sub => sub.visible !== false))
function toggleSubItemsPopover(index: number) {
  if (subItemsOwner.value === index) {
    subItemsOwner.value = null
    return
  }
  subItemsElement.value = root.value?.querySelector<HTMLElement>(`#${CSS.escape(filterId(index))}`) ?? null
  subItemsOwner.value = index
}
function selectSubItem(item: Ui5IconTabItem) {
  if (item.enabled === false)
    return
  subItemsOwner.value = null
  selectItem(item)
}
/** IconTabBarSelectList selectionChange: select the real tab and close the popover. */
function selectFromOverflow(item: Ui5IconTabItem) {
  if (item.separator || item.enabled === false)
    return
  overflowPopoverOpen.value = false
  selectItem(item)
}
onMounted(() => {
  void setItemsForStrip()
  if (typeof ResizeObserver !== 'undefined' && root.value) {
    resizeObserver = new ResizeObserver(() => void setItemsForStrip())
    resizeObserver.observe(root.value)
  }
})
onBeforeUnmount(() => resizeObserver?.disconnect())
watch([() => items.value.length, selectedKey, () => props.mode], () => void nextTick(setItemsForStrip))
/** sap.m messagebundle ICONTABHEADER_OVERFLOW_MORE. */
const moreText = computed(() => getUi5IconTabHeaderMessage('ICONTABHEADER_OVERFLOW_MORE'))
/** IconTabHeaderRenderer: with sub tabs the tab list is described by the static ICONTABHEADER_SPLIT_TAB_DESCRIPTION text. */
const hasAnySubItems = computed(() => items.value.some(hasSubItems))
const headDescribedBy = computed(() => [props.ariaTexts?.headerDescription ? `${id}-invisibleHeadText` : '', hasAnySubItems.value ? `${id}-splitTabDescription` : ''].filter(Boolean).join(' ') || undefined)
function filterId(index: number) {
  return items.value[index]?.id ?? `${id}-filter${index}`
}
function glyph(icon?: string) {
  return icon?.startsWith('sap-icon://') ? sapIconRegistry[icon.slice('sap-icon://'.length)] : undefined
}
/** IconTabHeader#_getDisplayText: Inline mode appends the count in brackets. */
function displayText(item: Ui5IconTabItem) {
  return props.mode === 'Inline' && item.count ? `${item.text} (${item.count})` : item.text
}
function labelledBy(item: Ui5IconTabItem, index: number) {
  const ids = [item.count && !inLine.value ? `${filterId(index)}-count` : '', item.text ? `${filterId(index)}-text` : '', item.icon ? `${filterId(index)}-icon` : '']
  return ids.filter(Boolean).join(' ') || undefined
}
function addItem(item: Ui5IconTabItem) {
  items.value.push(item)
  emit('update:items', [...items.value])
  return api
}
function insertItem(item: Ui5IconTabItem, index: number) {
  items.value.splice(Math.max(0, Math.min(items.value.length, index)), 0, item)
  emit('update:items', [...items.value])
  return api
}
function removeItem(item: Ui5IconTabItem | number) {
  const index = typeof item === 'number' ? item : items.value.indexOf(item)
  if (index < 0 || index >= items.value.length)
    return null
  const removed = items.value.splice(index, 1)[0] ?? null
  if (removed?.key === selectedKey.value)
    selectedKey.value = enabledItems.value[0]?.key ?? ''
  emit('update:items', [...items.value])
  return removed
}
function removeAllItems() {
  const removed = items.value.splice(0)
  selectedKey.value = ''
  emit('update:items', [])
  emit('update:selectedKey', '')
  return removed
}
function focus() {
  const index = Math.max(0, selectedIndex.value)
  void nextTick(() => tabRefs.value[items.value.indexOf(enabledItems.value[index]!)]?.focus())
  return api
}
api = {
  getId: () => id,
  getDomRef: () => root.value,
  getMetadata: () => ui5IconTabHeaderMetadata,
  isA: name => ui5IconTabHeaderMetadata.isA(name),
  getItems: () => [...items.value],
  addItem,
  insertItem,
  removeItem,
  removeAllItems,
  getSelectedKey: () => selectedKey.value,
  setSelectedKey,
  getFocusDomRef: () => root.value,
  focus,
}
defineExpose(withUi5ControlBase(api, ui5IconTabHeaderMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <div
    v-if="props.visible"
    :id="id"
    ref="root"
    class="sapMITH sapContrastPlus"
    :class="[`sapMITHBackgroundDesign${props.backgroundDesign}`, { sapUiSizeCompact: compactTabs, sapMITBTextOnly: textOnly || inLine, sapMITBNoText: noText, sapMITBInLine: inLine, sapMITHStartOverflowList: startOverflowVisible, sapMITHEndOverflowList: overflowVisible }]"
    role="navigation"
    :aria-disabled="props.enabled ? undefined : 'true'"
    :aria-label="props.ariaTexts?.headerLabel || undefined"
    tabindex="0"
    v-bind="$attrs"
    @focusin="onRootFocusin"
  >
    <span v-if="props.ariaTexts?.headerDescription" :id="`${id}-invisibleHeadText`" class="sapUiInvisibleText" aria-hidden="true">{{ props.ariaTexts.headerDescription }}</span>
    <!-- IconTabHeaderRenderer: the StartAndEnd overflow mode also renders the start overflow tab (hidden until needed). -->
    <div v-if="items.length && props.tabsOverflowMode === 'StartAndEnd'" class="sapMITHStartOverflow">
      <div :id="`${id}-startOverflow`" class="sapMITBItem sapMITBItemNoCount sapMITBVertical sapMITBFilter sapMITBFilterDefault" :class="{ sapMITHOverflowVisible: startOverflowVisible }" role="button" :aria-expanded="overflowPopoverOpen && overflowSide === 'start' ? 'true' : 'false'" :aria-labelledby="`${id}-startOverflow-text`" aria-haspopup="menu" :aria-controls="props.ariaControls" tabindex="-1" @click="toggleOverflowPopover('start')" @keydown="event => onOverflowKeydown(event, 'start')">
        <div class="sapMITBFilterWrapper">
          <div v-if="!inLine" :id="`${id}-startOverflow-tab`" class="sapMITBTab">
            <span :id="`${id}-startOverflow-count`" class="sapMITBCount" />
          </div>
          <div :id="`${id}-startOverflow-text`" class="sapMITBText sapMITBBadgeHolder">
            <span class="sapMITHTextContent" dir="auto">{{ startOverflowText }}</span>
            <span :id="`${id}-startOverflow-expandButton`" class="sapMITHShowSubItemsIcon"><span class="sapUiIcon sapUiIconMirrorInRTL" :data-sap-ui-icon-content="glyph('sap-icon://slim-arrow-down')?.content" role="presentation" aria-hidden="true" aria-label="slim-arrow-down" style="font-family: SAP-icons" /></span>
          </div>
          <div class="sapMITBContentArrow" />
        </div>
        <div class="sapMITFExpandButtonBadge" />
      </div>
    </div>
    <div :id="`${id}-head`" class="sapMITBHead" role="tablist" aria-orientation="horizontal" :aria-describedby="headDescribedBy">
      <template v-for="(item, index) in items" :key="item.key || `separator-${index}`">
        <template v-if="item.visible !== false">
          <div v-if="item.separator" :id="filterId(index)" class="sapMITBItem sapMITBSep" :class="{ sapMITBSepLine: !item.icon, sapMITBFilterHidden: hiddenIndices.has(index) }" :role="item.icon ? 'img' : 'separator'" :aria-label="item.icon ? 'Next Step' : undefined">
            <span v-if="glyph(item.icon)" :id="`${filterId(index)}-icon`" class="sapUiIcon sapMITBSepIcon" :data-sap-ui-icon-content="glyph(item.icon)?.content" aria-hidden="true" style="font-family: SAP-icons" />
          </div>
          <div
            v-else
            :id="filterId(index)"
            :ref="element => tabRefs[index] = element as HTMLButtonElement"
            class="sapMITBItem"
            :class="[
              { sapMITBItemNoCount: !item.count },
              item.design === 'Horizontal' ? 'sapMITBHorizontal' : 'sapMITBVertical',
              item.showAll ? 'sapMITBAll' : 'sapMITBFilter',
              { sapMITBFilterHidden: hiddenIndices.has(index), [`sapMITBFilter${item.iconColor || 'Default'}`]: !item.showAll && item.enabled !== false, sapMITBFilterWithItems: hasSubItems(item), sapMITBDisabled: item.enabled === false, sapMITBSelected: props.showSelection && isSelected(item) },
            ]"
            role="tab"
            :aria-labelledby="labelledBy(item, index)"
            :aria-posinset="visibleFilters.indexOf(item) + 1"
            :aria-setsize="visibleFilters.length"
            :aria-controls="props.ariaControls"
            :aria-disabled="item.enabled === false ? 'true' : undefined"
            :aria-haspopup="hasSubItems(item) ? 'menu' : undefined"
            :aria-selected="isSelected(item)"
            :title="item.tooltip || undefined"
            :tabindex="navigationActive && isSelected(item) ? 0 : -1"
            @click="selectItem(item)"
            @keydown="onKeydown($event, item, enabledItems.indexOf(item))"
          >
            <div class="sapMITBFilterWrapper">
              <div v-if="!inLine" :id="`${filterId(index)}-tab`" class="sapMITBTab">
                <span
                  v-if="item.icon && (!item.showAll) && glyph(item.icon)"
                  :id="`${filterId(index)}-icon`"
                  class="sapUiIcon sapMITBFilterIcon sapMITBBadgeHolder"
                  :class="[{ [`sapMITBFilter${item.iconColor || 'Default'}`]: item.enabled !== false, sapUiIconMirrorInRTL: !glyph(item.icon)?.suppressMirroring }]"
                  :data-sap-ui-icon-content="glyph(item.icon)?.content"
                  aria-hidden="true"
                  style="font-family: SAP-icons"
                />
                <span v-if="!item.showAll && !item.icon && !textOnly" class="sapMITBFilterNoIcon" />
                <template v-if="item.design !== 'Horizontal' || item.showAll">
                  <span :id="`${filterId(index)}-count`" class="sapMITBCount" :class="{ sapMITBBadgeHolder: item.showAll || (!item.icon && !item.text) }">{{ item.count }}</span>
                </template>
              </div>
              <div v-if="!inLine && item.design === 'Horizontal' && !item.showAll" class="sapMITBHorizontalWrapper">
                <span :id="`${filterId(index)}-count`" class="sapMITBCount" :class="{ sapMITBBadgeHolder: !item.icon && !item.text }">{{ item.count || '\u00A0' }}</span>
                <div v-if="item.text" :id="`${filterId(index)}-text`" class="sapMITBText sapMITBBadgeHolder" :class="{ sapMITBTextUpperCase: props.upperCase }">
                  <span class="sapMITHTextContent" dir="auto">{{ displayText(item) }}</span>
                </div>
              </div>
              <div v-else-if="item.text" :id="`${filterId(index)}-text`" class="sapMITBText" :class="{ sapMITBBadgeHolder: !item.showAll, sapMITBTextUpperCase: props.upperCase }">
                <span v-if="inLine && glyph(item.icon)" :id="`${filterId(index)}-icon`" class="sapUiIcon sapMITBInlineIcon" :data-sap-ui-icon-content="glyph(item.icon)?.content" aria-hidden="true" style="font-family: SAP-icons" />
                <span class="sapMITHTextContent" dir="auto">{{ displayText(item) }}</span>
              </div>
              <div class="sapMITBContentArrow" />
            </div>
            <template v-if="hasSubItems(item)">
              <span class="sapMITBFilterExpandBtnSeparator" role="separator" />
              <span :id="`${filterId(index)}-expandButton`" class="sapMITBFilterExpandBtn" @click.stop="toggleSubItemsPopover(index)">
                <span :id="`${filterId(index)}-expandIcon`" class="sapUiIcon sapUiIconMirrorInRTL sapUiIconPointer sapMITBFilterExpandIcon" :data-sap-ui-icon-content="glyph('sap-icon://slim-arrow-down')?.content" role="presentation" aria-hidden="true" :aria-label="moreText" style="font-family: SAP-icons"><span class="sapUiIconTitle" :title="moreText" aria-hidden="true" /></span>
              </span>
            </template>
            <div class="sapMITFExpandButtonBadge" />
          </div>
        </template>
      </template>
      <slot />
    </div>
    <!-- IconTabHeaderRenderer always renders the overflow tab; it stays visibility: hidden until sapMITHOverflowVisible is set. -->
    <div v-if="items.length" class="sapMITHEndOverflow">
      <div :id="`${id}-overflow`" class="sapMITBItem sapMITBItemNoCount sapMITBVertical sapMITBFilter sapMITBFilterDefault" :class="{ sapMITHOverflowVisible: overflowVisible }" role="button" :aria-expanded="overflowPopoverOpen && overflowSide === 'end' ? 'true' : 'false'" :aria-labelledby="`${id}-overflow-text`" aria-haspopup="menu" :aria-controls="props.ariaControls" tabindex="-1" @click="toggleOverflowPopover('end')" @keydown="event => onOverflowKeydown(event, 'end')">
        <div class="sapMITBFilterWrapper">
          <div v-if="!inLine" :id="`${id}-overflow-tab`" class="sapMITBTab">
            <span :id="`${id}-overflow-count`" class="sapMITBCount" />
          </div>
          <div :id="`${id}-overflow-text`" class="sapMITBText sapMITBBadgeHolder">
            <span class="sapMITHTextContent" dir="auto">{{ endOverflowText }}</span>
            <span :id="`${id}-overflow-expandButton`" class="sapMITHShowSubItemsIcon"><span class="sapUiIcon sapUiIconMirrorInRTL" :data-sap-ui-icon-content="glyph('sap-icon://slim-arrow-down')?.content" role="presentation" aria-hidden="true" aria-label="slim-arrow-down" style="font-family: SAP-icons" /></span>
          </div>
          <div class="sapMITBContentArrow" />
        </div>
        <div class="sapMITFExpandButtonBadge" />
      </div>
    </div>
    <!-- IconTabFilter#_expandButtonPress: ResponsivePopover (sapMITBFilterPopover, no arrow, no header) with the IconTabBarSelectList. -->
    <Ui5ResponsivePopover :id="`${overflowTabId}-popover`" class="sapMITBFilterPopover" :class="{ sapUiSizeCompact: compactTabs }" :open="overflowPopoverOpen" :open-by="overflowElement" placement="VerticalPreferredBottom" :show-arrow="false" :show-header="false" :offset-x="0" :offset-y="overflowPopoverOffsetY" :_align-end="true" @update:open="value => overflowPopoverOpen = value">
      <ul v-if="overflowItems.length" :id="`${overflowTabId}-selectList`" role="menu" class="sapMITBSelectList" :class="{ sapMITBSelectListTextOnly: overflowListTextOnly }">
        <template v-for="entry in overflowItems" :key="entry.item.key || `separator-${entry.index}`">
          <li v-if="entry.item.separator" class="sapMITBSelectItem sapMITBSep" role="separator" />
          <li
            v-else
            :id="`${filterId(entry.index)}-overflowItem`"
            class="sapMITBSelectItem"
            :class="[{ sapMITBDisabled: entry.item.enabled === false, sapMITBSelectItemSelected: entry.item.key === selectedKey }, entry.item.enabled !== false ? `sapMITBFilter${entry.item.iconColor || 'Default'}` : undefined]"
            tabindex="-1"
            role="menuitem"
            :aria-posinset="visibleFilters.indexOf(entry.item) + 1"
            :aria-setsize="visibleFilters.length"
            :aria-disabled="entry.item.enabled === false ? 'true' : undefined"
            :aria-selected="entry.item.key === selectedKey ? 'true' : undefined"
            :aria-labelledby="`${filterId(entry.index)}-overflowItem-text`"
            :title="entry.item.tooltip || undefined"
            @click="selectFromOverflow(entry.item)"
            @keydown.enter.prevent="selectFromOverflow(entry.item)"
            @keydown.space.prevent="selectFromOverflow(entry.item)"
          >
            <template v-if="!overflowListTextOnly">
              <span v-if="glyph(entry.item.icon)" class="sapUiIcon sapMITBSelectItemIcon" :class="{ sapUiIconMirrorInRTL: !glyph(entry.item.icon)?.suppressMirroring }" :data-sap-ui-icon-content="glyph(entry.item.icon)?.content" aria-hidden="true" style="font-family: SAP-icons" />
              <span v-else class="sapUiIcon" />
            </template>
            <span :id="`${filterId(entry.index)}-overflowItem-text`" dir="auto" class="sapMText sapMTextNoWrap sapMITBText sapMITBBadgeHolder" style="text-align: left">{{ entry.item.count ? `${entry.item.text} (${entry.item.count})` : entry.item.text }}</span>
          </li>
        </template>
      </ul>
    </Ui5ResponsivePopover>
    <Teleport v-if="hasAnySubItems" to="body">
      <span :id="`${id}-splitTabDescription`" class="sapUiInvisibleText" aria-hidden="true">{{ getUi5IconTabHeaderMessage('ICONTABHEADER_SPLIT_TAB_DESCRIPTION') }}</span>
    </Teleport>
    <Ui5ResponsivePopover v-if="subItemsOwner !== null" :id="`${filterId(subItemsOwner)}-popover`" class="sapMITBFilterPopover" :class="{ sapUiSizeCompact: compactTabs }" :open="subItemsOwner !== null" :open-by="subItemsElement" placement="VerticalPreferredBottom" :show-arrow="false" :show-header="false" :offset-x="0" :offset-y="4" @update:open="value => { if (!value) subItemsOwner = null }">
      <ul :id="`${filterId(subItemsOwner)}-selectList`" role="menu" class="sapMITBSelectList" :class="{ sapMITBSelectListTextOnly: subItems.every(sub => !sub.icon) }">
        <li
          v-for="(sub, subIndex) in subItems"
          :id="`${sub.id ?? `${filterId(subItemsOwner)}-item${subIndex}`}-clone`"
          :key="sub.key"
          class="sapMITBSelectItem"
          :class="[{ sapMITBDisabled: sub.enabled === false, sapMITBSelectItemSelected: sub.key === selectedKey }, sub.enabled !== false ? `sapMITBFilter${sub.iconColor || 'Default'}` : undefined]"
          tabindex="-1"
          role="menuitem"
          :aria-posinset="subIndex + 1"
          :aria-setsize="subItems.length"
          :aria-selected="sub.key === selectedKey ? 'true' : undefined"
          @click="selectSubItem(sub)"
          @keydown.enter.prevent="selectSubItem(sub)"
          @keydown.space.prevent="selectSubItem(sub)"
        >
          <span dir="auto" class="sapMText sapMTextNoWrap sapMITBText sapMITBBadgeHolder" style="text-align: left">{{ sub.text }}</span>
        </li>
      </ul>
    </Ui5ResponsivePopover>
  </div>
</template>
