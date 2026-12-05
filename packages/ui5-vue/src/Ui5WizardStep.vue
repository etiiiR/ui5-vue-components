<script setup lang="ts">
import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { VNode } from 'vue'
import type { Ui5CustomData, Ui5CustomDataSettings } from './ui5CustomData'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5BindingHandle, Ui5BindingInfo, Ui5BindingInput, Ui5BusyIndicatorSize } from './ui5InputBase'
import type { Ui5WizardStepBrowserEventHandler, Ui5WizardStepContext, Ui5WizardStepEvent, Ui5WizardStepEventDelegate, Ui5WizardStepEventHandler, Ui5WizardStepNumberText, Ui5WizardStepProps, Ui5WizardStepPublicApi, Ui5WizardStepTitleLevel } from './ui5WizardStep'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { useUi5ModelContext } from '@ui5-vue/core/ui5ModelContext'
import { cloneVNode, computed, getCurrentInstance, h, onBeforeUnmount, ref, shallowRef, toRaw, useAttrs, useId, watch } from 'vue'
import Ui5Button from './Ui5Button.vue'
import { createUi5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import { Ui5CustomData as Ui5CustomDataClass } from './ui5CustomData'
import { ui5DialogMessages } from './ui5DialogMessages'
import { getTooltipAsString, getTooltipText } from './ui5ElementTooltip'
import Ui5LocalBusyIndicator from './Ui5LocalBusyIndicator.vue'
import { withUi5ManagedObjectFallbacks } from './ui5ManagedObjectFallbacks'
import { getUi5SapMMessage } from './ui5ObjectStatusLocale'
import { ui5WizardStepMetadata } from './ui5WizardStepMetadata'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5WizardStepProps>(), {
  id: undefined,
  title: '',
  icon: '',
  validated: true,
  optional: false,
  titleLevel: 'H3',
  stepIndex: null,
  _stepNumber: null,
  content: () => [],
  active: false,
  visible: true,
  fieldGroupIds: () => [],
  tooltip: null,
  busy: false,
  busyIndicatorDelay: 1000,
  busyIndicatorSize: 'Medium',
  blocked: false,
  fieldHelpDisplay: null,
  customData: () => [],
  dependents: () => [],
  dragDropConfig: () => [],
})
const emit = defineEmits<{
  'update:title': [value: string]
  'update:icon': [value: string]
  'update:validated': [value: boolean]
  'update:optional': [value: boolean]
  'update:content': [value: VNode[]]
  'update:visible': [value: boolean]
  'update:fieldGroupIds': [value: string[]]
  'update:tooltip': [value: Ui5ElementTooltip]
  'update:busy': [value: boolean]
  'update:busyIndicatorDelay': [value: number]
  'update:busyIndicatorSize': [value: Ui5BusyIndicatorSize]
  'update:blocked': [value: boolean]
  'update:layoutData': [value: unknown | null]
  'update:customData': [value: Ui5CustomData[]]
  'update:dependents': [value: unknown[]]
  'update:dragDropConfig': [value: unknown[]]
  'update:fieldHelpDisplay': [value: string | null]
  'update:nextStep': [value: string | null]
  'update:subsequentSteps': [value: string[]]
  'modelContextChange': [event: Ui5WizardStepEvent]
  'formatError': [event: Ui5WizardStepEvent]
  'parseError': [event: Ui5WizardStepEvent]
  'validationError': [event: Ui5WizardStepEvent]
  'validationSuccess': [event: Ui5WizardStepEvent]
  'complete': [event: Ui5WizardStepEvent]
  'activate': [event: Ui5WizardStepEvent]
  'validateFieldGroup': [event: Ui5WizardStepEvent]
}>()
const instance = getCurrentInstance()
const uid = useId()
const localeLanguage = useUi5LocaleLanguage()
const messages = useUi5Messages(ui5DialogMessages)
const modelContext = useUi5ModelContext()
const root = ref<HTMLDivElement | null>(null)
const attrs = useAttrs()
const styleClasses = ref<string[]>([])
const destroyed = ref(false)
const destroyStarted = ref(false)
const textSelectionAllowed = ref(false)
const controlId = computed(() => props.id || `ui5-wizard-step-${uid}`)
const title = ref(props.title)
const icon = ref(props.icon)
const validated = ref(props.validated)
const optional = ref(props.optional)
const titleLevel = ref<Ui5WizardStepTitleLevel>(props.titleLevel)
const nextStep = ref<string | null>(props.nextStep ?? null)
const subsequentSteps = ref<string[]>([...(props.subsequentSteps ?? [])])
const content = shallowRef<VNode[]>([...props.content])
const buttonTextOverride = ref<string | null>(null)
const buttonText = computed(() => buttonTextOverride.value ?? `${getUi5SapMMessage(localeLanguage.value, 'WIZARD_STEP')}2`)
const buttonVisible = ref(true)
const buttonAnimated = ref(false)
const lastStep = ref(false)
const activated = ref(false)
const invisibleTitleText = ref<string | null>(null)
const visible = ref(props.visible)
const renderedVisible = ref(props.visible)
const fieldGroupIds = ref([...props.fieldGroupIds])
const fieldHelpDisplay = ref<string | null>(props.fieldHelpDisplay == null ? null : idOf(props.fieldHelpDisplay))
const tooltipValue = shallowRef<Ui5ElementTooltip>(props.tooltip ?? null)
const layoutData = shallowRef<unknown | null>(props.layoutData ?? null)
const customDataItems = shallowRef<Ui5CustomData[]>([])
const customDataRevision = ref(0)
const customDataUnsubscribes = new Map<Ui5CustomData, () => void>()
const dependents = shallowRef<object[]>([])
const dragDropConfigs = shallowRef<object[]>([])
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
const rootAttributes = computed(() => ({ ...attrs, ...customDataDomAttributes.value }))
const busy = ref(props.busy)
const blocked = ref(props.blocked)
const busyIndicatorDelay = ref(props.busyIndicatorDelay)
const busyIndicatorSize = ref<Ui5BusyIndicatorSize>(props.busyIndicatorSize)
const busyIndicatorVisible = ref(false)
let busyIndicatorTimer: ReturnType<typeof setTimeout> | undefined
let buttonAnimationFrame: number | undefined
const context: Ui5WizardStepContext = {}
interface EventRegistration {
  handler: Ui5WizardStepEventHandler
  data: unknown
  listener: unknown
  once: boolean
  originalHandler: Ui5WizardStepEventHandler
  originalListener: unknown
}
const eventHandlers = new Map<string, EventRegistration[]>()
interface BrowserEventBinding {
  eventType: string
  eventNames: string[]
  handler: Ui5WizardStepBrowserEventHandler
  listener: unknown
  proxy: EventListener
}
interface EventDelegateBinding {
  delegate: Ui5WizardStepEventDelegate
  listener: unknown
  callBefore: boolean
  eventBindings: Array<{ eventName: string, handler: EventListener }>
}
interface ActiveWizardStepPropertyBinding {
  info: Ui5BindingInfo
  modelName?: string
  resolvedPath?: string
  nativeBinding?: Ui5BindingHandle
  stopModelWatch?: () => void
  stopContextWatch?: () => void
  stopValueWatch?: () => void
  stopPropertyWatch?: () => void
  applying: boolean
  sequence: number
  onChange: () => void
}
interface ActiveWizardStepObjectBinding {
  info: Ui5BindingInfo & { path: string }
  modelName?: string
  parentContext?: Ui5ModelBindingContext | null
  context?: Ui5ModelBindingContext | null
  nativeContext?: unknown
  nativeBinding?: Ui5BindingHandle
  stopModelWatch?: () => void
  stopContextWatch?: () => void
  onChange: () => void
}
interface ActiveWizardStepAggregationBinding {
  info: Ui5BindingInfo & { path: string }
  modelName?: string
  nativeBinding?: Ui5BindingHandle
  generatedItems: unknown[]
  stopModelWatch?: () => void
  stopContextWatch?: () => void
  requestVersion: number
  onChange: () => void
}
const propertyBindings = new Map<string, ActiveWizardStepPropertyBinding>()
const objectBindings = new Map<string, ActiveWizardStepObjectBinding>()
const aggregationBindings = new Map<string, ActiveWizardStepAggregationBinding>()
const browserEventBindings: BrowserEventBinding[] = []
let browserEventElement: HTMLDivElement | null = null
const eventDelegates: EventDelegateBinding[] = []
let eventDelegateElement: HTMLDivElement | null = null
onBeforeUnmount(() => {
  for (const binding of propertyBindings.values())
    disposePropertyBinding(binding)
  propertyBindings.clear()
  for (const binding of objectBindings.values())
    disposeObjectBinding(binding)
  objectBindings.clear()
  for (const binding of aggregationBindings.values())
    disposeAggregationBinding(binding)
  aggregationBindings.clear()
  rebindBrowserEvents(null)
  rebindEventDelegates(null)
  browserEventBindings.length = 0
  eventDelegates.length = 0
  eventHandlers.clear()
  for (const binding of propertyBindings.values())
    disposePropertyBinding(binding)
  propertyBindings.clear()
  for (const binding of objectBindings.values())
    disposeObjectBinding(binding)
  objectBindings.clear()
  for (const binding of aggregationBindings.values())
    disposeAggregationBinding(binding)
  aggregationBindings.clear()
  const tooltip = tooltipValue.value
  if (tooltip && typeof tooltip !== 'string') {
    refreshTooltipBaseDelegate(tooltip, null)
    setManagedTooltipParent(tooltip, null)
    tooltip.destroy?.()
  }
  setManagedChildParent(layoutData.value, null, 'layoutData')
  if (layoutData.value && typeof layoutData.value === 'object' && 'destroy' in layoutData.value && typeof layoutData.value.destroy === 'function')
    layoutData.value.destroy()
  clearTimeout(busyIndicatorTimer)
  if (buttonAnimationFrame !== undefined)
    cancelAnimationFrame(buttonAnimationFrame)
  destroyed.value = true
})
watch(() => props.title, value => title.value = value)
watch(() => props.icon, value => icon.value = value)
watch(() => props.validated, (value) => {
  validated.value = value
  updateButtonVisibility()
})
watch(() => props.optional, value => optional.value = value)
watch(() => props.titleLevel, value => titleLevel.value = value)
watch(() => props.content, value => content.value = [...value])
watch(() => props.visible, (value) => {
  visible.value = value
  renderedVisible.value = value
})
watch(() => props.fieldGroupIds, value => fieldGroupIds.value = [...value])
watch(() => props.fieldHelpDisplay, value => fieldHelpDisplay.value = value == null ? null : idOf(value))
watch(() => props.tooltip, value => setTooltip(value ?? null))
watch(() => props.layoutData, value => setLayoutData(value ?? null))
watch(() => props.busy, value => busy.value = value)
watch(() => props.blocked, value => blocked.value = value)
watch(() => props.busyIndicatorDelay, value => busyIndicatorDelay.value = value)
watch(() => props.busyIndicatorSize, value => busyIndicatorSize.value = value)
watch([busy, busyIndicatorDelay, visible], ([isBusy, delay, isVisible]) => {
  clearTimeout(busyIndicatorTimer)
  busyIndicatorTimer = undefined
  busyIndicatorVisible.value = false
  if (!isBusy || !isVisible)
    return
  if (delay <= 0)
    busyIndicatorVisible.value = true
  else
    busyIndicatorTimer = setTimeout(() => busyIndicatorVisible.value = true, delay)
}, { immediate: true })
watch(() => props.nextStep, value => nextStep.value = value ?? null)
watch(() => props.subsequentSteps, value => subsequentSteps.value = [...(value ?? [])], { deep: true })
const orderText = computed(() => props.stepIndex == null ? '' : `${props.stepIndex}. `)
// WizardStep#_setNumberInvisibleText: WIZARD_STEP + number + " " + title (no separator after WIZARD_STEP, as in UI5);
// the static InvisibleText is empty until the Wizard sets the number.
const invisibleTitle = computed(() => invisibleTitleText.value ?? (props._stepNumber == null ? '' : `${getUi5SapMMessage(localeLanguage.value, 'WIZARD_STEP')}${props._stepNumber} ${title.value}`))
const numberInvisibleText: Ui5WizardStepNumberText = {
  getId: () => `${controlId.value}-NumberedTitle`,
  getText: () => invisibleTitle.value,
  setText: (value) => {
    invisibleTitleText.value = value
    return numberInvisibleText
  },
  getDomRef: () => typeof document === 'undefined' ? null : document.getElementById(`${controlId.value}-NumberedTitle`),
}

let api!: Ui5WizardStepPublicApi
const styleClassApi = createUi5ControlStyleClassApi(
  () => styleClasses.value,
  value => styleClasses.value = value,
  () => root.value,
  () => api,
)
function update<K extends 'title' | 'icon' | 'validated' | 'optional'>(key: K, value: K extends 'validated' | 'optional' ? boolean : string) {
  value = normalizeWizardStepProperty(key, value) as typeof value
  const currentValue = key === 'title' ? title.value : key === 'icon' ? icon.value : key === 'validated' ? validated.value : optional.value
  if (Object.is(currentValue, value))
    return api
  if (key === 'title') {
    title.value = value as string
    emit('update:title', value as string)
  }
  else if (key === 'icon') {
    icon.value = value as string
    emit('update:icon', value as string)
  }
  else if (key === 'validated') {
    validated.value = value as boolean
    emit('update:validated', value as boolean)
    updateButtonVisibility()
  }
  else {
    optional.value = value as boolean
    emit('update:optional', value as boolean)
  }
  return api
}
function idOf(value: string | { getId: () => string }) {
  return typeof value === 'string' ? value : value.getId()
}
function makeEvent(type: string, values: Record<string, unknown> = {}): Ui5WizardStepEvent {
  const parameters = Object.freeze({ ...values })
  let defaultPrevented = false
  return {
    type,
    target: api,
    parameters,
    getId: () => type,
    getSource: () => api,
    getParameter: name => parameters[name],
    getParameters: () => parameters,
    cancelBubble: () => undefined,
    preventDefault: () => { defaultPrevented = true },
    isDefaultPrevented: () => defaultPrevented,
  }
}
function fireEvent(eventId: string, values: Record<string, unknown> | boolean = {}, allowPreventDefault = false, _enableEventBubbling = false) {
  if (typeof values === 'boolean') {
    allowPreventDefault = values
    values = {}
  }
  const event = makeEvent(eventId, values as Record<string, unknown>)
  for (const item of [...(eventHandlers.get(eventId) ?? [])]) {
    if (item.once) {
      const registrations = eventHandlers.get(eventId)
      const index = registrations?.indexOf(item) ?? -1
      if (registrations && index >= 0)
        registrations.splice(index, 1)
      if (registrations?.length === 0)
        eventHandlers.delete(eventId)
    }
    const listener = item.once ? item.originalListener : item.listener
    item.handler.call(listener || api, event, item.data)
  }
  if (eventId === 'complete')
    emit('complete', event)
  else if (eventId === 'activate')
    emit('activate', event)
  else if (eventId === 'validateFieldGroup')
    emit('validateFieldGroup', event)
  else if (eventId === 'modelContextChange')
    emit('modelContextChange', event)
  else if (eventId === 'formatError')
    emit('formatError', event)
  else if (eventId === 'parseError')
    emit('parseError', event)
  else if (eventId === 'validationError')
    emit('validationError', event)
  else if (eventId === 'validationSuccess')
    emit('validationSuccess', event)
  return allowPreventDefault ? !event.isDefaultPrevented() : api
}
function registerEvent(eventId: string, args: unknown[], once: boolean) {
  if (!eventId)
    throw new TypeError(`EventProvider.${once ? 'attachEventOnce' : 'attachEvent'}: sEventId must be a non-empty string`)
  const [dataOrHandler, handlerOrListener, listener] = args
  const hasData = typeof dataOrHandler !== 'function'
  const handler = (hasData ? handlerOrListener : dataOrHandler) as Ui5WizardStepEventHandler
  if (typeof handler !== 'function')
    throw new TypeError(`EventProvider.${once ? 'attachEventOnce' : 'attachEvent'}: fnFunction must be a function`)
  const contextValue = hasData ? listener : handlerOrListener
  const context = contextValue === api ? undefined : contextValue
  const registration: EventRegistration = {
    handler,
    originalHandler: handler,
    data: hasData ? dataOrHandler : undefined,
    listener: once ? undefined : context,
    originalListener: context,
    once,
  }
  const registrations = eventHandlers.get(eventId) ?? []
  registrations.push(registration)
  eventHandlers.set(eventId, registrations)
  return api
}
function detachEvent(eventId: string, handler: Ui5WizardStepEventHandler, listener?: unknown) {
  const context = listener === api ? undefined : listener
  const registrations = eventHandlers.get(eventId)
  const registration = registrations?.find(item => !item.once && item.handler === handler && item.listener === context)
    ?? registrations?.find(item => item.once && item.originalHandler === handler && item.originalListener === context)
  if (registration) {
    const index = registrations!.indexOf(registration)
    registrations!.splice(index, 1)
    if (!registrations!.length)
      eventHandlers.delete(eventId)
  }
  return api
}
function attachEvent(eventId: string, ...args: unknown[]) {
  return registerEvent(eventId, args, false)
}
function attachEventOnce(eventId: string, ...args: unknown[]) {
  return registerEvent(eventId, args, true)
}
function hasListeners(eventId: string) {
  if (destroyed.value || typeof eventId !== 'string' || !eventId)
    return false
  const vueEventHandler = instance?.vnode.props?.[`on${eventId[0]!.toUpperCase()}${eventId.slice(1)}`]
  return Boolean(eventHandlers.get(eventId)?.length || vueEventHandler)
}
function attachComplete(...args: [Ui5WizardStepEventHandler, unknown?] | [unknown, Ui5WizardStepEventHandler, unknown?]) {
  return attachEvent('complete', ...args)
}
function attachActivate(...args: [Ui5WizardStepEventHandler, unknown?] | [unknown, Ui5WizardStepEventHandler, unknown?]) {
  return attachEvent('activate', ...args)
}
function attachValidateFieldGroup(...args: [Ui5WizardStepEventHandler, unknown?] | [unknown, Ui5WizardStepEventHandler, unknown?]) {
  return attachEvent('validateFieldGroup', ...args)
}
function fire(type: 'complete' | 'activate' | 'modelContextChange') {
  fireEvent(type)
  return api
}
function modelNameKey(modelName?: string) {
  if (modelName !== undefined && (typeof modelName !== 'string' || modelName === '' || modelName === 'null' || modelName === 'undefined'))
    throw new TypeError('ManagedObject model name must be omitted or a non-empty string')
  return modelName === 'default' ? '' : modelName ?? ''
}
function getModel(modelName?: string) {
  modelNameKey(modelName)
  return modelContext.getModel(modelName)
}
function setModel(model: Ui5ModelInstance | null | undefined, modelName?: string) {
  const key = modelNameKey(modelName)
  if (model != null && (typeof model !== 'object' && typeof model !== 'function'))
    throw new TypeError('ManagedObject model must be an object, null, or undefined')
  const ownModels = modelContext.getOwnModels()
  if ((model == null && !ownModels.has(key)) || (model != null && model === ownModels.get(key)))
    return api
  modelContext.setModel(model, key)
  fire('modelContextChange')
  return api
}
function hasModel(modelName?: string) {
  modelNameKey(modelName)
  return modelContext.hasModel(modelName)
}
function getOwnModels() {
  return modelContext.getOwnModels()
}
function getBindingContext(modelName?: string) {
  modelNameKey(modelName)
  return modelContext.getBindingContext(modelName)
}
function getBindingContextPath(modelName?: string) {
  return getBindingContext(modelName)?.getPath()
}
function setBindingContext(bindingContext: Ui5ModelBindingContext | null | undefined, modelName?: string) {
  const key = modelNameKey(modelName)
  if (bindingContext != null && (typeof bindingContext !== 'object' || typeof bindingContext.getPath !== 'function'))
    throw new TypeError('ManagedObject binding context must provide getPath(), null, or undefined')
  const previous = modelContext.getBindingContext(key)
  modelContext.setBindingContext(bindingContext, key)
  if (previous !== modelContext.getBindingContext(key))
    fire('modelContextChange')
  return api
}
function updateButtonVisibility() {
  const show = validated.value && Boolean(context.bParentAllowsButtonShow) && Boolean(context.bLast)
  displayButton(show)
  return api
}
function displayButton(show: boolean) {
  buttonAnimated.value = false
  if (buttonAnimationFrame !== undefined) {
    cancelAnimationFrame(buttonAnimationFrame)
    buttonAnimationFrame = undefined
  }
  buttonVisible.value = show
  if (show) {
    buttonAnimationFrame = requestAnimationFrame(() => {
      buttonAnimationFrame = undefined
      buttonAnimated.value = true
    })
  }
}
function setWizardContext(value: Ui5WizardStepContext) {
  if (value.bLast !== undefined)
    context.bLast = value.bLast
  if (value.bReviewStep !== undefined)
    context.bReviewStep = value.bReviewStep
  if (value.sButtonText !== undefined)
    context.sButtonText = value.sButtonText
  if (value.bParentAllowsButtonShow !== undefined)
    context.bParentAllowsButtonShow = value.bParentAllowsButtonShow
  if (context.sButtonText !== undefined)
    buttonTextOverride.value = context.sButtonText
  setLast(Boolean(context.bLast))
  updateButtonVisibility()
  return api
}
function normalizeCustomData(value: Ui5CustomData | Ui5CustomDataSettings): Ui5CustomData {
  const rawValue = toRaw(value)
  return rawValue instanceof Ui5CustomDataClass ? rawValue : new Ui5CustomDataClass(rawValue)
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
  const rawValue = typeof value === 'string' ? value : toRaw(value)
  return customDataItems.value.findIndex(item => item === rawValue || item.getId() === rawValue)
}
function removeCustomData(value: Ui5CustomData | string | number) {
  const index = typeof value === 'number' ? value : indexOfCustomData(value)
  if (index < 0 || index >= customDataItems.value.length)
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
  removeAllCustomData().forEach(item => item.destroy())
  return api
}
function normalizeDependent(value: unknown): object {
  const dependent = value && typeof value === 'object' ? toRaw(value) : null
  if (!dependent)
    throw new TypeError(`Dependent for ${api} must be an object`)
  return dependent
}
function setDependents(values: unknown[]) {
  const next = [...new Set(values.map(normalizeDependent))]
  if (next.length === dependents.value.length && next.every((item, index) => item === dependents.value[index]))
    return
  for (const dependent of dependents.value) {
    if (!next.includes(dependent))
      setManagedChildParent(dependent, null, 'dependents')
  }
  for (const dependent of next)
    setManagedChildParent(dependent, api, 'dependents')
  dependents.value = next
  emit('update:dependents', [...next])
}
function getDependents() {
  return [...dependents.value]
}
function addDependent(value: unknown) {
  const dependent = normalizeDependent(value)
  if (!dependents.value.includes(dependent))
    setDependents([...dependents.value, dependent])
  return api
}
function insertDependent(value: unknown, index: number) {
  const dependent = normalizeDependent(value)
  const next = dependents.value.filter(item => item !== dependent)
  next.splice(Math.max(0, Math.min(next.length, Math.trunc(index) || 0)), 0, dependent)
  setDependents(next)
  return api
}
function indexOfDependent(value: unknown) {
  const rawValue = value && typeof value === 'object' ? toRaw(value) : value
  return dependents.value.findIndex((dependent) => {
    if (dependent === rawValue)
      return true
    const getId = (dependent as { getId?: unknown }).getId
    return typeof rawValue === 'string' && typeof getId === 'function' && getId.call(dependent) === rawValue
  })
}
function removeDependent(value: unknown | number) {
  const index = typeof value === 'number' ? value : indexOfDependent(value)
  if (!Number.isInteger(index) || index < 0 || index >= dependents.value.length)
    return null
  const next = [...dependents.value]
  const [removed] = next.splice(index, 1)
  setDependents(next)
  return removed ?? null
}
function removeAllDependents() {
  const removed = [...dependents.value]
  setDependents([])
  return removed
}
function destroyDependents() {
  for (const dependent of removeAllDependents()) {
    const destroy = (dependent as { destroy?: unknown }).destroy
    if (typeof destroy === 'function')
      destroy.call(dependent)
  }
  return api
}
function setDragDropConfigs(values: unknown[]) {
  const next = [...new Set(values.map(normalizeDependent))]
  if (next.length === dragDropConfigs.value.length && next.every((item, index) => item === dragDropConfigs.value[index]))
    return
  for (const config of dragDropConfigs.value) {
    if (!next.includes(config))
      setManagedChildParent(config, null, 'dragDropConfig')
  }
  for (const config of next)
    setManagedChildParent(config, api, 'dragDropConfig')
  dragDropConfigs.value = next
  emit('update:dragDropConfig', [...next])
}
function getDragDropConfig() {
  return [...dragDropConfigs.value]
}
function addDragDropConfig(value: unknown) {
  const config = normalizeDependent(value)
  if (!dragDropConfigs.value.includes(config))
    setDragDropConfigs([...dragDropConfigs.value, config])
  return api
}
function insertDragDropConfig(value: unknown, index: number) {
  const config = normalizeDependent(value)
  const next = dragDropConfigs.value.filter(item => item !== config)
  next.splice(Math.max(0, Math.min(next.length, Math.trunc(index) || 0)), 0, config)
  setDragDropConfigs(next)
  return api
}
function indexOfDragDropConfig(value: unknown) {
  const rawValue = value && typeof value === 'object' ? toRaw(value) : value
  return dragDropConfigs.value.findIndex((config) => {
    if (config === rawValue)
      return true
    const getId = (config as { getId?: unknown }).getId
    return typeof rawValue === 'string' && typeof getId === 'function' && getId.call(config) === rawValue
  })
}
function removeDragDropConfig(value: unknown | number) {
  const index = typeof value === 'number' ? value : indexOfDragDropConfig(value)
  if (!Number.isInteger(index) || index < 0 || index >= dragDropConfigs.value.length)
    return null
  const next = [...dragDropConfigs.value]
  const [removed] = next.splice(index, 1)
  setDragDropConfigs(next)
  return removed ?? null
}
function removeAllDragDropConfig() {
  const removed = [...dragDropConfigs.value]
  setDragDropConfigs([])
  return removed
}
function destroyDragDropConfig() {
  for (const config of removeAllDragDropConfig()) {
    const destroy = (config as { destroy?: unknown }).destroy
    if (typeof destroy === 'function')
      destroy.call(config)
  }
  return api
}
function setData(key: string, value: unknown, writeToDom = false) {
  const existing = customDataItems.value.find(item => item.getKey() === key)
  if (value === null) {
    if (existing) {
      removeCustomData(existing)
      existing.destroy()
    }
    return api
  }
  if (existing) {
    existing.setValue(value).setWriteToDom(writeToDom)
    customDataRevision.value++
    emit('update:customData', [...customDataItems.value])
    return api
  }
  return addCustomData({ key, value, writeToDom })
}
function data(): Record<string, unknown>
function data(key: string): unknown | null
function data(data: Record<string, unknown> | null): Ui5WizardStepPublicApi
function data(key: string, value: unknown, writeToDom?: boolean): Ui5WizardStepPublicApi
function data(...args: unknown[]): Record<string, unknown> | unknown | null | Ui5WizardStepPublicApi {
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
    throw new TypeError(`data() with one argument expects a string, object or null for ${api}`)
  }
  if ((args.length === 2 || args.length === 3) && typeof args[0] === 'string') {
    const writeToDom = args.length === 3 ? args[2] : false
    if (typeof writeToDom !== 'boolean')
      throw new TypeError('data() writeToDom argument must be boolean')
    return setData(args[0], args[1], writeToDom)
  }
  throw new TypeError('data() expects no arguments, a key, an object, or a key/value pair')
}
function setTitleLevel(value: Ui5WizardStepTitleLevel) {
  value = normalizeWizardStepProperty('_titleLevel', value) as Ui5WizardStepTitleLevel
  if (titleLevel.value === value)
    return api
  titleLevel.value = value
  return api
}
function setNextStep(value: string | { getId: () => string } | null) {
  const next = value == null ? null : idOf(value)
  if (nextStep.value === next)
    return api
  nextStep.value = next
  emit('update:nextStep', nextStep.value)
  return api
}
function addSubsequentStep(value: string | { getId: () => string }) {
  subsequentSteps.value = [...subsequentSteps.value, idOf(value)]
  emit('update:subsequentSteps', [...subsequentSteps.value])
  return api
}
function insertSubsequentStep(value: string | { getId: () => string }, index: number) {
  const next = [...subsequentSteps.value]
  next.splice(Math.max(0, Math.min(index, next.length)), 0, idOf(value))
  subsequentSteps.value = next
  emit('update:subsequentSteps', [...next])
  return api
}
function removeSubsequentStep(value: string | number) {
  const index = typeof value === 'number' ? value : subsequentSteps.value.indexOf(value)
  if (index < 0 || index >= subsequentSteps.value.length)
    return null
  const next = [...subsequentSteps.value]
  const [removed] = next.splice(index, 1)
  subsequentSteps.value = next
  emit('update:subsequentSteps', [...next])
  return removed ?? null
}
function removeAllSubsequentSteps() {
  const removed = subsequentSteps.value
  subsequentSteps.value = []
  emit('update:subsequentSteps', [])
  return removed
}
function addContent(value: VNode) {
  content.value = [...content.value, value]
  emit('update:content', content.value)
  return api
}
function insertContent(value: VNode, index: number) {
  const next = [...content.value]
  next.splice(Math.max(0, Math.min(index, next.length)), 0, value)
  content.value = next
  emit('update:content', next)
  return api
}
function removeContent(value: VNode | number) {
  const index = typeof value === 'number' ? value : content.value.indexOf(value)
  if (index < 0 || index >= content.value.length)
    return null
  const next = [...content.value]
  const [removed] = next.splice(index, 1)
  content.value = next
  emit('update:content', next)
  return removed ?? null
}
function removeAllContent() {
  const removed = content.value
  content.value = []
  emit('update:content', [])
  return removed
}
function destroyContent() {
  content.value = []
  emit('update:content', [])
  return api
}
function validateAssociation(name: string) {
  if (!ui5WizardStepMetadata.getManagedAssociation(name))
    throw new Error(`Association "${name}" does not exist in ${api}.`)
}
function getAssociation(name: 'nextStep' | 'subsequentSteps' | 'fieldHelpDisplay') {
  validateAssociation(name)
  if (name === 'nextStep')
    return nextStep.value
  if (name === 'fieldHelpDisplay')
    return fieldHelpDisplay.value
  return [...subsequentSteps.value]
}
function setAssociation(name: 'nextStep' | 'subsequentSteps' | 'fieldHelpDisplay', value: string | string[] | { getId: () => string } | null) {
  validateAssociation(name)
  if (name === 'fieldHelpDisplay')
    return setFieldHelpDisplay(value as string | { getId: () => string } | null)
  if (name === 'nextStep')
    return setNextStep(value as string | null)
  subsequentSteps.value = value == null ? [] : Array.isArray(value) ? [...value] : [idOf(value as string | { getId: () => string })]
  emit('update:subsequentSteps', [...subsequentSteps.value])
  return api
}
function setFieldHelpDisplay(value: string | { getId: () => string } | null) {
  const next = value == null ? null : idOf(value)
  if (fieldHelpDisplay.value === next)
    return api
  fieldHelpDisplay.value = next
  emit('update:fieldHelpDisplay', next)
  return api
}
function setVisibleProperty(value: boolean, invalidate = true) {
  value = normalizeWizardStepProperty('visible', value) as boolean
  if (visible.value === value)
    return api
  visible.value = value
  if (invalidate) {
    renderedVisible.value = value
    emit('update:visible', value)
  }
  return api
}
function setVisible(value: boolean) {
  setVisibleProperty(value, false)
  console.warn('Don\'t use the set visible method for wizard steps. If you need to show/hide steps based on some condition - use the branching property of the Wizard instead.')
  return api
}
function setFieldGroupIds(value: string[] | null) {
  const next = value ?? []
  if (!Array.isArray(next) || next.some(id => typeof id !== 'string'))
    throw new TypeError(`"${String(value)}" is of type ${typeof value}, expected string[] for property "fieldGroupIds" of ${api}`)
  if (next.length === fieldGroupIds.value.length && next.every((id, index) => id === fieldGroupIds.value[index]))
    return api
  fieldGroupIds.value = [...next]
  emit('update:fieldGroupIds', [...fieldGroupIds.value])
  return api
}
function setManagedChildParent(value: unknown, parent: Ui5WizardStepPublicApi | null, aggregationName: 'tooltip' | 'layoutData' | 'dependents' | 'dragDropConfig') {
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
function setManagedTooltipParent(value: Exclude<Ui5ElementTooltip, string | null>, parent: Ui5WizardStepPublicApi | null) {
  setManagedChildParent(value, parent, 'tooltip')
}
function setTooltip(value: Ui5ElementTooltip) {
  const next = value ?? null
  if (Object.is(tooltipValue.value, next))
    return api
  if (next && typeof next !== 'string')
    setManagedTooltipParent(next, api)
  const previous = tooltipValue.value
  refreshTooltipBaseDelegate(previous, next)
  if (previous && typeof previous !== 'string')
    setManagedTooltipParent(previous, null)
  tooltipValue.value = next
  emit('update:tooltip', next)
  return api
}
function setLayoutData(value: unknown | null) {
  const next = value ?? null
  if (Object.is(layoutData.value, next))
    return api
  setManagedChildParent(next, api, 'layoutData')
  const previous = layoutData.value
  setManagedChildParent(previous, null, 'layoutData')
  layoutData.value = next
  emit('update:layoutData', next)
  return api
}
function destroyLayoutData() {
  const current = layoutData.value
  setLayoutData(null)
  if (current && typeof current === 'object' && 'destroy' in current && typeof current.destroy === 'function')
    current.destroy()
  return api
}
function isTooltipBase(value: Ui5ElementTooltip): value is Exclude<Ui5ElementTooltip, string | null> {
  return Boolean(value && typeof value === 'object' && (value as typeof value & { isA?: (name: string) => boolean }).isA?.('sap.ui.core.TooltipBase'))
}
function refreshTooltipBaseDelegate(previous: Ui5ElementTooltip, next: Ui5ElementTooltip) {
  if (isTooltipBase(previous))
    removeDelegate(previous as unknown as Ui5WizardStepEventDelegate)
  if (isTooltipBase(next)) {
    const tooltip = next as typeof next & { _currentControl?: Ui5WizardStepPublicApi }
    tooltip._currentControl = api
    addDelegate(next as unknown as Ui5WizardStepEventDelegate)
  }
}
function destroyTooltip() {
  const current = tooltipValue.value
  setTooltip(null)
  if (current && typeof current !== 'string')
    current.destroy?.()
  return api
}
function checkFieldGroupIds(value?: string | string[] | null) {
  const requestedIds = typeof value === 'string' ? (value ? value.split(',') : []) : value
  if (Array.isArray(requestedIds))
    return requestedIds.every(id => fieldGroupIds.value.includes(id))
  return fieldGroupIds.value.length > 0
}
function getControlsByFieldGroupId(value?: string | string[] | null) {
  const expected = typeof value === 'string' ? (value ? value.split(',') : []) : value
  const elements = root.value?.querySelectorAll<HTMLElement>('[data-ui5-field-group-ids]') ?? []
  return [...elements].flatMap((element) => {
    const getFieldGroupIds = () => element.dataset.ui5FieldGroupIds?.split(',') ?? []
    const check = (ids?: string | string[] | null) => {
      const requested = typeof ids === 'string' ? (ids ? ids.split(',') : []) : ids
      if (Array.isArray(requested))
        return requested.every(id => getFieldGroupIds().includes(id))
      return getFieldGroupIds().length > 0
    }
    if (Array.isArray(expected) && !check(expected))
      return []
    return [{ getId: () => element.id, getDomRef: () => element, getFieldGroupIds, checkFieldGroupIds: check }]
  })
}
function triggerValidateFieldGroup(ids: string[]) {
  fireEvent('validateFieldGroup', { fieldGroupIds: ids })
  return api
}
function normalizeWizardStepProperty(name: string, value: unknown) {
  const property = ui5WizardStepMetadata.getManagedProperty(name)
  if (!property)
    throw new Error(`Property "${name}" does not exist in ${api}`)
  if (value == null)
    return ui5WizardStepMetadata.getPropertyDefaults()[name]
  if (property.type === 'string')
    return String(value)
  if (property.type === 'boolean' && typeof value !== 'boolean')
    throw new Error(`"${String(value)}" is of type ${typeof value}, expected boolean for property "${name}" of ${api}`)
  if (property.type === 'int' && (!Number.isInteger(value) || typeof value !== 'number'))
    throw new Error(`"${String(value)}" is of type ${typeof value}, expected int for property "${name}" of ${api}`)
  if (property.type === 'sap.ui.core.BusyIndicatorSize' && !['Small', 'Medium', 'Large', 'Auto', 'Section'].includes(String(value)))
    throw new Error(`"${String(value)}" is of type ${typeof value}, expected sap.ui.core.BusyIndicatorSize for property "${name}" of ${api}`)
  if (property.type === 'sap.ui.core.TitleLevel' && !['H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'Auto'].includes(String(value)))
    throw new Error(`"${String(value)}" is of type ${typeof value}, expected sap.ui.core.TitleLevel for property "${name}" of ${api}`)
  return value
}
function getProperty(name: 'title' | 'icon' | 'validated' | 'optional' | 'visible' | 'fieldGroupIds' | 'blocked' | 'busy' | 'busyIndicatorDelay' | 'busyIndicatorSize' | '_titleLevel') {
  normalizeWizardStepProperty(name, undefined)
  if (name === '_titleLevel')
    return titleLevel.value
  if (name === 'visible')
    return visible.value
  if (name === 'fieldGroupIds')
    return [...fieldGroupIds.value]
  if (name === 'busy')
    return busy.value
  if (name === 'blocked')
    return blocked.value
  if (name === 'busyIndicatorDelay')
    return busyIndicatorDelay.value
  if (name === 'busyIndicatorSize')
    return busyIndicatorSize.value
  if (name === 'title')
    return title.value
  if (name === 'icon')
    return icon.value
  if (name === 'validated')
    return validated.value
  return optional.value
}
function setProperty(name: 'title' | 'icon' | 'validated' | 'optional' | 'visible' | 'fieldGroupIds' | 'blocked' | 'busy' | 'busyIndicatorDelay' | 'busyIndicatorSize' | '_titleLevel', value: string | boolean | number | string[] | Ui5BusyIndicatorSize | Ui5WizardStepTitleLevel) {
  if (name === 'visible')
    return setVisibleProperty(value as boolean)
  if (name === 'fieldGroupIds')
    return setFieldGroupIds(value as string[] | null)
  if (name === 'busy')
    return setBusy(value as boolean)
  if (name === 'blocked')
    return setBlocked(value as boolean)
  if (name === 'busyIndicatorDelay')
    return setBusyIndicatorDelay(value as number)
  if (name === 'busyIndicatorSize')
    return setBusyIndicatorSize(value as Ui5BusyIndicatorSize)
  if (name === '_titleLevel')
    return setTitleLevel(value as Ui5WizardStepTitleLevel)
  return update(name, value as never)
}
function prop(name: string, ...values: unknown[]) {
  if (!Object.hasOwn(ui5WizardStepMetadata.getAllSettings(), name))
    return undefined
  const property = ui5WizardStepMetadata.getProperty(name)
  const aggregation = ui5WizardStepMetadata.getAggregation(name)
  const association = ui5WizardStepMetadata.getAssociation(name)
  if (values.length) {
    if (property)
      return setProperty(name as Parameters<typeof getProperty>[0], values[0] as Parameters<typeof setProperty>[1])
    if (aggregation)
      return setAggregationByName(name, values[0])
    if (association)
      return setAssociation(name as 'nextStep' | 'subsequentSteps' | 'fieldHelpDisplay', values[0] as never)
    return undefined
  }
  if (property)
    return getProperty(name as Parameters<typeof getProperty>[0])
  if (aggregation)
    return getAggregation(name as Parameters<typeof getAggregation>[0])
  if (association)
    return getAssociation(name as 'nextStep' | 'subsequentSteps' | 'fieldHelpDisplay')
  return undefined
}
function applySettings(settings: Record<string, unknown> | null | undefined, _scope?: unknown) {
  if (!settings)
    return api
  for (const [name, value] of Object.entries(settings)) {
    if (name === 'id')
      continue
    const property = ui5WizardStepMetadata.getProperty(name)
    if (property) {
      setProperty(name as Parameters<typeof setProperty>[0], value as Parameters<typeof setProperty>[1])
      continue
    }
    const aggregation = ui5WizardStepMetadata.getAggregation(name)
    if (aggregation) {
      if (aggregation.multiple) {
        const entries = Array.isArray(value) ? value : value == null ? [] : [value]
        setAggregationByName(name, entries)
      }
      else {
        setAggregationByName(name, Array.isArray(value) ? value[0] : value)
      }
      continue
    }
    const association = ui5WizardStepMetadata.getAssociation(name)
    if (association) {
      setAssociation(name as 'nextStep' | 'subsequentSteps' | 'fieldHelpDisplay', value as never)
      continue
    }
    if (ui5WizardStepMetadata.getEvent(name)) {
      const handlers = typeof value === 'function' ? [value] : Array.isArray(value) ? value : [value]
      for (const handler of handlers)
        attachEvent(name, handler)
      continue
    }
    if (!ui5WizardStepMetadata.hasSpecialSetting(name))
      throw new Error(`ManagedObject.apply: encountered unknown setting '${name}' for class '${ui5WizardStepMetadata.getName()}'`)
  }
  return api
}
let cloneSequence = 0
function clone(idSuffix?: string, localIds?: string[], options: Record<string, unknown> = {}) {
  if (!instance?.type)
    throw new Error('The Vue component type is unavailable for cloning.')
  const suffix = idSuffix || `clone-${++cloneSequence}`
  const cloneChildren = options.cloneChildren !== false
  const clonedProps: Record<string, unknown> = { id: `${controlId.value}-${suffix}` }
  for (const name of Object.keys(ui5WizardStepMetadata.getAllProperties())) {
    const value = getProperty(name as Parameters<typeof getProperty>[0])
    if (value !== undefined)
      clonedProps[name === '_titleLevel' ? 'titleLevel' : name] = value
  }
  if (cloneChildren) {
    const content = getContent()
    const ownedIds = new Set([...(localIds ?? getVNodeLocalIds(content)), controlId.value])
    const remapId = (id: string) => ownedIds.has(id) ? `${id}-${suffix}` : id
    clonedProps.content = content.map(child => cloneContentNode(child, suffix, [...ownedIds], options, remapId))
    clonedProps.customData = getCustomData().map(item => new Ui5CustomDataClass({ key: item.getKey(), value: item.getValue(), writeToDom: item.getWriteToDom() }))
    clonedProps.dependents = getDependents().map(item => cloneManagedChild(item, suffix, [...ownedIds], options))
    clonedProps.dragDropConfig = getDragDropConfig().map(item => cloneManagedChild(item, suffix, [...ownedIds], options))
    clonedProps.layoutData = cloneManagedChild(layoutData.value, suffix, [...ownedIds], options)
    clonedProps.tooltip = cloneManagedChild(tooltipValue.value, suffix, [...ownedIds], options)
    clonedProps.nextStep = nextStep.value == null ? null : remapId(nextStep.value)
    clonedProps.subsequentSteps = api.getSubsequentSteps().map(remapId)
    clonedProps.fieldHelpDisplay = fieldHelpDisplay.value
  }
  else {
    clonedProps.content = []
    clonedProps.customData = []
    clonedProps.dependents = []
    clonedProps.dragDropConfig = []
    clonedProps.layoutData = null
    clonedProps.tooltip = null
    clonedProps.subsequentSteps = []
  }
  const forwardedOptions = Object.fromEntries(Object.entries(options).filter(([key]) => key !== 'cloneChildren' && key !== 'cloneBindings'))
  return h(instance.type, { ...clonedProps, ...forwardedOptions })
}
function cloneManagedChild(value: unknown, suffix: string, localIds: string[], options: Record<string, unknown>) {
  if (!value || typeof value !== 'object')
    return value
  const child = value as { clone?: (idSuffix?: string, localIds?: string[], options?: Record<string, unknown>) => unknown }
  return typeof child.clone === 'function' ? child.clone(suffix, localIds, options) : value
}
function cloneContentNode(value: VNode, suffix: string, localIds: string[], options: Record<string, unknown>, remapId: (id: string) => string): VNode {
  const childApi = value.component?.exposed as { clone?: (idSuffix?: string, localIds?: string[], options?: Record<string, unknown>) => unknown } | undefined
  if (typeof childApi?.clone === 'function')
    return childApi.clone(suffix, localIds, options) as VNode
  const id = typeof value.props?.id === 'string' ? remapId(value.props.id) : undefined
  return cloneVNode(value, id ? { id } : undefined)
}
function isVNode(value: unknown): value is VNode {
  return Boolean(value && typeof value === 'object' && 'type' in value && 'props' in value)
}
function getVNodeLocalIds(values: VNode[]): string[] {
  return values.flatMap((value) => {
    const id = typeof value.props?.id === 'string' ? [value.props.id] : []
    const children = Array.isArray(value.children) ? value.children.filter(isVNode) : []
    return [...id, ...getVNodeLocalIds(children)]
  })
}
function getOriginInfo(propertyName: string) {
  if (!ui5WizardStepMetadata.getProperty(propertyName))
    return null
  const value = propertyName === 'title' ? title.value : propertyName === 'icon' ? icon.value : undefined
  const originInfo = value && typeof value === 'object' && Object.getPrototypeOf(value) === String.prototype ? (value as unknown as { originInfo?: unknown }).originInfo : undefined
  return originInfo ? originInfo as { source: string, locale: string } : null
}
function normalizePropertyBindingInfo(input: Ui5BindingInput) {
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
function resolveModelPath(model: unknown, path: string) {
  if (!model || typeof model !== 'object')
    return undefined
  const source = model as { getProperty?: (path: string) => unknown, getObject?: (path?: string) => unknown }
  if (source.getProperty)
    return source.getProperty(path)
  if (source.getObject)
    return source.getObject(path)
  return path.split('/').filter(Boolean).reduce<unknown>((value, segment) => value && typeof value === 'object' ? (value as Record<string, unknown>)[segment] : undefined, model)
}
function writeModelPath(model: unknown, path: string, value: unknown) {
  if (!model || typeof model !== 'object')
    return
  const source = model as { setProperty?: (path: string, value: unknown) => unknown }
  if (source.setProperty) {
    source.setProperty(path, value)
    return
  }
  const segments = path.split('/').filter(Boolean)
  const last = segments.pop()
  if (!last)
    return
  let target = model as Record<string, unknown>
  for (const segment of segments) {
    const next = target[segment]
    if (!next || typeof next !== 'object')
      return
    target = next as Record<string, unknown>
  }
  target[last] = value
}
function disposePropertyBinding(active: ActiveWizardStepPropertyBinding) {
  active.sequence++
  active.stopModelWatch?.()
  active.stopContextWatch?.()
  active.stopValueWatch?.()
  active.stopPropertyWatch?.()
  active.nativeBinding?.detachChange?.(active.onChange)
  active.nativeBinding?.destroy?.()
  active.nativeBinding = undefined
}
function bindProperty(name: string, input: Ui5BindingInput) {
  const property = ui5WizardStepMetadata.getProperty(name)
  if (!property)
    throw new Error(`Property "${name}" does not exist in sap.m.WizardStep.`)
  const info = normalizePropertyBindingInfo(input)
  const modelName = info.model === undefined ? undefined : modelNameKey(info.model)
  unbindProperty(name, true)
  const active: ActiveWizardStepPropertyBinding = { info, modelName, applying: false, sequence: 0, onChange: () => {} }
  const apply = (value: unknown) => {
    const sequence = active.sequence
    let formatted: unknown
    try {
      formatted = info.formatter ? info.formatter.call(api, value) : value
    }
    catch {
      return
    }
    const set = (resolved: unknown) => {
      if (propertyBindings.get(name) !== active || active.sequence !== sequence)
        return
      active.applying = true
      try {
        setPropertySafe(name, resolved)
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
    active.sequence++
    const value = active.nativeBinding?.getExternalValue?.() ?? active.nativeBinding?.getValue?.()
      ?? (active.resolvedPath ? resolveModelPath(modelContext.getModel(modelName), active.resolvedPath) : info.value)
    apply(value)
  }
  const mode = () => info.mode ?? (info.formatter ? 'OneWay' : active.nativeBinding?.getBindingMode?.() ?? 'TwoWay')
  const bindToModel = (model: Ui5ModelInstance | undefined) => {
    active.stopValueWatch?.()
    active.stopValueWatch = undefined
    active.nativeBinding?.detachChange?.(active.onChange)
    active.nativeBinding?.destroy?.()
    active.nativeBinding = undefined
    active.resolvedPath = undefined
    if (!info.path) {
      active.onChange()
      return
    }
    if (!model)
      return
    const context = modelContext.getBindingContext(modelName)
    active.resolvedPath = info.path.startsWith('/') ? info.path : `${context?.getPath()?.replace(/\/$/, '') ?? ''}/${info.path}`
    const bindable = model as Ui5ModelInstance & { bindProperty?: (path: string, context?: unknown, parameters?: Record<string, unknown>) => Ui5BindingHandle }
    const parameters = { ...info.parameters, ...(info.mode ? { mode: info.mode } : {}), ...(info.type ? { type: info.type } : {}), ...(info.internalType ? { internalType: info.internalType } : {}) }
    active.nativeBinding = bindable.bindProperty?.(info.path, context, Object.keys(parameters).length ? parameters : undefined)
    if (mode() !== 'OneTime')
      active.nativeBinding?.attachChange?.(active.onChange)
    if (!active.nativeBinding && mode() !== 'OneTime') {
      active.stopValueWatch = watch(
        () => resolveModelPath(model, active.resolvedPath!),
        active.onChange,
        { immediate: true, flush: 'sync' },
      )
    }
    else {
      active.onChange()
    }
    if (mode() === 'OneTime') {
      active.stopModelWatch?.()
      active.stopModelWatch = undefined
      active.stopContextWatch?.()
      active.stopContextWatch = undefined
    }
  }
  propertyBindings.set(name, active)
  if (info.path) {
    active.stopModelWatch = watch(() => modelContext.getModel(modelName), bindToModel, { immediate: true, flush: 'sync' })
    if (mode() !== 'OneTime')
      active.stopContextWatch = watch(() => modelContext.getBindingContext(modelName), () => bindToModel(modelContext.getModel(modelName)), { flush: 'sync' })
  }
  else {
    active.onChange()
  }
  active.stopPropertyWatch = watch(() => getPropertySafe(name), (value) => {
    if (active.applying || mode() !== 'TwoWay' || info.formatter || !active.resolvedPath)
      return
    if (active.nativeBinding?.setExternalValue)
      void Promise.resolve(active.nativeBinding.setExternalValue(value)).catch(() => undefined)
    else if (active.nativeBinding?.setValue)
      void Promise.resolve(active.nativeBinding.setValue(value)).catch(() => undefined)
    else
      writeModelPath(modelContext.getModel(modelName), active.resolvedPath, value)
  }, { deep: true, flush: 'sync' })
  return api
}
function getPropertySafe(name: string) {
  if (!ui5WizardStepMetadata.getProperty(name))
    return undefined
  return getProperty(name as Parameters<typeof getProperty>[0])
}
function setPropertySafe(name: string, value: unknown) {
  if (!ui5WizardStepMetadata.getProperty(name))
    return api
  return setProperty(name as Parameters<typeof getProperty>[0], value as Parameters<typeof setProperty>[1])
}
function unbindProperty(name: string, suppressReset = false) {
  const active = propertyBindings.get(name)
  if (!active)
    return api
  disposePropertyBinding(active)
  propertyBindings.delete(name)
  if (!suppressReset) {
    const property = ui5WizardStepMetadata.getProperty(name)
    if (property)
      setPropertySafe(name, property.defaultValue)
  }
  return api
}
function getBinding(name: string): Ui5BindingHandle | undefined {
  const active = propertyBindings.get(name)
  if (active) {
    return active.nativeBinding ?? {
      getValue: () => getPropertySafe(name),
      setValue: value => setPropertySafe(name, value),
      getPath: () => active.info.path ?? '',
    }
  }
  const aggregation = aggregationBindings.get(name)
  if (aggregation) {
    return aggregation.nativeBinding ?? {
      getPath: () => aggregation.info.path,
      getValue: () => [...aggregation.generatedItems],
      getContexts: () => [],
    }
  }
  return undefined
}
function isBound(name?: string) {
  return name === undefined
    ? propertyBindings.size > 0 || aggregationBindings.size > 0
    : propertyBindings.has(name) || aggregationBindings.has(name)
}
function disposeAggregationBinding(active: ActiveWizardStepAggregationBinding) {
  active.requestVersion++
  active.stopModelWatch?.()
  active.stopContextWatch?.()
  active.nativeBinding?.detachChange?.(active.onChange)
  active.nativeBinding?.destroy?.()
  active.nativeBinding = undefined
  active.generatedItems = []
}
function resolveAggregationTemplateValue(value: unknown, context: Ui5ModelBindingContext) {
  if (!value || typeof value !== 'object' || !('path' in value) || typeof value.path !== 'string')
    return value
  const separator = value.path.indexOf('>')
  const path = separator >= 0 ? value.path.slice(separator + 1) : value.path
  return context.getProperty?.(path) ?? context.getObject?.(path)
}
function createBoundAggregationItem(active: ActiveWizardStepAggregationBinding, context: Ui5ModelBindingContext, index: number) {
  const itemId = `${controlId.value}-${active.info.path.replace(/[^\w-]+/g, '-')}-${index}`
  const factory = active.info.factory ?? (typeof active.info.template === 'function' ? active.info.template as NonNullable<typeof active.info.factory> : undefined)
  if (factory)
    return factory(itemId, context)
  const template = active.info.template
  if (template && typeof template === 'object' && typeof (template as { clone?: unknown }).clone === 'function') {
    const clone = (template as { clone: (suffix?: string) => unknown }).clone(`${itemId}-${index}`)
    if (clone && typeof clone === 'object' && typeof (clone as { setBindingContext?: unknown }).setBindingContext === 'function')
      (clone as { setBindingContext: (context: Ui5ModelBindingContext, modelName?: string) => unknown }).setBindingContext(context, active.modelName)
    return clone
  }
  if (template && typeof template === 'object' && 'type' in template && 'props' in template) {
    const vnode = template as VNode
    const boundProps = Object.fromEntries(Object.entries(vnode.props ?? {}).map(([key, value]) => [key, resolveAggregationTemplateValue(value, context)]))
    return cloneVNode(vnode, { ...boundProps, key: itemId, id: itemId })
  }
  if (template && typeof template === 'object')
    return Object.fromEntries(Object.entries(template).map(([key, value]) => [key, resolveAggregationTemplateValue(value, context)]))
  throw new Error(`Missing template or factory function for aggregation binding "${active.info.path}".`)
}
function updateBoundAggregation(name: string, active: ActiveWizardStepAggregationBinding, contexts: Ui5ModelBindingContext[]) {
  if (aggregationBindings.get(name) !== active)
    return
  const items = contexts.map((context, index) => createBoundAggregationItem(active, context, index))
  active.generatedItems = items
  setAggregation(name as 'content', items as VNode[])
}
function bindAggregation(name: string, input: Ui5BindingInput, template?: unknown) {
  const aggregation = ui5WizardStepMetadata.getAggregation(name)
  if (!aggregation)
    throw new Error(`Aggregation "${name}" does not exist in sap.m.WizardStep.`)
  if (!aggregation.multiple)
    throw new Error(`Binding of single aggregation "${name}" is not supported.`)
  if (name !== 'content')
    throw new Error(`Aggregation binding for "${name}" is not supported by sap.m.WizardStep.`)
  const info = normalizePropertyBindingInfo(input)
  if (template !== undefined && info.template === undefined) {
    if (typeof template === 'function')
      info.factory = template as NonNullable<typeof info.factory>
    else
      info.template = template
  }
  if (!info.path)
    throw new TypeError(`An aggregation binding for "${name}" requires a path.`)
  if (!info.factory && !info.template)
    throw new Error(`Aggregation binding for "${name}" requires a template or factory.`)
  unbindAggregation(name, true)
  const modelName = info.model === undefined ? undefined : modelNameKey(info.model)
  const active: ActiveWizardStepAggregationBinding = { info: info as Ui5BindingInfo & { path: string }, modelName, generatedItems: [], requestVersion: 0, onChange: () => {} }
  const bindToModel = (model: Ui5ModelInstance | undefined) => {
    active.nativeBinding?.detachChange?.(active.onChange)
    active.nativeBinding?.destroy?.()
    active.nativeBinding = undefined
    active.requestVersion++
    if (!model) {
      setAggregation('content', [])
      return
    }
    const nativeModel = model as Ui5ModelInstance & { version?: string, bindList?: (...args: unknown[]) => Ui5BindingHandle }
    const parentContext = modelContext.getBindingContext(modelName)
    const path = info.path!.startsWith('/') || !parentContext
      ? info.path!
      : `${parentContext.getPath().replace(/\/$/, '')}/${info.path!.replace(/^\/+/, '')}`
    if (typeof nativeModel.bindList !== 'function') {
      const values = resolveModelPath(model, path)
      if (!Array.isArray(values))
        throw new TypeError(`Model for aggregation "${name}" does not support list binding.`)
      updateBoundAggregation(name, active, values.map((value, index) => ({
        getPath: () => `${path.replace(/\/$/, '')}/${index}`,
        getObject: (relativePath = '') => relativePath ? resolveModelPath(value, relativePath) : value,
        getProperty: (relativePath: string) => resolveModelPath(value, relativePath),
      })))
      return
    }
    const sorters = info.sorters ?? info.sorter
    active.nativeBinding = nativeModel.version
      ? nativeModel.bindList(path, info.parameters ?? {})
      : nativeModel.bindList(info.path!, parentContext, sorters, info.filters, info.parameters)
    active.nativeBinding.attachChange?.(active.onChange)
    active.onChange()
  }
  active.onChange = () => {
    const binding = active.nativeBinding
    if (!binding)
      return
    const version = ++active.requestVersion
    const length = binding.getLength?.() ?? 0
    const apply = (contexts: Ui5ModelBindingContext[]) => {
      if (version === active.requestVersion && binding === active.nativeBinding)
        updateBoundAggregation(name, active, contexts)
    }
    if (binding.requestContexts) {
      void binding.requestContexts(0, Math.max(1, length || 100)).then(apply).catch(() => apply(binding.getCurrentContexts?.() ?? []))
      return
    }
    apply(binding.getContexts?.(0, length || 100) ?? binding.getCurrentContexts?.() ?? [])
  }
  aggregationBindings.set(name, active)
  setAggregation('content', [])
  active.stopModelWatch = watch(() => modelContext.getModel(modelName), bindToModel, { immediate: true, flush: 'sync' })
  active.stopContextWatch = watch(() => modelContext.getBindingContext(modelName), () => bindToModel(modelContext.getModel(modelName)), { flush: 'sync' })
  return api
}
function unbindAggregation(name: string, suppressReset = false) {
  if (!ui5WizardStepMetadata.getAggregation(name))
    throw new Error(`Aggregation "${name}" does not exist in sap.m.WizardStep.`)
  const active = aggregationBindings.get(name)
  if (!active)
    return api
  disposeAggregationBinding(active)
  aggregationBindings.delete(name)
  if (!suppressReset)
    setAggregation('content', [])
  return api
}
function disposeObjectBinding(active: ActiveWizardStepObjectBinding) {
  active.stopModelWatch?.()
  active.stopContextWatch?.()
  active.nativeBinding?.detachChange?.(active.onChange)
  active.nativeBinding?.destroy?.()
  active.nativeBinding = undefined
  active.context = undefined
  active.nativeContext = undefined
}
function bindObject(input: Ui5BindingInput) {
  const info = normalizePropertyBindingInfo(input)
  if (!info.path)
    throw new TypeError('An object binding requires a path.')
  const modelName = info.model === undefined ? undefined : modelNameKey(info.model)
  const key = modelName ?? ''
  const previous = objectBindings.get(key)
  const parentContext = previous?.parentContext ?? modelContext.getParentBindingContext?.(modelName) ?? getBindingContext(modelName)
  if (previous)
    disposeObjectBinding(previous)
  const active: ActiveWizardStepObjectBinding = { info: info as Ui5BindingInfo & { path: string }, modelName, parentContext, onChange: () => {} }
  active.onChange = () => {
    if (objectBindings.get(key) !== active || active.context === undefined)
      return
    const nativeContext = active.nativeBinding?.getBoundContext?.()
    const nativeContextChanged = active.nativeContext !== undefined && active.nativeContext !== nativeContext
    const contextWasAlreadySet = getBindingContext(modelName) === active.context
    active.nativeContext = nativeContext
    setBindingContext(active.context, modelName)
    if (nativeContextChanged && contextWasAlreadySet)
      fire('modelContextChange')
  }
  const bindToModel = (model: Ui5ModelInstance | undefined) => {
    active.nativeBinding?.detachChange?.(active.onChange)
    active.nativeBinding?.destroy?.()
    active.nativeBinding = undefined
    active.context = undefined
    active.nativeContext = undefined
    if (!model) {
      active.context = active.parentContext
      setBindingContext(active.parentContext, modelName)
      return
    }
    const nativeModel = model as Ui5ModelInstance & {
      bindContext?: (path: string, context?: unknown, parameters?: Record<string, unknown>) => Ui5BindingHandle
      bindObject?: (path: string, context?: unknown, parameters?: Record<string, unknown>) => Ui5BindingHandle
      getProperty?: (path: string) => unknown
      getObject?: (path?: string) => unknown
    }
    const nativeParentContext = (active.parentContext as Ui5ModelBindingContext & Ui5BindingHandle | null | undefined)?.getBoundContext?.() ?? active.parentContext
    const binding = nativeModel.bindContext?.(info.path!, nativeParentContext, info.parameters)
      ?? nativeModel.bindObject?.(info.path!, nativeParentContext, info.parameters)
    const parentPath = active.parentContext?.getPath()?.replace(/\/$/, '') ?? ''
    const resolvedPath = info.path!.startsWith('/') || !parentPath ? info.path! : `${parentPath}/${info.path!.replace(/^\/+/, '')}`
    const getNativeContext = () => binding?.getBoundContext?.() as (Ui5ModelBindingContext & Ui5BindingHandle) | undefined
    const context: Ui5ModelBindingContext = {
      getPath: () => getNativeContext()?.getPath?.() ?? resolvedPath,
      getObject: (relativePath = '') => {
        const nativeContext = getNativeContext()
        if (nativeContext?.getObject)
          return nativeContext.getObject(relativePath)
        if (binding?.getObject)
          return binding.getObject(relativePath)
        const path = relativePath ? `${resolvedPath.replace(/\/$/, '')}/${relativePath.replace(/^\//, '')}` : resolvedPath
        return nativeModel.getProperty?.(path) ?? nativeModel.getObject?.(path) ?? resolveModelPath(nativeModel, path)
      },
      getProperty: (relativePath: string) => {
        const nativeContext = getNativeContext()
        return nativeContext?.getProperty?.(relativePath) ?? context.getObject?.(relativePath)
      },
    }
    active.context = context
    active.nativeBinding = binding ?? {
      getPath: () => resolvedPath,
      getBoundContext: () => context,
      getObject: relativePath => context.getObject?.(relativePath),
      getValue: () => context.getObject?.(),
      destroy: () => undefined,
    }
    active.nativeBinding.attachChange?.(active.onChange)
    active.onChange()
  }
  objectBindings.set(key, active)
  active.stopModelWatch = watch(() => modelContext.getModel(modelName), bindToModel, { immediate: true, flush: 'sync' })
  active.stopContextWatch = watch(() => modelContext.getParentBindingContext?.(modelName), (context) => {
    if (context === active.parentContext)
      return
    active.parentContext = context
    bindToModel(modelContext.getModel(modelName))
  }, { flush: 'sync' })
  return api
}
function unbindObject(modelName?: string) {
  const key = modelNameKey(modelName)
  const active = objectBindings.get(key)
  if (active) {
    disposeObjectBinding(active)
    objectBindings.delete(key)
    setBindingContext(undefined, modelName)
  }
  return api
}
function getObjectBinding(modelName?: string) {
  return objectBindings.get(modelNameKey(modelName))?.nativeBinding
}
function findAggregatedObjects(recursive = false, condition?: (element: unknown) => boolean, includeBindingTemplates = false) {
  void includeBindingTemplates
  const found: unknown[] = []
  const visited = new Set<unknown>([api])
  const visitedOwners = new Set<unknown>()
  const visitOwner = (owner: Ui5WizardStepPublicApi, metadata: typeof ui5WizardStepMetadata) => {
    if (visitedOwners.has(owner))
      return
    visitedOwners.add(owner)
    for (const name of Object.keys(metadata.getAllAggregations())) {
      const aggregation = (owner.getAggregation as (name: string) => unknown)(name)
      for (const child of Array.isArray(aggregation) ? aggregation : [aggregation]) {
        const exposed = child && typeof child === 'object' && 'component' in child
          ? ((child as VNode).component?.exposed ?? (child as VNode).component?.proxy ?? child)
          : child
        if (!exposed || (typeof exposed !== 'object' && typeof exposed !== 'function') || visited.has(exposed))
          continue
        visited.add(exposed)
        if (!condition || condition(exposed))
          found.push(exposed)
        const nested = exposed as Ui5WizardStepPublicApi
        const nestedMetadata = nested.getMetadata?.() as typeof ui5WizardStepMetadata | undefined
        if (recursive && nestedMetadata && typeof nested.getAggregation === 'function')
          visitOwner(nested, nestedMetadata)
      }
    }
  }
  visitOwner(api, ui5WizardStepMetadata)
  return found
}
function findElements(recursive = false, condition?: (element: unknown) => boolean, includeBindingTemplates = false) {
  return findAggregatedObjects(recursive, condition, includeBindingTemplates)
}
function placeAt(reference: string | Element | { getDomRef: () => Element | null }, position: 'first' | 'last' | 'only' | number = 'last') {
  const element = root.value
  const target = typeof reference === 'string'
    ? typeof document === 'undefined' ? null : document.getElementById(reference)
    : typeof Element !== 'undefined' && reference instanceof Element
      ? reference
      : 'getDomRef' in reference ? reference.getDomRef() : null
  if (!element || !target)
    return api
  if (target === element || element.contains(target))
    throw new Error('placeAt() target must not be the WizardStep or its descendant.')
  if (typeof position === 'number' && !Number.isInteger(position))
    throw new TypeError('placeAt() position must be an integer.')
  if (position === 'only')
    target.replaceChildren(element)
  else if (position === 'first')
    target.insertBefore(element, target.firstChild)
  else if (position === 'last')
    target.appendChild(element)
  else
    target.insertBefore(element, target.childNodes[Math.max(0, position)] ?? null)
  return api
}
function focus(options?: FocusOptions & { targetInfo?: unknown }) {
  const element = root.value
  if (!element)
    return
  const focusable = element.querySelector<HTMLElement>('a[href],button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')
  const target = focusable ?? (element.tabIndex >= 0 ? element : null)
  target?.focus(options)
}
function isFocusable() {
  const element = root.value
  if (!element || !element.isConnected || !visible.value || blocked.value || busyIndicatorVisible.value)
    return false
  const view = element.ownerDocument.defaultView
  if (!view)
    return false
  for (let ancestor: HTMLElement | null = element; ancestor; ancestor = ancestor.parentElement) {
    const style = view.getComputedStyle(ancestor)
    if (ancestor.hidden || style.display === 'none' || style.visibility === 'hidden' || ancestor.inert)
      return false
  }
  return element.tabIndex >= 0
}
function setBusy(value: boolean) {
  value = normalizeWizardStepProperty('busy', value) as boolean
  if (busy.value === value)
    return api
  busy.value = value
  emit('update:busy', value)
  return api
}
function setBlocked(value: boolean) {
  value = normalizeWizardStepProperty('blocked', value) as boolean
  if (blocked.value === value)
    return api
  blocked.value = value
  emit('update:blocked', value)
  return api
}
function setBusyIndicatorDelay(value: number) {
  value = normalizeWizardStepProperty('busyIndicatorDelay', value) as number
  if (busyIndicatorDelay.value === value)
    return api
  busyIndicatorDelay.value = value
  emit('update:busyIndicatorDelay', value)
  return api
}
function setBusyIndicatorSize(value: Ui5BusyIndicatorSize) {
  value = normalizeWizardStepProperty('busyIndicatorSize', value) as Ui5BusyIndicatorSize
  if (busyIndicatorSize.value === value)
    return api
  busyIndicatorSize.value = value
  emit('update:busyIndicatorSize', value)
  return api
}
function validateAggregation(name: string) {
  if (!ui5WizardStepMetadata.getManagedAggregation(name))
    throw new Error(`Aggregation "${name}" does not exist in ${api}.`)
}
function getAggregation(name: 'content'): VNode[]
function getAggregation(name: 'tooltip'): Ui5ElementTooltip
function getAggregation(name: 'layoutData'): unknown | null
function getAggregation(name: 'customData'): Ui5CustomData[]
function getAggregation(name: 'dependents'): unknown[]
function getAggregation(name: 'dragDropConfig'): unknown[]
function getAggregation(name: 'content' | 'tooltip' | 'layoutData' | 'customData' | 'dependents' | 'dragDropConfig'): VNode[] | Ui5ElementTooltip | Ui5CustomData[] | unknown[] | unknown | null {
  validateAggregation(name)
  if (name === 'tooltip')
    return tooltipValue.value
  if (name === 'layoutData')
    return layoutData.value
  if (name === 'customData')
    return getCustomData()
  if (name === 'dependents')
    return getDependents()
  if (name === 'dragDropConfig')
    return getDragDropConfig()
  return getContent()
}
function setAggregation(name: 'content', value: VNode[]): Ui5WizardStepPublicApi
function setAggregation(name: 'tooltip', value: Ui5ElementTooltip): Ui5WizardStepPublicApi
function setAggregation(name: 'layoutData', value: unknown | null): Ui5WizardStepPublicApi
function setAggregation(name: 'customData', value: Array<Ui5CustomData | Ui5CustomDataSettings>): Ui5WizardStepPublicApi
function setAggregation(name: 'dependents', value: unknown[]): Ui5WizardStepPublicApi
function setAggregation(name: 'dragDropConfig', value: unknown[]): Ui5WizardStepPublicApi
function setAggregation(name: 'content' | 'tooltip' | 'layoutData' | 'customData' | 'dependents' | 'dragDropConfig', value: VNode[] | Ui5ElementTooltip | Ui5CustomData[] | Ui5CustomDataSettings[] | unknown[] | unknown | null): Ui5WizardStepPublicApi {
  validateAggregation(name)
  if (name === 'tooltip')
    return setTooltip(value as Ui5ElementTooltip)
  if (name === 'layoutData')
    return setLayoutData(value)
  if (name === 'customData') {
    publishCustomData((value as Array<Ui5CustomData | Ui5CustomDataSettings>).map(normalizeCustomData))
    return api
  }
  if (name === 'dependents') {
    setDependents(value as unknown[])
    return api
  }
  if (name === 'dragDropConfig') {
    setDragDropConfigs(value as unknown[])
    return api
  }
  content.value = [...value as VNode[]]
  emit('update:content', content.value)
  return api
}
function setAggregationByName(name: string, value: unknown) {
  return (setAggregation as (aggregationName: string, aggregationValue: unknown) => Ui5WizardStepPublicApi)(name, value)
}
function destroyAggregation(name: 'content' | 'tooltip' | 'layoutData' | 'customData' | 'dependents' | 'dragDropConfig') {
  validateAggregation(name)
  if (name === 'tooltip')
    return destroyTooltip()
  if (name === 'layoutData')
    return destroyLayoutData()
  if (name === 'customData')
    return destroyCustomData()
  if (name === 'dependents')
    return destroyDependents()
  if (name === 'dragDropConfig')
    return destroyDragDropConfig()
  return destroyContent()
}
function validateMultipleAggregation(name: string) {
  validateAggregation(name)
  if (!ui5WizardStepMetadata.getManagedAggregation(name)?.multiple)
    throw new Error(`Aggregation "${name}" is not a multiple aggregation in ${api}.`)
}
function indexOfAggregation(name: string, value: unknown) {
  const aggregation = ui5WizardStepMetadata.getManagedAggregation(name)
  if (!aggregation)
    return -1
  if (!aggregation.multiple)
    return -2
  if (name === 'content') {
    if (typeof value === 'string')
      return getContent().findIndex(item => item.props?.id === value)
    return indexOfContent(value as VNode)
  }
  if (name === 'customData')
    return indexOfCustomData(value as Ui5CustomData | string)
  if (name === 'dependents')
    return indexOfDependent(value)
  if (name === 'dragDropConfig')
    return indexOfDragDropConfig(value)
  return -1
}
function addAggregation(name: string, value: unknown, _suppressInvalidate = false) {
  if (!value)
    return api
  validateMultipleAggregation(name)
  const existingIndex = indexOfAggregation(name, value)
  if (existingIndex >= 0)
    removeAggregation(name, existingIndex, true)
  if (name === 'content')
    return addContent(value as VNode)
  if (name === 'customData')
    return addCustomData(value as Ui5CustomData | Ui5CustomDataSettings)
  if (name === 'dependents')
    return addDependent(value)
  return addDragDropConfig(value)
}
function insertAggregation(name: string, value: unknown, index: number, _suppressInvalidate = false) {
  if (!value)
    return api
  validateMultipleAggregation(name)
  if (!Number.isFinite(index))
    throw new TypeError(`Aggregation index must be a finite number for ${api}`)
  if (name === 'content')
    return insertContent(value as VNode, Math.trunc(index))
  if (name === 'customData')
    return insertCustomData(value as Ui5CustomData | Ui5CustomDataSettings, Math.trunc(index))
  if (name === 'dependents')
    return insertDependent(value, Math.trunc(index))
  return insertDragDropConfig(value, Math.trunc(index))
}
function removeAggregation(name: string, value: unknown | number | string, _suppressInvalidate = false) {
  validateMultipleAggregation(name)
  if (name === 'content') {
    const target = typeof value === 'string' ? getContent().findIndex(item => item.props?.id === value) : value
    return typeof target === 'number' ? removeContent(target) : removeContent(target as VNode)
  }
  if (name === 'customData')
    return removeCustomData(value as Ui5CustomData | string | number)
  if (name === 'dependents')
    return removeDependent(value)
  return removeDragDropConfig(value)
}
function removeAllAggregation(name: string, _suppressInvalidate = false) {
  validateMultipleAggregation(name)
  if (name === 'content')
    return removeAllContent()
  if (name === 'customData')
    return removeAllCustomData()
  if (name === 'dependents')
    return removeAllDependents()
  return removeAllDragDropConfig()
}
function updateAggregation(_name: string, _changeReason?: string, _eventInfo?: unknown) {}
function refreshAggregation(_name: string) {}
function setLast(value: boolean) {
  context.bLast = value
  lastStep.value = value
  return api
}
function activate() {
  activated.value = true
  setLast(true)
  return fire('activate')
}
function deactivate() {
  activated.value = false
  return api
}
function complete() {
  setLast(Boolean(context.bReviewStep))
  return fire('complete')
}
function _activate() {
  activate()
}
function _deactivate() {
  deactivate()
}
function _complete() {
  complete()
}
function _getNumberInvisibleText() {
  return numberInvisibleText
}
function _setNumberInvisibleText(number: number) {
  numberInvisibleText.setText(`${getUi5SapMMessage(localeLanguage.value, 'WIZARD_STEP')}${number} ${title.value}`)
  return numberInvisibleText
}
function getContent() {
  return instance?.slots.default ? instance.slots.default() : content.value
}
function indexOfContent(value: VNode) {
  const contentControls = getContent()
  const exactIndex = contentControls.indexOf(value)
  if (exactIndex !== -1 || !value.component)
    return exactIndex

  // Vue may clone slot VNodes between renders while keeping the same component
  // instance. Treat that instance as the stable control identity.
  return contentControls.findIndex(control => control.component === value.component)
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
function normalizedBrowserEventNames(eventTypes: string) {
  return eventTypes.trim().split(/\s+/).filter(Boolean).map(name => name.split('.')[0] ?? '').filter(Boolean)
}
function bindBrowserEvent(element: HTMLDivElement, binding: BrowserEventBinding) {
  for (const name of binding.eventNames)
    element.addEventListener(name, binding.proxy)
}
function unbindBrowserEvent(element: HTMLDivElement, binding: BrowserEventBinding) {
  for (const name of binding.eventNames)
    element.removeEventListener(name, binding.proxy)
}
function rebindBrowserEvents(element: HTMLDivElement | null) {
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
function eventDelegateBindings(delegate: Ui5WizardStepEventDelegate, listener: unknown, callBefore: boolean): EventDelegateBinding {
  const eventBindings: EventDelegateBinding['eventBindings'] = []
  for (const [method, callback] of Object.entries(delegate)) {
    if (!/^on[a-z]/.test(method) || typeof callback !== 'function')
      continue
    const eventName = method.slice(2).toLowerCase()
    eventBindings.push({ eventName, handler: event => callback.call(listener, event) })
  }
  return { delegate, listener, callBefore, eventBindings }
}
function bindEventDelegate(element: HTMLDivElement, binding: EventDelegateBinding) {
  for (const eventBinding of binding.eventBindings)
    element.addEventListener(eventBinding.eventName, eventBinding.handler, binding.callBefore)
}
function unbindEventDelegate(element: HTMLDivElement, binding: EventDelegateBinding) {
  for (const eventBinding of binding.eventBindings)
    element.removeEventListener(eventBinding.eventName, eventBinding.handler, binding.callBefore)
}
function rebindEventDelegates(element: HTMLDivElement | null) {
  if (eventDelegateElement === element)
    return
  if (eventDelegateElement) {
    for (const binding of eventDelegates)
      unbindEventDelegate(eventDelegateElement, binding)
  }
  eventDelegateElement = element
  if (eventDelegateElement) {
    for (const binding of eventDelegates)
      bindEventDelegate(eventDelegateElement, binding)
  }
}
function addDelegate(delegate: Ui5WizardStepEventDelegate, callBefore = false, listener: unknown = delegate) {
  if (!delegate)
    return api
  removeDelegate(delegate)
  const binding = eventDelegateBindings(delegate, listener, callBefore)
  eventDelegates.push(binding)
  if (root.value && root.value !== eventDelegateElement)
    rebindEventDelegates(root.value)
  else if (eventDelegateElement)
    bindEventDelegate(eventDelegateElement, binding)
  return api
}
function removeDelegate(delegate: Ui5WizardStepEventDelegate) {
  for (let index = eventDelegates.length - 1; index >= 0; index--) {
    const binding = eventDelegates[index]
    if (binding?.delegate !== delegate)
      continue
    if (eventDelegateElement)
      unbindEventDelegate(eventDelegateElement, binding)
    eventDelegates.splice(index, 1)
  }
  return api
}
function addEventDelegate(delegate: Ui5WizardStepEventDelegate, listener: unknown = delegate) {
  return addDelegate(delegate, false, listener)
}
function removeEventDelegate(delegate: Ui5WizardStepEventDelegate) {
  return removeDelegate(delegate)
}
function attachBrowserEvent(eventTypes: string, handler: Ui5WizardStepBrowserEventHandler, listener: unknown = api) {
  if (typeof eventTypes !== 'string' || !eventTypes || typeof handler !== 'function')
    return api
  const eventNames = normalizedBrowserEventNames(eventTypes)
  if (!eventNames.length)
    return api
  const context = listener || api
  const proxy = handler.bind(context) as EventListener
  const binding = { eventType: eventTypes, eventNames, handler, listener: context, proxy }
  browserEventBindings.push(binding)
  if (root.value && root.value !== browserEventElement)
    rebindBrowserEvents(root.value)
  else if (browserEventElement)
    bindBrowserEvent(browserEventElement, binding)
  return api
}
function detachBrowserEvent(eventTypes: string, handler: Ui5WizardStepBrowserEventHandler, listener: unknown = api) {
  if (typeof eventTypes !== 'string' || !eventTypes || typeof handler !== 'function')
    return api
  const context = listener || api
  for (let index = browserEventBindings.length - 1; index >= 0; index--) {
    const binding = browserEventBindings[index]
    if (binding?.eventType !== eventTypes || binding.handler !== handler || binding.listener !== context)
      continue
    if (browserEventElement)
      unbindBrowserEvent(browserEventElement, binding)
    browserEventBindings.splice(index, 1)
  }
  return api
}
function destroy() {
  if (destroyStarted.value)
    return api
  destroyStarted.value = true
  rebindBrowserEvents(null)
  rebindEventDelegates(null)
  browserEventBindings.length = 0
  eventDelegates.length = 0
  eventHandlers.clear()
  for (const binding of propertyBindings.values())
    disposePropertyBinding(binding)
  propertyBindings.clear()
  clearTimeout(busyIndicatorTimer)
  if (buttonAnimationFrame !== undefined) {
    cancelAnimationFrame(buttonAnimationFrame)
    buttonAnimationFrame = undefined
  }
  destroyCustomData()
  destroyDependents()
  destroyDragDropConfig()
  destroyLayoutData()
  destroyTooltip()
  destroyed.value = true
  return api
}
watch(root, (element) => {
  rebindBrowserEvents(element)
  rebindEventDelegates(element)
}, { flush: 'post' })

api = {
  getId: () => controlId.value,
  getIdForLabel: () => controlId.value,
  getParent,
  getModel,
  setModel,
  hasModel,
  getOwnModels,
  getBindingContext,
  getBindingContextPath,
  setBindingContext,
  getDomRef: (suffix?: string) => destroyed.value ? null : suffix ? document.getElementById(`${controlId.value}-${suffix}`) : root.value,
  getInterface: () => api,
  isDestroyed: () => destroyed.value,
  isDestroyStarted: () => destroyStarted.value,
  destroy,
  toString: () => `Element sap.m.WizardStep#${controlId.value}`,
  allowTextSelection: (allow) => {
    textSelectionAllowed.value = allow
    return api
  },
  ...styleClassApi,
  getVisible: () => visible.value,
  setVisible,
  getBlocked: () => blocked.value,
  setBlocked,
  getBusy: () => busy.value,
  setBusy,
  isBusy: () => busy.value,
  getBusyIndicatorDelay: () => busyIndicatorDelay.value,
  setBusyIndicatorDelay,
  getBusyIndicatorSize: () => busyIndicatorSize.value,
  setBusyIndicatorSize,
  getLayoutData: () => layoutData.value,
  setLayoutData,
  getMetadata: () => ui5WizardStepMetadata,
  applySettings,
  clone,
  isA: name => (Array.isArray(name) ? name : [name]).some(type => ui5WizardStepMetadata.isA(type)),
  getTitle: () => title.value,
  setTitle: value => update('title', value),
  getIcon: () => icon.value,
  setIcon: value => update('icon', value),
  getValidated: () => validated.value,
  setValidated: value => update('validated', value),
  getOptional: () => optional.value,
  setOptional: value => update('optional', value),
  getTitleLevel: () => titleLevel.value,
  setTitleLevel,
  getNextStep: () => nextStep.value,
  setNextStep,
  getSubsequentSteps: () => [...subsequentSteps.value],
  addSubsequentStep,
  insertSubsequentStep,
  removeSubsequentStep,
  removeAllSubsequentSteps,
  getContent,
  indexOfContent,
  addContent,
  insertContent,
  removeContent,
  removeAllContent,
  destroyContent,
  data,
  getCustomData,
  addCustomData,
  insertCustomData,
  indexOfCustomData,
  removeCustomData,
  removeAllCustomData,
  destroyCustomData,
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
  getProperty,
  setProperty,
  prop,
  getOriginInfo,
  bindProperty,
  unbindProperty,
  getBinding,
  isBound,
  bindAggregation,
  unbindAggregation,
  bindObject,
  unbindObject,
  getObjectBinding,
  bindContext: bindObject,
  unbindContext: unbindObject,
  bindElement: bindObject,
  unbindElement: unbindObject,
  getElementBinding: getObjectBinding,
  findAggregatedObjects,
  findElements,
  placeAt,
  focus,
  isFocusable,
  getAssociation,
  setAssociation,
  getFieldHelpDisplay: () => fieldHelpDisplay.value,
  setFieldHelpDisplay,
  getAggregation,
  setAggregation,
  addAggregation,
  insertAggregation,
  removeAggregation,
  removeAllAggregation,
  indexOfAggregation,
  updateAggregation,
  refreshAggregation,
  destroyAggregation,
  attachBrowserEvent,
  detachBrowserEvent,
  setWizardContext,
  setLast,
  setButtonVisibility: updateButtonVisibility,
  fireActivate: () => fire('activate'),
  fireComplete: () => fire('complete'),
  _activate,
  _deactivate,
  _complete,
  displayButton,
  _getNumberInvisibleText,
  _setNumberInvisibleText,
  getFieldGroupIds: () => [...fieldGroupIds.value],
  setFieldGroupIds,
  checkFieldGroupIds,
  getControlsByFieldGroupId,
  getControlsByFieldGroup: getControlsByFieldGroupId,
  triggerValidateFieldGroup,
  attachValidateFieldGroup,
  detachValidateFieldGroup: (handler, listener) => detachEvent('validateFieldGroup', handler, listener),
  fireValidateFieldGroup: (parameters) => {
    fireEvent('validateFieldGroup', parameters)
    return api
  },
  getTooltip: () => tooltipValue.value,
  setTooltip,
  destroyLayoutData,
  getTooltip_AsString: () => getTooltipAsString(tooltipValue.value),
  getTooltip_Text: () => getTooltipText(tooltipValue.value),
  destroyTooltip,
  addDelegate,
  removeDelegate,
  addEventDelegate,
  removeEventDelegate,
  attachActivate,
  detachActivate: (handler, listener) => detachEvent('activate', handler, listener),
  attachComplete,
  detachComplete: (handler, listener) => detachEvent('complete', handler, listener),
  attachEvent,
  attachFormatError: (...args: unknown[]) => attachEvent('formatError', ...args),
  attachModelContextChange: (...args: unknown[]) => attachEvent('modelContextChange', ...args),
  attachParseError: (...args: unknown[]) => attachEvent('parseError', ...args),
  attachValidationError: (...args: unknown[]) => attachEvent('validationError', ...args),
  attachValidationSuccess: (...args: unknown[]) => attachEvent('validationSuccess', ...args),
  attachEventOnce,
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
  fireModelContextChange: () => fire('modelContextChange'),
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
  hasListeners,
  activate,
  deactivate,
  complete,
}
watch(() => props.active, (value, previous) => {
  activated.value = Boolean(value)
  if (value && !previous)
    fire('activate')
}, { immediate: true })
watch(() => props.wizardContext, value => value && setWizardContext(value), { immediate: true, deep: true })
watch(() => props.customData, value => syncCustomData(value ?? []), { immediate: true })
watch(() => props.dependents, value => setDependents(value ?? []), { immediate: true })
watch(() => props.dragDropConfig, value => setDragDropConfigs(value ?? []), { immediate: true })
onBeforeUnmount(() => {
  for (const [item, unsubscribe] of customDataUnsubscribes) {
    unsubscribe()
    item.setParent(null)
  }
  customDataUnsubscribes.clear()
  destroyDependents()
  destroyDragDropConfig()
})
withUi5ManagedObjectFallbacks(api, ui5WizardStepMetadata, { instance: getCurrentInstance() })
defineExpose(api)
</script>

<template>
  <span v-if="!renderedVisible || destroyed" :id="`sap-ui-invisible-${controlId}`" :data-sap-ui="`sap-ui-invisible-${controlId}`" aria-hidden="true" class="sapUiHiddenPlaceholder" />
  <div
    v-else
    :id="controlId"
    ref="root"
    v-bind="rootAttributes"
    class="sapMWizardStep"
    :class="[styleClasses, { sapMWizardLastActivatedStep: lastStep, sapMWizardStepActivated: activated, sapUiSelectable: textSelectionAllowed, sapUiLocalBusy: busyIndicatorVisible }]"
    role="region"
    :aria-labelledby="`${controlId}-NumberedTitle`"
    :data-ui5-field-group-ids="fieldGroupIds.length ? fieldGroupIds.join(',') : undefined"
    :title="getTooltipAsString(tooltipValue) || undefined"
    :aria-busy="busyIndicatorVisible ? 'true' : undefined"
    :style="busyIndicatorVisible || blocked ? { position: 'relative' } : undefined"
    data-sap-ui-fastnavgroup="true"
  >
    <span :id="`${controlId}-NumberedTitle`" class="sapUiInvisibleText">{{ invisibleTitle }}</span>
    <component :is="titleLevel.toLowerCase()" :id="`${controlId}-Title`" class="sapMWizardStepTitle">
      {{ orderText }}{{ title }}
    </component>
    <slot v-if="$slots.default" />
    <component :is="node" v-for="(node, index) in content" v-else :key="node.key ?? index" />
    <Ui5Button :id="`${controlId}-nextButton`" class="sapMWizardNextButton" :class="{ sapMWizardNextButtonHidden: !buttonVisible, sapMWizardNextButtonAnimated: buttonAnimated }" :text="buttonText" type="Emphasized" @press="complete" />
    <Ui5LocalBusyIndicator v-if="busyIndicatorVisible" :id="`${controlId}-busyIndicator`" class="sapUiBlockLayer" :size="busyIndicatorSize" :label="messages.busy" :value-text="messages.pleaseWait" />
    <div v-else-if="blocked" :id="`${controlId}-blockedLayer`" class="sapUiBlockLayer" tabindex="0" />
  </div>
</template>
