<script setup lang="ts">
import type { FunctionalComponent, VNode } from 'vue'
import type { Ui5FilterBarItem } from '../ui5FilterBar'
import type { Ui5AdaptFiltersControlOptions, Ui5AdaptFiltersResult, Ui5AdaptFiltersRow, Ui5AdaptFiltersStandard } from '../ui5FilterBarAdaptFilters'
import type { Ui5FilterBarMessageKey } from '../ui5FilterBarMessages'
import { computed, h, nextTick, ref, shallowRef, watch } from 'vue'
import Ui5Bar from '../Ui5Bar.vue'
import Ui5Button from '../Ui5Button.vue'
import Ui5ComboBox from '../Ui5ComboBox.vue'
import Ui5CustomListItem from '../Ui5CustomListItem.vue'
import { isUi5Macintosh } from '../ui5Device'
import Ui5Dialog from '../Ui5Dialog.vue'
import {
  addUi5AdaptFiltersRow,
  createUi5AdaptFiltersRows,
  groupUi5AdaptFiltersRows,
  isUi5AdaptFiltersRowShown,
  matchesUi5AdaptFiltersSearch,
  moveUi5AdaptFiltersRow,
  removeUi5AdaptFiltersRow,
  resetUi5AdaptFiltersRows,
  sortUi5AdaptFiltersRows,
  ui5AdaptFiltersIdSuffix,
  ui5AdaptFiltersResult,
} from '../ui5FilterBarAdaptFilters'
import Ui5Grid from '../Ui5Grid.vue'
import Ui5GroupHeaderListItem from '../Ui5GroupHeaderListItem.vue'
import Ui5HBox from '../Ui5HBox.vue'
import { sapIconRegistry } from '../ui5IconRegistry'
import Ui5IconTabBar from '../Ui5IconTabBar.vue'
import Ui5Label from '../Ui5Label.vue'
import Ui5List from '../Ui5List.vue'
import Ui5OverflowToolbar from '../Ui5OverflowToolbar.vue'
import Ui5Page from '../Ui5Page.vue'
import Ui5SearchField from '../Ui5SearchField.vue'
import Ui5SegmentedButton from '../Ui5SegmentedButton.vue'
import Ui5Title from '../Ui5Title.vue'
import Ui5ToggleButton from '../Ui5ToggleButton.vue'
import Ui5ToolbarSpacer from '../Ui5ToolbarSpacer.vue'
import Ui5VerticalLayout from '../Ui5VerticalLayout.vue'
import { announce } from './invisibleMessage'

/**
 * The FilterBar "Adapt Filters" dialog (FilterBar#showAdaptFilterDialog): a sap.m.p13n.Popup with the sap.ui.mdc
 * AdaptFiltersPanel. The List and Group views show the filters on the filter bar (or with a value) with their controls,
 * a visibility toggle and a Remove button; Sort mode reorders them (drag or Ctrl / Cmd + arrows); "Add Filter" brings
 * the other filters. OK applies the visibility and order, Filter also searches, Reset restores the standard.
 */
const props = defineProps<{
  id: string
  items: readonly Ui5FilterBarItem[]
  filtersWithValues: ReadonlySet<string>
  standard: Ui5AdaptFiltersStandard
  showReset: boolean
  text: (key: Ui5FilterBarMessageKey, ...args: Array<string | number>) => string
  control: (name: string, options: Ui5AdaptFiltersControlOptions) => VNode | null
  /** The rendered control (the label of a row is "for" it). */
  controlInstance: (name: string) => unknown
}>()
const emit = defineEmits<{
  ok: [result: Ui5AdaptFiltersResult]
  filter: [result: Ui5AdaptFiltersResult]
  cancel: []
  reset: []
  add: [name: string]
  remove: [name: string]
  searchForFilters: [value: string]
}>()
const open = defineModel<boolean>('open', { default: false })

type View = 'list' | 'group'
const rows = shallowRef<Ui5AdaptFiltersRow[]>([])
const view = ref<View>('list')
const editable = ref(true)
const search = ref('')
const comboValue = ref('')
const comboError = ref('')
/** Remounts the "Add Filter" ComboBox after an add (AdaptFiltersPanelContent clears its selection and value). */
const comboKey = ref(0)
const changed = ref(false)
const resetConfirmOpen = ref(false)
/** Required filters without a value after the Filter button (MANDATORY_FIELD_WITH_LABEL_ERROR). */
const mandatoryErrors = shallowRef<ReadonlySet<string>>(new Set())
const mac = typeof navigator !== 'undefined' && isUi5Macintosh(navigator.userAgent, navigator.platform)
let closing: 'ok' | 'filter' | null = null

const dialogId = computed(() => `${props.id}-adapt-filters-dialog`)
const panelId = computed(() => `${props.id}-adapt-filters-panel`)
const viewId = (key: View = view.value) => `${panelId.value}-${key}View`

watch(open, (shown, wasShown) => {
  if (shown) {
    rows.value = createUi5AdaptFiltersRows(props.items, props.filtersWithValues, props.text('FILTER_BAR_BASIC_GROUP'))
    view.value = 'list'
    editable.value = true
    search.value = ''
    comboValue.value = ''
    comboError.value = ''
    changed.value = false
    mandatoryErrors.value = new Set()
    closing = null
    return
  }
  // Escape and Cancel cancel the dialog (Popup close reason other than "Ok").
  if (wasShown && !closing)
    emit('cancel')
}, { immediate: true })

const isFiltered = (name: string) => props.filtersWithValues.has(name)
const searchedRows = computed(() => sortUi5AdaptFiltersRows(rows.value).filter(row => row.visibleInDialog && matchesUi5AdaptFiltersSearch(row, search.value)))
const groups = computed(() => groupUi5AdaptFiltersRows(rows.value.filter(row => row.visibleInDialog && matchesUi5AdaptFiltersSearch(row, search.value)), props.text('adaptFiltersPanel.GROUP_DEFAULT')))
/** AdaptFiltersPanelContent#_updateAddFilterVisibility */
const addFilterVisible = computed(() => rows.value.some(row => !row.visible && !row.required && row.visibleInDialog))
/** The "Add Filter" ComboBox items (not on the filter bar, not required, without a value), by label. */
const addFilterItems = computed(() => rows.value
  .filter(row => !row.visible && !row.required && !isFiltered(row.name) && row.visibleInDialog)
  .sort((a, b) => a.label.localeCompare(b.label))
  .map(row => ({ key: row.name, text: row.label })))

function update(next: Ui5AdaptFiltersRow[]) {
  rows.value = next
  changed.value = true
}
function find(name: string) {
  return rows.value.find(row => row.name === name)
}

/** The visibility toggle (CHANGE_REASON_SHOW / HIDE). */
function toggleVisibility(name: string) {
  const row = find(name)
  if (!row)
    return
  const visible = !row.visible
  update(rows.value.map(entry => entry.name === name ? { ...entry, visible } : entry))
  announce(props.text(visible ? 'p13nDialog.ADAPT_FILTER_VISIBLE_ANNOUNCE' : 'p13nDialog.ADAPT_FILTER_INVISIBLE_ANNOUNCE', row.label), 'Assertive')
}
/** The Remove button (CHANGE_REASON_REMOVE): the FilterBar clears the value (FilterBar#_clearFieldValue). */
function removeFilter(name: string) {
  const row = find(name)
  if (!row)
    return
  announce(props.text('p13nDialog.ADAPT_FILTER_REMOVE_ANNOUNCE', row.label), 'Assertive')
  update(removeUi5AdaptFiltersRow(rows.value, name))
  emit('remove', name)
}
/** AdaptFiltersPanelContent#_selectKey */
async function addFilter(name: string) {
  const row = find(name)
  if (!row)
    return
  update(addUi5AdaptFiltersRow(rows.value, name))
  comboKey.value++
  emit('add', name)
  announce(props.text('p13nDialog.ADAPT_FILTER_ADD_ANNOUNCE', row.label), 'Assertive')
  await nextTick()
  const element = document.querySelector<HTMLElement>(`[id="${rowId(name)}"] .sapMInputBaseInner, [id="${rowId(name)}"] input`)
  element?.focus()
}
function onComboChange(event: { value?: string }) {
  const value = event.value ?? ''
  const item = addFilterItems.value.find(entry => entry.text === value || entry.key === value)
  // The change after a selection comes when the filter is already added (no longer an item).
  if (value && !item && rows.value.some(row => row.visible && (row.label === value || row.name === value))) {
    comboError.value = ''
    comboValue.value = ''
    return
  }
  if (value && !item) {
    comboError.value = props.text('adaptFiltersPanel.COMBOBOX_VALUE_NOT_EXIST', value)
    return
  }
  comboError.value = ''
  comboValue.value = ''
  if (item)
    void addFilter(item.key)
}
function onComboSelect(key: string) {
  if (!key)
    return
  comboError.value = ''
  comboValue.value = ''
  void addFilter(key)
}

/** Sort mode reordering (AdaptFiltersPanelContent#_moveListItem / #_announceReorder). */
function move(name: string, direction: 'TOP' | 'UP' | 'DOWN' | 'BOTTOM') {
  const visibleRows = searchedRows.value.filter(row => isUi5AdaptFiltersRowShown(row, isFiltered(row.name)))
  const row = visibleRows.find(entry => entry.name === name)
  if (!row || row.position === -1 || visibleRows.length <= 1)
    return
  const current = visibleRows.indexOf(row)
  let index: number
  if (direction === 'TOP')
    index = 1
  else if (direction === 'BOTTOM')
    index = visibleRows.length
  else if (direction === 'UP')
    index = current <= 0 ? 0 : current
  else
    index = current >= visibleRows.length - 1 ? 0 : current + 2
  if (!index)
    return
  update(moveUi5AdaptFiltersRow(rows.value, name, index))
  announce(props.text(`p13n.REORDER_ANNOUNCEMENT_${direction}` as Ui5FilterBarMessageKey, row.label), 'Assertive')
  void nextTick(() => document.getElementById(rowId(name))?.focus())
}
function onRowKeydown(name: string, event: KeyboardEvent) {
  if (editable.value || view.value === 'group' || !(mac ? event.metaKey : event.ctrlKey))
    return
  const direction = ({ ArrowUp: 'UP', ArrowDown: 'DOWN', Home: 'TOP', End: 'BOTTOM' } as const)[event.key as 'ArrowUp' | 'ArrowDown' | 'Home' | 'End']
  if (!direction)
    return
  event.preventDefault()
  event.stopPropagation()
  move(name, direction)
}
let dragged: string | null = null
function onDragStart(name: string, event: DragEvent) {
  dragged = name
  event.dataTransfer?.setData('text/plain', name)
}
function onDrop(name: string, event: DragEvent) {
  event.preventDefault()
  const source = dragged
  dragged = null
  if (!source || source === name)
    return
  const visibleRows = searchedRows.value.filter(row => isUi5AdaptFiltersRowShown(row, isFiltered(row.name)))
  const from = visibleRows.findIndex(row => row.name === source)
  const target = visibleRows.findIndex(row => row.name === name)
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  const after = event.clientY > rect.top + rect.height / 2
  // AdaptFiltersPanelContent#_onRearrange
  const index = target + (after ? 1 : 0) + (from < target ? 0 : 1)
  update(moveUi5AdaptFiltersRow(rows.value, source, index))
  announce(props.text('p13n.REORDER_ANNOUNCEMENT', find(source)?.label ?? ''), 'Assertive')
}

function onModeChange(key: string) {
  editable.value = key !== 'sort'
}
function onSearch(value: string) {
  search.value = value
  emit('searchForFilters', value)
}

// Footer and header actions.
function ok() {
  closing = 'ok'
  emit('ok', ui5AdaptFiltersResult(rows.value))
  open.value = false
}
/** The "Filter" button: the required filters need a value, then the FilterBar searches and the dialog closes with OK. */
function filter() {
  const missing = rows.value.filter(row => row.required && !isFiltered(row.name)).map(row => row.name)
  mandatoryErrors.value = new Set(missing)
  if (missing.length) {
    void nextTick(() => document.querySelector<HTMLElement>(`[id="${rowId(missing[0]!)}"] input`)?.focus())
    return
  }
  closing = 'filter'
  emit('filter', ui5AdaptFiltersResult(rows.value))
  open.value = false
}
function cancel() {
  open.value = false
}
function confirmReset(confirmed: boolean) {
  resetConfirmOpen.value = false
  if (!confirmed)
    return
  rows.value = resetUi5AdaptFiltersRows(rows.value, props.standard)
  view.value = 'list'
  editable.value = true
  search.value = ''
  comboValue.value = ''
  comboError.value = ''
  mandatoryErrors.value = new Set()
  changed.value = false
  emit('reset')
  announce(props.text('p13n.POPUP_ANNOUNCEMENT_RESET'), 'Assertive')
  void nextTick(() => document.getElementById(`${dialogId.value}-confirmBtn`)?.focus())
}

// Rendering of a row (AdaptFiltersPanelContent#_getItemFactory / #_createItemGrid / #_createActionContainer).
const rowId = (name: string, key: View = view.value) => `${viewId(key)}-innerP13nList-list-item-${ui5AdaptFiltersIdSuffix(name)}`
function iconSpan(src: string, attrs: Record<string, unknown>) {
  const info = sapIconRegistry[src.replace('sap-icon://', '')]
  return h('span', { 'role': 'presentation', 'aria-hidden': 'true', 'data-sap-ui-icon-content': info?.content, 'class': ['sapUiIcon', { sapUiIconMirrorInRTL: info && !info.suppressMirroring }], 'style': 'font-family: SAP-icons;', ...attrs })
}
/** The sort grip (sap.ui.core.Icon "horizontal-grip", visible in Sort mode). */
const SortIcon: FunctionalComponent<{ id: string, visible: boolean, tooltip: string }> = (iconProps) => {
  if (!iconProps.visible)
    return h('span', { 'id': `sap-ui-invisible-${iconProps.id}`, 'class': 'sapUiHiddenPlaceholder', 'aria-hidden': 'true' })
  const icon = iconSpan('sap-icon://horizontal-grip', { 'id': iconProps.id, 'aria-label': iconProps.tooltip, 'class': ['sapUiIcon', 'sapUiIconMirrorInRTL', 'sapUiMDCAdaptFiltersContentSortIcon'] })
  return h(icon.type as string, icon.props, [h('span', { 'class': 'sapUiIconTitle', 'title': iconProps.tooltip, 'aria-hidden': 'true' })])
}
SortIcon.props = ['id', 'visible', 'tooltip']
function controlState(row: Ui5AdaptFiltersRow): Pick<Ui5AdaptFiltersControlOptions, 'valueState' | 'valueStateText'> {
  const filtered = isFiltered(row.name)
  if (mandatoryErrors.value.has(row.name) && !filtered)
    return { valueState: 'Error', valueStateText: props.text('MANDATORY_FIELD_WITH_LABEL_ERROR', row.label) }
  // FilterBar#_checkFilterState
  if (!row.visible && filtered)
    return { valueState: 'Information', valueStateText: props.text('adaptFiltersPanel.INFO_INVISIBLE_WITH_VALUE') }
  if (!row.required && !row.visible && !filtered && row.hadInitialFilterValue)
    return { valueState: 'Warning', valueStateText: props.text('adaptFiltersPanel.WARNING_INVISIBLE_EMPTY_REMOVE') }
  return { valueState: 'None', valueStateText: '' }
}
function rowContent(row: Ui5AdaptFiltersRow, key: View): VNode[] {
  const suffix = ui5AdaptFiltersIdSuffix(row.name)
  const base = viewId(key)
  const labelId = `${base}-filterLabel-${suffix}`
  const sortMode = key === 'list' && !editable.value
  const filtered = isFiltered(row.name)
  const control = props.control(row.name, { labelId, disabled: sortMode, ...controlState(row) })
  const label = h(Ui5Label, {
    id: labelId,
    text: row.label,
    required: row.required,
    showColon: true,
    wrapping: true,
    width: '100%',
    wrappingType: 'Hyphenated',
    vAlign: 'Middle',
    class: 'sapUiMDCAdaptFiltersPanelFilterLabel',
    labelFor: (props.controlInstance(row.name) ?? null) as InstanceType<typeof Ui5Label>['$props']['labelFor'],
    layoutData: { span: 'XL4 L4 M4 S12', linebreakS: true },
  })
  const layoutId = `${base}-layout-${suffix}`
  const content: VNode[] = [label]
  if (control)
    content.push(h('div', { id: layoutId, style: 'height: 100%;', layoutData: { span: 'XL6 L6 M6 S8' } }, [control]))
  const visibilityId = `${base}-visibility-${suffix}`
  const deleteId = `${base}-delete-${suffix}`
  const actions = h(Ui5Grid, { id: `${base}-actionContainer-${suffix}`, containerQuery: true, hSpacing: 0.25, defaultSpan: 'XL6 L6 M6 S6', layoutData: { span: 'XL2 L2 M2 S4' } }, () => [
    h(Ui5ToggleButton, {
      id: visibilityId,
      pressed: row.visible,
      icon: row.visible ? 'sap-icon://show' : 'sap-icon://hide',
      tooltip: props.text('adaptFiltersPanel.ACTION_VISIBILITY_SHOW'),
      ariaLabelledBy: [labelId],
      enabled: !sortMode && (row.required ? filtered : true),
      onPress: () => toggleVisibility(row.name),
    }),
    h(Ui5Button, {
      id: deleteId,
      icon: 'sap-icon://decline',
      type: 'Transparent',
      tooltip: props.text('adaptFiltersPanel.ACTION_DELETE'),
      ariaLabelledBy: [labelId],
      visible: !row.required && !sortMode,
      onPress: () => removeFilter(row.name),
    }),
    h(SortIcon, { id: `${base}-sortIcon-${suffix}`, visible: sortMode, tooltip: props.text('adaptFiltersPanel.ACTION_SORT') }),
  ])
  content.push(actions)
  return [
    h(Ui5Grid, { id: `${base}-itemGrid-${suffix}`, containerQuery: true, hSpacing: 0.5, defaultSpan: 'XL3 L3 M3 S12' }, () => content),
    h('span', { 'id': `${rowId(row.name, key)}-reorderingInfo`, 'class': 'sapUiInvisibleText', 'aria-hidden': 'true' }, sortMode ? props.text(mac ? 'adaptFiltersPanel.REORDERING_SHORTCUT_MAC' : 'adaptFiltersPanel.REORDERING_SHORTCUT_WINDOWS') : ''),
  ]
}
function rowNode(row: Ui5AdaptFiltersRow, key: View) {
  const sortMode = key === 'list' && !editable.value
  // Built in the dialog render (not in the list item slot), so the mode and states re-render the rows.
  const content = rowContent(row, key)
  return h(Ui5CustomListItem, {
    'id': rowId(row.name, key),
    'key': row.name,
    'visible': isUi5AdaptFiltersRowShown(row, isFiltered(row.name)),
    'ariaLabelledBy': [`${rowId(row.name, key)}-reorderingInfo`],
    'draggable': sortMode ? 'true' : undefined,
    'data-sap-ui-draggable': sortMode ? 'true' : undefined,
    'onKeydown': (event: KeyboardEvent) => onRowKeydown(row.name, event),
    'onDragstart': (event: DragEvent) => onDragStart(row.name, event),
    'onDragover': (event: DragEvent) => sortMode && event.preventDefault(),
    'onDrop': (event: DragEvent) => onDrop(row.name, event),
  }, () => content)
}
/** The list items of the current view (the group view adds a GroupHeaderListItem per group). */
function listItems(key: View): VNode[] {
  if (key === 'list')
    return searchedRows.value.map(row => rowNode(row, key))
  return groups.value.flatMap(group => [
    h(Ui5GroupHeaderListItem, {
      key: `group-${group.key}`,
      id: `${viewId(key)}-group-${ui5AdaptFiltersIdSuffix(group.key)}`,
      title: group.label,
      visible: group.rows.some(row => row.visibleInDialog && (row.visible || isFiltered(row.name) || row.position >= 0)),
    }),
    ...group.rows.map(row => rowNode(row, key)),
  ])
}

const tabItems = computed(() => [
  { key: 'list', id: `${panelId.value}-listTabFilter`, text: props.text('adaptFiltersPanel.LIST') },
  { key: 'group', id: `${panelId.value}-groupTabFilter`, text: props.text('adaptFiltersPanel.GROUP') },
])
const modeItems = computed(() => [
  { id: `${viewId('list')}-editModeButton`, key: 'edit', text: props.text('adaptFiltersPanel.VIEW_MODE_EDIT') },
  { id: `${viewId('list')}-sortModeButton`, key: 'sort', text: props.text('adaptFiltersPanel.VIEW_MODE_SORT') },
])
const headerBar = computed(() => ({
  left: [h(Ui5Title, { id: `${dialogId.value}-title`, text: props.text('FILTER_BAR_ADAPT_FILTERS_DIALOG'), level: 'H1' })],
  right: props.showReset
    ? [h(Ui5Button, { id: `${props.id}-adapt-filters-resetBtn`, text: props.text('p13n.POPUP_RESET'), enabled: changed.value, onPress: () => resetConfirmOpen.value = true })]
    : [],
}))
</script>

<template>
  <Ui5Dialog
    :id="dialogId"
    v-model:open="open"
    class="sapMP13nPopup"
    content-width="40rem"
    content-height="55rem"
    resizable
    draggable
    :horizontal-scrolling="false"
    :aria-labelled-by="[`${dialogId}-title`]"
  >
    <template #customHeader>
      <Ui5Bar :id="`${dialogId}-header`" :content-left="headerBar.left" :content-right="headerBar.right" />
    </template>
    <div :id="panelId" class="sapMAbstractContainer sapUiMAbstractContainerContent sapUiMDCAdaptFiltersPanel" style="height: 100%;">
      <Ui5Page :id="`${panelId}-AbstractContainer`" :show-header="false" background-design="Transparent" enable-scrolling>
        <Ui5IconTabBar
          :id="`${panelId}-header`"
          :selected-key="view"
          :apply-content-padding="false"
          :expandable="false"
          :items="tabItems"
          @select="(event: { key?: string, parameters?: { key?: string } }) => view = (event.key ?? event.parameters?.key ?? 'list') as View"
        />
        <div :id="viewId()" :aria-labelledby="`${panelId}-${view}TabFilter`" class="sapMP13nQueryPanel sapUiMAbstractContainerContent" role="tabpanel" style="height: 100%;">
          <Ui5VerticalLayout :id="`${viewId()}-innerLayout`" width="100%">
            <Ui5List
              :id="`${viewId()}-innerP13nList`"
              :key="view"
              :aria-labelled-by="[`${viewId()}-title`, `${viewId()}-viewDescription`]"
              keyboard-mode="Edit"
              forms-mode
            >
              <template #headerToolbar>
                <Ui5OverflowToolbar :id="`${viewId()}-toolbar`">
                  <Ui5Title :id="`${viewId()}-title`" :text="text('adaptFiltersPanel.TOOLBAR_TITLE')" />
                  <Ui5ToolbarSpacer />
                  <Ui5SearchField
                    :id="`${viewId()}-searchField`"
                    :value="search"
                    :placeholder="text('p13nDialog.ADAPT_FILTER_SEARCH')"
                    width="100%"
                    :layout-data="{ shrinkable: true, moveToOverflow: true, priority: 'High', maxWidth: '16rem' }"
                    @live-change="(event: { newValue?: string }) => onSearch(event.newValue ?? '')"
                  />
                  <Ui5SegmentedButton
                    :id="`${viewId()}-modeButton`"
                    :visible="view === 'list'"
                    :selected-key="editable ? 'edit' : 'sort'"
                    :items="modeItems"
                    :aria-labelled-by="[`${viewId()}-modeButtonInvisibleText`]"
                    @update:selected-key="onModeChange"
                  />
                </Ui5OverflowToolbar>
              </template>
              <template #itemControls>
                <component :is="node" v-for="node in listItems(view)" :key="String(node.key)" />
              </template>
            </Ui5List>
            <Ui5HBox :id="`${viewId()}-addFilterSection`" class="sapUiMDCAdaptFiltersPanelAddFilterSection" align-items="Center" :visible="addFilterVisible">
              <Ui5Label
                :id="`${viewId()}-addFilterLabel`"
                v-bind="{ vAlign: 'Middle' }"
                class="sapUiMDCAdaptFiltersPanelFilterLabel sapUiTinyMarginEnd"
                :text="text('adaptFiltersPanel.ADD_FILTER_LABEL')"
                show-colon
                :label-for="`${viewId()}-addFilterComboBox`"
                :wrapping="false"
              />
              <Ui5ComboBox
                :id="`${viewId()}-addFilterComboBox`"
                :key="comboKey"
                v-model:value="comboValue"
                selected-key=""
                width="220px"
                :items="addFilterItems"
                :placeholder="text('adaptFiltersPanel.ADD_FILTER_PLACEHOLDER')"
                :value-state="comboError ? 'Error' : 'None'"
                :value-state-text="comboError"
                @update:selected-key="onComboSelect"
                @change="onComboChange"
              />
            </Ui5HBox>
            <span :id="`${viewId()}-modeButtonInvisibleText`" class="sapUiInvisibleText" aria-hidden="true">{{ text('p13nDialog.ADAPT_FILTER_MODE_BUTTON_LABEL') }}</span>
            <span :id="`${viewId()}-viewDescription`" class="sapUiInvisibleText" aria-hidden="true" />
          </Ui5VerticalLayout>
        </div>
      </Ui5Page>
    </div>
    <template #buttons>
      <Ui5Button :id="`${dialogId}-confirmBtn`" :text="text('FILTER_BAR_OK')" type="Emphasized" :aria-keyshortcuts="mac ? 'Cmd+Enter' : 'Ctrl+Enter'" @press="ok" />
      <Ui5Button :id="`${dialogId}-filterBtn`" :text="text('FILTER_BAR_ADAPT_FILTERS_FILTER')" type="Ghost" @press="filter" />
      <Ui5Button :id="`${dialogId}-cancelBtn`" :text="text('p13nDialog.CANCEL')" aria-keyshortcuts="Esc" @press="cancel" />
    </template>
  </Ui5Dialog>
  <!-- Popup reset: MessageBox.warning with p13n.RESET_WARNING_TEXT -->
  <Ui5Dialog
    v-if="resetConfirmOpen"
    :id="`${dialogId}-resetWarning`"
    class="sapMMessageBox sapMMessageBoxWarning"
    type="Message"
    state="Warning"
    icon="sap-icon://warning"
    :title="text('MSGBOX_TITLE_WARNING')"
    :open="true"
    @update:open="!$event && confirmReset(false)"
  >
    <span class="sapMText sapMTextMaxWidth sapUiSelectable">{{ text('p13n.RESET_WARNING_TEXT') }}</span>
    <template #buttons>
      <Ui5Button :id="`${dialogId}-resetWarning-ok`" :text="text('MSGBOX_OK')" type="Emphasized" @press="confirmReset(true)" />
      <Ui5Button :id="`${dialogId}-resetWarning-cancel`" :text="text('MSGBOX_CANCEL')" @press="confirmReset(false)" />
    </template>
  </Ui5Dialog>
</template>
