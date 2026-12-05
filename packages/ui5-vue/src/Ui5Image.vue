<script setup lang="ts">
import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { Ui5CustomDataSettings } from './ui5CustomData'
import type { Ui5ImageAssociationValue, Ui5ImageBrowserEventHandler, Ui5ImageCloneOptions, Ui5ImageDetailBox, Ui5ImageEvent, Ui5ImageEventHandler, Ui5ImageFocusInfo, Ui5ImageHasPopup, Ui5ImageManagedEvent, Ui5ImageManagedEventHandler, Ui5ImageManagedObjectEventArgs, Ui5ImageManagedObjectEventName, Ui5ImageMode, Ui5ImageProps, Ui5ImagePublicApi } from './ui5Image'
import type { Ui5BindingHandle, Ui5BindingInfo, Ui5BindingInput, Ui5BusyIndicatorSize, Ui5EventDelegate, Ui5FieldGroupControlHandle } from './ui5InputBase'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import { useUi5ModelContext } from '@ui5-vue/core/ui5ModelContext'
import DOMPurify from 'dompurify'
import { computed, getCurrentInstance, h, nextTick, onBeforeUnmount, onBeforeUpdate, onMounted, onUpdated, ref, shallowRef, toRaw, watch } from 'vue'
import { createUi5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import { isUi5CssSize } from './ui5CssSize'
import { Ui5CustomData } from './ui5CustomData'
import { getUi5ImageAccessibilityMessage } from './ui5ImageAccessibilityMessages'
import { ui5ImageMetadata } from './ui5ImageMetadata'
import Ui5LocalBusyIndicator from './Ui5LocalBusyIndicator.vue'
import { withUi5ManagedObjectFallbacks } from './ui5ManagedObjectFallbacks'

interface ActiveImagePropertyBinding {
  info: Ui5BindingInfo
  modelName: string
  onChange: () => void
  nativeBinding?: Ui5BindingHandle
  attachedModel?: Ui5ModelInstance & { detachPropertyChange?: (handler: () => void) => unknown }
  stopModelWatch?: () => void
  stopContextWatch?: () => void
  stopValueWatch?: () => void
  sequence: number
}
interface ActiveImageObjectBinding {
  info: Ui5BindingInfo
  modelName: string
  parentContext?: Ui5ModelBindingContext | null
  binding?: Ui5BindingHandle
  context?: Ui5ModelBindingContext
  onChange: () => void
  stopModelWatch?: () => void
}
interface ImageAggregationBinding extends Ui5BindingHandle {
  attachChange?: (handler: () => void) => unknown
  detachChange?: (handler: () => void) => unknown
}
interface ActiveImageAggregationBinding {
  info: Ui5BindingInfo & { path: string }
  modelName: string
  nativeBinding?: ImageAggregationBinding
  generatedItems: Ui5CustomData[]
  stopModelWatch?: () => void
  requestVersion: number
  onChange: () => void
}
interface ImageBrowserEventBinding {
  eventType: string
  eventNames: string[]
  handler: Ui5ImageBrowserEventHandler
  listener: unknown
  proxy: EventListener
}
interface ImageEventDelegateRegistration {
  delegate: Ui5EventDelegate
  listener: unknown
  nativeListeners: Array<{ type: string, handler: EventListener }>
}

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5ImageProps>(), {
  id: undefined,
  visible: true,
  src: null,
  width: null,
  height: null,
  decorative: true,
  alt: null,
  tooltip: null,
  useMap: null,
  densityAware: false,
  activeSrc: '',
  mode: 'Image',
  backgroundSize: 'cover',
  backgroundPosition: 'initial',
  backgroundRepeat: 'no-repeat',
  lazyLoading: false,
  fieldGroupIds: () => [],
  blocked: false,
  busy: false,
  busyIndicatorDelay: 1000,
  busyIndicatorSize: 'Medium',
  ariaHasPopup: 'None',
  ariaLabelledBy: () => [],
  ariaDescribedBy: () => [],
  ariaDetails: () => [],
  detailBox: null,
  customData: () => [],
  layoutData: null,
  dependents: () => [],
  dragDropConfig: () => [],
  fieldHelpDisplay: null,
})
const emit = defineEmits<{
  'press': [event: Ui5ImageEvent]
  'tap': [event: Ui5ImageEvent]
  'load': [event: Ui5ImageEvent]
  'error': [event: Ui5ImageEvent]
  'formatError': [event: Ui5ImageManagedEvent]
  'parseError': [event: Ui5ImageManagedEvent]
  'validationError': [event: Ui5ImageManagedEvent]
  'validationSuccess': [event: Ui5ImageManagedEvent]
  'modelContextChange': [event: Ui5ImageManagedEvent]
  'validateFieldGroup': [event: Ui5ImageManagedEvent]
  'update:src': [value: string | null]
  'update:visible': [value: boolean]
  'update:width': [value: string | null]
  'update:height': [value: string | null]
  'update:decorative': [value: boolean]
  'update:alt': [value: string | null]
  'update:activeSrc': [value: string | null]
  'update:mode': [value: Ui5ImageMode]
  'update:customData': [value: Ui5CustomData[]]
  'update:layoutData': [value: unknown | null]
  'update:dependents': [value: unknown[]]
  'update:dragDropConfig': [value: unknown[]]
  'update:fieldHelpDisplay': [value: string | null]
  'update:fieldGroupIds': [value: string[]]
  'update:blocked': [value: boolean]
  'update:busy': [value: boolean]
  'update:busyIndicatorDelay': [value: number]
  'update:busyIndicatorSize': [value: Ui5BusyIndicatorSize]
}>()

const instance = getCurrentInstance()
const modelContext = useUi5ModelContext()
const propertyBindings = new Map<string, ActiveImagePropertyBinding>()
const objectBindings = new Map<string, ActiveImageObjectBinding>()
const aggregationBindings = new Map<string, ActiveImageAggregationBinding>()
const root = ref<HTMLElement | null>(null)
let busyIndicatorTimer: ReturnType<typeof setTimeout> | undefined
const browserEventBindings: ImageBrowserEventBinding[] = []
let browserEventElement: HTMLElement | null = null
const eventDelegateRegistrations: ImageEventDelegateRegistration[] = []
let eventDelegateElement: HTMLElement | null = null
const surface = ref<HTMLElement | null>(null)
const destroyed = ref(false)
const visible = ref(props.visible)
const textSelectionAllowed = ref(true)
type Ui5ImageStringProperty = 'src' | 'width' | 'height' | 'alt' | 'activeSrc' | 'useMap' | 'backgroundSize' | 'backgroundPosition' | 'backgroundRepeat'
function normalizeImageStringProperty(name: Ui5ImageStringProperty, value: unknown): string | null {
  const normalized = value == null
    ? ui5ImageMetadata.getPropertyDefaults()[name] as string | null
    : typeof value === 'string' || value instanceof String
      ? value as string
      // Preserve ManagedObject's concatenation semantics (including Symbol throws).
      // eslint-disable-next-line prefer-template
      : '' + value
  if ((name === 'width' || name === 'height') && normalized !== null && !isUi5CssSize(normalized)) {
    const id = props.id || `ui5-image-${instance?.uid ?? 0}`
    throw new Error(`"${normalized}" is of type string, expected sap.ui.core.CSSSize for property "${name}" of Element sap.m.Image#${id}`)
  }
  return normalized
}
const src = ref(normalizeImageStringProperty('src', props.src))
const width = ref(normalizeImageStringProperty('width', props.width))
const height = ref(normalizeImageStringProperty('height', props.height))
function normalizeImageBoolean(value: unknown, name: 'decorative' | 'densityAware' | 'lazyLoading'): boolean {
  const normalized = value ?? ui5ImageMetadata.getProperty(name)?.defaultValue ?? false
  if (typeof normalized !== 'boolean') {
    const id = props.id || `ui5-image-${instance?.uid ?? 0}`
    throw new Error(`"${String(normalized)}" is of type ${typeof normalized}, expected boolean for property "${name}" of Element sap.m.Image#${id}`)
  }
  return normalized
}
const decorative = ref(normalizeImageBoolean(props.decorative, 'decorative'))
const alt = ref(normalizeImageStringProperty('alt', props.alt))
const tooltip = ref(props.tooltip)
const activeSrc = ref(normalizeImageStringProperty('activeSrc', props.activeSrc))
function normalizeImageMode(value: unknown): Ui5ImageMode {
  const normalized = value ?? ui5ImageMetadata.getProperty('mode')?.defaultValue ?? 'Image'
  if (typeof normalized !== 'string' || !['Image', 'Background', 'InlineSvg'].includes(normalized)) {
    const id = props.id || `ui5-image-${instance?.uid ?? 0}`
    throw new Error(`"${String(normalized)}" is of type ${typeof normalized}, expected sap.m.ImageMode for property "mode" of Element sap.m.Image#${id}`)
  }
  return normalized as Ui5ImageMode
}
const mode = ref(normalizeImageMode(props.mode))
const densityAware = ref(normalizeImageBoolean(props.densityAware, 'densityAware'))
const lazyLoading = ref(normalizeImageBoolean(props.lazyLoading, 'lazyLoading'))
const fieldGroupIds = ref([...props.fieldGroupIds])
const blocked = ref(props.blocked)
const busy = ref(props.busy)
const busyIndicatorDelay = ref(props.busyIndicatorDelay)
const busyIndicatorSize = ref<Ui5BusyIndicatorSize>(props.busyIndicatorSize)
const busyIndicatorVisible = ref(false)
const useMap = ref(normalizeImageStringProperty('useMap', props.useMap))
const backgroundSize = ref(normalizeImageStringProperty('backgroundSize', props.backgroundSize)!)
const backgroundPosition = ref(normalizeImageStringProperty('backgroundPosition', props.backgroundPosition)!)
const backgroundRepeat = ref(normalizeImageStringProperty('backgroundRepeat', props.backgroundRepeat)!)
function normalizeImageHasPopup(value: unknown): Ui5ImageHasPopup {
  const normalized = value ?? ui5ImageMetadata.getProperty('ariaHasPopup')?.defaultValue ?? 'None'
  if (typeof normalized !== 'string' || !['None', 'Dialog', 'Grid', 'ListBox', 'Menu', 'Tree'].includes(normalized)) {
    const id = props.id || `ui5-image-${instance?.uid ?? 0}`
    throw new Error(`"${String(normalized)}" is of type ${typeof normalized}, expected sap.ui.core.aria.HasPopup for property "ariaHasPopup" of Element sap.m.Image#${id}`)
  }
  return normalized as Ui5ImageHasPopup
}
const ariaHasPopup = ref<Ui5ImageHasPopup>(normalizeImageHasPopup(props.ariaHasPopup))
const labelledBy = ref([...props.ariaLabelledBy])
const describedBy = ref([...props.ariaDescribedBy])
const details = ref([...props.ariaDetails])
const detailBox = shallowRef<Ui5ImageDetailBox | null>(null)
const customDataItems = shallowRef<Ui5CustomData[]>([])
const layoutData = shallowRef<unknown | null>(props.layoutData ?? null)
const dependents = shallowRef<unknown[]>([...props.dependents])
const dragDropConfigs = shallowRef<unknown[]>([...props.dragDropConfig])
const fieldHelpDisplay = shallowRef<Ui5ImageAssociationValue | null>(props.fieldHelpDisplay ?? null)
const styleClasses = ref<string[]>([])
const customDataRevision = ref(0)
const customDataUnsubscribes = new Map<Ui5CustomData, () => void>()
const isActive = ref(false)
const activeTouchPointers = new Set<number>()
const fallbackIndex = ref(-1)
const imageFailed = ref(false)
const suppressNextNativeLoad = ref(false)
const suppressNextNativeError = ref(false)
const backgroundLoadedSrc = ref<string | null>(null)
const inlineSvgMarkup = ref('')
const densityAwareWidth = ref<string | null>(null)
const apiRevision = ref(0)
const listeners: Record<'press' | 'tap' | 'load' | 'error', Array<{ handler: Ui5ImageEventHandler, data?: unknown, listener?: unknown }>> = {
  press: [],
  tap: [],
  load: [],
  error: [],
}
interface RegisteredManagedImageEvent {
  handler: Ui5ImageManagedEventHandler
  data?: unknown
  listener?: unknown
  once: boolean
  originalHandler?: Ui5ImageManagedEventHandler
  originalListener?: unknown
}
const managedEventListeners = new Map<string, RegisteredManagedImageEvent[]>()
const controlId = computed(() => props.id || `ui5-image-${instance?.uid ?? 0}`)
const hasPress = computed(() => Boolean(instance?.vnode.props?.onPress || (apiRevision.value >= 0 && (listeners.press.length > 0 || managedEventListeners.get('press')?.length))))
const hasPointer = computed(() => Boolean(hasPress.value || instance?.vnode.props?.onTap || listeners.tap.length > 0 || managedEventListeners.get('tap')?.length))
const busyOverlaySupported = computed(() => mode.value !== 'Image' || Boolean(detailBox.value))
const busyOverlayVisible = computed(() => busyOverlaySupported.value && busyIndicatorVisible.value)
const controlBlockVisible = computed(() => busyOverlaySupported.value && (blocked.value || busyIndicatorVisible.value))
const busyContainerPosition = computed(() => controlBlockVisible.value ? 'relative' : undefined)
const isDecorative = computed(() => decorative.value && !useMap.value && !hasPress.value)
const focusable = computed(() => hasPress.value || useMap.value || !isDecorative.value)
const renderAriaReferences = computed(() => !decorative.value)
const ariaLabel = computed(() => alt.value || tooltip.value || '')
const source = computed(() => isActive.value && activeSrc.value ? activeSrc.value : src.value || '')

function currentDeviceDensity() {
  const ratio = typeof window === 'undefined' ? 1 : window.devicePixelRatio || 1
  return Math.min(2, Math.max(1, Math.round(ratio * 2) / 2))
}
function densitySrc(value: string, density = currentDeviceDensity()) {
  if (!value || value.startsWith('data:'))
    return value
  if (density === 1)
    return value
  const dot = value.lastIndexOf('.')
  const slash = value.lastIndexOf('/')
  if (dot < 0 || slash > dot)
    return `${value}@${density}`
  return `${value.slice(0, dot)}@${density}${value.slice(dot)}`
}
const fallbackDensities = computed(() => {
  if (!densityAware.value || !source.value || source.value.startsWith('data:'))
    return []
  const density = currentDeviceDensity()
  if (density === 1.5)
    return [2, 1]
  return density === 2 ? [1] : []
})
const renderedDensity = computed(() => {
  if (!densityAware.value || !source.value || source.value.startsWith('data:'))
    return 1
  if (fallbackIndex.value >= 0)
    return fallbackDensities.value[fallbackIndex.value] ?? 1
  return currentDeviceDensity()
})
const renderedSrc = computed(() => densitySrc(source.value, renderedDensity.value))
const useMapValue = computed(() => useMap.value ? (useMap.value.startsWith('#') ? useMap.value : `#${useMap.value}`) : undefined)
const ariaHasPopupValue = computed<'dialog' | 'grid' | 'listbox' | 'menu' | 'tree' | undefined>(() => {
  if (ariaHasPopup.value === 'None')
    return undefined
  const values: Record<Exclude<Ui5ImageProps['ariaHasPopup'], 'None' | undefined>, 'dialog' | 'grid' | 'listbox' | 'menu' | 'tree'> = {
    Dialog: 'dialog',
    Grid: 'grid',
    ListBox: 'listbox',
    Menu: 'menu',
    Tree: 'tree',
  }
  return ariaHasPopup.value ? values[ariaHasPopup.value] : undefined
})
const dimensions = computed(() => ({ width: width.value || undefined, height: height.value || undefined }))
const imageDimensions = computed(() => ({
  width: width.value || densityAwareWidth.value || undefined,
  height: height.value || undefined,
}))
const backgroundStyle = computed(() => mode.value === 'Background'
  ? { ...dimensions.value, backgroundSize: backgroundSize.value, backgroundPosition: backgroundPosition.value, backgroundRepeat: backgroundRepeat.value, backgroundImage: backgroundLoadedSrc.value === renderedSrc.value && renderedSrc.value ? `url("${renderedSrc.value.replace(/"/g, '\\"')}")` : undefined }
  : undefined)
const customDataDomAttributes = computed(() => {
  void customDataRevision.value
  const attributes: Record<string, string> = {}
  if (fieldGroupIds.value.length)
    attributes['data-ui5-field-group-ids'] = fieldGroupIds.value.join(',')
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

watch(() => props.src, value => src.value = normalizeImageStringProperty('src', value))
watch(() => props.visible, value => visible.value = value)
watch(() => props.width, value => width.value = normalizeImageStringProperty('width', value))
watch(() => props.height, value => height.value = normalizeImageStringProperty('height', value))
watch(() => props.decorative, value => decorative.value = normalizeImageBoolean(value, 'decorative'))
watch(() => props.alt, value => alt.value = normalizeImageStringProperty('alt', value))
watch(() => props.tooltip, value => tooltip.value = value)
watch(() => props.activeSrc, value => activeSrc.value = normalizeImageStringProperty('activeSrc', value))
watch(() => props.mode, value => mode.value = normalizeImageMode(value))
watch(() => props.densityAware, value => densityAware.value = normalizeImageBoolean(value, 'densityAware'))
watch(() => props.lazyLoading, value => lazyLoading.value = normalizeImageBoolean(value, 'lazyLoading'))
watch(source, () => {
  fallbackIndex.value = -1
  imageFailed.value = false
  densityAwareWidth.value = null
})
watch(renderedSrc, () => {
  suppressNextNativeLoad.value = false
  suppressNextNativeError.value = false
})
watch(densityAware, () => {
  fallbackIndex.value = -1
  imageFailed.value = false
  densityAwareWidth.value = null
})
watch([mode, src], async ([nextMode, nextSrc], _previous, onCleanup) => {
  inlineSvgMarkup.value = ''
  if (nextMode !== 'InlineSvg' || !nextSrc)
    return

  const controller = new AbortController()
  onCleanup(() => controller.abort())
  try {
    const response = await fetch(nextSrc, { signal: controller.signal, credentials: 'same-origin' })
    if (!response.ok)
      throw new Error(`Unable to load SVG image (${response.status})`)
    const markup = await response.text()
    const sanitizedMarkup = DOMPurify.sanitize(markup, { USE_PROFILES: { svg: true, svgFilters: true } })
    const document = new DOMParser().parseFromString(sanitizedMarkup, 'image/svg+xml')
    const svg = document.documentElement
    if (document.querySelector('parsererror') || svg.localName !== 'svg')
      throw new Error('The image resource does not contain a valid SVG element')

    const scopedIds = new Map<string, string>()
    svg.querySelectorAll('[id]').forEach((element) => {
      const id = element.getAttribute('id')
      if (id) {
        const scopedId = `${controlId.value}--${id}`
        scopedIds.set(id, scopedId)
        element.setAttribute('id', scopedId)
      }
    })
    svg.querySelectorAll('*').forEach((element) => {
      for (const attribute of [...element.attributes]) {
        const value = attribute.value
        if (value.startsWith('#') && scopedIds.has(value.slice(1)))
          element.setAttribute(attribute.name, `#${scopedIds.get(value.slice(1))}`)
        if (value.includes('url(#')) {
          element.setAttribute(attribute.name, value.replace(/url\(#([^)]+)\)/g, (reference, id: string) => `url(#${scopedIds.get(id) ?? id})`))
        }
      }
    })
    inlineSvgMarkup.value = new XMLSerializer().serializeToString(svg)
    fire('load')
  }
  catch (error) {
    if (!(error instanceof DOMException && error.name === 'AbortError'))
      fire('error')
  }
}, { immediate: true })
watch([visible, mode, renderedSrc], ([nextVisible, nextMode, nextSrc], _previous, onCleanup) => {
  backgroundLoadedSrc.value = null
  if (!nextVisible || nextMode !== 'Background' || !nextSrc || typeof window === 'undefined')
    return

  const preloader = new window.Image()
  preloader.onload = () => {
    backgroundLoadedSrc.value = nextSrc
    imageFailed.value = false
    fire('load')
  }
  preloader.onerror = () => onImageError()
  preloader.src = nextSrc
  onCleanup(() => {
    preloader.onload = null
    preloader.onerror = null
  })
}, { immediate: true })
watch(() => props.useMap, value => useMap.value = normalizeImageStringProperty('useMap', value))
watch(() => props.backgroundSize, value => backgroundSize.value = normalizeImageStringProperty('backgroundSize', value)!)
watch(() => props.backgroundPosition, value => backgroundPosition.value = normalizeImageStringProperty('backgroundPosition', value)!)
watch(() => props.backgroundRepeat, value => backgroundRepeat.value = normalizeImageStringProperty('backgroundRepeat', value)!)
watch(() => props.ariaHasPopup, value => ariaHasPopup.value = normalizeImageHasPopup(value))
watch(() => props.ariaLabelledBy, value => labelledBy.value = [...value])
watch(() => props.ariaDescribedBy, value => describedBy.value = [...value])
watch(() => props.ariaDetails, value => details.value = [...value])
watch(() => props.detailBox, value => setDetailBox(value))

let publicApi!: Ui5ImagePublicApi
onBeforeUnmount(() => {
  managedEventListeners.clear()
  for (const [item, unsubscribe] of customDataUnsubscribes) {
    unsubscribe()
    item.setParent(null)
  }
  customDataUnsubscribes.clear()
})
function setVisible(value: boolean) {
  if (visible.value === value)
    return publicApi
  visible.value = value
  emit('update:visible', value)
  return publicApi
}
function makeEvent(type: string, parameters: Record<string, unknown> = {}, allowPreventDefault = false): Ui5ImageManagedEvent {
  const eventParameters = Object.freeze({ ...parameters })
  let defaultPrevented = false
  let bubbleCancelled = false
  return {
    type,
    target: publicApi,
    parameters: eventParameters,
    getId: () => type,
    getSource: () => publicApi,
    getParameter: name => eventParameters[name],
    getParameters: () => eventParameters,
    preventDefault: () => {
      if (allowPreventDefault)
        defaultPrevented = true
    },
    isDefaultPrevented: () => defaultPrevented,
    cancelBubble: () => { bubbleCancelled = true },
    get _bubbleCancelled() { return bubbleCancelled },
    get _defaultPrevented() { return defaultPrevented },
  } as Ui5ImageManagedEvent & { _bubbleCancelled: boolean, _defaultPrevented: boolean }
}
function emitImageEvent(type: Ui5ImageEvent['type'], event: Ui5ImageManagedEvent) {
  if (type === 'press')
    emit('press', event as unknown as Ui5ImageEvent)
  else if (type === 'tap')
    emit('tap', event as unknown as Ui5ImageEvent)
  else if (type === 'load')
    emit('load', event as unknown as Ui5ImageEvent)
  else
    emit('error', event as unknown as Ui5ImageEvent)
}
function notifyManagedEvent(eventId: string, event: Ui5ImageManagedEvent) {
  const entries = [...(managedEventListeners.get(eventId) ?? [])]
  for (const entry of entries) {
    if (entry.once)
      removeManagedEventRegistration(eventId, entry)
    const result = entry.handler.call(entry.listener || publicApi, event, entry.data)
    if (
      result
      && (typeof result === 'object' || typeof result === 'function')
    ) {
      const promise = result as { then?: unknown, catch?: (onRejected: (reason: unknown) => void) => unknown }
      if (typeof promise.then === 'function' && typeof promise.catch === 'function') {
        promise.catch((error) => {
          console.error(`EventProvider.fireEvent: Event Listener for event '${eventId}' failed during execution.`, error)
        })
      }
    }
  }
}
function fire(type: Ui5ImageEvent['type']) {
  const event = makeEvent(type) as Ui5ImageManagedEvent & Ui5ImageEvent
  for (const item of [...listeners[type]]) item.handler.call(item.listener, event, item.data)
  notifyManagedEvent(type, event)
  emitImageEvent(type, event)
  return publicApi
}
function registerManagedEvent(eventId: string, args: unknown[], once: boolean) {
  if (typeof eventId !== 'string' || !eventId)
    throw new TypeError(`EventProvider.${once ? 'attachEventOnce' : 'attachEvent'}: event ID must be a non-empty string`)
  const [dataOrHandler, handlerOrListener, listener] = args
  const hasData = typeof dataOrHandler !== 'function'
  const handler = (hasData ? handlerOrListener : dataOrHandler) as Ui5ImageManagedEventHandler | undefined
  if (typeof handler !== 'function')
    throw new TypeError(`EventProvider.${once ? 'attachEventOnce' : 'attachEvent'}: handler must be a function`)
  const actualListener = hasData ? listener : handlerOrListener
  const registration: RegisteredManagedImageEvent = {
    handler,
    data: hasData ? dataOrHandler : undefined,
    listener: actualListener === publicApi ? undefined : actualListener,
    once,
    ...(once ? { originalHandler: handler, originalListener: actualListener === publicApi ? undefined : actualListener } : {}),
  }
  const registrations = managedEventListeners.get(eventId) ?? []
  registrations.push(registration)
  managedEventListeners.set(eventId, registrations)
  apiRevision.value++
  return publicApi
}
function attachEvent(eventId: string, handler: Ui5ImageManagedEventHandler, listener?: unknown): Ui5ImagePublicApi
function attachEvent(eventId: string, data: unknown, handler: Ui5ImageManagedEventHandler, listener?: unknown): Ui5ImagePublicApi
function attachEvent(eventId: string, ...args: unknown[]) {
  return registerManagedEvent(eventId, args, false)
}
function attachEventOnce(eventId: string, handler: Ui5ImageManagedEventHandler, listener?: unknown): Ui5ImagePublicApi
function attachEventOnce(eventId: string, data: unknown, handler: Ui5ImageManagedEventHandler, listener?: unknown): Ui5ImagePublicApi
function attachEventOnce(eventId: string, ...args: unknown[]) {
  return registerManagedEvent(eventId, args, true)
}
function hasListeners(eventId: string) {
  if (destroyed.value || typeof eventId !== 'string' || !eventId)
    return false
  const imageEvent = Object.hasOwn(listeners, eventId) ? listeners[eventId as keyof typeof listeners] : undefined
  const vueEventHandler = instance?.vnode.props?.[`on${eventId[0]!.toUpperCase()}${eventId.slice(1)}`]
  return Boolean(imageEvent?.length || managedEventListeners.get(eventId)?.length || vueEventHandler)
}
function removeManagedEventRegistration(eventId: string, registration: RegisteredManagedImageEvent) {
  const registrations = managedEventListeners.get(eventId)
  if (!registrations)
    return
  const index = registrations.indexOf(registration)
  if (index >= 0)
    registrations.splice(index, 1)
  if (!registrations.length)
    managedEventListeners.delete(eventId)
  apiRevision.value++
}
function detachEvent(eventId: string, handler: Ui5ImageManagedEventHandler, listener?: unknown) {
  const registrations = managedEventListeners.get(eventId)
  if (!registrations)
    return publicApi
  const context = listener === publicApi ? undefined : listener
  const registration = registrations.find(entry => !entry.once && entry.handler === handler && entry.listener === context)
    ?? registrations.find(entry => entry.once && entry.originalHandler === handler && entry.originalListener === context)
  if (registration)
    removeManagedEventRegistration(eventId, registration)
  return publicApi
}
function fireEvent(eventId: string, parameters: Record<string, unknown> | boolean = {}, allowPreventDefault = false, enableEventBubbling = false): Ui5ImagePublicApi | boolean {
  const parametersAreBoolean = typeof parameters === 'boolean'
  const eventParameters = parametersAreBoolean ? {} : parameters
  const allowDefault = parametersAreBoolean ? parameters : allowPreventDefault
  const enableBubbling = parametersAreBoolean ? allowPreventDefault : enableEventBubbling
  const event = makeEvent(eventId, eventParameters, allowDefault) as Ui5ImageManagedEvent & { _bubbleCancelled: boolean, _defaultPrevented: boolean }
  const imageEvent = Object.hasOwn(listeners, eventId) ? eventId as Ui5ImageEvent['type'] : undefined
  if (imageEvent) {
    for (const item of [...listeners[imageEvent]]) item.handler.call(item.listener, event as unknown as Ui5ImageEvent, item.data)
    emitImageEvent(imageEvent, event)
  }
  notifyManagedEvent(eventId, event)
  if (isManagedObjectEvent(eventId)) {
    if (eventId === 'formatError')
      emit('formatError', event)
    else if (eventId === 'parseError')
      emit('parseError', event)
    else if (eventId === 'validationError')
      emit('validationError', event)
    else if (eventId === 'validationSuccess')
      emit('validationSuccess', event)
    else if (eventId === 'modelContextChange')
      emit('modelContextChange', event)
    else emit('validateFieldGroup', event)
  }
  if (enableBubbling && !event._bubbleCancelled) {
    const parent = getParent() as { fireEvent?: (...args: unknown[]) => unknown } | null
    parent?.fireEvent?.(eventId, eventParameters, allowDefault, true)
  }
  return allowDefault ? !event._defaultPrevented : publicApi
}
function isManagedObjectEvent(eventId: string): eventId is Ui5ImageManagedObjectEventName {
  return eventId === 'formatError' || eventId === 'parseError' || eventId === 'validationError' || eventId === 'validationSuccess' || eventId === 'modelContextChange' || eventId === 'validateFieldGroup'
}
function attachManagedObjectEvent(eventId: Ui5ImageManagedObjectEventName, ...args: Ui5ImageManagedObjectEventArgs) {
  return attachEvent(eventId, ...args as [Ui5ImageManagedEventHandler, unknown?])
}
function detachManagedObjectEvent(eventId: Ui5ImageManagedObjectEventName, handler: Ui5ImageManagedEventHandler, listener?: unknown) {
  return detachEvent(eventId, handler, listener)
}
function fireManagedObjectEvent(eventId: Ui5ImageManagedObjectEventName, parameters: Record<string, unknown> = {}) {
  return fireEvent(eventId, parameters) as Ui5ImagePublicApi
}
function setManagedBindingContext(context: Ui5ModelBindingContext | null | undefined, modelName?: string) {
  const previousContext = modelContext.getBindingContext(modelName)
  modelContext.setBindingContext(context, modelName)
  const nextContext = modelContext.getBindingContext(modelName)
  const contextHasChanged = context && typeof (context as Ui5ModelBindingContext & { hasChanged?: unknown }).hasChanged === 'function'
    && (context as Ui5ModelBindingContext & { hasChanged: () => boolean }).hasChanged()
  if (previousContext !== nextContext || contextHasChanged)
    fireManagedObjectEvent('modelContextChange')
}
function setSrc(value: string | null) {
  value = normalizeImageStringProperty('src', value)
  if (src.value === value)
    return publicApi
  src.value = value
  emit('update:src', value)
  return publicApi
}
function setWidth(value: string | null) {
  value = normalizeImageStringProperty('width', value)
  if (width.value === value)
    return publicApi
  width.value = value
  emit('update:width', value)
  return publicApi
}
function setHeight(value: string | null) {
  value = normalizeImageStringProperty('height', value)
  if (height.value === value)
    return publicApi
  height.value = value
  emit('update:height', value)
  return publicApi
}
function setDecorative(value: boolean | null) {
  const normalized = normalizeImageBoolean(value, 'decorative')
  if (decorative.value === normalized)
    return publicApi
  decorative.value = normalized
  emit('update:decorative', normalized)
  return publicApi
}
function setAlt(value: string | null) {
  value = normalizeImageStringProperty('alt', value)
  if (alt.value === value)
    return publicApi
  alt.value = value
  emit('update:alt', value)
  return publicApi
}
function setTooltip(value: string | null) {
  if (tooltip.value === value)
    return publicApi
  tooltip.value = value
  return publicApi
}
function destroyTooltip() {
  return setTooltip(null)
}
function setActiveSrc(value: string | null) {
  value = normalizeImageStringProperty('activeSrc', value)
  if (activeSrc.value === value)
    return publicApi
  activeSrc.value = value
  emit('update:activeSrc', value)
  return publicApi
}
function setMode(value: Ui5ImageMode | null) {
  const normalized = normalizeImageMode(value)
  if (mode.value === normalized)
    return publicApi
  mode.value = normalized
  emit('update:mode', normalized)
  return publicApi
}
function setLazyLoading(value: boolean | null) {
  const normalized = normalizeImageBoolean(value, 'lazyLoading')
  if (lazyLoading.value === normalized)
    return publicApi
  lazyLoading.value = normalized
  return publicApi
}
function setDensityAware(value: boolean) {
  const normalized = normalizeImageBoolean(value, 'densityAware')
  if (densityAware.value === normalized)
    return publicApi
  densityAware.value = normalized
  return publicApi
}
function setUseMap(value: string | null) {
  value = normalizeImageStringProperty('useMap', value)
  if (useMap.value === value)
    return publicApi
  useMap.value = value
  return publicApi
}
function setBackgroundSize(value: string) {
  value = normalizeImageStringProperty('backgroundSize', value)!
  if (backgroundSize.value === value)
    return publicApi
  backgroundSize.value = value
  return publicApi
}
function setBackgroundPosition(value: string) {
  value = normalizeImageStringProperty('backgroundPosition', value)!
  if (backgroundPosition.value === value)
    return publicApi
  backgroundPosition.value = value
  return publicApi
}
function setBackgroundRepeat(value: string) {
  value = normalizeImageStringProperty('backgroundRepeat', value)!
  if (backgroundRepeat.value === value)
    return publicApi
  backgroundRepeat.value = value
  return publicApi
}
function setAriaHasPopup(value: Ui5ImageHasPopup | null) {
  const normalized = normalizeImageHasPopup(value)
  if (ariaHasPopup.value === normalized)
    return publicApi
  ariaHasPopup.value = normalized
  return publicApi
}
function associationId(value: Ui5ImageAssociationValue): string {
  return typeof value === 'string' ? value : value.getId()
}
function setAssociation(target: typeof labelledBy, values: Ui5ImageAssociationValue[]) {
  target.value = values.map(associationId)
  return publicApi
}
function addAssociation(target: typeof labelledBy, value: Ui5ImageAssociationValue) {
  const id = associationId(value)
  if (!target.value.includes(id))
    target.value.push(id)
  return publicApi
}
function removeAssociation(target: typeof labelledBy, value: number | Ui5ImageAssociationValue): string | null {
  const index = typeof value === 'number' ? value : target.value.indexOf(associationId(value))
  if (index < 0 || index >= target.value.length)
    return null
  return target.value.splice(index, 1)[0] ?? null
}
function setAriaLabelledBy(value: Ui5ImageAssociationValue[]) {
  return setAssociation(labelledBy, value)
}
function addAriaLabelledBy(value: Ui5ImageAssociationValue) {
  return addAssociation(labelledBy, value)
}
function removeAriaLabelledBy(value: number | Ui5ImageAssociationValue) {
  return removeAssociation(labelledBy, value)
}
function removeAllAriaLabelledBy() {
  return labelledBy.value.splice(0)
}
function setAriaDescribedBy(value: Ui5ImageAssociationValue[]) {
  return setAssociation(describedBy, value)
}
function addAriaDescribedBy(value: Ui5ImageAssociationValue) {
  return addAssociation(describedBy, value)
}
function removeAriaDescribedBy(value: number | Ui5ImageAssociationValue) {
  return removeAssociation(describedBy, value)
}
function removeAllAriaDescribedBy() {
  return describedBy.value.splice(0)
}
function setAriaDetails(value: Ui5ImageAssociationValue[]) {
  return setAssociation(details, value)
}
function addAriaDetails(value: Ui5ImageAssociationValue) {
  return addAssociation(details, value)
}
function removeAriaDetails(value: number | Ui5ImageAssociationValue) {
  return removeAssociation(details, value)
}
function removeAllAriaDetails() {
  return details.value.splice(0)
}
function getProperty(name: keyof Ui5ImageProps) {
  if (name === 'fieldGroupIds')
    return getFieldGroupIds()
  if (name === 'blocked')
    return getBlocked()
  if (name === 'busy')
    return getBusy()
  if (name === 'busyIndicatorDelay')
    return getBusyIndicatorDelay()
  if (name === 'busyIndicatorSize')
    return getBusyIndicatorSize()
  if (name === 'customData')
    return customDataItems.value
  if (name === 'visible')
    return visible.value
  if (name === 'src')
    return src.value
  if (name === 'width')
    return width.value
  if (name === 'height')
    return height.value
  if (name === 'decorative')
    return decorative.value
  if (name === 'alt')
    return alt.value
  if (name === 'activeSrc')
    return activeSrc.value ?? ''
  if (name === 'mode')
    return mode.value
  if (name === 'densityAware')
    return densityAware.value
  if (name === 'lazyLoading')
    return lazyLoading.value
  if (name === 'tooltip')
    return tooltip.value
  if (name === 'useMap')
    return useMap.value
  if (name === 'backgroundSize')
    return backgroundSize.value
  if (name === 'backgroundPosition')
    return backgroundPosition.value
  if (name === 'backgroundRepeat')
    return backgroundRepeat.value
  if (name === 'ariaHasPopup')
    return ariaHasPopup.value
  if (name === 'ariaLabelledBy')
    return labelledBy.value
  if (name === 'ariaDescribedBy')
    return describedBy.value
  if (name === 'ariaDetails')
    return details.value
  if (name === 'detailBox')
    return detailBox.value
  return props[name]
}
function setProperty(name: keyof Ui5ImageProps, value: unknown) {
  if (name === 'fieldGroupIds')
    return setFieldGroupIds(value as string[])
  if (name === 'blocked')
    return setBlocked(value as boolean)
  if (name === 'busy')
    return setBusy(value as boolean)
  if (name === 'busyIndicatorDelay')
    return setBusyIndicatorDelay(value as number)
  if (name === 'busyIndicatorSize')
    return setBusyIndicatorSize(value as Ui5BusyIndicatorSize)
  if (name === 'customData') {
    syncCustomData(value as Array<Ui5CustomData | Ui5CustomDataSettings> ?? [])
    emit('update:customData', [...customDataItems.value])
    return publicApi
  }
  if (name === 'visible')
    return setVisible(Boolean(value))
  if (name === 'src')
    return setSrc(value as string | null)
  if (name === 'width')
    return setWidth(value as string | null)
  if (name === 'height')
    return setHeight(value as string | null)
  if (name === 'decorative')
    return setDecorative(value as boolean | null)
  if (name === 'alt')
    return setAlt(value as string | null)
  if (name === 'activeSrc')
    return setActiveSrc(value as string | null)
  if (name === 'mode')
    return setMode(value as Ui5ImageMode)
  if (name === 'densityAware')
    return setDensityAware(value as boolean)
  if (name === 'lazyLoading')
    return setLazyLoading(value as boolean | null)
  if (name === 'tooltip')
    return setTooltip(value as string | null)
  if (name === 'useMap')
    return setUseMap(value as string | null)
  if (name === 'backgroundSize')
    return setBackgroundSize(value as string)
  if (name === 'backgroundPosition')
    return setBackgroundPosition(value as string)
  if (name === 'backgroundRepeat')
    return setBackgroundRepeat(value as string)
  if (name === 'ariaHasPopup')
    return setAriaHasPopup(value as Ui5ImageHasPopup)
  if (name === 'ariaLabelledBy')
    return setAriaLabelledBy(value as Ui5ImageAssociationValue[])
  if (name === 'ariaDescribedBy')
    return setAriaDescribedBy(value as Ui5ImageAssociationValue[])
  if (name === 'ariaDetails')
    return setAriaDetails(value as Ui5ImageAssociationValue[])
  if (name === 'detailBox')
    return setDetailBox(value as Ui5ImageDetailBox | null)
  return publicApi
}
function imagePropertyNames() {
  return new Set([...Object.keys(ui5ImageMetadata.getProperties()), 'visible', 'tooltip'])
}
function bindingPath(modelName: string, path: string) {
  if (path.startsWith('/'))
    return path
  const contextPath = modelContext.getBindingContext(modelName)?.getPath()
  return contextPath ? `${contextPath.replace(/\/$/, '')}/${path}` : path
}
function readModelPath(model: Ui5ModelInstance | undefined, path: string) {
  if (!model)
    return undefined
  const dataModel = model as Ui5ModelInstance & { getProperty?: (path: string) => unknown, getObject?: (path?: string) => unknown }
  if (typeof dataModel.getProperty === 'function')
    return dataModel.getProperty(path)
  if (typeof dataModel.getObject === 'function')
    return dataModel.getObject(path)
  return path.split('/').filter(Boolean).reduce<unknown>((value, key) => value && typeof value === 'object' ? (value as Record<string, unknown>)[key] : undefined, model)
}
function applyBoundProperty(name: string, value: unknown) {
  switch (name) {
    case 'blocked':
      blocked.value = Boolean(value)
      break
    case 'busy':
      busy.value = Boolean(value)
      break
    case 'busyIndicatorDelay':
      busyIndicatorDelay.value = Number(value)
      break
    case 'busyIndicatorSize':
      busyIndicatorSize.value = value as Ui5BusyIndicatorSize
      break
    case 'fieldGroupIds':
      fieldGroupIds.value = [...(value as string[] ?? [])]
      break
    case 'visible':
      visible.value = Boolean(value)
      break
    case 'src':
      src.value = normalizeImageStringProperty('src', value)
      break
    case 'width':
      width.value = normalizeImageStringProperty('width', value)
      break
    case 'height':
      height.value = normalizeImageStringProperty('height', value)
      break
    case 'decorative':
      decorative.value = normalizeImageBoolean(value, 'decorative')
      break
    case 'alt':
      alt.value = normalizeImageStringProperty('alt', value)
      break
    case 'useMap':
      useMap.value = normalizeImageStringProperty('useMap', value)
      break
    case 'densityAware':
      densityAware.value = normalizeImageBoolean(value, 'densityAware')
      break
    case 'activeSrc':
      activeSrc.value = normalizeImageStringProperty('activeSrc', value)
      break
    case 'mode':
      mode.value = normalizeImageMode(value)
      break
    case 'backgroundSize':
      backgroundSize.value = normalizeImageStringProperty('backgroundSize', value)!
      break
    case 'backgroundPosition':
      backgroundPosition.value = normalizeImageStringProperty('backgroundPosition', value)!
      break
    case 'backgroundRepeat':
      backgroundRepeat.value = normalizeImageStringProperty('backgroundRepeat', value)!
      break
    case 'lazyLoading':
      lazyLoading.value = normalizeImageBoolean(value, 'lazyLoading')
      break
    case 'ariaHasPopup':
      ariaHasPopup.value = normalizeImageHasPopup(value)
      break
    case 'tooltip':
      tooltip.value = value == null ? null : String(value)
      break
  }
}
function normalizeBindingInfo(input: Ui5BindingInput): Ui5BindingInfo {
  const info = typeof input === 'string' ? { path: input } : { ...input }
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
function disposePropertyBinding(binding: ActiveImagePropertyBinding) {
  binding.sequence++
  binding.stopModelWatch?.()
  binding.stopContextWatch?.()
  binding.stopValueWatch?.()
  binding.nativeBinding?.detachChange?.(binding.onChange)
  binding.attachedModel?.detachPropertyChange?.(binding.onChange)
  binding.nativeBinding?.destroy?.()
  binding.nativeBinding = undefined
  binding.attachedModel = undefined
}
function bindProperty(name: string, bindingInput: Ui5BindingInput) {
  const metadata = ui5ImageMetadata.getPropertyLikeSetting(name)
  if (!imagePropertyNames().has(name) || !metadata || metadata.bindable === false)
    throw new Error(`Property "${name}" does not exist or cannot be bound on sap.m.Image.`)
  const info = normalizeBindingInfo(bindingInput)
  if (!info.path && !Object.hasOwn(info, 'value'))
    throw new TypeError('A property binding requires a path or a static value.')
  unbindProperty(name, true)
  const modelName = info.model ?? ''
  const active: ActiveImagePropertyBinding = { info, modelName, onChange: () => {}, sequence: 0 }
  const isOneTimeBinding = () => info.mode === 'OneTime'
    || (!info.mode && !info.formatter && active.nativeBinding?.getBindingMode?.() === 'OneTime')
  active.onChange = () => {
    const sequence = ++active.sequence
    const model = modelContext.getModel(modelName)
    const rawValue = active.nativeBinding?.getExternalValue?.() ?? active.nativeBinding?.getValue?.()
      ?? (info.path ? readModelPath(model, bindingPath(modelName, info.path)) : info.value)
    let formatted: unknown
    try {
      formatted = info.formatter ? info.formatter.call(publicApi, rawValue) : rawValue
    }
    catch {
      return
    }
    const apply = (value: unknown) => {
      if (propertyBindings.get(name) === active && active.sequence === sequence)
        applyBoundProperty(name, value)
    }
    if (formatted !== null && (typeof formatted === 'object' || typeof formatted === 'function') && 'then' in formatted && typeof formatted.then === 'function')
      void Promise.resolve(formatted).then(apply, () => undefined)
    else
      apply(formatted)
  }
  const bindToModel = (model: Ui5ModelInstance | undefined) => {
    active.stopValueWatch?.()
    active.stopValueWatch = undefined
    active.nativeBinding?.detachChange?.(active.onChange)
    active.nativeBinding?.destroy?.()
    active.attachedModel?.detachPropertyChange?.(active.onChange)
    active.nativeBinding = undefined
    active.attachedModel = undefined
    if (!model) {
      return
    }
    if (!info.path) {
      active.onChange()
      return
    }
    const bindable = model as Ui5ModelInstance & { bindProperty?: (path: string, context?: unknown, parameters?: Record<string, unknown>) => Ui5BindingHandle, attachPropertyChange?: (handler: () => void) => unknown }
    const parameters = { ...info.parameters, ...(info.mode ? { mode: info.mode } : {}), ...(info.type ? { type: info.type } : {}), ...(info.internalType ? { internalType: info.internalType } : {}) }
    active.nativeBinding = bindable.bindProperty?.(info.path, modelContext.getBindingContext(modelName), Object.keys(parameters).length ? parameters : undefined)
    if (isOneTimeBinding()) {
      active.stopModelWatch?.()
      active.stopModelWatch = undefined
      active.stopContextWatch?.()
      active.stopContextWatch = undefined
      active.onChange()
      return
    }
    active.nativeBinding?.attachChange?.(active.onChange)
    if (!active.nativeBinding && bindable.attachPropertyChange) {
      bindable.attachPropertyChange(active.onChange)
      active.attachedModel = bindable
    }
    if (!active.nativeBinding && !active.attachedModel) {
      active.stopValueWatch = watch(
        () => readModelPath(model, bindingPath(modelName, info.path!)),
        active.onChange,
        { immediate: true, flush: 'sync' },
      )
    }
    else {
      active.onChange()
    }
  }
  propertyBindings.set(name, active)
  if (info.path) {
    active.stopModelWatch = watch(() => modelContext.getModel(modelName), (model) => {
      if (model && isOneTimeBinding()) {
        active.stopModelWatch?.()
        active.stopModelWatch = undefined
      }
      bindToModel(model)
    }, { immediate: true, flush: 'sync' })
    if (info.mode !== 'OneTime') {
      active.stopContextWatch = watch(() => modelContext.getBindingContext(modelName), () => bindToModel(modelContext.getModel(modelName)), { flush: 'sync' })
    }
    if (isOneTimeBinding() && modelContext.getModel(modelName)) {
      active.stopModelWatch?.()
      active.stopModelWatch = undefined
      active.stopContextWatch?.()
      active.stopContextWatch = undefined
    }
  }
  else {
    active.onChange()
  }
  return publicApi
}
function unbindProperty(name: string, suppressReset = false) {
  const active = propertyBindings.get(name)
  if (!active)
    return publicApi
  disposePropertyBinding(active)
  propertyBindings.delete(name)
  if (!suppressReset) {
    const metadata = ui5ImageMetadata.getPropertyLikeSetting(name)
    const defaultValue = metadata && Object.hasOwn(metadata, 'defaultValue')
      ? metadata.defaultValue
      : name === 'tooltip' ? null : undefined
    if (defaultValue !== undefined)
      setProperty(name as keyof Ui5ImageProps, defaultValue)
  }
  return publicApi
}
function getBinding(name: string): Ui5BindingHandle | undefined {
  const active = propertyBindings.get(name)
  if (active) {
    return active.nativeBinding ?? {
      getValue: () => getProperty(name as keyof Ui5ImageProps),
      setValue: value => setProperty(name as keyof Ui5ImageProps, value),
      getPath: () => active.info.path ?? '',
    }
  }
  return aggregationBindings.get(name)?.nativeBinding
}
function getBindingInfo(name: string): Ui5BindingInfo | undefined {
  const active = propertyBindings.get(name)
  if (active)
    return { ...active.info, binding: getBinding(name) }
  const aggregation = aggregationBindings.get(name)
  return aggregation ? { ...aggregation.info, binding: aggregation.nativeBinding } : undefined
}
function isBound(name?: string) {
  return name !== undefined && (propertyBindings.has(name) || aggregationBindings.has(name))
}
function destroyAggregationItems(items: Ui5CustomData[]) {
  for (const item of items)
    item.destroy()
}
function disposeAggregationBinding(binding: ActiveImageAggregationBinding, destroyItems: boolean) {
  binding.requestVersion++
  binding.stopModelWatch?.()
  binding.nativeBinding?.detachChange?.(binding.onChange)
  binding.nativeBinding?.destroy?.()
  binding.nativeBinding = undefined
  if (destroyItems)
    destroyAggregationItems(binding.generatedItems)
  binding.generatedItems = []
}
function createAggregationItem(binding: ActiveImageAggregationBinding, context: Ui5ModelBindingContext, index: number) {
  const id = `${controlId.value}-custom-data-${index}`
  const factory = binding.info.factory
    ?? (typeof binding.info.template === 'function' ? binding.info.template as NonNullable<typeof binding.info.factory> : undefined)
  if (factory) {
    const value = factory(id, context)
    if (!value || typeof value !== 'object')
      throw new TypeError(`Factory for aggregation "customData" must return a CustomData instance or settings object.`)
    return normalizeCustomData(value as Ui5CustomData | Ui5CustomDataSettings)
  }
  const template = binding.info.template
  if (template instanceof Ui5CustomData)
    return new Ui5CustomData({ id, key: template.getKey(), value: template.getValue(), writeToDom: template.getWriteToDom() })
  if (template && typeof template === 'object') {
    const settings = template as Ui5CustomDataSettings
    const resolve = (value: unknown) => {
      if (!value || typeof value !== 'object' || !('path' in value) || typeof value.path !== 'string')
        return value
      const path = value.path.includes('>') ? value.path.slice(value.path.indexOf('>') + 1) : value.path
      return context.getProperty?.(path) ?? context.getObject?.(path)
    }
    return new Ui5CustomData({ id, key: resolve(settings.key) as string | null | undefined, value: resolve(settings.value), writeToDom: settings.writeToDom })
  }
  throw new Error(`Missing template or factory function for aggregation customData of ${publicApi} !`)
}
function updateBoundCustomData(binding: ActiveImageAggregationBinding, contexts: Ui5ModelBindingContext[]) {
  if (aggregationBindings.get('customData') !== binding)
    return
  const items = contexts.map((context, index) => createAggregationItem(binding, context, index))
  for (const item of [...customDataItems.value])
    item.destroy()
  binding.generatedItems = items
  publishCustomData(items)
}
function bindAggregation(name: string, bindingInput: Ui5BindingInput, template?: unknown): Ui5ImagePublicApi {
  const aggregation = ui5ImageMetadata.getAggregation(name)
  if (!aggregation)
    throw new Error(`Aggregation "${name}" does not exist in ${publicApi}.`)
  if (!aggregation.multiple)
    throw new Error(`Binding of single aggregation "${name}" of ${publicApi} is not supported!`)
  if (name !== 'customData')
    throw new Error(`Binding aggregation "${name}" is not supported by sap.m.Image.`)
  const info = normalizeBindingInfo(bindingInput)
  if (template !== undefined && info.template === undefined) {
    if (typeof template === 'function')
      info.factory = template as NonNullable<typeof info.factory>
    else
      info.template = template
  }
  if (!info.path)
    throw new TypeError(`An aggregation binding for "${name}" requires a path.`)
  if (!info.factory && !info.template)
    throw new Error(`Missing template or factory function for aggregation ${name} of ${publicApi} !`)
  unbindAggregation(name)
  const modelName = info.model ?? ''
  const active: ActiveImageAggregationBinding = { info: info as Ui5BindingInfo & { path: string }, modelName, generatedItems: [], requestVersion: 0, onChange: () => {} }
  const bindToModel = (model: Ui5ModelInstance | undefined) => {
    active.nativeBinding?.detachChange?.(active.onChange)
    active.nativeBinding?.destroy?.()
    active.nativeBinding = undefined
    active.requestVersion++
    if (!model)
      return
    const listModel = model as Ui5ModelInstance & {
      version?: string
      bindList?: (...args: unknown[]) => ImageAggregationBinding
      getSizeLimit?: () => number
    }
    if (typeof listModel.bindList !== 'function')
      throw new TypeError(`Model for aggregation "${name}" does not support list binding.`)
    const parentContext = objectBindings.get(modelName)?.binding?.getBoundContext?.() as Ui5ModelBindingContext | undefined
      ?? modelContext.getBindingContext(modelName)
    const parentPath = parentContext?.getPath()
    const path = info.path!.startsWith('/') || !parentPath
      ? info.path!
      : `${parentPath.replace(/\/$/, '')}/${info.path!.replace(/^\/+/, '')}`
    const sorters = info.sorters ?? info.sorter
    active.nativeBinding = listModel.version
      ? listModel.bindList(path, info.parameters ?? {})
      : listModel.bindList(info.path!, parentContext, sorters, info.filters, info.parameters)
    const listBinding = active.nativeBinding
    listBinding.attachChange?.(active.onChange)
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
          updateBoundCustomData(active, contexts)
      }).catch(() => {
        if (version === active.requestVersion && binding === active.nativeBinding)
          updateBoundCustomData(active, binding.getCurrentContexts?.() ?? [])
      })
      return
    }
    updateBoundCustomData(active, binding.getContexts?.(0, length || 100) ?? binding.getCurrentContexts?.() ?? [])
  }
  aggregationBindings.set(name, active)
  active.stopModelWatch = watch(
    () => [modelContext.getModel(modelName), modelContext.getBindingContext(modelName)] as const,
    ([model]) => bindToModel(model),
    { immediate: true, flush: 'sync' },
  )
  return publicApi
}
function unbindAggregation(name: string, suppressReset = false) {
  if (!ui5ImageMetadata.getAggregation(name))
    throw new Error(`Aggregation "${name}" does not exist in ${publicApi}.`)
  const active = aggregationBindings.get(name)
  if (!active)
    return publicApi
  disposeAggregationBinding(active, !suppressReset)
  aggregationBindings.delete(name)
  if (!suppressReset)
    destroyCustomData()
  return publicApi
}
function bindDetailBox(bindingInput: Ui5BindingInput, template?: unknown) {
  return bindAggregation('detailBox', bindingInput, template)
}
function unbindDetailBox(suppressReset?: boolean) {
  return unbindAggregation('detailBox', suppressReset)
}
function normalizeCustomData(value: Ui5CustomData | Ui5CustomDataSettings) {
  const rawValue = toRaw(value)
  return rawValue instanceof Ui5CustomData ? rawValue : new Ui5CustomData(rawValue)
}
function syncCustomData(values: Array<Ui5CustomData | Ui5CustomDataSettings>) {
  for (const [item, unsubscribe] of customDataUnsubscribes) {
    unsubscribe()
    item.setParent(null)
  }
  customDataUnsubscribes.clear()
  customDataItems.value = values.map(normalizeCustomData)
  for (const item of customDataItems.value) {
    item.setParent(publicApi)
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
function getLayoutData() {
  return layoutData.value
}
function setLayoutData(value: unknown | null) {
  setLayoutDataValue(value)
  return publicApi
}
function destroyLayoutData() {
  const current = layoutData.value
  setLayoutDataValue(null)
  if (current && typeof current === 'object')
    (toRaw(current) as { destroy?: () => unknown }).destroy?.()
  return publicApi
}
function getDependents() {
  return [...dependents.value]
}
function addDependent(value: unknown) {
  const item = normalizeManagedChild(value, 'Dependent')
  if (!dependents.value.includes(item))
    setManagedChildren(dependents.value, [...dependents.value, item], 'dependents')
  return publicApi
}
function insertDependent(value: unknown, index: number) {
  const item = normalizeManagedChild(value, 'Dependent')
  const next = dependents.value.filter(existing => existing !== item)
  next.splice(Math.max(0, Math.min(next.length, Math.trunc(index) || 0)), 0, item)
  setManagedChildren(dependents.value, next, 'dependents')
  return publicApi
}
function indexOfDependent(value: unknown) {
  const item = value && typeof value === 'object' ? toRaw(value) : value
  return dependents.value.indexOf(item)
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
  for (const item of removeAllDependents())
    (item as { destroy?: () => unknown }).destroy?.()
  return publicApi
}
function getDragDropConfig() {
  return [...dragDropConfigs.value]
}
function addDragDropConfig(value: unknown) {
  const item = normalizeManagedChild(value, 'DragDropConfig')
  if (!dragDropConfigs.value.includes(item))
    setManagedChildren(dragDropConfigs.value, [...dragDropConfigs.value, item], 'dragDropConfig')
  return publicApi
}
function insertDragDropConfig(value: unknown, index: number) {
  const item = normalizeManagedChild(value, 'DragDropConfig')
  const next = dragDropConfigs.value.filter(existing => existing !== item)
  next.splice(Math.max(0, Math.min(next.length, Math.trunc(index) || 0)), 0, item)
  setManagedChildren(dragDropConfigs.value, next, 'dragDropConfig')
  return publicApi
}
function indexOfDragDropConfig(value: unknown) {
  const item = value && typeof value === 'object' ? toRaw(value) : value
  return dragDropConfigs.value.indexOf(item)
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
  for (const item of removeAllDragDropConfig())
    (item as { destroy?: () => unknown }).destroy?.()
  return publicApi
}
function addCustomData(value: Ui5CustomData | Ui5CustomDataSettings) {
  const item = normalizeCustomData(value)
  publishCustomData([...customDataItems.value.filter(existing => existing !== item), item])
  return publicApi
}
function insertCustomData(value: Ui5CustomData | Ui5CustomDataSettings, index: number) {
  const item = normalizeCustomData(value)
  const next = customDataItems.value.filter(existing => existing !== item)
  next.splice(Math.max(0, Math.min(next.length, Math.trunc(index) || 0)), 0, item)
  publishCustomData(next)
  return publicApi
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
  for (const item of [...customDataItems.value])
    item.destroy()
  return publicApi
}
function setData(key: string, value: unknown, writeToDom = false) {
  const existing = customDataItems.value.find(item => item.getKey() === key)
  if (value === null) {
    if (existing)
      removeCustomData(existing)
    return publicApi
  }
  if (existing) {
    existing.setValue(value)
    existing.setWriteToDom(writeToDom)
    return publicApi
  }
  return addCustomData({ key, value, writeToDom })
}
function data(...args: unknown[]): Record<string, unknown> | unknown | null | Ui5ImagePublicApi {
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
      return publicApi
    }
    if (typeof argument === 'string') {
      const item = customDataItems.value.find(candidate => candidate.getKey() === argument)
      return item ? item.getValue() : null
    }
    if (argument && typeof argument === 'object' && !Array.isArray(argument)) {
      for (const [key, value] of Object.entries(argument))
        setData(key, value)
      return publicApi
    }
    throw new TypeError(`When data() is called with one argument, this argument must be a string, an object or null, but is ${typeof argument}:${String(argument)} (on UI Element with ID '${controlId.value}')`)
  }
  if ((args.length === 2 || args.length === 3) && typeof args[0] === 'string')
    return setData(args[0], args[1], args.length === 3 ? Boolean(args[2]) : false)
  throw new TypeError(`data() may only be called with 0-3 arguments (on UI Element with ID '${controlId.value}')`)
}
function disposeObjectBinding(binding: ActiveImageObjectBinding) {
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
  const active: ActiveImageObjectBinding = { info, modelName, parentContext, onChange: () => {} }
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
    const nativeParentContext = (parentContext as Ui5ModelBindingContext & Ui5BindingHandle | undefined)?.getBoundContext?.() ?? parentContext
    const nativeBinding = nativeModel.bindContext?.(info.path!, nativeParentContext, info.parameters)
      ?? nativeModel.bindObject?.(info.path!, nativeParentContext, info.parameters)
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
        if (nativeContext?.getProperty)
          return nativeContext.getProperty(relativePath)
        return context.getObject?.(relativePath)
      },
    }
    const adapter: Ui5BindingHandle = nativeBinding ?? {
      getPath: () => resolvedPath,
      getBoundContext: () => context,
      getObject: relativePath => context.getObject?.(relativePath),
      getValue: () => context.getObject?.(),
      destroy: () => undefined,
    }
    active.context = context
    active.binding = adapter
    adapter.attachChange?.(active.onChange)
    active.onChange()
  }
  objectBindings.set(modelName, active)
  active.stopModelWatch = watch(() => modelContext.getModel(modelName), bindToModel, { immediate: true, flush: 'sync' })
  return publicApi
}
function unbindObject(modelName?: string) {
  const key = modelName ?? ''
  const active = objectBindings.get(key)
  if (active)
    disposeObjectBinding(active)
  objectBindings.delete(key)
  setManagedBindingContext(undefined, key)
  return publicApi
}
function getObjectBinding(modelName?: string) {
  return objectBindings.get(modelName ?? '')?.binding
}
function setBindingContext(context: Ui5ModelBindingContext | null | undefined, modelName?: string) {
  const key = modelName ?? ''
  const active = objectBindings.get(key)
  if (active && active.context !== context) {
    disposeObjectBinding(active)
    objectBindings.delete(key)
  }
  setManagedBindingContext(context, key)
  return publicApi
}
function getFocusDomRef() {
  return surface.value ?? root.value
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
function setManagedChildParent(value: unknown, parent: Ui5ImagePublicApi | null, aggregation = 'layoutData') {
  if (!value || typeof value !== 'object')
    return
  const child = toRaw(value) as { getParent?: () => unknown, setParent?: (parent: unknown, aggregationName?: string, suppressInvalidate?: boolean) => unknown }
  const currentParent = child.getParent?.()
  if (parent && currentParent && currentParent !== parent)
    throw new Error(`${aggregation === 'layoutData' ? 'LayoutData' : aggregation === 'dragDropConfig' ? 'DragDropConfig' : 'Dependent'} already belongs to another parent`)
  if (!parent && currentParent !== publicApi)
    return
  child.setParent?.(parent, parent ? aggregation : undefined, true)
}
function normalizeManagedChild(value: unknown, type: 'Dependent' | 'DragDropConfig') {
  if (!value || typeof value !== 'object')
    throw new TypeError(`${type} for ${publicApi} must be an object`)
  return toRaw(value)
}
function setLayoutDataValue(value: unknown | null) {
  if (value !== null && typeof value !== 'object')
    throw new TypeError(`LayoutData for ${publicApi} must be an object or null`)
  const next = value && typeof value === 'object' ? toRaw(value) : value
  if (next === layoutData.value)
    return
  setManagedChildParent(layoutData.value, null)
  layoutData.value = next
  if (publicApi)
    setManagedChildParent(next, publicApi)
  emit('update:layoutData', next)
}
function setManagedChildren(current: unknown[], values: unknown[], aggregation: 'dependents' | 'dragDropConfig') {
  const type = aggregation === 'dependents' ? 'Dependent' : 'DragDropConfig'
  const next = [...new Set(values.map(value => normalizeManagedChild(value, type)))]
  for (const item of next) {
    const parent = (item as { getParent?: () => unknown }).getParent?.()
    if (parent && parent !== publicApi && !current.includes(item))
      throw new Error(`${type} already belongs to another parent`)
  }
  for (const item of current)
    setManagedChildParent(item, null, aggregation)
  if (aggregation === 'dependents')
    dependents.value = next
  else
    dragDropConfigs.value = next
  for (const item of next)
    setManagedChildParent(item, publicApi, aggregation)
  if (aggregation === 'dependents')
    emit('update:dependents', [...next])
  else
    emit('update:dragDropConfig', [...next])
}
function setFieldHelpDisplay(value: Ui5ImageAssociationValue | null) {
  if (value !== null && typeof value !== 'string' && (typeof value !== 'object' || typeof value.getId !== 'function'))
    throw new TypeError('sap.ui.core.Element fieldHelpDisplay must be an element, ID, or null')
  fieldHelpDisplay.value = value
  emit('update:fieldHelpDisplay', typeof value === 'string' ? value : value?.getId() ?? null)
  return publicApi
}
function getFieldHelpDisplay() {
  return typeof fieldHelpDisplay.value === 'string' ? fieldHelpDisplay.value : fieldHelpDisplay.value?.getId() ?? null
}
function getImageAggregation(name: string): unknown {
  switch (name) {
    case 'detailBox': return detailBox.value
    case 'tooltip': return tooltip.value
    case 'customData': return getCustomData()
    case 'layoutData': return getLayoutData()
    case 'dependents': return getDependents()
    case 'dragDropConfig': return getDragDropConfig()
    default: return undefined
  }
}
function findAggregatedObjects(recursive = false, condition?: (value: unknown) => boolean, includeBindingTemplates = false) {
  interface AggregationOwner {
    getId?: () => string
    getMetadata?: () => { getAllAggregations?: () => Record<string, { multiple?: boolean }> }
    getAggregation?: (name: string, defaultValue?: unknown) => unknown
    getBindingInfo?: (name: string) => { template?: unknown } | undefined
  }
  const results: unknown[] = []
  const visited = new Set<unknown>([publicApi])
  let visit: (owner: AggregationOwner) => void
  const visitChild = (child: unknown) => {
    if (!child || (typeof child !== 'object' && typeof child !== 'function') || typeof (child as AggregationOwner).getId !== 'function')
      return
    if (!condition || condition(child))
      results.push(child)
    if (recursive && !visited.has(child)) {
      visited.add(child)
      visit(child as AggregationOwner)
    }
  }
  visit = (owner) => {
    const aggregations = owner.getMetadata?.().getAllAggregations?.() ?? {}
    for (const [name, metadata] of Object.entries(aggregations)) {
      if (includeBindingTemplates)
        visitChild(owner.getBindingInfo?.(name)?.template)
      const value = owner === publicApi
        ? getImageAggregation(name)
        : owner.getAggregation?.(name, metadata.multiple ? [] : undefined)
      for (const child of Array.isArray(value) ? value : [value])
        visitChild(child)
    }
  }
  visit(publicApi as unknown as Parameters<typeof visit>[0])
  return results
}
function findElements(recursive = false, condition?: (value: unknown) => boolean, includeBindingTemplates = false) {
  return findAggregatedObjects(recursive, condition, includeBindingTemplates)
}
function getControlsByFieldGroupId(ids?: string | string[]): Ui5FieldGroupControlHandle[] {
  const expected = typeof ids === 'string' ? (ids ? ids.split(',') : []) : ids
  const descendants = root.value?.querySelectorAll<HTMLElement>('[data-ui5-field-group-ids]') ?? []
  return [...descendants].flatMap((element) => {
    const getFieldGroupIds = () => element.dataset.ui5FieldGroupIds?.split(',') ?? []
    const groups = getFieldGroupIds()
    if (Array.isArray(expected) && !expected.every(id => groups.includes(id)))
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
function getControlsByFieldGroup(ids?: string | string[]) {
  return getControlsByFieldGroupId(ids)
}
function getFieldGroupIds() {
  return [...fieldGroupIds.value]
}
function getBlocked() {
  return blocked.value
}
function setBlocked(value: boolean) {
  if (typeof value !== 'boolean')
    throw new TypeError('Property "blocked" of sap.m.Image must be a boolean')
  if (blocked.value === value)
    return publicApi
  blocked.value = value
  emit('update:blocked', value)
  return publicApi
}
function getBusy() {
  return busy.value
}
function setBusy(value: boolean) {
  const next = Boolean(value)
  if (busy.value === next)
    return publicApi
  busy.value = next
  emit('update:busy', next)
  return publicApi
}
function getBusyIndicatorDelay() {
  return busyIndicatorDelay.value
}
function setBusyIndicatorDelay(value: number) {
  if (!Number.isInteger(value))
    throw new TypeError('Property "busyIndicatorDelay" of sap.m.Image must be an integer')
  if (busyIndicatorDelay.value === value)
    return publicApi
  busyIndicatorDelay.value = value
  emit('update:busyIndicatorDelay', value)
  return publicApi
}
function getBusyIndicatorSize() {
  return busyIndicatorSize.value
}
function setBusyIndicatorSize(value: Ui5BusyIndicatorSize) {
  if (!['Auto', 'Large', 'Medium', 'Section', 'Small'].includes(value))
    throw new TypeError('Property "busyIndicatorSize" of sap.m.Image must be a valid sap.ui.core.BusyIndicatorSize')
  if (busyIndicatorSize.value === value)
    return publicApi
  busyIndicatorSize.value = value
  emit('update:busyIndicatorSize', value)
  return publicApi
}
function setFieldGroupIds(ids: string[]) {
  const next = [...ids]
  if (next.length === fieldGroupIds.value.length && next.every((id, index) => id === fieldGroupIds.value[index]))
    return publicApi
  fieldGroupIds.value = next
  emit('update:fieldGroupIds', [...next])
  return publicApi
}
function checkFieldGroupIds(ids?: string | string[]) {
  const expected = typeof ids === 'string' ? (ids ? ids.split(',') : []) : ids
  if (Array.isArray(expected))
    return expected.every(id => fieldGroupIds.value.includes(id))
  return !expected && fieldGroupIds.value.length > 0
}
function triggerValidateFieldGroup(ids: string[]) {
  return fireEvent('validateFieldGroup', { fieldGroupIds: [...ids] }, false, true) as Ui5ImagePublicApi
}
function fireValidateFieldGroup(parameters: { fieldGroupIds: string[] }) {
  return triggerValidateFieldGroup(parameters.fieldGroupIds)
}
function onFocusout(event: FocusEvent) {
  if (fieldGroupIds.value.length) {
    const target = event.relatedTarget instanceof Element
      ? event.relatedTarget.closest<HTMLElement>('[data-ui5-field-group-ids]')
      : null
    const targetGroups = target?.dataset.ui5FieldGroupIds?.split(',') ?? []
    const leavingGroups = fieldGroupIds.value.filter(group => !targetGroups.includes(group))
    if (leavingGroups.length)
      triggerValidateFieldGroup(leavingGroups)
  }
}
function normalizedBrowserEventNames(eventType: string) {
  return eventType.trim().split(/\s+/).filter(Boolean).map(name => name.split('.')[0] ?? '').filter(Boolean)
}
function bindBrowserEvent(element: HTMLElement, binding: ImageBrowserEventBinding) {
  for (const name of binding.eventNames)
    element.addEventListener(name, binding.proxy)
}
function unbindBrowserEvent(element: HTMLElement, binding: ImageBrowserEventBinding) {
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
function attachBrowserEvent(eventType: string, handler: Ui5ImageBrowserEventHandler, listener?: unknown) {
  if (typeof eventType !== 'string' || !eventType || typeof handler !== 'function')
    return publicApi
  const eventNames = normalizedBrowserEventNames(eventType)
  if (!eventNames.length)
    return publicApi
  const context = listener || publicApi
  const proxy = handler.bind(context) as EventListener
  const binding = { eventType, eventNames, handler, listener: context, proxy }
  browserEventBindings.push(binding)
  if (root.value && root.value !== browserEventElement)
    rebindBrowserEvents(root.value)
  else if (browserEventElement)
    bindBrowserEvent(browserEventElement, binding)
  return publicApi
}
function attachEventDelegate(registration: ImageEventDelegateRegistration, element = root.value) {
  if (!element)
    return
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
function detachEventDelegate(registration: ImageEventDelegateRegistration, element = root.value) {
  for (const { type, handler } of registration.nativeListeners)
    element?.removeEventListener(type, handler)
  registration.nativeListeners.length = 0
}
function rebindEventDelegates(element: HTMLElement | null) {
  if (eventDelegateElement === element)
    return
  for (const registration of eventDelegateRegistrations) {
    detachEventDelegate(registration, eventDelegateElement)
  }
  eventDelegateElement = element
  for (const registration of eventDelegateRegistrations)
    attachEventDelegate(registration, element)
}
function addEventDelegate(delegate: Ui5EventDelegate, listener?: unknown) {
  if (!delegate || typeof delegate !== 'object')
    throw new TypeError('An event delegate object is required.')
  removeEventDelegate(delegate)
  const registration: ImageEventDelegateRegistration = { delegate, listener: listener ?? delegate, nativeListeners: [] }
  eventDelegateRegistrations.push(registration)
  if (eventDelegateElement === root.value)
    attachEventDelegate(registration, root.value)
  else
    rebindEventDelegates(root.value)
  return publicApi
}
function removeEventDelegate(delegate: Ui5EventDelegate) {
  for (let index = eventDelegateRegistrations.length - 1; index >= 0; index--) {
    const registration = eventDelegateRegistrations[index]!
    if (registration.delegate !== delegate)
      continue
    detachEventDelegate(registration, eventDelegateElement)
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
function detachBrowserEvent(eventType: string, handler: Ui5ImageBrowserEventHandler, listener?: unknown) {
  if (typeof eventType !== 'string' || !eventType || typeof handler !== 'function')
    return publicApi
  const context = listener || publicApi
  for (let index = browserEventBindings.length - 1; index >= 0; index--) {
    const binding = browserEventBindings[index]
    if (binding?.eventType !== eventType || binding.handler !== handler || binding.listener !== context)
      continue
    if (browserEventElement)
      unbindBrowserEvent(browserEventElement, binding)
    browserEventBindings.splice(index, 1)
  }
  return publicApi
}
watch(root, (element) => {
  rebindBrowserEvents(element)
  rebindEventDelegates(element)
}, { flush: 'post' })
onBeforeUpdate(() => notifyEventDelegates('onBeforeRendering'))
onUpdated(() => notifyEventDelegates('onAfterRendering'))
function getOriginInfo(propertyName: string) {
  const value = getProperty(propertyName as keyof Ui5ImageProps)
  if (!(value instanceof String))
    return null
  const originInfo = (value as unknown as { originInfo?: unknown }).originInfo
  return originInfo ? originInfo as { source: string, locale: string } : null
}
function applySettings(settings: Record<string, unknown> | null | undefined, _scope?: unknown) {
  if (!settings)
    return publicApi

  for (const [name, value] of Object.entries(settings)) {
    if (name === 'id') {
      if (value != null && String(value) !== controlId.value)
        throw new Error('The id setting cannot be changed after the Vue component is mounted.')
    }
    else if (name === 'models') {
      if (value && typeof value === 'object') {
        const model = value as { bindProperty?: unknown }
        if (typeof model.bindProperty === 'function') {
          publicApi.setModel(value as Ui5ModelInstance)
        }
        else {
          for (const [modelName, entry] of Object.entries(value))
            publicApi.setModel(entry as Ui5ModelInstance, modelName === 'undefined' ? undefined : modelName)
        }
      }
    }
    else if (name === 'bindingContexts') {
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
    }
    else if (name === 'objectBindings') {
      if (value == null) {
        continue
      }
      if (typeof value === 'string' || (value && typeof value === 'object' && 'path' in value)) {
        bindObject(value as Ui5BindingInput)
      }
      else if (value && typeof value === 'object') {
        for (const [modelName, entry] of Object.entries(value))
          bindObject({ ...(entry as Record<string, unknown>), model: modelName === 'undefined' ? undefined : modelName } as Ui5BindingInput)
      }
      else {
        throw new TypeError('objectBindings must be a binding path or binding info object')
      }
    }
    else if (ui5ImageMetadata.hasProperty(name)) {
      if (value && typeof value === 'object' && 'path' in value)
        bindProperty(name, value as Ui5BindingInput)
      else
        setProperty(name as keyof Ui5ImageProps, value)
    }
    else if (ui5ImageMetadata.hasAggregation(name)) {
      const aggregation = ui5ImageMetadata.getManagedAggregation(name)
      if (value && typeof value === 'object' && ('path' in value || aggregation?.altTypes?.length)) {
        if (aggregation?.altTypes?.length)
          bindProperty(name, value as Ui5BindingInput)
        else
          bindAggregation(name, value as Ui5BindingInput)
      }
      else {
        if (aggregation?.multiple) {
          const entries = Array.isArray(value) ? value : [value]
          if (name === 'customData')
            entries.forEach(entry => addCustomData(entry as Ui5CustomData | Ui5CustomDataSettings))
          else if (name === 'dependents')
            entries.forEach(entry => addDependent(entry))
          else if (name === 'dragDropConfig')
            entries.forEach(entry => addDragDropConfig(entry))
          else
            throw new Error(`Aggregation "${name}" does not have a supported mutator on sap.m.Image.`)
        }
        else {
          setAggregation(name as 'detailBox' | 'tooltip' | 'layoutData', value)
        }
      }
    }
    else if (ui5ImageMetadata.hasAssociation(name)) {
      if (name === 'fieldHelpDisplay') {
        setFieldHelpDisplay(value as Ui5ImageAssociationValue | null)
        continue
      }
      const values = Array.isArray(value) ? value : [value]
      for (const entry of values) {
        if (name === 'ariaLabelledBy')
          addAriaLabelledBy(entry as Ui5ImageAssociationValue)
        else if (name === 'ariaDescribedBy')
          addAriaDescribedBy(entry as Ui5ImageAssociationValue)
        else
          addAriaDetails(entry as Ui5ImageAssociationValue)
      }
    }
    else if (ui5ImageMetadata.hasEvent(name)) {
      if (!Object.hasOwn(listeners, name)) {
        if (typeof value === 'function') {
          attachEvent(name, value as Ui5ImageManagedEventHandler)
        }
        else if (Array.isArray(value)) {
          const registrations = Array.isArray(value[0]) ? value as unknown[][] : [value]
          for (const registration of registrations)
            attachEvent(name, ...registration as [unknown, Ui5ImageManagedEventHandler, unknown?])
        }
        else {
          throw new TypeError(`Event setting "${name}" must be a handler or listener tuple`)
        }
      }
      else if (typeof value === 'function') {
        attach(name as keyof typeof listeners, value as Ui5ImageEventHandler)
      }
      else if (Array.isArray(value)) {
        const registrations = Array.isArray(value[0]) ? value as unknown[][] : [value]
        for (const registration of registrations) {
          const [first, second, third] = registration
          if (typeof first === 'function')
            attach(name as keyof typeof listeners, first, second)
          else if (typeof second === 'function')
            attach(name as keyof typeof listeners, first, second, third)
        }
      }
      else {
        throw new TypeError(`Event setting "${name}" must be a handler or listener tuple`)
      }
    }
    else {
      throw new Error(`Unknown setting "${name}" on sap.m.Image.`)
    }
  }
  return publicApi
}
function prop(name: string): unknown
function prop(name: string, value: unknown): unknown
function prop(name: string, ...values: [unknown?]): unknown {
  if (!ui5ImageMetadata.getProperty(name))
    return undefined
  return values.length ? setProperty(name as keyof Ui5ImageProps, values[0]) : getProperty(name as keyof Ui5ImageProps)
}
let cloneSequence = 0
function cloneManagedChild(value: unknown, suffix: string) {
  const child = value as { clone?: (idSuffix?: string) => unknown } | null
  return typeof child?.clone === 'function' ? child.clone(suffix) : value
}
function clone(idSuffix?: string, _localIds?: string[], options?: Ui5ImageCloneOptions) {
  if (!instance?.type)
    throw new Error('The Vue component type is unavailable for cloning.')
  const suffix = idSuffix || `clone-${++cloneSequence}`
  const cloneProps: Record<string, unknown> = { id: `${controlId.value}-${suffix}` }
  if (styleClasses.value.length)
    cloneProps.class = [...styleClasses.value]
  cloneProps.onVnodeMounted = (vnode: { component?: { exposed?: unknown } }) => {
    const cloneApi = vnode.component?.exposed as Ui5ImagePublicApi | undefined
    if (!cloneApi)
      return
    cloneApi.allowTextSelection(textSelectionAllowed.value)
    for (const binding of browserEventBindings) {
      cloneApi.attachBrowserEvent(
        binding.eventType,
        binding.handler,
        binding.listener === publicApi ? undefined : binding.listener,
      )
    }
  }
  for (const name of Object.keys(ui5ImageMetadata.getAllProperties()))
    cloneProps[name] = getProperty(name as keyof Ui5ImageProps)
  const cloneChildren = !options || options.cloneChildren === true
  if (cloneChildren) {
    cloneProps.detailBox = cloneManagedChild(detailBox.value, suffix)
    cloneProps.tooltip = cloneManagedChild(tooltip.value, suffix)
    cloneProps.layoutData = cloneManagedChild(layoutData.value, suffix)
    cloneProps.dependents = dependents.value.map(item => cloneManagedChild(item, suffix))
    cloneProps.dragDropConfig = dragDropConfigs.value.map(item => cloneManagedChild(item, suffix))
    cloneProps.customData = customDataItems.value.map(item => new Ui5CustomData({ key: item.getKey(), value: item.getValue(), writeToDom: item.getWriteToDom() }))
    cloneProps.fieldHelpDisplay = fieldHelpDisplay.value
  }
  else {
    Object.assign(cloneProps, { detailBox: null, tooltip: null, layoutData: null, dependents: [], dragDropConfig: [], customData: [], fieldHelpDisplay: null })
  }
  return h(instance.type, { ...cloneProps, id: `${controlId.value}-${suffix}` })
}
function placeAt(reference: string | Element | { getDomRef: () => Element | null }, position: 'first' | 'last' | 'only' | number = 'last') {
  const target = typeof reference === 'string'
    ? typeof document === 'undefined' ? null : document.getElementById(reference)
    : typeof reference === 'object' && reference !== null && 'getDomRef' in reference && typeof reference.getDomRef === 'function'
      ? reference.getDomRef()
      : reference as Element
  const element = root.value
  if (!target || !element)
    throw new Error(`placeAt() requires a mounted image and an existing DOM target for ${publicApi}.`)
  if (target === element || element.contains(target))
    throw new Error(`placeAt() target must not be the image or its descendant for ${publicApi}.`)
  void nextTick(() => {
    if (!root.value)
      return
    if (position === 'only') {
      for (const child of [...target.children]) {
        if (child !== root.value)
          child.remove()
      }
      target.appendChild(root.value)
    }
    else if (position === 'first') {
      target.insertBefore(root.value, [...target.children].find(child => child !== root.value) ?? null)
    }
    else if (typeof position === 'number' && Number.isInteger(position)) {
      const siblings = [...target.children].filter(child => child !== root.value)
      target.insertBefore(root.value, siblings[Math.max(0, Math.min(position, siblings.length))] ?? null)
    }
    else {
      target.appendChild(root.value)
    }
  })
  return publicApi
}
function destroy() {
  if (destroyed.value)
    return publicApi
  destroyed.value = true
  root.value?.remove()
  root.value = null
  surface.value = null
  clearTimeout(busyIndicatorTimer)
  destroyDetailBox()
  destroyTooltip()
  destroyLayoutData()
  destroyDependents()
  destroyDragDropConfig()
  destroyCustomData()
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
  for (const type of Object.keys(listeners) as Array<keyof typeof listeners>)
    listeners[type].splice(0)
  rebindBrowserEvents(null)
  browserEventBindings.splice(0)
  rebindEventDelegates(null)
  eventDelegateRegistrations.splice(0)
  modelContext.setModel(undefined)
  return publicApi
}
function getAccessibilityInfo() {
  if (isDecorative.value)
    return null
  return {
    role: hasPress.value ? 'button' as const : 'img' as const,
    type: getUi5ImageAccessibilityMessage(hasPress.value ? 'ACC_CTR_TYPE_BUTTON' : 'ACC_CTR_TYPE_IMAGE'),
    description: ariaLabel.value,
    focusable: hasPress.value,
  }
}
function focus(focusInfo?: Ui5ImageFocusInfo) {
  getFocusDomRef()?.focus(focusInfo)
}
function isFocusable() {
  const target = getFocusDomRef()
  if (!target || !target.isConnected || target.tabIndex < 0)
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
function getFormDoNotAdjustWidth(): true {
  return true
}
function allowTextSelection(allow: boolean) {
  textSelectionAllowed.value = allow
  return publicApi
}
function onSelectStart(event: Event) {
  if (!textSelectionAllowed.value) {
    event.preventDefault()
    event.stopPropagation()
  }
}
function firePress() {
  return fire('press')
}
function fireTap() {
  return fire('tap')
}
function fireLoad() {
  return fire('load')
}
function fireError() {
  return fire('error')
}
function attach(type: keyof typeof listeners, handlerOrData: Ui5ImageEventHandler | unknown, dataOrHandler?: unknown, listener?: unknown) {
  const handler = typeof handlerOrData === 'function' ? handlerOrData as Ui5ImageEventHandler : dataOrHandler as Ui5ImageEventHandler
  const data = typeof handlerOrData === 'function' ? undefined : handlerOrData
  const context = (typeof handlerOrData === 'function' ? dataOrHandler : listener) ?? publicApi
  listeners[type].push({ handler, data, listener: context })
  apiRevision.value++
  return publicApi
}
function detach(type: keyof typeof listeners, handler: Ui5ImageEventHandler, listener?: unknown) {
  const context = listener ?? publicApi
  const index = listeners[type].findIndex(item => item.handler === handler && item.listener === context)
  if (index >= 0)
    listeners[type].splice(index, 1)
  apiRevision.value++
  return publicApi
}
function setDetailBox(value: Ui5ImageDetailBox | null) {
  if (detailBox.value === value)
    return publicApi
  const previous = detailBox.value
  if (previous?.open)
    detach('press', previous.open as Ui5ImageEventHandler, previous)
  detailBox.value = value
  if (value?.open)
    attach('press', value.open as Ui5ImageEventHandler, value)
  return publicApi
}
function destroyDetailBox() {
  const previous = detailBox.value
  setDetailBox(null)
  previous?.destroy?.()
  return publicApi
}
function getAggregation(name: 'detailBox' | 'tooltip' | 'customData' | 'layoutData' | 'dependents' | 'dragDropConfig'): unknown {
  switch (name) {
    case 'detailBox': return detailBox.value
    case 'tooltip': return tooltip.value || ''
    case 'customData': return getCustomData()
    case 'layoutData': return getLayoutData()
    case 'dependents': return getDependents()
    case 'dragDropConfig': return getDragDropConfig()
  }
}
function setAggregation(name: 'detailBox' | 'tooltip' | 'customData' | 'layoutData' | 'dependents' | 'dragDropConfig', value: unknown) {
  switch (name) {
    case 'detailBox': return setDetailBox(value as Ui5ImageDetailBox | null)
    case 'tooltip': return setTooltip(value as string | null)
    case 'customData': return setProperty('customData', value)
    case 'layoutData': return setLayoutData(value)
    case 'dependents':
      if (!Array.isArray(value))
        throw new TypeError('Aggregation "dependents" of sap.m.Image must be an array')
      setManagedChildren(dependents.value, value, 'dependents')
      return publicApi
    case 'dragDropConfig':
      if (!Array.isArray(value))
        throw new TypeError('Aggregation "dragDropConfig" of sap.m.Image must be an array')
      setManagedChildren(dragDropConfigs.value, value, 'dragDropConfig')
      return publicApi
  }
}
function destroyAggregation(name: 'detailBox' | 'tooltip' | 'customData' | 'layoutData' | 'dependents' | 'dragDropConfig') {
  if (name === 'detailBox')
    return destroyDetailBox()
  if (name === 'customData')
    return destroyCustomData()
  if (name === 'tooltip')
    setTooltip(null)
  else if (name === 'layoutData')
    destroyLayoutData()
  else if (name === 'dependents')
    destroyDependents()
  else
    destroyDragDropConfig()
  return publicApi
}
function onClick() {
  fire('tap')
  fire('press')
}
function onPointerDown(event: PointerEvent) {
  if (event.pointerType !== 'touch' || !activeSrc.value)
    return
  activeTouchPointers.add(event.pointerId)
  isActive.value = true
}
function onPointerEnd(event: PointerEvent) {
  if (event.pointerType !== 'touch' || !activeTouchPointers.delete(event.pointerId))
    return
  if (activeTouchPointers.size === 0) {
    isActive.value = false
    imageFailed.value = false
  }
}
function onImageLoad(event: Event) {
  if (suppressNextNativeLoad.value) {
    suppressNextNativeLoad.value = false
    return
  }
  imageFailed.value = false
  const image = event.currentTarget as HTMLImageElement | null
  const density = renderedDensity.value
  if (image && density > 1 && !width.value && !height.value) {
    const bounds = image.getBoundingClientRect()
    const renderedWidth = Math.round(bounds.width)
    const renderedHeight = Math.round(bounds.height)
    if (renderedWidth === image.naturalWidth && renderedHeight === image.naturalHeight)
      densityAwareWidth.value = `${renderedWidth / density}px`
  }
  fire('load')
}
function onImageError() {
  if (suppressNextNativeError.value) {
    suppressNextNativeError.value = false
    return
  }
  const nextIndex = fallbackIndex.value + 1
  if (nextIndex < fallbackDensities.value.length) {
    fallbackIndex.value = nextIndex
    return
  }
  imageFailed.value = true
  fire('error')
}
onMounted(() => {
  notifyEventDelegates('onAfterRendering')
  if (mode.value !== 'Image')
    return
  const image = (detailBox.value ? surface.value : root.value) as HTMLImageElement | null
  if (!image?.complete)
    return
  if (image.naturalWidth > 0) {
    onImageLoad({ currentTarget: image } as unknown as Event)
    suppressNextNativeLoad.value = true
  }
  else {
    onImageError()
    suppressNextNativeError.value = true
  }
})
function onKeydown(event: KeyboardEvent) {
  if (!hasPress.value)
    return
  if (event.key === ' ') {
    event.preventDefault()
  }
}
function onKeyup(event: KeyboardEvent) {
  if (event.key === 'Enter' && !event.shiftKey && !event.altKey && !event.ctrlKey && fieldGroupIds.value.length)
    triggerValidateFieldGroup(fieldGroupIds.value)
  if (hasPress.value && (event.key === ' ' || event.key === 'Enter')) {
    fire('press')
    event.stopPropagation()
  }
}

const styleClassApi = createUi5ControlStyleClassApi(
  () => styleClasses.value,
  classes => styleClasses.value = classes,
  () => root.value,
  () => publicApi,
)

publicApi = {
  getId: () => controlId.value,
  findAggregatedObjects,
  findElements,
  destroy,
  clone,
  placeAt,
  prop,
  getControlsByFieldGroup,
  getIdForLabel: () => controlId.value,
  getParent,
  getControlsByFieldGroupId,
  getFieldGroupIds,
  setFieldGroupIds,
  checkFieldGroupIds,
  getBlocked,
  setBlocked,
  getBusy,
  setBusy,
  isBusy: getBusy,
  getBusyIndicatorDelay,
  setBusyIndicatorDelay,
  getBusyIndicatorSize,
  setBusyIndicatorSize,
  getOriginInfo,
  ...styleClassApi,
  attachBrowserEvent,
  detachBrowserEvent,
  addEventDelegate,
  removeEventDelegate,
  applySettings,
  attachEvent,
  attachEventOnce,
  detachEvent,
  hasListeners,
  fireEvent,
  attachFormatError: (...args: Ui5ImageManagedObjectEventArgs) => attachManagedObjectEvent('formatError', ...args),
  detachFormatError: (handler: Ui5ImageManagedEventHandler, listener?: unknown) => detachManagedObjectEvent('formatError', handler, listener),
  fireFormatError: (parameters?: Record<string, unknown>) => fireManagedObjectEvent('formatError', parameters),
  attachParseError: (...args: Ui5ImageManagedObjectEventArgs) => attachManagedObjectEvent('parseError', ...args),
  detachParseError: (handler: Ui5ImageManagedEventHandler, listener?: unknown) => detachManagedObjectEvent('parseError', handler, listener),
  fireParseError: (parameters?: Record<string, unknown>) => fireManagedObjectEvent('parseError', parameters),
  attachValidationError: (...args: Ui5ImageManagedObjectEventArgs) => attachManagedObjectEvent('validationError', ...args),
  detachValidationError: (handler: Ui5ImageManagedEventHandler, listener?: unknown) => detachManagedObjectEvent('validationError', handler, listener),
  fireValidationError: (parameters?: Record<string, unknown>) => fireManagedObjectEvent('validationError', parameters),
  attachValidationSuccess: (...args: Ui5ImageManagedObjectEventArgs) => attachManagedObjectEvent('validationSuccess', ...args),
  detachValidationSuccess: (handler: Ui5ImageManagedEventHandler, listener?: unknown) => detachManagedObjectEvent('validationSuccess', handler, listener),
  fireValidationSuccess: (parameters?: Record<string, unknown>) => fireManagedObjectEvent('validationSuccess', parameters),
  attachModelContextChange: (...args: Ui5ImageManagedObjectEventArgs) => attachManagedObjectEvent('modelContextChange', ...args),
  detachModelContextChange: (handler: Ui5ImageManagedEventHandler, listener?: unknown) => detachManagedObjectEvent('modelContextChange', handler, listener),
  fireModelContextChange: () => fireManagedObjectEvent('modelContextChange'),
  attachValidateFieldGroup: (...args: Ui5ImageManagedObjectEventArgs) => attachManagedObjectEvent('validateFieldGroup', ...args),
  detachValidateFieldGroup: (handler: Ui5ImageManagedEventHandler, listener?: unknown) => detachManagedObjectEvent('validateFieldGroup', handler, listener),
  fireValidateFieldGroup,
  triggerValidateFieldGroup,
  getDomRef: () => root.value,
  getInterface: () => publicApi,
  isDestroyed: () => destroyed.value,
  getVisible: () => visible.value,
  setVisible,
  allowTextSelection,
  getMetadata: () => ui5ImageMetadata as Ui5ManagedObjectMetadata,
  isA: name => ui5ImageMetadata.isA(name),
  toString: () => `Control sap.m.Image#${controlId.value}`,
  getModel: (modelName?: string) => modelContext.getModel(modelName),
  setModel(model: Ui5ModelInstance | null | undefined, modelName?: string) {
    const normalizedName = modelName === undefined || modelName === '' || modelName === 'default' ? '' : modelName
    const ownModels = modelContext.getOwnModels()
    const hadOwnModel = ownModels.has(normalizedName)
    const changed = model == null ? hadOwnModel : ownModels.get(normalizedName) !== model
    modelContext.setModel(model, modelName)
    if (changed)
      fireManagedObjectEvent('modelContextChange')
    return publicApi
  },
  hasModel: (modelName?: string) => modelContext.hasModel(modelName),
  getOwnModels: () => modelContext.getOwnModels(),
  getBindingContext: (modelName?: string) => modelContext.getBindingContext(modelName),
  setBindingContext,
  getBindingContextPath: (modelName?: string) => modelContext.getBindingContext(modelName)?.getPath(),
  bindObject,
  unbindObject,
  getObjectBinding,
  bindContext: bindObject,
  unbindContext: unbindObject,
  bindElement: bindObject,
  unbindElement: unbindObject,
  getElementBinding: getObjectBinding,
  bindProperty,
  unbindProperty,
  bindAggregation,
  unbindAggregation,
  bindDetailBox,
  unbindDetailBox,
  getCustomData,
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
  addCustomData,
  insertCustomData,
  indexOfCustomData,
  removeCustomData,
  removeAllCustomData,
  destroyCustomData,
  data: data as Ui5ImagePublicApi['data'],
  getBinding,
  getBindingInfo,
  isBound,
  getSrc: () => src.value,
  setSrc,
  getWidth: () => width.value,
  setWidth,
  getHeight: () => height.value,
  setHeight,
  getDecorative: () => decorative.value,
  setDecorative,
  getAlt: () => alt.value,
  setAlt,
  getTooltip: () => tooltip.value,
  setTooltip,
  getTooltip_AsString: () => tooltip.value ?? undefined,
  getTooltip_Text: () => tooltip.value,
  destroyTooltip,
  getFieldHelpDisplay,
  setFieldHelpDisplay,
  getActiveSrc: () => activeSrc.value || '',
  setActiveSrc,
  getDensityAware: () => densityAware.value,
  setDensityAware,
  getMode: () => mode.value,
  setMode,
  getLazyLoading: () => lazyLoading.value,
  setLazyLoading,
  getUseMap: () => useMap.value,
  setUseMap,
  getBackgroundSize: () => backgroundSize.value,
  setBackgroundSize,
  getBackgroundPosition: () => backgroundPosition.value,
  setBackgroundPosition,
  getBackgroundRepeat: () => backgroundRepeat.value,
  setBackgroundRepeat,
  getAriaHasPopup: () => ariaHasPopup.value,
  setAriaHasPopup,
  getAriaLabelledBy: () => [...labelledBy.value],
  addAriaLabelledBy,
  removeAriaLabelledBy,
  removeAllAriaLabelledBy,
  getAriaDescribedBy: () => [...describedBy.value],
  addAriaDescribedBy,
  removeAriaDescribedBy,
  removeAllAriaDescribedBy,
  getAriaDetails: () => [...details.value],
  addAriaDetails,
  removeAriaDetails,
  removeAllAriaDetails,
  getDetailBox: () => detailBox.value,
  setDetailBox,
  destroyDetailBox,
  getAggregation,
  setAggregation,
  destroyAggregation,
  getProperty,
  setProperty,
  getFocusDomRef,
  getAccessibilityInfo,
  focus,
  isFocusable,
  getFormDoNotAdjustWidth,
  firePress,
  fireTap,
  fireLoad,
  fireError,
  attachPress: ((handlerOrData: Ui5ImageEventHandler | unknown, handlerOrListener?: Ui5ImageEventHandler | unknown, listener?: unknown) => attach('press', handlerOrData, handlerOrListener, listener)) as Ui5ImagePublicApi['attachPress'],
  detachPress: (handler, listener) => detach('press', handler, listener),
  attachTap: ((handlerOrData: Ui5ImageEventHandler | unknown, handlerOrListener?: Ui5ImageEventHandler | unknown, listener?: unknown) => attach('tap', handlerOrData, handlerOrListener, listener)) as Ui5ImagePublicApi['attachTap'],
  detachTap: (handler, listener) => detach('tap', handler, listener),
  attachLoad: ((handlerOrData: Ui5ImageEventHandler | unknown, handlerOrListener?: Ui5ImageEventHandler | unknown, listener?: unknown) => attach('load', handlerOrData, handlerOrListener, listener)) as Ui5ImagePublicApi['attachLoad'],
  detachLoad: (handler, listener) => detach('load', handler, listener),
  attachError: ((handlerOrData: Ui5ImageEventHandler | unknown, handlerOrListener?: Ui5ImageEventHandler | unknown, listener?: unknown) => attach('error', handlerOrData, handlerOrListener, listener)) as Ui5ImagePublicApi['attachError'],
  detachError: (handler, listener) => detach('error', handler, listener),
} as Ui5ImagePublicApi

watch(() => props.customData, value => syncCustomData(value ?? []), { immediate: true })
watch(() => props.layoutData, value => setLayoutDataValue(value ?? null))
watch(() => props.dependents, value => setManagedChildren(dependents.value, value ?? [], 'dependents'))
watch(() => props.dragDropConfig, value => setManagedChildren(dragDropConfigs.value, value ?? [], 'dragDropConfig'))
watch(() => props.fieldHelpDisplay, value => fieldHelpDisplay.value = value ?? null)
watch(() => props.fieldGroupIds, value => fieldGroupIds.value = [...(value ?? [])])
watch(() => props.blocked, value => blocked.value = value)
watch(() => props.busy, value => busy.value = value)
watch(() => props.busyIndicatorDelay, value => busyIndicatorDelay.value = value)
watch(() => props.busyIndicatorSize, value => busyIndicatorSize.value = value)
watch([busy, busyIndicatorDelay, visible, mode, detailBox], ([isBusy, delay, isVisible, currentMode, currentDetailBox]) => {
  clearTimeout(busyIndicatorTimer)
  busyIndicatorTimer = undefined
  busyIndicatorVisible.value = false
  if (!isBusy || !isVisible || (currentMode === 'Image' && !currentDetailBox))
    return
  const showIndicator = () => busyIndicatorVisible.value = true
  if (delay <= 0)
    showIndicator()
  else
    busyIndicatorTimer = setTimeout(showIndicator, delay)
}, { immediate: true })
setDetailBox(props.detailBox)
setManagedChildParent(layoutData.value, publicApi)
setManagedChildren(dependents.value, props.dependents, 'dependents')
setManagedChildren(dragDropConfigs.value, props.dragDropConfig, 'dragDropConfig')

onBeforeUnmount(destroy)
withUi5ManagedObjectFallbacks(publicApi, ui5ImageMetadata, { instance: getCurrentInstance() })
defineExpose(publicApi)
</script>

<template>
  <span v-if="!destroyed && !visible" :id="`sap-ui-invisible-${controlId}`" :data-sap-ui="`sap-ui-invisible-${controlId}`" aria-hidden="true" class="sapUiHiddenPlaceholder" />
  <span v-else-if="!destroyed && detailBox" :id="controlId" ref="root" v-bind="{ ...$attrs, ...customDataDomAttributes }" class="sapMLightBoxImage" :class="[{ sapUiLocalBusy: busyOverlayVisible }, styleClasses]" :aria-busy="busyOverlayVisible || undefined" :style="{ position: busyContainerPosition }" @focusout="onFocusout" @selectstart="onSelectStart">
    <span class="sapMLightBoxMagnifyingGlass" />
    <span v-if="mode === 'Background'" :id="`${controlId}-inner`" ref="surface" class="sapMImg" :class="{ sapMImgFocusable: focusable, sapMPointer: hasPointer, sapMNoImg: imageFailed }" :style="backgroundStyle" :role="hasPress ? 'button' : (isDecorative ? 'presentation' : undefined)" :aria-hidden="isDecorative ? 'true' : undefined" :aria-label="ariaLabel || undefined" :aria-labelledby="renderAriaReferences && labelledBy.length ? labelledBy.join(' ') : undefined" :aria-describedby="renderAriaReferences && describedBy.length ? describedBy.join(' ') : undefined" :aria-details="renderAriaReferences && details.length ? details.join(' ') : undefined" :aria-haspopup="ariaHasPopupValue" :tabindex="hasPress ? 0 : undefined" :title="tooltip || undefined" @click="onClick" @keydown="onKeydown" @keyup="onKeyup" @pointerdown="onPointerDown" @pointerup="onPointerEnd" @pointercancel="onPointerEnd" />
    <div v-else-if="mode === 'InlineSvg'" :id="`${controlId}-inner`" ref="surface" class="sapMImg" :class="{ sapMImgFocusable: focusable, sapMPointer: hasPointer }" :style="dimensions" :role="hasPress ? 'button' : (isDecorative ? 'presentation' : undefined)" :aria-hidden="isDecorative ? 'true' : undefined" :aria-label="ariaLabel || undefined" :aria-labelledby="renderAriaReferences && labelledBy.length ? labelledBy.join(' ') : undefined" :aria-describedby="renderAriaReferences && describedBy.length ? describedBy.join(' ') : undefined" :aria-details="renderAriaReferences && details.length ? details.join(' ') : undefined" :aria-haspopup="ariaHasPopupValue" :tabindex="hasPress ? 0 : undefined" :title="tooltip || undefined" @click="onClick" @keydown="onKeydown" @keyup="onKeyup" @pointerdown="onPointerDown" @pointerup="onPointerEnd" @pointercancel="onPointerEnd" v-html="inlineSvgMarkup" />
    <img v-else :id="`${controlId}-inner`" ref="surface" class="sapMImg" :class="{ sapMImgFocusable: focusable, sapMPointer: hasPointer, sapMNoImg: imageFailed && !(alt && !isDecorative) }" :src="renderedSrc || undefined" :alt="isDecorative ? '' : (alt || tooltip || undefined)" :aria-hidden="isDecorative ? 'true' : undefined" :aria-label="ariaLabel || undefined" :aria-labelledby="renderAriaReferences && labelledBy.length ? labelledBy.join(' ') : undefined" :aria-describedby="renderAriaReferences && describedBy.length ? describedBy.join(' ') : undefined" :aria-details="renderAriaReferences && details.length ? details.join(' ') : undefined" :aria-haspopup="ariaHasPopupValue" :usemap="useMapValue" :loading="lazyLoading ? 'lazy' : undefined" :role="hasPress ? 'button' : (isDecorative ? 'presentation' : undefined)" :tabindex="hasPress ? 0 : undefined" :style="imageDimensions" :title="tooltip || undefined" @click="onClick" @keydown="onKeydown" @keyup="onKeyup" @pointerdown="onPointerDown" @pointerup="onPointerEnd" @pointercancel="onPointerEnd" @load="onImageLoad" @error="onImageError">
    <div v-if="controlBlockVisible" class="sapUiBlockLayer sapUiBlockLayerOnly" aria-hidden="true" />
    <Ui5LocalBusyIndicator v-if="busyIndicatorVisible" :size="busyIndicatorSize" />
  </span>
  <span v-else-if="!destroyed && mode === 'Background'" :id="controlId" ref="root" v-bind="{ ...$attrs, ...customDataDomAttributes }" class="sapMImg" :class="[{ sapMImgFocusable: focusable, sapMPointer: hasPointer, sapMNoImg: imageFailed, sapUiLocalBusy: busyOverlayVisible }, styleClasses]" :style="{ ...backgroundStyle, position: busyContainerPosition }" :aria-busy="busyOverlayVisible || undefined" :role="hasPress ? 'button' : (isDecorative ? 'presentation' : undefined)" :aria-hidden="isDecorative ? 'true' : undefined" :aria-label="ariaLabel || undefined" :aria-labelledby="renderAriaReferences && labelledBy.length ? labelledBy.join(' ') : undefined" :aria-describedby="renderAriaReferences && describedBy.length ? describedBy.join(' ') : undefined" :aria-details="renderAriaReferences && details.length ? details.join(' ') : undefined" :aria-haspopup="ariaHasPopupValue" :tabindex="hasPress ? 0 : undefined" :title="tooltip || undefined" @focusout="onFocusout" @selectstart="onSelectStart" @click="onClick" @keydown="onKeydown" @keyup="onKeyup" @pointerdown="onPointerDown" @pointerup="onPointerEnd" @pointercancel="onPointerEnd"> <div v-if="controlBlockVisible" class="sapUiBlockLayer sapUiBlockLayerOnly" aria-hidden="true" /> <Ui5LocalBusyIndicator v-if="busyIndicatorVisible" :size="busyIndicatorSize" /> </span>
  <div v-else-if="!destroyed && mode === 'InlineSvg'" :id="controlId" ref="root" v-bind="{ ...$attrs, ...customDataDomAttributes }" class="sapMImg" :class="[{ sapMImgFocusable: focusable, sapMPointer: hasPointer, sapUiLocalBusy: busyOverlayVisible }, styleClasses]" :style="{ ...dimensions, position: busyContainerPosition }" :aria-busy="busyOverlayVisible || undefined" :role="hasPress ? 'button' : (isDecorative ? 'presentation' : undefined)" :aria-hidden="isDecorative ? 'true' : undefined" :aria-label="ariaLabel || undefined" :aria-labelledby="renderAriaReferences && labelledBy.length ? labelledBy.join(' ') : undefined" :aria-describedby="renderAriaReferences && describedBy.length ? describedBy.join(' ') : undefined" :aria-details="renderAriaReferences && details.length ? details.join(' ') : undefined" :aria-haspopup="ariaHasPopupValue" :tabindex="hasPress ? 0 : undefined" :title="tooltip || undefined" @focusout="onFocusout" @selectstart="onSelectStart" @click="onClick" @keydown="onKeydown" @keyup="onKeyup" @pointerdown="onPointerDown" @pointerup="onPointerEnd" @pointercancel="onPointerEnd">
    <span style="display: contents" v-html="inlineSvgMarkup" /> <div v-if="controlBlockVisible" class="sapUiBlockLayer sapUiBlockLayerOnly" aria-hidden="true" /> <Ui5LocalBusyIndicator v-if="busyIndicatorVisible" :size="busyIndicatorSize" />
  </div>
  <img v-else-if="!destroyed" :id="controlId" ref="root" v-bind="{ ...$attrs, ...customDataDomAttributes }" class="sapMImg" :class="[{ sapMImgFocusable: focusable, sapMPointer: hasPointer, sapMNoImg: imageFailed && !(alt && !isDecorative) }, styleClasses]" :src="renderedSrc || undefined" :alt="isDecorative ? '' : (alt || tooltip || undefined)" :aria-hidden="isDecorative ? 'true' : undefined" :aria-label="ariaLabel || undefined" :aria-labelledby="renderAriaReferences && labelledBy.length ? labelledBy.join(' ') : undefined" :aria-describedby="renderAriaReferences && describedBy.length ? describedBy.join(' ') : undefined" :aria-details="renderAriaReferences && details.length ? details.join(' ') : undefined" :aria-haspopup="ariaHasPopupValue" :usemap="useMapValue" :loading="lazyLoading ? 'lazy' : undefined" :role="hasPress ? 'button' : (isDecorative ? 'presentation' : undefined)" :tabindex="hasPress ? 0 : undefined" :style="{ ...imageDimensions, ...($attrs.style as object || {}) }" :title="tooltip || undefined" @focusout="onFocusout" @selectstart="onSelectStart" @click="onClick" @keydown="onKeydown" @keyup="onKeyup" @pointerdown="onPointerDown" @pointerup="onPointerEnd" @pointercancel="onPointerEnd" @load="onImageLoad" @error="onImageError">
</template>
