<script setup lang="ts">
import type { VNode } from 'vue'
import type { Ui5MenuEvent } from './ui5Menu'
import type { Ui5MenuItemPublicApi, Ui5MenuItemSettings } from './ui5MenuItem'
import type { Ui5NavigationListItemApi, Ui5NavigationListItemInfo, Ui5NavigationListPressEvent, Ui5NavigationListProps, Ui5NavigationListSelectEvent } from './ui5NavigationList'
import { cloneVNode, computed, h, inject, nextTick, onBeforeUnmount, onMounted, onUpdated, provide, ref, useId, watch } from 'vue'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import Ui5Menu from './Ui5Menu.vue'
import { ui5NavigationListFocusTargets, ui5NavigationListKey, ui5NavigationListNavigationIndex, ui5NavigationListParentKey, ui5SideNavigationKey } from './ui5NavigationList'
import Ui5NavigationListGroup from './Ui5NavigationListGroup.vue'
import Ui5NavigationListItem from './Ui5NavigationListItem.vue'
import { getUi5TntMessage } from './ui5TntMessages'

/**
 * sap.tnt.NavigationList (SAPUI5 1.153 NavigationListRenderer): a tree (expanded) or vertical menubar (collapsed) of
 * NavigationListItems and NavigationListGroups. selectedKey selects an item by key (else id); in a SideNavigation the
 * expanded state and the selection are shared with the other list.
 */
const props = withDefaults(defineProps<Ui5NavigationListProps>(), { width: undefined, expanded: true, selectedKey: undefined, highlightedText: '', ariaLabelledBy: () => [], ariaDescribedBy: () => [], _fixed: false, _popup: false, _popupSelectedKey: undefined, _closePopup: undefined, _popupSelect: undefined, _popupPress: undefined })
const emit = defineEmits<{
  'itemSelect': [event: Ui5NavigationListSelectEvent]
  'itemPress': [event: Ui5NavigationListPressEvent]
  'update:selectedKey': [value: string | undefined]
}>()
const slots = defineSlots<{ default?: () => unknown }>()
const generatedId = useId()
const id = computed(() => props.id ?? `ui5-navigation-list-${generatedId}`)
// A popup list (in the popover of a collapsed item) is expanded and shows the real list's selection.
const sideNavigation = props._popup ? undefined : inject(ui5SideNavigationKey, undefined)
const expanded = computed(() => props._popup || (sideNavigation ? sideNavigation.expanded.value : props.expanded))
const localSelectedKey = ref(props.selectedKey)
watch(() => props.selectedKey, value => localSelectedKey.value = value)
const selectedKey = computed(() => props._popup ? props._popupSelectedKey : sideNavigation ? sideNavigation.selectedKey.value : localSelectedKey.value)

const registeredItems = new Map<string, Ui5NavigationListItemApi>()
const overflowMenuOpen = ref(false)
const overflowMenuItems = ref<Ui5MenuItemSettings[]>([])
const menu = ref<InstanceType<typeof Ui5Menu> | null>(null)
provide(ui5NavigationListKey, {
  expanded,
  selectedKey,
  highlightedText: computed(() => props.highlightedText),
  selectItem(item: Ui5NavigationListItemInfo) {
    if (props._popup) {
      props._popupSelect?.(item)
      return
    }
    emit('itemSelect', { item })
    localSelectedKey.value = item.key
    emit('update:selectedKey', item.key)
    sideNavigation?.selectItem(item)
  },
  pressItem(event: Ui5NavigationListPressEvent) {
    if (props._popup)
      return props._popupPress?.(event) ?? true
    emit('itemPress', event)
    if (event.defaultPrevented)
      return false
    return sideNavigation ? sideNavigation.pressItem(event) : true
  },
  popup: props._popup,
  closePopup: props._closePopup,
  registerItem(itemId: string, api: Ui5NavigationListItemApi) {
    registeredItems.set(itemId, api)
    return () => registeredItems.delete(itemId)
  },
  openOverflowMenu,
  overflowMenuOpen,
})

// Items of a list are first level, also a popup list rendered inside its opener item.
provide(ui5NavigationListParentKey, { level: 0, enabled: computed(() => true) })

/** NavigationList#_containsIcon over the whole item tree (vnode props). */
function containsIcon(nodes: VNode[]): boolean {
  return nodes.some((node) => {
    const p = node.props ?? {}
    const children = typeof node.children === 'object' && node.children && 'default' in node.children ? ui5SlotChildren((node.children as { default: () => unknown }).default()) : []
    return Boolean(p.icon) || containsIcon(children)
  })
}
const visibleItems = computed(() => ui5SlotChildren(slots.default?.()).filter(node => node.props?.visible !== false))
const hasIcons = computed(() => containsIcon(ui5SlotChildren(slots.default?.())))
const role = computed(() => expanded.value ? 'tree' : 'menubar')
// The popup list items select the real items: the popup only reports them (handled by the opener item).
/** NavigationListRenderer: the first group renders a separator before itself. */
function renderedItems() {
  const nodes = itemNodes().filter(node => node.props?.visible !== false)
  const firstGroup = nodes.find(node => node.type === Ui5NavigationListGroup)
  const rendered = nodes.map(node => node === firstGroup ? cloneVNode(node, { _firstGroup: true }) : node)
  // NavigationList#_getOverflowItem: the collapsed list ends with the "More" item (hidden until items overflow).
  if (!expanded.value && nodes.length)
    rendered.push(h(Ui5NavigationListItem, { id: `${id.value}-overflow`, key: `${id.value}-overflow`, text: getUi5TntMessage('NAVIGATION_LIST_NAVIGATION_OVERFLOW'), icon: 'sap-icon://overflow', selectable: false, _overflow: true }))
  return rendered
}
/** The items with ids (generated where missing) so the overflow menu can find the hidden ones; group items too. */
function itemNodes(): VNode[] {
  return ui5SlotChildren(slots.default?.()).map((node, index) => {
    const nodeId = String(node.props?.id ?? `${id.value}-item${index}`)
    if (node.type !== Ui5NavigationListGroup)
      return node.props?.id ? node : cloneVNode(node, { id: nodeId })
    const groupChildren = ui5SlotChildren(slotContent(node)).map((child, childIndex) => child.props?.id ? child : cloneVNode(child, { id: `${nodeId}-${childIndex}` }))
    return cloneVNode({ ...node, children: { default: () => groupChildren } } as VNode, { id: nodeId })
  })
}
function slotContent(node: VNode): unknown {
  const children = node.children as { default?: () => unknown } | null
  return children && typeof children === 'object' && typeof children.default === 'function' ? children.default() : undefined
}

/**
 * NavigationList#_updateOverflowItems (collapsed): when the items need more height than the list has, the overflow item
 * shows and the items that do not fit (the selected one is kept) get sapTntNLIHidden.
 */
function updateOverflowItems() {
  const list = root.value
  if (expanded.value || !list)
    return
  const overflow = list.querySelector<HTMLElement>(':scope > .sapTntNLOverflow')
  if (!overflow)
    return
  overflow.classList.add('sapTntNLIHidden')
  const items = [...list.querySelectorAll<HTMLElement>(':scope > :not(.sapTntNLOverflow)')]
  let height = items.reduce((sum, item) => {
    item.classList.remove('sapTntNLIHidden')
    return sum + item.offsetHeight
  }, 0)
  const style = getComputedStyle(list)
  const listHeight = list.offsetHeight - (Number.parseFloat(style.paddingTop) || 0) - (Number.parseFloat(style.paddingBottom) || 0)
  if (listHeight >= height)
    return
  overflow.classList.remove('sapTntNLIHidden')
  height = overflow.offsetHeight
  const margins = (element: HTMLElement) => {
    const { marginTop, marginBottom } = getComputedStyle(element)
    return element.offsetHeight + (Number.parseFloat(marginTop) || 0) + (Number.parseFloat(marginBottom) || 0)
  }
  const selected = list.querySelector<HTMLElement>('.sapTntNLISelected')?.parentElement ?? null
  if (selected)
    height += margins(selected)
  for (const item of items) {
    if (item === selected)
      continue
    height += margins(item)
    if (height >= listHeight)
      item.classList.add('sapTntNLIHidden')
  }
}

/** NavigationList#_createNavigationMenuItems: the hidden items (group items flattened) with their sub items. */
const menuTargets = new Map<string, string>()
function menuItemsFromNodes(): Ui5MenuItemSettings[] {
  menuTargets.clear()
  const flat = itemNodes().flatMap(node => node.type === Ui5NavigationListGroup ? ui5SlotChildren(slotContent(node)) : [node])
  return flat.flatMap((node) => {
    const p = node.props ?? {}
    const itemId = String(p.id)
    if (p.visible === false || !document.getElementById(itemId)?.classList.contains('sapTntNLIHidden'))
      return []
    const subNodes = ui5SlotChildren(slotContent(node)).map((child, index) => child.props?.id ? child : cloneVNode(child, { id: `${itemId}-${index}` }))
    const entry = (target: string, settings: Ui5MenuItemSettings): Ui5MenuItemSettings => {
      menuTargets.set(String(settings.id), target)
      return settings
    }
    const text = String(p.text ?? '')
    const subItems: Ui5MenuItemSettings[] = []
    if (p.selectable !== false && subNodes.length)
      subItems.push(entry(itemId, { id: `${itemId}-menuParent`, text, enabled: p.enabled !== false }))
    for (const child of subNodes) {
      const c = child.props ?? {}
      subItems.push(entry(String(c.id), { id: `${String(c.id)}-menuItem`, text: String(c.text ?? ''), icon: c.icon ? String(c.icon) : undefined, enabled: c.enabled !== false, visible: c.visible !== false, tooltip: String(c.tooltip || c.text || '') }))
    }
    return [entry(itemId, { id: `${itemId}-menuItem`, text, icon: p.icon ? String(p.icon) : undefined, enabled: p.enabled !== false, tooltip: String(p.tooltip || text), items: subItems.length ? subItems : undefined })]
  })
}
function openOverflowMenu(opener: HTMLElement) {
  overflowMenuItems.value = menuItemsFromNodes()
  overflowMenuOpen.value = true
  void nextTick(() => menu.value?.openBy(opener))
}
/** NavigationListMenuItem#onclick */
function onOverflowMenuSelect(event: Ui5MenuEvent<'itemSelected', { item: Ui5MenuItemPublicApi }>) {
  const target = menuTargets.get(event.getParameter('item').getId())
  if (!target)
    return
  registeredItems.get(target)?.activateFromMenu()
  void nextTick(() => root.value?.querySelector<HTMLElement>('.sapTntNLISelected [tabindex]')?.focus())
}
let resizeObserver: ResizeObserver | undefined
onMounted(() => {
  void nextTick(updateOverflowItems)
  if (typeof ResizeObserver !== 'undefined' && root.value?.parentElement) {
    resizeObserver = new ResizeObserver(() => updateOverflowItems())
    resizeObserver.observe(root.value.parentElement)
  }
})
onUpdated(updateOverflowItems)
onBeforeUnmount(() => resizeObserver?.disconnect())

/** ItemNavigation: roving tabindex over the focusable items (NavigationList#_updateNavItems). */
const root = ref<HTMLElement | null>(null)
const focusIndex = ref(0)
/** ItemNavigation: until an item had the focus the root is the tab stop (tabindex 0) and every item has -1. */
const itemFocused = ref(false)
function focusTargets() {
  return root.value ? ui5NavigationListFocusTargets(root.value) : []
}
function updateTabindex() {
  const targets = focusTargets()
  const current = Math.min(focusIndex.value, targets.length - 1)
  targets.forEach((target, index) => target.setAttribute('tabindex', itemFocused.value && index === current ? '0' : '-1'))
}
function onFocusIn(event: FocusEvent) {
  // ItemNavigation#onfocusin: the root forwards the focus to the current item.
  if (event.target === root.value) {
    focusTargets()[Math.min(focusIndex.value, focusTargets().length - 1)]?.focus()
    return
  }
  const index = focusTargets().indexOf(event.target as HTMLElement)
  if (index >= 0 && (index !== focusIndex.value || !itemFocused.value)) {
    focusIndex.value = index
    itemFocused.value = true
    updateTabindex()
  }
}
function onKeydown(event: KeyboardEvent) {
  if (event.defaultPrevented)
    return
  const targets = focusTargets()
  const current = targets.indexOf(event.target as HTMLElement)
  if (current < 0)
    return
  const next = ui5NavigationListNavigationIndex(event, current, targets.length)
  if (next === undefined)
    return
  event.preventDefault()
  focusIndex.value = next
  updateTabindex()
  targets[next]?.focus()
}
onMounted(() => void nextTick(updateTabindex))
onUpdated(updateTabindex)

defineExpose({
  getId: () => id.value,
  getSelectedKey: () => selectedKey.value,
  setSelectedKey: (key: string | undefined) => {
    localSelectedKey.value = key
  },
  getExpanded: () => expanded.value,
})
</script>

<template>
  <ul
    :id="id"
    ref="root"
    class="sapTntNL"
    :class="{ sapTntNLCollapsed: !expanded, sapTntNLNoIcons: !hasIcons, sapTntNLPopup: _popup }"
    :style="width && expanded ? { width } : undefined"
    :role="role"
    :aria-orientation="role === 'menubar' ? 'vertical' : undefined"
    :aria-roledescription="getUi5TntMessage(role === 'menubar' ? 'NAVIGATION_LIST_ITEM_ROLE_DESCRIPTION_MENUBAR' : 'NAVIGATION_LIST_ITEM_ROLE_DESCRIPTION_TREE')"
    :aria-label="getUi5TntMessage(_fixed ? 'SIDE_NAVIGATION_FIXED_LIST_LABEL' : 'SIDE_NAVIGATION_FLEXIBLE_LIST_LABEL')"
    :aria-labelledby="ariaLabelledBy.length ? ariaLabelledBy.join(' ') : undefined"
    :aria-describedby="ariaDescribedBy.length ? ariaDescribedBy.join(' ') : undefined"
    :tabindex="itemFocused ? -1 : 0"
    @keydown="onKeydown"
    @focusin="onFocusIn"
  >
    <li v-if="!visibleItems.length && highlightedText && expanded" :id="`${id}-nodata`" role="none">
      <div class="sapTntNLI sapTntNLIFirstLevel sapTntNLIDisabled sapTntNLNoData">
        <div tabindex="0" role="treeitem">
          {{ getUi5TntMessage('SIDE_NAVIGATION_SEARCH_MATCHES_FOUND', 0) }}
        </div>
      </div>
    </li>
    <template v-else>
      <component :is="node" v-for="(node, index) in renderedItems()" :key="node.key ?? index" />
    </template>
    <Ui5Menu v-if="overflowMenuOpen" ref="menu" :items="overflowMenuItems" @item-selected="onOverflowMenuSelect" @closed="overflowMenuOpen = false" />
  </ul>
</template>
