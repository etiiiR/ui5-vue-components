import type { VNode } from 'vue'
import type { Ui5BindingInput, Ui5InputBaseEventListeners, Ui5InputBaseProperty, Ui5InputBaseProps, Ui5InputBasePublicApi, Ui5ManagedObjectEventHandler } from './ui5InputBase'

export type Ui5InputType
  = | 'Text'
    | 'Date'
    | 'Datetime'
    | 'DatetimeLocale'
    | 'Email'
    | 'Month'
    | 'Number'
    | 'Tel'
    | 'Time'
    | 'Url'
    | 'Week'
    | 'Password'

export type Ui5InputTextFormatMode = 'Value' | 'Key' | 'ValueKey' | 'KeyValue'
export type Ui5InputDescriptionAlign = 'Start' | 'End'
export type Ui5InputProperty = Ui5InputBaseProperty | keyof Ui5InputProperties
export type Ui5InputFilterFunction = (value: string, item: unknown, filterAdditionalText?: boolean) => boolean | undefined
export type Ui5InputRowResultFunction = (row: unknown) => string
export type Ui5InputSuggestionRowValidator = (row: unknown) => Ui5InputSuggestionItem | null | undefined

export interface Ui5InputProperties {
  type: Ui5InputType
  maxLength: number
  dateFormat: string
  showValueHelp: boolean
  valueHelpIconSrc: string
  showSuggestion: boolean
  valueHelpOnly: boolean
  filterSuggests: boolean
  maxSuggestionWidth: string | null
  startSuggestion: number
  showTableSuggestionValueHelp: boolean
  description: string | null
  descriptionAlign: Ui5InputDescriptionAlign
  fieldWidth: string
  valueLiveUpdate: boolean
  selectedKey: string
  textFormatMode: Ui5InputTextFormatMode
  textFormatter: ((item: unknown) => string) | null
  suggestionRowValidator: Ui5InputSuggestionRowValidator | null
  enableSuggestionsHighlighting: boolean
  enableTableAutoPopinMode: boolean
  autocomplete: boolean
  showClearIcon: boolean
  highlightAccKeysRef: boolean
  accesskey: string
}

/** Vue-friendly shape for sap.ui.core.Item values in the suggestionItems aggregation. */
export interface Ui5InputSuggestionItem {
  id?: string
  key?: string
  text?: string
  additionalText?: string
  enabled?: boolean
  visible?: boolean
  icon?: string
  getId?: () => string
  getKey?: () => string
  getText?: () => string
  getAdditionalText?: () => string
  getEnabled?: () => boolean
  getVisible?: () => boolean
}

export interface Ui5InputSuggestionColumn {
  id?: string
  label?: string
  header?: string
  property?: string
  width?: string | null
  visible?: boolean
  importance?: 'High' | 'Medium' | 'Low' | 'None'
  demandPopin?: boolean
  minScreenWidth?: string | null
  autoPopinWidth?: number
  popinDisplay?: 'Block' | 'Inline' | 'WithoutHeader'
  getLabel?: () => string
  getHeader?: () => unknown
  getProperty?: () => string
  getWidth?: () => string | null
  getVisible?: () => boolean
  getImportance?: () => 'High' | 'Medium' | 'Low' | 'None'
  getDemandPopin?: () => boolean
  getMinScreenWidth?: () => string | null
  getAutoPopinWidth?: () => number
  getPopinDisplay?: () => 'Block' | 'Inline' | 'WithoutHeader'
}

type GetterName<Name extends string> = `get${Capitalize<Name>}`
type SetterName<Name extends string> = `set${Capitalize<Name>}`
type Ui5InputPublicProperties = Omit<Ui5InputProperties, 'highlightAccKeysRef' | 'accesskey'>
type Ui5InputPropertyApi = {
  [Name in keyof Ui5InputPublicProperties as GetterName<Name & string>]: () => Ui5InputPublicProperties[Name]
} & {
  [Name in keyof Ui5InputPublicProperties as SetterName<Name & string>]: (value: Ui5InputPublicProperties[Name]) => Ui5InputPublicApi
}

export type Ui5InputProps = Omit<Ui5InputBaseProps, 'type' | 'maxLength' | 'autocomplete'> & Partial<Ui5InputProperties> & {
  list?: string
  suggestionItems?: Ui5InputSuggestionItem[]
  suggestionColumns?: Ui5InputSuggestionColumn[]
  suggestionRows?: unknown[]
}

export interface Ui5InputEventListeners extends Ui5InputBaseEventListeners {
  'onUpdate:modelValue'?: (value: string) => unknown
  'onUpdate:suggestionItems'?: (items: Ui5InputSuggestionItem[]) => unknown
  'onUpdate:suggestionColumns'?: (columns: Ui5InputSuggestionColumn[]) => unknown
  'onUpdate:suggestionRows'?: (rows: unknown[]) => unknown
  'onLiveChange'?: (event: Ui5InputLiveChangeEvent) => unknown
  'onValueHelpRequest'?: (event: Ui5InputValueHelpRequestEvent) => unknown
  'onSuggest'?: (event: Ui5InputSuggestEvent) => unknown
  'onSuggestionItemSelected'?: (event: Ui5InputSuggestionItemSelectedEvent) => unknown
  'onSubmit'?: (event: Ui5InputSubmitEvent) => unknown
  'onPropertyChange'?: (property: Ui5InputProperty, value: unknown) => unknown
}

export interface Ui5InputLiveChangeEvent {
  value: string
  escPressed?: boolean
  previousValue?: string
}

export interface Ui5InputValueHelpRequestEvent {
  fromSuggestions?: boolean
  fromKeyboard?: boolean
  /** SAP internal compatibility parameter used by selected consumers. */
  _userInputValue?: string
}

export interface Ui5InputSuggestEvent {
  suggestValue: string
  suggestionColumns?: unknown
}

export interface Ui5InputSuggestionItemSelectedEvent {
  selectedItem?: unknown
  selectedRow?: unknown
}

export interface Ui5InputSubmitEvent {
  value: string
}

type Ui5InputAccessibilityInfo = Omit<ReturnType<Ui5InputBasePublicApi['getAccessibilityInfo']>, 'role'> & { role: string }

export type Ui5InputPublicApi = Omit<Ui5InputBasePublicApi, 'getAccessibilityInfo' | 'getFormObservingProperties' | 'isDestroyed' | 'prop'> & {
  isDestroyed: () => boolean
  isDestroyStarted: () => boolean
  getAccessibilityInfo: () => Ui5InputAccessibilityInfo
  getFormObservingProperties: () => ['value', 'description']
  prop: {
    (propertyName: string): unknown
    (propertyName: string, value: unknown): Ui5InputPublicApi
  }
} & Ui5InputPropertyApi & {
  getSuggestionItems: () => Ui5InputSuggestionItem[]
  addSuggestionItem: (item: Ui5InputSuggestionItem) => Ui5InputPublicApi
  insertSuggestionItem: (item: Ui5InputSuggestionItem, index: number) => Ui5InputPublicApi
  removeSuggestionItem: (itemOrIndex: Ui5InputSuggestionItem | string | number) => Ui5InputSuggestionItem | null
  removeAllSuggestionItems: () => Ui5InputSuggestionItem[]
  destroySuggestionItems: () => Ui5InputPublicApi
  indexOfSuggestionItem: (item: Ui5InputSuggestionItem) => number
  bindSuggestionItems: (bindingInfo: Ui5BindingInput, template?: unknown) => Ui5InputPublicApi
  unbindSuggestionItems: (suppressReset?: boolean) => Ui5InputPublicApi
  getSuggestionColumns: () => Ui5InputSuggestionColumn[]
  addSuggestionColumn: (column: Ui5InputSuggestionColumn) => Ui5InputPublicApi
  insertSuggestionColumn: (column: Ui5InputSuggestionColumn, index: number) => Ui5InputPublicApi
  removeSuggestionColumn: (columnOrIndex: Ui5InputSuggestionColumn | string | number) => Ui5InputSuggestionColumn | null
  removeAllSuggestionColumns: () => Ui5InputSuggestionColumn[]
  destroySuggestionColumns: () => Ui5InputPublicApi
  indexOfSuggestionColumn: (column: Ui5InputSuggestionColumn) => number
  bindSuggestionColumns: (bindingInfo: Ui5BindingInput, template?: unknown) => Ui5InputPublicApi
  unbindSuggestionColumns: (suppressReset?: boolean) => Ui5InputPublicApi
  getSuggestionRows: () => unknown[]
  addSuggestionRow: (row: unknown) => Ui5InputPublicApi
  insertSuggestionRow: (row: unknown, index: number) => Ui5InputPublicApi
  removeSuggestionRow: (rowOrIndex: unknown | number) => unknown
  removeAllSuggestionRows: () => unknown[]
  destroySuggestionRows: () => Ui5InputPublicApi
  indexOfSuggestionRow: (row: unknown) => number
  bindSuggestionRows: (bindingInfo: Ui5BindingInput, template?: unknown) => Ui5InputPublicApi
  unbindSuggestionRows: (suppressReset?: boolean) => Ui5InputPublicApi
  getSuggestionItemByKey: (key: string) => Ui5InputSuggestionItem | undefined
  setFilterFunction: (filter: Ui5InputFilterFunction | null) => Ui5InputPublicApi
  setRowResultFunction: (result: Ui5InputRowResultFunction | null) => Ui5InputPublicApi
  cancelPendingSuggest: () => void
  updateSuggestionItems: () => Ui5InputPublicApi
  updateSuggestionRows: () => Ui5InputPublicApi
  closeSuggestions: () => void
  showItems: (filter?: Ui5InputFilterFunction) => void
  attachLiveChange: (handler: Ui5ManagedObjectEventHandler, listener?: unknown) => Ui5InputPublicApi
  detachLiveChange: (handler: Ui5ManagedObjectEventHandler, listener?: unknown) => Ui5InputPublicApi
  fireLiveChange: (parameters: Ui5InputLiveChangeEvent) => Ui5InputPublicApi
  attachValueHelpRequest: (handler: Ui5ManagedObjectEventHandler, listener?: unknown) => Ui5InputPublicApi
  detachValueHelpRequest: (handler: Ui5ManagedObjectEventHandler, listener?: unknown) => Ui5InputPublicApi
  fireValueHelpRequest: (parameters: Ui5InputValueHelpRequestEvent) => Ui5InputPublicApi
  attachSuggest: (handler: Ui5ManagedObjectEventHandler, listener?: unknown) => Ui5InputPublicApi
  detachSuggest: (handler: Ui5ManagedObjectEventHandler, listener?: unknown) => Ui5InputPublicApi
  fireSuggest: (parameters: Ui5InputSuggestEvent) => Ui5InputPublicApi
  attachSuggestionItemSelected: (handler: Ui5ManagedObjectEventHandler, listener?: unknown) => Ui5InputPublicApi
  detachSuggestionItemSelected: (handler: Ui5ManagedObjectEventHandler, listener?: unknown) => Ui5InputPublicApi
  fireSuggestionItemSelected: (parameters: Ui5InputSuggestionItemSelectedEvent) => Ui5InputPublicApi
  attachSubmit: (handler: Ui5ManagedObjectEventHandler, listener?: unknown) => Ui5InputPublicApi
  detachSubmit: (handler: Ui5ManagedObjectEventHandler, listener?: unknown) => Ui5InputPublicApi
  fireSubmit: (parameters: Ui5InputSubmitEvent) => Ui5InputPublicApi
  setValue: (value: string) => Ui5InputPublicApi
  setDOMValue: (value: string) => void
  getDOMValue: () => string | undefined
  /** @internal */
  _getIsSuggestionPopupOpen: () => boolean
  _getInputValue: (value?: unknown) => string
  updateInputField: (value: unknown) => void
  updateInputFieldOnMobile: (value: unknown) => void
  updateInputFieldOnDesktop: (value: unknown) => void
  getAccessibilityInfo: () => Ui5InputAccessibilityInfo
  getAccessKeysFocusTarget: () => HTMLInputElement | null
  onAccKeysHighlightStart: () => void
  onAccKeysHighlightEnd: () => void
  preventChangeOnFocusLeave: (event?: FocusEvent) => boolean
  shouldSuggetionsPopoverOpenOnMobile: (event?: Event) => boolean
  isValueHelpOnlyOpener: (target?: EventTarget | null) => boolean
  onkeydown: (event?: KeyboardEvent) => void
  onkeyup: (event?: KeyboardEvent) => void
  onsapright: () => void
  clone: (idSuffix?: string, localIds?: string[], options?: Record<string, unknown>) => VNode
  onchange: (event?: Event) => void
  onfocusin: (event?: FocusEvent) => void
  oninput: (event?: Event) => void
  oncompositionend: (event?: CompositionEvent) => void
  onmousedown: (event?: MouseEvent) => void
  onsapenter: (event?: KeyboardEvent) => void
  onsapescape: (event?: KeyboardEvent) => void
  onsapfocusleave: (event?: FocusEvent) => void
  ontap: (event?: Event) => void
  getSelectedItem: () => string | null
  setSelectedItem: (value: string | Ui5InputSuggestionItem | null) => Ui5InputPublicApi
  getSelectedRow: () => string | null
  setSelectedRow: (value: unknown) => Ui5InputPublicApi
  getMetadata: () => ReturnType<Ui5InputBasePublicApi['getMetadata']>
}
