<script setup lang="ts">
import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { Ui5CustomData, Ui5CustomDataSettings } from './ui5CustomData'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5BusyIndicatorSize, Ui5EventDelegate, Ui5FieldGroupControlHandle } from './ui5InputBase'
import type { Ui5PullToRefreshBrowserEventHandler, Ui5PullToRefreshEvent, Ui5PullToRefreshEventBase, Ui5PullToRefreshEventHandler, Ui5PullToRefreshEventHandlerArgs, Ui5PullToRefreshGenericEventHandler, Ui5PullToRefreshProperty, Ui5PullToRefreshProps, Ui5PullToRefreshPublicApi, Ui5PullToRefreshValidateFieldGroupEventHandler } from './ui5PullToRefresh'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { useUi5ModelContext } from '@ui5-vue/core/ui5ModelContext'
import { computed, getCurrentInstance, onBeforeUnmount, onBeforeUpdate, onMounted, onUpdated, ref, shallowRef, toRaw, useId, watch } from 'vue'
import Ui5BusyIndicator from './Ui5BusyIndicator.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { createUi5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import { Ui5CustomData as Ui5CustomDataClass } from './ui5CustomData'
import { getTooltipAsString, getTooltipText } from './ui5ElementTooltip'
import Ui5Image from './Ui5Image.vue'
import Ui5LocalBusyIndicator from './Ui5LocalBusyIndicator.vue'
import { getUi5SapMMessage } from './ui5ObjectStatusLocale'
import { getUi5PullToRefreshMessage } from './ui5PullToRefreshMessages'
import { ui5PullToRefreshMetadata } from './ui5PullToRefreshMetadata'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5PullToRefreshProps>(), {
  busy: false,
  busyIndicatorDelay: 1000,
  busyIndicatorSize: 'Medium',
  description: null,
  showIcon: false,
  customIcon: null,
  iconDensityAware: true,
  visible: true,
  tooltip: null,
  touchMode: undefined,
  controls: undefined,
  customData: () => [],
  fieldGroupIds: () => [],
})
const emit = defineEmits<{
  'update:busy': [value: boolean]
  'update:busyIndicatorDelay': [value: number]
  'update:busyIndicatorSize': [value: Ui5BusyIndicatorSize]
  'update:description': [value: string | null]
  'update:showIcon': [value: boolean]
  'update:customIcon': [value: string | null]
  'update:iconDensityAware': [value: boolean]
  'update:visible': [value: boolean]
  'update:tooltip': [value: Ui5ElementTooltip]
  'update:customData': [value: Ui5CustomData[]]
  'update:fieldGroupIds': [value: string[]]
  'validateFieldGroup': [fieldGroupIds: string[]]
  'refresh': [event: Ui5PullToRefreshEvent]
  'formatError': [event: Ui5PullToRefreshEventBase]
  'parseError': [event: Ui5PullToRefreshEventBase]
  'validationError': [event: Ui5PullToRefreshEventBase]
  'validationSuccess': [event: Ui5PullToRefreshEventBase]
  'modelContextChange': [event: Ui5PullToRefreshEventBase]
}>()
// Dynamic dispatch for event names computed at runtime (typed emit cannot express a union name).
const emitDynamic = emit as unknown as (event: string, ...args: unknown[]) => void
const generatedId = useId()
const instance = getCurrentInstance()
const id = computed(() => props.id || `ui5-pull-to-refresh-${generatedId}`)
const root = ref<HTMLElement | null>(null)
const placeholder = ref<HTMLElement | null>(null)
const destroyed = ref(false)
const busy = ref(props.busy)
const busyIndicatorDelay = ref(props.busyIndicatorDelay)
const busyIndicatorSize = ref<Ui5BusyIndicatorSize>(props.busyIndicatorSize)
const busyIndicatorVisible = ref(false)
const description = ref(props.description)
const showIcon = ref(props.showIcon)
const customIcon = ref(props.customIcon)
const iconDensityAware = ref(props.iconDensityAware)
const visible = ref(props.visible)
const tooltip = shallowRef<Ui5ElementTooltip>(toRawTooltip(props.tooltip ?? null))
const customDataItems = shallowRef<Ui5CustomData[]>([])
const fieldGroupIds = ref([...props.fieldGroupIds])
const textSelectionAllowed = ref(true)
interface PullToRefreshEventRegistration {
  handler: Ui5PullToRefreshGenericEventHandler
  data?: unknown
  listener?: unknown
  once: boolean
  originalHandler: Ui5PullToRefreshGenericEventHandler
  originalListener?: unknown
}
const eventProviderHandlers = new Map<string, PullToRefreshEventRegistration[]>()
interface PullToRefreshBrowserEventBinding {
  eventType: string
  eventNames: string[]
  handler: Ui5PullToRefreshBrowserEventHandler
  listener: unknown
  proxy: EventListener
}
interface PullToRefreshEventDelegateRegistration {
  delegate: Ui5EventDelegate
  listener: unknown
  nativeListeners: Array<{ type: string, handler: EventListener }>
}
const browserEventBindings: PullToRefreshBrowserEventBinding[] = []
const eventDelegateRegistrations: PullToRefreshEventDelegateRegistration[] = []
let browserEventElement: HTMLElement | null = null
let busyIndicatorTimeout: ReturnType<typeof setTimeout> | undefined
const customDataRevision = ref(0)
const customDataUnsubscribes = new Map<Ui5CustomData, () => void>()
const tooltipText = computed(() => getTooltipText(tooltip.value))
const touchMode = computed(() => props.touchMode ?? (typeof navigator !== 'undefined' && navigator.maxTouchPoints > 0))
const state = ref<'normal' | 'release' | 'loading'>('normal')
const customStyleClasses = ref<string[]>([])
const modelContext = useUi5ModelContext()
const localeLanguage = useUi5LocaleLanguage()
const refreshText = computed(() => getUi5SapMMessage(localeLanguage.value, state.value === 'loading'
  ? 'PULL2REFRESH_LOADING'
  : state.value === 'release'
    ? 'PULL2REFRESH_RELEASE'
    : touchMode.value
      ? 'PULL2REFRESH_PULLDOWN'
      : 'PULL2REFRESH_REFRESH'))
const loadingDescription = computed(() => state.value !== 'loading'
  ? description.value
  : touchMode.value
    ? getUi5SapMMessage(localeLanguage.value, 'PULL2REFRESH_LOADING_LONG')
    : '')
const styleClasses = computed(() => ['sapMPullDown', touchMode.value ? 'sapMPullDownTouch' : 'sapMPullDownNontouch', state.value === 'release' && 'sapMFlip', state.value === 'loading' && 'sapMLoading', showIcon.value && !customIcon.value && 'sapMPullDownLogo', ...customStyleClasses.value])
const customDataDomAttributes = computed(() => {
  void customDataRevision.value
  const attributes: Record<string, string> = {}
  for (const item of customDataItems.value) {
    const key = item.getKey()
    const value = item.getValue()
    if (!item.getWriteToDom() || typeof key !== 'string' || typeof value !== 'string')
      continue
    const isFastNavigationData = key === 'sap-ui-fastnavgroup'
    if ((!/^[-\w.]+$/.test(key) || key.includes(':')) && !isFastNavigationData)
      continue
    if (key.startsWith('sap-ui') && !isFastNavigationData)
      continue
    attributes[`data-${key}`] = isFastNavigationData ? (/^\s*(?:x|true)\s*$/i.test(value) ? 'true' : 'false') : value
  }
  return attributes
})
let api!: Ui5PullToRefreshPublicApi
const controlStyleClassApi = createUi5ControlStyleClassApi(
  () => customStyleClasses.value,
  (value) => { customStyleClasses.value = value },
  () => root.value,
  () => api,
)
watch(() => props.description, value => description.value = value)
watch(() => props.busy, value => busy.value = value)
watch(() => props.busyIndicatorDelay, value => busyIndicatorDelay.value = value)
watch(() => props.busyIndicatorSize, value => busyIndicatorSize.value = value)
watch(() => props.showIcon, value => showIcon.value = value)
watch(() => props.customIcon, value => customIcon.value = value)
watch(() => props.iconDensityAware, value => iconDensityAware.value = value)
watch(() => props.visible, value => visible.value = value)
watch(() => props.tooltip, value => tooltip.value = toRawTooltip(value ?? null))
watch(() => props.customData, value => syncCustomData(value ?? []))
watch(() => props.fieldGroupIds, value => fieldGroupIds.value = [...(value ?? [])])

function toRawTooltip(value: Ui5ElementTooltip): Ui5ElementTooltip {
  return value && typeof value === 'object' ? toRaw(value) : value
}

function getProperty(name: Ui5PullToRefreshProperty) {
  return ({ busy: busy.value, busyIndicatorDelay: busyIndicatorDelay.value, busyIndicatorSize: busyIndicatorSize.value, description: description.value, showIcon: showIcon.value, customIcon: customIcon.value, iconDensityAware: iconDensityAware.value, visible: visible.value, fieldGroupIds: [...fieldGroupIds.value] })[name]
}
function setProperty(name: Ui5PullToRefreshProperty, value: string | number | boolean | string[] | null) {
  if ((name === 'busyIndicatorDelay' && (typeof value !== 'number' || !Number.isInteger(value)))
    || (name === 'busyIndicatorSize' && !['Small', 'Medium', 'Large', 'Auto', 'Section'].includes(String(value)))) {
    throw new TypeError(`Invalid value for sap.m.PullToRefresh#${name}`)
  }
  const nextValue = name === 'busy' || name === 'showIcon' || name === 'iconDensityAware' || name === 'visible' ? Boolean(value) : name === 'fieldGroupIds' ? Array.isArray(value) ? [...value] : [] : value
  const currentValue = getProperty(name)
  const unchanged = Array.isArray(nextValue) && Array.isArray(currentValue)
    ? nextValue.length === currentValue.length && nextValue.every((group, index) => group === currentValue[index])
    : Object.is(currentValue, nextValue)
  if (unchanged)
    return api
  if (name === 'busy')
    busy.value = nextValue as boolean
  else if (name === 'busyIndicatorDelay')
    busyIndicatorDelay.value = nextValue as number
  else if (name === 'busyIndicatorSize')
    busyIndicatorSize.value = nextValue as Ui5BusyIndicatorSize
  else if (name === 'description')
    description.value = nextValue as string | null
  else if (name === 'showIcon')
    showIcon.value = nextValue as boolean
  else if (name === 'customIcon')
    customIcon.value = nextValue as string | null
  else if (name === 'iconDensityAware')
    iconDensityAware.value = nextValue as boolean
  else if (name === 'visible')
    visible.value = nextValue as boolean
  else if (name === 'fieldGroupIds')
    fieldGroupIds.value = nextValue as string[]
  emit(`update:${name}` as never, nextValue as never)
  return api
}
function scheduleBusyIndicator() {
  if (busyIndicatorTimeout)
    clearTimeout(busyIndicatorTimeout)
  busyIndicatorTimeout = undefined
  busyIndicatorVisible.value = false
  if (!busy.value)
    return
  const delay = Math.max(0, busyIndicatorDelay.value)
  if (delay === 0) {
    busyIndicatorVisible.value = true
    return
  }
  busyIndicatorTimeout = setTimeout(() => {
    busyIndicatorTimeout = undefined
    if (busy.value)
      busyIndicatorVisible.value = true
  }, delay)
}
watch([busy, busyIndicatorDelay], scheduleBusyIndicator, { immediate: true })
function setTooltip(value: Ui5ElementTooltip) {
  const nextValue = toRawTooltip(value)
  if (Object.is(tooltip.value, nextValue))
    return api
  tooltip.value = nextValue
  emit('update:tooltip', nextValue)
  return api
}
function normalizeCustomData(value: Ui5CustomData | Ui5CustomDataSettings) {
  const rawValue = toRaw(value)
  return rawValue instanceof Ui5CustomDataClass ? rawValue : new Ui5CustomDataClass(rawValue)
}
function syncCustomData(values: Array<Ui5CustomData | Ui5CustomDataSettings>) {
  const nextItems = values.map(normalizeCustomData)
  if (new Set(nextItems).size !== nextItems.length)
    throw new Error('An object cannot be aggregated twice by sap.m.PullToRefresh')
  for (const item of nextItems) {
    const parent = item.getParent()
    if (parent && parent !== api)
      throw new Error(`CustomData#${item.getId()} already belongs to another parent`)
  }
  for (const [item, unsubscribe] of customDataUnsubscribes) {
    if (nextItems.includes(item))
      continue
    unsubscribe()
    customDataUnsubscribes.delete(item)
    item.setParent(null)
  }
  customDataItems.value = nextItems
  for (const item of nextItems) {
    item.setParent(api)
    if (!customDataUnsubscribes.has(item))
      customDataUnsubscribes.set(item, item.onChange(() => customDataRevision.value++))
  }
  customDataRevision.value++
}
function publishCustomData(values: Ui5CustomData[]) {
  syncCustomData(values)
  emit('update:customData', [...customDataItems.value])
}
function getCustomData() {
  return [...customDataItems.value]
}
function addCustomData(value: Ui5CustomData | Ui5CustomDataSettings) {
  const item = normalizeCustomData(value)
  publishCustomData([...customDataItems.value.filter(existing => existing !== item), item])
  return api
}
function insertCustomData(value: Ui5CustomData | Ui5CustomDataSettings, index: number) {
  const item = normalizeCustomData(value)
  const next = customDataItems.value.filter(existing => existing !== item)
  next.splice(Math.max(0, Math.min(next.length, Math.trunc(index) || 0)), 0, item)
  publishCustomData(next)
  return api
}
function indexOfCustomData(value: Ui5CustomData | string) {
  const rawValue = typeof value === 'string' ? value : toRaw(value)
  return customDataItems.value.findIndex(item => item === rawValue || item.getId() === rawValue)
}
function removeCustomData(value: Ui5CustomData | string | number) {
  const index = typeof value === 'number' ? value : indexOfCustomData(value)
  if (index < 0 || index >= customDataItems.value.length)
    return null
  const next = [...customDataItems.value]
  const [removed] = next.splice(index, 1)
  publishCustomData(next)
  return removed ?? null
}
function removeAllCustomData() {
  const removed = [...customDataItems.value]
  publishCustomData([])
  return removed
}
function destroyCustomData() {
  for (const item of [...customDataItems.value])
    item.destroy()
  return api
}
function setData(key: string, value: unknown, writeToDom = false) {
  const existing = customDataItems.value.find(item => item.getKey() === key)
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
function data(...args: unknown[]): Record<string, unknown> | unknown | null | Ui5PullToRefreshPublicApi {
  if (args.length === 0) {
    const result: Record<string, unknown> = {}
    for (const item of customDataItems.value)
      result[String(item.getKey())] = item.getValue()
    return result
  }
  if (args.length === 1) {
    const [argument] = args
    if (argument === null) {
      destroyCustomData()
      return api
    }
    if (typeof argument === 'string') {
      const item = customDataItems.value.find(candidate => candidate.getKey() === argument)
      return item ? item.getValue() : null
    }
    if (argument && typeof argument === 'object' && !Array.isArray(argument)) {
      for (const [key, value] of Object.entries(argument))
        setData(key, value)
      return api
    }
    throw new TypeError(`data() expects a key, a data object, or null for sap.m.PullToRefresh#${id.value}`)
  }
  if ((args.length === 2 || args.length === 3) && typeof args[0] === 'string')
    return setData(args[0], args[1], args.length === 3 ? Boolean(args[2]) : false)
  throw new TypeError(`data() expects a key/value pair for sap.m.PullToRefresh#${id.value}`)
}
function getAggregation(name: 'tooltip' | 'customData') {
  if (name === 'tooltip')
    return tooltip.value
  return [...customDataItems.value]
}
function setAggregation(name: 'tooltip' | 'customData', value: Ui5ElementTooltip | Array<Ui5CustomData | Ui5CustomDataSettings>) {
  if (name === 'tooltip')
    return setTooltip(value as Ui5ElementTooltip)
  throw new Error(`Aggregation "${name}" is multiple and cannot be set on sap.m.PullToRefresh`)
}
function destroyAggregation(name: 'tooltip' | 'customData') {
  if (name === 'customData')
    return destroyCustomData()
  if (name !== 'tooltip')
    throw new Error(`Aggregation "${name}" does not exist in sap.m.PullToRefresh`)
  const current = tooltip.value
  setTooltip(null)
  if (current && typeof current === 'object')
    current.destroy?.()
  return api
}
function createEvent(eventId: string, parameters: Record<string, unknown>) {
  const frozenParameters = Object.freeze({ ...parameters })
  let defaultPrevented = false
  let bubblingCancelled = false
  const event = {
    type: eventId,
    target: api,
    parameters: frozenParameters,
    getId: () => eventId,
    getSource: () => api,
    getParameter: (name: string) => frozenParameters[name],
    getParameters: () => frozenParameters,
    get defaultPrevented() { return defaultPrevented },
    preventDefault: () => { defaultPrevented = true },
    cancelBubble: () => { bubblingCancelled = true },
  }
  return { event, isBubblingCancelled: () => bubblingCancelled }
}
function normalizeEventId(eventId: string) {
  if (typeof eventId !== 'string' || !eventId)
    throw new TypeError('EventProvider event id must be a non-empty string')
  return eventId
}
function normalizeEventRegistration(args: Ui5PullToRefreshEventHandlerArgs) {
  const [first, second, third] = args
  const handler = (typeof first === 'function' ? first : second) as Ui5PullToRefreshGenericEventHandler
  const data = typeof first === 'function' ? undefined : first
  const listener = (typeof first === 'function' ? second : third) as unknown
  if (typeof handler !== 'function')
    throw new TypeError('EventProvider handler must be a function')
  if (listener && typeof listener !== 'object')
    throw new TypeError('EventProvider listener must be an object')
  return { handler, data, listener: listener === api ? undefined : listener }
}
function registerEventHandler(eventId: string, args: Ui5PullToRefreshEventHandlerArgs, once: boolean) {
  normalizeEventId(eventId)
  const registration = normalizeEventRegistration(args)
  const entry: PullToRefreshEventRegistration = {
    ...registration,
    once,
    originalHandler: registration.handler,
    originalListener: registration.listener,
  }
  const handlers = eventProviderHandlers.get(eventId) ?? []
  handlers.push(entry)
  eventProviderHandlers.set(eventId, handlers)
  return api
}
function attachEvent<TListener = unknown>(eventId: string, ...args: Ui5PullToRefreshEventHandlerArgs<TListener>) {
  return registerEventHandler(eventId, args as Ui5PullToRefreshEventHandlerArgs, false)
}
function attachEventOnce<TListener = unknown>(eventId: string, ...args: Ui5PullToRefreshEventHandlerArgs<TListener>) {
  return registerEventHandler(eventId, args as Ui5PullToRefreshEventHandlerArgs, true)
}
function detachEvent<TListener = unknown>(eventId: string, handler: Ui5PullToRefreshGenericEventHandler<TListener>, listener?: TListener) {
  normalizeEventId(eventId)
  if (typeof handler !== 'function')
    throw new TypeError('EventProvider handler must be a function')
  if (listener && typeof listener !== 'object')
    throw new TypeError('EventProvider listener must be an object')
  const normalizedListener = listener === api ? undefined : listener
  const handlers = eventProviderHandlers.get(eventId)
  const index = handlers?.findIndex(entry => !entry.once && entry.handler === handler && entry.listener === normalizedListener) ?? -1
  const onceIndex = index < 0
    ? handlers?.findIndex(entry => entry.once && entry.originalHandler === handler && entry.originalListener === normalizedListener) ?? -1
    : -1
  const removeIndex = index >= 0 ? index : onceIndex
  if (handlers && removeIndex >= 0) {
    handlers.splice(removeIndex, 1)
    if (!handlers.length)
      eventProviderHandlers.delete(eventId)
  }
  return api
}
function dispatchEventHandlers(eventId: string, event: Ui5PullToRefreshEventBase) {
  const handlers = eventProviderHandlers.get(eventId)
  if (!handlers)
    return
  for (const entry of [...handlers]) {
    if (entry.once) {
      const current = eventProviderHandlers.get(eventId)
      const index = current?.indexOf(entry) ?? -1
      if (current && index >= 0) {
        current.splice(index, 1)
        if (!current.length)
          eventProviderHandlers.delete(eventId)
      }
    }
    const result = entry.handler.call(entry.listener || api, event, entry.data)
    if (result && (typeof result === 'object' || typeof result === 'function')) {
      const then = (result as { then?: unknown }).then
      const catchRejected = (result as { catch?: (onRejected: (reason: unknown) => void) => unknown }).catch
      if (typeof then === 'function' && typeof catchRejected === 'function') {
        catchRejected.call(result, (error: unknown) => {
          console.error(`EventProvider.fireEvent: Event Listener for event '${eventId}' failed during execution.`, error)
        })
      }
    }
  }
}
function fireEvent(eventId: string, parametersOrAllowPreventDefault?: Record<string, unknown> | boolean, allowPreventDefaultOrBubbling = false, enableEventBubbling = false): Ui5PullToRefreshPublicApi | boolean {
  normalizeEventId(eventId)
  const parameters = typeof parametersOrAllowPreventDefault === 'boolean' || parametersOrAllowPreventDefault == null ? {} : parametersOrAllowPreventDefault
  if (typeof parameters !== 'object' || Array.isArray(parameters))
    throw new TypeError('EventProvider parameters must be an object')
  const allowPreventDefault = typeof parametersOrAllowPreventDefault === 'boolean' ? parametersOrAllowPreventDefault : allowPreventDefaultOrBubbling
  const bubbling = typeof parametersOrAllowPreventDefault === 'boolean' ? allowPreventDefaultOrBubbling : enableEventBubbling
  const { event, isBubblingCancelled } = createEvent(eventId, parameters)
  dispatchEventHandlers(eventId, event)
  if (eventId === 'refresh')
    emit('refresh', event as Ui5PullToRefreshEvent)
  else if (eventId === 'validateFieldGroup')
    emit('validateFieldGroup', [...(parameters.fieldGroupIds as string[] ?? [])])
  else if (eventId === 'formatError' || eventId === 'parseError' || eventId === 'validationError' || eventId === 'validationSuccess' || eventId === 'modelContextChange')
    emitDynamic(eventId, event)
  const parent = getParent() as (Ui5PullToRefreshPublicApi & { fireEvent?: Ui5PullToRefreshPublicApi['fireEvent'] }) | null
  if (bubbling && !isBubblingCancelled() && parent?.fireEvent) {
    const parentResult = parent.fireEvent(eventId, parameters, allowPreventDefault, true)
    if (allowPreventDefault && parentResult === false)
      event.preventDefault()
  }
  return allowPreventDefault ? !event.defaultPrevented : api
}
function hasListeners(eventId: string) {
  normalizeEventId(eventId)
  return Boolean(eventProviderHandlers.get(eventId)?.length)
}
type PullToRefreshManagedObjectEventName = 'formatError' | 'parseError' | 'validationError' | 'validationSuccess' | 'modelContextChange'
function attachManagedObjectEvent(eventId: PullToRefreshManagedObjectEventName, ...args: Ui5PullToRefreshEventHandlerArgs) {
  return attachEvent(eventId, ...args)
}
function detachManagedObjectEvent(eventId: PullToRefreshManagedObjectEventName, handler: Ui5PullToRefreshGenericEventHandler, listener?: unknown) {
  return detachEvent(eventId, handler, listener)
}
function fireManagedObjectEvent(eventId: PullToRefreshManagedObjectEventName, parameters: Record<string, unknown> = {}) {
  return fireEvent(eventId, parameters) as Ui5PullToRefreshPublicApi
}
function fireRefresh() {
  fireEvent('refresh')
  return api
}
function requestRefresh() {
  if (state.value === 'loading')
    return api
  state.value = 'loading'
  if (touchMode.value && root.value)
    root.value.style.marginTop = ''
  return fireRefresh()
}
function attachRefresh(...args: [Ui5PullToRefreshEventHandler, unknown?] | [unknown, Ui5PullToRefreshEventHandler, unknown?]) {
  return attachEvent('refresh', ...args as Ui5PullToRefreshEventHandlerArgs)
}
function detachRefresh(handler: Ui5PullToRefreshEventHandler, listener?: unknown) {
  return detachEvent('refresh', handler as Ui5PullToRefreshGenericEventHandler, listener)
}
function getFieldGroupIds() {
  return [...fieldGroupIds.value]
}
function setFieldGroupIds(value: string[]) {
  setProperty('fieldGroupIds', value)
  return api
}
function matchesFieldGroupIds(groups: string[], value?: string | string[]) {
  const requested = typeof value === 'string' ? value ? value.split(',') : [] : value
  if (Array.isArray(requested))
    return requested.every(group => groups.includes(group))
  return groups.length > 0
}
function checkFieldGroupIds(value?: string | string[]) {
  return matchesFieldGroupIds(fieldGroupIds.value, value)
}
function getControlsByFieldGroupId(value?: string | string[]): Ui5FieldGroupControlHandle[] {
  const descendants = root.value?.querySelectorAll<HTMLElement>('[data-ui5-field-group-ids]') ?? []
  return [...descendants].flatMap((element) => {
    const getIds = () => element.dataset.ui5FieldGroupIds?.split(',') ?? []
    if (!matchesFieldGroupIds(getIds(), value))
      return []
    return [{
      getId: () => element.id,
      getDomRef: () => element,
      getFieldGroupIds: getIds,
      checkFieldGroupIds: (ids?: string | string[]) => matchesFieldGroupIds(getIds(), ids),
    }]
  })
}
function fireValidateFieldGroup(ids: string[]) {
  const fieldIds = Object.freeze([...ids])
  fireEvent('validateFieldGroup', { fieldGroupIds: fieldIds })
  return api
}
function triggerValidateFieldGroup(ids: string[]) {
  fireValidateFieldGroup(ids)
  return api
}
function attachValidateFieldGroup(...args: [Ui5PullToRefreshValidateFieldGroupEventHandler, unknown?] | [unknown, Ui5PullToRefreshValidateFieldGroupEventHandler, unknown?]) {
  return attachEvent('validateFieldGroup', ...args as Ui5PullToRefreshEventHandlerArgs)
}
function detachValidateFieldGroup(handler: Ui5PullToRefreshValidateFieldGroupEventHandler, listener?: unknown) {
  return detachEvent('validateFieldGroup', handler as Ui5PullToRefreshGenericEventHandler, listener)
}
function handleFocusOut(event: FocusEvent) {
  const target = event.relatedTarget as Element | null
  if (target && root.value?.contains(target))
    return
  const nextGroups = target?.closest<HTMLElement>('[data-ui5-field-group-ids]')?.dataset.ui5FieldGroupIds?.split(',') ?? []
  const leavingGroups = fieldGroupIds.value.filter(group => !nextGroups.includes(group))
  if (leavingGroups.length)
    triggerValidateFieldGroup(leavingGroups)
}
function onSelectStart(event: Event) {
  if (!textSelectionAllowed.value) {
    event.preventDefault()
    event.stopPropagation()
  }
}
function allowTextSelection(allow: boolean) {
  textSelectionAllowed.value = allow
  return api
}
function hide() {
  state.value = 'normal'
  resetPullDown()
}
function normalizedBrowserEventNames(eventType: string) {
  return eventType.trim().split(/\s+/).filter(Boolean)
}
function bindBrowserEvent(element: HTMLElement, binding: PullToRefreshBrowserEventBinding) {
  for (const eventName of binding.eventNames)
    element.addEventListener(eventName, binding.proxy)
}
function unbindBrowserEvent(element: HTMLElement, binding: PullToRefreshBrowserEventBinding) {
  for (const eventName of binding.eventNames)
    element.removeEventListener(eventName, binding.proxy)
}
function bindEventDelegate(element: HTMLElement, registration: PullToRefreshEventDelegateRegistration) {
  for (const eventName of Object.keys(registration.delegate)) {
    const method = registration.delegate[eventName]
    if (!/^on[a-z]/.test(eventName) || typeof method !== 'function')
      continue
    const type = eventName.slice(2).toLowerCase()
    const handler: EventListener = event => (method as (this: unknown, event: Event) => unknown).call(registration.listener, event)
    element.addEventListener(type, handler)
    registration.nativeListeners.push({ type, handler })
  }
}
function unbindEventDelegate(element: HTMLElement, registration: PullToRefreshEventDelegateRegistration) {
  for (const { type, handler } of registration.nativeListeners)
    element.removeEventListener(type, handler)
  registration.nativeListeners.length = 0
}
function rebindBrowserEvents(element: HTMLElement | null = root.value ?? placeholder.value) {
  if (browserEventElement === element)
    return
  if (browserEventElement) {
    for (const binding of browserEventBindings)
      unbindBrowserEvent(browserEventElement, binding)
    for (const registration of eventDelegateRegistrations)
      unbindEventDelegate(browserEventElement, registration)
  }
  browserEventElement = element
  if (browserEventElement) {
    for (const binding of browserEventBindings)
      bindBrowserEvent(browserEventElement, binding)
    for (const registration of eventDelegateRegistrations)
      bindEventDelegate(browserEventElement, registration)
  }
}
function attachBrowserEvent(eventType: string, handler: Ui5PullToRefreshBrowserEventHandler, listener?: unknown) {
  if (typeof eventType !== 'string' || !eventType || typeof handler !== 'function')
    return api
  const eventNames = normalizedBrowserEventNames(eventType)
  if (!eventNames.length)
    return api
  const context = listener || api
  const binding = {
    eventType,
    eventNames,
    handler,
    listener: context,
    proxy: (event: Event) => handler.call(context, event),
  }
  browserEventBindings.push(binding)
  const element = root.value ?? placeholder.value
  if (element && browserEventElement !== element)
    rebindBrowserEvents(element)
  else if (browserEventElement)
    bindBrowserEvent(browserEventElement, binding)
  return api
}
function detachBrowserEvent(eventType: string, handler: Ui5PullToRefreshBrowserEventHandler, listener?: unknown) {
  if (typeof eventType !== 'string' || !eventType || typeof handler !== 'function')
    return api
  const context = listener || api
  for (let index = browserEventBindings.length - 1; index >= 0; index--) {
    const binding = browserEventBindings[index]!
    if (binding.eventType !== eventType || binding.handler !== handler || binding.listener !== context)
      continue
    if (browserEventElement)
      unbindBrowserEvent(browserEventElement, binding)
    browserEventBindings.splice(index, 1)
  }
  return api
}
function addEventDelegate(delegate: Ui5EventDelegate, listener?: unknown) {
  if (!delegate || typeof delegate !== 'object')
    throw new TypeError('An event delegate object is required.')
  const registration = { delegate, listener: listener || delegate, nativeListeners: [] as Array<{ type: string, handler: EventListener }> }
  eventDelegateRegistrations.push(registration)
  if (browserEventElement)
    bindEventDelegate(browserEventElement, registration)
  return api
}
function removeEventDelegate(delegate: Ui5EventDelegate) {
  for (let index = eventDelegateRegistrations.length - 1; index >= 0; index--) {
    const registration = eventDelegateRegistrations[index]!
    if (registration.delegate !== delegate)
      continue
    if (browserEventElement)
      unbindEventDelegate(browserEventElement, registration)
    eventDelegateRegistrations.splice(index, 1)
  }
  return api
}
function fireRenderingDelegate(eventName: 'onBeforeRendering' | 'onAfterRendering') {
  for (const registration of [...eventDelegateRegistrations]) {
    const method = registration.delegate[eventName]
    if (typeof method === 'function')
      (method as (this: unknown) => unknown).call(registration.listener)
  }
}
function getAccessibilityInfo() {
  return {
    role: 'button' as const,
    description: [refreshText.value, description.value, tooltipText.value].filter(Boolean).join('. '),
    focusable: visible.value,
    enabled: visible.value,
    type: 'Pull To Refresh' as const,
  }
}
function intersectViewport(first: [number, number], second: [number, number]): [number, number] | null {
  if (second[0] > first[1] || first[0] > second[1])
    return null
  return [Math.max(first[0], second[0]), Math.min(first[1], second[1])]
}
function isFocusable() {
  const focusDomRef = root.value
  if (!focusDomRef || typeof window === 'undefined' || typeof document === 'undefined')
    return false

  let currentDomRef: Element = focusDomRef
  let viewportIntersectionX: [number, number] | null = null
  let viewportIntersectionY: [number, number] | null = null
  while (!viewportIntersectionX || !viewportIntersectionY) {
    const rect = currentDomRef.getBoundingClientRect()
    viewportIntersectionX = intersectViewport([0, window.innerWidth], [rect.x, rect.x + rect.width])
    viewportIntersectionY = intersectViewport([0, window.innerHeight], [rect.y, rect.y + rect.height])
    if (currentDomRef.assignedSlot)
      currentDomRef = currentDomRef.assignedSlot
    if (currentDomRef.parentElement) {
      currentDomRef = currentDomRef.parentElement
    }
    else if (currentDomRef.parentNode?.nodeType === Node.DOCUMENT_FRAGMENT_NODE) {
      currentDomRef = (currentDomRef.parentNode as ShadowRoot).host
    }
    else {
      break
    }
  }
  if (!viewportIntersectionX || !viewportIntersectionY || typeof document.elementsFromPoint !== 'function')
    return false

  const elements = document.elementsFromPoint(
    Math.floor((viewportIntersectionX[0] + viewportIntersectionX[1]) / 2),
    Math.floor((viewportIntersectionY[0] + viewportIntersectionY[1]) / 2),
  )
  const focusDomRefIndex = elements.findIndex(element => element.contains(focusDomRef))
  const blockLayerIndex = elements.findIndex(element => element.classList.contains('sapUiBLy') || element.classList.contains('sapUiBlockLayer'))
  if (blockLayerIndex !== -1 && focusDomRefIndex >= blockLayerIndex)
    return false

  const style = window.getComputedStyle(focusDomRef)
  const hasVisibleBox = style.display === 'contents' || focusDomRef.offsetWidth > 0 || focusDomRef.offsetHeight > 0
  const isVisible = hasVisibleBox && style.visibility !== 'hidden'
  const hasTabIndex = focusDomRef.tabIndex >= 0 && (!focusDomRef.hasAttribute('disabled') || focusDomRef.hasAttribute('tabindex'))
  return isVisible && hasTabIndex
}
function fireModelContextChange() {
  fireManagedObjectEvent('modelContextChange')
}
function getParent() {
  let parent = instance?.parent
  while (parent) {
    const exposed = parent.exposed as { getMetadata?: unknown } | null
    if (typeof exposed?.getMetadata === 'function')
      return exposed
    parent = parent.parent
  }
  return null
}
function activate(event: KeyboardEvent) {
  if (event.key === 'F5') {
    event.preventDefault()
    event.stopPropagation()
    if (!touchMode.value)
      requestRefresh()
  }
  else if (event.key === 'Shift' && state.value === 'release') {
    state.value = 'normal'
  }
  else if (event.key === 'Enter') {
    event.preventDefault()
    if (!event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey && fieldGroupIds.value.length)
      triggerValidateFieldGroup(fieldGroupIds.value)
    if (state.value === 'normal')
      requestRefresh()
  }
  else if (event.key === ' ') {
    event.preventDefault()
    if (state.value === 'normal')
      state.value = 'release'
  }
}
function deactivate(event: KeyboardEvent) {
  if (event.key === ' ' && state.value === 'release') {
    event.preventDefault()
    requestRefresh()
  }
}
let scrollContainer: HTMLElement | null = null
let startPoint: { x: number, y: number } | null = null
let pulling = false
function findScrollContainer(element: HTMLElement | null): HTMLElement | null {
  for (let current = element; current; current = current.parentElement) {
    if (current.classList.contains('sapMScrollCont') || current.classList.contains('sapMPageEnableScrolling'))
      return current
    const overflowY = typeof window !== 'undefined' ? window.getComputedStyle(current).overflowY : ''
    if (overflowY === 'auto' || overflowY === 'scroll' || overflowY === 'overlay')
      return current
  }
  return null
}
function resetPullDown() {
  if (!root.value || !scrollContainer || state.value === 'loading')
    return
  root.value.style.marginTop = `-${root.value.offsetHeight}px`
}
function onTouchStart(event: TouchEvent) {
  if (state.value === 'loading' || !scrollContainer || event.touches.length !== 1) {
    startPoint = null
    pulling = false
    return
  }
  const touch = event.touches[0]!
  startPoint = { x: touch.pageX, y: touch.pageY }
  pulling = false
}
function onTouchMove(event: TouchEvent) {
  if (!startPoint || !scrollContainer || !root.value || state.value === 'loading' || !event.touches[0])
    return
  const touch = event.touches[0]
  const dx = touch.pageX - startPoint.x
  const dy = touch.pageY - startPoint.y
  if (!pulling) {
    if (!dx && !dy)
      return
    if (Math.abs(dy) <= Math.abs(dx) || dy <= 0 || scrollContainer.scrollTop > 1) {
      startPoint = null
      return
    }
    pulling = true
  }
  const top = Math.min(20, dy - root.value.offsetHeight)
  root.value.style.marginTop = `${top}px`
  state.value = top > -1 ? 'release' : 'normal'
  if (event.cancelable)
    event.preventDefault()
}
function onTouchEnd() {
  if (pulling && state.value === 'release')
    requestRefresh()
  else
    resetPullDown()
  startPoint = null
  pulling = false
}
function attachScrollContainer() {
  detachScrollContainer()
  if (!visible.value || !touchMode.value || !root.value)
    return
  scrollContainer = findScrollContainer(root.value.parentElement)
  if (!scrollContainer)
    return
  resetPullDown()
  scrollContainer.addEventListener('touchstart', onTouchStart, { passive: true })
  scrollContainer.addEventListener('touchmove', onTouchMove, { passive: false })
  scrollContainer.addEventListener('touchend', onTouchEnd)
  scrollContainer.addEventListener('touchcancel', onTouchEnd)
}
function detachScrollContainer() {
  if (!scrollContainer)
    return
  scrollContainer.removeEventListener('touchstart', onTouchStart)
  scrollContainer.removeEventListener('touchmove', onTouchMove)
  scrollContainer.removeEventListener('touchend', onTouchEnd)
  scrollContainer.removeEventListener('touchcancel', onTouchEnd)
  scrollContainer = null
  startPoint = null
  pulling = false
}
onMounted(attachScrollContainer)
watch([visible, touchMode], attachScrollContainer, { flush: 'post' })
onMounted(() => {
  rebindBrowserEvents()
  fireRenderingDelegate('onAfterRendering')
})
watch([root, placeholder], () => rebindBrowserEvents(), { flush: 'post' })
onBeforeUpdate(() => fireRenderingDelegate('onBeforeRendering'))
onUpdated(() => fireRenderingDelegate('onAfterRendering'))
onBeforeUnmount(() => {
  if (busyIndicatorTimeout)
    clearTimeout(busyIndicatorTimeout)
  detachScrollContainer()
  rebindBrowserEvents(null)
  browserEventBindings.length = 0
  eventDelegateRegistrations.length = 0
  destroyCustomData()
  eventProviderHandlers.clear()
  destroyed.value = true
})

api = {
  getId: () => id.value,
  getIdForLabel: () => id.value,
  getParent,
  getDomRef: () => root.value ?? placeholder.value,
  getInterface: () => api,
  isDestroyed: () => destroyed.value,
  getFocusDomRef: () => visible.value ? root.value : null,
  isFocusable,
  getAccessibilityInfo,
  getMetadata: () => ui5PullToRefreshMetadata,
  isA: name => ui5PullToRefreshMetadata.isA(name),
  getBusy: () => busy.value,
  isBusy: () => busy.value,
  setBusy: value => setProperty('busy', value),
  getBusyIndicatorDelay: () => busyIndicatorDelay.value,
  setBusyIndicatorDelay: value => setProperty('busyIndicatorDelay', value),
  getBusyIndicatorSize: () => busyIndicatorSize.value,
  setBusyIndicatorSize: value => setProperty('busyIndicatorSize', value),
  attachEvent,
  attachEventOnce,
  detachEvent,
  fireEvent,
  hasListeners,
  attachBrowserEvent,
  detachBrowserEvent,
  addEventDelegate,
  removeEventDelegate,
  attachFormatError: (...args: Ui5PullToRefreshEventHandlerArgs) => attachManagedObjectEvent('formatError', ...args),
  detachFormatError: (handler: Ui5PullToRefreshGenericEventHandler, listener?: unknown) => detachManagedObjectEvent('formatError', handler, listener),
  fireFormatError: (parameters?: Record<string, unknown>) => fireManagedObjectEvent('formatError', parameters),
  attachParseError: (...args: Ui5PullToRefreshEventHandlerArgs) => attachManagedObjectEvent('parseError', ...args),
  detachParseError: (handler: Ui5PullToRefreshGenericEventHandler, listener?: unknown) => detachManagedObjectEvent('parseError', handler, listener),
  fireParseError: (parameters?: Record<string, unknown>) => fireManagedObjectEvent('parseError', parameters),
  attachValidationError: (...args: Ui5PullToRefreshEventHandlerArgs) => attachManagedObjectEvent('validationError', ...args),
  detachValidationError: (handler: Ui5PullToRefreshGenericEventHandler, listener?: unknown) => detachManagedObjectEvent('validationError', handler, listener),
  fireValidationError: (parameters?: Record<string, unknown>) => fireManagedObjectEvent('validationError', parameters),
  attachValidationSuccess: (...args: Ui5PullToRefreshEventHandlerArgs) => attachManagedObjectEvent('validationSuccess', ...args),
  detachValidationSuccess: (handler: Ui5PullToRefreshGenericEventHandler, listener?: unknown) => detachManagedObjectEvent('validationSuccess', handler, listener),
  fireValidationSuccess: (parameters?: Record<string, unknown>) => fireManagedObjectEvent('validationSuccess', parameters),
  attachModelContextChange: (...args: Ui5PullToRefreshEventHandlerArgs) => attachManagedObjectEvent('modelContextChange', ...args),
  detachModelContextChange: (handler: Ui5PullToRefreshGenericEventHandler, listener?: unknown) => detachManagedObjectEvent('modelContextChange', handler, listener),
  fireModelContextChange: () => fireManagedObjectEvent('modelContextChange'),
  ...controlStyleClassApi,
  getModel: (modelName?: string) => modelContext.getModel(modelName),
  setModel(model: Ui5ModelInstance | null | undefined, modelName?: string) {
    const normalizedName = modelName === undefined || modelName === '' || modelName === 'default' ? '' : modelName
    const ownModels = modelContext.getOwnModels()
    const hadOwnModel = ownModels.has(normalizedName)
    const changed = model == null ? hadOwnModel : ownModels.get(normalizedName) !== model
    modelContext.setModel(model, modelName)
    if (changed)
      fireModelContextChange()
    return api
  },
  hasModel: (modelName?: string) => modelContext.hasModel(modelName),
  getOwnModels: () => modelContext.getOwnModels(),
  getBindingContext: (modelName?: string) => modelContext.getBindingContext(modelName),
  setBindingContext(context: Ui5ModelBindingContext | null | undefined, modelName?: string) {
    const currentContext = modelContext.getBindingContext(modelName)
    modelContext.setBindingContext(context, modelName)
    const contextHasChanged = context && typeof (context as Ui5ModelBindingContext & { hasChanged?: unknown }).hasChanged === 'function'
      && (context as Ui5ModelBindingContext & { hasChanged: () => boolean }).hasChanged()
    if (currentContext !== modelContext.getBindingContext(modelName) || contextHasChanged)
      fireModelContextChange()
    return api
  },
  getBindingContextPath: (modelName?: string) => modelContext.getBindingContext(modelName)?.getPath(),
  getProperty,
  setProperty,
  getFieldGroupIds,
  setFieldGroupIds,
  checkFieldGroupIds,
  getControlsByFieldGroupId,
  getControlsByFieldGroup: getControlsByFieldGroupId,
  triggerValidateFieldGroup,
  fireValidateFieldGroup,
  attachValidateFieldGroup,
  detachValidateFieldGroup,
  getDescription: () => description.value,
  setDescription: value => setProperty('description', value),
  getShowIcon: () => showIcon.value,
  setShowIcon: value => setProperty('showIcon', value),
  getCustomIcon: () => customIcon.value,
  setCustomIcon: value => setProperty('customIcon', value),
  getIconDensityAware: () => iconDensityAware.value,
  setIconDensityAware: value => setProperty('iconDensityAware', value),
  getVisible: () => visible.value,
  setVisible: value => setProperty('visible', value),
  getTooltip: () => tooltip.value,
  getTooltip_AsString: () => getTooltipAsString(tooltip.value),
  getTooltip_Text: () => tooltipText.value,
  setTooltip,
  getAggregation,
  setAggregation,
  destroyAggregation,
  destroyTooltip: () => destroyAggregation('tooltip'),
  getCustomData,
  addCustomData,
  insertCustomData,
  indexOfCustomData,
  removeCustomData,
  removeAllCustomData,
  destroyCustomData,
  data: data as Ui5PullToRefreshPublicApi['data'],
  fireRefresh,
  attachRefresh: attachRefresh as Ui5PullToRefreshPublicApi['attachRefresh'],
  detachRefresh,
  hide,
  allowTextSelection,
  focus: (options?: FocusOptions & { targetInfo?: unknown }) => {
    root.value?.focus(options)
  },
}
syncCustomData(props.customData ?? [])
defineExpose(withUi5ControlBase(api, ui5PullToRefreshMetadata, { instance, modelContext }))
</script>

<template>
  <div
    v-if="visible"
    :id="id"
    ref="root"
    v-bind="{ ...$attrs, ...customDataDomAttributes }"
    :class="[...styleClasses, busyIndicatorVisible && 'sapUiLocalBusy']"
    :title="getTooltipAsString(tooltip)"
    :aria-busy="busyIndicatorVisible ? 'true' : undefined"
    tabindex="0"
    role="button"
    :aria-controls="controls || (root?.parentElement?.id ? `${root.parentElement.id}-cont` : undefined)"
    aria-keyshortcuts="F5"
    :aria-describedby="[`${id}-F5`, tooltipText ? `${id}-tooltip` : ''].filter(Boolean).join(' ')"
    :data-ui5-field-group-ids="fieldGroupIds.join(',') || undefined"
    @click="!busyIndicatorVisible && !touchMode && state !== 'loading' && requestRefresh()"
    @keydown="activate"
    @keyup="deactivate"
    @selectstart="onSelectStart"
    @focusout="handleFocusOut"
  >
    <div v-if="showIcon && customIcon" class="sapMPullDownCI">
      <Ui5Image class="sapMPullDownCIImg" :src="customIcon" :density-aware="iconDensityAware" />
    </div>
    <span class="sapMPullDownIcon" />
    <span class="sapMPullDownBusy"><Ui5BusyIndicator size="1.7rem" /></span>
    <span :id="`${id}-T`" class="sapMPullDownText" aria-live="assertive">{{ refreshText }}</span>
    <span :id="`${id}-I`" class="sapMPullDownInfo">{{ loadingDescription }}</span>
    <!-- PullToRefresh#_getAriaDescribedByReferences: static InvisibleTexts for the F5 hint and the tooltip. -->
    <span :id="`${id}-F5`" class="sapUiInvisibleText" aria-hidden="true">{{ getUi5PullToRefreshMessage('PULL_TO_REFRESH_ARIA_F5') }}</span>
    <span v-if="tooltipText" :id="`${id}-tooltip`" class="sapUiInvisibleText" aria-hidden="true">{{ tooltipText }}</span>
    <Ui5LocalBusyIndicator v-if="busyIndicatorVisible" :size="busyIndicatorSize" />
  </div>
  <span
    v-else
    :id="`sap-ui-invisible-${id}`"
    ref="placeholder"
    :data-sap-ui="`sap-ui-invisible-${id}`"
    class="sapUiHiddenPlaceholder"
    aria-hidden="true"
  />
</template>
