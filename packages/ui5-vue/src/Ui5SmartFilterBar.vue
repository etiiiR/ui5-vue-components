<script setup lang="ts">
import type { ODataControlDescriptor, ODataControlMetadataRequest, ODataParameterization } from '@ui5-vue/odata/controlMetadata'
import type { ODataV2Model } from '@ui5-vue/odata/v2'
import type { ODataV4Model } from '@ui5-vue/odata/v4'
import type { Ui5FilterBarItem, Ui5FilterBarSearchEvent, Ui5FilterBarVariant } from './ui5FilterBar'
import type { Ui5SmartFilterBarField, Ui5SmartFilterBarFilter, Ui5SmartFilterBarFilterData, Ui5SmartFilterBarProps, Ui5SmartFilterBarStagedState } from './ui5SmartFilterBar'
import type { Ui5SmartVariantContent } from './ui5SmartVariantManagement'
import { resolveODataControlMetadata, resolveODataEntityAnnotations, resolveODataFilterableNavigations, resolveODataParameterization, useODataControlMetadata } from '@ui5-vue/odata/controlMetadata'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, shallowRef, useAttrs, useId, watch } from 'vue'
import Ui5SmartFilterBarControl from './internal/Ui5SmartFilterBarControl.vue'
import Ui5SmartFilterBarValueHelp from './internal/Ui5SmartFilterBarValueHelp.vue'
import Ui5SmartFilterBarVariantManagement from './internal/Ui5SmartFilterBarVariantManagement.vue'
import Ui5Button from './Ui5Button.vue'
import { isUi5PhoneDevice } from './ui5Device'
import Ui5Dialog from './Ui5Dialog.vue'
import { UI5_FILTER_BAR_INTERNAL_GROUP, ui5FilterBarIdentifier } from './ui5FilterBar'
import { getUi5FilterBarMessage } from './ui5FilterBarMessages'
import Ui5MacroFilterBar from './Ui5MacroFilterBar.vue'
import {
  createUi5SmartFilterBarGroups,
  generateUi5SmartFilterBarFilters,
  UI5_SMART_FILTER_BAR_BASIC_GROUP,
  UI5_SMART_FILTER_BAR_BASIC_SEARCH_FIELD,
  UI5_SMART_FILTER_BAR_LIVE_MODE_INTERVAL,
  UI5_SMART_FILTER_BAR_PARAMETER_PREFIX,
  UI5_SMART_FILTER_BAR_SELECTION_VARIANT_KEY_PREFIX,
  ui5SmartFilterBarControlConstructor,
  ui5SmartFilterBarDefaultState,
  ui5SmartFilterBarExpression,
  ui5SmartFilterBarFieldGroups,
  ui5SmartFilterBarFilterData,
  ui5SmartFilterBarHasData,
  ui5SmartFilterBarParameterBindingPath,
  ui5SmartFilterBarSelectionVariantData,
  ui5SmartFilterBarSelectionVariants,
  ui5SmartFilterBarStateFromData,
} from './ui5SmartFilterBar'
import Ui5Text from './Ui5Text.vue'
import { useODataTableSettings } from './useODataTableSettings'

defineOptions({ inheritAttrs: false })

/**
 * sap.ui.comp.smartfilterbar.SmartFilterBar (SAPUI5 1.153): a FilterBar whose filters come from the OData metadata of
 * an entity set (UI.SelectionFields, sap:filterable, sap:filter-restriction, sap:required-in-filter, value lists),
 * configured by ControlConfiguration, GroupConfiguration and SelectOption defaults. The FilterBar properties
 * (useToolbar, header, persistencyKey, showClearOnFB, ...) pass through. The filter data uses the FilterProvider JSON
 * format (getFilterData / setFilterData) and getFilters returns sap.ui.model.Filter-like objects.
 */
const props = withDefaults(defineProps<Ui5SmartFilterBarProps & { model: ODataV2Model | ODataV4Model }>(), {
  entitySet: null,
  entityType: null,
  basicSearchFieldName: null,
  enableBasicSearch: false,
  liveMode: false,
  showMessages: false,
  considerAnalyticalParameters: false,
  useDateRangeType: null,
  suppressSelection: false,
  considerSelectionVariants: false,
  defaultSelectionVariantName: null,
  useProvidedNavigationProperties: false,
  navigationProperties: '',
  considerPresentationVariant: true,
  controlConfiguration: () => [],
  groupConfiguration: () => [],
  // The FilterBar defaults (boolean props would otherwise be cast to false).
  useToolbar: true,
  searchEnabled: true,
  filterBarExpanded: true,
  showRestoreButton: true,
  showGoOnFB: true,
  showGoButton: null,
  deltaVariantMode: true,
  showFilterConfiguration: true,
  useSnapshot: undefined,
  filterContainerWidth: '12rem',
  headerLevel: 'Auto',
})
const emit = defineEmits<{
  variantPersistenceError: [error: unknown]
  search: [event: Ui5FilterBarSearchEvent]
  filterChange: [event: Record<string, unknown>]
  pendingChange: [event: { pendingValue: boolean }]
  initialise: []
  initialized: []
  assignedFiltersChanged: []
}>()
const attrs = useAttrs()
const generatedId = useId()
const id = computed(() => props.id || `ui5-smart-filter-bar-${generatedId}`)
/** The FilterBar properties of the SmartFilterBar, passed to the FilterBar. */
const filterBarKeys = ['persistencyKey', 'advancedMode', 'expandAdvancedArea', 'searchEnabled', 'filterBarExpanded', 'considerGroupTitle', 'showAllFilters', 'showClearButton', 'showRestoreButton', 'showRestoreOnFB', 'showGoButton', 'deltaVariantMode', 'filterContainerWidth', 'header', 'showFilterConfiguration', 'useSnapshot', 'isRunningInValueHelpDialog', 'disableSearchMatchesPatternWarning', 'headerLevel'] as const
const filterBarProps = computed(() => Object.fromEntries(filterBarKeys.flatMap(key => props[key] === undefined || props[key] === null ? [] : [[key, props[key]]])))

// Metadata (FilterProvider): the selection fields and all filterable properties of the entity set.
const path = computed(() => {
  const set = props.entitySet ?? props.entityType ?? ''
  return set ? `/${set.replace(/^\//, '')}` : ''
})
const request = computed<ODataControlMetadataRequest | undefined>(() => {
  if (!path.value)
    return undefined
  return props.model.version === '2.0'
    ? { version: 2, model: props.model as ODataV2Model, path: path.value }
    : { version: 4, model: props.model as ODataV4Model, path: path.value }
})
const selection = useODataControlMetadata(() => request.value && { ...request.value, term: 'SelectionFields', discoverProperties: false })
const catalog = useODataControlMetadata(() => request.value && { ...request.value, discoverProperties: true, discoverActions: false })
// The entity-level annotations (UI.FieldGroup / UI.FilterFacets, UI.SelectionVariant).
const entityAnnotations = shallowRef<Record<string, unknown>>({})
const annotationsLoading = ref(false)
watch(request, async (next, _previous, onCleanup) => {
  let cancelled = false
  onCleanup(() => cancelled = true)
  if (!next) {
    entityAnnotations.value = {}
    return
  }
  annotationsLoading.value = true
  try {
    const result = await resolveODataEntityAnnotations(next)
    if (!cancelled)
      entityAnnotations.value = result
  }
  catch {
    if (!cancelled)
      entityAnnotations.value = {}
  }
  finally {
    if (!cancelled)
      annotationsLoading.value = false
  }
}, { immediate: true })
// The navigation properties to one entity and their filterable properties (navigationProperties /
// useProvidedNavigationProperties: only the listed ones).
const navigationGroups = shallowRef<Array<{ name: string, label?: string, fields: readonly ODataControlDescriptor[] }>>([])
const navigationsLoading = ref(false)
const consideredNavigations = computed(() => props.useProvidedNavigationProperties ? props.navigationProperties.split(',').map(name => name.trim()).filter(Boolean) : null)
watch([request, consideredNavigations], async ([next, considered], _previous, onCleanup) => {
  let cancelled = false
  onCleanup(() => cancelled = true)
  if (!next || props.isRunningInValueHelpDialog) {
    navigationGroups.value = []
    return
  }
  navigationsLoading.value = true
  try {
    // "Nav" considers all filters of a navigation property, "Nav/Prop" only the listed ones
    // (MetadataAnalyser#_mapSeparateNavigationProperties).
    const separate = new Map<string, string[]>()
    for (const entry of considered ?? []) {
      const [navigation, property] = entry.split('/')
      if (property)
        separate.set(navigation!, [...(separate.get(navigation!) ?? []), property])
    }
    const navigations = (await resolveODataFilterableNavigations(next)).filter(navigation => !considered || considered.includes(navigation.name) || separate.has(navigation.name))
    const groups = await Promise.all(navigations.map(async (navigation) => {
      const metadata = await resolveODataControlMetadata({ ...next, path: `${next.path}/${navigation.name}`, discoverProperties: true, discoverActions: false })
      const only = separate.get(navigation.name)
      return { ...navigation, fields: only ? metadata.fields.filter(field => only.includes(field.path)) : metadata.fields }
    }))
    if (!cancelled)
      navigationGroups.value = groups
  }
  catch {
    if (!cancelled)
      navigationGroups.value = []
  }
  finally {
    if (!cancelled)
      navigationsLoading.value = false
  }
}, { immediate: true })
// The parameters of a parameterized entity set (FilterProvider#_createParameters): an analytical query
// (sap:semantics="aggregate") only with considerAnalyticalParameters, other parameterized sets outside the value help.
const parameterization = shallowRef<ODataParameterization | null>(null)
const parametersLoading = ref(false)
watch(request, async (next, _previous, onCleanup) => {
  let cancelled = false
  onCleanup(() => cancelled = true)
  if (!next) {
    parameterization.value = null
    return
  }
  parametersLoading.value = true
  try {
    const result = await resolveODataParameterization(next)
    if (!cancelled)
      parameterization.value = result
  }
  catch {
    if (!cancelled)
      parameterization.value = null
  }
  finally {
    if (!cancelled)
      parametersLoading.value = false
  }
}, { immediate: true })
const activeParameterization = computed(() => {
  const value = parameterization.value
  if (!value)
    return null
  if (value.aggregate ? !props.considerAnalyticalParameters : props.isRunningInValueHelpDialog && !props.considerAnalyticalParameters)
    return null
  return value
})
const parameterDescriptors = computed<ODataControlDescriptor[]>(() => (activeParameterization.value?.parameters ?? []).map((parameter) => {
  const name = `${UI5_SMART_FILTER_BAR_PARAMETER_PREFIX}${parameter.name}`
  return {
    key: name,
    path: name,
    label: parameter.label,
    edmType: parameter.type,
    filterExpression: 'SingleValue' as const,
    // FilterProvider: an optional Edm.String parameter is not mandatory.
    filterRequired: !(parameter.type === 'Edm.String' && parameter.optional) || undefined,
    ...(parameter.maxLength ? { facets: { maxLength: parameter.maxLength } } : {}),
  }
}))
const loading = computed(() => selection.loading.value || catalog.loading.value || annotationsLoading.value || navigationsLoading.value || parametersLoading.value)

/** FilterProvider#getFilterBarViewMetadata */
const groups = computed(() => {
  const byPath = new Map<string, ODataControlDescriptor>()
  for (const field of [...selection.fields.value, ...catalog.fields.value]) {
    if (!byPath.has(field.path))
      byPath.set(field.path, field)
  }
  return createUi5SmartFilterBarGroups({
    entitySet: path.value,
    fields: [...byPath.values()],
    selectionFields: selection.fields.value.map(field => field.path),
    controlConfiguration: props.controlConfiguration,
    groupConfiguration: props.groupConfiguration,
    fieldGroups: ui5SmartFilterBarFieldGroups(entityAnnotations.value),
    navigationGroups: navigationGroups.value,
    parameters: parameterDescriptors.value,
    useDateRangeType: Boolean(props.useDateRangeType),
  })
})
const fields = computed(() => groups.value.flatMap(group => group.fields))
/** The descriptors the filter bar renders: the SmartFilterBar label, restriction and mandatory flag. */
function descriptor(field: Ui5SmartFilterBarField): ODataControlDescriptor {
  return {
    ...field.descriptor,
    label: field.label,
    filterExpression: ui5SmartFilterBarExpression(field.filterRestriction),
    filterRequired: field.isMandatory || undefined,
    ...(field.hasValueHelpDialog ? {} : { valueList: undefined }),
  }
}
const visibleFields = computed(() => fields.value.filter(field => field.isVisible))
const shownDescriptors = computed(() => visibleFields.value.filter(field => field.visibleInFilterBar).map(descriptor))
const availableDescriptors = computed(() => visibleFields.value.map(descriptor))
/** The basic group filters are FilterItems (the internal group), the others FilterGroupItems of their group. */
const fieldGroups = computed(() => Object.fromEntries(fields.value.map((field) => {
  const group = groups.value.find(entry => entry.groupName === field.groupId)
  return [field.fieldName, field.groupId === UI5_SMART_FILTER_BAR_BASIC_GROUP ? { name: UI5_FILTER_BAR_INTERNAL_GROUP } : { name: field.groupId, title: group?.groupLabel }]
})))
/** FilterProvider#_createFilterControlId: "<id>-filterItemControl<group>-<name>". */
const controlIds = computed(() => Object.fromEntries(fields.value.map(field => [field.fieldName, `${id.value}-filterItemControl${ui5FilterBarIdentifier(field.controlGroupId)}-${ui5FilterBarIdentifier(field.fieldName)}`])))
/** The table settings that hold the applied filters (the filter bar keeps the staged ones). */
const settings = useODataTableSettings(availableDescriptors)
const basicSearch = computed(() => props.enableBasicSearch || Boolean(props.basicSearchFieldName))
/**
 * FilterProvider#_createControl: the filters whose control is not the filter bar's default Input (the interval
 * "low-high" Input stays the filter bar's) render the SmartFilterBar control in their field slot.
 */
const customControls = computed(() => fields.value.flatMap((field) => {
  const control = ui5SmartFilterBarControlConstructor(field)
  // ControlConfiguration customControl: the control-<key> slot of the SmartFilterBar.
  if (field.isCustomFilterField)
    return [{ field, control, slot: `field-${field.descriptor.key}`, custom: `control-${field.fieldName}` }]
  // A fiscal / calendar period Input formats its value (FiscalDate / CalendarDate type).
  return control === 'Input' && !field.periodType ? [] : [{ field, control, slot: `field-${field.descriptor.key}`, custom: '' }]
}))
/** HistoryValuesProvider: the history of a field per entity set. */
function historyKey(field: Ui5SmartFilterBarField) {
  return `${props.entitySet ?? props.entityType ?? ''}.${field.fieldName}`
}

const filterBar = ref<InstanceType<typeof Ui5MacroFilterBar> | null>(null)
function stagedState(): Ui5SmartFilterBarStagedState {
  const data = filterBar.value?.fetchFilterData()
  return {
    values: data?.filters ?? {},
    conditions: data?.conditions ?? {},
    pendingText: filterBar.value?.fetchPendingText() ?? {},
    ...(basicSearch.value ? { searchText: data?.searchText ?? '' } : {}),
  }
}

// Public API (SmartFilterBar).
/** SmartFilterBar#_getVisibleFieldNames: the filters on the filter bar or with a value. */
function visibleFieldNames(): string[] {
  const items = (filterBar.value?.filterBar?.getAllFilterItems() ?? []) as Ui5FilterBarItem[]
  const state = stagedState()
  const data = ui5SmartFilterBarFilterData(fields.value, state)
  return items.filter(item => item.visible && (item.visibleInFilterBar || item.name in data)).map(item => item.name)
}
function fieldsByName(names: readonly string[]) {
  return names.flatMap((name) => {
    const field = fields.value.find(entry => entry.fieldName === name)
    return field ? [field] : []
  })
}
/** SmartFilterBar#getFilterData: the filled filter data of the visible filters (all fields with bAllFilterData). */
function getFilterData(allFilterData = false): Ui5SmartFilterBarFilterData {
  const names = allFilterData ? fields.value.map(field => field.fieldName) : visibleFieldNames()
  return ui5SmartFilterBarFilterData(fieldsByName(names), stagedState(), allFilterData)
}
function getFilterDataAsString(allFilterData = false) {
  return JSON.stringify(getFilterData(allFilterData))
}
/** SmartFilterBar#setFilterData: merges (or with bReplace replaces) the filter data of the filter bar. */
function setFilterData(data: Ui5SmartFilterBarFilterData, replace = false) {
  const previous = replace ? undefined : stagedState()
  const base = replace ? { ...ui5SmartFilterBarStateFromData(fields.value, Object.fromEntries(fields.value.map(field => [field.fieldName, null]))), searchText: '' } : previous
  filterBar.value?.applyStagedState(ui5SmartFilterBarStateFromData(fields.value, data, base))
}
function setFilterDataAsString(json: string, replace = false) {
  if (json)
    setFilterData(JSON.parse(json) as Ui5SmartFilterBarFilterData, replace)
}
/** SmartFilterBar#getFilters (FilterProviderUtils.generateFilters) for the given or the visible field names. */
function getFilters(fieldNames?: readonly string[]): Ui5SmartFilterBarFilter[] {
  const names = fieldNames?.length ? fieldNames : props.isRunningInValueHelpDialog ? fields.value.map(field => field.fieldName) : visibleFieldNames()
  // The parameters are not filters (SmartFilterBar#_getVisibleFieldNames(bIgnoreParameters)).
  return generateUi5SmartFilterBarFilters(fieldsByName(names).filter(field => !field.isParameter), getFilterData(true))
}
/** SmartFilterBar#getAnalyticalParameters: the parameter filters. */
function getAnalyticalParameters() {
  return fields.value.filter(field => field.isParameter)
}
/** SmartFilterBar#getParameterBindingPath / #getAnalyticBindingPath: the parameter set with the parameter values. */
function getParameterBindingPath() {
  const value = activeParameterization.value
  const parameters = getAnalyticalParameters()
  const data = getFilterData(true)
  if (!value || (request.value?.version === 4 && parameters.some(field => !ui5SmartFilterBarHasData(data[field.fieldName]))))
    return ''
  return ui5SmartFilterBarParameterBindingPath(value, parameters, data, request.value?.version)
}
/** SmartFilterBar#getBasicSearchValue */
function getBasicSearchValue() {
  return stagedState().searchText ?? ''
}
/** SmartFilterBar#validateMandatoryFields: true when every required filter has a value. */
function validateMandatoryFields() {
  return !(filterBar.value?.missingRequiredFilters() ?? []).length
}
// The search (SmartFilterBar#search, #triggerSearch, #_search, #suspendSelection / #resumeSelection).
const isPhone = typeof navigator !== 'undefined' && isUi5PhoneDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints > 0)
/** SmartFilterBar#isLiveMode: never on a phone. */
const isLiveMode = computed(() => props.liveMode && !isPhone)
let delayedSearch: ReturnType<typeof setTimeout> | undefined
let suspended: { delay: number } | null | false = false
let searchFiredFromFilterBar = false
const errorMessage = ref<string | null>(null)
const searchListeners = new Set<() => void>()
function attachSearch(handler: () => void) {
  searchListeners.add(handler)
  return () => {
    searchListeners.delete(handler)
  }
}
function clearDelayedSearch() {
  clearTimeout(delayedSearch)
  delayedSearch = undefined
}
onBeforeUnmount(clearDelayedSearch)
/** SmartFilterBar#triggerSearch: a search after the delay; while suspended only the last request is remembered. */
function triggerSearch(delay = 0) {
  if (props.suppressSelection)
    return undefined
  if (suspended !== false) {
    suspended = { delay }
    return true
  }
  clearDelayedSearch()
  delayedSearch = setTimeout(() => {
    delayedSearch = undefined
    runSearch()
  }, delay)
  return true
}
/** SmartFilterBar#_search: the mandatory / validation check, then the search event; errors focus the first erroneous filter. */
function runSearch(): boolean {
  clearDelayedSearch()
  const result = filterBar.value?.apply() ?? 'ok'
  if (result === 'ok') {
    emit('search', { selectionSet: [], firedFromFilterBar: searchFiredFromFilterBar })
    for (const listener of searchListeners)
      listener()
    searchFiredFromFilterBar = false
    return true
  }
  searchFiredFromFilterBar = false
  const message = getUi5FilterBarMessage(result === 'mandatory' ? 'EMPTY_MANDATORY_MESSAGE' : 'VALIDATION_ERROR_MESSAGE')
  if (props.showMessages && !isLiveMode.value) {
    errorMessage.value = message
  }
  else {
    focusFirstErroneousField()
    filterBar.value?.filterBar?.setFilterBarExpanded(true)
  }
  return false
}
function focusFirstErroneousField() {
  const path = filterBar.value?.errorPaths()[0]
  const control = path ? document.getElementById(controlIds.value[path] ?? '') : null
  void nextTick(() => control?.querySelector<HTMLElement>('input, [tabindex="0"]')?.focus())
}
function closeErrorMessage() {
  errorMessage.value = null
  focusFirstErroneousField()
}
/** SmartFilterBar#search: ignored with suppressSelection; synchronous (with the result) with bSync outside the live mode. */
function search(sync = false): boolean | undefined {
  if (props.suppressSelection)
    return undefined
  if (sync && !isLiveMode.value)
    return runSearch()
  triggerSearch(0)
  return true
}
/** The Go button of the filter bar (FilterBar#search: firedFromFilterBar). */
function onGo() {
  searchFiredFromFilterBar = true
  search()
}
/** SmartFilterBar#suspendSelection: searches wait for resumeSelection. */
function suspendSelection() {
  if (suspended === false)
    suspended = null
}
/** SmartFilterBar#resumeSelection: one search if any was requested while suspended. */
function resumeSelection() {
  const pending = suspended
  suspended = false
  if (pending)
    triggerSearch(pending.delay)
}

// Events: initialise / initialized once the metadata is there; filterChange for every staged change.
const initialised = ref(false)
watch(loading, async (busy) => {
  if (busy || initialised.value || !fields.value.length)
    return
  initialised.value = true
  // FilterProvider#_createInitialModel(true): the SelectOption defaults.
  const defaults = ui5SmartFilterBarDefaultState(fields.value)
  if (Object.keys(defaults.values).length || Object.keys(defaults.conditions).length)
    filterBar.value?.applyStagedState(defaults)
  emit('initialise')
  emit('pendingChange', { pendingValue: false })
  emit('initialized')
  await nextTick()
  initialContent.value = captureVariant()
}, { immediate: true })
onMounted(() => {
  if (!loading.value && fields.value.length && !initialised.value) {
    initialised.value = true
    emit('initialise')
    emit('initialized')
    void nextTick(() => initialContent.value = captureVariant())
  }
})
const stagedData = computed(() => initialised.value && filterBar.value ? ui5SmartFilterBarFilterData(fields.value, stagedState()) : null)
const stagedJson = computed(() => stagedData.value ? JSON.stringify(stagedData.value) : '')
let previousData: Ui5SmartFilterBarFilterData | null = null
watch(stagedJson, (value, previous) => {
  const data = stagedData.value
  if (previous && value !== previous) {
    emit('filterChange', {})
    emit('assignedFiltersChanged')
    // SmartFilterBar#_onChange in the live mode: a ComboBox / MultiComboBox selection searches at once, other
    // changes after LIVE_MODE_INTERVAL (300 ms).
    if (isLiveMode.value) {
      const changed = fields.value.filter(field => JSON.stringify(data?.[field.fieldName] ?? null) !== JSON.stringify(previousData?.[field.fieldName] ?? null))
      const dropDown = changed.some((field) => {
        const control = ui5SmartFilterBarControlConstructor(field)
        return control === 'ComboBox' || control === 'MultiComboBox'
      })
      triggerSearch(dropDown ? 0 : UI5_SMART_FILTER_BAR_LIVE_MODE_INTERVAL)
    }
  }
  previousData = data
})

// SmartVariantManagement (SmartFilterBar#_createVariantManagement / #_initializeVariantManagement): with a
// persistencyKey, outside a value help and the advanced mode.
const variantManagement = ref<InstanceType<typeof Ui5SmartFilterBarVariantManagement> | null>(null)
const hasVariantManagement = computed(() => Boolean(props.persistencyKey) && !props.isRunningInValueHelpDialog && !props.advancedMode)
/** FilterBar#fetchVariant of the SmartFilterBar: the filter visibility, the filter data and the basic search. */
function captureVariant(): Ui5SmartVariantContent {
  const variant = filterBar.value?.fetchVariant()
  const search = getBasicSearchValue()
  return { version: 'V3', filterbar: variant?.filterbar ?? [], filterBarVariant: getFilterDataAsString(), ...(search ? { basicSearch: search } : {}) }
}
/** The standard variant: the filter bar after the initialisation (the SelectOption defaults). */
const initialContent = shallowRef<Ui5SmartVariantContent | null>(null)
/** SmartFilterBar#_prepareSelectionVariants (considerSelectionVariants): the UI.SelectionVariant annotations. */
const selectionVariantAnnotations = computed(() => props.considerSelectionVariants && hasVariantManagement.value ? ui5SmartFilterBarSelectionVariants(entityAnnotations.value) : [])
/**
 * SmartFilterBar#convertSelectionVariantToInternalVariant: the selection variant data merged into the standard variant
 * (version V2); its filters are visible (#_adaptFilterVisibilityProperties).
 */
function selectionVariantContent(annotation: Parameters<typeof ui5SmartFilterBarSelectionVariantData>[0]): Ui5SmartVariantContent | null {
  const standard = initialContent.value
  if (!standard)
    return null
  const data = ui5SmartFilterBarSelectionVariantData(annotation, fields.value)
  const filterbar = [...(standard.filterbar ?? [])]
  for (const name of Object.keys(data)) {
    const entry = filterbar.find(item => item.name === name)
    if (entry)
      Object.assign(filterbar[filterbar.indexOf(entry)]!, { ...entry, partOfCurrentVariant: true })
    else if (fields.value.some(field => field.fieldName === name))
      filterbar.push({ group: fields.value.find(field => field.fieldName === name)!.groupId, name, partOfCurrentVariant: true, visibleInFilterBar: false, visible: true })
  }
  return { version: 'V2', filterbar, filterBarVariant: JSON.stringify({ ...(JSON.parse(standard.filterBarVariant) as Ui5SmartFilterBarFilterData), ...data }) }
}
const selectionVariants = computed(() => selectionVariantAnnotations.value.flatMap((annotation) => {
  const content = annotation.qualifier ? selectionVariantContent(annotation) : null
  return content ? [{ key: `${UI5_SMART_FILTER_BAR_SELECTION_VARIANT_KEY_PREFIX}${annotation.qualifier}`, name: annotation.text, content }] : []
}))
/** The selection variant without a qualifier replaces the standard variant (#_defaultSelectionVariantHandling). */
const standardContent = computed(() => {
  const standard = selectionVariantAnnotations.value.find(annotation => !annotation.qualifier)
  return standard ? selectionVariantContent(standard) : null
})
const initialSelectionKey = computed(() => props.defaultSelectionVariantName && props.considerSelectionVariants ? `${UI5_SMART_FILTER_BAR_SELECTION_VARIANT_KEY_PREFIX}${props.defaultSelectionVariantName}` : null)
/** The filter data and the filters on the filter bar: a change marks the variant modified. */
const variantSignature = computed(() => `${stagedJson.value}|${JSON.stringify(settings.filterFieldPaths.value ?? null)}`)
/** SmartVariantManagement select: the variant's filter visibility, filter data and basic search; Apply Automatically searches. */
function applyVariantContent(content: Ui5SmartVariantContent, _key: string, executeOnSelect: boolean) {
  const base = content
  if (base.filterbar?.length)
    filterBar.value?.filterBar?.applyVariant({ filterbar: base.filterbar })
  try {
    setFilterData({ ...(JSON.parse(base.filterBarVariant) as Ui5SmartFilterBarFilterData), ...(basicSearch.value ? { [UI5_SMART_FILTER_BAR_BASIC_SEARCH_FIELD]: base.basicSearch ?? '' } : {}) }, true)
  }
  catch {
    // An unreadable variant keeps the filter bar.
  }
  if (executeOnSelect)
    search()
}

defineExpose({
  attachSearch,
  getFilters,
  getFilterData,
  getFilterDataAsString,
  setFilterData,
  setFilterDataAsString,
  getBasicSearchValue,
  validateMandatoryFields,
  search,
  getAnalyticalParameters,
  getParameterBindingPath,
  getAnalyticBindingPath: getParameterBindingPath,
  triggerSearch,
  suspendSelection,
  resumeSelection,
  isLiveMode: () => isLiveMode.value,
  clear: () => filterBar.value?.clear(),
  isInitialised: () => initialised.value,
  isPending: () => loading.value,
  getFilterBarViewMetadata: () => groups.value,
  fetchVariant: (): Ui5FilterBarVariant | null => filterBar.value?.fetchVariant() ?? null,
  applyVariant: (variant: Partial<Ui5FilterBarVariant>, context?: string, executeOnSelect?: boolean) => filterBar.value?.filterBar?.applyVariant(variant, context, executeOnSelect),
  getFilterBar: () => filterBar.value?.filterBar ?? null,
  getSmartVariant: () => variantManagement.value,
  getSelectionVariants: () => selectionVariantAnnotations.value.length ? selectionVariantAnnotations.value : null,
  convertSelectionVariantToInternalVariant: selectionVariantContent,
})
</script>

<template>
  <Ui5MacroFilterBar
    ref="filterBar"
    v-bind="{ ...attrs, ...filterBarProps }"
    :filter-bar-id="id"
    :show-go-on-f-b="(showGoOnFB ?? showGoButton ?? true) && !isLiveMode"
    :show-clear-on-f-b="showClearOnFB ?? false"
    :fields="shownDescriptors"
    :available-fields="availableDescriptors"
    :settings="settings"
    :model="model"
    :live-mode="false"
    :search-handler="onGo"
    :basic-search="basicSearch"
    :busy="loading"
    :use-toolbar="useToolbar"
    :field-groups="fieldGroups"
    :control-ids="controlIds"
    :adapt-filters="showFilterConfiguration"
    basic-search-button
  >
    <template v-for="entry in customControls" :key="entry.slot" #[entry.slot]="scope">
      <slot v-if="entry.custom" :name="entry.custom" v-bind="scope" :field="entry.field" />
      <Ui5SmartFilterBarControl v-else :field="entry.field" :control="entry.control" :scope="scope" :model="model" :history-key="historyKey(entry.field)" :consider-presentation-variant="considerPresentationVariant" />
    </template>
    <template v-if="hasVariantManagement" #variantManagement>
      <Ui5SmartFilterBarVariantManagement
        ref="variantManagement"
        :filter-bar-id="id"
        :persistency-key="persistencyKey!"
        :ready="Boolean(initialContent)"
        :standard-content="standardContent ?? initialContent"
        :standard-replaced="Boolean(standardContent)"
        :selection-variants="selectionVariants"
        :initial-key="initialSelectionKey"
        :capture="captureVariant"
        :signature="variantSignature"
        @apply="applyVariantContent"
        @persistence-error="emit('variantPersistenceError', $event)"
      />
    </template>
    <!-- ValueHelpProvider: the ValueHelpDialog instead of the define conditions dialog. -->
    <template #valueHelp="help">
      <Ui5SmartFilterBarValueHelp
        :open="help.open"
        :field="help.field"
        :smart-field="fields.find(field => field.fieldName === help.field.path)"
        :model="model"
        :conditions="help.conditions"
        :control-id="controlIds[help.field.path] ?? `${id}-${help.field.path}`"
        :history-key="`${entitySet ?? entityType ?? ''}.${help.field.path}`"
        :apply="help.apply"
        :close="help.close"
      />
    </template>
  </Ui5MacroFilterBar>
  <!-- SmartFilterBar#_search with showMessages: MessageBox.error(EMPTY_MANDATORY_MESSAGE / VALIDATION_ERROR_MESSAGE). -->
  <Ui5Dialog
    v-if="errorMessage"
    :id="`${id}-errorMessage`"
    class="sapMMessageBox sapMMessageBoxError"
    type="Message"
    state="Error"
    icon="sap-icon://error"
    :title="getUi5FilterBarMessage('MSGBOX_TITLE_ERROR')"
    :open="true"
    @update:open="!$event && closeErrorMessage()"
  >
    <Ui5Text :id="`${id}-errorMessage-text`" class="sapMMsgBoxText" :text="errorMessage" />
    <template #buttons>
      <Ui5Button :id="`${id}-errorMessage-close`" :text="getUi5FilterBarMessage('MSGBOX_CLOSE')" type="Emphasized" @press="closeErrorMessage" />
    </template>
  </Ui5Dialog>
</template>
