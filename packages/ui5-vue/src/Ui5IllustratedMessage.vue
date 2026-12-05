<script setup lang="ts">
import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { VNode, VNodeChild } from 'vue'
import type { Ui5CustomDataSettings } from './ui5CustomData'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5IllustratedMessageBusyIndicatorSize, Ui5IllustratedMessageEvent, Ui5IllustratedMessageEventDelegate, Ui5IllustratedMessageEventHandler, Ui5IllustratedMessageManagedEventName, Ui5IllustratedMessagePlaceAtContainer, Ui5IllustratedMessageProperty, Ui5IllustratedMessageProps, Ui5IllustratedMessagePublicApi, Ui5IllustratedMessageSize, Ui5IllustratedMessageTitleLevel } from './ui5IllustratedMessage'
import type { Ui5IllustrationAssociationValue, Ui5IllustrationBrowserEventHandler } from './ui5Illustration'
import type { Ui5BindingHandle, Ui5BindingInfo, Ui5BindingInput } from './ui5InputBase'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { useUi5ModelContext } from '@ui5-vue/core/ui5ModelContext'
import { cloneVNode, computed, defineComponent, Fragment, getCurrentInstance, h, isVNode, nextTick, onBeforeUnmount, onBeforeUpdate, onMounted, onUpdated, ref, shallowRef, toRaw, useId, useSlots, watch } from 'vue'
import { Ui5CustomData as Ui5CustomDataClass } from './ui5CustomData'
import { getTooltipAsString, getTooltipText } from './ui5ElementTooltip'
import Ui5FormattedText from './Ui5FormattedText.vue'
import { getUi5IllustratedMessageMessage } from './ui5IllustratedMessageMessages'
import { ui5IllustratedMessageMetadata } from './ui5IllustratedMessageMetadata'
import { associationId } from './ui5Illustration'
import Ui5Illustration from './Ui5Illustration.vue'
import Ui5LocalBusyIndicator from './Ui5LocalBusyIndicator.vue'
import { useUi5LocalBusyIndicatorTexts } from './ui5LocalBusyIndicatorMessages'
import { withUi5ManagedObjectFallbacks } from './ui5ManagedObjectFallbacks'
import Ui5Text from './Ui5Text.vue'
import Ui5Title from './Ui5Title.vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5IllustratedMessageProps>(), {
  id: undefined,
  visible: true,
  blocked: false,
  busy: false,
  busyIndicatorDelay: 1000,
  busyIndicatorSize: 'Medium',
  description: '',
  enableDefaultTitleAndDescription: true,
  enableFormattedText: false,
  enableVerticalResponsiveness: false,
  illustrationSize: 'Auto',
  illustrationType: 'sapIllus-NoSearchResults',
  src: '',
  title: '',
  ariaTitleLevel: 'Auto',
  decorative: false,
  fieldHelpDisplay: null,
  customData: () => [],
  dependents: () => [],
  dragDropConfig: () => [],
  assetPath: undefined,
})

const emit = defineEmits<{
  'update:visible': [value: boolean]
  'update:blocked': [value: boolean]
  'update:busy': [value: boolean]
  'update:busyIndicatorDelay': [value: number]
  'update:busyIndicatorSize': [value: Ui5IllustratedMessageBusyIndicatorSize]
  'update:fieldGroupIds': [value: string[]]
  'update:description': [value: string]
  'update:title': [value: string]
  'update:illustrationSize': [value: Ui5IllustratedMessageSize]
  'update:illustrationType': [value: string]
  'update:src': [value: string]
  'update:enableDefaultTitleAndDescription': [value: boolean]
  'update:enableFormattedText': [value: boolean]
  'update:enableVerticalResponsiveness': [value: boolean]
  'update:ariaTitleLevel': [value: Ui5IllustratedMessageTitleLevel]
  'update:decorative': [value: boolean]
  'update:additionalContent': [value: VNodeChild[]]
  'update:tooltip': [value: Ui5ElementTooltip]
  'update:fieldHelpDisplay': [value: Ui5IllustrationAssociationValue | null]
  'update:customData': [value: Ui5CustomDataClass[]]
  'update:layoutData': [value: unknown | null]
  'update:dependents': [value: unknown[]]
  'update:dragDropConfig': [value: unknown[]]
  'update:illustrationAriaLabelledBy': [value: string[]]
  'update:illustrationAriaDescribedBy': [value: string[]]
  'validateFieldGroup': [event: { fieldGroupIds: string[] }]
}>()

const { label: busyLabel, valueText: busyValueText } = useUi5LocalBusyIndicatorTexts()

const AdditionalContentOutlet = defineComponent({
  props: { items: { type: Array, required: true } },
  setup(outletProps) {
    return () => h(Fragment, null, outletProps.items as VNodeChild[])
  },
})
const generatedId = useId()
const instance = getCurrentInstance()
const controlId = computed(() => props.id || `ui5-illustrated-message-${generatedId}`)
const localeLanguage = useUi5LocaleLanguage()
const modelContext = useUi5ModelContext()
interface ManagedEventRegistration {
  handler: Ui5IllustratedMessageEventHandler
  data?: unknown
  listener?: unknown
  once: boolean
  originalHandler?: Ui5IllustratedMessageEventHandler
  originalListener?: unknown
}
interface ManagedEventDispatchState {
  source: Ui5IllustratedMessagePublicApi
  visited: Set<string>
  visitedProviderIds: Set<string>
  defaultPrevented: boolean
}
const managedEventHandlers = new Map<string, ManagedEventRegistration[]>()
interface ManagedEventDelegateRegistration {
  delegate: Ui5IllustratedMessageEventDelegate
  listener: unknown
  nativeListeners: Array<{ type: string, handler: EventListener }>
}
interface BrowserEventBinding {
  eventType: string
  eventNames: string[]
  handler: Ui5IllustrationBrowserEventHandler
  listener: unknown
  proxy: EventListener
}
interface ActiveObjectBinding {
  info: Ui5BindingInfo
  binding?: Ui5BindingHandle
  context?: Ui5ModelBindingContext
  onChange?: () => void
}
interface IllustratedMessageListBinding extends Ui5BindingHandle {
  getContexts?: (startIndex?: number, length?: number) => Ui5ModelBindingContext[]
  getCurrentContexts?: () => Ui5ModelBindingContext[]
  getLength?: () => number
  requestContexts?: (startIndex?: number, length?: number) => Promise<Ui5ModelBindingContext[]>
}
interface ActiveAggregationBinding {
  info: Ui5BindingInfo & { path: string }
  modelName: string
  nativeBinding?: IllustratedMessageListBinding
  items: VNodeChild[]
  requestVersion: number
  stopModelWatch?: () => void
  stopContextWatch?: () => void
  onChange: () => void
}
interface ActivePropertyBinding {
  info: Ui5BindingInfo
  modelName: string
  resolvedPath?: string
  nativeBinding?: Ui5BindingHandle
  applying: boolean
  sequence: number
  stopModelWatch?: () => void
  stopContextWatch?: () => void
  stopValueWatch?: () => void
  stopPropertyWatch?: () => void
  onChange: () => void
}
const managedEventDelegates: ManagedEventDelegateRegistration[] = []
let managedEventDelegateElement: HTMLElement | null = null
const browserEventBindings: BrowserEventBinding[] = []
let browserEventElement: HTMLElement | null = null
const objectBindings = new Map<string, ActiveObjectBinding>()
const aggregationBindings = new Map<string, ActiveAggregationBinding>()
const propertyBindings = new Map<string, ActivePropertyBinding>()
const managedParent = shallowRef<{ parent: unknown, aggregationName?: string } | null>(null)
const managedParentSet = ref(false)
const slots = useSlots()
const root = ref<HTMLElement | null>(null)
const destroyed = ref(false)
const visible = ref(props.visible)
const tooltip = shallowRef<Ui5ElementTooltip>(props.tooltip ?? null)
const fieldHelpDisplay = shallowRef<Ui5IllustrationAssociationValue | null>(props.fieldHelpDisplay ?? null)
const propertyOriginInfo = new Map<string, { source: string, locale: string }>()
const customDataItems = shallowRef((props.customData ?? []).map((value) => {
  const item = toRaw(value)
  return item instanceof Ui5CustomDataClass ? item : new Ui5CustomDataClass(item)
}))
const customDataRevision = ref(0)
const customDataUnsubscribes = new Map<Ui5CustomDataClass, () => void>()
const layoutData = shallowRef<unknown | null>(props.layoutData ? toRaw(props.layoutData) : null)
const dependents = shallowRef<unknown[]>([...(props.dependents ?? [])])
const dragDropConfig = shallowRef<unknown[]>([...(props.dragDropConfig ?? [])])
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
const busyIndicatorVisible = ref(false)
let busyIndicatorTimer: ReturnType<typeof setTimeout> | undefined
let blockLayerOriginalPosition: string | null = null
const values = ref({
  blocked: props.blocked,
  busy: props.busy,
  busyIndicatorDelay: props.busyIndicatorDelay,
  busyIndicatorSize: props.busyIndicatorSize,
  fieldGroupIds: [...(props.fieldGroupIds ?? [])],
  description: props.description,
  enableDefaultTitleAndDescription: props.enableDefaultTitleAndDescription,
  enableFormattedText: props.enableFormattedText,
  enableVerticalResponsiveness: props.enableVerticalResponsiveness,
  illustrationSize: props.illustrationSize,
  illustrationType: props.illustrationType,
  src: props.src,
  title: props.title,
  ariaTitleLevel: props.ariaTitleLevel,
  decorative: props.decorative,
})
const additionalContentOverride = shallowRef<VNodeChild[] | null>(props.additionalContent ? [...props.additionalContent] : null)
const illustrationLabelIds = ref((props.illustrationAriaLabelledBy ?? []).map(associationId))
const illustrationDescriptionIds = ref((props.illustrationAriaDescribedBy ?? []).map(associationId))
const media = ref<Exclude<Ui5IllustratedMessageSize, 'Auto'>>('Spot')
const illustrationMedia = ref<Exclude<Ui5IllustratedMessageSize, 'Auto'>>('Spot')
const classes = ref<string[]>([])
let observer: ResizeObserver | undefined

/** IllustratedMessage.MEDIA_SIZE: the deprecated sizes render as their media. */
const legacySizeMedia = { ExtraSmall: 'Dot', Small: 'Spot', Medium: 'Dialog', Large: 'Scene' } as const
function setMedia(size: Exclude<Ui5IllustratedMessageSize, 'Auto'>) {
  const value = size in legacySizeMedia ? legacySizeMedia[size as keyof typeof legacySizeMedia] : size as Exclude<Ui5IllustratedMessageSize, 'Auto' | keyof typeof legacySizeMedia>
  media.value = value
  illustrationMedia.value = value
}

function updateAutoSize(width: number, height: number) {
  const vertical = values.value.enableVerticalResponsiveness
  if (!width && !height)
    return
  if (width <= 159 || (vertical && height <= 87))
    setMedia('Base')
  else if (width <= 259 || (vertical && height <= 154))
    setMedia('Dot')
  else if (width <= 319 || (vertical && height <= 296))
    setMedia('Spot')
  else if (width <= 679 || (vertical && height <= 451))
    setMedia('Dialog')
  else setMedia('Scene')
}

function handleMissingIllustrationAsset() {
  const mediaSizes: Exclude<Ui5IllustratedMessageSize, 'Auto'>[] = ['Base', 'Dot', 'Spot', 'Dialog', 'Scene']
  const currentIndex = mediaSizes.indexOf(illustrationMedia.value)
  if (currentIndex >= 0 && currentIndex < mediaSizes.length - 1)
    illustrationMedia.value = mediaSizes[currentIndex + 1]!
}

function preventWidowWords() {
  const elements = root.value?.querySelectorAll<HTMLElement>('.sapMTitle > .sapUiSelectable, .sapMIllustratedMessageDescription')
  elements?.forEach((element) => {
    element.innerHTML = element.innerHTML.replace(/ ([^ &\u00a0]*)$/, '&nbsp;$1')
  })
}

function measureAutoSize(width: number, height: number) {
  const element = root.value
  if (!element)
    return
  const parent = element.parentElement
  if (!values.value.enableVerticalResponsiveness && parent && parent.scrollHeight > parent.clientHeight) {
    const style = getComputedStyle(parent)
    const borders = Number.parseFloat(style.borderLeftWidth) + Number.parseFloat(style.borderRightWidth)
    width += Math.max(0, parent.offsetWidth - parent.clientWidth - (Number.isFinite(borders) ? borders : 0))
  }
  updateAutoSize(width, height)
}

function measure() {
  if (values.value.illustrationSize === 'Auto' && root.value) {
    const rect = root.value.getBoundingClientRect()
    measureAutoSize(rect.width, rect.height)
  }
  else if (values.value.illustrationSize !== 'Auto') {
    setMedia(values.value.illustrationSize)
  }
}

function observeRoot() {
  observer?.disconnect()
  if (!root.value || typeof ResizeObserver === 'undefined')
    return
  observer = new ResizeObserver(() => {
    if (root.value && values.value.illustrationSize === 'Auto')
      measureAutoSize(root.value.offsetWidth, root.value.offsetHeight)
  })
  observer.observe(root.value)
}
let api!: Ui5IllustratedMessagePublicApi
let resourcesCleaned = false
function cleanupResources() {
  if (resourcesCleaned)
    return
  resourcesCleaned = true
  observer?.disconnect()
  if (busyIndicatorTimer) {
    clearTimeout(busyIndicatorTimer)
    busyIndicatorTimer = undefined
  }
  if (blockLayerOriginalPosition !== null && root.value) {
    root.value.style.position = blockLayerOriginalPosition
    blockLayerOriginalPosition = null
  }
  if (tooltip.value && typeof tooltip.value !== 'string')
    tooltip.value.destroy?.()
  tooltip.value = null
  for (const [item, unsubscribe] of customDataUnsubscribes) {
    unsubscribe()
    item.setParent(null)
    item.destroy()
  }
  customDataUnsubscribes.clear()
  customDataItems.value = []
  setManagedChildParent(layoutData.value, null, 'layoutData')
  ;(layoutData.value as { destroy?: () => unknown } | null)?.destroy?.()
  layoutData.value = null
  for (const child of dependents.value) {
    setManagedChildParent(child, null, 'dependents')
    ;(child as { destroy?: () => unknown }).destroy?.()
  }
  dependents.value = []
  for (const child of dragDropConfig.value) {
    setManagedChildParent(child, null, 'dragDropConfig')
    ;(child as { destroy?: () => unknown }).destroy?.()
  }
  dragDropConfig.value = []
  for (const aggregationName of [...aggregationBindings.keys()])
    unbindAggregation(aggregationName)
  for (const modelName of [...objectBindings.keys()])
    unbindObject(modelName, true)
  for (const [name] of modelContext.getOwnModels())
    modelContext.setModel(null, name)
  for (const [name] of modelContext.getOwnBindingContexts?.() ?? [])
    modelContext.setBindingContext(undefined, name)
  managedEventHandlers.clear()
  for (const propertyName of [...propertyBindings.keys()])
    unbindProperty(propertyName, true)
  rebindBrowserEvents(null)
  browserEventBindings.length = 0
  for (const registration of managedEventDelegates)
    detachManagedEventDelegate(registration)
  managedEventDelegates.length = 0
  managedEventDelegateElement = null
  managedParent.value = null
  managedParentSet.value = true
}
function destroy(suppressInvalidate = false): void {
  if (destroyed.value)
    return
  destroyed.value = true
  cleanupResources()
  const element = root.value
  if (element) {
    if (suppressInvalidate || !visible.value || !getParent()) {
      if (typeof document !== 'undefined')
        document.createDocumentFragment().appendChild(element)
    }
    else {
      element.id = `sap-ui-destroyed-${controlId.value}`
      for (const child of element.querySelectorAll<HTMLElement>('[id]')) {
        if (child.id === controlId.value || child.id.startsWith(`${controlId.value}-`))
          child.id = `sap-ui-destroyed-${child.id}`
      }
    }
  }
  root.value = null
}
onMounted(() => {
  rebindManagedEventDelegates(root.value)
  rebindBrowserEvents(root.value)
  notifyManagedEventDelegates('onAfterRendering')
  measure()
  observeRoot()
  syncBlockLayerPosition()
  preventWidowWords()
  syncCustomData(props.customData ?? [])
  syncInitialManagedChildren()
})
onBeforeUpdate(() => notifyManagedEventDelegates('onBeforeRendering'))
onUpdated(() => {
  rebindManagedEventDelegates(root.value)
  rebindBrowserEvents(root.value)
  notifyManagedEventDelegates('onAfterRendering')
  preventWidowWords()
})
onBeforeUnmount(() => {
  destroyed.value = true
  cleanupResources()
})
watch(() => props.description, value => values.value.description = value)
watch(() => props.enableDefaultTitleAndDescription, value => values.value.enableDefaultTitleAndDescription = value)
watch(() => props.enableFormattedText, value => values.value.enableFormattedText = value)
watch(() => props.enableVerticalResponsiveness, value => values.value.enableVerticalResponsiveness = value)
watch(() => props.illustrationSize, value => values.value.illustrationSize = value)
watch(() => props.illustrationType, value => values.value.illustrationType = value)
watch(() => props.src, value => values.value.src = value)
watch(() => props.title, value => values.value.title = value)
watch(() => props.ariaTitleLevel, value => values.value.ariaTitleLevel = value)
watch(() => props.decorative, value => values.value.decorative = value)
watch(() => props.additionalContent, value => additionalContentOverride.value = value ? [...value] : null)
watch(() => props.fieldGroupIds, value => values.value.fieldGroupIds = [...(value ?? [])])
watch(() => props.illustrationAriaLabelledBy, value => illustrationLabelIds.value = (value ?? []).map(associationId))
watch(() => props.illustrationAriaDescribedBy, value => illustrationDescriptionIds.value = (value ?? []).map(associationId))
watch(() => [values.value.illustrationSize, values.value.enableVerticalResponsiveness], measure)
watch(() => props.visible, value => visible.value = value ?? true)
watch(() => props.tooltip, value => tooltip.value = value ?? null)
watch(() => props.fieldHelpDisplay, value => fieldHelpDisplay.value = value ?? null)
watch(() => props.customData, value => syncCustomData(value ?? []))
watch(() => props.layoutData, value => setLayoutData(value ?? null))
watch(() => props.dependents, value => setDependentsValue(value ?? []))
watch(() => props.dragDropConfig, value => setDragDropConfig(value ?? []))
watch(() => props.blocked, value => values.value.blocked = value ?? false)
watch(() => props.busy, value => values.value.busy = value ?? false)
watch(() => props.busyIndicatorDelay, value => values.value.busyIndicatorDelay = value ?? 1000)
watch(() => props.busyIndicatorSize, value => values.value.busyIndicatorSize = value ?? 'Medium')
watch(() => [values.value.busy, values.value.busyIndicatorDelay] as const, ([busy, delay]) => {
  if (destroyed.value)
    return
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
watch([() => values.value.blocked, busyIndicatorVisible], syncBlockLayerPosition, { flush: 'post' })
watch(visible, async (value) => {
  if (destroyed.value)
    return
  if (!value) {
    observer?.disconnect()
    return
  }
  await nextTick()
  measure()
  observeRoot()
})

const illustration = computed(() => {
  let set = 'sapIllus'
  let type = 'NoSearchResults'
  if (values.value.src.startsWith('sap-illustration://')) {
    const path = values.value.src.slice('sap-illustration://'.length)
    const parts = path.split('/').filter(Boolean)
    if (parts.length > 1)
      [set, type] = parts
    else type = parts[0] || type
  }
  else if (values.value.illustrationType.includes('-')) {
    [set, type] = values.value.illustrationType.split('-', 2)
  }
  return { set, type }
})
const illustratedMessageFallbackTypes: Record<string, string> = {
  ReloadScreen: 'UnableToLoad',
  Connection: 'UnableToLoad',
  ErrorScreen: 'UnableToUpload',
  EmptyCalendar: 'NoActivities',
  SearchEarth: 'BeforeSearch',
  SearchFolder: 'NoSearchResults',
  EmptyList: 'NoEntries',
  Tent: 'NoData',
  SleepingBell: 'NoNotifications',
  SimpleBalloon: 'BalloonSky',
  SimpleBell: 'NoNotifications',
  SimpleCalendar: 'NoActivities',
  SimpleCheckMark: 'SuccessScreen',
  SimpleConnection: 'UnableToLoad',
  SimpleEmptyDoc: 'NoData',
  SimpleEmptyList: 'NoEntries',
  SimpleError: 'UnableToUpload',
  SimpleMagnifier: 'BeforeSearch',
  SimpleMail: 'NoMail',
  SimpleNoSavedItems: 'NoSavedItems',
  SimpleNotFoundMagnifier: 'NoSearchResults',
  SimpleReload: 'UnableToLoad',
  SimpleTask: 'NoTasks',
  NoChartData: 'NoDimensionsSet',
  AddingColumns: 'AddColumn',
  SortingColumns: 'SortColumn',
  FilteringColumns: 'FilterTable',
  ResizingColumns: 'ResizeColumn',
  GroupingColumns: 'GroupTable',
  AddPeopleToCalendar: 'AddPeople',
  DragFilesToUpload: 'UploadCollection',
  KeyTask: 'SuccessScreen',
  ReceiveAppreciation: 'BalloonSky',
  SuccessBalloon: 'BalloonSky',
  SuccessCheckMark: 'SuccessScreen',
  SuccessHighFive: 'BalloonSky',
}
function getDefaultMessage(type: string, kind: 'TITLE' | 'DESCRIPTION') {
  const key = (name: string) => getUi5IllustratedMessageMessage(localeLanguage.value, `IllustratedMessage_${kind}_${name}`)
  const direct = key(type)
  if (direct)
    return direct
  const version = type.indexOf('_v')
  if (version > 0) {
    const original = key(type.slice(0, version))
    if (original)
      return original
  }
  const fallback = illustratedMessageFallbackTypes[type]
  return fallback ? key(fallback) : ''
}
const resolvedTitle = computed(() => values.value.title || (values.value.enableDefaultTitleAndDescription ? getDefaultMessage(illustration.value.type, 'TITLE') : ''))
const resolvedDescription = computed(() => values.value.description || (values.value.enableDefaultTitleAndDescription ? getDefaultMessage(illustration.value.type, 'DESCRIPTION') : ''))
const showTitle = computed(() => resolvedTitle.value.length > 0)
const showDescription = computed(() => resolvedDescription.value.length > 0)

function normalizeProperty(name: Ui5IllustratedMessageProperty, value: unknown) {
  const property = ui5IllustratedMessageMetadata.getManagedProperty(name)
  if (!property)
    throw new Error(`Property "${name}" does not exist in ${api}`)
  if (value == null)
    return ui5IllustratedMessageMetadata.getPropertyDefaults()[name]
  if (property.type === 'boolean' && typeof value !== 'boolean')
    throw new TypeError(`"${String(value)}" is of type ${typeof value}, expected boolean for property "${name}" of ${api}`)
  if (property.type === 'int' && (typeof value !== 'number' || (!Number.isNaN(value) && !Number.isInteger(value))))
    throw new TypeError(`"${String(value)}" is of type ${typeof value}, expected int for property "${name}" of ${api}`)
  if (name === 'fieldGroupIds') {
    if (!Array.isArray(value) || value.some(id => typeof id !== 'string'))
      throw new TypeError(`"${String(value)}" is not a string array for property "${name}" of ${api}`)
    return [...value]
  }
  if (property.type === 'string' || property.type === 'sap.ui.core.URI')
    return String(value)
  const enumValues: Record<string, string[]> = {
    'sap.m.IllustratedMessageSize': ['Auto', 'Base', 'Dot', 'Spot', 'Dialog', 'Scene', 'Large', 'Medium', 'Small', 'ExtraSmall'],
    'sap.ui.core.BusyIndicatorSize': ['Auto', 'Large', 'Medium', 'Section', 'Small'],
    'sap.ui.core.TitleLevel': ['Auto', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6'],
  }
  const allowed = enumValues[property.type]
  if (allowed && (typeof value !== 'string' || !allowed.includes(value)))
    throw new TypeError(`"${String(value)}" is of type ${typeof value}, expected ${property.type} for property "${name}" of ${api}`)
  return value
}
function getProperty(name: Ui5IllustratedMessageProperty) {
  if (!ui5IllustratedMessageMetadata.getManagedProperty(name))
    throw new Error(`Property "${name}" does not exist in ${api}`)
  return name === 'visible' ? visible.value : values.value[name]
}
function setValue(name: Ui5IllustratedMessageProperty, value: unknown) {
  const wrappedValue = value instanceof String ? value as unknown as { originInfo?: unknown } : undefined
  const originInfo = wrappedValue?.originInfo && typeof wrappedValue.originInfo === 'object'
    ? wrappedValue.originInfo as { source: string, locale: string }
    : undefined
  const next = normalizeProperty(name, value)
  if (name === 'visible') {
    if (Object.is(visible.value, next)) {
      if (originInfo)
        propertyOriginInfo.set(name, originInfo)
      return api
    }
    visible.value = next as boolean
  }
  else {
    if (Object.is(values.value[name], next)) {
      if (originInfo)
        propertyOriginInfo.set(name, originInfo)
      return api
    }
    values.value[name] = next as never
  }
  if (originInfo)
    propertyOriginInfo.set(name, originInfo)
  else
    propertyOriginInfo.delete(name)
  emit(`update:${name}` as never, next as never)
  return api
}
function getParent() {
  return managedParentSet.value ? managedParent.value?.parent ?? null : instance?.parent?.exposed ?? null
}
function setParent(value: unknown | null, aggregationName?: string, _suppressInvalidate?: boolean) {
  if (value === api)
    throw new Error('sap.m.IllustratedMessage cannot be its own parent')
  if (value != null && managedParent.value && managedParent.value.parent !== value)
    throw new Error('sap.m.IllustratedMessage already belongs to another parent')
  managedParentSet.value = true
  managedParent.value = value == null ? null : { parent: value, aggregationName }
  return api
}
function getOriginInfo(propertyName: string) {
  if (!ui5IllustratedMessageMetadata.getAllProperties()[propertyName])
    return null
  return propertyOriginInfo.get(propertyName) ?? null
}
function prop(propertyName: string): unknown
function prop(propertyName: string, value: unknown): Ui5IllustratedMessagePublicApi | undefined
function prop(propertyName: string, ...values: [unknown?]): unknown {
  if (typeof propertyName !== 'string' || !ui5IllustratedMessageMetadata.getAllSettings()[propertyName])
    return undefined
  const suffix = propertyName[0]!.toUpperCase() + propertyName.slice(1)
  const method = (api as unknown as Record<string, unknown>)[`${values.length ? 'set' : 'get'}${suffix}`]
  if (typeof method !== 'function')
    return undefined
  return values.length
    ? (method as (value: unknown) => unknown).call(api, values[0])
    : (method as () => unknown).call(api)
}
function getFieldHelpDisplay() {
  return fieldHelpDisplay.value == null ? null : associationId(fieldHelpDisplay.value)
}
function setFieldHelpDisplay(value: Ui5IllustrationAssociationValue | null) {
  if (value != null && typeof value !== 'string' && typeof value.getId !== 'function')
    throw new TypeError('sap.ui.core.Element fieldHelpDisplay must be an element, ID, or null')
  if ((value == null ? null : associationId(value)) === getFieldHelpDisplay())
    return api
  fieldHelpDisplay.value = value
  emit('update:fieldHelpDisplay', value)
  return api
}
function normalizeCustomData(value: Ui5CustomDataClass | Ui5CustomDataSettings) {
  const item = toRaw(value)
  return item instanceof Ui5CustomDataClass ? item : new Ui5CustomDataClass(item)
}
function syncCustomData(values: Array<Ui5CustomDataClass | Ui5CustomDataSettings>) {
  const next = values.map(normalizeCustomData)
  for (const item of next) {
    const parent = item.getParent()
    if (parent && parent !== api && !customDataItems.value.includes(item))
      throw new Error(`CustomData#${item.getId()} already belongs to another parent`)
  }
  for (const [item, unsubscribe] of customDataUnsubscribes) {
    unsubscribe()
    item.setParent(null)
  }
  customDataUnsubscribes.clear()
  customDataItems.value = next
  for (const item of next) {
    if (api)
      item.setParent(api)
    customDataUnsubscribes.set(item, item.onChange(() => customDataRevision.value++))
  }
  customDataRevision.value++
}
function publishCustomData(values: Array<Ui5CustomDataClass | Ui5CustomDataSettings>) {
  syncCustomData(values)
  emit('update:customData', [...customDataItems.value])
}
function getCustomData() {
  return [...customDataItems.value]
}
function addCustomData(value: Ui5CustomDataClass | Ui5CustomDataSettings) {
  const item = normalizeCustomData(value)
  publishCustomData([...customDataItems.value.filter(existing => existing !== item), item])
  return api
}
function insertCustomData(value: Ui5CustomDataClass | Ui5CustomDataSettings, index: number) {
  const item = normalizeCustomData(value)
  const next = customDataItems.value.filter(existing => existing !== item)
  next.splice(Math.max(0, Math.min(next.length, Math.trunc(index) || 0)), 0, item)
  publishCustomData(next)
  return api
}
function indexOfCustomData(value: Ui5CustomDataClass | string) {
  const target = typeof value === 'string' ? value : toRaw(value)
  return customDataItems.value.findIndex(item => item === target || item.getId() === target)
}
function removeCustomData(value: Ui5CustomDataClass | string | number) {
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
function setCustomDataValue(key: string, value: unknown, writeToDom = false) {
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
function data(values: Record<string, unknown> | null): Ui5IllustratedMessagePublicApi
function data(key: string, value: unknown, writeToDom?: boolean): Ui5IllustratedMessagePublicApi
function data(...args: unknown[]): Record<string, unknown> | unknown | null | Ui5IllustratedMessagePublicApi {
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
        setCustomDataValue(key, value)
      return api
    }
    throw new TypeError('Element#data() expects a string, object or null.')
  }
  if ((args.length === 2 || args.length === 3) && typeof args[0] === 'string') {
    const writeToDom = args.length === 3 ? args[2] : false
    if (typeof writeToDom !== 'boolean')
      throw new TypeError('Element#data() writeToDom argument must be boolean')
    return setCustomDataValue(args[0], args[1], writeToDom)
  }
  throw new TypeError('Element#data() accepts zero to three arguments.')
}
function normalizeManagedChild(value: unknown, aggregation: string) {
  if (!value || typeof value !== 'object')
    throw new TypeError(`${aggregation} must be an object or control`)
  return toRaw(value) as object
}
function setManagedChildParent(value: unknown, parent: Ui5IllustratedMessagePublicApi | null, aggregation: string) {
  if (!value || typeof value !== 'object')
    return
  const child = value as { getParent?: () => unknown, getParentAggregationName?: () => string | undefined, setParent?: (parent: unknown, aggregationName?: string, suppressInvalidate?: boolean) => unknown }
  const currentParent = child.getParent?.()
  const currentAggregation = child.getParentAggregationName?.()
  if (parent && currentParent && (currentParent !== parent || (currentAggregation && currentAggregation !== aggregation)))
    throw new Error(`${aggregation} already belongs to another parent or aggregation`)
  if (!parent && currentParent !== api)
    return
  child.setParent?.(parent, parent ? aggregation : undefined, true)
}
function syncInitialManagedChildren() {
  setManagedChildParent(layoutData.value, api, 'layoutData')
  setDependentsValue(props.dependents ?? [], false)
  setDragDropConfig(props.dragDropConfig ?? [], false)
}
function getLayoutData() {
  return layoutData.value
}
function setLayoutData(value: unknown | null) {
  if (value !== null && typeof value !== 'object')
    throw new TypeError('layoutData must be a managed object or null')
  const next = value === null ? null : normalizeManagedChild(value, 'layoutData')
  if (next === layoutData.value)
    return api
  setManagedChildParent(layoutData.value, null, 'layoutData')
  layoutData.value = next
  setManagedChildParent(next, api, 'layoutData')
  emit('update:layoutData', next)
  return api
}
function destroyLayoutData() {
  const current = layoutData.value as { destroy?: () => unknown } | null
  setLayoutData(null)
  current?.destroy?.()
  return api
}
function syncManagedArray(values: unknown[], aggregation: 'dependents' | 'dragDropConfig') {
  const unique = aggregation === 'dragDropConfig'
  const next: unknown[] = (unique ? [...new Set(values)] : values).map(value => normalizeManagedChild(value, aggregation))
  const current = aggregation === 'dependents' ? dependents.value : dragDropConfig.value
  for (const item of next) {
    const child = item as { getParent?: () => unknown, getParentAggregationName?: () => string | undefined }
    const parent = child.getParent?.()
    const parentAggregation = child.getParentAggregationName?.()
    if (parent && (parent !== api || (parentAggregation && parentAggregation !== aggregation)) && !current.includes(item))
      throw new Error(`${aggregation} already belongs to another parent or aggregation`)
  }
  for (const item of current) {
    if (!next.includes(item))
      setManagedChildParent(item, null, aggregation)
  }
  if (aggregation === 'dependents')
    dependents.value = next
  else
    dragDropConfig.value = next
  for (const item of next)
    setManagedChildParent(item, api, aggregation)
}
function setDependentsValue(values: unknown[], notify = true) {
  syncManagedArray(values, 'dependents')
  if (notify)
    emit('update:dependents', [...dependents.value])
}
function setDragDropConfig(values: unknown[], notify = true) {
  syncManagedArray(values, 'dragDropConfig')
  if (notify)
    emit('update:dragDropConfig', [...dragDropConfig.value])
}
function getDependents() {
  return [...dependents.value]
}
function getDragDropConfig() {
  return [...dragDropConfig.value]
}
function addManagedChild(value: unknown, aggregation: 'dependents' | 'dragDropConfig') {
  const current = aggregation === 'dependents' ? dependents.value : dragDropConfig.value
  const item = normalizeManagedChild(value, aggregation)
  if (!current.includes(item)) {
    if (aggregation === 'dependents')
      setDependentsValue([...current, item])
    else
      setDragDropConfig([...current, item])
  }
  return api
}
function insertManagedChild(value: unknown, index: number, aggregation: 'dependents' | 'dragDropConfig') {
  const current = aggregation === 'dependents' ? dependents.value : dragDropConfig.value
  const item = normalizeManagedChild(value, aggregation)
  const next = current.filter(existing => existing !== item)
  next.splice(Math.max(0, Math.min(next.length, Math.trunc(index) || 0)), 0, item)
  if (aggregation === 'dependents')
    setDependentsValue(next)
  else
    setDragDropConfig(next)
  return api
}
function indexOfManagedChild(value: unknown, aggregation: 'dependents' | 'dragDropConfig') {
  const current = aggregation === 'dependents' ? dependents.value : dragDropConfig.value
  const target = value && typeof value === 'object' ? toRaw(value) : value
  return current.findIndex(item => item === target || (typeof target === 'string' && (item as { getId?: () => string }).getId?.() === target))
}
function removeManagedChild(value: unknown | number, aggregation: 'dependents' | 'dragDropConfig') {
  const index = typeof value === 'number' ? value : indexOfManagedChild(value, aggregation)
  const current = aggregation === 'dependents' ? dependents.value : dragDropConfig.value
  if (!Number.isInteger(index) || index < 0 || index >= current.length)
    return null
  const next = [...current]
  const [removed] = next.splice(index, 1)
  if (aggregation === 'dependents')
    setDependentsValue(next)
  else
    setDragDropConfig(next)
  return removed ?? null
}
function removeAllManagedChildren(aggregation: 'dependents' | 'dragDropConfig') {
  const current = aggregation === 'dependents' ? dependents.value : dragDropConfig.value
  if (aggregation === 'dependents')
    setDependentsValue([])
  else
    setDragDropConfig([])
  return [...current]
}
function destroyManagedChildren(aggregation: 'dependents' | 'dragDropConfig') {
  for (const item of removeAllManagedChildren(aggregation))
    (item as { destroy?: () => unknown }).destroy?.()
  return api
}
function isFocusable() {
  const focusDomRef = getFocusDomRef()
  if (!focusDomRef || !focusDomRef.isConnected || typeof window === 'undefined' || typeof document === 'undefined')
    return false

  let currentDomRef: HTMLElement | null = focusDomRef
  let intersectionX: [number, number] | null = null
  let intersectionY: [number, number] | null = null
  const intersect = (viewport: [number, number], rect: [number, number]): [number, number] | null => {
    if (rect[0] > viewport[1] || viewport[0] > rect[1])
      return null
    return [Math.max(viewport[0], rect[0]), Math.min(viewport[1], rect[1])]
  }

  while ((!intersectionX || !intersectionY) && currentDomRef) {
    const rect = currentDomRef.getBoundingClientRect()
    intersectionX = intersect([0, window.innerWidth], [rect.x, rect.x + rect.width])
    intersectionY = intersect([0, window.innerHeight], [rect.y, rect.y + rect.height])
    if (currentDomRef.assignedSlot)
      currentDomRef = currentDomRef.assignedSlot
    else if (currentDomRef.parentElement)
      currentDomRef = currentDomRef.parentElement
    else if (currentDomRef.parentNode?.nodeType === Node.DOCUMENT_FRAGMENT_NODE)
      currentDomRef = (currentDomRef.parentNode as ShadowRoot).host as HTMLElement
    else
      currentDomRef = null
  }

  if (!intersectionX || !intersectionY)
    return false

  const centerX = Math.floor((intersectionX[0] + intersectionX[1]) / 2)
  const centerY = Math.floor((intersectionY[0] + intersectionY[1]) / 2)
  const elementsAtPoint = document.elementsFromPoint?.(centerX, centerY) ?? [focusDomRef]
  const focusIndex = elementsAtPoint.findIndex(element => element.contains(focusDomRef))
  const blockLayerIndex = elementsAtPoint.findIndex(element => element.classList.contains('sapUiBLy') || element.classList.contains('sapUiBlockLayer'))
  if (blockLayerIndex !== -1 && focusIndex >= blockLayerIndex)
    return false

  const tabIndex = focusDomRef.getAttribute('tabindex')
  const isNativeFocusable = /^(?:input|select|textarea|button|object)$/.test(focusDomRef.localName)
  const hasHref = focusDomRef.localName === 'a' && focusDomRef.hasAttribute('href')
  const hasFocusableTabIndex = tabIndex !== null && !Number.isNaN(Number(tabIndex))
  if (isNativeFocusable && (focusDomRef as HTMLButtonElement).disabled)
    return false
  if (!isNativeFocusable && !hasHref && !hasFocusableTabIndex)
    return false
  if (focusDomRef.offsetWidth <= 0 && focusDomRef.offsetHeight <= 0 && focusDomRef.getClientRects().length === 0)
    return false
  for (let element: HTMLElement | null = focusDomRef; element; element = element.parentElement) {
    const style = window.getComputedStyle(element)
    if (element.hidden || style.display === 'none' || style.visibility === 'hidden')
      return false
  }
  return true
}
function getFocusDomRef() {
  if (!visible.value)
    return null
  if (busyIndicatorVisible.value)
    return root.value?.querySelector<HTMLElement>('.sapUiLocalBusyIndicator') ?? null
  if (values.value.blocked)
    return root.value?.querySelector<HTMLElement>('.sapUiBlockLayer') ?? null
  return root.value
}
function syncBlockLayerPosition() {
  const rootDom = root.value
  if (!rootDom || typeof window === 'undefined')
    return
  if (values.value.blocked || busyIndicatorVisible.value) {
    if (blockLayerOriginalPosition === null && window.getComputedStyle(rootDom).position === 'static') {
      blockLayerOriginalPosition = rootDom.style.position
      rootDom.style.position = 'relative'
    }
  }
  else if (blockLayerOriginalPosition !== null) {
    rootDom.style.position = blockLayerOriginalPosition
    blockLayerOriginalPosition = null
  }
}
function checkFieldGroupIds(fieldGroups?: string | string[]) {
  const expected = typeof fieldGroups === 'string' ? (fieldGroups ? fieldGroups.split(',') : []) : fieldGroups
  return Array.isArray(expected) ? expected.every(id => values.value.fieldGroupIds.includes(id)) : values.value.fieldGroupIds.length > 0
}
function triggerValidateFieldGroup(fieldGroupIds: string[]) {
  const parameters = { fieldGroupIds: [...fieldGroupIds] }
  emit('validateFieldGroup', parameters)
  fireEvent('validateFieldGroup', parameters)
  return api
}
function getOwnedAggregatedElements() {
  return [
    ...getAdditionalContent(),
    ...customDataItems.value,
    ...dependents.value,
    ...dragDropConfig.value,
    ...(layoutData.value ? [layoutData.value] : []),
  ]
}
function findAggregatedObjects(recursive = false, condition?: (element: unknown) => boolean, includeBindingTemplates = false) {
  const result: unknown[] = []
  const visited = new Set<unknown>()
  const visit = (owner: unknown) => {
    const ownerApi = owner as { findAggregatedObjects?: (recursive?: boolean, condition?: (element: unknown) => boolean, includeBindingTemplates?: boolean) => unknown[] }
    const children = owner === api
      ? getOwnedAggregatedElements()
      : ownerApi.findAggregatedObjects?.(false, undefined, includeBindingTemplates) ?? []
    for (const child of children) {
      if (visited.has(child))
        continue
      visited.add(child)
      const element = child as { isA?: (name: string) => boolean }
      if (element?.isA?.('sap.ui.core.Element')) {
        if (!condition || condition(child))
          result.push(child)
        if (recursive)
          visit(child)
      }
    }
  }
  visit(api)
  return result
}
function getControlsByFieldGroupId(fieldGroupIds?: string | string[]) {
  return findAggregatedObjects(true, (candidate) => {
    const control = candidate as { isA?: (name: string) => boolean, checkFieldGroupIds?: (ids?: string | string[]) => boolean }
    return Boolean(control.isA?.('sap.ui.core.Control') && control.checkFieldGroupIds?.(fieldGroupIds))
  })
}
function normalizeEventId(eventId: string) {
  if (typeof eventId !== 'string' || !eventId)
    throw new TypeError('EventProvider event ID must be a non-empty string')
}
function attachEvent(eventId: string, ...args: unknown[]) {
  normalizeEventId(eventId)
  const [dataOrHandler, handlerOrListener, listener] = args
  const hasData = typeof dataOrHandler !== 'function'
  const handler = (hasData ? handlerOrListener : dataOrHandler) as Ui5IllustratedMessageEventHandler | undefined
  const actualListener = hasData ? listener : handlerOrListener
  if (typeof handler !== 'function')
    throw new TypeError('EventProvider handler must be a function')
  if (actualListener && typeof actualListener !== 'object')
    throw new TypeError('EventProvider listener must be an object')
  const registration: ManagedEventRegistration = {
    handler,
    data: hasData ? dataOrHandler : undefined,
    listener: actualListener === api ? undefined : actualListener,
    once: false,
  }
  const registrations = managedEventHandlers.get(eventId) ?? []
  registrations.push(registration)
  managedEventHandlers.set(eventId, registrations)
  return api
}
function attachEventOnce(eventId: string, ...args: unknown[]) {
  attachEvent(eventId, ...args)
  const registration = managedEventHandlers.get(eventId)?.at(-1)
  if (registration) {
    registration.once = true
    registration.originalHandler = registration.handler
    registration.originalListener = registration.listener
  }
  return api
}
function detachEvent(eventId: string, handler: Ui5IllustratedMessageEventHandler, listener?: unknown) {
  normalizeEventId(eventId)
  if (typeof handler !== 'function')
    throw new TypeError('EventProvider handler must be a function')
  if (listener && typeof listener !== 'object')
    throw new TypeError('EventProvider listener must be an object')
  const registrations = managedEventHandlers.get(eventId)
  const context = listener === api ? undefined : listener
  const registration = registrations?.find(item => !item.once && item.handler === handler && item.listener === context)
    ?? registrations?.find(item => item.once && item.originalHandler === handler && item.originalListener === context)
  if (registration) {
    const index = registrations!.indexOf(registration)
    registrations!.splice(index, 1)
    if (!registrations!.length)
      managedEventHandlers.delete(eventId)
  }
  return api
}
function hasListeners(eventId: string) {
  return Boolean(managedEventHandlers.get(eventId)?.length)
}
function fireEvent(
  eventId: string,
  parametersOrPreventDefault: Record<string, unknown> | boolean = {},
  allowPreventDefaultOrBubbling = false,
  enableEventBubbling = false,
  source: Ui5IllustratedMessagePublicApi = api,
  dispatchState?: ManagedEventDispatchState,
): Ui5IllustratedMessagePublicApi | boolean {
  normalizeEventId(eventId)
  const allowPreventDefault = typeof parametersOrPreventDefault === 'boolean' ? parametersOrPreventDefault : allowPreventDefaultOrBubbling
  const shouldBubble = typeof parametersOrPreventDefault === 'boolean' ? allowPreventDefaultOrBubbling : enableEventBubbling
  const parameters = Object.freeze(typeof parametersOrPreventDefault === 'boolean' ? {} : { ...parametersOrPreventDefault })
  const visited = new Set<string>()
  const state = dispatchState ?? { source, visited, visitedProviderIds: visited, defaultPrevented: false }
  state.visited ??= state.visitedProviderIds ?? new Set<string>()
  state.visitedProviderIds ??= state.visited
  if (state.visited.has(controlId.value))
    return allowPreventDefault ? !state.defaultPrevented : state.source
  state.visited.add(controlId.value)
  let bubbleCancelled = false
  const event: Ui5IllustratedMessageEvent = {
    type: eventId,
    target: state.source,
    parameters,
    getId: () => eventId,
    getSource: () => state.source,
    getParameter: name => parameters[name],
    getParameters: () => parameters,
    cancelBubble: () => { bubbleCancelled = true },
    preventDefault: () => {
      if (allowPreventDefault)
        state.defaultPrevented = true
    },
    isDefaultPrevented: () => state.defaultPrevented,
  }
  const registrations = [...(managedEventHandlers.get(eventId) ?? [])]
  for (const registration of registrations) {
    if (registration.once) {
      const active = managedEventHandlers.get(eventId)
      const index = active?.indexOf(registration) ?? -1
      if (active && index >= 0) {
        active.splice(index, 1)
        if (!active.length)
          managedEventHandlers.delete(eventId)
      }
    }
    registration.handler.call(registration.listener ?? api, event, registration.data)
  }
  if (shouldBubble && !bubbleCancelled) {
    const parent = getParent() as { fireEvent?: (...args: unknown[]) => Ui5IllustratedMessagePublicApi | boolean } | null
    parent?.fireEvent?.(eventId, parameters, allowPreventDefault, true, state.source, state)
  }
  return allowPreventDefault ? !state.defaultPrevented : state.source
}
function fireManagedEvent(eventId: Ui5IllustratedMessageManagedEventName, parameters: Record<string, unknown> = {}) {
  fireEvent(eventId, parameters)
  return api
}
function attachManagedEvent(eventId: Ui5IllustratedMessageManagedEventName, ...args: unknown[]) {
  return attachEvent(eventId, ...args)
}
function detachManagedEvent(eventId: Ui5IllustratedMessageManagedEventName, handler: Ui5IllustratedMessageEventHandler, listener?: unknown) {
  return detachEvent(eventId, handler, listener)
}
function attachManagedEventDelegate(registration: ManagedEventDelegateRegistration, element: HTMLElement | null) {
  if (!element)
    return
  for (const [name, method] of Object.entries(registration.delegate)) {
    if (!/^on[a-z]/.test(name) || typeof method !== 'function')
      continue
    const type = name.slice(2).toLowerCase()
    const handler: EventListener = event => (method as (event: Event) => unknown).call(registration.listener, event)
    element.addEventListener(type, handler)
    registration.nativeListeners.push({ type, handler })
  }
}
function detachManagedEventDelegate(registration: ManagedEventDelegateRegistration, element = managedEventDelegateElement) {
  for (const { type, handler } of registration.nativeListeners)
    element?.removeEventListener(type, handler)
  registration.nativeListeners.length = 0
}
function rebindManagedEventDelegates(element: HTMLElement | null) {
  if (managedEventDelegateElement === element)
    return
  for (const registration of managedEventDelegates)
    detachManagedEventDelegate(registration, managedEventDelegateElement)
  managedEventDelegateElement = element
  for (const registration of managedEventDelegates)
    attachManagedEventDelegate(registration, element)
}
function normalizedBrowserEventNames(eventType: string) {
  return eventType.trim().split(/\s+/).filter(Boolean).map(name => name.split('.')[0] ?? '').filter(Boolean)
}
function bindBrowserEvent(element: HTMLElement, binding: BrowserEventBinding) {
  for (const name of binding.eventNames)
    element.addEventListener(name, binding.proxy)
}
function unbindBrowserEvent(element: HTMLElement, binding: BrowserEventBinding) {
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
function attachBrowserEvent(eventType: string, handler: Ui5IllustrationBrowserEventHandler, listener?: unknown) {
  if (typeof eventType !== 'string' || !eventType || typeof handler !== 'function')
    return api
  const eventNames = normalizedBrowserEventNames(eventType)
  if (!eventNames.length)
    return api
  const context = listener || api
  const binding = { eventType, eventNames, handler, listener: context, proxy: handler.bind(context) as EventListener }
  browserEventBindings.push(binding)
  if (root.value && root.value !== browserEventElement)
    rebindBrowserEvents(root.value)
  else if (browserEventElement)
    bindBrowserEvent(browserEventElement, binding)
  return api
}
function detachBrowserEvent(eventType: string, handler: Ui5IllustrationBrowserEventHandler, listener?: unknown) {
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
function addEventDelegate(delegate: Ui5IllustratedMessageEventDelegate, listener?: unknown) {
  if (!delegate || typeof delegate !== 'object')
    throw new TypeError('Element.addEventDelegate: delegate must be an object')
  removeEventDelegate(delegate)
  const registration = { delegate, listener: listener ?? delegate, nativeListeners: [] as Array<{ type: string, handler: EventListener }> }
  managedEventDelegates.push(registration)
  if (managedEventDelegateElement === root.value)
    attachManagedEventDelegate(registration, root.value)
  else
    rebindManagedEventDelegates(root.value)
  return api
}
function removeEventDelegate(delegate: Ui5IllustratedMessageEventDelegate) {
  for (let index = managedEventDelegates.length - 1; index >= 0; index--) {
    const registration = managedEventDelegates[index]!
    if (registration.delegate !== delegate)
      continue
    detachManagedEventDelegate(registration)
    managedEventDelegates.splice(index, 1)
  }
  return api
}
function placeAt(reference: string | Element | Ui5IllustratedMessagePlaceAtContainer, position: 'first' | 'last' | 'only' | number = 'last') {
  const container = typeof reference === 'object' && reference !== null && !(typeof Element !== 'undefined' && reference instanceof Element)
    ? reference as Ui5IllustratedMessagePlaceAtContainer
    : null
  const contentAggregation = container?.getMetadata?.().getAggregation?.('content')
  const isControlContainer = Boolean(
    container
    && ((contentAggregation?.multiple && contentAggregation.type === 'sap.ui.core.Control')
      || (typeof container.addContent === 'function' && typeof container.insertContent === 'function' && typeof container.removeAllContent === 'function')),
  )
  if (isControlContainer) {
    if (typeof position === 'number') {
      if (!Number.isInteger(position))
        throw new TypeError('placeAt() position must be an integer')
      container!.insertContent?.(api, position)
    }
    else if (position === 'first') {
      container!.insertContent?.(api, 0)
    }
    else if (position === 'only') {
      container!.removeAllContent?.()
      container!.addContent?.(api)
    }
    else if (position === 'last') {
      container!.addContent?.(api)
    }
    return api
  }
  const target = typeof reference === 'string'
    ? typeof document === 'undefined' ? null : document.getElementById(reference)
    : typeof reference === 'object' && reference !== null && 'getDomRef' in reference && typeof reference.getDomRef === 'function'
      ? reference.getDomRef()
      : typeof Element !== 'undefined' && reference instanceof Element ? reference : null
  const element = root.value
  if (!target || !element)
    throw new Error(`placeAt() requires a mounted IllustratedMessage and an existing DOM target for ${api}.`)
  if (target === element || element.contains(target))
    throw new Error(`placeAt() target must not be the IllustratedMessage or its descendant for ${api}.`)
  if (typeof position === 'number' && !Number.isInteger(position))
    throw new TypeError('placeAt() position must be an integer')
  if (position !== 'first' && position !== 'last' && position !== 'only' && typeof position !== 'number')
    throw new TypeError(`Unsupported placeAt() position: ${String(position)}`)
  void nextTick(() => {
    const placed = root.value
    if (!placed)
      return
    if (position === 'only') {
      for (const child of [...target.children]) {
        if (child !== placed)
          child.remove()
      }
      target.appendChild(placed)
    }
    else if (position === 'first') {
      target.insertBefore(placed, [...target.children].find(child => child !== placed) ?? null)
    }
    else if (typeof position === 'number') {
      const siblings = [...target.children].filter(child => child !== placed)
      target.insertBefore(placed, siblings[Math.max(0, Math.min(position, siblings.length))] ?? null)
    }
    else {
      target.appendChild(placed)
    }
  })
  return api
}
function notifyManagedEventDelegates(methodName: 'onBeforeRendering' | 'onAfterRendering') {
  for (const registration of [...managedEventDelegates]) {
    const method = registration.delegate[methodName]
    if (typeof method === 'function')
      (method as () => unknown).call(registration.listener)
  }
}
function addAssociation(ids: string[], value: Ui5IllustrationAssociationValue) {
  const id = associationId(value)
  if (!ids.includes(id))
    ids.push(id)
}
function removeAssociation(ids: string[], value: Ui5IllustrationAssociationValue) {
  const id = associationId(value)
  const index = ids.indexOf(id)
  if (index >= 0)
    ids.splice(index, 1)
}
function resolveScopedFunction(scope: unknown, reference: unknown) {
  if (typeof reference !== 'string' || !scope)
    return reference
  const path = reference.startsWith('.') ? reference.slice(1) : reference
  let candidate: unknown = scope
  for (const segment of path.split('.').filter(Boolean)) {
    if (!candidate || (typeof candidate !== 'object' && typeof candidate !== 'function'))
      return reference
    candidate = (candidate as Record<string, unknown>)[segment]
  }
  return typeof candidate === 'function' ? candidate.bind(scope) : reference
}
function parseSettingBinding(value: unknown, scope?: unknown) {
  if (typeof value === 'string') {
    const simple = value.match(/^\{([^{}]+)\}$/)
    const path = simple?.[1]?.trim()
    if (path && !path.startsWith('=') && !path.includes(':'))
      return { path }
    return value
  }
  if (!value || typeof value !== 'object' || !('path' in value || 'value' in value))
    return value
  const info = { ...(value as Ui5BindingInfo) }
  if (typeof info.formatter === 'string') {
    const formatter = resolveScopedFunction(scope, info.formatter)
    if (typeof formatter !== 'function')
      throw new TypeError(`Unable to resolve binding formatter "${info.formatter}" in the provided scope.`)
    info.formatter = formatter as Ui5BindingInfo['formatter']
  }
  return info
}
function applySettings(settings: Record<string, unknown> | null | undefined, scope?: unknown) {
  if (!settings)
    return api
  for (const [name, value] of Object.entries(settings)) {
    if (name === 'id') {
      if (value != null && String(value) !== controlId.value)
        throw new Error('The id setting cannot be changed after the Vue component is mounted.')
      continue
    }
    if (name === 'models') {
      if (value && typeof value === 'object') {
        const model = value as { bindProperty?: unknown }
        if (typeof model.bindProperty === 'function') {
          setModel(value as Ui5ModelInstance)
        }
        else {
          for (const [modelName, entry] of Object.entries(value))
            setModel(entry as Ui5ModelInstance, modelName === 'undefined' ? undefined : modelName)
        }
      }
      continue
    }
    if (name === 'bindingContexts') {
      if (value && typeof value === 'object') {
        const context = value as { getPath?: unknown }
        if (typeof context.getPath === 'function') {
          setBindingContext(value as Ui5ModelBindingContext)
        }
        else {
          for (const [modelName, entry] of Object.entries(value))
            setBindingContext(entry as Ui5ModelBindingContext, modelName === 'undefined' ? undefined : modelName)
        }
      }
      continue
    }
    if (name === 'objectBindings') {
      if (typeof value === 'string' || (value && typeof value === 'object' && 'path' in value)) {
        bindObject(parseSettingBinding(value, scope) as Ui5BindingInput)
      }
      else if (value && typeof value === 'object') {
        for (const [modelName, binding] of Object.entries(value)) {
          const info = parseSettingBinding(binding, scope) as Ui5BindingInfo
          bindObject({ ...info, model: modelName === 'undefined' ? undefined : modelName })
        }
      }
      continue
    }
    if (ui5IllustratedMessageMetadata.hasProperty(name)) {
      const binding = parseSettingBinding(value, scope)
      if (binding && typeof binding === 'object' && ('path' in binding || 'value' in binding))
        bindProperty(name, binding as Ui5BindingInput)
      else
        setValue(name as Ui5IllustratedMessageProperty, binding)
      continue
    }
    if (ui5IllustratedMessageMetadata.hasAggregation(name)) {
      if (value == null)
        continue
      const aggregation = ui5IllustratedMessageMetadata.getAggregation(name)!
      const binding = parseSettingBinding(value, scope)
      if (aggregation.multiple && binding && typeof binding === 'object' && 'path' in binding) {
        bindAggregation(name, binding as Ui5BindingInput)
        continue
      }
      const singular = aggregation.singularName ?? name
      const methodName = `${aggregation.multiple ? 'add' : 'set'}${singular[0]!.toUpperCase()}${singular.slice(1)}`
      const mutator = (api as unknown as Record<string, unknown>)[methodName]
      if (typeof mutator !== 'function')
        throw new Error(`Aggregation "${name}" does not have a supported mutator on sap.m.IllustratedMessage.`)
      const invokeMutator = mutator as (item: unknown) => unknown
      const addEntry = (entry: unknown) => {
        if (Array.isArray(entry) && aggregation.multiple) {
          entry.forEach(addEntry)
          return
        }
        invokeMutator.call(api, entry)
      }
      if (aggregation.multiple) {
        addEntry(binding)
      }
      else {
        if (Array.isArray(binding) && binding.length > 1)
          throw new TypeError(`Aggregation "${name}" accepts at most one value.`)
        const entry = Array.isArray(binding) ? binding[0] : binding
        invokeMutator.call(api, entry)
      }
      continue
    }
    if (ui5IllustratedMessageMetadata.hasAssociation(name)) {
      const association = ui5IllustratedMessageMetadata.getAssociation(name)!
      const singular = association.singularName ?? name
      const methodName = `${association.multiple ? 'add' : 'set'}${singular[0]!.toUpperCase()}${singular.slice(1)}`
      const mutator = (api as unknown as Record<string, unknown>)[methodName]
      if (typeof mutator !== 'function')
        throw new Error(`Association "${name}" does not have a supported mutator on sap.m.IllustratedMessage.`)
      if (association.multiple) {
        const current = (api as unknown as Record<string, unknown>)[`removeAll${singular[0]!.toUpperCase()}${singular.slice(1)}`]
        if (typeof current === 'function')
          (current as () => unknown).call(api)
        for (const entry of Array.isArray(value) ? value : value == null ? [] : [value])
          (mutator as (item: unknown) => unknown).call(api, entry)
      }
      else {
        (mutator as (item: unknown) => unknown).call(api, Array.isArray(value) ? value[0] : value)
      }
      continue
    }
    if (ui5IllustratedMessageMetadata.hasEvent(name)) {
      if (typeof value === 'function') {
        attachEvent(name, value as Ui5IllustratedMessageEventHandler)
      }
      else if (Array.isArray(value)) {
        const registrations = Array.isArray(value[0]) ? value as unknown[][] : [value]
        for (const registration of registrations)
          attachEvent(name, ...registration)
      }
      else {
        throw new TypeError(`Event setting "${name}" must be a handler or listener tuple`)
      }
      continue
    }
    throw new Error(`Unknown setting "${name}" on sap.m.IllustratedMessage.`)
  }
  return api
}
function getAdditionalContent() {
  if (additionalContentOverride.value)
    return [...additionalContentOverride.value]
  return [...(slots.additionalContent?.() ?? []), ...(slots.default?.() ?? [])]
}
function setAdditionalContent(value: VNodeChild[]) {
  additionalContentOverride.value = [...value]
  emit('update:additionalContent', [...value])
  return api
}
function assertAdditionalContentAggregation(name: string) {
  if (!ui5IllustratedMessageMetadata.getAggregation(name))
    throw new Error(`Unknown aggregation "${name}" on ${api}.`)
  if (name !== 'additionalContent')
    throw new Error(`Aggregation "${name}" is internal and cannot be managed by the Vue adapter.`)
}
function setAggregation(name: string, value: VNodeChild[] | null) {
  assertAdditionalContentAggregation(name)
  if (value !== null && !Array.isArray(value))
    throw new TypeError(`Aggregation "${name}" is multiple and accepts an array or null.`)
  return setAdditionalContent(value ?? [])
}
function addAggregation(name: string, value: VNodeChild) {
  assertAdditionalContentAggregation(name)
  return setAdditionalContent([...getAdditionalContent(), value])
}
function insertAggregation(name: string, value: VNodeChild, index: number) {
  assertAdditionalContentAggregation(name)
  return api.insertAdditionalContent(value, index)
}
function removeAggregation(name: string, valueOrIndex: VNodeChild | number) {
  assertAdditionalContentAggregation(name)
  return api.removeAdditionalContent(valueOrIndex)
}
function removeAllAggregation(name: string) {
  assertAdditionalContentAggregation(name)
  return api.removeAllAdditionalContent()
}
function destroyAggregation(name: string) {
  assertAdditionalContentAggregation(name)
  return api.destroyAdditionalContent()
}
function indexOfAggregation(name: string, value: VNodeChild) {
  assertAdditionalContentAggregation(name)
  return api.indexOfAdditionalContent(value)
}
function allowTextSelection(allow: boolean) {
  const selectable = 'sapUiSelectable'
  classes.value = allow
    ? [...new Set([...classes.value, selectable])]
    : classes.value.filter(name => name !== selectable)
  return api
}
function setTooltip(value: Ui5ElementTooltip) {
  if (Object.is(tooltip.value, value))
    return api
  tooltip.value = value
  emit('update:tooltip', value)
  return api
}
function setModel(model: object | null | undefined, modelName?: string) {
  const normalizedName = modelName === undefined || modelName === '' || modelName === 'default' ? '' : modelName
  const ownModels = modelContext.getOwnModels()
  const changed = model == null ? ownModels.has(normalizedName) : ownModels.get(normalizedName) !== model
  modelContext.setModel(model, modelName)
  if (changed) {
    const objectBinding = objectBindings.get(normalizedName)
    if (objectBinding)
      bindObject(objectBinding.info)
    else
      fireModelContextChange()
  }
  return api
}
function setBindingContext(context: { getPath: () => string } | null | undefined, modelName?: string) {
  const normalizedName = modelName === undefined || modelName === '' || modelName === 'default' ? '' : modelName
  const ownContexts = modelContext.getOwnBindingContexts?.()
  const changed = context === undefined ? ownContexts?.has(normalizedName) : !ownContexts?.has(normalizedName) || ownContexts.get(normalizedName) !== context
  if (objectBindings.has(normalizedName) && objectBindings.get(normalizedName)?.context !== context)
    unbindObject(normalizedName, true)
  modelContext.setBindingContext(context, modelName)
  if (changed)
    fireModelContextChange()
  return api
}
function getObjectBinding(modelName?: string) {
  return objectBindings.get(normalizeModelName(modelName))?.binding
}
function bindObject(input: Ui5BindingInput) {
  const info = normalizeBindingInfo(input)
  if (!info.path)
    throw new TypeError('An object binding requires a path.')
  const modelName = normalizeModelName(info.model)
  const model = modelContext.getModel(modelName) as (Ui5ModelInstance & {
    bindContext?: (path: string, context?: unknown, parameters?: Record<string, unknown>) => Ui5BindingHandle
    bindObject?: (path: string, context?: unknown, parameters?: Record<string, unknown>) => Ui5BindingHandle
    getProperty?: (path: string) => unknown
    getObject?: (path?: string) => unknown
  }) | undefined
  const hadLocalContext = modelContext.getOwnBindingContexts?.().has(modelName) ?? false
  unbindObject(modelName, true)
  if (!model) {
    objectBindings.set(modelName, { info })
    if (hadLocalContext)
      fireModelContextChange()
    return api
  }
  const parentContext = modelContext.getBindingContext(modelName)
  const nativeBinding = model?.bindContext?.(info.path, parentContext, info.parameters)
    ?? model?.bindObject?.(info.path, parentContext, info.parameters)
  const path = info.path.startsWith('/')
    ? info.path
    : `${parentContext?.getPath().replace(/\/$/, '') ?? ''}/${info.path}`
  const getNativeContext = () => nativeBinding?.getBoundContext?.() as (Ui5ModelBindingContext & Ui5BindingHandle) | undefined
  const context: Ui5ModelBindingContext = {
    getPath: () => getNativeContext()?.getPath?.() ?? path,
    getObject: (relativePath = '') => {
      const nativeContext = getNativeContext()
      if (nativeContext?.getObject)
        return nativeContext.getObject(relativePath)
      const fullPath = relativePath ? `${path.replace(/\/$/, '')}/${relativePath.replace(/^\//, '')}` : path
      const property = model?.getProperty?.(fullPath)
      return property !== undefined ? property : model?.getObject?.(fullPath)
    },
    getProperty: relativePath => getNativeContext()?.getProperty?.(relativePath) ?? context.getObject?.(relativePath),
  }
  const binding: Ui5BindingHandle = nativeBinding ?? {
    getPath: () => path,
    getBoundContext: () => context,
    getObject: (relativePath?: string) => context.getObject?.(relativePath),
    getValue: () => context.getObject?.(),
    destroy: () => undefined,
  }
  const onChange = () => {
    modelContext.setBindingContext(context, modelName)
    fireModelContextChange()
  }
  binding.attachChange?.(onChange)
  objectBindings.set(modelName, { info, binding, context, onChange })
  modelContext.setBindingContext(context, modelName)
  fireModelContextChange()
  return api
}
function unbindObject(modelName?: string, suppressEvent = false) {
  const key = normalizeModelName(modelName)
  const active = objectBindings.get(key)
  if (active?.binding && active.onChange)
    active.binding.detachChange?.(active.onChange)
  active?.binding?.destroy?.()
  objectBindings.delete(key)
  const hadContext = modelContext.getOwnBindingContexts?.().has(key) ?? false
  modelContext.setBindingContext(undefined, key)
  if (!suppressEvent && (active || hadContext))
    fireModelContextChange()
  return api
}
function normalizeModelName(modelName?: string) {
  return modelName === undefined || modelName === '' || modelName === 'default' ? '' : modelName
}
function normalizeBindingInfo(input: Ui5BindingInput) {
  const info: Ui5BindingInfo = typeof input === 'string' ? { path: input } : { ...input }
  if (info.path) {
    const separator = info.path.indexOf('>')
    if (separator >= 0) {
      if (info.model === undefined)
        info.model = info.path.slice(0, separator)
      info.path = info.path.slice(separator + 1)
    }
  }
  return info
}
function bindAggregation(aggregationName: string, input: Ui5BindingInput, template?: unknown) {
  assertAdditionalContentAggregation(aggregationName)
  const info = normalizeBindingInfo(input)
  if (template !== undefined)
    info.template = template
  if (!info.path)
    throw new TypeError(`Aggregation binding "${aggregationName}" requires a path.`)
  if (typeof info.factory !== 'function' && (!info.template || typeof info.template !== 'object'))
    throw new Error(`Missing template or factory function for aggregation "${aggregationName}" of ${api}.`)
  unbindAggregation(aggregationName)
  const active: ActiveAggregationBinding = {
    info: info as Ui5BindingInfo & { path: string },
    modelName: normalizeModelName(info.model),
    items: [],
    requestVersion: 0,
    onChange: () => {},
  }
  const bindToModel = (model: Ui5ModelInstance | undefined) => {
    active.nativeBinding?.detachChange?.(active.onChange)
    active.nativeBinding?.destroy?.()
    active.nativeBinding = undefined
    active.requestVersion++
    const previous = active.items
    active.items = []
    setAdditionalContent([])
    destroyBoundAdditionalContent(previous)
    if (!model)
      return
    const listModel = model as Ui5ModelInstance & {
      version?: string
      bindList?: (...args: unknown[]) => IllustratedMessageListBinding
    }
    if (typeof listModel.bindList !== 'function')
      throw new TypeError(`Model for aggregation "${aggregationName}" does not support list binding.`)
    const parentContext = modelContext.getBindingContext(active.modelName)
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
      if (version !== active.requestVersion || active.nativeBinding !== binding)
        return
      const items = contexts.map((context, index) => materializeAdditionalContent(active, context, index))
      const previous = active.items
      active.items = items
      setAdditionalContent(items)
      destroyBoundAdditionalContent(previous)
    }
    if (binding.requestContexts) {
      void binding.requestContexts(0, Math.max(1, length || 100)).then(apply).catch(() => apply(binding.getCurrentContexts?.() ?? []))
      return
    }
    apply(binding.getContexts?.(0, length || 100) ?? binding.getCurrentContexts?.() ?? [])
  }
  aggregationBindings.set(aggregationName, active)
  setAdditionalContent([])
  active.stopModelWatch = watch(() => modelContext.getModel(active.modelName), bindToModel, { immediate: true, flush: 'sync' })
  active.stopContextWatch = watch(() => modelContext.getBindingContext(active.modelName), () => bindToModel(modelContext.getModel(active.modelName)), { flush: 'sync' })
  return api
}
function materializeAdditionalContent(active: ActiveAggregationBinding, context: Ui5ModelBindingContext, index: number): VNodeChild {
  const id = `${controlId.value}-additionalContent-${index}`
  const value = active.info.factory
    ? active.info.factory(id, context)
    : cloneAggregationTemplate(active.info.template, index, id)
  const child = value as { setBindingContext?: (context: Ui5ModelBindingContext, modelName?: string) => unknown } | null
  child?.setBindingContext?.(context, active.modelName)
  if (isVNode(value))
    return cloneVNode(value, { key: context.getPath() || id })
  if (Array.isArray(value))
    return value.map((item, childIndex) => normalizeBoundVNode(item, `${id}-${childIndex}`))
  return normalizeBoundVNode(value, id)
}
function cloneAggregationTemplate(template: unknown, index: number, id: string) {
  const clone = (template as { clone?: (idSuffix?: string) => unknown } | null)?.clone
  if (typeof clone === 'function')
    return clone.call(template, `additionalContent-${index}`)
  if (isVNode(template)) {
    const existingId = typeof template.props?.id === 'string' ? template.props.id : id
    return cloneVNode(template, { id: `${existingId}-${index}`, key: id })
  }
  throw new TypeError('The additionalContent aggregation template must be a Vue vnode or cloneable UI5 control.')
}
function normalizeBoundVNode(value: unknown, key: string): VNodeChild {
  if (value == null || typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean')
    return value
  if (isVNode(value))
    return cloneVNode(value, { key })
  if (Array.isArray(value))
    return value.map((item, index) => normalizeBoundVNode(item, `${key}-${index}`))
  throw new TypeError('The additionalContent aggregation factory must return Vue-renderable content.')
}
function destroyBoundAdditionalContent(items: VNodeChild[]) {
  for (const item of items) {
    if (item && typeof item === 'object' && !isVNode(item) && !Array.isArray(item))
      (item as { destroy?: () => unknown }).destroy?.()
  }
}
function disposeAggregationBinding(active: ActiveAggregationBinding) {
  active.stopModelWatch?.()
  active.stopContextWatch?.()
  active.requestVersion++
  active.nativeBinding?.detachChange?.(active.onChange)
  active.nativeBinding?.destroy?.()
  active.nativeBinding = undefined
  if (active.info.templateShareable === false)
    (active.info.template as { destroy?: () => unknown } | undefined)?.destroy?.()
}
function unbindAggregation(aggregationName: string, suppressReset = false) {
  assertAdditionalContentAggregation(aggregationName)
  const active = aggregationBindings.get(aggregationName)
  if (!active)
    return api
  const previous = [...active.items]
  disposeAggregationBinding(active)
  aggregationBindings.delete(aggregationName)
  if (!suppressReset) {
    active.items = []
    setAdditionalContent([])
    destroyBoundAdditionalContent(previous)
  }
  return api
}
function normalizePropertyBindingInfo(input: Ui5BindingInput) {
  const info = normalizeBindingInfo(input)
  if (!info.path && !Object.hasOwn(info, 'value'))
    throw new TypeError('A property binding requires a path or a static value.')
  return info
}
function resolvePropertyBindingPath(model: Ui5ModelInstance, path: string) {
  const source = model as Ui5ModelInstance & { getProperty?: (path: string) => unknown, getObject?: (path?: string) => unknown }
  if (source.getProperty)
    return source.getProperty(path)
  if (source.getObject)
    return source.getObject(path)
  return path.split('/').filter(Boolean).reduce<unknown>((value, segment) => value && typeof value === 'object' ? (value as Record<string, unknown>)[segment] : undefined, model)
}
function writePropertyBindingPath(model: Ui5ModelInstance | undefined, path: string, value: unknown) {
  if (!model)
    return
  const source = model as Ui5ModelInstance & { setProperty?: (path: string, value: unknown) => unknown }
  if (source.setProperty) {
    source.setProperty(path, value)
    return
  }
  const segments = path.split('/').filter(Boolean)
  const property = segments.pop()
  if (!property)
    return
  let target = model as Record<string, unknown>
  for (const segment of segments) {
    const next = target[segment]
    if (!next || typeof next !== 'object')
      return
    target = next as Record<string, unknown>
  }
  target[property] = value
}
function propertyBindingMode(active: ActivePropertyBinding) {
  return active.info.mode ?? (active.info.formatter ? 'OneWay' : active.nativeBinding?.getBindingMode?.() ?? 'TwoWay')
}
function disposePropertyBinding(active: ActivePropertyBinding) {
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
  const property = ui5IllustratedMessageMetadata.getManagedProperty(name)
  if (!property)
    throw new Error(`Property "${name}" does not exist in ${api}`)
  const info = normalizePropertyBindingInfo(input)
  const modelName = normalizeModelName(info.model)
  unbindProperty(name, true)
  const active: ActivePropertyBinding = { info, modelName, applying: false, sequence: 0, onChange: () => {} }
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
        setValue(name as Ui5IllustratedMessageProperty, resolved)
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
    const sequence = ++active.sequence
    const model = modelContext.getModel(modelName)
    const value = active.nativeBinding?.getExternalValue?.() ?? active.nativeBinding?.getValue?.()
      ?? (active.resolvedPath && model ? resolvePropertyBindingPath(model, active.resolvedPath) : info.value)
    if (value && typeof value === 'object' && 'then' in value && typeof (value as PromiseLike<unknown>).then === 'function') {
      void Promise.resolve(value).then((resolved) => {
        if (active.sequence === sequence)
          apply(resolved)
      }, () => undefined)
    }
    else {
      apply(value)
    }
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
    active.resolvedPath = info.path.startsWith('/') ? info.path : `${context?.getPath().replace(/\/$/, '') ?? ''}/${info.path}`
    const bindable = model as Ui5ModelInstance & { bindProperty?: (path: string, context?: unknown, parameters?: Record<string, unknown>) => Ui5BindingHandle }
    const parameters = { ...info.parameters, ...(info.mode ? { mode: info.mode } : {}), ...(info.type ? { type: info.type } : {}), ...(info.internalType ? { internalType: info.internalType } : {}) }
    active.nativeBinding = bindable.bindProperty?.(info.path, context, Object.keys(parameters).length ? parameters : undefined)
    if (propertyBindingMode(active) !== 'OneTime')
      active.nativeBinding?.attachChange?.(active.onChange)
    if (!active.nativeBinding && propertyBindingMode(active) !== 'OneTime') {
      active.stopValueWatch = watch(() => resolvePropertyBindingPath(model, active.resolvedPath!), active.onChange, { immediate: true, flush: 'sync' })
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
    if (propertyBindingMode(active) !== 'OneTime')
      active.stopContextWatch = watch(() => modelContext.getBindingContext(modelName), () => bindToModel(modelContext.getModel(modelName)), { flush: 'sync' })
  }
  else {
    active.onChange()
  }
  active.stopPropertyWatch = watch(() => getProperty(name as Ui5IllustratedMessageProperty), (value) => {
    if (active.applying || propertyBindingMode(active) !== 'TwoWay' || info.formatter || !active.resolvedPath)
      return
    const binding = active.nativeBinding
    if (binding?.setExternalValue)
      void Promise.resolve(binding.setExternalValue(value)).catch(() => undefined)
    else if (binding?.setValue)
      void Promise.resolve(binding.setValue(value)).catch(() => undefined)
    else
      writePropertyBindingPath(modelContext.getModel(modelName), active.resolvedPath, value)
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
    const property = ui5IllustratedMessageMetadata.getManagedProperty(name)
    if (property)
      setValue(name as Ui5IllustratedMessageProperty, property.defaultValue)
  }
  return api
}
function getBinding(name: string) {
  const property = propertyBindings.get(name)
  if (property) {
    return property.nativeBinding ?? {
      getValue: () => getProperty(name as Ui5IllustratedMessageProperty),
      setValue: value => setValue(name as Ui5IllustratedMessageProperty, value),
      getPath: () => property.info.path ?? '',
    }
  }
  return aggregationBindings.get(name)?.nativeBinding
}
function getBindingInfo(name: string) {
  return propertyBindings.get(name)?.info ?? aggregationBindings.get(name)?.info
}
function isBound(name: string) {
  return getBindingInfo(name) !== undefined
}
function fireModelContextChange() {
  return fireManagedEvent('modelContextChange')
}
let illustratedMessageCloneSequence = 0
function clone(idSuffix?: string, localIds?: string[], options?: { cloneChildren?: boolean, cloneBindings?: boolean } & Record<string, unknown>) {
  if (!instance?.type)
    throw new Error('The Vue component type is unavailable for cloning.')
  const suffix = idSuffix || `clone-${++illustratedMessageCloneSequence}`
  const cloneChildren = options === undefined ? true : !!options.cloneChildren
  const cloneBindings = options === undefined ? true : !!options.cloneBindings
  const clonedProps: Record<string, unknown> = { id: `${controlId.value}-${suffix}` }
  for (const name of Object.keys(ui5IllustratedMessageMetadata.getAllProperties())) {
    if (name !== 'id')
      clonedProps[name] = api.getProperty(name as Ui5IllustratedMessageProperty)
  }
  clonedProps.assetPath = props.assetPath
  if (cloneChildren) {
    const additionalContent = cloneBindings && aggregationBindings.has('additionalContent') ? [] : getAdditionalContent()
    const ownedIds = new Set([...(localIds ?? api.findAggregatedObjects(true).flatMap((element) => {
      const getId = (element as { getId?: () => string }).getId
      return typeof getId === 'function' ? [getId.call(element)] : []
    })), ...getVNodeLocalIds(additionalContent)])
    ownedIds.add(controlId.value)
    const remapAssociation = (id: string) => ownedIds.has(id) ? `${id}-${suffix}` : id
    clonedProps.customData = getCustomData().map(item => ({ key: item.getKey(), value: item.getValue(), writeToDom: item.getWriteToDom() }))
    clonedProps.layoutData = cloneManagedChild(getLayoutData(), suffix)
    clonedProps.dependents = getDependents().map(item => cloneManagedChild(item, suffix))
    clonedProps.dragDropConfig = getDragDropConfig().map(item => cloneManagedChild(item, suffix))
    clonedProps.tooltip = cloneManagedChild(api.getTooltip(), suffix)
    clonedProps.fieldHelpDisplay = getFieldHelpDisplay() ? remapAssociation(getFieldHelpDisplay()!) : null
    clonedProps.illustrationAriaLabelledBy = api.getIllustrationAriaLabelledBy().map(remapAssociation)
    clonedProps.illustrationAriaDescribedBy = api.getIllustrationAriaDescribedBy().map(remapAssociation)
    clonedProps.additionalContent = additionalContent.map(value => cloneAdditionalContent(value, suffix))
  }
  else {
    clonedProps.customData = []
    clonedProps.layoutData = null
    clonedProps.dependents = []
    clonedProps.dragDropConfig = []
    clonedProps.tooltip = null
    clonedProps.fieldHelpDisplay = null
    clonedProps.illustrationAriaLabelledBy = []
    clonedProps.illustrationAriaDescribedBy = []
    clonedProps.additionalContent = []
  }
  clonedProps.class = props.class
  const forwardedOptions = Object.fromEntries(Object.entries(options ?? {}).filter(([key]) => key !== 'cloneChildren' && key !== 'cloneBindings'))
  const forwardedMounted = forwardedOptions.onVnodeMounted
  return h(instance.type, {
    ...clonedProps,
    ...forwardedOptions,
    onVnodeMounted: (node: VNode) => {
      if (typeof forwardedMounted === 'function')
        (forwardedMounted as (node: VNode) => void)(node)
      const clonedApi = node.component?.exposed as Ui5IllustratedMessagePublicApi | null | undefined
      if (!clonedApi)
        return
      for (const [modelName, model] of modelContext.getOwnModels())
        clonedApi.setModel(model, modelName || undefined)
      for (const [modelName, context] of modelContext.getOwnBindingContexts?.() ?? [])
        clonedApi.setBindingContext(context, modelName || undefined)
      for (const className of classes.value)
        clonedApi.addStyleClass(className)
      for (const [eventId, registrations] of managedEventHandlers) {
        for (const registration of registrations) {
          const listener = registration.listener === undefined ? undefined : registration.listener
          if (registration.once)
            clonedApi.attachEventOnce(eventId, registration.data, registration.originalHandler ?? registration.handler, listener)
          else if (registration.data !== undefined)
            clonedApi.attachEvent(eventId, registration.data, registration.handler, listener)
          else
            clonedApi.attachEvent(eventId, registration.handler, listener)
        }
      }
      for (const binding of browserEventBindings) {
        const listener = binding.listener === api ? undefined : binding.listener
        clonedApi.attachBrowserEvent(binding.eventType, binding.handler, listener)
      }
      if (!cloneBindings)
        return
      for (const [modelName, binding] of objectBindings)
        clonedApi.bindObject({ ...binding.info, model: modelName || binding.info.model })
      for (const [name, binding] of propertyBindings)
        clonedApi.bindProperty(name as Ui5IllustratedMessageProperty, { ...binding.info, model: binding.modelName || binding.info.model })
      for (const [name, binding] of aggregationBindings) {
        const info = { ...binding.info, model: binding.modelName || binding.info.model }
        if (info.templateShareable === false && info.template && typeof (info.template as { clone?: unknown }).clone === 'function')
          info.template = (info.template as { clone: (suffix?: string, ids?: string[]) => unknown }).clone(suffix, localIds)
        clonedApi.bindAggregation(name, info)
      }
    },
  })
}
function cloneManagedChild(value: unknown, suffix: string) {
  if (!value || typeof value !== 'object')
    return value
  const child = value as { clone?: (idSuffix?: string) => unknown }
  return typeof child.clone === 'function' ? child.clone(suffix) : value
}
function cloneAdditionalContent(value: VNodeChild, suffix: string): VNodeChild {
  if (Array.isArray(value))
    return value.map(child => cloneAdditionalContent(child, suffix))
  if (!isVNode(value))
    return value
  const id = typeof value.props?.id === 'string' ? value.props.id : undefined
  return cloneVNode(value, id ? { id: `${id}-${suffix}` } : undefined)
}
function getVNodeLocalIds(values: VNodeChild[]): string[] {
  return values.flatMap((value) => {
    if (Array.isArray(value))
      return getVNodeLocalIds(value)
    if (!isVNode(value))
      return []
    const id = typeof value.props?.id === 'string' ? [value.props.id] : []
    return [...id, ...(Array.isArray(value.children) ? getVNodeLocalIds(value.children) : [])]
  })
}
api = {
  getId: () => controlId.value,
  destroy,
  getInterface: () => api,
  clone,
  applySettings,
  isDestroyed: () => destroyed.value,
  allowTextSelection,
  getTooltip: () => tooltip.value,
  getTooltip_Text: () => getTooltipText(tooltip.value),
  getTooltip_AsString: () => getTooltipAsString(tooltip.value) ?? '',
  setTooltip,
  destroyTooltip: () => {
    if (tooltip.value && typeof tooltip.value !== 'string')
      tooltip.value.destroy?.()
    return setTooltip(null)
  },
  getDomRef: () => root.value,
  getFocusDomRef,
  getIdForLabel: () => controlId.value,
  focus: (focusInfo) => {
    if (isFocusable())
      getFocusDomRef()?.focus(focusInfo)
    return api
  },
  isFocusable,
  getVisible: () => visible.value,
  setVisible: value => setValue('visible', value),
  getBlocked: () => values.value.blocked,
  setBlocked: value => setValue('blocked', value),
  getBusy: () => values.value.busy,
  setBusy: value => setValue('busy', value),
  isBusy: () => values.value.busy,
  getBusyIndicatorDelay: () => values.value.busyIndicatorDelay,
  setBusyIndicatorDelay: value => setValue('busyIndicatorDelay', value),
  getBusyIndicatorSize: () => values.value.busyIndicatorSize,
  setBusyIndicatorSize: value => setValue('busyIndicatorSize', value),
  getFieldGroupIds: () => [...values.value.fieldGroupIds],
  setFieldGroupIds: value => setValue('fieldGroupIds', value),
  checkFieldGroupIds,
  triggerValidateFieldGroup,
  getControlsByFieldGroupId,
  getControlsByFieldGroup: getControlsByFieldGroupId,
  findAggregatedObjects,
  findElements: (recursive, condition) => findAggregatedObjects(recursive, condition),
  placeAt,
  attachBrowserEvent,
  detachBrowserEvent,
  getMetadata: () => ui5IllustratedMessageMetadata,
  isA: name => ui5IllustratedMessageMetadata.isA(name),
  toString: () => `${controlId.value} (${ui5IllustratedMessageMetadata.getName()})`,
  getParent,
  setParent,
  getModel: modelName => modelContext.getModel(modelName),
  setModel,
  hasModel: modelName => modelContext.hasModel(modelName),
  getOwnModels: () => modelContext.getOwnModels(),
  getOwnBindingContexts: () => modelContext.getOwnBindingContexts?.() ?? new Map(),
  getParentBindingContext: modelName => modelContext.getParentBindingContext?.(modelName),
  getBindingContext: modelName => modelContext.getBindingContext(modelName),
  setBindingContext,
  getBindingContextPath: modelName => modelContext.getBindingContext(modelName)?.getPath(),
  bindObject,
  unbindObject,
  getObjectBinding,
  bindProperty,
  unbindProperty,
  bindAggregation,
  unbindAggregation,
  getBinding,
  getBindingInfo,
  isBound,
  bindContext: path => bindObject(path),
  unbindContext: unbindObject,
  bindElement: bindObject,
  unbindElement: unbindObject,
  getElementBinding: getObjectBinding,
  attachEvent: (eventId, ...args) => attachEvent(eventId, ...args) as never,
  attachEventOnce: (eventId, ...args) => attachEventOnce(eventId, ...args) as never,
  detachEvent,
  fireEvent,
  hasListeners,
  addEventDelegate,
  removeEventDelegate,
  attachFormatError: (...args) => attachManagedEvent('formatError', ...args) as never,
  detachFormatError: (handler, listener) => detachManagedEvent('formatError', handler, listener),
  fireFormatError: parameters => fireManagedEvent('formatError', parameters),
  attachParseError: (...args) => attachManagedEvent('parseError', ...args) as never,
  detachParseError: (handler, listener) => detachManagedEvent('parseError', handler, listener),
  fireParseError: parameters => fireManagedEvent('parseError', parameters),
  attachValidationError: (...args) => attachManagedEvent('validationError', ...args) as never,
  detachValidationError: (handler, listener) => detachManagedEvent('validationError', handler, listener),
  fireValidationError: parameters => fireManagedEvent('validationError', parameters),
  attachValidationSuccess: (...args) => attachManagedEvent('validationSuccess', ...args) as never,
  detachValidationSuccess: (handler, listener) => detachManagedEvent('validationSuccess', handler, listener),
  fireValidationSuccess: parameters => fireManagedEvent('validationSuccess', parameters),
  attachModelContextChange: (...args) => attachManagedEvent('modelContextChange', ...args) as never,
  detachModelContextChange: (handler, listener) => detachManagedEvent('modelContextChange', handler, listener),
  fireModelContextChange,
  attachValidateFieldGroup: (...args) => attachManagedEvent('validateFieldGroup', ...args) as never,
  detachValidateFieldGroup: (handler, listener) => detachManagedEvent('validateFieldGroup', handler, listener),
  fireValidateFieldGroup: parameters => triggerValidateFieldGroup(parameters.fieldGroupIds),
  getOriginInfo,
  prop,
  getFieldHelpDisplay,
  setFieldHelpDisplay,
  getCustomData,
  addCustomData,
  insertCustomData,
  indexOfCustomData,
  removeCustomData,
  removeAllCustomData,
  destroyCustomData,
  data,
  getLayoutData,
  setLayoutData,
  destroyLayoutData,
  getDependents,
  addDependent: value => addManagedChild(value, 'dependents'),
  insertDependent: (value, index) => insertManagedChild(value, index, 'dependents'),
  indexOfDependent: value => indexOfManagedChild(value, 'dependents'),
  removeDependent: value => removeManagedChild(value, 'dependents'),
  removeAllDependents: () => removeAllManagedChildren('dependents'),
  destroyDependents: () => destroyManagedChildren('dependents'),
  getDragDropConfig,
  addDragDropConfig: value => addManagedChild(value, 'dragDropConfig'),
  insertDragDropConfig: (value, index) => insertManagedChild(value, index, 'dragDropConfig'),
  indexOfDragDropConfig: value => indexOfManagedChild(value, 'dragDropConfig'),
  removeDragDropConfig: value => removeManagedChild(value, 'dragDropConfig'),
  removeAllDragDropConfig: () => removeAllManagedChildren('dragDropConfig'),
  destroyDragDropConfig: () => destroyManagedChildren('dragDropConfig'),
  getTitle: () => values.value.title,
  setTitle: value => setValue('title', value),
  getDescription: () => values.value.description,
  setDescription: value => setValue('description', value),
  getIllustrationSize: () => values.value.illustrationSize,
  setIllustrationSize: value => setValue('illustrationSize', value),
  getIllustrationType: () => values.value.illustrationType,
  setIllustrationType: value => setValue('illustrationType', value),
  getSrc: () => values.value.src,
  setSrc: value => setValue('src', value),
  getAriaTitleLevel: () => values.value.ariaTitleLevel,
  setAriaTitleLevel: value => setValue('ariaTitleLevel', value),
  getDecorative: () => values.value.decorative,
  setDecorative: value => setValue('decorative', value),
  getAdditionalContent,
  addAdditionalContent: value => setAdditionalContent([...getAdditionalContent(), value]),
  insertAdditionalContent: (value, index) => {
    const items = getAdditionalContent()
    items.splice(Math.max(0, Math.min(items.length, index)), 0, value)
    return setAdditionalContent(items)
  },
  indexOfAdditionalContent: value => getAdditionalContent().indexOf(value),
  removeAdditionalContent: (value) => {
    const items = getAdditionalContent()
    const index = typeof value === 'number' ? value : items.indexOf(value)
    if (!Number.isInteger(index) || index < 0 || index >= items.length)
      return null
    const removed = items.splice(index, 1)[0] ?? null
    setAdditionalContent(items)
    return removed
  },
  removeAllAdditionalContent: () => {
    const removed = getAdditionalContent()
    setAdditionalContent([])
    return removed
  },
  destroyAdditionalContent: () => setAdditionalContent([]),
  getAggregation: (name, defaultForCreation) => {
    assertAdditionalContentAggregation(name)
    const items = getAdditionalContent()
    if (!items.length && defaultForCreation !== undefined) {
      if (defaultForCreation === null)
        return null
      if (!Array.isArray(defaultForCreation) || defaultForCreation.length)
        throw new TypeError(`Aggregation "${name}" accepts only null or an empty array as its creation default.`)
      setAdditionalContent(defaultForCreation as VNodeChild[])
      return getAdditionalContent()
    }
    return items
  },
  setAggregation,
  addAggregation,
  insertAggregation,
  removeAggregation,
  removeAllAggregation,
  destroyAggregation,
  indexOfAggregation,
  getIllustrationAriaLabelledBy: () => [...illustrationLabelIds.value],
  addIllustrationAriaLabelledBy: (value) => {
    if (!values.value.decorative) {
      addAssociation(illustrationLabelIds.value, value)
      illustrationLabelIds.value = [...illustrationLabelIds.value]
      emit('update:illustrationAriaLabelledBy', [...illustrationLabelIds.value])
    }
    return api
  },
  removeIllustrationAriaLabelledBy: (value) => {
    removeAssociation(illustrationLabelIds.value, value)
    illustrationLabelIds.value = [...illustrationLabelIds.value]
    emit('update:illustrationAriaLabelledBy', [...illustrationLabelIds.value])
    return api
  },
  removeAllIllustrationAriaLabelledBy: () => {
    const removed = [...illustrationLabelIds.value]
    illustrationLabelIds.value = []
    emit('update:illustrationAriaLabelledBy', [])
    return removed
  },
  getIllustrationAriaDescribedBy: () => [...illustrationDescriptionIds.value],
  addIllustrationAriaDescribedBy: (value) => {
    if (!values.value.decorative) {
      addAssociation(illustrationDescriptionIds.value, value)
      illustrationDescriptionIds.value = [...illustrationDescriptionIds.value]
      emit('update:illustrationAriaDescribedBy', [...illustrationDescriptionIds.value])
    }
    return api
  },
  removeIllustrationAriaDescribedBy: (value) => {
    removeAssociation(illustrationDescriptionIds.value, value)
    illustrationDescriptionIds.value = [...illustrationDescriptionIds.value]
    emit('update:illustrationAriaDescribedBy', [...illustrationDescriptionIds.value])
    return api
  },
  removeAllIllustrationAriaDescribedBy: () => {
    const removed = [...illustrationDescriptionIds.value]
    illustrationDescriptionIds.value = []
    emit('update:illustrationAriaDescribedBy', [])
    return removed
  },
  removeAllAriaLabelledBy: () => {
    illustrationLabelIds.value = []
    emit('update:illustrationAriaLabelledBy', [])
    return api
  },
  removeAllAriaDescribedBy: () => {
    illustrationDescriptionIds.value = []
    emit('update:illustrationAriaDescribedBy', [])
    return api
  },
  getEnableDefaultTitleAndDescription: () => values.value.enableDefaultTitleAndDescription,
  setEnableDefaultTitleAndDescription: value => setValue('enableDefaultTitleAndDescription', value),
  getEnableFormattedText: () => values.value.enableFormattedText,
  setEnableFormattedText: value => setValue('enableFormattedText', value),
  getEnableVerticalResponsiveness: () => values.value.enableVerticalResponsiveness,
  setEnableVerticalResponsiveness: value => setValue('enableVerticalResponsiveness', value),
  getProperty,
  setProperty: setValue,
  getAccessibilityReferences: () => ({ title: `${controlId.value}-title`, description: `${controlId.value}-description` }),
  getAccessibilityInfo: () => {
    const children = getAdditionalContent()
    return {
      type: getUi5IllustratedMessageMessage(localeLanguage.value, 'ACC_CTR_ILLUSTRATED_MESSAGE'),
      description: `${resolvedTitle.value}. ${resolvedDescription.value}`,
      focusable: !!children.length,
      children,
    }
  },
  addStyleClass: (name) => {
    if (!classes.value.includes(name))
      classes.value.push(name)
    return api
  },
  removeStyleClass: (name) => {
    classes.value = classes.value.filter(item => item !== name)
    return api
  },
  hasStyleClass: name => classes.value.includes(name),
  toggleStyleClass: (name, force) => {
    if (force ?? !classes.value.includes(name))
      api.addStyleClass(name)
    else api.removeStyleClass(name)
    return api
  },
}
withUi5ManagedObjectFallbacks(api, ui5IllustratedMessageMetadata, { instance: getCurrentInstance() })
defineExpose(api)
</script>

<template>
  <span
    v-if="!destroyed && !visible"
    :id="`sap-ui-invisible-${controlId}`"
    :data-sap-ui="`sap-ui-invisible-${controlId}`"
    aria-hidden="true"
    class="sapUiHiddenPlaceholder"
  />
  <figure
    v-else-if="!destroyed"
    :id="controlId"
    ref="root"
    class="sapMIllustratedMessage"
    :class="[`sapMIllustratedMessage-${media}`, { sapMIllustratedMessageScalable: values.enableVerticalResponsiveness, sapUiLocalBusy: busyIndicatorVisible }, classes, props.class]"
    :style="props.style"
    :title="getTooltipAsString(tooltip) || undefined"
    :aria-busy="busyIndicatorVisible || undefined"
    v-bind="{ ...$attrs, ...customDataDomAttributes }"
  >
    <div class="sapMIllustratedMessageMainContent" :inert="busyIndicatorVisible || values.blocked || undefined">
      <Ui5Illustration
        :id="`${controlId}-illustration`"
        :set="illustration.set"
        :media="illustrationMedia"
        :type="illustration.type"
        :decorative="values.decorative"
        :aria-labelled-by="illustrationLabelIds"
        :aria-described-by="illustrationDescriptionIds"
        :asset-path="assetPath"
        @asset-load-failed="handleMissingIllustrationAsset"
      />
      <figcaption v-if="showTitle || showDescription">
        <Ui5Title v-if="showTitle" :id="`${controlId}-title`" :text="resolvedTitle" :level="values.ariaTitleLevel" wrapping />
        <Ui5FormattedText
          v-if="showDescription && values.enableFormattedText"
          :id="`${controlId}-description`"
          class="sapMIllustratedMessageDescription"
          :html-text="resolvedDescription"
        />
        <Ui5Text
          v-else-if="showDescription"
          :id="`${controlId}-description`"
          class="sapMIllustratedMessageDescription"
          :text="resolvedDescription"
          text-align="Center"
        />
      </figcaption>
    </div>
    <div class="sapMIllustratedMessageAdditionalContent" :inert="busyIndicatorVisible || values.blocked || undefined">
      <AdditionalContentOutlet v-if="additionalContentOverride !== null" :items="additionalContentOverride" />
      <template v-else>
        <slot name="additionalContent" />
        <slot />
      </template>
    </div>
    <div v-if="values.blocked && !busyIndicatorVisible" class="sapUiBlockLayer sapUiBlockLayerOnly" tabindex="0" />
    <Ui5LocalBusyIndicator
      v-if="busyIndicatorVisible"
      class="sapUiBlockLayer"
      :size="values.busyIndicatorSize"
      :label="busyLabel"
      :value-text="busyValueText"
    />
  </figure>
</template>

<style>
.sapMIllustratedMessage {
  width: 100%;
  margin: 0 auto;
  padding: 1rem;
  box-sizing: border-box;
  text-align: center;
  justify-content: center;
}

.sapMIllustratedMessage .sapMIllustratedMessageMainContent {
  display: flex;
  align-items: center;
  flex-direction: column;
  min-height: 0;
}

.sapMIllustratedMessage figcaption {
  margin: inherit;
}

.sapMIllustratedMessage .sapMTitle {
  display: block;
  font-family: var(--sapFontHeaderFamily);
  color: var(--sapGroup_TitleTextColor);
}

.sapMIllustratedMessage .sapMIllustratedMessageDescription {
  font-size: var(--sapFontSize);
  font-family: var(--sapFontFamily);
  color: var(--sapTextColor);
}

.sapMIllustratedMessage.sapMIllustratedMessageScalable {
  display: flex;
  height: 100%;
  align-items: center;
  flex-direction: column;
}

.sapMIllustratedMessage.sapMIllustratedMessage-Base figcaption {
  max-width: 10rem;
}

.sapMIllustratedMessage.sapMIllustratedMessage-Base .sapMIllustratedMessageAdditionalContent,
.sapMIllustratedMessage.sapMIllustratedMessage-Base .sapMIllustration {
  display: none;
}

.sapMIllustratedMessage.sapMIllustratedMessage-Dot {
  padding: 0.25rem;
}

.sapMIllustratedMessage.sapMIllustratedMessage-Dot .sapMIllustratedMessageMainContent {
  display: inline-flex;
  justify-content: center;
  flex-direction: row;
}

.sapMIllustratedMessage.sapMIllustratedMessage-Dot figcaption {
  display: grid;
  max-width: 18rem;
}

.sapMIllustratedMessage.sapMIllustratedMessage-Dot .sapMIllustration {
  flex-shrink: 0;
  width: 2.813rem;
  height: 2.813rem;
  margin-right: 0.25rem;
  align-self: baseline;
}

.sapMIllustratedMessage.sapMIllustratedMessage-Dot .sapMTitle {
  margin-bottom: 0.25rem;
  font-size: var(--sapFontHeader5Size);
}

.sapMIllustratedMessage.sapMIllustratedMessage-Dot .sapMIllustratedMessageDescription {
  margin-bottom: 0.25rem;
}

.sapMIllustratedMessage.sapMIllustratedMessage-Dot .sapMIllustratedMessageAdditionalContent {
  margin: 0.25rem 0;
  padding-left: 3.063rem;
}

.sapMIllustratedMessage.sapMIllustratedMessage-Spot {
  padding: 0.5rem;
}

.sapMIllustratedMessage.sapMIllustratedMessage-Spot figcaption {
  max-width: 16.25rem;
}

.sapMIllustratedMessage.sapMIllustratedMessage-Spot .sapMIllustration {
  width: 8rem;
  height: 8rem;
  margin-bottom: 0.5rem;
}

.sapMIllustratedMessage.sapMIllustratedMessage-Spot .sapMTitle {
  margin-bottom: 0.5rem;
  font-size: var(--sapFontHeader4Size);
}

.sapMIllustratedMessage.sapMIllustratedMessage-Spot .sapMIllustratedMessageDescription {
  margin-bottom: 0.5rem;
}

.sapMIllustratedMessage.sapMIllustratedMessage-Spot .sapMIllustratedMessageAdditionalContent {
  margin: 0.5rem 0;
}

.sapMIllustratedMessage.sapMIllustratedMessage-Dialog figcaption {
  max-width: 20rem;
}

.sapMIllustratedMessage.sapMIllustratedMessage-Dialog .sapMIllustration {
  width: 10rem;
  height: 10rem;
  margin: 1rem 0;
}

.sapMIllustratedMessage.sapMIllustratedMessage-Dialog .sapMTitle {
  margin-bottom: 0.5rem;
  font-size: var(--sapFontHeader3Size);
}

.sapMIllustratedMessage.sapMIllustratedMessage-Dialog .sapMIllustratedMessageDescription {
  margin-bottom: 0.5rem;
}

.sapMIllustratedMessage.sapMIllustratedMessage-Dialog .sapMIllustratedMessageAdditionalContent {
  margin-top: 0.5rem;
  margin-bottom: 1rem;
}

.sapMIllustratedMessage.sapMIllustratedMessage-Scene figcaption {
  max-width: 30rem;
}

.sapMIllustratedMessage.sapMIllustratedMessage-Scene .sapMIllustration {
  width: 20rem;
  height: 15rem;
  margin: 2rem 0;
}

.sapMIllustratedMessage.sapMIllustratedMessage-Scene .sapMTitle {
  margin-bottom: 1rem;
  font-size: var(--sapFontHeader2Size);
}

.sapMIllustratedMessage.sapMIllustratedMessage-Scene .sapMIllustratedMessageDescription {
  margin-bottom: 0.5rem;
}

.sapMIllustratedMessage.sapMIllustratedMessage-Scene .sapMIllustratedMessageAdditionalContent {
  margin: 1rem 0;
}
</style>
