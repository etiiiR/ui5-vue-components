<script setup lang="ts">
import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { Ui5ColumnAggregation, Ui5ColumnAssociation, Ui5ColumnEvent, Ui5ColumnEventDelegate, Ui5ColumnEventHandler, Ui5ColumnHeaderMenu, Ui5ColumnImportance, Ui5ColumnParent, Ui5ColumnProperty, Ui5ColumnPropertyMethods, Ui5ColumnProps, Ui5ColumnPublicApi, Ui5ColumnSortOrder, Ui5ColumnTextAlign } from './ui5Column'
import type { Ui5CustomData, Ui5CustomDataSettings } from './ui5CustomData'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5BindingHandle, Ui5BindingInfo, Ui5BindingInput } from './ui5InputBase'
import { useUi5ModelContext } from '@ui5-vue/core/ui5ModelContext'
import { computed, getCurrentInstance, h, nextTick, onBeforeUnmount, onMounted, ref, shallowReactive, toRaw, useId, useSlots, watch } from 'vue'
import { ui5ColumnMetadata } from './ui5ColumnMetadata'
import { getUi5ColumnMinScreenWidth } from './ui5ColumnResponsive'
import { isUi5CssSize } from './ui5CssSize'
import { Ui5CustomData as Ui5CustomDataClass } from './ui5CustomData'
import { getTooltipAsString, getTooltipText } from './ui5ElementTooltip'
import { getUi5InputBaseMessage } from './ui5InputBaseMessages'
import { withUi5ManagedObjectFallbacks } from './ui5ManagedObjectFallbacks'
import { resolveUi5MenuInstance } from './ui5Menu'
import { getUi5SapMMessage } from './ui5ObjectStatusLocale'
import { resolveUi5TableHeaderMenu } from './ui5Table'

interface ActiveColumnPropertyBinding {
  info: Ui5BindingInfo
  modelName: string
  onChange: () => void
  nativeBinding?: Ui5BindingHandle
  stopModelWatch?: () => void
  stopContextWatch?: () => void
  stopModelValueWatch?: () => void
  stopPropertyWatch?: () => void
  resolvedPath?: string
  applying: boolean
}
interface ActiveColumnObjectBinding {
  info: Ui5BindingInfo
  modelName: string
  parentContext?: Ui5ModelBindingContext | null
  binding?: Ui5BindingHandle
  context?: Ui5ModelBindingContext
  onChange: () => void
  stopModelWatch?: () => void
}
interface ActiveColumnAggregationBinding {
  aggregationName: string
  info: Ui5BindingInfo & { path: string }
  modelName: string
  nativeBinding?: Ui5BindingHandle
  generatedItems: unknown[]
  onChange: () => void
  stopModelWatch?: () => void
  requestVersion: number
}
interface ColumnEventRegistration {
  handler: Ui5ColumnEventHandler
  data?: unknown
  listener?: unknown
  once: boolean
  originalHandler?: Ui5ColumnEventHandler
  originalListener?: unknown
}

const props = withDefaults(defineProps<Ui5ColumnProps>(), {
  id: undefined,
  width: null,
  hAlign: 'Begin',
  vAlign: 'Inherit',
  styleClass: null,
  visible: true,
  minScreenWidth: null,
  demandPopin: false,
  popinHAlign: 'Begin',
  popinDisplay: 'Block',
  mergeDuplicates: false,
  mergeFunctionName: 'getText',
  sortIndicator: 'None',
  importance: 'None',
  autoPopinWidth: 8,
  tooltip: null,
  headerMenu: null,
  fieldHelpDisplay: null,
})
const emit = defineEmits<{
  'update:width': [value: string | null]
  'update:hAlign': [value: Ui5ColumnProps['hAlign']]
  'update:vAlign': [value: Ui5ColumnProps['vAlign']]
  'update:styleClass': [value: string | null]
  'update:visible': [value: boolean]
  'update:minScreenWidth': [value: string | null]
  'update:demandPopin': [value: boolean]
  'update:popinHAlign': [value: Ui5ColumnProps['popinHAlign']]
  'update:popinDisplay': [value: Ui5ColumnProps['popinDisplay']]
  'update:mergeDuplicates': [value: boolean]
  'update:mergeFunctionName': [value: string]
  'update:sortIndicator': [value: Ui5ColumnProps['sortIndicator']]
  'update:importance': [value: Ui5ColumnProps['importance']]
  'update:autoPopinWidth': [value: number]
  'update:tooltip': [value: Ui5ColumnProps['tooltip']]
  'update:layoutData': [value: unknown]
  'update:customData': [value: Ui5CustomData[]]
  'update:dependents': [value: unknown[]]
  'update:dragDropConfig': [value: unknown[]]
  'modelContextChange': [event: Ui5ColumnEvent]
  'update:headerMenu': [value: string | null]
  'update:fieldHelpDisplay': [value: string | null]
  'update:header': [value: unknown]
  'update:footer': [value: unknown]
}>()

const slots = useSlots()
const modelContext = useUi5ModelContext()
const vueInstance = getCurrentInstance()
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-column-${generatedId}`)
const propertyEnumValues: Partial<Record<Ui5ColumnProperty, readonly string[]>> = {
  hAlign: ['Begin', 'Center', 'End', 'Left', 'Right', 'Initial'],
  vAlign: ['Inherit', 'Top', 'Middle', 'Bottom'],
  popinHAlign: ['Begin', 'Center', 'End', 'Left', 'Right', 'Initial'],
  popinDisplay: ['Block', 'Inline', 'WithoutHeader'],
  sortIndicator: ['None', 'Ascending', 'Descending'],
  importance: ['None', 'Low', 'Medium', 'High'],
}
function normalizeColumnProperty(name: Ui5ColumnProperty, value: unknown, validateMinScreenWidthType = false) {
  const type = ui5ColumnMetadata.getProperty(name)?.type ?? 'string'
  const defaultValue = ui5ColumnMetadata.getPropertyDefaults()[name]
  let normalized = value ?? defaultValue
  const fail = (expectedType = type) => {
    throw new Error(`"${String(normalized)}" is of type ${typeof normalized}, expected ${expectedType} for property "${name}" of Element sap.m.Column#${controlId.value}`)
  }

  if (type === 'sap.ui.core.CSSSize' && !isUi5CssSize(normalized as string))
    fail()
  else if (type === 'boolean' && typeof normalized !== 'boolean')
    fail()
  else if (type === 'float' && typeof normalized !== 'number')
    fail()
  else if (propertyEnumValues[name] && (typeof normalized !== 'string' || !propertyEnumValues[name]!.includes(normalized)))
    fail()
  else if (name === 'minScreenWidth' && validateMinScreenWidthType && normalized && typeof normalized !== 'string')
    throw new Error(`expected string for property "minScreenWidth" of Element sap.m.Column#${controlId.value}`)
  else if (type === 'string')
    normalized = normalized == null ? '' : String(normalized)

  if (name === 'minScreenWidth')
    validateMinScreenWidth(normalized as string)
  return normalized
}
const state = shallowReactive<Record<Ui5ColumnProperty, unknown>>({
  width: normalizeColumnProperty('width', props.width),
  hAlign: normalizeColumnProperty('hAlign', props.hAlign),
  vAlign: normalizeColumnProperty('vAlign', props.vAlign),
  styleClass: normalizeColumnProperty('styleClass', props.styleClass),
  visible: normalizeColumnProperty('visible', props.visible),
  minScreenWidth: normalizeColumnProperty('minScreenWidth', props.minScreenWidth, true),
  demandPopin: normalizeColumnProperty('demandPopin', props.demandPopin),
  popinHAlign: normalizeColumnProperty('popinHAlign', props.popinHAlign),
  popinDisplay: normalizeColumnProperty('popinDisplay', props.popinDisplay),
  mergeDuplicates: normalizeColumnProperty('mergeDuplicates', props.mergeDuplicates),
  mergeFunctionName: normalizeColumnProperty('mergeFunctionName', props.mergeFunctionName),
  sortIndicator: normalizeColumnProperty('sortIndicator', props.sortIndicator),
  importance: normalizeColumnProperty('importance', props.importance),
  autoPopinWidth: normalizeColumnProperty('autoPopinWidth', props.autoPopinWidth),
})
const aggregations = shallowReactive<Record<Ui5ColumnAggregation, unknown>>({ header: props.header, footer: props.footer, _action: null, tooltip: props.tooltip, layoutData: null, customData: [], dependents: [], dragDropConfig: [] })
const propertyBindings = new Map<string, ActiveColumnPropertyBinding>()
const objectBindings = new Map<string, ActiveColumnObjectBinding>()
const aggregationBindings = new Map<string, ActiveColumnAggregationBinding>()
const managedEventListeners = new Map<string, ColumnEventRegistration[]>()
const eventDelegates: Array<{ delegate: Ui5ColumnEventDelegate, listener: unknown }> = []
const childParentAssignments = new WeakMap<object, { parent: unknown, aggregationName?: string }>()
let headerMenu = typeof props.headerMenu === 'string' ? props.headerMenu : props.headerMenu?.getId() ?? null
let headerMenuInstance = typeof props.headerMenu === 'object' ? props.headerMenu : null
let headerMenuWasResolvedById = false
let fieldHelpDisplay = typeof props.fieldHelpDisplay === 'string' ? props.fieldHelpDisplay : props.fieldHelpDisplay?.getId() ?? null
let parent: Ui5ColumnParent = null
let parentAggregationName: string | undefined
let index = -1
let order: number | undefined
let initialOrder: number | undefined
let cloneSequence = 0
let forcedColumn = false
let lastValue: unknown = Number.NaN
let touchStartMarked = false
let spacePressed = false
const matchesMedia = ref(true)
const destroyed = ref(false)
let mediaQuery: MediaQueryList | undefined
function setHeaderContext(header: unknown, value: boolean) {
  if (header && typeof header === 'object' && 'setIsInColumnHeaderContext' in header && typeof header.setIsInColumnHeaderContext === 'function')
    header.setIsInColumnHeaderContext(value)
}
watch(() => ({ ...props }), (next) => {
  const nextState = Object.fromEntries(Object.keys(state).map(key => [
    key,
    normalizeColumnProperty(key as Ui5ColumnProperty, next[key as Ui5ColumnProperty], key === 'minScreenWidth'),
  ]))
  Object.assign(state, nextState)
  for (const name of ['header', 'footer', 'tooltip'] as const) {
    const value = next[name]
    if (aggregations[name] !== value)
      replaceSingleAggregation(name, value, false)
  }
  const nextHeaderMenu = typeof next.headerMenu === 'string' ? next.headerMenu : next.headerMenu?.getId() ?? null
  if (headerMenu !== nextHeaderMenu)
    headerMenuWasResolvedById = false
  headerMenu = nextHeaderMenu
  headerMenuInstance = typeof next.headerMenu === 'object' ? next.headerMenu : null
  fieldHelpDisplay = typeof next.fieldHelpDisplay === 'string' ? next.fieldHelpDisplay : next.fieldHelpDisplay?.getId() ?? null
})
onMounted(() => {
  setHeaderContext(aggregations.header, true)
  updateMediaQuery()
})
let api!: Ui5ColumnPublicApi
function destroy() {
  if (destroyed.value)
    return
  mediaQuery?.removeEventListener('change', onMediaChange)
  for (const binding of propertyBindings.values())
    disposePropertyBinding(binding)
  propertyBindings.clear()
  for (const binding of objectBindings.values())
    disposeObjectBinding(binding)
  objectBindings.clear()
  for (const binding of aggregationBindings.values())
    disposeAggregationBinding(binding, true)
  aggregationBindings.clear()
  managedEventListeners.clear()
  eventDelegates.length = 0
  for (const name of ['header', 'footer', '_action', 'tooltip', 'layoutData', 'customData', 'dependents', 'dragDropConfig'] as Ui5ColumnAggregation[])
    destroyAggregation(name)
  parent = null
  parentAggregationName = undefined
  destroyed.value = true
}
function invalidate(_origin?: unknown) {
  const currentParent = parent as { bOutput?: boolean, invalidate?: (origin?: unknown) => unknown } | null
  if (currentParent?.bOutput)
    currentParent.invalidate?.(getControlIdentity())
}
onBeforeUnmount(() => {
  destroy()
})
function getControlIdentity() {
  return vueInstance?.exposeProxy ?? vueInstance?.proxy ?? api
}
function isSelfControl(control: unknown) {
  if (control === api || control === getControlIdentity())
    return true
  const getId = (control as { getId?: () => string } | null)?.getId
  return typeof getId === 'function' && getId.call(control) === controlId.value
}
function setProperty(name: Ui5ColumnProperty, value: unknown) {
  const normalized = normalizeColumnProperty(name, value)
  if (Object.is(state[name], normalized))
    return api
  if (name === 'minScreenWidth')
    validateMinScreenWidth(normalized as string)
  state[name] = normalized
  emit(`update:${name}` as never, normalized as never)
  return api
}
function setSortIndicator(value: Ui5ColumnSortOrder | null) {
  setProperty('sortIndicator', value ?? 'None')
  api.getDomRef()?.setAttribute('aria-sort', (state.sortIndicator as Ui5ColumnSortOrder).toLowerCase())
  void nextTick(() => {
    if (destroyed.value)
      return
    api.getDomRef()?.setAttribute('aria-sort', (state.sortIndicator as Ui5ColumnSortOrder).toLowerCase())
  })
  return api
}
function normalizeBindingInfo(input: Ui5BindingInput): Ui5BindingInfo {
  const info: Ui5BindingInfo = typeof input === 'string' ? { path: input } : { ...input }
  if (info.path) {
    const separator = info.path.indexOf('>')
    if (separator >= 0) {
      if (info.model === undefined)
        info.model = info.path.slice(0, separator)
      info.path = info.path.slice(separator + 1)
    }
  }
  if (!info.path && !Object.hasOwn(info, 'value'))
    throw new TypeError('A property binding requires a path or a static value.')
  return info
}
function readModelPath(model: Ui5ModelInstance | undefined, path: string) {
  if (!model)
    return undefined
  const dataModel = model as Ui5ModelInstance & { getProperty?: (path: string) => unknown, getObject?: (path?: string) => unknown }
  if (dataModel.getProperty)
    return dataModel.getProperty(path)
  if (dataModel.getObject)
    return dataModel.getObject(path)
  return path.split('/').filter(Boolean).reduce<unknown>((value, key) => value && typeof value === 'object' ? (value as Record<string, unknown>)[key] : undefined, model)
}
function disposePropertyBinding(binding: ActiveColumnPropertyBinding) {
  binding.stopModelWatch?.()
  binding.stopContextWatch?.()
  binding.stopModelValueWatch?.()
  binding.stopPropertyWatch?.()
  binding.nativeBinding?.detachChange?.(binding.onChange)
  binding.nativeBinding?.destroy?.()
}
function bindProperty(propertyName: string, bindingInput: Ui5BindingInput) {
  if (!Object.hasOwn(state, propertyName))
    throw new Error(`Property "${propertyName}" does not exist or cannot be bound on sap.m.Column.`)
  const info = normalizeBindingInfo(bindingInput)
  unbindProperty(propertyName, true)
  const modelName = info.model ?? ''
  const active: ActiveColumnPropertyBinding = { info, modelName, applying: false, onChange: () => {} }
  const apply = (value: unknown) => {
    const formatted = info.formatter ? info.formatter.call(api, value) : value
    const set = (next: unknown) => {
      if (propertyBindings.get(propertyName) !== active)
        return
      active.applying = true
      try {
        setProperty(propertyName as Ui5ColumnProperty, next)
      }
      finally {
        active.applying = false
      }
    }
    if (formatted && typeof formatted === 'object' && 'then' in formatted && typeof (formatted as PromiseLike<unknown>).then === 'function')
      void Promise.resolve(formatted).then(set, () => undefined)
    else
      set(formatted)
  }
  active.onChange = () => {
    const raw = active.nativeBinding?.getExternalValue?.() ?? active.nativeBinding?.getValue?.()
      ?? (active.resolvedPath ? readModelPath(modelContext.getModel(modelName), active.resolvedPath) : info.value)
    apply(raw)
  }
  const bindToModel = (model: Ui5ModelInstance | undefined) => {
    active.nativeBinding?.detachChange?.(active.onChange)
    active.nativeBinding?.destroy?.()
    active.nativeBinding = undefined
    active.stopModelValueWatch?.()
    active.stopModelValueWatch = undefined
    active.resolvedPath = undefined
    if (!model || !info.path)
      return active.onChange()
    const contextPath = modelContext.getBindingContext(modelName)?.getPath()
    active.resolvedPath = info.path.startsWith('/') ? info.path : `${contextPath?.replace(/\/$/, '') ?? ''}/${info.path}`
    const bindable = model as Ui5ModelInstance & { bindProperty?: (path: string, context?: Ui5ModelBindingContext | null | undefined, parameters?: Record<string, unknown>) => Ui5BindingHandle }
    const parameters = { ...info.parameters, ...(info.mode ? { mode: info.mode } : {}), ...(info.type ? { type: info.type } : {}), ...(info.internalType ? { internalType: info.internalType } : {}) }
    active.nativeBinding = bindable.bindProperty?.(info.path, modelContext.getBindingContext(modelName), Object.keys(parameters).length ? parameters : undefined)
    active.nativeBinding?.attachChange?.(active.onChange)
    if ((info.mode ?? (info.formatter ? 'OneWay' : active.nativeBinding?.getBindingMode?.() ?? 'TwoWay')) !== 'OneTime') {
      active.stopModelValueWatch = watch(
        () => active.nativeBinding?.getValue?.() ?? readModelPath(model, active.resolvedPath!),
        active.onChange,
        { immediate: true, flush: 'sync' },
      )
    }
    else {
      active.onChange()
    }
  }
  propertyBindings.set(propertyName, active)
  if (info.path) {
    active.stopModelWatch = watch(() => modelContext.getModel(modelName), bindToModel, { immediate: true, flush: 'sync' })
    if (info.mode !== 'OneTime')
      active.stopContextWatch = watch(() => modelContext.getBindingContext(modelName), () => bindToModel(modelContext.getModel(modelName)), { flush: 'sync' })
  }
  else {
    active.onChange()
  }
  active.stopPropertyWatch = watch(() => state[propertyName as Ui5ColumnProperty], (value) => {
    const mode = info.mode ?? (info.formatter ? 'OneWay' : active.nativeBinding?.getBindingMode?.() ?? 'TwoWay')
    if (active.applying || mode !== 'TwoWay' || info.formatter || !active.resolvedPath)
      return
    if (active.nativeBinding?.setExternalValue) {
      void Promise.resolve(active.nativeBinding.setExternalValue(value)).catch(() => undefined)
    }
    else if (active.nativeBinding?.setValue) {
      void Promise.resolve(active.nativeBinding.setValue(value)).catch(() => undefined)
    }
    else {
      const writable = modelContext.getModel(modelName) as (Ui5ModelInstance & { setProperty?: (path: string, value: unknown) => unknown }) | undefined
      writable?.setProperty?.(active.resolvedPath, value)
    }
  }, { deep: true, flush: 'sync' })
  return api
}
function unbindProperty(propertyName: string, suppressReset = false) {
  const active = propertyBindings.get(propertyName)
  if (!active)
    return api
  disposePropertyBinding(active)
  propertyBindings.delete(propertyName)
  if (!suppressReset && Object.hasOwn(state, propertyName))
    setProperty(propertyName as Ui5ColumnProperty, ui5ColumnMetadata.getPropertyDefaults()[propertyName as Ui5ColumnProperty])
  return api
}
function disposeAggregationBinding(binding: ActiveColumnAggregationBinding, destroyItems: boolean) {
  binding.requestVersion++
  binding.stopModelWatch?.()
  binding.nativeBinding?.detachChange?.(binding.onChange)
  binding.nativeBinding?.destroy?.()
  binding.nativeBinding = undefined
  if (destroyItems) {
    setAggregationItems(binding.aggregationName as Ui5ColumnAggregation, [])
    for (const item of binding.generatedItems) {
      const destroy = (item as { destroy?: () => unknown } | null)?.destroy
      if (typeof destroy === 'function')
        destroy.call(item)
    }
  }
  binding.generatedItems = []
}
function resolveTemplateValue(value: unknown, context: Ui5ModelBindingContext) {
  if (!value || typeof value !== 'object' || !('path' in value) || typeof value.path !== 'string')
    return value
  const path = value.path.includes('>') ? value.path.slice(value.path.indexOf('>') + 1) : value.path
  return context.getProperty?.(path) ?? context.getObject?.(path)
}
function createAggregationItem(binding: ActiveColumnAggregationBinding, context: Ui5ModelBindingContext, index: number) {
  const aggregationName = binding.aggregationName
  const id = `${controlId.value}-${aggregationName}-${index}`
  const factory = binding.info.factory
    ?? (typeof binding.info.template === 'function' ? binding.info.template as NonNullable<Ui5BindingInfo['factory']> : undefined)
  if (factory) {
    const value = factory(id, context)
    if (!value || typeof value !== 'object')
      throw new TypeError(`Factory for aggregation "${aggregationName}" must return an object.`)
    return aggregationName === 'customData' ? normalizeCustomData(value as Ui5CustomData | Ui5CustomDataSettings) : value
  }
  const template = binding.info.template
  if (aggregationName === 'customData') {
    if (template instanceof Ui5CustomDataClass)
      return new Ui5CustomDataClass({ id, key: template.getKey(), value: template.getValue(), writeToDom: template.getWriteToDom() })
    if (template && typeof template === 'object') {
      const settings = template as Ui5CustomDataSettings
      return new Ui5CustomDataClass({
        id,
        key: resolveTemplateValue(settings.key, context) as string | null | undefined,
        value: resolveTemplateValue(settings.value, context),
        writeToDom: settings.writeToDom,
      })
    }
  }
  if (template && typeof template === 'object')
    return cloneManagedChild(template, `${aggregationName}-${index}`)
  throw new Error(`Missing template or factory function for aggregation ${aggregationName} of ${api} !`)
}
function updateBoundAggregation(binding: ActiveColumnAggregationBinding, contexts: Ui5ModelBindingContext[]) {
  const name = binding.aggregationName
  if (aggregationBindings.get(name) !== binding)
    return
  const items = contexts.map((context, index) => createAggregationItem(binding, context, index))
  const previous = binding.generatedItems
  binding.generatedItems = items
  setAggregationItems(name as Ui5ColumnAggregation, items)
  for (const item of previous) {
    if (items.includes(item))
      continue
    const destroy = (item as { destroy?: () => unknown } | null)?.destroy
    if (typeof destroy === 'function')
      destroy.call(item)
  }
}
function bindAggregation(aggregationName: string, bindingInput: Ui5BindingInput, template?: unknown) {
  const metadata = ui5ColumnMetadata.getAggregation(aggregationName)
  if (!metadata)
    throw new Error(`Aggregation "${aggregationName}" does not exist in ${api}.`)
  if (!metadata.multiple)
    throw new Error(`Binding of single aggregation "${aggregationName}" of ${api} is not supported!`)
  if (!['customData', 'dependents', 'dragDropConfig'].includes(aggregationName))
    throw new Error(`Binding aggregation "${aggregationName}" is not supported by sap.m.Column.`)
  const info = normalizeBindingInfo(bindingInput)
  if (template !== undefined && info.template === undefined) {
    if (typeof template === 'function')
      info.factory = template as NonNullable<Ui5BindingInfo['factory']>
    else
      info.template = template
  }
  if (!info.path)
    throw new TypeError(`An aggregation binding for "${aggregationName}" requires a path.`)
  if (!info.factory && !info.template)
    throw new Error(`Missing template or factory function for aggregation ${aggregationName} of ${api} !`)
  unbindAggregation(aggregationName)
  const modelName = info.model ?? ''
  const active: ActiveColumnAggregationBinding = {
    info: info as Ui5BindingInfo & { path: string },
    modelName,
    aggregationName,
    generatedItems: [],
    requestVersion: 0,
    onChange: () => {},
  }
  const bindToModel = (model: Ui5ModelInstance | undefined) => {
    active.nativeBinding?.detachChange?.(active.onChange)
    active.nativeBinding?.destroy?.()
    active.nativeBinding = undefined
    active.requestVersion++
    if (!model)
      return
    const listModel = model as Ui5ModelInstance & {
      version?: string
      bindList?: (...args: unknown[]) => Ui5BindingHandle
    }
    if (typeof listModel.bindList !== 'function')
      throw new TypeError(`Model for aggregation "${aggregationName}" does not support list binding.`)
    const parentContext = modelContext.getBindingContext(modelName)
    const path = info.path!.startsWith('/') || !parentContext?.getPath()
      ? info.path!
      : `${parentContext.getPath().replace(/\/$/, '')}/${info.path!.replace(/^\/+/, '')}`
    active.nativeBinding = listModel.bindList(path, parentContext, info.sorters ?? info.sorter, info.filters, info.parameters)
    active.nativeBinding?.attachChange?.(active.onChange)
    active.onChange()
  }
  active.onChange = () => {
    const binding = active.nativeBinding
    if (!binding)
      return
    const version = ++active.requestVersion
    const length = binding.getLength?.() ?? 0
    if (binding.requestContexts) {
      void binding.requestContexts(0, Math.max(1, length || 100)).then((contexts) => {
        if (version === active.requestVersion && binding === active.nativeBinding)
          updateBoundAggregation(active, contexts)
      }).catch(() => {
        if (version === active.requestVersion && binding === active.nativeBinding)
          updateBoundAggregation(active, binding.getCurrentContexts?.() ?? [])
      })
      return
    }
    updateBoundAggregation(active, binding.getContexts?.(0, length || 100) ?? binding.getCurrentContexts?.() ?? [])
  }
  aggregationBindings.set(aggregationName, active)
  active.stopModelWatch = watch(
    () => [modelContext.getModel(modelName), modelContext.getBindingContext(modelName)] as const,
    ([model]) => bindToModel(model),
    { immediate: true, flush: 'sync' },
  )
  return api
}
function unbindAggregation(aggregationName: string, suppressReset = false) {
  if (!ui5ColumnMetadata.getAggregation(aggregationName))
    throw new Error(`Aggregation "${aggregationName}" does not exist in ${api}.`)
  const active = aggregationBindings.get(aggregationName)
  if (!active)
    return api
  disposeAggregationBinding(active, !suppressReset)
  aggregationBindings.delete(aggregationName)
  return api
}
function getBinding(propertyName: string): Ui5BindingHandle | undefined {
  const active = propertyBindings.get(propertyName)
  if (!active)
    return aggregationBindings.get(propertyName)?.nativeBinding
  return active.nativeBinding ?? {
    getValue: () => state[propertyName as Ui5ColumnProperty],
    setValue: value => setProperty(propertyName as Ui5ColumnProperty, value),
    getPath: () => active.info.path ?? '',
  }
}
function getBindingInfo(propertyName: string): Ui5BindingInfo | undefined {
  const active = propertyBindings.get(propertyName)
  if (active)
    return { ...active.info, binding: getBinding(propertyName) }
  const aggregation = aggregationBindings.get(propertyName)
  return aggregation ? { ...aggregation.info, binding: aggregation.nativeBinding } : undefined
}
function isBound(propertyName?: string) {
  return propertyName !== undefined && (propertyBindings.has(propertyName) || aggregationBindings.has(propertyName))
}
function disposeObjectBinding(binding: ActiveColumnObjectBinding) {
  binding.stopModelWatch?.()
  binding.binding?.detachChange?.(binding.onChange)
  binding.binding?.destroy?.()
  binding.binding = undefined
  binding.context = undefined
}
function bindObject(bindingInput: Ui5BindingInput) {
  const info = normalizeBindingInfo(bindingInput)
  if (!info.path)
    throw new TypeError('An object binding requires a path.')
  const modelName = info.model ?? ''
  const previous = objectBindings.get(modelName)
  const parentContext = previous?.parentContext ?? modelContext.getBindingContext(modelName)
  if (previous)
    disposeObjectBinding(previous)
  const active: ActiveColumnObjectBinding = { info, modelName, parentContext, onChange: () => {} }
  active.onChange = () => {
    if (objectBindings.get(modelName) === active && active.context)
      setManagedBindingContext(active.context, modelName)
  }
  const bindToModel = (model: Ui5ModelInstance | undefined) => {
    active.binding?.detachChange?.(active.onChange)
    active.binding?.destroy?.()
    active.binding = undefined
    active.context = undefined
    if (!model) {
      setManagedBindingContext(parentContext, modelName)
      return
    }
    const nativeModel = model as Ui5ModelInstance & {
      bindContext?: (path: string, context?: unknown, parameters?: Record<string, unknown>) => Ui5BindingHandle
      bindObject?: (path: string, context?: unknown, parameters?: Record<string, unknown>) => Ui5BindingHandle
      getProperty?: (path: string) => unknown
      getObject?: (path?: string) => unknown
    }
    const nativeParent = (parentContext as Ui5ModelBindingContext & Ui5BindingHandle | undefined)?.getBoundContext?.() ?? parentContext
    const nativeBinding = nativeModel.bindContext?.(info.path!, nativeParent, info.parameters)
      ?? nativeModel.bindObject?.(info.path!, nativeParent, info.parameters)
    const resolvedPath = info.path!.startsWith('/')
      ? info.path!
      : `${parentContext?.getPath().replace(/\/$/, '') ?? ''}/${info.path!.replace(/^\//, '')}`
    const getNativeContext = () => nativeBinding?.getBoundContext?.() as (Ui5ModelBindingContext & Ui5BindingHandle) | undefined
    const context: Ui5ModelBindingContext = {
      getPath: () => getNativeContext()?.getPath?.() ?? resolvedPath,
      getObject: (relativePath = '') => {
        const nativeContext = getNativeContext()
        if (nativeContext?.getObject)
          return nativeContext.getObject(relativePath)
        if (nativeBinding?.getObject)
          return nativeBinding.getObject(relativePath)
        const path = relativePath ? `${resolvedPath.replace(/\/$/, '')}/${relativePath.replace(/^\//, '')}` : resolvedPath
        return nativeModel.getProperty?.(path) ?? nativeModel.getObject?.(path)
      },
      getProperty: (relativePath: string) => {
        const nativeContext = getNativeContext()
        return nativeContext?.getProperty?.(relativePath) ?? context.getObject?.(relativePath)
      },
    }
    active.context = context
    active.binding = nativeBinding ?? {
      getPath: () => resolvedPath,
      getBoundContext: () => context,
      getObject: relativePath => context.getObject?.(relativePath),
      getValue: () => context.getObject?.(),
      destroy: () => undefined,
    }
    active.binding.attachChange?.(active.onChange)
    active.onChange()
  }
  objectBindings.set(modelName, active)
  active.stopModelWatch = watch(() => modelContext.getModel(modelName), bindToModel, { immediate: true, flush: 'sync' })
  return api
}
function unbindObject(modelName?: string) {
  const key = modelName ?? ''
  const active = objectBindings.get(key)
  if (active)
    disposeObjectBinding(active)
  objectBindings.delete(key)
  setManagedBindingContext(undefined, key)
  return api
}
function getObjectBinding(modelName?: string) {
  return objectBindings.get(modelName ?? '')?.binding
}
function setBindingContext(context: Ui5ModelBindingContext | null | undefined, modelName?: string) {
  const key = modelName ?? ''
  const active = objectBindings.get(key)
  if (active) {
    disposeObjectBinding(active)
    objectBindings.delete(key)
  }
  setManagedBindingContext(context, key)
  return api
}
function setManagedBindingContext(context: Ui5ModelBindingContext | null | undefined, modelName?: string) {
  const previous = modelContext.getBindingContext(modelName)
  modelContext.setBindingContext(context, modelName)
  const current = modelContext.getBindingContext(modelName)
  const changed = context && typeof (context as Ui5ModelBindingContext & { hasChanged?: unknown }).hasChanged === 'function'
    && (context as Ui5ModelBindingContext & { hasChanged: () => boolean }).hasChanged()
  if (previous !== current || changed)
    fireEvent('modelContextChange')
}
function validateMinScreenWidth(value: string) {
  if (!value)
    return
  if (typeof value !== 'string')
    throw new Error(`expected string for property "minScreenWidth" of ${api}`)
  if (/^(?:phone|tablet|desktop|xxsmall|xsmall|small|medium|large|xlarge|xxlarge)$/i.test(value))
    return
  if (!/^\d+(?:\.\d+)?(?:px|em|rem)$/i.test(value))
    throw new Error(`invalid CSS size("px", "em", "rem" required) or sap.m.ScreenSize enumeration for property "minScreenWidth" of ${api}`)
}
function minScreenWidthPixels() {
  if (forcedColumn)
    return 0
  return getUi5ColumnMinScreenWidth(String(state.minScreenWidth ?? ''))
}
function calculatedMinScreenWidth() {
  return Number.parseInt(String(minScreenWidthPixels()), 10) || 0
}
function updateMediaQuery() {
  mediaQuery?.removeEventListener('change', onMediaChange)
  mediaQuery = undefined
  matchesMedia.value = true
  const width = minScreenWidthPixels()
  if (!width || typeof window === 'undefined' || typeof window.matchMedia !== 'function')
    return
  mediaQuery = window.matchMedia(`(min-width: ${width}px)`)
  matchesMedia.value = mediaQuery.matches
  mediaQuery.addEventListener('change', onMediaChange)
}
watch(() => state.minScreenWidth, updateMediaQuery)
function getAggregation(name: Ui5ColumnAggregation) {
  return aggregations[name] ?? slots[name]?.() ?? null
}
function replaceSingleAggregation(name: 'header' | 'footer' | 'tooltip' | '_action' | 'layoutData', value: unknown, emitUpdate = true) {
  if (aggregations[name] === value)
    return
  if (name === 'header')
    setHeaderContext(aggregations.header, false)
  setChildParent(aggregations[name], null, name)
  aggregations[name] = value
  setChildParent(value, api, name)
  if (name === 'header')
    setHeaderContext(value, true)
  if (emitUpdate && name !== '_action')
    emit(`update:${name}` as never, value as never)
}
function setAggregation(name: Ui5ColumnAggregation, value: unknown) {
  if (aggregations[name] === value)
    return api
  if (name === 'customData') {
    setCustomDataItems((value ?? []) as Array<Ui5CustomData | Ui5CustomDataSettings>)
    return api
  }
  if (name === 'dependents') {
    setDependentItems((value ?? []) as unknown[])
    return api
  }
  if (name === 'dragDropConfig') {
    setDragDropConfigItems((value ?? []) as unknown[])
    return api
  }
  if (['header', 'footer', '_action', 'tooltip', 'layoutData'].includes(name)) {
    replaceSingleAggregation(name as 'header' | 'footer' | 'tooltip' | '_action' | 'layoutData', value)
    return api
  }
  aggregations[name] = value
  if (name !== '_action')
    emit(`update:${name}` as never, value as never)
  return api
}
function destroyAggregation(name: Ui5ColumnAggregation) {
  if (name === 'customData')
    return destroyCustomData()
  if (name === 'dependents')
    return destroyDependents()
  if (name === 'dragDropConfig') {
    return destroyDragDropConfig()
  }
  const value = getAggregation(name) as { destroy?: () => unknown } | null
  if (typeof value?.destroy === 'function')
    value.destroy()
  return setAggregation(name, null)
}
function setTooltip(value: Ui5ColumnProps['tooltip']) {
  setAggregation('tooltip', value)
  return api
}
function getHeaderMenuInstance() {
  if (!headerMenu)
    return null
  const registeredMenu = resolveUi5MenuInstance(headerMenu) ?? resolveUi5TableHeaderMenu(headerMenu)
  if (registeredMenu && registeredMenu !== headerMenu) {
    headerMenuWasResolvedById = true
    return registeredMenu
  }
  const matchesId = (value: unknown) => {
    const control = value as { getId?: () => string } | null
    return typeof control?.getId === 'function' && control.getId() === headerMenu
  }
  const table = parent?.isA?.('sap.m.Table') ? parent : null
  const nestedMatch = table?.findElements?.(true, matchesId).find(matchesId)
  if (nestedMatch) {
    headerMenuWasResolvedById = true
    return nestedMatch
  }
  const dependentMatch = table?.getDependents?.().find(matchesId) ?? null
  if (dependentMatch) {
    headerMenuWasResolvedById = true
    return dependentMatch
  }
  if (headerMenuWasResolvedById)
    return null
  return headerMenuInstance
}
function getAssociation(name: Ui5ColumnAssociation, defaultForCreation?: null) {
  if (!ui5ColumnMetadata.getManagedAssociation(name))
    throw new Error(`Association "${name}" does not exist in ${api}.`)
  const value = name === 'headerMenu' ? headerMenu : fieldHelpDisplay
  if (value)
    return value
  if (defaultForCreation !== undefined && defaultForCreation !== null)
    throw new TypeError(`Default for single association "${name}" must be null or undefined.`)
  const defaultValue = defaultForCreation ?? null
  if (name === 'headerMenu')
    headerMenu = defaultValue
  else
    fieldHelpDisplay = defaultValue
  return defaultValue
}
function setFieldHelpDisplay(value: string | { getId: () => string } | null) {
  const nextValue = typeof value === 'string' ? value : value?.getId() ?? null
  if (fieldHelpDisplay === nextValue)
    return api
  fieldHelpDisplay = nextValue
  emit('update:fieldHelpDisplay', fieldHelpDisplay)
  return api
}
function setAssociation(name: Ui5ColumnAssociation, value: string | { getId: () => string, openBy?: (anchor: unknown) => void } | null, _suppressInvalidate?: boolean) {
  if (!ui5ColumnMetadata.getManagedAssociation(name))
    throw new Error(`Association "${name}" does not exist in ${api}.`)
  return name === 'headerMenu' ? setHeaderMenu(value as string | Ui5ColumnHeaderMenu | null) : setFieldHelpDisplay(value)
}
function getFocusDomRef() {
  return api.getDomRef()
}
function focus(focusInfo: { preventScroll?: boolean, targetInfo?: unknown } = {}) {
  getFocusDomRef()?.focus({ preventScroll: focusInfo.preventScroll })
}
function isFocusable() {
  const element = getFocusDomRef()
  if (!element || typeof window === 'undefined')
    return false

  let intersectionX: [number, number] | undefined
  let intersectionY: [number, number] | undefined
  let current: Element = element
  while (!intersectionX || !intersectionY) {
    const rect = current.getBoundingClientRect()
    intersectionX ??= intersect([0, window.innerWidth], [rect.left, rect.right])
    intersectionY ??= intersect([0, window.innerHeight], [rect.top, rect.bottom])

    if (current.assignedSlot)
      current = current.assignedSlot
    if (current.parentElement) {
      current = current.parentElement
    }
    else if (current.parentNode instanceof DocumentFragment && 'host' in current.parentNode) {
      current = (current.parentNode as ShadowRoot).host
    }
    else {
      break
    }
  }

  if (intersectionX && intersectionY && typeof document.elementsFromPoint === 'function') {
    const elements = document.elementsFromPoint(
      Math.floor((intersectionX[0] + intersectionX[1]) / 2),
      Math.floor((intersectionY[0] + intersectionY[1]) / 2),
    )
    const focusIndex = elements.findIndex(candidate => candidate.contains(element))
    const blockIndex = elements.findIndex(candidate => candidate.classList.contains('sapUiBLy') || candidate.classList.contains('sapUiBlockLayer'))
    if (blockIndex !== -1 && focusIndex >= blockIndex)
      return false
  }

  const tabIndex = element.getAttribute('tabindex')
  const hasTabIndex = tabIndex !== null && !Number.isNaN(Number(tabIndex))
  const tagName = element.tagName.toLowerCase()
  if (/^(?:input|select|textarea|button|object)$/.test(tagName)) {
    if ('disabled' in element && (element as HTMLButtonElement).disabled)
      return false
  }
  else if (tagName === 'a' || tagName === 'area') {
    if (!element.hasAttribute('href') && !hasTabIndex)
      return false
  }
  else if (!hasTabIndex) {
    return false
  }

  let ancestor: Element | null = element
  while (ancestor) {
    const style = window.getComputedStyle(ancestor)
    if (style.display === 'none' || style.visibility === 'hidden')
      return false
    ancestor = ancestor.parentElement
  }

  const rect = element.getBoundingClientRect()
  return rect.width > 0 && rect.height > 0
}

function intersect(first: [number, number], second: [number, number]): [number, number] | undefined {
  const start = Math.max(first[0], second[0])
  const end = Math.min(first[1], second[1])
  return end > start ? [start, end] : undefined
}
function getOriginInfo(_propertyName: string) {
  return null
}
function getAccessibilityDescription(lessDetails = false): string {
  let description = accessibilityText(getAggregation('header'), lessDetails)
  if (lessDetails)
    return description
  const action = getColumnAIAction() as { getEnabled?: () => boolean, getActionTooltip?: () => string } | undefined
  if (action?.getEnabled?.()) {
    const tooltip = action.getActionTooltip?.()
    if (tooltip)
      description += `${description ? ' ' : ''}${tooltip}`
  }
  return description
}
function getColumnAIAction() {
  const table = parent?.isA?.('sap.m.Table') ? parent : null
  const matches = (element: unknown) => {
    const isA = (element as { isA?: (name: string) => boolean } | null)?.isA
    return typeof isA === 'function' && isA.call(element, 'sap.m.plugins.ColumnAIAction')
  }
  return table?.getDependents?.().find(matches)
    ?? table?.findElements?.(false, matches)[0]
}
function accessibilityText(control: unknown, lessDetails: boolean): string {
  if (!control || typeof control !== 'object')
    return ''
  const header = control as {
    getVisible?: () => boolean
    getAccessibilityInfo?: () => { type?: string, description?: string | null, required?: boolean, enabled?: boolean, editable?: boolean, children?: unknown[] }
    getTooltip_AsString?: () => string | undefined
    getDomRef?: () => HTMLElement | null
  }
  if (typeof header.getVisible !== 'function' || !header.getVisible())
    return ''
  const info = header.getAccessibilityInfo?.() ?? { description: getDefaultAccessibilityDescription(header.getDomRef?.()) }
  const parts: string[] = []
  if (info.type)
    parts.push(info.type)
  if (info.description)
    parts.push(info.description)
  if (!lessDetails) {
    if (info.required === true)
      parts.push(getUi5InputBaseMessage('ELEMENT_REQUIRED'))
    if (info.enabled === false)
      parts.push(getUi5SapMMessage(accessibilityLanguage(), 'CONTROL_DISABLED'))
    if (info.editable === false)
      parts.push(getUi5SapMMessage(accessibilityLanguage(), 'CONTROL_READONLY'))
    const tooltip = !info.type ? header.getTooltip_AsString?.() : undefined
    if (tooltip && !parts.join(' ').includes(tooltip))
      parts.push(tooltip)
  }
  for (const child of info.children ?? []) {
    const text = accessibilityText(child, lessDetails)
    if (text)
      parts.push(text)
  }
  return parts.join(' ').trim()
}
function getDefaultAccessibilityDescription(domRef: HTMLElement | null | undefined): string {
  if (!domRef)
    return ''
  const walker = document.createTreeWalker(domRef, NodeFilter.SHOW_TEXT + NodeFilter.SHOW_ELEMENT)
  const text: string[] = []
  while (walker.nextNode()) {
    if (walker.currentNode.nodeType !== Node.TEXT_NODE)
      continue
    const value = (walker.currentNode.nodeValue ?? '').trim()
    if (value)
      text.push(value)
  }
  return text.join(' ')
}
function accessibilityLanguage() {
  return (typeof document !== 'undefined' ? document.documentElement.lang : '')
    || (typeof navigator !== 'undefined' ? navigator.language : 'en')
}
function setHeaderMenu(value: string | Ui5ColumnHeaderMenu | null) {
  const nextValue = typeof value === 'string' ? value : value?.getId() ?? null
  if (headerMenu === nextValue)
    return api
  headerMenuWasResolvedById = false
  headerMenu = nextValue
  headerMenuInstance = typeof value === 'object' ? value : null
  emit('update:headerMenu', headerMenu)
  return api
}
function setChildParent(child: unknown, value: unknown, aggregationName?: string) {
  if (!child || (typeof child !== 'object' && typeof child !== 'function'))
    return
  const key = toRaw(child as object)
  const control = child as { getParent?: () => unknown, setParent?: (parent: unknown, aggregationName?: string) => unknown }
  const setter = control.setParent
  if (typeof setter !== 'function')
    return
  const previous = childParentAssignments.get(key)
  const currentParent = typeof control.getParent === 'function' ? control.getParent() : previous?.parent
  if (toRaw((currentParent ?? null) as object) === toRaw((value ?? null) as object)
    && previous?.aggregationName === aggregationName) {
    return
  }
  setter.call(child, value, aggregationName)
  if (value)
    childParentAssignments.set(key, { parent: value, aggregationName })
  else
    childParentAssignments.delete(key)
}
function normalizeCustomData(value: Ui5CustomData | Ui5CustomDataSettings) {
  const raw = toRaw(value)
  return raw instanceof Ui5CustomDataClass ? raw : new Ui5CustomDataClass(raw)
}
function getCustomData() {
  return [...aggregations.customData as Ui5CustomData[]]
}
function setCustomDataItems(items: Array<Ui5CustomData | Ui5CustomDataSettings>) {
  const next = items.map(normalizeCustomData)
  for (const item of getCustomData()) {
    if (!next.includes(item))
      setChildParent(item, null, 'customData')
  }
  for (const item of next)
    setChildParent(item, api, 'customData')
  aggregations.customData = next
  emit('update:customData', [...next])
}
function addCustomData(value: Ui5CustomData | Ui5CustomDataSettings) {
  const item = normalizeCustomData(value)
  const items = getCustomData().filter(existing => existing !== item)
  items.push(item)
  setCustomDataItems(items)
  return api
}
function insertCustomData(value: Ui5CustomData | Ui5CustomDataSettings, index: number) {
  const item = normalizeCustomData(value)
  const items = getCustomData().filter(existing => existing !== item)
  items.splice(Math.max(0, Math.min(items.length, Math.trunc(index) || 0)), 0, item)
  setCustomDataItems(items)
  return api
}
function indexOfCustomData(value: Ui5CustomData | string) {
  const target = typeof value === 'string' ? value : toRaw(value)
  const id = typeof target === 'string' ? target : undefined
  return getCustomData().findIndex(item => item === target || item.getId() === id)
}
function removeCustomData(value: Ui5CustomData | string | number) {
  const index = typeof value === 'number' ? value : indexOfCustomData(value)
  const items = getCustomData()
  if (index < 0 || index >= items.length)
    return null
  const [removed] = items.splice(index, 1)
  if (removed)
    removed.setParent(null)
  setCustomDataItems(items)
  return removed ?? null
}
function removeAllCustomData() {
  const items = getCustomData()
  for (const item of items)
    item.setParent(null)
  setCustomDataItems([])
  return items
}
function destroyCustomData() {
  for (const item of getCustomData())
    item.destroy()
  return api
}
function setData(key: string, value: unknown, writeToDom = false) {
  const existing = getCustomData().find(item => item.getKey() === key)
  if (value === null) {
    if (existing)
      removeCustomData(existing)
    return api
  }
  if (existing) {
    existing.setValue(value)
    existing.setWriteToDom(writeToDom)
    return api
  }
  return addCustomData({ key, value, writeToDom })
}
function data(): Record<string, unknown>
function data(key: string): unknown | null
function data(values: Record<string, unknown> | null): Ui5ColumnPublicApi
function data(key: string, value: unknown, writeToDom?: boolean): Ui5ColumnPublicApi
function data(...args: unknown[]): Record<string, unknown> | unknown | null | Ui5ColumnPublicApi {
  if (args.length === 0) {
    const result: Record<string, unknown> = {}
    for (const item of getCustomData()) {
      if (item.getKey() !== null)
        result[item.getKey()!] = item.getValue()
    }
    return result
  }
  if (args.length === 1) {
    const [argument] = args
    if (argument === null) {
      destroyCustomData()
      return api
    }
    if (typeof argument === 'string')
      return getCustomData().find(item => item.getKey() === argument)?.getValue() ?? null
    if (argument && typeof argument === 'object' && !Array.isArray(argument)) {
      for (const [key, value] of Object.entries(argument))
        setData(key, value)
      return api
    }
    throw new TypeError(`When data() is called with one argument, this argument must be a string, an object or null, but is ${typeof argument}:${String(argument)} (on UI Element with ID '${controlId.value}')`)
  }
  if ((args.length === 2 || args.length === 3) && typeof args[0] === 'string')
    return setData(args[0], args[1], args.length === 3 ? Boolean(args[2]) : false)
  throw new TypeError(`data() may only be called with 0-3 arguments (on UI Element with ID '${controlId.value}')`)
}
function getDependents() {
  return [...aggregations.dependents as unknown[]]
}
function findAggregatedObjects(recursive = false, condition?: (element: unknown) => boolean) {
  const found: unknown[] = []
  for (const value of Object.values(aggregations)) {
    const children = Array.isArray(value) ? value : value == null ? [] : [value]
    for (const child of children) {
      if (condition?.(child) ?? true)
        found.push(child)
      if (recursive) {
        const nested = (child as { findAggregatedObjects?: (recursive?: boolean, condition?: (element: unknown) => boolean) => unknown[] } | null)?.findAggregatedObjects
        if (typeof nested === 'function')
          found.push(...nested.call(child, true, condition))
      }
    }
  }
  return found
}
function setDependentItems(items: unknown[]) {
  for (const item of getDependents()) {
    if (!items.includes(item))
      setChildParent(item, null, 'dependents')
  }
  for (const item of items)
    setChildParent(item, api, 'dependents')
  aggregations.dependents = [...items]
  emit('update:dependents', [...items])
}
function addDependent(value: unknown) {
  setDependentItems([...getDependents(), value])
  return api
}
function insertDependent(value: unknown, index: number) {
  const items = getDependents().filter(item => item !== value)
  items.splice(Math.max(0, Math.min(items.length, Math.trunc(index) || 0)), 0, value)
  setDependentItems(items)
  return api
}
function indexOfDependent(value: unknown) {
  return getDependents().indexOf(value)
}
function removeDependent(value: unknown | number) {
  const items = getDependents()
  const index = typeof value === 'number' ? value : items.indexOf(value)
  if (index < 0 || index >= items.length)
    return null
  const [removed] = items.splice(index, 1)
  if (removed !== undefined)
    setChildParent(removed, null, 'dependents')
  setDependentItems(items)
  return removed ?? null
}
function removeAllDependents() {
  const items = getDependents()
  for (const item of items)
    setChildParent(item, null, 'dependents')
  setDependentItems([])
  return items
}
function destroyDependents() {
  for (const item of getDependents()) {
    const destroy = (item as { destroy?: () => unknown } | null)?.destroy
    if (typeof destroy === 'function')
      destroy.call(item)
  }
  setDependentItems([])
  return api
}
function getDragDropConfig() {
  return [...aggregations.dragDropConfig as unknown[]]
}
function setDragDropConfigItems(items: unknown[]) {
  for (const item of getDragDropConfig()) {
    if (!items.includes(item))
      setChildParent(item, null, 'dragDropConfig')
  }
  for (const item of items)
    setChildParent(item, api, 'dragDropConfig')
  aggregations.dragDropConfig = [...items]
  emit('update:dragDropConfig', [...items])
}
function addDragDropConfig(value: unknown) {
  setDragDropConfigItems([...getDragDropConfig(), value])
  return api
}
function insertDragDropConfig(value: unknown, index: number) {
  const items = getDragDropConfig()
  items.splice(Math.max(0, Math.min(items.length, Math.trunc(index) || 0)), 0, value)
  setDragDropConfigItems(items)
  return api
}
function indexOfDragDropConfig(value: unknown) {
  return getDragDropConfig().indexOf(value)
}
function removeDragDropConfig(value: unknown | number) {
  const items = getDragDropConfig()
  const index = typeof value === 'number' ? value : items.indexOf(value)
  if (index < 0 || index >= items.length)
    return null
  const [removed] = items.splice(index, 1)
  setDragDropConfigItems(items)
  return removed ?? null
}
function removeAllDragDropConfig() {
  const items = getDragDropConfig()
  setDragDropConfigItems([])
  return items
}
function destroyDragDropConfig() {
  for (const item of getDragDropConfig()) {
    const destroy = (item as { destroy?: () => unknown } | null)?.destroy
    if (typeof destroy === 'function')
      destroy.call(item)
  }
  setDragDropConfigItems([])
  return api
}
function aggregationItems(name: Ui5ColumnAggregation) {
  const value = getAggregation(name)
  return Array.isArray(value) ? [...value] : value == null ? [] : [value]
}
function setAggregationItems(name: Ui5ColumnAggregation, items: unknown[]) {
  if (name === 'customData') {
    setCustomDataItems(items as Array<Ui5CustomData | Ui5CustomDataSettings>)
  }
  else if (name === 'dependents') {
    setDependentItems(items)
  }
  else if (name === 'dragDropConfig') {
    setDragDropConfigItems(items)
  }
  else {
    setAggregation(name, items[0] ?? null)
  }
}
function addAggregation(name: Ui5ColumnAggregation, value: unknown) {
  setAggregationItems(name, [...aggregationItems(name), value])
  return api
}
function insertAggregation(name: Ui5ColumnAggregation, value: unknown, index: number) {
  const items = aggregationItems(name)
  items.splice(Math.max(0, Math.min(items.length, Math.trunc(index) || 0)), 0, value)
  setAggregationItems(name, items)
  return api
}
function indexOfAggregation(name: Ui5ColumnAggregation, value: unknown) {
  const targetId = typeof value === 'string' ? value : (value as { getId?: () => string } | null)?.getId?.()
  return aggregationItems(name).findIndex(item => item === value || Boolean(targetId && (item as { getId?: () => string } | null)?.getId?.() === targetId))
}
function removeAggregation(name: Ui5ColumnAggregation, value: unknown | number) {
  const items = aggregationItems(name)
  const index = typeof value === 'number' ? value : indexOfAggregation(name, value)
  if (index < 0 || index >= items.length)
    return null
  const [removed] = items.splice(index, 1)
  setAggregationItems(name, items)
  return removed ?? null
}
function removeAllAggregation(name: Ui5ColumnAggregation) {
  const items = aggregationItems(name)
  setAggregationItems(name, [])
  return items
}
function registerManagedEvent(eventId: string, args: unknown[], once: boolean) {
  if (typeof eventId !== 'string' || !eventId)
    throw new TypeError(`EventProvider.${once ? 'attachEventOnce' : 'attachEvent'}: event ID must be a non-empty string`)
  const [dataOrHandler, handlerOrListener, listener] = args
  const hasData = typeof dataOrHandler !== 'function'
  const handler = (hasData ? handlerOrListener : dataOrHandler) as Ui5ColumnEventHandler | undefined
  if (typeof handler !== 'function')
    throw new TypeError(`EventProvider.${once ? 'attachEventOnce' : 'attachEvent'}: handler must be a function`)
  const actualListener = (hasData ? listener : handlerOrListener) === api ? undefined : (hasData ? listener : handlerOrListener)
  const registration: ColumnEventRegistration = {
    handler,
    data: hasData ? dataOrHandler : undefined,
    listener: actualListener,
    once,
    ...(once ? { originalHandler: handler, originalListener: actualListener } : {}),
  }
  const registrations = managedEventListeners.get(eventId) ?? []
  registrations.push(registration)
  managedEventListeners.set(eventId, registrations)
  return api
}
function attachEvent(eventId: string, handler: Ui5ColumnEventHandler, listener?: unknown): Ui5ColumnPublicApi
function attachEvent(eventId: string, data: unknown, handler: Ui5ColumnEventHandler, listener?: unknown): Ui5ColumnPublicApi
function attachEvent(eventId: string, ...args: unknown[]) {
  return registerManagedEvent(eventId, args, false)
}
function attachEventOnce(eventId: string, handler: Ui5ColumnEventHandler, listener?: unknown): Ui5ColumnPublicApi
function attachEventOnce(eventId: string, data: unknown, handler: Ui5ColumnEventHandler, listener?: unknown): Ui5ColumnPublicApi
function attachEventOnce(eventId: string, ...args: unknown[]) {
  return registerManagedEvent(eventId, args, true)
}
function removeManagedEventRegistration(eventId: string, registration: ColumnEventRegistration) {
  const registrations = managedEventListeners.get(eventId)
  if (!registrations)
    return
  const index = registrations.indexOf(registration)
  if (index >= 0)
    registrations.splice(index, 1)
  if (!registrations.length)
    managedEventListeners.delete(eventId)
}
function detachEvent(eventId: string, handler: Ui5ColumnEventHandler, listener?: unknown) {
  const registrations = managedEventListeners.get(eventId)
  const actualListener = listener === api ? undefined : listener
  const registration = registrations?.find(entry => !entry.once && entry.handler === handler && entry.listener === actualListener)
    ?? registrations?.find(entry => entry.once && entry.originalHandler === handler && entry.originalListener === actualListener)
  if (registration)
    removeManagedEventRegistration(eventId, registration)
  return api
}
function hasListeners(eventId: string) {
  return Boolean(managedEventListeners.get(eventId)?.length)
}
function addEventDelegate(delegate: Ui5ColumnEventDelegate, listener: unknown = delegate) {
  if (!delegate || typeof delegate !== 'object')
    throw new TypeError('Element.addEventDelegate: delegate must be an object')
  eventDelegates.push({ delegate, listener })
  return api
}
function removeEventDelegate(delegate: Ui5ColumnEventDelegate) {
  for (let index = eventDelegates.length - 1; index >= 0; index--) {
    if (eventDelegates[index]?.delegate === delegate)
      eventDelegates.splice(index, 1)
  }
  return api
}
function notifyEventDelegates(eventName: string, event?: unknown) {
  for (const entry of [...eventDelegates]) {
    const handler = entry.delegate[eventName]
    if (typeof handler === 'function')
      (handler as (event?: unknown) => unknown).call(entry.listener, event)
  }
}
function fireEvent(eventId: string, parameters: Record<string, unknown> | boolean = {}, allowPreventDefault = false, enableEventBubbling = false): Ui5ColumnPublicApi | boolean {
  const parametersAreBoolean = typeof parameters === 'boolean'
  const eventParameters = parametersAreBoolean ? {} : parameters
  const allowDefault = parametersAreBoolean ? parameters : allowPreventDefault
  const enableBubbling = parametersAreBoolean ? allowPreventDefault : enableEventBubbling
  let defaultPrevented = false
  let bubbleCancelled = false
  const event: Ui5ColumnEvent = {
    type: eventId,
    target: api,
    parameters: eventParameters,
    getId: () => eventId,
    getSource: () => api,
    getParameter: name => eventParameters[name],
    getParameters: () => eventParameters,
    cancelBubble: () => { bubbleCancelled = true },
    preventDefault: () => { defaultPrevented = true },
    isDefaultPrevented: () => defaultPrevented,
  }
  for (const registration of [...(managedEventListeners.get(eventId) ?? [])]) {
    if (registration.once)
      removeManagedEventRegistration(eventId, registration)
    const result = registration.handler.call(registration.listener ?? api, event, registration.data)
    if (result && typeof result === 'object' && 'then' in result && typeof (result as PromiseLike<unknown>).then === 'function')
      void Promise.resolve(result).catch(error => console.error(`EventProvider.fireEvent: Event Listener for event '${eventId}' failed during execution.`, error))
  }
  if (eventId === 'modelContextChange')
    emit('modelContextChange', event)
  if (enableBubbling && !bubbleCancelled)
    (parent as { fireEvent?: (...args: unknown[]) => unknown } | null)?.fireEvent?.(eventId, eventParameters, allowDefault, true)
  return allowDefault ? !defaultPrevented : api
}
function prop(name: string): unknown
function prop(name: string, value: unknown): unknown
function prop(name: string, ...values: [unknown?]): unknown {
  const setting = ui5ColumnMetadata.getAllSettings()[name]
  if (!setting)
    return undefined
  const suffix = `${setting.name[0]?.toUpperCase() ?? ''}${setting.name.slice(1)}`
  const methodName = `${values.length ? 'set' : 'get'}${suffix}`
  const method = (api as unknown as Record<string, unknown>)[methodName]
  if (typeof method !== 'function')
    return undefined
  return values.length ? (method as (value: unknown) => unknown).call(api, values[0]) : (method as () => unknown).call(api)
}
function applySettings(settings: Record<string, unknown>) {
  for (const [name, value] of Object.entries(settings)) {
    if (Object.hasOwn(state, name)) {
      setProperty(name as Ui5ColumnProperty, value)
    }
    else if (ui5ColumnMetadata.getAggregation(name)) {
      setAggregation(name as Ui5ColumnAggregation, value)
    }
    else if (ui5ColumnMetadata.getAssociation(name)) {
      setAssociation(name as Ui5ColumnAssociation, value as string | { getId: () => string, openBy?: (anchor: unknown) => void } | null)
    }
    else if (name === 'models' && value && typeof value === 'object') {
      for (const [modelName, model] of Object.entries(value))
        api.setModel(model as Ui5ModelInstance, modelName)
    }
    else if (name === 'bindingContexts' && value && typeof value === 'object') {
      for (const [modelName, context] of Object.entries(value))
        setBindingContext(context as Ui5ModelBindingContext | null, modelName)
    }
    else if (name === 'id' && value === controlId.value) {
      continue
    }
    else {
      throw new Error(`Unknown setting "${name}" for ${api}.`)
    }
  }
  return api
}
function cloneManagedChild(value: unknown, suffix?: string) {
  const child = value as { clone?: (idSuffix?: string) => unknown } | null
  return typeof child?.clone === 'function' ? child.clone(suffix || `clone-${++cloneSequence}`) : value
}
function clone(idSuffix?: string, _localIds?: string[], options: Record<string, unknown> = {}) {
  if (!vueInstance?.type)
    throw new Error('The Vue component type is unavailable for cloning.')
  const cloneChildren = options.cloneChildren !== false
  const suffix = idSuffix || `clone-${++cloneSequence}`
  const cloneProps: Record<string, unknown> = {
    ...Object.fromEntries(Object.keys(ui5ColumnMetadata.getAllProperties()).map((name) => {
      const getter = (api as unknown as Record<string, unknown>)[`get${name[0]!.toUpperCase()}${name.slice(1)}`]
      return [name, typeof getter === 'function' ? (getter as () => unknown).call(api) : undefined]
    })),
    id: `${controlId.value}-${suffix}`,
  }
  if (cloneChildren) {
    cloneProps.header = cloneManagedChild(getAggregation('header'), suffix)
    cloneProps.footer = cloneManagedChild(getAggregation('footer'), suffix)
    cloneProps.tooltip = cloneManagedChild(getAggregation('tooltip'), suffix)
    cloneProps.layoutData = cloneManagedChild(getAggregation('layoutData'), suffix)
    cloneProps.customData = getCustomData().map(item => new Ui5CustomDataClass({ key: item.getKey(), value: item.getValue(), writeToDom: item.getWriteToDom() }))
    cloneProps.dependents = getDependents().map(item => cloneManagedChild(item, suffix))
    cloneProps.dragDropConfig = getDragDropConfig().map(item => cloneManagedChild(item, suffix))
    cloneProps.headerMenu = headerMenu
    cloneProps.fieldHelpDisplay = fieldHelpDisplay
  }
  else {
    Object.assign(cloneProps, { header: null, footer: null, tooltip: null, layoutData: null, customData: [], dependents: [], dragDropConfig: [], headerMenu: null, fieldHelpDisplay: null })
  }
  const cloneOptions = Object.fromEntries(Object.entries(options).filter(([key]) => key !== 'cloneChildren' && key !== 'cloneBindings'))
  return h(vueInstance.type, { ...cloneProps, ...cloneOptions, id: `${controlId.value}-${suffix}` })
}
const baseApi: Omit<Ui5ColumnPublicApi, Exclude<keyof Ui5ColumnPropertyMethods, 'setMinScreenWidth'>> = {
  getId: () => controlId.value,
  getInterface: () => api,
  isDestroyed: () => destroyed.value,
  invalidate,
  destroy,
  applySettings,
  clone,
  attachEvent,
  attachEventOnce,
  detachEvent,
  fireEvent,
  hasListeners,
  addEventDelegate,
  removeEventDelegate,
  isFocusable,
  focus,
  getOriginInfo,
  findAggregatedObjects,
  findElements: findAggregatedObjects,
  attachFormatError: (handler, listener) => attachEvent('formatError', handler, listener),
  detachFormatError: (handler, listener) => detachEvent('formatError', handler, listener),
  fireFormatError: parameters => fireEvent('formatError', parameters) as Ui5ColumnPublicApi,
  attachParseError: (handler, listener) => attachEvent('parseError', handler, listener),
  detachParseError: (handler, listener) => detachEvent('parseError', handler, listener),
  fireParseError: parameters => fireEvent('parseError', parameters) as Ui5ColumnPublicApi,
  attachValidationError: (handler, listener) => attachEvent('validationError', handler, listener),
  detachValidationError: (handler, listener) => detachEvent('validationError', handler, listener),
  fireValidationError: parameters => fireEvent('validationError', parameters) as Ui5ColumnPublicApi,
  attachValidationSuccess: (handler, listener) => attachEvent('validationSuccess', handler, listener),
  detachValidationSuccess: (handler, listener) => detachEvent('validationSuccess', handler, listener),
  fireValidationSuccess: parameters => fireEvent('validationSuccess', parameters) as Ui5ColumnPublicApi,
  attachModelContextChange: (handler, listener) => attachEvent('modelContextChange', handler, listener),
  detachModelContextChange: (handler, listener) => detachEvent('modelContextChange', handler, listener),
  fireModelContextChange: parameters => fireEvent('modelContextChange', parameters) as Ui5ColumnPublicApi,
  getDomRef: (suffix?: string) => typeof document === 'undefined'
    ? null
    : document.getElementById(suffix ? `${controlId.value}-${suffix}` : controlId.value),
  getTooltip: () => getAggregation('tooltip') as NonNullable<Ui5ColumnProps['tooltip']> | null,
  setTooltip,
  getTooltip_AsString: () => getTooltipAsString(getAggregation('tooltip') as Ui5ElementTooltip),
  getTooltip_Text: () => getTooltipText(getAggregation('tooltip') as Ui5ElementTooltip),
  prop: (...args: [string] | [string, unknown]) => args.length === 1 ? prop(args[0]) : prop(args[0], args[1]),
  getLayoutData: () => getAggregation('layoutData'),
  setLayoutData: value => setAggregation('layoutData', value),
  destroyLayoutData: () => destroyAggregation('layoutData'),
  destroyTooltip: () => destroyAggregation('tooltip'),
  getCustomData,
  addCustomData,
  insertCustomData,
  indexOfCustomData,
  removeCustomData,
  removeAllCustomData,
  destroyCustomData,
  data,
  getDependents,
  addDependent,
  insertDependent,
  indexOfDependent,
  removeDependent,
  removeAllDependents,
  destroyDependents,
  getDragDropConfig,
  addDragDropConfig,
  insertDragDropConfig,
  indexOfDragDropConfig,
  removeDragDropConfig,
  removeAllDragDropConfig,
  destroyDragDropConfig,
  getModel: (modelName?: string) => modelContext.getModel(modelName),
  setModel(model, modelName) {
    const normalizedName = modelName === undefined || modelName === '' || modelName === 'default' ? '' : modelName
    const ownModels = modelContext.getOwnModels()
    const changed = model == null ? ownModels.has(normalizedName) : ownModels.get(normalizedName) !== model
    modelContext.setModel(model, modelName)
    if (changed)
      fireEvent('modelContextChange')
    return api
  },
  hasModel: (modelName?: string) => modelContext.hasModel(modelName),
  getOwnModels: () => modelContext.getOwnModels(),
  getBindingContext: (modelName?: string) => modelContext.getBindingContext(modelName),
  setBindingContext,
  getBindingContextPath: (modelName?: string) => modelContext.getBindingContext(modelName)?.getPath(),
  bindProperty,
  unbindProperty,
  getBinding,
  getBindingInfo,
  isBound,
  bindAggregation,
  unbindAggregation,
  addAggregation,
  insertAggregation,
  indexOfAggregation,
  removeAggregation,
  removeAllAggregation,
  bindObject,
  unbindObject,
  getObjectBinding,
  bindContext: bindObject,
  unbindContext: unbindObject,
  bindElement: bindObject,
  unbindElement: unbindObject,
  getElementBinding: getObjectBinding,
  getParent: () => parent,
  setParent: (value, aggregationName) => {
    if (value && parent && (parent !== value || (aggregationName && parentAggregationName !== aggregationName))) {
      const removeChild = (parent as { _removeChild?: (child: unknown, name: string) => unknown })._removeChild
      if (parentAggregationName && typeof removeChild === 'function')
        removeChild.call(parent, api, parentAggregationName)
    }
    parent = value
    parentAggregationName = value ? aggregationName ?? 'columns' : undefined
    if (!parent)
      initialOrder = undefined
    return api
  },
  _removeChild: (child, aggregationName) => {
    if (!['header', 'footer', '_action', 'tooltip', 'layoutData', 'customData', 'dependents', 'dragDropConfig'].includes(aggregationName))
      return api
    if (['customData', 'dependents', 'dragDropConfig'].includes(aggregationName)) {
      removeAggregation(aggregationName as Ui5ColumnAggregation, child)
    }
    else if (toRaw(aggregations[aggregationName as Ui5ColumnAggregation]) === toRaw(child)) {
      setAggregation(aggregationName as Ui5ColumnAggregation, null)
    }
    return api
  },
  getMetadata: () => ui5ColumnMetadata,
  isA: name => ui5ColumnMetadata.isA(name),
  toString: () => `Element sap.m.Column#${controlId.value}`,
  getProperty: name => state[name],
  setProperty,
  getAggregation,
  setAggregation,
  destroyAggregation,
  getAssociation,
  setAssociation,
  getHeader: () => getAggregation('header'),
  getHeaderSlot: () => slots.header,
  setHeader: value => setAggregation('header', value),
  destroyHeader: () => destroyAggregation('header'),
  getFooter: () => getAggregation('footer'),
  getFooterSlot: () => slots.footer,
  setFooter: value => setAggregation('footer', value),
  destroyFooter: () => destroyAggregation('footer'),
  getHeaderMenu: () => headerMenu,
  setHeaderMenu,
  getFieldHelpDisplay: () => fieldHelpDisplay,
  setFieldHelpDisplay,
  getTable: () => parent?.isA?.('sap.m.Table') ? parent : undefined,
  getHeaderMenuInstance,
  getAccessibilityDescription,
  onfocusin: () => {
    const table = baseApi.getTable() as { updateInvisibleText?: (text: string) => unknown } | null
    table?.updateInvisibleText?.(getAccessibilityDescription())
    notifyEventDelegates('onfocusin')
  },
  onfocusout: () => {
    const table = baseApi.getTable() as { removeInvisibleTextAssociation?: (element: Element | null) => unknown } | null
    table?.removeInvisibleTextAssociation?.(baseApi.getDomRef())
    notifyEventDelegates('onfocusout')
  },
  informTable: (event: string, first?: unknown, second?: unknown) => {
    const table = baseApi.getTable() as (Record<string, unknown> | null)
    const handler = table?.[`onColumn${event}`]
    if (typeof handler === 'function')
      handler.call(table, getControlIdentity(), first, second)
  },
  ontouchstart: (event) => {
    touchStartMarked = Boolean(event.isMarked?.())
    notifyEventDelegates('ontouchstart', event)
  },
  ontap: (event) => {
    if (!touchStartMarked && !event.isMarked?.())
      baseApi.informTable('Press')
    notifyEventDelegates('ontap', event)
  },
  onsapspace: (event) => {
    if (isSelfControl(event.srcControl)) {
      spacePressed = true
      event.preventDefault?.()
    }
    notifyEventDelegates('onsapspace', event)
  },
  onkeyup: (event) => {
    if (event.which === 32 && isSelfControl(event.srcControl) && spacePressed) {
      spacePressed = false
      baseApi.informTable('Press')
      event.preventDefault?.()
    }
    notifyEventDelegates('onkeyup', event)
  },
  onsapenter: (event) => {
    if (isSelfControl(event.srcControl)) {
      baseApi.informTable('Press')
      event.preventDefault?.()
    }
    notifyEventDelegates('onsapenter', event)
  },
  oncontextmenu: (event) => {
    const menu = getHeaderMenuInstance() as Ui5ColumnHeaderMenu | null
    if (menu) {
      menu.openBy(getControlIdentity())
      event.preventDefault?.()
    }
    notifyEventDelegates('oncontextmenu', event)
  },
  getIndex: () => index,
  setIndex: (value) => { index = Number(value) },
  getOrder: () => order ?? baseApi.getInitialOrder(),
  setOrder: (value) => { order = Number(value) },
  getInitialOrder: () => initialOrder ?? baseApi.getTable()?.indexOfColumn?.(getControlIdentity()) ?? -1,
  setInitialOrder: (value) => {
    initialOrder = Number(value)
  },
  setForcedColumn: (value) => {
    const next = Boolean(value)
    if (next === forcedColumn)
      return
    forcedColumn = next
    updateMediaQuery()
  },
  setMinScreenWidth: (value) => {
    const normalized = normalizeColumnProperty('minScreenWidth', value || '', true) as string
    if (normalized === state.minScreenWidth)
      return api
    setProperty('minScreenWidth', normalized)
    updateMediaQuery()
    return api
  },
  getCalculatedMinScreenWidth: calculatedMinScreenWidth,
  isHidden: () => {
    const contextualWidth = parent?._getMediaContainerWidth?.()
    return contextualWidth === undefined ? !matchesMedia.value : contextualWidth < minScreenWidthPixels()
  },
  isPopin,
  setLastValue: (value) => {
    lastValue = value
    return api
  },
  clearLastValue: () => {
    lastValue = Number.NaN
    return api
  },
  getLastValue: () => lastValue,
  onItemsRemoved: () => {
    baseApi.clearLastValue()
  },
  onTableRendering: () => {
    baseApi.clearLastValue()
  },
  getCssAlign: (align?: Ui5ColumnTextAlign | '') => {
    const effectiveAlign = align || state.hAlign as Ui5ColumnTextAlign
    const direction = typeof document === 'undefined' ? 'ltr' : getComputedStyle(document.documentElement).direction
    const rtl = direction === 'rtl'
    switch (effectiveAlign) {
      case 'Begin': return rtl ? 'right' : 'left'
      case 'End': return rtl ? 'left' : 'right'
      case 'Initial': return ''
      case 'Left': return 'left'
      case 'Right': return 'right'
      case 'Center': return 'center'
    }
  },
  getFieldHelpInfo: () => ({ label: String((getAggregation('header') as { getText?: () => string } | null)?.getText?.() ?? '') }),
}
function isPopin() {
  if (!state.demandPopin || !baseApi.isHidden())
    return false
  return !baseApi.getTable()?.getHiddenInPopin?.().includes(state.importance as Ui5ColumnImportance)
}
api = baseApi as Ui5ColumnPublicApi
for (const name of ['header', 'footer', '_action', 'tooltip', 'layoutData'] as const)
  setChildParent(aggregations[name], api, name)
function onMediaChange(event: MediaQueryListEvent) {
  if (parent?._getMediaContainerWidth?.() !== undefined)
    return
  if (matchesMedia.value === event.matches)
    return
  matchesMedia.value = event.matches
  if (state.visible)
    baseApi.informTable('Resize')
}
for (const name of Object.keys(state) as Ui5ColumnProperty[]) {
  const suffix = `${name[0]!.toUpperCase()}${name.slice(1)}`
  Object.assign(api, {
    [`get${suffix}`]: () => state[name],
    ...(name === 'minScreenWidth' ? {} : { [`set${suffix}`]: (value: unknown) => setProperty(name, value) }),
  })
}
api.setSortIndicator = setSortIndicator
withUi5ManagedObjectFallbacks(api, ui5ColumnMetadata, { instance: getCurrentInstance() })
defineExpose(api)
</script>

<template>
  <template v-if="false">
    <span />
  </template>
</template>
