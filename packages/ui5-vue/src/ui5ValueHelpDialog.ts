import type { JsonPropertyType } from '@ui5-vue/core/models/jsonModel'
import type { Ui5TableBindingLike, Ui5TableColumnDefinition } from './ui5Table'
import { createJsonDateType, createJsonTimeType } from '@ui5-vue/core/models/jsonDateTypes'
import { createJsonFloatType } from '@ui5-vue/core/models/jsonNumberTypes'
import { createJsonStringType } from '@ui5-vue/core/models/jsonSimpleTypes'
import { createODataV4PropertyType } from '@ui5-vue/odata/v4Types'

/** sap.ui.comp.valuehelpdialog.ValueHelpRangeOperation */
export type Ui5ValueHelpRangeOperation = 'EQ' | 'BT' | 'LT' | 'LE' | 'GT' | 'GE' | 'Contains' | 'StartsWith' | 'EndsWith' | 'Empty' | 'Initial'

/** The range data of a condition token (Token#data("range")). */
export interface Ui5ValueHelpRange {
  exclude: boolean
  operation: Ui5ValueHelpRangeOperation | string
  keyField: string
  value1: unknown
  value2?: unknown
}

/** A sap.m.Token of the dialog: a selected item (key / text) or a condition (range). */
export interface Ui5ValueHelpToken {
  key: string
  text: string
  tooltip?: string
  range?: Ui5ValueHelpRange
}

/** A range key field (setRangeKeyFields): the field a condition applies to. */
export interface Ui5ValueHelpRangeKeyField {
  key: string
  label?: string
  type?: 'string' | 'numeric' | 'date' | 'time' | 'datetime' | 'boolean' | 'numc' | string
  maxLength?: number | string
  /** numeric: the maximum integer digits (P13nItem precision). */
  precision?: number | string
  /** numeric: the maximum fraction digits (P13nItem scale). */
  scale?: number | string
  /** The format options of the type (a date pattern or style, NUMC isDigitSequence). */
  formatSettings?: Record<string, unknown>
  /** A type instance that parses, validates and formats the values (P13nItem typeInstance), instead of the one for the type. */
  typeInstance?: JsonPropertyType
}

/** sap.ui.comp.smartfilterbar.DisplayBehaviour for the token texts. */
export type Ui5ValueHelpTokenDisplayBehaviour = '' | 'descriptionAndId' | 'idAndDescription' | 'descriptionOnly' | 'idOnly'

export interface Ui5ValueHelpDialogProps {
  id?: string
  title?: string
  basicSearchText?: string
  supportMultiselect?: boolean
  supportRanges?: boolean
  supportRangesOnly?: boolean
  /** Vue adapter name for the SAP `key` property (the key column of the rows), which is reserved by Vue for vnode identity. */
  itemKey?: string
  keys?: string[] | null
  descriptionKey?: string
  maxIncludeRanges?: string
  maxExcludeRanges?: string
  displayFormat?: string
  tokenDisplayBehaviour?: Ui5ValueHelpTokenDisplayBehaviour
  filterMode?: boolean
  conditionPanelDefaultOperation?: string | null
  rangeKeyFields?: Ui5ValueHelpRangeKeyField[]
  /** setIncludeRangeOperations / setExcludeRangeOperations (default: all for the key field type). */
  includeRangeOperations?: string[] | null
  excludeRangeOperations?: string[] | null
  /** The rows of the default table (sap.ui.table.Table); without them the table slot provides the table. */
  rows?: Record<string, unknown>[] | null
  /**
   * The rows of the default table as a list binding (an OData V2 / V4 ODataListBinding from model.bindList, as
   * getTableAsync().then(table => table.bindRows(...)) in SAPUI5); the table selection and the tokens follow its contexts.
   */
  binding?: Ui5TableBindingLike | null
  /** The model and path of the default table rows (sap.ui.table.Table bindRows with a model). */
  model?: object | null
  rowsPath?: string
  /** The columns of the default table. */
  columns?: Ui5TableColumnDefinition[] | null
  contentWidth?: string
  /** Without a content height the dialog keeps the height of its first rendering (ValueHelpDialog#onAfterRendering). */
  contentHeight?: string
}

export interface Ui5ValueHelpOkEvent {
  tokens: Ui5ValueHelpToken[]
}
export interface Ui5ValueHelpTokenRemoveEvent {
  tokenKeys: string[]
  useDefault: boolean
}
export interface Ui5ValueHelpSelectionChangeEvent {
  /** The rows whose selection changed and their selected state. */
  updateTokens: Array<{ sKey: string, oRow: Record<string, unknown>, bSelected: boolean }>
  useDefault: boolean
}

/** FormatUtil text formatters (getFormattedExpressionFromDisplayBehaviour): "Description (Id)" by default. */
export function ui5ValueHelpItemText(behaviour: Ui5ValueHelpTokenDisplayBehaviour, id: string, description: string | undefined): string {
  if (description === undefined)
    return id
  switch (behaviour || 'descriptionAndId') {
    case 'idAndDescription': return description ? `${id} (${description})` : id
    case 'descriptionOnly': return description || id
    case 'idOnly': return id
    default: return description ? `${description} (${id})` : id
  }
}

/** P13nConditionPanelBase.getFormatedConditionText */
export function ui5ValueHelpRangeText(operation: string, value1: unknown, value2: unknown, exclude: boolean): string {
  const v1 = value1 === null || value1 === undefined ? '' : String(value1)
  const v2 = value2 === null || value2 === undefined ? '' : String(value2)
  let text: string
  switch (operation) {
    case 'EQ':
      text = `=${v1}`
      break
    case 'BT':
      text = `${v1}...${v2}`
      break
    case 'Contains':
      text = `*${v1}*`
      break
    case 'StartsWith':
      text = `${v1}*`
      break
    case 'EndsWith':
      text = `*${v1}`
      break
    case 'LT':
      text = `<${v1}`
      break
    case 'LE':
      text = `<=${v1}`
      break
    case 'GT':
      text = `>${v1}`
      break
    case 'GE':
      text = `>=${v1}`
      break
    case 'Empty':
      text = '<empty>'
      break
    default: return ''
  }
  return exclude ? `!(${text})` : text
}

/** ValueHelpDialog#_getFormatedRangeTokenText: with several key fields the label prefixes the text. */
export function ui5ValueHelpRangeTokenText(range: Ui5ValueHelpRange, keyFields: readonly Ui5ValueHelpRangeKeyField[]): string {
  const text = ui5ValueHelpRangeText(range.operation, range.value1, range.value2, range.exclude)
  const field = keyFields.find(entry => entry.key === range.keyField)
  return keyFields.length > 1 && field?.label && text ? `${field.label}: ${text}` : text
}

/** A condition operation of the condition panel: the include ones, then the exclude ones ("Not" prefix). */
export interface Ui5ValueHelpOperation {
  key: string
  operation: string
  exclude: boolean
}

/** The default include / exclude operations of a key field type (P13nOperationsHelper, ValueHelpDialog#_createRanges). */
export function ui5ValueHelpOperations(type: string | undefined, include?: readonly string[] | null, exclude?: readonly string[] | null): { include: Ui5ValueHelpOperation[], exclude: Ui5ValueHelpOperation[] } {
  const string = ['Contains', 'EQ', 'BT', 'StartsWith', 'EndsWith', 'LT', 'LE', 'GT', 'GE', 'Empty']
  const ordered = ['EQ', 'BT', 'LT', 'LE', 'GT', 'GE']
  const defaults = type === 'string' || !type ? string : type === 'boolean' ? ['EQ'] : [...ordered, ...(type === 'date' || type === 'time' || type === 'datetime' ? ['Empty'] : [])]
  const includeKeys = include?.length ? include : defaults
  const excludeKeys = exclude?.length ? exclude : type === 'boolean' ? [] : ['EQ', 'Empty']
  return {
    include: includeKeys.map(operation => ({ key: operation, operation, exclude: false })),
    exclude: excludeKeys.map(operation => ({ key: `Not${operation}`, operation, exclude: true })),
  }
}

/** ValueHelpDialog#_updateTokenizer: the title of the selected tokens panel. */
export function ui5ValueHelpTokensTitleKey(count: number, supportRanges: boolean, supportRangesOnly: boolean) {
  if (supportRangesOnly)
    return count ? 'VALUEHELPDLG_SELECTEDCONDITIONS' : 'VALUEHELPDLG_NONESELECTEDCONDITIONS'
  if (supportRanges)
    return count ? 'VALUEHELPDLG_SELECTEDITEMS_CONDITIONS' : 'VALUEHELPDLG_NONESELECTEDITEMS_CONDITIONS'
  return count ? 'VALUEHELPDLG_SELECTEDITEMS' : 'VALUEHELPDLG_NONESELECTEDITEMS'
}

/** ValueHelpDialog#init: the tokens panel exists unless only one include range and no exclude range is allowed. */
export function ui5ValueHelpShowsTokens(maxIncludeRanges: string, maxExcludeRanges: string, filterMode: boolean): boolean {
  return maxIncludeRanges === '-1' && maxExcludeRanges !== '0' && !filterMode
}

/**
 * ValueHelpDialog maxIncludeRanges / maxExcludeRanges ("-1" = unlimited): which kinds of condition may still be added,
 * from the number of include and exclude conditions already present.
 */
export function ui5ValueHelpRangeLimits(includeCount: number, excludeCount: number, maxIncludeRanges: string, maxExcludeRanges: string): { includeAllowed: boolean, excludeAllowed: boolean, canAdd: boolean } {
  const maxInclude = Number(maxIncludeRanges)
  const maxExclude = Number(maxExcludeRanges)
  const includeAllowed = maxInclude < 0 || includeCount < maxInclude
  const excludeAllowed = maxExclude < 0 || excludeCount < maxExclude
  return { includeAllowed, excludeAllowed, canAdd: includeAllowed || excludeAllowed }
}

/** The value control of a condition (P13nConditionPanel#_createValueField): a DatePicker, TimePicker, Select (boolean) or Input. */
export type Ui5ValueHelpValueControl = 'Input' | 'DatePicker' | 'TimePicker' | 'Select'

export function ui5ValueHelpValueControl(keyField: Ui5ValueHelpRangeKeyField | undefined): Ui5ValueHelpValueControl {
  switch (keyField?.type) {
    case 'date':
    case 'datetime':
      return 'DatePicker'
    case 'time':
      return 'TimePicker'
    case 'boolean':
      return 'Select'
    default:
      return 'Input'
  }
}

function positiveInteger(value: number | string | undefined): number | undefined {
  const number = typeof value === 'string' ? Number.parseInt(value, 10) : value
  return typeof number === 'number' && Number.isFinite(number) && number > 0 ? number : undefined
}

/** The input maxLength of a string / NUMC key field (P13nConditionPanel#_createValueField). */
export function ui5ValueHelpMaxLength(keyField: Ui5ValueHelpRangeKeyField | undefined): number {
  return keyField && ui5ValueHelpValueControl(keyField) === 'Input' && keyField.type !== 'numeric' ? positiveInteger(keyField.maxLength) ?? 0 : 0
}

const keyFieldTypes = new WeakMap<Ui5ValueHelpRangeKeyField, JsonPropertyType>()

/**
 * P13nConditionPanel._createKeyFieldTypeInstance: the type of a key field. boolean and NUMC use the OData Boolean and
 * String (isDigitSequence, maxLength) types, date / datetime and time the Date and Time types, numeric the Float type
 * (precision / scale as the maximum integer / fraction digits), and every other type the String type (maxLength).
 */
export function ui5ValueHelpKeyFieldType(keyField: Ui5ValueHelpRangeKeyField): JsonPropertyType {
  if (keyField.typeInstance)
    return keyField.typeInstance
  const cached = keyFieldTypes.get(keyField)
  if (cached)
    return cached
  const maxLength = positiveInteger(keyField.maxLength)
  const settings = keyField.formatSettings ?? {}
  let type: JsonPropertyType
  switch (keyField.type) {
    case 'boolean':
      type = createODataV4PropertyType('Edm.Boolean')
      break
    case 'numc':
      type = createODataV4PropertyType('Edm.String', undefined, { isDigitSequence: true, ...(maxLength ? { maxLength } : {}) })
      break
    case 'date':
    case 'datetime':
      type = createJsonDateType(settings)
      break
    case 'time':
      type = createJsonTimeType(settings)
      break
    case 'numeric': {
      const maxIntegerDigits = positiveInteger(keyField.precision)
      const maxFractionDigits = positiveInteger(keyField.scale)
      type = createJsonFloatType({ ...(maxIntegerDigits ? { maxIntegerDigits } : {}), ...(maxFractionDigits ? { maxFractionDigits } : {}) })
      break
    }
    default:
      type = createJsonStringType(maxLength ? { maxLength } : {})
  }
  keyFieldTypes.set(keyField, type)
  return type
}

/** The result of checking a condition value (P13nConditionPanel#_validateAndFormatFieldValue). */
export type Ui5ValueHelpParsedValue = { valid: true, value: unknown, text: string } | { valid: false, message: string }

function errorMessage(error: unknown): string {
  return error instanceof Error && error.message ? error.message : String(error)
}

/**
 * Parses and validates the text of a value field with the key field type, and formats the value again: an empty text
 * is valid (no value); an invalid one gives the type's message.
 */
export function ui5ValueHelpParseValue(keyField: Ui5ValueHelpRangeKeyField | undefined, text: string): Ui5ValueHelpParsedValue {
  if (!text || !keyField)
    return { valid: true, value: text, text }
  const type = ui5ValueHelpKeyFieldType(keyField)
  try {
    const value = type.parseValue(text, 'string')
    void type.validateValue(value)
    const formatted = type.formatValue(value, 'string')
    return { valid: true, value, text: typeof formatted === 'string' ? formatted : text }
  }
  catch (error) {
    return { valid: false, message: errorMessage(error) }
  }
}

/** Formats a range value (Token#data("range") value1 / value2) for its value field. */
export function ui5ValueHelpFormatValue(keyField: Ui5ValueHelpRangeKeyField | undefined, value: unknown): string {
  if (value === null || value === undefined || value === '')
    return ''
  if (!keyField || (typeof value === 'string' && keyField.type !== 'numc' && keyField.type !== 'boolean'))
    return String(value)
  try {
    const formatted = ui5ValueHelpKeyFieldType(keyField).formatValue(value, 'string')
    return typeof formatted === 'string' ? formatted : String(value)
  }
  catch {
    return String(value)
  }
}

/** The boolean Select items: none, then false and true formatted by the Boolean type ("", "No", "Yes"). */
export function ui5ValueHelpBooleanItems(keyField: Ui5ValueHelpRangeKeyField): Array<{ key: string, text: string }> {
  const type = ui5ValueHelpKeyFieldType(keyField)
  return ['', false, true].map((value, index) => ({ key: String(index), text: value === '' ? '' : String(type.formatValue(value, 'string') ?? '') }))
}

/** The public API of the dialog (ValueHelpDialog#update, #getTable, #getTableAsync). */
export interface Ui5ValueHelpDialogPublicApi {
  /** ValueHelpDialog#update: selects the table rows of the selected items again (after the rows were loaded). */
  update: () => void
  /** ValueHelpDialog#getTable: the default table (Ui5GridTable public API), null with the table slot. */
  getTable: () => unknown
  /** ValueHelpDialog#getTableAsync */
  getTableAsync: () => Promise<unknown>
}
