import type { Ui5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import type { Ui5TextAlign, Ui5TextDirection, Ui5ValueState } from './ui5InputBase'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5CheckBoxValueState = Ui5ValueState
export type Ui5CheckBoxTextAlign = Exclude<Ui5TextAlign, 'Initial'>
export type Ui5CheckBoxTextDirection = Ui5TextDirection

export interface Ui5CheckBoxPropertyValues {
  visible: boolean
  fieldGroupIds: string[]
  selected: boolean
  partiallySelected: boolean
  enabled: boolean
  editable: boolean
  required: boolean
  name: string
  text: string
  textDirection: Ui5CheckBoxTextDirection
  textAlign: Ui5CheckBoxTextAlign
  width: string
  useEntireWidth: boolean
  activeHandling: boolean
  valueState: Ui5CheckBoxValueState
  valueStateText: string
  displayOnly: boolean
  wrapping: boolean
  highlightAccKeysRef: boolean
  accesskey: string
  tooltip: string
  tabIndex: number
}

export interface Ui5CheckBoxSelectEvent {
  readonly type: 'select'
  readonly target: Ui5CheckBoxPublicApi
  readonly parameters: Readonly<{ selected: boolean }>
  getId: () => string
  getSource: () => Ui5CheckBoxPublicApi
  getParameter: (name: 'selected') => boolean
  getParameters: () => Readonly<{ selected: boolean }>
}

export type Ui5CheckBoxEventHandler = (event: Ui5CheckBoxSelectEvent, data?: unknown) => unknown
export interface Ui5CheckBoxValidateFieldGroupEvent {
  readonly type: 'validateFieldGroup'
  readonly target: Ui5CheckBoxPublicApi
  readonly parameters: Readonly<{ fieldGroupIds: readonly string[] }>
  getId: () => 'validateFieldGroup'
  getSource: () => Ui5CheckBoxPublicApi
  getParameter: (name: 'fieldGroupIds') => readonly string[]
  getParameters: () => Readonly<{ fieldGroupIds: readonly string[] }>
}
export type Ui5CheckBoxValidateFieldGroupHandler = (event: Ui5CheckBoxValidateFieldGroupEvent, data?: unknown) => unknown
export type Ui5CheckBoxAssociationValue = string | { getId: () => string }

export interface Ui5CheckBoxProps {
  id?: string
  visible?: boolean
  fieldGroupIds?: string[]
  modelValue?: boolean
  selected?: boolean
  partiallySelected?: boolean
  text?: string
  name?: string
  ariaLabel?: string
  ariaLabelledBy?: string[]
  ariaDescribedBy?: string[]
  enabled?: boolean
  editable?: boolean
  required?: boolean
  displayOnly?: boolean
  valueState?: Ui5CheckBoxValueState
  valueStateText?: string
  textDirection?: Ui5CheckBoxTextDirection
  textAlign?: Ui5CheckBoxTextAlign
  width?: string
  useEntireWidth?: boolean
  activeHandling?: boolean
  wrapping?: boolean
  highlightAccKeysRef?: boolean
  accesskey?: string
  tooltip?: string
  tabIndex?: number
}

export interface Ui5CheckBoxPublicApi extends Ui5ControlStyleClassApi<Ui5CheckBoxPublicApi> {
  getId: () => string
  toString: () => string
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getDomRef: () => HTMLElement | null
  getFocusDomRef: () => HTMLElement | null
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5CheckBoxPublicApi
  getFieldGroupIds: () => string[]
  setFieldGroupIds: (ids: string[]) => Ui5CheckBoxPublicApi
  checkFieldGroupIds: (ids?: string | string[]) => boolean
  triggerValidateFieldGroup: (ids: string[]) => Ui5CheckBoxPublicApi
  attachValidateFieldGroup: ((handler: Ui5CheckBoxValidateFieldGroupHandler, listener?: unknown) => Ui5CheckBoxPublicApi) & ((data: unknown, handler: Ui5CheckBoxValidateFieldGroupHandler, listener?: unknown) => Ui5CheckBoxPublicApi)
  detachValidateFieldGroup: (handler: Ui5CheckBoxValidateFieldGroupHandler, listener?: unknown) => Ui5CheckBoxPublicApi
  fireValidateFieldGroup: (parameters: { fieldGroupIds: string[] }) => Ui5CheckBoxPublicApi
  getIdForLabel: () => string
  getLabels: () => Element[]
  getAccessibilityInfo: () => {
    role: 'checkbox'
    type: string
    description: string
    focusable: boolean
    enabled: boolean
    editable: boolean
    required: boolean
  }
  getFormattedState: () => string
  getFormFormattedValue: () => string
  getFormValueProperty: () => 'selected'
  getFormObservingProperties: () => ['selected', 'displayOnly']
  getFormRenderAsControl: () => boolean
  getFormDoNotAdjustWidth: () => boolean
  getAriaLabelledBy: () => string[]
  addAriaLabelledBy: (value: Ui5CheckBoxAssociationValue) => Ui5CheckBoxPublicApi
  removeAriaLabelledBy: (value: Ui5CheckBoxAssociationValue | number) => string | null
  removeAllAriaLabelledBy: () => string[]
  getAriaDescribedBy: () => string[]
  addAriaDescribedBy: (value: Ui5CheckBoxAssociationValue) => Ui5CheckBoxPublicApi
  removeAriaDescribedBy: (value: Ui5CheckBoxAssociationValue | number) => string | null
  removeAllAriaDescribedBy: () => string[]
  attachSelect: ((handler: Ui5CheckBoxEventHandler, listener?: unknown) => Ui5CheckBoxPublicApi) & ((data: unknown, handler: Ui5CheckBoxEventHandler, listener?: unknown) => Ui5CheckBoxPublicApi)
  detachSelect: (handler: Ui5CheckBoxEventHandler, listener?: unknown) => Ui5CheckBoxPublicApi
  fireSelect: (parameters: { selected?: boolean }) => Ui5CheckBoxPublicApi
  getTabIndex: () => number
  setTabIndex: (value: number) => Ui5CheckBoxPublicApi
  getProperty: <Property extends keyof Ui5CheckBoxPropertyValues>(name: Property) => Ui5CheckBoxPropertyValues[Property]
  setProperty: <Property extends keyof Ui5CheckBoxPropertyValues>(name: Property, value: Ui5CheckBoxPropertyValues[Property]) => Ui5CheckBoxPublicApi
  getSelected: () => boolean
  setSelected: (value: boolean) => Ui5CheckBoxPublicApi
  getPartiallySelected: () => boolean
  setPartiallySelected: (value: boolean) => Ui5CheckBoxPublicApi
  getEnabled: () => boolean
  setEnabled: (value: boolean) => Ui5CheckBoxPublicApi
  getEditable: () => boolean
  setEditable: (value: boolean) => Ui5CheckBoxPublicApi
  getRequired: () => boolean
  setRequired: (value: boolean) => Ui5CheckBoxPublicApi
  getName: () => string
  setName: (value: string) => Ui5CheckBoxPublicApi
  getText: () => string
  setText: (value: string) => Ui5CheckBoxPublicApi
  getHighlightAccKeysRef: () => boolean
  setHighlightAccKeysRef: (value: boolean) => Ui5CheckBoxPublicApi
  getAccesskey: () => string
  setAccesskey: (value: string) => Ui5CheckBoxPublicApi
  getTextDirection: () => Ui5CheckBoxTextDirection
  setTextDirection: (value: Ui5CheckBoxTextDirection) => Ui5CheckBoxPublicApi
  getTextAlign: () => Ui5CheckBoxTextAlign
  setTextAlign: (value: Ui5CheckBoxTextAlign) => Ui5CheckBoxPublicApi
  getWidth: () => string
  setWidth: (value: string) => Ui5CheckBoxPublicApi
  getUseEntireWidth: () => boolean
  setUseEntireWidth: (value: boolean) => Ui5CheckBoxPublicApi
  getActiveHandling: () => boolean
  setActiveHandling: (value: boolean) => Ui5CheckBoxPublicApi
  getValueState: () => Ui5CheckBoxValueState
  setValueState: (value: Ui5CheckBoxValueState) => Ui5CheckBoxPublicApi
  getValueStateText: () => string
  setValueStateText: (value: string) => Ui5CheckBoxPublicApi
  getDisplayOnly: () => boolean
  setDisplayOnly: (value: boolean) => Ui5CheckBoxPublicApi
  getWrapping: () => boolean
  setWrapping: (value: boolean) => Ui5CheckBoxPublicApi
  getTooltip: () => string
  setTooltip: (value: string) => Ui5CheckBoxPublicApi
  focus: () => void
}
