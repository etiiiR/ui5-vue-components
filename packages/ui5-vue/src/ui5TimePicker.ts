import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { Ui5BindingHandle, Ui5BindingInfo, Ui5BindingInput, Ui5InputBaseProps, Ui5InputBasePublicApi } from './ui5InputBase'
import type { Ui5MaskInputRule } from './ui5MaskInput'

export interface Ui5TimePickerProps extends Omit<Ui5InputBaseProps, 'modelValue' | 'width' | 'placeholder'> {
  modelValue?: string
  value?: string
  dateValue?: Date | null
  initialFocusedDateValue?: Date | null
  localeId?: string | null
  title?: string
  displayFormat?: string
  valueFormat?: string
  minutesStep?: number
  secondsStep?: number
  placeholder?: string | null
  width?: string | null
  enabled?: boolean
  editable?: boolean
  required?: boolean
  support2400?: boolean
  showCurrentTimeButton?: boolean
  mask?: string | null
  maskMode?: Ui5TimePickerMaskMode
  placeholderSymbol?: string
  rules?: Ui5MaskInputRule[]
  hideInput?: boolean
  inputAriaControls?: string
}

export type Ui5TimePickerMaskMode = 'On' | 'Off' | 'Enforce'

export interface Ui5TimePickerManagedEvent {
  readonly type: 'liveChange' | 'afterValueHelpOpen' | 'afterValueHelpClose'
  readonly target: Ui5TimePickerPublicApi
  readonly parameters: Readonly<Record<string, unknown>>
  getId: () => string
  getSource: () => Ui5TimePickerPublicApi
  getParameter: (name: string) => unknown
  getParameters: () => Readonly<Record<string, unknown>>
  preventDefault: () => void
  cancelBubble: () => void
  isDefaultPrevented: () => boolean
}

export type Ui5TimePickerEventHandler<TListener = unknown> = (this: TListener, event: Ui5TimePickerManagedEvent, data?: unknown) => unknown
export type Ui5TimePickerEventAttachArguments<TListener = unknown>
  = | [handler: Ui5TimePickerEventHandler<TListener>, listener?: TListener]
    | [data: unknown, handler: Ui5TimePickerEventHandler<TListener>, listener?: TListener]

export interface Ui5TimePickerPublicApi extends Ui5InputBasePublicApi {
  getInterface: () => Ui5TimePickerPublicApi
  getMetadata: () => typeof import('./ui5TimePickerMetadata').ui5TimePickerMetadata
  isA: (typeName: string | string[]) => boolean
  getValue: () => string
  setValue: (value: string) => Ui5TimePickerPublicApi
  getLocaleId: () => string | null
  setLocaleId: (value: string | null) => Ui5TimePickerPublicApi
  getTitle: () => string | null
  setTitle: (value: string | null) => Ui5TimePickerPublicApi
  getDateValue: () => Date | null
  setDateValue: (value?: Date | null) => Ui5TimePickerPublicApi
  getInitialFocusedDateValue: () => Date | null
  setInitialFocusedDateValue: (value?: Date | null) => Ui5TimePickerPublicApi
  getDisplayFormat: () => string | null
  setDisplayFormat: (value: string | null) => Ui5TimePickerPublicApi
  getValueFormat: () => string | null
  setValueFormat: (value: string | null) => Ui5TimePickerPublicApi
  getMinutesStep: () => number
  setMinutesStep: (value: number) => Ui5TimePickerPublicApi
  getSecondsStep: () => number
  setSecondsStep: (value: number) => Ui5TimePickerPublicApi
  getSupport2400: () => boolean
  setSupport2400: (value: boolean) => Ui5TimePickerPublicApi
  getShowCurrentTimeButton: () => boolean
  setShowCurrentTimeButton: (value: boolean) => Ui5TimePickerPublicApi
  getMask: () => string | null
  setMask: (value: string | null) => Ui5TimePickerPublicApi
  getMaskMode: () => Ui5TimePickerMaskMode
  setMaskMode: (value: Ui5TimePickerMaskMode) => Ui5TimePickerPublicApi
  getPlaceholderSymbol: () => string
  setPlaceholderSymbol: (value: string) => Ui5TimePickerPublicApi
  getRules: () => Ui5MaskInputRule[]
  addRule: (rule: Ui5MaskInputRule) => Ui5TimePickerPublicApi
  insertRule: (rule: Ui5MaskInputRule, index: number) => Ui5TimePickerPublicApi
  indexOfRule: (rule: Ui5MaskInputRule) => number
  removeRule: (rule: Ui5MaskInputRule | number) => Ui5MaskInputRule | null
  removeAllRules: () => Ui5MaskInputRule[]
  destroyRules: () => Ui5TimePickerPublicApi
  getHideInput: () => boolean
  setHideInput: (value: boolean) => Ui5TimePickerPublicApi
  getDisplayFormatType: () => null
  getFormFormattedValue: () => string
  attachLiveChange: <TListener = unknown>(...args: Ui5TimePickerEventAttachArguments<TListener>) => Ui5TimePickerPublicApi
  detachLiveChange: <TListener = unknown>(handler: Ui5TimePickerEventHandler<TListener>, listener?: TListener) => Ui5TimePickerPublicApi
  fireLiveChange: (parameters: { value: string, previousValue: string }) => Ui5TimePickerPublicApi
  attachAfterValueHelpOpen: <TListener = unknown>(...args: Ui5TimePickerEventAttachArguments<TListener>) => Ui5TimePickerPublicApi
  detachAfterValueHelpOpen: <TListener = unknown>(handler: Ui5TimePickerEventHandler<TListener>, listener?: TListener) => Ui5TimePickerPublicApi
  fireAfterValueHelpOpen: () => Ui5TimePickerPublicApi
  attachAfterValueHelpClose: <TListener = unknown>(...args: Ui5TimePickerEventAttachArguments<TListener>) => Ui5TimePickerPublicApi
  detachAfterValueHelpClose: <TListener = unknown>(handler: Ui5TimePickerEventHandler<TListener>, listener?: TListener) => Ui5TimePickerPublicApi
  fireAfterValueHelpClose: () => Ui5TimePickerPublicApi
  isOpen: () => boolean
  open: () => void
  openBy: (domRef: HTMLElement) => void
  close: () => void
  focus: (options?: FocusOptions & { targetInfo?: unknown }) => void
  bindProperty: (propertyName: string, bindingInfo: Ui5BindingInput) => Ui5TimePickerPublicApi
  unbindProperty: (propertyName: string, suppressReset?: boolean) => Ui5TimePickerPublicApi
  getBinding: (name: string) => Ui5BindingHandle | undefined
  getBindingInfo: (name: string) => Ui5BindingInfo | undefined
  getBindingPath: (name: string) => string | undefined
  isBound: (name?: string) => boolean
  getModel: (modelName?: string) => Ui5ModelInstance | undefined
  setModel: (model: Ui5ModelInstance | null | undefined, modelName?: string) => Ui5TimePickerPublicApi
  getBindingContext: (modelName?: string) => Ui5ModelBindingContext | null | undefined
  setBindingContext: (context: Ui5ModelBindingContext | null | undefined, modelName?: string) => Ui5TimePickerPublicApi
  getDroppable: () => boolean
  getDraggable: () => boolean
}
