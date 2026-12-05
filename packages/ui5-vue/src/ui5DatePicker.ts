import type { Ui5CalendarDateTypeRange, Ui5CalendarLegendAssociation, Ui5CalendarType, Ui5CalendarWeekNumbering } from './ui5Calendar'
import type { Ui5CustomData, Ui5CustomDataSettings } from './ui5CustomData'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5BusyIndicatorSize, Ui5InputBasePublicApi, Ui5TextAlign, Ui5TextDirection, Ui5ValueState } from './ui5InputBase'

export type Ui5DatePickerDisplayFormat = 'short' | 'medium' | 'long' | 'full' | string
export type Ui5DatePickerAssociation = string | { getId: () => string }

export interface Ui5DatePickerProps {
  id?: string
  tooltip?: Ui5ElementTooltip
  fieldHelpDisplay?: Ui5DatePickerAssociation | null
  customData?: Array<Ui5CustomData | Ui5CustomDataSettings>
  layoutData?: unknown | null
  dependents?: unknown[]
  dragDropConfig?: unknown[]
  blocked?: boolean
  busy?: boolean
  busyIndicatorDelay?: number
  busyIndicatorSize?: Ui5BusyIndicatorSize
  name?: string | null
  modelValue?: string
  dateValue?: Date | null
  ariaLabel?: string
  placeholder?: string | null
  valueState?: Ui5ValueState
  valueStateText?: string | null
  formattedValueStateText?: string | null
  showValueStateMessage?: boolean
  textAlign?: Ui5TextAlign
  textDirection?: Ui5TextDirection
  locale?: string
  displayFormat?: Ui5DatePickerDisplayFormat
  displayFormatType?: Ui5CalendarType | '' | null
  valueFormat?: string
  minDate?: string | Date
  maxDate?: string | Date
  initialFocusedDateValue?: Date | null
  width?: string
  enabled?: boolean
  editable?: boolean
  required?: boolean
  showCurrentDateButton?: boolean
  showFooter?: boolean
  hideInput?: boolean
  specialDates?: Ui5CalendarDateTypeRange[]
  calendarWeekNumbering?: Ui5CalendarWeekNumbering | null
  secondaryCalendarType?: Ui5CalendarType | null
  legend?: string | Ui5CalendarLegendAssociation | null
  ariaLabelledBy?: string | string[]
  ariaDescribedBy?: string | string[]
  fieldGroupIds?: string[]
  visible?: boolean
}

export type Ui5DatePickerEvent = 'input' | 'liveChange' | 'change' | 'open' | 'close' | 'navigate' | 'afterValueHelpOpen' | 'afterValueHelpClose'

export interface Ui5DatePickerLiveChangeEvent {
  value: string
  previousValue: string
  escPressed?: boolean
  newValue?: string
}

export interface Ui5DatePickerManagedEvent {
  readonly type: string
  readonly target: Ui5DatePickerPublicApi
  readonly parameters: Readonly<Record<string, unknown>>
  getId: () => string
  getSource: () => Ui5DatePickerPublicApi
  getParameter: (name: string) => unknown
  getParameters: () => Readonly<Record<string, unknown>>
  preventDefault: () => void
  cancelBubble: () => void
  isDefaultPrevented: () => boolean
}

export type Ui5DatePickerEventHandler<TListener = unknown> = (this: TListener, event: Ui5DatePickerManagedEvent, data?: unknown) => unknown
export type Ui5DatePickerEventAttachArguments<TListener = unknown>
  = | [handler: Ui5DatePickerEventHandler<TListener>, listener?: TListener]
    | [data: unknown, handler: Ui5DatePickerEventHandler<TListener>, listener?: TListener]

type Ui5DatePickerInheritedEventName = 'FormatError' | 'ModelContextChange' | 'ParseError' | 'ValidateFieldGroup' | 'ValidationError' | 'ValidationSuccess'
type Ui5DatePickerInheritedEventApi = {
  [Name in Ui5DatePickerInheritedEventName as `attach${Name}`]: <TListener = unknown>(...args: Ui5DatePickerEventAttachArguments<TListener>) => Ui5DatePickerPublicApi
} & {
  [Name in Ui5DatePickerInheritedEventName as `detach${Name}`]: <TListener = unknown>(handler: Ui5DatePickerEventHandler<TListener>, listener?: TListener) => Ui5DatePickerPublicApi
} & {
  [Name in Ui5DatePickerInheritedEventName as `fire${Name}`]: (parameters?: Record<string, unknown>) => Ui5DatePickerPublicApi
}
type Ui5DatePickerGeneratedEventName = Ui5DatePickerInheritedEventName | 'Input' | 'Change' | 'Close' | 'Navigate' | 'Open' | 'AfterValueHelpOpen' | 'AfterValueHelpClose'
type Ui5DatePickerGeneratedEventMethod = `attach${Ui5DatePickerGeneratedEventName}` | `detach${Ui5DatePickerGeneratedEventName}` | `fire${Ui5DatePickerGeneratedEventName}`
export interface Ui5DatePickerApiCore extends Omit<Ui5DatePickerOwnApi, Ui5DatePickerGeneratedEventMethod> {}

export interface Ui5DatePickerNavigateEvent {
  dateRange: { startDate: Date, endDate: Date }
  afterPopupOpened?: boolean
}

export interface Ui5DatePickerOwnApi {
  getId: () => string
  getDomRef: (suffix?: string) => HTMLElement | null
  getFocusDomRef: () => HTMLInputElement | null
  getIdForLabel: () => string
  getInterface: () => Ui5DatePickerPublicApi
  isDestroyStarted: () => boolean
  getAggregation: (aggregationName: string, defaultForCreation?: unknown) => unknown
  setAggregation: (aggregationName: string, value: unknown, suppressInvalidate?: boolean) => Ui5DatePickerPublicApi
  addAggregation: (aggregationName: string, value: unknown, suppressInvalidate?: boolean) => Ui5DatePickerPublicApi
  insertAggregation: (aggregationName: string, value: unknown, index: number, suppressInvalidate?: boolean) => Ui5DatePickerPublicApi
  indexOfAggregation: (aggregationName: string, value: unknown) => number
  removeAggregation: (aggregationName: string, valueOrIndex: unknown, suppressInvalidate?: boolean) => unknown | null
  removeAllAggregation: (aggregationName: string, suppressInvalidate?: boolean) => unknown[]
  destroyAggregation: (aggregationName: string, suppressInvalidate?: boolean) => Ui5DatePickerPublicApi
  updateAggregation: (aggregationName: string, reason?: string, eventInfo?: unknown) => void
  refreshAggregation: (aggregationName: string) => void
  getAssociation: (associationName: string, defaultForCreation?: null | string[]) => string | string[] | null
  setAssociation: (associationName: string, value: Ui5DatePickerAssociation | null, suppressInvalidate?: boolean) => Ui5DatePickerPublicApi
  addAssociation: (associationName: string, value: Ui5DatePickerAssociation, suppressInvalidate?: boolean) => Ui5DatePickerPublicApi
  removeAssociation: (associationName: string, valueOrIndex: unknown, suppressInvalidate?: boolean) => string | null
  removeAllAssociation: (associationName: string, suppressInvalidate?: boolean) => string[]
  isFocusable: () => boolean
  allowTextSelection: (value: boolean) => Ui5DatePickerPublicApi
  getOriginInfo: (propertyName?: string) => { source: string, locale: string } | null
  setPreferUserInteraction: (prefer: boolean) => void
  getTooltip: () => Ui5ElementTooltip
  setTooltip: (value: Ui5ElementTooltip) => Ui5DatePickerPublicApi
  getTooltip_AsString: () => string
  getTooltip_Text: () => string | null
  destroyTooltip: () => Ui5DatePickerPublicApi
  getFieldHelpDisplay: () => string | null
  setFieldHelpDisplay: (value: Ui5DatePickerAssociation | null) => Ui5DatePickerPublicApi
  data: {
    (): Record<string, unknown>
    (key: string): unknown | null
    (data: Record<string, unknown> | null): Ui5DatePickerPublicApi
    (key: string, value: unknown, writeToDom?: boolean): Ui5DatePickerPublicApi
  }
  getCustomData: () => Ui5CustomData[]
  addCustomData: (value: Ui5CustomData | Ui5CustomDataSettings) => Ui5DatePickerPublicApi
  insertCustomData: (value: Ui5CustomData | Ui5CustomDataSettings, index: number) => Ui5DatePickerPublicApi
  indexOfCustomData: (value: Ui5CustomData | string) => number
  removeCustomData: (value: Ui5CustomData | string | number) => Ui5CustomData | null
  removeAllCustomData: () => Ui5CustomData[]
  destroyCustomData: () => Ui5DatePickerPublicApi
  getLayoutData: () => unknown | null
  setLayoutData: (value: unknown | null) => Ui5DatePickerPublicApi
  destroyLayoutData: () => Ui5DatePickerPublicApi
  getDependents: () => unknown[]
  addDependent: (value: unknown) => Ui5DatePickerPublicApi
  insertDependent: (value: unknown, index: number) => Ui5DatePickerPublicApi
  indexOfDependent: (value: unknown) => number
  removeDependent: (value: unknown | number) => unknown | null
  removeAllDependents: () => unknown[]
  destroyDependents: () => Ui5DatePickerPublicApi
  getDragDropConfig: () => unknown[]
  addDragDropConfig: (value: unknown) => Ui5DatePickerPublicApi
  insertDragDropConfig: (value: unknown, index: number) => Ui5DatePickerPublicApi
  indexOfDragDropConfig: (value: unknown) => number
  removeDragDropConfig: (value: unknown | number) => unknown | null
  removeAllDragDropConfig: () => unknown[]
  destroyDragDropConfig: () => Ui5DatePickerPublicApi
  getParent: () => unknown | null
  findAggregatedObjects: (recursive?: boolean, condition?: (value: unknown) => boolean, includeBindingTemplates?: boolean) => unknown[]
  findElements: (recursive?: boolean, condition?: (value: unknown) => boolean, includeBindingTemplates?: boolean) => unknown[]
  isA: (name: string | string[]) => boolean
  addStyleClass: (styleClass: string | null | undefined) => Ui5DatePickerPublicApi
  removeStyleClass: (styleClass: string | null | undefined) => Ui5DatePickerPublicApi
  toggleStyleClass: (styleClass: string | null | undefined, add?: boolean) => Ui5DatePickerPublicApi
  hasStyleClass: (styleClass: string | null | undefined) => boolean
  hasLabelableHTMLElement: () => true
  focus: (options?: FocusOptions) => void
  getBlocked: () => boolean
  setBlocked: (value: boolean) => Ui5DatePickerPublicApi
  getBusy: () => boolean
  setBusy: (value: boolean) => Ui5DatePickerPublicApi
  isBusy: () => boolean
  getBusyIndicatorDelay: () => number
  setBusyIndicatorDelay: (value: number) => Ui5DatePickerPublicApi
  getBusyIndicatorSize: () => Ui5BusyIndicatorSize
  setBusyIndicatorSize: (value: Ui5BusyIndicatorSize) => Ui5DatePickerPublicApi
  getEnabled: () => boolean
  setEnabled: (value: boolean) => Ui5DatePickerPublicApi
  getEditable: () => boolean
  setEditable: (value: boolean) => Ui5DatePickerPublicApi
  getRequired: () => boolean
  setRequired: (value: boolean) => Ui5DatePickerPublicApi
  getName: () => string
  setName: (value: string | null) => Ui5DatePickerPublicApi
  getPlaceholder: () => string
  setPlaceholder: (value: string | null) => Ui5DatePickerPublicApi
  getValueState: () => Ui5ValueState
  setValueState: (value: Ui5ValueState) => Ui5DatePickerPublicApi
  getValueStateText: () => string
  setValueStateText: (value: string | null) => Ui5DatePickerPublicApi
  getFormattedValueStateText: () => string | null
  setFormattedValueStateText: (value: string | null) => Ui5DatePickerPublicApi
  destroyFormattedValueStateText: () => Ui5DatePickerPublicApi
  useEnabledPropagator: (enabled: boolean) => void
  getShowValueStateMessage: () => boolean
  setShowValueStateMessage: (value: boolean) => Ui5DatePickerPublicApi
  getTextAlign: () => Ui5TextAlign
  setTextAlign: (value: Ui5TextAlign) => Ui5DatePickerPublicApi
  getTextDirection: () => Ui5TextDirection
  setTextDirection: (value: Ui5TextDirection) => Ui5DatePickerPublicApi
  getAccessibilityInfo: () => {
    role: 'textbox'
    type: string
    description: string
    focusable: boolean
    enabled: boolean
    editable: boolean
  }
  attachLiveChange: <TListener = unknown>(...args: Ui5DatePickerEventAttachArguments<TListener>) => Ui5DatePickerPublicApi
  detachLiveChange: <TListener = unknown>(handler: Ui5DatePickerEventHandler<TListener>, listener?: TListener) => Ui5DatePickerPublicApi
  fireLiveChange: (parameters: Ui5DatePickerLiveChangeEvent) => Ui5DatePickerPublicApi
  attachInput: <TListener = unknown>(...args: Ui5DatePickerEventAttachArguments<TListener>) => Ui5DatePickerPublicApi
  detachInput: <TListener = unknown>(handler: Ui5DatePickerEventHandler<TListener>, listener?: TListener) => Ui5DatePickerPublicApi
  fireInput: (parameters?: Record<string, unknown>) => Ui5DatePickerPublicApi
  attachChange: <TListener = unknown>(...args: Ui5DatePickerEventAttachArguments<TListener>) => Ui5DatePickerPublicApi
  detachChange: <TListener = unknown>(handler: Ui5DatePickerEventHandler<TListener>, listener?: TListener) => Ui5DatePickerPublicApi
  fireChange: (parameters?: Record<string, unknown>) => Ui5DatePickerPublicApi
  attachOpen: <TListener = unknown>(...args: Ui5DatePickerEventAttachArguments<TListener>) => Ui5DatePickerPublicApi
  detachOpen: <TListener = unknown>(handler: Ui5DatePickerEventHandler<TListener>, listener?: TListener) => Ui5DatePickerPublicApi
  fireOpen: (parameters?: Record<string, unknown>) => Ui5DatePickerPublicApi
  attachClose: <TListener = unknown>(...args: Ui5DatePickerEventAttachArguments<TListener>) => Ui5DatePickerPublicApi
  detachClose: <TListener = unknown>(handler: Ui5DatePickerEventHandler<TListener>, listener?: TListener) => Ui5DatePickerPublicApi
  fireClose: (parameters?: Record<string, unknown>) => Ui5DatePickerPublicApi
  attachNavigate: <TListener = unknown>(...args: Ui5DatePickerEventAttachArguments<TListener>) => Ui5DatePickerPublicApi
  detachNavigate: <TListener = unknown>(handler: Ui5DatePickerEventHandler<TListener>, listener?: TListener) => Ui5DatePickerPublicApi
  fireNavigate: (parameters?: Record<string, unknown>) => Ui5DatePickerPublicApi
  attachAfterValueHelpOpen: <TListener = unknown>(...args: Ui5DatePickerEventAttachArguments<TListener>) => Ui5DatePickerPublicApi
  detachAfterValueHelpOpen: <TListener = unknown>(handler: Ui5DatePickerEventHandler<TListener>, listener?: TListener) => Ui5DatePickerPublicApi
  fireAfterValueHelpOpen: (parameters?: Record<string, unknown>) => Ui5DatePickerPublicApi
  attachAfterValueHelpClose: <TListener = unknown>(...args: Ui5DatePickerEventAttachArguments<TListener>) => Ui5DatePickerPublicApi
  detachAfterValueHelpClose: <TListener = unknown>(handler: Ui5DatePickerEventHandler<TListener>, listener?: TListener) => Ui5DatePickerPublicApi
  fireAfterValueHelpClose: (parameters?: Record<string, unknown>) => Ui5DatePickerPublicApi
  attachEvent: <TListener = unknown>(eventId: string, ...args: Ui5DatePickerEventAttachArguments<TListener>) => Ui5DatePickerPublicApi
  attachEventOnce: <TListener = unknown>(eventId: string, ...args: Ui5DatePickerEventAttachArguments<TListener>) => Ui5DatePickerPublicApi
  detachEvent: <TListener = unknown>(eventId: string, handler: Ui5DatePickerEventHandler<TListener>, listener?: TListener) => Ui5DatePickerPublicApi
  fireEvent: {
    (eventId: string, parameters?: Record<string, unknown>, allowPreventDefault?: boolean, enableEventBubbling?: boolean): Ui5DatePickerPublicApi | boolean
    (eventId: string, allowPreventDefault: boolean, enableEventBubbling?: boolean): Ui5DatePickerPublicApi | boolean
  }
  getValue: () => string
  setValue: (value: string) => Ui5DatePickerPublicApi
  getDateValue: () => Date | null
  setDateValue: (value: Date | null) => Ui5DatePickerPublicApi
  getDisplayFormat: () => Ui5DatePickerDisplayFormat
  setDisplayFormat: (value: Ui5DatePickerDisplayFormat) => Ui5DatePickerPublicApi
  getValueFormat: () => string
  setValueFormat: (value: string) => Ui5DatePickerPublicApi
  getCalendarWeekNumbering: () => Ui5CalendarWeekNumbering | null
  setCalendarWeekNumbering: (value: Ui5CalendarWeekNumbering | null) => Ui5DatePickerPublicApi
  getSpecialDates: () => Ui5CalendarDateTypeRange[]
  addSpecialDate: (range: Ui5CalendarDateTypeRange) => Ui5DatePickerPublicApi
  insertSpecialDate: (range: Ui5CalendarDateTypeRange, index: number) => Ui5DatePickerPublicApi
  indexOfSpecialDate: (range: Ui5CalendarDateTypeRange) => number
  removeSpecialDate: (range: Ui5CalendarDateTypeRange | number) => Ui5CalendarDateTypeRange | null
  removeAllSpecialDates: () => Ui5CalendarDateTypeRange[]
  destroySpecialDates: () => Ui5DatePickerPublicApi
  getShowCurrentDateButton: () => boolean
  setShowCurrentDateButton: (value: boolean) => Ui5DatePickerPublicApi
  setCurrentDateButton: (value: boolean) => Ui5DatePickerPublicApi
  getHideInput: () => boolean
  setHideInput: (value: boolean) => Ui5DatePickerPublicApi
  getShowFooter: () => boolean
  setShowFooter: (value: boolean) => Ui5DatePickerPublicApi
  openBy: (domRef: HTMLElement) => void
  getMetadata: () => typeof import('./ui5DatePickerMetadata').ui5DatePickerMetadata
  getDisplayFormatType: () => Ui5CalendarType | ''
  setDisplayFormatType: (value: Ui5CalendarType | '') => Ui5DatePickerPublicApi
  getSecondaryCalendarType: () => Ui5CalendarType | null
  setSecondaryCalendarType: (value: Ui5CalendarType | null) => Ui5DatePickerPublicApi
  getMinDate: () => Date | null
  setMinDate: (value: Date | null | undefined) => Ui5DatePickerPublicApi
  getMaxDate: () => Date | null
  setMaxDate: (value: Date | null | undefined) => Ui5DatePickerPublicApi
  getInitialFocusedDateValue: () => Date | null
  setInitialFocusedDateValue: (value: Date | null) => Ui5DatePickerPublicApi
  getFormFormattedValue: () => string
  getFormValueProperty: () => 'value'
  getFormObservingProperties: () => ['value']
  getFormRenderAsControl: () => false
  isValidValue: () => boolean
  getWidth: () => string
  setWidth: (value: string) => Ui5DatePickerPublicApi
  getLegend: () => string | null
  setLegend: (value: string | Ui5CalendarLegendAssociation | null) => Ui5DatePickerPublicApi
  getAriaLabelledBy: () => string[]
  addAriaLabelledBy: (value: Ui5DatePickerAssociation) => Ui5DatePickerPublicApi
  removeAriaLabelledBy: (value: Ui5DatePickerAssociation | number) => string | null
  removeAllAriaLabelledBy: () => string[]
  getAriaDescribedBy: () => string[]
  addAriaDescribedBy: (value: Ui5DatePickerAssociation) => Ui5DatePickerPublicApi
  removeAriaDescribedBy: (value: Ui5DatePickerAssociation | number) => string | null
  removeAllAriaDescribedBy: () => string[]
  getFieldGroupIds: () => string[]
  setFieldGroupIds: (value: string[]) => Ui5DatePickerPublicApi
  checkFieldGroupIds: (value?: string | string[]) => boolean
  getControlsByFieldGroupId: (value?: string | string[]) => import('./ui5InputBase').Ui5FieldGroupControlHandle[]
  getControlsByFieldGroup: (value?: string | string[]) => import('./ui5InputBase').Ui5FieldGroupControlHandle[]
  triggerValidateFieldGroup: (fieldGroupIds: string[]) => void
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5DatePickerPublicApi
  /** DatePicker#bindValue / #unbindValue: shorthands for bindProperty('value') / unbindProperty('value'). */
  bindValue: (bindingInfo: import('./ui5InputBase').Ui5BindingInput) => Ui5DatePickerPublicApi
  unbindValue: (suppressReset?: boolean) => Ui5DatePickerPublicApi
}

export type Ui5DatePickerPublicApi = Omit<Ui5InputBasePublicApi, keyof Ui5DatePickerOwnApi | keyof Ui5DatePickerInheritedEventApi>
  & Ui5DatePickerOwnApi
  & Ui5DatePickerInheritedEventApi
