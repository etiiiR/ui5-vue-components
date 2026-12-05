import type { ODataControlDescriptor, ODataControlMetadataRequest } from '@ui5-vue/odata/controlMetadata'
import type { ODataContext } from '@ui5-vue/odata/model'
import { ODataV2Model } from '@ui5-vue/odata/v2'

export interface Ui5SmartFieldProps {
  property: string
  context?: ODataContext
  model?: ODataV2Model
  entitySet?: string
  editable?: boolean
  contextEditable?: boolean
  enabled?: boolean
  textLabel?: string
  showLabel?: boolean
  showValueHelp?: boolean
  uomVisible?: boolean
  uomEditable?: boolean
  id?: string
  labelId?: string
  field?: ODataControlDescriptor
}

export interface Ui5SmartFieldIssue {
  property: string
  message: string
}

export function resolveUi5V2Model(model?: ODataV2Model, context?: ODataContext) {
  const owner = context?.getModel()
  return model ?? (owner instanceof ODataV2Model ? owner : undefined)
}

export function resolveUi5SmartFieldMetadata({ context, entitySet, model }: Pick<Ui5SmartFieldProps, 'context' | 'entitySet' | 'model'>): ODataControlMetadataRequest | undefined {
  const service = resolveUi5V2Model(model, context)
  if (service && (entitySet || context))
    return { version: 2, model: service, path: entitySet ? `/${entitySet.replace(/^\/+/, '')}` : '', context }
}

export function getUi5SmartFieldControl(field: ODataControlDescriptor | undefined, context?: ODataContext) {
  const value = field?.fieldControlPath ? context?.getProperty(field.fieldControlPath) : undefined
  return value == null ? undefined : Number(value)
}

export function isUi5SmartFieldVisible(field: ODataControlDescriptor, context?: ODataContext) {
  return !field.hidden && getUi5SmartFieldControl(field, context) !== 0
    && (!field.hiddenPath || context?.getProperty(field.hiddenPath) !== true)
}

export function isUi5SmartFieldEditable(field: ODataControlDescriptor, context?: ODataContext) {
  return !!context && !field.readonly && getUi5SmartFieldControl(field, context) !== 1
    && (!field.entityUpdatePath || context.getProperty(field.entityUpdatePath) === true)
}
