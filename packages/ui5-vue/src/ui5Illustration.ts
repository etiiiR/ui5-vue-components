import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { Ui5CustomData, Ui5CustomDataSettings } from './ui5CustomData'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5BindingHandle, Ui5BindingInfo, Ui5BindingInput, Ui5FieldGroupControlHandle } from './ui5InputBase'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5IllustrationAssociationValue = string | { getId: () => string }

export interface Ui5IllustrationEvent {
  readonly type: string
  readonly target: Ui5IllustrationPublicApi
  readonly parameters: Readonly<Record<string, unknown>>
  readonly defaultPrevented: boolean
  preventDefault: () => void
  cancelBubble: () => void
  getId: () => string
  getSource: () => Ui5IllustrationPublicApi
  getParameter: (name: string) => unknown
  getParameters: () => Readonly<Record<string, unknown>>
}
export type Ui5IllustrationEventHandler<TListener = unknown> = (this: TListener, event: Ui5IllustrationEvent, data?: unknown) => unknown
export type Ui5IllustrationBrowserEventHandler = (this: unknown, event: Event) => unknown
export type Ui5IllustrationEventAttachArguments<TListener = unknown> = [handler: Ui5IllustrationEventHandler<TListener>, listener?: TListener] | [data: unknown, handler: Ui5IllustrationEventHandler<TListener>, listener?: TListener]
export type Ui5IllustrationManagedObjectEventName = 'formatError' | 'parseError' | 'validationError' | 'validationSuccess' | 'modelContextChange' | 'validateFieldGroup'
export type Ui5IllustrationManagedObjectEventArguments = Ui5IllustrationEventAttachArguments
export type Ui5IllustrationProperty = 'visible' | 'set' | 'media' | 'type' | 'decorative' | 'fieldGroupIds' | 'blocked' | 'busy' | 'busyIndicatorDelay' | 'busyIndicatorSize'

export interface Ui5IllustrationProps {
  id?: string
  visible?: boolean
  blocked?: boolean
  busy?: boolean
  busyIndicatorDelay?: number
  busyIndicatorSize?: 'Auto' | 'Large' | 'Medium' | 'Section' | 'Small'
  set?: string | null
  media?: string | null
  type?: string | null
  decorative?: boolean
  ariaLabelledBy?: Ui5IllustrationAssociationValue[]
  ariaDescribedBy?: Ui5IllustrationAssociationValue[]
  fieldHelpDisplay?: Ui5IllustrationAssociationValue | null
  assetPath?: string
  class?: string | string[] | Record<string, boolean>
  style?: string | Record<string, string | number>
  tooltip?: Ui5ElementTooltip
  fieldGroupIds?: string[]
  customData?: Array<Ui5CustomData | Ui5CustomDataSettings>
  layoutData?: object | null
  dependents?: unknown[]
  dragDropConfig?: unknown[]
}

export interface Ui5IllustrationCloneOptions {
  cloneChildren?: boolean
}

export interface Ui5IllustrationPublicApi {
  getId: () => string
  destroy: (suppressInvalidate?: boolean | 'KeepDom') => void
  applySettings: (settings: Record<string, unknown> | null | undefined, scope?: unknown) => Ui5IllustrationPublicApi
  clone: (idSuffix?: string, localIds?: string[], options?: Ui5IllustrationCloneOptions) => unknown
  getParent: () => unknown | null
  getOriginInfo: (propertyName?: string) => { source: string, locale: string } | null
  findAggregatedObjects: (recursive?: boolean, condition?: (element: unknown) => boolean, includeBindingTemplates?: boolean) => unknown[]
  findElements: Ui5IllustrationPublicApi['findAggregatedObjects']
  addEventDelegate: (delegate: Record<string, unknown>, listener?: unknown) => Ui5IllustrationPublicApi
  removeEventDelegate: (delegate: Record<string, unknown>) => Ui5IllustrationPublicApi
  attachBrowserEvent: (eventType: string, handler: Ui5IllustrationBrowserEventHandler, listener?: unknown) => Ui5IllustrationPublicApi
  detachBrowserEvent: (eventType: string, handler: Ui5IllustrationBrowserEventHandler, listener?: unknown) => Ui5IllustrationPublicApi
  prop: {
    (propertyName: string): unknown
    (propertyName: string, value: unknown): Ui5IllustrationPublicApi | undefined
  }
  allowTextSelection: (allow: boolean) => Ui5IllustrationPublicApi
  data: {
    (): Record<string, unknown>
    (key: string): unknown | null
    (values: Record<string, unknown> | null): Ui5IllustrationPublicApi
    (key: string, value: unknown, writeToDom?: boolean): Ui5IllustrationPublicApi
  }
  getCustomData: () => Ui5CustomData[]
  addCustomData: (value: Ui5CustomData | Ui5CustomDataSettings) => Ui5IllustrationPublicApi
  insertCustomData: (value: Ui5CustomData | Ui5CustomDataSettings, index: number) => Ui5IllustrationPublicApi
  indexOfCustomData: (value: Ui5CustomData | string) => number
  removeCustomData: (value: Ui5CustomData | string | number) => Ui5CustomData | null
  removeAllCustomData: () => Ui5CustomData[]
  destroyCustomData: () => Ui5IllustrationPublicApi
  getLayoutData: () => unknown | null
  setLayoutData: (value: unknown | null) => Ui5IllustrationPublicApi
  destroyLayoutData: () => Ui5IllustrationPublicApi
  getDependents: () => unknown[]
  addDependent: (value: unknown) => Ui5IllustrationPublicApi
  insertDependent: (value: unknown, index: number) => Ui5IllustrationPublicApi
  indexOfDependent: (value: unknown) => number
  removeDependent: (value: unknown | number) => unknown | null
  removeAllDependents: () => unknown[]
  destroyDependents: () => Ui5IllustrationPublicApi
  getDragDropConfig: () => unknown[]
  addDragDropConfig: (value: unknown) => Ui5IllustrationPublicApi
  insertDragDropConfig: (value: unknown, index: number) => Ui5IllustrationPublicApi
  indexOfDragDropConfig: (value: unknown) => number
  removeDragDropConfig: (value: unknown | number) => unknown | null
  removeAllDragDropConfig: () => unknown[]
  destroyDragDropConfig: () => Ui5IllustrationPublicApi
  getDomRef: () => SVGSVGElement | null
  getFocusDomRef: () => HTMLElement | SVGSVGElement | null
  getIdForLabel: () => string
  focus: (focusInfo?: { preventScroll?: boolean }) => Ui5IllustrationPublicApi
  isFocusable: () => boolean
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5IllustrationPublicApi
  getBlocked: () => boolean
  setBlocked: (value: boolean) => Ui5IllustrationPublicApi
  getBusy: () => boolean
  setBusy: (value: boolean) => Ui5IllustrationPublicApi
  isBusy: () => boolean
  getBusyIndicatorDelay: () => number
  setBusyIndicatorDelay: (value: number) => Ui5IllustrationPublicApi
  getBusyIndicatorSize: () => 'Auto' | 'Large' | 'Medium' | 'Section' | 'Small'
  setBusyIndicatorSize: (value: 'Auto' | 'Large' | 'Medium' | 'Section' | 'Small') => Ui5IllustrationPublicApi
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  isDestroyed: () => boolean
  getInterface: () => Ui5IllustrationPublicApi
  toString: () => string
  getSet: () => string
  setSet: (value: string | null) => Ui5IllustrationPublicApi
  getMedia: () => string
  setMedia: (value: string | null) => Ui5IllustrationPublicApi
  getType: () => string
  setType: (value: string | null) => Ui5IllustrationPublicApi
  getDecorative: () => boolean
  setDecorative: (value: boolean) => Ui5IllustrationPublicApi
  getAriaLabelledBy: () => string[]
  addAriaLabelledBy: (value: Ui5IllustrationAssociationValue) => Ui5IllustrationPublicApi
  removeAriaLabelledBy: (value: Ui5IllustrationAssociationValue) => string | null
  removeAllAriaLabelledBy: () => string[]
  getAriaDescribedBy: () => string[]
  addAriaDescribedBy: (value: Ui5IllustrationAssociationValue) => Ui5IllustrationPublicApi
  removeAriaDescribedBy: (value: Ui5IllustrationAssociationValue) => string | null
  removeAllAriaDescribedBy: () => string[]
  getFieldHelpDisplay: () => string | null
  setFieldHelpDisplay: (value: Ui5IllustrationAssociationValue | null) => Ui5IllustrationPublicApi
  getProperty: (name: Ui5IllustrationProperty) => unknown
  setProperty: (name: Ui5IllustrationProperty, value: unknown) => Ui5IllustrationPublicApi
  getFieldGroupIds: () => string[]
  setFieldGroupIds: (value: string[] | null) => Ui5IllustrationPublicApi
  checkFieldGroupIds: (value?: string | string[]) => boolean
  triggerValidateFieldGroup: (fieldGroupIds: string[]) => Ui5IllustrationPublicApi
  getControlsByFieldGroupId: (fieldGroupIds?: string | string[]) => Ui5FieldGroupControlHandle[]
  getControlsByFieldGroup: (fieldGroupIds?: string | string[]) => Ui5FieldGroupControlHandle[]
  getTooltip: () => Ui5ElementTooltip
  setTooltip: (tooltip: Ui5ElementTooltip) => Ui5IllustrationPublicApi
  getTooltip_AsString: () => string | undefined
  getTooltip_Text: () => string | null | undefined
  destroyTooltip: () => Ui5IllustrationPublicApi
  addStyleClass: (name: string) => Ui5IllustrationPublicApi
  removeStyleClass: (name: string) => Ui5IllustrationPublicApi
  hasStyleClass: (name: string) => boolean
  toggleStyleClass: (name: string, force?: boolean) => Ui5IllustrationPublicApi
  attachEvent: <TListener = unknown>(eventId: string, ...args: Ui5IllustrationEventAttachArguments<TListener>) => Ui5IllustrationPublicApi
  attachEventOnce: <TListener = unknown>(eventId: string, ...args: Ui5IllustrationEventAttachArguments<TListener>) => Ui5IllustrationPublicApi
  detachEvent: <TListener = unknown>(eventId: string, handler: Ui5IllustrationEventHandler<TListener>, listener?: TListener) => Ui5IllustrationPublicApi
  fireEvent: (eventId: string, parameters?: Record<string, unknown> | boolean, allowPreventDefault?: boolean, enableEventBubbling?: boolean) => Ui5IllustrationPublicApi | boolean
  hasListeners: (eventId: string) => boolean
  getModel: (modelName?: string) => Ui5ModelInstance | undefined
  setModel: (model: Ui5ModelInstance | null | undefined, modelName?: string) => Ui5IllustrationPublicApi
  hasModel: (modelName?: string) => boolean
  getOwnModels: () => ReadonlyMap<string, Ui5ModelInstance>
  getBindingContext: (modelName?: string) => Ui5ModelBindingContext | null | undefined
  setBindingContext: (context: Ui5ModelBindingContext | null | undefined, modelName?: string) => Ui5IllustrationPublicApi
  getBindingContextPath: (modelName?: string) => string | undefined
  bindObject: (bindingInfo: Ui5BindingInput) => Ui5IllustrationPublicApi
  unbindObject: (modelName?: string) => Ui5IllustrationPublicApi
  getObjectBinding: (modelName?: string) => Ui5BindingHandle | undefined
  bindContext: Ui5IllustrationPublicApi['bindObject']
  unbindContext: Ui5IllustrationPublicApi['unbindObject']
  bindElement: Ui5IllustrationPublicApi['bindObject']
  unbindElement: Ui5IllustrationPublicApi['unbindObject']
  getElementBinding: Ui5IllustrationPublicApi['getObjectBinding']
  bindProperty: (name: string, bindingInfo: Ui5BindingInput) => Ui5IllustrationPublicApi
  unbindProperty: (name: string, suppressReset?: boolean) => Ui5IllustrationPublicApi
  getBinding: (name: string) => Ui5BindingHandle | undefined
  getBindingInfo: (name: string) => Ui5BindingInfo | undefined
  isBound: (name?: string) => boolean
  bindAggregation: (name: string, bindingInfo: Ui5BindingInput, template?: unknown) => Ui5IllustrationPublicApi
  unbindAggregation: (name: string, suppressReset?: boolean) => Ui5IllustrationPublicApi
  placeAt: (reference: string | Element | { getDomRef: () => Element | null }, position?: 'first' | 'last' | 'only' | number) => Ui5IllustrationPublicApi
  attachFormatError: (...args: Ui5IllustrationManagedObjectEventArguments) => Ui5IllustrationPublicApi
  detachFormatError: (handler: Ui5IllustrationEventHandler, listener?: unknown) => Ui5IllustrationPublicApi
  fireFormatError: (parameters?: Record<string, unknown>) => Ui5IllustrationPublicApi
  attachParseError: (...args: Ui5IllustrationManagedObjectEventArguments) => Ui5IllustrationPublicApi
  detachParseError: (handler: Ui5IllustrationEventHandler, listener?: unknown) => Ui5IllustrationPublicApi
  fireParseError: (parameters?: Record<string, unknown>) => Ui5IllustrationPublicApi
  attachValidationError: (...args: Ui5IllustrationManagedObjectEventArguments) => Ui5IllustrationPublicApi
  detachValidationError: (handler: Ui5IllustrationEventHandler, listener?: unknown) => Ui5IllustrationPublicApi
  fireValidationError: (parameters?: Record<string, unknown>) => Ui5IllustrationPublicApi
  attachValidationSuccess: (...args: Ui5IllustrationManagedObjectEventArguments) => Ui5IllustrationPublicApi
  detachValidationSuccess: (handler: Ui5IllustrationEventHandler, listener?: unknown) => Ui5IllustrationPublicApi
  fireValidationSuccess: (parameters?: Record<string, unknown>) => Ui5IllustrationPublicApi
  attachModelContextChange: (...args: Ui5IllustrationManagedObjectEventArguments) => Ui5IllustrationPublicApi
  detachModelContextChange: (handler: Ui5IllustrationEventHandler, listener?: unknown) => Ui5IllustrationPublicApi
  fireModelContextChange: () => Ui5IllustrationPublicApi
  attachValidateFieldGroup: (...args: Ui5IllustrationManagedObjectEventArguments) => Ui5IllustrationPublicApi
  detachValidateFieldGroup: (handler: Ui5IllustrationEventHandler, listener?: unknown) => Ui5IllustrationPublicApi
  fireValidateFieldGroup: (fieldGroupIds: string[]) => Ui5IllustrationPublicApi
}

/**
 * SAPUI5 1.153.0 sapIllus/themes/base/illustrations/metadata.json mappings.
 * IllustrationPool applies these mappings before building the SVG symbol ID.
 */
const defaultSetPathSymbolsConfig: Record<string, { sizeReplacement?: Record<string, string> }> = {
  SuccessBalloon: { sizeReplacement: { Dot: 'Spot' } },
  SuccessCheckMark: { sizeReplacement: { Dot: 'Spot' } },
}

export function resolveIllustrationAssetId(set: string, media: string, type: string): string {
  const config = set === 'sapIllus' ? defaultSetPathSymbolsConfig[type] : undefined
  const resolvedMedia = config?.sizeReplacement?.[media] ?? media
  return `${set}-${resolvedMedia}-${type}`
}

export function associationId(value: Ui5IllustrationAssociationValue): string {
  return typeof value === 'string' ? value : value.getId()
}
