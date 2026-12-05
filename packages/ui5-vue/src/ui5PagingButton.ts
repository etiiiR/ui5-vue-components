import type { Ui5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export interface Ui5PagingButtonProps {
  id?: string
  visible?: boolean
  count?: number
  position?: number
  nextButtonTooltip?: string
  previousButtonTooltip?: string
  layoutData?: unknown
}

export interface Ui5PagingButtonPositionChangeEvent {
  readonly type: 'positionChange'
  readonly target: Ui5PagingButtonPublicApi
  readonly parameters: Readonly<{ newPosition: number, oldPosition: number }>
  getId: () => 'positionChange'
  getSource: () => Ui5PagingButtonPublicApi
  getParameter: (name: 'newPosition' | 'oldPosition') => number
  getParameters: () => Readonly<{ newPosition: number, oldPosition: number }>
}

export type Ui5PagingButtonPositionChangeHandler = (event: Ui5PagingButtonPositionChangeEvent, data?: unknown) => void

export interface Ui5PagingButtonPublicApi extends Ui5ControlStyleClassApi<Ui5PagingButtonPublicApi> {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5PagingButtonPublicApi
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getCount: () => number
  setCount: (value: number) => Ui5PagingButtonPublicApi
  getPosition: () => number
  setPosition: (value: number) => Ui5PagingButtonPublicApi
  getNextButtonTooltip: () => string
  setNextButtonTooltip: (value: string) => Ui5PagingButtonPublicApi
  getPreviousButtonTooltip: () => string
  setPreviousButtonTooltip: (value: string) => Ui5PagingButtonPublicApi
  getProperty: (name: 'visible' | 'count' | 'position' | 'nextButtonTooltip' | 'previousButtonTooltip') => number | string | boolean
  setProperty: (name: 'visible' | 'count' | 'position' | 'nextButtonTooltip' | 'previousButtonTooltip', value: number | string | boolean | null) => Ui5PagingButtonPublicApi
  getAggregation: { (name: 'previousButton' | 'nextButton'): unknown, (name: 'layoutData'): unknown, (name: string): unknown }
  getLayoutData: () => unknown
  setLayoutData: (value: unknown) => Ui5PagingButtonPublicApi
  destroyLayoutData: () => Ui5PagingButtonPublicApi
  setAggregation: (name: string, value: unknown) => Ui5PagingButtonPublicApi
  removeAggregation: (name: string, value?: unknown) => unknown
  destroyAggregation: (name: string) => Ui5PagingButtonPublicApi
  firePositionChange: (parameters: { newPosition: number, oldPosition: number }) => Ui5PagingButtonPublicApi
  attachPositionChange: ((handler: Ui5PagingButtonPositionChangeHandler, listener?: unknown) => Ui5PagingButtonPublicApi) & ((data: unknown, handler: Ui5PagingButtonPositionChangeHandler, listener?: unknown) => Ui5PagingButtonPublicApi)
  detachPositionChange: (handler: Ui5PagingButtonPositionChangeHandler, listener?: unknown) => Ui5PagingButtonPublicApi
  focus: () => void
}
