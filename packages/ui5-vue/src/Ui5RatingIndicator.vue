<script setup lang="ts">
import type { Ui5CustomDataSettings } from './ui5CustomData'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5RatingIndicatorAggregationName, Ui5RatingIndicatorBusyIndicatorSize, Ui5RatingIndicatorEvent, Ui5RatingIndicatorEventHandler, Ui5RatingIndicatorPropertyName, Ui5RatingIndicatorProps, Ui5RatingIndicatorPublicApi, Ui5RatingIndicatorValidateFieldGroupEvent, Ui5RatingIndicatorValidateFieldGroupHandler, Ui5RatingIndicatorVisualMode } from './ui5RatingIndicator'
import { computed, getCurrentInstance, onBeforeUnmount, onMounted, ref, shallowRef, toRaw, useId, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { createUi5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import { isUi5CssSize } from './ui5CssSize'
import { Ui5CustomData } from './ui5CustomData'
import { getTooltipAsString as getUi5TooltipAsString, getTooltipText as getUi5TooltipText } from './ui5ElementTooltip'
import { sapIconRegistry } from './ui5IconRegistry'
import { getUi5InputBaseMessage } from './ui5InputBaseMessages'
import { hasUi5RequiredLabel, subscribeUi5RequiredLabelChanges } from './ui5LabelRequiredRegistry'
import Ui5LocalBusyIndicator from './Ui5LocalBusyIndicator.vue'
import { getUi5SapMMessage } from './ui5ObjectStatusLocale'
import { ui5RatingIndicatorMetadata } from './ui5RatingIndicatorMetadata'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5RatingIndicatorProps>(), {
  id: undefined,
  blocked: false,
  busy: false,
  busyIndicatorDelay: 1000,
  busyIndicatorSize: 'Medium',
  visible: true,
  fieldGroupIds: () => [],
  dependents: () => [],
  dragDropConfig: () => [],
  customData: () => [],
  value: 0,
  maxValue: 5,
  enabled: true,
  editable: true,
  displayOnly: false,
  required: false,
  visualMode: 'Half',
  iconSize: null,
  iconSelected: null,
  iconUnselected: null,
  iconHovered: null,
  ariaLabelledBy: () => [],
  ariaDescribedBy: () => [],
  tooltip: null,
  fieldHelpDisplay: null,
})
const emit = defineEmits<{
  'update:value': [value: number]
  'update:blocked': [value: boolean]
  'update:busy': [value: boolean]
  'update:busyIndicatorDelay': [value: number]
  'update:busyIndicatorSize': [value: Ui5RatingIndicatorBusyIndicatorSize]
  'update:visible': [value: boolean]
  'update:fieldGroupIds': [value: string[]]
  'update:layoutData': [value: unknown]
  'update:dependents': [value: unknown[]]
  'update:dragDropConfig': [value: unknown[]]
  'update:customData': [value: Ui5CustomData[]]
  'update:maxValue': [value: number]
  'update:enabled': [value: boolean]
  'update:editable': [value: boolean]
  'update:displayOnly': [value: boolean]
  'update:visualMode': [value: Ui5RatingIndicatorVisualMode]
  'update:iconSize': [value: string]
  'update:iconSelected': [value: string]
  'update:iconUnselected': [value: string]
  'update:iconHovered': [value: string]
  'update:required': [value: boolean]
  'update:ariaLabelledBy': [value: NonNullable<Ui5RatingIndicatorProps['ariaLabelledBy']>]
  'update:ariaDescribedBy': [value: NonNullable<Ui5RatingIndicatorProps['ariaDescribedBy']>]
  'update:tooltip': [value: Ui5ElementTooltip]
  'update:fieldHelpDisplay': [value: NonNullable<Ui5RatingIndicatorProps['fieldHelpDisplay']> | null]
  'change': [event: Ui5RatingIndicatorEvent]
  'liveChange': [event: Ui5RatingIndicatorEvent]
  'validateFieldGroup': [event: Ui5RatingIndicatorValidateFieldGroupEvent]
}>()
const uid = useId()
const ratingPropertyDefaults = ui5RatingIndicatorMetadata.getPropertyDefaults()
const ratingPropertyEnums: Partial<Record<Ui5RatingIndicatorPropertyName, readonly string[]>> = {
  visualMode: ['Full', 'Half'],
  busyIndicatorSize: ['Small', 'Medium', 'Large', 'Auto', 'Section'],
}
function normalizeRatingProperty(name: Ui5RatingIndicatorPropertyName, value: unknown) {
  const property = ui5RatingIndicatorMetadata.getManagedProperty(name)
  if (!property)
    throw new Error(`Property "${name}" does not exist in Control sap.m.RatingIndicator#${props.id || `ui5-rating-indicator-${uid}`}`)
  let normalized = value == null && Object.hasOwn(ratingPropertyDefaults, name)
    ? ratingPropertyDefaults[name]
    : value
  const fail = () => {
    throw new Error(`"${String(normalized)}" is of type ${typeof normalized}, expected ${property.type} for property "${name}" of Control sap.m.RatingIndicator#${props.id || `ui5-rating-indicator-${uid}`}`)
  }
  if (normalized instanceof String)
    normalized = normalized.valueOf()
  if (ratingPropertyEnums[name]) {
    if (typeof normalized !== 'string' || !ratingPropertyEnums[name]!.includes(normalized))
      fail()
    return normalized
  }
  switch (property.type) {
    case 'boolean':
      if (typeof normalized !== 'boolean')
        fail()
      break
    case 'string[]':
      if (!Array.isArray(normalized) || !normalized.every(item => typeof item === 'string'))
        fail()
      break
    case 'int':
      if (typeof normalized !== 'number' || (!Number.isNaN(normalized) && !Number.isInteger(normalized)))
        fail()
      break
    case 'float':
      if (typeof normalized !== 'number')
        fail()
      break
    case 'sap.ui.core.CSSSize':
      if (typeof normalized !== 'string' || !isUi5CssSize(normalized))
        fail()
      break
    case 'sap.ui.core.URI':
      if (typeof normalized !== 'string' || !isUi5Uri(normalized))
        fail()
      break
  }
  return normalized
}
function isUi5Uri(value: string) {
  const fragmentIndex = value.indexOf('#')
  return fragmentIndex < 0 || !/[\r\n\u2028\u2029]/.test(value.slice(fragmentIndex + 1))
}
const root = ref<HTMLElement | null>(null)
const styleClasses = ref<string[]>([])
const currentMaxValue = ref(normalizeMax(props.maxValue))
const currentVisualMode = ref<Ui5RatingIndicatorVisualMode>(normalizeRatingProperty('visualMode', props.visualMode) as Ui5RatingIndicatorVisualMode)
const currentValue = ref(normalizeValue(normalizeRatingProperty('value', props.value) as number))
const apiBlocked = ref(normalizeRatingProperty('blocked', props.blocked) as boolean)
const apiBusy = ref(normalizeRatingProperty('busy', props.busy) as boolean)
const apiBusyIndicatorDelay = ref(normalizeRatingProperty('busyIndicatorDelay', props.busyIndicatorDelay) as number)
const apiBusyIndicatorSize = ref(normalizeRatingProperty('busyIndicatorSize', props.busyIndicatorSize) as Ui5RatingIndicatorBusyIndicatorSize)
const apiVisible = ref(normalizeRatingProperty('visible', props.visible) as boolean)
const apiFieldGroupIds = ref(normalizeRatingProperty('fieldGroupIds', props.fieldGroupIds) as string[])
const busyIndicatorVisible = ref(false)
const hoverValue = ref<number | null>(null)
const hovering = ref(false)
const pointerDown = ref(false)
const density = ref<'Cozy' | 'Compact' | 'Condensed'>('Cozy')
const iconSizePixels = ref(24)
const iconPaddingPixels = ref(3)
const liveValue = ref<number | null>(null)
const apiEnabled = ref(normalizeRatingProperty('enabled', props.enabled) as boolean)
const apiEditable = ref(normalizeRatingProperty('editable', props.editable) as boolean)
const apiDisplayOnly = ref(normalizeRatingProperty('displayOnly', props.displayOnly) as boolean)
const apiRequired = ref(normalizeRatingProperty('required', props.required) as boolean)
const apiIconSize = ref(normalizeRatingProperty('iconSize', props.iconSize) as string)
const apiIconSelected = ref(normalizeRatingProperty('iconSelected', props.iconSelected) as string)
const apiIconUnselected = ref(normalizeRatingProperty('iconUnselected', props.iconUnselected) as string)
const apiIconHovered = ref(normalizeRatingProperty('iconHovered', props.iconHovered) as string)
const apiAriaLabelledBy = ref([...props.ariaLabelledBy])
const apiAriaDescribedBy = ref([...props.ariaDescribedBy])
const apiFieldHelpDisplay = shallowRef(props.fieldHelpDisplay ?? null)
const apiTooltip = shallowRef(props.tooltip)
const layoutData = shallowRef<unknown>(props.layoutData ?? null)
const dependents = shallowRef<unknown[]>([...props.dependents])
const dragDropConfigs = shallowRef<unknown[]>([...props.dragDropConfig])
const customDataItems = shallowRef<Ui5CustomData[]>([])
const customDataUnsubscribes = new Map<Ui5CustomData, () => void>()
const customDataRevision = ref(0)
watch(() => [props.value, props.maxValue] as const, ([value, maxValue], [previousValue, previousMaxValue]) => {
  if (!Object.is(maxValue, previousMaxValue))
    currentMaxValue.value = normalizeMax(maxValue)

  if (!Object.is(value, previousValue)) {
    const numeric = normalizeRatingProperty('value', value) as number
    if (!Number.isNaN(numeric) && numeric >= 0 && numeric <= currentMaxValue.value) {
      currentValue.value = normalizeValue(numeric)
      return
    }
  }

  if (currentValue.value > currentMaxValue.value)
    setValue(currentMaxValue.value)
})
watch(currentMaxValue, (maxValue) => {
  if (currentValue.value > maxValue)
    setValue(maxValue)
})
watch(() => props.visualMode, value => currentVisualMode.value = normalizeRatingProperty('visualMode', value) as Ui5RatingIndicatorVisualMode)
watch(() => props.blocked, value => apiBlocked.value = normalizeRatingProperty('blocked', value) as boolean)
watch(() => props.busy, value => apiBusy.value = normalizeRatingProperty('busy', value) as boolean)
watch(() => props.busyIndicatorDelay, value => apiBusyIndicatorDelay.value = normalizeRatingProperty('busyIndicatorDelay', value) as number)
watch(() => props.busyIndicatorSize, value => apiBusyIndicatorSize.value = normalizeRatingProperty('busyIndicatorSize', value) as Ui5RatingIndicatorBusyIndicatorSize)
watch(() => props.visible, value => apiVisible.value = normalizeRatingProperty('visible', value) as boolean)
watch(() => props.fieldGroupIds, value => apiFieldGroupIds.value = normalizeRatingProperty('fieldGroupIds', value) as string[], { deep: true })
let busyIndicatorTimer: ReturnType<typeof setTimeout> | undefined
watch(() => [apiBusy.value, apiVisible.value, apiBusyIndicatorDelay.value] as const, ([busy, visible, delay]) => {
  clearTimeout(busyIndicatorTimer)
  busyIndicatorTimer = undefined
  if (!busy || !visible) {
    busyIndicatorVisible.value = false
  }
  else if (delay <= 0) {
    busyIndicatorVisible.value = true
  }
  else {
    busyIndicatorVisible.value = false
    busyIndicatorTimer = setTimeout(() => {
      if (apiBusy.value && apiVisible.value)
        busyIndicatorVisible.value = true
      busyIndicatorTimer = undefined
    }, delay)
  }
}, { immediate: true })
watch(() => props.enabled, value => apiEnabled.value = normalizeRatingProperty('enabled', value) as boolean)
watch(() => props.editable, value => apiEditable.value = normalizeRatingProperty('editable', value) as boolean)
watch(() => props.displayOnly, value => apiDisplayOnly.value = normalizeRatingProperty('displayOnly', value) as boolean)
watch(() => props.required, value => apiRequired.value = normalizeRatingProperty('required', value) as boolean)
watch(() => props.iconSize, value => apiIconSize.value = normalizeRatingProperty('iconSize', value) as string)
watch(() => props.iconSelected, value => apiIconSelected.value = normalizeRatingProperty('iconSelected', value) as string)
watch(() => props.iconUnselected, value => apiIconUnselected.value = normalizeRatingProperty('iconUnselected', value) as string)
watch(() => props.iconHovered, value => apiIconHovered.value = normalizeRatingProperty('iconHovered', value) as string)
watch(() => props.ariaLabelledBy, value => apiAriaLabelledBy.value = [...value], { deep: true })
watch(() => props.ariaDescribedBy, value => apiAriaDescribedBy.value = [...value], { deep: true })
watch(() => props.fieldHelpDisplay, value => apiFieldHelpDisplay.value = value ?? null)
watch(() => props.tooltip, value => syncTooltip(value ?? null))
watch(() => props.layoutData, value => setLayoutDataValue(value ?? null, false))
watch(() => props.dependents, value => setManagedChildren(dependents.value, value ?? [], 'dependents', false))
watch(() => props.dragDropConfig, value => setManagedChildren(dragDropConfigs.value, value ?? [], 'dragDropConfig', false))
watch(() => props.customData, value => syncCustomData(value ?? []))
watch([apiIconSize, apiDisplayOnly, density], updateIconMetrics)
let densityObserver: MutationObserver | undefined
let unsubscribeRequiredLabel: (() => void) | undefined
onMounted(() => {
  updateDensity()
  densityObserver = new MutationObserver(updateDensity)
  if (typeof document !== 'undefined') {
    densityObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] })
    if (document.body)
      densityObserver.observe(document.body, { attributes: true, attributeFilter: ['class'] })
  }
})
onBeforeUnmount(() => {
  clearTimeout(busyIndicatorTimer)
  densityObserver?.disconnect()
  unsubscribeRequiredLabel?.()
  const ownedChildren: Array<[unknown, 'tooltip' | 'layoutData' | 'dependents' | 'dragDropConfig']> = [
    [apiTooltip.value, 'tooltip'],
    [layoutData.value, 'layoutData'],
    ...dependents.value.map((child): [unknown, 'dependents'] => [child, 'dependents']),
    ...dragDropConfigs.value.map((child): [unknown, 'dragDropConfig'] => [child, 'dragDropConfig']),
  ]
  for (const [child, aggregation] of ownedChildren) {
    if (!child || typeof child !== 'object' || (aggregation === 'tooltip' && typeof child === 'string'))
      continue
    setManagedChildParent(child, null, aggregation)
    const destroyable = toRaw(child) as { destroy?: () => unknown }
    destroyable.destroy?.()
  }
  for (const [item, unsubscribe] of customDataUnsubscribes) {
    unsubscribe()
    item.setParent(null)
    item.destroy()
  }
  customDataUnsubscribes.clear()
})

const controlId = computed(() => props.id || `ui5-rating-indicator-${uid}`)
const requiredByLabel = ref(false)
watch(controlId, (id) => {
  unsubscribeRequiredLabel?.()
  if (typeof window === 'undefined')
    return
  const updateRequired = () => requiredByLabel.value = hasUi5RequiredLabel(id)
  updateRequired()
  unsubscribeRequiredLabel = subscribeUi5RequiredLabelChanges(id, updateRequired)
}, { immediate: true })
const readonly = computed(() => !apiEditable.value || apiDisplayOnly.value || !apiEnabled.value || busyIndicatorVisible.value || apiBlocked.value)
const selectedUri = computed(() => (hovering.value ? apiIconHovered.value : apiIconSelected.value) || 'sap-icon://favorite')
const renderedValue = computed(() => currentVisualMode.value === 'Full' ? Math.round(hoverValue.value ?? currentValue.value) : Math.round((hoverValue.value ?? currentValue.value) * 2) / 2)
function ratingMessage(key: 'ACC_CTR_TYPE_RATING' | 'ACC_CTR_STATE_RATING' | 'RATING_INDICATOR_ARIA_ROLEDESCRIPTION' | 'RATING_VALUEARIATEXT', ...values: Array<string | number>) {
  const language = typeof document === 'undefined' ? 'en' : document.documentElement.lang || 'en'
  return values.reduce<string>((message, value, index) => message.replaceAll(`{${index}}`, String(value)), getUi5SapMMessage(language, key))
}
function controlMessage(key: 'BUSY_TEXT') {
  const language = typeof document === 'undefined' ? 'en' : document.documentElement.lang || 'en'
  return getUi5SapMMessage(language, key)
}
const accessibleRoleDescription = computed(() => ratingMessage('RATING_INDICATOR_ARIA_ROLEDESCRIPTION'))
const accessibleValueText = computed(() => ratingMessage('RATING_VALUEARIATEXT', renderedValue.value, currentMaxValue.value))
const selectedWidth = computed(() => Math.max(0, renderedValue.value * iconSizePixels.value + (Math.round(renderedValue.value) - 1) * iconPaddingPixels.value))
const fullWidth = computed(() => currentMaxValue.value * (iconSizePixels.value + iconPaddingPixels.value) - iconPaddingPixels.value)
const unselectedWidth = computed(() => Math.max(0, fullWidth.value - selectedWidth.value))
const iconStyle = computed(() => ({ width: `${iconSizePixels.value}px`, height: `${iconSizePixels.value}px`, lineHeight: `${iconSizePixels.value}px`, fontSize: `${iconSizePixels.value}px` }))
const customDataAttributes = computed(() => {
  void customDataRevision.value
  return Object.fromEntries(customDataItems.value.flatMap((item) => {
    const key = item.getKey()
    const value = item.getValue()
    return item.getWriteToDom() && typeof key === 'string' && /^[\w-]+$/.test(key) && !key.startsWith('sap-ui') && typeof value === 'string'
      ? [[`data-${key}`, value]]
      : []
  }))
})
const customSizeClass = computed(() => apiIconSize.value ? iconSizeLabel(iconSizePixels.value) : '')
const hasHalfStar = computed(() => renderedValue.value % 1 === 0.5)
let api!: Ui5RatingIndicatorPublicApi
const styleClassApi = createUi5ControlStyleClassApi(
  () => styleClasses.value,
  value => styleClasses.value = value,
  () => root.value,
  () => api,
)
type RatingEventType = Ui5RatingIndicatorEvent['type']
interface RatingEventRegistration { handler: Ui5RatingIndicatorEventHandler, listener: unknown, data?: unknown }
const eventHandlers = new Map<RatingEventType, RatingEventRegistration[]>()
const fieldGroupHandlers: Array<{ handler: Ui5RatingIndicatorValidateFieldGroupHandler, listener?: unknown, data?: unknown }> = []

function normalizeMax(value: unknown) {
  return normalizeRatingProperty('maxValue', value) as number
}
function iconSizeLabel(value: number) {
  if (value >= 32)
    return 'sapUiRatingIndicatorL'
  if (value >= 24)
    return 'sapUiRatingIndicatorM'
  if (value >= 22)
    return 'sapUiRatingIndicatorS'
  if (value >= 12)
    return 'sapUiRatingIndicatorXS'
  return 'sapUiRatingIndicatorM'
}
function updateDensity() {
  if (typeof document === 'undefined')
    return
  const classes: HTMLElement[] = []
  for (let element = root.value; element; element = element.parentElement)
    classes.push(element)
  classes.push(document.documentElement, document.body)
  if (classes.some(element => element.classList.contains('sapUiSizeCondensed')))
    density.value = 'Condensed'
  else if (classes.some(element => element.classList.contains('sapUiSizeCompact')))
    density.value = 'Compact'
  else
    density.value = 'Cozy'
}
function toPixels(value: string) {
  if (typeof document === 'undefined')
    return Number.parseFloat(value) || 24
  const probe = document.createElement('span')
  probe.style.cssText = `position:fixed;visibility:hidden;width:${value};height:0;padding:0;border:0`
  document.body.append(probe)
  const pixels = probe.getBoundingClientRect().width
  probe.remove()
  return Math.round(pixels) || 24
}
function updateIconMetrics() {
  if (apiIconSize.value) {
    iconSizePixels.value = toPixels(apiIconSize.value)
  }
  else if (apiDisplayOnly.value || density.value !== 'Condensed') {
    iconSizePixels.value = 24
  }
  else {
    iconSizePixels.value = 16
  }
  iconPaddingPixels.value = apiIconSize.value
    ? iconSizePixels.value >= 32 ? 4 : iconSizePixels.value >= 22 ? 3 : iconSizePixels.value >= 12 ? 1 : 3
    : density.value === 'Condensed' ? 2 : 3
}
updateIconMetrics()
function glyphFor(uri: string | null | undefined, fallback: string) {
  if (!uri)
    return sapIconRegistry[fallback]?.content ?? ''
  const name = uri.startsWith('sap-icon://') ? uri.slice('sap-icon://'.length) : ''
  return name ? sapIconRegistry[name]?.content ?? '' : ''
}
function iconGlyph(uri: string | null | undefined, fallback: string) {
  if (uri && !uri.startsWith('sap-icon://'))
    return ''
  return glyphFor(uri, fallback)
}
function unselectedUri(index: number) {
  if (apiIconUnselected.value)
    return apiIconUnselected.value
  const editable = apiEnabled.value && apiEditable.value && !apiDisplayOnly.value
  const halfValueIcon = hasHalfStar.value && index === Math.floor(renderedValue.value)
  return `sap-icon://${editable || halfValueIcon ? 'unfavorite' : 'favorite'}`
}
function isImageUri(uri: string | null | undefined) {
  return Boolean(uri && !uri.startsWith('sap-icon://'))
}
function normalizeValue(value: number) {
  if (Number.isNaN(value))
    return 0
  const clamped = Math.max(0, Math.min(currentMaxValue.value, value))
  return currentVisualMode.value === 'Full' ? Math.round(clamped) : Math.round(clamped * 2) / 2
}
function setValue(value: number | string | null | undefined) {
  const numeric = value == null
    ? normalizeRatingProperty('value', value) as number
    : typeof value === 'string'
      ? value === '' ? Number.NaN : Number(value)
      : normalizeRatingProperty('value', value) as number
  if (Number.isNaN(numeric) || numeric < 0 || numeric > currentMaxValue.value)
    return api
  const next = normalizeValue(numeric)
  if (next !== currentValue.value) {
    currentValue.value = next
    emit('update:value', next)
  }
  return api
}
function fireRatingEvent(type: RatingEventType, value: number) {
  const parameters = Object.freeze({ value })
  const event: Ui5RatingIndicatorEvent = {
    type,
    target: api,
    value,
    parameters,
    getId: () => type,
    getSource: () => api,
    getParameter: name => parameters[name],
    getParameters: () => parameters,
  }
  for (const registration of [...(eventHandlers.get(type) ?? [])])
    registration.handler.call(registration.listener, event, registration.data)
  if (type === 'change')
    emit('change', event)
  else
    emit('liveChange', event)
  return api
}
function attachRatingEvent(type: RatingEventType, args: unknown[]) {
  const [first, second, third] = args
  const hasData = typeof first !== 'function'
  const handler = (hasData ? second : first) as Ui5RatingIndicatorEventHandler | undefined
  if (typeof handler !== 'function')
    throw new TypeError(`EventProvider.attachEvent: handler for '${type}' must be a function`)
  const listener = (hasData ? third : second) ?? api
  const handlers = eventHandlers.get(type) ?? []
  handlers.push({ handler, listener, data: hasData ? first : undefined })
  eventHandlers.set(type, handlers)
  return api
}
function detachRatingEvent(type: RatingEventType, handler: Ui5RatingIndicatorEventHandler, listener?: unknown) {
  const handlers = eventHandlers.get(type)
  const index = handlers?.findIndex(item => item.handler === handler && item.listener === (listener ?? api)) ?? -1
  if (index >= 0) {
    handlers!.splice(index, 1)
    if (!handlers!.length)
      eventHandlers.delete(type)
  }
  return api
}
function fireChange(parameters: { value: number } = { value: currentValue.value }) {
  return fireRatingEvent('change', parameters.value)
}
function fireLiveChange(parameters: { value: number } = { value: renderedValue.value }) {
  return fireRatingEvent('liveChange', parameters.value)
}
function attachChange(...args: unknown[]) {
  return attachRatingEvent('change', args)
}
function detachChange(handler: Ui5RatingIndicatorEventHandler, listener?: unknown) {
  return detachRatingEvent('change', handler, listener)
}
function attachLiveChange(...args: unknown[]) {
  return attachRatingEvent('liveChange', args)
}
function detachLiveChange(handler: Ui5RatingIndicatorEventHandler, listener?: unknown) {
  return detachRatingEvent('liveChange', handler, listener)
}
function preview(value: number) {
  if (readonly.value)
    return
  const next = Math.max(0, Math.min(currentMaxValue.value, value))
  hoverValue.value = next
  hovering.value = true
  if (liveValue.value !== next) {
    fireLiveChange({ value: next })
    liveValue.value = next
  }
}
function valueFromPointer(event: PointerEvent) {
  const bounds = root.value?.getBoundingClientRect()
  if (!bounds || bounds.width <= 0)
    return 0
  const rtl = root.value && getComputedStyle(root.value).direction === 'rtl'
  let position = Math.max(0, Math.min(1, (event.clientX - bounds.left) / bounds.width)) * currentMaxValue.value
  if (rtl)
    position = currentMaxValue.value - position
  if (position < 0.25)
    return 0
  if (position < currentMaxValue.value - 0.4)
    position += 0.4
  return Math.round(position)
}
function onPointerMove(event: PointerEvent) {
  if (pointerDown.value)
    preview(valueFromPointer(event))
}
function onPointerDown(event: PointerEvent) {
  if (readonly.value || event.button > 0)
    return
  pointerDown.value = true
  liveValue.value = currentValue.value
  root.value?.setPointerCapture?.(event.pointerId)
  preview(valueFromPointer(event))
}
function onPointerLeave() {
  if (pointerDown.value)
    return
  hoverValue.value = null
  hovering.value = false
}
function onPointerUp(event: PointerEvent) {
  if (!pointerDown.value || readonly.value)
    return
  let value = valueFromPointer(event)
  if (value === currentValue.value)
    value = 0
  if (value !== currentValue.value) {
    setValue(value)
    fireLiveChange({ value })
    fireChange({ value })
  }
  pointerDown.value = false
  liveValue.value = null
  hoverValue.value = null
  hovering.value = false
}
function onPointerCancel(event: PointerEvent) {
  onPointerUp(event)
}
function onKeydown(event: KeyboardEvent) {
  if (readonly.value)
    return
  const step = currentVisualMode.value === 'Half' && currentValue.value % 1 === 0.5 ? 0.5 : 1
  let value = currentValue.value
  const rtl = root.value && getComputedStyle(root.value).direction === 'rtl'
  if ((event.key === 'ArrowRight' && !rtl) || (event.key === 'ArrowLeft' && rtl) || event.key === 'ArrowUp')
    value = Math.min(currentMaxValue.value, value + step)
  else if ((event.key === 'ArrowLeft' && !rtl) || (event.key === 'ArrowRight' && rtl) || event.key === 'ArrowDown')
    value = Math.max(0, value - step)
  else if (event.key === 'Home')
    value = 0
  else if (event.key === 'End')
    value = currentMaxValue.value
  else if (event.key === 'Enter' || event.key === ' ')
    value = value === currentMaxValue.value ? 0 : Math.min(currentMaxValue.value, value + step)
  else return
  event.preventDefault()
  event.stopPropagation()
  if (value !== currentValue.value) {
    setValue(value)
    fireLiveChange({ value })
    fireChange({ value })
  }
}
function onKeyup(event: KeyboardEvent) {
  const keyCode = event.which || event.keyCode
  if ((event.key === 'Enter' || keyCode === 13) && !event.shiftKey && !event.altKey && !event.ctrlKey) {
    const fieldGroupIds = getFieldGroupIds()
    if (fieldGroupIds.length)
      triggerValidateFieldGroup(fieldGroupIds)
  }
  if (readonly.value)
    return
  const digit = /^\d$/.test(event.key)
    ? Number(event.key)
    : /^Numpad(\d)$/.exec(event.code)?.[1]
  if (digit === undefined)
    return
  setValue(Math.min(Number(digit), currentMaxValue.value))
}
function getBlocked() {
  return apiBlocked.value
}
function setBlocked(value: boolean) {
  return setControlProperty('blocked', value)
}
function getBusy() {
  return apiBusy.value
}
function setBusy(value: boolean) {
  return setControlProperty('busy', value)
}
function getBusyIndicatorDelay() {
  return apiBusyIndicatorDelay.value
}
function setBusyIndicatorDelay(value: number) {
  return setControlProperty('busyIndicatorDelay', value)
}
function getBusyIndicatorSize() {
  return apiBusyIndicatorSize.value
}
function setBusyIndicatorSize(value: Ui5RatingIndicatorBusyIndicatorSize) {
  return setControlProperty('busyIndicatorSize', value)
}
function getVisible() {
  return apiVisible.value
}
function setVisible(value: boolean) {
  return setControlProperty('visible', value)
}
function getFieldGroupIds() {
  return [...apiFieldGroupIds.value]
}
function setFieldGroupIds(value: string[]) {
  return setControlProperty('fieldGroupIds', value)
}
function checkFieldGroupIds(ids?: string | string[]) {
  const expected = typeof ids === 'string' ? (ids ? ids.split(',') : []) : ids
  if (Array.isArray(expected))
    return expected.every(id => apiFieldGroupIds.value.includes(id))
  return apiFieldGroupIds.value.length > 0
}
function getControlsByFieldGroupId() {
  return []
}
function fireValidateFieldGroup(parameters: { fieldGroupIds: string[] }) {
  const eventParameters = Object.freeze({ fieldGroupIds: [...parameters.fieldGroupIds] })
  const event: Ui5RatingIndicatorValidateFieldGroupEvent = {
    type: 'validateFieldGroup',
    target: api,
    parameters: eventParameters,
    getId: () => 'validateFieldGroup',
    getSource: () => api,
    getParameter: name => eventParameters[name],
    getParameters: () => eventParameters,
  }
  for (const registration of [...fieldGroupHandlers])
    registration.handler.call(registration.listener ?? api, event, registration.data)
  emit('validateFieldGroup', event)
  return api
}
function attachValidateFieldGroup(...args: [Ui5RatingIndicatorValidateFieldGroupHandler, unknown?] | [unknown, Ui5RatingIndicatorValidateFieldGroupHandler, unknown?]) {
  const [first, second, third] = args
  const withData = typeof first !== 'function'
  const handler = (withData ? second : first) as Ui5RatingIndicatorValidateFieldGroupHandler
  const listener = (withData ? third : second) ?? api
  if (typeof handler !== 'function')
    throw new TypeError('EventProvider.attachEvent: handler for \'validateFieldGroup\' must be a function')
  if (!fieldGroupHandlers.some(item => item.handler === handler && item.listener === listener))
    fieldGroupHandlers.push({ handler, listener, data: withData ? first : undefined })
  return api
}
function detachValidateFieldGroup(handler: Ui5RatingIndicatorValidateFieldGroupHandler, listener?: unknown) {
  const index = fieldGroupHandlers.findIndex(item => item.handler === handler && item.listener === (listener ?? api))
  if (index >= 0)
    fieldGroupHandlers.splice(index, 1)
  return api
}
function triggerValidateFieldGroup(fieldGroupIds: string[]) {
  return fireValidateFieldGroup({ fieldGroupIds })
}
function setControlProperty(name: 'blocked' | 'busy' | 'busyIndicatorDelay' | 'busyIndicatorSize' | 'visible' | 'fieldGroupIds', value: unknown) {
  const normalized = normalizeRatingProperty(name, value)
  switch (name) {
    case 'blocked':
      if (apiBlocked.value !== normalized) {
        apiBlocked.value = normalized as boolean
        emit('update:blocked', apiBlocked.value)
      }
      break
    case 'busy':
      if (apiBusy.value !== normalized) {
        apiBusy.value = normalized as boolean
        emit('update:busy', apiBusy.value)
      }
      break
    case 'busyIndicatorDelay':
      if (apiBusyIndicatorDelay.value !== normalized) {
        apiBusyIndicatorDelay.value = normalized as number
        emit('update:busyIndicatorDelay', apiBusyIndicatorDelay.value)
      }
      break
    case 'busyIndicatorSize':
      if (apiBusyIndicatorSize.value !== normalized) {
        apiBusyIndicatorSize.value = normalized as Ui5RatingIndicatorBusyIndicatorSize
        emit('update:busyIndicatorSize', apiBusyIndicatorSize.value)
      }
      break
    case 'visible':
      if (apiVisible.value !== normalized) {
        apiVisible.value = normalized as boolean
        emit('update:visible', apiVisible.value)
      }
      break
    case 'fieldGroupIds': {
      const ids = normalized as string[]
      if (apiFieldGroupIds.value.length !== ids.length || apiFieldGroupIds.value.some((item, index) => item !== ids[index])) {
        apiFieldGroupIds.value = [...ids]
        emit('update:fieldGroupIds', [...ids])
      }
      break
    }
  }
  return api
}
function setMaxValue(value: number) {
  const next = normalizeMax(value)
  if (currentMaxValue.value === next)
    return api
  currentMaxValue.value = next
  emit('update:maxValue', currentMaxValue.value)
  return api
}
function setEnabled(value: boolean) {
  const normalized = normalizeRatingProperty('enabled', value) as boolean
  if (apiEnabled.value !== normalized) {
    apiEnabled.value = normalized
    emit('update:enabled', normalized)
  }
  return api
}
function setEditable(value: boolean) {
  const normalized = normalizeRatingProperty('editable', value) as boolean
  if (apiEditable.value !== normalized) {
    apiEditable.value = normalized
    emit('update:editable', normalized)
  }
  return api
}
function setDisplayOnly(value: boolean) {
  const normalized = normalizeRatingProperty('displayOnly', value) as boolean
  if (apiDisplayOnly.value !== normalized) {
    apiDisplayOnly.value = normalized
    emit('update:displayOnly', normalized)
  }
  return api
}
function setVisualMode(value: Ui5RatingIndicatorVisualMode) {
  const normalized = normalizeRatingProperty('visualMode', value) as Ui5RatingIndicatorVisualMode
  if (normalized === currentVisualMode.value)
    return api
  currentVisualMode.value = normalized
  emit('update:visualMode', normalized)
  return api
}
function getIconSize() {
  return apiIconSize.value
}
function setIconSize(value: string | null) {
  const normalized = normalizeRatingProperty('iconSize', value) as string
  if (apiIconSize.value === normalized)
    return api
  apiIconSize.value = normalized
  emit('update:iconSize', normalized)
  return api
}
function getIconSelected() {
  return apiIconSelected.value
}
function setIconSelected(value: string | null) {
  const normalized = normalizeRatingProperty('iconSelected', value) as string
  if (apiIconSelected.value === normalized)
    return api
  apiIconSelected.value = normalized
  emit('update:iconSelected', normalized)
  return api
}
function getIconUnselected() {
  return apiIconUnselected.value
}
function setIconUnselected(value: string | null) {
  const normalized = normalizeRatingProperty('iconUnselected', value) as string
  if (apiIconUnselected.value === normalized)
    return api
  apiIconUnselected.value = normalized
  emit('update:iconUnselected', normalized)
  return api
}
function getIconHovered() {
  return apiIconHovered.value
}
function setIconHovered(value: string | null) {
  const normalized = normalizeRatingProperty('iconHovered', value) as string
  if (apiIconHovered.value === normalized)
    return api
  apiIconHovered.value = normalized
  emit('update:iconHovered', normalized)
  return api
}
function getRequired() {
  return apiRequired.value
}
function setRequired(value: boolean) {
  const normalized = normalizeRatingProperty('required', value) as boolean
  if (apiRequired.value !== normalized) {
    apiRequired.value = normalized
    emit('update:required', normalized)
  }
  return api
}
function getAssociationIds(values: Array<string | { getId: () => string }>) {
  return values.map(value => typeof value === 'string' ? value : value.getId())
}
function setAssociation(name: 'ariaLabelledBy' | 'ariaDescribedBy', values: Array<string | { getId: () => string }>) {
  const next = [...values]
  if (name === 'ariaLabelledBy') {
    apiAriaLabelledBy.value = next
    emit('update:ariaLabelledBy', next)
  }
  else {
    apiAriaDescribedBy.value = next
    emit('update:ariaDescribedBy', next)
  }
  return api
}
function getAriaLabelledBy() {
  return [...apiAriaLabelledBy.value]
}
function setAriaLabelledBy(value: NonNullable<Ui5RatingIndicatorProps['ariaLabelledBy']>) {
  return setAssociation('ariaLabelledBy', value)
}
function addAriaLabelledBy(value: string | { getId: () => string }) {
  if (!getAssociationIds(apiAriaLabelledBy.value).includes(typeof value === 'string' ? value : value.getId()))
    setAriaLabelledBy([...apiAriaLabelledBy.value, value])
  return api
}
function removeAriaLabelledBy(value: string | { getId: () => string }) {
  const id = typeof value === 'string' ? value : value.getId()
  return setAriaLabelledBy(apiAriaLabelledBy.value.filter((item) => {
    return (typeof item === 'string' ? item : item.getId()) !== id
  }))
}
function removeAllAriaLabelledBy() {
  return setAriaLabelledBy([])
}
function getAriaDescribedBy() {
  return [...apiAriaDescribedBy.value]
}
function setAriaDescribedBy(value: NonNullable<Ui5RatingIndicatorProps['ariaDescribedBy']>) {
  return setAssociation('ariaDescribedBy', value)
}
function addAriaDescribedBy(value: string | { getId: () => string }) {
  if (!getAssociationIds(apiAriaDescribedBy.value).includes(typeof value === 'string' ? value : value.getId()))
    setAriaDescribedBy([...apiAriaDescribedBy.value, value])
  return api
}
function removeAriaDescribedBy(value: string | { getId: () => string }) {
  const id = typeof value === 'string' ? value : value.getId()
  return setAriaDescribedBy(apiAriaDescribedBy.value.filter((item) => {
    return (typeof item === 'string' ? item : item.getId()) !== id
  }))
}
function removeAllAriaDescribedBy() {
  return setAriaDescribedBy([])
}
function getFieldHelpDisplay() {
  const value = apiFieldHelpDisplay.value
  return typeof value === 'string' ? value : value?.getId() ?? null
}
function setFieldHelpDisplay(value: NonNullable<Ui5RatingIndicatorProps['fieldHelpDisplay']> | null) {
  const next = value ?? null
  if (apiFieldHelpDisplay.value !== next) {
    apiFieldHelpDisplay.value = next
    emit('update:fieldHelpDisplay', next)
  }
  return api
}
function getTooltip(): Ui5ElementTooltip {
  return apiTooltip.value ?? null
}
function setTooltip(value: Ui5ElementTooltip) {
  const next = value ?? null
  if (apiTooltip.value === next)
    return api
  syncTooltip(next)
  emit('update:tooltip', next)
  return api
}
function syncTooltip(next: Ui5ElementTooltip) {
  if (apiTooltip.value === next)
    return
  if (next && typeof next !== 'string')
    setManagedChildParent(next, api, 'tooltip')
  const previous = apiTooltip.value
  if (previous && typeof previous !== 'string')
    setManagedChildParent(previous, null, 'tooltip')
  apiTooltip.value = next
}
function destroyTooltip() {
  const tooltip = apiTooltip.value
  setTooltip(null)
  if (tooltip && typeof tooltip === 'object')
    tooltip.destroy?.()
  return api
}
function setManagedChildParent(value: unknown, parent: Ui5RatingIndicatorPublicApi | null, aggregation: 'tooltip' | 'layoutData' | 'dependents' | 'dragDropConfig') {
  if (!value || typeof value !== 'object')
    return
  const child = toRaw(value) as { getParent?: () => unknown, setParent?: (parent: unknown, aggregationName?: string, suppressInvalidate?: boolean) => unknown }
  const currentParent = child.getParent?.()
  if (parent && currentParent && currentParent !== parent)
    throw new Error(`${aggregation} already belongs to another parent`)
  if (!parent && currentParent !== api)
    return
  child.setParent?.(parent, parent ? aggregation : undefined, true)
}
function normalizeManagedChild(value: unknown, aggregation: 'dependents' | 'dragDropConfig') {
  if (!value || typeof value !== 'object')
    throw new TypeError(`${aggregation} for ${api} must be an object`)
  return toRaw(value)
}
function setManagedChildren(current: unknown[], values: unknown[], aggregation: 'dependents' | 'dragDropConfig', publish = true) {
  const next = [...new Set(values.map(value => normalizeManagedChild(value, aggregation)))]
  if (current.length === next.length && current.every((child, index) => child === next[index]))
    return
  for (const child of next) {
    const parent = (child as { getParent?: () => unknown }).getParent?.()
    if (parent && parent !== api && !current.includes(child))
      throw new Error(`${aggregation} already belongs to another parent`)
  }
  for (const child of current)
    setManagedChildParent(child, null, aggregation)
  if (aggregation === 'dependents')
    dependents.value = next
  else
    dragDropConfigs.value = next
  for (const child of next)
    setManagedChildParent(child, api, aggregation)
  if (publish && aggregation === 'dependents')
    emit('update:dependents', [...next])
  else if (publish)
    emit('update:dragDropConfig', [...next])
}
function setLayoutDataValue(value: unknown | null, publish = true) {
  if (value !== null && typeof value !== 'object')
    throw new TypeError(`LayoutData for ${api} must be an object or null`)
  const next = value && typeof value === 'object' ? toRaw(value) : value
  if (layoutData.value === next)
    return
  setManagedChildParent(layoutData.value, null, 'layoutData')
  layoutData.value = next
  setManagedChildParent(next, api, 'layoutData')
  if (publish)
    emit('update:layoutData', next)
}
function syncCustomData(values: Array<Ui5CustomData | Ui5CustomDataSettings>) {
  for (const [item, unsubscribe] of customDataUnsubscribes) {
    unsubscribe()
    item.setParent(null)
  }
  customDataUnsubscribes.clear()
  customDataItems.value = values.map((value) => {
    const raw = toRaw(value)
    return raw instanceof Ui5CustomData ? raw : new Ui5CustomData(raw)
  })
  for (const item of customDataItems.value) {
    item.setParent(api)
    customDataUnsubscribes.set(item, item.onChange(() => customDataRevision.value++))
  }
  customDataRevision.value++
}
function publishCustomData(values: Array<Ui5CustomData | Ui5CustomDataSettings>) {
  syncCustomData(values)
  emit('update:customData', [...customDataItems.value])
}
function getCustomData() {
  void customDataRevision.value
  return [...customDataItems.value]
}
function addCustomData(value: Ui5CustomData | Ui5CustomDataSettings) {
  const raw = toRaw(value)
  const item = raw instanceof Ui5CustomData ? raw : new Ui5CustomData(raw)
  publishCustomData([...customDataItems.value.filter(existing => existing !== item), item])
  return api
}
function insertCustomData(value: Ui5CustomData | Ui5CustomDataSettings, index: number) {
  const raw = toRaw(value)
  const item = raw instanceof Ui5CustomData ? raw : new Ui5CustomData(raw)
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
  const index = typeof value === 'number' ? value : indexOfCustomData(value as Ui5CustomData | string)
  if (!Number.isInteger(index) || index < 0 || index >= customDataItems.value.length)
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
  for (const item of removeAllCustomData())
    item.destroy()
  return api
}
function getLayoutData() {
  return layoutData.value
}
function setLayoutData(value: unknown) {
  setLayoutDataValue(value ?? null)
  return api
}
function destroyLayoutData() {
  const current = layoutData.value as { destroy?: () => unknown } | null
  setLayoutDataValue(null)
  current?.destroy?.()
  return api
}
function getDependents() {
  return [...dependents.value]
}
function addDependent(value: unknown) {
  const child = normalizeManagedChild(value, 'dependents')
  if (!dependents.value.includes(child))
    setManagedChildren(dependents.value, [...dependents.value, child], 'dependents')
  return api
}
function insertDependent(value: unknown, index: number) {
  const child = normalizeManagedChild(value, 'dependents')
  const next = dependents.value.filter(item => item !== child)
  next.splice(Math.max(0, Math.min(next.length, Math.trunc(index) || 0)), 0, child)
  setManagedChildren(dependents.value, next, 'dependents')
  return api
}
function indexOfDependent(value: unknown) {
  return dependents.value.indexOf(value && typeof value === 'object' ? toRaw(value) : value)
}
function removeDependent(value: unknown | number) {
  const index = typeof value === 'number' ? value : indexOfDependent(value)
  if (!Number.isInteger(index) || index < 0 || index >= dependents.value.length)
    return null
  const next = [...dependents.value]
  const [removed] = next.splice(index, 1)
  setManagedChildren(dependents.value, next, 'dependents')
  return removed ?? null
}
function removeAllDependents() {
  const removed = [...dependents.value]
  setManagedChildren(dependents.value, [], 'dependents')
  return removed
}
function destroyDependents() {
  for (const child of removeAllDependents())
    (child as { destroy?: () => unknown }).destroy?.()
  return api
}
function getDragDropConfig() {
  return [...dragDropConfigs.value]
}
function addDragDropConfig(value: unknown) {
  const child = normalizeManagedChild(value, 'dragDropConfig')
  if (!dragDropConfigs.value.includes(child))
    setManagedChildren(dragDropConfigs.value, [...dragDropConfigs.value, child], 'dragDropConfig')
  return api
}
function insertDragDropConfig(value: unknown, index: number) {
  const child = normalizeManagedChild(value, 'dragDropConfig')
  const next = dragDropConfigs.value.filter(item => item !== child)
  next.splice(Math.max(0, Math.min(next.length, Math.trunc(index) || 0)), 0, child)
  setManagedChildren(dragDropConfigs.value, next, 'dragDropConfig')
  return api
}
function indexOfDragDropConfig(value: unknown) {
  return dragDropConfigs.value.indexOf(value && typeof value === 'object' ? toRaw(value) : value)
}
function removeDragDropConfig(value: unknown | number) {
  const index = typeof value === 'number' ? value : indexOfDragDropConfig(value)
  if (!Number.isInteger(index) || index < 0 || index >= dragDropConfigs.value.length)
    return null
  const next = [...dragDropConfigs.value]
  const [removed] = next.splice(index, 1)
  setManagedChildren(dragDropConfigs.value, next, 'dragDropConfig')
  return removed ?? null
}
function removeAllDragDropConfig() {
  const removed = [...dragDropConfigs.value]
  setManagedChildren(dragDropConfigs.value, [], 'dragDropConfig')
  return removed
}
function destroyDragDropConfig() {
  for (const child of removeAllDragDropConfig())
    (child as { destroy?: () => unknown }).destroy?.()
  return api
}
function getAggregation(name: Ui5RatingIndicatorAggregationName) {
  if (name === 'tooltip')
    return getTooltip()
  if (name === 'customData')
    return getCustomData()
  if (name === 'layoutData')
    return getLayoutData()
  if (name === 'dependents')
    return getDependents()
  return getDragDropConfig()
}
function setAggregation(name: Ui5RatingIndicatorAggregationName, value: unknown) {
  if (name === 'tooltip')
    return setTooltip(value as Ui5ElementTooltip)
  if (name === 'customData') {
    if (!Array.isArray(value))
      throw new TypeError('Aggregation "customData" of sap.m.RatingIndicator must be an array')
    publishCustomData(value as Array<Ui5CustomData | Ui5CustomDataSettings>)
    return api
  }
  if (name === 'layoutData')
    return setLayoutData(value)
  if (!Array.isArray(value))
    throw new TypeError(`Aggregation "${name}" of sap.m.RatingIndicator must be an array`)
  setManagedChildren(name === 'dependents' ? dependents.value : dragDropConfigs.value, value, name)
  return api
}
function destroyAggregation(name: Ui5RatingIndicatorAggregationName) {
  if (name === 'tooltip')
    return destroyTooltip()
  if (name === 'customData')
    return destroyCustomData()
  if (name === 'layoutData')
    return destroyLayoutData()
  if (name === 'dependents')
    return destroyDependents()
  return destroyDragDropConfig()
}
function getTooltipAsString() {
  return getUi5TooltipAsString(apiTooltip.value ?? null)
}
function getTooltipText() {
  return getUi5TooltipText(apiTooltip.value ?? null)
}
function getProperty(name: Ui5RatingIndicatorPropertyName) {
  const getter = api[`get${name[0]!.toUpperCase()}${name.slice(1)}` as keyof Ui5RatingIndicatorPublicApi]
  return typeof getter === 'function' ? (getter as (this: Ui5RatingIndicatorPublicApi) => unknown).call(api) : undefined
}
function setProperty(name: Ui5RatingIndicatorPropertyName, value: unknown) {
  const setter = api[`set${name[0]!.toUpperCase()}${name.slice(1)}` as keyof Ui5RatingIndicatorPublicApi]
  if (typeof setter !== 'function')
    throw new Error(`Unknown property "${name}" on sap.m.RatingIndicator.`)
  const callSetter = setter as (this: Ui5RatingIndicatorPublicApi, value: unknown) => unknown
  callSetter.call(api, value)
  return api
}
api = {
  ...styleClassApi,
  getId: () => controlId.value,
  getDomRef: () => apiVisible.value ? root.value : null,
  isFocusable: () => apiVisible.value && apiEnabled.value && !apiDisplayOnly.value,
  getMetadata: () => ui5RatingIndicatorMetadata,
  isA: name => ui5RatingIndicatorMetadata.isA(name),
  getInterface: () => api,
  toString: () => `Element sap.m.RatingIndicator#${controlId.value}`,
  getAccessibilityInfo: () => ({
    role: 'slider',
    type: ratingMessage('ACC_CTR_TYPE_RATING'),
    description: ratingMessage('ACC_CTR_STATE_RATING', currentValue.value, currentMaxValue.value),
    focusable: apiEnabled.value && !apiDisplayOnly.value,
    enabled: apiEnabled.value,
    editable: apiEditable.value,
  }),
  getProperty,
  setProperty,
  focus: () => apiVisible.value && (root.value?.querySelector<HTMLElement>('.sapUiLocalBusyIndicator') ?? root.value)?.focus(),
  getBlocked,
  setBlocked,
  getBusy,
  setBusy,
  isBusy: getBusy,
  getBusyIndicatorDelay,
  setBusyIndicatorDelay,
  getBusyIndicatorSize,
  setBusyIndicatorSize,
  getVisible,
  setVisible,
  getFieldGroupIds,
  setFieldGroupIds,
  checkFieldGroupIds,
  getControlsByFieldGroupId,
  triggerValidateFieldGroup,
  attachValidateFieldGroup,
  detachValidateFieldGroup,
  fireValidateFieldGroup,
  getValue: () => currentValue.value,
  setValue,
  getMaxValue: () => currentMaxValue.value,
  setMaxValue,
  getEnabled: () => apiEnabled.value,
  setEnabled,
  getEditable: () => apiEditable.value,
  setEditable,
  getDisplayOnly: () => apiDisplayOnly.value,
  setDisplayOnly,
  getVisualMode: () => currentVisualMode.value,
  setVisualMode,
  getIconSize,
  setIconSize,
  getIconSelected,
  setIconSelected,
  getIconUnselected,
  setIconUnselected,
  getIconHovered,
  setIconHovered,
  getRequired,
  setRequired,
  getAriaLabelledBy,
  setAriaLabelledBy,
  addAriaLabelledBy,
  removeAriaLabelledBy,
  removeAllAriaLabelledBy,
  getAriaDescribedBy,
  setAriaDescribedBy,
  addAriaDescribedBy,
  removeAriaDescribedBy,
  removeAllAriaDescribedBy,
  getFieldHelpDisplay,
  setFieldHelpDisplay,
  getTooltip,
  setTooltip,
  destroyTooltip,
  getAggregation,
  setAggregation,
  destroyAggregation,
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
  getCustomData,
  addCustomData,
  insertCustomData,
  indexOfCustomData,
  removeCustomData,
  removeAllCustomData,
  destroyCustomData,
  getTooltip_AsString: getTooltipAsString,
  getTooltip_Text: getTooltipText,
  attachChange: attachChange as Ui5RatingIndicatorPublicApi['attachChange'],
  detachChange,
  fireChange,
  attachLiveChange: attachLiveChange as Ui5RatingIndicatorPublicApi['attachLiveChange'],
  detachLiveChange,
  fireLiveChange,
}
setManagedChildParent(layoutData.value, api, 'layoutData')
for (const child of dependents.value)
  setManagedChildParent(child, api, 'dependents')
for (const child of dragDropConfigs.value)
  setManagedChildParent(child, api, 'dragDropConfig')
if (apiTooltip.value && typeof apiTooltip.value !== 'string')
  setManagedChildParent(apiTooltip.value, api, 'tooltip')
syncCustomData(props.customData)
defineExpose(withUi5ControlBase(api, ui5RatingIndicatorMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <div
    v-if="apiVisible"
    :id="controlId"
    ref="root"
    v-bind="{ ...$attrs, ...customDataAttributes }"
    class="sapMRI"
    :class="[customSizeClass, styleClasses, { sapMPointer: apiEnabled && !apiDisplayOnly, sapMRINoCustomIconSize: !iconSize, sapMRIDisabled: !apiEnabled, sapMRIDisplayOnly: apiDisplayOnly, sapMRIReadOnly: apiEnabled && !apiEditable && !apiDisplayOnly }]"
    :style="{ width: `${fullWidth}px`, fontSize: `${iconSizePixels}px`, lineHeight: `${iconSizePixels + 1}px` }"
    :tabindex="apiEnabled && !apiDisplayOnly ? 0 : -1"
    role="slider"
    aria-orientation="horizontal"
    aria-valuemin="0"
    :aria-valuemax="currentMaxValue"
    :aria-valuenow="renderedValue"
    :aria-valuetext="accessibleValueText"
    :aria-roledescription="accessibleRoleDescription"
    :aria-disabled="!apiEnabled || apiDisplayOnly ? 'true' : undefined"
    :aria-busy="apiBusy ? 'true' : undefined"
    :aria-description="apiRequired || requiredByLabel ? getUi5InputBaseMessage('ELEMENT_REQUIRED') : undefined"
    :aria-labelledby="apiAriaLabelledBy.map(item => typeof item === 'string' ? item : item.getId()).join(' ') || undefined"
    :aria-describedby="apiAriaDescribedBy.map(item => typeof item === 'string' ? item : item.getId()).join(' ') || undefined"
    :data-ui5-field-group-ids="apiFieldGroupIds.length ? apiFieldGroupIds.join(',') : undefined"
    :inert="apiBlocked || busyIndicatorVisible"
    :title="getTooltipAsString() || undefined"
    @pointerdown="onPointerDown"
    @pointermove="onPointerMove"
    @pointerleave="onPointerLeave"
    @pointerup="onPointerUp"
    @pointercancel="onPointerCancel"
    @keydown="onKeydown"
    @keyup="onKeyup"
  >
    <div :id="`${controlId}-sel`" class="sapMRISel" :style="{ width: `${selectedWidth}px` }">
      <template v-for="index in currentMaxValue" :key="`selected-${index}`">
        <img v-if="isImageUri(selectedUri)" :src="selectedUri" class="sapMImg sapMRIIconSel" :class="{ sapMRIunratedIcon: index - 1 >= Math.ceil(renderedValue) }" :style="iconStyle" alt="" aria-hidden="true">
        <span v-else class="sapUiIcon sapMRIIconSel" :class="{ sapMRIunratedIcon: index - 1 >= Math.ceil(renderedValue) }" :style="iconStyle" :data-sap-ui-icon-content="iconGlyph(selectedUri, 'favorite')" aria-hidden="true" />
      </template>
    </div>
    <div :id="`${controlId}-unsel-wrapper`" class="sapMRIUnselWrapper" :style="{ width: `${unselectedWidth}px` }">
      <div :id="`${controlId}-unsel`" class="sapMRIUnsel">
        <template v-for="index in currentMaxValue" :key="`unselected-${index}`">
          <img v-if="isImageUri(unselectedUri(index - 1))" :src="unselectedUri(index - 1)" class="sapMImg" :class="[apiEditable ? 'sapMRIIconUnsel' : 'sapMRIIconReadOnly', { sapMRIunratedIcon: index - 1 >= Math.ceil(renderedValue) }]" :style="iconStyle" alt="" aria-hidden="true">
          <span v-else class="sapUiIcon" :class="[apiEditable ? 'sapMRIIconUnsel' : 'sapMRIIconReadOnly', { sapMRIunratedIcon: index - 1 >= Math.ceil(renderedValue) }]" :style="iconStyle" :data-sap-ui-icon-content="iconGlyph(unselectedUri(index - 1), 'unfavorite')" aria-hidden="true" />
        </template>
      </div>
    </div>
    <div v-if="apiEnabled || !apiDisplayOnly" :id="`${controlId}-hov`" class="sapMRIHov" :style="{ width: `${selectedWidth}px` }">
      <template v-for="index in currentMaxValue" :key="`hover-${index}`">
        <img v-if="isImageUri(selectedUri)" :src="selectedUri" class="sapMImg sapMRIIconHov" :style="iconStyle" alt="" aria-hidden="true">
        <span v-else class="sapUiIcon sapMRIIconHov" :style="iconStyle" :data-sap-ui-icon-content="iconGlyph(hovering ? selectedUri : apiIconHovered, 'favorite')" aria-hidden="true" />
      </template>
    </div>
    <div :id="`${controlId}-selector`" class="sapMRISelector" aria-hidden="true" />
    <Ui5LocalBusyIndicator v-if="busyIndicatorVisible" :id="`${controlId}-busyIndicator`" :size="apiBusyIndicatorSize" :label="controlMessage('BUSY_TEXT')" :value-text="controlMessage('BUSY_TEXT')" />
  </div>
  <span v-else :id="`sap-ui-invisible-${controlId}`" :data-sap-ui="`sap-ui-invisible-${controlId}`" class="sapUiHiddenPlaceholder" aria-hidden="true" />
</template>
