import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { VNode } from 'vue'
import type { Ui5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5FlexBoxDirection = 'Row' | 'Column' | 'RowReverse' | 'ColumnReverse' | 'Inherit'
export type Ui5FlexBoxJustifyContent = 'Start' | 'End' | 'Center' | 'SpaceBetween' | 'SpaceAround' | 'Inherit'
export type Ui5FlexBoxAlignItems = 'Start' | 'End' | 'Center' | 'Baseline' | 'Stretch' | 'Inherit'
export type Ui5FlexBoxWrap = 'NoWrap' | 'Wrap' | 'WrapReverse'
export type Ui5FlexBoxAlignContent = 'Start' | 'End' | 'Center' | 'SpaceBetween' | 'SpaceAround' | 'Stretch' | 'Inherit'
export type Ui5FlexBoxRenderType = 'Div' | 'List' | 'Bare'
export type Ui5FlexBoxBackgroundDesign = 'Solid' | 'Transparent' | 'Translucent'
export type Ui5FlexBoxItem = VNode | string | number

export interface Ui5FlexBoxValidateFieldGroupEvent {
  readonly type: 'validateFieldGroup'
  readonly target: Ui5FlexBoxPublicApi
  readonly parameters: Readonly<{ fieldGroupIds: readonly string[] }>
  getId: () => 'validateFieldGroup'
  getSource: () => Ui5FlexBoxPublicApi
  getParameter: (name: 'fieldGroupIds') => readonly string[]
  getParameters: () => Readonly<{ fieldGroupIds: readonly string[] }>
  preventDefault: () => void
  isDefaultPrevented: () => boolean
}

export type Ui5FlexBoxValidateFieldGroupHandler = (event: Ui5FlexBoxValidateFieldGroupEvent, data?: unknown) => unknown

export interface Ui5FlexBoxProps {
  id?: string
  visible?: boolean
  height?: string
  width?: string
  displayInline?: boolean
  direction?: Ui5FlexBoxDirection
  fitContainer?: boolean
  renderType?: Ui5FlexBoxRenderType
  justifyContent?: Ui5FlexBoxJustifyContent
  alignItems?: Ui5FlexBoxAlignItems
  wrap?: Ui5FlexBoxWrap
  alignContent?: Ui5FlexBoxAlignContent
  backgroundDesign?: Ui5FlexBoxBackgroundDesign
  gap?: string
  rowGap?: string
  columnGap?: string
  tooltip?: string | null
  fieldGroupIds?: string[]
}

export type Ui5FlexBoxProperty = keyof Omit<Ui5FlexBoxProps, 'id'>
export type Ui5FlexBoxPropertyValue = string | boolean | string[] | null

export interface Ui5FlexBoxPublicApi extends Ui5ControlStyleClassApi<Ui5FlexBoxPublicApi> {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5FlexBoxPublicApi
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getModel: (modelName?: string) => Ui5ModelInstance | undefined
  setModel: (model: Ui5ModelInstance | null | undefined, modelName?: string) => Ui5FlexBoxPublicApi
  hasModel: (modelName?: string) => boolean
  getOwnModels: () => ReadonlyMap<string, Ui5ModelInstance>
  getBindingContext: (modelName?: string) => Ui5ModelBindingContext | null | undefined
  setBindingContext: (context: Ui5ModelBindingContext | null | undefined, modelName?: string) => Ui5FlexBoxPublicApi
  getBindingContextPath: (modelName?: string) => string | undefined
  getAccessibilityInfo: () => { children: readonly Ui5FlexBoxItem[] }
  toString: () => string
  getProperty: (name: Ui5FlexBoxProperty) => Ui5FlexBoxPropertyValue
  setProperty: (name: Ui5FlexBoxProperty, value: Ui5FlexBoxPropertyValue) => Ui5FlexBoxPublicApi
  getHeight: () => string
  setHeight: (value: string) => Ui5FlexBoxPublicApi
  getWidth: () => string
  setWidth: (value: string) => Ui5FlexBoxPublicApi
  getDisplayInline: () => boolean
  setDisplayInline: (value: boolean) => Ui5FlexBoxPublicApi
  getDirection: () => Ui5FlexBoxDirection
  setDirection: (value: Ui5FlexBoxDirection) => Ui5FlexBoxPublicApi
  getFitContainer: () => boolean
  setFitContainer: (value: boolean) => Ui5FlexBoxPublicApi
  getRenderType: () => Ui5FlexBoxRenderType
  setRenderType: (value: Ui5FlexBoxRenderType) => Ui5FlexBoxPublicApi
  getJustifyContent: () => Ui5FlexBoxJustifyContent
  setJustifyContent: (value: Ui5FlexBoxJustifyContent) => Ui5FlexBoxPublicApi
  getAlignItems: () => Ui5FlexBoxAlignItems
  setAlignItems: (value: Ui5FlexBoxAlignItems) => Ui5FlexBoxPublicApi
  getWrap: () => Ui5FlexBoxWrap
  setWrap: (value: Ui5FlexBoxWrap) => Ui5FlexBoxPublicApi
  getAlignContent: () => Ui5FlexBoxAlignContent
  setAlignContent: (value: Ui5FlexBoxAlignContent) => Ui5FlexBoxPublicApi
  getBackgroundDesign: () => Ui5FlexBoxBackgroundDesign
  setBackgroundDesign: (value: Ui5FlexBoxBackgroundDesign) => Ui5FlexBoxPublicApi
  getGap: () => string
  setGap: (value: string) => Ui5FlexBoxPublicApi
  getRowGap: () => string
  setRowGap: (value: string) => Ui5FlexBoxPublicApi
  getColumnGap: () => string
  setColumnGap: (value: string) => Ui5FlexBoxPublicApi
  getTooltip: () => string | null
  setTooltip: (value: string | null) => Ui5FlexBoxPublicApi
  getFieldGroupIds: () => string[]
  setFieldGroupIds: (value: string[]) => Ui5FlexBoxPublicApi
  checkFieldGroupIds: (ids?: string | string[]) => boolean
  triggerValidateFieldGroup: (ids: string[]) => void
  attachValidateFieldGroup: ((handler: Ui5FlexBoxValidateFieldGroupHandler, listener?: unknown) => Ui5FlexBoxPublicApi) & ((data: unknown, handler: Ui5FlexBoxValidateFieldGroupHandler, listener?: unknown) => Ui5FlexBoxPublicApi)
  detachValidateFieldGroup: (handler: Ui5FlexBoxValidateFieldGroupHandler, listener?: unknown) => Ui5FlexBoxPublicApi
  fireValidateFieldGroup: (parameters: { fieldGroupIds: string[] }) => Ui5FlexBoxPublicApi
  getItems: () => readonly Ui5FlexBoxItem[]
  indexOfItem: (item: Ui5FlexBoxItem) => number
  addItem: (item: Ui5FlexBoxItem | null | undefined) => Ui5FlexBoxPublicApi
  insertItem: (item: Ui5FlexBoxItem | null | undefined, index: number) => Ui5FlexBoxPublicApi
  removeItem: (item: Ui5FlexBoxItem | number) => Ui5FlexBoxItem | null
  removeAllItems: () => Ui5FlexBoxItem[]
  destroyItems: () => Ui5FlexBoxPublicApi
}
