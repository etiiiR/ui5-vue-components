import type { VNodeChild } from 'vue'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export interface Ui5WheelSliderContainerProps {
  id?: string
  visible?: boolean
  labelText?: string | null
  width?: string | null
  height?: string | null
}

export type Ui5WheelSliderContainerProperty = keyof Omit<Ui5WheelSliderContainerProps, 'id'>

export interface Ui5WheelSliderContainerPublicApi {
  getId: () => string
  getDomRef: () => HTMLDivElement | null
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5WheelSliderContainerPublicApi
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getProperty: (name: Ui5WheelSliderContainerProperty) => string | boolean | null
  setProperty: (name: Ui5WheelSliderContainerProperty, value: string | boolean | null) => Ui5WheelSliderContainerPublicApi
  getLabelText: () => string | null
  setLabelText: (value: string | null) => Ui5WheelSliderContainerPublicApi
  getWidth: () => string | null
  setWidth: (value: string | null) => Ui5WheelSliderContainerPublicApi
  getHeight: () => string | null
  setHeight: (value: string | null) => Ui5WheelSliderContainerPublicApi
  getSliders: () => VNodeChild[]
  addSlider: (slider: VNodeChild) => Ui5WheelSliderContainerPublicApi
  insertSlider: (slider: VNodeChild, index: number) => Ui5WheelSliderContainerPublicApi
  removeSlider: (slider: VNodeChild | number) => VNodeChild | null
  removeAllSliders: () => VNodeChild[]
  destroySliders: () => Ui5WheelSliderContainerPublicApi
  indexOfSlider: (slider: VNodeChild) => number
  getCurrentSliderIndex: () => number
  focusSlider: (index: number) => Ui5WheelSliderContainerPublicApi
}
