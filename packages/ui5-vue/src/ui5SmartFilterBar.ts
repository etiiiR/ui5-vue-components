import type { ODataControlDescriptor } from '@ui5-vue/odata/controlMetadata'
import type { ODataFilterCondition, ODataFilterConditionOperator, ODataFilterConditions, ODataFilterExpression } from '@ui5-vue/odata/filterConditions'
import type { Ui5FilterBarProps } from './ui5FilterBar'
import type { Ui5PeriodDateType } from './ui5PeriodDateFormat'
import { formatODataV4FunctionLiteral } from '@ui5-vue/odata/operations'
import { getUi5FirstDayOfWeek, ui5DynamicDateRangeToDates } from './ui5DynamicDateRangeDates'
import { getUi5DynamicDateRangeMessage } from './ui5DynamicDateRangeMessages'
import { getUi5FilterBarMessage } from './ui5FilterBarMessages'
import { UI5_CALENDAR_TYPES, UI5_FISCAL_TYPES } from './ui5PeriodDateFormat'

/** The DateRangeType condition type (sap.ui.comp.config.condition.DateRangeType). */
export const UI5_DATE_RANGE_TYPE = 'sap.ui.comp.config.condition.DateRangeType'

/** sap.ui.comp.smartfilterbar.FilterType */
export type Ui5SmartFilterBarFilterType = 'auto' | 'single' | 'multiple' | 'interval'
/** sap.ui.comp.smartfilterbar.ControlType (the supported subset). */
export type Ui5SmartFilterBarControlType = 'auto' | 'input' | 'dropDownList' | 'date' | 'dateTimePicker'
/** sap.ui.comp.smartfilterbar.MandatoryType */
export type Ui5SmartFilterBarMandatoryType = 'auto' | 'mandatory' | 'notMandatory'
/** sap.ui.comp.smartfilterbar.DisplayBehaviour */
export type Ui5SmartFilterBarDisplayBehaviour = 'auto' | 'descriptionOnly' | 'descriptionAndId' | 'idAndDescription' | 'idOnly'

/** sap.ui.comp.smartfilterbar.SelectOption: a default filter value (sign, operator, low, high). */
export interface Ui5SmartFilterBarSelectOption {
  sign?: 'I' | 'E'
  operator?: string
  low?: string | null
  high?: string | null
}

/** sap.ui.comp.smartfilterbar.ControlConfiguration: the configuration of one generated filter field. */
export interface Ui5SmartFilterBarControlConfiguration {
  key: string
  groupId?: string | null
  label?: string | null
  visible?: boolean
  hasValueHelpDialog?: boolean
  hasValidation?: boolean
  controlType?: Ui5SmartFilterBarControlType
  filterType?: Ui5SmartFilterBarFilterType
  index?: number
  hasTypeAhead?: boolean
  mandatory?: Ui5SmartFilterBarMandatoryType
  width?: string | null
  visibleInAdvancedArea?: boolean
  preventInitialDataFetchInValueHelpDialog?: boolean
  displayBehaviour?: Ui5SmartFilterBarDisplayBehaviour
  historyEnabled?: boolean
  conditionPanelDefaultOperation?: string | null
  timezone?: string | null
  /**
   * ControlConfiguration conditionType: "sap.ui.comp.config.condition.DateRangeType" (or `{ module }`) makes a date
   * filter a DynamicDateRange.
   */
  conditionType?: string | { module?: string } | null
  defaultFilterValues?: Ui5SmartFilterBarSelectOption[]
  /**
   * ControlConfiguration customControl: the filter renders the `control-<key>` slot of the SmartFilterBar (scope: value,
   * conditions, setValue, setConditions, ...) instead of its control (FilterProvider isCustomFilterField).
   */
  customControl?: boolean
}

/** sap.ui.comp.smartfilterbar.GroupConfiguration */
export interface Ui5SmartFilterBarGroupConfiguration {
  key: string
  index?: number
  label?: string
}

export interface Ui5SmartFilterBarProps extends Ui5FilterBarProps {
  /** The entity set of the filters (the path of the model's entity set, with or without "/"). */
  entitySet?: string | null
  /** The entity type; only used without entitySet (resolved through the entity container). */
  entityType?: string | null
  basicSearchFieldName?: string | null
  enableBasicSearch?: boolean
  liveMode?: boolean
  showMessages?: boolean
  considerAnalyticalParameters?: boolean
  useDateRangeType?: boolean | null
  suppressSelection?: boolean
  considerSelectionVariants?: boolean
  defaultSelectionVariantName?: string | null
  useProvidedNavigationProperties?: boolean
  navigationProperties?: string
  considerPresentationVariant?: boolean
  controlConfiguration?: Ui5SmartFilterBarControlConfiguration[]
  groupConfiguration?: Ui5SmartFilterBarGroupConfiguration[]
}

/** FilterProvider: the basic filter area (SelectionFields and required filters). */
export const UI5_SMART_FILTER_BAR_BASIC_GROUP = '_BASIC'
/** SmartFilterBar.LIVE_MODE_INTERVAL: the live mode search delay (ms). */
export const UI5_SMART_FILTER_BAR_LIVE_MODE_INTERVAL = 300
/** FilterProviderUtils.BASIC_SEARCH_FIELD_ID */
export const UI5_SMART_FILTER_BAR_BASIC_SEARCH_FIELD = '_BASIC_SEARCH_FIELD'
/** FilterProviderUtils.CUSTOM_FIELDS_MODEL_PROPERTY */
export const UI5_SMART_FILTER_BAR_CUSTOM_FIELDS = '_CUSTOM'

/** The view metadata of a generated filter field (FilterProvider#_createFieldMetadata). */
export interface Ui5SmartFilterBarField {
  fieldName: string
  label: string
  type: string
  displayFormat?: 'Date'
  filterRestriction: Ui5SmartFilterBarFilterType
  controlType: Exclude<Ui5SmartFilterBarControlType, 'auto'>
  isMandatory: boolean
  groupId: string
  index?: number
  isVisible: boolean
  visibleInAdvancedArea: boolean
  /** On the filter bar initially (SelectionFields, required, visibleInAdvancedArea). */
  visibleInFilterBar: boolean
  hasValueHelpDialog: boolean
  width?: string
  defaultFilterValues: Ui5SmartFilterBarSelectOption[]
  descriptor: ODataControlDescriptor
  /** ControlConfiguration displayBehaviour of the drop-down and token texts. */
  displayBehaviour: Ui5SmartFilterBarDisplayBehaviour
  /** ControlConfiguration hasTypeAhead (the value list suggestions, default true). */
  hasTypeAhead: boolean
  /** ControlConfiguration historyEnabled (the recently used values in the suggestions, default true). */
  historyEnabled: boolean
  /** ControlConfiguration conditionPanelDefaultOperation of the value help conditions. */
  conditionPanelDefaultOperation: string | null
  /** ControlConfiguration preventInitialDataFetchInValueHelpDialog: the value help table loads on the first search. */
  preventInitialDataFetchInValueHelpDialog: boolean
  /** ControlConfiguration customControl (FilterProvider isCustomFilterField). */
  isCustomFilterField: boolean
  /** The group of the control id (FilterProvider#_createFilterControlId): empty ("A_") without an own groupId. */
  controlGroupId: string
  /** An analytical parameter (not part of getFilters, part of the parameter binding path). */
  isParameter?: boolean
  /** Common.IsCalendarDate of an Edm.String date (yyyyMMdd values). */
  isCalendarDate?: boolean
  /** FiscalMetadata / CalendarMetadata: the fiscal or calendar period annotation (FiscalDate / CalendarDate type). */
  periodType?: Ui5PeriodDateType
  /** The DateRangeType condition type (a DynamicDateRange control). */
  conditionType?: 'DateRangeType'
  /** ControlConfiguration timezone of an Edm.DateTimeOffset interval filter. */
  timezone?: string
}

export interface Ui5SmartFilterBarGroup {
  groupName: string
  groupLabel: string
  index?: number
  fields: Ui5SmartFilterBarField[]
}

/** FilterProvider#_getFilterRestriction */
export function ui5SmartFilterBarRestriction(expression: ODataFilterExpression | undefined, configuration?: Ui5SmartFilterBarControlConfiguration): Ui5SmartFilterBarFilterType {
  if (configuration?.filterType && configuration.filterType !== 'auto')
    return configuration.filterType
  switch (expression) {
    case 'SingleValue': return 'single'
    case 'MultiValue': return 'multiple'
    case 'SingleRange': return 'interval'
    default: return 'auto'
  }
}

function hasValueList(field: ODataControlDescriptor) {
  return Boolean(field.valueList && Object.keys(field.valueList).length)
}
function hasFixedValues(field: ODataControlDescriptor) {
  const list = field.valueList as Record<string, unknown> | undefined
  return field.valueListFixedValues === true || list?.FixedValues === true || list?.['sap:value-list'] === 'fixed-values'
}

/** FilterProvider#_getControlType */
export function ui5SmartFilterBarControlType(field: Pick<Ui5SmartFilterBarField, 'type' | 'displayFormat' | 'filterRestriction'> & { descriptor: ODataControlDescriptor }, configuration?: Ui5SmartFilterBarControlConfiguration): Ui5SmartFilterBarField['controlType'] {
  if (configuration?.controlType && configuration.controlType !== 'auto')
    return configuration.controlType
  if ((field.type === 'Edm.DateTime' && field.displayFormat === 'Date') || field.type === 'Edm.Date' || (field.type === 'Edm.String' && field.descriptor.isCalendarDate))
    return 'date'
  if (field.type === 'Edm.DateTimeOffset')
    return 'dateTimePicker'
  if (hasValueList(field.descriptor) && hasFixedValues(field.descriptor))
    return 'dropDownList'
  // _isBooleanWithFixedValuedButWithoutValueListAnnotation
  if (field.type === 'Edm.Boolean' && !hasValueList(field.descriptor) && field.filterRestriction === 'single')
    return 'dropDownList'
  return 'input'
}

/** The control of a filter (the sap.m / sap.ui.comp control FilterProvider#_getControlConstructor creates). */
export type Ui5SmartFilterBarControlConstructor = 'Input' | 'MultiInput' | 'DatePicker' | 'DateRangeSelection' | 'DateTimePicker' | 'TimePicker' | 'ComboBox' | 'MultiComboBox' | 'Select' | 'DynamicDateRange'

const numericTypes = new Set(['Edm.Byte', 'Edm.SByte', 'Edm.Int16', 'Edm.Int32', 'Edm.Int64', 'Edm.Decimal', 'Edm.Double', 'Edm.Single'])

/**
 * FilterProvider#_getControlConstructor: date filters are a DatePicker (single), a DateRangeSelection (interval) or a
 * MultiInput; drop-down lists a Select (a single Edm.Boolean without a value list), a ComboBox (single) or a
 * MultiComboBox; Edm.Time a TimePicker (single), date-times a DateTimePicker (single); other filters without a
 * single / interval restriction a MultiInput, the rest an Input.
 */
export function ui5SmartFilterBarControlConstructor(field: Pick<Ui5SmartFilterBarField, 'type' | 'controlType' | 'filterRestriction'> & Partial<Pick<Ui5SmartFilterBarField, 'conditionType'>> & { descriptor?: ODataControlDescriptor }): Ui5SmartFilterBarControlConstructor {
  // FilterProvider#_createControl with a DateRangeType condition type: a DynamicDateRange.
  if (field.conditionType === 'DateRangeType')
    return 'DynamicDateRange'
  const single = field.filterRestriction === 'single'
  const interval = field.filterRestriction === 'interval'
  if (field.controlType === 'date')
    return single ? 'DatePicker' : interval ? 'DateRangeSelection' : 'MultiInput'
  if (field.controlType === 'dropDownList') {
    if (!single)
      return 'MultiComboBox'
    return field.type === 'Edm.Boolean' && !(field.descriptor && hasValueList(field.descriptor)) ? 'Select' : 'ComboBox'
  }
  if (field.type === 'Edm.Time')
    return single ? 'TimePicker' : 'MultiInput'
  if (!interval && field.controlType === 'dateTimePicker')
    return single ? 'DateTimePicker' : 'MultiInput'
  if (interval && field.type === 'Edm.DateTimeOffset')
    return 'Input'
  if (single && numericTypes.has(field.type))
    return 'Input'
  return !single && !interval ? 'MultiInput' : 'Input'
}

/** FilterProvider#_hasValueHelpDialog */
export function ui5SmartFilterBarHasValueHelpDialog(field: ODataControlDescriptor, restriction: Ui5SmartFilterBarFilterType, configuration?: Ui5SmartFilterBarControlConfiguration): boolean {
  let result = true
  if (configuration && (configuration.controlType === 'dropDownList' || configuration.hasValueHelpDialog === false))
    result = false
  if (!hasValueList(field) && (restriction === 'single' || restriction === 'multiple'))
    result = false
  return result
}

/** SortingUtil.sortByIndex: the items with an index are inserted at it, the others keep their order. */
export function sortUi5SmartFilterBarByIndex<T extends { index?: number }>(items: readonly T[]): T[] {
  const result = items.filter(item => !(item.index !== undefined && item.index >= 0))
  const indexed = items.filter(item => item.index !== undefined && item.index >= 0).sort((a, b) => a.index! - b.index!)
  if (!result.length)
    return indexed
  for (const item of indexed) {
    if (item.index! >= result.length)
      result.push(item)
    else
      result.splice(item.index!, 0, item)
  }
  return result
}

export interface Ui5SmartFilterBarMetadataInput {
  entitySet: string
  /** The filterable fields of the entity set (UI.Hidden / sap:visible=false filters excluded). */
  fields: readonly ODataControlDescriptor[]
  /** UI.SelectionFields, in order. */
  selectionFields: readonly string[]
  controlConfiguration?: readonly Ui5SmartFilterBarControlConfiguration[]
  groupConfiguration?: readonly Ui5SmartFilterBarGroupConfiguration[]
  /** The label of the entity set group (the entity type label, else the entity set name). */
  entityLabel?: string
  /** The UI.FieldGroup groups (MetadataAnalyser#getFieldGroupsByFilterFacetsAnnotation). */
  fieldGroups?: readonly Ui5SmartFilterBarFieldGroup[]
  /**
   * The filterable properties of the navigation properties to one entity (MetadataAnalyser#_getAllFilterableFieldsByEntity):
   * a group per navigation property, the fields named "<navigation>.<property>".
   */
  navigationGroups?: ReadonlyArray<{ name: string, label?: string, fields: readonly ODataControlDescriptor[] }>
  /**
   * The parameters of a parameterized entity set (FilterProvider#_createAnalyticParameterMetadata): single-value
   * filters "$Parameter.<name>" of the basic group, before the other filters, mandatory unless an optional string.
   */
  parameters?: readonly ODataControlDescriptor[]
  /** SmartFilterBar useDateRangeType: date filters with a DateRangeType condition type. */
  useDateRangeType?: boolean
}

/** library.ANALYTICAL_PARAMETER_PREFIX */
export const UI5_SMART_FILTER_BAR_PARAMETER_PREFIX = '$Parameter.'

/** A UI.FieldGroup filter group: its qualifier, its label and its fields with their DataField labels. */
export interface Ui5SmartFilterBarFieldGroup {
  groupName: string
  groupLabel: string
  fields: ReadonlyArray<{ path: string, label?: string }>
}

/** An annotation value of a V2 (`{ String }`, `{ Path }`) or V4 (plain, `{ $Path }`) metadata. */
function annotationString(value: unknown): string | undefined {
  if (typeof value === 'string')
    return value
  const record = value && typeof value === 'object' ? value as Record<string, unknown> : undefined
  const text = record?.String ?? record?.$String
  return typeof text === 'string' ? text : undefined
}
function annotationPath(value: unknown): string | undefined {
  if (typeof value === 'string')
    return value
  const record = value && typeof value === 'object' ? value as Record<string, unknown> : undefined
  const path = record?.$Path ?? record?.Path ?? record?.$PropertyPath ?? record?.PropertyPath ?? record?.$AnnotationPath ?? record?.AnnotationPath
  return typeof path === 'string' ? path : undefined
}
/** The entity annotations of a term with a qualifier: [qualifier, value] (V4 `@term#q`, V2 `term#q` keys). */
function qualifiedAnnotations(annotations: Readonly<Record<string, unknown>>, term: string): Array<[string, unknown]> {
  return Object.entries(annotations).flatMap(([key, value]) => {
    const name = key.replace(/^@/, '')
    if (name !== term && !name.startsWith(`${term}#`))
      return []
    return [[name.includes('#') ? name.slice(name.indexOf('#') + 1) : '', value]]
  })
}

/**
 * MetadataAnalyser#getFieldGroupsByFilterFacetsAnnotation: the UI.FieldGroup annotations (qualifier, Label, the
 * DataField values and labels); with UI.FilterFacets only the referenced field groups, in their order and with the
 * facet labels.
 */
export function ui5SmartFilterBarFieldGroups(annotations: Readonly<Record<string, unknown>>): Ui5SmartFilterBarFieldGroup[] {
  const ui = 'com.sap.vocabularies.UI.v1'
  const groups = qualifiedAnnotations(annotations, `${ui}.FieldGroup`).map(([qualifier, value]) => {
    const record = (value ?? {}) as Record<string, unknown>
    const data = Array.isArray(record.Data) ? record.Data as Array<Record<string, unknown>> : []
    return {
      groupName: qualifier,
      groupLabel: annotationString(record.Label) ?? '',
      fields: data.flatMap((field) => {
        const path = annotationPath(field.Value)
        const label = annotationString(field.Label)
        return path ? [{ path, ...(label ? { label } : {}) }] : []
      }),
    }
  })
  const facets = qualifiedAnnotations(annotations, `${ui}.FilterFacets`)[0]?.[1]
  if (!Array.isArray(facets))
    return groups
  return facets.flatMap((facet: Record<string, unknown>) => {
    const target = annotationPath(facet.Target)
    const qualifier = target?.includes('#') ? target.slice(target.indexOf('#') + 1) : undefined
    const group = groups.find(entry => entry.groupName === qualifier)
    const label = annotationString(facet.Label)
    return group ? [{ ...group, ...(label ? { groupLabel: label } : {}) }] : []
  })
}

/**
 * FilterProvider#_createFieldMetadata: the calendar date, the fiscal / calendar period type, the DateRangeType condition
 * type (useDateRangeType for a DateRangeSelection, a single date and an Edm.DateTimeOffset interval; or the
 * ControlConfiguration conditionType) and the ControlConfiguration timezone of an Edm.DateTimeOffset interval.
 */
function applyUi5SmartFilterBarDateMetadata(field: Ui5SmartFilterBarField, configuration: Ui5SmartFilterBarControlConfiguration | undefined, useDateRangeType: boolean | undefined) {
  if (field.type === 'Edm.String' && field.descriptor.isCalendarDate)
    field.isCalendarDate = true
  const period = field.descriptor.periodType
  if (period && (UI5_FISCAL_TYPES as readonly string[]).concat(UI5_CALENDAR_TYPES).includes(period) && !field.isCalendarDate)
    field.periodType = period as Ui5PeriodDateType
  const dateType = (field.type === 'Edm.DateTime' && field.displayFormat === 'Date') || field.isCalendarDate
  const configured = configuration?.conditionType
  const module = typeof configured === 'string' ? configured : configured?.module
  const configuredDateRange = Boolean(module && module.replace(/\//g, '.') === UI5_DATE_RANGE_TYPE) && (field.type === 'Edm.DateTime' || field.type === 'Edm.DateTimeOffset' || Boolean(field.isCalendarDate))
  const singleDate = field.filterRestriction === 'single' && dateType
  const offsetInterval = field.type === 'Edm.DateTimeOffset' && field.filterRestriction === 'interval'
  const automatic = Boolean(useDateRangeType) && !module && ((field.controlType === 'date' && field.filterRestriction === 'interval') || singleDate || offsetInterval)
  if (configuredDateRange || automatic)
    field.conditionType = 'DateRangeType'
  if (offsetInterval && configuration?.timezone)
    field.timezone = configuration.timezone
}

/**
 * FilterProvider#_intialiseMetadata: the filter bar view metadata. The basic group (SelectionFields and required
 * filters) comes first, then the entity set group and the custom groups of groupConfiguration; ControlConfiguration
 * changes labels, restrictions, control types, groups, indexes and visibility; groups and fields are sorted by index.
 */
export function createUi5SmartFilterBarGroups(input: Ui5SmartFilterBarMetadataInput): Ui5SmartFilterBarGroup[] {
  const configurations = new Map((input.controlConfiguration ?? []).map(configuration => [configuration.key, configuration]))
  const groupConfigurations = new Map((input.groupConfiguration ?? []).map(configuration => [configuration.key, configuration]))
  const entitySet = input.entitySet.replace(/^\//, '')
  const groupMetadata = (groupName: string, label: string): Ui5SmartFilterBarGroup => {
    const configuration = groupConfigurations.get(groupName)
    return { groupName, groupLabel: configuration?.label || label, index: configuration?.index, fields: [] }
  }
  const groups: Ui5SmartFilterBarGroup[] = [{ groupName: UI5_SMART_FILTER_BAR_BASIC_GROUP, groupLabel: '', index: 0, fields: [] }]
  // The field groups come before the entity set group (FilterProvider#_intialiseMetadata).
  const fieldGroups = input.fieldGroups ?? []
  for (const fieldGroup of fieldGroups)
    groups.push(groupMetadata(fieldGroup.groupName, fieldGroup.groupLabel))
  /** FilterProvider#_getGroupIDFromFieldGroup / #_getLabelFromFieldGroup: the last field group with the field. */
  const fieldGroupOf = (path: string) => [...fieldGroups].reverse().find(group => group.fields.some(field => field.path === path))
  const entityGroup = groupMetadata(entitySet, input.entityLabel || entitySet)
  groups.push(entityGroup)
  // The navigation groups follow the entity set group; their fields are "<navigation>.<property>".
  const navigationFields = (input.navigationGroups ?? []).flatMap((navigation) => {
    groups.push(groupMetadata(navigation.name, navigation.label || navigation.name))
    return navigation.fields.map((descriptor) => {
      const fieldName = `${navigation.name}.${descriptor.path}`
      const valueList = descriptor.valueList && Array.isArray(descriptor.valueList.Parameters)
        ? { ...descriptor.valueList, Parameters: (descriptor.valueList.Parameters as Array<Record<string, unknown>>).map(parameter => parameter.LocalDataProperty === descriptor.path ? { ...parameter, LocalDataProperty: fieldName } : parameter) }
        : descriptor.valueList
      return { descriptor: { ...descriptor, key: fieldName, path: fieldName, ...(valueList ? { valueList } : {}) }, group: navigation.name }
    })
  })
  for (const { descriptor, group: implicitGroup } of [...input.fields.map(descriptor => ({ descriptor, group: entitySet })), ...navigationFields]) {
    if (descriptor.filterable === false || descriptor.hidden || descriptor.hiddenFilter)
      continue
    const configuration = configurations.get(descriptor.path)
    const filterRestriction = ui5SmartFilterBarRestriction(descriptor.filterExpression, configuration)
    const selectionIndex = input.selectionFields.indexOf(descriptor.path)
    const base = { type: descriptor.edmType ?? 'Edm.String', displayFormat: descriptor.displayFormat, filterRestriction, descriptor }
    const isMandatory = configuration?.mandatory && configuration.mandatory !== 'auto' ? configuration.mandatory === 'mandatory' : Boolean(descriptor.filterRequired)
    const field: Ui5SmartFilterBarField = {
      fieldName: descriptor.path,
      label: configuration?.label || fieldGroupOf(descriptor.path)?.fields.find(field => field.path === descriptor.path)?.label || descriptor.label || descriptor.path,
      ...base,
      controlType: ui5SmartFilterBarControlType(base, configuration),
      isMandatory,
      // FilterProvider#_getGroupID
      groupId: configuration?.groupId || (descriptor.filterRequired || selectionIndex > -1 ? UI5_SMART_FILTER_BAR_BASIC_GROUP : fieldGroupOf(descriptor.path)?.groupName ?? implicitGroup),
      index: configuration?.index !== undefined && configuration.index >= 0 ? configuration.index : selectionIndex > -1 ? selectionIndex : undefined,
      isVisible: configuration?.visible !== false,
      visibleInAdvancedArea: Boolean(configuration?.visibleInAdvancedArea),
      visibleInFilterBar: selectionIndex > -1 || Boolean(descriptor.filterRequired) || Boolean(configuration?.visibleInAdvancedArea),
      hasValueHelpDialog: ui5SmartFilterBarHasValueHelpDialog(descriptor, filterRestriction, configuration),
      ...(configuration?.width ? { width: configuration.width } : {}),
      defaultFilterValues: configuration?.defaultFilterValues ?? [],
      displayBehaviour: configuration?.displayBehaviour ?? 'auto',
      hasTypeAhead: configuration?.hasTypeAhead !== false,
      historyEnabled: configuration?.historyEnabled !== false,
      conditionPanelDefaultOperation: configuration?.conditionPanelDefaultOperation ?? null,
      preventInitialDataFetchInValueHelpDialog: Boolean(configuration?.preventInitialDataFetchInValueHelpDialog),
      isCustomFilterField: Boolean(configuration?.customControl),
      controlGroupId: configuration?.groupId || (descriptor.filterRequired || selectionIndex > -1 ? UI5_SMART_FILTER_BAR_BASIC_GROUP : fieldGroupOf(descriptor.path)?.groupName ?? ''),
    }
    // The dropDownList control type makes an unrestricted filter multi-value (FilterProvider#_getControlConstructor).
    if (field.controlType === 'dropDownList' && field.filterRestriction !== 'single')
      field.filterRestriction = 'multiple'
    applyUi5SmartFilterBarDateMetadata(field, configuration, input.useDateRangeType)
    groups.find(group => group.groupName === implicitGroup)!.fields.push(field)
  }
  // Custom groups of groupConfiguration (FilterProvider#_getAdditionalConfigurationForCustomGroups).
  for (const configuration of input.groupConfiguration ?? []) {
    if (!groups.some(group => group.groupName === configuration.key))
      groups.push({ groupName: configuration.key, groupLabel: configuration.label ?? configuration.key, index: configuration.index, fields: [] })
  }
  // FilterProvider#_applyGroupId: fields move to the group of their groupId.
  for (const group of groups) {
    for (const field of [...group.fields]) {
      const target = groups.find(entry => entry.groupName === field.groupId)
      if (target && target !== group) {
        group.fields.splice(group.fields.indexOf(field), 1)
        target.fields.push(field)
      }
    }
  }
  // FilterProvider#_applyIndexes (SortingUtil.groupSorting); the parameters come first (FilterBar parameters).
  const parameters: Ui5SmartFilterBarField[] = (input.parameters ?? []).map((descriptor) => {
    const configuration = configurations.get(descriptor.path)
    const base = { type: descriptor.edmType ?? 'Edm.String', displayFormat: descriptor.displayFormat, filterRestriction: 'single' as const, descriptor: { ...descriptor, filterExpression: 'SingleValue' as const } }
    return {
      fieldName: descriptor.path,
      label: configuration?.label || descriptor.label || descriptor.path,
      ...base,
      controlType: ui5SmartFilterBarControlType(base, configuration),
      isMandatory: Boolean(descriptor.filterRequired),
      groupId: UI5_SMART_FILTER_BAR_BASIC_GROUP,
      isVisible: configuration?.visible !== false,
      visibleInAdvancedArea: true,
      visibleInFilterBar: true,
      hasValueHelpDialog: ui5SmartFilterBarHasValueHelpDialog(descriptor, 'single', configuration),
      defaultFilterValues: configuration?.defaultFilterValues ?? [],
      displayBehaviour: configuration?.displayBehaviour ?? 'auto',
      hasTypeAhead: configuration?.hasTypeAhead !== false,
      historyEnabled: configuration?.historyEnabled !== false,
      conditionPanelDefaultOperation: configuration?.conditionPanelDefaultOperation ?? null,
      preventInitialDataFetchInValueHelpDialog: Boolean(configuration?.preventInitialDataFetchInValueHelpDialog),
      isCustomFilterField: Boolean(configuration?.customControl),
      controlGroupId: UI5_SMART_FILTER_BAR_BASIC_GROUP,
      isParameter: true,
    }
  })
  for (const parameter of parameters)
    applyUi5SmartFilterBarDateMetadata(parameter, configurations.get(parameter.fieldName), input.useDateRangeType)
  return sortUi5SmartFilterBarByIndex(groups).map(group => ({ ...group, fields: [...(group.groupName === UI5_SMART_FILTER_BAR_BASIC_GROUP ? parameters : []), ...sortUi5SmartFilterBarByIndex(group.fields)] }))
}

/** The filter expression that renders a field with its SmartFilterBar filter restriction. */
export function ui5SmartFilterBarExpression(restriction: Ui5SmartFilterBarFilterType): ODataFilterExpression | undefined {
  return ({ single: 'SingleValue', multiple: 'MultiValue', interval: 'SingleRange', auto: undefined } as const)[restriction]
}

// Filter data (the FilterProvider JSON model): single "value", interval { low, high }, multi-value { value, items },
// unrestricted { value, ranges, items }.
export interface Ui5SmartFilterBarRange {
  exclude: boolean
  operation: string
  keyField: string
  value1: unknown
  value2?: unknown
  tokenText?: string | null
}
export interface Ui5SmartFilterBarItem {
  key: string
  text?: string
}
export type Ui5SmartFilterBarFieldData
  = | string | number | boolean | null
    | { low: unknown, high: unknown }
    | { value: unknown, items: Ui5SmartFilterBarItem[], ranges?: Ui5SmartFilterBarRange[] }
export type Ui5SmartFilterBarFilterData = Record<string, Ui5SmartFilterBarFieldData | Record<string, unknown> | undefined>

/** The staged values of the filter bar (the values, the token conditions, the typed texts and the basic search). */
export interface Ui5SmartFilterBarStagedState {
  values: Readonly<Record<string, string>>
  conditions: Readonly<ODataFilterConditions>
  pendingText?: Readonly<Record<string, string>>
  searchText?: string
}

const smartOperations: Partial<Record<ODataFilterConditionOperator, string>> = { EQ: 'EQ', BT: 'BT', GE: 'GE', GT: 'GT', LE: 'LE', LT: 'LT', Contains: 'Contains', StartsWith: 'StartsWith', EndsWith: 'EndsWith' }

/** The FilterProvider model data of a field from the staged state (FilterProvider#_createInitialModelForField shapes). */
/** A date field (DatePicker / DateRangeSelection keep Date values in the filter data). */
function isUi5SmartFilterBarDateField(field: { type?: string, displayFormat?: string, controlType?: string }) {
  return field.controlType === 'date' || field.type === 'Edm.Date' || (field.type === 'Edm.DateTime' && field.displayFormat === 'Date')
}

export function ui5SmartFilterBarFieldData(field: Pick<Ui5SmartFilterBarField, 'fieldName' | 'filterRestriction'> & Partial<Pick<Ui5SmartFilterBarField, 'type' | 'displayFormat' | 'controlType' | 'conditionType' | 'isCalendarDate'>>, state: Ui5SmartFilterBarStagedState): Ui5SmartFilterBarFieldData {
  const path = field.fieldName
  // DateRangeType: the staged value is the DynamicDateRange value (JSON).
  if (field.conditionType === 'DateRangeType') {
    const raw = state.values[path]
    if (!raw)
      return null
    try {
      return ui5SmartFilterBarDateRangeData({ ...field, type: field.type ?? 'Edm.DateTime' }, JSON.parse(raw) as Ui5SmartFilterBarDateRangeValue) as unknown as Ui5SmartFilterBarFieldData
    }
    catch {
      return null
    }
  }
  const conditions = state.conditions[path] ?? []
  const value = state.values[path]
  const typed = state.pendingText?.[path]?.trim() || null
  const date = isUi5SmartFilterBarDateField(field)
  // Date filters hold the DatePicker Date objects (local midnight; JSON: their ISO date-time); the Select keys of
  // Edm.Boolean stay strings.
  const typedValue = (raw: string | null | undefined) => {
    if (!raw)
      return null
    const match = date ? /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw) : null
    if (match)
      return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3])).toISOString()
    // The DateTimePicker Date (local date-time) and the TimePicker Date (local time on 1970-01-01).
    const dateTime = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(raw)
    if (dateTime && (field.type === 'Edm.DateTimeOffset' || field.type === 'Edm.DateTime'))
      return new Date(Number(dateTime[1]), Number(dateTime[2]) - 1, Number(dateTime[3]), Number(dateTime[4]), Number(dateTime[5]), Number(dateTime[6] ?? 0)).toISOString()
    const time = /^(\d{2}):(\d{2})(?::(\d{2}))?$/.exec(raw)
    if (time && field.type === 'Edm.Time')
      return new Date(1970, 0, 1, Number(time[1]), Number(time[2]), Number(time[3] ?? 0)).toISOString()
    return raw
  }
  if (field.filterRestriction === 'single')
    return typedValue(value || (conditions[0]?.operator === 'EQ' ? conditions[0].value : null))
  if (field.filterRestriction === 'interval') {
    const range = conditions.find(condition => condition.operator === 'BT')
    // A non-date interval is an Input with the range text "low-high" (FormatUtil.parseFilterNumericIntervalData).
    if (range)
      return date ? { low: typedValue(range.value), high: typedValue(range.endValue) } : { low: `${range.value}-${range.endValue ?? ''}`, high: null }
    return { low: typedValue(value || (conditions[0]?.operator === 'EQ' ? conditions[0].value : null)), high: null }
  }
  if (field.filterRestriction === 'multiple') {
    const items = [...(value ? [{ key: value, text: value }] : []), ...conditions.filter(condition => condition.operator === 'EQ' && !condition.exclude).map(condition => ({ key: condition.value, text: condition.label ?? condition.value }))]
    return { value: typed, items, ranges: [] }
  }
  // The value list items (value help table rows, suggestions) are the items, the other conditions the ranges.
  const items = conditions.filter(condition => condition.item).map(condition => ({ key: condition.value, text: condition.label ?? condition.value }))
  const ranges: Ui5SmartFilterBarRange[] = [
    ...(value ? [{ exclude: false, operation: 'EQ', keyField: path, value1: value, value2: null }] : []),
    ...conditions.filter(condition => !condition.item).map(condition => ({
      exclude: Boolean(condition.exclude),
      // An EQ '' condition is the Empty operation of the value help.
      operation: condition.operator === 'EQ' && condition.value === '' ? 'Empty' : smartOperations[condition.operator] ?? condition.operator,
      keyField: path,
      value1: condition.value,
      value2: condition.endValue ?? null,
      tokenText: condition.label ?? null,
    })),
  ]
  return { value: typed, items, ranges }
}

/** FilterProvider#getFilledFilterData: the filter data of the fields that have a value (and the basic search). */
export function ui5SmartFilterBarFilterData(fields: readonly (Pick<Ui5SmartFilterBarField, 'fieldName' | 'filterRestriction'> & Partial<Pick<Ui5SmartFilterBarField, 'type' | 'displayFormat' | 'controlType' | 'conditionType' | 'isCalendarDate'>>)[], state: Ui5SmartFilterBarStagedState, all = false): Ui5SmartFilterBarFilterData {
  const data: Ui5SmartFilterBarFilterData = {}
  for (const field of fields) {
    const entry = ui5SmartFilterBarFieldData(field, state)
    if (all || ui5SmartFilterBarHasData(entry))
      data[field.fieldName] = entry
  }
  // The whole model has the basic search field; getFilledFilterData leaves it out.
  if (all && state.searchText !== undefined)
    data[UI5_SMART_FILTER_BAR_BASIC_SEARCH_FIELD] = state.searchText || null
  return data
}

/** FilterProvider#getFilledFilterData value check. */
export function ui5SmartFilterBarHasData(entry: Ui5SmartFilterBarFieldData | Record<string, unknown> | undefined): boolean {
  if (entry === null || entry === undefined || entry === '')
    return false
  if (typeof entry !== 'object')
    return true
  if ('low' in entry)
    return Boolean(entry.low)
  if ('items' in entry) {
    const value = (entry as { value?: unknown }).value
    return Boolean((entry.items as unknown[]).length || ((entry as { ranges?: unknown[] }).ranges?.length) || (typeof value === 'string' ? value.trim() : value) || typeof value === 'boolean')
  }
  return Object.keys(entry).length > 0
}

/** FormatUtil.parseFilterNumericIntervalData: "1-9" (also "-5--1"), else undefined. */
function numericInterval(value: string): [string, string] | undefined {
  const match = /^\s*(-?\d+(?:[.,]\d+)?)\s*-\s*(-?\d+(?:[.,]\d+)?)\s*$/.exec(value)
  return match ? [match[1]!, match[2]!] : undefined
}

const operationsToConditions: Record<string, ODataFilterConditionOperator> = { EQ: 'EQ', BT: 'BT', GE: 'GE', GT: 'GT', LE: 'LE', LT: 'LT', Contains: 'Contains', StartsWith: 'StartsWith', EndsWith: 'EndsWith', CP: 'Contains' }
const text = (value: unknown) => value instanceof Date ? value.toISOString().slice(0, 10) : value === null || value === undefined ? '' : String(value)

/** FilterProvider.parseFilterData: the staged state of filter data (setFilterData). */
export function ui5SmartFilterBarStateFromData(fields: readonly (Pick<Ui5SmartFilterBarField, 'fieldName' | 'filterRestriction'> & Partial<Pick<Ui5SmartFilterBarField, 'conditionType'>>)[], data: Ui5SmartFilterBarFilterData, previous?: Ui5SmartFilterBarStagedState): Ui5SmartFilterBarStagedState {
  const values: Record<string, string> = { ...(previous?.values ?? {}) }
  const conditions: ODataFilterConditions = { ...(previous?.conditions ?? {}) }
  const pendingText: Record<string, string> = { ...(previous?.pendingText ?? {}) }
  for (const field of fields) {
    if (!(field.fieldName in data))
      continue
    const path = field.fieldName
    const entry = data[path]
    delete values[path]
    delete conditions[path]
    delete pendingText[path]
    if (entry === null || entry === undefined)
      continue
    if (field.conditionType === 'DateRangeType') {
      const dynamic = ui5SmartFilterBarDateRangeValue(entry)
      if (dynamic)
        values[path] = JSON.stringify(dynamic)
      continue
    }
    if (typeof entry !== 'object') {
      values[path] = text(entry)
      continue
    }
    if ('low' in entry) {
      const interval = !entry.high && typeof entry.low === 'string' ? numericInterval(entry.low) : undefined
      if (entry.low && entry.high)
        conditions[path] = [{ operator: 'BT', value: text(entry.low), endValue: text(entry.high) }]
      else if (interval)
        conditions[path] = [{ operator: 'BT', value: interval[0], endValue: interval[1] }]
      else if (entry.low)
        values[path] = text(entry.low)
      continue
    }
    const multi = entry as { value?: unknown, items?: Ui5SmartFilterBarItem[], ranges?: Ui5SmartFilterBarRange[] }
    const next: ODataFilterCondition[] = [
      ...(multi.items ?? []).map(item => ({ operator: 'EQ' as const, value: text(item.key), item: true, ...(item.text && item.text !== item.key ? { label: item.text } : {}) })),
      ...(multi.ranges ?? []).flatMap((range) => {
        if (range.operation === 'Empty')
          return [{ operator: 'EQ' as const, value: '', ...(range.exclude ? { exclude: true } : {}), ...(range.tokenText ? { label: range.tokenText } : {}) }]
        const operator = operationsToConditions[range.operation]
        return operator ? [{ operator, value: text(range.value1), ...(operator === 'BT' ? { endValue: text(range.value2) } : {}), ...(range.exclude ? { exclude: true } : {}), ...(range.tokenText ? { label: range.tokenText } : {}) }] : []
      }),
    ]
    if (next.length)
      conditions[path] = next
    if (typeof multi.value === 'string' && multi.value.trim())
      pendingText[path] = multi.value
  }
  const search = data[UI5_SMART_FILTER_BAR_BASIC_SEARCH_FIELD]
  return { values, conditions, pendingText, searchText: typeof search === 'string' ? search : previous?.searchText }
}

/** SelectOption defaults as staged values (FilterProvider#_createInitialModelForField with default values). */
export function ui5SmartFilterBarDefaultState(fields: readonly Ui5SmartFilterBarField[]): Ui5SmartFilterBarStagedState {
  const data: Ui5SmartFilterBarFilterData = {}
  for (const field of fields) {
    const defaults = field.defaultFilterValues
    if (!defaults.length)
      continue
    if (field.filterRestriction === 'single')
      data[field.fieldName] = defaults[0]!.low ?? null
    else if (field.filterRestriction === 'interval')
      data[field.fieldName] = { low: defaults[0]!.low ?? null, high: defaults[0]!.high ?? null }
    else if (field.filterRestriction === 'multiple')
      data[field.fieldName] = { value: null, items: [...defaults].reverse().map(option => ({ key: option.low ?? '', text: option.low ?? '' })) }
    else
      data[field.fieldName] = { value: null, items: [], ranges: [...defaults].reverse().map(option => ({ exclude: option.sign === 'E', operation: option.operator === 'CP' ? 'Contains' : option.operator ?? 'EQ', keyField: field.fieldName, value1: option.low ?? null, value2: option.high ?? null })) }
  }
  return ui5SmartFilterBarStateFromData(fields, data)
}

/** A sap.ui.model.Filter: a condition on a path, or a combination of filters. */
export type Ui5SmartFilterBarFilter
  = | { path: string, operator: string, value1: unknown, value2?: unknown }
    | { filters: Ui5SmartFilterBarFilter[], and: boolean }

/** FilterUtil.getTransformedExcludeOperation */
const excludeOperations: Record<string, string> = { EQ: 'NE', GE: 'LT', LT: 'GE', LE: 'GT', GT: 'LE', BT: 'NB', Contains: 'NotContains', StartsWith: 'NotStartsWith', EndsWith: 'NotEndsWith' }

/**
 * FilterProviderUtils.generateFilters: one filter per field with a value, in field order, combined into one AND filter
 * when there are several. Multi-value and unrestricted fields OR their values and AND the excluded ones; strings compare
 * with EQ (useContainsAsDefault is not set by the SmartFilterBar); a "low-high" interval text is a BT filter.
 */
export function generateUi5SmartFilterBarFilters(fields: readonly (Pick<Ui5SmartFilterBarField, 'fieldName' | 'type'> & Partial<Pick<Ui5SmartFilterBarField, 'isCalendarDate' | 'timezone'>>)[], data: Ui5SmartFilterBarFilterData): Ui5SmartFilterBarFilter[] {
  const filters: Ui5SmartFilterBarFilter[] = []
  for (const field of fields) {
    const value = data[field.fieldName]
    const path = field.fieldName.replace(/\./g, '/')
    // DateRangeType: the range with the filter values of the field type (FilterProviderUtils).
    if (value && typeof value === 'object' && 'conditionTypeInfo' in value) {
      const range = ((value as { ranges?: Ui5SmartFilterBarRange[] }).ranges ?? [])[0]
      if (range) {
        const convert = (entry: unknown) => ui5SmartFilterBarDateRangeFilterValue(field, entry)
        filters.push({ filters: [range.operation === 'BT' ? { path, operator: 'BT', value1: convert(range.value1), value2: convert(range.value2) } : { path, operator: range.operation, value1: convert(range.value1) }], and: false })
      }
      continue
    }
    // An Edm.String calendar date filters with yyyyMMdd values.
    const calendar = (entry: unknown) => {
      if (!field.isCalendarDate || typeof entry !== 'string' || !/^\d{4}-\d{2}-\d{2}T/.test(entry))
        return entry
      return calendarDateString(new Date(entry))
    }
    if (field.isCalendarDate && value && typeof value === 'object' && 'low' in value) {
      if (value.low && value.high)
        filters.push({ path, operator: 'BT', value1: calendar(value.low), value2: calendar(value.high) })
      else if (value.low)
        filters.push({ path, operator: 'EQ', value1: calendar(value.low) })
      continue
    }
    if (field.isCalendarDate && typeof value === 'string' && value) {
      filters.push({ path, operator: 'EQ', value1: calendar(value) })
      continue
    }
    if (value && typeof value === 'object' && 'low' in value) {
      const interval = !value.high && typeof value.low === 'string' ? numericInterval(value.low) : undefined
      if (value.low && value.high)
        filters.push({ path, operator: 'BT', value1: value.low, value2: value.high })
      else if (interval)
        filters.push({ path, operator: 'BT', value1: interval[0], value2: interval[1] })
      else if (value.low)
        filters.push({ path, operator: 'EQ', value1: value.low })
      continue
    }
    if (value && typeof value === 'object' && 'items' in value) {
      const include: Ui5SmartFilterBarFilter[] = []
      const exclude: Ui5SmartFilterBarFilter[] = []
      const ranges = (value as { ranges?: Ui5SmartFilterBarRange[] }).ranges ?? []
      for (let r = ranges.length - 1; r >= 0; r--) {
        const range = ranges[r]!
        const target = range.exclude ? exclude : include
        if (range.operation === 'Empty') {
          const operator = range.exclude ? 'NE' : 'EQ'
          target.push({ filters: [{ path, operator, value1: '' }, { path, operator, value1: null }], and: range.exclude })
          continue
        }
        const operator = range.exclude ? excludeOperations[range.operation] ?? range.operation : range.operation
        target.push(range.operation === 'BT' || range.operation === 'NB' ? { path, operator, value1: range.value1, value2: range.value2 } : { path, operator, value1: range.value1 })
      }
      const keys: string[] = []
      const items = value.items as Ui5SmartFilterBarItem[]
      for (let i = items.length - 1; i >= 0; i--) {
        const key = items[i]!.key
        if (!keys.includes(key)) {
          include.push({ path, operator: 'EQ', value1: key })
          keys.push(key)
        }
      }
      const typed = (value as { value?: unknown }).value
      const trimmed = typeof typed === 'string' ? typed.trim() : typed
      if (trimmed || trimmed === 0 || trimmed === false)
        include.push({ path, operator: 'EQ', value1: trimmed })
      const excluded = exclude.length ? { filters: exclude, and: true } : null
      if (include.length)
        filters.push(excluded ? { filters: [{ filters: include, and: false }, excluded], and: true } : { filters: include, and: false })
      else if (excluded)
        filters.push(excluded)
      continue
    }
    let single = typeof value === 'string' ? value.trim() : value as unknown
    if (field.type === 'Edm.Boolean' && (single === 'true' || single === 'false'))
      single = single === 'true'
    // Edm.Time: the time of the TimePicker Date as an Edm.Time duration (FilterProvider: "PT10H15M00S").
    if (field.type === 'Edm.Time' && typeof single === 'string' && single.includes('T')) {
      const time = new Date(single)
      if (!Number.isNaN(time.getTime())) {
        const pad = (part: number) => String(part).padStart(2, '0')
        single = `PT${pad(time.getHours())}H${pad(time.getMinutes())}M${pad(time.getSeconds())}S`
      }
    }
    if (single || single === 0 || single === false)
      filters.push({ path, operator: 'EQ', value1: single })
  }
  // Several filters are combined into one AND filter.
  return filters.length > 1 ? [{ filters, and: true }] : filters
}

/** ODataUtils.formatValue: an OData V2 URI literal of a parameter value. */
export function ui5ODataV2Literal(value: unknown, type: string): string {
  const text = value instanceof Date ? value.toISOString() : value === null || value === undefined ? '' : String(value)
  switch (type) {
    case 'Edm.Byte':
    case 'Edm.SByte':
    case 'Edm.Int16':
    case 'Edm.Int32':
      return text
    case 'Edm.Int64':
      return `${text}l`
    case 'Edm.Decimal':
      return `${text}m`
    case 'Edm.Double':
      return `${text}d`
    case 'Edm.Single':
      return `${text}f`
    case 'Edm.Boolean':
      return text === 'true' ? 'true' : 'false'
    case 'Edm.Guid':
      return `guid'${text}'`
    case 'Edm.DateTime':
      return `datetime'${text.replace(/\.\d+Z$|Z$/, '')}'`
    case 'Edm.DateTimeOffset':
      return `datetimeoffset'${text}'`
    case 'Edm.Time':
      return `time'${text}'`
    default:
      return `'${text.replace(/'/g, '\'\'')}'`
  }
}

/** FilterProvider#_createNonAnalyticBindingPath: "/<parameter set>(<name>=<literal>,...)/<navigation>". */
export function ui5SmartFilterBarParameterBindingPath(parameterization: { entitySet: string, navigation: string }, parameters: readonly Pick<Ui5SmartFilterBarField, 'fieldName' | 'type'>[], data: Ui5SmartFilterBarFilterData, version: 2 | 4 = 2): string {
  const keys = parameters.map((parameter) => {
    const name = parameter.fieldName.slice(UI5_SMART_FILTER_BAR_PARAMETER_PREFIX.length)
    const value = data[parameter.fieldName] ?? ''
    const literal = version === 4 ? formatODataV4FunctionLiteral(value, parameter.type) : ui5ODataV2Literal(value, parameter.type)
    return `${name}=${encodeURIComponent(literal).replace(/'/g, '%27')}`
  })
  return `/${parameterization.entitySet}(${keys.join(',')})${parameterization.navigation ? `/${parameterization.navigation}` : ''}`
}

// Selection variants (SmartFilterBar considerSelectionVariants): the UI.SelectionVariant annotations of the entity type
// as variants "#<qualifier>"; the one without a qualifier is the standard variant.
/** SmartFilterBar.SELECTION_VARIANT_KEY_PREFIX */
export const UI5_SMART_FILTER_BAR_SELECTION_VARIANT_KEY_PREFIX = '#'

export interface Ui5SelectionVariantRange {
  sign: 'I' | 'E'
  option: string
  low: string | null
  high: string | null
}
export interface Ui5SelectionVariantAnnotation {
  qualifier: string
  text: string
  selectOptions: ReadonlyArray<{ propertyName: string, ranges: readonly Ui5SelectionVariantRange[] }>
  parameters: ReadonlyArray<{ propertyName: string, propertyValue: string | null }>
}

/** AnnotationHelper.format of a constant expression (`{ String }`, `{ Int }`, `{ Date }`, ... or a V4 literal). */
function annotationConstant(value: unknown): string | null {
  if (value === null || value === undefined)
    return null
  if (typeof value !== 'object')
    return String(value)
  const constant = Object.entries(value as Record<string, unknown>).find(([key, entry]) => !key.startsWith('@') && entry !== null && typeof entry !== 'object')
  return constant ? String(constant[1]) : null
}
function annotationEnum(value: unknown): string {
  const member = typeof value === 'string' ? value : annotationConstant(value) ?? ''
  return member.slice(member.lastIndexOf('/') + 1)
}

/** MetadataAnalyser#getSelectionVariantAnnotationList: the UI.SelectionVariant annotations of the entity type. */
export function ui5SmartFilterBarSelectionVariants(annotations: Readonly<Record<string, unknown>>): Ui5SelectionVariantAnnotation[] {
  return qualifiedAnnotations(annotations, 'com.sap.vocabularies.UI.v1.SelectionVariant').map(([qualifier, value]) => {
    const record = (value ?? {}) as Record<string, unknown>
    const options = Array.isArray(record.SelectOptions) ? record.SelectOptions as Array<Record<string, unknown>> : []
    const parameters = Array.isArray(record.Parameters) ? record.Parameters as Array<Record<string, unknown>> : []
    return {
      qualifier,
      text: annotationString(record.Text) ?? '',
      selectOptions: options.flatMap((option) => {
        const propertyName = annotationPath(option.PropertyName)
        const ranges = Array.isArray(option.Ranges) ? option.Ranges as Array<Record<string, unknown>> : []
        return propertyName
          ? [{ propertyName, ranges: ranges.map(range => ({ sign: annotationEnum(range.Sign) === 'E' ? 'E' as const : 'I' as const, option: annotationEnum(range.Option), low: annotationConstant(range.Low), high: annotationConstant(range.High) })) }]
          : []
      }),
      parameters: parameters.flatMap((parameter) => {
        const path = annotationPath(parameter.PropertyName)
        // A parameter path "<ParameterSet>/<Name>" names the parameter.
        return path ? [{ propertyName: path.split('/')[1] || path, propertyValue: annotationConstant(parameter.PropertyValue) }] : []
      }),
    }
  })
}

/** VariantConverterFrom.convertOption: CP becomes Contains / StartsWith / EndsWith, EQ of no value Empty. */
export function ui5ConvertSelectionOption(option: string, value: string | null | undefined, type?: string): { operation?: string, value?: string | null } {
  switch (option) {
    case 'CP': {
      let operation = 'Contains'
      let text = value
      if (value) {
        const first = value.indexOf('*')
        const last = value.lastIndexOf('*')
        if (first > -1) {
          if (first === 0 && last !== value.length - 1) {
            operation = 'EndsWith'
            text = value.slice(1)
          }
          else if (first !== 0 && last === value.length - 1) {
            operation = 'StartsWith'
            text = value.slice(0, -1)
          }
          else {
            text = value.slice(1, -1)
          }
        }
      }
      return { operation, value: text }
    }
    case 'EQ':
      if ((type && type !== 'Edm.String' && value === '') || value === null || value === undefined)
        return { operation: 'Empty', value: null }
      return { operation: 'EQ', value }
    case 'BT':
    case 'LE':
    case 'GE':
    case 'GT':
    case 'LT':
      return { operation: option, value }
    default:
      return {}
  }
}

/** VariantConverterFrom#_addRangesAccordingMetaData fgetValueTypeCompliant: the filter data value of a range value. */
function selectionVariantValue(field: Pick<Ui5SmartFilterBarField, 'type' | 'displayFormat' | 'controlType'>, value: string | null | undefined): unknown {
  if (!value)
    return value ?? null
  if (['Edm.Byte', 'Edm.SByte', 'Edm.Int16', 'Edm.Int32', 'Edm.Int64'].includes(field.type))
    return Number.parseInt(value, 10)
  if (['Edm.Decimal', 'Edm.Double', 'Edm.Single', 'Edm.Float'].includes(field.type))
    return Number.parseFloat(value)
  const time = /^PT(\d{1,2})H(\d{1,2})M(\d{1,2})S$/.exec(value)
  if (field.type === 'Edm.Time' && time)
    return new Date(1970, 0, 1, Number(time[1]), Number(time[2]), Number(time[3])).toISOString()
  if (field.type === 'Edm.DateTime' || field.type === 'Edm.Time') {
    // A local date-time ("2015-02-28", "20160708" or "2015-02-28T23:00:00.000"); a Zulu time is not supported.
    const match = /^(\d{4})-?(\d{2})-?(\d{2})(?:T(\d{2}):(\d{2})(?::(\d{2}))?)?/.exec(value)
    if (!match || value.endsWith('Z'))
      return undefined
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]), Number(match[4] ?? 0), Number(match[5] ?? 0), Number(match[6] ?? 0)).toISOString()
  }
  if (field.type === 'Edm.Date') {
    // The time zone part of a date-time is removed.
    const [date, time2] = value.split('T')
    return time2 ? `${date}T${time2.split(/[\s+-]/)[0]}` : value
  }
  return value
}

/**
 * SmartFilterBar#convertSelectionVariantToInternalVariant (VariantConverterFrom#convert in strict mode): the filter
 * data of a selection variant's SelectOptions and Parameters, by the filter restriction and control of each field.
 */
export function ui5SmartFilterBarSelectionVariantData(variant: Pick<Ui5SelectionVariantAnnotation, 'selectOptions' | 'parameters'>, fields: readonly Ui5SmartFilterBarField[]): Ui5SmartFilterBarFilterData {
  const data: Ui5SmartFilterBarFilterData = {}
  const custom: Record<string, unknown> = {}
  // _getParameterMetaDataStrictMode: the filter, or the parameter of the name.
  const find = (name: string) => fields.find(field => field.fieldName === name) ?? fields.find(field => field.isParameter && field.fieldName === `${UI5_SMART_FILTER_BAR_PARAMETER_PREFIX}${name.replace(UI5_SMART_FILTER_BAR_PARAMETER_PREFIX, '')}`)
  const add = (field: Ui5SmartFilterBarField, ranges: readonly Ui5SelectionVariantRange[]) => {
    if (!ranges.length)
      return
    const name = field.fieldName
    const value = (raw: string | null | undefined) => selectionVariantValue(field, raw)
    const createRanges = (list: readonly Ui5SelectionVariantRange[]) => {
      for (const range of list) {
        const converted = ui5ConvertSelectionOption(range.option, range.low)
        if (!converted.operation)
          continue
        const entry = (data[name] ??= { ranges: [], items: [], value: null }) as { ranges: Ui5SmartFilterBarRange[] }
        entry.ranges.push({ exclude: range.sign === 'E', operation: converted.operation, keyField: name, value1: value(converted.value), value2: value(range.high) })
      }
    }
    if (field.isCustomFilterField) {
      custom[name] = ranges.length > 1 ? ranges.map(range => range.low) : ranges[0]!.low
      return
    }
    // A condition type filter: ranges with the high value (VariantConverterFrom: conditiontype filters).
    if (field.conditionType) {
      createRanges(ranges.map(range => ({ ...range, high: range.high || range.low })))
      return
    }
    const control = ui5SmartFilterBarControlConstructor(field)
    const first = ranges[0]!
    if (field.filterRestriction === 'single') {
      data[name] = !first.low && control === 'DatePicker' ? null : value(first.low) as Ui5SmartFilterBarFieldData
    }
    else if (field.filterRestriction === 'interval') {
      if (control === 'DateRangeSelection') {
        const low = first.low || first.high
        const high = first.high || first.low
        data[name] = { low: low ? value(low) : null, high: high ? value(high) : null }
      }
      else if (field.type === 'Edm.Time') {
        createRanges(ranges)
      }
      else {
        data[name] = { low: first.low === null ? null : value(first.low), high: field.type === 'Edm.DateTimeOffset' && first.option === 'EQ' ? null : first.high === null ? null : value(first.high) }
      }
    }
    else if (field.filterRestriction === 'multiple') {
      data[name] = { ranges: [], items: [], value: null }
      const special = ['Edm.DateTimeOffset', 'Edm.DateTime', 'Edm.Time'].includes(field.type)
      const exclude = control === 'MultiInput' && ranges.some(range => range.sign === 'E')
      if (!special && (control === 'MultiComboBox' || control === 'MultiInput') && !exclude) {
        for (const range of ranges) {
          const raw = value(range.low)
          const converted = range.option === 'EQ' && raw === '' ? { operation: 'EQ', value: '' } : ui5ConvertSelectionOption(range.option, raw as string | null)
          if (converted.operation === 'EQ')
            (data[name] as { items: Ui5SmartFilterBarItem[] }).items.push({ key: converted.value as string })
        }
      }
      else {
        createRanges(ranges)
      }
    }
    else {
      createRanges(ranges)
    }
  }
  for (const parameter of variant.parameters) {
    const field = find(parameter.propertyName)
    // _addAccordingMetaData: one EQ range of the value (no high value for Edm.DateTime).
    if (field)
      add(field, [{ sign: 'I', option: 'EQ', low: parameter.propertyValue, high: field.type === 'Edm.DateTime' ? '' : parameter.propertyValue }])
  }
  for (const option of variant.selectOptions) {
    if (option.propertyName === UI5_SMART_FILTER_BAR_BASIC_SEARCH_FIELD)
      continue
    const field = find(option.propertyName)
    if (field)
      add(field, option.ranges)
  }
  if (Object.keys(custom).length)
    data[UI5_SMART_FILTER_BAR_CUSTOM_FIELDS] = custom
  return data
}

// DateRangeType (sap.ui.comp.config.condition.DateRangeType): a DynamicDateRange filter whose filter data holds the
// operation (conditionTypeInfo) and the resulting range.
/** The DynamicDateRange value of a DateRangeType filter (dates as ISO date-times in the staged state). */
export interface Ui5SmartFilterBarDateRangeValue {
  operator: string
  values: unknown[]
}
const singleDateOperations = ['DATE', 'YESTERDAY', 'TODAY', 'TOMORROW', 'FIRSTDAYWEEK', 'LASTDAYWEEK', 'FIRSTDAYMONTH', 'LASTDAYMONTH', 'FIRSTDAYQUARTER', 'LASTDAYQUARTER', 'FIRSTDAYYEAR', 'LASTDAYYEAR']
const intervalDateOperations = ['DATERANGE', 'DATE', 'FROM', 'TO', 'LASTDAYS', 'LASTWEEKS', 'LASTMONTHS', 'LASTQUARTERS', 'LASTYEARS', 'NEXTDAYS', 'NEXTWEEKS', 'NEXTMONTHS', 'NEXTQUARTERS', 'NEXTYEARS', 'SPECIFICMONTH', 'YESTERDAY', 'TODAY', 'TOMORROW', 'THISWEEK', 'LASTWEEK', 'LAST2WEEKS', 'LAST3WEEKS', 'LAST4WEEKS', 'LAST5WEEKS', 'NEXTWEEK', 'NEXT2WEEKS', 'NEXT3WEEKS', 'NEXT4WEEKS', 'NEXT5WEEKS', 'THISMONTH', 'LASTMONTH', 'NEXTMONTH', 'THISQUARTER', 'LASTQUARTER', 'NEXTQUARTER', 'YEARTODATE', 'THISYEAR', 'LASTYEAR', 'NEXTYEAR', 'QUARTER1', 'QUARTER2', 'QUARTER3', 'QUARTER4', 'TODAYFROMTO', 'DATETOYEAR', 'LASTDAYSINCLUDED', 'LASTWEEKSINCLUDED', 'LASTMONTHSINCLUDED', 'LASTQUARTERSINCLUDED', 'LASTYEARSINCLUDED', 'NEXTDAYSINCLUDED', 'NEXTWEEKSINCLUDED', 'NEXTMONTHSINCLUDED', 'NEXTQUARTERSINCLUDED', 'NEXTYEARSINCLUDED']
const dateTimeOperations = ['NEXTMINUTES', 'NEXTHOURS', 'LASTMINUTES', 'LASTHOURS', 'LASTMINUTESINCLUDED', 'LASTHOURSINCLUDED', 'NEXTMINUTESINCLUDED', 'NEXTHOURSINCLUDED', ...intervalDateOperations, 'DATETIME', 'DATETIMERANGE']
/** The DateRangeType "last / next n weeks" operations that are not DynamicDateRange standard options. */
export const UI5_DATE_RANGE_TYPE_WEEK_OPERATIONS = ['LAST2WEEKS', 'LAST3WEEKS', 'LAST4WEEKS', 'LAST5WEEKS', 'NEXT2WEEKS', 'NEXT3WEEKS', 'NEXT4WEEKS', 'NEXT5WEEKS']

/** DateRangeType#getOperations: the operations of a single date, a date interval or a date-time interval, then NODATE. */
export function ui5SmartFilterBarDateRangeOperations(field: Pick<Ui5SmartFilterBarField, 'type' | 'filterRestriction'>): string[] {
  const operations = field.type === 'Edm.DateTimeOffset' ? dateTimeOperations : field.filterRestriction === 'single' ? singleDateOperations : intervalDateOperations
  return [...operations, 'NODATE']
}
/** The DateRangeType custom options of the DynamicDateRange (NODATE and the "last / next n weeks" operations). */
export function ui5SmartFilterBarDateRangeCustomOptions(operations: readonly string[], locale?: string): Array<{ key: string, text: string, group: string }> {
  return operations.flatMap((key) => {
    if (key === 'NODATE')
      return [{ key, text: getUi5FilterBarMessage('DATERANGETYPE_NODATE', locale), group: getUi5FilterBarMessage('DATERANGETYPE_NODATECATEGORY', locale) }]
    const week = /^(LAST|NEXT)(\d)WEEKS$/.exec(key)
    return week ? [{ key, text: getUi5DynamicDateRangeMessage(week[1] === 'LAST' ? 'DYNAMIC_DATE_LASTWEEKS_FORMAT' : 'DYNAMIC_DATE_NEXTWEEKS_FORMAT', week[2]!), group: 'Weeks' }] : []
  })
}

function dateFrom(value: unknown): Date {
  return value instanceof Date ? new Date(value) : new Date(typeof value === 'string' || typeof value === 'number' ? value : Number.NaN)
}
function startOfLocalDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}
function endOfLocalDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate(), 23, 59, 59, 999)
}
function locale() {
  return (typeof document !== 'undefined' ? document.documentElement.lang : '') || (typeof navigator !== 'undefined' ? navigator.language : '') || 'en'
}
function calendarDateString(date: Date) {
  return `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`
}

/**
 * DateRangeType#getFilterRanges: the range of a DynamicDateRange value. A single-date filter gets an EQ range, FROM /
 * TO a GE / LE range, NODATE an EQ range without values, the others a BT range of the operation's dates; an
 * Edm.String calendar date holds yyyyMMdd values, the others ISO date-times.
 */
export function ui5SmartFilterBarDateRange(field: Pick<Ui5SmartFilterBarField, 'fieldName' | 'type' | 'filterRestriction'> & Partial<Pick<Ui5SmartFilterBarField, 'isCalendarDate'>>, value: Ui5SmartFilterBarDateRangeValue, firstDayOfWeek = getUi5FirstDayOfWeek(locale())): Ui5SmartFilterBarRange | null {
  const keyField = field.fieldName
  const offset = field.type === 'Edm.DateTimeOffset'
  const out = (date: Date) => field.isCalendarDate ? calendarDateString(date) : date.toISOString()
  if (value.operator === 'NODATE')
    return { operation: 'EQ', value1: null, value2: null, exclude: false, keyField }
  const week = /^(LAST|NEXT)(\d)WEEKS$/.exec(value.operator)
  const operator = week ? `${week[1]}WEEKS` : value.operator
  const values = week ? [Number(week[2])] : value.values.map(entry => typeof entry === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(entry) ? new Date(entry) : entry)
  const dates = ui5DynamicDateRangeToDates({ operator, values }, firstDayOfWeek)
  if (!dates.length || dates.some(date => Number.isNaN(date.getTime())))
    return null
  if (operator === 'FROM' || operator === 'FROMDATETIME')
    return { operation: 'GE', value1: out(operator === 'FROM' ? startOfLocalDay(dates[0]!) : dates[0]!), exclude: false, keyField }
  if (operator === 'TO' || operator === 'TODATETIME')
    return { operation: 'LE', value1: out(operator === 'TO' ? endOfLocalDay(dates[0]!) : dates[0]!), exclude: false, keyField }
  if (operator === 'DATETIME')
    return { operation: 'EQ', value1: out(dates[0]!), exclude: false, keyField }
  if (field.filterRestriction === 'single' && !offset && !field.isCalendarDate && singleDateOperations.includes(operator))
    return { operation: 'EQ', value1: out(startOfLocalDay(dates[0]!)), exclude: false, keyField }
  const start = dates[0]!
  const end = dates[1] ?? dates[0]!
  return { operation: 'BT', value1: out(start), value2: out(end), exclude: false, keyField }
}

/** The filter data of a DateRangeType filter: the conditionTypeInfo of the operation and its range. */
export function ui5SmartFilterBarDateRangeData(field: Pick<Ui5SmartFilterBarField, 'fieldName' | 'type' | 'filterRestriction'> & Partial<Pick<Ui5SmartFilterBarField, 'isCalendarDate'>>, value: Ui5SmartFilterBarDateRangeValue) {
  const range = ui5SmartFilterBarDateRange(field, value)
  return {
    conditionTypeInfo: { name: UI5_DATE_RANGE_TYPE, data: { operation: value.operator, value1: value.values[0] ?? null, value2: value.values[1] ?? null, key: field.fieldName, calendarType: 'Gregorian' } },
    ranges: range ? [range] : [],
    items: [],
  }
}

/** The DynamicDateRange value of DateRangeType filter data (conditionTypeInfo, else the first range). */
export function ui5SmartFilterBarDateRangeValue(entry: unknown): Ui5SmartFilterBarDateRangeValue | null {
  if (!entry || typeof entry !== 'object')
    return null
  const record = entry as { conditionTypeInfo?: { data?: { operation?: string, value1?: unknown, value2?: unknown } }, ranges?: Ui5SmartFilterBarRange[], low?: unknown, high?: unknown }
  const iso = (item: unknown) => item instanceof Date ? item.toISOString() : item
  const data = record.conditionTypeInfo?.data
  if (data?.operation) {
    const values = [iso(data.value1), iso(data.value2)]
    while (values.length && (values.at(-1) === null || values.at(-1) === undefined))
      values.pop()
    return { operator: data.operation, values }
  }
  const range = record.ranges?.[0] ?? (record.low ? { operation: record.high ? 'BT' : 'EQ', value1: record.low, value2: record.high } as Ui5SmartFilterBarRange : undefined)
  if (!range)
    return null
  const date = (item: unknown) => {
    const text = String(item)
    const calendar = /^(\d{4})(\d{2})(\d{2})$/.exec(text)
    return (calendar ? new Date(Number(calendar[1]), Number(calendar[2]) - 1, Number(calendar[3])) : dateFrom(item)).toISOString()
  }
  if (range.operation === 'BT')
    return { operator: 'DATERANGE', values: [date(range.value1), date(range.value2)] }
  if (range.operation === 'GE')
    return { operator: 'FROM', values: [date(range.value1)] }
  if (range.operation === 'LE')
    return { operator: 'TO', values: [date(range.value1)] }
  if (range.operation === 'EQ')
    return range.value1 === null ? { operator: 'NODATE', values: [] } : { operator: 'DATE', values: [date(range.value1)] }
  return null
}

/** The UTC offset in minutes of a time zone at an instant (Intl). */
function timeZoneOffset(date: Date, timeZone: string) {
  try {
    const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(date).map(part => [part.type, part.value]))
    const wall = Date.UTC(Number(parts.year), Number(parts.month) - 1, Number(parts.day), Number(parts.hour), Number(parts.minute), Number(parts.second))
    return Math.round((wall - Math.floor(date.getTime() / 1000) * 1000) / 60000)
  }
  catch {
    return 0
  }
}

/**
 * The filter value of a DateRangeType range value (FilterProviderUtils): an Edm.DateTime date as the UTC midnight of
 * its local date, an Edm.String calendar date as yyyyMMdd, an Edm.DateTimeOffset instant without milliseconds (with a
 * ControlConfiguration timezone shifted by the zone's and the local UTC offsets, as SAPUI5 1.153 does).
 */
export function ui5SmartFilterBarDateRangeFilterValue(field: Pick<Ui5SmartFilterBarField, 'type'> & Partial<Pick<Ui5SmartFilterBarField, 'isCalendarDate' | 'timezone'>>, value: unknown): unknown {
  if (value === null || value === undefined || field.isCalendarDate)
    return value ?? null
  const date = dateFrom(value)
  if (Number.isNaN(date.getTime()))
    return value
  if (field.type === 'Edm.DateTimeOffset') {
    const instant = new Date(Math.floor(date.getTime() / 1000) * 1000)
    if (field.timezone)
      instant.setTime(instant.getTime() + (timeZoneOffset(instant, field.timezone) - instant.getTimezoneOffset()) * 60000)
    return instant.toISOString()
  }
  return new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())).toISOString()
}
