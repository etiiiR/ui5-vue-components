import type { Ui5DatePickerProps, Ui5DatePickerPublicApi } from './ui5DatePicker'

export interface Ui5DateTimeParts {
  hour: number
  minute: number
  second: number
}

export interface Ui5DateTimePickerProps extends Ui5DatePickerProps {
  minutesStep?: number
  secondsStep?: number
  showCurrentTimeButton?: boolean
  showTimezone?: boolean | null
  timezone?: string | null
}

export type Ui5DateTimePickerPublicApi = Ui5DatePickerPublicApi & {
  getIconSrc: () => string
  getLocaleId: () => string
  getMinutesStep: () => number
  setMinutesStep: (value: number) => Ui5DateTimePickerPublicApi
  getSecondsStep: () => number
  setSecondsStep: (value: number) => Ui5DateTimePickerPublicApi
  getShowCurrentTimeButton: () => boolean
  setShowCurrentTimeButton: (value: boolean) => Ui5DateTimePickerPublicApi
  getShowTimezone: () => boolean | null | undefined
  setShowTimezone: (value: boolean | null) => Ui5DateTimePickerPublicApi
  getTimezone: () => string | null | undefined
  setTimezone: (value: string | null) => Ui5DateTimePickerPublicApi
}
