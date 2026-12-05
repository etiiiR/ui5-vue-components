import type { Ui5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5BusyIndicatorSize, Ui5FieldGroupControlHandle } from './ui5InputBase'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5BusyIndicatorTextDirection = 'Inherit' | 'LTR' | 'RTL'

export interface Ui5BusyIndicatorProps {
  id?: string
  visible?: boolean
  busy?: boolean
  busyIndicatorDelay?: number
  busyIndicatorSize?: Ui5BusyIndicatorSize
  fieldGroupIds?: string[]
  text?: string
  textDirection?: Ui5BusyIndicatorTextDirection
  customIcon?: string
  customIconRotationSpeed?: number
  customIconDensityAware?: boolean
  customIconWidth?: string
  customIconHeight?: string
  size?: string
  design?: string
  ariaLabelledBy?: Array<string | { getId: () => string }>
  tooltip?: Ui5ElementTooltip
  layoutData?: unknown
}

export interface Ui5BusyIndicatorAssociationValue {
  getId: () => string
}

export interface Ui5BusyIndicatorValidateFieldGroupEvent {
  readonly type: 'validateFieldGroup'
  readonly target: Ui5BusyIndicatorPublicApi
  readonly parameters: { fieldGroupIds: string[] }
  getId: () => 'validateFieldGroup'
  getSource: () => Ui5BusyIndicatorPublicApi
  getParameter: (name: 'fieldGroupIds') => string[]
  getParameters: () => { fieldGroupIds: string[] }
  preventDefault: () => void
}

export type Ui5BusyIndicatorValidateFieldGroupHandler = (event: Ui5BusyIndicatorValidateFieldGroupEvent, data?: unknown) => void

export interface Ui5BusyIndicatorPublicApi extends Ui5ControlStyleClassApi<Ui5BusyIndicatorPublicApi> {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5BusyIndicatorPublicApi
  getBusy: () => boolean
  setBusy: (value: boolean) => Ui5BusyIndicatorPublicApi
  isBusy: () => boolean
  getBusyIndicatorDelay: () => number
  setBusyIndicatorDelay: (value: number) => Ui5BusyIndicatorPublicApi
  getBusyIndicatorSize: () => Ui5BusyIndicatorSize
  setBusyIndicatorSize: (value: Ui5BusyIndicatorSize) => Ui5BusyIndicatorPublicApi
  getFieldGroupIds: () => string[]
  setFieldGroupIds: (value: string[]) => Ui5BusyIndicatorPublicApi
  checkFieldGroupIds: (value?: string | string[]) => boolean
  getControlsByFieldGroupId: (value?: string | string[]) => Ui5FieldGroupControlHandle[]
  triggerValidateFieldGroup: (fieldGroupIds: string[]) => Ui5BusyIndicatorPublicApi
  attachValidateFieldGroup: ((handler: Ui5BusyIndicatorValidateFieldGroupHandler, listener?: unknown) => Ui5BusyIndicatorPublicApi) & ((data: unknown, handler: Ui5BusyIndicatorValidateFieldGroupHandler, listener?: unknown) => Ui5BusyIndicatorPublicApi)
  detachValidateFieldGroup: (handler: Ui5BusyIndicatorValidateFieldGroupHandler, listener?: unknown) => Ui5BusyIndicatorPublicApi
  fireValidateFieldGroup: (parameters: { fieldGroupIds: string[] }) => Ui5BusyIndicatorPublicApi
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getProperty: (name: string) => unknown
  setProperty: (name: string, value: unknown) => Ui5BusyIndicatorPublicApi
  getText: () => string
  setText: (value: string) => Ui5BusyIndicatorPublicApi
  getTextDirection: () => Ui5BusyIndicatorTextDirection
  setTextDirection: (value: Ui5BusyIndicatorTextDirection) => Ui5BusyIndicatorPublicApi
  getCustomIcon: () => string
  setCustomIcon: (value: string) => Ui5BusyIndicatorPublicApi
  getCustomIconRotationSpeed: () => number
  setCustomIconRotationSpeed: (value: number) => Ui5BusyIndicatorPublicApi
  getCustomIconDensityAware: () => boolean
  setCustomIconDensityAware: (value: boolean) => Ui5BusyIndicatorPublicApi
  getCustomIconWidth: () => string
  setCustomIconWidth: (value: string) => Ui5BusyIndicatorPublicApi
  getCustomIconHeight: () => string
  setCustomIconHeight: (value: string) => Ui5BusyIndicatorPublicApi
  getSize: () => string
  setSize: (value: string) => Ui5BusyIndicatorPublicApi
  getDesign: () => string
  setDesign: (value: string) => Ui5BusyIndicatorPublicApi
  getTooltip: () => Ui5ElementTooltip
  setTooltip: (value: Ui5ElementTooltip) => Ui5BusyIndicatorPublicApi
  getTooltip_AsString: () => string | undefined
  getTooltip_Text: () => string | null | undefined
  destroyTooltip: () => Ui5BusyIndicatorPublicApi
  getDependents: () => unknown[]
  addDependent: (dependent: unknown) => Ui5BusyIndicatorPublicApi
  insertDependent: (dependent: unknown, index: number) => Ui5BusyIndicatorPublicApi
  removeDependent: (dependent: number | unknown) => unknown | null
  removeAllDependents: () => unknown[]
  destroyDependents: () => Ui5BusyIndicatorPublicApi
  getLayoutData: () => unknown
  setLayoutData: (value: unknown) => Ui5BusyIndicatorPublicApi
  destroyLayoutData: () => Ui5BusyIndicatorPublicApi
  getAggregation: (name: string) => unknown
  setAggregation: (name: string, value: unknown) => Ui5BusyIndicatorPublicApi
  destroyAggregation: (name: string) => Ui5BusyIndicatorPublicApi
  getAriaLabelledBy: () => string[]
  addAriaLabelledBy: (value: string | Ui5BusyIndicatorAssociationValue) => Ui5BusyIndicatorPublicApi
  removeAriaLabelledBy: (value: number | string | Ui5BusyIndicatorAssociationValue) => string | null
  removeAllAriaLabelledBy: () => string[]
  getAccessibilityInfo: () => { description: string, focusable: boolean, type: 'Busy Indicator' }
  getFocusDomRef: () => HTMLElement | null
  focus: () => void
}
