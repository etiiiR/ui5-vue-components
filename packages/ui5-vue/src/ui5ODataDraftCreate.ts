import type { ODataDraftNewActionOptions } from '@ui5-vue/odata/draft'

export interface Ui5DraftCreateField {
  name: string
  label?: string
  type?: string
  required?: boolean
  maxLength?: number
}

export interface Ui5ODataDraftCreateConfig {
  entitySet: string
  mode?: 'auto' | 'post' | 'action'
  values?: Readonly<Record<string, unknown>>
  options?: ODataDraftNewActionOptions
  fields?: readonly Ui5DraftCreateField[]
  text?: string
  dialogTitle?: string
}

export interface Ui5DraftCreateSlotContext {
  start: () => Promise<void>
  busy: boolean
  disabled: boolean
}

export interface Ui5DraftCreateParameterSlotContext {
  fields: readonly Ui5DraftCreateField[]
  values: Readonly<Record<string, unknown>>
  setValue: (name: string, value: unknown) => void
  submit: () => Promise<void>
}
