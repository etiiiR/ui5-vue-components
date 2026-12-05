import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { VNodeChild } from 'vue'
import type { Ui5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5BusyIndicatorSize } from './ui5InputBase'

export type Ui5HeaderContainerOrientation = 'Horizontal' | 'Vertical'
export type Ui5HeaderContainerBackgroundDesign = 'Transparent' | 'Solid' | 'Translucent'
export type Ui5HeaderContainerProperty = 'blocked' | 'busy' | 'busyIndicatorDelay' | 'busyIndicatorSize' | 'fieldGroupIds' | 'visible' | 'orientation' | 'backgroundDesign' | 'showDividers' | 'showOverflowItem' | 'scrollStep' | 'scrollStepByItem' | 'scrollTime' | 'width' | 'height' | 'gridLayout' | 'snapToRow'
export type Ui5HeaderContainerAggregation = 'content' | 'tooltip' | 'layoutData' | 'dependents' | 'customData' | 'dragDropConfig'

export interface Ui5HeaderContainerProps {
  id?: string
  blocked?: boolean
  busy?: boolean
  busyIndicatorDelay?: number
  busyIndicatorSize?: Ui5BusyIndicatorSize
  fieldGroupIds?: string[]
  visible?: boolean
  orientation?: Ui5HeaderContainerOrientation
  backgroundDesign?: Ui5HeaderContainerBackgroundDesign
  showDividers?: boolean
  showOverflowItem?: boolean
  scrollStep?: number
  scrollStepByItem?: number
  scrollTime?: number
  width?: string
  height?: string
  gridLayout?: boolean
  snapToRow?: boolean
  ariaLabelledBy?: string[]
  tooltip?: Ui5ElementTooltip
  layoutData?: unknown
  dependents?: unknown[]
  customData?: unknown[]
  dragDropConfig?: unknown[]
  fieldHelpDisplay?: unknown
  content?: VNodeChild[]
}

export interface Ui5HeaderContainerScrollEvent {
  type: 'scroll'
  target: Ui5HeaderContainerPublicApi
  parameters: Readonly<Record<string, never>>
  getSource: () => Ui5HeaderContainerPublicApi
  getId: () => string
  getParameters: () => Readonly<Record<string, never>>
  preventDefault: () => void
  isDefaultPrevented: () => boolean
}

export type Ui5HeaderContainerScrollEventHandler = (event: Ui5HeaderContainerScrollEvent, data?: unknown) => void

export interface Ui5HeaderContainerPublicApi extends Ui5ControlStyleClassApi<Ui5HeaderContainerPublicApi> {
  getId: () => string
  getParent: () => unknown
  setParent: (parent: unknown) => Ui5HeaderContainerPublicApi
  getDomRef: () => HTMLElement | null
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5HeaderContainerPublicApi
  getProperty: (name: Ui5HeaderContainerProperty) => unknown
  setProperty: (name: Ui5HeaderContainerProperty, value: unknown) => Ui5HeaderContainerPublicApi
  getMetadata: () => typeof import('./ui5HeaderContainerMetadata').ui5HeaderContainerMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getAccessibilityInfo: () => null
  getBlocked: () => boolean
  setBlocked: (value: boolean) => Ui5HeaderContainerPublicApi
  getBusy: () => boolean
  setBusy: (value: boolean) => Ui5HeaderContainerPublicApi
  isBusy: () => boolean
  getBusyIndicatorDelay: () => number
  setBusyIndicatorDelay: (value: number) => Ui5HeaderContainerPublicApi
  getBusyIndicatorSize: () => Ui5BusyIndicatorSize
  setBusyIndicatorSize: (value: Ui5BusyIndicatorSize) => Ui5HeaderContainerPublicApi
  getFieldGroupIds: () => string[]
  setFieldGroupIds: (value: string[]) => Ui5HeaderContainerPublicApi
  checkFieldGroupIds: (ids?: string | string[]) => boolean
  getModel: (modelName?: string) => Ui5ModelInstance | undefined
  setModel: (model: Ui5ModelInstance | null | undefined, modelName?: string) => Ui5HeaderContainerPublicApi
  hasModel: (modelName?: string) => boolean
  getOwnModels: () => ReadonlyMap<string, Ui5ModelInstance>
  getBindingContext: (modelName?: string) => Ui5ModelBindingContext | null | undefined
  setBindingContext: (context: Ui5ModelBindingContext | null | undefined, modelName?: string) => Ui5HeaderContainerPublicApi
  getBindingContextPath: (modelName?: string) => string | undefined
  getTooltip: () => Ui5ElementTooltip
  setTooltip: (value: Ui5ElementTooltip) => Ui5HeaderContainerPublicApi
  getTooltip_AsString: () => string | undefined
  getTooltip_Text: () => string | null | undefined
  destroyTooltip: () => Ui5HeaderContainerPublicApi
  getLayoutData: () => unknown
  setLayoutData: (value: unknown) => Ui5HeaderContainerPublicApi
  destroyLayoutData: () => Ui5HeaderContainerPublicApi
  getDependents: () => unknown[]
  addDependent: (value: unknown) => Ui5HeaderContainerPublicApi
  insertDependent: (value: unknown, index: number) => Ui5HeaderContainerPublicApi
  indexOfDependent: (value: unknown) => number
  removeDependent: (value: unknown | number) => unknown | null
  removeAllDependents: () => unknown[]
  destroyDependents: () => Ui5HeaderContainerPublicApi
  getCustomData: () => unknown[]
  addCustomData: (value: unknown) => Ui5HeaderContainerPublicApi
  insertCustomData: (value: unknown, index: number) => Ui5HeaderContainerPublicApi
  indexOfCustomData: (value: unknown) => number
  removeCustomData: (value: unknown | number) => unknown | null
  removeAllCustomData: () => unknown[]
  destroyCustomData: () => Ui5HeaderContainerPublicApi
  getDragDropConfig: () => unknown[]
  addDragDropConfig: (value: unknown) => Ui5HeaderContainerPublicApi
  insertDragDropConfig: (value: unknown, index: number) => Ui5HeaderContainerPublicApi
  indexOfDragDropConfig: (value: unknown) => number
  removeDragDropConfig: (value: unknown | number) => unknown | null
  removeAllDragDropConfig: () => unknown[]
  destroyDragDropConfig: () => Ui5HeaderContainerPublicApi
  getFieldHelpDisplay: () => unknown
  setFieldHelpDisplay: (value: unknown) => Ui5HeaderContainerPublicApi
  getAggregation: (name: Ui5HeaderContainerAggregation, defaultValue?: unknown) => unknown
  setAggregation: (name: Ui5HeaderContainerAggregation, value: unknown) => Ui5HeaderContainerPublicApi
  destroyAggregation: (name: Ui5HeaderContainerAggregation) => Ui5HeaderContainerPublicApi
  addAggregation: (name: Ui5HeaderContainerAggregation, value: unknown) => Ui5HeaderContainerPublicApi
  insertAggregation: (name: Ui5HeaderContainerAggregation, value: unknown, index: number) => Ui5HeaderContainerPublicApi
  removeAggregation: (name: Ui5HeaderContainerAggregation, value: unknown | number) => unknown | null
  removeAllAggregation: (name: Ui5HeaderContainerAggregation) => unknown[]
  indexOfAggregation: (name: Ui5HeaderContainerAggregation, value: unknown) => number
  getOrientation: () => Ui5HeaderContainerOrientation
  setOrientation: (value: Ui5HeaderContainerOrientation) => Ui5HeaderContainerPublicApi
  getBackgroundDesign: () => Ui5HeaderContainerBackgroundDesign
  setBackgroundDesign: (value: Ui5HeaderContainerBackgroundDesign) => Ui5HeaderContainerPublicApi
  getShowDividers: () => boolean
  setShowDividers: (value: boolean) => Ui5HeaderContainerPublicApi
  getShowOverflowItem: () => boolean
  setShowOverflowItem: (value: boolean) => Ui5HeaderContainerPublicApi
  getScrollStep: () => number
  setScrollStep: (value: number) => Ui5HeaderContainerPublicApi
  getScrollStepByItem: () => number
  setScrollStepByItem: (value: number) => Ui5HeaderContainerPublicApi
  getScrollTime: () => number
  setScrollTime: (value: number) => Ui5HeaderContainerPublicApi
  getWidth: () => string | undefined
  setWidth: (value: string | undefined) => Ui5HeaderContainerPublicApi
  getHeight: () => string | undefined
  setHeight: (value: string | undefined) => Ui5HeaderContainerPublicApi
  getGridLayout: () => boolean
  setGridLayout: (value: boolean) => Ui5HeaderContainerPublicApi
  getSnapToRow: () => boolean
  setSnapToRow: (value: boolean) => Ui5HeaderContainerPublicApi
  getAriaLabelledBy: () => string[]
  getContent: () => VNodeChild[]
  addContent: (content: VNodeChild) => Ui5HeaderContainerPublicApi
  insertContent: (content: VNodeChild, index: number) => Ui5HeaderContainerPublicApi
  removeContent: (content: VNodeChild | number) => VNodeChild | null
  removeAllContent: () => VNodeChild[]
  destroyContent: () => Ui5HeaderContainerPublicApi
  indexOfContent: (content: VNodeChild) => number
  setAriaLabelledBy: (value: string[]) => Ui5HeaderContainerPublicApi
  addAriaLabelledBy: (value: string) => Ui5HeaderContainerPublicApi
  removeAriaLabelledBy: (value: string | number) => string | null
  removeAllAriaLabelledBy: () => string[]
  scroll: (direction: 'backward' | 'forward') => Ui5HeaderContainerPublicApi
  attachScroll: (dataOrHandler: unknown, handlerOrListener?: unknown, listener?: unknown) => Ui5HeaderContainerPublicApi
  detachScroll: (handler: Ui5HeaderContainerScrollEventHandler, listener?: unknown) => Ui5HeaderContainerPublicApi
  fireScroll: () => Ui5HeaderContainerPublicApi
}
