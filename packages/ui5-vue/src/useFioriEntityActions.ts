import type { ODataObjectPageAction, ODataObjectPageActionParameter } from '@ui5-vue/odata/controlMetadata'
import type { ODataContext, ODataModel } from '@ui5-vue/odata/model'
import type { Ui5FioriEntityActionOptions } from './ui5FioriEntityActions'
import { formatUi5Message } from '@ui5-vue/core/ui5Messages'
import { evaluateVisibilityExpression } from '@ui5-vue/odata/actionParameterVisibility'
import { ODataV4Model } from '@ui5-vue/odata/v4'
import { computed, onScopeDispose, shallowRef, watch } from 'vue'
import { isActionParameterMissing } from './ui5FioriEntityActions'
import { useUi5ObjectActionParametersMessages } from './ui5ObjectActionParametersMessages'

const formTypes = new Set(['Edm.String', 'Edm.Boolean', 'Edm.Date', 'Edm.Guid', 'Edm.Byte', 'Edm.SByte', 'Edm.Int16', 'Edm.Int32', 'Edm.Int64', 'Edm.Decimal', 'Edm.Single', 'Edm.Double'])

class MissingActionParameterError extends TypeError {
  constructor(readonly label: string, readonly hidden: boolean, message: string) {
    super(message)
  }
}

interface FioriActionRefresh {
  run: () => Promise<void>
  isCurrent: () => boolean
}

export interface FioriActionParameterInput {
  values: Record<string, unknown>
  visibleParameters: readonly ODataObjectPageActionParameter[]
}

function annotationDefaults(action: ODataObjectPageAction, context: ODataContext): Record<string, unknown> {
  return Object.fromEntries(action.parameters.flatMap(({ name, defaultValue }) => {
    if (!defaultValue)
      return []
    const value = 'path' in defaultValue ? context.getProperty(defaultValue.path) : defaultValue.value
    return value === undefined ? [] : [[name, value]]
  }))
}

function isParameterHidden(parameter: ODataObjectPageActionParameter, context: ODataContext | undefined, values: Record<string, unknown>) {
  if (parameter.hidden || (parameter.hiddenPath && context?.getProperty(parameter.hiddenPath) === true))
    return true
  const rule = parameter.hiddenExpression
  if (!rule)
    return false
  const bindingPrefix = `${rule.bindingParameter}/`
  return evaluateVisibilityExpression(rule.expression, path =>
    path.startsWith(bindingPrefix)
      ? context?.getProperty(path.slice(bindingPrefix.length))
      : Object.hasOwn(values, path) ? values[path] : undefined) === true
}

function hasParameterForm(action: ODataObjectPageAction, visible: readonly ODataObjectPageActionParameter[]) {
  return !visible.length || action.parameters.every(parameter =>
    (!parameter.hiddenExpression && !visible.includes(parameter)) || (!parameter.collection && formTypes.has(parameter.type)))
}

export function useFioriEntityActions(
  props: Ui5FioriEntityActionOptions & { model?: ODataModel },
  getContext: () => ODataContext | undefined,
  getActions: () => readonly ODataObjectPageAction[],
  onExecuted: (action: ODataObjectPageAction, context: ODataContext, result: unknown) => void,
  onError: (error: unknown) => void,
  hooks: { blocked?: () => boolean, prepareRefresh?: () => FioriActionRefresh | undefined } = {},
) {
  const pending = shallowRef<string>()
  const messages = useUi5ObjectActionParametersMessages()
  const failure = shallowRef<{ error: unknown, executed: boolean }>()
  const clearActionError = () => failure.value = undefined
  const requiredParameterMessage = (label: string, hidden: boolean) =>
    formatUi5Message(hidden ? messages.value.hiddenParameterDefaultMissing : messages.value.enterParameter, label)
  const actionError = computed(() => {
    if (!failure.value)
      return ''
    const { error, executed } = failure.value
    if (error instanceof MissingActionParameterError)
      return requiredParameterMessage(error.label, error.hidden)
    const detail = error instanceof Error ? error.message : String(error)
    return executed ? formatUi5Message(messages.value.refreshFailed, detail) : detail
  })
  const parameterRequest = shallowRef<{
    action: ODataObjectPageAction
    context: ODataContext
    defaults: Record<string, unknown>
    getVisibleParameters: (values: Record<string, unknown>) => readonly ODataObjectPageActionParameter[]
    resolve: (input: FioriActionParameterInput | null) => void
  }>()
  let disposed = false
  const actions = computed(() => getActions().filter(action => !action.hidden && (!action.hiddenPath || getContext()?.getProperty(action.hiddenPath) !== true)))
  function finishParameters(input: FioriActionParameterInput | null) {
    const request = parameterRequest.value
    parameterRequest.value = undefined
    request?.resolve(input)
  }
  watch(() => [getContext(), getContext()?.getPath()] as const, () => {
    clearActionError()
    finishParameters(null)
  })
  onScopeDispose(() => {
    disposed = true
    finishParameters(null)
  })

  function canInvoke(action: ODataObjectPageAction) {
    const context = getContext()
    const model = context?.getModel()
    return context?.isAddressable === true && !context.isTransient() && model instanceof ODataV4Model
      && (!props.model || props.model === model)
      && !hooks.blocked?.()
      && action.available !== false && (!action.availablePath || context.getProperty(action.availablePath) === true)
  }

  const isEnabled = (action: ODataObjectPageAction) => !pending.value && canInvoke(action)
  function canStart(action: ODataObjectPageAction) {
    if (!isEnabled(action))
      return false
    if (props.actionParameters)
      return true
    const context = getContext()
    const defaults = context ? annotationDefaults(action, context) : {}
    return hasParameterForm(action, action.parameters.filter(parameter => !isParameterHidden(parameter, context, defaults)))
  }

  async function invokeAction(key: string, parameters?: Record<string, unknown>) {
    const action = actions.value.find(action => action.key === key)
    const context = getContext()
    const model = context?.getModel()
    if (!action || !context || !(model instanceof ODataV4Model) || !isEnabled(action))
      return
    const path = context.getPath().replace(/\/+$/, '')
    const refresh = hooks.prepareRefresh?.()
    pending.value = key
    clearActionError()
    const isCurrent = () => !disposed && getContext() === context && context.getPath().replace(/\/+$/, '') === path
    let executed = false
    try {
      const annotated = annotationDefaults(action, context)
      const getVisibleParameters = (values: Record<string, unknown>) =>
        action.parameters.filter(parameter => !isParameterHidden(parameter, context, values))
      let values = { ...annotated, ...parameters }
      let visibleParameters: readonly ODataObjectPageActionParameter[] = getVisibleParameters(values)
      if (!parameters && action.parameters.length) {
        const calculated = await model.getBoundActionDefaultValues(action.reference, path, annotated)
        const defaults = { ...calculated, ...annotated }
        if (!isCurrent())
          return
        values = defaults
        visibleParameters = getVisibleParameters(defaults)
        if (props.actionParameters) {
          const input = await props.actionParameters({ action, context, defaults })
          if (input == null)
            return
          values = { ...defaults, ...input }
          visibleParameters = getVisibleParameters(values)
        }
        else if (visibleParameters.length) {
          if (!hasParameterForm(action, visibleParameters))
            return
          const input = await new Promise<FioriActionParameterInput | null>((resolve) => {
            parameterRequest.value = { action, context, defaults, getVisibleParameters, resolve }
          })
          if (!input)
            return
          values = { ...defaults, ...input.values }
          visibleParameters = input.visibleParameters
        }
      }
      if (!isCurrent() || !canInvoke(action))
        return
      const payload: Record<string, unknown> = {}
      for (const parameter of action.parameters) {
        const value = Object.hasOwn(values, parameter.name) ? values[parameter.name] : undefined
        if (isActionParameterMissing(parameter, value)) {
          const hidden = !visibleParameters.includes(parameter)
          throw new MissingActionParameterError(parameter.label, hidden, requiredParameterMessage(parameter.label, hidden))
        }
        if (value !== undefined || !parameter.optional)
          payload[parameter.name] = value ?? null
      }
      const etag = context.getProperty('@odata.etag')
      const result = await model.executeAction<unknown>(`${path}/${action.name}`, payload, {
        groupId: '$direct',
        etag: typeof etag === 'string' ? etag : undefined,
        ...props.actionOptions,
      })
      executed = true
      onExecuted(action, context, result)
      if (!disposed && props.refreshAfterAction !== false) {
        if (refresh)
          await refresh.run()
        else if (isCurrent())
          await context.requestSideEffects([''], '$direct')
      }
    }
    catch (error) {
      if (isCurrent() || (executed && !disposed && refresh?.isCurrent()))
        failure.value = { error, executed }
      onError(error)
    }
    finally {
      pending.value = undefined
    }
  }

  return { actions, pending, isEnabled, canStart, invokeAction, actionError, clearActionError, parameterRequest, finishParameters }
}
