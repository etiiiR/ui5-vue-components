import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'

import type { InjectionKey, VNode } from 'vue'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

/** Internal capability marker: sap.m.Input exposes formatted value-state links to assistive technology. */
export const ui5InputBaseValueStateLinksKey: InjectionKey<boolean> = Symbol('ui5InputBaseValueStateLinks')

/** Internal resolver for the ManagedObject parent when sap.m.Input wraps InputBase. */
export const ui5InputBaseManagedParentKey: InjectionKey<() => unknown> = Symbol('ui5InputBaseManagedParent')

/** Internal Input override for moving visual focus from the field to its suggestions. */
export const ui5InputBaseShouldShowFocusKey: InjectionKey<() => boolean> = Symbol('ui5InputBaseShouldShowFocus')

/** Internal Input override used to suppress the value-state popup while suggestions are open. */
export const ui5InputBaseShouldOpenValueStateMessageKey: InjectionKey<() => boolean> = Symbol('ui5InputBaseShouldOpenValueStateMessage')

/** SAPUI5 `sap.ui.core.ValueState` values supported by InputBase. */
export type Ui5ValueState = 'None' | 'Success' | 'Warning' | 'Error' | 'Information'

/** SAPUI5 `sap.ui.core.TextAlign` values. */
export type Ui5TextAlign = 'Initial' | 'Begin' | 'Center' | 'End' | 'Left' | 'Right'

/** SAPUI5 `sap.ui.core.TextDirection` values. */
export type Ui5TextDirection = 'Inherit' | 'LTR' | 'RTL'
export type Ui5BusyIndicatorSize = 'Small' | 'Medium' | 'Large' | 'Auto' | 'Section'
export type Ui5BindingMode = 'OneWay' | 'TwoWay' | 'OneTime'

/** Structural SAP `SimpleType` subset accepted by Vue property bindings. */
export interface Ui5PropertyType {
  formatValue: (value: unknown, targetType: string) => unknown | PromiseLike<unknown>
  parseValue: (value: unknown, sourceType: string) => unknown | PromiseLike<unknown>
  validateValue: (value: unknown) => void | PromiseLike<void>
  getModelFormat?: () => {
    format: (value: unknown) => unknown
    parse: (value: unknown) => unknown
  }
  /** Date/time types (`sap.ui.model.type.Time` etc.) expose a localized placeholder. */
  getPlaceholderText?: () => string
}

/** SAP ManagedObject binding information with Vue model names and formatters. */
export interface Ui5BindingInfo {
  path?: string
  value?: unknown
  model?: string
  mode?: Ui5BindingMode
  type?: Ui5PropertyType
  internalType?: string
  formatter?: (value: unknown) => unknown | PromiseLike<unknown>
  parameters?: Record<string, unknown>
  template?: unknown
  factory?: (id: string, context: Ui5ModelBindingContext) => unknown
  sorter?: unknown
  sorters?: unknown
  filters?: unknown
  templateShareable?: boolean
  binding?: Ui5BindingHandle
}

export type Ui5BindingInput = string | Ui5BindingInfo

/** Structural subset of SAP property/context bindings accepted by the Vue adapter. */
export interface Ui5BindingHandle {
  getValue?(): unknown
  getExternalValue?: () => unknown | PromiseLike<unknown>
  getInternalValue?: () => unknown | PromiseLike<unknown>
  setValue?(value: unknown): unknown
  setExternalValue?: (value: unknown) => unknown
  setInternalValue?: (value: unknown) => unknown
  getType?: () => Ui5PropertyType | undefined
  setType?: (type?: Ui5PropertyType, internalType?: string) => unknown
  getFormatter?: () => ((value: unknown) => unknown | PromiseLike<unknown>) | undefined
  setFormatter?: (formatter?: (value: unknown) => unknown | PromiseLike<unknown>) => unknown
  getBindingMode?: () => Ui5BindingMode
  getObject?(path?: string): unknown
  getPath?(): string
  getBoundContext?(): unknown
  getContexts?: (startIndex?: number, length?: number, maximumPrefetchSize?: number, keepCurrent?: boolean) => Ui5ModelBindingContext[]
  getCurrentContexts?: () => Ui5ModelBindingContext[]
  getLength?: () => number
  requestContexts?: (startIndex?: number, length?: number) => Promise<Ui5ModelBindingContext[]>
  getValueState?(): Ui5ValueState
  getValueStateText?(): string | null
  attachChange?(handler: () => void): unknown
  detachChange?(handler: () => void): unknown
  destroy?(): unknown
}

/**
 * Public `sap.m.InputBase` properties mapped to Vue props and bindings.
 * `modelValue` and the native input attributes are Vue rendering conveniences.
 */
export interface Ui5InputBaseProps {
  id?: string
  /** Vue v-model value; `value` remains available as the SAP property name. */
  modelValue?: string | number
  value?: string
  width?: string | null
  enabled?: boolean
  valueState?: Ui5ValueState
  name?: string | null
  placeholder?: string | null
  editable?: boolean
  valueStateText?: string | null
  /** Text equivalent of SAP's formattedValueStateText aggregation; the slot takes precedence. */
  formattedValueStateText?: string | null
  showValueStateMessage?: boolean
  textAlign?: Ui5TextAlign
  textDirection?: Ui5TextDirection
  required?: boolean
  /** SAP association IDs; accepts whitespace-separated IDs or an array. */
  ariaLabelledBy?: string | string[]
  /** SAP association IDs; accepts whitespace-separated IDs or an array. */
  ariaDescribedBy?: string | string[]
  /** Vue convenience attribute for a control without an external label. */
  ariaLabel?: string
  /** Native renderer options used by concrete input controls. */
  type?: string
  list?: string
  autocomplete?: string
  maxLength?: number
  /** Internal renderer hooks used by sap.m.Input without changing InputBase editability. */
  nativeReadonly?: boolean
  /** Internal hook: when false, model/prop value updates keep the change baseline (`lastValue`), as DateTimeField controls manage it themselves. */
  updateLastValueOnModelChange?: boolean
  nativeStep?: string
  /** Internal renderer hooks used by controls derived from InputBase. */
  containerRole?: string | null
  inputRole?: string
  inputAriaHaspopup?: 'false' | 'true' | 'menu' | 'listbox' | 'tree' | 'grid' | 'dialog'
  inputAriaAutocomplete?: 'none' | 'inline' | 'list' | 'both'
  inputAriaExpanded?: boolean
  inputAutocorrect?: string
  inputAutocapitalize?: string
  /** Internal native input access key supplied by sap.m.Input. */
  inputAccessKey?: string
  /** Inherited `sap.ui.core.Control` properties. */
  visible?: boolean
  busy?: boolean
  busyIndicatorDelay?: number
  busyIndicatorSize?: Ui5BusyIndicatorSize
  /** Deprecated by SAPUI5 1.69; retained for API compatibility. */
  blocked?: boolean
  fieldGroupIds?: string[]
  /** Vue string mapping of the inherited tooltip aggregation. */
  tooltip?: string | null
}

/** Typed Vue listeners for SAP InputBase events and value binding updates. */
export interface Ui5InputBaseEventListeners {
  'onUpdate:modelValue'?: (value: string) => unknown
  'onUpdate:value'?: (value: string) => unknown
  'onInput'?: (value: string, event: Event) => unknown
  'onChange'?: (value: string, event: Event) => unknown
  'onFocus'?: (event: FocusEvent) => unknown
  'onBlur'?: (event: FocusEvent) => unknown
  'onFocusfail'?: (event: Ui5FocusFailEvent) => unknown
  'onPropertyChange'?: (property: Ui5InputBaseProperty, value: unknown) => unknown
  'onValidateFieldGroup'?: (fieldGroupIds: string[]) => unknown
}

/** Internal Control focus handoff emitted when a focused control is hidden or disabled. */
export interface Ui5FocusFailEvent {
  readonly srcControl: Ui5InputBasePublicApi
  readonly mode: 'sync' | 'rendering_pending' | 'default'
}

export type Ui5InputBaseProperty
  = | 'value'
    | 'width'
    | 'enabled'
    | 'valueState'
    | 'name'
    | 'placeholder'
    | 'editable'
    | 'valueStateText'
    | 'formattedValueStateText'
    | 'showValueStateMessage'
    | 'textAlign'
    | 'textDirection'
    | 'required'
    | 'ariaLabelledBy'
    | 'ariaDescribedBy'
    | 'visible'
    | 'busy'
    | 'busyIndicatorDelay'
    | 'busyIndicatorSize'
    | 'blocked'
    | 'fieldGroupIds'
    | 'tooltip'

/** Vue handle returned by the inherited Control field-group query. */
export interface Ui5FieldGroupControlHandle {
  getId(): string
  getDomRef(): HTMLElement
  getFieldGroupIds(): string[]
  checkFieldGroupIds(value?: string | string[]): boolean
}

export interface Ui5ManagedObjectEvent {
  readonly type: string
  readonly target: Ui5InputBasePublicApi
  readonly parameters: Readonly<Record<string, unknown>>
  getId(): string
  getSource(): Ui5InputBasePublicApi
  getParameter(name: string): unknown
  getParameters(): Readonly<Record<string, unknown>>
  cancelBubble(): void
  preventDefault(): void
  isDefaultPrevented(): boolean
}

export type Ui5ManagedObjectEventHandler = (event: Ui5ManagedObjectEvent, data?: unknown) => unknown
export interface Ui5EventDelegate {
  [eventName: string]: unknown
}

export interface Ui5InputBaseIconPressEvent {
  readonly type: 'press'
  readonly target: Ui5InputBaseIconHandle
  readonly parameters: Readonly<Record<string, unknown>>
  getSource(): Ui5InputBaseIconHandle
  getParameter(name: string): unknown
  getParameters(): Readonly<Record<string, unknown>>
  getBrowserEvent(): MouseEvent | KeyboardEvent
  preventDefault(): void
  isDefaultPrevented(): boolean
}

export type Ui5InputBaseIconPressHandler = (event: Ui5InputBaseIconPressEvent) => unknown

/** Settings accepted by InputBase's protected addBeginIcon/addEndIcon hooks. */
export interface Ui5InputBaseIconSettings extends Record<string, unknown> {
  id?: string
  src?: string
  visible?: boolean
  enabled?: boolean
  tooltip?: string | null
  useIconTooltip?: boolean
  decorative?: boolean
  alt?: string | null
  ariaLabelledBy?: string[]
  noTabStop?: boolean
  color?: string | null
  hoverColor?: string | null
  activeColor?: string | null
  backgroundColor?: string | null
  hoverBackgroundColor?: string | null
  activeBackgroundColor?: string | null
  size?: string | null
  width?: string | null
  height?: string | null
  press?: Ui5InputBaseIconPressHandler
}

/** Vue handle returned by InputBase's protected icon factories. */
export interface Ui5InputBaseIconHandle {
  getId(): string
  getSrc(): string
  setSrc(value: string): Ui5InputBaseIconHandle
  getVisible(): boolean
  setVisible(value: boolean): Ui5InputBaseIconHandle
  getEnabled(): boolean
  setEnabled(value: boolean): Ui5InputBaseIconHandle
  getTooltip(): string | null
  getTooltip_AsString(): string
  setTooltip(value: string | null): Ui5InputBaseIconHandle
  getDecorative(): boolean
  setDecorative(value: boolean): Ui5InputBaseIconHandle
  getAlt(): string | null
  setAlt(value: string | null): Ui5InputBaseIconHandle
  getAriaLabelledBy(): string[]
  addAriaLabelledBy(id: string): Ui5InputBaseIconHandle
  /** Explicit DOM tabindex when not focusable (SAP controls set it via `$().attr('tabindex')`, e.g. StepInput's -1). */
  getDomTabIndex(): number | null
  setDomTabIndex(value: number | null): Ui5InputBaseIconHandle
  getNoTabStop(): boolean
  setNoTabStop(value: boolean): Ui5InputBaseIconHandle
  getUseIconTooltip(): boolean
  setUseIconTooltip(value: boolean): Ui5InputBaseIconHandle
  getSize(): string | null
  setSize(value: string | null): Ui5InputBaseIconHandle
  getColor(): string | null
  setColor(value: string | null): Ui5InputBaseIconHandle
  getHoverColor(): string | null
  setHoverColor(value: string | null): Ui5InputBaseIconHandle
  getActiveColor(): string | null
  setActiveColor(value: string | null): Ui5InputBaseIconHandle
  getWidth(): string | null
  setWidth(value: string | null): Ui5InputBaseIconHandle
  getHeight(): string | null
  setHeight(value: string | null): Ui5InputBaseIconHandle
  getBackgroundColor(): string | null
  setBackgroundColor(value: string | null): Ui5InputBaseIconHandle
  getHoverBackgroundColor(): string | null
  setHoverBackgroundColor(value: string | null): Ui5InputBaseIconHandle
  getActiveBackgroundColor(): string | null
  setActiveBackgroundColor(value: string | null): Ui5InputBaseIconHandle
  getTitle(): string | undefined
  getAccessibleName(): string | undefined
  getDomRef(): HTMLElement | null
  getParent(): Ui5InputBasePublicApi
  addStyleClass(styleClass: string): Ui5InputBaseIconHandle
  removeStyleClass(styleClass: string): Ui5InputBaseIconHandle
  hasStyleClass(styleClass: string): boolean
  isFocusable(): boolean
  hasListeners(eventName?: string): boolean
  attachPress(handler: Ui5InputBaseIconPressHandler, listener?: unknown): Ui5InputBaseIconHandle
  detachPress(handler: Ui5InputBaseIconPressHandler, listener?: unknown): Ui5InputBaseIconHandle
  firePress(event?: MouseEvent | KeyboardEvent): Ui5InputBaseIconHandle
  addEventDelegate(delegate: Ui5EventDelegate, listener?: unknown): Ui5InputBaseIconHandle
  removeEventDelegate(delegate: Ui5EventDelegate): Ui5InputBaseIconHandle
  destroy(): Ui5InputBaseIconHandle
}

/** Methods exposed by the Vue InputBase implementation. */
export interface Ui5InputBasePublicApi {
  /** Protected OpenUI5 fallback flag for browsers without native placeholder support. */
  bShowLabelAsPlaceholder: boolean
  /** Protected OpenUI5 rendering lifecycle state. */
  bRenderingPhase: boolean
  /** Protected OpenUI5 hook state for focus leaving during a rendering update. */
  bFocusoutDueRendering: boolean
  getId(): string
  getMetadata(): Ui5ManagedObjectMetadata
  getOriginInfo(propertyName: string): { source: string, locale: string } | null
  isDestroyed(): boolean
  getInterface(): Ui5InputBasePublicApi
  getParent(): unknown
  applySettings(settings: Record<string, unknown>): Ui5InputBasePublicApi
  toString(): string
  clone(idSuffix?: string, localIds?: string[], options?: Record<string, unknown>): VNode
  setParent(parent: unknown): Ui5InputBasePublicApi
  getEventingParent(): unknown
  hasListeners(eventName?: string): boolean
  getUIArea(): null
  updateBindings(forceUpdate?: boolean): Ui5InputBasePublicApi
  refreshDataState(): Ui5InputBasePublicApi
  resetProperty(propertyName: string): Ui5InputBasePublicApi
  isPropertyInitial(propertyName: string): boolean
  destroy(suppressInvalidate?: boolean): void
  onBeforeRendering(): void
  onAfterRendering(): void
  exit(): void
  findElements(recursive?: boolean, predicate?: (object: unknown) => boolean, includeBindingTemplates?: boolean): unknown[]
  isA(typeName: string | string[]): boolean
  placeAt(reference: string | Element, position?: 'first' | 'last' | 'only' | number): Ui5InputBasePublicApi
  allowTextSelection(allow: boolean): Ui5InputBasePublicApi
  addStyleClass(styleClass: string, suppressRerendering?: boolean): Ui5InputBasePublicApi
  removeStyleClass(styleClass: string, suppressRerendering?: boolean): Ui5InputBasePublicApi
  toggleStyleClass(styleClass: string, add?: boolean): Ui5InputBasePublicApi
  hasStyleClass(styleClass: string): boolean
  isFocusable(): boolean
  focus(options?: FocusOptions & { targetInfo?: unknown }): void
  addEventDelegate(delegate: Ui5EventDelegate, listener?: unknown): Ui5InputBasePublicApi
  removeEventDelegate(delegate: Ui5EventDelegate): Ui5InputBasePublicApi
  getProperty(propertyName: string): unknown
  setProperty(propertyName: string, value: unknown): Ui5InputBasePublicApi
  prop(propertyName: string): unknown
  prop(propertyName: string, value: unknown): unknown
  getDomRef(suffix?: string): HTMLElement | null
  getLayoutData(): unknown
  setLayoutData(layoutData: unknown): Ui5InputBasePublicApi
  destroyLayoutData(): Ui5InputBasePublicApi
  getAggregation(name: string, defaultForCreation?: unknown): unknown
  setAggregation(name: string, value: unknown, suppressInvalidate?: boolean): Ui5InputBasePublicApi
  addAggregation(name: string, value: unknown, suppressInvalidate?: boolean): Ui5InputBasePublicApi
  insertAggregation(name: string, value: unknown, index: number, suppressInvalidate?: boolean): Ui5InputBasePublicApi
  removeAggregation(name: string, valueOrIndex: unknown, suppressInvalidate?: boolean): unknown
  removeAllAggregation(name: string, suppressInvalidate?: boolean): unknown[]
  destroyAggregation(name: string, suppressInvalidate?: boolean): Ui5InputBasePublicApi
  indexOfAggregation(name: string, value: unknown): number
  updateAggregation(name: string, reason?: string, eventInfo?: unknown): Ui5InputBasePublicApi
  refreshAggregation(name: string): Ui5InputBasePublicApi
  getAssociation(name: string, defaultForCreation?: null | string[]): string | string[] | null
  setAssociation(name: string, value: string | { getId(): string } | Array<string | { getId(): string }> | null, suppressInvalidate?: boolean): Ui5InputBasePublicApi
  addAssociation(name: string, value: string | { getId(): string }, suppressInvalidate?: boolean): Ui5InputBasePublicApi
  removeAssociation(name: string, value: string | number | { getId(): string }, suppressInvalidate?: boolean): string | null
  removeAllAssociation(name: string, suppressInvalidate?: boolean): string[]
  attachEvent(eventId: string, handler: Ui5ManagedObjectEventHandler, listener?: unknown): Ui5InputBasePublicApi
  attachEvent(eventId: string, data: unknown, handler: Ui5ManagedObjectEventHandler, listener?: unknown): Ui5InputBasePublicApi
  attachEventOnce(eventId: string, handler: Ui5ManagedObjectEventHandler, listener?: unknown): Ui5InputBasePublicApi
  attachEventOnce(eventId: string, data: unknown, handler: Ui5ManagedObjectEventHandler, listener?: unknown): Ui5InputBasePublicApi
  detachEvent(eventId: string, handler: Ui5ManagedObjectEventHandler, listener?: unknown): Ui5InputBasePublicApi
  fireEvent(eventId: string, parameters?: Record<string, unknown>, allowPreventDefault?: boolean, enableEventBubbling?: boolean): Ui5InputBasePublicApi | boolean
  fireEvent(eventId: string, allowPreventDefault: boolean, enableEventBubbling?: boolean): Ui5InputBasePublicApi | boolean
  getValue(): string
  setValue(value: string): Ui5InputBasePublicApi
  getWidth(): string
  setWidth(value: string | null): Ui5InputBasePublicApi
  getEnabled(): boolean
  setEnabled(value: boolean): Ui5InputBasePublicApi
  useEnabledPropagator(enabled: boolean): void
  getValueState(): Ui5ValueState
  setValueState(value: Ui5ValueState): Ui5InputBasePublicApi
  getName(): string
  setName(value: string | null): Ui5InputBasePublicApi
  getPlaceholder(): string
  setPlaceholder(value: string | null): Ui5InputBasePublicApi
  getEditable(): boolean
  setEditable(value: boolean): Ui5InputBasePublicApi
  getValueStateText(): string
  setValueStateText(value: string | null): Ui5InputBasePublicApi
  getFormattedValueStateText(): string | null
  setFormattedValueStateText(value: string | null): Ui5InputBasePublicApi
  destroyFormattedValueStateText(): Ui5InputBasePublicApi
  getVisible(): boolean
  setVisible(value: boolean): Ui5InputBasePublicApi
  getBusy(): boolean
  setBusy(value: boolean): Ui5InputBasePublicApi
  isBusy(): boolean
  getBusyIndicatorDelay(): number
  setBusyIndicatorDelay(value: number): Ui5InputBasePublicApi
  getBusyIndicatorSize(): Ui5BusyIndicatorSize
  setBusyIndicatorSize(value: Ui5BusyIndicatorSize): Ui5InputBasePublicApi
  getBlocked(): boolean
  setBlocked(value: boolean): Ui5InputBasePublicApi
  getTooltip_AsString(): string
  getTooltip_Text(): string | null
  setTooltip(value: string | null): Ui5InputBasePublicApi
  getTooltip(): unknown
  destroyTooltip(): Ui5InputBasePublicApi
  getCustomData(): unknown[]
  addCustomData(value: unknown): Ui5InputBasePublicApi
  insertCustomData(value: unknown, index: number): Ui5InputBasePublicApi
  removeCustomData(value: unknown): unknown
  removeAllCustomData(): unknown[]
  indexOfCustomData(value: unknown): number
  destroyCustomData(): Ui5InputBasePublicApi
  getDependents(): unknown[]
  addDependent(value: unknown): Ui5InputBasePublicApi
  insertDependent(value: unknown, index: number): Ui5InputBasePublicApi
  removeDependent(value: unknown): unknown
  removeAllDependents(): unknown[]
  indexOfDependent(value: unknown): number
  destroyDependents(): Ui5InputBasePublicApi
  getDragDropConfig(): unknown[]
  addDragDropConfig(value: unknown): Ui5InputBasePublicApi
  insertDragDropConfig(value: unknown, index: number): Ui5InputBasePublicApi
  removeDragDropConfig(value: unknown): unknown
  removeAllDragDropConfig(): unknown[]
  indexOfDragDropConfig(value: unknown): number
  destroyDragDropConfig(): Ui5InputBasePublicApi
  getFieldHelpDisplay(): string | null
  setFieldHelpDisplay(value: string | { getId(): string } | null): Ui5InputBasePublicApi
  data(): Record<string, unknown>
  data(key: string): unknown | null
  data(values: Record<string, unknown> | null): Ui5InputBasePublicApi
  data(key: string, value: unknown, writeToDom?: boolean): Ui5InputBasePublicApi
  getFieldGroupIds(): string[]
  setFieldGroupIds(value: string[]): Ui5InputBasePublicApi
  checkFieldGroupIds(value?: string | string[]): boolean
  getControlsByFieldGroupId(value?: string | string[]): Ui5FieldGroupControlHandle[]
  getControlsByFieldGroup(value?: string | string[]): Ui5FieldGroupControlHandle[]
  getModel(modelName?: string): Ui5ModelInstance | undefined
  setModel(model: Ui5ModelInstance | null | undefined, modelName?: string): Ui5InputBasePublicApi
  hasModel(modelName?: string): boolean
  getOwnModels(): ReadonlyMap<string, Ui5ModelInstance>
  bindProperty(propertyName: string, bindingInfo: Ui5BindingInput): Ui5InputBasePublicApi
  unbindProperty(propertyName: string, suppressReset?: boolean): Ui5InputBasePublicApi
  bindAggregation(aggregationName: string, bindingInfo: Ui5BindingInput, template?: unknown): Ui5InputBasePublicApi
  unbindAggregation(aggregationName: string, suppressReset?: boolean): Ui5InputBasePublicApi
  bindObject(bindingInfo: Ui5BindingInput): Ui5InputBasePublicApi
  unbindObject(modelName?: string): Ui5InputBasePublicApi
  /** Deprecated SAP alias; use bindObject. */
  bindContext(bindingInfo: Ui5BindingInput): Ui5InputBasePublicApi
  /** Deprecated SAP alias; use unbindObject. */
  unbindContext(modelName?: string): Ui5InputBasePublicApi
  bindElement(bindingInfo: Ui5BindingInput): Ui5InputBasePublicApi
  unbindElement(modelName?: string): Ui5InputBasePublicApi
  getObjectBinding(modelName?: string): Ui5BindingHandle | undefined
  getElementBinding(modelName?: string): Ui5BindingHandle | undefined
  getBindingContext(modelName?: string): Ui5ModelBindingContext | null | undefined
  getBindingContextPath(modelName?: string): string | undefined
  setBindingContext(context: Ui5ModelBindingContext | null | undefined, modelName?: string): Ui5InputBasePublicApi
  getBinding(name: string): Ui5BindingHandle | undefined
  getBindingInfo(name: string): Ui5BindingInfo | undefined
  isBound(name?: string): boolean
  attachBrowserEvent(eventType: string, handler: (event: Event) => unknown, listener?: unknown): Ui5InputBasePublicApi
  detachBrowserEvent(eventType: string, handler: (event: Event) => unknown, listener?: unknown): Ui5InputBasePublicApi
  triggerValidateFieldGroup(fieldGroupIds: string[]): void
  /** Control#attachValidateFieldGroup / #detachValidateFieldGroup. */
  attachValidateFieldGroup(handler: (event: unknown) => unknown, listener?: unknown): Ui5InputBasePublicApi
  detachValidateFieldGroup(handler: (event: unknown) => unknown, listener?: unknown): Ui5InputBasePublicApi
  getShowValueStateMessage(): boolean
  setShowValueStateMessage(value: boolean): Ui5InputBasePublicApi
  getTextAlign(): Ui5TextAlign
  setTextAlign(value: Ui5TextAlign): Ui5InputBasePublicApi
  getTextDirection(): Ui5TextDirection
  setTextDirection(value: Ui5TextDirection): Ui5InputBasePublicApi
  getRequired(): boolean
  setRequired(value: boolean): Ui5InputBasePublicApi
  getAriaLabelledBy(): string[]
  getLabels(): Element[]
  addAriaLabelledBy(id: string): Ui5InputBasePublicApi
  removeAriaLabelledBy(id: string): string | null
  removeAllAriaLabelledBy(): string[]
  getAriaDescribedBy(): string[]
  addAriaDescribedBy(id: string): Ui5InputBasePublicApi
  removeAriaDescribedBy(id: string): string | null
  removeAllAriaDescribedBy(): string[]
  getFocusDomRef(): HTMLInputElement | null
  /** Private OpenUI5 geometry helper: summed width and right margin of rendered icons. */
  _calculateIconsSpace(): number
  updateDomValue(value: string): Ui5InputBasePublicApi
  addBeginIcon(settings: Ui5InputBaseIconSettings): Ui5InputBaseIconHandle | null
  addEndIcon(settings: Ui5InputBaseIconSettings, position?: number): Ui5InputBaseIconHandle | null
  isComposingCharacter(): boolean
  preventChangeOnFocusLeave(event?: FocusEvent): boolean
  onValueRevertedByEscape(value: string, previousValue: string): void
  onChange(event?: Event, parameters?: Record<string, unknown>, newValue?: string): boolean | undefined
  getChangeEventParams(): Record<string, unknown>
  isMobileDevice(): boolean
  fireChangeEvent(value: string, parameters?: Record<string, unknown>): void
  getFocusInfo(): Record<string, unknown>
  applyFocusInfo(info: Record<string, unknown>): Ui5InputBasePublicApi
  getSelectedText(): string
  invalidate(origin?: unknown): Ui5InputBasePublicApi
  rerender(): Ui5InputBasePublicApi
  findAggregatedObjects(recursive?: boolean, predicate?: (object: unknown) => boolean, includeBindingTemplates?: boolean): unknown[]
  getIdForLabel(): string
  hasLabelableHTMLElement(): true
  setPreferUserInteraction(prefer: boolean): void
  getLastValue(): string
  setLastValue(value: string): Ui5InputBasePublicApi
  /** Whether the target is a link inside the open value-state message popup. */
  isValueStateMessageLink(target: EventTarget | null): boolean
  getDomRefForValueStateMessage(): HTMLElement | null
  getPopupAnchorDomRef(): HTMLElement | null
  getValueStateLinksForAcc(): unknown[]
  getValueStateLinksShortcutsId(): string
  getValueStateLinksShortcutsTextAcc(): string
  areHotKeysPressed(event: KeyboardEvent): boolean
  getErrorMessageAnnouncementState(): boolean
  setErrorMessageAnnouncementState(announce: boolean): void
  getLastValueStateText(): string
  setLastValueStateText(value: string): void
  shouldValueStateMessageBeOpened(): boolean
  openValueStateMessage(): void
  closeValueStateMessage(): void
  getFormFormattedValue(): string
  getFormValueProperty(): 'value'
  getFormObservingProperties(): string[]
  getFormRenderAsControl(): false
  getValueStateMessageId(): string
  getValueDescriptionInfo(): string
  getAccessibilityInfo(): {
    role?: string
    type: string
    description: string
    focusable: boolean
    enabled: boolean
    editable: boolean
  }
  blur(): void
  selectText(start: number, end: number): Ui5InputBasePublicApi
}
