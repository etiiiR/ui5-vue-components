import type { Ui5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import type { Ui5CustomData, Ui5CustomDataSettings } from './ui5CustomData'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'

export type Ui5RatingIndicatorVisualMode = 'Full' | 'Half'
export type Ui5RatingIndicatorBusyIndicatorSize = 'Small' | 'Medium' | 'Large' | 'Auto' | 'Section'

export interface Ui5RatingIndicatorProps {
  id?: string
  blocked?: boolean
  busy?: boolean
  busyIndicatorDelay?: number
  busyIndicatorSize?: Ui5RatingIndicatorBusyIndicatorSize
  visible?: boolean
  fieldGroupIds?: string[]
  layoutData?: unknown
  dependents?: unknown[]
  dragDropConfig?: unknown[]
  customData?: Array<Ui5CustomData | Ui5CustomDataSettings>
  value?: number
  maxValue?: number
  enabled?: boolean
  editable?: boolean
  displayOnly?: boolean
  required?: boolean
  visualMode?: Ui5RatingIndicatorVisualMode
  iconSize?: string | null
  iconSelected?: string | null
  iconUnselected?: string | null
  iconHovered?: string | null
  ariaLabelledBy?: Array<string | { getId: () => string }>
  ariaDescribedBy?: Array<string | { getId: () => string }>
  fieldHelpDisplay?: string | { getId: () => string } | null
  tooltip?: Ui5ElementTooltip
}
export type Ui5RatingIndicatorPropertyName = Exclude<keyof Ui5RatingIndicatorProps, 'id' | 'ariaLabelledBy' | 'ariaDescribedBy' | 'fieldHelpDisplay' | 'tooltip' | 'layoutData' | 'dependents' | 'dragDropConfig' | 'customData'>

export interface Ui5RatingIndicatorEvent {
  readonly type: 'change' | 'liveChange'
  readonly target: Ui5RatingIndicatorPublicApi
  readonly value: number
  readonly parameters: Readonly<{ value: number }>
  getId: () => 'change' | 'liveChange'
  getSource: () => Ui5RatingIndicatorPublicApi
  getParameter: (name: 'value') => number
  getParameters: () => Readonly<{ value: number }>
}
export type Ui5RatingIndicatorEventHandler = (event: Ui5RatingIndicatorEvent, data?: unknown) => unknown
export interface Ui5RatingIndicatorValidateFieldGroupEvent {
  readonly type: 'validateFieldGroup'
  readonly target: Ui5RatingIndicatorPublicApi
  readonly parameters: Readonly<{ fieldGroupIds: string[] }>
  getId: () => 'validateFieldGroup'
  getSource: () => Ui5RatingIndicatorPublicApi
  getParameter: (name: 'fieldGroupIds') => string[]
  getParameters: () => Readonly<{ fieldGroupIds: string[] }>
}
export type Ui5RatingIndicatorValidateFieldGroupHandler = (event: Ui5RatingIndicatorValidateFieldGroupEvent, data?: unknown) => unknown

export interface Ui5RatingIndicatorPublicApi extends Ui5ControlStyleClassApi<Ui5RatingIndicatorPublicApi> {
  getId: () => string
  getDomRef: () => HTMLElement | null
  isFocusable: () => boolean
  getMetadata: () => import('./ui5InputBaseMetadata').Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getInterface: () => Ui5RatingIndicatorPublicApi
  toString: () => string
  getAccessibilityInfo: () => { role: string, type: string, description: string, focusable: boolean, enabled: boolean, editable: boolean }
  getProperty: (name: Ui5RatingIndicatorPropertyName) => unknown
  setProperty: (name: Ui5RatingIndicatorPropertyName, value: unknown) => Ui5RatingIndicatorPublicApi
  focus: () => void
  getBlocked: () => boolean
  setBlocked: (value: boolean) => Ui5RatingIndicatorPublicApi
  getBusy: () => boolean
  setBusy: (value: boolean) => Ui5RatingIndicatorPublicApi
  isBusy: () => boolean
  getBusyIndicatorDelay: () => number
  setBusyIndicatorDelay: (value: number) => Ui5RatingIndicatorPublicApi
  getBusyIndicatorSize: () => Ui5RatingIndicatorBusyIndicatorSize
  setBusyIndicatorSize: (value: Ui5RatingIndicatorBusyIndicatorSize) => Ui5RatingIndicatorPublicApi
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5RatingIndicatorPublicApi
  getFieldGroupIds: () => string[]
  setFieldGroupIds: (value: string[]) => Ui5RatingIndicatorPublicApi
  checkFieldGroupIds: (ids?: string | string[]) => boolean
  getControlsByFieldGroupId: (ids?: string | string[]) => unknown[]
  triggerValidateFieldGroup: (fieldGroupIds: string[]) => Ui5RatingIndicatorPublicApi
  attachValidateFieldGroup: ((handler: Ui5RatingIndicatorValidateFieldGroupHandler, listener?: unknown) => Ui5RatingIndicatorPublicApi) & ((data: unknown, handler: Ui5RatingIndicatorValidateFieldGroupHandler, listener?: unknown) => Ui5RatingIndicatorPublicApi)
  detachValidateFieldGroup: (handler: Ui5RatingIndicatorValidateFieldGroupHandler, listener?: unknown) => Ui5RatingIndicatorPublicApi
  fireValidateFieldGroup: (parameters: { fieldGroupIds: string[] }) => Ui5RatingIndicatorPublicApi
  getAggregation: (name: Ui5RatingIndicatorAggregationName) => unknown
  setAggregation: (name: Ui5RatingIndicatorAggregationName, value: unknown) => Ui5RatingIndicatorPublicApi
  destroyAggregation: (name: Ui5RatingIndicatorAggregationName) => Ui5RatingIndicatorPublicApi
  getLayoutData: () => unknown
  setLayoutData: (value: unknown) => Ui5RatingIndicatorPublicApi
  destroyLayoutData: () => Ui5RatingIndicatorPublicApi
  getDependents: () => unknown[]
  addDependent: (value: unknown) => Ui5RatingIndicatorPublicApi
  insertDependent: (value: unknown, index: number) => Ui5RatingIndicatorPublicApi
  indexOfDependent: (value: unknown) => number
  removeDependent: (value: unknown | number) => unknown | null
  removeAllDependents: () => unknown[]
  destroyDependents: () => Ui5RatingIndicatorPublicApi
  getDragDropConfig: () => unknown[]
  addDragDropConfig: (value: unknown) => Ui5RatingIndicatorPublicApi
  insertDragDropConfig: (value: unknown, index: number) => Ui5RatingIndicatorPublicApi
  indexOfDragDropConfig: (value: unknown) => number
  removeDragDropConfig: (value: unknown | number) => unknown | null
  removeAllDragDropConfig: () => unknown[]
  destroyDragDropConfig: () => Ui5RatingIndicatorPublicApi
  getCustomData: () => Ui5CustomData[]
  addCustomData: (value: Ui5CustomData | Ui5CustomDataSettings) => Ui5RatingIndicatorPublicApi
  insertCustomData: (value: Ui5CustomData | Ui5CustomDataSettings, index: number) => Ui5RatingIndicatorPublicApi
  indexOfCustomData: (value: Ui5CustomData | string) => number
  removeCustomData: (value: Ui5CustomData | string | number) => Ui5CustomData | null
  removeAllCustomData: () => Ui5CustomData[]
  destroyCustomData: () => Ui5RatingIndicatorPublicApi
  getValue: () => number
  setValue: (value: number | string | null | undefined) => Ui5RatingIndicatorPublicApi
  getMaxValue: () => number
  setMaxValue: (value: number) => Ui5RatingIndicatorPublicApi
  getEnabled: () => boolean
  setEnabled: (value: boolean) => Ui5RatingIndicatorPublicApi
  getEditable: () => boolean
  setEditable: (value: boolean) => Ui5RatingIndicatorPublicApi
  getDisplayOnly: () => boolean
  setDisplayOnly: (value: boolean) => Ui5RatingIndicatorPublicApi
  getVisualMode: () => Ui5RatingIndicatorVisualMode
  setVisualMode: (value: Ui5RatingIndicatorVisualMode) => Ui5RatingIndicatorPublicApi
  getIconSize: () => string
  setIconSize: (value: string | null) => Ui5RatingIndicatorPublicApi
  getIconSelected: () => string
  setIconSelected: (value: string | null) => Ui5RatingIndicatorPublicApi
  getIconUnselected: () => string
  setIconUnselected: (value: string | null) => Ui5RatingIndicatorPublicApi
  getIconHovered: () => string
  setIconHovered: (value: string | null) => Ui5RatingIndicatorPublicApi
  getRequired: () => boolean
  setRequired: (value: boolean) => Ui5RatingIndicatorPublicApi
  getAriaLabelledBy: () => NonNullable<Ui5RatingIndicatorProps['ariaLabelledBy']>
  setAriaLabelledBy: (value: NonNullable<Ui5RatingIndicatorProps['ariaLabelledBy']>) => Ui5RatingIndicatorPublicApi
  addAriaLabelledBy: (value: string | { getId: () => string }) => Ui5RatingIndicatorPublicApi
  removeAriaLabelledBy: (value: string | { getId: () => string }) => Ui5RatingIndicatorPublicApi
  removeAllAriaLabelledBy: () => Ui5RatingIndicatorPublicApi
  getAriaDescribedBy: () => NonNullable<Ui5RatingIndicatorProps['ariaDescribedBy']>
  setAriaDescribedBy: (value: NonNullable<Ui5RatingIndicatorProps['ariaDescribedBy']>) => Ui5RatingIndicatorPublicApi
  addAriaDescribedBy: (value: string | { getId: () => string }) => Ui5RatingIndicatorPublicApi
  removeAriaDescribedBy: (value: string | { getId: () => string }) => Ui5RatingIndicatorPublicApi
  removeAllAriaDescribedBy: () => Ui5RatingIndicatorPublicApi
  getFieldHelpDisplay: () => string | null
  setFieldHelpDisplay: (value: string | { getId: () => string } | null) => Ui5RatingIndicatorPublicApi
  getTooltip: () => Ui5ElementTooltip
  getTooltip_Text: () => string | null | undefined
  getTooltip_AsString: () => string | undefined
  setTooltip: (value: Ui5ElementTooltip) => Ui5RatingIndicatorPublicApi
  destroyTooltip: () => Ui5RatingIndicatorPublicApi
  attachChange: ((handler: Ui5RatingIndicatorEventHandler, listener?: unknown) => Ui5RatingIndicatorPublicApi) & ((data: unknown, handler: Ui5RatingIndicatorEventHandler, listener?: unknown) => Ui5RatingIndicatorPublicApi)
  detachChange: (handler: Ui5RatingIndicatorEventHandler, listener?: unknown) => Ui5RatingIndicatorPublicApi
  fireChange: (parameters?: { value: number }) => Ui5RatingIndicatorPublicApi
  attachLiveChange: Ui5RatingIndicatorPublicApi['attachChange']
  detachLiveChange: Ui5RatingIndicatorPublicApi['detachChange']
  fireLiveChange: Ui5RatingIndicatorPublicApi['fireChange']
}

export type Ui5RatingIndicatorAggregationName = 'tooltip' | 'customData' | 'layoutData' | 'dependents' | 'dragDropConfig'
