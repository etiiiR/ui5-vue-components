<script setup lang="ts">
import type { FunctionalComponent } from 'vue'
import type { Ui5ValueHelpDialogFilterBarApi } from './internal/ui5ValueHelpDialogContext'
import type { Ui5FilterBarMessageKey } from './ui5FilterBarMessages'
import type { Ui5TableBindingLike, Ui5TableRowMode } from './ui5Table'
import type { Ui5TokenizerEvent } from './ui5Tokenizer'
import type { Ui5ValueHelpDialogProps, Ui5ValueHelpDialogPublicApi, Ui5ValueHelpOkEvent, Ui5ValueHelpRange, Ui5ValueHelpSelectionChangeEvent, Ui5ValueHelpToken, Ui5ValueHelpTokenRemoveEvent } from './ui5ValueHelpDialog'
import { computed, h, nextTick, onBeforeUnmount, onMounted, provide, ref, shallowRef, useId, watch } from 'vue'
import { announce } from './internal/invisibleMessage'
import { ui5ValueHelpDialogContextKey } from './internal/ui5ValueHelpDialogContext'
import Ui5Bar from './Ui5Bar.vue'
import Ui5Button from './Ui5Button.vue'
import Ui5ComboBox from './Ui5ComboBox.vue'
import Ui5DatePicker from './Ui5DatePicker.vue'
import { isUi5PhoneDevice } from './ui5Device'
import { isUi5TabletDevice } from './ui5DeviceTablet'
import Ui5Dialog from './Ui5Dialog.vue'
import { getUi5FilterBarMessage } from './ui5FilterBarMessages'
import Ui5Grid from './Ui5Grid.vue'
import Ui5GridTable from './Ui5GridTable.vue'
import Ui5HorizontalLayout from './Ui5HorizontalLayout.vue'
import Ui5IconTabBar from './Ui5IconTabBar.vue'
import Ui5Input from './Ui5Input.vue'
import Ui5Link from './Ui5Link.vue'
import Ui5List from './Ui5List.vue'
import Ui5OverflowToolbar from './Ui5OverflowToolbar.vue'
import Ui5Panel from './Ui5Panel.vue'
import Ui5ResponsiveTable from './Ui5ResponsiveTable.vue'
import Ui5Select from './Ui5Select.vue'
import Ui5StandardListItem from './Ui5StandardListItem.vue'
import Ui5Text from './Ui5Text.vue'
import Ui5TimePicker from './Ui5TimePicker.vue'
import Ui5Title from './Ui5Title.vue'
import Ui5Tokenizer from './Ui5Tokenizer.vue'
import Ui5Toolbar from './Ui5Toolbar.vue'
import { ui5ValueHelpBooleanItems, ui5ValueHelpFormatValue, ui5ValueHelpItemText, ui5ValueHelpMaxLength, ui5ValueHelpOperations, ui5ValueHelpParseValue, ui5ValueHelpRangeLimits, ui5ValueHelpRangeText, ui5ValueHelpShowsTokens, ui5ValueHelpTokensTitleKey, ui5ValueHelpValueControl } from './ui5ValueHelpDialog'

/**
 * sap.ui.comp.valuehelpdialog.ValueHelpDialog (SAPUI5 1.153, desktop): "Search and Select" (the filterBar slot and a
 * table: the default sap.ui.table.Table of rows / columns, or the table slot) and "Define Conditions" (the condition
 * panel of rangeKeyFields), the selected items and conditions as tokens, OK and Cancel. The tokens v-model holds the
 * selected items (key / text) and the conditions (range).
 */
const props = withDefaults(defineProps<Ui5ValueHelpDialogProps>(), {
  id: undefined,
  title: '',
  basicSearchText: '',
  supportMultiselect: true,
  supportRanges: false,
  supportRangesOnly: false,
  itemKey: '',
  keys: null,
  descriptionKey: '',
  maxIncludeRanges: '-1',
  maxExcludeRanges: '-1',
  displayFormat: '',
  tokenDisplayBehaviour: '',
  filterMode: false,
  conditionPanelDefaultOperation: null,
  rangeKeyFields: () => [],
  includeRangeOperations: null,
  excludeRangeOperations: null,
  rows: null,
  binding: null,
  model: null,
  rowsPath: '',
  columns: null,
  contentHeight: '',
})
const emit = defineEmits<{
  ok: [event: Ui5ValueHelpOkEvent]
  cancel: []
  selectionChange: [event: Ui5ValueHelpSelectionChangeEvent]
  tokenRemove: [event: Ui5ValueHelpTokenRemoveEvent]
}>()
defineSlots<{
  filterBar?: () => unknown
  table?: (scope: { selectedKeys: ReadonlySet<string>, setSelected: (key: string, row: Record<string, unknown>, selected: boolean) => void }) => unknown
}>()
const open = defineModel<boolean>('open', { default: false })
const tokens = defineModel<Ui5ValueHelpToken[]>('tokens', { default: () => [] })
const generatedId = useId()
const id = computed(() => props.id || `ui5-value-help-dialog-${generatedId}`)
function text(key: Ui5FilterBarMessageKey, ...args: Array<string | number>) {
  return getUi5FilterBarMessage(key).replace(/\{(\d+)\}/g, (_match, index: string) => String(args[Number(index)] ?? ''))
}

// The dialog state: the selected items (ItemsCollection) and the conditions (_oSelectedRanges) while it is open.
/** A condition row: the texts of its value fields (the boolean Select key) and their warning messages (null = valid). */
interface ConditionRow { rowKey: number, keyField: string, operation: string, value1: string, value2: string, state1: string | null, state2: string | null }
const selectedItems = shallowRef(new Map<string, { text: string, row?: Record<string, unknown> }>())
const conditions = ref<ConditionRow[]>([])
let nextRowKey = 0
/** ValueHelpDialog _ValueHelpViewMode: the tabs on desktop and tablet, the navigation list and its pages on a phone. */
type View = 'DESKTOP_LIST_VIEW' | 'DESKTOP_CONDITIONS_VIEW' | 'PHONE_MAIN_VIEW' | 'PHONE_LIST_VIEW' | 'PHONE_SEARCH_VIEW' | 'PHONE_CONDITIONS_VIEW'
const view = ref<View>('DESKTOP_LIST_VIEW')
/** Device.system.phone: the dialog is stretched, navigates between pages and uses a sap.m.Table. */
const isPhone = typeof navigator !== 'undefined' && isUi5PhoneDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints > 0)
const isTablet = typeof navigator !== 'undefined' && isUi5TabletDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints > 0)
function tabletWidth() {
  return typeof window !== 'undefined' && window.innerWidth > window.innerHeight ? '920px' : '600px'
}
const tabletDefaultWidth = ref(tabletWidth())
function updateTabletWidth() {
  tabletDefaultWidth.value = tabletWidth()
}
if (isTablet) {
  onMounted(() => window.addEventListener('resize', updateTabletWidth))
  onBeforeUnmount(() => window.removeEventListener('resize', updateTabletWidth))
}
const contentWidth = computed(() => props.contentWidth ?? (isPhone ? undefined : isTablet ? tabletDefaultWidth.value : '1080px'))
// The phone pages (ValueHelpDialog#_updateView PHONE_*). Without both list items the main view is skipped
// (_bNoneMainView: no back button on the list or conditions view).
const noneMainView = ref(false)
const listItemVisible = computed(() => !props.supportRangesOnly)
const conditionsItemVisible = computed(() => props.supportRangesOnly || props.supportRanges)
function updatePhoneView(next: View) {
  if (next === 'PHONE_MAIN_VIEW') {
    noneMainView.value = !(listItemVisible.value && conditionsItemVisible.value)
    if (noneMainView.value)
      next = listItemVisible.value ? 'PHONE_LIST_VIEW' : 'PHONE_CONDITIONS_VIEW'
  }
  view.value = next
}
/** The pending MessageBox of ValueHelpDialog#_validateRanges (OK goes on, Cancel stays). */
const validation = ref<{ proceed: () => void, cancel?: () => void } | null>(null)
/** The selected tab: set back to the conditions when leaving them is cancelled. */
const tabKey = ref<View>('DESKTOP_LIST_VIEW')
const conditionsShown = computed(() => view.value === 'DESKTOP_CONDITIONS_VIEW' || view.value === 'PHONE_CONDITIONS_VIEW')
/** ValueHelpDialog#_updateView DESKTOP_LIST_VIEW: leaving the conditions validates them first. */
function selectView(key: View) {
  tabKey.value = key
  if (key === view.value)
    return
  if (key === 'DESKTOP_LIST_VIEW') {
    validateRanges(() => {
      view.value = key
    }, () => {
      tabKey.value = 'DESKTOP_CONDITIONS_VIEW'
    })
    return
  }
  view.value = key
}

const keyFields = computed(() => props.rangeKeyFields.length ? props.rangeKeyFields : props.itemKey ? [{ key: props.itemKey, label: props.title }] : [])
const firstKeyField = computed(() => keyFields.value[0]?.key ?? props.itemKey)
function operationsOf(keyField: string) {
  const type = keyFields.value.find(field => field.key === keyField)?.type
  return ui5ValueHelpOperations(type, props.includeRangeOperations, props.excludeRangeOperations)
}
/** The operation items of the condition panel ComboBox: Include and Exclude group headers with their operations. */
function operationItems(keyField: string, row?: ConditionRow) {
  const labels: Record<string, Ui5FilterBarMessageKey> = { EQ: 'CONDITIONPANEL_OPTIONEQ', BT: 'CONDITIONPANEL_OPTIONBT', LT: 'CONDITIONPANEL_OPTIONLT', LE: 'CONDITIONPANEL_OPTIONLE', GT: 'CONDITIONPANEL_OPTIONGT', GE: 'CONDITIONPANEL_OPTIONGE', Contains: 'CONDITIONPANEL_OPTIONContains', StartsWith: 'CONDITIONPANEL_OPTIONStartsWith', EndsWith: 'CONDITIONPANEL_OPTIONEndsWith', Empty: 'CONDITIONPANEL_OPTIONEmpty', NotEQ: 'CONDITIONPANEL_OPTIONNotEQ', NotEmpty: 'CONDITIONPANEL_OPTIONNotEmpty' }
  const operations = operationsOf(keyField)
  // maxIncludeRanges / maxExcludeRanges: a kind that is full (by the other rows) is not offered, unless the row already is of that kind.
  const others = conditions.value.filter(entry => entry !== row)
  const limits = ui5ValueHelpRangeLimits(others.filter(entry => !toRange(entry).exclude).length, others.filter(entry => toRange(entry).exclude).length, props.maxIncludeRanges, props.maxExcludeRanges)
  const include = limits.includeAllowed ? operations.include : []
  const exclude = limits.excludeAllowed ? operations.exclude : []
  return [
    ...(include.length ? [{ key: '', text: text('VALUEHELPDLG_INCLUDE'), separator: true }] : []),
    ...include.map(entry => ({ key: entry.key, text: labels[entry.key] ? text(labels[entry.key]!) : entry.key })),
    ...(exclude.length ? [{ key: '', text: text('VALUEHELPDLG_EXCLUDE'), separator: true }] : []),
    ...exclude.map(entry => ({ key: entry.key, text: labels[entry.key] ? text(labels[entry.key]!) : entry.key })),
  ]
}
function defaultOperation(keyField: string) {
  const { include } = operationsOf(keyField)
  return props.conditionPanelDefaultOperation && include.some(entry => entry.key === props.conditionPanelDefaultOperation) ? props.conditionPanelDefaultOperation : include[0]?.key ?? 'EQ'
}
function emptyCondition(): ConditionRow {
  return { rowKey: nextRowKey++, keyField: firstKeyField.value, operation: defaultOperation(firstKeyField.value), value1: '', value2: '', state1: null, state2: null }
}
function keyFieldOf(key: string) {
  return keyFields.value.find(field => field.key === key)
}
function valueControl(row: ConditionRow) {
  return ui5ValueHelpValueControl(keyFieldOf(row.keyField))
}
/** One value of a condition: the type parses the text (P13nConditionPanel#_changeField); the boolean Select key is false / true. */
function conditionValue(row: ConditionRow, text: string): { filled: boolean, valid: boolean, value: unknown, text: string } {
  if (valueControl(row) === 'Select') {
    const value = text === '1' ? false : text === '2' ? true : null
    return { filled: value !== null, valid: true, value, text: value === null ? '' : ui5ValueHelpFormatValue(keyFieldOf(row.keyField), value) }
  }
  const parsed = ui5ValueHelpParseValue(keyFieldOf(row.keyField), text)
  return parsed.valid ? { filled: Boolean(text), valid: true, value: parsed.value, text } : { filled: Boolean(text), valid: false, value: text, text }
}
/** The range of a condition row, its token text and whether it is complete and valid (only those become tokens). */
function conditionData(row: ConditionRow) {
  const exclude = row.operation.startsWith('Not')
  const operation = exclude ? row.operation.slice(3) : row.operation
  const first = conditionValue(row, row.value1)
  const second = operation === 'BT' ? conditionValue(row, row.value2) : null
  const range: Ui5ValueHelpRange = { exclude, operation, keyField: row.keyField, value1: operation === 'Empty' ? null : first.value, value2: second ? second.value : null }
  const complete = operation === 'Empty' || (first.filled && first.valid && row.state1 === null && (!second || (second.filled && second.valid && row.state2 === null)))
  const label = keyFields.value.length > 1 ? keyFieldOf(row.keyField)?.label : undefined
  const conditionText = ui5ValueHelpRangeText(operation, first.text, second?.text ?? null, exclude)
  return { range, complete, text: label && conditionText ? `${label}: ${conditionText}` : conditionText }
}
function toRange(row: ConditionRow): Ui5ValueHelpRange {
  return conditionData(row).range
}
function isComplete(row: ConditionRow) {
  return conditionData(row).complete
}
const rangesSupported = computed(() => props.supportRanges || props.supportRangesOnly)
const completeConditions = computed(() => rangesSupported.value ? conditions.value.filter(isComplete) : [])

watch(open, (shown) => {
  if (!shown)
    return
  const items = new Map<string, { text: string, row?: Record<string, unknown> }>()
  const rows: ConditionRow[] = []
  for (const token of tokens.value) {
    if (token.range) {
      const range = token.range
      const keyField = range.keyField || firstKeyField.value
      const field = keyFieldOf(keyField)
      const text = (value: unknown) => ui5ValueHelpValueControl(field) === 'Select' ? (value === true ? '2' : value === false ? '1' : '0') : ui5ValueHelpFormatValue(field, value)
      rows.push({ rowKey: nextRowKey++, keyField, operation: `${range.exclude ? 'Not' : ''}${range.operation}`, value1: text(range.value1), value2: text(range.value2), state1: null, state2: null })
    }
    else {
      items.set(token.key, { text: token.text })
    }
  }
  // P13nConditionPanel: an empty condition row when there are no conditions.
  if (!rows.length)
    rows.push(emptyCondition())
  selectedItems.value = items
  conditions.value = rows
  if (isPhone)
    updatePhoneView('PHONE_MAIN_VIEW')
  else
    view.value = props.supportRangesOnly ? 'DESKTOP_CONDITIONS_VIEW' : 'DESKTOP_LIST_VIEW'
  tabKey.value = view.value
  validation.value = null
  void nextTick(syncTableSelection)
}, { immediate: true })

/** The tokens of the dialog: the selected items, then the conditions (ValueHelpDialog#_onCloseAndTakeOverValues). */
const dialogTokens = computed<Ui5ValueHelpToken[]>(() => [
  ...[...selectedItems.value].map(([key, item]) => ({ key, text: item.text, tooltip: item.text })),
  ...completeConditions.value.map((row, index) => {
    const { range, text: tokenText } = conditionData(row)
    return { key: `range_${index}`, text: tokenText, tooltip: tokenText, range }
  }),
])

/** The back button: from the search view back to the list, else to the main view. */
function onBack() {
  updatePhoneView(view.value === 'PHONE_SEARCH_VIEW' ? 'PHONE_LIST_VIEW' : 'PHONE_MAIN_VIEW')
}
const backVisible = computed(() => view.value === 'PHONE_SEARCH_VIEW' || ((view.value === 'PHONE_LIST_VIEW' || view.value === 'PHONE_CONDITIONS_VIEW') && !noneMainView.value))
const filterBarApi = shallowRef<Ui5ValueHelpDialogFilterBarApi | null>(null)
const phoneFilterBar = computed(() => isPhone
  ? { visible: view.value === 'PHONE_LIST_VIEW' || view.value === 'PHONE_SEARCH_VIEW', expanded: view.value === 'PHONE_SEARCH_VIEW', showGo: !hasBasicSearch.value }
  : null)
const advancedSearchLinkVisible = computed(() => view.value === 'PHONE_LIST_VIEW' && Boolean(filterBarApi.value?.hasFilterItems()))
const phoneButtons = computed(() => ({
  go: view.value === 'PHONE_SEARCH_VIEW',
  clear: view.value === 'PHONE_SEARCH_VIEW' && Boolean(filterBarApi.value?.getShowClearOnFB()),
  ok: view.value === 'PHONE_MAIN_VIEW' || view.value === 'PHONE_CONDITIONS_VIEW' || (view.value === 'PHONE_LIST_VIEW' && props.supportMultiselect),
}))
/** The phone list item texts are the tab texts. */
function onNavigationItemPress(key: View) {
  updatePhoneView(key)
}

// Titles (ValueHelpDialog#_updateTitles).
const showTabs = computed(() => !isPhone && !props.supportRangesOnly && rangesSupported.value)
const dialogTitle = computed(() => {
  // ValueHelpDialog#_updateDlgTitle on a phone: the title of the current page.
  if (isPhone && !props.filterMode) {
    switch (view.value) {
      case 'PHONE_LIST_VIEW':
        return tabItems.value[0]!.text
      case 'PHONE_SEARCH_VIEW':
        return text('FILTER_BAR_ADV_FILTERS_DIALOG', props.title)
      case 'PHONE_CONDITIONS_VIEW':
        return props.maxIncludeRanges === '1' && props.maxExcludeRanges === '0' ? text('VALUEHELPDLG_SINGLECONDITION_TITLE', props.title) : tabItems.value[1]!.text
      default:
        return props.title
    }
  }
  if (!showTabs.value && !props.filterMode && props.title) {
    if (props.supportRangesOnly)
      return text(props.maxIncludeRanges === '1' && props.maxExcludeRanges === '0' ? 'VALUEHELPDLG_SINGLECONDITION_TITLE' : 'VALUEHELPDLG_RANGESTITLE', props.title)
    return text('VALUEHELPDLG_TITLE', props.title)
  }
  return props.title
})
const tabItems = computed(() => [
  { key: 'DESKTOP_LIST_VIEW', id: `${id.value}-itemstable`, text: selectedItems.value.size ? text('VALUEHELPDLG_ITEMSTABLE_SELECT', selectedItems.value.size) : getUi5FilterBarMessage('VALUEHELPDLG_ITEMSTABLE_SELECT').replace('({0})', '') },
  { key: 'DESKTOP_CONDITIONS_VIEW', id: `${id.value}-ranges`, text: completeConditions.value.length ? text('VALUEHELPDLG_RANGES', completeConditions.value.length) : getUi5FilterBarMessage('VALUEHELPDLG_RANGES').replace('({0})', '') },
])
const tokensTitle = computed(() => text(ui5ValueHelpTokensTitleKey(dialogTokens.value.length, props.supportRanges, props.supportRangesOnly), dialogTokens.value.length))
const showTokens = computed(() => props.supportMultiselect && ui5ValueHelpShowsTokens(props.maxIncludeRanges, props.maxExcludeRanges, props.filterMode))
// ValueHelpDialog#_updateTableTitle: the row count of the rows or of the binding (refreshed on rowsUpdated).
const bindingLength = ref<number | null>(null)
const rowCount = computed(() => props.rows ? props.rows.length : bindingLength.value)
const tableTitle = computed(() => rowCount.value ? text('VALUEHELPDLG_TABLETITLE1', rowCount.value) : text('VALUEHELPDLG_TABLETITLENOCOUNT'))
const hasDefaultTable = computed(() => Boolean(props.columns && (props.rows || props.binding || props.rowsPath)))

// Selection: the default table rows of the selected keys are selected; a selection change adds or removes items.
const table = ref<InstanceType<typeof Ui5GridTable> | null>(null)
let syncingSelection = false
function rowKey(row: Record<string, unknown>) {
  return String(row[props.itemKey] ?? '')
}
function itemText(row: Record<string, unknown>) {
  const description = props.descriptionKey ? row[props.descriptionKey] : undefined
  return ui5ValueHelpItemText(props.tokenDisplayBehaviour, rowKey(row), description === undefined || description === null ? undefined : String(description))
}
interface TableApi {
  clearSelection?: () => void
  addSelectionInterval?: (from: number, to: number) => void
  isIndexSelected?: (index: number) => boolean
  getContextByIndex?: (index: number) => { getObject?: (path?: string) => unknown } | null
  getBinding?: () => Ui5TableBindingLike | undefined
}
function tableApi() {
  return table.value as unknown as TableApi | null
}
/** The loaded rows of the default table: the rows, or the objects of the binding contexts loaded so far. */
function loadedRows(): Array<{ index: number, row: Record<string, unknown> }> {
  if (props.rows)
    return props.rows.map((row, index) => ({ index, row }))
  const api = tableApi()
  const length = api?.getBinding?.()?.getLength?.() ?? 0
  const result: Array<{ index: number, row: Record<string, unknown> }> = []
  for (let index = 0; index < length; index++) {
    const row = api?.getContextByIndex?.(index)?.getObject?.()
    if (row && typeof row === 'object')
      result.push({ index, row: row as Record<string, unknown> })
  }
  return result
}
/** ValueHelpDialog#update / the rowsUpdated handler: the rows of the selected items are selected. */
function syncTableSelection() {
  const api = tableApi()
  if (!api?.clearSelection)
    return
  syncingSelection = true
  try {
    api.clearSelection()
    for (const { index, row } of loadedRows()) {
      if (selectedItems.value.has(rowKey(row)))
        api.addSelectionInterval?.(index, index)
    }
  }
  finally {
    syncingSelection = false
  }
}
watch([() => props.rows, table], () => void nextTick(syncTableSelection))
function onRowsUpdated() {
  bindingLength.value = (props.binding ?? tableApi()?.getBinding?.())?.getLength?.() ?? null
  syncTableSelection()
}
// The binding change (data received) updates the title and the selection as well, like the rowsUpdated event.
const onBindingChange = () => void nextTick(onRowsUpdated)
watch(() => props.binding, (binding, previous) => {
  previous?.detachChange?.(onBindingChange)
  binding?.attachChange?.(onBindingChange)
}, { immediate: true })
onBeforeUnmount(() => props.binding?.detachChange?.(onBindingChange))
function setSelected(key: string, row: Record<string, unknown>, selected: boolean) {
  const next = new Map(selectedItems.value)
  if (selected)
    next.set(key, { text: itemText(row), row })
  else
    next.delete(key)
  selectedItems.value = next
}
/** The table selection change (ValueHelpDialog#_initializeTable fnChangeHandler with useDefault). */
function onTableSelectionChange() {
  const api = tableApi()
  if (syncingSelection || !api?.isIndexSelected)
    return
  const updateTokens: Ui5ValueHelpSelectionChangeEvent['updateTokens'] = []
  for (const { index, row } of loadedRows()) {
    const key = rowKey(row)
    const selected = Boolean(api.isIndexSelected(index))
    if (selected !== selectedItems.value.has(key))
      updateTokens.push({ sKey: key, oRow: row, bSelected: selected })
  }
  if (!updateTokens.length)
    return
  const event = { updateTokens: [] as typeof updateTokens, useDefault: false }
  emit('selectionChange', event)
  for (const entry of event.updateTokens.length ? event.updateTokens : updateTokens)
    setSelected(entry.sKey, entry.oRow, entry.bSelected)
  // Single selection takes the value over right away.
  if (!props.supportMultiselect)
    takeOverValues()
}

// The phone sap.m.Table (MultiSelect / SingleSelectLeft, ClearAll): its selected keys are the selected items.
const phoneColumns = computed(() => (props.columns ?? []).map(column => ({
  key: column.property,
  header: typeof column.label === 'string' ? column.label : (column.label as { text?: string } | null | undefined)?.text ?? column.property,
})))
const phoneSelectedKeys = computed(() => [...selectedItems.value.keys()])
function onPhoneSelectionChange(keys: string[]) {
  const rowsByKey = new Map((props.rows ?? []).map(row => [rowKey(row), row]))
  const updateTokens: Ui5ValueHelpSelectionChangeEvent['updateTokens'] = []
  for (const key of keys) {
    if (!selectedItems.value.has(key) && rowsByKey.has(key))
      updateTokens.push({ sKey: key, oRow: rowsByKey.get(key)!, bSelected: true })
  }
  for (const key of selectedItems.value.keys()) {
    if (!keys.includes(key) && rowsByKey.has(key))
      updateTokens.push({ sKey: key, oRow: rowsByKey.get(key)!, bSelected: false })
  }
  if (!updateTokens.length)
    return
  const event = { updateTokens: [] as typeof updateTokens, useDefault: false }
  emit('selectionChange', event)
  if (!props.supportMultiselect)
    selectedItems.value = new Map()
  for (const entry of event.updateTokens.length ? event.updateTokens : updateTokens)
    setSelected(entry.sKey, entry.oRow, entry.bSelected)
  if (!props.supportMultiselect)
    takeOverValues()
}

// Tokens: removing a token deselects its item or deletes its condition.
function removeTokens(keys: string[]) {
  const items = new Map(selectedItems.value)
  const removedRanges = new Set(keys.filter(key => key.startsWith('range_')).map(key => Number(key.slice('range_'.length))))
  keys.forEach(key => items.delete(key))
  selectedItems.value = items
  if (removedRanges.size) {
    const complete = completeConditions.value
    const removed = new Set(complete.filter((_, index) => removedRanges.has(index)).map(row => row.rowKey))
    conditions.value = conditions.value.filter(row => !removed.has(row.rowKey))
    if (!conditions.value.length)
      conditions.value = [emptyCondition()]
  }
  void nextTick(syncTableSelection)
  emit('tokenRemove', { tokenKeys: keys, useDefault: true })
}
function onTokenDelete(event: Ui5TokenizerEvent) {
  removeTokens((event.tokens ?? event.removedTokens ?? []).map(token => String(token.key ?? '')))
}
function removeAll() {
  removeTokens(dialogTokens.value.map(token => token.key))
}

// Conditions (sap.ui.comp.p13n.P13nConditionPanel#_addButtons: "Condition added" / "Condition removed" announcements).
function addCondition() {
  const row = emptyCondition()
  conditions.value = [...conditions.value, row]
  removeTextRowKey.value = row.rowKey
  announce(text('VALUEHELPDLG_CONDITIONPANEL_CONDITION_ADDED'), 'Polite')
}
function removeCondition(rowKey: number) {
  const row = conditions.value.find(entry => entry.rowKey === rowKey)
  // Removing the only, empty condition removes nothing: no announcement.
  if (!(conditions.value.length === 1 && !row?.value1))
    announce(text('VALUEHELPDLG_CONDITIONPANEL_CONDITION_REMOVED'), 'Polite')
  conditions.value = conditions.value.filter(entry => entry.rowKey !== rowKey)
  if (!conditions.value.length)
    conditions.value = [emptyCondition()]
}
/**
 * P13nConditionPanel#_calcRemoveBtnIMText: the one invisible text the remove buttons are labelled by, for the row
 * created or changed last ("Remove condition =a", "Remove invalid condition", "Remove undefined condition").
 */
const removeTextRowKey = ref<number | null>(null)
const removeButtonText = computed(() => {
  const row = conditions.value.find(entry => entry.rowKey === removeTextRowKey.value) ?? conditions.value.at(-1)
  if (!row)
    return ''
  const first = valueControl(row) === 'Select' ? conditionValue(row, row.value1).text : row.value1
  if (!first && !row.value2)
    return text('VALUEHELPDLG_CONDITIONPANEL_REMOVE_CONDITION_UNDEFINED')
  if (row.state1 !== null || row.state2 !== null)
    return text('VALUEHELPDLG_CONDITIONPANEL_REMOVE_CONDITION_INVALID')
  const range = toRange(row)
  return text('VALUEHELPDLG_CONDITIONPANEL_REMOVE_CONDITION_NAME', ui5ValueHelpRangeText(range.operation, first, range.operation === 'BT' ? row.value2 : null, range.exclude))
})
const canAddCondition = computed(() => {
  const ranges = conditions.value.map(toRange)
  return ui5ValueHelpRangeLimits(ranges.filter(range => !range.exclude).length, ranges.filter(range => range.exclude).length, props.maxIncludeRanges, props.maxExcludeRanges).canAdd
})

/**
 * A value field change (P13nConditionPanel#_validateAndFormatFieldValue): the type parses and validates the text and
 * formats it again; an invalid text gets the Warning state with the type's message.
 */
function onValueChange(row: ConditionRow, which: 1 | 2, value: string) {
  removeTextRowKey.value = row.rowKey
  const text = props.displayFormat === 'UpperCase' && value ? value.toUpperCase() : value
  const parsed = ui5ValueHelpParseValue(keyFieldOf(row.keyField), text)
  const set = (value: string) => {
    if (which === 1)
      row.value1 = value
    else
      row.value2 = value
  }
  set(text)
  if (which === 1)
    row.state1 = parsed.valid ? null : parsed.message
  else
    row.state2 = parsed.valid ? null : parsed.message
  // The formatted text (oCtrl.setValue): the Input takes a value changed in its own change event on the next tick.
  if (parsed.valid && parsed.text !== text)
    void nextTick(() => set(parsed.text))
}
/** A DatePicker / TimePicker change: an invalid entry gets the Warning state ("Enter a valid value"). */
function onPickerChange(row: ConditionRow, which: 1 | 2, value: string, valid: boolean) {
  removeTextRowKey.value = row.rowKey
  const state = valid ? null : text('CONDITIONPANEL_FIELDMESSAGE')
  if (which === 1) {
    row.value1 = value
    row.state1 = state
  }
  else {
    row.value2 = value
    row.state2 = state
  }
}
function onKeyFieldChange(row: ConditionRow, key: string) {
  row.keyField = key
  row.operation = defaultOperation(key)
  row.value1 = ''
  row.value2 = ''
  row.state1 = null
  row.state2 = null
}
/**
 * P13nConditionPanel#validateConditions / #_checkCondition: a between condition with only one value marks the empty
 * field; a field in the Warning state makes the conditions invalid.
 */
function validateConditions() {
  let valid = true
  for (const row of conditions.value) {
    const between = toRange(row).operation === 'BT'
    if (between && Boolean(row.value1) !== Boolean(row.value2)) {
      if (!row.value1)
        row.state1 = text('CONDITIONPANEL_FIELDMESSAGE')
      if (!row.value2)
        row.state2 = text('CONDITIONPANEL_FIELDMESSAGE')
      valid = false
    }
    const operation = toRange(row).operation
    if ((operation !== 'Empty' && row.state1 !== null) || (between && row.state2 !== null))
      valid = false
  }
  return valid
}
/**
 * ValueHelpDialog#_validateRanges: while the conditions are shown, invalid conditions ask (MessageBox.show WARNING, OK /
 * Cancel) whether to go on with only the complete ones.
 */
function validateRanges(proceed: () => void, cancel?: () => void) {
  if (!conditionsShown.value || validateConditions()) {
    proceed()
    return
  }
  validation.value = { proceed, cancel }
}
function closeValidation(ok: boolean) {
  const pending = validation.value
  validation.value = null
  if (ok)
    pending?.proceed()
  else
    pending?.cancel?.()
}

// OK / Cancel.
function takeOverValues() {
  validateRanges(() => {
    const next = dialogTokens.value
    tokens.value = next
    emit('ok', { tokens: next })
    open.value = false
  })
}
function cancel() {
  emit('cancel')
  open.value = false
}

// The filter bar (ValueHelpDialog#setFilterBar): basicSearchText, the "Search for {title}" label of the basic search
// (#_handleBasicSearchAria, an invisible text in the header) and the toolbar spacer width (#_setToolbarSpacerWidth).
const hasBasicSearch = ref(false)
const searchLabelId = computed(() => hasBasicSearch.value && props.title ? `${id.value}-VHDTitleSearchField-invisibleText` : null)
provide(ui5ValueHelpDialogContextKey, {
  id,
  basicSearchText: computed(() => props.basicSearchText),
  searchLabelId,
  spacerWidth: computed(() => dialogWidth.value >= 1000 ? '6rem' : dialogWidth.value > 700 ? '4rem' : '0.5rem'),
  setHasBasicSearch: value => hasBasicSearch.value = value,
  // On a phone a search shows the list view.
  onSearch: () => {
    if (isPhone)
      updatePhoneView('PHONE_LIST_VIEW')
  },
  phoneFilterBar,
  registerFilterBar: (api) => {
    filterBarApi.value = api
  },
})
const headerLeft = computed(() => isPhone ? [h(Ui5Button, { id: `${id.value}-back`, type: 'Back', visible: backVisible.value, onPress: onBack })] : [])
const headerContent = computed(() => [
  h(Ui5Title, { id: `${id.value}-title`, text: dialogTitle.value, level: 'H1' }),
  ...(searchLabelId.value ? [h('span', { 'id': searchLabelId.value, 'class': 'sapUiInvisibleText', 'aria-hidden': 'true' }, text('VALUEHELPDLG_SEARCHFIELD_ARIA', props.title))] : []),
])
const declineIcon = 'sap-icon://decline'
const noSpacing = { hSpacing: 0, vSpacing: 0 }
const rowSpacing = { hSpacing: 1, vSpacing: 0 }
const hidden = { visibleXL: false, visibleL: false, visibleM: false, visibleS: false }
const tableExtension = computed(() => h(Ui5OverflowToolbar, { id: `${id.value}-table-toolbar` }, () => [h(Ui5Title, { id: `${id.value}-table-title`, text: tableTitle.value })]))
/** A control that is not visible: the Grid renders its span as sapUiRespGridSpanInvisible around a hidden placeholder. */
const HiddenPlaceholder: FunctionalComponent<{ visible: boolean }> = () => h('span', { 'class': 'sapUiHiddenPlaceholder', 'aria-hidden': 'true' })
HiddenPlaceholder.props = ['visible']
/** The placeholder of an invisible control (RenderManager: span#sap-ui-invisible-{id}). */
const Invisible: FunctionalComponent<{ for: string }> = props => h('span', { 'id': `sap-ui-invisible-${props.for}`, 'class': 'sapUiHiddenPlaceholder', 'aria-hidden': 'true' })
Invisible.props = ['for']

// ResponsivePaddingsEnablement (header, the IconTabHeader, the content container and the footer): S < 600px <= M < 1024px <= L < 1440px <= XL.
const dialogWidth = ref(0)
const paddingClass = computed(() => dialogWidth.value ? `sapUi-Std-Padding${dialogWidth.value < 600 ? 'S' : dialogWidth.value < 1024 ? 'M' : dialogWidth.value < 1440 ? 'L' : 'XL'}` : '')
let resizeObserver: ResizeObserver | null = null
// ValueHelpDialog#onAfterRendering: the table first renders with a fixed row count, then the dialog keeps that height
// (70% for multiple conditions only) and the table switches to the Auto row mode (5 rows at least on desktop).
const measuredContentHeight = ref<string | null>(null)
const tableRowMode = computed<Ui5TableRowMode>(() => measuredContentHeight.value ? { type: 'Auto', minRowCount: 5 } : { type: 'Fixed', rowCount: 10 })
watch(open, (shown) => {
  resizeObserver?.disconnect()
  resizeObserver = null
  if (shown)
    measuredContentHeight.value = null
}, { immediate: true })
/** Dialog afterOpen (ValueHelpDialog#onAfterRendering): the responsive paddings and the content height of the first rendering. */
function onAfterOpen() {
  const dialog = document.getElementById(id.value)
  if (!dialog || !open.value)
    return
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(() => dialogWidth.value = dialog.offsetWidth)
    resizeObserver.observe(dialog)
  }
  dialogWidth.value = dialog.offsetWidth
  if (isPhone)
    return
  if (props.supportRangesOnly && (props.maxExcludeRanges === '-1' || props.maxIncludeRanges === '-1'))
    measuredContentHeight.value = '70%'
  else
    measuredContentHeight.value = `${document.getElementById(`${id.value}-scroll`)?.clientHeight ?? 0}px`
}
onBeforeUnmount(() => resizeObserver?.disconnect())
const contentHeight = computed(() => props.contentHeight || measuredContentHeight.value || '')
function between(row: ConditionRow) {
  return toRange(row).operation === 'BT'
}
/** The value fields of a row: value1 (hidden for Empty), and for between value2 after the hidden placeholder. */
/**
 * sap.ui.comp.p13n.P13nConditionPanel#_createConditionsFields / #_adjustValue1Span: the spans depend on whether there are
 * several key fields (the key field Select is shown).
 */
const conditionSpans = computed(() => keyFields.value.length > 1
  ? { operation: 'L3 M6 S10', between1: 'L3 M10 S10', value1: 'L5 M11 S10', value2: 'L2 M10 S10' }
  : { operation: 'XL3 L3 M3 S10', between1: 'XL4 L4 M4 S10', value1: 'XL8 L8 M8 S10', value2: 'XL4 L4 M4 S10' })
/** The value fields of a row: value1 (hidden for Empty), and for between value2 after the hidden placeholder. */
function valueFields(row: ConditionRow) {
  const isBetween = between(row)
  const spans = conditionSpans.value
  return [
    { which: 1 as const, id: `${id.value}-condition-${row.rowKey}-value1`, text: row.value1, state: row.state1, visible: !['Empty', 'NotEmpty'].includes(row.operation), span: isBetween ? spans.between1 : spans.value1, placeholder: isBetween ? text('CONDITIONPANEL_LABELFROM') : text('CONDITIONPANEL_LABELVALUE') },
    { which: 2 as const, id: `${id.value}-condition-${row.rowKey}-value2`, text: row.value2, state: row.state2, visible: true, span: spans.value2, placeholder: text('CONDITIONPANEL_LABELTO') },
  ]
}
function maxLength(row: ConditionRow) {
  return ui5ValueHelpMaxLength(keyFieldOf(row.keyField))
}
function booleanItems(row: ConditionRow) {
  const field = keyFieldOf(row.keyField)
  return field ? ui5ValueHelpBooleanItems(field) : []
}
/** ValueHelpDialog#_updateView DESKTOP_CONDITIONS_VIEW: OK also shows for the conditions only dialog. */
const okVisible = computed(() => isPhone ? phoneButtons.value.ok : props.supportMultiselect || (props.supportRangesOnly && conditionsShown.value))
defineExpose<Ui5ValueHelpDialogPublicApi>({
  update: syncTableSelection,
  getTable: () => table.value,
  getTableAsync: () => nextTick().then(() => table.value),
})
</script>

<template>
  <Ui5Dialog
    :id="id"
    v-model:open="open"
    class="compValueHelpDialog sapUiResponsivePadding--header sapUiResponsivePadding--subHeader sapUiResponsivePadding--content sapUiResponsivePadding--footer"
    :content-width="contentWidth"
    :content-height="contentHeight"
    :resizable="!isPhone"
    :draggable="!isPhone"
    :stretch="isPhone"
    :vertical-scrolling="false"
    :horizontal-scrolling="false"
    :aria-labelled-by="[`${id}-title`]"
    @after-open="onAfterOpen"
  >
    <template #customHeader>
      <Ui5Bar :id="`${id}-header`" class="sapContrastPlus" :class="[{ compValueHelpDialogHeaderNoBoxShadow: showTabs }, paddingClass]" design="Header" title-alignment="Auto" :content-left="headerLeft" :content-middle="headerContent" />
    </template>
    <div :id="`${id}-containersWrapper`" class="sapMFlexBox sapMVBox sapMFlexBoxJustifySpaceBetween sapMFlexBoxAlignItemsStart sapMFlexBoxWrapNoWrap sapMFlexBoxAlignContentStretch sapMFlexBoxBGTransparent" style="height: 100%; width: 100%;">
      <div :id="`${id}-navigationContainer`" class="sapMFlexBox sapMVBox sapMFlexBoxJustifyStart sapMFlexBoxAlignItemsStretch sapMFlexBoxWrapNoWrap sapMFlexBoxAlignContentStretch compVHNavigationContainer sapMFlexItemAlignAuto sapMFlexBoxBGTransparent sapMFlexItem" style="order: 0; flex: 0 0 auto; min-height: auto; min-width: auto; width: 100%;">
        <div v-if="showTabs" class="sapMFlexItemAlignAuto sapMFlexBoxBGTransparent sapMFlexItem" style="order: 0; flex: 0 0 auto; min-height: auto; min-width: auto;">
          <Ui5IconTabBar :id="`${id}-navigation`" :expandable="false" :items="tabItems" :selected-key="tabKey" :_header-class="paddingClass" @update:selected-key="(key: string) => selectView(key as View)" />
        </div>
      </div>
      <div :id="`${id}-vbox`" class="sapMFlexBox sapMVBox sapMFlexBoxJustifyStart sapMFlexBoxAlignItemsStretch sapMFlexBoxWrapNoWrap sapMFlexBoxAlignContentStretch sapMFlexBoxBGTransparent compVHContentContainer sapMFlexItem" :class="paddingClass" style="height: 100%; width: 100%;">
        <!-- On a phone: the collective search box, the filter bar, the navigation list and the "Filters" link. -->
        <template v-if="isPhone">
          <Invisible :for="`${id}-selBox`" />
          <div v-if="$slots.filterBar" class="sapMFlexItemAlignAuto sapMFlexBoxBGTransparent sapMFlexItem" :class="{ sapUiHiddenPlaceholder: !phoneFilterBar?.visible }" style="order: 0; flex: 0 0 auto; min-height: auto; min-width: auto;">
            <slot name="filterBar" />
          </div>
          <div class="sapMFlexItemAlignAuto sapMFlexBoxBGTransparent sapMFlexItem" :class="{ sapUiHiddenPlaceholder: view !== 'PHONE_MAIN_VIEW' }" style="order: 0; flex: 0 0 auto; min-height: auto; min-width: auto;">
            <Ui5List v-if="view === 'PHONE_MAIN_VIEW'" :id="`${id}-navigation`" mode="None" background-design="Solid" width="100%">
              <template #itemControls>
                <Ui5StandardListItem v-if="listItemVisible" :id="`${id}-itemstable`" type="Navigation" :title="tabItems[0]!.text" @press="onNavigationItemPress('PHONE_LIST_VIEW')" />
                <Ui5StandardListItem v-if="conditionsItemVisible" :id="`${id}-ranges`" type="Navigation" :title="tabItems[1]!.text" @press="onNavigationItemPress('PHONE_CONDITIONS_VIEW')" />
              </template>
            </Ui5List>
            <Invisible v-else :for="`${id}-navigation`" />
          </div>
          <div class="sapMFlexItemAlignEnd sapMFlexBoxBGTransparent sapMFlexItem" :class="{ sapUiHiddenPlaceholder: !advancedSearchLinkVisible }" style="order: 0; flex: 0 0 auto; min-height: auto; min-width: auto;">
            <Ui5Link v-if="advancedSearchLinkVisible" :id="`${id}-advancedSearchLink`" class="compVHAdvancedSearchLink" :text="text('FILTER_BAR_ADV_FILTERS_DIALOG')" @press="updatePhoneView('PHONE_SEARCH_VIEW')" />
            <Invisible v-else :for="`${id}-advancedSearchLink`" />
          </div>
        </template>
        <div :id="`${id}-mainLayout`" class="sapMFlexBox sapMVBox sapMFlexBoxJustifyStart sapMFlexBoxAlignItemsStretch sapMFlexBoxWrapNoWrap sapMFlexBoxAlignContentStretch mainLayout sapMFlexItemAlignAuto sapMFlexBoxBGTransparent sapMFlexItem" style="order: 0; flex: 1 0 auto; min-height: auto; min-width: auto;">
          <!-- The phone table (sap.m.Table) on the list view. -->
          <div v-if="isPhone" class="sapMFlexItemAlignAuto sapMFlexBoxBGTransparent sapMFlexItem" :class="{ sapUiHiddenPlaceholder: view !== 'PHONE_LIST_VIEW' }" style="order: 0; flex: 1 0 auto; min-height: auto; min-width: auto;">
            <template v-if="view === 'PHONE_LIST_VIEW'">
              <slot name="table" :selected-keys="new Set(selectedItems.keys())" :set-selected="setSelected">
                <Ui5ResponsiveTable
                  v-if="rows && columns"
                  :id="`${id}-table`"
                  class="compValueHelpSmallMarginTop"
                  :rows="rows"
                  :row-key="itemKey"
                  :columns="phoneColumns"
                  :mode="supportMultiselect ? 'MultiSelect' : 'SingleSelectLeft'"
                  multi-select-mode="ClearAll"
                  growing
                  :selected-keys="phoneSelectedKeys"
                  @update:selected-keys="onPhoneSelectionChange"
                />
              </slot>
            </template>
            <Invisible v-else :for="`${id}-table`" />
          </div>
          <!-- Search and Select: the filter bar and the table. -->
          <template v-if="view === 'DESKTOP_LIST_VIEW'">
            <div v-if="$slots.filterBar" class="sapMFlexItemAlignAuto sapMFlexBoxBGTransparent sapMFlexItem" style="order: 0; flex: 0 1 auto; min-height: auto; min-width: auto;">
              <slot name="filterBar" />
            </div>
            <!-- SAPUI5 renders the Auto row mode table with height 0 in this flex item; a zero flex basis keeps the
                 item at the free height, which the GridTable Auto row mode measures. -->
            <div class="sapMFlexItemAlignAuto sapMFlexBoxBGTransparent sapMFlexItem" :style="measuredContentHeight ? 'order: 0; flex: 1 1 0px; min-height: 0px; min-width: auto;' : 'order: 0; flex: 1 0 auto; min-height: auto; min-width: auto;'">
              <slot name="table" :selected-keys="new Set(selectedItems.keys())" :set-selected="setSelected">
                <Ui5GridTable
                  v-if="hasDefaultTable"
                  :id="`${id}-table`"
                  ref="table"
                  class="compVHMainTable"
                  :rows="rows ?? undefined"
                  :binding="binding ?? undefined"
                  :model="model ?? undefined"
                  :rows-path="rowsPath || undefined"
                  :row-key="itemKey"
                  :column-definitions="columns ?? undefined"
                  :selection-mode="supportMultiselect ? 'MultiToggle' : 'Single'"
                  :selection-behavior="supportMultiselect ? 'RowSelector' : 'RowOnly'"
                  :row-mode="tableRowMode"
                  :extension="tableExtension"
                  :no-data="text('VALUEHELPDLG_TABLE_PRESSSEARCH')"
                  @selection-change="onTableSelectionChange"
                  @rows-updated="onRowsUpdated"
                />
              </slot>
            </div>
          </template>
          <!-- Define Conditions: the P13nFilterPanel / P13nConditionPanel of the range key fields. -->
          <div v-else-if="conditionsShown" class="sapMFlexItemAlignAuto sapMFlexBoxBGTransparent sapMFlexItem" style="order: 0; flex: 0 1 auto; min-height: auto; min-width: auto;">
            <Ui5Grid :id="`${id}-rangeFieldsGrid`" class="sapUiRespGridOverflowHidden" width="100%" default-span="L12 M12 S12" v-bind="noSpacing">
              <section :id="`${id}-filterPanel`" class="sapMFilterPanel">
                <div class="sapMFilterPanelContent sapMFilterPanelBG">
                  <div :id="`${id}-filterPanel-form`" class="sapUiSimpleForm">
                    <div :id="`${id}-filterPanel-form--Form`" class="sapUiForm sapUiFormLblColon sapUiFormM">
                      <div :id="`${id}-filterPanel-form--Layout`" class="sapUiFormResGrid sapUiFormBackgrTranslucent">
                        <Ui5Grid :id="`${id}-filterPanel-form--FC-NoHead--Grid`" class="sapUiFormResGridCont sapUiRespGridOverflowHidden" width="100%" default-span="XL12 L12 M12 S12" v-bind="noSpacing">
                          <section :id="`${id}-conditions`" class="sapMConditionPanel" :layout-data="{ span: 'XL12 L12 M12 S12', linebreak: true }">
                            <div class="sapMConditionPanelContent sapMConditionPanelBG">
                              <span :id="`${id}-conditions-field`" class="sapUiInvisibleText" aria-hidden="true">{{ text('CONDITIONPANEL_FIELD_LABEL') }}</span>
                              <span :id="`${id}-conditions-value`" class="sapUiInvisibleText" aria-hidden="true">{{ text('CONDITIONPANEL_FIELD_VALUE_ARIA_LABEL') }}</span>
                              <span :id="`${id}-conditions-operator`" class="sapUiInvisibleText" aria-hidden="true">{{ text('CONDITIONPANEL_OPERATOR_ARIA_LABEL') }}</span>
                              <span :id="`${id}-conditions-add`" class="sapUiInvisibleText" aria-hidden="true">{{ text('CONDITIONPANEL_ADD_SCREENREADER_DESCRIPTION') }}</span>
                              <span :id="`${id}-conditions-removeBtnInvisibleText`" class="sapUiInvisibleText" aria-hidden="true">{{ removeButtonText }}</span>
                              <Ui5Grid :id="`${id}-conditions-grid`" class="conditionRootGrid sapUiRespGridOverflowHidden" v-bind="noSpacing" default-span="XL12 L12 M12 S12">
                                <template v-for="(row, rowIndex) in conditions" :key="row.rowKey">
                                  <Ui5Grid :id="`${id}-condition-${row.rowKey}`" v-bind="rowSpacing" default-span="XL1 L1 M1 S1">
                                    <HiddenPlaceholder :visible="false" :layout-data="{ span: 'XL1 L1 M1 S1', ...hidden }" />
                                    <HiddenPlaceholder :visible="false" :layout-data="{ span: 'XL1 L1 M1 S1' }" />
                                    <Ui5Select
                                      v-if="keyFields.length > 1"
                                      :id="`${id}-condition-${row.rowKey}-keyField`"
                                      :model-value="row.keyField"
                                      :items="keyFields.map(field => ({ key: field.key, text: field.label ?? field.key }))"
                                      :aria-labelled-by="[`${id}-conditions-field`]"
                                      width="100%"
                                      :layout-data="{ span: 'XL3 L3 M5 S10' }"
                                      @update:model-value="(key: string) => onKeyFieldChange(row, key)"
                                    />
                                    <HiddenPlaceholder v-else :visible="false" :layout-data="{ span: 'XL3 L3 M5 S10', ...hidden }" />
                                    <HiddenPlaceholder :visible="false" :layout-data="{ span: 'XL1 L1 M1 S1' }" />
                                    <Ui5ComboBox
                                      :id="`${id}-condition-${row.rowKey}-operation`"
                                      :selected-key="row.operation"
                                      :items="operationItems(row.keyField, row)"
                                      :aria-labelled-by="[`${id}-conditions-operator`]"
                                      width="100%"
                                      :layout-data="{ span: conditionSpans.operation }"
                                      @update:selected-key="(key: string) => key && (row.operation = key)"
                                    />
                                    <template v-for="field in valueFields(row)" :key="field.which">
                                      <HiddenPlaceholder v-if="field.which === 2" :visible="false" :layout-data="{ span: 'XL1 L1 M10 S10', ...hidden }" />
                                      <template v-if="field.which === 1 || between(row)">
                                        <Ui5Select
                                          v-if="valueControl(row) === 'Select'"
                                          :id="field.id"
                                          :visible="field.visible"
                                          :model-value="field.text || '0'"
                                          :items="booleanItems(row)"
                                          :aria-labelled-by="[`${id}-conditions-value`]"
                                          width="100%"
                                          :layout-data="{ span: field.span }"
                                          @change="(key: string) => { row.value1 = key; row.state1 = null; removeTextRowKey = row.rowKey }"
                                        />
                                        <Ui5DatePicker
                                          v-else-if="valueControl(row) === 'DatePicker'"
                                          :id="field.id"
                                          :visible="field.visible"
                                          :value="field.text"
                                          :placeholder="field.placeholder"
                                          :value-state="field.state === null ? 'None' : 'Warning'"
                                          :value-state-text="field.state ?? ''"
                                          :aria-labelled-by="[`${id}-conditions-value`]"
                                          width="100%"
                                          :layout-data="{ span: field.span }"
                                          @change="(value: string, valid: boolean) => onPickerChange(row, field.which, value, valid)"
                                        />
                                        <Ui5TimePicker
                                          v-else-if="valueControl(row) === 'TimePicker'"
                                          :id="field.id"
                                          :visible="field.visible"
                                          :value="field.text"
                                          :placeholder="field.placeholder"
                                          :value-state="field.state === null ? 'None' : 'Warning'"
                                          :value-state-text="field.state ?? ''"
                                          :aria-labelled-by="[`${id}-conditions-value`]"
                                          width="100%"
                                          :layout-data="{ span: field.span }"
                                          @change="(value: string, valid: boolean) => onPickerChange(row, field.which, value, valid)"
                                        />
                                        <Ui5Input
                                          v-else
                                          :id="field.id"
                                          :visible="field.visible"
                                          :value="field.text"
                                          :placeholder="field.placeholder"
                                          :max-length="maxLength(row)"
                                          :value-state="field.state === null ? 'None' : 'Warning'"
                                          :value-state-text="field.state ?? ''"
                                          :aria-labelled-by="[`${id}-conditions-value`]"
                                          width="100%"
                                          :layout-data="{ span: field.span }"
                                          @change="(value: string) => onValueChange(row, field.which, value)"
                                        />
                                      </template>
                                    </template>
                                    <Ui5Button
                                      :id="`${id}-condition-${row.rowKey}-remove`"
                                      :icon="declineIcon"
                                      type="Transparent"
                                      :tooltip="text('CONDITIONPANEL_REMOVE_CONDITION_TOOLTIP')"
                                      :aria-labelled-by="[`${id}-conditions-removeBtnInvisibleText`]"
                                      :layout-data="{ span: 'XL1 L1 M1 S1' }"
                                      @press="removeCondition(row.rowKey)"
                                    />
                                    <Ui5Button
                                      v-if="rowIndex === conditions.length - 1 && canAddCondition"
                                      :id="`${id}-conditions-addButton`"
                                      class="conditionAddBtnFloatRight conditionAddBtnMarginTop"
                                      :text="text('VALUEHELPDLG_CONDITIONPANEL_ADD_CONDITION')"
                                      :aria-described-by="[`${id}-conditions-add`]"
                                      :layout-data="{ span: 'XL2 L3 M3 S3', indent: 'XL9 L8 M8 S7', linebreak: true }"
                                      @press="addCondition"
                                    />
                                  </Ui5Grid>
                                </template>
                              </Ui5Grid>
                            </div>
                          </section>
                        </Ui5Grid>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            </Ui5Grid>
          </div>
        </div>
        <!-- The selected items and conditions (ValueHelpDialog#_createTokenizer). -->
        <div v-if="isPhone && !(showTokens && view === 'PHONE_MAIN_VIEW')" class="sapMFlexItemAlignAuto sapMFlexBoxBGTransparent sapMFlexItem sapUiHiddenPlaceholder" style="order: 0; flex: 0 1 auto; min-height: auto; min-width: auto;">
          <Invisible :for="`${id}-tokenizerGrid`" />
        </div>
        <div v-else-if="showTokens" class="sapMFlexItemAlignAuto sapMFlexBoxBGTransparent sapMFlexItem" style="order: 0; flex: 0 1 auto; min-height: auto; min-width: auto;">
          <Ui5Grid :id="`${id}-tokenizerGrid`" class="compVHDBackground sapUiRespGridOverflowHidden" width="100%" default-span="L12 M12 S12" v-bind="noSpacing">
            <Ui5Panel :id="`${id}-tokenPanel`" class="compVHBackgroundTransparent compVHTokensPanel compValueHelpDialogTokens" :expandable="false" expanded width="auto">
              <template #headerToolbar>
                <Ui5Toolbar :id="`${id}-tokenizerPanelToolbar`" class="compVHTokenizerPanelToolbar">
                  <Ui5Title :id="`${id}-tokenizerPanelToolbarTitle`" class="compVHTokenizerPanelToolbarTitle" :text="tokensTitle" level="H2" />
                </Ui5Toolbar>
              </template>
              <Ui5Grid :id="`${id}-selItemsGrid`" class="sapUiRespGridOverflowHidden" width="100%" default-span="L12 M12 S12" v-bind="noSpacing">
                <span :id="`${id}-selectedTokenTitle`" class="sapUiInvisibleText" aria-hidden="true">{{ tokensTitle }}</span>
                <Ui5HorizontalLayout :id="`${id}-selItemsBox`" class="compVHTokenizerHLayout">
                  <Ui5Tokenizer
                    :id="`${id}-selectedTokens`"
                    class="compVHTokensDiv"
                    :tokens="dialogTokens.map(token => ({ key: token.key, text: token.text }))"
                    :aria-labelled-by="[`${id}-selectedTokenTitle`]"
                    @token-delete="onTokenDelete"
                  />
                  <Ui5Button
                    :id="`${id}-removeSelItems`"
                    class="compVHRemoveAllBtn"
                    type="Transparent"
                    :icon="declineIcon"
                    :tooltip="text('VALUEHELPVALDLG_REMOVETOKENS_TOOLTIP')"
                    :enabled="dialogTokens.length > 0"
                    :aria-described-by="[`${id}-selectedTokenTitle`]"
                    @press="removeAll"
                  />
                </Ui5HorizontalLayout>
              </Ui5Grid>
            </Ui5Panel>
          </Ui5Grid>
        </div>
      </div>
    </div>
    <template #footer>
      <Ui5Toolbar :id="`${id}-footer`" height="100%" class="sapMOTB sapMIBar sapMIBar-CTX sapMFooter-CTX sapMTBNoBorders sapContrast sapContrastPlus" :class="[paddingClass]">
        <span class="sapMTBSpacer sapMTBSpacerFlex sapMBarChild" />
        <template v-if="isPhone">
          <Ui5Button :id="`${id}-go`" class="sapMBarChild" :visible="phoneButtons.go" :text="text('VALUEHELPDLG_GO')" type="Emphasized" @press="filterBarApi?.search()" />
          <Ui5Button :id="`${id}-clear`" class="sapMBarChild" :visible="phoneButtons.clear" :text="text('VALUEHELPDLG_CLEAR')" @press="filterBarApi?.clear()" />
        </template>
        <Ui5Button :id="`${id}-ok`" class="sapMBarChild" :visible="okVisible" :text="text('VALUEHELPDLG_OK')" type="Emphasized" @press="takeOverValues" />
        <Ui5Button :id="`${id}-cancel`" class="sapMBarChild" :text="text('VALUEHELPDLG_CANCEL')" @press="cancel" />
      </Ui5Toolbar>
    </template>
  </Ui5Dialog>
  <!-- ValueHelpDialog#_validateRanges: MessageBox.show(VALUEHELPVALDLG_MESSAGE, WARNING, OK / Cancel). -->
  <Ui5Dialog
    v-if="validation"
    :id="`${id}-validation`"
    class="sapMMessageBox sapMMessageBoxWarning"
    type="Message"
    state="Warning"
    icon="sap-icon://warning"
    :title="text('VALUEHELPVALDLG_TITLE')"
    :open="true"
    @update:open="!$event && closeValidation(false)"
  >
    <Ui5Text :id="`${id}-validation-text`" class="sapMMsgBoxText" :text="text('VALUEHELPVALDLG_MESSAGE')" />
    <template #buttons>
      <Ui5Button :id="`${id}-validation-ok`" :text="text('MSGBOX_OK')" type="Emphasized" @press="closeValidation(true)" />
      <Ui5Button :id="`${id}-validation-cancel`" :text="text('MSGBOX_CANCEL')" @press="closeValidation(false)" />
    </template>
  </Ui5Dialog>
</template>
