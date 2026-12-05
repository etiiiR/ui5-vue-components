import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export interface Ui5TimePickerSlidersProps {
  id?: string
  localeId?: string
  displayFormat?: string
  labelText?: string
  minutesStep?: number
  secondsStep?: number
  width?: string
  height?: string
  value?: string | null
  valueFormat?: string | null
  support2400?: boolean
  clockMode?: boolean
  showCurrentTimeButton?: boolean
}
export interface Ui5TimePickerSlidersEvent {
  type: 'change'
  target: Ui5TimePickerSlidersPublicApi
  parameters: Readonly<{ value: string }>
  getId: () => string
  getSource: () => Ui5TimePickerSlidersPublicApi
  getParameter: (name: 'value') => string
  getParameters: () => Readonly<{ value: string }>
}
export interface Ui5TimePickerSlidersPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getLocaleId: () => string | undefined
  setLocaleId: (value: string) => Ui5TimePickerSlidersPublicApi
  getDisplayFormat: () => string | undefined
  setDisplayFormat: (value: string) => Ui5TimePickerSlidersPublicApi
  getLabelText: () => string | undefined
  setLabelText: (value: string) => Ui5TimePickerSlidersPublicApi
  getMinutesStep: () => number
  setMinutesStep: (value: number) => Ui5TimePickerSlidersPublicApi
  getSecondsStep: () => number
  setSecondsStep: (value: number) => Ui5TimePickerSlidersPublicApi
  getWidth: () => string | undefined
  setWidth: (value: string) => Ui5TimePickerSlidersPublicApi
  getHeight: () => string | undefined
  setHeight: (value: string) => Ui5TimePickerSlidersPublicApi
  getValue: () => string | null
  setValue: (value: string | null) => Ui5TimePickerSlidersPublicApi
  getValueFormat: () => string | null
  setValueFormat: (value: string | null) => Ui5TimePickerSlidersPublicApi
  getSupport2400: () => boolean
  setSupport2400: (value: boolean) => Ui5TimePickerSlidersPublicApi
  getTimeValues: () => Date
  collapseAll: () => Ui5TimePickerSlidersPublicApi
  openFirstSlider: () => Ui5TimePickerSlidersPublicApi
  focus: () => Ui5TimePickerSlidersPublicApi
}
export type Ui5TimePickerSliderColumnKey
  = | 'hours'
    | 'minutes'
    | 'seconds'
    | 'period'
