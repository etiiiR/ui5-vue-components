import type { Ui5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5GenericTagStatus = 'None' | 'Error' | 'Warning' | 'Success' | 'Information'
export type Ui5GenericTagDesign = 'Full' | 'StatusIconHidden'
export type Ui5GenericTagValueState = 'None' | 'Error'
export type Ui5GenericTagBusyIndicatorSize = 'Auto' | 'Large' | 'Medium' | 'Section' | 'Small'
export type Ui5GenericTagAggregation = 'value' | 'tooltip'
export type Ui5GenericTagAssociationValue = string | { getId: () => string }

export interface Ui5GenericTagProps {
  id?: string
  visible?: boolean
  blocked?: boolean
  busy?: boolean
  busyIndicatorDelay?: number
  busyIndicatorSize?: Ui5GenericTagBusyIndicatorSize
  text?: string
  status?: Ui5GenericTagStatus
  design?: Ui5GenericTagDesign
  valueState?: Ui5GenericTagValueState
  value?: unknown | null
  ariaLabelledBy?: Array<string | { getId: () => string }>
  fieldHelpDisplay?: Ui5GenericTagAssociationValue | null
  fieldGroupIds?: string[]
  tooltip?: Ui5ElementTooltip
}

export type Ui5GenericTagProperty = keyof Pick<Ui5GenericTagProps, 'visible' | 'blocked' | 'busy' | 'busyIndicatorDelay' | 'busyIndicatorSize' | 'text' | 'status' | 'design' | 'valueState' | 'fieldGroupIds'>

export interface Ui5GenericTagPressEvent {
  readonly type: 'press'
  readonly target: Ui5GenericTagPublicApi
  readonly originalEvent: MouseEvent | KeyboardEvent
  getId: () => 'press'
  getSource: () => Ui5GenericTagPublicApi
  getParameter: (_name: string) => undefined
  getParameters: () => Readonly<Record<string, never>>
}

export interface Ui5GenericTagAccessibilityInfo {
  type: 'Button'
  description: string
  focusable: boolean
}

export interface Ui5GenericTagEvent {
  readonly type: string
  readonly target: Ui5GenericTagPublicApi
  getId: () => string
  getSource: () => Ui5GenericTagPublicApi
  getParameter: (name: string) => unknown
  getParameters: () => Readonly<Record<string, unknown>>
  preventDefault: () => void
  isDefaultPrevented: () => boolean
}

export type Ui5GenericTagEventHandler = (event: Ui5GenericTagEvent, data?: unknown) => unknown

export interface Ui5GenericTagOverflowToolbarConfig {
  canOverflow: true
  invalidationEvents: ['_valueChanged']
  onBeforeEnterOverflow: (control: { getDomRef?: () => HTMLElement | null }) => void
  onAfterExitOverflow: (control: { getDomRef?: () => HTMLElement | null }) => void
}

export interface Ui5GenericTagPublicApi extends Ui5ControlStyleClassApi<Ui5GenericTagPublicApi> {
  getId: () => string
  getDomRef: (suffix?: string) => HTMLElement | null
  getFocusDomRef: () => HTMLElement | null
  getInterface: () => Ui5GenericTagPublicApi
  isDestroyStarted: () => boolean
  isDestroyed: () => boolean
  destroy: () => Ui5GenericTagPublicApi
  toString: () => string
  allowTextSelection: (allow: boolean) => Ui5GenericTagPublicApi
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getOriginInfo: (propertyName: string) => unknown | null
  getAccessibilityInfo: () => Ui5GenericTagAccessibilityInfo
  getIdForLabel: () => string
  getOverflowToolbarConfig: () => Ui5GenericTagOverflowToolbarConfig
  getVisible: () => boolean
  setVisible: (value: boolean) => this
  getBlocked: () => boolean
  setBlocked: (value: boolean) => this
  getBusy: () => boolean
  setBusy: (value: boolean) => this
  isBusy: () => boolean
  getBusyIndicatorDelay: () => number
  setBusyIndicatorDelay: (value: number) => this
  getBusyIndicatorSize: () => Ui5GenericTagBusyIndicatorSize
  setBusyIndicatorSize: (value: Ui5GenericTagBusyIndicatorSize) => this
  getProperty: (name: Ui5GenericTagProperty) => boolean | number | string | string[] | Ui5GenericTagStatus | Ui5GenericTagDesign | Ui5GenericTagValueState
  setProperty: (name: Ui5GenericTagProperty, value: unknown, suppressInvalidate?: boolean) => this
  prop: {
    (name: string): unknown
    (name: string, value: unknown): Ui5GenericTagPublicApi
  }
  focus: () => this
  isFocusable: () => boolean
  getText: () => string
  setText: (value: string) => this
  getStatus: () => Ui5GenericTagStatus
  setStatus: (value: Ui5GenericTagStatus) => this
  getDesign: () => Ui5GenericTagDesign
  setDesign: (value: Ui5GenericTagDesign) => this
  getValueState: () => Ui5GenericTagValueState
  setValueState: (value: Ui5GenericTagValueState) => this
  getFieldGroupIds: () => string[]
  setFieldGroupIds: (value: string[]) => this
  checkFieldGroupIds: (value?: string | string[]) => boolean
  triggerValidateFieldGroup: (ids: string[]) => void
  fireValidateFieldGroup: (parameters: { fieldGroupIds: string[] }) => this
  attachValidateFieldGroup: (handler: Ui5GenericTagEventHandler, listener?: unknown) => this
  detachValidateFieldGroup: (handler: Ui5GenericTagEventHandler, listener?: unknown) => this
  getValue: () => unknown
  setValue: (value: unknown) => this
  destroyValue: () => this
  getAriaLabelledBy: () => string[]
  getAssociation: (name: string, defaultForCreation?: null | string[]) => string | string[] | null
  setAssociation: (name: string, value: Ui5GenericTagAssociationValue | null, suppressInvalidate?: boolean) => this
  addAssociation: (name: string, value: Ui5GenericTagAssociationValue, suppressInvalidate?: boolean) => this
  removeAssociation: (name: string, valueOrIndex: unknown, suppressInvalidate?: boolean) => string | null
  removeAllAssociation: (name: string, suppressInvalidate?: boolean) => string[]
  getFieldHelpDisplay: () => string | null
  setFieldHelpDisplay: (value: Ui5GenericTagAssociationValue | null) => this
  addAriaLabelledBy: (id: string | { getId: () => string }) => this
  removeAriaLabelledBy: (id: string | { getId: () => string }) => this
  removeAllAriaLabelledBy: () => string[]
  getTooltip: () => Ui5ElementTooltip
  getTooltip_AsString: () => string | undefined
  getTooltip_Text: () => string | null | undefined
  setTooltip: (value: Ui5ElementTooltip) => this
  destroyTooltip: () => this
  getAggregation: (name: Ui5GenericTagAggregation, defaultForCreation?: unknown) => unknown
  setAggregation: (name: Ui5GenericTagAggregation, value: unknown, suppressInvalidate?: boolean) => this
  removeAggregation: (name: Ui5GenericTagAggregation, value?: unknown, suppressInvalidate?: boolean) => unknown | null
  destroyAggregation: (name: Ui5GenericTagAggregation, suppressInvalidate?: boolean) => this
  attachPress: (handler: (event: Ui5GenericTagPressEvent) => void) => this
  detachPress: (handler: (event: Ui5GenericTagPressEvent) => void) => this
  firePress: (event?: MouseEvent | KeyboardEvent) => this
  attachEvent: {
    (eventId: string, handler: Ui5GenericTagEventHandler, listener?: unknown): Ui5GenericTagPublicApi
    (eventId: string, data: unknown, handler: Ui5GenericTagEventHandler, listener?: unknown): Ui5GenericTagPublicApi
  }
  attachEventOnce: {
    (eventId: string, handler: Ui5GenericTagEventHandler, listener?: unknown): Ui5GenericTagPublicApi
    (eventId: string, data: unknown, handler: Ui5GenericTagEventHandler, listener?: unknown): Ui5GenericTagPublicApi
  }
  detachEvent: (eventId: string, handler: (event: Ui5GenericTagEvent) => void, listener?: unknown) => this
  fireEvent: (eventId: string, parameters?: Record<string, unknown> | boolean, allowPreventDefault?: boolean, enableEventBubbling?: boolean) => this | boolean
  hasListeners: (eventId: string) => boolean
}
