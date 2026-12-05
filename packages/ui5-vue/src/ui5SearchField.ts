import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { VNode } from 'vue'
import type { Ui5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import type { Ui5CustomData, Ui5CustomDataSettings } from './ui5CustomData'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'

export interface Ui5SearchFieldSuggestionItem {
  key?: string
  text: string
  icon?: string
  description?: string
  [key: string]: unknown
}

export interface Ui5SearchFieldSearchEvent {
  query: string
  suggestionItem?: Ui5SearchFieldSuggestionItem
  refreshButtonPressed: boolean
  clearButtonPressed: boolean
  searchButtonPressed: boolean
  escPressed?: boolean
}

export interface Ui5SearchFieldProps {
  id?: string
  modelValue?: string | null
  value?: string | null
  width?: string | null
  enabled?: boolean
  visible?: boolean
  maxLength?: number
  placeholder?: string | null
  showMagnifier?: boolean
  showRefreshButton?: boolean
  refreshButtonTooltip?: string | null
  showSearchButton?: boolean
  enableSuggestions?: boolean
  selectOnFocus?: boolean
  ariaDescribedBy?: string | string[]
  ariaLabelledBy?: string | string[]
  ariaControls?: string | string[]
  tooltip?: Ui5ElementTooltip
  suggestionItems?: Ui5SearchFieldSuggestionItem[]
  customData?: Array<Ui5CustomData | Ui5CustomDataSettings>
}

export interface Ui5SearchFieldPublicApi extends Ui5ControlStyleClassApi<Ui5SearchFieldPublicApi> {
  clone: (idSuffix?: string, localIds?: string[], options?: Record<string, unknown>) => VNode
  placeAt: (reference: string | Element | { getDomRef: () => Element | null }, position?: 'first' | 'last' | 'only' | number) => Ui5SearchFieldPublicApi
  prop: ((propertyName: string) => unknown) & ((propertyName: string, value: unknown) => Ui5SearchFieldPublicApi | undefined)
  getId: () => string
  getTooltip: () => Ui5ElementTooltip
  setTooltip: (tooltip: Ui5ElementTooltip) => Ui5SearchFieldPublicApi
  getTooltip_AsString: () => string | undefined
  getTooltip_Text: () => string | null | undefined
  destroyTooltip: () => Ui5SearchFieldPublicApi
  getCustomData: () => Ui5CustomData[]
  addCustomData: (value: Ui5CustomData | Ui5CustomDataSettings) => Ui5SearchFieldPublicApi
  insertCustomData: (value: Ui5CustomData | Ui5CustomDataSettings, index: number) => Ui5SearchFieldPublicApi
  indexOfCustomData: (value: Ui5CustomData | string) => number
  removeCustomData: (value: Ui5CustomData | string | number) => Ui5CustomData | null
  removeAllCustomData: () => Ui5CustomData[]
  destroyCustomData: () => Ui5SearchFieldPublicApi
  data: {
    (): Record<string, unknown>
    (key: string): unknown | null
    (values: Record<string, unknown> | null): Ui5SearchFieldPublicApi
    (key: string, value: unknown, writeToDom?: boolean): Ui5SearchFieldPublicApi
  }
  getMetadata: () => typeof import('./ui5SearchFieldMetadata').ui5SearchFieldMetadata
  getModel: (modelName?: string) => Ui5ModelInstance | undefined
  setModel: (model: Ui5ModelInstance | null | undefined, modelName?: string) => Ui5SearchFieldPublicApi
  hasModel: (modelName?: string) => boolean
  getOwnModels: () => ReadonlyMap<string, Ui5ModelInstance>
  getBindingContext: (modelName?: string) => Ui5ModelBindingContext | null | undefined
  setBindingContext: (context: Ui5ModelBindingContext | null | undefined, modelName?: string) => Ui5SearchFieldPublicApi
  getBindingContextPath: (modelName?: string) => string | undefined
  isA: (type: string | string[]) => boolean
  toString: () => string
  getDomRef: () => HTMLElement | null
  getFocusDomRef: () => HTMLInputElement | null
  getInputElement: () => HTMLInputElement | null
  getFocusInfo: () => { id: string, cursorPos?: number }
  applyFocusInfo: (info: { cursorPos?: number, preventScroll?: boolean }) => Ui5SearchFieldPublicApi
  isFocusable: () => boolean
  getAccessibilityInfo: () => { role: string, type: string, description: string, focusable: boolean, enabled: boolean, editable: boolean }
  getPopupAnchorDomRef: () => HTMLFormElement | null
  getOverflowToolbarConfig: () => { canOverflow: true, autoCloseEvents: string[], propsUnrelatedToSize: string[] }
  _getToolbarInteractive: () => boolean
  getFormDoNotAdjustWidth: () => false
  getFormFormattedValue: () => string
  getFormValueProperty: () => 'value'
  getFormObservingProperties: () => ['value']
  getFormRenderAsControl: () => false
  hasLabelableHTMLElement: () => true
  getProperty: (name: keyof Ui5SearchFieldProps) => unknown
  setProperty: (name: keyof Ui5SearchFieldProps, value: unknown) => Ui5SearchFieldPublicApi
  getValue: () => string
  setValue: (value: string | null) => Ui5SearchFieldPublicApi
  clear: (options?: { value?: string, clearButton?: boolean }) => Ui5SearchFieldPublicApi
  getWidth: () => string | null
  setWidth: (value: string | null) => Ui5SearchFieldPublicApi
  getEnabled: () => boolean
  setEnabled: (value: boolean) => Ui5SearchFieldPublicApi
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5SearchFieldPublicApi
  getMaxLength: () => number
  setMaxLength: (value: number) => Ui5SearchFieldPublicApi
  getPlaceholder: () => string | null
  setPlaceholder: (value: string | null) => Ui5SearchFieldPublicApi
  getShowMagnifier: () => boolean
  setShowMagnifier: (value: boolean) => Ui5SearchFieldPublicApi
  getShowRefreshButton: () => boolean
  setShowRefreshButton: (value: boolean) => Ui5SearchFieldPublicApi
  getRefreshButtonTooltip: () => string | null
  setRefreshButtonTooltip: (value: string | null) => Ui5SearchFieldPublicApi
  getShowSearchButton: () => boolean
  setShowSearchButton: (value: boolean) => Ui5SearchFieldPublicApi
  getEnableSuggestions: () => boolean
  setEnableSuggestions: (value: boolean) => Ui5SearchFieldPublicApi
  getSelectOnFocus: () => boolean
  setSelectOnFocus: (value: boolean) => Ui5SearchFieldPublicApi
  getAriaDescribedBy: () => string[]
  setAriaDescribedBy: (ids: string | string[]) => Ui5SearchFieldPublicApi
  addAriaDescribedBy: (id: string) => Ui5SearchFieldPublicApi
  removeAriaDescribedBy: (idOrIndex: string | number) => string | null
  removeAllAriaDescribedBy: () => string[]
  getAriaLabelledBy: () => string[]
  setAriaLabelledBy: (ids: string | string[]) => Ui5SearchFieldPublicApi
  addAriaLabelledBy: (id: string) => Ui5SearchFieldPublicApi
  removeAriaLabelledBy: (idOrIndex: string | number) => string | null
  removeAllAriaLabelledBy: () => string[]
  getAriaControls: () => string[]
  setAriaControls: (ids: string | string[]) => Ui5SearchFieldPublicApi
  addAriaControls: (id: string) => Ui5SearchFieldPublicApi
  removeAriaControls: (idOrIndex: string | number) => string | null
  addAriaControl: (id: string) => Ui5SearchFieldPublicApi
  removeAriaControl: (idOrIndex: string | number) => string | null
  removeAllAriaControls: () => string[]
  getSuggestionItems: () => Ui5SearchFieldSuggestionItem[]
  setSuggestionItems: (items: Ui5SearchFieldSuggestionItem[]) => Ui5SearchFieldPublicApi
  addSuggestionItem: (item: Ui5SearchFieldSuggestionItem) => Ui5SearchFieldPublicApi
  insertSuggestionItem: (item: Ui5SearchFieldSuggestionItem, index: number) => Ui5SearchFieldPublicApi
  removeSuggestionItem: (itemOrIndex: Ui5SearchFieldSuggestionItem | number) => Ui5SearchFieldSuggestionItem | null
  removeAllSuggestionItems: () => Ui5SearchFieldSuggestionItem[]
  destroySuggestionItems: () => Ui5SearchFieldPublicApi
  indexOfSuggestionItem: (item: Ui5SearchFieldSuggestionItem) => number
  suggest: (show?: boolean) => Ui5SearchFieldPublicApi
  isSuggestionOpen: () => boolean
  focus: (options?: FocusOptions) => Ui5SearchFieldPublicApi
  blur: () => Ui5SearchFieldPublicApi
  attachSearch: (handler: (event: Ui5SearchFieldSearchEvent) => void) => Ui5SearchFieldPublicApi
  detachSearch: (handler: (event: Ui5SearchFieldSearchEvent) => void) => Ui5SearchFieldPublicApi
  attachChange: (handler: (event: { value: string }) => void) => Ui5SearchFieldPublicApi
  detachChange: (handler: (event: { value: string }) => void) => Ui5SearchFieldPublicApi
  attachLiveChange: (handler: (event: { newValue: string }) => void) => Ui5SearchFieldPublicApi
  detachLiveChange: (handler: (event: { newValue: string }) => void) => Ui5SearchFieldPublicApi
  attachSuggest: (handler: (event: { suggestValue: string }) => void) => Ui5SearchFieldPublicApi
  detachSuggest: (handler: (event: { suggestValue: string }) => void) => Ui5SearchFieldPublicApi
}
