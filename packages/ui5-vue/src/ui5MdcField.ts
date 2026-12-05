import type { ODataControlDescriptor } from '@ui5-vue/odata/controlMetadata'
import type { ODataContext } from '@ui5-vue/odata/model'

/** Shared configuration for the Vue equivalents of the abstract MDC FieldBase. */
export interface Ui5MdcFieldBaseProps {
  field?: ODataControlDescriptor
  readonly?: boolean
}

/** A condition shared with consumers' filter models, including custom operators. */
export interface Ui5MdcFieldCondition {
  operator: string
  values: unknown[]
}

export interface Ui5MdcFieldSlotContext {
  id: string
  field: ODataControlDescriptor
  context: ODataContext | undefined
  value: unknown
  text: string
  readonly: boolean
  disabled: boolean
  required: boolean
  message: string
  commit: (value: unknown) => Promise<void>
  requestValueHelp: () => void
}

export interface Ui5MdcValueHelpOption<Value = unknown> {
  key: string
  label: string
  description?: string
  value: Value
}

export interface Ui5MdcValueHelpRequest {
  query: string
  field: ODataControlDescriptor | undefined
  context: ODataContext | undefined
  signal: AbortSignal
}

export interface Ui5MdcValueHelpPage<Value = unknown> {
  options: readonly Ui5MdcValueHelpOption<Value>[]
  next?: () => Promise<Ui5MdcValueHelpPage<Value>>
}

export interface Ui5MdcValueHelpDelegate<Value = unknown> {
  fetchOptions: (request: Ui5MdcValueHelpRequest) => readonly Ui5MdcValueHelpOption<Value>[] | Promise<readonly Ui5MdcValueHelpOption<Value>[]>
}

export interface Ui5MdcPagedValueHelpDelegate<Value = unknown> {
  fetchPage: (request: Ui5MdcValueHelpRequest) => Ui5MdcValueHelpPage<Value> | Promise<Ui5MdcValueHelpPage<Value>>
}
