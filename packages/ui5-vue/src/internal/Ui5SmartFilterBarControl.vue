<script setup lang="ts">
import type { ODataControlDescriptor } from '@ui5-vue/odata/controlMetadata'
import type { ODataControlValueHelpOption } from '@ui5-vue/odata/controlValueHelp'
import type { ODataFilterCondition } from '@ui5-vue/odata/filterConditions'
import type { ODataModel } from '@ui5-vue/odata/model'
import type { Ui5DynamicDateRangeValue } from '../ui5DynamicDateRange'
import type { Ui5MultiInputTokenUpdateEvent } from '../ui5MultiInput'
import type { Ui5SmartFilterBarControlConstructor, Ui5SmartFilterBarDateRangeValue, Ui5SmartFilterBarDisplayBehaviour, Ui5SmartFilterBarField } from '../ui5SmartFilterBar'
import { resolveODataEntityAnnotations } from '@ui5-vue/odata/controlMetadata'
import { requestODataControlValueHelp, resolveODataControlValueHelp } from '@ui5-vue/odata/controlValueHelp'
import { computed, onScopeDispose, ref, shallowRef, watch } from 'vue'
import Ui5ComboBox from '../Ui5ComboBox.vue'
import Ui5DatePicker from '../Ui5DatePicker.vue'
import Ui5DateRangeSelection from '../Ui5DateRangeSelection.vue'
import Ui5DateTimePicker from '../Ui5DateTimePicker.vue'
import Ui5DynamicDateRange from '../Ui5DynamicDateRange.vue'
import { getUi5FilterBarMessage } from '../ui5FilterBarMessages'
import { getUi5HistoryValuesStore } from '../ui5HistoryValues'
import Ui5Input from '../Ui5Input.vue'
import Ui5MultiComboBox from '../Ui5MultiComboBox.vue'
import Ui5MultiInput from '../Ui5MultiInput.vue'
import { createUi5PeriodDateFormat } from '../ui5PeriodDateFormat'
import Ui5Select from '../Ui5Select.vue'
import { UI5_DATE_RANGE_TYPE_WEEK_OPERATIONS, ui5SmartFilterBarDateRangeCustomOptions, ui5SmartFilterBarDateRangeOperations } from '../ui5SmartFilterBar'
import Ui5TimePicker from '../Ui5TimePicker.vue'
import { ui5ValueHelpItemText } from '../ui5ValueHelpDialog'

/** The Ui5MacroFilterBar field slot scope a SmartFilterBar control works with. */
export interface Ui5SmartFilterBarControlScope {
  controlId: string
  enabled: boolean
  value: string
  conditions: readonly ODataFilterCondition[]
  setValue: (value: string) => void
  setConditions: (next: ODataFilterCondition[]) => void
  openConditions: () => void
  pendingText: string
  setPendingText: (text: string) => void
  addToken: (text: string) => void
  tokens: Array<{ key: string, text: string }>
  removeTokens: (event: Ui5MultiInputTokenUpdateEvent) => void
  error: string
  showsValueHelp: boolean
}

/**
 * The filter control of a SmartFilterBar field (FilterProvider#_createControl): DatePicker, DateRangeSelection,
 * DateTimePicker, TimePicker, the value list ComboBox / MultiComboBox (ValueListProvider drop-down items "Description
 * (Key)"), the Edm.Boolean Select, the MultiInput with the value list type-ahead suggestions and the value help, or
 * an Input.
 */
const props = defineProps<{
  field: Ui5SmartFilterBarField
  control: Ui5SmartFilterBarControlConstructor
  scope: Ui5SmartFilterBarControlScope
  model?: ODataModel
  /** The drop-down / token display behaviour (FilterProvider default descriptionAndId); default the field's. */
  displayBehaviour?: Ui5SmartFilterBarDisplayBehaviour
  /** The key of the field's recently used values (HistoryValuesProvider: entity set and field). */
  historyKey?: string
  /** SmartFilterBar considerPresentationVariant: the value list UI.PresentationVariant sort order of the drop-down items. */
  considerPresentationVariant?: boolean
}>()

const descriptor = computed(() => props.field.descriptor)
const label = computed(() => props.field.label)
const valueState = computed(() => props.scope.error ? 'Error' : 'None')
const behaviour = computed(() => {
  const configured = props.displayBehaviour && props.displayBehaviour !== 'auto' ? props.displayBehaviour : props.field.displayBehaviour
  return configured && configured !== 'auto' ? configured : 'descriptionAndId'
})
function optionText(option: ODataControlValueHelpOption) {
  return ui5ValueHelpItemText(behaviour.value, option.key, option.description === undefined ? undefined : option.label)
}

// ValueListProvider drop-down items (ComboBox / MultiComboBox): the whole fixed value list.
const options = shallowRef<ODataControlValueHelpOption[]>([])
const dropDown = computed(() => props.control === 'ComboBox' || props.control === 'MultiComboBox')
watch([() => props.model, descriptor, dropDown], async ([model, field, isDropDown], _previous, onCleanup) => {
  if (!model || !isDropDown || !resolveODataControlValueHelp(field)) {
    options.value = []
    return
  }
  const controller = new AbortController()
  onCleanup(() => controller.abort())
  try {
    options.value = await requestODataControlValueHelp(model, field, { signal: controller.signal, limit: 1000, orderby: await dropDownOrder(model, field) })
  }
  catch {
    if (!controller.signal.aborted)
      options.value = []
  }
}, { immediate: true })
/**
 * ValueListProvider#_createDropDownTemplate sorter: the first SortOrder property of the value list
 * UI.PresentationVariant (ValueList PresentationVariantQualifier), else the key (id display behaviours) or the
 * description (descriptionOnly).
 */
async function dropDownOrder(model: ODataModel, field: ODataControlDescriptor): Promise<string | undefined> {
  const list = resolveODataControlValueHelp(field)
  if (!list)
    return undefined
  if (props.considerPresentationVariant !== false && (model.version === '2.0' || model.version === '4.0')) {
    try {
      const qualifier = (field.valueList as { PresentationVariantQualifier?: unknown } | undefined)?.PresentationVariantQualifier
      const annotations = await resolveODataEntityAnnotations({ version: model.version === '2.0' ? 2 : 4, model: model as never, path: `/${list.collection}` })
      const term = `com.sap.vocabularies.UI.v1.PresentationVariant${typeof qualifier === 'string' && qualifier ? `#${qualifier}` : ''}`
      const variant = (annotations[`@${term}`] ?? annotations[term]) as { SortOrder?: Array<Record<string, unknown>> } | undefined
      const sort = variant?.SortOrder?.[0]
      const property = sort ? (sort.Property as Record<string, unknown> | string | undefined) : undefined
      const path = typeof property === 'string' ? property : (property?.$PropertyPath ?? property?.PropertyPath) as string | undefined
      if (path) {
        const descending = sort?.Descending === true || (sort?.Descending as { Bool?: string } | undefined)?.Bool === 'true'
        return `${path}${descending ? ' desc' : ''}`
      }
    }
    catch {
      // Without the value list annotations the default order applies.
    }
  }
  return behaviour.value === 'descriptionOnly' && list.label !== list.key ? list.label : list.key
}
const dropDownItems = computed(() => options.value.map(option => ({ key: option.key, text: optionText(option) })))

// The Edm.Boolean Select (FilterProvider: NO_BOOLEAN_VALUE_SELECTED, then false / true formatted by the type).
const booleanItems = computed(() => [
  { key: '', text: getUi5FilterBarMessage('NO_BOOLEAN_VALUE_SELECTED') },
  { key: 'false', text: 'No' },
  { key: 'true', text: 'Yes' },
])

// The MultiComboBox keys: the EQ conditions.
// A stable array (same keys, same array): the slot scope is new on every render of the filter bar.
let lastKeys: string[] = []
const selectedKeys = computed(() => {
  const keys = props.scope.conditions.filter(condition => condition.operator === 'EQ' && !condition.exclude).map(condition => condition.value)
  if (keys.length !== lastKeys.length || keys.some((key, index) => key !== lastKeys[index]))
    lastKeys = keys
  return lastKeys
})
function setSelectedKeys(keys: string[]) {
  const current = selectedKeys.value
  if (keys.length === current.length && keys.every((key, index) => key === current[index]))
    return
  props.scope.setConditions(keys.map(key => ({ operator: 'EQ', value: key, label: dropDownItems.value.find(item => item.key === key)?.text })))
}

// The DateRangeSelection: one between condition of ISO dates.
const range = computed(() => props.scope.conditions.find(condition => condition.operator === 'BT'))
function isoDate(date: Date | null | undefined) {
  if (!date)
    return ''
  const pad = (value: number) => String(value).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}
/** A filter date value (yyyy-MM-dd, or the ISO date-time of a local-midnight Date) as a local date. */
function localDate(value: string | undefined) {
  if (!value)
    return null
  if (value.includes('T')) {
    const date = new Date(value)
    return Number.isNaN(date.getTime()) ? null : new Date(date.getFullYear(), date.getMonth(), date.getDate())
  }
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value)
  return match ? new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])) : null
}
function localIsoDate(value: string) {
  return isoDate(localDate(value))
}
const pad2 = (part: number) => String(part).padStart(2, '0')
/** An ISO date-time filter value (a local DateTimePicker / TimePicker Date) in the picker value format. */
function localDateTime(value: string) {
  const date = value.includes('Z') || /[+-]\d{2}:\d{2}$/.test(value) ? new Date(value) : null
  return date && !Number.isNaN(date.getTime()) ? `${isoDate(date)}T${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}` : value
}
function localTime(value: string) {
  const date = value.includes('T') ? new Date(value) : null
  return date && !Number.isNaN(date.getTime()) ? `${pad2(date.getHours())}:${pad2(date.getMinutes())}:${pad2(date.getSeconds())}` : value
}
function onRangeChange(_value: string, valid: boolean, _event?: Event, from?: Date | null, to?: Date | null) {
  if (!valid)
    return
  props.scope.setConditions(from ? [{ operator: 'BT', value: isoDate(from), endValue: isoDate(to ?? from) }] : [])
}

// The MultiInput type-ahead (ValueListProvider suggestion rows): the value list rows matching the typed text.
const valueList = computed(() => resolveODataControlValueHelp(descriptor.value))
/** ControlConfiguration hasTypeAhead: the value list suggestions. */
const typeAhead = computed(() => Boolean(valueList.value) && props.field.hasTypeAhead)
const suggestions = shallowRef<ODataControlValueHelpOption[]>([])
// The recently used values (HistoryValuesProvider, ControlConfiguration historyEnabled) with a history store.
const history = shallowRef<Array<{ key: string, text: string }>>([])
function historyStore() {
  return props.field.historyEnabled && props.historyKey ? getUi5HistoryValuesStore() : null
}
function recordHistory(entries: Array<{ key: string, text: string }>) {
  if (entries.length)
    historyStore()?.setFieldData(props.historyKey!, entries)
}
defineExpose({ recordHistory })
const suggestionColumns = computed(() => valueList.value
  ? [{ property: 'key', label: label.value }, ...(valueList.value.label !== valueList.value.key ? [{ property: 'description', label: valueList.value.label }] : [])]
  : [])
/** A suggestion group header (ValueListProvider HEADER_GROUPS: Recently Used, Others). */
function groupHeader(id: string, title: string) {
  return { id, title, key: '', description: '', isA: (type: string) => type === 'sap.m.GroupHeaderListItem' }
}
const suggestionRows = computed(() => {
  const rows = suggestions.value.map(option => ({ id: option.key, key: option.key, description: option.description === undefined ? '' : option.label }))
  if (!history.value.length)
    return rows
  const keys = new Set(history.value.map(entry => entry.key))
  return [
    groupHeader('__recentlyUsed', getUi5FilterBarMessage('VALUELIST_RECENTLY_USED_TITLE')),
    ...history.value.map(entry => ({ id: entry.key, key: entry.key, description: suggestions.value.find(option => option.key === entry.key)?.label ?? entry.text })),
    ...(rows.some(row => !keys.has(row.key)) ? [groupHeader('__others', getUi5FilterBarMessage('VALUELIST_OTHERS_TITLE')), ...rows.filter(row => !keys.has(row.key))] : []),
  ]
})
let suggestController: AbortController | null = null
onScopeDispose(() => suggestController?.abort())
const suggestText = ref('')
async function onSuggest(event: { suggestValue: string }) {
  suggestText.value = event.suggestValue
  const typed = event.suggestValue.toLowerCase()
  history.value = (historyStore()?.getFieldData(props.historyKey!) ?? []).filter(entry => !typed || entry.key.toLowerCase().includes(typed) || entry.text.toLowerCase().includes(typed))
  suggestController?.abort()
  if (!props.model || !valueList.value || !event.suggestValue) {
    suggestions.value = []
    return
  }
  const controller = new AbortController()
  suggestController = controller
  try {
    const result = await requestODataControlValueHelp(props.model, descriptor.value, { query: event.suggestValue, signal: controller.signal, limit: 10 })
    if (!controller.signal.aborted)
      suggestions.value = result
  }
  catch {
    if (!controller.signal.aborted)
      suggestions.value = []
  }
}
/** A selected suggestion becomes an EQ token "Description (Key)". */
function onSuggestionSelected(event: { selectedRow?: unknown }) {
  const row = event.selectedRow as { key?: string, id?: string } | undefined
  const key = row?.key ?? row?.id
  const option = suggestions.value.find(entry => entry.key === key)
  const historyEntry = history.value.find(entry => entry.key === key)
  if (!option && !historyEntry)
    return
  const text = option ? optionText(option) : historyEntry!.text
  if (!props.scope.conditions.some(condition => condition.operator === 'EQ' && !condition.exclude && condition.value === key))
    props.scope.setConditions([...props.scope.conditions, { operator: 'EQ', value: key!, label: text, item: true }])
  recordHistory([{ key: key!, text }])
  props.scope.setPendingText('')
  suggestions.value = []
}

// DateRangeType: the DynamicDateRange of the condition type's operations (NODATE and the "last / next n weeks" as
// custom options); the staged value is the DynamicDateRange value as JSON with ISO dates.
const dateRangeOperations = computed(() => ui5SmartFilterBarDateRangeOperations(props.field))
const dateRangeStandardOptions = computed(() => dateRangeOperations.value.filter(key => key !== 'NODATE' && !UI5_DATE_RANGE_TYPE_WEEK_OPERATIONS.includes(key)))
const dateRangeCustomOptions = computed(() => ui5SmartFilterBarDateRangeCustomOptions(dateRangeOperations.value))
const dateRangeValue = computed<Ui5DynamicDateRangeValue | null>(() => {
  if (props.control !== 'DynamicDateRange' || !props.scope.value)
    return null
  try {
    const value = JSON.parse(props.scope.value) as Ui5SmartFilterBarDateRangeValue
    return { operator: value.operator, values: value.values.map(entry => typeof entry === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(entry) ? new Date(entry) : entry) }
  }
  catch {
    return null
  }
})
function onDateRangeChange(value: Ui5DynamicDateRangeValue | null) {
  props.scope.setValue(value ? JSON.stringify({ operator: value.operator, values: value.values.map(entry => entry instanceof Date ? entry.toISOString() : entry) }) : '')
}

// A fiscal / calendar period Input (FiscalDate / CalendarDate type): the locale display format, parsed and validated on change.
const periodFormat = computed(() => props.field.periodType ? createUi5PeriodDateFormat(props.field.periodType, (typeof document !== 'undefined' ? document.documentElement.lang : '') || 'en') : null)
const periodError = ref('')
const periodText = ref<string | null>(null)
watch(() => props.scope.value, () => {
  periodText.value = null
  periodError.value = ''
})
const periodDisplay = computed(() => periodText.value ?? periodFormat.value?.format(props.scope.value) ?? props.scope.value)
function onPeriodChange(text: string) {
  const format = periodFormat.value!
  const value = format.parse(text.trim())
  if (value === null) {
    periodError.value = ''
    props.scope.setValue('')
    return
  }
  if (!format.validate(value)) {
    periodText.value = text
    periodError.value = format.errorMessage()
    return
  }
  periodError.value = ''
  periodText.value = null
  props.scope.setValue(value)
}
</script>

<template>
  <Ui5DatePicker
    v-if="control === 'DatePicker'"
    :id="scope.controlId"
    :model-value="localIsoDate(scope.value)"
    value-format="yyyy-MM-dd"
    :required="field.isMandatory"
    :aria-label="label"
    :value-state="valueState"
    :value-state-text="scope.error"
    :enabled="scope.enabled"
    width="100%"
    @update:model-value="scope.setValue($event ?? '')"
  />
  <Ui5DateRangeSelection
    v-else-if="control === 'DateRangeSelection'"
    :id="scope.controlId"
    :date-value="localDate(range?.value)"
    :second-date-value="localDate(range?.endValue)"
    :required="field.isMandatory"
    :aria-label="label"
    :value-state="valueState"
    :value-state-text="scope.error"
    :enabled="scope.enabled"
    width="100%"
    @change="onRangeChange"
  />
  <Ui5DateTimePicker
    v-else-if="control === 'DateTimePicker'"
    :id="scope.controlId"
    :model-value="localDateTime(scope.value)"
    value-format="yyyy-MM-ddTHH:mm:ss"
    :required="field.isMandatory"
    :aria-label="label"
    :value-state="valueState"
    :value-state-text="scope.error"
    :enabled="scope.enabled"
    width="100%"
    @update:model-value="scope.setValue($event ?? '')"
  />
  <Ui5TimePicker
    v-else-if="control === 'TimePicker'"
    :id="scope.controlId"
    :model-value="localTime(scope.value)"
    value-format="HH:mm:ss"
    display-format="medium"
    :required="field.isMandatory"
    :aria-label="label"
    :value-state="valueState"
    :value-state-text="scope.error"
    :enabled="scope.enabled"
    width="100%"
    @update:model-value="scope.setValue($event ?? '')"
  />
  <Ui5ComboBox
    v-else-if="control === 'ComboBox'"
    :id="scope.controlId"
    :selected-key="scope.value"
    :items="dropDownItems"
    :required="field.isMandatory"
    :aria-label="label"
    :value-state="valueState"
    :value-state-text="scope.error"
    :enabled="scope.enabled"
    width="100%"
    @update:selected-key="scope.setValue($event ?? '')"
  />
  <Ui5MultiComboBox
    v-else-if="control === 'MultiComboBox'"
    :id="scope.controlId"
    :selected-keys="selectedKeys"
    :items="dropDownItems"
    :required="field.isMandatory"
    :aria-label="label"
    :value-state="valueState"
    :value-state-text="scope.error"
    :enabled="scope.enabled"
    width="100%"
    @update:selected-keys="setSelectedKeys"
  />
  <Ui5Select
    v-else-if="control === 'Select'"
    :id="scope.controlId"
    :model-value="scope.value"
    :items="booleanItems"
    :required="field.isMandatory"
    :aria-label="label"
    :enabled="scope.enabled"
    width="100%"
    @update:model-value="scope.setValue($event ?? '')"
  />
  <Ui5DynamicDateRange
    v-else-if="control === 'DynamicDateRange'"
    :id="scope.controlId"
    :value="dateRangeValue"
    :standard-options="dateRangeStandardOptions"
    :options="dateRangeCustomOptions"
    :required="field.isMandatory"
    :aria-label="label"
    :value-state="valueState"
    :value-state-text="scope.error"
    :enabled="scope.enabled"
    width="100%"
    @update:value="onDateRangeChange"
  />
  <Ui5Input
    v-else-if="periodFormat && control === 'Input'"
    :id="scope.controlId"
    :value="periodDisplay"
    :placeholder="periodFormat.pattern"
    :required="field.isMandatory"
    :aria-label="label"
    :value-state="periodError ? 'Error' : valueState"
    :value-state-text="periodError || scope.error"
    :enabled="scope.enabled"
    width="100%"
    @change="onPeriodChange"
  />
  <Ui5MultiInput
    v-else-if="control === 'MultiInput'"
    :id="scope.controlId"
    :value="scope.pendingText"
    :tokens="scope.tokens"
    :required="field.isMandatory"
    :aria-label="label"
    :enabled="scope.enabled"
    :show-value-help="scope.showsValueHelp"
    :show-suggestion="typeAhead"
    :suggestion-columns="suggestionColumns"
    :suggestion-rows="suggestionRows"
    :value-state="valueState"
    :value-state-text="scope.error"
    width="100%"
    @input="scope.setPendingText($event)"
    @update:value="scope.setPendingText($event)"
    @suggest="onSuggest"
    @suggestion-item-selected="onSuggestionSelected"
    @submit="scope.addToken($event.value)"
    @token-update="scope.removeTokens($event)"
    @value-help-request="scope.openConditions()"
  />
  <Ui5Input
    v-else
    :id="scope.controlId"
    :value="scope.value"
    :required="field.isMandatory"
    :aria-label="label"
    :value-state="valueState"
    :value-state-text="scope.error"
    :enabled="scope.enabled"
    width="100%"
    value-live-update
    @update:value="scope.setValue($event)"
  />
</template>
