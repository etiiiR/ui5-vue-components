<script setup lang="ts">
import type { Ui5SelectListEvent, Ui5SelectListItem, Ui5SelectListProps, Ui5SelectListPublicApi } from './ui5SelectList'
import { computed, getCurrentInstance, ref, useId, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { sapIconRegistry } from './ui5IconRegistry'
import { ui5SelectListMetadata } from './ui5SelectListMetadata'

/**
 * sap.m.SelectList (SAPUI5 1.153): `SelectListRenderer` markup styled by the SAP theme,
 * `ItemNavigation` focus handling and `_activateItem` selection semantics.
 */
defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5SelectListProps>(), {
  enabled: true,
  width: 'auto',
  maxWidth: '100%',
  selectedKey: '',
  selectedItemId: '',
  selectedItem: null,
  showSecondaryValues: false,
  keyboardNavigationMode: 'Delimited',
  hideDisabledItems: false,
  columnRatio: null,
  tabIndex: '',
  items: () => [],
  ariaLabelledBy: () => [],
})
const emit = defineEmits<{
  'update:selectedKey': [key: string]
  'update:selectedItemId': [id: string]
  'update:selectedItem': [item: Ui5SelectListItem | null]
  'update:items': [items: Ui5SelectListItem[]]
  'selectionChange': [event: Ui5SelectListEvent]
  'itemPress': [event: Ui5SelectListEvent]
}>()
const generatedId = useId()
const id = computed(() => props.id || `ui5-select-list-${generatedId}`)
const root = ref<HTMLElement | null>(null)
const items = ref([...props.items])
const selectedId = ref('')
const focusedIndex = ref(-1)
const activeDescendant = ref<string>()
let api!: Ui5SelectListPublicApi

const isSeparator = (item: Ui5SelectListItem) => item.type === 'Separator'
const isEnabled = (item: Ui5SelectListItem) => item.enabled !== false
const itemDomId = (item: Ui5SelectListItem) => `${id.value}-${item.id}`

/** `synchronizeSelection`: an explicit item/id wins, otherwise the first item with `selectedKey`. */
function resolveSelectedId() {
  const item = props.selectedItem
  const explicit = (typeof item === 'string' ? item : item?.id) || props.selectedItemId
  if (explicit && items.value.some(entry => entry.id === explicit))
    return explicit
  return props.selectedKey !== '' ? items.value.find(entry => entry.key === props.selectedKey)?.id ?? '' : ''
}
selectedId.value = resolveSelectedId()
watch(() => props.items, (value) => {
  items.value = [...value]
  selectedId.value = resolveSelectedId() || (items.value.some(item => item.id === selectedId.value) ? selectedId.value : '')
})
watch(() => [props.selectedKey, props.selectedItemId, props.selectedItem] as const, () => {
  selectedId.value = resolveSelectedId()
})

const selected = computed(() => items.value.find(item => item.id === selectedId.value) ?? null)
/** `hideDisabledItems` renders `getEnabledItems()` instead of `getItems()`. */
const renderedItems = computed(() => props.hideDisabledItems ? items.value.filter(isEnabled) : items.value)
/** `_getNonSeparatorItemsCount`. */
const setSize = computed(() => items.value.filter(item => isEnabled(item) && !isSeparator(item)).length)
/** `_queryEnabledItemsDomRefs`: the ItemNavigation items. */
const navigableItems = computed(() => renderedItems.value.filter(item => !isSeparator(item) && isEnabled(item) && item.visible !== false))
const navigationEnabled = computed(() => props.keyboardNavigationMode !== 'None')
/** `ItemNavigation#setSelectedIndex(indexOfItem(selectedItem))`, falling back to the first item. */
const tabbableIndex = computed(() => {
  if (focusedIndex.value >= 0 && focusedIndex.value < navigableItems.value.length)
    return focusedIndex.value
  return Math.max(0, navigableItems.value.findIndex(item => item.id === selectedId.value))
})

interface RenderedItem {
  item: Ui5SelectListItem
  group: boolean
  separator: boolean
  posinset?: number
  owns?: string
}
/** `renderItems` + `_computeGroupStates`. */
const rows = computed<RenderedItem[]>(() => {
  let position = 1
  let group: RenderedItem | null = null
  return renderedItems.value.map((item) => {
    const separator = isSeparator(item)
    const row: RenderedItem = { item, group: separator && Boolean(item.text), separator }
    if (row.group) {
      group = row
      row.owns = ''
    }
    else if (!separator && isEnabled(item)) {
      row.posinset = position++
      if (group)
        group.owns = [group.owns, itemDomId(item)].filter(Boolean).join(' ')
    }
    return row
  })
})
/** `_getColumnsPercentages`. */
const columnWidths = computed(() => {
  if (!props.columnRatio)
    return null
  const [first = 0, second = 0] = props.columnRatio.split(':').map(value => Number.parseInt(value))
  const firstColumn = Math.round(first / (first + second) * 100)
  return { first: `${firstColumn}%`, second: `${100 - firstColumn}%` }
})
function iconContent(icon: string | undefined) {
  const name = icon?.startsWith('sap-icon://') ? icon.slice('sap-icon://'.length) : ''
  return name ? sapIconRegistry[name]?.content : undefined
}
function itemClasses(row: RenderedItem) {
  const { item } = row
  if (row.group)
    return ['sapMSelectListGroupItem']
  if (row.separator)
    return ['sapMSelectListSeparatorItem', props.showSecondaryValues && 'sapMSelectListRow']
  const enabled = isEnabled(item)
  return [
    item.icon && 'sapMSelectListItemWithIcon',
    'sapMSelectListItemBase',
    props.showSecondaryValues ? 'sapMSelectListRow' : 'sapMSelectListItem',
    item.visible === false && 'sapMSelectListItemBaseInvisible',
    !enabled && 'sapMSelectListItemBaseDisabled',
    enabled && 'sapMSelectListItemBaseHoverable',
    // The first item gets the selected visual state while nothing is selected.
    (item.id === selectedId.value || (!selected.value && renderedItems.value[0] === item)) && 'sapMSelectListItemBaseSelected',
  ]
}
function itemTabIndex(row: RenderedItem) {
  if (row.separator || !isEnabled(row.item))
    return undefined
  // The renderer writes tabindex 0; ItemNavigation takes the items out of the tab chain and owns the list's tab stop.
  return navigationEnabled.value ? '-1' : '0'
}
/** ItemNavigation makes the list the tab stop (outside the tab chain while disabled). */
const listTabIndex = computed(() => {
  if (!navigationEnabled.value)
    return props.tabIndex || undefined
  return props.tabIndex || (props.enabled ? '0' : '-1')
})

function makeEvent(type: Ui5SelectListEvent['type'], item: Ui5SelectListItem | null): Ui5SelectListEvent {
  const parameters = Object.freeze(type === 'selectionChange' ? { selectedItem: item } : { item: item! })
  return { type, target: api, parameters, getId: () => type, getSource: () => api, getParameters: () => parameters }
}
/** `setSelection`. */
function setSelection(item: Ui5SelectListItem | string | null) {
  const found = typeof item === 'string' ? items.value.find(entry => entry.id === item) ?? null : item
  selectedId.value = found?.id ?? (typeof item === 'string' ? item : '')
  emit('update:selectedItemId', selectedId.value)
  emit('update:selectedItem', found)
  emit('update:selectedKey', found?.key ?? '')
  return api
}
/** `_activateItem`: itemPress for every activation, selectionChange only when the selection changes. */
function activateItem(item: Ui5SelectListItem | undefined) {
  if (!item || !isEnabled(item) || isSeparator(item))
    return
  emit('itemPress', makeEvent('itemPress', item))
  if (selectedId.value !== item.id) {
    setSelection(item)
    emit('selectionChange', makeEvent('selectionChange', item))
  }
}
function itemFromEvent(event: Event) {
  const element = event.target instanceof Element ? event.target.closest<HTMLElement>('li[data-index]') : null
  return element ? renderedItems.value[Number(element.dataset.index)] : undefined
}
/** `ontap`. */
function onClick(event: MouseEvent) {
  if (props.enabled)
    activateItem(itemFromEvent(event))
}
function focusNavigable(index: number) {
  const item = navigableItems.value[index]
  if (!item)
    return
  focusedIndex.value = index
  const element = root.value?.querySelector<HTMLElement>(`#${CSS.escape(itemDomId(item))}`)
  element?.focus()
  // `onAfterFocus` -> `_handleARIAActivedescendant`.
  activeDescendant.value = itemDomId(item)
}
/** `onsapselect` and the `ItemNavigation` keys (no cycling, page size 10, Alt/Meta arrows disabled). */
function onKeydown(event: KeyboardEvent) {
  if (!props.enabled)
    return
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    activateItem(itemFromEvent(event))
    return
  }
  if (!navigationEnabled.value || !navigableItems.value.length)
    return
  const isArrow = event.key.startsWith('Arrow')
  if (isArrow && (event.altKey || event.metaKey))
    return
  const current = Math.max(0, navigableItems.value.findIndex(item => itemDomId(item) === (document.activeElement as HTMLElement | null)?.id))
  const last = navigableItems.value.length - 1
  const rtl = document.documentElement.dir.toLowerCase() === 'rtl'
  const next = ({
    ArrowDown: current + 1,
    ArrowUp: current - 1,
    ArrowRight: rtl ? current - 1 : current + 1,
    ArrowLeft: rtl ? current + 1 : current - 1,
    Home: 0,
    End: last,
    PageDown: Math.min(last, current + 10),
    PageUp: Math.max(0, current - 10),
  } as Record<string, number | undefined>)[event.key]
  if (next === undefined)
    return
  event.preventDefault()
  if (next >= 0 && next <= last)
    focusNavigable(next)
}
function onFocusIn(event: FocusEvent) {
  // ItemNavigation forwards focus from the list to its current item.
  if (event.target === root.value && navigationEnabled.value && props.enabled) {
    focusNavigable(tabbableIndex.value)
    return
  }
  const index = navigableItems.value.findIndex(item => itemDomId(item) === (event.target as HTMLElement | null)?.id)
  if (index >= 0) {
    focusedIndex.value = index
    activeDescendant.value = itemDomId(navigableItems.value[index]!)
  }
}

function updateItems(next: Ui5SelectListItem[]) {
  items.value = next
  emit('update:items', [...next])
  return api
}
function getItemIndex(item: Ui5SelectListItem | string | number) {
  if (typeof item === 'number')
    return item
  return items.value.findIndex(entry => entry.id === (typeof item === 'string' ? item : item.id))
}
function removeItem(item: Ui5SelectListItem | string | number) {
  const index = getItemIndex(item)
  if (index < 0 || index >= items.value.length)
    return null
  const next = [...items.value]
  const removed = next.splice(index, 1)[0] ?? null
  updateItems(next)
  if (removed?.id === selectedId.value)
    setSelection(null)
  return removed
}
function removeAllItems() {
  const removed = [...items.value]
  updateItems([])
  setSelection(null)
  return removed
}
const enabledItems = (list = items.value) => list.filter(isEnabled)
const visibleItems = () => items.value.filter(item => item.visible !== false)

api = {
  getId: () => id.value,
  getDomRef: () => root.value,
  getMetadata: () => ui5SelectListMetadata,
  isA: name => ui5SelectListMetadata.isA(name),
  getItems: () => [...items.value],
  addItem: item => updateItems([...items.value, item]),
  insertItem: (item, index) => {
    const next = [...items.value]
    next.splice(Math.max(0, Math.min(next.length, index)), 0, item)
    return updateItems(next)
  },
  removeItem,
  removeAllItems,
  destroyItems: () => {
    removeAllItems()
    return api
  },
  indexOfItem: item => getItemIndex(item),
  getSelectedItem: () => selected.value,
  setSelectedItem: (item) => {
    setSelection(item)
    return api
  },
  setSelectedItemId: (itemId) => {
    setSelection(itemId || null)
    return api
  },
  setSelectedKey: (key) => {
    const found = items.value.find(item => item.key === key)
    selectedId.value = found?.id ?? ''
    emit('update:selectedKey', key)
    if (found)
      emit('update:selectedItemId', found.id)
    return api
  },
  getSelectedKey: () => selected.value?.key ?? props.selectedKey,
  getSelectedItemId: () => selectedId.value,
  setSelection,
  clearSelection: () => {
    setSelection(null)
    return api
  },
  isItemSelected: item => item.id === selectedId.value,
  getItemByKey: key => items.value.find(item => item.key === key) ?? null,
  getItemByText: text => items.value.find(item => item.text === text) ?? null,
  findItem: (property, value) => items.value.find(item => item[property] === value) ?? null,
  getItemAt: index => items.value[index] ?? null,
  getFirstItem: () => items.value[0] ?? null,
  getLastItem: () => items.value.at(-1) ?? null,
  getEnabledItems: list => enabledItems(list),
  getVisibleItems: visibleItems,
  getSelectableItems: () => enabledItems(visibleItems()).filter(item => !isSeparator(item)),
  findFirstEnabledItem: list => enabledItems(list)[0] ?? null,
  findLastEnabledItem: list => enabledItems(list).at(-1) ?? null,
  getDefaultSelectedItem: () => null,
  getForceSelection: () => false,
  isSelectionSynchronized: () => selectedId.value === resolveSelectedId(),
  synchronizeSelection: () => {
    selectedId.value = resolveSelectedId()
  },
  setNoDataText: () => undefined,
  focus: () => {
    const target = navigationEnabled.value ? navigableItems.value[tabbableIndex.value] : undefined
    const element = target ? root.value?.querySelector<HTMLElement>(`#${CSS.escape(itemDomId(target))}`) : null
    ;(element ?? root.value)?.focus()
    return api
  },
}
defineExpose(withUi5ControlBase(api, ui5SelectListMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <ul
    v-bind="$attrs"
    :id="id"
    ref="root"
    class="sapMSelectList"
    :class="{ sapMSelectListTableLayout: showSecondaryValues, sapMSelectListDisabled: !enabled }"
    :tabindex="listTabIndex"
    :aria-disabled="enabled ? undefined : 'true'"
    :style="{ width }"
    role="listbox"
    :aria-labelledby="ariaLabelledBy.join(' ') || undefined"
    :aria-activedescendant="activeDescendant"
    @click="onClick"
    @keydown="onKeydown"
    @focusin="onFocusIn"
  >
    <li
      v-for="(row, index) in rows"
      :id="itemDomId(row.item)"
      :key="row.item.id"
      :data-index="index"
      :class="itemClasses(row)"
      :dir="!showSecondaryValues && row.item.textDirection && row.item.textDirection !== 'Inherit' ? row.item.textDirection.toLowerCase() : undefined"
      :tabindex="itemTabIndex(row)"
      :title="row.item.tooltip || undefined"
      :role="row.group ? 'group' : row.separator ? 'separator' : 'option'"
      :aria-label="row.group ? row.item.text : (!row.item.text && row.item.icon ? row.item.icon.replace('sap-icon://', '') : undefined)"
      :aria-roledescription="row.group ? 'Group Header' : undefined"
      :aria-owns="row.group && row.owns ? row.owns : undefined"
      :aria-selected="row.group ? undefined : row.item.id === selectedId"
      :aria-setsize="row.group ? undefined : setSize"
      :aria-posinset="row.posinset"
      :aria-disabled="!row.separator && !isEnabled(row.item) ? 'true' : undefined"
    >
      <template v-if="!row.group && showSecondaryValues">
        <span class="sapMSelectListCell sapMSelectListFirstCell" :style="columnWidths ? { width: columnWidths.first } : undefined" disabled="disabled" :dir="row.item.textDirection && row.item.textDirection !== 'Inherit' ? row.item.textDirection.toLowerCase() : undefined">
          <span v-if="row.item.icon" :id="`${itemDomId(row.item)}-icon`" class="sapUiIcon sapMSelectListItemIcon" aria-hidden="true" style="font-family: 'SAP-icons'" :data-sap-ui-icon-content="iconContent(row.item.icon)" />{{ row.item.text }}
        </span>
        <span class="sapMSelectListCell sapMSelectListLastCell" :style="columnWidths ? { width: columnWidths.second } : undefined" disabled="disabled">{{ row.item.additionalText ?? '' }}</span>
      </template>
      <template v-else-if="row.group">
        {{ row.item.text }}
      </template>
      <template v-else>
        <span v-if="row.item.icon" :id="`${itemDomId(row.item)}-icon`" class="sapUiIcon sapMSelectListItemIcon" aria-hidden="true" style="font-family: 'SAP-icons'" :data-sap-ui-icon-content="iconContent(row.item.icon)" />{{ row.item.text }}
      </template>
    </li>
  </ul>
</template>
