import type { ODataObjectPageAction, ODataObjectPageActionParameter } from '@ui5-vue/odata/controlMetadata'
import type { ODataContext, ODataOperationOptions } from '@ui5-vue/odata/model'

export interface Ui5FioriEntityActionOptions {
  actionParameters?: (scope: { action: ODataObjectPageAction, context: ODataContext, defaults: Record<string, unknown> }) => Record<string, unknown> | null | Promise<Record<string, unknown> | null>
  actionOptions?: ODataOperationOptions
  refreshAfterAction?: boolean
}

export interface Ui5FioriEntityActionScope {
  actions: readonly ODataObjectPageAction[]
  pendingAction?: string
  isActionEnabled: (action: ODataObjectPageAction) => boolean
  invokeAction: (key: string, parameters?: Record<string, unknown>) => Promise<void>
}

export function isActionParameterRequired(parameter: ODataObjectPageActionParameter): boolean {
  return parameter.mandatory === true || (!parameter.nullable && !parameter.optional)
}

export function isActionParameterMissing(parameter: ODataObjectPageActionParameter, value: unknown): boolean {
  if (parameter.mandatory)
    return value == null || (typeof value === 'string' && !value.trim()) || (Array.isArray(value) && !value.length)
  return value == null && !parameter.nullable && !(value === undefined && parameter.optional)
}
