<script setup lang="ts">
import type { ODataControlDescriptor } from '@ui5-vue/odata/controlMetadata'
import type { ODataFilterCondition, ODataFilterConditions } from '@ui5-vue/odata/filterConditions'
import type { ODataModel } from '@ui5-vue/odata/model'
import type { Ui5FilterBarDialogClosedEvent, Ui5FilterBarFilterChangeEvent } from './ui5FilterBar'
import type { Ui5MultiInputTokenUpdateEvent } from './ui5MultiInput'
import type { ODataTableSettingsState, useODataTableSettings } from './useODataTableSettings'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { resolveODataControlValueHelp } from '@ui5-vue/odata/controlValueHelp'
import { draftEditingStatusOptions } from '@ui5-vue/odata/draftStatus'
import { copyFilterConditions, filterConditionOptions, formatFilterConditionToken, getFilterFieldConditions, simpleFilterCondition, validateFilterConditions } from '@ui5-vue/odata/filterConditions'
import { computed, onScopeDispose, ref, shallowRef, useId, useSlots, watch } from 'vue'
import Ui5DatePicker from './Ui5DatePicker.vue'
import { useUi5DraftStatusMessages } from './ui5DraftStatusMessages'
import Ui5FilterBar from './Ui5FilterBar.vue'
import Ui5FilterGroupItem from './Ui5FilterGroupItem.vue'
import Ui5Input from './Ui5Input.vue'
import { ui5FilterConditionsDialog } from './ui5LazyComponents'
import { useUi5MacroFilterBarMessages } from './ui5MacroFilterBarMessages'
import Ui5MultiInput from './Ui5MultiInput.vue'
import Ui5SearchField from './Ui5SearchField.vue'
import Ui5Select from './Ui5Select.vue'
import { useUi5LazyComponent } from './useUi5LazyComponent'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<{
  fields: readonly ODataControlDescriptor[]
  availableFields?: readonly ODataControlDescriptor[]
  adaptFilters?: boolean
  settings: ReturnType<typeof useODataTableSettings>
  model?: ODataModel
  liveMode?: boolean
  basicSearch?: boolean
  searchText?: string
  busy?: boolean
  useSelectedFields?: boolean
  /** The FilterBar toolbar (Ui5SmartFilterBar); the Fiori list report uses the filter bar layout without it. */
  useToolbar?: boolean
  /** The FilterGroupItem group of a filter path (default: the basic group). */
  fieldGroups?: Readonly<Record<string, { name: string, title?: string }>>
  /** Internal (Ui5SmartFilterBar): the id of the FilterBar. */
  filterBarId?: string
  /** The basic search field shows its search button (SmartFilterBar); the list report hides it. */
  basicSearchButton?: boolean
  /** Internal (Ui5SmartFilterBar): the control id of a filter path (FilterProvider#_createFilterControlId). */
  controlIds?: Readonly<Record<string, string>>
  /** FilterBar showGoOnFB (hidden in live mode). */
  showGoOnFB?: boolean
  /** FilterBar showClearOnFB (the list report shows Clear; a SmartFilterBar hides it by default). */
  showClearOnFB?: boolean
  /** Internal (Ui5SmartFilterBar): the Go button calls this instead of applying the filters (SmartFilterBar#search). */
  searchHandler?: (() => void) | null
}>(), { searchText: 'Go', useSelectedFields: true, useToolbar: false, fieldGroups: () => ({}), filterBarId: undefined, controlIds: () => ({}), basicSearchButton: false, showGoOnFB: true, showClearOnFB: true, searchHandler: null })
const emit = defineEmits<{ search: [values: Readonly<Record<string, string>>], conditionsChange: [conditions: ODataFilterConditions] }>()
const messages = useUi5MacroFilterBarMessages()
const language = useUi5LocaleLanguage()
const draftStatusMessages = useUi5DraftStatusMessages()
const draftOptions = computed(() => {
  const labels: Record<string, string> = {
    '': messages.value.all,
    'ownDraft': draftStatusMessages.value.ownDraft,
    'locked': draftStatusMessages.value.lockedByOther,
    'unsaved': draftStatusMessages.value.unsavedByOther,
    'unchanged': draftStatusMessages.value.unchanged,
    'saved': draftStatusMessages.value.savedOnly,
  }
  const options = (mode: 'basic' | 'full') => draftEditingStatusOptions(mode).map(({ key, text }) => ({ key, text: labels[key] ?? text }))
  return { basic: options('basic'), full: options('full') }
})
const id = useId()
const slots = useSlots()
const values = ref<Record<string, string>>({})
const basicSearchText = ref('')
const conditions = ref<ODataFilterConditions>({})
const pendingText = ref<Record<string, string>>({})
const inputErrors = ref<Record<string, string>>({})
const activeField = shallowRef<ODataControlDescriptor>()
const conditionsOpen = shallowRef(false)
// The built-in condition dialog (no valueHelp slot) loads with its first open and opens once mounted.
const { component: conditionsDialog, mounted: onConditionsDialogMounted, ready: conditionsDialogReady } = useUi5LazyComponent(ui5FilterConditionsDialog, () => conditionsOpen.value && !slots.valueHelp)
const adaptOpen = shallowRef(false)
const filterable = (field: ODataControlDescriptor) => !field.hidden && !field.hiddenFilter && field.filterable !== false
const available = computed(() => {
  const catalog = new Map<string, ODataControlDescriptor>()
  for (const field of [...props.fields, ...(props.availableFields ?? [])]) {
    if (filterable(field) && !catalog.has(field.path))
      catalog.set(field.path, field)
  }
  return catalog
})
const requiredPaths = computed(() => [...available.value.values()].filter(field => field.filterRequired).map(field => field.path))
const defaultPaths = computed(() => [...new Set([...props.fields.filter(filterable).map(field => field.path), ...requiredPaths.value])])
const selectedPaths = computed(() => [...new Set([...(props.useSelectedFields ? props.settings.filterFieldPaths.value ?? defaultPaths.value : defaultPaths.value), ...requiredPaths.value])])
const fields = computed(() => selectedPaths.value.flatMap((path) => {
  const field = available.value.get(path)
  return field ? [field] : []
}))
/** The FilterGroupItems: the filters on the filter bar (in their order), then the other filters of the catalog. */
const filterItems = computed(() => {
  const shown = new Set(fields.value.map(field => field.path))
  return [...fields.value.map(field => ({ field, visible: true })), ...[...available.value.values()].filter(field => !shown.has(field.path)).map(field => ({ field, visible: false }))]
})
const hiddenFilterCount = computed(() => {
  const shown = new Set(fields.value.map(field => field.path))
  return [...props.settings.filteredPaths.value].filter(path => available.value.has(path) && !shown.has(path)).length
})
const booleanValues = computed(() => [{ key: '', text: messages.value.all }, { key: 'true', text: messages.value.yes }, { key: 'false', text: messages.value.no }])
let pendingSearch: ReturnType<typeof setTimeout> | undefined
let applyingFilters = false

function cancelLiveSearch() {
  clearTimeout(pendingSearch)
  pendingSearch = undefined
}

onScopeDispose(cancelLiveSearch)
watch(() => props.liveMode, (liveMode) => {
  cancelLiveSearch()
  if (liveMode)
    publishStagedFilters(false)
})
watch(() => [props.settings.filterValues.value, props.settings.filterConditions.value, props.settings.searchText.value] as const, ([applied, structured, text]) => {
  if (applyingFilters)
    return
  cancelLiveSearch()
  values.value = { ...applied }
  basicSearchText.value = text
  conditions.value = copyFilterConditions(structured)
  pendingText.value = {}
  inputErrors.value = {}
}, { immediate: true, flush: 'sync' })

function publishFilters(nextValues: Record<string, string>, nextConditions: ODataFilterConditions) {
  applyingFilters = true
  try {
    props.settings.setFilters(nextValues, nextConditions)
    if (props.basicSearch)
      props.settings.setSearchText(basicSearchText.value)
  }
  finally {
    applyingFilters = false
  }
  emit('conditionsChange', copyFilterConditions(nextConditions))
  emit('search', { ...nextValues })
}

function scheduleLiveSearch() {
  if (!props.liveMode)
    return
  cancelLiveSearch()
  pendingSearch = setTimeout(() => {
    pendingSearch = undefined
    publishStagedFilters(false)
  }, 250)
}

function setValue(path: string, value: string) {
  values.value = { ...values.value, [path]: value }
  delete conditions.value[path]
  delete inputErrors.value[path]
  scheduleLiveSearch()
}

function setBasicSearchText(value: string) {
  basicSearchText.value = value
  scheduleLiveSearch()
}

/**
 * FilterProvider#_getControlConstructor: a non-date interval filter is an Input (with the value help) whose text is
 * "low-high" or one value (FormatUtil.parseFilterNumericIntervalData).
 */
function usesIntervalInput(field: ODataControlDescriptor) {
  return field.filterExpression === 'SingleRange' && !isDateField(field)
}
function isDateField(field: ODataControlDescriptor) {
  return field.edmType === 'Edm.Date' || field.edmType === 'Edm.DateTimeOffset' || (field.edmType === 'Edm.DateTime')
}
function intervalText(field: ODataControlDescriptor) {
  const criteria = stagedConditions(field)
  const range = criteria.find(condition => condition.operator === 'BT')
  if (range)
    return `${range.value}-${range.endValue ?? ''}`
  return pendingText.value[field.path] ?? criteria[0]?.value ?? ''
}
function setIntervalText(field: ODataControlDescriptor, text: string) {
  const match = /^\s*(-?\d+(?:[.,]\d+)?)\s*-\s*(-?\d+(?:[.,]\d+)?)\s*$/.exec(text)
  if (match)
    updateConditions(field.path, [{ operator: 'BT', value: match[1]!, endValue: match[2]! }])
  else if (text.trim())
    updateConditions(field.path, [{ operator: 'EQ', value: text.trim() }])
  else
    updateConditions(field.path, [])
}

function usesTokens(field: ODataControlDescriptor) {
  return !!conditions.value[field.path]?.length || hasValueHelp(field) || (field.edmType !== 'Edm.Boolean' && field.filterExpression !== 'SingleValue')
}

/** The filters with a value: the Adapt Filters button count (FilterBar#_getFiltersWithValuesCount). */
function filtersWithValues() {
  return [...props.settings.filteredPaths.value].filter(path => available.value.has(path))
}

const filterBar = ref<InstanceType<typeof Ui5FilterBar> | null>(null)
/** The Adapt Filters dialog of the filter bar (a custom adaptFilters slot replaces it). */
function openAdaptFilters() {
  if (slots.adaptFilters)
    adaptOpen.value = true
  else
    filterBar.value?.showAdaptFilterDialog()
}
/** The staged values when the dialog opens: Cancel restores them (FilterBar#_cancelFilterDialog). */
let dialogSnapshot: { values: Record<string, string>, conditions: ODataFilterConditions, pendingText: Record<string, string> } | null = null
function onFiltersDialogBeforeOpen() {
  dialogSnapshot = { values: { ...values.value }, conditions: copyFilterConditions(conditions.value), pendingText: { ...pendingText.value } }
}
function onFiltersDialogCancel() {
  if (!dialogSnapshot)
    return
  values.value = dialogSnapshot.values
  conditions.value = dialogSnapshot.conditions
  pendingText.value = dialogSnapshot.pendingText
  inputErrors.value = {}
  dialogSnapshot = null
}
/** A filter removed in the dialog loses its value (FilterBar#_clearFieldValue). */
function onFilterChange(event: Ui5FilterBarFilterChangeEvent) {
  const path = event.filterItem?.name
  if (!event.deleted || !path)
    return
  values.value = Object.fromEntries(Object.entries(values.value).filter(([key]) => key !== path))
  conditions.value = copyFilterConditions(Object.fromEntries(Object.entries(conditions.value).filter(([key]) => key !== path)))
  delete pendingText.value[path]
  delete inputErrors.value[path]
  scheduleLiveSearch()
}
/**
 * FilterBar registerFetchData: the staged filter bar values (not only the applied ones), as a page variant stores
 * them (SmartFilterBar#fetchVariant).
 */
function fetchFilterData(): Pick<ODataTableSettingsState, 'filters' | 'conditions' | 'searchText'> {
  const staged = copyFilterConditions(conditions.value)
  const text = basicSearchText.value.trim()
  return {
    filters: Object.fromEntries(Object.entries(values.value).filter(([, value]) => value.trim()).sort(([a], [b]) => a.localeCompare(b))),
    ...(Object.keys(staged).length ? { conditions: staged } : {}),
    ...(props.basicSearch && text ? { searchText: text } : {}),
  }
}
/** FilterBar registerApplyData: a variant's filter data becomes the staged filter bar values. */
function applyFilterData(data: unknown) {
  const state = (data && typeof data === 'object' ? data : {}) as Partial<ODataTableSettingsState>
  cancelLiveSearch()
  values.value = { ...(state.filters ?? {}) }
  conditions.value = copyFilterConditions(state.conditions ?? {})
  if (props.basicSearch)
    basicSearchText.value = state.searchText ?? ''
  pendingText.value = {}
  inputErrors.value = {}
}
/** FilterBar#fetchVariant of the filter bar (beforeVariantFetch, the filter visibility and the staged values). */
function fetchVariant() {
  return filterBar.value?.fetchVariant() ?? null
}
/** The typed texts of the token fields (not yet tokens): the "value" of SmartFilterBar filter data. */
function fetchPendingText(): Readonly<Record<string, string>> {
  return { ...pendingText.value }
}
/** Sets the staged values (SmartFilterBar#setFilterData). */
function applyStagedState(state: { values: Readonly<Record<string, string>>, conditions: Readonly<ODataFilterConditions>, pendingText?: Readonly<Record<string, string>>, searchText?: string }) {
  cancelLiveSearch()
  values.value = { ...state.values }
  conditions.value = copyFilterConditions(state.conditions)
  pendingText.value = { ...(state.pendingText ?? {}) }
  if (props.basicSearch && state.searchText !== undefined)
    basicSearchText.value = state.searchText
  inputErrors.value = {}
  scheduleLiveSearch()
}
/** The required filters without a value (SmartFilterBar#validateMandatoryFields). */
function missingRequiredFilters() {
  return [...available.value.values()].filter(field => field.filterRequired && !getFilterFieldConditions(field, values.value, conditions.value).length && !pendingText.value[field.path]?.trim()).map(field => field.path)
}
/** The filters in an error state (SmartFilterBar#_setFocusOnFirstErroneousField). */
function errorPaths() {
  return Object.keys(inputErrors.value)
}
defineExpose({ fetchFilterData, applyFilterData, fetchVariant, fetchPendingText, applyStagedState, missingRequiredFilters, errorPaths, apply, clear, filterBar })

/** OK: the filters on the filter bar, in their order, become the table settings' filter fields. */
function onFiltersDialogClosed(event: Ui5FilterBarDialogClosedEvent) {
  dialogSnapshot = null
  if (event.context !== 'SEARCH')
    return
  const shown = (filterBar.value?.getAllFilterItems() ?? []).filter(item => item.visibleInFilterBar).map(item => item.name)
  const sameAsDefault = shown.length === defaultPaths.value.length && shown.every((path, index) => path === defaultPaths.value[index])
  props.settings.setFilterFieldPaths(sameAsDefault ? undefined : shown)
}

/**
 * FilterProvider#_hasValueHelpDialog: token filters get the value help with a value list; without one only the
 * unrestricted and interval filters (the define conditions dialog), not single- or multi-value ones.
 */
function showsValueHelp(field: ODataControlDescriptor) {
  return hasValueHelp(field) || (field.filterExpression !== 'MultiValue' && field.filterExpression !== 'SingleValue')
}

function hasValueHelp(field: ODataControlDescriptor) {
  return !!props.model && filterConditionOptions(field).operators.includes('EQ') && !!resolveODataControlValueHelp(field)
}

function stagedConditions(field: ODataControlDescriptor) {
  return getFilterFieldConditions(field, values.value, conditions.value)
}

function getLocalValue(path: string) {
  const field = available.value.get(path)
  if (!field)
    return undefined
  const criteria = stagedConditions(field)
  const condition = criteria[0]
  if (criteria.length === 1 && condition?.operator === 'EQ' && !condition.exclude)
    return { value1: condition.value, edmType: field.edmType }
}

function conditionTokens(field: ODataControlDescriptor) {
  return stagedConditions(field).map((condition, index) => ({ key: String(index), text: formatFilterConditionToken(condition) }))
}

function setPendingText(field: ODataControlDescriptor, value: string) {
  pendingText.value[field.path] = value
  delete inputErrors.value[field.path]
  scheduleLiveSearch()
}

function prepareTokens(field: ODataControlDescriptor, text: string) {
  const current = stagedConditions(field)
  const condition = simpleFilterCondition(field, text)
  const append = filterConditionOptions(field).multiple && !validateFilterConditions(field, current)
  const next = append ? [...current, condition] : [condition]
  const error = validateFilterConditions(field, next, language.value)
  if (error)
    inputErrors.value[field.path] = error
  return error ? undefined : next
}

function addToken(field: ODataControlDescriptor, value: string) {
  const text = value.trim()
  if (!text)
    return
  const next = prepareTokens(field, text)
  if (next)
    updateConditions(field.path, next)
}

function removeTokens(field: ODataControlDescriptor, event: Ui5MultiInputTokenUpdateEvent) {
  if (event.type !== 'removed')
    return
  const keys = new Set(event.removedTokens.map(token => token.key))
  const text = pendingText.value[field.path]
  updateConditions(field.path, stagedConditions(field).filter((_, index) => !keys.has(String(index))))
  if (text)
    pendingText.value[field.path] = text
}

function openConditions(field: ODataControlDescriptor) {
  activeField.value = field
  conditionsOpen.value = true
}

function applyValueHelp(next: ODataFilterCondition[]) {
  const field = activeField.value
  if (!field)
    return undefined
  const error = validateFilterConditions(field, next, language.value)
  if (!error) {
    updateConditions(field.path, next)
    conditionsOpen.value = false
  }
  return error
}

const activeConditions = computed(() => {
  const field = activeField.value
  if (!field)
    return []
  const current = stagedConditions(field)
  const text = pendingText.value[field.path]?.trim()
  if (!text)
    return current
  const condition = simpleFilterCondition(field, text)
  return filterConditionOptions(field).multiple ? [...current, condition] : [condition]
})

function updateConditions(path: string, next: ODataFilterCondition[]) {
  conditions.value = copyFilterConditions({ ...conditions.value, [path]: next })
  delete values.value[path]
  delete pendingText.value[path]
  delete inputErrors.value[path]
  scheduleLiveSearch()
}

/** The result of a search: 'ok', or why the filters were not applied (an empty required filter, an invalid value). */
type Ui5MacroFilterBarApplyResult = 'ok' | 'mandatory' | 'error'
function publishStagedFilters(commitText: boolean): Ui5MacroFilterBarApplyResult {
  const typed = fields.value.flatMap((field) => {
    const text = pendingText.value[field.path]?.trim()
    return text ? [{ field, text, existing: stagedConditions(field).length, next: prepareTokens(field, text) }] : []
  })
  if (typed.some(item => !item.next))
    return 'error'
  const nextValues = { ...values.value }
  const nextConditions = { ...conditions.value }
  for (const { field, text, existing, next } of typed) {
    if (existing && next) {
      nextConditions[field.path] = next
      delete nextValues[field.path]
    }
    else {
      nextValues[field.path] = text
    }
  }
  const errors: Record<string, string> = {}
  let mandatory = false
  for (const field of available.value.values()) {
    const criteria = getFilterFieldConditions(field, nextValues, nextConditions)
    const missing = field.filterRequired && !criteria.length
    const error = missing ? messages.value.requiredFilter : validateFilterConditions(field, criteria, language.value)
    if (error) {
      errors[field.path] = error
      mandatory ||= Boolean(missing)
    }
  }
  inputErrors.value = errors
  if (Object.keys(errors).length)
    // Only empty required filters: the mandatory message (SmartFilterBar EMPTY_MANDATORY_MESSAGE).
    return mandatory && Object.keys(errors).every(path => available.value.get(path)?.filterRequired) ? 'mandatory' : 'error'
  if (commitText) {
    values.value = nextValues
    conditions.value = nextConditions
    pendingText.value = {}
  }
  publishFilters(nextValues, nextConditions)
  return 'ok'
}

function apply(): Ui5MacroFilterBarApplyResult {
  cancelLiveSearch()
  return publishStagedFilters(true)
}
/**
 * Enter in a filter field searches, as in the Fiori elements filter bar (sap.ui.mdc FilterBarBase#_handleFilterItemSubmit):
 * not in live mode (that searches on every change) and not while the entered text is invalid.
 */
function searchOnSubmit(field: ODataControlDescriptor) {
  if (!props.liveMode && !inputErrors.value[field.path])
    onGo()
}
/** The Go button: the SmartFilterBar search, or apply. */
function onGo() {
  if (props.searchHandler)
    props.searchHandler()
  else
    apply()
}

function clear() {
  values.value = {}
  basicSearchText.value = ''
  conditions.value = {}
  pendingText.value = {}
  inputErrors.value = {}
  if (props.liveMode)
    apply()
}
</script>

<template>
  <Ui5FilterBar
    v-bind="$attrs"
    :id="filterBarId ?? `${id}-filterbar`"
    ref="filterBar"
    :use-toolbar="useToolbar"
    :show-go-on-f-b="showGoOnFB && !liveMode && !$slots.actions"
    :show-clear-on-f-b="showClearOnFB && !$slots.actions"
    :show-filter-configuration="adaptFilters && available.size > 0 && !$slots.actions"
    :search-enabled="!busy"
    :get-filters-with-values="filtersWithValues"
    :_search-text="searchText === 'Go' ? undefined : searchText"
    :_on-filters-press="$slots.adaptFilters ? openAdaptFilters : null"
    :_standard-visible-filters="defaultPaths"
    :_smart="Boolean(filterBarId)"
    :fetch-data="fetchFilterData"
    :apply-data="applyFilterData"
    @search="onGo"
    @clear="clear"
    @filter-change="onFilterChange"
    @filters-dialog-before-open="onFiltersDialogBeforeOpen"
    @filters-dialog-cancel="onFiltersDialogCancel"
    @filters-dialog-closed="onFiltersDialogClosed"
  >
    <template v-if="$slots.variantManagement" #variantManagement>
      <slot name="variantManagement" />
    </template>
    <template v-if="basicSearch" #basicSearch>
      <slot name="basicSearch" :value="basicSearchText" :set-value="setBasicSearchText" :enabled="!busy">
        <Ui5SearchField
          :id="`${id}-search`"
          :model-value="basicSearchText"
          :enabled="!busy"
          :show-search-button="basicSearchButton"
          @update:model-value="setBasicSearchText"
        />
      </slot>
    </template>
    <template v-if="!$slots.default">
      <!-- SmartFilterBar: the annotated filters are FilterGroupItems of the basic group (the others only in Adapt Filters). -->
      <Ui5FilterGroupItem
        v-for="({ field, visible }, index) in filterItems"
        :id="`${id}-${index}-item`"
        :key="field.key"
        :group-name="fieldGroups[field.path]?.name ?? '_BASIC'"
        :group-title="fieldGroups[field.path]?.title"
        :name="field.path"
        :label="field.label"
        :mandatory="field.filterRequired"
        :visible-in-filter-bar="visible"
      >
        <slot
          :name="`field-${field.key}`"
          :field="field"
          :control-id="controlIds[field.path] ?? `${id}-${index}`"
          :enabled="!busy"
          :value="values[field.path] ?? ''"
          :conditions="conditions[field.path] ?? []"
          :open-conditions="() => openConditions(field)"
          :set-value="(value: string) => setValue(field.path, value)"
          :set-conditions="(next: ODataFilterCondition[]) => updateConditions(field.path, next)"
          :pending-text="pendingText[field.path] ?? ''"
          :set-pending-text="(text: string) => setPendingText(field, text)"
          :add-token="(text: string) => addToken(field, text)"
          :tokens="conditionTokens(field)"
          :remove-tokens="(event: Ui5MultiInputTokenUpdateEvent) => removeTokens(field, event)"
          :error="inputErrors[field.path] ?? ''"
          :shows-value-help="showsValueHelp(field)"
        >
          <Ui5Select
            v-if="field.draftEditingStatus"
            :id="controlIds[field.path] ?? `${id}-${index}`"
            :model-value="values[field.path] ?? ''"
            :items="draftOptions[field.draftEditingStatus]"
            :aria-label="field.label"
            :enabled="!busy"
            width="100%"
            @update:model-value="setValue(field.path, $event)"
          />
          <Ui5Input
            v-else-if="usesIntervalInput(field)"
            :id="controlIds[field.path] ?? `${id}-${index}`"
            :value="intervalText(field)"
            :required="field.filterRequired"
            :aria-label="field.label"
            :enabled="!busy"
            show-value-help
            :value-state="inputErrors[field.path] ? 'Error' : 'None'"
            :value-state-text="inputErrors[field.path]"
            width="100%"
            @change="(value: string) => setIntervalText(field, value)"
            @submit="setIntervalText(field, $event.value); searchOnSubmit(field)"
            @value-help-request="openConditions(field)"
          />
          <Ui5MultiInput
            v-else-if="usesTokens(field)"
            :id="controlIds[field.path] ?? `${id}-${index}`"
            :value="pendingText[field.path] ?? ''"
            :tokens="conditionTokens(field)"
            :required="field.filterRequired"
            :aria-label="field.label"
            :enabled="!busy"
            :show-value-help="showsValueHelp(field)"
            :value-state="inputErrors[field.path] ? 'Error' : 'None'"
            :value-state-text="inputErrors[field.path]"
            width="100%"
            @input="setPendingText(field, $event)"
            @update:value="setPendingText(field, $event)"
            @submit="addToken(field, $event.value); searchOnSubmit(field)"
            @token-update="removeTokens(field, $event)"
            @value-help-request="openConditions(field)"
          />
          <Ui5DatePicker
            v-else-if="field.edmType === 'Edm.Date'"
            :id="controlIds[field.path] ?? `${id}-${index}`"
            :model-value="values[field.path]"
            :required="field.filterRequired"
            :aria-label="field.label"
            :value-state="inputErrors[field.path] ? 'Error' : 'None'"
            :value-state-text="inputErrors[field.path]"
            value-format="yyyy-MM-dd"
            :enabled="!busy"
            width="100%"
            @update:model-value="setValue(field.path, $event)"
          />
          <Ui5Select
            v-else-if="field.edmType === 'Edm.Boolean'"
            :id="controlIds[field.path] ?? `${id}-${index}`"
            :model-value="values[field.path]"
            :required="field.filterRequired"
            :items="booleanValues"
            :aria-label="field.label"
            :value-state="inputErrors[field.path] ? 'Error' : 'None'"
            :value-state-text="inputErrors[field.path]"
            :enabled="!busy"
            width="100%"
            @update:model-value="setValue(field.path, $event)"
          />
          <Ui5Input
            v-else
            :id="controlIds[field.path] ?? `${id}-${index}`"
            :value="values[field.path]"
            :required="field.filterRequired"
            :aria-label="field.label"
            :value-state="inputErrors[field.path] ? 'Error' : 'None'"
            :value-state-text="inputErrors[field.path]"
            :enabled="!busy"
            width="100%"
            value-live-update
            @update:value="setValue(field.path, $event)"
            @submit="searchOnSubmit(field)"
          />
        </slot>
      </Ui5FilterGroupItem>
    </template>
    <template v-if="$slots.default || $slots.actions" #content>
      <slot :fields="fields" :values="values" :conditions="conditions" :set-value="setValue" :set-conditions="updateConditions" :apply="apply" />
      <div v-if="$slots.actions" class="ui5-macro-filter-bar__actions">
        <slot name="actions" :apply="apply" :clear="clear" :open-adapt-filters="openAdaptFilters" :hidden-filter-count="hiddenFilterCount" :live-mode="!!liveMode" :enabled="!busy" />
      </div>
    </template>
  </Ui5FilterBar>
  <slot v-if="$slots.adaptFilters" name="adaptFilters" :open="adaptOpen" :set-open="(value: boolean) => adaptOpen = value" :available-fields="[...available.values()]" :selected-paths="selectedPaths" :apply="settings.setFilterFieldPaths" />
  <slot
    v-if="activeField"
    name="valueHelp"
    :open="conditionsOpen"
    :field="activeField"
    :model="model"
    :conditions="activeConditions"
    :apply="applyValueHelp"
    :close="() => conditionsOpen = false"
  >
    <component
      :is="conditionsDialog"
      v-if="conditionsDialog"
      :open="conditionsDialogReady && conditionsOpen"
      :field="activeField"
      :model="model"
      :get-local-value="getLocalValue"
      :conditions="activeConditions"
      @update:open="(value: boolean) => conditionsOpen = value"
      @apply="updateConditions(activeField.path, $event)"
      @vue:mounted="onConditionsDialogMounted"
    />
  </slot>
</template>

<style scoped>
.ui5-macro-filter-bar__actions {
  display: flex;
  justify-content: flex-end;
  gap: 0.25rem;
}
</style>
