<script setup lang="ts">
import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { Component, FunctionalComponent } from 'vue'
import type { Ui5CustomData, Ui5CustomDataSettings } from './ui5CustomData'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5ImageEvent } from './ui5Image'
import type { Ui5BindingHandle, Ui5BindingInfo, Ui5BindingInput } from './ui5InputBase'
import type { Ui5ObjectHeaderAdditionalNumber, Ui5ObjectHeaderAttribute, Ui5ObjectHeaderBackgroundDesign, Ui5ObjectHeaderEvent, Ui5ObjectHeaderEventHandler, Ui5ObjectHeaderMarker, Ui5ObjectHeaderPropertyApi, Ui5ObjectHeaderPropertyName, Ui5ObjectHeaderProps, Ui5ObjectHeaderPublicApi, Ui5ObjectHeaderStatus } from './ui5ObjectHeader'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { useUi5ModelContext } from '@ui5-vue/core/ui5ModelContext'
import { computed, getCurrentInstance, h, markRaw, nextTick, onBeforeUnmount, onBeforeUpdate, onMounted, onUpdated, reactive, ref, shallowRef, toRaw, useId, useSlots, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { createUi5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import { Ui5CustomData as Ui5CustomDataClass } from './ui5CustomData'
import { getTooltipAsString, getTooltipText } from './ui5ElementTooltip'
import { sapIconRegistry } from './ui5IconRegistry'
import Ui5Image from './Ui5Image.vue'
import Ui5Link from './Ui5Link.vue'
import Ui5LocalBusyIndicator from './Ui5LocalBusyIndicator.vue'
import { useUi5LocalBusyIndicatorTexts } from './ui5LocalBusyIndicatorMessages'
import Ui5ObjectAttribute from './Ui5ObjectAttribute.vue'
import { ui5ObjectHeaderIconMessages } from './ui5ObjectHeaderIconMessages'
import { getUi5ObjectHeaderMessage } from './ui5ObjectHeaderMessages'
import { ui5ObjectHeaderMetadata } from './ui5ObjectHeaderMetadata'
import Ui5ObjectMarker from './Ui5ObjectMarker.vue'
import Ui5ObjectNumber from './Ui5ObjectNumber.vue'
import Ui5ObjectStatus from './Ui5ObjectStatus.vue'
import Ui5Text from './Ui5Text.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5ObjectHeaderProps>(), {
  title: null,
  tooltip: null,
  ariaDescribedBy: () => [],
  ariaLabelledBy: () => [],
  number: null,
  numberUnit: null,
  intro: null,
  introActive: null,
  titleActive: null,
  icon: null,
  iconActive: null,
  iconAlt: null,
  iconTooltip: null,
  iconDensityAware: true,
  imageShape: 'Square',
  markFavorite: false,
  markFlagged: false,
  showMarkers: false,
  showTitleSelector: false,
  numberState: 'None',
  condensed: false,
  backgroundDesign: undefined,
  responsive: false,
  fullScreenOptimized: false,
  titleHref: null,
  titleTarget: null,
  introHref: null,
  introTarget: null,
  titleTextDirection: 'Inherit',
  introTextDirection: 'Inherit',
  numberTextDirection: 'Inherit',
  titleSelectorTooltip: 'Options',
  titleLevel: 'H1',
  attributes: () => [],
  statuses: () => [],
  additionalNumbers: () => [],
  markers: () => [],
  headerContainer: null,
  visible: true,
  blocked: false,
  busy: false,
  busyIndicatorDelay: 1000,
  busyIndicatorSize: 'Medium',
  fieldGroupIds: () => [],
  customData: () => [],
  layoutData: null,
  dependents: () => [],
  dragDropConfig: () => [],
  fieldHelpDisplay: null,
})

const emit = defineEmits<{
  'update:title': [value: string | null]
  'update:tooltip': [value: Ui5ElementTooltip]
  'update:ariaDescribedBy': [value: Ui5ObjectHeaderProps['ariaDescribedBy']]
  'update:ariaLabelledBy': [value: Ui5ObjectHeaderProps['ariaLabelledBy']]
  'update:number': [value: string | null]
  'update:numberUnit': [value: string | null]
  'update:intro': [value: string | null]
  'update:attributes': [value: Ui5ObjectHeaderAttribute[]]
  'update:statuses': [value: Ui5ObjectHeaderStatus[]]
  'update:additionalNumbers': [value: Ui5ObjectHeaderAdditionalNumber[]]
  'update:markers': [value: Ui5ObjectHeaderMarker[]]
  'update:headerContainer': [value: Ui5ObjectHeaderProps['headerContainer']]
  'update:blocked': [value: boolean]
  'update:busy': [value: boolean]
  'update:busyIndicatorDelay': [value: number]
  'update:busyIndicatorSize': [value: NonNullable<Ui5ObjectHeaderProps['busyIndicatorSize']>]
  'update:fieldGroupIds': [value: string[]]
  'update:customData': [value: Ui5CustomData[]]
  'update:layoutData': [value: unknown | null]
  'update:dependents': [value: unknown[]]
  'update:dragDropConfig': [value: unknown[]]
  'update:fieldHelpDisplay': [value: Ui5ObjectHeaderProps['fieldHelpDisplay']]
  'attributePress': [attribute: Ui5ObjectHeaderAttribute]
  'titlePress': [event: Ui5ObjectHeaderEvent]
  'introPress': [event: Ui5ObjectHeaderEvent]
  'iconPress': [event: Ui5ObjectHeaderEvent]
  'titleSelectorPress': [event: Ui5ObjectHeaderEvent]
  'validateFieldGroup': [event: Ui5ObjectHeaderEvent]
  'modelContextChange': [event: Ui5ObjectHeaderEvent]
  'validationSuccess': [event: Ui5ObjectHeaderEvent]
  'validationError': [event: Ui5ObjectHeaderEvent]
  'parseError': [event: Ui5ObjectHeaderEvent]
  'formatError': [event: Ui5ObjectHeaderEvent]
}>()

const { label: busyLabel, valueText: busyValueText } = useUi5LocalBusyIndicatorTexts()
const iconMessages = useUi5Messages(ui5ObjectHeaderIconMessages)

const slots = useSlots()
// The non-responsive ObjectHeaderRenderer writes title, number and attribute straight into .sapMOH(C) (theme rules use `.sapMOHC>`),
// so the responsive-only and full-only container divs are rendered only when needed.
const OptionalWrapper: FunctionalComponent<{ wrap: boolean }> = (wrapperProps, { slots: wrapperSlots, attrs }) =>
  wrapperProps.wrap ? h('div', attrs, wrapperSlots.default?.()) : wrapperSlots.default?.()
OptionalWrapper.props = ['wrap']
OptionalWrapper.inheritAttrs = false
type ObjectHeaderEventName = Ui5ObjectHeaderEvent['type']
const objectHeaderEventNames: ObjectHeaderEventName[] = ['titlePress', 'introPress', 'iconPress', 'titleSelectorPress', 'validateFieldGroup', 'modelContextChange', 'validationSuccess', 'validationError', 'parseError', 'formatError']
const modelContext = useUi5ModelContext()
const vueInstance = getCurrentInstance()
const generatedId = useId()
const id = computed(() => props.id || `ui5-object-header-${generatedId}`)
const root = ref<HTMLElement | null>(null)
const destroyStarted = ref(false)
const destroyed = ref(false)
const textSelectionAllowed = ref(true)
const parent = shallowRef<{ parent: unknown, aggregationName?: string } | null>(null)
const busyIndicatorVisible = ref(false)
let focusBeforeBusy: HTMLElement | null = null
let restoreBusyFocus = false
const titleFocus = ref<HTMLElement | null>(null)
const titleCutLength = ref(80)
const responsiveWidth = ref(0)
const responsiveViewportWidth = ref(0)
const styleClasses = ref<string[]>([])
const responsivePaddingClasses = ['sapUi-Std-PaddingS', 'sapUi-Std-PaddingM', 'sapUi-Std-PaddingL', 'sapUi-Std-PaddingXL']
const propertyValues = reactive({ ...props })
const propertyBindings = new Map<string, ActiveObjectHeaderPropertyBinding>()
const aggregationBindings = new Map<string, ActiveObjectHeaderAggregationBinding>()
const objectBindings = new Map<string, ActiveObjectHeaderObjectBinding>()
const browserEventBindings: ObjectHeaderBrowserEventBinding[] = []
const eventDelegateBindings: ObjectHeaderEventDelegateBinding[] = []
const customDataItems = shallowRef<Ui5CustomData[]>(props.customData.map(normalizeCustomData))
const customDataRevision = ref(0)
const customDataUnsubscribes = new Map<Ui5CustomData, () => void>()
const layoutData = shallowRef<unknown | null>(props.layoutData ? markRaw(toRaw(props.layoutData)) : null)
const dependents = shallowRef<unknown[]>(props.dependents.map(value => toRaw(value)))
const dragDropConfigs = shallowRef<unknown[]>(props.dragDropConfig.map(value => toRaw(value)))
const fieldHelpDisplay = shallowRef<Ui5ObjectHeaderProps['fieldHelpDisplay']>(props.fieldHelpDisplay)
const tooltipValue = shallowRef<Ui5ElementTooltip>(props.tooltip)
const headerContainerValue = shallowRef<NonNullable<Ui5ObjectHeaderProps['headerContainer']> | null>(props.headerContainer ? markRaw(toRaw(props.headerContainer)) : null)
const headerContainerSet = ref(props.headerContainer != null)
const ariaDescribedBy = shallowRef<NonNullable<Ui5ObjectHeaderProps['ariaDescribedBy']>>([...props.ariaDescribedBy])
const ariaLabelledBy = shallowRef<NonNullable<Ui5ObjectHeaderProps['ariaLabelledBy']>>([...props.ariaLabelledBy])
const current = reactive({
  title: props.title,
  number: props.number,
  numberUnit: props.numberUnit,
  intro: props.intro,
  attributes: [...props.attributes],
  statuses: [...props.statuses],
  additionalNumbers: [...props.additionalNumbers],
  markers: [...props.markers],
  backgroundDesign: props.backgroundDesign,
  condensed: props.condensed,
})
let phonePortraitQuery: MediaQueryList | undefined
let busyIndicatorDelayTimeout: ReturnType<typeof setTimeout> | undefined
function updateTitleCutLength(matches = phonePortraitQuery?.matches ?? false) {
  titleCutLength.value = matches ? 50 : 80
}
function onPhonePortraitChange(event: MediaQueryListEvent) {
  updateTitleCutLength(event.matches)
}
function updateResponsiveViewportWidth() {
  responsiveViewportWidth.value = window.innerWidth
}
function updateResponsivePadding() {
  const control = root.value
  const width = control?.getBoundingClientRect().width ?? 0
  responsiveWidth.value = width
  updateResponsiveViewportWidth()
  const header = control?.querySelector<HTMLElement>('.sapMOH, .sapMOHR')
  if (!control || !header)
    return

  const hasResponsivePadding = control.classList.contains('sapUiResponsivePadding--header')
  if (!hasResponsivePadding) {
    header.classList.remove(...responsivePaddingClasses)
    return
  }

  const size = width <= 599 ? 'S' : width <= 1023 ? 'M' : width <= 1439 ? 'L' : 'XL'
  const activeClass = `sapUi-Std-Padding${size}`
  if (!header.classList.contains(activeClass)) {
    header.classList.remove(...responsivePaddingClasses)
    header.classList.add(activeClass)
  }
}
let responsivePaddingObserver: ResizeObserver | undefined
watch([() => propertyValues.busy, () => propertyValues.busyIndicatorDelay], ([isBusy, delay]) => {
  if (busyIndicatorDelayTimeout) {
    clearTimeout(busyIndicatorDelayTimeout)
    busyIndicatorDelayTimeout = undefined
  }
  if (!isBusy) {
    const indicator = root.value?.querySelector<HTMLElement>('.sapUiLocalBusyIndicator')
    restoreBusyFocus = Boolean(indicator && root.value?.ownerDocument.activeElement === indicator)
    busyIndicatorVisible.value = false
    return
  }
  const activeElement = root.value?.ownerDocument.activeElement
  focusBeforeBusy = activeElement instanceof HTMLElement && root.value?.contains(activeElement) ? activeElement : null
  if (busyIndicatorVisible.value)
    return
  if (delay <= 0) {
    busyIndicatorVisible.value = true
    return
  }
  busyIndicatorDelayTimeout = setTimeout(() => {
    busyIndicatorDelayTimeout = undefined
    if (propertyValues.busy)
      busyIndicatorVisible.value = true
  }, delay)
}, { immediate: true })
watch(busyIndicatorVisible, async (shown) => {
  await nextTick()
  if (shown) {
    root.value?.querySelector<HTMLElement>('.sapUiLocalBusyIndicator')?.focus({ preventScroll: true })
  }
  else if (restoreBusyFocus && !propertyValues.blocked) {
    const target = focusBeforeBusy?.isConnected
      ? focusBeforeBusy
      : propertyValues.responsive
        ? root.value?.querySelector<HTMLElement>(`#${id.value}-txt`)
        : titleFocus.value
    target?.focus({ preventScroll: true })
    focusBeforeBusy = null
    restoreBusyFocus = false
  }
  else if (!shown) {
    focusBeforeBusy = null
    restoreBusyFocus = false
  }
})
watch(styleClasses, updateResponsivePadding, { deep: true, flush: 'post' })
onMounted(() => {
  if (typeof window.matchMedia === 'function') {
    phonePortraitQuery = window.matchMedia('(max-width: 599px) and (orientation: portrait)')
    updateTitleCutLength()
    if (phonePortraitQuery.addEventListener)
      phonePortraitQuery.addEventListener('change', onPhonePortraitChange)
    else
      phonePortraitQuery.addListener?.(onPhonePortraitChange)
  }
  updateResponsivePadding()
  window.addEventListener('resize', updateResponsiveViewportWidth)
  attachBrowserEvents(root.value)
  if (typeof ResizeObserver !== 'undefined' && root.value) {
    responsivePaddingObserver = new ResizeObserver(updateResponsivePadding)
    responsivePaddingObserver.observe(root.value)
  }
})
onBeforeUnmount(() => {
  destroyStarted.value = true
  notifyEventDelegates('onBeforeRendering')
  attachBrowserEvents(null)
  browserEventBindings.length = 0
  for (const binding of eventDelegateBindings) {
    for (const browserBinding of binding.browserBindings)
      detachBrowserEvent(browserBinding.eventType, browserBinding.handler, browserBinding.listener)
  }
  eventDelegateBindings.length = 0
  for (const binding of propertyBindings.values())
    disposePropertyBinding(binding)
  propertyBindings.clear()
  for (const binding of aggregationBindings.values())
    disposeAggregationBinding(binding)
  aggregationBindings.clear()
  for (const binding of objectBindings.values())
    disposeObjectBinding(binding)
  objectBindings.clear()
  if (busyIndicatorDelayTimeout)
    clearTimeout(busyIndicatorDelayTimeout)
  busyIndicatorDelayTimeout = undefined
  if (phonePortraitQuery?.removeEventListener)
    phonePortraitQuery.removeEventListener('change', onPhonePortraitChange)
  else
    phonePortraitQuery?.removeListener?.(onPhonePortraitChange)
  phonePortraitQuery = undefined
  responsivePaddingObserver?.disconnect()
  responsivePaddingObserver = undefined
  window.removeEventListener('resize', updateResponsiveViewportWidth)
  for (const [item, unsubscribe] of customDataUnsubscribes) {
    unsubscribe()
    item.setParent(null)
  }
  customDataUnsubscribes.clear()
  setManagedChildParent(layoutData.value, null)
  for (const item of dependents.value)
    setManagedChildParent(item, null, 'dependents')
  for (const item of dragDropConfigs.value)
    setManagedChildParent(item, null, 'dragDropConfig')
  destroyed.value = true
})
onBeforeUpdate(() => notifyEventDelegates('onBeforeRendering'))
onUpdated(() => {
  attachBrowserEvents(root.value)
  notifyEventDelegates('onAfterRendering')
})
watch(() => props.title, value => current.title = value)
watch(() => ({ ...props }), value => Object.assign(propertyValues, value))
watch(() => props.tooltip, value => tooltipValue.value = value)
watch(() => props.headerContainer, (value) => {
  headerContainerValue.value = value ? markRaw(toRaw(value)) : null
  headerContainerSet.value = value != null
})
watch(() => props.ariaDescribedBy, value => ariaDescribedBy.value = [...value], { deep: true })
watch(() => props.ariaLabelledBy, value => ariaLabelledBy.value = [...value], { deep: true })
watch(() => props.fieldGroupIds, value => propertyValues.fieldGroupIds = [...value], { deep: true })
watch(() => props.customData, value => setCustomDataValue(value), { deep: true })
watch(() => props.layoutData, value => setLayoutDataValue(value ?? null))
watch(() => props.dependents, value => setDependentsValue(value ?? []))
watch(() => props.dragDropConfig, value => setDragDropConfigValue(value ?? []))
watch(() => props.fieldHelpDisplay, value => fieldHelpDisplay.value = value ?? null)
watch(() => props.number, value => current.number = value)
watch(() => props.numberUnit, value => current.numberUnit = value)
watch(() => props.intro, value => current.intro = value)
watch(() => props.attributes, value => current.attributes = [...value], { deep: true })
watch(() => props.statuses, value => current.statuses = [...value], { deep: true })
watch(() => props.additionalNumbers, value => current.additionalNumbers = [...value], { deep: true })
watch(() => props.markers, value => current.markers = [...value], { deep: true })
watch(() => props.backgroundDesign, value => current.backgroundDesign = value)
watch(() => props.condensed, value => current.condensed = value)
let api!: Ui5ObjectHeaderPublicApi
function setProperty(name: keyof Ui5ObjectHeaderProps, value: unknown) {
  if (name === 'tooltip')
    return setTooltip(value as Ui5ElementTooltip)
  if (name === 'headerContainer')
    return setAggregation(name, value)
  if (name === 'fieldHelpDisplay')
    return setFieldHelpDisplay(value as Ui5ObjectHeaderProps['fieldHelpDisplay'])
  if (name === 'ariaDescribedBy' || name === 'ariaLabelledBy')
    return setAssociations(name, value as Ui5ObjectHeaderProps['ariaDescribedBy'])
  if (name === 'attributes' || name === 'statuses' || name === 'additionalNumbers' || name === 'markers' || name === 'customData' || name === 'layoutData' || name === 'dependents' || name === 'dragDropConfig') {
    return setAggregation(name, value)
  }
  if ((name === 'blocked' || name === 'busy') && typeof value !== 'boolean')
    throw new TypeError(`sap.m.ObjectHeader ${name} must be a boolean`)
  if (name === 'busyIndicatorDelay' && !Number.isInteger(value))
    throw new TypeError('sap.m.ObjectHeader busyIndicatorDelay must be an integer')
  if (name === 'busyIndicatorSize' && !['Auto', 'Small', 'Medium', 'Large', 'Section'].includes(String(value)))
    throw new TypeError('sap.m.ObjectHeader busyIndicatorSize must be Auto, Small, Medium, Large, or Section')
  if (name === 'fieldGroupIds' && (!Array.isArray(value) || value.some(id => typeof id !== 'string')))
    throw new TypeError('sap.ui.core.Control fieldGroupIds must be an array of strings')
  if (Object.is(getProperty(name), value)) {
    return api
  }
  let propertyValue = value
  if (name === 'fieldGroupIds') {
    propertyValue = [...value as string[]]
  }
  Object.assign(propertyValues, { [name]: propertyValue })
  if (name === 'blocked')
    emit('update:blocked', propertyValue as boolean)
  else if (name === 'busy')
    emit('update:busy', propertyValue as boolean)
  else if (name === 'busyIndicatorDelay')
    emit('update:busyIndicatorDelay', propertyValue as number)
  else if (name === 'busyIndicatorSize')
    emit('update:busyIndicatorSize', propertyValue as NonNullable<Ui5ObjectHeaderProps['busyIndicatorSize']>)
  else if (name === 'fieldGroupIds')
    emit('update:fieldGroupIds', [...propertyValue as string[]])
  if (name === 'title' || name === 'number' || name === 'numberUnit' || name === 'intro') {
    if (name === 'title') {
      current.title = value as string | null
      emit('update:title', current.title)
    }
    else if (name === 'number') {
      current.number = value as string | null
      emit('update:number', current.number)
    }
    else if (name === 'numberUnit') {
      current.numberUnit = value as string | null
      emit('update:numberUnit', current.numberUnit)
    }
    else {
      current.intro = value as string | null
      emit('update:intro', current.intro)
    }
  }
  else if (name === 'condensed') {
    current.condensed = Boolean(value)
  }
  else if (name === 'backgroundDesign') {
    current.backgroundDesign = value as Ui5ObjectHeaderBackgroundDesign
  }
  return api
}
function getProperty(name: keyof Ui5ObjectHeaderProps) {
  if (name === 'tooltip')
    return tooltipValue.value
  if (name === 'ariaDescribedBy')
    return [...ariaDescribedBy.value]
  if (name === 'ariaLabelledBy')
    return [...ariaLabelledBy.value]
  if (name === 'headerContainer')
    return getAggregation(name)
  if (name === 'fieldHelpDisplay')
    return getFieldHelpDisplay()
  if (name === 'customData' || name === 'layoutData' || name === 'dependents' || name === 'dragDropConfig')
    return getAggregation(name)
  return name in current ? current[name as keyof typeof current] : propertyValues[name]
}
function getOriginInfo(propertyName: string) {
  const value = (propertyValues as Record<string, unknown>)[propertyName]
  const originInfo = value instanceof String ? (value as unknown as { originInfo?: unknown }).originInfo : undefined
  if (!originInfo)
    return null
  return originInfo as { source: string, locale: string }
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
function propertyBindingAccessors(name: string) {
  const property = ui5ObjectHeaderMetadata.getProperty(name)
  const suffix = `${name[0]?.toUpperCase()}${name.slice(1)}`
  const getter = (api as unknown as Record<string, unknown>)[`get${suffix}`]
  const setter = (api as unknown as Record<string, unknown>)[`set${suffix}`]
  if (!property || typeof getter !== 'function' || typeof setter !== 'function')
    throw new Error(`Property "${name}" does not exist in sap.m.ObjectHeader.`)
  return {
    get: () => (getter as () => unknown).call(api),
    set: (value: unknown) => (setter as (value: unknown) => unknown).call(api, value),
    defaultValue: property.defaultValue,
  }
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
function propertyBindingMode(active: ActiveObjectHeaderPropertyBinding) {
  return active.info.mode ?? (active.info.formatter ? 'OneWay' : active.nativeBinding?.getBindingMode?.() ?? 'TwoWay')
}
function disposePropertyBinding(active: ActiveObjectHeaderPropertyBinding) {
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
  const accessors = propertyBindingAccessors(name)
  const info = normalizePropertyBindingInfo(input)
  const modelName = normalizeModelName(info.model)
  unbindProperty(name, true)
  const active: ActiveObjectHeaderPropertyBinding = { info, modelName, applying: false, sequence: 0, onChange: () => {} }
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
        accessors.set(resolved)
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
    const path = info.path
    active.resolvedPath = path.startsWith('/') ? path : `${context?.getPath()?.replace(/\/$/, '') ?? ''}/${path}`
    const bindable = model as Ui5ModelInstance & { bindProperty?: (path: string, context?: unknown, parameters?: Record<string, unknown>) => Ui5BindingHandle }
    const parameters = { ...info.parameters, ...(info.mode ? { mode: info.mode } : {}), ...(info.type ? { type: info.type } : {}), ...(info.internalType ? { internalType: info.internalType } : {}) }
    active.nativeBinding = bindable.bindProperty?.(path, context, Object.keys(parameters).length ? parameters : undefined)
    if (propertyBindingMode(active) !== 'OneTime')
      active.nativeBinding?.attachChange?.(active.onChange)
    if (!active.nativeBinding && propertyBindingMode(active) !== 'OneTime') {
      active.stopValueWatch = watch(
        () => resolveModelPath(model, active.resolvedPath!),
        active.onChange,
        { immediate: true, flush: 'sync' },
      )
    }
    else {
      active.onChange()
    }
    if (propertyBindingMode(active) === 'OneTime') {
      active.stopModelWatch?.()
      active.stopModelWatch = undefined
      active.stopContextWatch?.()
      active.stopContextWatch = undefined
    }
  }
  propertyBindings.set(name, active)
  if (info.path) {
    active.stopModelWatch = watch(() => modelContext.getModel(modelName), bindToModel, { immediate: true, flush: 'sync' })
    if (propertyBindingMode(active) !== 'OneTime') {
      active.stopContextWatch = watch(() => modelContext.getBindingContext(modelName), () => bindToModel(modelContext.getModel(modelName)), { flush: 'sync' })
    }
    else if (modelContext.getModel(modelName)) {
      active.stopModelWatch?.()
      active.stopModelWatch = undefined
    }
  }
  else {
    active.onChange()
  }
  active.stopPropertyWatch = watch(accessors.get, (value) => {
    if (active.applying || propertyBindingMode(active) !== 'TwoWay' || info.formatter || !active.resolvedPath)
      return
    const binding = active.nativeBinding
    if (binding?.setExternalValue)
      void Promise.resolve(binding.setExternalValue(value)).catch(() => undefined)
    else if (binding?.setValue)
      void Promise.resolve(binding.setValue(value)).catch(() => undefined)
    else
      writeModelPath(modelContext.getModel(modelName), active.resolvedPath, value)
  }, { deep: true, flush: 'sync' })
  return api
}
function unbindProperty(name: string, suppressReset = false) {
  const active = propertyBindings.get(name)
  if (!active)
    return api
  disposePropertyBinding(active)
  propertyBindings.delete(name)
  if (!suppressReset) {
    const { defaultValue } = propertyBindingAccessors(name)
    const setterName = `set${name[0]!.toUpperCase()}${name.slice(1)}`
    const setter = (api as unknown as Record<string, (value: unknown) => unknown>)[setterName]!
    setter.call(api, defaultValue)
  }
  return api
}
function getBinding(name: string): Ui5BindingHandle | undefined {
  const active = propertyBindings.get(name)
  if (active) {
    return active.nativeBinding ?? {
      getValue: () => getProperty(name as keyof Ui5ObjectHeaderProps),
      setValue: value => setProperty(name as keyof Ui5ObjectHeaderProps, value),
      getPath: () => active.info.path ?? '',
    }
  }
  return aggregationBindings.get(name)?.nativeBinding
}
function isBound(name?: string) {
  return name === undefined
    ? propertyBindings.size > 0 || aggregationBindings.size > 0
    : propertyBindings.has(name) || aggregationBindings.has(name)
}
function disposeAggregationBinding(active: ActiveObjectHeaderAggregationBinding) {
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
function createBoundAggregationItem(active: ActiveObjectHeaderAggregationBinding, context: Ui5ModelBindingContext, index: number) {
  const itemId = `${id.value}-${active.info.path.replace(/[^\w-]+/g, '-')}-${index}`
  const factory = active.info.factory
    ?? (typeof active.info.template === 'function' ? active.info.template as NonNullable<typeof active.info.factory> : undefined)
  if (factory) {
    const created = factory(itemId, context)
    if (!created || typeof created !== 'object')
      throw new TypeError(`Factory for aggregation "${active.info.path}" must return an object.`)
    return created
  }
  const template = active.info.template
  if (template && typeof template === 'object') {
    const cloneable = template as { clone?: (idSuffix?: string) => unknown, setBindingContext?: (context: Ui5ModelBindingContext, modelName?: string) => unknown }
    if (typeof cloneable.clone === 'function') {
      const clone = cloneable.clone(`${itemId}-${index}`)
      if (clone && typeof clone === 'object' && typeof (clone as { setBindingContext?: unknown }).setBindingContext === 'function')
        (clone as { setBindingContext: (context: Ui5ModelBindingContext, modelName?: string) => unknown }).setBindingContext(context, active.modelName)
      return clone
    }
    return Object.fromEntries(Object.entries(template).map(([key, value]) => [key, resolveAggregationTemplateValue(value, context)]))
  }
  throw new Error(`Missing template or factory function for aggregation binding "${active.info.path}".`)
}
function updateBoundAggregation(name: string, active: ActiveObjectHeaderAggregationBinding, contexts: Ui5ModelBindingContext[]) {
  if (aggregationBindings.get(name) !== active)
    return
  const items = contexts.map((context, index) => createBoundAggregationItem(active, context, index))
  active.generatedItems = items
  setAggregation(name, items)
}
function bindAggregation(name: string, input: Ui5BindingInput, template?: unknown) {
  const aggregation = ui5ObjectHeaderMetadata.getAggregation(name)
  if (!aggregation)
    throw new Error(`Aggregation "${name}" does not exist in sap.m.ObjectHeader.`)
  if (!aggregation.multiple)
    throw new Error(`Binding of single aggregation "${name}" is not supported.`)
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
  const modelName = normalizeModelName(info.model)
  const active: ActiveObjectHeaderAggregationBinding = {
    info: info as Ui5BindingInfo & { path: string },
    modelName,
    generatedItems: [],
    requestVersion: 0,
    onChange: () => {},
  }
  const bindToModel = (model: Ui5ModelInstance | undefined) => {
    active.nativeBinding?.detachChange?.(active.onChange)
    active.nativeBinding?.destroy?.()
    active.nativeBinding = undefined
    active.requestVersion++
    if (!model) {
      setAggregation(name, [])
      return
    }
    const listModel = model as Ui5ModelInstance & {
      version?: string
      bindList?: (...args: unknown[]) => Ui5BindingHandle
    }
    if (typeof listModel.bindList !== 'function')
      throw new TypeError(`Model for aggregation "${name}" does not support list binding.`)
    const parentContext = getBindingContext(modelName)
    const path = info.path!.startsWith('/') || !parentContext
      ? info.path!
      : `${parentContext.getPath().replace(/\/$/, '')}/${info.path!.replace(/^\/+/, '')}`
    const sorters = info.sorters ?? info.sorter
    active.nativeBinding = listModel.version
      ? listModel.bindList(path, info.parameters ?? {})
      : listModel.bindList(info.path!, parentContext, sorters, info.filters, info.parameters)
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
  setAggregation(name, [])
  active.stopModelWatch = watch(() => modelContext.getModel(modelName), bindToModel, { immediate: true, flush: 'sync' })
  active.stopContextWatch = watch(() => modelContext.getBindingContext(modelName), () => bindToModel(modelContext.getModel(modelName)), { flush: 'sync' })
  return api
}
function unbindAggregation(name: string, suppressReset = false) {
  if (!ui5ObjectHeaderMetadata.getAggregation(name))
    throw new Error(`Aggregation "${name}" does not exist in sap.m.ObjectHeader.`)
  const active = aggregationBindings.get(name)
  if (!active)
    return api
  disposeAggregationBinding(active)
  aggregationBindings.delete(name)
  if (!suppressReset)
    setAggregation(name, [])
  return api
}

function disposeObjectBinding(active: ActiveObjectHeaderObjectBinding) {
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
  const modelName = normalizeModelName(info.model)
  const key = modelName ?? ''
  const previous = objectBindings.get(key)
  const parentContext = previous
    ? previous.parentContext
    : modelContext.getParentBindingContext?.(modelName) ?? getBindingContext(modelName)
  if (previous)
    disposeObjectBinding(previous)
  const active: ActiveObjectHeaderObjectBinding = { info: info as Ui5BindingInfo & { path: string }, modelName, parentContext, onChange: () => {} }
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
    const bindingPath = info.path ?? ''
    const binding = nativeModel.bindContext?.(bindingPath, nativeParentContext, info.parameters)
      ?? nativeModel.bindObject?.(bindingPath, nativeParentContext, info.parameters)
    const resolvedPath = bindingPath.startsWith('/')
      ? bindingPath
      : `${active.parentContext?.getPath().replace(/\/$/, '') ?? ''}/${bindingPath.replace(/^\//, '')}`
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
        return nativeModel.getProperty?.(path) ?? nativeModel.getObject?.(path)
      },
      getProperty: (relativePath: string) => {
        const nativeContext = getNativeContext()
        if (nativeContext?.getProperty)
          return nativeContext.getProperty(relativePath)
        return context.getObject?.(relativePath)
      },
    }
    active.context = context
    const nativeBinding: Ui5BindingHandle = binding ?? {
      getPath: () => resolvedPath,
      getBoundContext: () => context as Ui5ModelBindingContext & Ui5BindingHandle,
      getObject: (relativePath?: string) => context.getObject?.(relativePath),
      getValue: () => context.getObject?.(),
      destroy: () => undefined,
    }
    active.nativeBinding = nativeBinding
    nativeBinding.attachChange?.(active.onChange)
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
  const name = normalizeModelName(modelName)
  const key = name ?? ''
  const active = objectBindings.get(key)
  if (active) {
    disposeObjectBinding(active)
    objectBindings.delete(key)
    setBindingContext(undefined, name)
  }
  return api
}

function getObjectBinding(modelName?: string) {
  return objectBindings.get(normalizeModelName(modelName) ?? '')?.nativeBinding
}

function setTooltip(value: Ui5ElementTooltip) {
  tooltipValue.value = value
  emit('update:tooltip', value)
  return api
}
function setAssociations(name: 'ariaDescribedBy' | 'ariaLabelledBy', value: Ui5ObjectHeaderProps['ariaDescribedBy']) {
  const next = [...(value ?? [])]
  if (name === 'ariaDescribedBy') {
    ariaDescribedBy.value = next
    emit('update:ariaDescribedBy', next)
  }
  else {
    ariaLabelledBy.value = next
    emit('update:ariaLabelledBy', next)
  }
  return api
}
function associationId(value: string | { getId: () => string }) {
  return typeof value === 'string' ? value : value.getId()
}
function addAssociation(name: 'ariaDescribedBy' | 'ariaLabelledBy', value: string | { getId: () => string }) {
  const values = name === 'ariaDescribedBy' ? ariaDescribedBy.value : ariaLabelledBy.value
  if (!values.some(item => associationId(item) === associationId(value)))
    return setAssociations(name, [...values, value])
  return api
}
function removeAssociation(name: 'ariaDescribedBy' | 'ariaLabelledBy', value: string | { getId: () => string }) {
  const values = name === 'ariaDescribedBy' ? ariaDescribedBy.value : ariaLabelledBy.value
  return setAssociations(name, values.filter(item => associationId(item) !== associationId(value)))
}
function normalizeCustomData(value: Ui5CustomData | Ui5CustomDataSettings): Ui5CustomData {
  const rawValue = toRaw(value)
  return rawValue instanceof Ui5CustomDataClass ? rawValue : new Ui5CustomDataClass(rawValue)
}
function setManagedChildParent(value: unknown, parent: Ui5ObjectHeaderPublicApi | null, aggregationName = 'layoutData') {
  if (!value || typeof value !== 'object')
    return
  const child = toRaw(value) as { getParent?: () => unknown, setParent?: (parent: unknown, aggregationName?: string, suppressInvalidate?: boolean) => unknown }
  const currentParent = child.getParent?.()
  if (parent && currentParent && currentParent !== api)
    throw new Error(`${aggregationName} already belongs to another parent`)
  if (!parent && currentParent !== api)
    return
  child.setParent?.(parent, parent ? aggregationName : undefined, true)
}
function setCustomDataValue(values: Array<Ui5CustomData | Ui5CustomDataSettings>) {
  for (const [item, unsubscribe] of customDataUnsubscribes) {
    unsubscribe()
    item.setParent(null)
  }
  customDataUnsubscribes.clear()
  customDataItems.value = values.map(normalizeCustomData)
  for (const item of customDataItems.value) {
    if (api)
      item.setParent(api)
    customDataUnsubscribes.set(item, item.onChange(() => customDataRevision.value++))
  }
  customDataRevision.value++
}
function serializeCustomDataAttributes() {
  void customDataRevision.value
  const attributes: Record<string, string> = {}
  for (const item of customDataItems.value) {
    const key = item.getKey()
    const value = item.getValue()
    if (!item.getWriteToDom() || typeof key !== 'string' || typeof value !== 'string')
      continue
    const isFastNavigationData = key === 'sap-ui-fastnavgroup'
    if (((!/^[-\w.]+$/.test(key) || key.includes(':')) && !isFastNavigationData) || (key.startsWith('sap-ui') && !isFastNavigationData))
      continue
    attributes[`data-${key}`] = isFastNavigationData ? (/^\s*(?:x|true)\s*$/i.test(value) ? 'true' : 'false') : value
  }
  return attributes
}
const customDataDomAttributes = computed(serializeCustomDataAttributes)
function publishCustomData(values: Array<Ui5CustomData | Ui5CustomDataSettings>) {
  setCustomDataValue(values)
  for (const item of customDataItems.value)
    item.setParent(api)
  emit('update:customData', [...customDataItems.value])
}
function getCustomData() {
  return [...customDataItems.value]
}
function indexOfCustomData(value: Ui5CustomData | string) {
  const rawValue = typeof value === 'string' ? value : toRaw(value)
  return customDataItems.value.findIndex(item => item === rawValue || item.getId() === rawValue)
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
function data(...args: unknown[]): Record<string, unknown> | unknown | null | Ui5ObjectHeaderPublicApi {
  if (args.length === 0) {
    return Object.fromEntries(customDataItems.value.map(item => [String(item.getKey()), item.getValue()]))
  }
  if (args.length === 1) {
    const [argument] = args
    if (argument === null)
      return destroyCustomData()
    if (typeof argument === 'string')
      return customDataItems.value.find(item => item.getKey() === argument)?.getValue() ?? null
    if (argument && typeof argument === 'object') {
      for (const [key, value] of Object.entries(argument))
        setData(key, value)
      return api
    }
    throw new TypeError(`When data() is called with one argument, this argument must be a string, an object or null, but is ${typeof argument}:${String(argument)} (on UI Element with ID '${id.value}')`)
  }
  if ((args.length === 2 || args.length === 3) && typeof args[0] === 'string')
    return setData(args[0], args[1], args.length === 3 ? Boolean(args[2]) : false)
  throw new TypeError(`data() may only be called with 0-3 arguments (on UI Element with ID '${id.value}')`)
}
function prop(name: string, ...values: unknown[]) {
  if (!Object.hasOwn(ui5ObjectHeaderMetadata.getAllSettings(), name))
    return undefined
  const property = ui5ObjectHeaderMetadata.getProperty(name)
  const aggregation = ui5ObjectHeaderMetadata.getAggregation(name)
  const association = ui5ObjectHeaderMetadata.getAssociation(name)
  if (values.length) {
    if (property)
      return setProperty(name as keyof Ui5ObjectHeaderProps, values[0])
    if (aggregation)
      return setAggregation(name, values[0])
    if (association)
      return setAssociations(name as 'ariaDescribedBy' | 'ariaLabelledBy', values[0] as Ui5ObjectHeaderProps['ariaDescribedBy'])
    return undefined
  }
  if (property)
    return getProperty(name as keyof Ui5ObjectHeaderProps)
  if (aggregation)
    return getAggregation(name)
  if (association) {
    const getter = (api as unknown as Record<string, unknown>)[`get${name[0]!.toUpperCase()}${name.slice(1)}`]
    return typeof getter === 'function' ? getter.call(api) : undefined
  }
  return undefined
}
function applySettings(settings: Record<string, unknown> | null | undefined, _scope?: unknown) {
  if (settings == null || Object.keys(settings).length === 0)
    return api
  if (typeof settings !== 'object' || Array.isArray(settings))
    throw new TypeError('ManagedObject settings must be an object or null.')
  for (const [name, value] of Object.entries(settings)) {
    if (name === 'id') {
      if (value != null && String(value) !== id.value)
        throw new Error('The id setting cannot be changed after the Vue component is mounted.')
      continue
    }
    if (name === 'models' && value && typeof value === 'object') {
      const model = value as { bindProperty?: unknown, bindObject?: unknown, bindContext?: unknown, getProperty?: unknown }
      if (typeof model.bindProperty === 'function' || typeof model.bindObject === 'function' || typeof model.bindContext === 'function' || typeof model.getProperty === 'function') {
        setModel(value as Ui5ModelInstance)
      }
      else {
        for (const [modelName, entry] of Object.entries(value))
          setModel(entry as Ui5ModelInstance, modelName === 'undefined' ? undefined : modelName)
      }
      continue
    }
    if (name === 'bindingContexts' && value && typeof value === 'object') {
      if (typeof (value as { getPath?: unknown }).getPath === 'function') {
        setBindingContext(value as Ui5ModelBindingContext)
      }
      else {
        for (const [modelName, context] of Object.entries(value))
          setBindingContext(context as Ui5ModelBindingContext, modelName === 'undefined' ? undefined : modelName)
      }
      continue
    }
    if (name === 'objectBindings') {
      if (typeof value === 'string' || (value && typeof value === 'object' && 'path' in value)) {
        bindObject(value as Ui5BindingInput)
      }
      else if (value && typeof value === 'object') {
        for (const [modelName, binding] of Object.entries(value))
          bindObject({ ...(typeof binding === 'string' ? { path: binding } : binding as Record<string, unknown>), model: modelName === 'undefined' ? undefined : modelName })
      }
      else {
        throw new TypeError('objectBindings must be a path or binding info object.')
      }
      continue
    }
    if (ui5ObjectHeaderMetadata.hasProperty(name)) {
      if (value && typeof value === 'object' && 'path' in value) {
        bindProperty(name, value as Ui5BindingInput)
      }
      else {
        setProperty(name as keyof Ui5ObjectHeaderProps, value)
      }
      continue
    }
    const aggregation = ui5ObjectHeaderMetadata.getAggregation(name)
    if (aggregation) {
      if (value && typeof value === 'object' && 'path' in value) {
        bindAggregation(name, value as Ui5BindingInput)
        continue
      }
      if (aggregation.multiple) {
        const singular = aggregation.singularName ?? name
        const add = (api as unknown as Record<string, unknown>)[`add${singular[0]!.toUpperCase()}${singular.slice(1)}`]
        const values = Array.isArray(value) ? value.flat(Infinity) : value == null ? [] : [value]
        if (typeof add !== 'function' && values.length)
          throw new Error(`Aggregation "${name}" does not have a mutator.`)
        for (const entry of values)
          (add as (item: unknown) => unknown).call(api, entry)
      }
      else {
        setAggregation(name, Array.isArray(value) ? value[0] : value)
      }
      continue
    }
    if (ui5ObjectHeaderMetadata.hasAssociation(name)) {
      const entries = Array.isArray(value) ? value : value == null ? [] : [value]
      if (name === 'ariaDescribedBy' || name === 'ariaLabelledBy')
        setAssociations(name, entries as Ui5ObjectHeaderProps['ariaDescribedBy'])
      else if (name === 'fieldHelpDisplay')
        setFieldHelpDisplay(value as Ui5ObjectHeaderProps['fieldHelpDisplay'])
      continue
    }
    if (objectHeaderEventNames.includes(name as ObjectHeaderEventName)) {
      const event = name as ObjectHeaderEventName
      if (typeof value === 'function') {
        attachObjectHeaderEvent(event, [value])
      }
      else if (Array.isArray(value)) {
        const registrations = Array.isArray(value[0]) ? value as unknown[][] : [value]
        for (const registration of registrations)
          attachObjectHeaderEvent(event, registration)
      }
      else {
        throw new TypeError(`Event setting "${name}" must be a handler or listener tuple.`)
      }
    }
  }
  return api
}
function setLayoutDataValue(value: unknown | null) {
  if (value !== null && (typeof value !== 'object' || value === null))
    throw new TypeError('sap.ui.core.Element layoutData must be an object or null')
  const next = value && typeof value === 'object' ? toRaw(value) : value
  if (next === layoutData.value) {
    if (api)
      setManagedChildParent(next, api)
    return
  }
  setManagedChildParent(layoutData.value, null)
  layoutData.value = next
  if (api)
    setManagedChildParent(next, api)
}
function getLayoutData() {
  return layoutData.value
}
function setLayoutData(value: unknown | null) {
  setLayoutDataValue(value)
  emit('update:layoutData', layoutData.value)
  return api
}
function destroyLayoutData() {
  const current = layoutData.value
  setLayoutDataValue(null)
  if (current && typeof current === 'object')
    (toRaw(current) as { destroy?: () => unknown }).destroy?.()
  return api
}
function getFieldHelpDisplay() {
  return typeof fieldHelpDisplay.value === 'string' ? fieldHelpDisplay.value : fieldHelpDisplay.value?.getId() ?? null
}
function setFieldHelpDisplay(value: Ui5ObjectHeaderProps['fieldHelpDisplay']) {
  if (value != null && typeof value !== 'string' && typeof value.getId !== 'function')
    throw new TypeError('sap.ui.core.Element fieldHelpDisplay must be an element, ID, or null')
  const nextId = typeof value === 'string' ? value : value?.getId() ?? null
  if (nextId === getFieldHelpDisplay())
    return api
  fieldHelpDisplay.value = value
  emit('update:fieldHelpDisplay', value)
  return api
}
function normalizeManagedChild(value: unknown, aggregationName: string) {
  if (!value || typeof value !== 'object')
    throw new TypeError(`sap.ui.core.Element ${aggregationName} entries must be objects`)
  return toRaw(value)
}
function setManagedChildren(values: unknown[], items: { value: unknown[] }, aggregationName: string) {
  const next = [...new Set(values.map(value => normalizeManagedChild(value, aggregationName)))]
  for (const child of next) {
    const getParent = (child as { getParent?: () => unknown }).getParent
    const parent = getParent?.call(child)
    if (parent && parent !== api && !items.value.includes(child))
      throw new Error(`${aggregationName} already belongs to another parent`)
  }
  for (const child of items.value)
    setManagedChildParent(child, null, aggregationName)
  items.value = next
  if (api) {
    for (const child of next)
      setManagedChildParent(child, api, aggregationName)
  }
}
function getDependents() {
  return [...dependents.value]
}
function setDependentsValue(values: unknown[]) {
  setManagedChildren(values, dependents, 'dependents')
}
function getDragDropConfig() {
  return [...dragDropConfigs.value]
}
function setDragDropConfigValue(values: unknown[]) {
  setManagedChildren(values, dragDropConfigs, 'dragDropConfig')
}
function indexOfManagedChild(items: unknown[], value: unknown) {
  const item = value && typeof value === 'object' ? toRaw(value) : value
  return items.findIndex(existing => existing === item)
}
function addManagedChild(value: unknown, items: { value: unknown[] }, aggregationName: string) {
  const item = normalizeManagedChild(value, aggregationName)
  if (!items.value.includes(item))
    setManagedChildren([...items.value, item], items, aggregationName)
  return api
}
function insertManagedChild(value: unknown, index: number, items: { value: unknown[] }, aggregationName: string) {
  const item = normalizeManagedChild(value, aggregationName)
  const next = items.value.filter(existing => existing !== item)
  next.splice(Math.max(0, Math.min(next.length, Math.trunc(index) || 0)), 0, item)
  setManagedChildren(next, items, aggregationName)
  return api
}
function removeManagedChild(value: unknown | number, items: { value: unknown[] }, aggregationName: string) {
  const index = typeof value === 'number' ? value : indexOfManagedChild(items.value, value)
  if (!Number.isInteger(index) || index < 0 || index >= items.value.length)
    return null
  const next = [...items.value]
  const [removed] = next.splice(index, 1)
  setManagedChildren(next, items, aggregationName)
  return removed ?? null
}
function removeAllManagedChildren(items: { value: unknown[] }, aggregationName: string) {
  const removed = [...items.value]
  setManagedChildren([], items, aggregationName)
  return removed
}
function destroyManagedChildren(items: { value: unknown[] }, aggregationName: string) {
  for (const child of removeAllManagedChildren(items, aggregationName))
    (child as { destroy?: () => unknown }).destroy?.()
  return api
}
function addDependent(value: unknown) {
  const previousLength = dependents.value.length
  addManagedChild(value, dependents, 'dependents')
  if (dependents.value.length !== previousLength)
    emit('update:dependents', getDependents())
  return api
}
function insertDependent(value: unknown, index: number) {
  insertManagedChild(value, index, dependents, 'dependents')
  emit('update:dependents', getDependents())
  return api
}
function indexOfDependent(value: unknown) {
  return indexOfManagedChild(dependents.value, value)
}
function removeDependent(value: unknown | number) {
  const removed = removeManagedChild(value, dependents, 'dependents')
  if (removed !== null)
    emit('update:dependents', getDependents())
  return removed
}
function removeAllDependents() {
  const removed = removeAllManagedChildren(dependents, 'dependents')
  if (removed.length)
    emit('update:dependents', getDependents())
  return removed
}
function destroyDependents() {
  destroyManagedChildren(dependents, 'dependents')
  emit('update:dependents', getDependents())
  return api
}
function addDragDropConfig(value: unknown) {
  const previousLength = dragDropConfigs.value.length
  addManagedChild(value, dragDropConfigs, 'dragDropConfig')
  if (dragDropConfigs.value.length !== previousLength)
    emit('update:dragDropConfig', getDragDropConfig())
  return api
}
function insertDragDropConfig(value: unknown, index: number) {
  insertManagedChild(value, index, dragDropConfigs, 'dragDropConfig')
  emit('update:dragDropConfig', getDragDropConfig())
  return api
}
function indexOfDragDropConfig(value: unknown) {
  return indexOfManagedChild(dragDropConfigs.value, value)
}
function removeDragDropConfig(value: unknown | number) {
  const removed = removeManagedChild(value, dragDropConfigs, 'dragDropConfig')
  if (removed !== null)
    emit('update:dragDropConfig', getDragDropConfig())
  return removed
}
function removeAllDragDropConfig() {
  const removed = removeAllManagedChildren(dragDropConfigs, 'dragDropConfig')
  if (removed.length)
    emit('update:dragDropConfig', getDragDropConfig())
  return removed
}
function destroyDragDropConfig() {
  destroyManagedChildren(dragDropConfigs, 'dragDropConfig')
  emit('update:dragDropConfig', getDragDropConfig())
  return api
}
function getAggregation(name: string) {
  if (name === 'tooltip')
    return tooltipValue.value
  if (name === 'attributes')
    return getAttributes()
  if (name === 'statuses')
    return getStatuses()
  if (name === 'firstStatus')
    return current.statuses[0] ?? null
  if (name === 'secondStatus')
    return current.statuses[1] ?? null
  if (name === 'markers')
    return getMarkers()
  if (name === 'additionalNumbers')
    return getAdditionalNumbers()
  if (name === 'headerContainer')
    return headerContainerValue.value
  if (name === 'customData')
    return getCustomData()
  if (name === 'layoutData')
    return getLayoutData()
  if (name === 'dependents')
    return getDependents()
  if (name === 'dragDropConfig')
    return getDragDropConfig()
  return null
}
function setAggregation(name: string, value: unknown) {
  if (name === 'tooltip')
    return setTooltip(value as Ui5ElementTooltip)
  if (name === 'headerContainer') {
    const container = value as Ui5ObjectHeaderProps['headerContainer']
    headerContainerValue.value = container ? markRaw(toRaw(container)) : null
    headerContainerSet.value = true
    emit('update:headerContainer', headerContainerValue.value)
  }
  else if (name === 'customData') {
    publishCustomData(Array.isArray(value) ? value as Array<Ui5CustomData | Ui5CustomDataSettings> : [])
  }
  else if (name === 'layoutData') {
    setLayoutData(value as unknown | null)
  }
  else if (name === 'dependents') {
    setDependentsValue(Array.isArray(value) ? value : [])
    emit('update:dependents', getDependents())
  }
  else if (name === 'dragDropConfig') {
    setDragDropConfigValue(Array.isArray(value) ? value : [])
    emit('update:dragDropConfig', getDragDropConfig())
  }
  if (name === 'attributes') {
    current.attributes = Array.isArray(value) ? [...value as Ui5ObjectHeaderAttribute[]] : []
    updateAttributes()
  }
  else if (name === 'statuses') {
    current.statuses = Array.isArray(value) ? [...value as Ui5ObjectHeaderStatus[]] : []
    updateStatuses()
  }
  else if (name === 'additionalNumbers') {
    current.additionalNumbers = Array.isArray(value) ? [...value as Ui5ObjectHeaderAdditionalNumber[]] : []
    updateAdditionalNumbers()
  }
  else if (name === 'markers') {
    current.markers = Array.isArray(value) ? [...value as Ui5ObjectHeaderMarker[]] : []
    updateMarkers()
  }
  else if (name === 'firstStatus') {
    if (value == null)
      current.statuses.splice(0, 1)
    else
      current.statuses[0] = value as Ui5ObjectHeaderStatus
    updateStatuses()
  }
  else if (name === 'secondStatus') {
    if (value == null)
      current.statuses.splice(1, 1)
    else
      current.statuses[1] = value as Ui5ObjectHeaderStatus
    updateStatuses()
  }
  return api
}
function destroyAggregation(name: string) {
  if (name === 'tooltip')
    return setTooltip(null)
  if (name === 'headerContainer')
    return setAggregation(name, null)
  if (name === 'customData')
    return destroyCustomData()
  if (name === 'layoutData')
    return destroyLayoutData()
  if (name === 'dependents')
    return destroyDependents()
  if (name === 'dragDropConfig')
    return destroyDragDropConfig()
  if (name === 'attributes') {
    removeAllAttributes()
  }
  else if (name === 'firstStatus' || name === 'secondStatus') {
    setAggregation(name, null)
  }
  else if (name === 'statuses') {
    removeAllStatuses()
  }
  else if (name === 'additionalNumbers') {
    removeAllAdditionalNumbers()
  }
  else if (name === 'markers') {
    removeAllMarkers()
  }
  return api
}
function getAttributes() {
  return [...current.attributes]
}
function updateAttributes() {
  emit('update:attributes', [...current.attributes])
}
function addAttribute(item: Ui5ObjectHeaderAttribute) {
  current.attributes.push(item)
  updateAttributes()
  return api
}
function insertAttribute(item: Ui5ObjectHeaderAttribute, index: number) {
  current.attributes.splice(Math.max(0, Math.min(index, current.attributes.length)), 0, item)
  updateAttributes()
  return api
}
function removeAttribute(value: Ui5ObjectHeaderAttribute | number) {
  const index = typeof value === 'number' ? value : current.attributes.indexOf(value)
  if (index < 0 || index >= current.attributes.length)
    return null
  const [removed] = current.attributes.splice(index, 1)
  updateAttributes()
  return removed ?? null
}
function removeAllAttributes() {
  const old = [...current.attributes]
  current.attributes = []
  updateAttributes()
  return old
}
function indexOfAttribute(value: Ui5ObjectHeaderAttribute) {
  return current.attributes.indexOf(value)
}
function getStatuses() {
  return [...current.statuses]
}
function updateStatuses() {
  emit('update:statuses', [...current.statuses])
}
function addStatus(item: Ui5ObjectHeaderStatus) {
  current.statuses.push(item)
  updateStatuses()
  return api
}
function insertStatus(item: Ui5ObjectHeaderStatus, index: number) {
  current.statuses.splice(Math.max(0, Math.min(index, current.statuses.length)), 0, item)
  updateStatuses()
  return api
}
function removeStatus(value: Ui5ObjectHeaderStatus | number) {
  const index = typeof value === 'number' ? value : current.statuses.indexOf(value)
  if (index < 0 || index >= current.statuses.length)
    return null
  const [removed] = current.statuses.splice(index, 1)
  updateStatuses()
  return removed ?? null
}
function removeAllStatuses() {
  const old = [...current.statuses]
  current.statuses = []
  updateStatuses()
  return old
}
function indexOfStatus(value: Ui5ObjectHeaderStatus) {
  return current.statuses.indexOf(value)
}
function getAdditionalNumbers() {
  return [...current.additionalNumbers]
}
function updateAdditionalNumbers() {
  emit('update:additionalNumbers', getAdditionalNumbers())
}
function addAdditionalNumber(item: Ui5ObjectHeaderAdditionalNumber) {
  current.additionalNumbers.push(item)
  updateAdditionalNumbers()
  return api
}
function insertAdditionalNumber(item: Ui5ObjectHeaderAdditionalNumber, index: number) {
  current.additionalNumbers.splice(Math.max(0, Math.min(index, current.additionalNumbers.length)), 0, item)
  updateAdditionalNumbers()
  return api
}
function removeAdditionalNumber(value: Ui5ObjectHeaderAdditionalNumber | number) {
  const index = typeof value === 'number' ? value : current.additionalNumbers.indexOf(value)
  if (index < 0 || index >= current.additionalNumbers.length)
    return null
  const [removed] = current.additionalNumbers.splice(index, 1)
  updateAdditionalNumbers()
  return removed ?? null
}
function removeAllAdditionalNumbers() {
  const old = getAdditionalNumbers()
  current.additionalNumbers = []
  updateAdditionalNumbers()
  return old
}
function indexOfAdditionalNumber(value: Ui5ObjectHeaderAdditionalNumber) {
  return current.additionalNumbers.indexOf(value)
}
function getMarkers() {
  return [...current.markers]
}
function updateMarkers() {
  emit('update:markers', getMarkers())
}
function addMarker(item: Ui5ObjectHeaderMarker) {
  current.markers.push(item)
  updateMarkers()
  return api
}
function insertMarker(item: Ui5ObjectHeaderMarker, index: number) {
  current.markers.splice(Math.max(0, Math.min(index, current.markers.length)), 0, item)
  updateMarkers()
  return api
}
function removeMarker(value: Ui5ObjectHeaderMarker | number) {
  const index = typeof value === 'number' ? value : current.markers.indexOf(value)
  if (index < 0 || index >= current.markers.length)
    return null
  const [removed] = current.markers.splice(index, 1)
  updateMarkers()
  return removed ?? null
}
function removeAllMarkers() {
  const old = getMarkers()
  current.markers = []
  updateMarkers()
  return old
}
function indexOfMarker(value: Ui5ObjectHeaderMarker) {
  return current.markers.indexOf(value)
}
interface ObjectHeaderEventRegistration { handler: Ui5ObjectHeaderEventHandler, data: unknown, listener: unknown, once?: boolean }
interface ObjectHeaderBrowserEventBinding {
  eventType: string
  handler: (event: Event) => unknown
  listener: unknown
  element?: HTMLElement
  proxy: EventListener
}
interface ObjectHeaderEventDelegateBinding {
  delegate: Record<string, unknown>
  listener: unknown
  browserBindings: Array<{ eventType: string, handler: (event: Event) => unknown, listener: unknown }>
}
interface ActiveObjectHeaderPropertyBinding {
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
interface ActiveObjectHeaderAggregationBinding {
  info: Ui5BindingInfo & { path: string }
  modelName?: string
  nativeBinding?: Ui5BindingHandle
  generatedItems: unknown[]
  stopModelWatch?: () => void
  stopContextWatch?: () => void
  requestVersion: number
  onChange: () => void
}
interface ActiveObjectHeaderObjectBinding {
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
const objectHeaderEventHandlers = new Map<ObjectHeaderEventName, ObjectHeaderEventRegistration[]>()
function attachBrowserEvents(element: HTMLElement | null) {
  for (const binding of browserEventBindings) {
    if (binding.element === element)
      continue
    if (binding.element)
      binding.element.removeEventListener(binding.eventType, binding.proxy)
    binding.element = element ?? undefined
    if (element)
      element.addEventListener(binding.eventType, binding.proxy)
  }
}
function attachBrowserEvent(eventType: string, handler: (event: Event) => unknown, listener?: unknown) {
  if (typeof eventType !== 'string' || !eventType)
    throw new TypeError('attachBrowserEvent requires a non-empty event type.')
  if (typeof handler !== 'function')
    throw new TypeError('attachBrowserEvent requires an event handler.')
  const binding: ObjectHeaderBrowserEventBinding = {
    eventType,
    handler,
    listener: listener ?? api,
    proxy: (event) => { binding.handler.call(binding.listener, event) },
  }
  browserEventBindings.push(binding)
  attachBrowserEvents(root.value)
  return api
}
function detachBrowserEvent(eventType: string, handler: (event: Event) => unknown, listener?: unknown) {
  const index = browserEventBindings.findIndex(binding => binding.eventType === eventType && binding.handler === handler && binding.listener === (listener ?? api))
  if (index < 0)
    return api
  const [binding] = browserEventBindings.splice(index, 1)
  if (binding?.element)
    binding.element.removeEventListener(binding.eventType, binding.proxy)
  return api
}
function addEventDelegate(delegate: Record<string, unknown>, listener?: unknown) {
  if (!delegate || typeof delegate !== 'object')
    throw new TypeError('addEventDelegate requires a delegate object.')
  const registration: ObjectHeaderEventDelegateBinding = { delegate, listener: listener ?? delegate, browserBindings: [] }
  for (const [methodName, method] of Object.entries(delegate)) {
    if (!/^on[a-z]/.test(methodName) || typeof method !== 'function')
      continue
    const eventType = methodName.slice(2).toLowerCase()
    const handler = (event: Event) => (method as (this: unknown, event: Event) => unknown).call(registration.listener, event)
    registration.browserBindings.push({ eventType, handler, listener: registration.listener })
    attachBrowserEvent(eventType, handler, registration.listener)
  }
  eventDelegateBindings.push(registration)
  return api
}
function removeEventDelegate(delegate: Record<string, unknown>) {
  for (let index = eventDelegateBindings.length - 1; index >= 0; index--) {
    const registration = eventDelegateBindings[index]!
    if (registration.delegate !== delegate)
      continue
    for (const binding of registration.browserBindings)
      detachBrowserEvent(binding.eventType, binding.handler, binding.listener)
    eventDelegateBindings.splice(index, 1)
  }
  return api
}
function notifyEventDelegates(methodName: 'onBeforeRendering' | 'onAfterRendering') {
  for (const registration of [...eventDelegateBindings]) {
    const method = registration.delegate[methodName]
    if (typeof method === 'function')
      (method as (this: unknown) => unknown).call(registration.listener)
  }
}
function attachObjectHeaderEvent(type: ObjectHeaderEventName, args: unknown[], once = false) {
  const [dataOrHandler, handlerOrListener, explicitListener] = args
  const hasData = typeof dataOrHandler !== 'function'
  const handler = (hasData ? handlerOrListener : dataOrHandler) as Ui5ObjectHeaderEventHandler | undefined
  if (typeof handler !== 'function')
    throw new TypeError(`EventProvider.attachEvent: handler for '${type}' must be a function`)
  const listener = hasData ? explicitListener : handlerOrListener
  const registrations = objectHeaderEventHandlers.get(type) ?? []
  registrations.push({ handler, data: hasData ? dataOrHandler : undefined, listener: listener ?? api, once })
  objectHeaderEventHandlers.set(type, registrations)
  return api
}
function detachObjectHeaderEvent(type: ObjectHeaderEventName, handler: Ui5ObjectHeaderEventHandler, listener?: unknown) {
  const registrations = objectHeaderEventHandlers.get(type)
  const index = registrations?.findIndex(registration => registration.handler === handler && registration.listener === (listener ?? api)) ?? -1
  if (index >= 0) {
    registrations!.splice(index, 1)
    if (!registrations!.length)
      objectHeaderEventHandlers.delete(type)
  }
  return api
}
function fire(type: ObjectHeaderEventName, eventTargetOrParameters?: HTMLElement | Partial<Ui5ObjectHeaderEvent['parameters']>, allowPreventDefault = false, enableEventBubbling = false): Ui5ObjectHeaderPublicApi | boolean {
  const eventTarget = eventTargetOrParameters && 'nodeType' in eventTargetOrParameters
    ? eventTargetOrParameters as HTMLElement
    : undefined
  const eventParameters = eventTarget ? undefined : eventTargetOrParameters as Partial<Ui5ObjectHeaderEvent['parameters']> | undefined
  const parameters: Ui5ObjectHeaderEvent['parameters'] = Object.freeze(eventTarget
    ? { domRef: eventTarget }
    : { ...eventParameters, fieldGroupIds: eventParameters?.fieldGroupIds ? Object.freeze([...eventParameters.fieldGroupIds]) : undefined })
  let defaultPrevented = false
  let propagationStopped = false
  const event: Ui5ObjectHeaderEvent = {
    type,
    target: api,
    parameters,
    getId: () => type,
    getSource: () => api,
    getParameter: name => parameters[name],
    getParameters: () => parameters,
    preventDefault: () => {
      if (allowPreventDefault)
        defaultPrevented = true
    },
    isDefaultPrevented: () => defaultPrevented,
    cancelBubble: () => { propagationStopped = true },
    isPropagationStopped: () => propagationStopped,
  }
  for (const registration of [...(objectHeaderEventHandlers.get(type) ?? [])]) {
    if (registration.once)
      detachObjectHeaderEvent(type, registration.handler, registration.listener)
    const result = registration.handler.call(registration.listener ?? api, event, registration.data)
    if (result && typeof result === 'object' && 'then' in result && typeof (result as PromiseLike<unknown>).then === 'function')
      void Promise.resolve(result).catch(error => console.error(`EventProvider.fireEvent: Event Listener for event '${type}' failed during execution.`, error))
  }
  if (type === 'titlePress')
    emit('titlePress', event)
  else if (type === 'introPress')
    emit('introPress', event)
  else if (type === 'iconPress')
    emit('iconPress', event)
  else if (type === 'titleSelectorPress')
    emit('titleSelectorPress', event)
  else if (type === 'validateFieldGroup')
    emit('validateFieldGroup', event)
  else if (type === 'modelContextChange')
    emit('modelContextChange', event)
  else if (type === 'validationSuccess')
    emit('validationSuccess', event)
  else if (type === 'validationError')
    emit('validationError', event)
  else if (type === 'parseError')
    emit('parseError', event)
  else if (type === 'formatError')
    emit('formatError', event)
  if (enableEventBubbling && !propagationStopped) {
    const parentControl = (parent.value?.parent ?? null) as { fireEvent?: (eventId: string, parameters?: Record<string, unknown>, allowPreventDefault?: boolean, enableEventBubbling?: boolean) => unknown } | null
    const parentResult = parentControl?.fireEvent?.(type, parameters, allowPreventDefault, true)
    if (allowPreventDefault && parentResult === false)
      defaultPrevented = true
  }
  return allowPreventDefault ? !defaultPrevented : api
}
function attachEvent(eventId: string, ...args: unknown[]) {
  if (typeof eventId !== 'string' || !eventId)
    throw new TypeError('EventProvider.attachEvent: event ID must be a non-empty string')
  return attachObjectHeaderEvent(eventId, args)
}
function attachEventOnce(eventId: string, ...args: unknown[]) {
  if (typeof eventId !== 'string' || !eventId)
    throw new TypeError('EventProvider.attachEventOnce: event ID must be a non-empty string')
  return attachObjectHeaderEvent(eventId, args, true)
}
function detachEvent(eventId: string, handler: Ui5ObjectHeaderEventHandler, listener?: unknown) {
  if (typeof eventId !== 'string' || !eventId)
    throw new TypeError('EventProvider.detachEvent: event ID must be a non-empty string')
  return detachObjectHeaderEvent(eventId, handler, listener)
}
function fireEvent(eventId: string, parametersOrAllowPreventDefault: Record<string, unknown> | boolean = {}, allowPreventDefault = false, enableEventBubbling = false) {
  if (typeof eventId !== 'string' || !eventId)
    throw new TypeError('EventProvider.fireEvent: event ID must be a non-empty string')
  if (typeof parametersOrAllowPreventDefault === 'boolean') {
    enableEventBubbling = allowPreventDefault
    allowPreventDefault = parametersOrAllowPreventDefault
    return fire(eventId, {}, allowPreventDefault, enableEventBubbling)
  }
  return fire(eventId, parametersOrAllowPreventDefault, allowPreventDefault, enableEventBubbling)
}
function normalizeModelName(modelName?: string) {
  if (modelName !== undefined && typeof modelName !== 'string')
    throw new TypeError('ManagedObject model name must be a string or undefined')
  return modelName === undefined || modelName === '' || modelName === 'default' ? undefined : modelName
}
function setModel(model: Ui5ModelInstance | null | undefined, modelName?: string) {
  const name = normalizeModelName(modelName)
  if (model != null && (typeof model !== 'object' && typeof model !== 'function'))
    throw new TypeError('ManagedObject model must be an object, null, or undefined')
  const ownModels = modelContext.getOwnModels()
  const key = name ?? ''
  const changed = model == null ? ownModels.has(key) : ownModels.get(key) !== model
  if (!changed)
    return api
  modelContext.setModel(model, name)
  fire('modelContextChange')
  return api
}
function getBindingContext(modelName?: string) {
  return modelContext.getBindingContext(normalizeModelName(modelName))
}
function setBindingContext(context: Ui5ModelBindingContext | null | undefined, modelName?: string) {
  const name = normalizeModelName(modelName)
  const key = name ?? ''
  const objectBinding = objectBindings.get(key)
  if (objectBinding && objectBinding.context !== context) {
    disposeObjectBinding(objectBinding)
    objectBindings.delete(key)
  }
  const ownContexts = modelContext.getOwnBindingContexts?.() ?? new Map()
  const existingContext = ownContexts.get(key)
  const changed = context === undefined
    ? ownContexts.has(key)
    : !ownContexts.has(key) || existingContext !== context
  const contextHasChanged = context && typeof (context as Ui5ModelBindingContext & { hasChanged?: unknown }).hasChanged === 'function'
    && (context as Ui5ModelBindingContext & { hasChanged: () => boolean }).hasChanged()
  if (!changed && !contextHasChanged)
    return api
  modelContext.setBindingContext(context, name)
  fire('modelContextChange')
  return api
}
function checkFieldGroupIds(value?: string | string[]) {
  const groups = propertyValues.fieldGroupIds
  if (typeof value === 'string')
    value = value ? value.split(',') : []
  if (Array.isArray(value))
    return value.every(id => groups.includes(id))
  return groups.length > 0
}
function triggerValidateFieldGroup(fieldGroupIds: string[]) {
  if (!Array.isArray(fieldGroupIds) || fieldGroupIds.some(id => typeof id !== 'string'))
    throw new TypeError('sap.ui.core.Control validateFieldGroup fieldGroupIds must be an array of strings')
  fire('validateFieldGroup', { fieldGroupIds })
  return api
}
function getFocusDomRef() {
  return propertyValues.responsive
    ? root.value?.querySelector<HTMLElement>(`#${id.value}-txt`) ?? null
    : titleFocus.value
}
function isDestroyed() {
  return destroyed.value
}
function isDestroyStarted() {
  return destroyStarted.value
}
function allowTextSelection(allow: boolean) {
  textSelectionAllowed.value = Boolean(allow)
  return api
}
function clone(idSuffix?: string, _localIds?: string[], options: Record<string, unknown> = {}) {
  if (!vueInstance)
    throw new Error('The Vue component type is unavailable for cloning.')
  const cloneId = props.id ? `${props.id}-${idSuffix || `clone-${generatedId}`}` : undefined
  return h(vueInstance.type, {
    ...propertyValues,
    ...options,
    id: cloneId,
    attributes: getAttributes(),
    statuses: getStatuses(),
    additionalNumbers: getAdditionalNumbers(),
    markers: getMarkers(),
    customData: getCustomData(),
    fieldGroupIds: [...propertyValues.fieldGroupIds],
  })
}
function findAggregatedObjects(recursive = false, condition?: (value: unknown) => boolean, includeBindingTemplates = false) {
  const found: unknown[] = []
  const visited = new Set<unknown>([api])
  function visitChild(child: unknown) {
    if (!child || (typeof child !== 'object' && typeof child !== 'function') || visited.has(child))
      return
    if (!condition || condition(child))
      found.push(child)
    if (recursive && typeof (child as Ui5ObjectHeaderPublicApi).getAggregation === 'function') {
      visited.add(child)
      visitOwner(child as Ui5ObjectHeaderPublicApi)
    }
  }
  function visitOwner(owner: Ui5ObjectHeaderPublicApi) {
    for (const name of Object.keys(ui5ObjectHeaderMetadata.getAllAggregations())) {
      const binding = includeBindingTemplates ? aggregationBindings.get(name) : undefined
      if (binding?.info.template)
        visitChild(binding.info.template)
      const value = owner.getAggregation(name)
      for (const child of Array.isArray(value) ? value : [value])
        visitChild(child)
    }
  }
  visitOwner(api)
  return found
}
function findElements(recursive = false, condition?: (value: unknown) => boolean, includeBindingTemplates = false) {
  return findAggregatedObjects(recursive, condition, includeBindingTemplates)
}
function placeAt(reference: string | Element | { getDomRef: () => Element | null }, position: 'first' | 'last' | 'only' | number = 'last') {
  const element = root.value
  const target = typeof reference === 'string'
    ? typeof document === 'undefined' ? null : document.getElementById(reference)
    : typeof Element !== 'undefined' && reference instanceof Element
      ? reference
      : (reference as { getDomRef: () => Element | null }).getDomRef()
  if (!element || !target)
    return api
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
function getControlsByFieldGroupId(value?: string | string[]) {
  const ids = typeof value === 'string' ? (value ? value.split(',') : []) : value
  const matches = (groups: string[]) => ids ? ids.every(group => groups.includes(group)) : groups.length > 0
  return [...(root.value?.querySelectorAll<HTMLElement>('[data-ui5-field-group-ids]') ?? [])].flatMap((element) => {
    const getFieldGroupIds = () => element.dataset.ui5FieldGroupIds?.split(',') ?? []
    if (!matches(getFieldGroupIds()))
      return []
    return [{
      getId: () => element.id,
      getDomRef: () => element,
      getFieldGroupIds,
      checkFieldGroupIds: (requested?: string | string[]) => {
        const requestedIds = typeof requested === 'string' ? (requested ? requested.split(',') : []) : requested
        return requestedIds ? requestedIds.every(group => getFieldGroupIds().includes(group)) : getFieldGroupIds().length > 0
      },
    }]
  })
}
function getControlsByFieldGroup(value?: string | string[]) {
  return getControlsByFieldGroupId(value)
}
function destroy() {
  if (destroyStarted.value)
    return api
  destroyStarted.value = true
  for (const binding of propertyBindings.values())
    disposePropertyBinding(binding)
  propertyBindings.clear()
  for (const binding of aggregationBindings.values())
    disposeAggregationBinding(binding)
  aggregationBindings.clear()
  for (const binding of objectBindings.values())
    disposeObjectBinding(binding)
  objectBindings.clear()
  browserEventBindings.splice(0).forEach(({ element, eventType, proxy }) => element?.removeEventListener(eventType, proxy))
  eventDelegateBindings.splice(0).forEach(({ browserBindings }) => browserBindings.forEach(({ eventType, handler, listener }) => detachBrowserEvent(eventType, handler, listener)))
  objectHeaderEventHandlers.clear()
  destroyDependents()
  if (root.value && typeof document !== 'undefined')
    document.createDocumentFragment().appendChild(root.value)
  destroyed.value = true
  return api
}
function focus(options?: FocusOptions) {
  getFocusDomRef()?.focus(options)
}
function isFocusable() {
  const focusTarget = getFocusDomRef()
  if (!focusTarget || !focusTarget.isConnected || focusTarget.closest('.sapUiHidden,[hidden]') || focusTarget.getAttribute('aria-disabled') === 'true' || focusTarget.tabIndex < 0)
    return false
  const view = focusTarget.ownerDocument.defaultView
  if (!view)
    return false
  for (let element: HTMLElement | null = focusTarget; element; element = element.parentElement) {
    const style = view.getComputedStyle(element)
    if (element.hidden || style.display === 'none' || style.visibility === 'hidden')
      return false
  }
  const intersection = (start: number, end: number, elementStart: number, elementEnd: number) => {
    if (elementStart > end || start > elementEnd)
      return undefined
    return [Math.max(start, elementStart), Math.min(end, elementEnd)] as const
  }
  let currentElement: HTMLElement | null = focusTarget
  let intersectionX: readonly [number, number] | undefined
  let intersectionY: readonly [number, number] | undefined
  while (currentElement && (!intersectionX || !intersectionY)) {
    const rect = currentElement.getBoundingClientRect()
    intersectionX ??= intersection(0, view.innerWidth, rect.left, rect.right)
    intersectionY ??= intersection(0, view.innerHeight, rect.top, rect.bottom)
    currentElement = currentElement.parentElement
  }
  if (!intersectionX || !intersectionY)
    return false
  const elements = focusTarget.ownerDocument.elementsFromPoint?.(
    Math.floor((intersectionX[0] + intersectionX[1]) / 2),
    Math.floor((intersectionY[0] + intersectionY[1]) / 2),
  )
  if (!elements?.length)
    return true
  const focusIndex = elements.findIndex(element => element.contains(focusTarget))
  const blockLayerIndex = elements.findIndex(element => element.classList.contains('sapUiBLy') || element.classList.contains('sapUiBlockLayer'))
  return focusIndex !== -1 && (blockLayerIndex === -1 || focusIndex < blockLayerIndex)
}
function setParent(value: unknown | null, aggregationName?: string, _suppressInvalidate?: boolean) {
  if (value != null && parent.value && parent.value.parent !== value)
    throw new Error('sap.m.ObjectHeader already belongs to another parent')
  parent.value = value == null ? null : { parent: value, aggregationName }
  return api
}
function fireIconImagePress(event: Ui5ImageEvent) {
  const domRef = event.getSource().getDomRef()
  if (domRef)
    fire('iconPress', { domRef })
}
const styleClassApi = createUi5ControlStyleClassApi(() => styleClasses.value, value => styleClasses.value = value, () => root.value, () => api)
const propertyNames = [
  'introActive',
  'titleActive',
  'icon',
  'iconActive',
  'iconAlt',
  'iconTooltip',
  'iconDensityAware',
  'imageShape',
  'markFavorite',
  'markFlagged',
  'showMarkers',
  'showTitleSelector',
  'numberState',
  'condensed',
  'backgroundDesign',
  'responsive',
  'fullScreenOptimized',
  'titleHref',
  'titleTarget',
  'introHref',
  'introTarget',
  'titleTextDirection',
  'introTextDirection',
  'numberTextDirection',
  'titleSelectorTooltip',
  'titleLevel',
  'visible',
  'blocked',
  'busy',
  'busyIndicatorDelay',
  'busyIndicatorSize',
  'fieldGroupIds',
] as const satisfies readonly Ui5ObjectHeaderPropertyName[]
const propertyApi = Object.fromEntries(propertyNames.flatMap((name) => {
  const methodName = name[0]!.toUpperCase() + name.slice(1)
  return [
    [`get${methodName}`, () => getProperty(name)],
    [`set${methodName}`, (value: unknown) => setProperty(name, value)],
  ]
}))
const eventApi = Object.fromEntries(objectHeaderEventNames.flatMap((type) => {
  const suffix = `${type[0]!.toUpperCase()}${type.slice(1)}`
  return [
    [`attach${suffix}`, (...args: unknown[]) => attachObjectHeaderEvent(type, args)],
    [`detach${suffix}`, (handler: Ui5ObjectHeaderEventHandler, listener?: unknown) => detachObjectHeaderEvent(type, handler, listener)],
    [`fire${suffix}`, (parameters?: Partial<Ui5ObjectHeaderEvent['parameters']>) => fire(type, parameters)],
  ]
}))
// attach*/detach*/fire* event methods are generated from metadata (eventApi) and merged below.
type ObjectHeaderEventMethodName = Extract<keyof Ui5ObjectHeaderPublicApi, `${'attach' | 'detach' | 'fire'}${Capitalize<ObjectHeaderEventName>}`>
const baseApi: Omit<Ui5ObjectHeaderPublicApi, keyof Ui5ObjectHeaderPropertyApi | ObjectHeaderEventMethodName> & Partial<Pick<Ui5ObjectHeaderPublicApi, ObjectHeaderEventMethodName>> = {
  getId: () => id.value,
  getIdForLabel: () => id.value,
  getInterface: () => api,
  toString: () => `Element ${ui5ObjectHeaderMetadata.getName()}#${id.value}`,
  getParent: () => parent.value?.parent ?? null,
  setParent,
  getDomRef: () => root.value,
  getFocusDomRef,
  focus,
  isFocusable,
  isDestroyStarted,
  isDestroyed,
  destroy,
  clone,
  findAggregatedObjects,
  findElements,
  placeAt,
  allowTextSelection,
  getControlsByFieldGroupId,
  getControlsByFieldGroup,
  getMetadata: () => ui5ObjectHeaderMetadata,
  isA: name => ui5ObjectHeaderMetadata.isA(name),
  getModel: (modelName?: string) => modelContext.getModel(normalizeModelName(modelName)),
  setModel,
  hasModel: (modelName?: string) => modelContext.hasModel(normalizeModelName(modelName)),
  getOwnModels: () => modelContext.getOwnModels(),
  getBindingContext,
  setBindingContext,
  getBindingContextPath: (modelName?: string) => getBindingContext(modelName)?.getPath(),
  getOwnBindingContexts: () => modelContext.getOwnBindingContexts?.() ?? new Map(),
  bindProperty,
  unbindProperty,
  getBinding,
  isBound,
  data,
  prop,
  applySettings,
  getOriginInfo,
  attachBrowserEvent,
  detachBrowserEvent,
  addEventDelegate,
  removeEventDelegate,
  attachEvent,
  attachEventOnce,
  detachEvent,
  fireEvent,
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
  getTitle: () => current.title,
  setTitle: value => setProperty('title', value),
  getNumber: () => current.number,
  setNumber: value => setProperty('number', value),
  getNumberUnit: () => current.numberUnit,
  setNumberUnit: value => setProperty('numberUnit', value),
  getIntro: () => current.intro,
  setIntro: value => setProperty('intro', value),
  getTooltip: () => tooltipValue.value,
  setTooltip,
  getTooltip_AsString: () => getTooltipAsString(tooltipValue.value) ?? '',
  getTooltip_Text: () => getTooltipText(tooltipValue.value),
  destroyTooltip: () => setTooltip(null),
  getAriaDescribedBy: () => [...ariaDescribedBy.value],
  setAriaDescribedBy: value => setAssociations('ariaDescribedBy', value),
  addAriaDescribedBy: value => addAssociation('ariaDescribedBy', value),
  removeAriaDescribedBy: value => removeAssociation('ariaDescribedBy', value),
  removeAllAriaDescribedBy: () => setAssociations('ariaDescribedBy', []),
  getAriaLabelledBy: () => [...ariaLabelledBy.value],
  setAriaLabelledBy: value => setAssociations('ariaLabelledBy', value),
  addAriaLabelledBy: value => addAssociation('ariaLabelledBy', value),
  removeAriaLabelledBy: value => removeAssociation('ariaLabelledBy', value),
  removeAllAriaLabelledBy: () => setAssociations('ariaLabelledBy', []),
  getProperty,
  setProperty,
  getAggregation,
  setAggregation,
  destroyAggregation,
  checkFieldGroupIds,
  triggerValidateFieldGroup,
  isBusy: () => propertyValues.busy,
  getCustomData,
  addCustomData,
  insertCustomData,
  indexOfCustomData,
  removeCustomData,
  removeAllCustomData,
  destroyCustomData,
  getLayoutData,
  setLayoutData,
  destroyLayoutData,
  getFieldHelpDisplay,
  setFieldHelpDisplay,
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
  getFirstStatus: () => current.statuses[0] ?? null,
  setFirstStatus: value => setAggregation('firstStatus', value),
  destroyFirstStatus: () => destroyAggregation('firstStatus'),
  getSecondStatus: () => current.statuses[1] ?? null,
  setSecondStatus: value => setAggregation('secondStatus', value),
  destroySecondStatus: () => destroyAggregation('secondStatus'),
  getHeaderContainer: () => getAggregation('headerContainer') as Component | null,
  setHeaderContainer: value => setAggregation('headerContainer', value),
  destroyHeaderContainer: () => destroyAggregation('headerContainer'),
  getAttributes,
  addAttribute,
  insertAttribute,
  indexOfAttribute,
  removeAttribute,
  removeAllAttributes,
  destroyAttributes: () => {
    removeAllAttributes()
    return api
  },
  getStatuses,
  addStatus,
  insertStatus,
  indexOfStatus,
  removeStatus,
  removeAllStatuses,
  destroyStatuses: () => {
    removeAllStatuses()
    return api
  },
  getAdditionalNumbers,
  addAdditionalNumber,
  insertAdditionalNumber,
  indexOfAdditionalNumber,
  removeAdditionalNumber,
  removeAllAdditionalNumbers,
  destroyAdditionalNumbers: () => {
    removeAllAdditionalNumbers()
    return api
  },
  getMarkers,
  addMarker,
  insertMarker,
  indexOfMarker,
  removeMarker,
  removeAllMarkers,
  destroyMarkers: () => {
    removeAllMarkers()
    return api
  },
  ...styleClassApi,
}
api = Object.assign(baseApi, propertyApi, eventApi) as Ui5ObjectHeaderPublicApi
setCustomDataValue(props.customData)
setLayoutDataValue(layoutData.value)
setDependentsValue(dependents.value)
setDragDropConfigValue(dragDropConfigs.value)
withUi5ControlBase(api, ui5ObjectHeaderMetadata, { instance: getCurrentInstance() })
defineExpose(api)
const computedBackground = computed(() => current.backgroundDesign || (current.condensed ? 'Solid' : propertyValues.responsive ? 'Translucent' : 'Transparent'))
const titleTag = computed(() => propertyValues.titleLevel === 'Auto' ? 'h1' : propertyValues.titleLevel.toLowerCase())
const visibleStatuses = computed(() => current.statuses.filter(status => status.visible !== false))
const visibleAttributes = computed(() => current.attributes.filter(attribute => attribute.visible !== false))
const visibleMarkers = computed<Ui5ObjectHeaderMarker[]>(() => current.markers.filter(marker => marker.visible !== false))
const classicMarkers = computed(() => {
  const markers = [...visibleMarkers.value]
  if (propertyValues.showMarkers && propertyValues.markFavorite && !markers.some(marker => marker.type === 'Favorite'))
    markers.push({ type: 'Favorite', text: 'Favorite' })
  if (propertyValues.showMarkers && propertyValues.markFlagged && !markers.some(marker => marker.type === 'Flagged'))
    markers.push({ type: 'Flagged', text: 'Flagged' })
  return markers
})
// Attributes with an href navigate like an active ObjectAttribute link; others fire attributePress.
function onAttributePress(attribute: Ui5ObjectHeaderAttribute) {
  if (attribute.href && typeof window !== 'undefined')
    window.open(attribute.href, attribute.target || '_self')
  emit('attributePress', attribute)
}
const classicStateRows = computed(() => Array.from({
  length: Math.max(visibleAttributes.value.length, visibleStatuses.value.length + (classicMarkers.value.length ? 1 : 0), slots.attributeContent || slots.statusContent ? 1 : 0),
}, (_, index) => ({
  attribute: visibleAttributes.value[index],
  markers: index === 0 ? classicMarkers.value : [],
  status: visibleStatuses.value[index - (classicMarkers.value.length ? 1 : 0)],
})))
const responsiveStateLayout = computed(() => {
  const items = [
    ...visibleAttributes.value.map((item, index) => ({ type: 'attribute' as const, item, key: `attribute-${index}` })),
    ...visibleStatuses.value.map((item, index) => ({ type: 'status' as const, item, key: `status-${index}` })),
  ]
  const width = responsiveViewportWidth.value || responsiveWidth.value
  const isPhone = width <= 599
  const isTablet = width > 599 && width <= 1023
  const isDesktop = width > 1023
  const isPortrait = typeof window !== 'undefined' && window.innerHeight >= window.innerWidth
  let columnCount = 1

  if (isDesktop && !propertyValues.fullScreenOptimized)
    columnCount = items.length <= 4 ? 2 : 3
  else if (isDesktop && propertyValues.fullScreenOptimized)
    columnCount = items.length <= 3 ? 1 : 4
  else if (isTablet && (!propertyValues.fullScreenOptimized || isPortrait))
    columnCount = 2
  else if (isTablet && propertyValues.fullScreenOptimized)
    columnCount = items.length <= 2 ? 2 : 3
  if (isPhone)
    columnCount = 1

  const classByColumnCount = { 1: 'sapMOHROneCols', 2: 'sapMOHRTwoCols', 3: 'sapMOHRThreeCols', 4: 'sapMOHRFourCols' } as const
  const rowsPerColumn = Math.floor(items.length / columnCount)
  const extraRows = items.length % columnCount
  let offset = 0
  const columns = Array.from({ length: Math.min(columnCount, items.length) }, (_, index) => {
    const columnSize = rowsPerColumn + (index < extraRows ? 1 : 0)
    const columnItems = items.slice(offset, offset + columnSize)
    offset += columnSize
    return columnItems
  })

  return {
    columns,
    columnClass: classByColumnCount[columnCount as keyof typeof classByColumnCount],
    sideBySide: isDesktop && propertyValues.fullScreenOptimized && items.length > 0 && items.length <= 3,
  }
})
// ObjectHeader#onAfterRendering: the responsive number is end-aligned, begin-aligned only on a desktop in the Desktop media range
// with fullScreenOptimized and one to three visible attributes/statuses.
const responsiveNumberTextAlign = computed(() => {
  const width = responsiveViewportWidth.value || responsiveWidth.value
  const count = visibleAttributes.value.length + visibleStatuses.value.length
  const desktopDevice = typeof document === 'undefined' || document.documentElement.classList.contains('sap-desktop')
  return desktopDevice && width >= 1024 && propertyValues.fullScreenOptimized && count >= 1 && count <= 3 ? 'Begin' : 'End'
})
// ObjectHeaderRenderer#_renderResponsiveTitleAndArrow: cut to 50/80 chars; with markers the last word stays next to them.
const responsiveTitleParts = computed(() => {
  const title = current.title ?? ''
  const cut = title.length > titleCutLength.value
  const text = cut ? title.slice(0, titleCutLength.value).trim() : title
  const ellipsis = cut ? '...' : ''
  if (!classicMarkers.value.length)
    return { start: text + ellipsis, end: '' }
  const space = text.lastIndexOf(' ')
  const end = text.slice(space + 1)
  return end.length === 1 ? { start: '', end: text + ellipsis } : { start: text.slice(0, space + 1), end: end + ellipsis }
})
const titleTextDir = computed(() => propertyValues.titleTextDirection === 'Inherit' ? undefined : propertyValues.titleTextDirection.toLowerCase())
const markersOpposite = computed(() => {
  const pageRtl = typeof document !== 'undefined' && document.documentElement.dir === 'rtl'
  return (propertyValues.titleTextDirection === 'LTR' && pageRtl) || (propertyValues.titleTextDirection === 'RTL' && !pageRtl)
})
const titleLinkRel = computed(() => propertyValues.titleHref && propertyValues.titleTarget && propertyValues.titleTarget !== '_self' ? 'noopener noreferrer' : undefined)
// ObjectHeader#init: the title arrow is a pressable sap.ui.core.Icon (-titleArrow) whose tooltip is OH_SELECT_ARROW_TOOLTIP until setTitleSelectorTooltip.
const titleArrowTooltip = computed(() => propertyValues.titleSelectorTooltip && propertyValues.titleSelectorTooltip !== 'Options' ? propertyValues.titleSelectorTooltip : getUi5ObjectHeaderMessage('OH_SELECT_ARROW_TOOLTIP'))
const titleArrowAttrs = computed(() => ({
  'id': `${id.value}-titleArrow`,
  'role': 'button',
  'aria-label': titleArrowTooltip.value,
  'data-sap-ui-icon-content': sapIconRegistry['arrow-down'].content,
  'class': 'sapUiIcon sapUiIconMirrorInRTL sapUiIconPointer',
  'tabindex': 0,
  'style': { fontFamily: '\'SAP-icons\'', fontSize: current.condensed ? '1rem' : '1.375rem' },
}))
function onTitleArrowKey(event: KeyboardEvent) {
  if (!(event.type === 'keydown' ? event.key === 'Enter' : event.key === ' '))
    return
  event.preventDefault()
  fire('titleSelectorPress', event.currentTarget as HTMLElement)
}
function onTitleClick(event: MouseEvent) {
  if (!propertyValues.titleActive || propertyValues.titleHref)
    return
  event.preventDefault()
  fire('titlePress', event.currentTarget as HTMLElement)
}
function onIntroPress() {
  if (!propertyValues.introHref)
    fire('introPress', root.value?.querySelector<HTMLElement>(`[id="${id.value}-intro"]`) ?? undefined)
}
const objectHeaderIconInfo = computed(() => {
  const icon = propertyValues.icon
  return icon?.startsWith('sap-icon://') ? sapIconRegistry[icon.slice('sap-icon://'.length)] : undefined
})
const objectHeaderIconAlt = computed(() => propertyValues.iconAlt ?? iconMessages.value.iconAlt)
const objectHeaderIconDecorative = computed(() => !propertyValues.iconActive && propertyValues.iconAlt !== null && propertyValues.iconAlt.trim() === '')
const accessibleLabelledBy = computed(() => {
  const ids = ariaLabelledBy.value.map(associationId)
  if (current.title)
    ids.unshift(`${id.value}-${propertyValues.responsive ? 'txt' : 'titleText-inner'}`)
  return ids.join(' ')
})
const accessibleDescribedBy = computed(() => ariaDescribedBy.value.map(associationId).join(' '))
function activate(event: MouseEvent | KeyboardEvent, type: Ui5ObjectHeaderEvent['type']) {
  if (event instanceof KeyboardEvent && event.key !== 'Enter')
    return
  if (event instanceof KeyboardEvent)
    event.preventDefault()
  fire(type, event.currentTarget as HTMLElement)
}
function activateSpace(event: KeyboardEvent, type: Ui5ObjectHeaderEvent['type']) {
  if (event.key !== ' ')
    return
  event.preventDefault()
  fire(type, event.currentTarget as HTMLElement)
}
// ObjectHeader#onsapenter / onkeyup(Space) -> _handleSpaceOrEnter: without href fire titlePress; with href Space dispatches a non-bubbling click.
function onTitleKeydown(event: KeyboardEvent) {
  if (event.key !== 'Enter' || !propertyValues.titleActive || propertyValues.titleHref)
    return
  event.preventDefault()
  fire('titlePress', event.currentTarget as HTMLElement)
}
function onTitleKeyup(event: KeyboardEvent) {
  if (event.key !== ' ' || !propertyValues.titleActive)
    return
  event.preventDefault()
  if (!propertyValues.titleHref)
    fire('titlePress', event.currentTarget as HTMLElement)
  else
    event.currentTarget?.dispatchEvent(new MouseEvent('click', { bubbles: false, cancelable: true }))
}
</script>

<template>
  <div v-if="propertyValues.visible" :id="id" ref="root" :class="[propertyValues.responsive ? 'sapMOHROuter' : null, styleClasses]" v-bind="{ ...$attrs, ...customDataDomAttributes }" role="region" :aria-labelledby="accessibleLabelledBy || undefined" :aria-describedby="accessibleDescribedBy || undefined" :aria-busy="busyIndicatorVisible || undefined" :data-ui5-field-group-ids="propertyValues.fieldGroupIds.length ? propertyValues.fieldGroupIds.join(',') : undefined" @selectstart="!textSelectionAllowed && ($event.preventDefault(), $event.stopPropagation())">
    <div :class="[propertyValues.responsive ? 'sapMOHR' : 'sapMOH', propertyValues.responsive ? `sapMOHRBg${computedBackground}` : `sapMOHBg${computedBackground}`, { sapContrastPlus: computedBackground !== 'Transparent', sapMOHC: !propertyValues.responsive && current.condensed, sapMOHRNoBorder: propertyValues.responsive && (headerContainerSet ? headerContainerValue : $slots.headerContainer), sapUiLocalBusy: busyIndicatorVisible }]" :title="getTooltipAsString(tooltipValue) || undefined">
      <OptionalWrapper :wrap="propertyValues.responsive" class="sapMOHRMaxWidth" :class="{ sapMOHRStatesOneOrThree: responsiveStateLayout.sideBySide }">
        <!-- ObjectHeaderRenderer#_renderIntro (full, non-responsive) -->
        <div v-if="!propertyValues.responsive && !current.condensed && current.intro" class="sapMOHIntro" :class="{ sapMOHIntroActive: propertyValues.introActive }">
          <Ui5Link v-if="propertyValues.introActive" :id="`${id}-intro`" :text="current.intro" :href="propertyValues.introHref" :target="propertyValues.introTarget" :text-direction="propertyValues.introTextDirection" @press="onIntroPress" />
          <Ui5Text v-else :id="`${id}-intro`" :text="current.intro" :max-lines="3" :text-direction="propertyValues.introTextDirection" />
        </div>
        <OptionalWrapper :id="propertyValues.responsive ? `${id}-titlenumdiv` : undefined" :wrap="propertyValues.responsive || !current.condensed" :class="propertyValues.responsive ? 'sapMOHRTitleNumberDiv' : 'sapMOHTopRow'">
          <div :id="`${id}-titlediv`" :class="[propertyValues.responsive ? 'sapMOHRTitleDiv' : 'sapMOHTitleDiv', { sapMOHRTitleDivFull: propertyValues.responsive && !current.number, sapMOHTitleDivFull: !propertyValues.responsive && !current.number && !current.additionalNumbers.length, sapMOHRTitleIcon: propertyValues.responsive && propertyValues.icon && titleCutLength !== 50, sapMOHTitleIcon: !propertyValues.responsive && !current.condensed && propertyValues.icon }]">
            <div v-if="propertyValues.icon && !propertyValues.responsive && !current.condensed" :id="`${id}-titleIcon`" class="sapMOHIcon" :class="[`sapMOHIcon${propertyValues.imageShape}`, { sapMPointer: propertyValues.iconActive }]" :title="propertyValues.iconTooltip || undefined">
              <Ui5Image v-if="!propertyValues.icon.startsWith('sap-icon://') && propertyValues.iconActive" :id="`${id}-img`" :src="propertyValues.icon" :alt="objectHeaderIconAlt" :decorative="objectHeaderIconDecorative" :density-aware="propertyValues.iconDensityAware" :tooltip="propertyValues.iconTooltip" @press="fireIconImagePress" />
              <Ui5Image v-else-if="!propertyValues.icon.startsWith('sap-icon://')" :id="`${id}-img`" :src="propertyValues.icon" :alt="objectHeaderIconAlt" :decorative="objectHeaderIconDecorative" :density-aware="propertyValues.iconDensityAware" :tooltip="propertyValues.iconTooltip" />
              <span v-else-if="objectHeaderIconInfo" class="sapUiIcon" :class="{ sapUiIconPointer: propertyValues.iconActive }" :style="{ fontSize: '2.5rem' }" :data-sap-ui-icon-content="objectHeaderIconInfo.content" :role="propertyValues.iconActive ? 'button' : (objectHeaderIconDecorative ? 'presentation' : 'img')" :aria-hidden="objectHeaderIconDecorative ? 'true' : undefined" :aria-label="objectHeaderIconDecorative ? undefined : objectHeaderIconAlt" :tabindex="propertyValues.iconActive ? 0 : undefined" :title="propertyValues.iconTooltip || undefined" @click="propertyValues.iconActive && activate($event, 'iconPress')" @keydown="propertyValues.iconActive && activate($event, 'iconPress')" @keyup="propertyValues.iconActive && activateSpace($event, 'iconPress')" />
            </div>
            <!-- ObjectHeaderRenderer#_renderTitle -->
            <template v-if="!propertyValues.responsive">
              <div v-if="propertyValues.showTitleSelector" class="sapMOHTitleAndArrow">
                <component :is="propertyValues.titleActive ? 'a' : 'div'" v-if="current.title" :id="`${id}-title`" ref="titleFocus" class="sapMOHTitle sapMOHTitleFollowArrow" :href="propertyValues.titleActive ? propertyValues.titleHref || undefined : undefined" :target="propertyValues.titleActive && propertyValues.titleHref ? propertyValues.titleTarget || undefined : undefined" :rel="propertyValues.titleActive ? titleLinkRel : undefined" :role="propertyValues.titleActive ? 'link' : undefined" :tabindex="propertyValues.titleActive ? 0 : undefined" :class="{ sapMOHTitleActive: propertyValues.titleActive }" @click="onTitleClick" @keydown="onTitleKeydown" @keyup="onTitleKeyup">
                  <component :is="titleTag">
                    <Ui5Text :id="`${id}-titleText`" :text="current.title" :max-lines="3" :text-direction="propertyValues.titleTextDirection" />
                  </component>
                </component>
                <span class="sapMOHTitleArrow"><span v-bind="titleArrowAttrs" @click="fire('titleSelectorPress', $event.currentTarget as HTMLElement)" @keydown="onTitleArrowKey" @keyup="onTitleArrowKey"><span class="sapUiIconTitle" :title="titleArrowTooltip" aria-hidden="true" /></span></span>
              </div>
              <component :is="propertyValues.titleActive ? 'a' : 'div'" v-else-if="current.title" :id="`${id}-title`" ref="titleFocus" class="sapMOHTitle" :href="propertyValues.titleActive ? propertyValues.titleHref || undefined : undefined" :target="propertyValues.titleActive && propertyValues.titleHref ? propertyValues.titleTarget || undefined : undefined" :rel="propertyValues.titleActive ? titleLinkRel : undefined" :role="propertyValues.titleActive ? 'link' : undefined" :tabindex="propertyValues.titleActive ? 0 : undefined" :class="{ sapMOHTitleActive: propertyValues.titleActive }" @click="onTitleClick" @keydown="onTitleKeydown" @keyup="onTitleKeyup">
                <component :is="titleTag">
                  <Ui5Text :id="`${id}-titleText`" :text="current.title" :max-lines="3" :text-direction="propertyValues.titleTextDirection" />
                </component>
              </component>
            </template>
            <!-- ObjectHeaderRenderer#_renderResponsiveTitle / _renderResponsiveTitleAndArrow -->
            <div v-else :id="`${id}-title`" class="sapMOHRTitle" :class="{ sapMOHRTitleActive: current.title && propertyValues.titleActive, sapMOHRTitleFollowArrow: propertyValues.showTitleSelector }">
              <div :id="`${id}-title-arrow`" style="display: inline-block">
                <component :is="titleTag">
                  <span class="sapMOHRTitleTextContainer" :dir="titleTextDir">
                    <component :is="current.title && propertyValues.titleActive ? 'a' : 'span'" :id="`${id}-txt`" ref="titleFocus" class="sapMOHRTitleText" :href="current.title && propertyValues.titleActive ? propertyValues.titleHref || undefined : undefined" :target="current.title && propertyValues.titleActive && propertyValues.titleHref ? propertyValues.titleTarget || undefined : undefined" :rel="current.title && propertyValues.titleActive ? titleLinkRel : undefined" :tabindex="current.title && propertyValues.titleActive ? 0 : undefined" :role="current.title && propertyValues.titleActive ? 'link' : undefined" @click="onTitleClick" @keydown="onTitleKeydown" @keyup="onTitleKeyup">
                      <span :id="`${id}-titletxtwrap`" class="sapMOHRTitleTextWrappable">{{ responsiveTitleParts.start }}</span>{{ responsiveTitleParts.end }}
                    </component>
                    <!-- ObjectHeaderRenderer#_renderResponsiveMarkers -->
                    <span v-if="classicMarkers.length" :id="`${id}-markers`" class="sapMObjStatusMarker" :class="{ sapMObjStatusMarkerOpposite: markersOpposite }">
                      <Ui5ObjectMarker v-for="(marker, index) in classicMarkers" :key="index" :type="marker.type as never" :additional-info="marker.text && marker.text !== marker.type ? marker.text : ''" />
                    </span>
                  </span>
                  <span v-if="propertyValues.showTitleSelector" class="sapMOHRTitleArrow"><span v-bind="titleArrowAttrs" @click="fire('titleSelectorPress', $event.currentTarget as HTMLElement)" @keydown="onTitleArrowKey" @keyup="onTitleArrowKey"><span class="sapUiIconTitle" :title="titleArrowTooltip" aria-hidden="true" /></span></span>
                </component>
              </div>
              <div v-if="current.intro" class="sapMOHRIntro" :class="{ sapMOHRIntroActive: propertyValues.introActive }">
                <Ui5Link v-if="propertyValues.introActive" :id="`${id}-intro`" :text="current.intro" :href="propertyValues.introHref" :target="propertyValues.introTarget" :text-direction="propertyValues.introTextDirection" @press="onIntroPress" />
                <Ui5Text v-else :id="`${id}-intro`" :text="current.intro" :max-lines="3" :text-direction="propertyValues.introTextDirection" />
              </div>
            </div>
          </div>
          <div v-if="propertyValues.icon && propertyValues.responsive" :id="`${id}-titleIcon`" class="sapMOHRIcon" :class="[`sapMOHRIcon${propertyValues.imageShape}`, { sapMPointer: propertyValues.iconActive, sapMOHRHideIcon: titleCutLength === 50 }]" :title="propertyValues.iconTooltip || undefined">
            <Ui5Image v-if="!propertyValues.icon.startsWith('sap-icon://') && propertyValues.iconActive" :id="`${id}-img`" :src="propertyValues.icon" :alt="objectHeaderIconAlt" :decorative="objectHeaderIconDecorative" :density-aware="propertyValues.iconDensityAware" :tooltip="propertyValues.iconTooltip" @press="fireIconImagePress" />
            <Ui5Image v-else-if="!propertyValues.icon.startsWith('sap-icon://')" :id="`${id}-img`" :src="propertyValues.icon" :alt="objectHeaderIconAlt" :decorative="objectHeaderIconDecorative" :density-aware="propertyValues.iconDensityAware" :tooltip="propertyValues.iconTooltip" />
            <span v-else-if="objectHeaderIconInfo" class="sapUiIcon" :class="{ sapUiIconPointer: propertyValues.iconActive }" :style="{ fontSize: '2.5rem' }" :data-sap-ui-icon-content="objectHeaderIconInfo.content" :role="propertyValues.iconActive ? 'button' : (objectHeaderIconDecorative ? 'presentation' : 'img')" :aria-hidden="objectHeaderIconDecorative ? 'true' : undefined" :aria-label="objectHeaderIconDecorative ? undefined : objectHeaderIconAlt" :tabindex="propertyValues.iconActive ? 0 : undefined" :title="propertyValues.iconTooltip || undefined" @click="propertyValues.iconActive && activate($event, 'iconPress')" @keydown="propertyValues.iconActive && activate($event, 'iconPress')" @keyup="propertyValues.iconActive && activateSpace($event, 'iconPress')" />
          </div>
          <!-- ObjectHeaderRenderer#_renderResponsiveNumber: the internal ObjectNumber (id -number, not emphasized). -->
          <Ui5ObjectNumber v-if="current.number && propertyValues.responsive" :id="`${id}-number`" :text-align="responsiveNumberTextAlign" :number="current.number" :unit="current.numberUnit || null" :state="propertyValues.numberState" :emphasized="false" :text-direction="propertyValues.numberTextDirection" />
          <!-- ObjectHeaderRenderer#_renderNumber / _renderAdditionalNumbers -->
          <div v-if="!propertyValues.responsive && (current.number || current.additionalNumbers.length)" :id="`${id}-numberdiv`" class="sapMOHNumberDiv">
            <Ui5ObjectNumber v-if="current.number" :id="`${id}-number`" :number="current.number" :unit="current.numberUnit || null" :state="propertyValues.numberState" :emphasized="false" :text-direction="propertyValues.numberTextDirection" />
          </div>
          <template v-if="!propertyValues.responsive && !current.condensed && current.additionalNumbers.length">
            <div v-if="current.additionalNumbers.length === 1" class="additionalOHNumberSeparatorDiv" />
            <div v-for="(number, index) in current.additionalNumbers" :id="`${id}-additionalNumber${index}`" :key="index" class="sapMOHNumberDiv additionalOHNumberDiv" :class="{ sapMOHOnlyANumber: current.additionalNumbers.length === 1 }">
              <Ui5ObjectNumber v-if="number.visible !== false" :number="number.number" :unit="number.unit || null" :state="number.state || 'None'" :emphasized="number.emphasized ?? true" :text-direction="propertyValues.numberTextDirection" />
            </div>
          </template>
          <!-- ObjectHeaderRenderer#_renderFullOH: the top row ends with a sapMOHDivider that clears the floated title and number. -->
          <div v-if="!propertyValues.responsive && !current.condensed" class="sapMOHDivider" />
        </OptionalWrapper>
        <!-- ObjectHeaderRenderer#_renderCondensedOH: only the first attribute follows the number; no statuses. -->
        <div v-if="!propertyValues.responsive && current.condensed && visibleAttributes[0]" class="sapMOHAttr">
          <Ui5ObjectAttribute :text="visibleAttributes[0].text" :active="Boolean(visibleAttributes[0].active || visibleAttributes[0].href)" @press="onAttributePress(visibleAttributes[0])" />
        </div>
        <div v-if="propertyValues.responsive && responsiveStateLayout.columns.length" :id="`${id}-states`" class="sapMOHRStates">
          <div v-for="(column, columnIndex) in responsiveStateLayout.columns" :key="columnIndex" :class="[responsiveStateLayout.columnClass, `sapMOHRStatesCont${columnIndex + 1}`]">
            <template v-for="stateItem in column" :key="stateItem.key">
              <div v-if="stateItem.type === 'attribute'" class="sapMOHRAttr">
                <Ui5ObjectAttribute :text="stateItem.item.text" :active="Boolean(stateItem.item.active || stateItem.item.href)" @press="onAttributePress(stateItem.item)" />
              </div>
              <div v-else class="sapMOHRStatus">
                <Ui5ObjectStatus :text="stateItem.item.text" :state="stateItem.item.state || 'None'" :icon="stateItem.item.icon || null" :tooltip="stateItem.item.tooltip || undefined" />
              </div>
            </template>
          </div>
        </div>
      </OptionalWrapper>
      <div v-if="!propertyValues.responsive && !current.condensed && classicStateRows.length" class="sapMOHBottomRow">
        <div v-for="(row, index) in classicStateRows" :key="index" class="sapMOHAttrRow">
          <slot v-if="index === 0 && $slots.attributeContent" name="attributeContent" :items="visibleAttributes">
            <div v-if="row.attribute" class="sapMOHAttr" :style="!row.markers.length && !row.status ? { width: '100%' } : undefined">
              <Ui5ObjectAttribute :text="row.attribute.text" :active="Boolean(row.attribute.active || row.attribute.href)" @press="onAttributePress(row.attribute)" />
            </div>
          </slot>
          <div v-else-if="row.attribute" class="sapMOHAttr" :style="!row.markers.length && !row.status ? { width: '100%' } : undefined">
            <Ui5ObjectAttribute :text="row.attribute.text" :active="Boolean(row.attribute.active || row.attribute.href)" @press="onAttributePress(row.attribute)" />
          </div>
          <div v-if="row.markers.length" class="sapMOHStatusFixedWidth sapMObjStatusMarker">
            <Ui5ObjectMarker v-for="(marker, markerIndex) in row.markers" :key="markerIndex" :type="marker.type as never" :additional-info="marker.text && marker.text !== marker.type ? marker.text : ''" />
          </div>
          <div v-else-if="index === 0 && $slots.statusContent" class="sapMOHStatus">
            <slot name="statusContent" :items="visibleStatuses" />
          </div>
          <div v-else-if="row.status" class="sapMOHStatus">
            <Ui5ObjectStatus :text="row.status.text" :state="row.status.state || 'None'" :icon="row.status.icon || null" :tooltip="row.status.tooltip || undefined" />
          </div>
        </div>
        <div class="sapMOHDivider" />
      </div>
      <div v-if="!propertyValues.responsive" class="sapMOHLastDivider" />
      <div v-if="$slots.default" class="sapMOHCustomContent">
        <slot />
      </div>
      <Ui5LocalBusyIndicator v-if="busyIndicatorVisible" :id="`${id}-busyIndicator`" class="sapUiBlockLayer" :size="propertyValues.busyIndicatorSize" :label="busyLabel" :value-text="busyValueText" />
      <div v-else-if="propertyValues.blocked" :id="`${id}-blockedLayer`" class="sapUiBlockLayer sapUiBlockLayerOnly" tabindex="0" />
    </div>
    <div v-if="propertyValues.responsive && ((headerContainerSet && headerContainerValue) || (!headerContainerSet && $slots.headerContainer))" class="sapMOHRTabs">
      <component :is="headerContainerValue" v-if="headerContainerSet && headerContainerValue" />
      <slot v-else name="headerContainer" />
    </div>
  </div>
</template>
