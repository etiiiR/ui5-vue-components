import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5WheelSliderProperty = 'visible' | 'selectedKey' | 'isCyclic' | 'label' | 'isExpanded'

export interface Ui5WheelSliderItem {
  id?: string
  key?: string | null
  text?: string
  enabled?: boolean
  textDirection?: 'Inherit' | 'LTR' | 'RTL'
}

export interface Ui5WheelSliderProps {
  id?: string
  visible?: boolean
  selectedKey?: string | null
  isCyclic?: boolean
  label?: string | null
  isExpanded?: boolean
  items?: Ui5WheelSliderItem[]
}

export interface Ui5WheelSliderSelectionEvent {
  readonly type: 'selectedKeyChange'
  readonly target: Ui5WheelSliderPublicApi
  readonly parameters: Readonly<{ newKey: string }>
  getId: () => string
  getSource: () => Ui5WheelSliderPublicApi
  getParameter: (name: 'newKey') => string | undefined
  getParameters: () => Readonly<{ newKey: string }>
}

export interface Ui5WheelSliderEvent {
  readonly type: 'expanded' | 'collapsed'
  readonly target: Ui5WheelSliderPublicApi
  readonly parameters: Readonly<Record<string, never>>
  getId: () => string
  getSource: () => Ui5WheelSliderPublicApi
  getParameter: (name: string) => undefined
  getParameters: () => Readonly<Record<string, never>>
}

export interface Ui5WheelSliderPublicApi {
  getId: () => string
  getDomRef: () => HTMLDivElement | null
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5WheelSliderPublicApi
  focus: () => Ui5WheelSliderPublicApi
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getProperty: (name: Ui5WheelSliderProperty) => string | boolean | null
  setProperty: (name: Ui5WheelSliderProperty, value: string | boolean | null) => Ui5WheelSliderPublicApi
  getSelectedKey: () => string | null
  setSelectedKey: (value: string | null, rerender?: boolean) => Ui5WheelSliderPublicApi
  getIsCyclic: () => boolean
  setIsCyclic: (value: boolean) => Ui5WheelSliderPublicApi
  getLabel: () => string | null
  setLabel: (value: string | null) => Ui5WheelSliderPublicApi
  getIsExpanded: () => boolean
  setIsExpanded: (value: boolean, suppressEvent?: boolean) => Ui5WheelSliderPublicApi
  getItems: () => Ui5WheelSliderItem[]
  addItem: (item: Ui5WheelSliderItem) => Ui5WheelSliderPublicApi
  insertItem: (item: Ui5WheelSliderItem, index: number) => Ui5WheelSliderPublicApi
  removeItem: (item: Ui5WheelSliderItem | number) => Ui5WheelSliderItem | null
  removeAllItems: () => Ui5WheelSliderItem[]
  destroyItems: () => Ui5WheelSliderPublicApi
  indexOfItem: (item: Ui5WheelSliderItem) => number
  getSelectedItemIndex: () => number
  attachExpanded: (handler: (event: Ui5WheelSliderEvent) => void) => Ui5WheelSliderPublicApi
  detachExpanded: (handler: (event: Ui5WheelSliderEvent) => void) => Ui5WheelSliderPublicApi
  attachCollapsed: (handler: (event: Ui5WheelSliderEvent) => void) => Ui5WheelSliderPublicApi
  detachCollapsed: (handler: (event: Ui5WheelSliderEvent) => void) => Ui5WheelSliderPublicApi
  attachSelectedKeyChange: (handler: (event: Ui5WheelSliderSelectionEvent) => void) => Ui5WheelSliderPublicApi
  detachSelectedKeyChange: (handler: (event: Ui5WheelSliderSelectionEvent) => void) => Ui5WheelSliderPublicApi
}
