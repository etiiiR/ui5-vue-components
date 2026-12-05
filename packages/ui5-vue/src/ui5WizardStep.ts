import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { VNode } from 'vue'
import type { Ui5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import type { Ui5CustomData, Ui5CustomDataSettings } from './ui5CustomData'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5BindingHandle, Ui5BindingInput, Ui5BusyIndicatorSize, Ui5FieldGroupControlHandle } from './ui5InputBase'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5WizardStepTitleLevel = 'Auto' | 'H1' | 'H2' | 'H3' | 'H4' | 'H5' | 'H6'
export type Ui5WizardStepBrowserEventHandler = (event: Event) => unknown
export type Ui5WizardStepFieldGroupIds = string[]
export type Ui5WizardStepEventDelegate = Record<string, unknown>
export interface Ui5WizardStepProps {
  id?: string
  title?: string
  icon?: string
  validated?: boolean
  optional?: boolean
  titleLevel?: Ui5WizardStepTitleLevel
  /** Vue setup convenience that corresponds to the Wizard's internal stepIndex custom data. */
  stepIndex?: number | null
  /** Internal: number set by the Wizard through WizardStep#_setNumberInvisibleText (path index + 1). */
  _stepNumber?: number | null
  content?: VNode[]
  wizardContext?: Ui5WizardStepContext
  nextStep?: string | null
  subsequentSteps?: string[]
  active?: boolean
  /** Inherited Control property. OpenUI5 discourages hiding wizard steps; use Wizard branching instead. */
  visible?: boolean
  fieldGroupIds?: Ui5WizardStepFieldGroupIds
  fieldHelpDisplay?: string | { getId: () => string } | null
  tooltip?: Ui5ElementTooltip
  busy?: boolean
  busyIndicatorDelay?: number
  busyIndicatorSize?: Ui5BusyIndicatorSize
  blocked?: boolean
  layoutData?: unknown | null
  customData?: Array<Ui5CustomData | Ui5CustomDataSettings>
  dependents?: unknown[]
  dragDropConfig?: unknown[]
}
export interface Ui5WizardStepContext {
  bLast?: boolean
  bReviewStep?: boolean
  sButtonText?: string
  bParentAllowsButtonShow?: boolean
}
export interface Ui5WizardStepNumberText {
  getId: () => string
  getText: () => string
  setText: (value: string) => Ui5WizardStepNumberText
  getDomRef: () => HTMLElement | null
}
export interface Ui5WizardStepEvent {
  readonly type: string
  readonly target: Ui5WizardStepPublicApi
  readonly parameters: Readonly<Record<string, unknown>>
  getId: () => string
  getSource: () => Ui5WizardStepPublicApi
  getParameter: (name: string) => unknown
  getParameters: () => Readonly<Record<string, unknown>>
  cancelBubble: () => void
  preventDefault: () => void
  isDefaultPrevented: () => boolean
}
export type Ui5WizardStepEventHandler = (event: Ui5WizardStepEvent, data?: unknown) => unknown
export interface Ui5WizardStepEventAttach {
  (handler: Ui5WizardStepEventHandler, listener?: unknown): Ui5WizardStepPublicApi
  (data: unknown, handler: Ui5WizardStepEventHandler, listener?: unknown): Ui5WizardStepPublicApi
}
export interface Ui5WizardStepPublicApi extends Ui5ControlStyleClassApi<Ui5WizardStepPublicApi> {
  getId: () => string
  getIdForLabel: () => string
  getParent: () => unknown | null
  getModel: (modelName?: string) => Ui5ModelInstance | undefined
  setModel: (model: Ui5ModelInstance | null | undefined, modelName?: string) => Ui5WizardStepPublicApi
  hasModel: (modelName?: string) => boolean
  getOwnModels: () => ReadonlyMap<string, Ui5ModelInstance>
  getBindingContext: (modelName?: string) => Ui5ModelBindingContext | null | undefined
  getBindingContextPath: (modelName?: string) => string | undefined
  setBindingContext: (context: Ui5ModelBindingContext | null | undefined, modelName?: string) => Ui5WizardStepPublicApi
  getDomRef: (suffix?: string) => HTMLElement | null
  getInterface: () => Ui5WizardStepPublicApi
  isDestroyed: () => boolean
  isDestroyStarted: () => boolean
  destroy: () => Ui5WizardStepPublicApi
  toString: () => string
  allowTextSelection: (allow: boolean) => Ui5WizardStepPublicApi
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5WizardStepPublicApi
  getBlocked: () => boolean
  setBlocked: (value: boolean) => Ui5WizardStepPublicApi
  getBusy: () => boolean
  setBusy: (value: boolean) => Ui5WizardStepPublicApi
  isBusy: () => boolean
  getBusyIndicatorDelay: () => number
  setBusyIndicatorDelay: (value: number) => Ui5WizardStepPublicApi
  getBusyIndicatorSize: () => Ui5BusyIndicatorSize
  setBusyIndicatorSize: (value: Ui5BusyIndicatorSize) => Ui5WizardStepPublicApi
  getLayoutData: () => unknown | null
  setLayoutData: (value: unknown | null) => Ui5WizardStepPublicApi
  getMetadata: () => Ui5ManagedObjectMetadata
  applySettings: (settings: Record<string, unknown> | null | undefined, scope?: unknown) => Ui5WizardStepPublicApi
  clone: (idSuffix?: string, localIds?: string[], options?: Record<string, unknown>) => VNode
  isA: (name: string | string[]) => boolean
  getTitle: () => string
  setTitle: (value: string) => Ui5WizardStepPublicApi
  getIcon: () => string
  setIcon: (value: string) => Ui5WizardStepPublicApi
  getValidated: () => boolean
  setValidated: (value: boolean) => Ui5WizardStepPublicApi
  getOptional: () => boolean
  setOptional: (value: boolean) => Ui5WizardStepPublicApi
  getTitleLevel: () => Ui5WizardStepTitleLevel
  setTitleLevel: (value: Ui5WizardStepTitleLevel) => Ui5WizardStepPublicApi
  getNextStep: () => string | null
  setNextStep: (value: string | { getId: () => string } | null) => Ui5WizardStepPublicApi
  getSubsequentSteps: () => string[]
  addSubsequentStep: (value: string | { getId: () => string }) => Ui5WizardStepPublicApi
  insertSubsequentStep: (value: string | { getId: () => string }, index: number) => Ui5WizardStepPublicApi
  removeSubsequentStep: (value: string | number) => string | null
  removeAllSubsequentSteps: () => string[]
  getContent: () => VNode[]
  indexOfContent: (value: VNode) => number
  addContent: (value: VNode) => Ui5WizardStepPublicApi
  insertContent: (value: VNode, index: number) => Ui5WizardStepPublicApi
  removeContent: (value: VNode | number) => VNode | null
  removeAllContent: () => VNode[]
  destroyContent: () => Ui5WizardStepPublicApi
  data: {
    (): Record<string, unknown>
    (key: string): unknown | null
    (data: Record<string, unknown> | null): Ui5WizardStepPublicApi
    (key: string, value: unknown, writeToDom?: boolean): Ui5WizardStepPublicApi
  }
  getCustomData: () => Ui5CustomData[]
  addCustomData: (value: Ui5CustomData | Ui5CustomDataSettings) => Ui5WizardStepPublicApi
  insertCustomData: (value: Ui5CustomData | Ui5CustomDataSettings, index: number) => Ui5WizardStepPublicApi
  indexOfCustomData: (value: Ui5CustomData | string) => number
  removeCustomData: (value: Ui5CustomData | string | number) => Ui5CustomData | null
  removeAllCustomData: () => Ui5CustomData[]
  destroyCustomData: () => Ui5WizardStepPublicApi
  getDependents: () => unknown[]
  addDependent: (value: unknown) => Ui5WizardStepPublicApi
  insertDependent: (value: unknown, index: number) => Ui5WizardStepPublicApi
  indexOfDependent: (value: unknown) => number
  removeDependent: (value: unknown | number) => unknown | null
  removeAllDependents: () => unknown[]
  destroyDependents: () => Ui5WizardStepPublicApi
  getDragDropConfig: () => unknown[]
  addDragDropConfig: (value: unknown) => Ui5WizardStepPublicApi
  insertDragDropConfig: (value: unknown, index: number) => Ui5WizardStepPublicApi
  indexOfDragDropConfig: (value: unknown) => number
  removeDragDropConfig: (value: unknown | number) => unknown | null
  removeAllDragDropConfig: () => unknown[]
  destroyDragDropConfig: () => Ui5WizardStepPublicApi
  getProperty: (name: 'title' | 'icon' | 'validated' | 'optional' | 'visible' | 'fieldGroupIds' | 'blocked' | 'busy' | 'busyIndicatorDelay' | 'busyIndicatorSize' | '_titleLevel') => string | boolean | number | Ui5BusyIndicatorSize | Ui5WizardStepTitleLevel | Ui5WizardStepFieldGroupIds
  setProperty: (name: 'title' | 'icon' | 'validated' | 'optional' | 'visible' | 'fieldGroupIds' | 'blocked' | 'busy' | 'busyIndicatorDelay' | 'busyIndicatorSize' | '_titleLevel', value: string | boolean | number | Ui5BusyIndicatorSize | Ui5WizardStepFieldGroupIds | Ui5WizardStepTitleLevel) => Ui5WizardStepPublicApi
  prop: (name: string, ...values: unknown[]) => unknown
  getOriginInfo: (propertyName: string) => { source: string, locale: string } | null
  bindProperty: (name: string, binding: Ui5BindingInput) => Ui5WizardStepPublicApi
  unbindProperty: (name: string, suppressReset?: boolean) => Ui5WizardStepPublicApi
  getBinding: (name: string) => Ui5BindingHandle | undefined
  isBound: (name?: string) => boolean
  bindAggregation: (name: string, binding: Ui5BindingInput, template?: unknown) => Ui5WizardStepPublicApi
  unbindAggregation: (name: string, suppressReset?: boolean) => Ui5WizardStepPublicApi
  bindObject: (binding: Ui5BindingInput) => Ui5WizardStepPublicApi
  unbindObject: (modelName?: string) => Ui5WizardStepPublicApi
  getObjectBinding: (modelName?: string) => Ui5BindingHandle | undefined
  bindContext: Ui5WizardStepPublicApi['bindObject']
  unbindContext: Ui5WizardStepPublicApi['unbindObject']
  bindElement: Ui5WizardStepPublicApi['bindObject']
  unbindElement: Ui5WizardStepPublicApi['unbindObject']
  getElementBinding: Ui5WizardStepPublicApi['getObjectBinding']
  findAggregatedObjects: (recursive?: boolean, condition?: (element: unknown) => boolean, includeBindingTemplates?: boolean) => unknown[]
  findElements: (recursive?: boolean, condition?: (element: unknown) => boolean, includeBindingTemplates?: boolean) => unknown[]
  placeAt: (reference: string | Element | { getDomRef: () => Element | null }, position?: 'first' | 'last' | 'only' | number) => Ui5WizardStepPublicApi
  focus: (options?: FocusOptions & { targetInfo?: unknown }) => void
  isFocusable: () => boolean
  getAssociation: (name: Ui5WizardStepAssociationName) => string | string[] | null
  setAssociation: (name: Ui5WizardStepAssociationName, value: string | string[] | { getId: () => string } | null) => Ui5WizardStepPublicApi
  getFieldHelpDisplay: () => string | null
  setFieldHelpDisplay: (value: string | { getId: () => string } | null) => Ui5WizardStepPublicApi
  getAggregation: {
    (name: 'content'): VNode[]
    (name: 'tooltip'): Ui5ElementTooltip
    (name: 'layoutData'): unknown | null
    (name: 'customData'): Ui5CustomData[]
    (name: 'dependents'): unknown[]
    (name: 'dragDropConfig'): unknown[]
  }
  setAggregation: {
    (name: 'content', value: VNode[]): Ui5WizardStepPublicApi
    (name: 'tooltip', value: Ui5ElementTooltip): Ui5WizardStepPublicApi
    (name: 'layoutData', value: unknown | null): Ui5WizardStepPublicApi
    (name: 'customData', value: Array<Ui5CustomData | Ui5CustomDataSettings>): Ui5WizardStepPublicApi
    (name: 'dependents', value: unknown[]): Ui5WizardStepPublicApi
    (name: 'dragDropConfig', value: unknown[]): Ui5WizardStepPublicApi
  }
  addAggregation: (name: string, value: unknown, suppressInvalidate?: boolean) => Ui5WizardStepPublicApi
  insertAggregation: (name: string, value: unknown, index: number, suppressInvalidate?: boolean) => Ui5WizardStepPublicApi
  removeAggregation: (name: string, value: unknown | number | string, suppressInvalidate?: boolean) => unknown | null
  removeAllAggregation: (name: string, suppressInvalidate?: boolean) => unknown[]
  indexOfAggregation: (name: string, value: unknown) => number
  updateAggregation: (name: string, changeReason?: string, eventInfo?: unknown) => void
  refreshAggregation: (name: string) => void
  destroyAggregation: (name: 'content' | 'tooltip' | 'layoutData' | 'customData' | 'dependents' | 'dragDropConfig') => Ui5WizardStepPublicApi
  destroyLayoutData: () => Ui5WizardStepPublicApi
  attachBrowserEvent: (eventTypes: string, handler: Ui5WizardStepBrowserEventHandler, listener?: unknown) => Ui5WizardStepPublicApi
  detachBrowserEvent: (eventTypes: string, handler: Ui5WizardStepBrowserEventHandler, listener?: unknown) => Ui5WizardStepPublicApi
  getFieldGroupIds: () => Ui5WizardStepFieldGroupIds
  setFieldGroupIds: (value: Ui5WizardStepFieldGroupIds) => Ui5WizardStepPublicApi
  checkFieldGroupIds: (value?: string | string[] | null) => boolean
  getControlsByFieldGroupId: (value?: string | string[] | null) => Ui5FieldGroupControlHandle[]
  getControlsByFieldGroup: Ui5WizardStepPublicApi['getControlsByFieldGroupId']
  triggerValidateFieldGroup: (fieldGroupIds: string[]) => Ui5WizardStepPublicApi
  attachValidateFieldGroup: Ui5WizardStepEventAttach
  detachValidateFieldGroup: (handler: Ui5WizardStepEventHandler, listener?: unknown) => Ui5WizardStepPublicApi
  fireValidateFieldGroup: (parameters: { fieldGroupIds: string[] }) => Ui5WizardStepPublicApi
  getTooltip: () => Ui5ElementTooltip
  setTooltip: (value: Ui5ElementTooltip) => Ui5WizardStepPublicApi
  getTooltip_AsString: () => string | undefined
  getTooltip_Text: () => string | null | undefined
  destroyTooltip: () => Ui5WizardStepPublicApi
  addDelegate: (delegate: Ui5WizardStepEventDelegate, callBefore?: boolean, listener?: unknown) => Ui5WizardStepPublicApi
  removeDelegate: (delegate: Ui5WizardStepEventDelegate) => Ui5WizardStepPublicApi
  addEventDelegate: (delegate: Ui5WizardStepEventDelegate, listener?: unknown) => Ui5WizardStepPublicApi
  removeEventDelegate: (delegate: Ui5WizardStepEventDelegate) => Ui5WizardStepPublicApi
  setWizardContext: (context: Ui5WizardStepContext) => Ui5WizardStepPublicApi
  setLast: (value: boolean) => Ui5WizardStepPublicApi
  setButtonVisibility: () => Ui5WizardStepPublicApi
  fireActivate: () => Ui5WizardStepPublicApi
  fireComplete: () => Ui5WizardStepPublicApi
  _activate: () => void
  _deactivate: () => void
  _complete: () => void
  displayButton: (visible: boolean) => void
  _getNumberInvisibleText: () => Ui5WizardStepNumberText
  _setNumberInvisibleText: (number: number) => Ui5WizardStepNumberText
  attachEvent: {
    (eventId: string, handler: Ui5WizardStepEventHandler, listener?: unknown): Ui5WizardStepPublicApi
    (eventId: string, data: unknown, handler: Ui5WizardStepEventHandler, listener?: unknown): Ui5WizardStepPublicApi
  }
  attachFormatError: Ui5WizardStepEventAttach
  attachModelContextChange: Ui5WizardStepEventAttach
  attachParseError: Ui5WizardStepEventAttach
  attachValidationError: Ui5WizardStepEventAttach
  attachValidationSuccess: Ui5WizardStepEventAttach
  attachEventOnce: Ui5WizardStepPublicApi['attachEvent']
  detachEvent: (eventId: string, handler: Ui5WizardStepEventHandler, listener?: unknown) => Ui5WizardStepPublicApi
  detachFormatError: (handler: Ui5WizardStepEventHandler, listener?: unknown) => Ui5WizardStepPublicApi
  detachModelContextChange: (handler: Ui5WizardStepEventHandler, listener?: unknown) => Ui5WizardStepPublicApi
  detachParseError: (handler: Ui5WizardStepEventHandler, listener?: unknown) => Ui5WizardStepPublicApi
  detachValidationError: (handler: Ui5WizardStepEventHandler, listener?: unknown) => Ui5WizardStepPublicApi
  detachValidationSuccess: (handler: Ui5WizardStepEventHandler, listener?: unknown) => Ui5WizardStepPublicApi
  fireEvent: (eventId: string, parameters?: Record<string, unknown> | boolean, allowPreventDefault?: boolean, enableEventBubbling?: boolean) => Ui5WizardStepPublicApi | boolean
  fireFormatError: (parameters?: Record<string, unknown>) => Ui5WizardStepPublicApi
  fireModelContextChange: () => Ui5WizardStepPublicApi
  fireParseError: (parameters?: Record<string, unknown>) => Ui5WizardStepPublicApi
  fireValidationError: (parameters?: Record<string, unknown>) => Ui5WizardStepPublicApi
  fireValidationSuccess: (parameters?: Record<string, unknown>) => Ui5WizardStepPublicApi
  hasListeners: (eventId: string) => boolean
  attachActivate: (...args: [Ui5WizardStepEventHandler, unknown?] | [unknown, Ui5WizardStepEventHandler, unknown?]) => Ui5WizardStepPublicApi
  detachActivate: (handler: Ui5WizardStepEventHandler, listener?: unknown) => Ui5WizardStepPublicApi
  attachComplete: (...args: [Ui5WizardStepEventHandler, unknown?] | [unknown, Ui5WizardStepEventHandler, unknown?]) => Ui5WizardStepPublicApi
  detachComplete: (handler: Ui5WizardStepEventHandler, listener?: unknown) => Ui5WizardStepPublicApi
  activate: () => Ui5WizardStepPublicApi
  deactivate: () => Ui5WizardStepPublicApi
  complete: () => Ui5WizardStepPublicApi
}

export type Ui5WizardStepAssociationName = 'nextStep' | 'subsequentSteps' | 'fieldHelpDisplay'
