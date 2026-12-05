<script setup lang="ts">
import type { Ui5DialogEvent } from './ui5Dialog'
import type { Ui5ViewSettingsCustomTab, Ui5ViewSettingsDialogConfirmParameters, Ui5ViewSettingsDialogEvent, Ui5ViewSettingsDialogProps, Ui5ViewSettingsDialogPublicApi, Ui5ViewSettingsItem } from './ui5ViewSettingsDialog'
import { computed, defineComponent, Fragment, getCurrentInstance, h, nextTick, ref, shallowRef, useId, watch } from 'vue'
import { announce } from './internal/invisibleMessage'
import Ui5InvisibleMessage from './internal/Ui5InvisibleMessage.vue'
import Ui5Bar from './Ui5Bar.vue'
import Ui5Button from './Ui5Button.vue'
import Ui5CheckBox from './Ui5CheckBox.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { isUi5PhoneDevice } from './ui5Device'
import Ui5Dialog from './Ui5Dialog.vue'
import Ui5GroupHeaderListItem from './Ui5GroupHeaderListItem.vue'
import Ui5List from './Ui5List.vue'
import Ui5NavContainer from './Ui5NavContainer.vue'
import Ui5Page from './Ui5Page.vue'
import Ui5SearchField from './Ui5SearchField.vue'
import Ui5SegmentedButton from './Ui5SegmentedButton.vue'
import Ui5StandardListItem from './Ui5StandardListItem.vue'
import Ui5Title from './Ui5Title.vue'
import Ui5ToggleButton from './Ui5ToggleButton.vue'
import Ui5Toolbar from './Ui5Toolbar.vue'
import { getUi5ViewSettingsDialogMessage } from './ui5ViewSettingsDialogMessages'
import { ui5ViewSettingsDialogMetadata } from './ui5ViewSettingsDialogMetadata'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5ViewSettingsDialogProps>(), {
  open: false,
  title: null,
  sortDescending: false,
  groupDescending: false,
  filterSearchOperator: 'StartsWith',
  titleAlignment: 'Auto',
  sortItems: () => [],
  groupItems: () => [],
  filterItems: () => [],
  presetFilterItems: () => [],
  customTabs: () => [],
  selectedSortKey: null,
  selectedGroupKey: null,
  selectedPresetFilterKey: null,
  selectedFilterKeys: () => ({}),
})
const emit = defineEmits<{
  'update:open': [value: boolean]
  'update:title': [value: string | null]
  'update:sortDescending': [value: boolean]
  'update:groupDescending': [value: boolean]
  'update:selectedSortKey': [value: string | null]
  'update:selectedGroupKey': [value: string | null]
  'update:selectedPresetFilterKey': [value: string | null]
  'update:selectedFilterKeys': [value: Record<string, Record<string, boolean>>]
  'update:customTabs': [value: Ui5ViewSettingsCustomTab[]]
  'confirm': [event: Ui5ViewSettingsDialogEvent<Ui5ViewSettingsDialogConfirmParameters>]
  'cancel': [event: Ui5ViewSettingsDialogEvent<Record<string, never>>]
  'reset': [event: Ui5ViewSettingsDialogEvent<Record<string, never>>]
  'resetFilters': [event: Ui5ViewSettingsDialogEvent<Record<string, never>>]
  'filterDetailPageOpened': [event: Ui5ViewSettingsDialogEvent<{ parentFilterItem: Ui5ViewSettingsItem }>]
  'beforeOpen': [event: Ui5DialogEvent]
  'afterOpen': [event: Ui5DialogEvent]
  'beforeClose': [event: Ui5DialogEvent]
  'afterClose': [event: Ui5DialogEvent]
}>()

const generatedId = useId()
const controlId = computed(() => props.id || `ui5-view-settings-dialog-${generatedId}`)
const dialogId = computed(() => `${controlId.value}-dialog`)
const page1Id = computed(() => `${controlId.value}-page1`)
const page2Id = computed(() => `${controlId.value}-page2`)
const titleId = computed(() => `${controlId.value}-title`)
const detailTitleId = computed(() => `${controlId.value}-detailtitle`)
const navPages = computed(() => [{ id: page1Id.value }, { id: page2Id.value }])
const navContainer = ref<InstanceType<typeof Ui5NavContainer> | null>(null)
const isPhone = typeof navigator !== 'undefined' && isUi5PhoneDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints > 0)
const msg = getUi5ViewSettingsDialogMessage
const showSelectedOnly = ref(false)
const dialogContentHeight = '434px'
const openState = ref(props.open)
const activePage = ref('sort')
const filterDetailKey = ref<string | null>(null)
const customTabsOverride = shallowRef<Ui5ViewSettingsCustomTab[] | null>(null)
const customTabs = computed(() => customTabsOverride.value ?? props.customTabs)
const sortKey = ref(props.selectedSortKey ?? props.sortItems.find(item => item.selected)?.key ?? null)
const groupKey = ref(props.selectedGroupKey ?? props.groupItems.find(item => item.selected)?.key ?? null)
const presetFilterKey = ref(props.selectedPresetFilterKey)
const filterKeys = ref(copyFilterKeys(props.selectedFilterKeys))
const sortDescending = ref(props.sortDescending)
const groupDescending = ref(props.groupDescending)
const searchText = ref('')
let openingState = captureState()
const activePages = computed(() => [
  // ViewSettingsDialog#_initDialogContent and _fetchValidPagesIds: sort, filter and group buttons, then the custom tabs.
  ...(props.sortItems.length ? [{ id: 'sort' as const, text: msg('VIEWSETTINGS_TITLE_SORT') }] : []),
  ...(props.filterItems.length || props.presetFilterItems.length ? [{ id: 'filter' as const, text: msg('VIEWSETTINGS_TITLE_FILTER') }] : []),
  ...(props.groupItems.length ? [{ id: 'group' as const, text: msg('VIEWSETTINGS_TITLE_GROUP') }] : []),
  ...customTabs.value.filter(hasCustomTabContent).map(item => ({ id: `custom:${item.key}`, text: item.title || item.text })),
])
const filterDetailItem = computed(() => props.filterItems.find(item => item.key === filterDetailKey.value) ?? null)
// ViewSettingsDialog#_switchToPage: the custom title, the generic title with tabs, otherwise the page title.
const currentTitle = computed(() => props.title || (activePages.value.length > 1 ? msg('VIEWSETTINGS_TITLE') : activePages.value.find(page => page.id === activePage.value)?.text) || msg('VIEWSETTINGS_TITLE'))
const activeCustomTab = computed(() => customTabs.value.find(item => `custom:${item.key}` === activePage.value) ?? null)
const segmentItems = computed(() => activePages.value.map(page => ({
  id: `${controlId.value}-${page.id === 'sort' ? 'sortbutton' : page.id === 'filter' ? 'filterbutton' : page.id === 'group' ? 'groupbutton' : `customtab-${page.id.slice('custom:'.length)}`}`,
  key: page.id,
  icon: page.id === 'sort' ? 'sap-icon://sort' : page.id === 'filter' ? 'sap-icon://filter' : page.id === 'group' ? 'sap-icon://group-2' : customTabs.value.find(item => `custom:${item.key}` === page.id)?.icon ?? undefined,
  tooltip: page.text,
})))
const visibleFilterDetailValues = computed(() => (filterDetailItem.value?.values ?? []).filter(item => matchesSearch(item.text, searchText.value, item)))
const shownFilterDetailValues = computed(() => showSelectedOnly.value ? visibleFilterDetailValues.value.filter(item => filterKeys.value[filterDetailKey.value ?? '']?.[item.key]) : visibleFilterDetailValues.value)
// List selectionChange handlers: the selected list item id maps back to the ViewSettingsItem key.
function onListKeys(keys: string[], items: Ui5ViewSettingsItem[], prefix: string, select: (key: string) => void) {
  const item = items.find(entry => `${controlId.value}-${prefix}-${entry.key}-list-item` === keys[0])
  if (item)
    select(item.key)
}
function onFilterDetailKeys(keys: string[]) {
  const item = filterDetailItem.value
  if (!item)
    return
  const selected = new Set(keys)
  for (const child of shownFilterDetailValues.value) {
    const isSelected = selected.has(`${controlId.value}-filterdetail-${child.key}`)
    if (Boolean(filterKeys.value[item.key]?.[child.key]) !== isSelected)
      toggleFilter(item.key, child.key, isSelected)
  }
}
// ViewSettingsDialog#_updateFilterCounters
function isCustomItem(item: Ui5ViewSettingsItem) {
  return item.customControl !== undefined && item.customControl !== null
}
function customControlNodes(item: Ui5ViewSettingsItem) {
  return Array.isArray(item.customControl) ? item.customControl : [item.customControl]
}
// ViewSettingsDialog#_updateFilterCounters: a ViewSettingsCustomItem reports its own filterCount.
function filterCount(item: Ui5ViewSettingsItem) {
  if (isCustomItem(item))
    return item.filterCount ?? 0
  return Object.values(filterKeys.value[item.key] ?? {}).filter(Boolean).length
}
const allFilterDetailValuesSelected = computed(() => Boolean(filterDetailItem.value?.values?.length) && (filterDetailItem.value?.values ?? []).every(item => filterKeys.value[filterDetailItem.value!.key]?.[item.key]))
const selectedSortItem = computed(() => props.sortItems.find(item => item.key === sortKey.value) ?? null)
const selectedGroupItem = computed(() => props.groupItems.find(item => item.key === groupKey.value) ?? null)
const selectedPresetFilterItem = computed(() => props.presetFilterItems.find(item => item.key === presetFilterKey.value) ?? null)
const presetFilterListId = computed(() => `${controlId.value}-preset-filter-none`)
const hasChanges = computed(() => customTabs.value.length > 0
  || sortKey.value !== openingState.sortKey
  || sortDescending.value !== openingState.sortDescending
  || groupKey.value !== openingState.groupKey
  || groupDescending.value !== openingState.groupDescending
  || presetFilterKey.value !== openingState.presetFilterKey
  || JSON.stringify(filterKeys.value) !== JSON.stringify(openingState.filterKeys))
watch(() => props.open, (value) => {
  if (value)
    beginOpen()
  else
    openState.value = false
})
watch(() => props.selectedSortKey, value => sortKey.value = value ?? null)
watch(() => props.selectedGroupKey, value => groupKey.value = value ?? null)
watch(() => props.selectedPresetFilterKey, value => presetFilterKey.value = value ?? null)
watch(() => props.selectedFilterKeys, value => filterKeys.value = copyFilterKeys(value))
watch(() => props.sortDescending, value => sortDescending.value = value)
watch(() => props.groupDescending, value => groupDescending.value = value)
watch(() => props.customTabs, () => customTabsOverride.value = null)
let api!: Ui5ViewSettingsDialogPublicApi
const VNodeRenderer = defineComponent({
  name: 'Ui5ViewSettingsDialogVNodeRenderer',
  props: { node: { type: null, required: true } },
  setup: vnodeProps => () => h(Fragment, null, [vnodeProps.node]),
})

function getCustomTabContent(tab: NonNullable<typeof activeCustomTab.value>) {
  return Array.isArray(tab.content) ? tab.content : tab.content ? [tab.content] : []
}
function hasCustomTabContent(tab: Ui5ViewSettingsCustomTab) {
  return getCustomTabContent(tab).some(node => node !== null && node !== undefined && node !== false && node !== '')
}
function copyFilterKeys(value: Record<string, Record<string, boolean>>) {
  return Object.fromEntries(Object.entries(value).map(([parent, children]) => [parent, { ...children }]))
}
function captureState() {
  return {
    sortKey: sortKey.value,
    groupKey: groupKey.value,
    presetFilterKey: presetFilterKey.value,
    filterKeys: copyFilterKeys(filterKeys.value),
    sortDescending: sortDescending.value,
    groupDescending: groupDescending.value,
  }
}
function makeEvent<T extends Record<string, unknown>>(type: Ui5ViewSettingsDialogEvent['type'], parameters: T): Ui5ViewSettingsDialogEvent<T> {
  const frozen = Object.freeze({ ...parameters })
  return { type, target: api, parameters: frozen, getId: () => type, getSource: () => api, getParameter: name => frozen[name], getParameters: () => frozen }
}
// ViewSettingsDialog#setFilterSearchCallback: a custom predicate replaces filterSearchOperator.
type FilterSearchCallback = (query: string, text: string, item?: Ui5ViewSettingsItem) => boolean
let filterSearchCallback: FilterSearchCallback | null = null
const filterSearchRevision = ref(0)
function matchesSearch(text: string, query: string, item?: Ui5ViewSettingsItem) {
  void filterSearchRevision.value
  if (filterSearchCallback && query.trim())
    return Boolean(filterSearchCallback(query, text, item))
  const normalizedText = text.toLocaleLowerCase()
  const normalizedQuery = query.trim().toLocaleLowerCase()
  if (!normalizedQuery)
    return true
  if (props.filterSearchOperator === 'Equals')
    return normalizedText === normalizedQuery
  if (props.filterSearchOperator === 'Contains')
    return normalizedText.includes(normalizedQuery)
  if (props.filterSearchOperator === 'AnyWordStartsWith')
    return normalizedText.split(/\s+/).some(word => word.startsWith(normalizedQuery))
  return normalizedText.startsWith(normalizedQuery)
}
function beginOpen(pageId?: string) {
  openingState = captureState()
  searchText.value = ''
  filterDetailKey.value = null
  activePage.value = pageId && activePages.value.some(page => page.id === pageId) ? pageId : activePages.value[0]?.id ?? 'sort'
  openState.value = true
  emit('update:open', true)
  nextTick(() => document.getElementById(dialogId.value)?.querySelector<HTMLElement>('.sapMLIBSelected, .sapMLIB')?.focus())
  return api
}
function open(pageId?: string) {
  return beginOpen(pageId)
}
function close() {
  openState.value = false
  emit('update:open', false)
  return api
}
function selectSort(key: string) {
  sortKey.value = key
  emit('update:selectedSortKey', key)
}
function selectGroup(key: string | null) {
  groupKey.value = key
  emit('update:selectedGroupKey', key)
}
function selectPresetFilter(key: string | null) {
  presetFilterKey.value = key
  if (key)
    filterKeys.value = {}
  emit('update:selectedPresetFilterKey', key)
  emit('update:selectedFilterKeys', copyFilterKeys(filterKeys.value))
}
function toggleAllFilterDetailValues(selected: boolean) {
  const item = filterDetailItem.value
  if (!item)
    return
  for (const child of item.values ?? [])
    toggleFilter(item.key, child.key, selected)
}
function toggleFilter(parent: string, child: string, selected: boolean) {
  const next = copyFilterKeys(filterKeys.value)
  next[parent] ??= {}
  const parentItem = props.filterItems.find(item => item.key === parent)
  if (selected && parentItem?.multiSelect === false)
    next[parent] = {}
  next[parent]![child] = selected
  if (!selected)
    filterKeys.value = Object.fromEntries(Object.entries(next).filter(([, values]) => Object.values(values).some(Boolean)))
  else
    filterKeys.value = next
  if (selected)
    presetFilterKey.value = null
  emit('update:selectedPresetFilterKey', presetFilterKey.value)
  emit('update:selectedFilterKeys', copyFilterKeys(filterKeys.value))
}
function openFilterDetail(item: Ui5ViewSettingsItem) {
  filterDetailKey.value = item.key
  // ViewSettingsDialog#_switchToPage(3): a custom item clears the preset filter before showing its control.
  if (isCustomItem(item) && presetFilterKey.value !== null) {
    presetFilterKey.value = null
    emit('update:selectedPresetFilterKey', null)
  }
  searchText.value = ''
  showSelectedOnly.value = false
  void nextTick(() => navContainer.value?.to(page2Id.value))
  emit('filterDetailPageOpened', makeEvent('filterDetailPageOpened', { parentFilterItem: item }))
}
function closeFilterDetail() {
  filterDetailKey.value = null
  navContainer.value?.back()
}
function setSortDescending(value: boolean) {
  sortDescending.value = value
  emit('update:sortDescending', value)
}
function setGroupDescending(value: boolean) {
  groupDescending.value = value
  emit('update:groupDescending', value)
}
/** _getFilterSearchField liveChange: announce the number of found items. */
function announceSearchResults() {
  void nextTick(() => {
    const count = shownFilterDetailValues.value.length
    announce(count === 1 ? msg('VIEWSETTINGS_FOUND_ONE_RESULT') : count > 1 ? msg('VIEWSETTINGS_FOUND_MANY_RESULTS', count) : msg('VIEWSETTINGS_NO_RESULTS'), 'Polite')
  })
}
function reset() {
  filterDetailKey.value = null
  sortKey.value = props.sortItems.find(item => item.selected)?.key ?? props.sortItems[0]?.key ?? null
  groupKey.value = props.groupItems.find(item => item.selected)?.key ?? null
  presetFilterKey.value = null
  filterKeys.value = {}
  sortDescending.value = false
  groupDescending.value = false
  emit('update:selectedSortKey', sortKey.value)
  emit('update:selectedGroupKey', groupKey.value)
  emit('update:selectedPresetFilterKey', null)
  emit('update:selectedFilterKeys', {})
  emit('update:sortDescending', false)
  emit('update:groupDescending', false)
  emit('resetFilters', makeEvent('resetFilters', {}))
  emit('reset', makeEvent('reset', {}))
  // ViewSettingsDialog#_resetFilters: announce that the settings were reset
  announce(msg('VIEWSETTINGS_RESET_BUTTON_ACTION'), 'Assertive')
  return api
}
function confirm() {
  const compoundKeys = copyFilterKeys(filterKeys.value)
  const flatKeys = Object.fromEntries(Object.entries(compoundKeys).flatMap(([parent, children]) => Object.entries(children).map(([child, selected]) => [`${parent}/${child}`, selected])))
  const selectedFilters = props.filterItems.filter(item => isCustomItem(item)
    ? Boolean(item.selected)
    : item.values?.length
      ? item.values.some(child => compoundKeys[item.key]?.[child.key])
      : Object.values(compoundKeys[item.key] ?? {}).some(Boolean))
  const filterString = [selectedPresetFilterItem.value?.text, ...selectedFilters.map(item => item.text)].filter(Boolean).join(', ')
  const parameters: Ui5ViewSettingsDialogConfirmParameters = {
    sortItem: selectedSortItem.value,
    sortDescending: sortDescending.value,
    groupItem: selectedGroupItem.value,
    groupDescending: groupDescending.value,
    presetFilterItem: selectedPresetFilterItem.value,
    filterItems: selectedFilters,
    filterKeys: flatKeys,
    filterCompoundKeys: compoundKeys,
    filterString: filterString ? `Filtered by: ${filterString}` : '',
  }
  close()
  nextTick(() => emit('confirm', makeEvent('confirm', parameters)))
  return api
}
function cancel() {
  filterDetailKey.value = null
  sortKey.value = openingState.sortKey
  groupKey.value = openingState.groupKey
  presetFilterKey.value = openingState.presetFilterKey
  filterKeys.value = copyFilterKeys(openingState.filterKeys)
  sortDescending.value = openingState.sortDescending
  groupDescending.value = openingState.groupDescending
  close()
  nextTick(() => emit('cancel', makeEvent('cancel', {})))
}
function getItem(key: string | null, items: Ui5ViewSettingsItem[]) {
  return items.find(item => item.key === key) ?? null
}
function setSelectedSortItem(value: Ui5ViewSettingsItem | string | null) {
  selectSort(typeof value === 'string' ? value : value?.key ?? '')
  return api
}
function setSelectedGroupItem(value: Ui5ViewSettingsItem | string | null) {
  selectGroup(typeof value === 'string' ? value : value?.key ?? null)
  return api
}
function setFilterSearchCallback(callback: FilterSearchCallback | null) {
  filterSearchCallback = typeof callback === 'function' ? callback : null
  filterSearchRevision.value++
  return api
}
/**
 * ViewSettingsDialog#setSelectedFilterKeys: `{ itemKey: selected }` for filter values or custom filter
 * items. A non-empty map clears the preset filter; single-select filters deselect their siblings.
 */
function setSelectedFilterKeys(keys: Record<string, boolean>) {
  const entries = Object.entries(keys ?? {})
  if (!entries.length)
    return api
  const next = copyFilterKeys(filterKeys.value)
  for (const [key, selected] of entries) {
    const parent = props.filterItems.find(item => item.values?.some(value => value.key === key))
    const custom = parent ? undefined : props.filterItems.find(item => !item.values?.length && item.key === key)
    if (!parent && !custom) {
      console.warn(`Cannot set state for key "${key}" because there is no filter with these keys`)
      continue
    }
    const parentKey = (parent ?? custom)!.key
    if (parent?.multiSelect === false && selected)
      next[parentKey] = {}
    next[parentKey] = { ...next[parentKey], [key]: Boolean(selected) }
  }
  filterKeys.value = Object.fromEntries(Object.entries(next).filter(([, values]) => Object.values(values).some(Boolean)))
  presetFilterKey.value = null
  emit('update:selectedPresetFilterKey', null)
  emit('update:selectedFilterKeys', copyFilterKeys(filterKeys.value))
  return api
}
function setSelectedPresetFilterItem(value: Ui5ViewSettingsItem | string | null) {
  selectPresetFilter(typeof value === 'string' ? value : value?.key ?? null)
  return api
}
function setSelectedFilterCompoundKeys(value: Record<string, Record<string, boolean>>) {
  filterKeys.value = copyFilterKeys(value)
  emit('update:selectedFilterKeys', copyFilterKeys(value))
  return api
}
function setCustomTabs(value: Ui5ViewSettingsCustomTab[]) {
  customTabsOverride.value = [...value]
  emit('update:customTabs', [...customTabsOverride.value])
  if (activePage.value.startsWith('custom:') && !customTabs.value.some(item => `custom:${item.key}` === activePage.value))
    activePage.value = activePages.value[0]?.id ?? 'sort'
  return api
}
function updateCustomTabs(update: (tabs: Ui5ViewSettingsCustomTab[]) => Ui5ViewSettingsCustomTab[]) {
  return setCustomTabs(update([...customTabs.value]))
}
api = {
  getId: () => controlId.value,
  getDomRef: () => document.getElementById(dialogId.value),
  getTitle: () => props.title,
  setTitle: (value) => {
    emit('update:title', value)
    return api
  },
  getOpen: () => openState.value,
  isOpen: () => openState.value,
  open,
  close,
  confirm,
  reset,
  getSelectedSortItem: () => getItem(sortKey.value, props.sortItems),
  setSelectedSortItem,
  getSelectedGroupItem: () => getItem(groupKey.value, props.groupItems),
  setSelectedGroupItem,
  getSelectedPresetFilterItem: () => getItem(presetFilterKey.value, props.presetFilterItems),
  setSelectedPresetFilterItem,
  setFilterSearchCallback,
  setSelectedFilterKeys,
  getSelectedFilterCompoundKeys: () => copyFilterKeys(filterKeys.value),
  setSelectedFilterCompoundKeys,
  getCustomTabs: () => [...customTabs.value],
  addCustomTab: tab => updateCustomTabs(tabs => [...tabs, tab]),
  insertCustomTab: (tab, index) => updateCustomTabs((tabs) => {
    tabs.splice(Math.max(0, Math.min(tabs.length, Math.trunc(index))), 0, tab)
    return tabs
  }),
  removeCustomTab: (tabOrIndex) => {
    const tabs = [...customTabs.value]
    const index = typeof tabOrIndex === 'number' ? tabOrIndex : tabs.indexOf(tabOrIndex)
    if (index < 0 || index >= tabs.length)
      return null
    const [removed] = tabs.splice(index, 1)
    setCustomTabs(tabs)
    return removed ?? null
  },
  removeAllCustomTabs: () => {
    const tabs = [...customTabs.value]
    setCustomTabs([])
    return tabs
  },
  destroyCustomTabs: () => setCustomTabs([]),
  indexOfCustomTab: tab => customTabs.value.indexOf(tab),
  getMetadata: () => ui5ViewSettingsDialogMetadata,
  isA: name => ui5ViewSettingsDialogMetadata.isA(name),
}
defineExpose(withUi5ControlBase(api, ui5ViewSettingsDialogMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <!-- ViewSettingsDialog#_getDialog: Dialog -dialog (sapMVSD) with a NavContainer (-page1 settings, -page2 filter details) -->
  <Ui5Dialog
    :id="dialogId"
    class="sapMVSD"
    :open="openState"
    :show-header="false"
    :stretch="isPhone"
    :vertical-scrolling="true"
    :horizontal-scrolling="false"
    :title-alignment="props.titleAlignment"
    :content-width="isPhone ? undefined : '350px'"
    :content-height="isPhone ? undefined : dialogContentHeight"
    :aria-labelled-by="[filterDetailItem ? detailTitleId : titleId]"
    @update:open="value => { if (!value && openState) cancel(); else openState = value }"
    @before-open="event => emit('beforeOpen', event)"
    @after-open="event => emit('afterOpen', event)"
    @before-close="event => emit('beforeClose', event)"
    @after-close="event => emit('afterClose', event)"
  >
    <Ui5NavContainer :id="`${controlId}-navcontainer`" ref="navContainer" :pages="navPages">
      <template #page="{ page }">
        <Ui5Page v-if="page.id === page1Id" :id="page1Id" :title="currentTitle">
          <template #customHeader>
            <Ui5Bar class="sapMVSDBar" :title-alignment="props.titleAlignment">
              <template #middle>
                <Ui5Title :id="titleId" :text="currentTitle" level="H1" class="sapMVSDTitle" />
              </template>
              <template #right>
                <Ui5Button :id="`${controlId}-resetbutton`" :text="msg('VIEWSETTINGS_RESET')" :enabled="hasChanges" @press="reset" />
              </template>
            </Ui5Bar>
          </template>
          <template v-if="activePages.length > 1" #subHeader>
            <Ui5Bar class="sapMVSDBar">
              <template #left>
                <Ui5SegmentedButton :id="`${controlId}-segmented`" class="sapMVSDSeg" :items="segmentItems" :selected-key="activePage" @update:selected-key="activePage = $event" />
              </template>
            </Ui5Bar>
          </template>
          <!-- ViewSettingsDialog#_initSortContent -->
          <template v-if="activePage === 'sort' && sortItems.length">
            <Ui5List :id="`${controlId}-sortorderlist`" mode="SingleSelectLeft" include-item-in-selection :aria-labelled-by="[titleId]" :selected-keys="[`${controlId}-sortorder-${sortDescending ? 'desc' : 'asc'}`]" @update:selected-keys="keys => keys[0] && setSortDescending(keys[0].endsWith('-desc'))">
              <template #itemControls>
                <Ui5GroupHeaderListItem :title="msg('VIEWSETTINGS_SORT_BY')" />
                <Ui5StandardListItem :id="`${controlId}-sortorder-asc`" :title="msg('VIEWSETTINGS_ASCENDING_ITEM')" />
                <Ui5StandardListItem :id="`${controlId}-sortorder-desc`" :title="msg('VIEWSETTINGS_DESCENDING_ITEM')" />
              </template>
            </Ui5List>
            <Ui5List :id="`${controlId}-sortlist`" mode="SingleSelectLeft" include-item-in-selection :aria-labelled-by="[titleId]" :selected-keys="sortKey ? [`${controlId}-sort-${sortKey}-list-item`] : []" @update:selected-keys="keys => onListKeys(keys, sortItems, 'sort', selectSort)">
              <template #itemControls>
                <Ui5GroupHeaderListItem :title="msg('VIEWSETTINGS_SORT_OBJECT')" />
                <Ui5StandardListItem v-for="item in sortItems" :id="`${controlId}-sort-${item.key}-list-item`" :key="item.key" :title="item.text" :wrapping="item.wrapping" :tooltip="item.tooltip" />
              </template>
            </Ui5List>
          </template>
          <!-- ViewSettingsDialog#_initGroupContent / _initGroupItems -->
          <template v-else-if="activePage === 'group' && groupItems.length">
            <Ui5List :id="`${controlId}-grouporderlist`" mode="SingleSelectLeft" include-item-in-selection :aria-labelled-by="[titleId]" :selected-keys="[`${controlId}-grouporder-${groupDescending ? 'desc' : 'asc'}`]" @update:selected-keys="keys => keys[0] && setGroupDescending(keys[0].endsWith('-desc'))">
              <template #itemControls>
                <Ui5GroupHeaderListItem :title="msg('VIEWSETTINGS_GROUP_BY')" />
                <Ui5StandardListItem :id="`${controlId}-grouporder-asc`" :title="msg('VIEWSETTINGS_ASCENDING_ITEM')" />
                <Ui5StandardListItem :id="`${controlId}-grouporder-desc`" :title="msg('VIEWSETTINGS_DESCENDING_ITEM')" />
              </template>
            </Ui5List>
            <Ui5List :id="`${controlId}-grouplist`" mode="SingleSelectLeft" include-item-in-selection :aria-labelled-by="[titleId]" :selected-keys="[groupKey ? `${controlId}-group-${groupKey}-list-item` : `${controlId}-group-none-list-item`]" @update:selected-keys="keys => keys[0] === `${controlId}-group-none-list-item` ? selectGroup(null) : onListKeys(keys, groupItems, 'group', selectGroup)">
              <template #itemControls>
                <Ui5GroupHeaderListItem :title="msg('VIEWSETTINGS_GROUP_OBJECT')" />
                <Ui5StandardListItem v-for="item in groupItems" :id="`${controlId}-group-${item.key}-list-item`" :key="item.key" :title="item.text" :wrapping="item.wrapping" :tooltip="item.tooltip" />
                <Ui5StandardListItem :id="`${controlId}-group-none-list-item`" :title="msg('VIEWSETTINGS_NONE_ITEM')" />
              </template>
            </Ui5List>
          </template>
          <!-- ViewSettingsDialog#_initFilterContent / _initFilterItems -->
          <template v-else-if="activePage === 'filter'">
            <Ui5List v-if="presetFilterItems.length" :id="`${controlId}-predefinedfilterlist`" mode="SingleSelectLeft" include-item-in-selection :selected-keys="[presetFilterKey ? `${controlId}-preset-filter-${presetFilterKey}` : presetFilterListId]" @update:selected-keys="keys => selectPresetFilter(presetFilterItems.find(item => `${controlId}-preset-filter-${item.key}` === keys[0])?.key ?? null)">
              <template #itemControls>
                <Ui5StandardListItem v-for="item in presetFilterItems" :id="`${controlId}-preset-filter-${item.key}`" :key="item.key" :title="item.text" type="Active" :wrapping="item.wrapping" :tooltip="item.tooltip" />
                <Ui5StandardListItem :id="presetFilterListId" :title="msg('VIEWSETTINGS_NONE_ITEM_FILTER')" />
              </template>
            </Ui5List>
            <Ui5List :id="`${controlId}-filterlist`" :aria-labelled-by="[titleId]">
              <template #itemControls>
                <Ui5GroupHeaderListItem :title="msg('VIEWSETTINGS_FILTER_BY')" />
                <Ui5StandardListItem v-for="item in filterItems" :id="`${controlId}-filter-${item.key}`" :key="item.key" :title="item.text" type="Active" :counter="filterCount(item)" :wrapping="item.wrapping" :tooltip="item.tooltip" @press="item.values?.length || isCustomItem(item) ? openFilterDetail(item) : toggleFilter(item.key, item.key, !filterKeys[item.key]?.[item.key])" />
              </template>
            </Ui5List>
          </template>
          <template v-else-if="activeCustomTab">
            <VNodeRenderer v-for="(contentNode, index) in getCustomTabContent(activeCustomTab)" :key="index" :node="contentNode" />
          </template>
        </Ui5Page>
        <!-- ViewSettingsDialog#_getPage2 / _initFilterDetailItems -->
        <Ui5Page v-else :id="page2Id" :title="msg('VIEWSETTINGS_TITLE_FILTERBY')">
          <template #customHeader>
            <Ui5Bar class="sapMVSDBar sapMVSDBarWithSearch" :title-alignment="props.titleAlignment">
              <template #left>
                <Ui5Button :id="`${controlId}-backbutton`" icon="sap-icon://nav-back" @press="closeFilterDetail" />
              </template>
              <template #middle>
                <Ui5Title :id="detailTitleId" :text="`${msg('VIEWSETTINGS_TITLE_FILTERBY')} ${filterDetailItem?.text ?? ''}`" level="H1" class="sapMVSDTitle" />
              </template>
              <template #right>
                <Ui5Button :id="`${controlId}-detailresetbutton`" :text="msg('VIEWSETTINGS_RESET')" :enabled="hasChanges" @press="reset" />
              </template>
            </Ui5Bar>
          </template>
          <template v-if="filterDetailItem && isCustomItem(filterDetailItem)">
            <VNodeRenderer v-for="(contentNode, index) in customControlNodes(filterDetailItem)" :key="index" :node="contentNode" />
          </template>
          <template v-else-if="filterDetailItem">
            <Ui5Toolbar>
              <Ui5SearchField v-model:value="searchText" class="sapMVSDFilterSearchField sapMTBShrinkItem" :aria-label="msg('VIEWSETTINGS_SEARCHFIELD_ARIA', filterDetailItem!.text)" @live-change="announceSearchResults" />
              <Ui5ToggleButton :id="`${controlId}-showselectedonly`" icon="sap-icon://multi-select" :tooltip="msg('SHOW_SELECTED_ONLY')" :pressed="showSelectedOnly" @update:pressed="showSelectedOnly = $event" />
            </Ui5Toolbar>
            <Ui5List :id="`${controlId}-filterdetaillist`" :mode="filterDetailItem!.multiSelect === false ? 'SingleSelectLeft' : 'MultiSelect'" include-item-in-selection :aria-labelled-by="[detailTitleId]" :selected-keys="shownFilterDetailValues.filter(child => filterKeys[filterDetailItem!.key]?.[child.key]).map(child => `${controlId}-filterdetail-${child.key}`)" @update:selected-keys="onFilterDetailKeys">
              <template v-if="filterDetailItem!.multiSelect !== false" #headerToolbar>
                <Ui5Toolbar class="sapMVSDFilterHeaderToolbar">
                  <Ui5CheckBox :id="`${controlId}-selectall`" class="sapMVSDFilterSelectAll" :text="msg('COLUMNSPANEL_SELECT_ALL')" :selected="allFilterDetailValuesSelected" :enabled="Boolean(filterDetailItem!.values?.length)" @update:selected="toggleAllFilterDetailValues" />
                </Ui5Toolbar>
              </template>
              <template #itemControls>
                <Ui5StandardListItem v-for="child in shownFilterDetailValues" :id="`${controlId}-filterdetail-${child.key}`" :key="child.key" :title="child.text" :wrapping="child.wrapping" :tooltip="child.tooltip" />
              </template>
            </Ui5List>
          </template>
        </Ui5Page>
      </template>
    </Ui5NavContainer>
    <Ui5InvisibleMessage />
    <template #beginButton>
      <Ui5Button :id="`${controlId}-acceptbutton`" :text="msg('VIEWSETTINGS_ACCEPT')" type="Emphasized" @press="confirm" />
    </template>
    <template #endButton>
      <Ui5Button :id="`${controlId}-cancelbutton`" :text="msg('VIEWSETTINGS_CANCEL')" @press="cancel" />
    </template>
  </Ui5Dialog>
</template>

<style>
/* sap.m library.css ViewSettingsDialog rules, restated with .sapMVSD because the unscoped SearchField/Toolbar
   component styles (.sapMSF padding, .sapMTB.sapMTB-Transparent-CTX background) load after the theme CSS. */
.sapMVSD .sapMSF.sapMVSDFilterSearchField {
  padding: 0.25rem;
}
.sapMVSD .sapMTB.sapMVSDFilterHeaderToolbar {
  background-color: var(--sapGroup_ContentBackground);
}
</style>
