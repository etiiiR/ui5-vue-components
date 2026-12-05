import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5SliderScale } from './ui5Slider'

export interface Ui5RangeSliderProps {
  id?: string
  width?: string
  enabled?: boolean
  name?: string
  min?: number
  max?: number
  step?: number
  progress?: boolean
  /** Start handle value (sap.m.RangeSlider value). */
  value?: number
  /** End handle value (sap.m.RangeSlider value2). */
  value2?: number
  /** [value, value2]; takes precedence over value/value2 when set. */
  range?: [number, number] | null
  showHandleTooltip?: boolean
  showAdvancedTooltip?: boolean
  inputsAsTooltips?: boolean
  enableTickmarks?: boolean
  visible?: boolean
  tooltip?: string | null
  ariaLabelledBy?: string[]
  scale?: Ui5SliderScale | null
}

export type Ui5RangeSliderProperty = Exclude<keyof Ui5RangeSliderProps, 'id' | 'ariaLabelledBy' | 'scale'>

export interface Ui5RangeSliderChangeEvent {
  type: 'change' | 'liveChange'
  target: Ui5RangeSliderPublicApi
  parameters: Readonly<{ range: [number, number] }>
  getId: () => 'change' | 'liveChange'
  getSource: () => Ui5RangeSliderPublicApi
  getParameters: () => Readonly<{ range: [number, number] }>
}

type Ui5RangeSliderSetter<T> = (value: T) => Ui5RangeSliderPublicApi

export interface Ui5RangeSliderPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getProperty: (name: Ui5RangeSliderProperty) => unknown
  setProperty: (name: Ui5RangeSliderProperty, value: unknown) => Ui5RangeSliderPublicApi
  getRange: () => [number, number]
  setRange: Ui5RangeSliderSetter<[number, number]>
  getValue: () => number
  setValue: Ui5RangeSliderSetter<number>
  getValue2: () => number
  setValue2: Ui5RangeSliderSetter<number>
  getMin: () => number
  setMin: Ui5RangeSliderSetter<number>
  getMax: () => number
  setMax: Ui5RangeSliderSetter<number>
  getStep: () => number
  setStep: Ui5RangeSliderSetter<number>
  getEnabled: () => boolean
  setEnabled: Ui5RangeSliderSetter<boolean>
  getFocusDomRef: () => HTMLElement | null
  focus: () => Ui5RangeSliderPublicApi
}
