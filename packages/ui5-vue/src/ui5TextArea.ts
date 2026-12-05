import type { Ui5BusyIndicatorSize, Ui5InputBasePublicApi, Ui5TextAlign, Ui5TextDirection } from './ui5InputBase'

export type Ui5TextAreaValueState = 'None' | 'Error' | 'Warning' | 'Success' | 'Information'
export type Ui5TextAreaWrapping = 'None' | 'Soft' | 'Hard' | 'Off'

// Declared explicitly (not via Omit<Ui5InputBaseProps>) so Vue's compiler resolves every prop.
export interface Ui5TextAreaProps {
  id?: string
  modelValue?: string | number | null
  value?: string | null
  width?: string | null
  enabled?: boolean
  valueState?: Ui5TextAreaValueState
  name?: string | null
  placeholder?: string | null
  editable?: boolean
  valueStateText?: string | null
  formattedValueStateText?: string | null
  showValueStateMessage?: boolean
  textAlign?: Ui5TextAlign
  textDirection?: Ui5TextDirection
  required?: boolean
  ariaLabelledBy?: string | string[]
  ariaDescribedBy?: string | string[]
  ariaLabel?: string
  visible?: boolean
  busy?: boolean
  busyIndicatorDelay?: number
  busyIndicatorSize?: Ui5BusyIndicatorSize
  blocked?: boolean
  fieldGroupIds?: string[]
  tooltip?: string | null
  rows?: number
  cols?: number
  height?: string | null
  maxLength?: number
  showExceededText?: boolean
  wrapping?: Ui5TextAreaWrapping
  valueLiveUpdate?: boolean
  growing?: boolean
  growingMaxLines?: number
}

export interface Ui5TextAreaLiveChangeEvent {
  value: string
  newValue: string
}

type Ui5TextAreaSetter<T> = (value: T) => Ui5TextAreaPublicApi

export interface Ui5TextAreaPublicApi extends Omit<Ui5InputBasePublicApi, 'setValue'> {
  setValue: Ui5TextAreaSetter<string>
  getRows: () => number
  setRows: Ui5TextAreaSetter<number>
  getCols: () => number
  setCols: Ui5TextAreaSetter<number>
  getHeight: () => string | null
  setHeight: Ui5TextAreaSetter<string | null>
  getMaxLength: () => number
  setMaxLength: Ui5TextAreaSetter<number>
  getShowExceededText: () => boolean
  setShowExceededText: Ui5TextAreaSetter<boolean>
  getWrapping: () => Ui5TextAreaWrapping
  setWrapping: Ui5TextAreaSetter<Ui5TextAreaWrapping>
  getValueLiveUpdate: () => boolean
  setValueLiveUpdate: Ui5TextAreaSetter<boolean>
  getGrowing: () => boolean
  setGrowing: Ui5TextAreaSetter<boolean>
  getGrowingMaxLines: () => number
  setGrowingMaxLines: Ui5TextAreaSetter<number>
}
