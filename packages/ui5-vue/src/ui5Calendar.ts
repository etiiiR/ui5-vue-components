import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { VNode } from 'vue'
import type { Ui5CustomData, Ui5CustomDataSettings } from './ui5CustomData'
import type { Ui5DateRange } from './ui5DateRange'
import type { Ui5BindingHandle, Ui5BindingInput, Ui5EventDelegate, Ui5FieldGroupControlHandle } from './ui5InputBase'

export interface Ui5CalendarDateRange {
  startDate: Date
  endDate?: Date | null
}

export interface Ui5CalendarDateTypeRange extends Ui5CalendarDateRange {
  customData?: Array<Ui5CustomData | Ui5CustomDataSettings>
  type?: Ui5CalendarDayType
  secondaryType?: Ui5CalendarDayType
  color?: string | null
  ariaHasPopup?: Ui5CalendarHasPopup
  tooltip?: string
}

export type Ui5CalendarDayType = 'None' | 'NonWorking' | 'Working' | `Type${'01' | '02' | '03' | '04' | '05' | '06' | '07' | '08' | '09' | '10' | '11' | '12' | '13' | '14' | '15' | '16' | '17' | '18' | '19' | '20'}`
export type Ui5CalendarHasPopup = 'None' | 'Dialog' | 'Grid' | 'Listbox' | 'Menu' | 'Tree'

export interface Ui5CalendarLegendAssociation {
  getId: () => string
}

export type Ui5CalendarValue = Date | string | null
export type Ui5CalendarWeekNumbering = 'Default' | 'ISO_8601' | 'MiddleEastern' | 'WesternTraditional'
export type Ui5CalendarType = 'Gregorian' | 'Islamic' | 'Japanese' | 'Persian' | 'Buddhist'
export interface Ui5LocaleWeekInfo {
  firstDay: number
  weekend: number[]
  minimalDays?: number
}

export function getUi5LocaleWeekInfo(locale: string): Ui5LocaleWeekInfo | null {
  const intlLocale = new Intl.Locale(locale) as Intl.Locale & {
    getWeekInfo?: () => Ui5LocaleWeekInfo
    weekInfo?: Ui5LocaleWeekInfo
  }
  return intlLocale.weekInfo ?? intlLocale.getWeekInfo?.() ?? null
}

export type Ui5CalendarFocusInfo = FocusOptions & { targetInfo?: unknown }
export type Ui5CalendarBusyIndicatorSize = import('./ui5InputBase').Ui5BusyIndicatorSize

export interface Ui5CalendarProps {
  id?: string
  /** Internal: the sap.f.CalendarInCard mode (toolbar header with Previous / Today / Next / picker button, no group role). */
  _inCard?: boolean
  visible?: boolean
  blocked?: boolean
  busy?: boolean
  busyIndicatorDelay?: number
  busyIndicatorSize?: Ui5CalendarBusyIndicatorSize
  customData?: Array<Ui5CustomData | Ui5CustomDataSettings>
  layoutData?: unknown
  dependents?: unknown[]
  dragDropConfig?: unknown[]
  fieldGroupIds?: string[]
  tooltip?: import('./ui5ElementTooltip').Ui5ElementTooltip
  fieldHelpDisplay?: string | Ui5CalendarLegendAssociation | null
  modelValue?: Ui5CalendarValue
  selectedDates?: Ui5CalendarDateRange[]
  disabledDates?: Ui5CalendarDateRange[]
  specialDates?: Ui5CalendarDateTypeRange[]
  minDate?: Ui5CalendarValue
  maxDate?: Ui5CalendarValue
  locale?: string
  firstDayOfWeek?: number
  months?: number
  singleSelection?: boolean
  intervalSelection?: boolean
  /** Internal composite-control mode for selecting date, month, or year ranges. */
  selectionUnit?: 'day' | 'month' | 'year'
  nonWorkingDays?: number[] | null
  showWeekNumbers?: boolean
  showWeekNumbersHeader?: boolean
  showCurrentDateButton?: boolean
  calendarWeekNumbering?: Ui5CalendarWeekNumbering | null
  primaryCalendarType?: Ui5CalendarType | null
  secondaryCalendarType?: Ui5CalendarType | null
  initialFocusedDate?: Ui5CalendarValue
  width?: string | null
  ariaLabelledBy?: string | string[]
  legend?: string | Ui5CalendarLegendAssociation | null
}

export interface Ui5Event {
  readonly type: string
  readonly target: Ui5CalendarPublicApi
  readonly parameters: Readonly<Record<string, unknown>>
  readonly defaultPrevented: boolean
  preventDefault: () => void
  cancelBubble: () => void
  getId: () => string
  getSource: () => Ui5CalendarPublicApi
  getParameter: (name: string) => unknown
  getParameters: () => Readonly<Record<string, unknown>>
}

export interface Ui5CalendarEvent extends Ui5Event {
  readonly type: 'select' | 'cancel' | 'startDateChange' | 'weekNumberSelect' | 'validateFieldGroup'
  getId: () => Ui5CalendarEvent['type']
}

export type Ui5EventHandler<TListener = unknown> = (this: TListener, event: Ui5Event, data?: unknown) => void
export type Ui5EventAttachArguments<TListener = unknown> = [handler: Ui5EventHandler<TListener>, listener?: TListener] | [data: unknown, handler: Ui5EventHandler<TListener>, listener?: TListener]
export type Ui5CalendarEventHandler<TListener = unknown> = (this: TListener, event: Ui5CalendarEvent, data?: unknown) => void
export type Ui5CalendarAttachArguments<TListener = unknown> = [handler: Ui5CalendarEventHandler<TListener>, listener?: TListener] | [data: unknown, handler: Ui5CalendarEventHandler<TListener>, listener?: TListener]

export interface Ui5CalendarEventListeners {
  'onUpdate:blocked'?: (value: boolean) => void
  'onUpdate:busy'?: (value: boolean) => void
  'onUpdate:busyIndicatorDelay'?: (value: number) => void
  'onUpdate:busyIndicatorSize'?: (value: Ui5CalendarBusyIndicatorSize) => void
  'onUpdate:customData'?: (value: Ui5CustomData[]) => void
  'onUpdate:modelValue'?: (date: Date | null) => void
  'onUpdate:selectedDates'?: (ranges: Ui5CalendarDateRange[]) => void
  'onSelect'?: (event: Ui5CalendarEvent) => void
  'onCancel'?: (event: Ui5CalendarEvent) => void
  'onStartDateChange'?: (event: Ui5CalendarEvent) => void
  'onWeekNumberSelect'?: (event: Ui5CalendarEvent) => void
  'onValidateFieldGroup'?: (event: Ui5CalendarEvent) => void
  'onUpdate:ariaLabelledBy'?: (value: string[]) => void
  'onUpdate:minDate'?: (value: Date | null) => void
  'onUpdate:maxDate'?: (value: Date | null) => void
  'onUpdate:legend'?: (value: string | Ui5CalendarLegendAssociation | null) => void
  'onUpdate:width'?: (value: string | null) => void
  'onUpdate:nonWorkingDays'?: (value: number[] | null) => void
  'onUpdate:firstDayOfWeek'?: (value: number) => void
  'onUpdate:months'?: (value: number) => void
  'onUpdate:singleSelection'?: (value: boolean) => void
  'onUpdate:intervalSelection'?: (value: boolean) => void
  'onUpdate:showWeekNumbers'?: (value: boolean) => void
  'onUpdate:showWeekNumbersHeader'?: (value: boolean) => void
  'onUpdate:showCurrentDateButton'?: (value: boolean) => void
  'onUpdate:calendarWeekNumbering'?: (value: Ui5CalendarWeekNumbering | null) => void
  'onUpdate:initialFocusedDate'?: (value: Date | null) => void
  'onUpdate:primaryCalendarType'?: (value: Ui5CalendarType | null) => void
  'onUpdate:secondaryCalendarType'?: (value: Ui5CalendarType | null) => void
  'onUpdate:visible'?: (value: boolean) => void
  'onUpdate:fieldGroupIds'?: (value: string[]) => void
  'onUpdate:tooltip'?: (value: import('./ui5ElementTooltip').Ui5ElementTooltip) => void
}

export interface Ui5CalendarPublicApi {
  getId: () => string
  applySettings: (settings: Record<string, unknown> | null | undefined, scope?: unknown) => Ui5CalendarPublicApi
  prop: {
    (propertyName: string): unknown
    (propertyName: string, value: unknown): Ui5CalendarPublicApi
  }
  clone: (idSuffix?: string, localIds?: string[], options?: Record<string, unknown>) => VNode
  getOriginInfo: (propertyName?: string) => { source: string, locale: string } | null
  placeAt: (reference: string | Element | { getDomRef: () => Element | null }, position?: 'first' | 'last' | 'only' | number) => Ui5CalendarPublicApi
  getAggregation: (aggregationName: string, defaultForCreation?: unknown) => unknown
  setAggregation: (aggregationName: string, value: unknown, suppressInvalidate?: boolean) => Ui5CalendarPublicApi
  addAggregation: (aggregationName: string, value: unknown, suppressInvalidate?: boolean) => Ui5CalendarPublicApi
  insertAggregation: (aggregationName: string, value: unknown, index: number, suppressInvalidate?: boolean) => Ui5CalendarPublicApi
  indexOfAggregation: (aggregationName: string, value: unknown) => number
  removeAggregation: (aggregationName: string, valueOrIndex: unknown, suppressInvalidate?: boolean) => unknown | null
  removeAllAggregation: (aggregationName: string, suppressInvalidate?: boolean) => unknown[]
  destroyAggregation: (aggregationName: string, suppressInvalidate?: boolean) => Ui5CalendarPublicApi
  updateAggregation: (aggregationName: string, reason?: string, eventInfo?: unknown) => void
  refreshAggregation: (aggregationName: string) => void
  getAssociation: (associationName: string, defaultForCreation?: null | string[]) => string | string[] | null
  setAssociation: (associationName: string, value: string | { getId: () => string } | null, suppressInvalidate?: boolean) => Ui5CalendarPublicApi
  addAssociation: (associationName: string, value: string | { getId: () => string }, suppressInvalidate?: boolean) => Ui5CalendarPublicApi
  removeAssociation: (associationName: string, valueOrIndex: unknown, suppressInvalidate?: boolean) => string | null
  removeAllAssociation: (associationName: string, suppressInvalidate?: boolean) => string[]
  getParent: () => unknown | null
  isDestroyed: () => boolean
  destroy: (suppressInvalidate?: boolean) => void
  getModel: (modelName?: string) => Ui5ModelInstance | undefined
  setModel: (model: Ui5ModelInstance | null | undefined, modelName?: string) => Ui5CalendarPublicApi
  hasModel: (modelName?: string) => boolean
  getOwnModels: () => ReadonlyMap<string, Ui5ModelInstance>
  getBindingContext: (modelName?: string) => Ui5ModelBindingContext | null | undefined
  getBindingContextPath: (modelName?: string) => string | undefined
  setBindingContext: (context: Ui5ModelBindingContext | null | undefined, modelName?: string) => Ui5CalendarPublicApi
  bindObject: (bindingInfo: Ui5BindingInput) => Ui5CalendarPublicApi
  unbindObject: (modelName?: string) => Ui5CalendarPublicApi
  getObjectBinding: (modelName?: string) => Ui5BindingHandle | undefined
  bindContext: (bindingInfo: Ui5BindingInput) => Ui5CalendarPublicApi
  unbindContext: (modelName?: string) => Ui5CalendarPublicApi
  bindElement: (bindingInfo: Ui5BindingInput) => Ui5CalendarPublicApi
  unbindElement: (modelName?: string) => Ui5CalendarPublicApi
  getElementBinding: (modelName?: string) => Ui5BindingHandle | undefined
  bindProperty: (propertyName: string, bindingInfo: Ui5BindingInput) => Ui5CalendarPublicApi
  unbindProperty: (propertyName: string, suppressReset?: boolean) => Ui5CalendarPublicApi
  getBinding: (propertyName: string) => Ui5BindingHandle | undefined
  isBound: (propertyName?: string) => boolean
  bindAggregation: (aggregationName: string, bindingInfo: Ui5BindingInput, template?: unknown) => Ui5CalendarPublicApi
  unbindAggregation: (aggregationName: string, suppressReset?: boolean) => Ui5CalendarPublicApi
  addEventDelegate: (delegate: Ui5EventDelegate, listener?: unknown) => Ui5CalendarPublicApi
  removeEventDelegate: (delegate: Ui5EventDelegate) => Ui5CalendarPublicApi
  attachBrowserEvent: (eventType: string, handler: (event: Event) => unknown, listener?: unknown) => Ui5CalendarPublicApi
  detachBrowserEvent: (eventType: string, handler: (event: Event) => unknown, listener?: unknown) => Ui5CalendarPublicApi
  getIdForLabel: () => string
  getInterface: () => Ui5CalendarPublicApi
  toString: () => string
  getDomRef: () => HTMLElement | null
  getFocusDomRef: () => HTMLElement | null
  focus: (options?: Ui5CalendarFocusInfo) => void
  isFocusable: () => boolean
  allowTextSelection: (value: boolean) => Ui5CalendarPublicApi
  getBlocked: () => boolean
  setBlocked: (value: boolean) => Ui5CalendarPublicApi
  getBusy: () => boolean
  setBusy: (value: boolean) => Ui5CalendarPublicApi
  isBusy: () => boolean
  getBusyIndicatorDelay: () => number
  setBusyIndicatorDelay: (value: number) => Ui5CalendarPublicApi
  getBusyIndicatorSize: () => Ui5CalendarBusyIndicatorSize
  setBusyIndicatorSize: (value: Ui5CalendarBusyIndicatorSize) => Ui5CalendarPublicApi
  data: {
    (): Record<string, unknown>
    (key: string): unknown | null
    (data: Record<string, unknown> | null): Ui5CalendarPublicApi
    (key: string, value: unknown, writeToDom?: boolean): Ui5CalendarPublicApi
  }
  getCustomData: () => Ui5CustomData[]
  addCustomData: (value: Ui5CustomData | Ui5CustomDataSettings) => Ui5CalendarPublicApi
  insertCustomData: (value: Ui5CustomData | Ui5CustomDataSettings, index: number) => Ui5CalendarPublicApi
  indexOfCustomData: (value: Ui5CustomData | string) => number
  removeCustomData: (value: Ui5CustomData | string | number) => Ui5CustomData | null
  removeAllCustomData: () => Ui5CustomData[]
  destroyCustomData: () => Ui5CalendarPublicApi
  getLayoutData: () => unknown | null
  setLayoutData: (value: unknown | null) => Ui5CalendarPublicApi
  destroyLayoutData: () => Ui5CalendarPublicApi
  getDependents: () => unknown[]
  addDependent: (value: unknown) => Ui5CalendarPublicApi
  insertDependent: (value: unknown, index: number) => Ui5CalendarPublicApi
  indexOfDependent: (value: unknown) => number
  removeDependent: (value: unknown | number) => unknown | null
  removeAllDependents: () => unknown[]
  destroyDependents: () => Ui5CalendarPublicApi
  getDragDropConfig: () => unknown[]
  addDragDropConfig: (value: unknown) => Ui5CalendarPublicApi
  insertDragDropConfig: (value: unknown, index: number) => Ui5CalendarPublicApi
  indexOfDragDropConfig: (value: unknown) => number
  removeDragDropConfig: (value: unknown | number) => unknown | null
  removeAllDragDropConfig: () => unknown[]
  destroyDragDropConfig: () => Ui5CalendarPublicApi
  findAggregatedObjects: (recursive?: boolean, condition?: (value: unknown) => boolean, includeBindingTemplates?: boolean) => unknown[]
  findElements: (recursive?: boolean, condition?: (value: unknown) => boolean, includeBindingTemplates?: boolean) => unknown[]
  getControlsByFieldGroupId: (ids?: string | string[]) => Ui5FieldGroupControlHandle[]
  getControlsByFieldGroup: (ids?: string | string[]) => Ui5FieldGroupControlHandle[]
  attachEvent: <TListener = unknown>(eventId: string, ...args: Ui5EventAttachArguments<TListener>) => Ui5CalendarPublicApi
  attachEventOnce: <TListener = unknown>(eventId: string, ...args: Ui5EventAttachArguments<TListener>) => Ui5CalendarPublicApi
  detachEvent: <TListener = unknown>(eventId: string, handler: Ui5EventHandler<TListener>, listener?: TListener) => Ui5CalendarPublicApi
  fireEvent: (eventId: string, parameters?: Record<string, unknown> | boolean, allowPreventDefault?: boolean, enableEventBubbling?: boolean) => Ui5CalendarPublicApi | boolean
  attachFormatError: <TListener = unknown>(...args: Ui5EventAttachArguments<TListener>) => Ui5CalendarPublicApi
  detachFormatError: <TListener = unknown>(handler: Ui5EventHandler<TListener>, listener?: TListener) => Ui5CalendarPublicApi
  fireFormatError: (parameters?: Record<string, unknown>) => Ui5CalendarPublicApi
  attachModelContextChange: <TListener = unknown>(...args: Ui5EventAttachArguments<TListener>) => Ui5CalendarPublicApi
  detachModelContextChange: <TListener = unknown>(handler: Ui5EventHandler<TListener>, listener?: TListener) => Ui5CalendarPublicApi
  fireModelContextChange: (parameters?: Record<string, unknown>) => Ui5CalendarPublicApi
  attachParseError: <TListener = unknown>(...args: Ui5EventAttachArguments<TListener>) => Ui5CalendarPublicApi
  detachParseError: <TListener = unknown>(handler: Ui5EventHandler<TListener>, listener?: TListener) => Ui5CalendarPublicApi
  fireParseError: (parameters?: Record<string, unknown>) => Ui5CalendarPublicApi
  attachValidationError: <TListener = unknown>(...args: Ui5EventAttachArguments<TListener>) => Ui5CalendarPublicApi
  detachValidationError: <TListener = unknown>(handler: Ui5EventHandler<TListener>, listener?: TListener) => Ui5CalendarPublicApi
  fireValidationError: (parameters?: Record<string, unknown>) => Ui5CalendarPublicApi
  attachValidationSuccess: <TListener = unknown>(...args: Ui5EventAttachArguments<TListener>) => Ui5CalendarPublicApi
  detachValidationSuccess: <TListener = unknown>(handler: Ui5EventHandler<TListener>, listener?: TListener) => Ui5CalendarPublicApi
  fireValidationSuccess: (parameters?: Record<string, unknown>) => Ui5CalendarPublicApi
  /** @internal */
  _removeChild: (child: unknown, aggregationName: string) => Ui5CalendarPublicApi
  getMetadata: () => import('./ui5InputBaseMetadata').Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5CalendarPublicApi
  getFieldGroupIds: () => string[]
  setFieldGroupIds: (ids: string[]) => Ui5CalendarPublicApi
  getTooltip: () => import('./ui5ElementTooltip').Ui5ElementTooltip
  setTooltip: (tooltip: import('./ui5ElementTooltip').Ui5ElementTooltip) => Ui5CalendarPublicApi
  getFieldHelpDisplay: () => string | null
  setFieldHelpDisplay: (value: string | Ui5CalendarLegendAssociation | null) => Ui5CalendarPublicApi
  getTooltip_AsString: () => string | undefined
  getTooltip_Text: () => string | null | undefined
  destroyTooltip: () => Ui5CalendarPublicApi
  addStyleClass: (name: string | null | undefined) => Ui5CalendarPublicApi
  removeStyleClass: (name: string | null | undefined) => Ui5CalendarPublicApi
  toggleStyleClass: (name: string | null | undefined, add?: boolean) => Ui5CalendarPublicApi
  hasStyleClass: (name: string | null | undefined) => boolean
  getStartDate: () => Date
  getMinDate: () => Date | null
  setMinDate: (date: Date | null) => Ui5CalendarPublicApi
  getMaxDate: () => Date | null
  setMaxDate: (date: Date | null) => Ui5CalendarPublicApi
  getFirstDayOfWeek: () => number
  setFirstDayOfWeek: (day: number) => Ui5CalendarPublicApi
  getMonths: () => number
  setMonths: (months: number) => Ui5CalendarPublicApi
  getSingleSelection: () => boolean
  setSingleSelection: (value: boolean) => Ui5CalendarPublicApi
  getIntervalSelection: () => boolean
  setIntervalSelection: (value: boolean) => Ui5CalendarPublicApi
  getShowWeekNumbers: () => boolean
  setShowWeekNumbers: (value: boolean) => Ui5CalendarPublicApi
  getShowWeekNumbersHeader: () => boolean
  setShowWeekNumbersHeader: (value: boolean) => Ui5CalendarPublicApi
  getShowCurrentDateButton: () => boolean
  setShowCurrentDateButton: (value: boolean) => Ui5CalendarPublicApi
  getNonWorkingDays: () => number[] | null
  setNonWorkingDays: (value: number[] | null) => Ui5CalendarPublicApi
  getWidth: () => string | null
  setWidth: (value: string | null) => Ui5CalendarPublicApi
  getCalendarWeekNumbering: () => Ui5CalendarWeekNumbering | null
  setCalendarWeekNumbering: (value: Ui5CalendarWeekNumbering | null) => Ui5CalendarPublicApi
  getPrimaryCalendarType: () => Ui5CalendarType | null
  setPrimaryCalendarType: (value: Ui5CalendarType | null) => Ui5CalendarPublicApi
  getSecondaryCalendarType: () => Ui5CalendarType | null
  setSecondaryCalendarType: (value: Ui5CalendarType | null) => Ui5CalendarPublicApi
  getInitialFocusedDate: () => Date | null
  setInitialFocusedDate: (value: Date | null) => Ui5CalendarPublicApi
  getAriaLabelledBy: () => string[]
  setAriaLabelledBy: (value: string[]) => Ui5CalendarPublicApi
  addAriaLabelledBy: (id: string) => Ui5CalendarPublicApi
  removeAriaLabelledBy: (value: string | number) => string | null
  removeAllAriaLabelledBy: () => string[]
  getLegend: () => string | null
  setLegend: (legend: string | Ui5CalendarLegendAssociation | null) => Ui5CalendarPublicApi
  getSelectedDates: () => Array<Ui5DateRange & Ui5CalendarDateRange>
  addSelectedDate: (range: Ui5CalendarDateRange | Ui5DateRange) => Ui5CalendarPublicApi
  insertSelectedDate: (range: Ui5CalendarDateRange | Ui5DateRange, index: number) => Ui5CalendarPublicApi
  indexOfSelectedDate: (range: Ui5CalendarDateRange | Ui5DateRange) => number
  removeSelectedDate: (range: Ui5CalendarDateRange | Ui5DateRange | number) => Ui5CalendarDateRange | null
  removeAllSelectedDates: () => Ui5CalendarDateRange[]
  destroySelectedDates: () => Ui5CalendarPublicApi
  getDisabledDates: () => Ui5CalendarDateRange[]
  addDisabledDate: (range: Ui5CalendarDateRange) => Ui5CalendarPublicApi
  insertDisabledDate: (range: Ui5CalendarDateRange, index: number) => Ui5CalendarPublicApi
  indexOfDisabledDate: (range: Ui5CalendarDateRange) => number
  removeDisabledDate: (range: Ui5CalendarDateRange | number) => Ui5CalendarDateRange | null
  removeAllDisabledDates: () => Ui5CalendarDateRange[]
  destroyDisabledDates: () => Ui5CalendarPublicApi
  getSpecialDates: () => Ui5CalendarDateTypeRange[]
  addSpecialDate: (range: Ui5CalendarDateTypeRange) => Ui5CalendarPublicApi
  insertSpecialDate: (range: Ui5CalendarDateTypeRange, index: number) => Ui5CalendarPublicApi
  indexOfSpecialDate: (range: Ui5CalendarDateTypeRange) => number
  removeSpecialDate: (range: Ui5CalendarDateTypeRange | number) => Ui5CalendarDateTypeRange | null
  removeAllSpecialDates: () => Ui5CalendarDateTypeRange[]
  destroySpecialDates: () => Ui5CalendarPublicApi
  displayDate: (date: Date) => Ui5CalendarPublicApi
  focusDate: (date: Date) => Ui5CalendarPublicApi
  fireSelect: () => Ui5CalendarPublicApi
  fireCancel: () => Ui5CalendarPublicApi
  fireStartDateChange: () => Ui5CalendarPublicApi
  fireWeekNumberSelect: (parameters: { weekNumber: number, weekDays: Ui5CalendarDateRange | null }) => boolean
  fireValidateFieldGroup: (parameters: { fieldGroupIds: string[] }) => Ui5CalendarPublicApi
  checkFieldGroupIds: (ids?: string | string[]) => boolean
  triggerValidateFieldGroup: (ids?: string | string[]) => Ui5CalendarPublicApi
  attachValidateFieldGroup: <TListener = unknown>(...args: Ui5CalendarAttachArguments<TListener>) => Ui5CalendarPublicApi
  detachValidateFieldGroup: <TListener = unknown>(handler: Ui5CalendarEventHandler<TListener>, listener?: TListener) => Ui5CalendarPublicApi
  attachSelect: <TListener = unknown>(...args: Ui5CalendarAttachArguments<TListener>) => Ui5CalendarPublicApi
  detachSelect: <TListener = unknown>(handler: Ui5CalendarEventHandler<TListener>, listener?: TListener) => Ui5CalendarPublicApi
  attachCancel: <TListener = unknown>(...args: Ui5CalendarAttachArguments<TListener>) => Ui5CalendarPublicApi
  detachCancel: <TListener = unknown>(handler: Ui5CalendarEventHandler<TListener>, listener?: TListener) => Ui5CalendarPublicApi
  attachStartDateChange: <TListener = unknown>(...args: Ui5CalendarAttachArguments<TListener>) => Ui5CalendarPublicApi
  detachStartDateChange: <TListener = unknown>(handler: Ui5CalendarEventHandler<TListener>, listener?: TListener) => Ui5CalendarPublicApi
  attachWeekNumberSelect: <TListener = unknown>(...args: Ui5CalendarAttachArguments<TListener>) => Ui5CalendarPublicApi
  detachWeekNumberSelect: <TListener = unknown>(handler: Ui5CalendarEventHandler<TListener>, listener?: TListener) => Ui5CalendarPublicApi
}
