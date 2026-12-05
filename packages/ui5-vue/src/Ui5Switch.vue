<script setup lang="ts">
import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { VNode } from 'vue'
import type { Ui5CustomData, Ui5CustomDataSettings } from './ui5CustomData'
import type { Ui5BindingHandle, Ui5BindingInfo, Ui5BindingInput, Ui5BusyIndicatorSize, Ui5FieldGroupControlHandle } from './ui5InputBase'
import type { Ui5SwitchAssociationValue, Ui5SwitchBrowserEventHandler, Ui5SwitchChangeEvent, Ui5SwitchChangeHandler, Ui5SwitchEvent, Ui5SwitchEventDelegate, Ui5SwitchEventHandler, Ui5SwitchFocusInfo, Ui5SwitchProperty, Ui5SwitchProps, Ui5SwitchPublicApi, Ui5SwitchTooltip, Ui5SwitchType, Ui5SwitchValidateFieldGroupEvent, Ui5SwitchValidateFieldGroupHandler } from './ui5Switch'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { useUi5ModelContext } from '@ui5-vue/core/ui5ModelContext'
import { computed, getCurrentInstance, h, nextTick, onBeforeUnmount, onMounted, reactive, ref, shallowRef, toRaw, useId, watch } from 'vue'
import { Ui5CustomData as Ui5CustomDataClass } from './ui5CustomData'
import Ui5LocalBusyIndicator from './Ui5LocalBusyIndicator.vue'
import { withUi5ManagedObjectFallbacks } from './ui5ManagedObjectFallbacks'
import { getUi5SapMMessage } from './ui5ObjectStatusLocale'
import { ui5SwitchMetadata } from './ui5SwitchMetadata'

interface SwitchBrowserEventBinding {
  eventType: string
  eventNames: string[]
  handler: Ui5SwitchBrowserEventHandler
  listener: unknown
  proxy: EventListener
}
interface SwitchEventRegistration {
  handler: Ui5SwitchEventHandler
  data?: unknown
  listener: unknown
  once: boolean
  originalHandler?: Ui5SwitchEventHandler
}
interface SwitchPropertyBinding {
  info: Ui5BindingInfo
  modelName?: string
  binding?: Ui5BindingHandle
  applying: boolean
  stopModel?: () => void
  stopContext?: () => void
  stopValue?: () => void
  stopProperty?: () => void
  onChange: () => void
}
interface SwitchAggregationBinding {
  info: Ui5BindingInfo
  modelName?: string
  stop?: () => void
}

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5SwitchProps>(), {
  state: false,
  customTextOn: '',
  customTextOff: '',
  enabled: true,
  name: '',
  type: 'Default',
  editable: true,
  visible: true,
  blocked: false,
  busy: false,
  busyIndicatorDelay: 1000,
  busyIndicatorSize: 'Medium',
  fieldGroupIds: () => [],
  ariaLabelledBy: () => [],
  tooltip: null,
  customData: () => [],
  dependents: () => [],
  dragDropConfig: () => [],
})
const emit = defineEmits<{
  'update:state': [value: boolean]
  'update:enabled': [value: boolean]
  'update:editable': [value: boolean]
  'update:customTextOn': [value: string]
  'update:customTextOff': [value: string]
  'update:type': [value: Ui5SwitchType]
  'update:name': [value: string]
  'update:visible': [value: boolean]
  'update:blocked': [value: boolean]
  'update:busy': [value: boolean]
  'update:busyIndicatorDelay': [value: number]
  'update:busyIndicatorSize': [value: Ui5BusyIndicatorSize]
  'update:fieldGroupIds': [value: string[]]
  'update:ariaLabelledBy': [value: Ui5SwitchAssociationValue[]]
  'update:fieldHelpDisplay': [value: Ui5SwitchAssociationValue | null]
  'update:tooltip': [value: Ui5SwitchTooltip]
  'update:customData': [value: Ui5CustomData[]]
  'update:layoutData': [value: unknown | null]
  'update:dependents': [value: unknown[]]
  'update:dragDropConfig': [value: unknown[]]
  'formatError': [event: Ui5SwitchEvent]
  'modelContextChange': [event: Ui5SwitchEvent]
  'parseError': [event: Ui5SwitchEvent]
  'validationError': [event: Ui5SwitchEvent]
  'validationSuccess': [event: Ui5SwitchEvent]
  'change': [event: Ui5SwitchChangeEvent]
  'validateFieldGroup': [event: Ui5SwitchValidateFieldGroupEvent]
}>()

const modelContext = useUi5ModelContext()
const generatedId = useId()
const id = computed(() => props.id || `ui5-switch-${generatedId}`)
const localeLanguage = useUi5LocaleLanguage()
const animationEnabled = ref(typeof document === 'undefined' || !['none', 'minimal'].includes(document.documentElement.getAttribute('data-sap-ui-animation-mode') ?? ''))
let animationModeObserver: MutationObserver | undefined
onMounted(() => {
  const documentElement = document.documentElement
  const updateAnimationMode = () => {
    animationEnabled.value = !['none', 'minimal'].includes(documentElement.getAttribute('data-sap-ui-animation-mode') ?? '')
  }
  updateAnimationMode()
  animationModeObserver = new MutationObserver(updateAnimationMode)
  animationModeObserver.observe(documentElement, { attributes: true, attributeFilter: ['data-sap-ui-animation-mode'] })
})
function normalizeSwitchState(value: unknown) {
  const next = value ?? false
  if (typeof next !== 'boolean')
    throw new Error(`"${String(next)}" is of type ${typeof next}, expected boolean for property "state" of Element sap.m.Switch#${id.value}`)
  return next
}
const state = ref(normalizeSwitchState(props.state))
watch(() => props.state, value => state.value = normalizeSwitchState(value))
const current = reactive({
  enabled: props.enabled,
  editable: props.editable,
  visible: props.visible,
  blocked: props.blocked,
  busy: props.busy,
  busyIndicatorDelay: props.busyIndicatorDelay,
  busyIndicatorSize: props.busyIndicatorSize,
  fieldGroupIds: [...props.fieldGroupIds],
  customTextOn: props.customTextOn,
  customTextOff: props.customTextOff,
  type: props.type,
  name: props.name,
})
const tooltipValue = ref<Ui5SwitchTooltip>(props.tooltip ?? null)
const layoutData = shallowRef<unknown | null>(props.layoutData && typeof props.layoutData === 'object' ? toRaw(props.layoutData) : props.layoutData ?? null)
const dependents = shallowRef<unknown[]>(props.dependents ?? [])
const dragDropConfigs = shallowRef<unknown[]>(props.dragDropConfig ?? [])
const customDataItems = shallowRef<Ui5CustomData[]>([])
const customDataRevision = ref(0)
const customDataUnsubscribes = new Map<Ui5CustomData, () => void>()
const tooltip = computed(() => {
  const value = tooltipValue.value
  return value && typeof value === 'object' ? toRaw(value) : value
})
const tooltipAsString = computed(() => typeof tooltip.value === 'string' ? tooltip.value : undefined)
function getTooltipText() {
  const value = tooltip.value
  return typeof value === 'string' || value == null ? value : value.getText?.()
}
watch(() => props.enabled, value => current.enabled = value)
watch(() => props.editable, value => current.editable = value)
watch(() => props.visible, value => current.visible = value)
watch(() => props.blocked, value => current.blocked = value)
watch(() => props.busy, value => current.busy = value)
watch(() => props.busyIndicatorDelay, value => current.busyIndicatorDelay = value)
watch(() => props.busyIndicatorSize, value => current.busyIndicatorSize = value)
watch(() => props.fieldGroupIds, value => current.fieldGroupIds = [...value])
watch(() => props.customTextOn, value => current.customTextOn = value)
watch(() => props.customTextOff, value => current.customTextOff = value)
watch(() => props.type, value => current.type = value)
watch(() => props.name, value => current.name = value)
const root = ref<HTMLElement | null>(null)
const browserEventBindings: SwitchBrowserEventBinding[] = []
let browserEventElement: HTMLElement | null = null
const managedEventListeners = new Map<string, SwitchEventRegistration[]>()
const propertyBindings = new Map<string, SwitchPropertyBinding>()
const objectBindings = new Map<string, SwitchAggregationBinding>()
const aggregationBindings = new Map<string, SwitchAggregationBinding>()
const cancelledEventBubbles = new WeakSet<object>()
const fieldGroupListeners: Array<{ handler: Ui5SwitchValidateFieldGroupHandler, data?: unknown, listener: unknown }> = []
const delegates: Array<{ delegate: Ui5SwitchEventDelegate, callBefore: boolean, listener: unknown }> = []
const vueInstance = getCurrentInstance()
const destroyed = ref(false)
const destroyStarted = ref(false)
const textSelectionAllowed = ref(false)
const busyIndicatorVisible = ref(false)
let busyIndicatorTimer: ReturnType<typeof setTimeout> | undefined
watch([() => current.busy, () => current.busyIndicatorDelay, () => current.visible], ([busy, delay]) => {
  clearTimeout(busyIndicatorTimer)
  busyIndicatorTimer = undefined
  busyIndicatorVisible.value = false
  if (!busy || !current.visible)
    return
  const indicatorDelay = Math.max(0, delay)
  if (indicatorDelay === 0)
    busyIndicatorVisible.value = true
  else
    busyIndicatorTimer = setTimeout(() => busyIndicatorVisible.value = true, indicatorDelay)
}, { immediate: true })
onBeforeUnmount(() => {
  animationModeObserver?.disconnect()
  destroyStarted.value = true
  clearTimeout(busyIndicatorTimer)
  rebindBrowserEvents(null)
  browserEventBindings.length = 0
  managedEventListeners.clear()
  for (const binding of propertyBindings.values())
    disposePropertyBinding(binding)
  propertyBindings.clear()
  for (const binding of objectBindings.values())
    binding.stop?.()
  objectBindings.clear()
  for (const binding of aggregationBindings.values())
    binding.stop?.()
  aggregationBindings.clear()
  fieldGroupListeners.length = 0
  delegates.length = 0
  for (const [item, unsubscribe] of customDataUnsubscribes) {
    unsubscribe()
    item.setParent(null)
  }
  customDataUnsubscribes.clear()
  if (isTooltipBase(tooltip.value))
    removeDelegate(toRaw(tooltip.value))
  destroyDependents()
  destroyDragDropConfig()
  destroyLayoutData()
  destroyed.value = true
})
const onText = computed(() => current.customTextOn || getUi5SapMMessage(localeLanguage.value, 'SWITCH_ON'))
const offText = computed(() => current.customTextOff || getUi5SapMMessage(localeLanguage.value, 'SWITCH_OFF'))
function getInvisibleElementText(value: boolean) {
  return current.type === 'AcceptReject'
    ? getUi5SapMMessage(localeLanguage.value, value ? 'SWITCH_ARIA_ACCEPT' : 'SWITCH_ARIA_REJECT')
    : (value ? current.customTextOn : current.customTextOff).trim()
}
function getInvisibleElementId() {
  return `${id.value}-invisible`
}
const invisibleText = computed(() => getInvisibleElementText(state.value))
const describedBy = computed(() => !current.editable ? `${id.value}-readonly` : undefined)
const noLabel = computed(() => onText.value === ' ' && offText.value === ' ')
const customStyleClasses = ref<string[]>([])
const pointerActive = ref(false)
const classes = computed(() => [
  'sapMSwt',
  animationEnabled.value && 'sapMSwtTrans',
  current.type === 'AcceptReject' ? 'sapMSwtAcceptReject' : 'sapMSwtDefault',
  state.value ? 'sapMSwtOn' : 'sapMSwtOff',
  current.enabled && current.editable && 'sapMSwtHoverable',
  !current.enabled && 'sapMSwtDisabled',
  !current.editable && 'sapMSwtReadOnly',
  noLabel.value && 'sapMSwtNoLabel',
  pointerActive.value && 'sapMSwtPressed',
])
const ariaLabelledByState = ref([...props.ariaLabelledBy])
watch(() => props.ariaLabelledBy, value => ariaLabelledByState.value = [...value])
const fieldHelpDisplay = ref<Ui5SwitchAssociationValue | null>(props.fieldHelpDisplay ?? null)
watch(() => props.fieldHelpDisplay, value => fieldHelpDisplay.value = value ?? null)
const genericAssociationInitialized = new Set<string>()
const ariaLabelledByIds = computed(() => ariaLabelledByState.value.map(associationId).filter(Boolean))
const ariaLabelledBy = computed(() => {
  const ids = [...ariaLabelledByIds.value]
  if (ids.length && invisibleText.value)
    ids.push(getInvisibleElementId())
  return ids.join(' ') || undefined
})
const customDataDomAttributes = computed(() => {
  void customDataRevision.value
  const attributes: Record<string, string> = {}
  for (const item of customDataItems.value) {
    const key = item.getKey()
    const value = item.getValue()
    if (!item.getWriteToDom() || typeof key !== 'string' || typeof value !== 'string')
      continue
    const fastNavigation = key === 'sap-ui-fastnavgroup'
    if ((!/^[-\w.]+$/.test(key) || key.includes(':')) && !fastNavigation)
      continue
    if (key.startsWith('sap-ui') && !fastNavigation)
      continue
    attributes[`data-${key}`] = fastNavigation ? (/^\s*(?:x|true)\s*$/i.test(value) ? 'true' : 'false') : value
  }
  return attributes
})
let api!: Ui5SwitchPublicApi

function focus(focusInfo?: Ui5SwitchFocusInfo) {
  if (current.visible)
    api.getFocusDomRef()?.focus(focusInfo)
}

let spacePressed = false
let shouldCancelKeyAction = false
let activePointerId: number | undefined
let pointerStartX = 0
let pointerStartPosition = 0
let pointerPosition = 0
let pointerOnPosition = 0
let pointerOffPosition = -32
let pointerNoLabelLimit = 0
let pointerDragged = false
let suppressNextClick = false
const isRtl = ref(false)

function setState(value: unknown) {
  const next = normalizeSwitchState(value)
  if (state.value !== next) {
    state.value = next
    emit('update:state', next)
  }
  return api
}

function associationId(value: Ui5SwitchAssociationValue) {
  return typeof value === 'string' ? value : value.getId()
}

function addAriaLabelledBy(value: Ui5SwitchAssociationValue) {
  ariaLabelledByState.value = [...ariaLabelledByState.value, value]
  emit('update:ariaLabelledBy', [...ariaLabelledByState.value])
  return api
}

function removeAriaLabelledBy(value: Ui5SwitchAssociationValue | number) {
  const index = typeof value === 'number'
    ? value
    : ariaLabelledByState.value.findIndex(entry => associationId(entry) === associationId(value))
  if (index < 0 || index >= ariaLabelledByState.value.length)
    return null
  const [removed] = ariaLabelledByState.value.splice(index, 1)
  emit('update:ariaLabelledBy', [...ariaLabelledByState.value])
  return removed ? associationId(removed) : null
}

function removeAllAriaLabelledBy() {
  const removed = ariaLabelledByState.value.map(associationId)
  ariaLabelledByState.value = []
  emit('update:ariaLabelledBy', [])
  return removed
}

function getFieldHelpDisplay() {
  genericAssociationInitialized.add('fieldHelpDisplay')
  return fieldHelpDisplay.value == null ? null : associationId(fieldHelpDisplay.value)
}

function setFieldHelpDisplay(value: Ui5SwitchAssociationValue | null) {
  const nextId = value == null ? null : associationId(value)
  if (nextId === getFieldHelpDisplay())
    return api
  fieldHelpDisplay.value = value
  emit('update:fieldHelpDisplay', value)
  return api
}

function getSwitchAssociation(name: string) {
  if (name === 'ariaLabelledBy')
    return ariaLabelledByState.value.map(associationId)
  if (name === 'fieldHelpDisplay')
    return fieldHelpDisplay.value == null ? null : associationId(fieldHelpDisplay.value)
  return null
}

function getAssociation(name: string, defaultForCreation?: null | string[]) {
  const metadata = ui5SwitchMetadata.getManagedAssociation(name)
  if (!metadata)
    throw new Error(`Association "${name}" does not exist in ${api}.`)
  const currentValue = getSwitchAssociation(name)
  const empty = currentValue == null || (Array.isArray(currentValue) && currentValue.length === 0)
  if (empty && defaultForCreation !== undefined) {
    genericAssociationInitialized.add(name)
    if (name === 'ariaLabelledBy') {
      ariaLabelledByState.value = [...(defaultForCreation ?? [])]
    }
    else {
      fieldHelpDisplay.value = null
    }
    return defaultForCreation
  }
  if (empty && !genericAssociationInitialized.has(name))
    return null
  return Array.isArray(currentValue) ? [...currentValue] : currentValue ?? null
}

function setAssociation(name: string, value: Ui5SwitchAssociationValue | null, _suppressInvalidate = false) {
  const metadata = ui5SwitchMetadata.getManagedAssociation(name)
  if (!metadata)
    throw new Error(`Association "${name}" does not exist in ${api}.`)
  if (name === 'ariaLabelledBy') {
    const ids = value == null ? [] : [associationId(value)]
    if (ids.length === ariaLabelledByState.value.length && ids.every((id, index) => id === associationId(ariaLabelledByState.value[index]!))) {
      genericAssociationInitialized.add(name)
      return api
    }
    ariaLabelledByState.value = ids
    emit('update:ariaLabelledBy', [...ids])
    genericAssociationInitialized.add(name)
    return api
  }
  setFieldHelpDisplay(value)
  genericAssociationInitialized.add(name)
  return api
}

function addAssociation(name: string, value: Ui5SwitchAssociationValue, _suppressInvalidate = false) {
  const metadata = ui5SwitchMetadata.getManagedAssociation(name)
  if (!metadata)
    throw new Error(`Association "${name}" does not exist in ${api}.`)
  if (!metadata.multiple)
    throw new Error(`Association '${name}' of ${api} used with wrong cardinality (declared as 0..1).`)
  if (name !== 'ariaLabelledBy')
    throw new Error(`Association "${name}" is not supported by ${api}.`)
  addAriaLabelledBy(value)
  genericAssociationInitialized.add(name)
  return api
}

function removeAssociation(name: string, valueOrIndex: unknown, _suppressInvalidate = false) {
  const metadata = ui5SwitchMetadata.getManagedAssociation(name)
  if (!metadata)
    throw new Error(`Association "${name}" does not exist in ${api}.`)
  if (!metadata.multiple)
    throw new Error(`Association '${name}' of ${api} used with wrong cardinality (declared as 0..1).`)
  if (name !== 'ariaLabelledBy')
    throw new Error(`Association "${name}" is not supported by ${api}.`)
  return removeAriaLabelledBy(valueOrIndex as Ui5SwitchAssociationValue | number)
}

function removeAllAssociation(name: string, _suppressInvalidate = false) {
  const metadata = ui5SwitchMetadata.getManagedAssociation(name)
  if (!metadata)
    throw new Error(`Association "${name}" does not exist in ${api}.`)
  if (!metadata.multiple)
    throw new Error(`Association '${name}' of ${api} used with wrong cardinality (declared as 0..1).`)
  if (name !== 'ariaLabelledBy')
    throw new Error(`Association "${name}" is not supported by ${api}.`)
  return removeAllAriaLabelledBy()
}

function setStateFromInteraction(value: boolean) {
  if (!current.enabled || !current.editable || current.blocked || busyIndicatorVisible.value)
    return api
  const next = Boolean(value)
  if (state.value === next)
    return api
  setState(next)
  dispatchChange(next)
  return api
}

function dispatchChange(value: boolean, allowPreventDefault = false, enableEventBubbling = false) {
  const parameters = Object.freeze({ state: value })
  let defaultPrevented = false
  const event: Ui5SwitchChangeEvent = {
    type: 'change',
    target: api,
    parameters,
    getId: () => 'change',
    getSource: () => api,
    getParameter: name => name === 'state' ? value : undefined,
    getParameters: () => parameters,
    preventDefault: () => { defaultPrevented = true },
    isDefaultPrevented: () => defaultPrevented,
    cancelBubble: () => { cancelledEventBubbles.add(event) },
  }
  const result = dispatchManagedEvent('change', event, allowPreventDefault, enableEventBubbling)
  emit('change', event)
  return result
}

function removeManagedEventRegistration(eventId: string, registration: SwitchEventRegistration) {
  const registrations = managedEventListeners.get(eventId)
  if (!registrations)
    return
  const index = registrations.indexOf(registration)
  if (index >= 0)
    registrations.splice(index, 1)
  if (!registrations.length)
    managedEventListeners.delete(eventId)
}

function dispatchManagedEvent(eventId: string, event: Ui5SwitchEvent, allowPreventDefault: boolean, enableEventBubbling: boolean) {
  for (const registration of [...(managedEventListeners.get(eventId) ?? [])]) {
    if (registration.once)
      removeManagedEventRegistration(eventId, registration)
    const result = registration.handler.call(registration.listener ?? api, event, registration.data)
    if (result && typeof result === 'object' && 'then' in result && typeof (result as PromiseLike<unknown>).then === 'function')
      void Promise.resolve(result).catch(error => console.error(`EventProvider.fireEvent: Event Listener for event '${eventId}' failed during execution.`, error))
  }
  if (enableEventBubbling && !cancelledEventBubbles.has(event))
    (api.getParent() as { fireEvent?: (eventId: string, parameters: Record<string, unknown>, allowPreventDefault: boolean, enableEventBubbling: boolean) => unknown } | null)?.fireEvent?.(eventId, event.getParameters(), allowPreventDefault, true)
  return allowPreventDefault ? !event.isDefaultPrevented() : api
}

function registerManagedEvent(eventId: string, args: unknown[], once: boolean) {
  if (typeof eventId !== 'string' || !eventId)
    throw new TypeError(`EventProvider.${once ? 'attachEventOnce' : 'attachEvent'}: event ID must be a non-empty string`)
  const [dataOrHandler, handlerOrListener, listener] = args
  const hasData = typeof dataOrHandler !== 'function'
  const handler = (hasData ? handlerOrListener : dataOrHandler) as Ui5SwitchEventHandler | undefined
  if (typeof handler !== 'function')
    throw new TypeError(`EventProvider.${once ? 'attachEventOnce' : 'attachEvent'}: handler must be a function`)
  const actualListener = (hasData ? listener : handlerOrListener) === api ? undefined : (hasData ? listener : handlerOrListener)
  const registration: SwitchEventRegistration = {
    handler,
    data: hasData ? dataOrHandler : undefined,
    listener: actualListener,
    once,
    ...(once ? { originalHandler: handler } : {}),
  }
  const registrations = managedEventListeners.get(eventId) ?? []
  registrations.push(registration)
  managedEventListeners.set(eventId, registrations)
  return api
}

function attachEvent(eventId: string, handler: Ui5SwitchEventHandler, listener?: unknown): Ui5SwitchPublicApi
function attachEvent(eventId: string, data: unknown, handler: Ui5SwitchEventHandler, listener?: unknown): Ui5SwitchPublicApi
function attachEvent(eventId: string, ...args: unknown[]) {
  return registerManagedEvent(eventId, args, false)
}

function attachEventOnce(eventId: string, handler: Ui5SwitchEventHandler, listener?: unknown): Ui5SwitchPublicApi
function attachEventOnce(eventId: string, data: unknown, handler: Ui5SwitchEventHandler, listener?: unknown): Ui5SwitchPublicApi
function attachEventOnce(eventId: string, ...args: unknown[]) {
  return registerManagedEvent(eventId, args, true)
}
function attachFormatError(...args: [Ui5SwitchEventHandler, unknown?] | [unknown, Ui5SwitchEventHandler, unknown?]) {
  return registerManagedEvent('formatError', args, false)
}
function attachModelContextChange(...args: [Ui5SwitchEventHandler, unknown?] | [unknown, Ui5SwitchEventHandler, unknown?]) {
  return registerManagedEvent('modelContextChange', args, false)
}
function attachParseError(...args: [Ui5SwitchEventHandler, unknown?] | [unknown, Ui5SwitchEventHandler, unknown?]) {
  return registerManagedEvent('parseError', args, false)
}
function attachValidationError(...args: [Ui5SwitchEventHandler, unknown?] | [unknown, Ui5SwitchEventHandler, unknown?]) {
  return registerManagedEvent('validationError', args, false)
}
function attachValidationSuccess(...args: [Ui5SwitchEventHandler, unknown?] | [unknown, Ui5SwitchEventHandler, unknown?]) {
  return registerManagedEvent('validationSuccess', args, false)
}

function detachEvent(eventId: string, handler: Ui5SwitchEventHandler, listener?: unknown) {
  const registrations = managedEventListeners.get(eventId)
  const actualListener = listener === api ? undefined : listener
  const registration = registrations?.find(entry => !entry.once && entry.handler === handler && entry.listener === actualListener)
    ?? registrations?.find(entry => entry.once && entry.originalHandler === handler && entry.listener === actualListener)
  if (registration)
    removeManagedEventRegistration(eventId, registration)
  return api
}

function fireEvent(eventId: string, parametersOrAllowPreventDefault: Record<string, unknown> | boolean = {}, allowPreventDefaultOrBubbling = false, enableEventBubbling = false): Ui5SwitchPublicApi | boolean {
  if (typeof eventId !== 'string' || !eventId)
    throw new TypeError('EventProvider.fireEvent: event ID must be a non-empty string')
  const parametersAreBoolean = typeof parametersOrAllowPreventDefault === 'boolean'
  const parameters = parametersAreBoolean ? {} : parametersOrAllowPreventDefault
  const allowPreventDefault = parametersAreBoolean ? parametersOrAllowPreventDefault : allowPreventDefaultOrBubbling
  const bubble = parametersAreBoolean ? allowPreventDefaultOrBubbling : enableEventBubbling
  if (eventId === 'change')
    return dispatchChange(parameters.state == null ? state.value : normalizeSwitchState(parameters.state), allowPreventDefault, bubble)
  let defaultPrevented = false
  const frozenParameters = Object.freeze({ ...parameters })
  const event: Ui5SwitchEvent = {
    type: eventId,
    target: api,
    parameters: frozenParameters,
    getId: () => eventId,
    getSource: () => api,
    getParameter: name => frozenParameters[name],
    getParameters: () => frozenParameters,
    preventDefault: () => { defaultPrevented = true },
    isDefaultPrevented: () => defaultPrevented,
    cancelBubble: () => { cancelledEventBubbles.add(event) },
  }
  const result = dispatchManagedEvent(eventId, event, allowPreventDefault, bubble)
  if (eventId === 'formatError')
    emit('formatError', event)
  else if (eventId === 'modelContextChange')
    emit('modelContextChange', event)
  else if (eventId === 'parseError')
    emit('parseError', event)
  else if (eventId === 'validationError')
    emit('validationError', event)
  else if (eventId === 'validationSuccess')
    emit('validationSuccess', event)
  return result
}

function attachChange(...args: [Ui5SwitchChangeHandler, unknown?] | [unknown, Ui5SwitchChangeHandler, unknown?]) {
  return registerManagedEvent('change', args as unknown[], false)
}

function detachChange(handler: Ui5SwitchChangeHandler, listener?: unknown) {
  return detachEvent('change', handler as Ui5SwitchEventHandler, listener)
}

function fireChange(parameters: { state?: boolean }) {
  dispatchChange(parameters.state ?? state.value)
  return api
}

function styleClassNames(styleClass: string) {
  if (typeof styleClass !== 'string' || /["']/.test(styleClass))
    return []
  return styleClass.trim().split(/\s+/).filter(Boolean)
}

function addStyleClass(styleClass: string, _suppressRerendering = false) {
  customStyleClasses.value = [...new Set([...customStyleClasses.value, ...styleClassNames(styleClass)])]
  return api
}

function removeStyleClass(styleClass: string, _suppressRerendering = false) {
  const toRemove = new Set(styleClassNames(styleClass))
  customStyleClasses.value = customStyleClasses.value.filter(name => !toRemove.has(name))
  return api
}

function toggleStyleClass(styleClass: string, add?: boolean) {
  for (const name of styleClassNames(styleClass)) {
    const exists = customStyleClasses.value.includes(name)
    if (add ?? !exists)
      addStyleClass(name)
    else
      removeStyleClass(name)
  }
  return api
}

function hasStyleClass(styleClass: string) {
  const names = styleClassNames(styleClass)
  return names.length > 0 && names.every(name => customStyleClasses.value.includes(name))
}

function toggle() {
  setStateFromInteraction(!state.value)
}

function getSlidePosition(on: boolean, rtl: boolean) {
  const switchElement = root.value?.querySelector<HTMLElement>('.sapMSwt')
  if (!switchElement)
    return on ? 0 : -32

  const measurement = switchElement.cloneNode(true) as HTMLElement
  measurement.classList.toggle('sapMSwtOn', on)
  measurement.classList.toggle('sapMSwtOff', !on)
  measurement.classList.remove('sapMSwtTrans')
  Object.assign(measurement.style, { position: 'absolute', visibility: 'hidden', pointerEvents: 'none', insetBlockStart: '-10000px' })
  root.value?.append(measurement)
  const inner = measurement.querySelector<HTMLElement>('.sapMSwtInner')
  const position = inner ? Number.parseFloat(getComputedStyle(inner)[rtl ? 'right' : 'left']) : Number.NaN
  measurement.remove()
  return Number.isFinite(position) ? position : on ? 0 : -32
}

function onPointerDown(event: PointerEvent) {
  if (!current.enabled || !current.editable || current.blocked || busyIndicatorVisible.value || event.button !== 0 || activePointerId !== undefined)
    return
  const switchElement = root.value?.querySelector<HTMLElement>('.sapMSwt')
  isRtl.value = getComputedStyle(event.currentTarget as HTMLElement).direction === 'rtl'
  pointerOnPosition = getSlidePosition(true, isRtl.value)
  pointerOffPosition = getSlidePosition(false, isRtl.value)
  pointerNoLabelLimit = switchElement ? Number.parseFloat(getComputedStyle(switchElement).outlineOffset) : 0
  activePointerId = event.pointerId
  pointerStartX = event.clientX
  pointerStartPosition = pointerPosition = state.value ? pointerOnPosition : pointerOffPosition
  pointerDragged = false
  pointerActive.value = true
  root.value?.focus()
  try {
    root.value?.setPointerCapture(event.pointerId)
  }
  catch {
    // Synthetic pointer events in tests do not have an active browser pointer to capture.
  }
}

function onPointerMove(event: PointerEvent) {
  if (event.pointerId !== activePointerId || activePointerId === undefined || !current.enabled || !current.editable || current.blocked || busyIndicatorVisible.value)
    return
  const delta = event.clientX - pointerStartX
  if (Math.abs(delta) < 6 && !pointerDragged)
    return
  pointerDragged = true
  event.preventDefault()
  const direction = isRtl.value ? -1 : 1
  const minimum = Math.min(pointerOnPosition, pointerOffPosition)
  const maximum = Math.max(pointerOnPosition, pointerOffPosition)
  pointerPosition = Math.max(minimum, Math.min(maximum, pointerStartPosition + delta * direction))
  if (Number.isFinite(pointerNoLabelLimit) && pointerPosition > pointerNoLabelLimit)
    pointerPosition = Math.max(minimum, pointerNoLabelLimit)
  const inner = root.value?.querySelector<HTMLElement>('.sapMSwtInner')
  if (inner)
    inner.style[isRtl.value ? 'right' : 'left'] = `${pointerPosition}px`
  const on = Math.abs(pointerPosition - pointerOnPosition) < Math.abs(pointerOnPosition - pointerOffPosition) / 2
  const handle = root.value?.querySelector<HTMLElement>('.sapMSwtHandle')
  if (handle)
    handle.dataset.sapUiSwt = on ? onText.value : offText.value
}

function finishPointer(event: PointerEvent, cancelled = false) {
  if (event.pointerId !== activePointerId || activePointerId === undefined)
    return
  const dragged = pointerDragged
  let stateChanged = false
  if (dragged) {
    const nextState = Math.abs(pointerPosition - pointerOnPosition) < Math.abs(pointerOnPosition - pointerOffPosition) / 2
    const previousState = state.value
    setStateFromInteraction(nextState)
    stateChanged = state.value !== previousState
  }
  else if (cancelled) {
    setStateFromInteraction(!state.value)
  }
  activePointerId = undefined
  pointerDragged = false
  pointerActive.value = false
  const inner = root.value?.querySelector<HTMLElement>('.sapMSwtInner')
  if (inner && dragged && stateChanged) {
    void nextTick(() => {
      const renderedInner = root.value?.querySelector<HTMLElement>('.sapMSwtInner')
      if (renderedInner) {
        renderedInner.style.left = renderedInner.style.right = ''
      }
    })
  }
  else if (inner) {
    inner.style.left = inner.style.right = ''
  }
  if (cancelled && dragged)
    return
  if (dragged) {
    suppressNextClick = true
    window.setTimeout(() => suppressNextClick = false, 0)
  }
}

function getFieldGroupIds() {
  return [...current.fieldGroupIds]
}

function setFieldGroupIds(ids: string[]) {
  const nextIds = [...ids]
  if (current.fieldGroupIds.length === nextIds.length && current.fieldGroupIds.every((id, index) => id === nextIds[index]))
    return api
  current.fieldGroupIds = nextIds
  emit('update:fieldGroupIds', [...current.fieldGroupIds])
  return api
}

function setTooltip(value: Ui5SwitchTooltip) {
  if (tooltipValue.value === value)
    return api
  refreshTooltipBaseDelegate(tooltipValue.value, value)
  tooltipValue.value = value
  emit('update:tooltip', value)
  return api
}

function isTooltipBase(value: Ui5SwitchTooltip): value is Exclude<Ui5SwitchTooltip, string | null> {
  return Boolean(value && typeof value === 'object' && value.isA?.('sap.ui.core.TooltipBase'))
}

function refreshTooltipBaseDelegate(previous: Ui5SwitchTooltip, next: Ui5SwitchTooltip) {
  if (isTooltipBase(previous))
    api.removeDelegate(toRaw(previous))
  if (isTooltipBase(next)) {
    const rawTooltip = toRaw(next)
    rawTooltip._currentControl = api
    api.addDelegate(rawTooltip)
  }
}

function syncTooltip(value: Ui5SwitchTooltip) {
  if (tooltipValue.value === value)
    return
  refreshTooltipBaseDelegate(tooltipValue.value, value)
  tooltipValue.value = value
}

watch(() => props.tooltip, value => syncTooltip(value ?? null))
watch(() => props.layoutData, value => setLayoutData(value ?? null))
watch(() => props.dependents, value => setDependents(value ?? []))
watch(() => props.dragDropConfig, value => setDragDropConfigs(value ?? []))

function addDelegate(delegate: Ui5SwitchEventDelegate, callBefore = false, listener: unknown = delegate) {
  if (!delegate)
    return api
  removeDelegate(delegate)
  delegates.push({ delegate, callBefore, listener })
  return api
}

function removeDelegate(delegate: Ui5SwitchEventDelegate) {
  for (let index = delegates.length - 1; index >= 0; index--) {
    if (delegates[index]?.delegate === delegate)
      delegates.splice(index, 1)
  }
  return api
}

function addEventDelegate(delegate: Ui5SwitchEventDelegate, listener: unknown = delegate) {
  if (!delegate || typeof delegate !== 'object')
    throw new TypeError('Element.addEventDelegate: delegate must be an object')
  return addDelegate(delegate, false, listener)
}

function removeEventDelegate(delegate: Ui5SwitchEventDelegate) {
  return removeDelegate(delegate)
}

function callDelegates<K extends keyof Ui5SwitchEventDelegate>(name: K, event: Parameters<NonNullable<Ui5SwitchEventDelegate[K]>>[0], callBefore: boolean) {
  for (const entry of [...delegates]) {
    if (entry.callBefore !== callBefore)
      continue
    const handler = entry.delegate[name]
    if (typeof handler === 'function')
      handler.call(entry.listener, event as never)
  }
}

function onFocusin(event: FocusEvent) {
  callDelegates('onfocusin', event, true)
  callDelegates('onfocusin', event, false)
}

function isFocusable() {
  const target = root.value
  if (!target || !target.isConnected || !current.visible || !current.enabled || current.blocked || busyIndicatorVisible.value || target.tabIndex < 0)
    return false
  const view = target.ownerDocument.defaultView
  if (!view)
    return false
  const style = view.getComputedStyle(target)
  if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0)
    return false
  const rect = target.getBoundingClientRect()
  const left = Math.max(0, rect.left)
  const right = Math.min(view.innerWidth, rect.right)
  const top = Math.max(0, rect.top)
  const bottom = Math.min(view.innerHeight, rect.bottom)
  if (right <= left || bottom <= top)
    return false
  const document = target.ownerDocument
  const x = Math.floor((left + right) / 2)
  const y = Math.floor((top + bottom) / 2)
  const elements = document.elementsFromPoint?.(x, y) ?? [document.elementFromPoint?.(x, y)].filter((element): element is Element => Boolean(element))
  if (!elements.length)
    return true
  const targetIndex = elements.findIndex(element => element === target || element.contains(target))
  const blockLayerIndex = elements.findIndex(element => element.classList.contains('sapUiBLy') || element.classList.contains('sapUiBlockLayer'))
  return targetIndex !== -1 && (blockLayerIndex === -1 || targetIndex < blockLayerIndex)
}

function destroyTooltip() {
  const value = tooltip.value
  if (value && typeof value === 'object')
    value.destroy?.()
  return setTooltip(null)
}

function setManagedChildParent(value: unknown, parent: Ui5SwitchPublicApi | null, aggregationName: 'layoutData' | 'dependents' | 'dragDropConfig') {
  if (!value || typeof value !== 'object')
    return
  const child = value as { getParent?: () => unknown, setParent?: (parent: unknown, aggregationName?: string, suppressInvalidate?: boolean) => unknown }
  const currentParent = child.getParent?.()
  if (parent && currentParent && currentParent !== parent)
    throw new Error(`${aggregationName} already belongs to another parent`)
  if (!parent && currentParent !== api)
    return
  child.setParent?.(parent, parent ? aggregationName : undefined, true)
}
function setLayoutData(value: unknown | null) {
  const next = value && typeof value === 'object' ? toRaw(value) : null
  if (layoutData.value === next)
    return api
  setManagedChildParent(next, api, 'layoutData')
  setManagedChildParent(layoutData.value, null, 'layoutData')
  layoutData.value = next
  emit('update:layoutData', next)
  return api
}
function getLayoutData() {
  return layoutData.value && typeof layoutData.value === 'object' ? toRaw(layoutData.value) : layoutData.value
}
function destroyLayoutData() {
  const value = layoutData.value as { destroy?: () => unknown } | null
  value?.destroy?.()
  return setLayoutData(null)
}
function setManagedChildren(name: 'dependents' | 'dragDropConfig', values: unknown[]) {
  const next = [...new Set(values.filter(value => value && typeof value === 'object').map(value => toRaw(value)))]
  const previous = name === 'dependents' ? dependents.value : dragDropConfigs.value
  if (next.length === previous.length && next.every((child, index) => child === previous[index]))
    return
  for (const child of previous) {
    if (!next.includes(child))
      setManagedChildParent(child, null, name)
  }
  for (const child of next)
    setManagedChildParent(child, api, name)
  if (name === 'dependents') {
    dependents.value = next
    emit('update:dependents', [...next])
  }
  else {
    dragDropConfigs.value = next
    emit('update:dragDropConfig', [...next])
  }
}
function setDependents(values: unknown[]) {
  setManagedChildren('dependents', values)
}
function setDragDropConfigs(values: unknown[]) {
  setManagedChildren('dragDropConfig', values)
}
function managedChildren(name: 'dependents' | 'dragDropConfig') {
  return [...(name === 'dependents' ? dependents.value : dragDropConfigs.value)]
}
function addManagedChild(name: 'dependents' | 'dragDropConfig', value: unknown) {
  if (!value || typeof value !== 'object')
    throw new TypeError(`${name} entries must be objects`)
  const children = managedChildren(name)
  const raw = toRaw(value)
  if (!children.includes(raw))
    setManagedChildren(name, [...children, raw])
  return api
}
function insertManagedChild(name: 'dependents' | 'dragDropConfig', value: unknown, index: number) {
  if (!value || typeof value !== 'object')
    throw new TypeError(`${name} entries must be objects`)
  const children = managedChildren(name).filter(child => child !== toRaw(value))
  children.splice(Math.max(0, Math.min(children.length, Math.trunc(index) || 0)), 0, toRaw(value))
  setManagedChildren(name, children)
  return api
}
function indexOfManagedChild(name: 'dependents' | 'dragDropConfig', value: unknown) {
  const raw = value && typeof value === 'object' ? toRaw(value) : value
  return managedChildren(name).findIndex((child) => {
    if (child === raw)
      return true
    const getId = (child as { getId?: unknown }).getId
    return typeof raw === 'string' && typeof getId === 'function' && getId.call(child) === raw
  })
}
function removeManagedChild(name: 'dependents' | 'dragDropConfig', value: unknown) {
  const index = typeof value === 'number' ? value : indexOfManagedChild(name, value)
  const children = managedChildren(name)
  if (!Number.isInteger(index) || index < 0 || index >= children.length)
    return null
  const [removed] = children.splice(index, 1)
  setManagedChildren(name, children)
  return removed ?? null
}
function removeAllManagedChildren(name: 'dependents' | 'dragDropConfig') {
  const removed = managedChildren(name)
  setManagedChildren(name, [])
  return removed
}
function destroyManagedChildren(name: 'dependents' | 'dragDropConfig') {
  for (const child of removeAllManagedChildren(name)) {
    const destroy = (child as { destroy?: unknown }).destroy
    if (typeof destroy === 'function')
      destroy.call(child)
  }
  return api
}
function getDependents() {
  return managedChildren('dependents')
}
function addDependent(value: unknown) {
  return addManagedChild('dependents', value)
}
function insertDependent(value: unknown, index: number) {
  return insertManagedChild('dependents', value, index)
}
function indexOfDependent(value: unknown) {
  return indexOfManagedChild('dependents', value)
}
function removeDependent(value: unknown | number) {
  return removeManagedChild('dependents', value)
}
function removeAllDependents() {
  return removeAllManagedChildren('dependents')
}
function destroyDependents() {
  return destroyManagedChildren('dependents')
}
function getDragDropConfig() {
  return managedChildren('dragDropConfig')
}
function addDragDropConfig(value: unknown) {
  return addManagedChild('dragDropConfig', value)
}
function insertDragDropConfig(value: unknown, index: number) {
  return insertManagedChild('dragDropConfig', value, index)
}
function indexOfDragDropConfig(value: unknown) {
  return indexOfManagedChild('dragDropConfig', value)
}
function removeDragDropConfig(value: unknown | number) {
  return removeManagedChild('dragDropConfig', value)
}
function removeAllDragDropConfig() {
  return removeAllManagedChildren('dragDropConfig')
}
function destroyDragDropConfig() {
  return destroyManagedChildren('dragDropConfig')
}

function normalizeCustomData(value: Ui5CustomData | Ui5CustomDataSettings) {
  const raw = toRaw(value)
  return raw instanceof Ui5CustomDataClass ? raw : new Ui5CustomDataClass(raw)
}

function syncCustomData(values: Array<Ui5CustomData | Ui5CustomDataSettings>) {
  for (const [item, unsubscribe] of customDataUnsubscribes) {
    unsubscribe()
    item.setParent(null)
  }
  customDataUnsubscribes.clear()
  customDataItems.value = values.map(normalizeCustomData)
  for (const item of customDataItems.value) {
    item.setParent(api)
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
  const raw = typeof value === 'string' ? value : toRaw(value)
  return customDataItems.value.findIndex(item => item === raw || item.getId() === raw)
}

function removeCustomData(value: Ui5CustomData | string | number) {
  const index = typeof value === 'number' ? value : indexOfCustomData(value)
  if (!Number.isInteger(index) || index < 0 || index >= customDataItems.value.length)
    return null
  const next = [...customDataItems.value]
  const [removed] = next.splice(index, 1)
  removed?.setParent(null)
  publishCustomData(next)
  return removed ?? null
}

function removeAllCustomData() {
  const removed = [...customDataItems.value]
  for (const item of removed)
    item.setParent(null)
  publishCustomData([])
  return removed
}

function destroyCustomData() {
  for (const item of removeAllCustomData())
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

function data(): Record<string, unknown>
function data(key: string): unknown | null
function data(values: Record<string, unknown> | null): Ui5SwitchPublicApi
function data(key: string, value: unknown, writeToDom?: boolean): Ui5SwitchPublicApi
function data(...args: unknown[]): Record<string, unknown> | unknown | null | Ui5SwitchPublicApi {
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
    if (typeof argument === 'string')
      return customDataItems.value.find(item => item.getKey() === argument)?.getValue() ?? null
    if (argument && typeof argument === 'object' && !Array.isArray(argument)) {
      for (const [key, value] of Object.entries(argument))
        setData(key, value)
      return api
    }
    throw new TypeError(`data() with one argument expects a string, object or null for Switch#${id.value}`)
  }
  if ((args.length === 2 || args.length === 3) && typeof args[0] === 'string') {
    if (args.length === 3 && typeof args[2] !== 'boolean')
      throw new TypeError('data() writeToDom argument must be boolean')
    return setData(args[0], args[1], args.length === 3 ? args[2] as boolean : false)
  }
  throw new TypeError(`data() accepts zero to three arguments for Switch#${id.value}`)
}

watch(() => props.customData, values => syncCustomData(values))

function checkFieldGroupIds(ids?: string | string[]) {
  const expected = typeof ids === 'string' ? (ids ? ids.split(',') : []) : ids
  if (Array.isArray(expected))
    return expected.every(id => current.fieldGroupIds.includes(id))
  return current.fieldGroupIds.length > 0
}

function getControlsByFieldGroupId(ids?: string | string[]): Ui5FieldGroupControlHandle[] {
  const descendants = root.value?.querySelectorAll<HTMLElement>('[data-ui5-field-group-ids]') ?? []
  return [...descendants].flatMap((element) => {
    const getFieldGroupIds = () => element.dataset.ui5FieldGroupIds?.split(',') ?? []
    const groups = getFieldGroupIds()
    const requested = typeof ids === 'string' ? (ids ? ids.split(',') : []) : ids
    const matches = Array.isArray(requested) ? requested.every(id => groups.includes(id)) : groups.length > 0
    if (!matches)
      return []
    return [{
      getId: () => element.id,
      getDomRef: () => element,
      getFieldGroupIds,
      checkFieldGroupIds: (value?: string | string[]) => {
        const checked = typeof value === 'string' ? (value ? value.split(',') : []) : value
        return Array.isArray(checked) ? checked.every(id => getFieldGroupIds().includes(id)) : getFieldGroupIds().length > 0
      },
    }]
  })
}

function triggerValidateFieldGroup(ids: string[]) {
  const fieldGroupIds = Object.freeze([...ids])
  const parameters = Object.freeze({ fieldGroupIds })
  const event: Ui5SwitchValidateFieldGroupEvent = {
    type: 'validateFieldGroup',
    target: api,
    parameters,
    getId: () => 'validateFieldGroup',
    getSource: () => api,
    getParameter: name => name === 'fieldGroupIds' ? fieldGroupIds : undefined,
    getParameters: () => parameters,
  }
  for (const registration of [...fieldGroupListeners])
    registration.handler.call(registration.listener, event, registration.data)
  emit('validateFieldGroup', event)
  return api
}

function attachValidateFieldGroup(...args: [Ui5SwitchValidateFieldGroupHandler, unknown?] | [unknown, Ui5SwitchValidateFieldGroupHandler, unknown?]) {
  const [dataOrHandler, handlerOrListener, listener] = args
  const handler = typeof dataOrHandler === 'function' ? dataOrHandler as Ui5SwitchValidateFieldGroupHandler : handlerOrListener as Ui5SwitchValidateFieldGroupHandler
  const data = typeof dataOrHandler === 'function' ? undefined : dataOrHandler
  const actualListener = (typeof dataOrHandler === 'function' ? handlerOrListener : listener) ?? api
  fieldGroupListeners.push({ handler, data, listener: actualListener })
  return api
}

function detachValidateFieldGroup(handler: Ui5SwitchValidateFieldGroupHandler, listener?: unknown) {
  const index = fieldGroupListeners.findIndex(entry => entry.handler === handler && entry.listener === (listener ?? api))
  if (index >= 0)
    fieldGroupListeners.splice(index, 1)
  return api
}

function fireValidateFieldGroup(parameters: { fieldGroupIds: string[] }) {
  return triggerValidateFieldGroup(parameters.fieldGroupIds)
}

function onFocusout(event: FocusEvent) {
  const groups = current.fieldGroupIds
  if (groups.length) {
    const target = event.relatedTarget instanceof Element
      ? event.relatedTarget.closest<HTMLElement>('[data-ui5-field-group-ids]')
      : null
    const targetGroups = target?.dataset.ui5FieldGroupIds?.split(',') ?? []
    const leavingGroups = groups.filter(group => !targetGroups.includes(group))
    if (leavingGroups.length)
      triggerValidateFieldGroup(leavingGroups)
  }
  callDelegates('onfocusout', event, true)
  callDelegates('onfocusout', event, false)
}

function onMouseover(event: MouseEvent) {
  callDelegates('onmouseover', event, true)
  callDelegates('onmouseover', event, false)
}

function onMouseout(event: MouseEvent) {
  callDelegates('onmouseout', event, true)
  callDelegates('onmouseout', event, false)
}

function normalizedBrowserEventNames(eventType: string) {
  return eventType.trim().split(/\s+/).filter(Boolean).map(name => name.split('.')[0] ?? '').filter(Boolean)
}

function bindBrowserEvent(element: HTMLElement, binding: SwitchBrowserEventBinding) {
  for (const name of binding.eventNames)
    element.addEventListener(name, binding.proxy)
}

function unbindBrowserEvent(element: HTMLElement, binding: SwitchBrowserEventBinding) {
  for (const name of binding.eventNames)
    element.removeEventListener(name, binding.proxy)
}

function rebindBrowserEvents(element: HTMLElement | null) {
  if (browserEventElement === element)
    return
  if (browserEventElement) {
    for (const binding of browserEventBindings)
      unbindBrowserEvent(browserEventElement, binding)
  }
  browserEventElement = element
  if (browserEventElement) {
    for (const binding of browserEventBindings)
      bindBrowserEvent(browserEventElement, binding)
  }
}

function attachBrowserEvent(eventType: string, handler: Ui5SwitchBrowserEventHandler, listener: unknown = api) {
  if (typeof eventType !== 'string' || !eventType || typeof handler !== 'function')
    return api
  const eventNames = normalizedBrowserEventNames(eventType)
  if (!eventNames.length)
    return api
  const context = listener || api
  const proxy = handler.bind(context) as EventListener
  const binding = { eventType, eventNames, handler, listener: context, proxy }
  browserEventBindings.push(binding)
  if (root.value && root.value !== browserEventElement)
    rebindBrowserEvents(root.value)
  else if (browserEventElement)
    bindBrowserEvent(browserEventElement, binding)
  return api
}

function detachBrowserEvent(eventType: string, handler: Ui5SwitchBrowserEventHandler, listener: unknown = api) {
  if (typeof eventType !== 'string' || !eventType || typeof handler !== 'function')
    return api
  const context = listener || api
  for (let index = browserEventBindings.length - 1; index >= 0; index--) {
    const binding = browserEventBindings[index]
    if (binding?.eventType !== eventType || binding.handler !== handler || binding.listener !== context)
      continue
    if (browserEventElement)
      unbindBrowserEvent(browserEventElement, binding)
    browserEventBindings.splice(index, 1)
  }
  return api
}

watch(root, element => rebindBrowserEvents(element), { flush: 'post' })

function onClick() {
  if (suppressNextClick) {
    suppressNextClick = false
    return
  }
  if (current.enabled && current.editable && !current.blocked && !busyIndicatorVisible.value)
    toggle()
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape' || event.key === 'Shift') {
    shouldCancelKeyAction = true
  }
  else if (event.key === ' ') {
    event.preventDefault()
    spacePressed = true
  }
  else if (event.key === 'Enter') {
    event.preventDefault()
    if (current.enabled && current.editable && !current.blocked && !busyIndicatorVisible.value)
      toggle()
  }
}
function onKeyup(event: KeyboardEvent) {
  if (event.key === ' ') {
    event.preventDefault()
    spacePressed = false
    if (shouldCancelKeyAction) {
      shouldCancelKeyAction = false
      return
    }
    if (!current.enabled || !current.editable || current.blocked || busyIndicatorVisible.value)
      return
    toggle()
  }
  else if (event.key === 'Enter' && !event.shiftKey && !event.altKey && !event.ctrlKey && current.fieldGroupIds.length) {
    triggerValidateFieldGroup(current.fieldGroupIds)
  }
  else if ((event.key === 'Escape' || event.key === 'Shift') && !spacePressed) {
    shouldCancelKeyAction = false
  }
}
function setBlocked(value: boolean) {
  if (typeof value !== 'boolean')
    throw new TypeError('Property "blocked" of sap.m.Switch must be a boolean')
  if (current.blocked === value)
    return api
  current.blocked = value
  emit('update:blocked', value)
  return api
}
function setBusy(value: boolean) {
  if (typeof value !== 'boolean')
    throw new TypeError('Property "busy" of sap.m.Switch must be a boolean')
  if (current.busy === value)
    return api
  current.busy = value
  emit('update:busy', value)
  return api
}
function setBusyIndicatorDelay(value: number) {
  if (!Number.isInteger(value))
    throw new TypeError('Property "busyIndicatorDelay" of sap.m.Switch must be an integer')
  if (current.busyIndicatorDelay === value)
    return api
  current.busyIndicatorDelay = value
  emit('update:busyIndicatorDelay', value)
  return api
}
function setBusyIndicatorSize(value: Ui5BusyIndicatorSize) {
  if (!['Auto', 'Large', 'Medium', 'Small', 'Section'].includes(value))
    throw new TypeError('Property "busyIndicatorSize" of sap.m.Switch must be a valid sap.ui.core.BusyIndicatorSize')
  if (current.busyIndicatorSize === value)
    return api
  current.busyIndicatorSize = value
  emit('update:busyIndicatorSize', value)
  return api
}
function getOriginInfo(propertyName: string) {
  if (!ui5SwitchMetadata.getProperty(propertyName))
    return null
  const value = propertyName === 'state' ? state.value : current[propertyName as keyof typeof current]
  if (typeof value !== 'object' || value === null || !(value instanceof String))
    return null
  return Reflect.get(value, 'originInfo') || null
}
function getProperty(name: Ui5SwitchProperty) {
  if (!ui5SwitchMetadata.getManagedProperty(name))
    throw new Error(`Property "${name}" does not exist in ${api}`)
  return name === 'state' ? state.value : current[name]
}
function prop(name: string, ...values: unknown[]) {
  if (!Object.hasOwn(ui5SwitchMetadata.getAllSettings(), name))
    return undefined
  const property = ui5SwitchMetadata.getProperty(name)
  const aggregation = ui5SwitchMetadata.getAggregation(name)
  const association = ui5SwitchMetadata.getAssociation(name)
  if (values.length) {
    if (property)
      return setProperty(name as Ui5SwitchProperty, values[0])
    if (aggregation)
      return setSwitchAggregation(name, values[0])
    if (association)
      return setAssociation(name, values[0] as Ui5SwitchAssociationValue | null)
    return undefined
  }
  if (property)
    return getProperty(name as Ui5SwitchProperty)
  if (aggregation)
    return getSwitchAggregation(name)
  if (association)
    return getAssociation(name)
  return undefined
}
function getSwitchAggregation(name: string): unknown {
  if (!ui5SwitchMetadata.getManagedAggregation(name))
    throw new Error(`Aggregation "${name}" does not exist in ${api}.`)
  if (name === 'tooltip')
    return tooltip.value
  if (name === 'customData')
    return getCustomData()
  if (name === 'layoutData')
    return getLayoutData()
  if (name === 'dependents')
    return getDependents()
  if (name === 'dragDropConfig')
    return getDragDropConfig()
  throw new Error(`Aggregation "${name}" is not supported by ${api}.`)
}
function setSwitchAggregation(name: string, value: unknown) {
  if (!ui5SwitchMetadata.getManagedAggregation(name))
    throw new Error(`Aggregation "${name}" does not exist in ${api}.`)
  if (name === 'tooltip')
    return setTooltip(value as Ui5SwitchTooltip)
  if (name === 'customData') {
    syncCustomData((value as Array<Ui5CustomData | Ui5CustomDataSettings> | null) ?? [])
    emit('update:customData', getCustomData())
    return api
  }
  if (name === 'layoutData')
    return setLayoutData(value)
  if (name === 'dependents') {
    setDependents(value as unknown[])
    return api
  }
  if (name === 'dragDropConfig') {
    setDragDropConfigs(value as unknown[])
    return api
  }
  throw new Error(`Aggregation "${name}" is not supported by ${api}.`)
}
function applySettings(settings: Record<string, unknown> | null | undefined, _scope?: unknown) {
  if (!settings)
    return api
  for (const [name, value] of Object.entries(settings)) {
    if (name === 'id')
      continue
    if (ui5SwitchMetadata.getProperty(name)) {
      setProperty(name as Ui5SwitchProperty, value)
      continue
    }
    if (ui5SwitchMetadata.getAggregation(name)) {
      const aggregation = ui5SwitchMetadata.getManagedAggregation(name)
      setSwitchAggregation(name, aggregation?.multiple ? (Array.isArray(value) ? value : value == null ? [] : [value]) : Array.isArray(value) ? value[0] : value)
      continue
    }
    if (ui5SwitchMetadata.getAssociation(name)) {
      setAssociation(name, value as Ui5SwitchAssociationValue | null)
      continue
    }
    if (ui5SwitchMetadata.getEvent(name)) {
      const handlers = typeof value === 'function' ? [value] : Array.isArray(value) ? value : [value]
      for (const handler of handlers)
        attachEvent(name, handler as Ui5SwitchEventHandler)
      continue
    }
    if (!ui5SwitchMetadata.hasSpecialSetting(name))
      throw new Error(`ManagedObject.apply: encountered unknown setting '${name}' for class '${ui5SwitchMetadata.getName()}'`)
  }
  return api
}
function destroy() {
  if (destroyStarted.value)
    return api
  destroyStarted.value = true
  clearTimeout(busyIndicatorTimer)
  rebindBrowserEvents(null)
  browserEventBindings.length = 0
  managedEventListeners.clear()
  for (const binding of propertyBindings.values())
    disposePropertyBinding(binding)
  propertyBindings.clear()
  for (const binding of objectBindings.values())
    binding.stop?.()
  objectBindings.clear()
  for (const binding of aggregationBindings.values())
    binding.stop?.()
  aggregationBindings.clear()
  fieldGroupListeners.length = 0
  delegates.length = 0
  destroyTooltip()
  destroyCustomData()
  destroyDependents()
  destroyDragDropConfig()
  destroyLayoutData()
  destroyed.value = true
  return api
}
let cloneSequence = 0
function clone(idSuffix?: string, _localIds?: string[], options: Record<string, unknown> = {}) {
  if (!vueInstance?.type)
    throw new Error('The Vue component type is unavailable for cloning.')
  const suffix = idSuffix || `clone-${++cloneSequence}`
  const cloneChildren = options.cloneChildren !== false
  const clonedProps: Record<string, unknown> = { id: `${id.value}-${suffix}` }
  for (const name of Object.keys(ui5SwitchMetadata.getAllProperties())) {
    const getter = (api as unknown as Record<string, unknown>)[`get${name[0]!.toUpperCase()}${name.slice(1)}`]
    if (typeof getter === 'function')
      clonedProps[name] = (getter as () => unknown).call(api)
  }
  if (cloneChildren) {
    clonedProps.customData = getCustomData().map(item => new Ui5CustomDataClass({ key: item.getKey(), value: item.getValue(), writeToDom: item.getWriteToDom() }))
    clonedProps.layoutData = cloneManagedChild(getLayoutData(), suffix)
    clonedProps.dependents = getDependents().map(value => cloneManagedChild(value, suffix))
    clonedProps.dragDropConfig = getDragDropConfig().map(value => cloneManagedChild(value, suffix))
    clonedProps.tooltip = cloneManagedChild(tooltip.value, suffix)
    clonedProps.ariaLabelledBy = api.getAriaLabelledBy()
    clonedProps.fieldHelpDisplay = getFieldHelpDisplay()
  }
  else {
    clonedProps.customData = []
    clonedProps.layoutData = null
    clonedProps.dependents = []
    clonedProps.dragDropConfig = []
    clonedProps.tooltip = null
    clonedProps.ariaLabelledBy = []
    clonedProps.fieldHelpDisplay = null
  }
  const forwardedOptions = Object.fromEntries(Object.entries(options).filter(([key]) => key !== 'cloneChildren' && key !== 'cloneBindings'))
  return h(vueInstance.type, { ...clonedProps, ...forwardedOptions })
}
function cloneManagedChild(value: unknown, suffix: string) {
  if (!value || typeof value !== 'object')
    return value
  const child = value as { clone?: (idSuffix?: string) => unknown }
  return typeof child.clone === 'function' ? child.clone(suffix) : value
}
function findAggregatedObjects(recursive = false, condition?: (element: unknown) => boolean, _includeBindingTemplates = false) {
  const found: unknown[] = []
  const visited = new Set<unknown>([api])
  const visit = (owner: Ui5SwitchPublicApi) => {
    for (const name of Object.keys(owner.getMetadata().getAllAggregations())) {
      let value: unknown
      try {
        value = owner.getAggregation(name as Parameters<Ui5SwitchPublicApi['getAggregation']>[0])
      }
      catch {
        continue
      }
      for (const child of Array.isArray(value) ? value : [value]) {
        const exposed = child && typeof child === 'object' && 'component' in child ? ((child as VNode).component?.exposed ?? child) : child
        if (!exposed || (typeof exposed !== 'object' && typeof exposed !== 'function') || visited.has(exposed))
          continue
        visited.add(exposed)
        if (!condition || condition(exposed))
          found.push(exposed)
        const managed = exposed as Ui5SwitchPublicApi
        if (recursive && typeof managed.getMetadata === 'function' && typeof managed.getAggregation === 'function')
          visit(managed)
      }
    }
  }
  visit(api)
  return found
}
function findElements(recursive = false, condition?: (element: unknown) => boolean, includeBindingTemplates = false) {
  return findAggregatedObjects(recursive, condition, includeBindingTemplates)
}
function placeAt(reference: string | Element | { getDomRef: () => Element | null }, position: 'first' | 'last' | 'only' | number = 'last') {
  const element = root.value
  const target = typeof reference === 'string'
    ? (typeof document === 'undefined' ? null : document.getElementById(reference))
    : typeof Element !== 'undefined' && reference instanceof Element
      ? reference
      : 'getDomRef' in reference ? reference.getDomRef() : null
  if (!element || !target || element === target || element.contains(target))
    return api
  if (position === 'only') {
    target.replaceChildren(element)
  }
  else if (position === 'first') {
    target.prepend(element)
  }
  else if (position === 'last') {
    target.append(element)
  }
  else {
    const children = [...target.children]
    const index = Math.max(0, Math.min(children.length, Math.trunc(position)))
    target.insertBefore(element, children[index] ?? null)
  }
  return api
}
function normalizeSwitchBinding(input: Ui5BindingInput): Ui5BindingInfo {
  const info = typeof input === 'string' ? { path: input } : { ...input }
  if (info.path) {
    const separator = info.path.indexOf('>')
    if (separator >= 0) {
      if (info.model === undefined)
        info.model = info.path.slice(0, separator)
      info.path = info.path.slice(separator + 1)
    }
  }
  if (!info.path && !Object.hasOwn(info, 'value'))
    throw new TypeError('A binding requires a path or a static value.')
  return info
}
function modelPath(info: Ui5BindingInfo, modelName?: string) {
  const path = info.path ?? ''
  if (!path || path.startsWith('/'))
    return path
  const contextPath = modelContext.getBindingContext(modelName)?.getPath().replace(/\/$/, '') ?? ''
  return contextPath ? `${contextPath}/${path.replace(/^\//, '')}` : path
}
function readModelValue(model: unknown, path: string, modelName?: string) {
  const source = model as { getProperty?: (path: string, context?: unknown) => unknown, getObject?: (path?: string, context?: unknown) => unknown } | undefined
  const context = modelContext.getBindingContext(modelName)
  if (source?.getProperty)
    return source.getProperty(path, context)
  if (source?.getObject)
    return source.getObject(path, context)
  if (path === '' || path === '/')
    return context?.getObject?.() ?? model
  const rootObject = path.startsWith('/') ? model : context?.getObject?.() ?? model
  return path.split('/').filter(Boolean).reduce<unknown>((value, segment) => value && typeof value === 'object' ? (value as Record<string, unknown>)[segment] : undefined, rootObject)
}
function writeModelValue(model: unknown, path: string, value: unknown, modelName?: string) {
  const source = model as { setProperty?: (path: string, value: unknown, context?: unknown) => unknown } | undefined
  const context = modelContext.getBindingContext(modelName)
  if (source?.setProperty) {
    source.setProperty(path, value, context)
    return
  }
  const segments = path.split('/').filter(Boolean)
  const last = segments.pop()
  if (!last)
    return
  let target = (context?.getObject?.() ?? model) as Record<string, unknown> | undefined
  for (const segment of segments) {
    const next = target?.[segment]
    if (!next || typeof next !== 'object')
      return
    target = next as Record<string, unknown>
  }
  if (target)
    target[last] = value
}
function disposePropertyBinding(binding: SwitchPropertyBinding) {
  binding.stopModel?.()
  binding.stopContext?.()
  binding.stopValue?.()
  binding.stopProperty?.()
  binding.binding?.detachChange?.(binding.onChange)
  binding.binding?.destroy?.()
  binding.binding = undefined
}
function bindProperty(name: string, input: Ui5BindingInput) {
  if (!ui5SwitchMetadata.getProperty(name))
    throw new Error(`Property "${name}" does not exist in ${api}.`)
  const info = normalizeSwitchBinding(input)
  unbindProperty(name, true)
  const modelName = info.model
  const binding: SwitchPropertyBinding = { info, modelName, applying: false, onChange: () => {} }
  const applyFromModel = () => {
    if (propertyBindings.get(name) !== binding)
      return
    const model = modelContext.getModel(modelName)
    const path = modelPath(info, modelName)
    const value = Object.hasOwn(info, 'value') ? info.value : binding.binding?.getValue?.() ?? readModelValue(model, path, modelName)
    const formatted = info.formatter ? info.formatter.call(api, value) : value
    if (formatted && typeof formatted === 'object' && 'then' in formatted && typeof (formatted as PromiseLike<unknown>).then === 'function') {
      void Promise.resolve(formatted).then((resolved) => {
        if (propertyBindings.get(name) !== binding)
          return
        binding.applying = true
        try {
          setProperty(name as Ui5SwitchProperty, resolved)
        }
        finally { binding.applying = false }
      })
    }
    else {
      binding.applying = true
      try {
        setProperty(name as Ui5SwitchProperty, formatted)
      }
      finally { binding.applying = false }
    }
  }
  binding.onChange = applyFromModel
  const bindToModel = (model: Ui5ModelInstance | undefined) => {
    binding.stopValue?.()
    binding.binding?.detachChange?.(binding.onChange)
    binding.binding?.destroy?.()
    binding.binding = undefined
    const native = model as Ui5ModelInstance & { bindProperty?: (path: string, context?: unknown, parameters?: Record<string, unknown>) => Ui5BindingHandle } | undefined
    if (info.path && native?.bindProperty)
      binding.binding = native.bindProperty(modelPath(info, modelName), modelContext.getBindingContext(modelName), info.parameters)
    binding.binding?.attachChange?.(binding.onChange)
    binding.stopValue = watch(() => readModelValue(model, modelPath(info, modelName), modelName), binding.onChange, { flush: 'sync' })
    applyFromModel()
  }
  propertyBindings.set(name, binding)
  binding.stopModel = watch(() => modelContext.getModel(modelName), bindToModel, { immediate: true, flush: 'sync' })
  binding.stopContext = watch(() => modelContext.getBindingContext(modelName)?.getPath(), () => bindToModel(modelContext.getModel(modelName)), { flush: 'sync' })
  binding.stopProperty = watch(() => getProperty(name as Ui5SwitchProperty), (value) => {
    if (binding.applying || info.mode === 'OneWay' || Object.hasOwn(info, 'value'))
      return
    const model = modelContext.getModel(modelName)
    const path = modelPath(info, modelName)
    if (info.formatter)
      return
    if (binding.binding?.setValue)
      binding.binding.setValue(value)
    else
      writeModelValue(model, path, value, modelName)
  }, { flush: 'sync' })
  return api
}
function unbindProperty(name: string, suppressReset = false) {
  const binding = propertyBindings.get(name)
  if (!binding)
    return api
  disposePropertyBinding(binding)
  propertyBindings.delete(name)
  if (!suppressReset) {
    const defaultValue = ui5SwitchMetadata.getProperty(name)?.defaultValue
    if (defaultValue !== undefined)
      setProperty(name as Ui5SwitchProperty, defaultValue)
  }
  return api
}
function createObjectBindingContext(info: Ui5BindingInfo, modelName?: string): Ui5ModelBindingContext {
  const model = modelContext.getModel(modelName)
  const path = modelPath(info, modelName)
  const base = modelContext.getBindingContext(modelName)
  return {
    getPath: () => path,
    getObject: (relativePath = '') => relativePath ? readModelValue(model, `${path.replace(/\/$/, '')}/${relativePath.replace(/^\//, '')}`, modelName) : readModelValue(model, path, modelName),
    getProperty: relativePath => relativePath ? readModelValue(model, `${path.replace(/\/$/, '')}/${relativePath.replace(/^\//, '')}`, modelName) : base?.getProperty?.(relativePath),
  }
}
function bindObject(input: Ui5BindingInput) {
  const info = normalizeSwitchBinding(input)
  if (!info.path)
    throw new TypeError('An object binding requires a path.')
  const modelName = info.model
  const key = modelName ?? ''
  unbindObject(modelName)
  const update = () => api.setBindingContext(createObjectBindingContext(info, modelName), modelName)
  const stop = watch(() => modelContext.getModel(modelName), update, { immediate: true, flush: 'sync' })
  objectBindings.set(key, { info, modelName, stop })
  return api
}
function unbindObject(modelName?: string) {
  const key = modelName ?? ''
  const binding = objectBindings.get(key)
  binding?.stop?.()
  objectBindings.delete(key)
  api.setBindingContext(undefined, modelName)
  return api
}
function getObjectBinding(modelName?: string): Ui5BindingHandle | undefined {
  const binding = objectBindings.get(modelName ?? '')
  if (!binding)
    return undefined
  const context = modelContext.getBindingContext(modelName)
  return { getPath: () => binding.info.path ?? '', getBoundContext: () => context, getObject: path => context?.getObject?.(path), getValue: () => context?.getObject?.() }
}
function bindAggregation(name: string, input: Ui5BindingInput, template?: unknown) {
  const aggregation = ui5SwitchMetadata.getManagedAggregation(name)
  if (!aggregation?.multiple)
    throw new Error(`Aggregation "${name}" is not a multiple aggregation in ${api}.`)
  if (!['customData', 'dependents', 'dragDropConfig'].includes(name))
    throw new Error(`Aggregation "${name}" does not support binding in ${api}.`)
  const info = normalizeSwitchBinding(input)
  if (!info.path)
    throw new TypeError('An aggregation binding requires a path.')
  unbindAggregation(name, true)
  const modelName = info.model
  const update = () => {
    const value = readModelValue(modelContext.getModel(modelName), modelPath(info, modelName), modelName)
    const entries = Array.isArray(value) ? value : []
    const contextFor = (item: unknown, index: number): Ui5ModelBindingContext => ({
      getPath: () => `${modelPath(info, modelName)}/${index}`,
      getObject: path => path ? readModelValue({ item }, `/item/${path}`, modelName) : item,
      getProperty: path => path ? readModelValue({ item }, `/item/${path}`, modelName) : item,
    })
    const mapped = entries.map((item, index) => {
      const context = contextFor(item, index)
      if (info.factory)
        return info.factory(`${id.value}-${name}-${index}`, context)
      if (template && typeof template === 'function')
        return (template as (context: Ui5ModelBindingContext, index: number) => unknown)(context, index)
      return item
    })
    setSwitchAggregation(name, mapped)
  }
  const stop = watch(() => readModelValue(modelContext.getModel(modelName), modelPath(info, modelName), modelName), update, { deep: true, immediate: true })
  aggregationBindings.set(name, { info: { ...info, template }, modelName, stop })
  return api
}
function unbindAggregation(name: string, suppressReset = false) {
  const binding = aggregationBindings.get(name)
  binding?.stop?.()
  aggregationBindings.delete(name)
  if (!suppressReset)
    setSwitchAggregation(name, [])
  return api
}
function getBinding(name: string): Ui5BindingHandle | undefined {
  const property = propertyBindings.get(name)
  if (property)
    return property.binding ?? { getPath: () => property.info.path ?? '', getValue: () => getProperty(name as Ui5SwitchProperty), setValue: value => setProperty(name as Ui5SwitchProperty, value), getType: () => property.info.type, getFormatter: () => property.info.formatter, getBindingMode: () => property.info.mode ?? 'TwoWay' }
  const aggregation = aggregationBindings.get(name)
  if (aggregation)
    return { getPath: () => aggregation.info.path ?? '', getValue: () => readModelValue(modelContext.getModel(aggregation.modelName), modelPath(aggregation.info, aggregation.modelName), aggregation.modelName) }
  return undefined
}
function getBindingInfo(name: string): Ui5BindingInfo | undefined {
  const info = propertyBindings.get(name)?.info ?? aggregationBindings.get(name)?.info
  return info ? { ...info, binding: getBinding(name) } : undefined
}
function getBindingPath(name: string) {
  return propertyBindings.get(name)?.info.path ?? aggregationBindings.get(name)?.info.path
}
function resetProperty(name: string) {
  if (!ui5SwitchMetadata.getManagedProperty(name))
    throw new Error(`Property "${name}" does not exist in ${api}`)
  const defaultValue = ui5SwitchMetadata.getPropertyDefaults()[name]
  if (Object.is(getProperty(name as Ui5SwitchProperty), defaultValue))
    return api
  return setProperty(name as Ui5SwitchProperty, defaultValue)
}
function isBound(name?: string) {
  return name ? propertyBindings.has(name) || aggregationBindings.has(name) : propertyBindings.size > 0 || aggregationBindings.size > 0 || objectBindings.size > 0
}
function setProperty(name: Ui5SwitchProperty, value: unknown, suppressInvalidate?: boolean) {
  // Vue owns rendering; keep the ManagedObject signature while reactivity handles updates.
  void suppressInvalidate
  if (!ui5SwitchMetadata.getManagedProperty(name))
    throw new Error(`Property "${name}" does not exist in ${api}`)
  switch (name) {
    case 'state': return setState(value as boolean)
    case 'enabled': return api.setEnabled(value as boolean)
    case 'editable': return api.setEditable(value as boolean)
    case 'customTextOn': return api.setCustomTextOn(value as string)
    case 'customTextOff': return api.setCustomTextOff(value as string)
    case 'type': return api.setType(value as Ui5SwitchType)
    case 'name': return api.setName(value as string)
    case 'visible': return api.setVisible(value as boolean)
    case 'blocked': return setBlocked(value as boolean)
    case 'busy': return setBusy(value as boolean)
    case 'busyIndicatorDelay': return setBusyIndicatorDelay(value as number)
    case 'busyIndicatorSize': return setBusyIndicatorSize(value as Ui5BusyIndicatorSize)
    case 'fieldGroupIds': return setFieldGroupIds(value as string[])
  }
  return api
}
api = {
  getId: () => id.value,
  getIdForLabel: () => id.value,
  getParent: () => {
    let parent = vueInstance?.parent
    let managedParent: { getId?: () => string, getMetadata?: () => { getName?: () => string, isA?: (name: string) => boolean } } | null = null
    while (parent) {
      const exposed = parent.exposed as { getId?: () => string, getMetadata?: () => { getName?: () => string, isA?: (name: string) => boolean } } | null
      if (typeof exposed?.getMetadata === 'function') {
        const metadata = exposed.getMetadata()
        const currentMetadata = managedParent?.getMetadata?.()
        if (!managedParent || (
          exposed.getId?.() === managedParent.getId?.()
          && typeof currentMetadata?.getName === 'function'
          && metadata.isA?.(currentMetadata.getName())
        )) {
          managedParent = exposed
        }
      }
      parent = parent.parent
    }
    return managedParent
  },
  getDomRef: (suffix?: string) => suffix ? (typeof document === 'undefined' ? null : document.getElementById(`${id.value}-${suffix}`) as HTMLElement | null) : root.value,
  getFocusDomRef: () => root.value,
  getInvisibleElementId,
  getInvisibleElementText,
  getInterface: () => api,
  isDestroyed: () => destroyed.value,
  isDestroyStarted: () => destroyStarted.value,
  allowTextSelection: (allow) => {
    textSelectionAllowed.value = allow
    return api
  },
  getMetadata: () => ui5SwitchMetadata,
  applySettings,
  clone,
  destroy,
  isA: name => ui5SwitchMetadata.isA(name),
  getOriginInfo,
  toString: () => `Element sap.m.Switch#${id.value}`,
  getOverflowToolbarConfig: () => ({ propsUnrelatedToSize: ['enabled', 'state'] }),
  _getToolbarInteractive: () => true,
  getAccessibilityInfo: () => ({ role: 'switch', type: getUi5SapMMessage(localeLanguage.value, 'ACC_CTR_TYPE_SWITCH'), description: `${getUi5SapMMessage(localeLanguage.value, state.value ? 'SWITCH_ON' : 'SWITCH_OFF')}${invisibleText.value ? `, ${invisibleText.value}` : ''}`, focusable: current.enabled, enabled: current.enabled, editable: current.editable }),
  isFocusable,
  getState: () => state.value,
  setState: value => setState(value),
  attachChange,
  detachChange,
  fireChange,
  attachEvent,
  attachEventOnce,
  attachFormatError,
  attachModelContextChange,
  attachParseError,
  attachValidationError,
  attachValidationSuccess,
  detachEvent,
  detachFormatError: (handler, listener) => detachEvent('formatError', handler, listener),
  detachModelContextChange: (handler, listener) => detachEvent('modelContextChange', handler, listener),
  detachParseError: (handler, listener) => detachEvent('parseError', handler, listener),
  detachValidationError: (handler, listener) => detachEvent('validationError', handler, listener),
  detachValidationSuccess: (handler, listener) => detachEvent('validationSuccess', handler, listener),
  fireEvent,
  fireFormatError: (parameters) => {
    fireEvent('formatError', parameters)
    return api
  },
  fireModelContextChange: () => {
    fireEvent('modelContextChange')
    return api
  },
  fireParseError: (parameters) => {
    fireEvent('parseError', parameters)
    return api
  },
  fireValidationError: (parameters) => {
    fireEvent('validationError', parameters)
    return api
  },
  fireValidationSuccess: (parameters) => {
    fireEvent('validationSuccess', parameters)
    return api
  },
  hasListeners: (eventId: string) => Boolean(managedEventListeners.get(eventId)?.length),
  getEnabled: () => current.enabled,
  setEnabled: (value) => {
    if (value != null && typeof value !== 'boolean')
      throw new Error(`"${String(value)}" is of type ${typeof value}, expected boolean for property "enabled" of Element sap.m.Switch#${id.value}`)
    const nextValue = value ?? true
    if (current.enabled === nextValue)
      return api
    current.enabled = nextValue
    emit('update:enabled', nextValue)
    return api
  },
  getEditable: () => current.editable,
  setEditable: (value) => {
    if (value != null && typeof value !== 'boolean')
      throw new Error(`"${String(value)}" is of type ${typeof value}, expected boolean for property "editable" of Element sap.m.Switch#${id.value}`)
    const nextValue = value ?? true
    if (current.editable === nextValue)
      return api
    current.editable = nextValue
    emit('update:editable', nextValue)
    return api
  },
  getCustomTextOn: () => current.customTextOn,
  setCustomTextOn: (value) => {
    if (current.customTextOn === value)
      return api
    current.customTextOn = value
    emit('update:customTextOn', value)
    return api
  },
  getCustomTextOff: () => current.customTextOff,
  setCustomTextOff: (value) => {
    if (current.customTextOff === value)
      return api
    current.customTextOff = value
    emit('update:customTextOff', value)
    return api
  },
  getType: () => current.type,
  setType: (value) => {
    if (current.type === value)
      return api
    current.type = value
    emit('update:type', value)
    return api
  },
  getName: () => current.name,
  setName: (value) => {
    if (current.name === value)
      return api
    current.name = value
    emit('update:name', value)
    return api
  },
  getProperty,
  bindProperty,
  unbindProperty,
  bindAggregation,
  unbindAggregation,
  getBinding,
  getBindingInfo,
  getBindingPath,
  resetProperty,
  isBound,
  bindObject,
  unbindObject,
  getObjectBinding,
  bindContext: bindObject,
  unbindContext: unbindObject,
  bindElement: bindObject,
  unbindElement: unbindObject,
  getElementBinding: getObjectBinding,
  prop,
  getVisible: () => current.visible,
  setVisible: (value) => {
    if (current.visible === value)
      return api
    current.visible = value
    emit('update:visible', value)
    return api
  },
  getBlocked: () => current.blocked,
  setBlocked,
  getBusy: () => current.busy,
  setBusy,
  isBusy: () => current.busy,
  getBusyIndicatorDelay: () => current.busyIndicatorDelay,
  setBusyIndicatorDelay,
  getBusyIndicatorSize: () => current.busyIndicatorSize,
  setBusyIndicatorSize,
  getFieldGroupIds,
  setFieldGroupIds,
  checkFieldGroupIds,
  getControlsByFieldGroupId,
  getControlsByFieldGroup: getControlsByFieldGroupId,
  triggerValidateFieldGroup,
  fireValidateFieldGroup,
  attachValidateFieldGroup,
  detachValidateFieldGroup,
  getAriaLabelledBy: () => ariaLabelledByIds.value,
  addAriaLabelledBy,
  removeAriaLabelledBy,
  removeAllAriaLabelledBy,
  getAssociation,
  setAssociation,
  addAssociation,
  removeAssociation,
  removeAllAssociation,
  getFieldHelpDisplay,
  setFieldHelpDisplay,
  setProperty,
  getTooltip: () => tooltip.value,
  findAggregatedObjects,
  findElements,
  placeAt,
  addDelegate,
  removeDelegate,
  addEventDelegate,
  removeEventDelegate,
  attachBrowserEvent,
  detachBrowserEvent,
  getCustomData,
  addCustomData,
  insertCustomData,
  indexOfCustomData,
  removeCustomData,
  removeAllCustomData,
  destroyCustomData,
  data,
  getModel: (modelName?: string) => modelContext.getModel(modelName),
  setModel(model: Ui5ModelInstance | null | undefined, modelName?: string) {
    modelContext.setModel(model, modelName)
    return api
  },
  hasModel: (modelName?: string) => modelContext.hasModel(modelName),
  getOwnModels: () => modelContext.getOwnModels(),
  getBindingContext: (modelName?: string) => modelContext.getBindingContext(modelName),
  setBindingContext(context: Ui5ModelBindingContext | null | undefined, modelName?: string) {
    modelContext.setBindingContext(context, modelName)
    return api
  },
  getBindingContextPath: (modelName?: string) => modelContext.getBindingContext(modelName)?.getPath(),
  setTooltip,
  getTooltip_AsString: () => tooltipAsString.value,
  getTooltip_Text: getTooltipText,
  destroyTooltip,
  getLayoutData,
  setLayoutData,
  destroyLayoutData,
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
  getAggregation: name => getSwitchAggregation(name),
  setAggregation: (name, value) => setSwitchAggregation(name, value),
  destroyAggregation: name => name === 'tooltip' ? destroyTooltip() : name === 'customData' ? destroyCustomData() : name === 'layoutData' ? destroyLayoutData() : name === 'dependents' ? destroyDependents() : destroyDragDropConfig(),
  addStyleClass,
  removeStyleClass,
  toggleStyleClass,
  hasStyleClass,
  focus,
}
syncCustomData(props.customData)
if (layoutData.value)
  setManagedChildParent(layoutData.value, api, 'layoutData')
for (const child of dependents.value)
  setManagedChildParent(child, api, 'dependents')
for (const child of dragDropConfigs.value)
  setManagedChildParent(child, api, 'dragDropConfig')
refreshTooltipBaseDelegate(null, tooltip.value)
withUi5ManagedObjectFallbacks(api, ui5SwitchMetadata, { instance: getCurrentInstance() })
defineExpose(api)
</script>

<template>
  <div
    v-if="current.visible && !destroyed"
    :id="id"
    ref="root"
    v-bind="{ ...$attrs, ...customDataDomAttributes }"
    class="sapMSwtCont"
    :class="[{ sapMSwtContDisabled: !current.enabled, sapMSwtContReadOnly: !current.editable, sapUiSelectable: textSelectionAllowed, sapUiLocalBusy: busyIndicatorVisible }, customStyleClasses]"
    :style="{ touchAction: 'none', position: busyIndicatorVisible || current.blocked ? 'relative' : undefined }"
    :tabindex="current.enabled ? 0 : undefined"
    :title="tooltipAsString || undefined"
    role="switch"
    :aria-checked="state"
    :aria-disabled="!current.enabled ? 'true' : undefined"
    :aria-readonly="!current.editable ? 'true' : undefined"
    :aria-busy="busyIndicatorVisible || undefined"
    :aria-labelledby="ariaLabelledBy"
    :aria-describedby="describedBy"
    :data-ui5-field-group-ids="current.fieldGroupIds.length ? current.fieldGroupIds.join(',') : undefined"
    @focusout="onFocusout"
    @focusin="onFocusin"
    @mouseover="onMouseover"
    @mouseout="onMouseout"
    @click="onClick"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerup="finishPointer"
    @pointercancel="finishPointer($event, true)"
    @keydown="onKeydown"
    @keyup="onKeyup"
  >
    <div :id="`${id}-switch`" :class="classes" aria-hidden="true">
      <div :id="`${id}-inner`" class="sapMSwtInner">
        <div :id="`${id}-texton`" class="sapMSwtText sapMSwtTextOn">
          <span class="sapMSwtLabel sapMSwtLabelOn">{{ current.type === 'Default' ? onText : '' }}</span>
        </div>
        <div :id="`${id}-textoff`" class="sapMSwtText sapMSwtTextOff">
          <span class="sapMSwtLabel sapMSwtLabelOff">{{ current.type === 'Default' ? offText : '' }}</span>
        </div>
        <div :id="`${id}-handle`" class="sapMSwtHandle" :data-sap-ui-swt="state ? onText : offText" />
      </div>
    </div>
    <input v-if="current.name" :id="`${id}-input`" type="checkbox" :name="current.name" :value="state ? onText : offText" :checked="state" :disabled="!current.enabled">
    <span v-if="invisibleText" :id="getInvisibleElementId()" aria-hidden="true" class="sapUiInvisibleText">{{ invisibleText }}</span>
    <span v-if="!current.editable" :id="`${id}-readonly`" class="sapUiInvisibleText">{{ getUi5SapMMessage(localeLanguage, 'CONTROL_READONLY') }}</span>
    <div v-if="current.blocked" class="sapUiBlockLayer sapUiBlockLayerOnly" aria-hidden="true" />
    <Ui5LocalBusyIndicator v-if="busyIndicatorVisible" :size="current.busyIndicatorSize" />
  </div>
  <span v-else :id="`sap-ui-invisible-${id}`" class="sapUiHiddenPlaceholder" aria-hidden="true" />
</template>

<style>
html[dir='rtl'] .sapMSwtOff > .sapMSwtInner {
  right: -2rem;
  left: auto;
}

html[dir='rtl'] .sapMSwtOn > .sapMSwtInner {
  right: -1.25rem;
  left: auto;
}

html[dir='rtl'] .sapMSwt .sapMSwtHandle {
  right: 2.0625rem;
  left: auto;
}

html[dir='rtl'] .sapMSwt.sapMSwtOn .sapMSwtHandle {
  right: 2.1875rem;
}

html[dir='rtl'] .sapMSwtTextOn,
html[dir='rtl'] .sapMSwtTextOff {
  right: 2.125rem;
  left: auto;
}

html[dir='rtl'] .sapMSwtDefault .sapMSwtTextOff {
  right: 2rem;
}

body.sapUiRtl.sapUiSizeCompact .sapMSwtDefault .sapMSwtTextOff {
  right: 2.0625rem;
}

body.sapUiRtl.sapUiSizeCompact .sapMSwtTextOn {
  right: 2.0625rem;
}

body.sapUiRtl.sapUiSizeCompact .sapMSwt.sapMSwtOn .sapMSwtHandle {
  right: 2.0625rem;
}

html[dir='rtl'] .sapMSwtAcceptReject.sapMSwtOff .sapMSwtLabelOff::before {
  left: 0.625rem;
  right: 0.5rem;
}

html[dir='rtl'] .sapMSwtNoLabel.sapMSwtOff .sapMSwtLabelOff::before {
  left: 0.5rem;
  right: 0.375rem;
}

body.sapUiRtl.sapUiSizeCompact .sapMSwtNoLabel.sapMSwtOff .sapMSwtLabelOff::before {
  left: 0.3125rem;
  right: 0.671875rem;
}

body.sapUiRtl.sapUiSizeCompact .sapMSwtNoLabel.sapMSwtOff .sapMSwtLabelOff {
  transform: translateX(7px);
}

html[dir='rtl'] .sapMSwtAcceptReject .sapMSwtTextOff {
  right: 2rem;
}

body.sapUiRtl.sapUiSizeCompact .sapMSwtAcceptReject .sapMSwtTextOff {
  left: 2rem;
  right: auto;
}

body.sapUiRtl.sapUiSizeCompact .sapMSwtAcceptReject.sapMSwtOff .sapMSwtLabelOff {
  transform: translateX(-50px);
}

body.sapUiRtl.sapUiSizeCompact .sapMSwtAcceptReject.sapMSwtOff .sapMSwtLabelOff::before {
  left: 0.4375rem;
  right: 0.765625rem;
}
</style>
