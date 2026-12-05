import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5RangeSliderPublicApi } from './ui5RangeSlider'

/** Mirrors sap.m.ResponsiveScale (tickmarksBetweenLabels) plus the optional sap.m.IScale#getLabel formatter. */
export interface Ui5SliderScale {
  tickmarksBetweenLabels?: number
  getLabel?: (value: number | string, slider: Ui5SliderPublicApi | Ui5RangeSliderPublicApi) => string | number
}

export interface Ui5SliderProps {
  id?: string
  width?: string
  enabled?: boolean
  name?: string
  min?: number
  max?: number
  step?: number
  progress?: boolean
  value?: number
  showHandleTooltip?: boolean
  showAdvancedTooltip?: boolean
  inputsAsTooltips?: boolean
  enableTickmarks?: boolean
  handlePressed?: boolean
  visible?: boolean
  tooltip?: string | null
  ariaLabelledBy?: string[]
  scale?: Ui5SliderScale | null
}

export type Ui5SliderProperty = Exclude<keyof Ui5SliderProps, 'id' | 'ariaLabelledBy' | 'scale'>

export interface Ui5SliderChangeEvent {
  type: 'change' | 'liveChange'
  target: Ui5SliderPublicApi
  parameters: Readonly<{ value: number }>
  getId: () => 'change' | 'liveChange'
  getSource: () => Ui5SliderPublicApi
  getParameters: () => Readonly<{ value: number }>
}

export interface Ui5SliderPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getProperty: (name: Ui5SliderProperty) => number | boolean | string | null
  setProperty: (name: Ui5SliderProperty, value: number | boolean | string | null) => Ui5SliderPublicApi
  getFormFormattedValue: () => number
  getFormValueProperty: () => 'value'
  getFormObservingProperties: () => ['value']
  getFormRenderAsControl: () => false
  getValue: () => number
  setValue: (value: number) => Ui5SliderPublicApi
  getMin: () => number
  setMin: (value: number) => Ui5SliderPublicApi
  getMax: () => number
  setMax: (value: number) => Ui5SliderPublicApi
  getStep: () => number
  setStep: (value: number) => Ui5SliderPublicApi
  getEnabled: () => boolean
  setEnabled: (value: boolean) => Ui5SliderPublicApi
  stepUp: (step?: number) => Ui5SliderPublicApi
  stepDown: (step?: number) => Ui5SliderPublicApi
  getFocusDomRef: () => HTMLElement | null
  focus: () => Ui5SliderPublicApi
}
