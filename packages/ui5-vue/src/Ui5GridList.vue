<script setup lang="ts">
import type { VNode } from 'vue'
import type { Ui5GridListBorderReachedEvent, Ui5GridListItemLayoutData, Ui5GridListNavigationDirection, Ui5GridListProps } from './ui5GridList'
import type { Ui5ListBasePublicApi } from './ui5ListBase'
import { cloneVNode, computed, ref, useAttrs, useSlots } from 'vue'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import { cssGridItemStyle, cssGridLayoutRendering } from './ui5CSSGrid'
import { ui5GridNavigationMatrix, ui5GridNavigationTarget } from './ui5GridList'
import Ui5ListBase from './Ui5ListBase.vue'
import { useUi5GridLayoutDelegate } from './useUi5GridLayoutDelegate'

/**
 * sap.f.GridList (SAPUI5 1.153): a sap.m.ListBase (Ui5ListBase: items, selection modes, growing, grouping with group
 * headers, sticky, busy, swipe / delete, header / info toolbars, footer, events) whose GridListItems (default slot)
 * are laid out in a CSS grid. GridListRenderer adds `sapFGridList` to the container and, on the items list, the
 * `customLayout` styles (GridLayoutBase#addGridStyles: GridBasicLayout, GridBoxLayout, GridResponsiveLayout,
 * ResponsiveColumnLayout) or `sapFGridListDefault`, plus `sapFGridListGroup` when grouped; the no-data row is a listitem.
 * Item `layoutData` (GridItemLayoutData) becomes the item's grid styles. Arrow keys and Page Up / Down move through the
 * grid like GridItemNavigation (a matrix of rows and columns, Up / Down keep the column) and `borderReached` fires at
 * the edges; Home / End, F7 and the rest stay with ListBase.
 */
defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5GridListProps>(), {
  customLayout: null,
  selectedIds: undefined,
  showNoData: true,
  enableBusyIndicator: true,
  modeAnimationOn: true,
  rememberSelections: true,
  visible: true,
})
const emit = defineEmits<{
  'borderReached': [event: Ui5GridListBorderReachedEvent]
  'update:selectedKeys': [keys: string[]]
  'update:selectedIds': [ids: string[]]
}>()
const attrs = useAttrs()
const slots = useSlots()
const list = ref<(InstanceType<typeof Ui5ListBase> & Ui5ListBasePublicApi) | null>(null)
const root = computed(() => list.value?.getDomRef() ?? null)
const { gridWidth, parentWidth, windowWidth } = useUi5GridLayoutDelegate(root)

const listBindings = computed(() => {
  const { customLayout: _layout, selectedIds: _ids, ...rest } = props
  const bindings: Record<string, unknown> = { ...attrs, ...rest }
  for (const key of Object.keys(bindings)) {
    if (bindings[key] === undefined)
      delete bindings[key]
  }
  if (props.selectedKeys === undefined && props.selectedIds !== undefined)
    bindings.selectedKeys = props.selectedIds
  return bindings
})

function isGroupHeader(node: VNode) {
  const type = node.type as { name?: string, __name?: string } | string
  const name = typeof type === 'object' ? type.name ?? type.__name : undefined
  return Boolean(name && name.includes('GroupHeader'))
}
const children = computed(() => ui5SlotChildren(slots.default?.()))
const grouped = computed(() => children.value.some(isGroupHeader))
const layoutRendering = computed(() => props.customLayout ? cssGridLayoutRendering(props.customLayout, { gridWidth: gridWidth.value, parentWidth: parentWidth.value, windowWidth: windowWidth.value }) : null)
/** GridListRenderer#renderGridAttributes. */
const itemsContainerClass = computed(() => [...(layoutRendering.value?.classes ?? ['sapFGridListDefault']), ...(grouped.value ? ['sapFGridListGroup'] : [])])
const itemsContainerStyle = computed(() => layoutRendering.value?.style)

/**
 * GridLayoutBase#setItemStyles: the item class of the layout and the item's GridItemLayoutData. The item VNodes go to
 * the ListBase itemControls slot directly, so that ListBase registers, positions and selects them.
 */
function itemNodes(): VNode[] {
  return children.value.map((child) => {
    const childProps = child.props ?? {}
    const layoutData = (childProps.layoutData ?? childProps['layout-data']) as Ui5GridListItemLayoutData | undefined
    const itemClass = layoutRendering.value?.itemClass
    if (!layoutData && !itemClass)
      return child
    const style = Object.fromEntries(cssGridItemStyle(layoutData))
    return cloneVNode(child, { 'layoutData': undefined, 'layout-data': undefined, 'class': itemClass, 'style': Object.keys(style).length ? style : undefined })
  })
}

function onSelectedKeys(keys: string[]) {
  emit('update:selectedKeys', keys)
  emit('update:selectedIds', keys)
}

// GridItemNavigation: the remembered matrix position (reset on tap) and the arrow / page keys.
let currentPosition: { row: number, column: number } | null = null
function navigationItems() {
  const ul = list.value?.getItemsContainerDomRef?.() ?? root.value?.querySelector<HTMLElement>(':scope > .sapMListUl.sapMListItems')
  return Array.from(ul?.querySelectorAll<HTMLElement>(':scope > li.sapMLIB:not(.sapMListNoData):not(.sapUiHiddenPlaceholder)') ?? [])
}
function onGridKeydown(event: KeyboardEvent) {
  const directions: Record<string, [Ui5GridListNavigationDirection, number]> = { ArrowDown: ['Down', 1], ArrowUp: ['Up', 1], ArrowRight: ['Right', 1], ArrowLeft: ['Left', 1], PageDown: ['Down', 10], PageUp: ['Up', 10] }
  const entry = directions[event.key]
  if (!entry || event.altKey || event.ctrlKey || event.metaKey)
    return
  const items = navigationItems()
  const current = event.target as HTMLElement
  if (!items.includes(current))
    return
  event.preventDefault()
  event.stopPropagation()
  const matrix = ui5GridNavigationMatrix(items)
  let start: { row: number, column: number } | null = null
  matrix.some((cells, row) => {
    const column = cells.indexOf(current)
    if (column >= 0)
      start = { row, column }
    return column >= 0
  })
  if (!start)
    return
  currentPosition ??= { ...(start as { row: number, column: number }) }
  const [direction, skip] = entry
  const target = ui5GridNavigationTarget(matrix, current, start, currentPosition, direction, skip)
  if (!target) {
    // GridList#onItemNavigationBorderReached: no Down border while more growing items can be loaded.
    const growing = list.value?.getGrowingInfo?.()
    if (direction === 'Down' && growing && growing.actual !== growing.total)
      return
    emit('borderReached', { event, direction, row: (start as { row: number }).row, column: (start as { column: number }).column })
    return
  }
  currentPosition = { row: target.row, column: target.column }
  target.item.focus()
}
function onGridPointerDown() {
  currentPosition = null
}

defineExpose(new Proxy({} as Ui5ListBasePublicApi, {
  get(_target, property) {
    if (property === 'getCustomLayout')
      return () => props.customLayout
    if (property === 'focusItemByDirection') {
      return (direction: Ui5GridListNavigationDirection, row: number, column: number) => {
        const matrix = ui5GridNavigationMatrix(navigationItems())
        const cells = direction === 'Down' || direction === 'Up' ? matrix.map(cellsOfRow => cellsOfRow[column] ?? null) : matrix[row] ?? []
        const ordered = direction === 'Up' || direction === 'Left' ? [...cells].reverse() : cells
        const item = ordered.find(Boolean)
        currentPosition = null
        item?.focus()
      }
    }
    const value = (list.value as unknown as Record<PropertyKey, unknown> | null)?.[property]
    return typeof value === 'function' ? value.bind(list.value) : value
  },
}))
</script>

<template>
  <Ui5ListBase
    ref="list" v-bind="listBindings" class="sapFGridList" :items-container-class="itemsContainerClass" :items-container-style="itemsContainerStyle" no-data-aria-role="listitem"
    @update:selected-keys="onSelectedKeys" @keydown.capture="onGridKeydown" @pointerdown.capture="onGridPointerDown"
  >
    <template v-if="$slots.default" #itemControls>
      <component :is="node" v-for="(node, index) in itemNodes()" :key="node.key ?? index" />
    </template>
    <template v-if="$slots.header" #header="slotProps">
      <slot name="header" v-bind="slotProps" />
    </template>
    <template v-if="$slots.headerToolbar" #headerToolbar="slotProps">
      <slot name="headerToolbar" v-bind="slotProps" />
    </template>
    <template v-if="$slots.infoToolbar" #infoToolbar="slotProps">
      <slot name="infoToolbar" v-bind="slotProps" />
    </template>
    <template v-if="$slots.swipeContent" #swipeContent="slotProps">
      <slot name="swipeContent" v-bind="slotProps" />
    </template>
    <template v-if="$slots.noData" #noData="slotProps">
      <slot name="noData" v-bind="slotProps" />
    </template>
    <template v-if="$slots.footer" #footer="slotProps">
      <slot name="footer" v-bind="slotProps" />
    </template>
  </Ui5ListBase>
</template>
