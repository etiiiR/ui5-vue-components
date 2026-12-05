<script setup lang="ts">
import type { Ui5ModelBindingContext, Ui5ModelContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5BindingHandle, Ui5BindingInfo, Ui5BindingInput } from './ui5InputBase'
import type { Ui5ColumnMenuOpenEvent, Ui5TableCellContext, Ui5TableColumnApi, Ui5TableColumnCustomData, Ui5TableColumnDefinition, Ui5TableColumnManagedObjectEvent, Ui5TableColumnManagedPropertyName, Ui5TableHeaderMenu, Ui5TableLabel, Ui5TableMultiLabel, Ui5TableSortOrder } from './ui5Table'
import { resolveUi5FilterType } from '@ui5-vue/core/models/ui5FilterType'
import { useUi5ModelContext } from '@ui5-vue/core/ui5ModelContext'
import { computed, getCurrentInstance, inject, isVNode, onBeforeUnmount, reactive, shallowRef, toRaw, useId, useSlots, watch } from 'vue'
import { isUi5CssSize } from './ui5CssSize'
import { getTooltipAsString, getTooltipText } from './ui5ElementTooltip'
import { withUi5ManagedObjectFallbacks } from './ui5ManagedObjectFallbacks'
import {
  registerUi5TableColumnMenuOpenHandler,
  registerUi5TableColumnPropertyUpdater,
  registerUi5TableHeaderMenuInstance,
  resolveUi5TableHeaderMenu,
  ui5TableColumnApiKey,
  ui5TableColumnRegistrationKey,
  ui5TableLabelText,
} from './ui5Table'
import { ui5TableColumnMetadata } from './ui5TableColumnMetadata'

const props = withDefaults(defineProps<{
  id?: string
  property: string
  tooltip?: Ui5ElementTooltip
  template?: Ui5TableColumnDefinition['template']
  multiLabels?: Ui5TableMultiLabel[]
  label?: Ui5TableLabel | null
  name?: string | null
  width?: string | null
  minWidth?: number
  flexible?: boolean
  resizable?: boolean
  hAlign?: Ui5TableColumnDefinition['hAlign']
  sorted?: boolean
  sortOrder?: Ui5TableSortOrder
  sortProperty?: string | null
  filtered?: boolean
  filterProperty?: string | null
  filterValue?: string | null
  filterOperator?: string | null
  defaultFilterOperator?: string | null
  filterType?: unknown
  grouped?: boolean
  visible?: boolean
  showFilterMenuEntry?: boolean
  showSortMenuEntry?: boolean
  headerSpan?: Ui5TableColumnDefinition['headerSpan']
  autoResizable?: boolean
  menu?: unknown
  headerMenu?: Ui5TableHeaderMenu
}>(), {
  id: undefined,
  tooltip: null,
  template: undefined,
  multiLabels: () => [],
  label: null,
  name: null,
  width: null,
  minWidth: 0,
  flexible: true,
  resizable: true,
  hAlign: 'Begin',
  sorted: false,
  sortOrder: 'None',
  sortProperty: null,
  filtered: false,
  filterProperty: null,
  filterValue: null,
  filterOperator: null,
  defaultFilterOperator: null,
  filterType: undefined,
  grouped: false,
  visible: true,
  showFilterMenuEntry: true,
  showSortMenuEntry: true,
  headerSpan: 1,
  autoResizable: false,
  menu: undefined,
  headerMenu: undefined,
})

const emit = defineEmits<{
  'columnMenuOpen': [event: Ui5ColumnMenuOpenEvent]
  'update:headerMenu': [id: string | null]
}>()
interface ColumnMenuOpenRegistration {
  handler: (event: Ui5TableColumnManagedObjectEvent, data?: unknown) => unknown
  data?: unknown
  listener?: unknown
  once: boolean
}
interface ColumnPropertyBinding {
  info: Ui5BindingInfo
  modelName: string
  binding?: Ui5BindingHandle
  stopModelWatch?: () => void
  stopContextWatch?: () => void
  onChange: () => void
}
interface ColumnObjectBinding {
  info: Ui5BindingInfo
  parentContext?: Ui5ModelBindingContext
  binding?: Ui5BindingHandle
  context?: Ui5ModelBindingContext
  stopModelWatch?: () => void
  stopParentContextWatch?: () => void
  onChange: () => void
}
// List bindings may return sparse context arrays (unloaded entries are undefined).
interface ColumnAggregationListBinding extends Omit<Ui5BindingHandle, 'getContexts' | 'requestContexts'> {
  getContexts?: (startIndex?: number, length?: number) => Array<Ui5ModelBindingContext | undefined>
  getLength?: () => number
  contexts?: { value?: Array<Ui5ModelBindingContext | undefined> }
  attachChange?: (handler: () => void) => unknown
  detachChange?: (handler: () => void) => unknown
  setContext?: (context?: Ui5ModelBindingContext) => unknown
}
interface ColumnAggregationBinding {
  info: Ui5BindingInfo
  modelName: string
  binding?: ColumnAggregationListBinding
  created: unknown[]
  changeHandler: () => void
  stopModelWatch?: () => void
  stopContextWatch?: () => void
}
const eventHandlers = new Map<string, ColumnMenuOpenRegistration[]>()
const eventDelegates: Array<{ delegate: Record<string, unknown>, listener: unknown }> = []
const propertyBindings = new Map<Ui5TableColumnManagedPropertyName, ColumnPropertyBinding>()
const objectBindings = new Map<string, ColumnObjectBinding>()
let multiLabelsBinding: ColumnAggregationBinding | undefined
const customDataItems = shallowRef<Ui5TableColumnCustomData[]>([])
const slots = useSlots()
const instance = getCurrentInstance()
const modelContext = useUi5ModelContext()
const inheritedModelContext = (modelContext as Ui5ModelContext & { parent?: Ui5ModelContext }).parent
function isSortOrderBound() {
  const vnodeProps = instance?.vnode.props
  return isBound('sortOrder') || Boolean(vnodeProps && (
    Object.hasOwn(vnodeProps, 'sortOrder')
    || Object.hasOwn(vnodeProps, 'sort-order')
  ))
}
const generatedId = `ui5-table-column-${useId()}`
const registerColumn = inject(ui5TableColumnRegistrationKey)
const tableApi = inject(ui5TableColumnApiKey)
let api: Ui5TableColumnApi
let columnAggregationOwner: unknown
let destroyed = false
let cleanedUp = false
let cloneSequence = 0
const local = reactive<Partial<Ui5TableColumnDefinition>>({})
const additionalAggregationValues = new Map<string, unknown | unknown[]>()
const defaultColumnLabelMarker = Symbol('ui5TableColumnDefaultLabel')
interface DefaultColumnLabel {
  readonly [defaultColumnLabelMarker]: true
  text: string
  isInColumnHeaderContext: boolean
  destroyed: boolean
  getText: () => string
  setText: (value: string) => DefaultColumnLabel
  setIsInColumnHeaderContext: (value: boolean) => DefaultColumnLabel
  destroy: () => void
}
const renderCell = (context: Ui5TableCellContext) => slots.default?.(context)
const renderHeader = () => slots.header?.()
const renderCreationCell = (context: Ui5TableCellContext) => slots.creationTemplate?.(context)
function dispatchColumnMenuOpen(menu: unknown): boolean {
  return fireEvent('columnMenuOpen', { menu }, true) as boolean
}
function attachColumnMenuOpen(handler: (event: Ui5ColumnMenuOpenEvent) => void, listener?: unknown) {
  return attachEvent('columnMenuOpen', handler as unknown as ColumnMenuOpenRegistration['handler'], listener)
}
function detachColumnMenuOpen(handler: (event: Ui5ColumnMenuOpenEvent) => void, listener?: unknown) {
  return detachEvent('columnMenuOpen', handler as unknown as ColumnMenuOpenRegistration['handler'], listener)
}
function fireColumnMenuOpen(parameters: { menu?: unknown } = {}) {
  fireEvent('columnMenuOpen', parameters)
  return api
}
function attachEvent(eventId: string, handler: (event: Ui5TableColumnManagedObjectEvent, data?: unknown) => unknown, listener?: unknown): typeof api
function attachEvent(eventId: string, data: unknown, handler: (event: Ui5TableColumnManagedObjectEvent, data?: unknown) => unknown, listener?: unknown): typeof api
function attachEvent(eventId: string, dataOrHandler: unknown, handlerOrListener?: unknown, explicitListener?: unknown) {
  const hasData = typeof dataOrHandler !== 'function'
  const handler = (hasData ? handlerOrListener : dataOrHandler) as ColumnMenuOpenRegistration['handler']
  if (typeof handler !== 'function')
    return api
  const registrations = eventHandlers.get(eventId) ?? []
  registrations.push({
    handler,
    data: hasData ? dataOrHandler : undefined,
    listener: (hasData ? explicitListener : handlerOrListener) ?? api,
    once: false,
  })
  eventHandlers.set(eventId, registrations)
  return api
}
function attachEventOnce(eventId: string, handler: ColumnMenuOpenRegistration['handler'], listener?: unknown): typeof api
function attachEventOnce(eventId: string, data: unknown, handler: ColumnMenuOpenRegistration['handler'], listener?: unknown): typeof api
function attachEventOnce(eventId: string, dataOrHandler: unknown, handlerOrListener?: unknown, explicitListener?: unknown) {
  const hasData = typeof dataOrHandler !== 'function'
  const handler = (hasData ? handlerOrListener : dataOrHandler) as ColumnMenuOpenRegistration['handler']
  if (typeof handler !== 'function')
    return api
  const registrations = eventHandlers.get(eventId) ?? []
  registrations.push({
    handler,
    data: hasData ? dataOrHandler : undefined,
    listener: (hasData ? explicitListener : handlerOrListener) ?? api,
    once: true,
  })
  eventHandlers.set(eventId, registrations)
  return api
}
function detachEvent(eventId: string, handler: ColumnMenuOpenRegistration['handler'], listener: unknown = api) {
  const registrations = eventHandlers.get(eventId)
  const index = registrations?.findIndex(registration => registration.handler === handler && registration.listener === listener) ?? -1
  if (index >= 0) {
    registrations!.splice(index, 1)
    if (!registrations!.length)
      eventHandlers.delete(eventId)
  }
  return api
}
function fireEvent(eventId: string, parameters?: Record<string, unknown> | boolean, allowPreventDefault?: boolean, enableEventBubbling?: boolean): typeof api | boolean {
  if (typeof parameters === 'boolean') {
    enableEventBubbling = allowPreventDefault
    allowPreventDefault = parameters
    parameters = undefined
  }
  const eventParameters = parameters ?? {}
  eventParameters.id ||= api.getId()
  let defaultPrevented = false
  let bubbleCanceled = false
  const event: Ui5TableColumnManagedObjectEvent = {
    ...eventParameters,
    ...(eventId === 'columnMenuOpen' ? { defaultPrevented } : {}),
    type: eventId,
    target: api,
    parameters: eventParameters,
    getId: () => eventId,
    getSource: () => api,
    getParameter: name => eventParameters[name],
    getParameters: () => eventParameters,
    preventDefault() {
      defaultPrevented = true
      if (eventId === 'columnMenuOpen')
        (event as Ui5TableColumnManagedObjectEvent & Ui5ColumnMenuOpenEvent).defaultPrevented = true
    },
    cancelBubble: () => { bubbleCanceled = true },
    isBubbleCanceled: () => bubbleCanceled,
    get bCancelBubble() { return bubbleCanceled },
    isDefaultPrevented: () => defaultPrevented,
  }
  if (eventId === 'columnMenuOpen')
    emit('columnMenuOpen', event as Ui5TableColumnManagedObjectEvent & Ui5ColumnMenuOpenEvent)
  for (const registration of [...(eventHandlers.get(eventId) ?? [])]) {
    if (registration.once)
      detachEvent(eventId, registration.handler, registration.listener)
    registration.handler.call(registration.listener ?? api, event, registration.data)
    if (enableEventBubbling && bubbleCanceled)
      break
  }
  if (enableEventBubbling && !bubbleCanceled)
    tableApi?.bubbleEvent(eventId, event)
  return allowPreventDefault ? !event.isDefaultPrevented() : api
}
function equalValue(left: unknown, right: unknown): boolean {
  if (Object.is(left, right))
    return true
  if (!Array.isArray(left) || !Array.isArray(right) || left.length !== right.length)
    return false
  return left.every((value, index) => equalValue(value, right[index]))
}
const propLabel = shallowRef<Ui5TableLabel | null>(null)
watch(() => props.filterType, (value) => {
  if (typeof value === 'string')
    normalizeFilterType(value)
}, { immediate: true })
watch(() => props.label, (label) => {
  let currentLabel = propLabel.value
  if (typeof label === 'string' && isDefaultColumnLabel(currentLabel)) {
    currentLabel.setText(label)
    return
  }
  if (isDefaultColumnLabel(currentLabel)) {
    currentLabel.destroy()
    currentLabel = null
  }
  const nextLabel = typeof label === 'string' ? createDefaultColumnLabel(label) : label ?? null
  setLabelHeaderContext(nextLabel, true)
  if (currentLabel && currentLabel !== nextLabel)
    setLabelHeaderContext(currentLabel, false)
  if (columnAggregationOwner && currentLabel !== nextLabel) {
    setManagedAggregationParent(currentLabel, null)
    setManagedAggregationParent(nextLabel, columnAggregationOwner)
  }
  propLabel.value = nextLabel
}, { immediate: true })
watch(() => props.multiLabels, (next, previous) => {
  if (!columnAggregationOwner || Object.hasOwn(local, 'multiLabels'))
    return
  previous.filter(label => !next.includes(label)).forEach(label => setManagedAggregationParent(label, null))
  next.filter(label => !previous.includes(label)).forEach(label => setManagedAggregationParent(label, columnAggregationOwner))
})
const definition = computed<Ui5TableColumnDefinition>((previous) => {
  const sorted = Object.hasOwn(local, 'sorted') ? local.sorted! : props.sorted
  const sortOrder = Object.hasOwn(local, 'sortOrder')
    ? local.sortOrder!
    : sorted && props.sortOrder === 'None' && !isSortOrderBound()
      ? 'Ascending'
      : props.sortOrder
  const next = {
    ...props,
    ...local,
    filterType: resolveUi5FilterType(Object.hasOwn(local, 'filterType') ? local.filterType : props.filterType) ?? null,
    menu: Object.hasOwn(local, 'menu') ? local.menu ?? null : props.menu ?? null,
    headerMenu: Object.hasOwn(local, 'headerMenu') ? local.headerMenu ?? null : props.headerMenu ?? null,
    sorted,
    sortOrder,
    id: local.id ?? props.id ?? generatedId,
    property: props.property,
    template: Object.hasOwn(local, 'template')
      ? local.template ?? null
      : props.template === undefined ? props.property : props.template,
    label: Object.hasOwn(local, 'label') ? local.label ?? undefined : propLabel.value ?? undefined,
    cell: Object.hasOwn(local, 'cell') ? local.cell : slots.default ? renderCell : undefined,
    header: Object.hasOwn(local, 'header') ? local.header : slots.header ? renderHeader : undefined,
    creationCell: Object.hasOwn(local, 'creationCell') ? local.creationCell : slots.creationTemplate ? renderCreationCell : undefined,
  } as Ui5TableColumnDefinition
  if (previous) {
    const previousKeys = Object.keys(previous).sort()
    const nextKeys = Object.keys(next).sort()
    if (previousKeys.length === nextKeys.length && previousKeys.every((key, index) => key === nextKeys[index]
      && equalValue((previous as unknown as Record<string, unknown>)[key], (next as unknown as Record<string, unknown>)[key]))) {
      return previous
    }
  }
  const nextDefinition = reactive(next)
  registerUi5TableColumnPropertyUpdater(nextDefinition, updateColumnProperty)
  registerUi5TableColumnMenuOpenHandler(nextDefinition, dispatchColumnMenuOpen)
  return nextDefinition
})
const unregister = registerColumn?.(definition)
let unregisterHeaderMenu = registerUi5TableHeaderMenuInstance(definition.value.headerMenu)
watch(() => definition.value.headerMenu, (value) => {
  unregisterHeaderMenu()
  unregisterHeaderMenu = registerUi5TableHeaderMenuInstance(value)
})
function cleanupColumn() {
  if (cleanedUp)
    return
  cleanedUp = true
  destroyed = true
  propertyBindings.forEach(disposeColumnPropertyBinding)
  propertyBindings.clear()
  objectBindings.forEach(disposeColumnObjectBinding)
  objectBindings.clear()
  disposeColumnAggregationBinding(multiLabelsBinding)
  multiLabelsBinding = undefined
  unregisterHeaderMenu()
  unregister?.()
  const aggregationChildren = new Set([
    getLabel(),
    ...getMultiLabels(),
    ...getCustomData(),
    ...[...additionalAggregationValues.values()].flatMap(value => Array.isArray(value) ? value : [value]),
    getTemplate(),
    getCreationTemplate(),
    getMenu(),
    getColumnValue('_action'),
    getTooltip(),
  ])
  aggregationChildren.forEach(destroyAggregationControl)
  eventHandlers.clear()
  eventDelegates.length = 0
}
onBeforeUnmount(cleanupColumn)

const columnPropertyNames = [
  'width',
  'minWidth',
  'flexible',
  'resizable',
  'hAlign',
  'sorted',
  'sortOrder',
  'sortProperty',
  'filtered',
  'filterProperty',
  'filterValue',
  'filterOperator',
  'defaultFilterOperator',
  'filterType',
  'grouped',
  'visible',
  'name',
  'showFilterMenuEntry',
  'showSortMenuEntry',
  'headerSpan',
  'autoResizable',
  'menu',
] as const
const columnManagedPropertyNames = [
  'width',
  'minWidth',
  'flexible',
  'resizable',
  'hAlign',
  'sorted',
  'sortOrder',
  'sortProperty',
  'filtered',
  'filterProperty',
  'filterValue',
  'filterOperator',
  'defaultFilterOperator',
  'filterType',
  'grouped',
  'visible',
  'name',
  'showFilterMenuEntry',
  'showSortMenuEntry',
  'headerSpan',
  'autoResizable',
] as const satisfies readonly Ui5TableColumnManagedPropertyName[]
// Defaults and types mirror sap.ui.table.Column metadata and ManagedObject validation.
const columnManagedPropertyDefaults: Record<Ui5TableColumnManagedPropertyName, unknown> = {
  width: '',
  minWidth: 0,
  flexible: true,
  resizable: true,
  hAlign: 'Begin',
  sorted: false,
  sortOrder: 'None',
  sortProperty: '',
  filtered: false,
  filterProperty: '',
  filterValue: '',
  filterOperator: '',
  defaultFilterOperator: '',
  filterType: null,
  grouped: false,
  visible: true,
  name: '',
  showFilterMenuEntry: true,
  showSortMenuEntry: true,
  headerSpan: 1,
  autoResizable: false,
}
const columnManagedPropertyTypes: Record<Ui5TableColumnManagedPropertyName, string> = {
  width: 'sap.ui.core.CSSSize',
  minWidth: 'int',
  flexible: 'boolean',
  resizable: 'boolean',
  hAlign: 'sap.ui.core.HorizontalAlign',
  sorted: 'boolean',
  sortOrder: 'sap.ui.core.SortOrder',
  sortProperty: 'string',
  filtered: 'boolean',
  filterProperty: 'string',
  filterValue: 'string',
  filterOperator: 'string',
  defaultFilterOperator: 'string',
  filterType: 'any',
  grouped: 'boolean',
  visible: 'boolean',
  name: 'string',
  showFilterMenuEntry: 'boolean',
  showSortMenuEntry: 'boolean',
  headerSpan: 'any',
  autoResizable: 'boolean',
}
const columnEnumValues: Partial<Record<Ui5TableColumnManagedPropertyName, readonly string[]>> = {
  hAlign: ['Begin', 'Center', 'End', 'Left', 'Right'],
  sortOrder: ['None', 'Ascending', 'Descending'],
}
function isDefaultColumnLabel(label: unknown): label is DefaultColumnLabel {
  return typeof label === 'object' && label !== null && (label as DefaultColumnLabel)[defaultColumnLabelMarker] === true
}
function createDefaultColumnLabel(text: string): DefaultColumnLabel {
  return reactive<DefaultColumnLabel>({
    [defaultColumnLabelMarker]: true as const,
    text,
    isInColumnHeaderContext: true,
    destroyed: false,
    getText() { return this.text },
    setText(value: string) {
      this.text = value
      return this
    },
    setIsInColumnHeaderContext(value: boolean) {
      this.isInColumnHeaderContext = value
      return this
    },
    destroy() { this.destroyed = true },
  }) as DefaultColumnLabel
}
function setLabelHeaderContext(label: unknown, inHeader: boolean) {
  if (typeof label !== 'object' || label === null)
    return
  const setContext = (label as { setIsInColumnHeaderContext?: unknown }).setIsInColumnHeaderContext
  if (typeof setContext === 'function')
    setContext.call(label, inHeader)
}
function setLabel(label: Ui5TableLabel | null) {
  const currentLabel = getReactiveLabel()
  let previousLabel = currentLabel
  let nextLabel: Ui5TableLabel | null = label
  if (typeof label === 'string') {
    if (isDefaultColumnLabel(currentLabel)) {
      currentLabel.setText(label)
      return api
    }
    nextLabel = createDefaultColumnLabel(label)
  }
  else if (isDefaultColumnLabel(currentLabel)) {
    currentLabel.destroy()
    previousLabel = null
    nextLabel = label
  }
  setLabelHeaderContext(nextLabel, true)
  if (previousLabel && nextLabel !== previousLabel) {
    setLabelHeaderContext(previousLabel, false)
    setManagedAggregationParent(previousLabel, null)
  }
  if (nextLabel !== previousLabel)
    setManagedAggregationParent(nextLabel, api)
  local.label = nextLabel
  return api
}
function getId() {
  return props.id || generatedId
}
function getTooltip(): Ui5ElementTooltip {
  const tooltip = Object.hasOwn(local, 'tooltip') ? local.tooltip : props.tooltip
  return tooltip && typeof tooltip === 'object' ? toRaw(tooltip) : tooltip ?? null
}
function getInterface() {
  return api
}
function getOriginInfo(_propertyName?: string) {
  return null
}
function isDestroyed() {
  return destroyed
}
function isFocusable() {
  return false
}
function focus(_focusInfo?: { preventScroll?: boolean, targetInfo?: unknown }) {
  return undefined
}
function addEventDelegate(delegate: Record<string, unknown>, listener: unknown = delegate) {
  if (!delegate || typeof delegate !== 'object')
    throw new TypeError('Event delegate must be an object.')
  eventDelegates.push({ delegate, listener })
  return api
}
function removeEventDelegate(delegate: Record<string, unknown>) {
  for (let index = eventDelegates.length - 1; index >= 0; index--) {
    if (eventDelegates[index]?.delegate === delegate)
      eventDelegates.splice(index, 1)
  }
  return api
}
function findAggregatedObjects(recursive = false, condition?: (value: unknown) => boolean, includeBindingTemplates = false) {
  const result: unknown[] = []
  const visited = new Set<unknown>()
  const visit = (parent: unknown) => {
    if (visited.has(parent) || typeof parent !== 'object' || parent === null)
      return
    visited.add(parent)
    const candidateApi = parent === api ? api : parent as { getMetadata?: () => { getAllAggregations?: () => Record<string, unknown>, getAllPrivateAggregations?: () => Record<string, unknown> }, getAggregation?: (name: string) => unknown }
    const metadata = candidateApi.getMetadata?.()
    const names = new Set([
      ...Object.keys(metadata?.getAllAggregations?.() ?? {}),
      ...Object.keys(metadata?.getAllPrivateAggregations?.() ?? {}),
    ])
    const children = [...names].flatMap((name) => {
      if (parent === api) {
        return [getColumnAggregationValue(name)]
      }
      return [candidateApi.getAggregation?.(name)]
    })
    if (includeBindingTemplates && parent === api && multiLabelsBinding?.info.template)
      children.push(multiLabelsBinding.info.template)
    for (const aggregation of children) {
      const values = Array.isArray(aggregation) ? aggregation : [aggregation]
      for (const value of values) {
        if (value == null)
          continue
        if (!condition || condition(value))
          result.push(value)
        if (recursive)
          visit(value)
      }
    }
  }
  visit(api)
  return result
}
function findElements(recursive = false, condition?: (value: unknown) => boolean, includeBindingTemplates = false) {
  return findAggregatedObjects(recursive, condition, includeBindingTemplates)
}
function getFieldHelpDisplay() {
  return getAdditionalAggregation('fieldHelpDisplay')
}
function setFieldHelpDisplay(value: unknown) {
  setAdditionalAggregation('fieldHelpDisplay', value)
  return api
}
function applySettings(settings: Record<string, unknown> | null | undefined) {
  if (settings == null || Object.keys(settings).length === 0)
    return api
  for (const [name, value] of Object.entries(settings)) {
    if (name === 'id')
      continue
    if (name === 'models') {
      if (!value || typeof value !== 'object')
        throw new TypeError('models must be a simple object')
      for (const [modelName, model] of Object.entries(value as Record<string, Ui5ModelInstance | null>))
        setModel(model, modelName === 'undefined' ? undefined : modelName)
      continue
    }
    if (name === 'bindingContexts') {
      if (!value || typeof value !== 'object')
        throw new TypeError('bindingContexts must be a simple object')
      for (const [modelName, context] of Object.entries(value as Record<string, Ui5ModelBindingContext | null>))
        setBindingContext(context, modelName === 'undefined' ? undefined : modelName)
      continue
    }
    if (name === 'objectBindings') {
      if (typeof value === 'string' || (typeof value === 'object' && value !== null && 'path' in value)) {
        bindObject(value as Ui5BindingInput)
      }
      else if (value && typeof value === 'object') {
        for (const [modelName, binding] of Object.entries(value as Record<string, Ui5BindingInput>)) {
          if (typeof binding === 'string')
            bindObject({ path: binding, model: modelName === 'undefined' ? undefined : modelName })
          else
            bindObject({ ...binding, model: modelName === 'undefined' ? undefined : modelName })
        }
      }
      else {
        throw new TypeError('objectBindings must be a string or simple object')
      }
      continue
    }
    if (ui5TableColumnMetadata.getAllProperties()[name]) {
      assertManagedProperty(name)
      setProperty(name, value)
      continue
    }
    const aggregation = ui5TableColumnMetadata.getAllAggregations()[name] ?? ui5TableColumnMetadata.getAllPrivateAggregations()[name]
    if (aggregation) {
      if (aggregation.multiple) {
        const addAll = (entries: unknown[]) => entries.forEach((entry) => {
          if (Array.isArray(entry))
            addAll(entry)
          else
            addAggregation(name, entry)
        })
        if (Array.isArray(value))
          addAll(value)
        else if (value != null)
          addAggregation(name, value)
      }
      else {
        const entry = Array.isArray(value) ? value[0] : value
        setAggregation(name, entry)
      }
      continue
    }
    if (ui5TableColumnMetadata.getAllAssociations()[name]) {
      setAssociation(name, value as Ui5TableHeaderMenu)
      continue
    }
    if (ui5TableColumnMetadata.getAllEvents()[name]) {
      const handlers = typeof value === 'function' ? [[value]] : Array.isArray(value) && Array.isArray(value[0]) ? value : [value]
      for (const entry of handlers) {
        const args = Array.isArray(entry) ? entry : [entry]
        if (args.length === 1)
          attachEvent(name, args[0] as ColumnMenuOpenRegistration['handler'])
        else if (args.length === 2)
          attachEvent(name, args[0], args[1] as ColumnMenuOpenRegistration['handler'])
        else
          attachEvent(name, args[0], args[1] as ColumnMenuOpenRegistration['handler'], args[2])
      }
      continue
    }
    if (!ui5TableColumnMetadata.hasSpecialSetting(name))
      throw new Error(`ManagedObject.apply: encountered unknown setting '${name}' for class '${ui5TableColumnMetadata.getName()}'`)
  }
  return api
}
function destroy() {
  cleanupColumn()
  return api
}
function cloneAggregationValue(value: unknown, idSuffix: string, localIds: string[]): unknown {
  if (Array.isArray(value))
    return value.map(item => cloneAggregationValue(item, idSuffix, localIds))
  if (typeof value !== 'object' || value === null)
    return value
  if (isDefaultColumnLabel(value))
    return createDefaultColumnLabel(value.text)
  const cloneMethod = (value as { clone?: unknown }).clone
  return typeof cloneMethod === 'function' ? cloneMethod.call(value, idSuffix, localIds) : value
}
function clone(idSuffix?: string, localIds?: string[], options?: { cloneChildren?: boolean, cloneBindings?: boolean }) {
  const suffix = idSuffix || `clone-${++cloneSequence}`
  const cloneChildren = options ? Boolean(options.cloneChildren) : true
  const cloneLocalIds = localIds ?? findAggregatedObjects(true)
    .flatMap(value => typeof value === 'object' && value !== null && 'getId' in value && typeof value.getId === 'function' ? [value.getId()] : [])
    .concat(getId())
  return {
    ...definition.value,
    id: `${getId()}-${suffix}`,
    label: cloneChildren ? cloneAggregationValue(getLabel(), suffix, cloneLocalIds) as Ui5TableLabel : null,
    multiLabels: cloneChildren ? cloneAggregationValue(getMultiLabels(), suffix, cloneLocalIds) as Ui5TableMultiLabel[] : [],
    menu: cloneChildren ? cloneAggregationValue(getMenu(), suffix, cloneLocalIds) : null,
    _action: cloneChildren ? cloneAggregationValue(getColumnValue('_action'), suffix, cloneLocalIds) : null,
    tooltip: cloneChildren ? cloneAggregationValue(getTooltip(), suffix, cloneLocalIds) as Ui5ElementTooltip : null,
  }
}
function fireManagedEvent(eventId: string, parameters: Record<string, unknown> = {}) {
  fireEvent(eventId, parameters)
  return api
}
function getTooltip_AsString() {
  return getTooltipAsString(getTooltip())
}
function getTooltip_Text() {
  return getTooltipText(getTooltip())
}
function setTooltip(value: Ui5ElementTooltip) {
  local.tooltip = value
  return api
}
function destroyTooltip() {
  destroyAggregationControl(getTooltip())
  local.tooltip = null
  return api
}
function getMetadata() {
  return ui5TableColumnMetadata
}
function isA(typeName: string | string[]) {
  return ui5TableColumnMetadata.isA(typeName)
}
function toString() {
  return `Element ${ui5TableColumnMetadata.getName()}#${getId()}`
}
function setTemplate(template: Ui5TableColumnDefinition['template'] | null) {
  const previous = getTemplate()
  if (previous !== template) {
    setManagedAggregationParent(previous, null)
    setManagedAggregationParent(template, api)
  }
  local.template = template
  return api
}
function getTemplate() {
  return definition.value.template ?? null
}
function setSorted(sorted: boolean) {
  setColumnValue('sorted', sorted)
  if (sorted && definition.value.sortOrder === 'None' && !isSortOrderBound()) {
    setColumnValue('sortOrder', 'Ascending')
  }
  return api
}
function setSortOrder(order: Ui5TableSortOrder) {
  return setColumnValue('sortOrder', order)
}
function setFilterValue(value: string) {
  return setColumnValue('filterValue', value)
}
function setFilterOperator(value: string | null) {
  return setColumnValue('filterOperator', value)
}
function setDefaultFilterOperator(value: string | null) {
  return setColumnValue('defaultFilterOperator', value)
}
function setFilterType(value: unknown) {
  return setColumnValue('filterType', value)
}
function setVisible(visible: boolean) {
  return setColumnValue('visible', visible)
}
function shouldRender() {
  return definition.value.visible !== false && definition.value.template != null && !definition.value.grouped
}
function getIndex() {
  return tableApi?.getIndex(definition.value) ?? -1
}
function getParent() {
  return tableApi?.getParent() ?? null
}
function normalizeColumnBindingInfo(bindingInfo: Ui5BindingInput): { info: Ui5BindingInfo, modelName: string } {
  const info = typeof bindingInfo === 'string' ? { path: bindingInfo } : { ...bindingInfo }
  let modelName = info.model ?? ''
  if (info.path) {
    const separator = info.path.indexOf('>')
    if (separator >= 0) {
      if (info.model === undefined)
        modelName = info.path.slice(0, separator)
      info.path = info.path.slice(separator + 1)
    }
  }
  info.model = modelName || undefined
  if (!info.path && !Object.hasOwn(info, 'value'))
    throw new TypeError('A property binding requires a path or a static value.')
  return { info, modelName }
}
function disposeColumnObjectBinding(binding: ColumnObjectBinding) {
  binding.stopModelWatch?.()
  binding.stopParentContextWatch?.()
  binding.binding?.detachChange?.(binding.onChange)
  binding.binding?.destroy?.()
  binding.binding = undefined
}
function bindObject(bindingInfo: Ui5BindingInput) {
  const { info, modelName } = normalizeColumnBindingInfo(bindingInfo)
  if (!info.path)
    throw new TypeError('An object binding requires a path.')
  const previous = objectBindings.get(modelName)
  const active: ColumnObjectBinding = {
    info,
    parentContext: previous?.parentContext ?? inheritedModelContext?.getBindingContext(modelName) ?? undefined,
    onChange: () => {},
  }
  if (previous)
    disposeColumnObjectBinding(previous)

  const bindToModel = () => {
    active.binding?.detachChange?.(active.onChange)
    active.binding?.destroy?.()
    active.binding = undefined
    active.context = undefined
    const model = modelContext.getModel(modelName) as (Ui5ModelInstance & {
      version?: string
      bindContext?: (path: string, contextOrParameters?: unknown, parametersOrParentContext?: unknown) => Ui5BindingHandle
      bindObject?: (path: string, context?: unknown, parameters?: Record<string, unknown>) => Ui5BindingHandle
      getContext?: (path: string) => Ui5ModelBindingContext
      getObject?: (path?: string) => unknown
      getProperty?: (path: string) => unknown
    }) | undefined
    if (!model)
      return
    const parentContext = active.parentContext
    const nativeParentContext = (parentContext as Ui5ModelBindingContext & { getBoundContext?: () => unknown } | undefined)?.getBoundContext?.() ?? parentContext
    let nativeBinding: Ui5BindingHandle | undefined
    if (model.version === '2.0' || model.version === '4.0')
      nativeBinding = model.bindContext?.(info.path!, info.parameters ?? {}, nativeParentContext)
    else
      nativeBinding = model.bindContext?.(info.path!, nativeParentContext, info.parameters) ?? model.bindObject?.(info.path!, nativeParentContext, info.parameters)

    const resolvedPath = info.path!.startsWith('/')
      ? info.path!
      : `${parentContext?.getPath().replace(/\/$/, '') ?? ''}/${info.path!.replace(/^\//, '')}`
    const getNativeContext = () => nativeBinding?.getBoundContext?.() as Ui5ModelBindingContext | undefined
    const context: Ui5ModelBindingContext & { getBoundContext: () => unknown } = {
      getPath: () => getNativeContext()?.getPath?.() ?? resolvedPath,
      getBoundContext: () => getNativeContext() ?? context,
      getObject: (relativePath = '') => {
        const nativeContext = getNativeContext() as (Ui5ModelBindingContext & Ui5BindingHandle) | undefined
        if (nativeContext?.getObject)
          return nativeContext.getObject(relativePath)
        if (nativeBinding?.getObject)
          return nativeBinding.getObject(relativePath)
        const path = relativePath ? `${resolvedPath.replace(/\/$/, '')}/${relativePath.replace(/^\//, '')}` : resolvedPath
        return model.getProperty?.(path) ?? model.getObject?.(path) ?? model.getContext?.(resolvedPath)?.getObject?.(relativePath)
      },
      getProperty: (relativePath: string) => {
        const nativeContext = getNativeContext() as (Ui5ModelBindingContext & Ui5BindingHandle) | undefined
        if (nativeContext?.getProperty)
          return nativeContext.getProperty(relativePath)
        return context.getObject?.(relativePath)
      },
    }
    const binding: Ui5BindingHandle = nativeBinding ?? {
      getPath: () => resolvedPath,
      getBoundContext: () => context,
      getObject: relativePath => context.getObject?.(relativePath),
      getValue: () => context.getObject?.(),
      destroy: () => undefined,
    }
    active.context = context
    active.binding = binding
    binding.attachChange?.(active.onChange)
    active.onChange()
  }
  active.onChange = () => {
    if (objectBindings.get(modelName) === active && active.context)
      modelContext.setBindingContext(active.context, modelName)
  }
  objectBindings.set(modelName, active)
  active.stopModelWatch = watch(() => modelContext.getModel(modelName), bindToModel, { flush: 'sync' })
  active.stopParentContextWatch = watch(
    () => inheritedModelContext?.getBindingContext(modelName),
    (context) => {
      if (context === active.parentContext)
        return
      active.parentContext = context ?? undefined
      bindToModel()
    },
    { flush: 'sync' },
  )
  bindToModel()
  return api
}
function unbindObject(modelName?: string) {
  const key = modelName ?? ''
  const binding = objectBindings.get(key)
  if (binding) {
    disposeColumnObjectBinding(binding)
    objectBindings.delete(key)
  }
  modelContext.setBindingContext(undefined, key)
  return api
}
function bindContext(bindingInfo: Ui5BindingInput) {
  return bindObject(bindingInfo)
}
function unbindContext(modelName?: string) {
  return unbindObject(modelName)
}
function bindElement(bindingInfo: Ui5BindingInput) {
  return bindObject(bindingInfo)
}
function unbindElement(modelName?: string) {
  return unbindObject(modelName)
}
function getObjectBinding(modelName?: string) {
  return objectBindings.get(modelName ?? '')?.binding
}
function getElementBinding(modelName?: string) {
  return getObjectBinding(modelName)
}
function disposeColumnPropertyBinding(binding: ColumnPropertyBinding) {
  binding.stopModelWatch?.()
  binding.stopContextWatch?.()
  binding.binding?.detachChange?.(binding.onChange)
  binding.binding?.destroy?.()
  binding.binding = undefined
  delete binding.info.binding
}
function bindProperty(name: string, bindingInfo: Ui5BindingInput) {
  assertManagedProperty(name)
  const { info, modelName } = normalizeColumnBindingInfo(bindingInfo)
  const previous = propertyBindings.get(name)
  if (previous)
    disposeColumnPropertyBinding(previous)

  const active: ColumnPropertyBinding = { info, modelName, onChange: () => {} }
  const bindToModel = () => {
    active.binding?.detachChange?.(active.onChange)
    active.binding?.destroy?.()
    active.binding = undefined
    delete info.binding
    const model = modelContext.getModel(modelName) as (Ui5ModelInstance & {
      bindProperty?: (path: string, context?: unknown, parameters?: Record<string, unknown>) => Ui5BindingHandle
      getProperty?: (path: string, context?: unknown) => unknown
      getObject?: (path?: string, context?: unknown) => unknown
    }) | undefined
    if (info.path && !model)
      return
    if (info.path && model) {
      const context = modelContext.getBindingContext(modelName) as (Ui5ModelBindingContext & { getBoundContext?: () => unknown }) | undefined
      const parameters: Record<string, unknown> = { ...info.parameters }
      if (info.mode !== undefined)
        parameters.mode = info.mode
      if (info.type !== undefined)
        parameters.type = info.type
      if (info.internalType !== undefined)
        parameters.internalType = info.internalType
      if (info.formatter !== undefined)
        parameters.formatter = info.formatter.bind(api)
      active.binding = model.bindProperty?.(info.path, context?.getBoundContext?.() ?? context, Object.keys(parameters).length ? parameters : undefined)
      info.binding = active.binding
      active.binding?.attachChange?.(active.onChange)
    }
    active.onChange()
  }
  active.onChange = () => {
    if (propertyBindings.get(name) !== active)
      return
    const model = modelContext.getModel(modelName) as (Ui5ModelInstance & {
      getProperty?: (path: string, context?: unknown) => unknown
      getObject?: (path?: string, context?: unknown) => unknown
    }) | undefined
    const context = modelContext.getBindingContext(modelName)
    let value = active.binding?.getExternalValue?.()
    if (value === undefined)
      value = active.binding?.getValue?.()
    if (value === undefined && info.path) {
      value = model?.getProperty?.(info.path, context)
        ?? model?.getObject?.(info.path, context)
    }
    if (value === undefined && Object.hasOwn(info, 'value'))
      value = info.value
    const formatter = active.binding?.getExternalValue && active.binding.getFormatter?.() ? undefined : info.formatter
    try {
      const formatted = formatter ? formatter.call(api, value) : value
      const apply = (next: unknown) => {
        if (propertyBindings.get(name) === active)
          setColumnValue(name, next)
      }
      if (formatted && typeof (formatted as PromiseLike<unknown>).then === 'function')
        void Promise.resolve(formatted).then(apply)
      else
        apply(formatted)
    }
    catch (error) {
      console.error(`ManagedObject: Formatter for property "${name}" of ${toString()} failed.`, error)
    }
  }
  propertyBindings.set(name, active)
  active.stopModelWatch = watch(() => modelContext.getModel(modelName), bindToModel, { flush: 'sync' })
  active.stopContextWatch = watch(() => modelContext.getBindingContext(modelName), bindToModel, { flush: 'sync' })
  bindToModel()
  return api
}
function unbindProperty(name: string, suppressReset = false) {
  assertManagedProperty(name)
  const active = propertyBindings.get(name)
  if (active) {
    disposeColumnPropertyBinding(active)
    propertyBindings.delete(name)
    if (!suppressReset)
      (local as Record<string, unknown>)[name] = columnManagedPropertyDefaults[name]
  }
  return api
}
function disposeColumnAggregationBinding(binding: ColumnAggregationBinding | undefined) {
  if (!binding)
    return
  binding.stopModelWatch?.()
  binding.stopContextWatch?.()
  binding.binding?.detachChange?.(binding.changeHandler)
  binding.binding?.destroy?.()
  binding.binding = undefined
  binding.created = []
}
function bindAggregation(name: string, bindingInput: Ui5BindingInput, template?: unknown) {
  const aggregation = assertColumnAggregation(name)
  if (!aggregation.multiple)
    throw new Error(`Binding of single aggregation "${name}" of ${toString()} is not supported!`)
  if (name !== 'multiLabels')
    throw new Error(`Aggregation "${name}" is not supported for binding on ${toString()}.`)

  const info: Ui5BindingInfo = typeof bindingInput === 'string' ? { path: bindingInput } : { ...bindingInput }
  if (typeof bindingInput === 'string' && template !== undefined) {
    if (typeof template === 'function')
      info.factory = template as Ui5BindingInfo['factory']
    else
      info.template = template
  }
  let modelName = info.model ?? ''
  if (info.path) {
    const separator = info.path.indexOf('>')
    if (separator >= 0) {
      if (info.model === undefined)
        modelName = info.path.slice(0, separator)
      info.path = info.path.slice(separator + 1)
    }
  }
  info.model = modelName || undefined
  if (!info.path)
    throw new TypeError(`Aggregation binding "${name}" requires a path.`)
  if (!info.template && !info.factory)
    throw new Error(`Missing template or factory function for aggregation ${name} of ${toString()} !`)

  if (multiLabelsBinding)
    unbindAggregation('multiLabels')
  else
    removeAllMultiLabels().forEach(destroyAggregationControl)
  const state: ColumnAggregationBinding = {
    info,
    modelName,
    created: [],
    changeHandler: () => {},
  }
  const clearLabels = (destroyCreated = false) => {
    if (destroyCreated)
      state.created.forEach(destroyAggregationControl)
    const current = getMultiLabels()
    current.forEach(label => setManagedAggregationParent(label, null))
    local.multiLabels = []
    state.created = []
  }
  const materialize = (context: Ui5ModelBindingContext, index: number) => {
    const id = `${generatedId}-multiLabel-${index}`
    let label: unknown
    if (info.factory) {
      label = info.factory.call(api, id, context)
    }
    else {
      const clone = (info.template as { clone?: unknown } | null)?.clone
      if (typeof clone !== 'function')
        throw new TypeError(`Aggregation binding template for "${name}" must provide clone(id).`)
      label = clone.call(info.template, id)
      const setContext = (label as { setBindingContext?: unknown } | null)?.setBindingContext
      if (typeof setContext === 'function')
        setContext.call(label, context, modelName || undefined)
    }
    if (label && typeof label === 'object') {
      const setContext = (label as { setBindingContext?: unknown }).setBindingContext
      if (typeof setContext === 'function')
        setContext.call(label, context, modelName || undefined)
    }
    return label
  }
  const publish = () => {
    if (multiLabelsBinding !== state)
      return
    const binding = state.binding
    const length = binding?.getLength?.() ?? binding?.contexts?.value?.length ?? 0
    const contexts = binding?.getContexts?.(0, length) ?? binding?.contexts?.value ?? []
    const labels = contexts.flatMap((context, index) => context ? [materialize(context, index)] : [])
    clearLabels(true)
    state.created = labels
    labels.forEach(label => setManagedAggregationParent(label, api))
    local.multiLabels = labels as Ui5TableMultiLabel[]
  }
  state.changeHandler = publish
  const bindToModel = () => {
    if (multiLabelsBinding !== state)
      return
    state.binding?.detachChange?.(state.changeHandler)
    state.binding?.destroy?.()
    state.binding = undefined
    delete info.binding
    clearLabels()
    const model = modelContext.getModel(modelName) as (Ui5ModelInstance & {
      bindList?: (...args: unknown[]) => ColumnAggregationListBinding
    }) | undefined
    if (!model)
      return
    if (typeof model.bindList !== 'function')
      throw new Error(`No list-binding model is available for ${toString()} aggregation "${name}".`)
    const parentContext = modelContext.getBindingContext(modelName) as (Ui5ModelBindingContext & { getBoundContext?: () => unknown }) | undefined
    const nativeContext = parentContext?.getBoundContext?.() ?? parentContext
    const parameters = info.parameters ?? {}
    state.binding = model.bindList(
      info.path!,
      nativeContext,
      info.sorters ?? info.sorter,
      info.filters,
      parameters,
    )
    info.binding = state.binding as Ui5BindingHandle
    state.binding.attachChange?.(state.changeHandler)
    publish()
  }
  multiLabelsBinding = state
  state.stopModelWatch = watch(() => modelContext.getModel(modelName), bindToModel, { flush: 'sync' })
  state.stopContextWatch = watch(() => modelContext.getBindingContext(modelName), bindToModel, { flush: 'sync' })
  bindToModel()
  return api
}
function unbindAggregation(name: string, suppressReset = false) {
  const aggregation = ui5TableColumnMetadata.getAggregation(name) ?? ui5TableColumnMetadata.getAllPrivateAggregations()[name]
  if (!aggregation)
    return api
  if (name !== 'multiLabels')
    return api
  const state = multiLabelsBinding
  if (!state)
    return api
  disposeColumnAggregationBinding(state)
  multiLabelsBinding = undefined
  delete state.info.binding
  if (state.info.templateShareable === false && state.info.template)
    destroyAggregationControl(state.info.template)
  if (!suppressReset) {
    removeAllMultiLabels().forEach(destroyAggregationControl)
  }
  return api
}
function getBinding(name: string) {
  if (name === 'multiLabels')
    return multiLabelsBinding?.binding
  return propertyBindings.get(name as Ui5TableColumnManagedPropertyName)?.binding
}
function getBindingInfo(name: string) {
  if (name === 'multiLabels')
    return multiLabelsBinding?.info
  return propertyBindings.get(name as Ui5TableColumnManagedPropertyName)?.info
}
function getBindingPath(name: string) {
  return getBindingInfo(name)?.path
}
function isBound(name: string) {
  return name === 'multiLabels' ? Boolean(multiLabelsBinding) : propertyBindings.has(name as Ui5TableColumnManagedPropertyName)
}
function getModel(modelName?: string) {
  return modelContext.getModel(modelName)
}
function setModel(model: Ui5ModelInstance | null | undefined, modelName?: string) {
  modelContext.setModel(model, modelName)
  return api
}
function hasModel(modelName?: string) {
  return modelContext.hasModel(modelName)
}
function getOwnModels() {
  return modelContext.getOwnModels()
}
function getBindingContext(modelName?: string) {
  return modelContext.getBindingContext(modelName)
}
function getBindingContextPath(modelName?: string) {
  return modelContext.getBindingContext(modelName)?.getPath()
}
function setBindingContext(context: Ui5ModelBindingContext | null | undefined, modelName?: string) {
  const key = modelName ?? ''
  const objectBinding = objectBindings.get(key)
  if (objectBinding && objectBinding.context !== context)
    unbindObject(key)
  modelContext.setBindingContext(context, modelName)
  return api
}
function isFilterableByMenu() {
  return Boolean(definition.value.filterProperty && definition.value.showFilterMenuEntry !== false)
}
function isSortableByMenu() {
  return Boolean(definition.value.sortProperty && definition.value.showSortMenuEntry !== false)
}
function isGroupableByMenu() {
  return Boolean(tableApi?.isGroupingEnabled() && definition.value.sortProperty)
}
function sort(descending = false, add = false) {
  tableApi?.sort(definition.value, descending ? 'Descending' : 'Ascending', add)
  return api
}
function toggleSort() {
  sort(definition.value.sorted === true && definition.value.sortOrder === 'Ascending')
}
function filter(value: string | null = '') {
  tableApi?.filter(definition.value, value)
}
function autoResize(): void {
  if (!tableApi) {
    throw new Error('Column is not rendered')
  }
  tableApi.autoResize(definition.value)
}
function openColumnMenu(menu?: unknown) {
  const currentMenu = resolveUi5TableHeaderMenu(menu ?? getColumnValue('headerMenu')) ?? getColumnValue('menu')
  tableApi?.openColumnMenu(definition.value, currentMenu, dispatchColumnMenuOpen)
  return api
}
function headerMenuId(value: unknown): string | null {
  if (typeof value === 'string')
    return value
  if (typeof value === 'object' && value !== null && 'getId' in value && typeof value.getId === 'function')
    return value.getId()
  return null
}
function getHeaderMenu() {
  return headerMenuId(getColumnValue('headerMenu'))
}
function setHeaderMenu(value: Ui5TableHeaderMenu) {
  setColumnValue('headerMenu', value)
  emit('update:headerMenu', headerMenuId(value))
  return api
}
function getAssociation(name: string) {
  if (name !== 'headerMenu')
    throw new Error(`Association "${name}" does not exist in Element sap.ui.table.Column#${getId()}`)
  return getHeaderMenu()
}
function setAssociation(name: string, value: Ui5TableHeaderMenu) {
  if (name !== 'headerMenu')
    throw new Error(`Association "${name}" does not exist in Element sap.ui.table.Column#${getId()}`)
  return setHeaderMenu(value)
}
function destroyAggregationControl(value: unknown) {
  if (!value || typeof value !== 'object')
    return
  setManagedAggregationParent(value, null)
  const destroy = (value as { destroy?: unknown }).destroy
  if (typeof destroy === 'function')
    destroy.call(value)
}
function setManagedAggregationParent(value: unknown, parent: unknown) {
  if (typeof value !== 'object' || value === null)
    return
  const managedChild = value as {
    setParent?: unknown
    setModel?: (model: Ui5ModelInstance | null, modelName?: string) => unknown
    setBindingContext?: (context: Ui5ModelBindingContext | null, modelName?: string) => unknown
  }
  const setParent = managedChild.setParent
  if (typeof setParent === 'function')
    setParent.call(value, parent)
  if (parent === api) {
    for (const [modelName, model] of modelContext.getOwnModels()) {
      managedChild.setModel?.(model, modelName)
      managedChild.setBindingContext?.(modelContext.getBindingContext(modelName) ?? null, modelName)
    }
  }
}
function customDataKey(item: Ui5TableColumnCustomData) {
  return typeof item.getKey === 'function' ? item.getKey() : String(item.key ?? '')
}
function customDataValue(item: Ui5TableColumnCustomData) {
  return typeof item.getValue === 'function' ? item.getValue() : item.value
}
function getCustomData() {
  return [...customDataItems.value]
}
function getAdditionalAggregation(name: string) {
  if (additionalAggregationValues.has(name))
    return additionalAggregationValues.get(name)
  return assertColumnAggregation(name).multiple ? [] : null
}
function setAdditionalAggregation(name: string, value: unknown) {
  const aggregation = assertColumnAggregation(name)
  const previous = getAdditionalAggregation(name)
  const previousItems = aggregation.multiple && Array.isArray(previous) ? previous : previous == null ? [] : [previous]
  const next = aggregation.multiple && Array.isArray(value) ? [...value] : value == null ? [] : [value]
  previousItems.filter(item => !next.includes(item)).forEach(item => setManagedAggregationParent(item, null))
  next.filter(item => !previousItems.includes(item)).forEach(item => setManagedAggregationParent(item, api))
  additionalAggregationValues.set(name, aggregation.multiple ? next : next[0] ?? null)
}
function addAdditionalAggregation(name: string, value: unknown, index?: number) {
  if (value == null)
    return api
  const current = getAdditionalAggregation(name)
  const values = Array.isArray(current) ? [...current] : []
  const existingIndex = values.indexOf(value)
  if (existingIndex >= 0)
    values.splice(existingIndex, 1)
  const insertionIndex = index == null ? values.length : Math.max(0, Math.min(values.length, Math.trunc(index)))
  values.splice(insertionIndex, 0, value)
  setManagedAggregationParent(value, api)
  additionalAggregationValues.set(name, values)
  return api
}
function removeAdditionalAggregation(name: string, value: unknown) {
  const aggregation = assertColumnAggregation(name)
  const current = getAdditionalAggregation(name)
  if (!aggregation.multiple) {
    if (current == null || (value != null && current !== value))
      return null
    additionalAggregationValues.set(name, null)
    setManagedAggregationParent(current, null)
    return current
  }
  const values = Array.isArray(current) ? [...current] : []
  const index = typeof value === 'number' ? value : values.indexOf(value)
  if (!Number.isInteger(index) || index < 0 || index >= values.length)
    return null
  const [removed] = values.splice(index, 1)
  setManagedAggregationParent(removed, null)
  additionalAggregationValues.set(name, values)
  return removed ?? null
}
function removeAllAdditionalAggregation(name: string) {
  const aggregation = assertColumnAggregation(name)
  if (!aggregation.multiple) {
    const removed = removeAdditionalAggregation(name, null)
    return removed == null ? [] : [removed]
  }
  const values = getAdditionalAggregation(name)
  const removed = Array.isArray(values) ? values : []
  removed.forEach(item => setManagedAggregationParent(item, null))
  additionalAggregationValues.set(name, [])
  return removed
}
function destroyAdditionalAggregation(name: string) {
  removeAllAdditionalAggregation(name).forEach(destroyAggregationControl)
  return api
}
function getLayoutData() {
  return getAdditionalAggregation('layoutData')
}
function setLayoutData(value: unknown) {
  setAdditionalAggregation('layoutData', value)
  return api
}
function destroyLayoutData() {
  destroyAdditionalAggregation('layoutData')
  return api
}
function getDependents() {
  return [...getAdditionalAggregation('dependents') as unknown[]]
}
function setDependents(values: unknown[]) {
  setAdditionalAggregation('dependents', values)
  return api
}
function addDependent(value: unknown) {
  return addAdditionalAggregation('dependents', value)
}
function insertDependent(value: unknown, index: number) {
  return addAdditionalAggregation('dependents', value, index)
}
function removeDependent(value: unknown) {
  return removeAdditionalAggregation('dependents', value)
}
function removeAllDependents() {
  return removeAllAdditionalAggregation('dependents')
}
function indexOfDependent(value: unknown) {
  return getDependents().indexOf(value)
}
function destroyDependents() {
  return destroyAdditionalAggregation('dependents')
}
function getDragDropConfig() {
  return [...getAdditionalAggregation('dragDropConfig') as unknown[]]
}
function setDragDropConfig(values: unknown[]) {
  setAdditionalAggregation('dragDropConfig', values)
  return api
}
function addDragDropConfig(value: unknown) {
  return addAdditionalAggregation('dragDropConfig', value)
}
function insertDragDropConfig(value: unknown, index: number) {
  return addAdditionalAggregation('dragDropConfig', value, index)
}
function removeDragDropConfig(value: unknown) {
  return removeAdditionalAggregation('dragDropConfig', value)
}
function removeAllDragDropConfig() {
  return removeAllAdditionalAggregation('dragDropConfig')
}
function indexOfDragDropConfig(value: unknown) {
  return getDragDropConfig().indexOf(value)
}
function destroyDragDropConfig() {
  return destroyAdditionalAggregation('dragDropConfig')
}
function addCustomData(item: Ui5TableColumnCustomData) {
  const items = getCustomData()
  const existingIndex = items.indexOf(item)
  if (existingIndex >= 0)
    items.splice(existingIndex, 1)
  else
    setManagedAggregationParent(item, api)
  items.push(item)
  customDataItems.value = items
  return api
}
function insertCustomData(item: Ui5TableColumnCustomData, index: number) {
  const items = getCustomData()
  const oldIndex = items.indexOf(item)
  if (oldIndex >= 0)
    items.splice(oldIndex, 1)
  const position = Math.max(0, Math.min(items.length, Math.trunc(index)))
  items.splice(position, 0, item)
  setManagedAggregationParent(item, api)
  customDataItems.value = items
  return api
}
function indexOfCustomData(item: Ui5TableColumnCustomData) {
  return customDataItems.value.indexOf(item)
}
function removeCustomData(item: Ui5TableColumnCustomData | number | string) {
  const items = getCustomData()
  const index = typeof item === 'number' ? item : typeof item === 'string' ? items.findIndex(candidate => customDataKey(candidate) === item) : items.indexOf(item)
  if (!Number.isInteger(index) || index < 0 || index >= items.length)
    return null
  const [removed] = items.splice(index, 1)
  setManagedAggregationParent(removed, null)
  customDataItems.value = items
  return removed ?? null
}
function removeAllCustomData() {
  const items = getCustomData()
  customDataItems.value = []
  items.forEach(item => setManagedAggregationParent(item, null))
  return items
}
function destroyCustomData() {
  removeAllCustomData().forEach(destroyAggregationControl)
  return api
}
function makeCustomData(key: string, value: unknown, writeToDom: boolean): Ui5TableColumnCustomData {
  return {
    key,
    value,
    writeToDom,
    getKey() { return key },
    getValue() { return value },
    setValue(next) {
      value = next
      this.value = next
      return this
    },
    setWriteToDom(next) {
      this.writeToDom = next
      return this
    },
    destroy() { this.destroyed = true },
  }
}
function data(): Record<string, unknown>
function data(key: string): unknown | null
function data(values: Record<string, unknown> | null): typeof api
function data(key: string, value: unknown, writeToDom?: boolean): typeof api
function data(...args: unknown[]): Record<string, unknown> | unknown | null | typeof api {
  if (args.length === 0) {
    return Object.fromEntries(getCustomData().map(item => [customDataKey(item), customDataValue(item)]))
  }
  if (args.length === 1 && typeof args[0] === 'string') {
    const item = getCustomData().find(candidate => customDataKey(candidate) === args[0])
    return item ? customDataValue(item) : null
  }
  if (args.length === 1 && args[0] === null) {
    destroyCustomData()
    return api
  }
  if (args.length === 1 && typeof args[0] === 'object') {
    for (const [key, value] of Object.entries(args[0] as Record<string, unknown>))
      data(key, value)
    return api
  }
  if ((args.length === 2 || args.length === 3) && typeof args[0] === 'string') {
    const key = args[0]
    const item = getCustomData().find(candidate => customDataKey(candidate) === key)
    if (args[1] === null) {
      if (item)
        destroyAggregationControl(removeCustomData(item))
    }
    else if (item) {
      if (typeof item.setValue === 'function')
        item.setValue(args[1])
      else
        item.value = args[1]
      if (typeof item.setWriteToDom === 'function')
        item.setWriteToDom(Boolean(args[2]))
      else
        item.writeToDom = Boolean(args[2])
    }
    else {
      addCustomData(makeCustomData(key, args[1], Boolean(args[2])))
    }
    return api
  }
  if (args.length > 3)
    throw new TypeError('data() accepts between zero and three arguments.')
  throw new TypeError('data() expects a key, a key/value map, or null.')
}
function getMultiLabels() {
  return [...(local.multiLabels ?? props.multiLabels)].map(label => label && typeof label === 'object' ? toRaw(label) : label)
}
function addMultiLabel(label: Ui5TableMultiLabel) {
  const labels = getMultiLabels()
  const existingIndex = labels.indexOf(label)
  if (existingIndex >= 0)
    labels.splice(existingIndex, 1)
  else
    setManagedAggregationParent(label, api)
  labels.push(label)
  local.multiLabels = labels
  return api
}
function insertMultiLabel(label: Ui5TableMultiLabel, index: number) {
  const labels = getMultiLabels()
  const wasAlreadyPresent = labels.includes(label)
  const insertionIndex = Math.max(0, Math.min(labels.length, Math.trunc(index)))
  labels.splice(insertionIndex, 0, label)
  // ManagedObject#insertAggregation calls setParent after insertion. If the
  // object already belongs to this aggregation, setParent removes its previous
  // occurrence from the parent aggregation. Mirror that bookkeeping here.
  const previousIndex = wasAlreadyPresent ? labels.indexOf(label) : -1
  if (previousIndex >= 0)
    labels.splice(previousIndex, 1)
  setManagedAggregationParent(label, api)
  local.multiLabels = labels
  return api
}
function indexOfMultiLabel(label: Ui5TableMultiLabel) {
  return getMultiLabels().indexOf(label)
}
function removeMultiLabel(label: Ui5TableMultiLabel | number) {
  const labels = getMultiLabels()
  let index = typeof label === 'number' && Number.isInteger(label) ? label : labels.indexOf(label)
  if (typeof label === 'string' && index < 0) {
    index = labels.findIndex((candidate) => {
      if (typeof candidate !== 'object' || candidate === null)
        return false
      const control = candidate as { getId?: () => string, id?: unknown, props?: { id?: unknown } }
      return control.getId?.() === label || control.id === label || control.props?.id === label
    })
  }
  if (index < 0)
    return null
  const [removed] = labels.splice(index, 1)
  setManagedAggregationParent(removed, null)
  local.multiLabels = labels
  return removed ?? null
}
function removeAllMultiLabels() {
  const labels = getMultiLabels()
  local.multiLabels = []
  labels.forEach(label => setManagedAggregationParent(label, null))
  return labels
}
function destroyMultiLabels() {
  const labels = getMultiLabels()
  local.multiLabels = []
  for (let index = labels.length - 1; index >= 0; index--)
    destroyAggregationControl(labels[index])
  return api
}
function destroyLabel() {
  destroyAggregationControl(getLabel())
  local.label = null
  return api
}
function destroyMenu() {
  destroyAggregationControl(Object.hasOwn(local, 'menu') ? local.menu : props.menu ?? null)
  local.menu = null
  return api
}
function destroyAction() {
  destroyAggregationControl(getColumnValue('_action'))
  local._action = null
  return api
}
function getAggregation(name: string, defaultValue?: unknown) {
  const aggregation = assertColumnAggregation(name)
  const value = getColumnAggregationValue(name)
  const isEmpty = value == null || (aggregation.multiple && Array.isArray(value) && value.length === 0)
  if (!isEmpty)
    return value
  if (defaultValue != null) {
    setColumnAggregation(name, defaultValue)
    return getColumnAggregationValue(name)
  }
  return aggregation.multiple ? value : null
}
function setAggregation(name: string, value: unknown) {
  const aggregation = assertColumnAggregation(name)
  if (aggregation.multiple)
    throw new Error(`Aggregation "${name}" of Element sap.ui.table.Column#${getId()} is multiple; use addAggregation or insertAggregation`)
  setColumnAggregation(name, value)
  return api
}
function addAggregation(name: string, value: unknown) {
  if (!value)
    return api
  const aggregation = assertColumnAggregation(name)
  if (!aggregation.multiple)
    throw new Error(`Aggregation "${name}" of Element sap.ui.table.Column#${getId()} is not multiple; use setAggregation`)
  if (name === 'multiLabels')
    addMultiLabel(value)
  else if (name === 'customData')
    addCustomData(value as Ui5TableColumnCustomData)
  else
    addAdditionalAggregation(name, value)
  return api
}
function insertAggregation(name: string, value: unknown, index: number) {
  if (!value)
    return api
  const aggregation = assertColumnAggregation(name)
  if (!aggregation.multiple)
    throw new Error(`Aggregation "${name}" of Element sap.ui.table.Column#${getId()} is not multiple; use setAggregation`)
  if (name === 'multiLabels')
    insertMultiLabel(value, index)
  else if (name === 'customData')
    insertCustomData(value as Ui5TableColumnCustomData, index)
  else
    addAdditionalAggregation(name, value, index)
  return api
}
function removeAggregation(name: string, value: unknown) {
  const aggregation = assertColumnAggregation(name)
  if (!aggregation.multiple)
    throw new Error(`Aggregation "${name}" of Element sap.ui.table.Column#${getId()} is not multiple; use setAggregation`)
  if (name === 'multiLabels')
    return removeMultiLabel(value as Ui5TableMultiLabel | number)
  if (name === 'customData')
    return removeCustomData(value as Ui5TableColumnCustomData | number | string)
  return removeAdditionalAggregation(name, value)
}
function removeAllAggregation(name: string) {
  const aggregation = assertColumnAggregation(name)
  if (!aggregation.multiple)
    throw new Error(`Aggregation "${name}" of Element sap.ui.table.Column#${getId()} is not multiple; use setAggregation`)
  if (name === 'multiLabels')
    return removeAllMultiLabels()
  if (name === 'customData')
    return removeAllCustomData()
  return removeAllAdditionalAggregation(name)
}
function destroyAggregation(name: string) {
  assertColumnAggregation(name)
  switch (name) {
    case 'label': return destroyLabel()
    case 'multiLabels': return destroyMultiLabels()
    case 'customData': return destroyCustomData()
    case 'template': return destroyTemplate()
    case 'creationTemplate': return destroyCreationTemplate()
    case 'menu': return destroyMenu()
    case '_action': return destroyAction()
    case 'tooltip': return destroyTooltip()
    default: return destroyAdditionalAggregation(name)
  }
  return api
}
function indexOfAggregation(name: string, value: unknown) {
  const aggregation = assertColumnAggregation(name)
  if (!aggregation.multiple)
    return -2
  if (name === 'multiLabels')
    return indexOfMultiLabel(value as Ui5TableMultiLabel)
  if (name === 'customData')
    return indexOfCustomData(value as Ui5TableColumnCustomData)
  const values = getAdditionalAggregation(name)
  return Array.isArray(values) ? values.indexOf(value) : -2
}
function assertColumnAggregation(name: string) {
  const aggregation = ui5TableColumnMetadata.getAllAggregations()[name] ?? ui5TableColumnMetadata.getAllPrivateAggregations()[name]
  if (!aggregation)
    throw new Error(`Aggregation "${name}" does not exist in Element sap.ui.table.Column#${getId()}`)
  return aggregation
}
function getColumnAggregationValue(name: string) {
  switch (name) {
    case 'label': return getLabel()
    case 'multiLabels': return getMultiLabels()
    case 'customData': return getCustomData()
    case 'template': return getTemplate()
    case 'creationTemplate': return getCreationTemplate()
    case 'menu': return getColumnValue('menu')
    case '_action': return getColumnValue('_action')
    case 'tooltip': return getTooltip()
    default: return getAdditionalAggregation(name)
  }
}
function setColumnAggregation(name: string, value: unknown) {
  switch (name) {
    case 'label':
      setLabel(value as Ui5TableLabel | null)
      break
    case 'multiLabels': {
      const previous = getMultiLabels()
      const next = Array.isArray(value) ? value as Ui5TableMultiLabel[] : []
      previous.filter(label => !next.includes(label)).forEach(label => setManagedAggregationParent(label, null))
      next.filter(label => !previous.includes(label)).forEach(label => setManagedAggregationParent(label, api))
      local.multiLabels = next
      break
    }
    case 'customData': {
      const previous = getCustomData()
      const next = Array.isArray(value) ? value as Ui5TableColumnCustomData[] : []
      previous.filter(item => !next.includes(item)).forEach(item => setManagedAggregationParent(item, null))
      next.filter(item => !previous.includes(item)).forEach(item => setManagedAggregationParent(item, api))
      customDataItems.value = next
      break
    }
    case 'template':
      setTemplate(value as string | null)
      break
    case 'creationTemplate':
      setCreationTemplate(value as Ui5TableColumnDefinition['creationCell'] | null)
      break
    case 'menu':
      setMenu(value)
      break
    case '_action': {
      const previous = getColumnValue('_action')
      if (previous !== value) {
        setManagedAggregationParent(previous, null)
        setManagedAggregationParent(value, api)
      }
      local._action = value
      break
    }
    case 'tooltip':
      setTooltip(value as Ui5ElementTooltip)
      break
    default: setAdditionalAggregation(name, value)
  }
}
function getReactiveLabel(): Ui5TableLabel | null {
  return Object.hasOwn(local, 'label') ? local.label ?? null : propLabel.value
}
function getLabel(): Ui5TableLabel | null {
  const label = getReactiveLabel()
  return label && typeof label === 'object' ? toRaw(label) : label ?? null
}
function getColumnValue(name: keyof Ui5TableColumnDefinition) {
  if (name === 'filterType')
    return definition.value.filterType && typeof definition.value.filterType === 'object' ? toRaw(definition.value.filterType) : definition.value.filterType
  const value = Object.hasOwn(local, name) ? local[name] : definition.value[name]
  if ((columnManagedPropertyNames as readonly string[]).includes(name)) {
    const propertyName = name as Ui5TableColumnManagedPropertyName
    return value ?? columnManagedPropertyDefaults[propertyName]
  }
  return value && typeof value === 'object' ? toRaw(value) : value
}
function normalizeFilterType(value: unknown) {
  const resolved = resolveUi5FilterType(value)
  if (typeof value === 'string' && !resolved)
    console.error('The filter type is not an instance of sap.ui.model.Type! Ignoring the filter type!')
  return resolved ?? null
}
function setColumnValue(name: keyof Ui5TableColumnDefinition, value: unknown) {
  const normalizedValue = name === 'filterType'
    ? normalizeFilterType(value)
    : (columnManagedPropertyNames as readonly string[]).includes(name)
        ? normalizeManagedColumnProperty(name as Ui5TableColumnManagedPropertyName, value)
        : value
  ;(local as Record<string, unknown>)[name] = normalizedValue
  return api
}
function normalizeManagedColumnProperty(name: Ui5TableColumnManagedPropertyName, value: unknown) {
  const propertyType = columnManagedPropertyTypes[name]
  let normalizedValue = value ?? columnManagedPropertyDefaults[name]
  if (normalizedValue instanceof String)
    normalizedValue = normalizedValue.valueOf()
  if (normalizedValue == null)
    return normalizedValue

  const allowedEnumValues = columnEnumValues[name]
  if (allowedEnumValues) {
    if (typeof normalizedValue !== 'string' || !allowedEnumValues.includes(normalizedValue))
      invalidManagedColumnPropertyValue(name, normalizedValue, propertyType)
    return normalizedValue
  }

  switch (propertyType) {
    case 'string':
      return typeof normalizedValue === 'string' ? normalizedValue : String(normalizedValue)
    case 'boolean':
      if (typeof normalizedValue !== 'boolean')
        invalidManagedColumnPropertyValue(name, normalizedValue, propertyType)
      return normalizedValue
    case 'int':
      if (typeof normalizedValue !== 'number' || (!Number.isNaN(normalizedValue) && Math.floor(normalizedValue) !== normalizedValue))
        invalidManagedColumnPropertyValue(name, normalizedValue, propertyType)
      return normalizedValue
    case 'sap.ui.core.CSSSize':
      if (typeof normalizedValue !== 'string' || !isUi5CssSize(normalizedValue))
        invalidManagedColumnPropertyValue(name, normalizedValue, propertyType)
      return normalizedValue
    default:
      return normalizedValue
  }
}
function invalidManagedColumnPropertyValue(name: string, value: unknown, expectedType: string): never {
  throw new Error(`"${String(value)}" is of type ${typeof value}, expected ${expectedType} for property "${name}" of Element sap.ui.table.Column#${props.id ?? generatedId}`)
}
function assertManagedProperty(name: string): asserts name is Ui5TableColumnManagedPropertyName {
  if (!(columnManagedPropertyNames as readonly string[]).includes(name))
    throw new Error(`Property "${name}" does not exist in ${toString()}`)
}
function getProperty(name: Ui5TableColumnManagedPropertyName) {
  assertManagedProperty(name)
  return getColumnValue(name)
}
function setProperty(name: Ui5TableColumnManagedPropertyName, value: unknown) {
  assertManagedProperty(name)
  return setColumnValue(name, value)
}
function prop(name: string, value?: unknown) {
  const setting = ui5TableColumnMetadata.getAllSettings()[name]
  if (!setting)
    return undefined
  const suffix = name[0]!.toUpperCase() + name.slice(1)
  const getter = (api as Record<string, unknown>)[`get${suffix}`]
  if (arguments.length === 1)
    return typeof getter === 'function' ? getter() : undefined
  const setter = (api as Record<string, unknown>)[`set${suffix}`]
  if (typeof setter !== 'function')
    return undefined
  return (setter as (value: unknown) => unknown).call(api, value)
}
function updateColumnProperty(name: keyof Ui5TableColumnDefinition, value: unknown) {
  assertManagedProperty(name)
  setProperty(name, value)
}
function setCreationTemplate(template: Ui5TableColumnDefinition['creationCell'] | null) {
  const previous = getCreationTemplate()
  if (previous !== template) {
    setManagedAggregationParent(previous, null)
    setManagedAggregationParent(template, api)
  }
  local.creationCell = template ?? undefined
  return api
}
function getCreationTemplate() {
  return definition.value.creationCell ?? null
}
function destroyCreationTemplate() {
  destroyAggregationControl(getCreationTemplate())
  local.creationCell = undefined
  return api
}
function destroyTemplate() {
  destroyAggregationControl(getTemplate())
  local.template = null
  return api
}
function getMenu() {
  return getColumnValue('menu')
}
function setMenu(menu: unknown) {
  const previous = getMenu()
  if (previous !== menu) {
    setManagedAggregationParent(previous, null)
    setManagedAggregationParent(menu, api)
  }
  return setColumnValue('menu', menu)
}
function fieldHelpLabelText(label: unknown): string {
  if (typeof label === 'string' || typeof label === 'number')
    return String(label)
  if (typeof label !== 'object' || label === null)
    return ''
  const getText = (label as { getText?: unknown }).getText
  if (typeof getText === 'function') {
    const text = getText.call(label)
    return text == null ? '' : String(text)
  }
  return isVNode(label) ? ui5TableLabelText(label) : ''
}
function getFieldHelpInfo() {
  const column = definition.value
  const labels = column.multiLabels ?? []
  let headerLabel: unknown
  for (let index = labels.length - 1; index >= 0; index--) {
    const configuredSpan = column.headerSpan ?? 1
    const spanValue = Array.isArray(configuredSpan) ? configuredSpan[index] ?? 1 : String(configuredSpan).split(',')[index] ?? 1
    const span = Number.parseInt(String(spanValue), 10)
    if ((Number.isFinite(span) ? Math.max(1, span) : 1) === 1) {
      headerLabel = labels[index]
      break
    }
  }
  return { label: String(column.name || fieldHelpLabelText(headerLabel ?? column.label) || '') }
}
const generatedPropertyApi = Object.fromEntries(columnPropertyNames.flatMap((name) => {
  const suffix = name[0].toUpperCase() + name.slice(1)
  return [
    [`get${suffix}`, () => getColumnValue(name)],
    [`set${suffix}`, (value: unknown) => setColumnValue(name, value)],
  ]
}))
api = {
  data,
  clone,
  applySettings,
  addEventDelegate,
  removeEventDelegate,
  findAggregatedObjects,
  findElements,
  focus,
  isFocusable,
  isDestroyed,
  getOriginInfo,
  getFieldHelpDisplay,
  setFieldHelpDisplay,
  destroy,
  getLayoutData,
  setLayoutData,
  destroyLayoutData,
  getDependents,
  setDependents,
  addDependent,
  insertDependent,
  removeDependent,
  removeAllDependents,
  indexOfDependent,
  destroyDependents,
  getDragDropConfig,
  setDragDropConfig,
  addDragDropConfig,
  insertDragDropConfig,
  removeDragDropConfig,
  removeAllDragDropConfig,
  indexOfDragDropConfig,
  destroyDragDropConfig,
  ...generatedPropertyApi,
  bindProperty,
  unbindProperty,
  bindObject,
  unbindObject,
  bindContext,
  unbindContext,
  bindElement,
  unbindElement,
  getObjectBinding,
  getElementBinding,
  getBinding,
  getBindingInfo,
  getBindingPath,
  isBound,
  bindAggregation,
  unbindAggregation,
  getModel,
  setModel,
  hasModel,
  getOwnModels,
  getBindingContext,
  getBindingContextPath,
  setBindingContext,
  attachColumnMenuOpen,
  attachFormatError: (handler, listener) => attachEvent('formatError', handler, listener),
  detachFormatError: (handler, listener) => detachEvent('formatError', handler, listener),
  fireFormatError: (parameters = {}) => fireManagedEvent('formatError', parameters),
  attachModelContextChange: (handler, listener) => attachEvent('modelContextChange', handler, listener),
  detachModelContextChange: (handler, listener) => detachEvent('modelContextChange', handler, listener),
  fireModelContextChange: (parameters = {}) => fireManagedEvent('modelContextChange', parameters),
  attachParseError: (handler, listener) => attachEvent('parseError', handler, listener),
  detachParseError: (handler, listener) => detachEvent('parseError', handler, listener),
  fireParseError: (parameters = {}) => fireManagedEvent('parseError', parameters),
  attachValidationError: (handler, listener) => attachEvent('validationError', handler, listener),
  detachValidationError: (handler, listener) => detachEvent('validationError', handler, listener),
  fireValidationError: (parameters = {}) => fireManagedEvent('validationError', parameters),
  attachValidationSuccess: (handler, listener) => attachEvent('validationSuccess', handler, listener),
  detachValidationSuccess: (handler, listener) => detachEvent('validationSuccess', handler, listener),
  fireValidationSuccess: (parameters = {}) => fireManagedEvent('validationSuccess', parameters),
  detachColumnMenuOpen,
  fireColumnMenuOpen,
  attachEvent,
  attachEventOnce,
  detachEvent,
  fireEvent,
  hasListeners: (eventId: string) => Boolean(eventHandlers.get(eventId)?.length),
  addAggregation,
  addCustomData,
  destroyCustomData,
  getCustomData,
  indexOfCustomData,
  insertCustomData,
  removeAllCustomData,
  removeCustomData,
  destroyAggregation,
  getAggregation,
  indexOfAggregation,
  insertAggregation,
  removeAggregation,
  removeAllAggregation,
  setAggregation,
  addMultiLabel,
  destroyMultiLabels,
  getMultiLabels,
  indexOfMultiLabel,
  insertMultiLabel,
  removeAllMultiLabels,
  removeMultiLabel,
  destroyLabel,
  destroyMenu,
  getAssociation,
  getHeaderMenu,
  getLabel,
  autoResize,
  filter,
  getFieldHelpInfo,
  getId,
  getInterface,
  getIndex,
  getParent,
  getProperty,
  prop,
  isFilterableByMenu,
  isGroupableByMenu,
  isSortableByMenu,
  openColumnMenu,
  setDefaultFilterOperator,
  setFilterOperator,
  getCreationTemplate,
  getTemplate,
  getMenu,
  setMenu,
  destroyCreationTemplate,
  setCreationTemplate,
  setAssociation,
  setHeaderMenu,
  destroyTemplate,
  destroyTooltip,
  getMetadata,
  getTooltip,
  getTooltip_AsString,
  getTooltip_Text,
  isA,
  setFilterType,
  setFilterValue,
  setLabel,
  setProperty,
  setSortOrder,
  setSorted,
  setTemplate,
  setTooltip,
  setVisible,
  toString,
  shouldRender,
  sort,
  toggleSort,
}
columnAggregationOwner = api
setManagedAggregationParent(getLabel(), api)
getMultiLabels().forEach(label => setManagedAggregationParent(label, api))
setManagedAggregationParent(getMenu(), api)
withUi5ManagedObjectFallbacks(api, ui5TableColumnMetadata, { instance: getCurrentInstance() })
defineExpose(api)
</script>

<!-- eslint-disable vue/valid-template-root -->
<template />
