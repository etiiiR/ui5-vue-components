<script setup lang="ts">
import type { ODataControlDescriptor } from '@ui5-vue/odata/controlMetadata'
import type { ODataFilterCondition } from '@ui5-vue/odata/filterConditions'
import type { ODataModel, ODataSorter } from '@ui5-vue/odata/model'
import type { Ui5ColumnMenuGroupEvent, Ui5ColumnMenuQuickSortItem, Ui5ColumnMenuSortEvent } from './ui5ColumnMenu'
import type { Ui5P13nPanelItem } from './ui5P13nPanels'
import type { Ui5ResponsivePopoverPublicApi } from './ui5ResponsivePopover'
import type { Ui5ViewSettingsDialogConfirmParameters, Ui5ViewSettingsDialogEvent } from './ui5ViewSettingsDialog'
import type { ODataTableColumnPreference, useODataTableSettings } from './useODataTableSettings'
import { formatUi5Message } from '@ui5-vue/core/ui5Messages'
import { simpleFilterCondition } from '@ui5-vue/odata/filterConditions'
import { computed, nextTick, ref, shallowRef, useId } from 'vue'
import Ui5FilterConditionsDialog from './internal/Ui5FilterConditionsDialog.vue'
import Ui5Button from './Ui5Button.vue'
import Ui5ColumnMenu from './Ui5ColumnMenu.vue'
import Ui5Input from './Ui5Input.vue'
import Ui5InputListItem from './Ui5InputListItem.vue'
import Ui5List from './Ui5List.vue'
import Ui5MacroFilterBar from './Ui5MacroFilterBar.vue'
import { useUi5MetadataTableSettingsMessages } from './ui5MetadataTableSettingsMessages'
import Ui5P13nGroupPanel from './Ui5P13nGroupPanel.vue'
import Ui5P13nPopup from './Ui5P13nPopup.vue'
import Ui5P13nSelectionPanel from './Ui5P13nSelectionPanel.vue'
import Ui5P13nSortPanel from './Ui5P13nSortPanel.vue'
import Ui5ResponsivePopover from './Ui5ResponsivePopover.vue'
import Ui5SegmentedButton from './Ui5SegmentedButton.vue'
import Ui5Select from './Ui5Select.vue'
import Ui5Toolbar from './Ui5Toolbar.vue'
import Ui5ToolbarSpacer from './Ui5ToolbarSpacer.vue'
import Ui5ViewSettingsDialog from './Ui5ViewSettingsDialog.vue'

const props = withDefaults(defineProps<{
  settings: ReturnType<typeof useODataTableSettings>
  filterFields?: readonly ODataControlDescriptor[]
  model?: ODataModel
  /** Column menu "Group By" (the responsive table groups its rows). */
  groupable?: boolean
  columnsOnly?: boolean
  /** Column menu "Resize Column Width (Pixel)". */
  resizable?: boolean
  /** Column menu "Filter By": only when the table filters itself, not when a filter bar owns the filters (as in SAP Fiori elements). */
  columnFilter?: boolean
}>(), { filterFields: undefined, model: undefined, groupable: false, resizable: true, columnFilter: true })
const messages = useUi5MetadataTableSettingsMessages()
const selectedField = shallowRef<ODataControlDescriptor>()
const columnMenu = ref<InstanceType<typeof Ui5ColumnMenu>>()
const resizeWidth = ref<number>()
const filterText = ref('')
const conditionsOpen = ref(false)
const columnConditions = computed(() => selectedField.value ? props.settings.filterConditions.value[selectedField.value.path] ?? [] : [])
const sortPopover = ref<Ui5ResponsivePopoverPublicApi>()
const sortDialogOpen = ref(false)
const sortKey = ref('')
const sortDirection = ref('Ascending')
const filterId = useId()
const viewSettingsId = `ui5-table-view-settings-${filterId}`
const columnCanFilter = computed(() => !!selectedField.value && !selectedField.value.hiddenFilter && selectedField.value.filterable !== false)
const filterPopover = ref<Ui5ResponsivePopoverPublicApi>()
const filtersOpen = ref(false)
const sortItems = computed(() => [
  { key: '', text: messages.value.none },
  ...props.settings.columns.value.filter(({ field }) => field.sortable !== false)
    .map(({ field }) => ({ key: field.key, text: field.label })),
])
const sortDirections = computed(() => [
  { key: 'Ascending', icon: 'sap-icon://sort-ascending', tooltip: messages.value.sortAscending },
  { key: 'Descending', icon: 'sap-icon://sort-descending', tooltip: messages.value.sortDescending },
])
// The properties of the opened column: its own property and, with a text arrangement, its text property (as in SAP Fiori elements).
const columnProperties = computed(() => {
  const field = selectedField.value
  if (!field)
    return []
  const known = [...props.settings.columns.value.map(column => column.field), ...(props.filterFields ?? [])]
  const text = field.textPath ? known.find(candidate => candidate.path === field.textPath) : undefined
  return text && text.key !== field.key ? [field, text] : [field]
})
const menuSortItems = computed<Ui5ColumnMenuQuickSortItem[]>(() => columnProperties.value.filter(field => field.sortable !== false)
  .map(field => ({ key: field.key, label: field.label, sortOrder: props.settings.sortOrder(field) })))
const menuGroupItems = computed(() => props.groupable
  ? columnProperties.value.filter(field => field.sortable !== false).map(field => ({ key: field.key, label: field.label, grouped: props.settings.groupPath.value === field.path }))
  : [])
const menuFilterItems = computed(() => props.columnFilter && columnCanFilter.value && selectedField.value ? [{ key: selectedField.value.key, label: selectedField.value.label }] : [])
const propertyByKey = (key: string) => columnProperties.value.find(field => field.key === key)
interface SettingsTrigger { getSource: () => { getDomRef: () => HTMLElement | null } }

function openFilters(event: SettingsTrigger) {
  const opener = event.getSource().getDomRef()
  if (opener)
    filterPopover.value?.openBy(opener)
}

async function openColumn(field: ODataControlDescriptor, opener: HTMLElement, resizable = props.resizable) {
  selectedField.value = field
  filterText.value = props.settings.filterValues.value[field.path] ?? ''
  // "Resize Column Width (Pixel)" starts at the rendered width of the column header cell
  const cell = opener.closest('th, [role="columnheader"]') ?? opener
  resizeWidth.value = resizable && props.resizable ? Math.round(cell.getBoundingClientRect().width) : undefined
  await nextTick()
  columnMenu.value?.openBy(opener)
}

// As in SAPUI5 the quick actions apply at once and the menu stays open for the next setting.
function onMenuSort(event: Ui5ColumnMenuSortEvent) {
  const { sort } = props.settings
  const field = propertyByKey(event.key)
  if (field)
    sort(field, event.sortOrder === 'None' ? undefined : event.sortOrder === 'Descending')
}

function onMenuGroup(event: Ui5ColumnMenuGroupEvent) {
  const field = propertyByKey(event.key)
  if (field)
    props.settings.group(field, event.grouped)
}

function onMenuResize(event: { width: number }) {
  if (selectedField.value)
    props.settings.setWidth(selectedField.value, event.width)
}

function applyFilter(value: string) {
  if (selectedField.value)
    props.settings.filter(selectedField.value, value)
  columnMenu.value?.close()
}

const initialConditions = computed(() => {
  const field = selectedField.value
  return columnConditions.value.length ? columnConditions.value : field && filterText.value.trim() ? [simpleFilterCondition(field, filterText.value)] : []
})

function openConditions() {
  columnMenu.value?.close()
  conditionsOpen.value = true
}

function applyColumnConditions(conditions: ODataFilterCondition[]) {
  const path = selectedField.value?.path
  if (!path)
    return
  const values = { ...props.settings.filterValues.value }
  delete values[path]
  props.settings.setFilters(values, { ...props.settings.filterConditions.value, [path]: conditions })
}

// sap.m.p13n.Popup "View Settings" (as the table settings of SAP Fiori elements): Columns, Sort and, for a responsive
// table, Group. The panels work on copies; OK applies them, Cancel and Escape drop them.
const viewSettingsOpen = ref(false)
const pendingColumnItems = ref<Ui5P13nPanelItem[]>([])
const pendingSortItems = ref<Ui5P13nPanelItem[]>([])
const pendingGroupItems = ref<Ui5P13nPanelItem[]>([])
const viewPanels = computed(() => [
  { key: 'columns', title: messages.value.columns },
  ...(props.columnsOnly ? [] : [{ key: 'sort', title: messages.value.sort }]),
  ...(props.groupable && !props.columnsOnly ? [{ key: 'group', title: messages.value.group }] : []),
])
const sortableFields = computed(() => props.settings.columns.value.map(({ field }) => field).filter(field => field.sortable !== false))

// Reset is enabled while the pending view differs from the default one (SAP disables it otherwise).
const viewDiffersFromDefault = computed(() => {
  const defaults = props.settings.defaultColumnPreferences.value
  const columns = pendingColumnItems.value
  const columnsDiffer = columns.length !== defaults.length || columns.some((item, index) => item.name !== defaults[index]?.key || (item.visible !== false) !== defaults[index]?.visible)
  return columnsDiffer || (!props.columnsOnly && (pendingSortItems.value.some(item => item.sorted) || pendingGroupItems.value.some(item => item.grouped)))
})

function columnItems(columns: readonly ODataTableColumnPreference[]): Ui5P13nPanelItem[] {
  const labels = new Map(props.settings.columns.value.map(({ field }) => [field.key, field.label]))
  return columns.map(column => ({ name: column.key, label: labels.get(column.key) ?? column.key, visible: column.visible }))
}

function sortItemsFor(sorters: readonly ODataSorter[]): Ui5P13nPanelItem[] {
  const fields = sortableFields.value
  const sorted = sorters.flatMap((sorter) => {
    const field = fields.find(candidate => candidate.path === sorter.path)
    return field ? [{ name: field.key, label: field.label, sorted: true, descending: sorter.descending ?? false }] : []
  })
  const rest = fields.filter(field => !sorted.some(item => item.name === field.key)).map(field => ({ name: field.key, label: field.label, sorted: false, descending: false }))
  return [...sorted, ...rest]
}

function groupItemsFor(path: string | undefined): Ui5P13nPanelItem[] {
  return sortableFields.value.map(field => ({ name: field.key, label: field.label, grouped: field.path === path }))
}

function openColumns() {
  pendingColumnItems.value = columnItems(props.settings.columns.value.map(({ field, visible }) => ({ key: field.key, visible })))
  pendingSortItems.value = sortItemsFor(props.settings.appliedSorters.value)
  pendingGroupItems.value = groupItemsFor(props.settings.groupPath.value)
  viewSettingsOpen.value = true
}

function resetViewSettings() {
  pendingColumnItems.value = columnItems(props.settings.defaultColumnPreferences.value)
  pendingSortItems.value = sortItemsFor([])
  pendingGroupItems.value = groupItemsFor(undefined)
}

function closeViewSettings(event: { reason: string }) {
  if (event.reason !== 'Ok')
    return
  props.settings.setPreferences(pendingColumnItems.value.map(item => ({ key: item.name, visible: item.visible !== false })))
  if (props.columnsOnly)
    return
  const { sorters } = props.settings
  const byKey = new Map(sortableFields.value.map(field => [field.key, field]))
  sorters.value = pendingSortItems.value.filter(item => item.sorted).flatMap((item) => {
    const field = byKey.get(item.name)
    return field ? [{ path: field.path, descending: !!item.descending }] : []
  })
  if (props.groupable) {
    const grouped = byKey.get(pendingGroupItems.value.find(item => item.grouped)?.name ?? '')
    const current = sortableFields.value.find(field => field.path === props.settings.groupPath.value)
    if (grouped)
      props.settings.group(grouped, true)
    else if (current)
      props.settings.group(current, false)
  }
}

function applySort() {
  const { sort, clearSort } = props.settings
  const selected = props.settings.columns.value.find(({ field }) => field.key === sortKey.value)
  if (selected)
    sort(selected.field, sortDirection.value === 'Descending')
  else
    clearSort()
  sortPopover.value?.close()
}

function openSort(event?: SettingsTrigger) {
  const sorter = props.settings.appliedSorters.value[0]
  sortKey.value = props.settings.columns.value.find(({ field }) => field.path === sorter?.path)?.field.key ?? ''
  sortDirection.value = sorter?.descending ? 'Descending' : 'Ascending'
  const opener = event?.getSource().getDomRef()
  if (opener)
    sortPopover.value?.openBy(opener)
  else
    sortDialogOpen.value = true
}

function confirmSortDialog(event: Ui5ViewSettingsDialogEvent<Ui5ViewSettingsDialogConfirmParameters>) {
  const { sortItem, sortDescending } = event.getParameters()
  sortKey.value = sortItem?.key ?? ''
  sortDirection.value = sortDescending ? 'Descending' : 'Ascending'
  applySort()
}

defineExpose({ openColumn, openFilters, openSort, openColumns })
</script>

<template>
  <Ui5ColumnMenu
    ref="columnMenu"
    :quick-sort-items="menuSortItems"
    :quick-group-items="menuGroupItems"
    :quick-filter-items="menuFilterItems"
    :resize-width="resizeWidth"
    show-table-settings-button
    @sort="onMenuSort"
    @group="onMenuGroup"
    @resize="onMenuResize"
    @table-settings-pressed="openColumns()"
  >
    <template v-if="selectedField && menuFilterItems.length" #[`filter-${selectedField.key}`]>
      <!-- QuickFilter: one field with the value help in it, applied with Enter or on leaving the field (sap.ui.mdc) -->
      <Ui5Input
        :id="filterId"
        :value="columnConditions.length ? formatUi5Message(messages.editFilterConditions, columnConditions.length) : filterText"
        :aria-label="formatUi5Message(messages.filterBy, selectedField.label)"
        :editable="!columnConditions.length"
        show-value-help
        width="100%"
        value-live-update
        @update:value="filterText = $event"
        @submit="applyFilter(filterText)"
        @change="applyFilter(filterText)"
        @value-help-request="openConditions"
      />
    </template>
  </Ui5ColumnMenu>

  <Ui5FilterConditionsDialog
    v-if="selectedField"
    v-model:open="conditionsOpen"
    :field="selectedField"
    :model="model"
    :conditions="initialConditions"
    @apply="applyColumnConditions"
  />

  <Ui5ResponsivePopover
    ref="filterPopover"
    v-model:open="filtersOpen"
    :title="messages.filter"
    placement="VerticalPreferredBottom"
    content-width="23rem"
    :horizontal-scrolling="false"
  >
    <Ui5MacroFilterBar
      v-if="filtersOpen"
      class="sapUiSmallMargin"
      :fields="filterFields ?? settings.columns.value.map(({ field }) => field)"
      :settings="settings"
      :model="model"
      :use-selected-fields="false"
      :search-text="messages.apply"
      @search="filterPopover?.close()"
    />
  </Ui5ResponsivePopover>

  <Ui5ResponsivePopover ref="sortPopover" :title="messages.sort" placement="VerticalPreferredBottom" content-width="19rem" :horizontal-scrolling="false">
    <Ui5List show-separators="Inner">
      <template #itemControls>
        <Ui5InputListItem :label="messages.sortBy">
          <Ui5Select v-model="sortKey" :items="sortItems" :aria-label="messages.sortBy" width="100%" />
        </Ui5InputListItem>
        <Ui5InputListItem :label="messages.order">
          <Ui5SegmentedButton v-model:selected-key="sortDirection" :items="sortDirections" :enabled="!!sortKey" :aria-label="messages.sortOrder" />
        </Ui5InputListItem>
      </template>
    </Ui5List>
    <template #footer>
      <Ui5Toolbar>
        <Ui5ToolbarSpacer />
        <Ui5Button :text="messages.apply" type="Emphasized" @press="applySort" />
        <Ui5Button :text="messages.cancel" type="Transparent" @press="sortPopover?.close()" />
      </Ui5Toolbar>
    </template>
  </Ui5ResponsivePopover>

  <Ui5ViewSettingsDialog v-model:open="sortDialogOpen" :sort-items="sortItems" :selected-sort-key="sortKey" :sort-descending="sortDirection === 'Descending'" @confirm="confirmSortDialog" />

  <Ui5P13nPopup
    :id="viewSettingsId"
    v-model:open="viewSettingsOpen"
    :title="messages.viewSettings"
    :aria-labelled-by="[`${viewSettingsId}-title`]"
    :panels="viewPanels"
    enable-reset
    :reset-enabled="viewDiffersFromDefault"
    @reset="resetViewSettings"
    @close="closeViewSettings"
  >
    <template #panel-columns>
      <Ui5P13nSelectionPanel v-model:items="pendingColumnItems" :field-column="messages.columns" show-header enable-count />
    </template>
    <template #panel-sort>
      <Ui5P13nSortPanel v-model:items="pendingSortItems" />
    </template>
    <template v-if="groupable" #panel-group>
      <Ui5P13nGroupPanel v-model:items="pendingGroupItems" :query-limit="1" />
    </template>
  </Ui5P13nPopup>
</template>
