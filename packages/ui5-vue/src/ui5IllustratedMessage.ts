import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { VNode, VNodeChild } from 'vue'
import type { Ui5CustomData, Ui5CustomDataSettings } from './ui5CustomData'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5IllustrationAssociationValue, Ui5IllustrationBrowserEventHandler } from './ui5Illustration'
import type { Ui5BindingHandle, Ui5BindingInfo, Ui5BindingInput } from './ui5InputBase'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

/** ExtraSmall / Small / Medium / Large are the deprecated names of Dot / Spot / Dialog / Scene (IllustratedMessage.MEDIA_SIZE). */
export type Ui5IllustratedMessageSize = 'Auto' | 'Base' | 'Dot' | 'Spot' | 'Dialog' | 'Scene' | 'ExtraSmall' | 'Small' | 'Medium' | 'Large'
export type Ui5IllustratedMessageTitleLevel = 'Auto' | 'H1' | 'H2' | 'H3' | 'H4' | 'H5' | 'H6'
export type Ui5IllustratedMessageBusyIndicatorSize = 'Auto' | 'Large' | 'Medium' | 'Section' | 'Small'
export type Ui5IllustratedMessageProperty = 'visible' | 'blocked' | 'busy' | 'busyIndicatorDelay' | 'busyIndicatorSize' | 'fieldGroupIds' | 'description' | 'enableDefaultTitleAndDescription' | 'enableFormattedText' | 'enableVerticalResponsiveness' | 'illustrationSize' | 'illustrationType' | 'src' | 'title' | 'ariaTitleLevel' | 'decorative'
export type Ui5IllustratedMessageManagedEventName = 'formatError' | 'parseError' | 'validationError' | 'validationSuccess' | 'modelContextChange' | 'validateFieldGroup'

export interface Ui5IllustratedMessagePlaceAtContainer {
  getDomRef?: () => Element | null
  getMetadata?: () => { getAggregation?: (name: string) => { multiple?: boolean, type?: string } | null | undefined }
  addContent?: (control: Ui5IllustratedMessagePublicApi) => unknown
  insertContent?: (control: Ui5IllustratedMessagePublicApi, index: number) => unknown
  removeAllContent?: () => unknown
}

export interface Ui5IllustratedMessageEvent {
  readonly type: string
  readonly target: Ui5IllustratedMessagePublicApi
  readonly parameters: Readonly<Record<string, unknown>>
  getId: () => string
  getSource: () => Ui5IllustratedMessagePublicApi
  getParameter: (name: string) => unknown
  getParameters: () => Readonly<Record<string, unknown>>
  cancelBubble: () => void
  preventDefault: () => void
  isDefaultPrevented: () => boolean
}

export type Ui5IllustratedMessageEventHandler<TListener = unknown> = (this: TListener, event: Ui5IllustratedMessageEvent, data?: unknown) => unknown
export type Ui5IllustratedMessageEventAttach = ((handler: Ui5IllustratedMessageEventHandler, listener?: unknown) => Ui5IllustratedMessagePublicApi) & ((data: unknown, handler: Ui5IllustratedMessageEventHandler, listener?: unknown) => Ui5IllustratedMessagePublicApi)
export type Ui5IllustratedMessageEventDelegate = Record<string, unknown>

export interface Ui5IllustratedMessageProps {
  id?: string
  visible?: boolean
  blocked?: boolean
  busy?: boolean
  busyIndicatorDelay?: number
  busyIndicatorSize?: Ui5IllustratedMessageBusyIndicatorSize
  fieldGroupIds?: string[]
  description?: string
  enableDefaultTitleAndDescription?: boolean
  enableFormattedText?: boolean
  enableVerticalResponsiveness?: boolean
  illustrationSize?: Ui5IllustratedMessageSize
  illustrationType?: string
  src?: string
  title?: string
  ariaTitleLevel?: Ui5IllustratedMessageTitleLevel
  decorative?: boolean
  additionalContent?: VNodeChild[]
  customData?: Array<Ui5CustomData | Ui5CustomDataSettings>
  layoutData?: unknown | null
  dependents?: unknown[]
  dragDropConfig?: unknown[]
  tooltip?: Ui5ElementTooltip
  fieldHelpDisplay?: Ui5IllustrationAssociationValue | null
  illustrationAriaLabelledBy?: Ui5IllustrationAssociationValue[]
  illustrationAriaDescribedBy?: Ui5IllustrationAssociationValue[]
  assetPath?: string
  class?: string | string[] | Record<string, boolean>
  style?: string | Record<string, string | number>
}

export interface Ui5IllustratedMessagePublicApi {
  getId: () => string
  destroy: (suppressInvalidate?: boolean) => void
  getInterface: () => Ui5IllustratedMessagePublicApi
  clone: (idSuffix?: string, localIds?: string[], options?: { cloneChildren?: boolean, cloneBindings?: boolean } & Record<string, unknown>) => VNode
  applySettings: (settings: Record<string, unknown> | null | undefined, scope?: unknown) => Ui5IllustratedMessagePublicApi
  isDestroyed: () => boolean
  allowTextSelection: (allow: boolean) => Ui5IllustratedMessagePublicApi
  getTooltip: () => Ui5ElementTooltip
  getTooltip_Text: () => string | null | undefined
  getTooltip_AsString: () => string
  setTooltip: (value: Ui5ElementTooltip) => Ui5IllustratedMessagePublicApi
  destroyTooltip: () => Ui5IllustratedMessagePublicApi
  getDomRef: () => HTMLElement | null
  getFocusDomRef: () => HTMLElement | null
  getIdForLabel: () => string
  focus: (focusInfo?: { preventScroll?: boolean }) => Ui5IllustratedMessagePublicApi
  isFocusable: () => boolean
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5IllustratedMessagePublicApi
  getBlocked: () => boolean
  setBlocked: (value: boolean) => Ui5IllustratedMessagePublicApi
  getBusy: () => boolean
  setBusy: (value: boolean) => Ui5IllustratedMessagePublicApi
  isBusy: () => boolean
  getBusyIndicatorDelay: () => number
  setBusyIndicatorDelay: (value: number) => Ui5IllustratedMessagePublicApi
  getBusyIndicatorSize: () => Ui5IllustratedMessageBusyIndicatorSize
  setBusyIndicatorSize: (value: Ui5IllustratedMessageBusyIndicatorSize) => Ui5IllustratedMessagePublicApi
  getFieldGroupIds: () => string[]
  setFieldGroupIds: (value: string[] | null) => Ui5IllustratedMessagePublicApi
  checkFieldGroupIds: (value?: string | string[]) => boolean
  triggerValidateFieldGroup: (fieldGroupIds: string[]) => Ui5IllustratedMessagePublicApi
  getControlsByFieldGroupId: (value?: string | string[]) => unknown[]
  getControlsByFieldGroup: (value?: string | string[]) => unknown[]
  findAggregatedObjects: (recursive?: boolean, condition?: (element: unknown) => boolean, includeBindingTemplates?: boolean) => unknown[]
  findElements: (recursive?: boolean, condition?: (element: unknown) => boolean) => unknown[]
  placeAt: (reference: string | Element | Ui5IllustratedMessagePlaceAtContainer, position?: 'first' | 'last' | 'only' | number) => Ui5IllustratedMessagePublicApi
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getParent: () => unknown | null
  setParent: (parent: unknown | null, aggregationName?: string, suppressInvalidate?: boolean) => Ui5IllustratedMessagePublicApi
  getModel: (modelName?: string) => Ui5ModelInstance | undefined
  setModel: (model: Ui5ModelInstance | null | undefined, modelName?: string) => Ui5IllustratedMessagePublicApi
  hasModel: (modelName?: string) => boolean
  getOwnModels: () => ReadonlyMap<string, Ui5ModelInstance>
  getOwnBindingContexts: () => ReadonlyMap<string, Ui5ModelBindingContext | null>
  getParentBindingContext: (modelName?: string) => Ui5ModelBindingContext | null | undefined
  getBindingContext: (modelName?: string) => Ui5ModelBindingContext | null | undefined
  setBindingContext: (context: Ui5ModelBindingContext | null | undefined, modelName?: string) => Ui5IllustratedMessagePublicApi
  getBindingContextPath: (modelName?: string) => string | undefined
  bindObject: (bindingInfo: Ui5BindingInput) => Ui5IllustratedMessagePublicApi
  unbindObject: (modelName?: string) => Ui5IllustratedMessagePublicApi
  getObjectBinding: (modelName?: string) => Ui5BindingHandle | undefined
  bindProperty: (name: Ui5IllustratedMessageProperty, bindingInfo: Ui5BindingInput) => Ui5IllustratedMessagePublicApi
  unbindProperty: (name: Ui5IllustratedMessageProperty, suppressReset?: boolean) => Ui5IllustratedMessagePublicApi
  bindAggregation: (aggregationName: string, bindingInfo: Ui5BindingInput, template?: unknown) => Ui5IllustratedMessagePublicApi
  unbindAggregation: (aggregationName: string, suppressReset?: boolean) => Ui5IllustratedMessagePublicApi
  getBinding: (name: string) => Ui5BindingHandle | undefined
  getBindingInfo: (name: string) => Ui5BindingInfo | undefined
  isBound: (name: string) => boolean
  bindContext: (path: string) => Ui5IllustratedMessagePublicApi
  unbindContext: (modelName?: string) => Ui5IllustratedMessagePublicApi
  bindElement: (bindingInfo: Ui5BindingInput) => Ui5IllustratedMessagePublicApi
  unbindElement: (modelName?: string) => Ui5IllustratedMessagePublicApi
  getElementBinding: (modelName?: string) => Ui5BindingHandle | undefined
  attachEvent: ((eventId: string, handler: Ui5IllustratedMessageEventHandler, listener?: unknown) => Ui5IllustratedMessagePublicApi) & ((eventId: string, data: unknown, handler: Ui5IllustratedMessageEventHandler, listener?: unknown) => Ui5IllustratedMessagePublicApi)
  attachEventOnce: ((eventId: string, handler: Ui5IllustratedMessageEventHandler, listener?: unknown) => Ui5IllustratedMessagePublicApi) & ((eventId: string, data: unknown, handler: Ui5IllustratedMessageEventHandler, listener?: unknown) => Ui5IllustratedMessagePublicApi)
  detachEvent: (eventId: string, handler: Ui5IllustratedMessageEventHandler, listener?: unknown) => Ui5IllustratedMessagePublicApi
  fireEvent: ((eventId: string, parameters?: Record<string, unknown>, allowPreventDefault?: boolean, enableEventBubbling?: boolean) => Ui5IllustratedMessagePublicApi | boolean) & ((eventId: string, allowPreventDefault: boolean, enableEventBubbling?: boolean) => Ui5IllustratedMessagePublicApi | boolean)
  hasListeners: (eventId: string) => boolean
  addEventDelegate: (delegate: Ui5IllustratedMessageEventDelegate, listener?: unknown) => Ui5IllustratedMessagePublicApi
  removeEventDelegate: (delegate: Ui5IllustratedMessageEventDelegate) => Ui5IllustratedMessagePublicApi
  attachBrowserEvent: (eventType: string, handler: Ui5IllustrationBrowserEventHandler, listener?: unknown) => Ui5IllustratedMessagePublicApi
  detachBrowserEvent: (eventType: string, handler: Ui5IllustrationBrowserEventHandler, listener?: unknown) => Ui5IllustratedMessagePublicApi
  attachFormatError: Ui5IllustratedMessageEventAttach
  detachFormatError: (handler: Ui5IllustratedMessageEventHandler, listener?: unknown) => Ui5IllustratedMessagePublicApi
  fireFormatError: (parameters?: Record<string, unknown>) => Ui5IllustratedMessagePublicApi
  attachParseError: Ui5IllustratedMessageEventAttach
  detachParseError: (handler: Ui5IllustratedMessageEventHandler, listener?: unknown) => Ui5IllustratedMessagePublicApi
  fireParseError: (parameters?: Record<string, unknown>) => Ui5IllustratedMessagePublicApi
  attachValidationError: Ui5IllustratedMessageEventAttach
  detachValidationError: (handler: Ui5IllustratedMessageEventHandler, listener?: unknown) => Ui5IllustratedMessagePublicApi
  fireValidationError: (parameters?: Record<string, unknown>) => Ui5IllustratedMessagePublicApi
  attachValidationSuccess: Ui5IllustratedMessageEventAttach
  detachValidationSuccess: (handler: Ui5IllustratedMessageEventHandler, listener?: unknown) => Ui5IllustratedMessagePublicApi
  fireValidationSuccess: (parameters?: Record<string, unknown>) => Ui5IllustratedMessagePublicApi
  attachModelContextChange: Ui5IllustratedMessageEventAttach
  detachModelContextChange: (handler: Ui5IllustratedMessageEventHandler, listener?: unknown) => Ui5IllustratedMessagePublicApi
  fireModelContextChange: () => Ui5IllustratedMessagePublicApi
  attachValidateFieldGroup: Ui5IllustratedMessageEventAttach
  detachValidateFieldGroup: (handler: Ui5IllustratedMessageEventHandler, listener?: unknown) => Ui5IllustratedMessagePublicApi
  fireValidateFieldGroup: (parameters: { fieldGroupIds: string[] }) => Ui5IllustratedMessagePublicApi
  getOriginInfo: (propertyName: string) => { source: string, locale: string } | null
  prop: ((propertyName: string) => unknown) & ((propertyName: string, value: unknown) => Ui5IllustratedMessagePublicApi | undefined)
  getFieldHelpDisplay: () => string | null
  setFieldHelpDisplay: (value: Ui5IllustrationAssociationValue | null) => Ui5IllustratedMessagePublicApi
  getCustomData: () => Ui5CustomData[]
  addCustomData: (value: Ui5CustomData | Ui5CustomDataSettings) => Ui5IllustratedMessagePublicApi
  insertCustomData: (value: Ui5CustomData | Ui5CustomDataSettings, index: number) => Ui5IllustratedMessagePublicApi
  indexOfCustomData: (value: Ui5CustomData | string) => number
  removeCustomData: (value: Ui5CustomData | string | number) => Ui5CustomData | null
  removeAllCustomData: () => Ui5CustomData[]
  destroyCustomData: () => Ui5IllustratedMessagePublicApi
  data: (() => Record<string, unknown>) & ((key: string) => unknown | null) & ((values: Record<string, unknown> | null) => Ui5IllustratedMessagePublicApi) & ((key: string, value: unknown, writeToDom?: boolean) => Ui5IllustratedMessagePublicApi)
  getLayoutData: () => unknown | null
  setLayoutData: (value: unknown | null) => Ui5IllustratedMessagePublicApi
  destroyLayoutData: () => Ui5IllustratedMessagePublicApi
  getDependents: () => unknown[]
  addDependent: (value: unknown) => Ui5IllustratedMessagePublicApi
  insertDependent: (value: unknown, index: number) => Ui5IllustratedMessagePublicApi
  indexOfDependent: (value: unknown) => number
  removeDependent: (value: unknown | number) => unknown | null
  removeAllDependents: () => unknown[]
  destroyDependents: () => Ui5IllustratedMessagePublicApi
  getDragDropConfig: () => unknown[]
  addDragDropConfig: (value: unknown) => Ui5IllustratedMessagePublicApi
  insertDragDropConfig: (value: unknown, index: number) => Ui5IllustratedMessagePublicApi
  indexOfDragDropConfig: (value: unknown) => number
  removeDragDropConfig: (value: unknown | number) => unknown | null
  removeAllDragDropConfig: () => unknown[]
  destroyDragDropConfig: () => Ui5IllustratedMessagePublicApi
  getTitle: () => string
  setTitle: (value: string | null) => Ui5IllustratedMessagePublicApi
  getDescription: () => string
  setDescription: (value: string | null) => Ui5IllustratedMessagePublicApi
  getIllustrationSize: () => Ui5IllustratedMessageSize
  setIllustrationSize: (value: Ui5IllustratedMessageSize | null) => Ui5IllustratedMessagePublicApi
  getIllustrationType: () => string
  setIllustrationType: (value: string | null) => Ui5IllustratedMessagePublicApi
  getSrc: () => string
  setSrc: (value: string | null) => Ui5IllustratedMessagePublicApi
  getAriaTitleLevel: () => Ui5IllustratedMessageTitleLevel
  setAriaTitleLevel: (value: Ui5IllustratedMessageTitleLevel | null) => Ui5IllustratedMessagePublicApi
  getDecorative: () => boolean
  setDecorative: (value: boolean | null) => Ui5IllustratedMessagePublicApi
  getAdditionalContent: () => VNodeChild[]
  addAdditionalContent: (value: VNodeChild) => Ui5IllustratedMessagePublicApi
  insertAdditionalContent: (value: VNodeChild, index: number) => Ui5IllustratedMessagePublicApi
  indexOfAdditionalContent: (value: VNodeChild) => number
  removeAdditionalContent: (value: VNodeChild | number) => VNodeChild | null
  removeAllAdditionalContent: () => VNodeChild[]
  destroyAdditionalContent: () => Ui5IllustratedMessagePublicApi
  getAggregation: (name: string, defaultForCreation?: unknown) => unknown
  setAggregation: (name: string, value: VNodeChild[] | null, suppressInvalidate?: boolean) => Ui5IllustratedMessagePublicApi
  addAggregation: (name: string, value: VNodeChild, suppressInvalidate?: boolean) => Ui5IllustratedMessagePublicApi
  insertAggregation: (name: string, value: VNodeChild, index: number, suppressInvalidate?: boolean) => Ui5IllustratedMessagePublicApi
  removeAggregation: (name: string, valueOrIndex: VNodeChild | number, suppressInvalidate?: boolean) => VNodeChild | null
  removeAllAggregation: (name: string, suppressInvalidate?: boolean) => VNodeChild[]
  destroyAggregation: (name: string, suppressInvalidate?: boolean) => Ui5IllustratedMessagePublicApi
  indexOfAggregation: (name: string, value: VNodeChild) => number
  getIllustrationAriaLabelledBy: () => string[]
  addIllustrationAriaLabelledBy: (value: Ui5IllustrationAssociationValue) => Ui5IllustratedMessagePublicApi
  removeIllustrationAriaLabelledBy: (value: Ui5IllustrationAssociationValue) => Ui5IllustratedMessagePublicApi
  removeAllIllustrationAriaLabelledBy: () => string[]
  getIllustrationAriaDescribedBy: () => string[]
  addIllustrationAriaDescribedBy: (value: Ui5IllustrationAssociationValue) => Ui5IllustratedMessagePublicApi
  removeIllustrationAriaDescribedBy: (value: Ui5IllustrationAssociationValue) => Ui5IllustratedMessagePublicApi
  removeAllIllustrationAriaDescribedBy: () => string[]
  removeAllAriaLabelledBy: () => Ui5IllustratedMessagePublicApi
  removeAllAriaDescribedBy: () => Ui5IllustratedMessagePublicApi
  getProperty: (name: Ui5IllustratedMessageProperty) => unknown
  setProperty: (name: Ui5IllustratedMessageProperty, value: unknown) => Ui5IllustratedMessagePublicApi
  getEnableDefaultTitleAndDescription: () => boolean
  setEnableDefaultTitleAndDescription: (value: boolean | null) => Ui5IllustratedMessagePublicApi
  getEnableFormattedText: () => boolean
  setEnableFormattedText: (value: boolean | null) => Ui5IllustratedMessagePublicApi
  getEnableVerticalResponsiveness: () => boolean
  setEnableVerticalResponsiveness: (value: boolean | null) => Ui5IllustratedMessagePublicApi
  getAccessibilityReferences: () => { title: string, description: string }
  getAccessibilityInfo: () => { type: string, description: string, focusable: boolean, children: VNodeChild[] }
  addStyleClass: (name: string) => Ui5IllustratedMessagePublicApi
  removeStyleClass: (name: string) => Ui5IllustratedMessagePublicApi
  hasStyleClass: (name: string) => boolean
  toggleStyleClass: (name: string, force?: boolean) => Ui5IllustratedMessagePublicApi
}
