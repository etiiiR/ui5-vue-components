<script setup lang="ts">
import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { Ui5BindingHandle, Ui5BindingInfo, Ui5BindingInput, Ui5EventDelegate } from './ui5InputBase'
import type { Ui5NumericContentBusyIndicatorSize, Ui5NumericContentCustomData, Ui5NumericContentCustomDataSettings, Ui5NumericContentEventName, Ui5NumericContentFieldHelpDisplay, Ui5NumericContentLoadState, Ui5NumericContentManagedEvent, Ui5NumericContentManagedEventHandler, Ui5NumericContentPressEvent, Ui5NumericContentPressHandler, Ui5NumericContentPropertyName, Ui5NumericContentProps, Ui5NumericContentPublicApi, Ui5NumericContentTooltip } from './ui5NumericContent'
import type { Ui5ObjectStatusMessageKey } from './ui5ObjectStatusLocaleData'
import { useUi5ModelContext } from '@ui5-vue/core/ui5ModelContext'
import { computed, getCurrentInstance, h, nextTick, onBeforeUnmount, onBeforeUpdate, onMounted, onUpdated, ref, shallowReactive, shallowRef, toRaw, useAttrs, useId, watch } from 'vue'
import { createUi5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import { isUi5CssSize } from './ui5CssSize'
import { sapIconRegistry } from './ui5IconRegistry'
import Ui5LocalBusyIndicator from './Ui5LocalBusyIndicator.vue'
import { withUi5ManagedObjectFallbacks } from './ui5ManagedObjectFallbacks'
import { ui5NumericContentMetadata } from './ui5NumericContentMetadata'
import { getUi5SapMMessage } from './ui5ObjectStatusLocale'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5NumericContentProps & {
  ui5CloneBindings?: Record<string, Ui5BindingInfo>
  ui5CloneBindingContexts?: Record<string, Ui5ModelBindingContext | null>
  ui5CloneEvents?: Record<string, Array<{ handler: Ui5NumericContentManagedEventHandler, listener?: unknown, data?: unknown, hasData: boolean, once: boolean }>>
  ui5CloneModels?: Record<string, Ui5ModelInstance>
  ui5CloneObjectBindings?: Record<string, Ui5BindingInfo>
}>(), {
  id: undefined,
  animateTextChange: true,
  formatterValue: false,
  icon: null,
  iconDescription: null,
  indicator: 'None',
  nullifyValue: true,
  scale: null,
  size: 'Auto',
  truncateValueTo: null,
  value: null,
  valueColor: 'Neutral',
  width: null,
  withMargin: true,
  state: 'Loaded',
  adaptiveFontSize: true,
  tooltip: '{AltText}',
  fieldHelpDisplay: null,
  visible: true,
  fieldGroupIds: () => [],
  blocked: false,
  busy: false,
  busyIndicatorDelay: 1000,
  busyIndicatorSize: 'Medium',
  customData: () => [],
  layoutData: null,
  dependents: () => [],
  dragDropConfig: () => [],
})
const emit = defineEmits<{ 'press': [event: Ui5NumericContentPressEvent], 'update:animateTextChange': [value: boolean], 'update:formatterValue': [value: boolean], 'update:icon': [value: string | null], 'update:iconDescription': [value: string | null], 'update:indicator': [value: NonNullable<Ui5NumericContentProps['indicator']>], 'update:nullifyValue': [value: boolean], 'update:scale': [value: string | null], 'update:size': [value: NonNullable<Ui5NumericContentProps['size']>], 'update:truncateValueTo': [value: number | null], 'update:value': [value: string | null], 'update:valueColor': [value: NonNullable<Ui5NumericContentProps['valueColor']>], 'update:width': [value: string | null], 'update:withMargin': [value: boolean], 'update:state': [value: Ui5NumericContentLoadState], 'update:adaptiveFontSize': [value: boolean], 'update:visible': [value: boolean], 'update:tooltip': [value: Ui5NumericContentTooltip], 'update:fieldGroupIds': [value: string[]], 'update:fieldHelpDisplay': [value: Ui5NumericContentFieldHelpDisplay | null], 'update:blocked': [value: boolean], 'update:busy': [value: boolean], 'update:busyIndicatorDelay': [value: number], 'update:busyIndicatorSize': [value: Ui5NumericContentBusyIndicatorSize] }>()
const instance = getCurrentInstance()
const attrs = useAttrs()
const generatedId = useId()
const propertyNames: Ui5NumericContentPropertyName[] = ['animateTextChange', 'formatterValue', 'icon', 'iconDescription', 'indicator', 'nullifyValue', 'scale', 'size', 'truncateValueTo', 'value', 'valueColor', 'width', 'withMargin', 'state', 'adaptiveFontSize', 'tooltip', 'visible', 'fieldGroupIds', 'blocked', 'busy', 'busyIndicatorDelay', 'busyIndicatorSize']
const modelContext = useUi5ModelContext()
const root = ref<HTMLDivElement | null>(null)
const destroyed = ref(false)
const managedParent = shallowRef<{ parent: unknown, aggregationName?: string } | null>(null)
const valueWrapper = ref<HTMLDivElement | null>(null)
const iconElement = ref<HTMLElement | null>(null)
const valueElement = ref<HTMLSpanElement | null>(null)
const indicatorElement = ref<HTMLDivElement | null>(null)
const iconDoesNotFit = ref(false)
const styleClasses = ref<string[]>([])
const textSelectionAllowed = ref(false)
interface EventDelegateRegistration {
  delegate: Ui5EventDelegate
  listener: unknown
  target: HTMLElement | null
  nativeListeners: Array<{ type: string, handler: EventListener }>
}
const eventDelegateRegistrations: EventDelegateRegistration[] = []
interface BrowserEventRegistration {
  eventType: string
  handler: (event: Event) => unknown
  listener: unknown
  target: HTMLElement | null
  proxies: Array<{ type: string, proxy: EventListener }>
}
const browserEventRegistrations: BrowserEventRegistration[] = []
let iconFitObserver: ResizeObserver | undefined

function checkIconFits() {
  const icon = iconElement.value
  const wrapper = valueWrapper.value
  if (!icon || !wrapper) {
    iconDoesNotFit.value = false
    return
  }

  const previousDisplay = icon.style.display
  icon.style.display = ''
  const requiredWidth = icon.getBoundingClientRect().width
    + (valueElement.value?.getBoundingClientRect().width ?? 0)
    + (indicatorElement.value?.getBoundingClientRect().width ?? 0)
  const availableWidth = wrapper.getBoundingClientRect().width
  icon.style.display = previousDisplay
  iconDoesNotFit.value = requiredWidth > availableWidth

  if (iconFitObserver) {
    iconFitObserver.disconnect()
    for (const element of [root.value, wrapper, icon, valueElement.value, indicatorElement.value]) {
      if (element)
        iconFitObserver.observe(element)
    }
  }
}

function scheduleIconFitCheck() {
  void nextTick(checkIconFits)
}

onMounted(() => {
  for (const [modelName, binding] of Object.entries(props.ui5CloneObjectBindings ?? {}))
    bindObject({ ...binding, model: modelName || undefined })
  for (const [name, binding] of Object.entries(props.ui5CloneBindings ?? {})) {
    if (ui5NumericContentMetadata.getAllProperties()[name])
      bindProperty(name, binding)
    else if (name === 'customData' || name === 'dependents' || name === 'dragDropConfig')
      bindAggregation(name, binding, binding.template)
  }
  if (typeof ResizeObserver !== 'undefined') {
    iconFitObserver = new ResizeObserver(checkIconFits)
    checkIconFits()
  }
  else {
    window.addEventListener('resize', checkIconFits)
    checkIconFits()
  }
  for (const registration of eventDelegateRegistrations)
    attachEventDelegate(registration)
  for (const registration of browserEventRegistrations)
    attachBrowserEventBinding(registration)
  notifyEventDelegates('onAfterRendering')
})
onBeforeUpdate(() => notifyEventDelegates('onBeforeRendering'))
onUpdated(() => {
  for (const registration of eventDelegateRegistrations) {
    if (registration.target !== root.value) {
      detachEventDelegate(registration)
      attachEventDelegate(registration)
    }
  }
  for (const registration of browserEventRegistrations) {
    if (registration.target !== root.value) {
      detachBrowserEventBinding(registration)
      attachBrowserEventBinding(registration)
    }
  }
  notifyEventDelegates('onAfterRendering')
})

onBeforeUnmount(() => {
  iconFitObserver?.disconnect()
  window.removeEventListener('resize', checkIconFits)
  managedParent.value = null
})

function normalizeWidth(value: unknown): string | null {
  const normalized = value ?? null
  if (normalized !== null && !isUi5CssSize(normalized as string)) {
    const id = props.id || `ui5-numeric-content-${generatedId}`
    throw new Error(`"${String(normalized)}" is of type ${typeof normalized}, expected sap.ui.core.CSSSize for property "width" of Element sap.m.NumericContent#${id}`)
  }
  return normalized as string | null
}
function normalizeTruncateValueTo(value: unknown): number {
  const normalized = value ?? 0
  if (!Number.isInteger(normalized) && !Number.isNaN(normalized)) {
    const id = props.id || `ui5-numeric-content-${generatedId}`
    throw new Error(`"${String(normalized)}" is of type ${typeof normalized}, expected int for property "truncateValueTo" of Element sap.m.NumericContent#${id}`)
  }
  return normalized as number
}
function normalizeFieldGroupIds(value: unknown): string[] {
  const normalized = value ?? []
  if (!Array.isArray(normalized) || normalized.some(id => typeof id !== 'string')) {
    const id = props.id || `ui5-numeric-content-${generatedId}`
    throw new Error(`"${String(normalized)}" is of type ${typeof normalized}, expected string[] for property "fieldGroupIds" of Element sap.m.NumericContent#${id}`)
  }
  return [...normalized]
}
function normalizeBusyIndicatorDelay(value: unknown): number {
  const normalized = value ?? 1000
  if (typeof normalized !== 'number' || (!Number.isInteger(normalized) && !Number.isNaN(normalized)))
    throw new TypeError('Property "busyIndicatorDelay" of sap.ui.core.Control must be an integer')
  return normalized
}
function normalizeControlBooleanProperty(name: 'blocked' | 'busy', value: unknown): boolean {
  const normalized = value ?? false
  if (typeof normalized !== 'boolean')
    throw new TypeError(`Property "${name}" of sap.ui.core.Control must be a boolean`)
  return normalized
}
type Ui5NumericContentEnumProperty = 'indicator' | 'size' | 'state' | 'valueColor' | 'busyIndicatorSize'
const enumProperties: Record<Ui5NumericContentEnumProperty, { type: string, defaultValue: string, values: readonly string[] }> = {
  indicator: { type: 'sap.m.DeviationIndicator', defaultValue: 'None', values: ['Up', 'Down', 'None'] },
  size: { type: 'sap.m.Size', defaultValue: 'Auto', values: ['XS', 'S', 'M', 'L', 'Auto', 'Responsive'] },
  state: { type: 'sap.m.LoadState', defaultValue: 'Loaded', values: ['Loading', 'Loaded', 'Failed', 'Disabled'] },
  valueColor: { type: 'sap.m.ValueColor', defaultValue: 'Neutral', values: ['Neutral', 'Good', 'Critical', 'Error', 'None'] },
  busyIndicatorSize: { type: 'sap.ui.core.BusyIndicatorSize', defaultValue: 'Medium', values: ['Auto', 'Large', 'Medium', 'Section', 'Small'] },
}
function normalizeEnumProperty<Name extends Ui5NumericContentEnumProperty>(name: Name, value: unknown): NonNullable<Ui5NumericContentProps[Name]> {
  const property = enumProperties[name]
  const normalized = value ?? property.defaultValue
  if (typeof normalized !== 'string' || !property.values.includes(normalized)) {
    const id = props.id || `ui5-numeric-content-${generatedId}`
    throw new Error(`"${String(normalized)}" is of type ${typeof normalized}, expected ${property.type} for property "${name}" of Element sap.m.NumericContent#${id}`)
  }
  return normalized as NonNullable<Ui5NumericContentProps[Name]>
}
const values = ref<Required<Omit<Ui5NumericContentProps, 'id' | 'truncateValueTo' | 'fieldHelpDisplay' | 'customData' | 'layoutData' | 'dependents' | 'dragDropConfig'>> & { truncateValueTo: number }>({
  animateTextChange: props.animateTextChange,
  formatterValue: props.formatterValue,
  icon: props.icon,
  iconDescription: props.iconDescription,
  indicator: normalizeEnumProperty('indicator', props.indicator),
  nullifyValue: props.nullifyValue,
  scale: props.scale,
  size: normalizeEnumProperty('size', props.size),
  truncateValueTo: normalizeTruncateValueTo(props.truncateValueTo),
  value: props.value,
  valueColor: normalizeEnumProperty('valueColor', props.valueColor),
  width: normalizeWidth(props.width),
  withMargin: props.withMargin,
  state: normalizeEnumProperty('state', props.state),
  adaptiveFontSize: props.adaptiveFontSize,
  tooltip: props.tooltip,
  visible: props.visible,
  fieldGroupIds: normalizeFieldGroupIds(props.fieldGroupIds),
  blocked: props.blocked,
  busy: props.busy,
  busyIndicatorDelay: normalizeBusyIndicatorDelay(props.busyIndicatorDelay),
  busyIndicatorSize: normalizeEnumProperty('busyIndicatorSize', props.busyIndicatorSize),
})
interface ActivePropertyBinding {
  info: Ui5BindingInfo
  modelName: string
  applying: boolean
  resolvedPath?: string
  nativeBinding?: Ui5BindingHandle
  adapter?: Ui5BindingHandle
  attachedModel?: Ui5ModelInstance & { detachPropertyChange?: (handler: () => void) => unknown }
  onChange: () => void
  stopModelWatch?: () => void
  stopContextWatch?: () => void
  stopModelValueWatch?: () => void
  stopPropertyWatch?: () => void
  sequence?: number
  writeSequence?: number
}
const propertyBindings = shallowReactive(new Map<Ui5NumericContentPropertyName, ActivePropertyBinding>())
interface ActiveObjectBinding {
  info: Ui5BindingInfo
  binding: Ui5BindingHandle
  context: Ui5ModelBindingContext
  parentContext?: Ui5ModelBindingContext | null
  onChange: () => void
}
const objectBindings = new Map<string, ActiveObjectBinding>()
type MultipleAggregationName = 'customData' | 'dependents' | 'dragDropConfig'
interface NumericContentListBinding extends Ui5BindingHandle {
  getContexts?: (startIndex?: number, length?: number) => Ui5ModelBindingContext[]
  getLength?: () => number
}
interface ActiveAggregationBinding {
  aggregationName: MultipleAggregationName
  info: Ui5BindingInfo & { model?: string }
  modelName: string
  nativeBinding?: NumericContentListBinding
  items: unknown[]
  stopModelWatch?: () => void
  stopContextWatch?: () => void
  onChange: () => void
}
const aggregationBindings = new Map<MultipleAggregationName, ActiveAggregationBinding>()
const aggregationItems = shallowReactive<Record<MultipleAggregationName, unknown[]>>({ customData: props.customData.map(normalizeCustomData), dependents: [...props.dependents], dragDropConfig: [...props.dragDropConfig] })
const layoutData = shallowRef<unknown>(props.layoutData)
const fieldHelpDisplay = shallowRef<Ui5NumericContentFieldHelpDisplay | null>(props.fieldHelpDisplay)
const busyIndicatorVisible = ref(false)
let busyIndicatorTimer: ReturnType<typeof setTimeout> | undefined
onBeforeUnmount(() => {
  for (const propertyName of [...propertyBindings.keys()])
    unbindProperty(propertyName, true)
  for (const modelName of [...objectBindings.keys()])
    unbindObject(modelName)
  for (const aggregationName of [...aggregationBindings.keys()])
    unbindAggregation(aggregationName)
  destroyCustomData()
  destroyDependents()
  destroyDragDropConfig()
  destroyLayoutData()
  fieldHelpDisplay.value = null
  if (busyIndicatorTimer)
    clearTimeout(busyIndicatorTimer)
  busyIndicatorTimer = undefined
  busyIndicatorVisible.value = false
  for (const registration of eventDelegateRegistrations)
    detachEventDelegate(registration)
  eventDelegateRegistrations.length = 0
  for (const registration of browserEventRegistrations)
    detachBrowserEventBinding(registration)
  browserEventRegistrations.length = 0
})
watch(() => [values.value.icon, values.value.indicator, values.value.scale, values.value.value, values.value.formatterValue, values.value.state, values.value.width, values.value.withMargin, values.value.size, values.value.adaptiveFontSize, values.value.truncateValueTo], scheduleIconFitCheck, { flush: 'post' })
const pressHandlerCount = ref(0)
watch(() => ({ ...props }), (next) => {
  const width = normalizeWidth(next.width)
  const truncateValueTo = normalizeTruncateValueTo(next.truncateValueTo)
  const indicator = normalizeEnumProperty('indicator', next.indicator)
  const size = normalizeEnumProperty('size', next.size)
  const state = normalizeEnumProperty('state', next.state)
  const valueColor = normalizeEnumProperty('valueColor', next.valueColor)
  const busyIndicatorDelay = normalizeBusyIndicatorDelay(next.busyIndicatorDelay)
  const busyIndicatorSize = normalizeEnumProperty('busyIndicatorSize', next.busyIndicatorSize)
  const blocked = normalizeControlBooleanProperty('blocked', next.blocked)
  const busy = normalizeControlBooleanProperty('busy', next.busy)
  const normalized = { ...next, indicator, size, state, valueColor, width, truncateValueTo, busyIndicatorDelay, busyIndicatorSize, blocked, busy, fieldGroupIds: normalizeFieldGroupIds(next.fieldGroupIds) }
  for (const name of propertyNames) {
    if (!propertyBindings.has(name))
      Object.assign(values.value, { [name]: normalized[name] })
  }
})
watch(() => props.fieldHelpDisplay, value => fieldHelpDisplay.value = value ?? null)
watch(() => props.customData, value => setAggregationItems('customData', value.map(normalizeCustomData)))
watch(() => props.dependents, value => setAggregationItems('dependents', [...value]))
watch(() => props.dragDropConfig, value => setAggregationItems('dragDropConfig', [...value]))
watch(() => props.layoutData, value => layoutData.value = value)
watch(() => [values.value.busy, values.value.busyIndicatorDelay] as const, ([busy, delay]) => {
  if (busyIndicatorTimer) {
    clearTimeout(busyIndicatorTimer)
    busyIndicatorTimer = undefined
  }
  if (!busy) {
    busyIndicatorVisible.value = false
    return
  }
  if (busyIndicatorVisible.value)
    return
  if (delay <= 0) {
    busyIndicatorVisible.value = true
    return
  }
  busyIndicatorTimer = setTimeout(() => {
    busyIndicatorTimer = undefined
    if (values.value.busy)
      busyIndicatorVisible.value = true
  }, delay)
}, { immediate: true })
watch(() => values.value.value, (value, previousValue) => {
  const element = root.value
  if (value === previousValue || !values.value.animateTextChange || !element)
    return
  element.classList.remove('sapMNCAnimation')
  void element.offsetWidth
  element.classList.add('sapMNCAnimation')
}, { flush: 'post' })
const controlId = computed(() => props.id || `ui5-numeric-content-${generatedId}`)
const hasPressListener = computed(() => pressHandlerCount.value > 0 || Boolean(instance?.vnode.props?.onPress))
const hasMarginClass = computed(() => values.value.withMargin ? '' : 'WithoutMargin')
const lang = computed(() => (typeof navigator === 'undefined' ? 'en' : navigator.language).toLowerCase().replace('_', '-'))
const adaptiveMaxDigitsByLocale: Readonly<Record<string, number>> = {
  'de': 8,
  'de-de': 8,
  'de_at': 8,
  'de_ch': 8,
  'it': 8,
  'it_ch': 8,
  'ca': 6,
  'es': 6,
  'es_mx': 6,
  'ja': 6,
  'ko': 6,
  'zh_cn': 6,
  'zh_hk': 6,
  'zh_sg': 6,
  'zh_tw': 6,
}
const maxDigits = computed(() => {
  if (!values.value.adaptiveFontSize)
    return 4
  return adaptiveMaxDigitsByLocale[lang.value] ?? adaptiveMaxDigitsByLocale[lang.value.replace('-', '_')] ?? 4
})
const fontSizeClass = computed(() => maxDigits.value === 8 ? 'sapMNCSmallFontSize' : maxDigits.value === 6 ? 'sapMNCMediumFontSize' : 'sapMNCLargeFontSize')
const formatterValue = computed(() => values.value.formatterValue ? parseFormattedValue(values.value.value ?? '') : { value: values.value.value ?? '', scale: values.value.scale ?? '' })
const displayScale = computed(() => values.value.formatterValue ? formatterValue.value.scale : values.value.scale ?? '')
const truncatedValue = computed(() => {
  const value = formatterValue.value.value
  const limit = values.value.truncateValueTo || maxDigits.value
  return value.length >= limit && (value[limit - 1] === '.' || value[limit - 1] === ',') ? value.substring(0, limit - 1) : value ? value.substring(0, limit) : values.value.nullifyValue ? '0' : ''
})
const colorClass = computed(() => values.value.valueColor === 'None' ? 'Neutral' : values.value.valueColor)
const colorText = computed(() => values.value.valueColor === 'None'
  ? ''
  : getUi5SapMMessage(lang.value, `SEMANTIC_COLOR_${values.value.valueColor.toUpperCase()}` as Ui5ObjectStatusMessageKey))
const altText = computed(() => {
  const parts: string[] = []
  if (values.value.iconDescription)
    parts.push(values.value.iconDescription)
  const value = values.value.value
  parts.push(value ? `${value}${values.value.scale ?? ''}` : values.value.nullifyValue ? '0' : '')
  if (values.value.indicator !== 'None')
    parts.push(getUi5SapMMessage(lang.value, `NUMERICCONTENT_DEVIATION_${values.value.indicator.toUpperCase()}` as Ui5ObjectStatusMessageKey))
  if (colorText.value)
    parts.push(colorText.value)
  return parts.join('\n')
})
const tooltipText = computed(() => {
  const custom = typeof values.value.tooltip === 'string' ? values.value.tooltip : values.value.tooltip?.getText?.()
  return custom ? custom.replaceAll('{AltText}', altText.value).replaceAll('((AltText))', altText.value) : ''
})
const ariaLabel = computed(() => typeof values.value.tooltip === 'string' ? tooltipText.value : '')
const customDataAttributes = computed(() => Object.fromEntries(aggregationItems.customData.flatMap((item) => {
  const data = item as Partial<Ui5NumericContentCustomData> | null
  const key = data?.getKey?.()
  const value = data?.getValue?.()
  if (!data?.getWriteToDom?.() || typeof key !== 'string' || typeof value !== 'string' || !/^[\w.-]+$/.test(key) || key.includes(':') || key.startsWith('sap-ui'))
    return []
  return [[`data-${key}`, value]]
})))
const iconInfo = computed(() => values.value.icon?.startsWith('sap-icon://') ? sapIconRegistry[values.value.icon.slice('sap-icon://'.length).split('/').at(-1) ?? ''] : undefined)
const iconUrl = computed(() => values.value.icon && !values.value.icon.startsWith('sap-icon://') ? values.value.icon : undefined)
const indicatorInfo = computed(() => values.value.indicator !== 'None' ? sapIconRegistry[values.value.indicator.toLowerCase()] : undefined)
const ariaDisabled = computed(() => values.value.state === 'Failed' || values.value.state === 'Loading' ? 'true' : undefined)
const innerValueClass = computed(() => [fontSizeClass.value])

function parseFormattedValue(value: string) {
  const normalized = value.replace(/[\u200e\u200f]/g, '')
  return {
    value: (normalized.match(/[+\-.−, \d]*/g) ?? []).join('').trim(),
    scale: (normalized.match(/[^+\-.−, \d]/g) ?? []).join('').trim(),
  }
}

interface ManagedEventRegistration {
  handler: Ui5NumericContentManagedEventHandler
  listener?: unknown
  data?: unknown
  hasData: boolean
  once: boolean
  originalHandler?: Ui5NumericContentManagedEventHandler
  originalListener?: unknown
}
const managedEventListeners = new Map<string, ManagedEventRegistration[]>()
onBeforeUnmount(() => managedEventListeners.clear())
let publicApi!: Ui5NumericContentPublicApi

const styleClassApi = createUi5ControlStyleClassApi(
  () => styleClasses.value,
  (nextClasses) => { styleClasses.value = nextClasses },
  () => root.value,
  () => publicApi,
)

function registerManagedEvent(eventId: string, args: unknown[], once: boolean) {
  if (typeof eventId !== 'string' || !eventId)
    throw new TypeError(`EventProvider.${once ? 'attachEventOnce' : 'attachEvent'}: event ID must be a non-empty string`)
  const [dataOrHandler, handlerOrListener, listener] = args
  const hasData = typeof dataOrHandler !== 'function'
  const handler = (hasData ? handlerOrListener : dataOrHandler) as Ui5NumericContentManagedEventHandler | undefined
  if (typeof handler !== 'function')
    throw new TypeError(`EventProvider.${once ? 'attachEventOnce' : 'attachEvent'}: handler must be a function`)
  const actualListener = (hasData ? listener : handlerOrListener) === publicApi ? undefined : (hasData ? listener : handlerOrListener)
  const registration: ManagedEventRegistration = {
    handler,
    data: hasData ? dataOrHandler : undefined,
    hasData,
    listener: actualListener,
    once,
    ...(once ? { originalHandler: handler, originalListener: actualListener } : {}),
  }
  const registrations = managedEventListeners.get(eventId) ?? []
  registrations.push(registration)
  managedEventListeners.set(eventId, registrations)
  if (eventId === 'press')
    pressHandlerCount.value = registrations.length
  return publicApi
}

function attachEvent(eventId: string, handler: Ui5NumericContentManagedEventHandler, listener?: unknown): Ui5NumericContentPublicApi
function attachEvent(eventId: string, data: unknown, handler: Ui5NumericContentManagedEventHandler, listener?: unknown): Ui5NumericContentPublicApi
function attachEvent(eventId: string, ...args: unknown[]) {
  return registerManagedEvent(eventId, args, false)
}

function attachEventOnce(eventId: string, handler: Ui5NumericContentManagedEventHandler, listener?: unknown): Ui5NumericContentPublicApi
function attachEventOnce(eventId: string, data: unknown, handler: Ui5NumericContentManagedEventHandler, listener?: unknown): Ui5NumericContentPublicApi
function attachEventOnce(eventId: string, ...args: unknown[]) {
  return registerManagedEvent(eventId, args, true)
}

function removeManagedEventRegistration(eventId: string, registration: ManagedEventRegistration) {
  const registrations = managedEventListeners.get(eventId)
  if (!registrations)
    return
  const index = registrations.indexOf(registration)
  if (index >= 0)
    registrations.splice(index, 1)
  if (!registrations.length)
    managedEventListeners.delete(eventId)
  if (eventId === 'press')
    pressHandlerCount.value = registrations.length
}

function detachEvent(eventId: string, handler: Ui5NumericContentManagedEventHandler, listener?: unknown) {
  const registrations = managedEventListeners.get(eventId)
  const actualListener = listener === publicApi ? undefined : listener
  const registration = registrations?.find(entry => !entry.once && entry.handler === handler && entry.listener === actualListener)
    ?? registrations?.find(entry => entry.once && entry.originalHandler === handler && entry.originalListener === actualListener)
  if (registration)
    removeManagedEventRegistration(eventId, registration)
  return publicApi
}

function hasListeners(eventId: string) {
  return Boolean(managedEventListeners.get(eventId)?.length)
}

interface Ui5NumericContentEventingParent {
  fireEvent?: (eventId: string, parameters?: Record<string, unknown> | boolean, allowPreventDefault?: boolean, enableEventBubbling?: boolean) => Ui5NumericContentPublicApi | boolean
  getEventingParent?: () => Ui5NumericContentEventingParent | null
  __dispatchManagedEvent?: (eventId: string, event: Ui5NumericContentDispatchableEvent, allowPreventDefault: boolean, enableEventBubbling: boolean) => Ui5NumericContentPublicApi | boolean
}

interface Ui5NumericContentDispatchableEvent extends Ui5NumericContentManagedEvent {
  isBubblingCancelled: () => boolean
}

function getEventingParent(): Ui5NumericContentEventingParent | null {
  return (managedParent.value?.parent as Ui5NumericContentEventingParent | undefined) ?? null
}

function dispatchBubbledEvent(eventId: string, event: Ui5NumericContentDispatchableEvent, allowDefault: boolean, enableEventBubbling: boolean): Ui5NumericContentPublicApi | boolean {
  for (const registration of [...(managedEventListeners.get(eventId) ?? [])]) {
    if (registration.once)
      removeManagedEventRegistration(eventId, registration)
    const result = registration.handler.call(registration.listener ?? publicApi, event, registration.data)
    if (result && typeof result === 'object' && 'then' in result)
      void Promise.resolve(result).catch(error => console.error(`EventProvider.fireEvent: listener for event "${eventId}" failed.`, error))
  }
  const parent = getEventingParent()
  if (enableEventBubbling && !event.isBubblingCancelled() && parent) {
    if (parent.__dispatchManagedEvent)
      parent.__dispatchManagedEvent(eventId, event, allowDefault, true)
    else if (parent.fireEvent)
      parent.fireEvent(eventId, event.getParameters() as Record<string, unknown>, allowDefault, true)
  }
  return allowDefault ? !event.isDefaultPrevented() : publicApi
}

function fireEvent(eventId: string, parametersOrAllowPreventDefault: Record<string, unknown> | boolean = {}, allowPreventDefault = false, enableEventBubbling = false): Ui5NumericContentPublicApi | boolean {
  const parametersAreBoolean = typeof parametersOrAllowPreventDefault === 'boolean'
  const parameters: Record<string, unknown> = parametersAreBoolean ? {} : parametersOrAllowPreventDefault
  const allowDefault = parametersAreBoolean ? parametersOrAllowPreventDefault : allowPreventDefault
  let defaultPrevented = false
  let bubbleCancelled = false
  const emitPress = eventId === 'press' && hasPressListener.value
  const event: Ui5NumericContentDispatchableEvent = {
    type: eventId,
    target: publicApi,
    parameters,
    getId: () => eventId,
    getSource: () => publicApi,
    getParameter: name => parameters[name],
    getParameters: () => parameters,
    cancelBubble: () => { bubbleCancelled = true },
    preventDefault: () => { defaultPrevented = true },
    isDefaultPrevented: () => defaultPrevented,
    isBubblingCancelled: () => bubbleCancelled,
  }
  dispatchBubbledEvent(eventId, event, false, false)
  if (emitPress)
    emit('press', event as unknown as Ui5NumericContentPressEvent)
  const parent = getEventingParent()
  let parentResult: Ui5NumericContentPublicApi | boolean | undefined
  if (enableEventBubbling && !bubbleCancelled && parent) {
    if (parent.__dispatchManagedEvent)
      parentResult = parent.__dispatchManagedEvent(eventId, event, allowDefault, true)
    else
      parentResult = parent.fireEvent?.(eventId, parameters, allowDefault, true)
  }
  return allowDefault ? !defaultPrevented && parentResult !== false : publicApi
}

function firePress() {
  if (values.value.blocked || busyIndicatorVisible.value)
    return publicApi
  return fireEvent('press', {}) as Ui5NumericContentPublicApi
}

function attachPress(...args: [Ui5NumericContentPressHandler, unknown?] | [unknown, Ui5NumericContentPressHandler, unknown?]) {
  return registerManagedEvent('press', args, false)
}

function detachPress(handler: Ui5NumericContentPressHandler, listener?: unknown) {
  return detachEvent('press', handler as Ui5NumericContentManagedEventHandler, listener)
}

const inheritedEventApi = Object.fromEntries((['formatError', 'parseError', 'validationError', 'validationSuccess', 'modelContextChange', 'validateFieldGroup'] as Ui5NumericContentEventName[]).flatMap((eventId) => {
  const suffix = `${eventId[0]!.toUpperCase()}${eventId.slice(1)}`
  return [
    [`attach${suffix}`, (...args: unknown[]) => attachEvent(eventId, ...args as [Ui5NumericContentManagedEventHandler, unknown?])],
    [`detach${suffix}`, (handler: Ui5NumericContentManagedEventHandler, listener?: unknown) => detachEvent(eventId, handler, listener)],
    [`fire${suffix}`, (parameters: Record<string, unknown> = {}) => fireEvent(eventId, parameters) as Ui5NumericContentPublicApi],
  ]
}))

function setProperty<Name extends Ui5NumericContentPropertyName>(name: Name, value: Ui5NumericContentProps[Name]) {
  const normalized = name === 'width'
    ? normalizeWidth(value)
    : name === 'truncateValueTo'
      ? normalizeTruncateValueTo(value)
      : name === 'busyIndicatorDelay'
        ? normalizeBusyIndicatorDelay(value)
        : name === 'blocked' || name === 'busy'
          ? normalizeControlBooleanProperty(name, value)
          : name === 'indicator' || name === 'size' || name === 'state' || name === 'valueColor' || name === 'busyIndicatorSize'
            ? normalizeEnumProperty(name, value)
            : name === 'fieldGroupIds'
              ? normalizeFieldGroupIds(value)
              : value
  if (Object.is(values.value[name], normalized))
    return publicApi
  Object.assign(values.value, { [name]: normalized })
  emit(`update:${name}` as never, normalized as never)
  return publicApi
}

function unescapeSettingsString(value: string) {
  return value.replace(/\\([\\{}])/g, '$1')
}

function applySettings(settings: Record<string, unknown> | null | undefined, _scope?: unknown) {
  if (settings == null)
    return publicApi
  if (typeof settings !== 'object' || Array.isArray(settings))
    throw new TypeError('ManagedObject.applySettings expects a settings object.')
  for (const [name, value] of Object.entries(settings)) {
    if (name === 'id')
      continue
    if (name === 'models' && value && typeof value === 'object') {
      const modelObject = value as { getProperty?: unknown, getObject?: unknown }
      if (typeof modelObject.getProperty === 'function' || typeof modelObject.getObject === 'function') {
        publicApi.setModel(value as Ui5ModelInstance)
      }
      else {
        for (const [modelName, model] of Object.entries(value as Record<string, Ui5ModelInstance | null>))
          publicApi.setModel(model, modelName === 'undefined' ? undefined : modelName)
      }
      continue
    }
    if (name === 'bindingContexts' && value && typeof value === 'object') {
      const contextObject = value as Ui5ModelBindingContext
      if (typeof contextObject.getPath === 'function') {
        setBindingContext(contextObject)
      }
      else {
        for (const [modelName, context] of Object.entries(value as Record<string, Ui5ModelBindingContext | null>))
          setBindingContext(context, modelName === 'undefined' ? undefined : modelName)
      }
      continue
    }
    if (name === 'objectBindings') {
      if (typeof value === 'string' || (typeof value === 'object' && value !== null && 'path' in value)) {
        bindObject(value as Ui5BindingInput)
      }
      else if (value && typeof value === 'object') {
        for (const [modelName, binding] of Object.entries(value as Record<string, Ui5BindingInput>))
          bindObject({ ...(typeof binding === 'string' ? { path: binding } : binding), model: modelName === 'undefined' ? undefined : modelName })
      }
      else {
        throw new TypeError('objectBindings must be a string or simple object')
      }
      continue
    }
    if (ui5NumericContentMetadata.getAllProperties()[name]) {
      if (value && typeof value === 'object' && 'path' in value)
        bindProperty(name, value as Ui5BindingInput)
      else if (typeof value === 'string' && /\\[\\{}]/.test(value))
        setProperty(name as Ui5NumericContentPropertyName, unescapeSettingsString(value) as never)
      else if (typeof value === 'string' && /^\{[^{}]+\}$/.test(value))
        bindProperty(name, value.slice(1, -1))
      else
        setProperty(name as Ui5NumericContentPropertyName, value as never)
      continue
    }
    const aggregation = ui5NumericContentMetadata.getAllAggregations()[name]
    if (aggregation) {
      if (aggregation.multiple && value && typeof value === 'object' && 'path' in value) {
        bindAggregation(name, value as Ui5BindingInput)
        continue
      }
      const singularName = aggregation.singularName ?? name
      const suffix = `${singularName[0]!.toUpperCase()}${singularName.slice(1)}`
      const applyMultiple = (entry: unknown): void => {
        if (Array.isArray(entry)) {
          entry.forEach(applyMultiple)
          return
        }
        const add = (publicApi as unknown as Record<string, unknown>)[`add${suffix}`]
        if (typeof add === 'function')
          (add as (item: unknown) => unknown).call(publicApi, entry)
      }
      if (aggregation.multiple) {
        if (value != null)
          applyMultiple(value)
      }
      else {
        const setter = (publicApi as unknown as Record<string, unknown>)[`set${suffix}`]
        if (typeof setter === 'function')
          (setter as (item: unknown) => unknown).call(publicApi, Array.isArray(value) ? value[0] : value)
      }
      continue
    }
    if (ui5NumericContentMetadata.getAllAssociations()[name]) {
      if (name === 'fieldHelpDisplay')
        setFieldHelpDisplay(value as Ui5NumericContentFieldHelpDisplay | null)
      continue
    }
    if (ui5NumericContentMetadata.getAllEvents()[name]) {
      const handlers = typeof value === 'function' ? [[value]] : Array.isArray(value) && Array.isArray(value[0]) ? value : [value]
      for (const entry of handlers) {
        const args = Array.isArray(entry) ? entry : [entry]
        ;(attachEvent as (eventId: string, ...rest: unknown[]) => Ui5NumericContentPublicApi)(name, ...args)
      }
      continue
    }
    if (!ui5NumericContentMetadata.hasSpecialSetting(name))
      throw new Error(`ManagedObject.apply: encountered unknown setting '${name}' for class '${ui5NumericContentMetadata.getName()}'`)
  }
  return publicApi
}

function prop(name: string): unknown
function prop(name: string, value: unknown): Ui5NumericContentPublicApi | undefined
function prop(name: string, value?: unknown): unknown {
  const metadata = ui5NumericContentMetadata.getAllSettings()[name]
  if (!metadata)
    return undefined
  if (arguments.length === 1) {
    const getter = (publicApi as unknown as Record<string, unknown>)[`get${name[0]!.toUpperCase()}${name.slice(1)}`]
    return typeof getter === 'function' ? (getter as () => unknown).call(publicApi) : undefined
  }
  if (ui5NumericContentMetadata.getAllProperties()[name] || ui5NumericContentMetadata.getAllAssociations()[name]) {
    const setter = (publicApi as unknown as Record<string, unknown>)[`set${name[0]!.toUpperCase()}${name.slice(1)}`]
    return typeof setter === 'function' ? (setter as (next: unknown) => Ui5NumericContentPublicApi).call(publicApi, value) : undefined
  }
  const aggregation = ui5NumericContentMetadata.getAllAggregations()[name]
  if (aggregation) {
    const singularName = aggregation.singularName ?? name
    const suffix = `${singularName[0]!.toUpperCase()}${singularName.slice(1)}`
    const method = aggregation.multiple ? `add${suffix}` : `set${suffix}`
    const mutator = (publicApi as unknown as Record<string, unknown>)[method]
    return typeof mutator === 'function' ? (mutator as (next: unknown) => Ui5NumericContentPublicApi).call(publicApi, value) : undefined
  }
  if (ui5NumericContentMetadata.getAllEvents()[name]) {
    if (typeof value === 'function')
      attachEvent(name, value as Ui5NumericContentManagedEventHandler)
    return publicApi
  }
  return undefined
}

function placeAt(reference: string | Element | { getDomRef: () => Element | null }, position: 'first' | 'last' | 'only' | number = 'last') {
  let target: Element | null
  if (typeof reference === 'string')
    target = typeof document === 'undefined' ? null : document.getElementById(reference)
  else if (reference && typeof reference === 'object' && 'getDomRef' in reference && typeof reference.getDomRef === 'function')
    target = reference.getDomRef()
  else
    target = reference as Element
  const element = root.value
  if (!target || !element)
    throw new Error(`placeAt() requires a mounted NumericContent and an existing DOM target for Element sap.m.NumericContent#${controlId.value}`)
  const container = target
  if (target === element || element.contains(target))
    throw new Error(`placeAt() target must not be the NumericContent or its descendant for Element sap.m.NumericContent#${controlId.value}`)
  if (typeof position === 'number' && !Number.isInteger(position))
    throw new TypeError('placeAt() position must be an integer.')
  if (typeof position === 'string' && !['first', 'last', 'only'].includes(position))
    throw new TypeError(`Unsupported placeAt() position "${position}".`)
  void nextTick(() => {
    const placed = root.value
    if (!placed)
      return
    if (position === 'only') {
      for (const child of [...container.children]) {
        if (child !== placed)
          child.remove()
      }
      container.appendChild(placed)
    }
    else if (position === 'first') {
      container.insertBefore(placed, [...container.children].find(child => child !== placed) ?? null)
    }
    else if (typeof position === 'number') {
      const siblings = [...container.children].filter(child => child !== placed)
      container.insertBefore(placed, siblings[Math.max(0, Math.min(position, siblings.length))] ?? null)
    }
    else {
      container.appendChild(placed)
    }
  })
  return publicApi
}

let numericContentCloneSequence = 0
function clone(idSuffix?: string, localIds?: string[], options?: Record<string, unknown> | null) {
  if (!instance?.type)
    throw new Error('The Vue component type is unavailable for cloning.')
  const suffix = idSuffix || `clone-${++numericContentCloneSequence}`
  const cloneChildren = options == null || options.cloneChildren === true
  const cloneBindings = options == null || options.cloneBindings === true
  const clonedProps: Record<string, unknown> = { id: `${controlId.value}-${suffix}` }
  clonedProps.ui5CloneModels = Object.fromEntries(modelContext.getOwnModels())
  const clonedBindingContexts = new Map(modelContext.getOwnBindingContexts?.() ?? [])
  for (const [modelName, active] of objectBindings) {
    if (active.parentContext)
      clonedBindingContexts.set(modelName, active.parentContext)
    else
      clonedBindingContexts.delete(modelName)
  }
  clonedProps.ui5CloneBindingContexts = Object.fromEntries(clonedBindingContexts)
  clonedProps.ui5CloneEvents = Object.fromEntries([...managedEventListeners].map(([eventId, registrations]) => [
    eventId,
    registrations.map(({ handler, listener, data, hasData, once }) => ({ handler, listener, data, hasData, once })),
  ]))
  for (const name of Object.keys(ui5NumericContentMetadata.getAllProperties())) {
    if (cloneBindings && publicApi.isBound(name))
      continue
    const getter = (publicApi as unknown as Record<string, unknown>)[`get${name[0]!.toUpperCase()}${name.slice(1)}`]
    if (typeof getter === 'function')
      clonedProps[name] = (getter as () => unknown).call(publicApi)
  }
  if (cloneChildren) {
    clonedProps.customData = getCustomData().map(item => ({ key: item.getKey(), value: item.getValue(), writeToDom: item.getWriteToDom() }))
    clonedProps.layoutData = cloneManagedChild(getLayoutData(), suffix)
    clonedProps.dependents = getDependents().map(item => cloneManagedChild(item, suffix))
    clonedProps.dragDropConfig = getDragDropConfig().map(item => cloneManagedChild(item, suffix))
    clonedProps.tooltip = cloneManagedChild(getTooltip(), suffix)
    const associationId = getFieldHelpDisplay()
    const localIdsToClone = localIds ?? [...findAggregatedObjects(true, undefined, true).map((child) => {
      const getId = (child as { getId?: () => string }).getId
      return typeof getId === 'function' ? getId.call(child) : undefined
    }).filter((id): id is string => typeof id === 'string'), controlId.value]
    clonedProps.fieldHelpDisplay = associationId && localIdsToClone.includes(associationId) ? `${associationId}-${suffix}` : associationId
  }
  else {
    clonedProps.customData = []
    clonedProps.layoutData = null
    clonedProps.dependents = []
    clonedProps.dragDropConfig = []
    clonedProps.tooltip = null
    clonedProps.fieldHelpDisplay = null
  }
  if (cloneBindings) {
    const bindings: Record<string, Ui5BindingInfo> = {}
    for (const name of [...propertyNames, ...Object.keys(ui5NumericContentMetadata.getAllAggregations())]) {
      const info = publicApi.getBindingInfo(name)
      if (info) {
        const { binding: _binding, ...copy } = info
        const template = copy.template as { clone?: (idSuffix?: string, localIds?: string[]) => unknown } | undefined
        if (copy.templateShareable === false && typeof template?.clone === 'function')
          copy.template = template.clone(suffix, localIds)
        bindings[name] = { ...copy, parameters: copy.parameters ? { ...copy.parameters } : undefined }
      }
    }
    if (Object.keys(bindings).length)
      clonedProps.ui5CloneBindings = bindings
    const clonedObjectBindings = Object.fromEntries([...objectBindings.entries()].map(([modelName, active]) => {
      const { binding: _binding, ...info } = active.info
      return [modelName, { ...info, parameters: info.parameters ? { ...info.parameters } : undefined }]
    }))
    if (Object.keys(clonedObjectBindings).length)
      clonedProps.ui5CloneObjectBindings = clonedObjectBindings
  }
  const forwardedOptions = Object.fromEntries(Object.entries(options ?? {}).filter(([key]) => key !== 'cloneChildren' && key !== 'cloneBindings'))
  return h(instance.type, { ...clonedProps, ...forwardedOptions })
}

function cloneManagedChild(value: unknown, suffix: string) {
  if (!value || typeof value !== 'object')
    return value
  const child = value as { clone?: (idSuffix?: string) => unknown }
  return typeof child.clone === 'function' ? child.clone(suffix) : value
}

function normalizePropertyBindingInfo(input: Ui5BindingInput): Ui5BindingInfo {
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

function resolvePropertyBindingPath(modelName: string, path: string) {
  if (path.startsWith('/'))
    return path
  const contextPath = modelContext.getBindingContext(modelName)?.getPath()
  return contextPath ? `${contextPath.replace(/\/$/, '')}/${path}` : path
}

function readPropertyBindingPath(model: unknown, path: string): unknown {
  if (!model || typeof model !== 'object')
    return undefined
  const source = model as { getProperty?: (path: string) => unknown, getObject?: (path?: string) => unknown }
  if (source.getProperty)
    return source.getProperty(path)
  if (source.getObject)
    return source.getObject(path)
  return path.split('/').filter(Boolean).reduce<unknown>((value, segment) => value && typeof value === 'object' ? (value as Record<string, unknown>)[segment] : undefined, model)
}

function writePropertyBindingPath(model: unknown, path: string, value: unknown) {
  if (!model || typeof model !== 'object')
    return
  const destination = model as { setProperty?: (path: string, value: unknown) => unknown }
  if (destination.setProperty) {
    destination.setProperty(path, value)
    return
  }
  const segments = path.split('/').filter(Boolean)
  const last = segments.pop()
  if (!last)
    return
  let owner = model as Record<string, unknown>
  for (const segment of segments) {
    const next = owner[segment]
    if (!next || typeof next !== 'object')
      return
    owner = next as Record<string, unknown>
  }
  owner[last] = value
}

function disposePropertyBinding(binding: ActivePropertyBinding) {
  binding.sequence = (binding.sequence ?? 0) + 1
  binding.writeSequence = (binding.writeSequence ?? 0) + 1
  binding.stopModelWatch?.()
  binding.stopContextWatch?.()
  binding.stopModelValueWatch?.()
  binding.stopPropertyWatch?.()
  binding.nativeBinding?.detachChange?.(binding.onChange)
  binding.attachedModel?.detachPropertyChange?.(binding.onChange)
  binding.attachedModel = undefined
  binding.nativeBinding?.destroy?.()
  binding.nativeBinding = undefined
}

function propertyBindingMode(binding: ActivePropertyBinding): 'OneWay' | 'TwoWay' | 'OneTime' {
  const model = modelContext.getModel(binding.modelName) as (Ui5ModelInstance & { getDefaultBindingMode?: () => 'OneWay' | 'TwoWay' | 'OneTime' }) | undefined
  return binding.info.mode ?? binding.nativeBinding?.getBindingMode?.() ?? (binding.info.formatter ? 'OneWay' : model?.getDefaultBindingMode?.() ?? 'TwoWay')
}

function applyBoundProperty(binding: ActivePropertyBinding, propertyName: Ui5NumericContentPropertyName, externalValue: unknown) {
  let formatted: unknown | PromiseLike<unknown>
  try {
    formatted = binding.info.formatter
      ? binding.info.formatter.call(publicApi, externalValue)
      : !binding.nativeBinding?.getExternalValue && binding.info.type?.formatValue
          ? binding.info.type.formatValue(externalValue, typeof values.value[propertyName])
          : externalValue
  }
  catch {
    return
  }
  const sequence = binding.sequence = (binding.sequence ?? 0) + 1
  const apply = (value: unknown) => {
    if (sequence !== binding.sequence)
      return
    binding.applying = true
    try {
      setProperty(propertyName, value as never)
    }
    finally {
      binding.applying = false
    }
  }
  if (formatted && typeof formatted === 'object' && 'then' in formatted)
    void Promise.resolve(formatted).then(apply, () => undefined)
  else
    apply(formatted)
}

function getBoundPropertyValue(binding: ActivePropertyBinding) {
  const externalValue = binding.nativeBinding?.getExternalValue?.()
  const internalValue = externalValue === undefined ? binding.nativeBinding?.getValue?.() : undefined
  return externalValue !== undefined
    ? externalValue
    : internalValue !== undefined
      ? internalValue
      : binding.resolvedPath
        ? readPropertyBindingPath(modelContext.getModel(binding.modelName), binding.resolvedPath)
        : binding.info.value
}

function syncPropertyBinding(binding: ActivePropertyBinding, propertyName: Ui5NumericContentPropertyName) {
  const value = getBoundPropertyValue(binding)
  if (value && typeof value === 'object' && 'then' in value)
    void Promise.resolve(value).then(next => applyBoundProperty(binding, propertyName, next), () => undefined)
  else
    applyBoundProperty(binding, propertyName, value)
}

function writeBoundProperty(binding: ActivePropertyBinding, value: unknown) {
  if (binding.applying || binding.info.formatter || propertyBindingMode(binding) !== 'TwoWay')
    return
  const sequence = binding.writeSequence = (binding.writeSequence ?? 0) + 1
  const isCurrentWrite = () => sequence === binding.writeSequence
  const native = binding.nativeBinding
  if (native?.setExternalValue) {
    void Promise.resolve(native.setExternalValue(value)).catch(() => undefined)
    return
  }
  const type = native?.getType?.() ?? binding.info.type
  let parsed: unknown | PromiseLike<unknown>
  try {
    parsed = type?.parseValue ? type.parseValue(value, typeof value) : value
  }
  catch {
    return
  }
  function commitParsed(next: unknown) {
    if (!isCurrentWrite())
      return
    if (native?.setValue) {
      void Promise.resolve(native.setValue(next)).catch(() => undefined)
    }
    else if (binding.resolvedPath) {
      writePropertyBindingPath(modelContext.getModel(binding.modelName), binding.resolvedPath, next)
    }
  }
  const commit = (next: unknown) => {
    if (!isCurrentWrite())
      return
    try {
      const validation = type?.validateValue?.(next)
      if (validation && typeof validation === 'object' && 'then' in validation) {
        void Promise.resolve(validation).then(() => commitParsed(next), () => undefined)
        return
      }
    }
    catch {
      return
    }
    commitParsed(next)
  }
  if (parsed && typeof parsed === 'object' && 'then' in parsed)
    void Promise.resolve(parsed).then(commit, () => undefined)
  else
    commit(parsed)
}

function bindProperty(propertyName: string, input: Ui5BindingInput) {
  if (!propertyNames.includes(propertyName as Ui5NumericContentPropertyName))
    throw new Error(`Property "${propertyName}" is not supported by sap.m.NumericContent.`)
  const name = propertyName as Ui5NumericContentPropertyName
  unbindProperty(name, true)
  const info = normalizePropertyBindingInfo(input)
  const binding: ActivePropertyBinding = { info, modelName: info.model ?? '', applying: false, onChange: () => {} }
  binding.onChange = () => syncPropertyBinding(binding, name)
  const bindToModel = (model: Ui5ModelInstance | undefined) => {
    binding.stopModelValueWatch?.()
    binding.stopModelValueWatch = undefined
    binding.nativeBinding?.detachChange?.(binding.onChange)
    binding.nativeBinding?.destroy?.()
    binding.attachedModel?.detachPropertyChange?.(binding.onChange)
    binding.attachedModel = undefined
    binding.nativeBinding = undefined
    binding.resolvedPath = undefined
    if (!model) {
      if (!info.path)
        syncPropertyBinding(binding, name)
      return
    }
    if (info.path) {
      binding.resolvedPath = resolvePropertyBindingPath(binding.modelName, info.path)
      const bindable = model as Ui5ModelInstance & { bindProperty?: (path: string, context?: unknown, parameters?: Record<string, unknown>) => Ui5BindingHandle }
      const context = modelContext.getBindingContext(binding.modelName)
      const parameters = { ...info.parameters, ...(info.mode ? { mode: info.mode } : {}), ...(info.type ? { type: info.type } : {}), ...(info.internalType ? { internalType: info.internalType } : {}) }
      binding.nativeBinding = info.binding ?? bindable.bindProperty?.(info.path, context, Object.keys(parameters).length ? parameters : undefined)
      binding.nativeBinding?.attachChange?.(binding.onChange)
    }
    if (propertyBindingMode(binding) === 'OneTime') {
      syncPropertyBinding(binding, name)
      binding.stopModelWatch?.()
      binding.stopModelWatch = undefined
      binding.stopContextWatch?.()
      binding.stopContextWatch = undefined
      return
    }
    binding.stopModelValueWatch = watch(
      () => getBoundPropertyValue(binding),
      binding.onChange,
      { immediate: true, flush: 'sync' },
    )
    const observable = model as Ui5ModelInstance & { attachPropertyChange?: (handler: () => void) => unknown, detachPropertyChange?: (handler: () => void) => unknown }
    if (!binding.nativeBinding && observable.attachPropertyChange) {
      observable.attachPropertyChange(binding.onChange)
      binding.attachedModel = observable
    }
  }
  propertyBindings.set(name, binding)
  if (!info.path) {
    syncPropertyBinding(binding, name)
  }
  else {
    binding.stopModelWatch = watch(() => modelContext.getModel(binding.modelName), bindToModel, { immediate: true, flush: 'sync' })
    if (modelContext.getModel(binding.modelName) && propertyBindingMode(binding) === 'OneTime') {
      binding.stopModelWatch?.()
      binding.stopModelWatch = undefined
    }
    else if (propertyBindingMode(binding) !== 'OneTime') {
      binding.stopContextWatch = watch(() => modelContext.getBindingContext(binding.modelName), () => bindToModel(modelContext.getModel(binding.modelName)), { flush: 'sync' })
    }
  }
  binding.stopPropertyWatch = watch(() => values.value[name], value => writeBoundProperty(binding, value), { flush: 'sync' })
  return publicApi
}

function unbindProperty(propertyName: string, suppressReset = false) {
  if (!propertyNames.includes(propertyName as Ui5NumericContentPropertyName))
    throw new Error(`Property "${propertyName}" is not supported by sap.m.NumericContent.`)
  const name = propertyName as Ui5NumericContentPropertyName
  const binding = propertyBindings.get(name)
  if (binding) {
    disposePropertyBinding(binding)
    propertyBindings.delete(name)
    if (!suppressReset)
      setProperty(name, ui5NumericContentMetadata.getPropertyDefaults()[name] as never)
  }
  return publicApi
}

function getObjectBinding(modelName?: string) {
  return objectBindings.get(modelName ?? '')?.binding
}

function bindObject(input: Ui5BindingInput) {
  const info = normalizePropertyBindingInfo(input)
  const modelName = info.model ?? ''
  if (!info.path)
    throw new TypeError('An object binding requires a path.')
  const model = modelContext.getModel(modelName) as (Ui5ModelInstance & {
    bindContext?: (path: string, context?: unknown, parameters?: Record<string, unknown>) => Ui5BindingHandle
    bindObject?: (path: string, context?: unknown, parameters?: Record<string, unknown>) => Ui5BindingHandle
    getObject?: (path?: string) => unknown
    getProperty?: (path: string) => unknown
  }) | undefined
  const parentContext = objectBindings.get(modelName)?.binding.getBoundContext?.() as Ui5ModelBindingContext | undefined
    ?? modelContext.getBindingContext(modelName)
  const binding = model?.bindContext?.(info.path, parentContext, info.parameters)
    ?? model?.bindObject?.(info.path, parentContext, info.parameters)
  const previous = objectBindings.get(modelName)
  previous?.binding.detachChange?.(previous.onChange)
  previous?.binding.destroy?.()

  const path = info.path.startsWith('/')
    ? info.path
    : `${parentContext?.getPath().replace(/\/$/, '') ?? ''}/${info.path}`
  const getNativeContext = () => binding?.getBoundContext?.() as (Ui5ModelBindingContext & Ui5BindingHandle) | undefined
  const context: Ui5ModelBindingContext = {
    getPath: () => getNativeContext()?.getPath?.() ?? path,
    getObject: (relativePath = '') => {
      const nativeContext = getNativeContext()
      if (nativeContext?.getObject)
        return nativeContext.getObject(relativePath)
      const fullPath = relativePath ? `${path.replace(/\/$/, '')}/${relativePath.replace(/^\//, '')}` : path
      const localValue = readPropertyBindingPath(model, fullPath)
      if (localValue !== undefined)
        return localValue
      const propertyValue = model?.getProperty?.(fullPath)
      return propertyValue !== undefined ? propertyValue : model?.getObject?.(fullPath)
    },
    getProperty: (relativePath: string) => {
      const nativeContext = getNativeContext()
      if (nativeContext?.getProperty)
        return nativeContext.getProperty(relativePath)
      return context.getObject?.(relativePath)
    },
  }
  const adapter: Ui5BindingHandle = binding ?? {
    getPath: () => path,
    getBoundContext: () => context,
    getObject: relativePath => context.getObject?.(relativePath),
    getValue: () => context.getObject?.(),
    destroy: () => undefined,
  }
  const onChange = () => {
    modelContext.setBindingContext(context, modelName)
    fireEvent('modelContextChange', { modelName })
  }
  adapter.attachChange?.(onChange)
  objectBindings.set(modelName, { info, binding: adapter, context, parentContext, onChange })
  modelContext.setBindingContext(context, modelName)
  fireEvent('modelContextChange', { modelName })
  return publicApi
}

function unbindObject(modelName?: string, suppressEvent = false) {
  const key = modelName ?? ''
  const objectBinding = objectBindings.get(key)
  objectBinding?.binding.detachChange?.(objectBinding.onChange)
  objectBinding?.binding.destroy?.()
  objectBindings.delete(key)
  modelContext.setBindingContext(undefined, key)
  if (!suppressEvent)
    fireEvent('modelContextChange', { modelName: key || undefined })
  return publicApi
}

function setBindingContext(context: Ui5ModelBindingContext | null | undefined, modelName?: string) {
  const key = modelName ?? ''
  const previousContext = modelContext.getBindingContext(key)
  const currentBinding = objectBindings.get(key)
  if (currentBinding && currentBinding.context !== context)
    unbindObject(key, true)
  modelContext.setBindingContext(context, key)
  if (previousContext !== modelContext.getBindingContext(key))
    fireEvent('modelContextChange', { modelName: key || undefined })
  return publicApi
}

function getAggregationItems(name: MultipleAggregationName) {
  return aggregationItems[name]
}

function setAggregationItems(name: MultipleAggregationName, items: unknown[]) {
  aggregationItems[name] = items
}

function destroyBoundAggregationItems(items: unknown[]) {
  for (const item of items) {
    if (!item || typeof item !== 'object') {
      continue
    }
    ;(toRaw(item) as { destroy?: () => unknown }).destroy?.()
  }
}

function materializeBoundAggregationItem(active: ActiveAggregationBinding, context: Ui5ModelBindingContext, index: number) {
  const id = `${controlId.value}-${active.aggregationName}-${index}`
  if (active.info.factory)
    return active.info.factory.call(publicApi, id, context)
  const row = context.getObject?.()
  const rowSettings = row && typeof row === 'object' ? row as Record<string, unknown> : {}
  const template = active.info.template as (Record<string, unknown> & { clone?: (suffix?: string) => unknown }) | undefined
  if (!template)
    return rowSettings
  const item = typeof template.clone === 'function' ? template.clone(`-${index}`) : { ...template }
  if (!item || typeof item !== 'object')
    return item
  const target = item as Record<string, unknown> & { setProperty?: (name: string, value: unknown) => unknown }
  for (const [name, value] of Object.entries(rowSettings)) {
    const setter = target[`set${name[0]?.toUpperCase()}${name.slice(1)}`]
    if (typeof setter === 'function')
      (setter as (value: unknown) => unknown).call(item, value)
    else if (target.setProperty)
      target.setProperty(name, value)
    else
      target[name] = value
  }
  return item
}

function disposeAggregationBinding(active: ActiveAggregationBinding, destroyItems = true) {
  active.stopModelWatch?.()
  active.stopModelWatch = undefined
  active.stopContextWatch?.()
  active.stopContextWatch = undefined
  active.nativeBinding?.detachChange?.(active.onChange)
  active.nativeBinding?.destroy?.()
  active.nativeBinding = undefined
  const items = active.items
  active.items = []
  if (destroyItems)
    destroyBoundAggregationItems(items)
}

function bindAggregation(aggregationName: string, bindingInfo: Ui5BindingInput, template?: unknown) {
  const aggregation = ui5NumericContentMetadata.getAllAggregations()[aggregationName]
  if (!aggregation)
    throw new Error(`Aggregation "${aggregationName}" does not exist in ${publicApi}.`)
  if (!aggregation.multiple)
    throw new Error(`Binding of single aggregation "${aggregationName}" of ${publicApi} is not supported.`)
  if (!Object.hasOwn(aggregationItems, aggregationName))
    throw new Error(`Aggregation "${aggregationName}" cannot be bound on ${publicApi}.`)
  const info = normalizePropertyBindingInfo(bindingInfo)
  if (template !== undefined)
    info.template = template
  if (!info.path)
    throw new TypeError(`Aggregation binding "${aggregationName}" requires a path.`)
  if (typeof info.factory !== 'function' && (!info.template || typeof info.template !== 'object'))
    throw new Error(`Missing template or factory function for aggregation "${aggregationName}" of ${publicApi}.`)
  const name = aggregationName as MultipleAggregationName
  unbindAggregation(name)
  const active: ActiveAggregationBinding = {
    aggregationName: name,
    info,
    modelName: info.model ?? '',
    items: [],
    onChange: () => {},
  }
  const setItems = (items: unknown[]) => {
    const normalized = name === 'customData'
      ? items.map(item => normalizeCustomData(item as Ui5NumericContentCustomData | Ui5NumericContentCustomDataSettings))
      : items
    active.items = normalized
    setAggregationItems(name, normalized)
  }
  const bindToModel = (model: Ui5ModelInstance | undefined) => {
    active.nativeBinding?.detachChange?.(active.onChange)
    active.nativeBinding?.destroy?.()
    active.nativeBinding = undefined
    const previous = active.items
    active.items = []
    setAggregationItems(name, [])
    destroyBoundAggregationItems(previous)
    if (!model)
      return
    const listModel = model as Ui5ModelInstance & {
      bindList?: (path: string, context?: unknown, sorters?: unknown, filters?: unknown, parameters?: Record<string, unknown>) => NumericContentListBinding
    }
    if (!listModel.bindList)
      throw new TypeError(`Model for aggregation "${name}" does not support list binding.`)
    const parentContext = objectBindings.get(active.modelName)?.binding.getBoundContext?.() ?? modelContext.getBindingContext(active.modelName)
    active.nativeBinding = listModel.bindList(info.path!, parentContext, info.sorters, info.filters, info.parameters)
    active.nativeBinding.attachChange?.(active.onChange)
    active.onChange()
  }
  active.onChange = () => {
    const binding = active.nativeBinding
    if (!binding)
      return
    const count = binding.getLength?.() ?? 0
    const contexts = binding.getContexts?.(0, count) ?? []
    const next = contexts.map((context, index) => materializeBoundAggregationItem(active, context, index))
    const previous = active.items
    setItems(next)
    destroyBoundAggregationItems(previous)
  }
  aggregationBindings.set(name, active)
  active.stopModelWatch = watch(() => modelContext.getModel(active.modelName), bindToModel, { immediate: true, flush: 'sync' })
  active.stopContextWatch = watch(() => modelContext.getBindingContext(active.modelName), () => bindToModel(modelContext.getModel(active.modelName)), { flush: 'sync' })
  return publicApi
}

function unbindAggregation(aggregationName: string, suppressReset = false) {
  const active = aggregationBindings.get(aggregationName as MultipleAggregationName)
  if (!active)
    return publicApi
  const previous = [...active.items]
  disposeAggregationBinding(active, false)
  aggregationBindings.delete(active.aggregationName)
  if (!suppressReset)
    setAggregationItems(active.aggregationName, [])
  if (!suppressReset)
    destroyBoundAggregationItems(previous)
  return publicApi
}

function normalizeCustomData(value: Ui5NumericContentCustomData | Ui5NumericContentCustomDataSettings): Ui5NumericContentCustomData {
  if (value && typeof value === 'object' && typeof (value as Ui5NumericContentCustomData).getKey === 'function' && typeof (value as Ui5NumericContentCustomData).getValue === 'function')
    return value as Ui5NumericContentCustomData
  if (!value || typeof value !== 'object' || typeof (value as Ui5NumericContentCustomDataSettings).key !== 'string')
    throw new TypeError('CustomData requires a string key.')
  const settings = value as Ui5NumericContentCustomDataSettings
  const key = ref(settings.key)
  const content = ref(settings.value)
  const writeToDom = ref(Boolean(settings.writeToDom))
  const entry: Ui5NumericContentCustomData = {
    getKey: () => key.value,
    setKey: (next) => {
      key.value = next
      return entry
    },
    getValue: () => content.value,
    setValue: (next) => {
      content.value = next
      return entry
    },
    getWriteToDom: () => writeToDom.value,
    setWriteToDom: (next) => {
      writeToDom.value = next
      return entry
    },
    destroy: () => {
      removeCustomData(entry)
    },
  }
  return entry
}

function insertAggregationItem(name: MultipleAggregationName, value: unknown, index: number) {
  const items = [...getAggregationItems(name)]
  if (!Number.isInteger(index) || index < 0 || index > items.length)
    throw new RangeError(`Index ${index} is out of range for aggregation "${name}".`)
  items.splice(index, 0, value)
  setAggregationItems(name, items)
  return publicApi
}

function addAggregationItem(name: MultipleAggregationName, value: unknown) {
  return insertAggregationItem(name, value, getAggregationItems(name).length)
}

function indexOfAggregationItem(name: MultipleAggregationName, value: unknown) {
  const items = getAggregationItems(name)
  if (typeof value === 'string')
    return items.findIndex(item => (item as { getId?: () => string } | null)?.getId?.() === value)
  return items.indexOf(value)
}

function removeAggregationItem(name: MultipleAggregationName, value: unknown) {
  const items = [...getAggregationItems(name)]
  const index = typeof value === 'number' ? value : indexOfAggregationItem(name, value)
  if (!Number.isInteger(index) || index < 0 || index >= items.length)
    return null
  const [removed] = items.splice(index, 1)
  setAggregationItems(name, items)
  return removed ?? null
}

function removeAllAggregationItems(name: MultipleAggregationName) {
  const items = getAggregationItems(name)
  setAggregationItems(name, [])
  return items
}

function destroyAggregationItems(name: MultipleAggregationName) {
  for (const item of removeAllAggregationItems(name))
    (item as { destroy?: () => unknown } | null)?.destroy?.()
  return publicApi
}

function getCustomData() {
  return getAggregationItems('customData') as Ui5NumericContentCustomData[]
}
function addCustomData(value: Ui5NumericContentCustomData | Ui5NumericContentCustomDataSettings) {
  return addAggregationItem('customData', normalizeCustomData(value))
}
function insertCustomData(value: Ui5NumericContentCustomData | Ui5NumericContentCustomDataSettings, index: number) {
  return insertAggregationItem('customData', normalizeCustomData(value), index)
}
function indexOfCustomData(value: Ui5NumericContentCustomData | string) {
  return indexOfAggregationItem('customData', value)
}
function removeCustomData(value: Ui5NumericContentCustomData | string | number) {
  return removeAggregationItem('customData', value) as Ui5NumericContentCustomData | null
}
function removeAllCustomData() {
  return removeAllAggregationItems('customData') as Ui5NumericContentCustomData[]
}
function destroyCustomData() {
  return destroyAggregationItems('customData')
}

function getDependents() {
  return getAggregationItems('dependents')
}
function addDependent(value: unknown) {
  return addAggregationItem('dependents', value)
}
function insertDependent(value: unknown, index: number) {
  return insertAggregationItem('dependents', value, index)
}
function indexOfDependent(value: unknown) {
  return indexOfAggregationItem('dependents', value)
}
function removeDependent(value: unknown) {
  return removeAggregationItem('dependents', value)
}
function removeAllDependents() {
  return removeAllAggregationItems('dependents')
}
function destroyDependents() {
  return destroyAggregationItems('dependents')
}

function getDragDropConfig() {
  return getAggregationItems('dragDropConfig')
}
function addDragDropConfig(value: unknown) {
  return addAggregationItem('dragDropConfig', value)
}
function insertDragDropConfig(value: unknown, index: number) {
  return insertAggregationItem('dragDropConfig', value, index)
}
function indexOfDragDropConfig(value: unknown) {
  return indexOfAggregationItem('dragDropConfig', value)
}
function removeDragDropConfig(value: unknown) {
  return removeAggregationItem('dragDropConfig', value)
}
function removeAllDragDropConfig() {
  return removeAllAggregationItems('dragDropConfig')
}
function destroyDragDropConfig() {
  return destroyAggregationItems('dragDropConfig')
}

function setCustomDataValue(key: string, value: unknown, writeToDom = false) {
  const existing = getCustomData().find(item => item.getKey() === key)
  if (value === null) {
    if (existing)
      removeCustomData(existing)
    return
  }
  if (existing) {
    existing.setValue(value)
    existing.setWriteToDom?.(writeToDom)
  }
  else {
    addCustomData({ key, value, writeToDom })
  }
}

function data(): Record<string, unknown>
function data(key: string): unknown | null
function data(values: Record<string, unknown> | null): Ui5NumericContentPublicApi
function data(key: string, value: unknown, writeToDom?: boolean): Ui5NumericContentPublicApi
function data(keyOrValues?: string | Record<string, unknown> | null, value?: unknown, writeToDom = false): Record<string, unknown> | unknown | null | Ui5NumericContentPublicApi {
  if (arguments.length === 0)
    return Object.fromEntries(getCustomData().map(item => [item.getKey(), item.getValue()]))
  if (arguments.length === 1) {
    if (keyOrValues === null) {
      destroyCustomData()
      return publicApi
    }
    if (typeof keyOrValues === 'string')
      return getCustomData().find(item => item.getKey() === keyOrValues)?.getValue() ?? null
    if (typeof keyOrValues === 'object') {
      for (const [key, nextValue] of Object.entries(keyOrValues))
        setCustomDataValue(key, nextValue)
      return publicApi
    }
    throw new TypeError('data() expects a string, object, or null.')
  }
  if (arguments.length > 3 || typeof keyOrValues !== 'string')
    throw new TypeError('data() accepts a key, value, and optional writeToDom flag.')
  setCustomDataValue(keyOrValues, value, writeToDom)
  return publicApi
}

function getAggregatedChildren() {
  const children: unknown[] = []
  for (const [name, aggregation] of Object.entries(ui5NumericContentMetadata.getAllAggregations())) {
    const value = name === 'tooltip'
      ? values.value.tooltip
      : name === 'layoutData'
        ? layoutData.value
        : name in aggregationItems
          ? aggregationItems[name as MultipleAggregationName]
          : undefined
    if (aggregation.multiple && Array.isArray(value))
      children.push(...value)
    else if (value && typeof value === 'object')
      children.push(value)
  }
  return children
}

function findAggregatedObjects(recursive = false, condition?: (element: unknown) => boolean, includeBindingTemplates = false) {
  const found: unknown[] = []
  const visited = new Set<unknown>()
  const add = (child: unknown) => {
    if (!child || visited.has(child))
      return
    visited.add(child)
    if (!condition || condition(child))
      found.push(child)
    if (recursive) {
      const nested = (child as { findAggregatedObjects?: (recursive?: boolean, condition?: (element: unknown) => boolean, includeBindingTemplates?: boolean) => unknown[] }).findAggregatedObjects
      if (typeof nested === 'function')
        found.push(...nested.call(child, true, condition, includeBindingTemplates))
    }
  }
  if (includeBindingTemplates) {
    for (const binding of aggregationBindings.values())
      add(binding.info.template)
  }
  const visit = () => {
    getAggregatedChildren().forEach(add)
  }
  visit()
  return found
}

function findElements(recursive = false, condition?: (element: unknown) => boolean) {
  const isElement = (value: unknown) => {
    if (!value || typeof value !== 'object')
      return false
    const element = value as { isA?: (name: string) => boolean, getMetadata?: () => { isA?: (name: string) => boolean } }
    return Boolean(element.isA?.('sap.ui.core.Element') || element.getMetadata?.().isA?.('sap.ui.core.Element'))
  }
  return findAggregatedObjects(recursive, value => isElement(value) && (!condition || condition(value)))
}

function getFieldGroupIds() {
  return [...values.value.fieldGroupIds]
}
function setFieldGroupIds(fieldGroupIds: string[]) {
  return setProperty('fieldGroupIds', fieldGroupIds)
}
function getParent() {
  return managedParent.value?.parent ?? instance?.parent?.exposed ?? null
}

function removeFromParentAggregation(parentInfo: { parent: unknown, aggregationName?: string }, suppressInvalidate?: boolean) {
  managedParent.value = null
  if (!parentInfo.aggregationName)
    return
  const previous = parentInfo.parent as {
    removeAggregation?: (name: string, value?: unknown, suppressInvalidate?: boolean) => unknown
    getMetadata?: () => { getAggregation?: (name: string) => { multiple?: boolean, singularName?: string } | undefined }
  }
  if (previous.removeAggregation) {
    previous.removeAggregation(parentInfo.aggregationName, publicApi, suppressInvalidate)
    return
  }
  const aggregation = previous.getMetadata?.().getAggregation?.(parentInfo.aggregationName)
  const singular = aggregation?.singularName ?? parentInfo.aggregationName
  const suffix = `${singular[0]!.toUpperCase()}${singular.slice(1)}`
  const mutatorName = `${aggregation?.multiple ? 'remove' : 'set'}${suffix}`
  const mutator = (parentInfo.parent as Record<string, unknown>)[mutatorName]
  if (typeof mutator === 'function')
    (mutator as (value: unknown) => unknown).call(parentInfo.parent, aggregation?.multiple ? publicApi : null)
}

function setParent(parent: unknown | null, aggregationName?: string, _suppressInvalidate?: boolean) {
  const oldParent = managedParent.value
  if (parent != null) {
    const visited = new Set<unknown>()
    let ancestor = parent as { getParent?: () => unknown | null }
    while (ancestor && !visited.has(ancestor)) {
      if (ancestor === publicApi || ancestor === instance?.proxy || ancestor === instance?.exposed)
        throw new Error(`Cycle detected: new parent is already a descendant of ${publicApi}.`)
      visited.add(ancestor)
      ancestor = ancestor.getParent?.() as typeof ancestor
    }
  }
  if (oldParent && oldParent.parent === parent && oldParent.aggregationName === aggregationName)
    return publicApi
  if (oldParent && parent != null && (oldParent.parent !== parent || oldParent.aggregationName !== aggregationName))
    removeFromParentAggregation(oldParent)
  managedParent.value = parent == null ? null : { parent, aggregationName }
  return publicApi
}
function checkFieldGroupIds(fieldGroupIds?: string | string[]) {
  const requested = typeof fieldGroupIds === 'string' ? (fieldGroupIds ? fieldGroupIds.split(',') : []) : fieldGroupIds
  if (Array.isArray(requested))
    return requested.every(id => values.value.fieldGroupIds.includes(id))
  return values.value.fieldGroupIds.length > 0
}
function getControlsByFieldGroupId(fieldGroupIds?: string | string[]) {
  return findElements(true, (element) => {
    const control = element as { isA?: (name: string) => boolean, checkFieldGroupIds?: (ids?: string | string[]) => boolean }
    return Boolean(control.isA?.('sap.ui.core.Control') && control.checkFieldGroupIds?.(fieldGroupIds))
  })
}
function triggerValidateFieldGroup(fieldGroupIds: string[]) {
  fireEvent('validateFieldGroup', { fieldGroupIds: [...fieldGroupIds] })
  return publicApi
}

function getLayoutData() {
  return layoutData.value
}
function setLayoutData(value: unknown) {
  layoutData.value = value ?? null
  return publicApi
}
function destroyLayoutData() {
  const current = layoutData.value as { destroy?: () => unknown } | null
  current?.destroy?.()
  layoutData.value = null
  return publicApi
}
function getFieldHelpDisplay() {
  const value = fieldHelpDisplay.value
  return value == null ? null : typeof value === 'string' ? value : value.getId()
}
function setFieldHelpDisplay(value: Ui5NumericContentFieldHelpDisplay | null) {
  if (value !== null && typeof value !== 'string' && (!value || typeof value !== 'object' || typeof value.getId !== 'function'))
    throw new TypeError('sap.ui.core.Element fieldHelpDisplay must be an element, ID, or null')
  const nextId = value == null ? null : typeof value === 'string' ? value : value.getId()
  if (nextId === getFieldHelpDisplay())
    return publicApi
  fieldHelpDisplay.value = value
  emit('update:fieldHelpDisplay', value)
  return publicApi
}
function getBlocked() {
  return values.value.blocked
}
function setBlocked(value: boolean | null) {
  return setProperty('blocked', value as boolean)
}
function getBusy() {
  return values.value.busy
}
function setBusy(value: boolean | null) {
  return setProperty('busy', value as boolean)
}
function getBusyIndicatorDelay() {
  return values.value.busyIndicatorDelay
}
function setBusyIndicatorDelay(value: number | null) {
  return setProperty('busyIndicatorDelay', value as number)
}
function getBusyIndicatorSize() {
  return values.value.busyIndicatorSize
}
function allowTextSelection(allow: boolean) {
  if (typeof allow !== 'boolean')
    throw new TypeError('Control.allowTextSelection expects a boolean')
  textSelectionAllowed.value = allow
  return publicApi
}
function setBusyIndicatorSize(value: Ui5NumericContentBusyIndicatorSize | null) {
  return setProperty('busyIndicatorSize', value as Ui5NumericContentBusyIndicatorSize)
}
function attachBrowserEventBinding(registration: BrowserEventRegistration) {
  const element = root.value
  if (!element)
    return
  registration.target = element
  for (const type of registration.eventType.trim().split(/\s+/).filter(Boolean)) {
    const proxy: EventListener = event => registration.handler.call(registration.listener, event)
    element.addEventListener(type, proxy)
    registration.proxies.push({ type, proxy })
  }
}
function detachBrowserEventBinding(registration: BrowserEventRegistration) {
  for (const { type, proxy } of registration.proxies)
    registration.target?.removeEventListener(type, proxy)
  registration.proxies.length = 0
  registration.target = null
}
function attachBrowserEvent(eventType: string, handler: (event: Event) => unknown, listener?: unknown) {
  if (typeof eventType !== 'string' || !eventType || typeof handler !== 'function')
    return publicApi
  const registration: BrowserEventRegistration = { eventType, handler, listener: listener || publicApi, target: null, proxies: [] }
  browserEventRegistrations.push(registration)
  attachBrowserEventBinding(registration)
  return publicApi
}
function detachBrowserEvent(eventType: string, handler: (event: Event) => unknown, listener?: unknown) {
  if (typeof eventType !== 'string' || !eventType || typeof handler !== 'function')
    return publicApi
  const actualListener = listener || publicApi
  for (let index = browserEventRegistrations.length - 1; index >= 0; index--) {
    const registration = browserEventRegistrations[index]!
    if (registration.eventType !== eventType || registration.handler !== handler || registration.listener !== actualListener)
      continue
    detachBrowserEventBinding(registration)
    browserEventRegistrations.splice(index, 1)
  }
  return publicApi
}
function attachEventDelegate(registration: EventDelegateRegistration) {
  const element = root.value
  if (!element)
    return
  registration.target = element
  for (const eventName of Object.keys(registration.delegate)) {
    const method = registration.delegate[eventName]
    if (!/^on[a-z]/.test(eventName) || typeof method !== 'function')
      continue
    const type = eventName.slice(2).toLowerCase()
    const handler: EventListener = event => (method as (event: Event) => unknown).call(registration.listener, event)
    element.addEventListener(type, handler)
    registration.nativeListeners.push({ type, handler })
  }
}
function detachEventDelegate(registration: EventDelegateRegistration) {
  for (const { type, handler } of registration.nativeListeners)
    registration.target?.removeEventListener(type, handler)
  registration.nativeListeners.length = 0
  registration.target = null
}
function addEventDelegate(delegate: Ui5EventDelegate, listener?: unknown) {
  if (!delegate || typeof delegate !== 'object')
    throw new TypeError('An event delegate object is required.')
  const registration: EventDelegateRegistration = { delegate, listener: listener || delegate, target: null, nativeListeners: [] }
  eventDelegateRegistrations.push(registration)
  attachEventDelegate(registration)
  return publicApi
}
function removeEventDelegate(delegate: Ui5EventDelegate) {
  for (let index = eventDelegateRegistrations.length - 1; index >= 0; index--) {
    const registration = eventDelegateRegistrations[index]!
    if (registration.delegate !== delegate)
      continue
    detachEventDelegate(registration)
    eventDelegateRegistrations.splice(index, 1)
  }
  return publicApi
}
function notifyEventDelegates(methodName: 'onBeforeRendering' | 'onAfterRendering') {
  for (const registration of [...eventDelegateRegistrations]) {
    const method = registration.delegate[methodName]
    if (typeof method === 'function')
      (method as () => unknown).call(registration.listener)
  }
}

function destroy(_suppressInvalidate?: boolean) {
  if (destroyed.value)
    return
  for (const propertyName of [...propertyBindings.keys()])
    unbindProperty(propertyName, true)
  for (const modelName of [...objectBindings.keys()])
    unbindObject(modelName)
  for (const aggregationName of [...aggregationBindings.keys()])
    unbindAggregation(aggregationName)
  destroyCustomData()
  destroyDependents()
  destroyDragDropConfig()
  destroyLayoutData()
  fieldHelpDisplay.value = null
  if (busyIndicatorTimer)
    clearTimeout(busyIndicatorTimer)
  busyIndicatorTimer = undefined
  busyIndicatorVisible.value = false
  if (values.value.tooltip && typeof values.value.tooltip !== 'string')
    values.value.tooltip.destroy?.()
  values.value.tooltip = null
  managedEventListeners.clear()
  pressHandlerCount.value = 0
  styleClasses.value = []
  for (const registration of eventDelegateRegistrations)
    detachEventDelegate(registration)
  eventDelegateRegistrations.length = 0
  for (const registration of browserEventRegistrations)
    detachBrowserEventBinding(registration)
  browserEventRegistrations.length = 0
  if (managedParent.value)
    removeFromParentAggregation(managedParent.value, _suppressInvalidate)
  destroyed.value = true
}

function isFocusable() {
  const element = root.value
  return Boolean(element?.isConnected && element.tabIndex >= 0 && element.getAttribute('aria-disabled') !== 'true')
}

function onKeydown(event: KeyboardEvent) {
  if (values.value.blocked || busyIndicatorVisible.value) {
    event.preventDefault()
    return
  }
  if (hasPressListener.value && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault()
    firePress()
  }
}

function onKeyup(event: KeyboardEvent) {
  if (hasPressListener.value && (event.key === 'Enter' || event.key === ' '))
    event.preventDefault()
}

function onClick(event: MouseEvent) {
  if (values.value.blocked || busyIndicatorVisible.value) {
    event.preventDefault()
    return
  }
  root.value?.focus()
  firePress()
  event.preventDefault()
}

function onMouseenter() {
  if (tooltipText.value)
    root.value?.setAttribute('title', tooltipText.value)
}

function onMouseleave() {
  root.value?.removeAttribute('title')
}

function getTooltip(): Ui5NumericContentTooltip {
  const tooltip = values.value.tooltip
  return tooltip && typeof tooltip !== 'string' ? toRaw(tooltip) : tooltip
}

function setValue<Name extends Ui5NumericContentPropertyName>(name: Name, value: Ui5NumericContentProps[Name]) {
  return setProperty(name, value)
}

const accessors = Object.fromEntries(propertyNames.flatMap((name) => {
  const suffix = `${name[0]!.toUpperCase()}${name.slice(1)}`
  return [[`get${suffix}`, () => values.value[name]], [`set${suffix}`, (value: unknown) => setValue(name, value as never)]]
}))

publicApi = {
  ...accessors,
  ...styleClassApi,
  ...inheritedEventApi,
  getId: () => controlId.value,
  getDomRef: (suffix?: string) => {
    if (destroyed.value)
      return null
    const element = root.value
    return suffix ? element?.ownerDocument.getElementById(`${controlId.value}-${suffix}`) ?? null : element
  },
  getMetadata: () => ui5NumericContentMetadata,
  prop,
  placeAt,
  clone,
  getInterface: () => publicApi,
  getParent,
  getEventingParent,
  setParent,
  getOriginInfo: (propertyName: string) => {
    const value = values.value[propertyName as Ui5NumericContentPropertyName]
    const originInfo = value instanceof String ? (value as string & { originInfo?: unknown }).originInfo : undefined
    return originInfo ?? null
  },
  isDestroyed: () => destroyed.value,
  destroy,
  isA: (name: string | string[]) => ui5NumericContentMetadata.isA(name),
  getModel: (modelName?: string) => modelContext.getModel(modelName),
  setModel(model: Ui5ModelInstance | null | undefined, modelName?: string) {
    const previousModel = modelContext.getModel(modelName)
    modelContext.setModel(model, modelName)
    if (previousModel !== modelContext.getModel(modelName))
      fireEvent('modelContextChange', { modelName: modelName || undefined })
    return publicApi
  },
  hasModel: (modelName?: string) => modelContext.hasModel(modelName),
  getOwnModels: () => modelContext.getOwnModels(),
  getBindingContext: (modelName?: string) => modelContext.getBindingContext(modelName),
  setBindingContext,
  getBindingContextPath: (modelName?: string) => modelContext.getBindingContext(modelName)?.getPath(),
  toString: () => `Element sap.m.NumericContent#${controlId.value}`,
  focus: () => {
    if (!destroyed.value)
      root.value?.focus()
  },
  isFocusable,
  getIdForLabel: () => controlId.value,
  getProperty: (name: Ui5NumericContentPropertyName) => values.value[name],
  setProperty,
  applySettings,
  bindProperty,
  unbindProperty,
  bindAggregation,
  unbindAggregation,
  attachEvent,
  attachEventOnce,
  detachEvent,
  fireEvent,
  hasListeners,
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
  getLayoutData,
  setLayoutData,
  destroyLayoutData,
  getFieldHelpDisplay,
  setFieldHelpDisplay,
  getBlocked,
  setBlocked,
  getBusy,
  setBusy,
  isBusy: getBusy,
  getBusyIndicatorDelay,
  setBusyIndicatorDelay,
  getBusyIndicatorSize,
  setBusyIndicatorSize,
  allowTextSelection,
  attachBrowserEvent,
  detachBrowserEvent,
  addEventDelegate,
  removeEventDelegate,
  data,
  getFieldGroupIds,
  setFieldGroupIds,
  checkFieldGroupIds,
  triggerValidateFieldGroup,
  getControlsByFieldGroupId,
  getControlsByFieldGroup: getControlsByFieldGroupId,
  findAggregatedObjects,
  findElements,
  bindObject,
  unbindObject,
  bindContext: bindObject,
  unbindContext: unbindObject,
  bindElement: bindObject,
  unbindElement: unbindObject,
  getObjectBinding,
  getElementBinding: getObjectBinding,
  getBinding: (name: string) => {
    const binding = propertyBindings.get(name as Ui5NumericContentPropertyName)
    if (!binding)
      return aggregationBindings.get(name as MultipleAggregationName)?.nativeBinding
    if (binding.nativeBinding)
      return binding.nativeBinding
    return binding.adapter ??= {
      getValue: () => values.value[name as Ui5NumericContentPropertyName],
      setValue: (value: unknown) => setProperty(name as Ui5NumericContentPropertyName, value as never),
      getPath: () => binding.resolvedPath ?? binding.info.path ?? '',
      getType: () => binding.info.type,
      getFormatter: () => binding.info.formatter,
      getBindingMode: () => propertyBindingMode(binding),
    }
  },
  getBindingInfo: (name: string) => {
    return propertyBindings.get(name as Ui5NumericContentPropertyName)?.info ?? aggregationBindings.get(name as MultipleAggregationName)?.info
  },
  isBound: (name?: string) => name === undefined ? propertyBindings.size > 0 || aggregationBindings.size > 0 || objectBindings.size > 0 : propertyBindings.has(name as Ui5NumericContentPropertyName) || aggregationBindings.has(name as MultipleAggregationName) || objectBindings.has(name),
  getTooltip,
  getTooltip_Text: () => typeof values.value.tooltip === 'string' ? values.value.tooltip : values.value.tooltip?.getText(),
  setTooltip: (value: Ui5NumericContentTooltip) => setProperty('tooltip', value),
  destroyTooltip: () => {
    if (values.value.tooltip && typeof values.value.tooltip !== 'string')
      values.value.tooltip.destroy?.()
    return setProperty('tooltip', null)
  },
  getAltText: () => altText.value,
  getTooltip_AsString: () => values.value.tooltip && typeof values.value.tooltip !== 'string' ? getTooltip() as Exclude<Ui5NumericContentTooltip, string | null> : tooltipText.value,
  firePress,
  attachPress: attachPress as Ui5NumericContentPublicApi['attachPress'],
  detachPress,
} as unknown as Ui5NumericContentPublicApi
for (const [modelName, model] of Object.entries(props.ui5CloneModels ?? {}))
  modelContext.setModel(model, modelName || undefined)
for (const [modelName, context] of Object.entries(props.ui5CloneBindingContexts ?? {}))
  modelContext.setBindingContext(context, modelName || undefined)
for (const [eventId, registrations] of Object.entries(props.ui5CloneEvents ?? {})) {
  for (const registration of registrations) {
    const args = registration.hasData
      ? [toRaw(registration.data), registration.handler, toRaw(registration.listener)]
      : [registration.handler, toRaw(registration.listener)]
    registerManagedEvent(eventId, args, registration.once)
  }
}
Object.defineProperty(publicApi, '__dispatchManagedEvent', { value: dispatchBubbledEvent })
withUi5ManagedObjectFallbacks(publicApi, ui5NumericContentMetadata, { instance: getCurrentInstance() })
defineExpose(publicApi)
</script>

<template>
  <span v-if="!destroyed && !values.visible" :id="`sap-ui-invisible-${controlId}`" :data-sap-ui="`sap-ui-invisible-${controlId}`" aria-hidden="true" class="sapUiHiddenPlaceholder" />
  <div
    v-else-if="!destroyed"
    :id="controlId"
    ref="root"
    v-bind="{ ...attrs, ...customDataAttributes }"
    class="sapMNC" :class="[hasMarginClass, { sapMNCAnimation: values.animateTextChange, sapMPointer: hasPressListener, sapUiLocalBusy: busyIndicatorVisible, sapUiSelectable: textSelectionAllowed }, styleClasses]"
    :style="{ width: values.width || undefined }"
    role="img"
    :aria-label="ariaLabel"
    :aria-roledescription="getUi5SapMMessage(lang, 'NUMERIC_CONTENT_ROLE_DESCRIPTION')"
    :aria-disabled="ariaDisabled"
    :aria-busy="busyIndicatorVisible || undefined"
    :tabindex="hasPressListener ? 0 : undefined"
    :title="undefined"
    @mouseenter="onMouseenter"
    @mouseleave="onMouseleave"
    @click="onClick"
    @keydown="onKeydown"
    @keyup="onKeyup"
  >
    <div class="sapMNCInner" :class="[hasMarginClass]" :inert="busyIndicatorVisible || values.blocked">
      <div :id="`${controlId}-value`" ref="valueWrapper" class="sapMNCValue" :class="[hasMarginClass, colorClass, values.state]">
        <template v-if="values.state === 'Loading'">
          <div class="sapMNCContentShimmerPlaceholderItem">
            <div class="sapMNCContentShimmerPlaceholderRows">
              <div class="sapMNCContentShimmerPlaceholderItemHeader sapMNCLoadingShimmer" />
            </div>
          </div>
        </template>
        <template v-else>
          <span v-if="iconInfo" :id="`${controlId}-icon-image`" ref="iconElement" class="sapMNCIconImage sapUiIcon" :class="[fontSizeClass, values.state, { sapMPointer: hasPressListener }]" :data-sap-ui-icon-content="iconInfo.content" :style="{ display: iconDoesNotFit ? 'none' : undefined }" aria-hidden="true" />
          <img v-else-if="iconUrl" :id="`${controlId}-icon-image`" ref="iconElement" class="sapMNCIconImage" :class="[fontSizeClass, values.state, { sapMPointer: hasPressListener }]" :src="iconUrl" :style="{ display: iconDoesNotFit ? 'none' : undefined }" alt="" aria-hidden="true">
          <span :id="`${controlId}-value-inner`" ref="valueElement" :class="innerValueClass">{{ truncatedValue }}</span>
          <div v-if="formatterValue.value && (values.indicator !== 'None' || displayScale)" :id="`${controlId}-indicator`" ref="indicatorElement" class="sapMNCIndScale" :class="[hasMarginClass, values.state, fontSizeClass]">
            <span v-if="indicatorInfo" class="sapMNCIndIcon sapUiIcon" :data-sap-ui-icon-content="indicatorInfo.content" aria-hidden="true" />
            <div v-if="displayScale" :id="`${controlId}-scale`" class="sapMNCScale" :class="[values.state, colorClass]">
              {{ displayScale }}
            </div>
          </div>
        </template>
      </div>
    </div>
    <div v-if="values.blocked && !busyIndicatorVisible" :id="`${controlId}-blockedLayer`" class="sapUiBlockLayer sapUiBlockLayerOnly" tabindex="0" />
    <Ui5LocalBusyIndicator
      v-if="busyIndicatorVisible"
      :id="`${controlId}-busyIndicator`"
      class="sapUiBlockLayer"
      :size="values.busyIndicatorSize"
      :label="getUi5SapMMessage(lang, 'BUSY_TEXT')"
      :value-text="getUi5SapMMessage(lang, 'BUSY_TEXT')"
    />
  </div>
</template>

<style>
.sapMNC {
  position: relative;
  box-sizing: border-box;
  outline: none;
  height: 3.875rem;
  width: 9rem;
}
.sapMNC.WithoutMargin {
  width: 100%;
}
.sapMNCAnimation {
  animation: sapMCNumericOpacityAnimation 1s;
}
@keyframes sapMCNumericOpacityAnimation {
  0% {
    opacity: 0.25;
  }
  100% {
    opacity: 1;
  }
}
.sapMNCInner {
  position: absolute;
  bottom: 0;
  width: 100%;
}
.sapMNCInner.WithoutMargin {
  overflow: visible;
  white-space: nowrap;
  display: flex;
}
.sapMNCIconImage {
  display: flex;
  flex-direction: column;
  justify-content: center;
  padding-right: 0.375rem;
  font-family: var(--sapFontHeaderFamily);
  font-size: 1.75rem;
  font-weight: normal;
  color: var(--sapTile_IconColor);
}
.sapMNCIconImage.sapUiIcon,
.sapMNCIndIcon {
  font-family: SAP-icons;
}
.sapMNCIconImage.sapMNCLargeFontSize::before,
.sapMNCIconImage.sapMNCMediumFontSize::before,
.sapMNCIconImage.sapMNCSmallFontSize::before {
  padding-bottom: 0.25rem;
}
.sapMNCValue {
  display: inline-flex;
  justify-content: flex-end;
  position: relative;
  width: 100%;
  white-space: nowrap;
  text-align: right;
  text-overflow: ellipsis;
  font-size: 2.25rem;
  font-family: var(--sapFontLightFamily);
  font-weight: normal;
}
.sapMNCValue.WithoutMargin {
  justify-content: flex-start;
}
.sapMNCLargeFontSize {
  height: 2.875rem;
}
.sapMNCLargeFontSize:not(.sapMNCIconImage) {
  font-size: 2.25rem;
}
.sapMNCMediumFontSize {
  height: 2.5rem;
  padding-top: 0;
}
.sapMNCMediumFontSize:not(.sapMNCIconImage) {
  font-size: 2rem;
}
.sapMNCSmallFontSize {
  height: 2.25rem;
  padding-top: 0;
}
.sapMNCSmallFontSize:not(.sapMNCIconImage) {
  font-size: 1.75rem;
}
.html[dir='rtl'] .sapMNCValue {
  text-align: left;
}
.sapMNCIndIcon {
  grid-column: 1;
  grid-row: 1;
  font-size: 0.875rem;
}
.sapMNCIndScale {
  display: grid;
  text-overflow: ellipsis;
  text-align: center;
}
.sapMNCIndScale.sapMNCLargeFontSize {
  height: 2.125rem;
  padding: 0.25rem 0 0.375rem 0.375rem;
}
.sapMNCIndScale.sapMNCLargeFontSize .sapMNCScale {
  margin-top: 0.9375rem;
}
.sapMNCIndScale.sapMNCMediumFontSize {
  height: 1.938rem;
  padding: 0.25rem 0 0.5rem 0.5rem;
}
.sapMNCIndScale.sapMNCMediumFontSize .sapMNCScale {
  margin-top: 0.875rem;
}
.sapMNCIndScale.sapMNCSmallFontSize {
  height: 1.938rem;
  padding: 0 0 0.313rem 0.5rem;
}
.sapMNCIndScale.sapMNCSmallFontSize .sapMNCScale {
  margin-top: 0.875rem;
}
.sapMNCIndScale.WithoutMargin {
  float: left;
}
.sapMNCScale {
  font-size: var(--sapFontSize);
  font-family: var(--sapFontHeaderFamily);
  font-weight: normal;
  grid-column: 1;
  grid-row: 1;
}
.sapMNCValue.Neutral,
.sapMNCIndScale.Neutral,
.sapMNCScale.Neutral {
  color: var(--sapNeutralTextColor);
}
.sapMNCValue.Good,
.sapMNCIndScale.Good,
.sapMNCScale.Good {
  color: var(--sapPositiveTextColor);
}
.sapMNCValue.Error,
.sapMNCIndScale.Error,
.sapMNCScale.Error {
  color: var(--sapNegativeTextColor);
}
.sapMNCValue.Critical,
.sapMNCIndScale.Critical,
.sapMNCScale.Critical {
  color: var(--sapCriticalTextColor);
}
.sapMNCIndScale.Loading,
.sapMNCScale.Loading,
.sapMNCIconImage.Loading,
.sapMNCValue.Failed {
  color: var(--sapContent_LabelColor);
  opacity: 0.25;
}
.sapMNC:focus {
  outline: var(--sapContent_FocusWidth) var(--sapContent_FocusStyle) var(--sapContent_FocusColor);
}
.sapMNC:focus:not([tabindex]) {
  outline: none;
}
.sapMNCContentShimmerPlaceholderItem {
  padding: 1rem 1rem 0;
  box-sizing: border-box;
  display: flex;
  position: relative;
  align-items: center;
  flex: 1 1 auto;
}
.sapMNCContentShimmerPlaceholderRows {
  flex-grow: 1;
}
.sapMNCContentShimmerPlaceholderItemHeader {
  height: 1rem;
  margin: 0.5rem 0;
}
.sapMNCLoadingShimmer {
  background-color: var(--sapContent_Placeholderloading_Background);
  background-image: var(--sapContent_Placeholderloading_Gradient);
  background-repeat: no-repeat;
  background-size: 800px 144px;
  position: relative;
  border-radius: 0.25rem;
}
</style>
