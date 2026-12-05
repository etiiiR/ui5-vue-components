<script setup lang="ts">
import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { Ui5CustomDataSettings } from './ui5CustomData'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5IllustrationAssociationValue, Ui5IllustrationBrowserEventHandler, Ui5IllustrationCloneOptions, Ui5IllustrationEvent, Ui5IllustrationEventHandler, Ui5IllustrationManagedObjectEventArguments, Ui5IllustrationManagedObjectEventName, Ui5IllustrationProperty, Ui5IllustrationProps, Ui5IllustrationPublicApi } from './ui5Illustration'
import type { Ui5BindingHandle, Ui5BindingInfo, Ui5BindingInput, Ui5FieldGroupControlHandle } from './ui5InputBase'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import { useUi5ModelContext } from '@ui5-vue/core/ui5ModelContext'
import { computed, getCurrentInstance, h, nextTick, onBeforeUnmount, onBeforeUpdate, onMounted, onUpdated, ref, shallowRef, toRaw, useId, watch } from 'vue'
import { Ui5CustomData as Ui5CustomDataClass } from './ui5CustomData'
import { getTooltipAsString, getTooltipText } from './ui5ElementTooltip'
import { associationId, resolveIllustrationAssetId } from './ui5Illustration'
import { ui5IllustrationMetadata } from './ui5IllustrationMetadata'
import Ui5LocalBusyIndicator from './Ui5LocalBusyIndicator.vue'
import { useUi5LocalBusyIndicatorTexts } from './ui5LocalBusyIndicatorMessages'
import { withUi5ManagedObjectFallbacks } from './ui5ManagedObjectFallbacks'
import '../../../src/styles/illustration.css'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5IllustrationProps>(), {
  id: undefined,
  visible: true,
  blocked: false,
  busy: false,
  busyIndicatorDelay: 1000,
  busyIndicatorSize: 'Medium',
  set: null,
  media: null,
  type: null,
  decorative: false,
  dependents: () => [],
  dragDropConfig: () => [],
  ariaLabelledBy: () => [],
  ariaDescribedBy: () => [],
  fieldHelpDisplay: null,
  assetPath: 'https://sdk.openui5.org/1.153.0/resources/sap/m/themes/base/illustrations/',
  tooltip: null,
})

const emit = defineEmits<{
  'update:set': [value: string | null]
  'update:visible': [value: boolean]
  'update:blocked': [value: boolean]
  'update:busy': [value: boolean]
  'update:busyIndicatorDelay': [value: number]
  'update:busyIndicatorSize': [value: 'Auto' | 'Large' | 'Medium' | 'Section' | 'Small']
  'update:media': [value: string | null]
  'update:type': [value: string | null]
  'update:decorative': [value: boolean]
  'update:ariaLabelledBy': [value: Ui5IllustrationAssociationValue[]]
  'update:ariaDescribedBy': [value: Ui5IllustrationAssociationValue[]]
  'update:fieldHelpDisplay': [value: Ui5IllustrationAssociationValue | null]
  'update:tooltip': [value: Ui5ElementTooltip]
  'update:fieldGroupIds': [value: string[]]
  'update:customData': [value: Ui5CustomDataClass[]]
  'update:layoutData': [value: unknown | null]
  'update:dependents': [value: unknown[]]
  'update:dragDropConfig': [value: unknown[]]
  'assetLoadFailed': [id: string]
}>()

const { label: busyLabel, valueText: busyValueText } = useUi5LocalBusyIndicatorTexts()

const root = ref<SVGSVGElement | null>(null)
const instance = getCurrentInstance()
let api!: Ui5IllustrationPublicApi
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-illustration-${generatedId}`)
const visible = ref(props.visible)
const blocked = ref(props.blocked)
const busy = ref(props.busy)
const busyIndicatorDelay = ref(props.busyIndicatorDelay)
const busyIndicatorSize = ref(props.busyIndicatorSize)
const tooltip = shallowRef<Ui5ElementTooltip>(props.tooltip ?? null)
const customDataItems = shallowRef<Ui5CustomDataClass[]>([])
const customDataRevision = ref(0)
const customDataUnsubscribes = new Map<Ui5CustomDataClass, () => void>()
const layoutData = shallowRef<unknown | null>(props.layoutData && typeof props.layoutData === 'object' ? toRaw(props.layoutData) : props.layoutData ?? null)
const dependents = shallowRef<unknown[]>([])
const dragDropConfig = shallowRef<unknown[]>([])
const fieldGroupIds = ref([...(props.fieldGroupIds ?? [])])
const modelContext = useUi5ModelContext()
const illustrationSet = ref(normalizeIllustrationProperty('set', props.set) as string)
const media = ref(normalizeIllustrationProperty('media', props.media) as string)
const type = ref(normalizeIllustrationProperty('type', props.type) as string)
const decorative = ref(props.decorative)
const textSelectionAllowed = ref(true)
const symbolId = computed(() => illustrationSet.value && media.value && type.value ? resolveIllustrationAssetId(illustrationSet.value, media.value, type.value) : '')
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
const labelIds = ref(props.ariaLabelledBy.map(associationId))
const descriptionIds = ref(props.ariaDescribedBy.map(associationId))
const fieldHelpDisplay = shallowRef<Ui5IllustrationAssociationValue | null>(props.fieldHelpDisplay)
const styleClasses = ref<string[]>([])
const busyIndicatorVisible = ref(false)
let busyIndicatorTimer: ReturnType<typeof setTimeout> | undefined
let requestGeneration = 0
let cloneSequence = 0
const destroyed = ref(false)
const eventListeners = new Map<string, Array<{ handler: Ui5IllustrationEventHandler, data?: unknown, listener?: unknown, once: boolean, originalHandler?: Ui5IllustrationEventHandler, originalListener?: unknown }>>()
interface IllustrationEventDelegateRegistration {
  delegate: Record<string, unknown>
  listener: unknown
  nativeListeners: Array<{ type: string, handler: EventListener }>
}
const eventDelegates: IllustrationEventDelegateRegistration[] = []
let eventDelegateElement: SVGSVGElement | null = null
interface IllustrationBrowserEventBinding {
  eventType: string
  eventNames: string[]
  handler: Ui5IllustrationBrowserEventHandler
  listener: unknown
  proxy: EventListener
}
interface ActiveIllustrationObjectBinding {
  info: Ui5BindingInfo
  modelName: string
  parentContext?: Ui5ModelBindingContext | null
  binding?: Ui5BindingHandle
  context?: Ui5ModelBindingContext
  onChange: () => void
  stopModelWatch?: () => void
}
interface ActiveIllustrationPropertyBinding {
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
interface ActiveIllustrationAggregationBinding {
  info: Ui5BindingInfo & { path: string }
  modelName: string
  binding?: Ui5BindingHandle
  generatedItems: unknown[]
  stopWatch?: () => void
  requestVersion: number
  onChange: () => void
}
const browserEventBindings: IllustrationBrowserEventBinding[] = []
let browserEventElement: SVGSVGElement | null = null
const objectBindings = new Map<string, ActiveIllustrationObjectBinding>()
const propertyBindings = new Map<string, ActiveIllustrationPropertyBinding>()
const aggregationBindings = new Map<string, ActiveIllustrationAggregationBinding>()

watch(() => props.ariaLabelledBy, (values) => {
  labelIds.value = values.map(associationId)
})
watch(() => props.visible, value => visible.value = value ?? true)
watch(() => props.blocked, value => blocked.value = value ?? false)
watch(() => props.busy, value => busy.value = value ?? false)
watch(() => props.busyIndicatorDelay, value => busyIndicatorDelay.value = value ?? 1000)
watch(() => props.busyIndicatorSize, value => busyIndicatorSize.value = value ?? 'Medium')
watch(() => props.tooltip, value => tooltip.value = value ?? null)
watch(() => props.customData, value => syncCustomData(value ?? []), { immediate: true })
watch(() => props.layoutData, value => setLayoutDataValue(value ?? null))
watch(() => props.dependents, value => syncDependents(value ?? []), { immediate: true })
watch(() => props.dragDropConfig, value => syncDragDropConfig(value ?? []), { immediate: true })
watch(() => props.fieldGroupIds, value => fieldGroupIds.value = [...(value ?? [])])
watch(() => props.ariaDescribedBy, (values) => {
  descriptionIds.value = values.map(associationId)
})
watch(() => props.fieldHelpDisplay, value => fieldHelpDisplay.value = value ?? null)
watch(() => props.set, value => illustrationSet.value = normalizeIllustrationProperty('set', value) as string)
watch(() => props.media, value => media.value = normalizeIllustrationProperty('media', value) as string)
watch(() => props.type, value => type.value = normalizeIllustrationProperty('type', value) as string)
watch(() => props.decorative, value => decorative.value = value)

watch([busy, busyIndicatorDelay], ([isBusy, delay]) => {
  if (busyIndicatorTimer) {
    clearTimeout(busyIndicatorTimer)
    busyIndicatorTimer = undefined
  }
  if (!isBusy) {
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
    if (busy.value)
      busyIndicatorVisible.value = true
  }, delay)
}, { immediate: true })

const loadedSymbols = new Map<string, Promise<void>>()
const svgNamespace = 'http://www.w3.org/2000/svg'

function importSvgAsset(node: Node): Node {
  if (node.nodeType !== Node.ELEMENT_NODE)
    return document.importNode(node, false)
  const element = node as Element
  const namespace = element.namespaceURI || svgNamespace
  const clone = document.createElementNS(namespace, element.nodeName)
  for (const attribute of [...element.attributes]) {
    if (attribute.namespaceURI)
      clone.setAttributeNS(attribute.namespaceURI, attribute.name, attribute.value)
    else
      clone.setAttribute(attribute.name, attribute.value)
  }
  for (const child of [...element.childNodes])
    clone.append(importSvgAsset(child))
  return clone
}

function loadSharedPatterns(): Promise<void> {
  const id = 'sapIllus-Patterns'
  let pending = loadedSymbols.get(id)
  if (!pending) {
    pending = fetch(`${props.assetPath.replace(/\/$/, '')}/${id}.svg`).then(async (response) => {
      if (!response.ok)
        throw new Error(`Illustration asset ${id} could not be loaded (${response.status}).`)
      const doc = new DOMParser().parseFromString(await response.text(), 'image/svg+xml')
      const svg = doc.documentElement
      const defs = svg.querySelector('defs')
      if (svg.localName !== 'svg' || !defs || doc.querySelector('parsererror'))
        throw new Error(`Illustration asset ${id} is not valid SVG.`)
      ensurePool().append(importSvgAsset(svg))
    }).catch((error: unknown) => {
      loadedSymbols.delete(id)
      console.error(error)
    })
    loadedSymbols.set(id, pending)
  }
  return pending
}

function ensurePool(): HTMLDivElement {
  let pool = document.getElementById('sap-ui-illustration-pool') as HTMLDivElement | null
  if (!pool) {
    pool = document.createElement('div')
    pool.id = 'sap-ui-illustration-pool'
    pool.setAttribute('aria-hidden', 'true')
    pool.style.position = 'absolute'
    pool.style.width = '0'
    pool.style.height = '0'
    pool.style.overflow = 'hidden'
    document.body.append(pool)
  }
  return pool
}

async function loadSymbol(): Promise<void> {
  const generation = ++requestGeneration
  if (!symbolId.value || typeof document === 'undefined')
    return
  const id = symbolId.value
  let pending = loadedSymbols.get(id)
  if (!pending) {
    pending = fetch(`${props.assetPath.replace(/\/$/, '')}/${encodeURIComponent(id)}.svg`).then(async (response) => {
      if (!response.ok)
        throw new Error(`Illustration asset ${id} could not be loaded (${response.status}).`)
      const doc = new DOMParser().parseFromString(await response.text(), 'image/svg+xml')
      const svg = doc.documentElement
      if (svg.localName !== 'svg' || doc.querySelector('parsererror'))
        throw new Error(`Illustration asset ${id} is not valid SVG.`)
      if (illustrationSet.value === 'sapIllus' && svg.querySelector('[class*="sapIllus_Pattern"]'))
        await loadSharedPatterns()
      const asset = importSvgAsset(svg) as SVGSVGElement
      asset.id = id
      ensurePool().append(asset)
    }).catch((error: unknown) => {
      loadedSymbols.delete(id)
      if (error instanceof Error && /could not be loaded \(404\)/.test(error.message)) {
        emit('assetLoadFailed', id)
        console.warn(error)
      }
      else {
        console.error(error)
      }
    })
    loadedSymbols.set(id, pending)
  }
  await pending
  if (generation !== requestGeneration)
    return
  root.value?.querySelector('use')?.setAttribute('href', `#${id}`)
}

watch([symbolId, () => props.assetPath], loadSymbol)
onBeforeUpdate(() => notifyEventDelegates('onBeforeRendering'))
onUpdated(() => notifyEventDelegates('onAfterRendering'))
onMounted(() => {
  rebindEventDelegates(root.value)
  notifyEventDelegates('onAfterRendering')
  loadSymbol()
})
function destroy() {
  if (destroyed.value)
    return
  destroyed.value = true
  if (busyIndicatorTimer)
    clearTimeout(busyIndicatorTimer)
  requestGeneration++
  for (const binding of objectBindings.values())
    disposeObjectBinding(binding)
  objectBindings.clear()
  for (const binding of propertyBindings.values())
    disposePropertyBinding(binding)
  propertyBindings.clear()
  for (const [name, binding] of aggregationBindings)
    disposeAggregationBinding(name, binding)
  aggregationBindings.clear()
  for (const [item, unsubscribe] of customDataUnsubscribes) {
    unsubscribe()
    item.setParent(null)
    item.destroy()
  }
  customDataUnsubscribes.clear()
  customDataItems.value = []
  const currentLayoutData = layoutData.value
  setManagedChildParent(currentLayoutData, null, 'layoutData')
  if (currentLayoutData && typeof currentLayoutData === 'object') {
    const child = toRaw(currentLayoutData) as { destroy?: () => unknown }
    child.destroy?.()
  }
  layoutData.value = null
  for (const dependent of dependents.value) {
    setManagedChildParent(dependent, null, 'dependents')
    const child = dependent as { destroy?: () => unknown }
    child.destroy?.()
  }
  dependents.value = []
  for (const dragConfig of dragDropConfig.value) {
    setManagedChildParent(dragConfig, null, 'dragDropConfig')
    const child = dragConfig as { destroy?: () => unknown }
    child.destroy?.()
  }
  dragDropConfig.value = []
  const currentTooltip = tooltip.value
  tooltip.value = null
  if (currentTooltip && typeof currentTooltip !== 'string')
    currentTooltip.destroy?.()
  eventListeners.clear()
  rebindEventDelegates(null)
  eventDelegates.length = 0
  rebindBrowserEvents(null)
  browserEventBindings.length = 0
}
onBeforeUnmount(destroy)

function ids(values: string[]) {
  return values.join(' ') || undefined
}
function addAssociation(kind: 'label' | 'description', value: Ui5IllustrationAssociationValue) {
  const list = kind === 'label' ? labelIds : descriptionIds
  const next = [...list.value, associationId(value)]
  list.value = next
  if (kind === 'label')
    emit('update:ariaLabelledBy', next)
  else
    emit('update:ariaDescribedBy', next)
}
function removeAssociations(kind: 'label' | 'description') {
  const list = kind === 'label' ? labelIds : descriptionIds
  const previous = [...list.value]
  list.value = []
  if (kind === 'label')
    emit('update:ariaLabelledBy', [])
  else
    emit('update:ariaDescribedBy', [])
  return previous
}
function getFieldHelpDisplay() {
  return fieldHelpDisplay.value == null ? null : associationId(fieldHelpDisplay.value)
}
function setFieldHelpDisplay(value: Ui5IllustrationAssociationValue | null) {
  if (value != null && typeof value !== 'string' && typeof value.getId !== 'function')
    throw new TypeError('sap.ui.core.Element fieldHelpDisplay must be an element, ID, or null')
  if ((typeof value === 'string' ? value : value?.getId() ?? null) === getFieldHelpDisplay())
    return api
  fieldHelpDisplay.value = value
  emit('update:fieldHelpDisplay', value)
  return api
}
function removeAssociation(kind: 'label' | 'description', value: Ui5IllustrationAssociationValue): string | null {
  const list = kind === 'label' ? labelIds : descriptionIds
  const id = associationId(value)
  const index = list.value.indexOf(id)
  if (index < 0)
    return null
  const next = [...list.value]
  const [removed] = next.splice(index, 1)
  list.value = next
  if (kind === 'label')
    emit('update:ariaLabelledBy', next)
  else
    emit('update:ariaDescribedBy', next)
  return removed
}
function isFocusable() {
  const focusDomRef = getFocusDomRef()
  if (!focusDomRef || !focusDomRef.isConnected || typeof window === 'undefined' || typeof document === 'undefined')
    return false

  let currentDomRef: Element | null = focusDomRef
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
      currentDomRef = (currentDomRef.parentNode as ShadowRoot).host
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
  if (isNativeFocusable && 'disabled' in focusDomRef && focusDomRef.disabled)
    return false
  if (!isNativeFocusable && !hasHref && !hasFocusableTabIndex)
    return false
  const measurable = focusDomRef as Element & { offsetWidth?: number, offsetHeight?: number }
  if ((measurable.offsetWidth ?? 0) <= 0 && (measurable.offsetHeight ?? 0) <= 0 && focusDomRef.getClientRects().length === 0)
    return false
  for (let element: Element | null = focusDomRef; element; element = element.parentElement) {
    const style = window.getComputedStyle(element)
    if ((element as HTMLElement).hidden || style.display === 'none' || style.visibility === 'hidden')
      return false
  }
  return true
}
function getFocusDomRef(): HTMLElement | SVGSVGElement | null {
  if (!visible.value)
    return null
  if (busyIndicatorVisible.value)
    return root.value?.querySelector<HTMLElement>('.sapUiLocalBusyIndicator') ?? null
  if (blocked.value)
    return root.value?.querySelector<HTMLElement>('.sapUiBlockLayer') ?? null
  return root.value
}
function normalizeIllustrationProperty(name: string, value: unknown) {
  const property = ui5IllustrationMetadata.getManagedProperty(name)
  if (!property)
    throw new Error(`Property "${name}" does not exist in Element sap.m.Illustration#${controlId.value}`)
  if (value == null)
    return ui5IllustrationMetadata.getPropertyDefaults()[name]
  if (property.type === 'string' && typeof value !== 'string' && !(value instanceof String))
    return String(value)
  if (property.type === 'boolean' && typeof value !== 'boolean')
    throw new Error(`"${String(value)}" is of type ${typeof value}, expected boolean for property "${name}" of Element sap.m.Illustration#${controlId.value}`)
  if (property.type === 'int' && (typeof value !== 'number' || !Number.isInteger(value)))
    throw new Error(`"${String(value)}" is of type ${typeof value}, expected int for property "${name}" of Element sap.m.Illustration#${controlId.value}`)
  if (property.type === 'sap.ui.core.BusyIndicatorSize' && (typeof value !== 'string' || !['Auto', 'Large', 'Medium', 'Section', 'Small'].includes(value)))
    throw new Error(`"${String(value)}" is not a valid BusyIndicatorSize for property "${name}" of Element sap.m.Illustration#${controlId.value}`)
  return value
}
function setControlProperty(name: 'blocked' | 'busy' | 'busyIndicatorDelay' | 'busyIndicatorSize', value: unknown) {
  const next = normalizeIllustrationProperty(name, value)
  if (name === 'blocked') {
    if (Object.is(blocked.value, next))
      return api
    blocked.value = next as boolean
  }
  else if (name === 'busy') {
    if (Object.is(busy.value, next))
      return api
    busy.value = next as boolean
  }
  else if (name === 'busyIndicatorDelay') {
    if (Object.is(busyIndicatorDelay.value, next))
      return api
    busyIndicatorDelay.value = next as number
  }
  else {
    if (Object.is(busyIndicatorSize.value, next))
      return api
    busyIndicatorSize.value = next as typeof busyIndicatorSize.value
  }
  writeBoundProperty(name, next)
  emit(`update:${name}` as never, next as never)
  return api
}
function setValue(name: 'set' | 'media' | 'type' | 'decorative', value: unknown) {
  value = normalizeIllustrationProperty(name, value)
  if (name === 'set') {
    const next = value as string
    if (Object.is(illustrationSet.value, next))
      return api
    illustrationSet.value = next
    writeBoundProperty(name, next)
    emit('update:set', next)
  }
  else if (name === 'media') {
    const next = value as string
    if (Object.is(media.value, next))
      return api
    media.value = next
    writeBoundProperty(name, next)
    emit('update:media', next)
  }
  else if (name === 'type') {
    const next = value as string
    if (Object.is(type.value, next))
      return api
    type.value = next
    writeBoundProperty(name, next)
    emit('update:type', next)
  }
  else {
    const next = value as boolean
    if (Object.is(decorative.value, next))
      return api
    decorative.value = next
    writeBoundProperty(name, next)
    emit('update:decorative', next)
  }
  return api
}
function setVisible(value: boolean) {
  value = normalizeIllustrationProperty('visible', value) as boolean
  if (Object.is(visible.value, value))
    return api
  visible.value = value
  writeBoundProperty('visible', value)
  emit('update:visible', value)
  return api
}
function getParent() {
  return instance?.parent?.exposed ?? null
}
function normalizeCustomData(value: Ui5CustomDataClass | Ui5CustomDataSettings) {
  const item = toRaw(value)
  return item instanceof Ui5CustomDataClass ? item : new Ui5CustomDataClass(item)
}
function syncCustomData(values: Array<Ui5CustomDataClass | Ui5CustomDataSettings>) {
  const nextItems = values.map(normalizeCustomData)
  if (api) {
    for (const item of nextItems) {
      const parent = item.getParent()
      if (parent && parent !== api && !customDataItems.value.includes(item))
        throw new Error(`CustomData#${item.getId()} already belongs to another parent`)
    }
  }
  for (const [item, unsubscribe] of customDataUnsubscribes) {
    unsubscribe()
    item.setParent(null)
  }
  customDataUnsubscribes.clear()
  customDataItems.value = nextItems
  for (const item of customDataItems.value) {
    if (api)
      item.setParent(api)
    customDataUnsubscribes.set(item, item.onChange(() => customDataRevision.value++))
  }
  customDataRevision.value++
}
function publishCustomData(values: Array<Ui5CustomDataClass | Ui5CustomDataSettings>) {
  syncCustomData(values)
  for (const item of customDataItems.value)
    item.setParent(api)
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
function normalizeManagedChild(value: unknown, aggregation: string) {
  if (!value || typeof value !== 'object')
    throw new TypeError(`${aggregation} for Illustration#${controlId.value} must be an object`)
  return toRaw(value) as object
}
function setManagedChildParent(value: unknown, parent: Ui5IllustrationPublicApi | null, aggregation: string) {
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
function setLayoutDataValue(value: unknown | null) {
  if (value !== null && typeof value !== 'object')
    throw new TypeError(`LayoutData for Illustration#${controlId.value} must be an object or null`)
  const next = value === null ? null : toRaw(value)
  if (next === layoutData.value)
    return
  setManagedChildParent(layoutData.value, null, 'layoutData')
  layoutData.value = next
  if (api)
    setManagedChildParent(next, api, 'layoutData')
  if (api)
    emit('update:layoutData', next)
}
function getLayoutData() {
  return layoutData.value
}
function setLayoutData(value: unknown | null) {
  setLayoutDataValue(value)
  return api
}
function destroyLayoutData() {
  const current = layoutData.value
  setLayoutDataValue(null)
  if (current && typeof current === 'object')
    (toRaw(current) as { destroy?: () => unknown }).destroy?.()
  return api
}
function syncDependents(values: unknown[]) {
  const next = values.map(value => normalizeManagedChild(value, 'Dependent'))
  if (api) {
    for (const item of next) {
      const child = item as { getParent?: () => unknown, getParentAggregationName?: () => string | undefined }
      const parent = child.getParent?.()
      const aggregation = child.getParentAggregationName?.()
      if (parent && (parent !== api || (aggregation && aggregation !== 'dependents')))
        throw new Error('Dependent already belongs to another parent or aggregation')
    }
  }
  for (const current of dependents.value) {
    if (!next.includes(current as object))
      setManagedChildParent(current, null, 'dependents')
  }
  dependents.value = next
  if (api) {
    for (const item of next)
      setManagedChildParent(item, api, 'dependents')
  }
}
function setDependentsValue(values: unknown[], notify = true) {
  syncDependents(values)
  if (notify)
    emit('update:dependents', [...dependents.value])
}
function getDependents() {
  return [...dependents.value]
}
function addDependent(value: unknown) {
  const item = normalizeManagedChild(value, 'Dependent')
  if (dependents.value.includes(item))
    return api
  setDependentsValue([...dependents.value, item])
  return api
}
function insertDependent(value: unknown, index: number) {
  const item = normalizeManagedChild(value, 'Dependent')
  const next = dependents.value.filter(existing => existing !== item)
  next.splice(Math.max(0, Math.min(next.length, Math.trunc(index) || 0)), 0, item)
  setDependentsValue(next)
  return api
}
function indexOfDependent(value: unknown) {
  const item = value && typeof value === 'object' ? toRaw(value) : value
  return dependents.value.findIndex(dependent => dependent === item)
}
function removeDependent(value: unknown | number) {
  const index = typeof value === 'number' ? value : indexOfDependent(value)
  if (!Number.isInteger(index) || index < 0 || index >= dependents.value.length)
    return null
  const next = [...dependents.value]
  const [removed] = next.splice(index, 1)
  setDependentsValue(next)
  return removed ?? null
}
function removeAllDependents() {
  const removed = [...dependents.value]
  setDependentsValue([])
  return removed
}
function destroyDependents() {
  for (const child of removeAllDependents())
    (child as { destroy?: () => unknown }).destroy?.()
  return api
}
function syncDragDropConfig(values: unknown[]) {
  const next = [...new Set(values.map(value => normalizeManagedChild(value, 'DragDropConfig')))]
  if (api) {
    for (const item of next) {
      const child = item as { getParent?: () => unknown, getParentAggregationName?: () => string | undefined }
      const parent = child.getParent?.()
      const aggregation = child.getParentAggregationName?.()
      if (parent && (parent !== api || (aggregation && aggregation !== 'dragDropConfig')))
        throw new Error('DragDropConfig already belongs to another parent or aggregation')
    }
  }
  for (const current of dragDropConfig.value) {
    if (!next.includes(current as object))
      setManagedChildParent(current, null, 'dragDropConfig')
  }
  dragDropConfig.value = next
  if (api) {
    for (const item of next)
      setManagedChildParent(item, api, 'dragDropConfig')
  }
}
function setDragDropConfig(values: unknown[], notify = true) {
  syncDragDropConfig(values)
  if (notify)
    emit('update:dragDropConfig', [...dragDropConfig.value])
}
function getDragDropConfig() {
  return [...dragDropConfig.value]
}
function addDragDropConfig(value: unknown) {
  const item = normalizeManagedChild(value, 'DragDropConfig')
  if (!dragDropConfig.value.includes(item))
    setDragDropConfig([...dragDropConfig.value, item])
  return api
}
function insertDragDropConfig(value: unknown, index: number) {
  const item = normalizeManagedChild(value, 'DragDropConfig')
  const next = dragDropConfig.value.filter(existing => existing !== item)
  next.splice(Math.max(0, Math.min(next.length, Math.trunc(index) || 0)), 0, item)
  setDragDropConfig(next)
  return api
}
function indexOfDragDropConfig(value: unknown) {
  const item = value && typeof value === 'object' ? toRaw(value) : value
  return dragDropConfig.value.indexOf(item)
}
function removeDragDropConfig(value: unknown | number) {
  const index = typeof value === 'number' ? value : indexOfDragDropConfig(value)
  if (!Number.isInteger(index) || index < 0 || index >= dragDropConfig.value.length)
    return null
  const next = [...dragDropConfig.value]
  const [removed] = next.splice(index, 1)
  setDragDropConfig(next)
  return removed ?? null
}
function removeAllDragDropConfig() {
  const removed = [...dragDropConfig.value]
  setDragDropConfig([])
  return removed
}
function destroyDragDropConfig() {
  for (const item of removeAllDragDropConfig())
    (item as { destroy?: () => unknown }).destroy?.()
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
function data(values: Record<string, unknown> | null): Ui5IllustrationPublicApi
function data(key: string, value: unknown, writeToDom?: boolean): Ui5IllustrationPublicApi
function data(...args: unknown[]): Record<string, unknown> | unknown | null | Ui5IllustrationPublicApi {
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
        setCustomDataValue(key, value)
      return api
    }
    throw new TypeError(`Element#data() expects a string, object or null for Illustration#${controlId.value}`)
  }
  if ((args.length === 2 || args.length === 3) && typeof args[0] === 'string') {
    const writeToDom = args.length === 3 ? args[2] : false
    if (typeof writeToDom !== 'boolean')
      throw new TypeError('Element#data() writeToDom argument must be boolean')
    return setCustomDataValue(args[0], args[1], writeToDom)
  }
  throw new TypeError(`Element#data() accepts zero to three arguments for Illustration#${controlId.value}`)
}
function prop(propertyName: string, value?: unknown) {
  if (typeof propertyName !== 'string' || !ui5IllustrationMetadata.getAllProperties()[propertyName])
    return undefined
  const suffix = propertyName[0]!.toUpperCase() + propertyName.slice(1)
  const methodName = arguments.length === 1 ? `get${suffix}` : `set${suffix}`
  const method = (api as unknown as Record<string, unknown>)[methodName]
  if (typeof method !== 'function')
    return undefined
  if (arguments.length === 1)
    return (method as () => unknown).call(api)
  return (method as (value: unknown) => unknown).call(api, value)
}
function getOriginInfo(propertyName?: string) {
  if (!propertyName || !ui5IllustrationMetadata.getAllProperties()[propertyName])
    return null
  // UI5 stores originInfo on boxed String values returned by the property getter.
  const value = prop(propertyName)
  const originInfo = value instanceof String ? (value as { originInfo?: unknown }).originInfo : undefined
  if (!originInfo || typeof originInfo !== 'object')
    return null
  return originInfo as { source: string, locale: string }
}
function allowTextSelection(allow: boolean) {
  if (typeof allow !== 'boolean')
    throw new TypeError('Control.allowTextSelection expects a boolean')
  textSelectionAllowed.value = allow
  return api
}
function onSelectStart(event: Event) {
  if (!textSelectionAllowed.value) {
    event.preventDefault()
    event.stopPropagation()
  }
}
function setTooltip(value: Ui5ElementTooltip) {
  if (value != null && typeof value !== 'string' && typeof value.getText !== 'function')
    throw new TypeError(`Property "tooltip" of Element sap.m.Illustration#${controlId.value} must be a string or TooltipBase`)
  if (tooltip.value === value)
    return api
  tooltip.value = value
  emit('update:tooltip', value)
  return api
}
function destroyTooltip() {
  const current = tooltip.value
  if (current && typeof current !== 'string')
    current.destroy?.()
  return setTooltip(null)
}
function setFieldGroupIds(value: string[] | null) {
  const next = value ?? []
  if (!Array.isArray(next) || next.some(id => typeof id !== 'string'))
    throw new TypeError(`"${String(value)}" is of type ${typeof value}, expected string[] for property "fieldGroupIds" of Element sap.m.Illustration#${controlId.value}`)
  if (next.length === fieldGroupIds.value.length && next.every((id, index) => id === fieldGroupIds.value[index]))
    return api
  fieldGroupIds.value = [...next]
  writeBoundProperty('fieldGroupIds', [...next])
  emit('update:fieldGroupIds', [...fieldGroupIds.value])
  return api
}
function checkFieldGroupIds(value?: string | string[]) {
  const expected = typeof value === 'string' ? (value ? value.split(',') : []) : value
  return Array.isArray(expected) ? expected.every(id => fieldGroupIds.value.includes(id)) : fieldGroupIds.value.length > 0
}
function triggerValidateFieldGroup(ids: string[]) {
  if (!Array.isArray(ids) || ids.some(id => typeof id !== 'string'))
    throw new TypeError('fieldGroupIds must be an array of strings')
  fireManagedObjectEvent('validateFieldGroup', { fieldGroupIds: [...ids] })
  return api
}
function readAggregation(target: Record<string, unknown>, name: string) {
  const getAggregation = target.getAggregation
  if (typeof getAggregation === 'function')
    return getAggregation.call(target, name)
  const getter = target[`get${name[0]!.toUpperCase()}${name.slice(1)}`]
  return typeof getter === 'function' ? getter.call(target) : null
}
function attachEventDelegate(registration: IllustrationEventDelegateRegistration, element: SVGSVGElement | null) {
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
function detachEventDelegate(registration: IllustrationEventDelegateRegistration, element = eventDelegateElement) {
  for (const { type, handler } of registration.nativeListeners)
    element?.removeEventListener(type, handler)
  registration.nativeListeners.length = 0
}
function rebindEventDelegates(element: SVGSVGElement | null) {
  if (eventDelegateElement === element)
    return
  for (const registration of eventDelegates)
    detachEventDelegate(registration, eventDelegateElement)
  eventDelegateElement = element
  for (const registration of eventDelegates)
    attachEventDelegate(registration, element)
}
function normalizedBrowserEventNames(eventType: string) {
  return eventType.trim().split(/\s+/).filter(Boolean).map(name => name.split('.')[0] ?? '').filter(Boolean)
}
function bindBrowserEvent(element: SVGSVGElement, binding: IllustrationBrowserEventBinding) {
  for (const name of binding.eventNames)
    element.addEventListener(name, binding.proxy)
}
function unbindBrowserEvent(element: SVGSVGElement, binding: IllustrationBrowserEventBinding) {
  for (const name of binding.eventNames)
    element.removeEventListener(name, binding.proxy)
}
function rebindBrowserEvents(element: SVGSVGElement | null) {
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
  const proxy = handler.bind(context) as EventListener
  const binding = { eventType, eventNames, handler, listener: context, proxy }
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
function addEventDelegate(delegate: Record<string, unknown>, listener?: unknown) {
  if (!delegate || typeof delegate !== 'object')
    throw new TypeError('Element.addEventDelegate: delegate must be an object')
  removeEventDelegate(delegate)
  const registration = { delegate, listener: listener ?? delegate, nativeListeners: [] as Array<{ type: string, handler: EventListener }> }
  eventDelegates.push(registration)
  if (eventDelegateElement === root.value)
    attachEventDelegate(registration, root.value)
  else
    rebindEventDelegates(root.value)
  return api
}
function removeEventDelegate(delegate: Record<string, unknown>) {
  for (let index = eventDelegates.length - 1; index >= 0; index--) {
    const registration = eventDelegates[index]!
    if (registration.delegate !== delegate)
      continue
    detachEventDelegate(registration)
    eventDelegates.splice(index, 1)
  }
  return api
}
function notifyEventDelegates(methodName: 'onBeforeRendering' | 'onAfterRendering') {
  for (const registration of [...eventDelegates]) {
    const method = registration.delegate[methodName]
    if (typeof method === 'function')
      (method as () => unknown).call(registration.listener)
  }
}
function findAggregatedObjects(recursive = false, condition?: (element: unknown) => boolean, _includeBindingTemplates = false) {
  const result: unknown[] = []
  const visited = new Set<unknown>()
  const predicate = typeof condition === 'function' ? condition : undefined
  const visit = (owner: Record<string, unknown>, descend: boolean) => {
    const metadata = owner.getMetadata as (() => Ui5ManagedObjectMetadata) | undefined
    for (const name of Object.keys(metadata?.call(owner).getAllAggregations() ?? {})) {
      const value = readAggregation(owner, name)
      const children = Array.isArray(value) ? value : [value]
      for (const child of children) {
        if (!child || typeof child !== 'object' || visited.has(child))
          continue
        visited.add(child)
        if (!predicate || predicate(child))
          result.push(child)
        if (descend) {
          const childRecord = toRaw(child) as Record<string, unknown>
          if (typeof childRecord.getMetadata === 'function')
            visit(childRecord, true)
        }
      }
    }
  }
  visit(api as unknown as Record<string, unknown>, recursive)
  return result
}
function applySettings(settings: Record<string, unknown> | null | undefined, _scope?: unknown) {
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
    if (ui5IllustrationMetadata.hasProperty(name)) {
      api.setProperty(name as Ui5IllustrationProperty, value)
      continue
    }
    if (ui5IllustrationMetadata.hasAggregation(name)) {
      if (value == null)
        continue
      const entries = Array.isArray(value) ? value : [value]
      if (name === 'customData')
        entries.forEach(entry => addCustomData(entry as Ui5CustomDataClass | Ui5CustomDataSettings))
      else if (name === 'dependents')
        entries.forEach(addDependent)
      else if (name === 'dragDropConfig')
        entries.forEach(addDragDropConfig)
      else if (name === 'layoutData')
        setLayoutData(value)
      else if (name === 'tooltip')
        setTooltip(value as Ui5ElementTooltip)
      else
        throw new Error(`Aggregation "${name}" does not have a supported mutator on sap.m.Illustration.`)
      continue
    }
    if (ui5IllustrationMetadata.hasAssociation(name)) {
      if (name === 'fieldHelpDisplay') {
        setFieldHelpDisplay(value as Ui5IllustrationAssociationValue | null)
      }
      else if (name === 'ariaLabelledBy') {
        removeAssociations('label')
        for (const entry of Array.isArray(value) ? value : value == null ? [] : [value])
          addAssociation('label', entry as Ui5IllustrationAssociationValue)
      }
      else if (name === 'ariaDescribedBy') {
        removeAssociations('description')
        for (const entry of Array.isArray(value) ? value : value == null ? [] : [value])
          addAssociation('description', entry as Ui5IllustrationAssociationValue)
      }
      continue
    }
    if (ui5IllustrationMetadata.hasEvent(name)) {
      if (typeof value === 'function') {
        attachEvent(name, value)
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
    throw new Error(`Unknown setting "${name}" on sap.m.Illustration.`)
  }
  return api
}
function cloneManagedChild(value: unknown, suffix: string) {
  const child = value as { clone?: (idSuffix?: string) => unknown } | null
  return typeof child?.clone === 'function' ? child.clone(suffix) : value
}
function clone(idSuffix?: string, _localIds?: string[], options?: Ui5IllustrationCloneOptions) {
  if (!instance?.type)
    throw new Error('The Vue component type is unavailable for cloning.')
  const suffix = idSuffix || `clone-${++cloneSequence}`
  const cloneProps: Record<string, unknown> = { id: `${controlId.value}-${suffix}`, style: props.style, assetPath: props.assetPath }
  if (styleClasses.value.length || props.class)
    cloneProps.class = [styleClasses.value, props.class]
  for (const name of Object.keys(ui5IllustrationMetadata.getAllProperties()))
    cloneProps[name] = api.getProperty(name as Ui5IllustrationProperty)
  cloneProps.fieldHelpDisplay = fieldHelpDisplay.value
  cloneProps.ariaLabelledBy = [...labelIds.value]
  cloneProps.ariaDescribedBy = [...descriptionIds.value]
  if (!options || options.cloneChildren !== false) {
    cloneProps.customData = customDataItems.value.map(item => new Ui5CustomDataClass({ key: item.getKey(), value: item.getValue(), writeToDom: item.getWriteToDom() }))
    cloneProps.layoutData = cloneManagedChild(layoutData.value, suffix)
    cloneProps.tooltip = cloneManagedChild(tooltip.value, suffix)
    cloneProps.dependents = dependents.value.map(item => cloneManagedChild(item, suffix))
    cloneProps.dragDropConfig = dragDropConfig.value.map(item => cloneManagedChild(item, suffix))
  }
  else {
    Object.assign(cloneProps, { customData: [], layoutData: null, tooltip: null, dependents: [], dragDropConfig: [] })
  }
  cloneProps.onVnodeMounted = (vnode: { component?: { exposed?: unknown } }) => {
    const cloneApi = vnode.component?.exposed as Ui5IllustrationPublicApi | undefined
    if (!cloneApi)
      return
    cloneApi.allowTextSelection(textSelectionAllowed.value)
    for (const [eventId, registrations] of eventListeners) {
      for (const registration of registrations) {
        const listener = registration.listener === api ? undefined : registration.listener
        if (registration.data === undefined)
          cloneApi.attachEvent(eventId, registration.handler, listener)
        else
          cloneApi.attachEvent(eventId, registration.data, registration.handler, listener)
      }
    }
    for (const registration of eventDelegates)
      cloneApi.addEventDelegate(registration.delegate, registration.listener === api ? undefined : registration.listener)
    for (const binding of browserEventBindings)
      cloneApi.attachBrowserEvent(binding.eventType, binding.handler, binding.listener === api ? undefined : binding.listener)
    for (const [modelName, model] of api.getOwnModels())
      cloneApi.setModel(model, modelName || undefined)
    for (const binding of objectBindings.values())
      cloneApi.bindObject(binding.info)
    for (const [name, binding] of propertyBindings)
      cloneApi.bindProperty(name, binding.info)
    for (const [name, binding] of aggregationBindings)
      cloneApi.bindAggregation(name, binding.info)
  }
  return h(instance.type, cloneProps)
}
function placeAt(reference: string | Element | { getDomRef: () => Element | null }, position: 'first' | 'last' | 'only' | number = 'last') {
  const target = typeof reference === 'string'
    ? typeof document === 'undefined' ? null : document.getElementById(reference)
    : typeof reference === 'object' && reference !== null && 'getDomRef' in reference && typeof reference.getDomRef === 'function'
      ? reference.getDomRef()
      : reference as Element
  const element = root.value
  if (!target || !element)
    throw new Error(`placeAt() requires a mounted Illustration and an existing DOM target for ${api}.`)
  if (target === element || element.contains(target))
    throw new Error(`placeAt() target must not be the Illustration or its descendant for ${api}.`)
  if (typeof position === 'number' && !Number.isInteger(position))
    throw new TypeError('placeAt() position must be an integer')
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
    else if (position === 'last') {
      target.appendChild(placed)
    }
    else {
      throw new TypeError(`Unsupported placeAt() position: ${String(position)}`)
    }
  })
  return api
}
watch(root, (element) => {
  rebindEventDelegates(element)
  rebindBrowserEvents(element)
})
function getControlsByFieldGroupId(ids?: string | string[]): Ui5FieldGroupControlHandle[] {
  return findAggregatedObjects(true, (value) => {
    const child = toRaw(value) as Ui5FieldGroupControlHandle & { isA?: (name: string) => boolean }
    return Boolean(child.isA?.('sap.ui.core.Control') && child.checkFieldGroupIds(ids))
  }) as Ui5FieldGroupControlHandle[]
}
function normalizeEventId(eventId: string) {
  if (typeof eventId !== 'string' || !eventId)
    throw new TypeError('EventProvider event ID must be a non-empty string')
}
function attachEvent(eventId: string, ...args: unknown[]) {
  normalizeEventId(eventId)
  const [dataOrHandler, handlerOrListener, listener] = args
  const hasData = typeof dataOrHandler !== 'function'
  const handler = (hasData ? handlerOrListener : dataOrHandler) as Ui5IllustrationEventHandler | undefined
  const actualListener = hasData ? listener : handlerOrListener
  if (typeof handler !== 'function')
    throw new TypeError('EventProvider handler must be a function')
  if (actualListener && typeof actualListener !== 'object')
    throw new TypeError('EventProvider listener must be an object')
  const registration = {
    handler,
    data: hasData ? dataOrHandler : undefined,
    listener: actualListener === api ? undefined : actualListener,
    once: false,
  }
  const registrations = eventListeners.get(eventId) ?? []
  registrations.push(registration)
  eventListeners.set(eventId, registrations)
  return api
}
function attachEventOnce(eventId: string, ...args: unknown[]) {
  attachEvent(eventId, ...args)
  const registration = eventListeners.get(eventId)?.at(-1)
  if (registration) {
    registration.once = true
    registration.originalHandler = registration.handler
    registration.originalListener = registration.listener
  }
  return api
}
function detachEvent(eventId: string, handler: Ui5IllustrationEventHandler, listener?: unknown) {
  normalizeEventId(eventId)
  if (typeof handler !== 'function')
    throw new TypeError('EventProvider handler must be a function')
  if (listener && typeof listener !== 'object')
    throw new TypeError('EventProvider listener must be an object')
  const registrations = eventListeners.get(eventId)
  const context = listener === api ? undefined : listener
  const index = registrations?.findIndex(registration => ((registration.handler === handler && !registration.once) || registration.originalHandler === handler) && registration.listener === context) ?? -1
  if (registrations && index >= 0) {
    registrations.splice(index, 1)
    if (!registrations.length)
      eventListeners.delete(eventId)
  }
  return api
}
function hasListeners(eventId: string) {
  if (destroyed.value || typeof eventId !== 'string' || !eventId)
    return false
  return Boolean(eventListeners.get(eventId)?.length)
}
function attachManagedObjectEvent(eventId: Ui5IllustrationManagedObjectEventName, ...args: Ui5IllustrationManagedObjectEventArguments) {
  attachEvent(eventId, ...args)
  return api
}
function detachManagedObjectEvent(eventId: Ui5IllustrationManagedObjectEventName, handler: Ui5IllustrationEventHandler, listener?: unknown) {
  detachEvent(eventId, handler, listener)
  return api
}
function fireManagedObjectEvent(eventId: Ui5IllustrationManagedObjectEventName, parameters: Record<string, unknown> = {}) {
  fireEvent(eventId, parameters)
  return api
}
function setModel(model: Ui5ModelInstance | null | undefined, modelName?: string) {
  const normalizedName = modelName === undefined || modelName === '' || modelName === 'default' ? '' : modelName
  const ownModels = modelContext.getOwnModels()
  const hadOwnModel = ownModels.has(normalizedName)
  const changed = model == null ? hadOwnModel : ownModels.get(normalizedName) !== model
  modelContext.setModel(model, modelName)
  if (changed)
    fireEvent('modelContextChange')
  return api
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
function readModelPath(model: Ui5ModelInstance, path: string) {
  const dataModel = model as Ui5ModelInstance & { getProperty?: (path: string) => unknown, getObject?: (path?: string) => unknown }
  if (typeof dataModel.getProperty === 'function')
    return dataModel.getProperty(path)
  if (typeof dataModel.getObject === 'function')
    return dataModel.getObject(path)
  return path.split('/').filter(Boolean).reduce<unknown>((value, key) => value && typeof value === 'object' ? (value as Record<string, unknown>)[key] : undefined, model)
}
function disposeObjectBinding(binding: ActiveIllustrationObjectBinding) {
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
  const parentContext = previous?.parentContext ?? modelContext.getParentBindingContext?.(modelName) ?? modelContext.getBindingContext(modelName)
  if (previous)
    disposeObjectBinding(previous)
  const active: ActiveIllustrationObjectBinding = { info, modelName, parentContext, onChange: () => {} }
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
    const nativeParent = (parentContext as Ui5ModelBindingContext & Ui5BindingHandle | null | undefined)?.getBoundContext?.() ?? parentContext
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
        if (typeof nativeModel.getProperty === 'function')
          return nativeModel.getProperty(path)
        if (typeof nativeModel.getObject === 'function')
          return nativeModel.getObject(path)
        return readModelPath(model, path)
      },
      getProperty: relativePath => getNativeContext()?.getProperty?.(relativePath) ?? context.getObject?.(relativePath),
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
function bindingPath(modelName: string, path: string) {
  if (path.startsWith('/'))
    return path
  const contextPath = modelContext.getBindingContext(modelName)?.getPath()
  return contextPath ? `${contextPath.replace(/\/$/, '')}/${path}` : path
}
function disposePropertyBinding(binding: ActiveIllustrationPropertyBinding) {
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
function applyBoundProperty(name: string, value: unknown) {
  if (name === 'fieldGroupIds') {
    if (Array.isArray(value) && value.every(item => typeof item === 'string'))
      fieldGroupIds.value = [...value]
    return
  }
  if (name === 'visible') {
    visible.value = Boolean(value)
    return
  }
  if (name === 'blocked') {
    blocked.value = Boolean(value)
    return
  }
  if (name === 'busy') {
    busy.value = Boolean(value)
    return
  }
  if (name === 'busyIndicatorDelay') {
    busyIndicatorDelay.value = normalizeIllustrationProperty(name, value) as number
    return
  }
  if (name === 'busyIndicatorSize') {
    busyIndicatorSize.value = normalizeIllustrationProperty(name, value) as typeof busyIndicatorSize.value
    return
  }
  const normalized = normalizeIllustrationProperty(name, value)
  if (name === 'set')
    illustrationSet.value = normalized as string
  else if (name === 'media')
    media.value = normalized as string
  else if (name === 'type')
    type.value = normalized as string
  else if (name === 'decorative')
    decorative.value = normalized as boolean
}
function bindProperty(name: string, bindingInput: Ui5BindingInput) {
  const metadata = ui5IllustrationMetadata.getManagedProperty(name)
  if (!metadata || metadata.bindable === false)
    throw new Error(`Property "${name}" does not exist or cannot be bound on sap.m.Illustration.`)
  const info = normalizeBindingInfo(bindingInput)
  if (!info.path && !Object.hasOwn(info, 'value'))
    throw new TypeError('A property binding requires a path or a static value.')
  unbindProperty(name, true)
  const modelName = info.model ?? ''
  const active: ActiveIllustrationPropertyBinding = { info, modelName, onChange: () => {}, sequence: 0 }
  const oneTime = () => info.mode === 'OneTime' || (!info.mode && !info.formatter && active.nativeBinding?.getBindingMode?.() === 'OneTime')
  active.onChange = () => {
    const sequence = ++active.sequence
    const model = modelContext.getModel(modelName)
    const path = info.path ? bindingPath(modelName, info.path) : undefined
    const rawValue = active.nativeBinding?.getExternalValue?.() ?? active.nativeBinding?.getValue?.()
      ?? (path && model ? readModelPath(model, path) : info.value)
    let formatted: unknown
    try {
      formatted = info.formatter ? info.formatter.call(api, rawValue) : info.type?.formatValue ? info.type.formatValue(rawValue, info.internalType ?? 'any') : rawValue
    }
    catch {
      return
    }
    const apply = (value: unknown) => {
      if (propertyBindings.get(name) === active && active.sequence === sequence)
        applyBoundProperty(name, value)
    }
    if (formatted && (typeof formatted === 'object' || typeof formatted === 'function') && 'then' in formatted && typeof formatted.then === 'function')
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
    if (!model)
      return
    if (!info.path) {
      active.onChange()
      return
    }
    const bindable = model as Ui5ModelInstance & {
      bindProperty?: (path: string, context?: unknown, parameters?: Record<string, unknown>) => Ui5BindingHandle
      attachPropertyChange?: (handler: () => void) => unknown
    }
    const parameters = { ...info.parameters, ...(info.mode ? { mode: info.mode } : {}), ...(info.type ? { type: info.type } : {}), ...(info.internalType ? { internalType: info.internalType } : {}) }
    active.nativeBinding = bindable.bindProperty?.(info.path, modelContext.getBindingContext(modelName), Object.keys(parameters).length ? parameters : undefined)
    if (oneTime()) {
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
      active.stopValueWatch = watch(() => readModelPath(model, bindingPath(modelName, info.path!)), active.onChange, { immediate: true, flush: 'sync' })
    }
    else {
      active.onChange()
    }
  }
  propertyBindings.set(name, active)
  if (info.path) {
    active.stopModelWatch = watch(() => modelContext.getModel(modelName), bindToModel, { immediate: true, flush: 'sync' })
    if (info.mode !== 'OneTime')
      active.stopContextWatch = watch(() => modelContext.getBindingContext(modelName), () => bindToModel(modelContext.getModel(modelName)), { flush: 'sync' })
    if (oneTime() && modelContext.getModel(modelName)) {
      active.stopModelWatch?.()
      active.stopModelWatch = undefined
      active.stopContextWatch?.()
      active.stopContextWatch = undefined
    }
  }
  else {
    active.onChange()
  }
  return api
}
function unbindProperty(name: string, suppressReset = false) {
  const active = propertyBindings.get(name)
  if (!active)
    return api
  disposePropertyBinding(active)
  propertyBindings.delete(name)
  if (!suppressReset) {
    const defaultValue = ui5IllustrationMetadata.getPropertyDefaults()[name]
    if (defaultValue !== undefined)
      setPropertyValue(name, defaultValue)
  }
  return api
}
function getBinding(name: string): Ui5BindingHandle | undefined {
  const active = propertyBindings.get(name)
  if (!active)
    return aggregationBindings.get(name)?.binding
  return active.nativeBinding ?? {
    getValue: () => getPropertyValue(name),
    setValue: value => setPropertyValue(name, value),
    getPath: () => active.info.path ?? '',
  }
}
function getBindingInfo(name: string): Ui5BindingInfo | undefined {
  const active = propertyBindings.get(name)
  if (active)
    return { ...active.info, binding: getBinding(name) }
  const aggregation = aggregationBindings.get(name)
  return aggregation ? { ...aggregation.info, binding: aggregation.binding } : undefined
}
function isBound(name?: string) {
  return name !== undefined && (propertyBindings.has(name) || aggregationBindings.has(name))
}
function getPropertyValue(name: string) {
  return ({
    visible: visible.value,
    blocked: blocked.value,
    busy: busy.value,
    busyIndicatorDelay: busyIndicatorDelay.value,
    busyIndicatorSize: busyIndicatorSize.value,
    set: illustrationSet.value,
    media: media.value,
    type: type.value,
    decorative: decorative.value,
    fieldGroupIds: [...fieldGroupIds.value],
  } as Record<string, unknown>)[name]
}
function setPropertyValue(name: string, value: unknown) {
  if (name === 'visible')
    return setVisible(value as boolean)
  if (name === 'fieldGroupIds')
    return setFieldGroupIds(value as string[])
  if (name === 'blocked' || name === 'busy' || name === 'busyIndicatorDelay' || name === 'busyIndicatorSize')
    return setControlProperty(name, value)
  return setValue(name as 'set' | 'media' | 'type' | 'decorative', value)
}
function writeBoundProperty(name: string, value: unknown) {
  const active = propertyBindings.get(name)
  if (!active || active.info.mode === 'OneWay' || active.info.mode === 'OneTime')
    return
  let modelValue = value
  try {
    if (active.info.type?.parseValue)
      modelValue = active.info.type.parseValue(value, active.info.internalType ?? 'any') as unknown
  }
  catch {
    return
  }
  if (active.nativeBinding?.setValue) {
    active.nativeBinding.setValue(modelValue)
  }
  else if (active.info.path) {
    const model = modelContext.getModel(active.modelName) as (Ui5ModelInstance & { setProperty?: (path: string, value: unknown) => unknown }) | undefined
    model?.setProperty?.(bindingPath(active.modelName, active.info.path), modelValue)
  }
}
function destroyAggregationItems(name: string, values: unknown[]) {
  for (const value of values) {
    if (name === 'customData')
      (value as Ui5CustomDataClass).destroy()
    else
      (value as { destroy?: () => unknown }).destroy?.()
  }
}
function disposeAggregationBinding(name: string, binding: ActiveIllustrationAggregationBinding, destroyItems = false) {
  binding.requestVersion++
  binding.stopWatch?.()
  binding.binding?.detachChange?.(binding.onChange)
  binding.binding?.destroy?.()
  binding.binding = undefined
  if (destroyItems)
    destroyAggregationItems(name, binding.generatedItems)
  binding.generatedItems = []
}
function updateBoundAggregation(name: string, binding: ActiveIllustrationAggregationBinding, items: unknown[]) {
  if (aggregationBindings.get(name) !== binding)
    return
  const current = name === 'customData' ? [...customDataItems.value] : name === 'dependents' ? [...dependents.value] : [...dragDropConfig.value]
  binding.generatedItems = items
  if (name === 'customData') {
    syncCustomData(items as Array<Ui5CustomDataClass | Ui5CustomDataSettings>)
    emit('update:customData', [...customDataItems.value])
  }
  else if (name === 'dependents') {
    setDependentsValue(items, true)
  }
  else {
    setDragDropConfig(items, true)
  }
  destroyAggregationItems(name, current)
}
function createBoundAggregationItem(name: string, binding: ActiveIllustrationAggregationBinding, context: Ui5ModelBindingContext, index: number) {
  const id = `${controlId.value}-${name}-${index}`
  const factory = binding.info.factory ?? (typeof binding.info.template === 'function' ? binding.info.template as NonNullable<Ui5BindingInfo['factory']> : undefined)
  let item: unknown
  if (factory) {
    item = factory(id, context)
  }
  else {
    const template = binding.info.template as { clone?: (suffix?: string) => unknown } | undefined
    item = template?.clone?.(`${name}-${index}`)
  }
  if (!item || typeof item !== 'object')
    throw new TypeError(`Aggregation factory for "${name}" must return a managed object.`)
  if (name === 'customData')
    return normalizeCustomData(item as Ui5CustomDataClass | Ui5CustomDataSettings)
  const setContext = (item as { setBindingContext?: (context: Ui5ModelBindingContext, modelName?: string) => unknown }).setBindingContext
  setContext?.call(item, context, binding.modelName || undefined)
  return item
}
function bindAggregation(name: string, bindingInput: Ui5BindingInput, template?: unknown) {
  const aggregation = ui5IllustrationMetadata.getAggregation(name)
  if (!aggregation)
    throw new Error(`Aggregation "${name}" does not exist in ${api}.`)
  if (!aggregation.multiple)
    throw new Error(`Binding of single aggregation "${name}" of ${api} is not supported!`)
  if (!['customData', 'dependents', 'dragDropConfig'].includes(name))
    throw new Error(`Binding aggregation "${name}" is not supported by sap.m.Illustration.`)
  const info = normalizeBindingInfo(bindingInput)
  if (template !== undefined && info.template === undefined) {
    if (typeof template === 'function')
      info.factory = template as NonNullable<Ui5BindingInfo['factory']>
    else
      info.template = template
  }
  if (!info.path)
    throw new TypeError(`An aggregation binding for "${name}" requires a path.`)
  if (!info.factory && !info.template)
    throw new Error(`Missing template or factory function for aggregation ${name} of ${api} !`)
  unbindAggregation(name)
  const modelName = info.model ?? ''
  const active: ActiveIllustrationAggregationBinding = { info: info as Ui5BindingInfo & { path: string }, modelName, generatedItems: [], requestVersion: 0, onChange: () => {} }
  const bindToModel = (model: Ui5ModelInstance | undefined) => {
    active.binding?.detachChange?.(active.onChange)
    active.binding?.destroy?.()
    active.binding = undefined
    active.requestVersion++
    if (!model)
      return
    const listModel = model as Ui5ModelInstance & { version?: string, bindList?: (...args: unknown[]) => Ui5BindingHandle }
    if (typeof listModel.bindList !== 'function')
      throw new TypeError(`Model for aggregation "${name}" does not support list binding.`)
    const parentContext = modelContext.getBindingContext(modelName)
    const parentPath = parentContext?.getPath()
    const bindingPath = info.path ?? ''
    const path = bindingPath.startsWith('/') || !parentPath ? bindingPath : `${parentPath.replace(/\/$/, '')}/${bindingPath.replace(/^\/+/, '')}`
    active.binding = listModel.version
      ? listModel.bindList(path, info.parameters ?? {})
      : listModel.bindList(info.path, parentContext, info.sorters ?? info.sorter, info.filters, info.parameters)
    active.binding.attachChange?.(active.onChange)
    active.onChange()
  }
  active.onChange = () => {
    const list = active.binding
    if (!list)
      return
    const requestVersion = ++active.requestVersion
    const length = list.getLength?.() ?? 0
    const publish = (contexts: Ui5ModelBindingContext[]) => {
      if (requestVersion === active.requestVersion && active.binding === list)
        updateBoundAggregation(name, active, contexts.map((context, index) => createBoundAggregationItem(name, active, context, index)))
    }
    if (list.requestContexts) {
      void list.requestContexts(0, Math.max(1, length || 100)).then(publish, () => publish(list.getCurrentContexts?.() ?? []))
      return
    }
    publish(list.getContexts?.(0, length || 100) ?? list.getCurrentContexts?.() ?? [])
  }
  aggregationBindings.set(name, active)
  active.stopWatch = watch(() => [modelContext.getModel(modelName), modelContext.getBindingContext(modelName)] as const, ([model]) => bindToModel(model), { immediate: true, flush: 'sync' })
  return api
}
function unbindAggregation(name: string, suppressReset = false) {
  if (!ui5IllustrationMetadata.getAggregation(name))
    throw new Error(`Aggregation "${name}" does not exist in ${api}.`)
  const active = aggregationBindings.get(name)
  if (!active)
    return api
  const values = active.generatedItems
  disposeAggregationBinding(name, active)
  aggregationBindings.delete(name)
  if (!suppressReset) {
    const current = name === 'customData' ? [...customDataItems.value] : name === 'dependents' ? [...dependents.value] : [...dragDropConfig.value]
    if (name === 'customData')
      destroyCustomData()
    else if (name === 'dependents')
      setDependentsValue([])
    else
      setDragDropConfig([])
    if (name !== 'customData')
      destroyAggregationItems(name, current)
  }
  else {
    active.generatedItems = values
  }
  return api
}
function setManagedBindingContext(context: Ui5ModelBindingContext | null | undefined, modelName?: string) {
  const previousContext = modelContext.getBindingContext(modelName)
  modelContext.setBindingContext(context, modelName)
  const nextContext = modelContext.getBindingContext(modelName)
  const contextHasChanged = context && typeof (context as Ui5ModelBindingContext & { hasChanged?: unknown }).hasChanged === 'function'
    && (context as Ui5ModelBindingContext & { hasChanged: () => boolean }).hasChanged()
  if (previousContext !== nextContext || contextHasChanged)
    fireEvent('modelContextChange')
}
function setBindingContext(context: Ui5ModelBindingContext | null | undefined, modelName?: string) {
  const key = modelName ?? ''
  const active = objectBindings.get(key)
  if (active && active.context !== context) {
    disposeObjectBinding(active)
    objectBindings.delete(key)
  }
  setManagedBindingContext(context, key)
  return api
}
function fireEvent(eventId: string, parametersOrPreventDefault?: Record<string, unknown> | boolean, allowPreventDefaultOrBubbling = false, enableEventBubbling = false): Ui5IllustrationPublicApi | boolean {
  normalizeEventId(eventId)
  const parameters: Readonly<Record<string, unknown>> = typeof parametersOrPreventDefault === 'object' && parametersOrPreventDefault !== null ? Object.freeze({ ...parametersOrPreventDefault }) : Object.freeze({})
  const allowPreventDefault = typeof parametersOrPreventDefault === 'boolean' ? parametersOrPreventDefault : allowPreventDefaultOrBubbling
  const shouldBubble = typeof parametersOrPreventDefault === 'boolean' ? allowPreventDefaultOrBubbling : enableEventBubbling
  let defaultPrevented = false
  let bubbleCancelled = false
  const event: Ui5IllustrationEvent = {
    type: eventId,
    target: api,
    parameters,
    get defaultPrevented() { return defaultPrevented },
    preventDefault: () => defaultPrevented = true,
    cancelBubble: () => bubbleCancelled = true,
    getId: () => eventId,
    getSource: () => api,
    getParameter: name => parameters[name],
    getParameters: () => parameters,
  }
  for (const registration of [...(eventListeners.get(eventId) ?? [])]) {
    if (registration.once) {
      const registrations = eventListeners.get(eventId)
      const index = registrations?.indexOf(registration) ?? -1
      if (registrations && index >= 0) {
        registrations.splice(index, 1)
        if (!registrations.length)
          eventListeners.delete(eventId)
      }
    }
    registration.handler.call(registration.listener ?? api, event, registration.data)
  }
  if (shouldBubble && !bubbleCancelled) {
    const parent = instance?.parent?.exposed as { fireEvent?: Ui5IllustrationPublicApi['fireEvent'] } | undefined
    parent?.fireEvent?.(eventId, parameters, allowPreventDefault, true)
  }
  return allowPreventDefault ? !defaultPrevented : api
}
api = {
  getId: () => controlId.value,
  destroy,
  applySettings,
  clone,
  findAggregatedObjects,
  findElements: findAggregatedObjects,
  addEventDelegate,
  removeEventDelegate,
  attachBrowserEvent,
  detachBrowserEvent,
  data,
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
  getParent,
  getOriginInfo,
  prop: prop as Ui5IllustrationPublicApi['prop'],
  allowTextSelection,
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
  setVisible,
  getBlocked: () => blocked.value,
  setBlocked: value => setControlProperty('blocked', value),
  getBusy: () => busy.value,
  setBusy: value => setControlProperty('busy', value),
  isBusy: () => busy.value,
  getBusyIndicatorDelay: () => busyIndicatorDelay.value,
  setBusyIndicatorDelay: value => setControlProperty('busyIndicatorDelay', value),
  getBusyIndicatorSize: () => busyIndicatorSize.value,
  setBusyIndicatorSize: value => setControlProperty('busyIndicatorSize', value),
  getMetadata: () => ui5IllustrationMetadata,
  isA: name => ui5IllustrationMetadata.isA(name),
  isDestroyed: () => destroyed.value,
  getInterface: () => api,
  toString: () => `Element sap.m.Illustration#${controlId.value}`,
  getSet: () => illustrationSet.value,
  setSet: value => setValue('set', value),
  getMedia: () => media.value,
  setMedia: value => setValue('media', value),
  getType: () => type.value,
  setType: value => setValue('type', value),
  getDecorative: () => decorative.value,
  setDecorative: value => setValue('decorative', value),
  getAriaLabelledBy: () => [...labelIds.value],
  addAriaLabelledBy: (value) => {
    addAssociation('label', value)
    return api
  },
  removeAriaLabelledBy: value => removeAssociation('label', value),
  removeAllAriaLabelledBy: () => removeAssociations('label'),
  getAriaDescribedBy: () => [...descriptionIds.value],
  addAriaDescribedBy: (value) => {
    addAssociation('description', value)
    return api
  },
  removeAriaDescribedBy: value => removeAssociation('description', value),
  removeAllAriaDescribedBy: () => removeAssociations('description'),
  getFieldHelpDisplay,
  setFieldHelpDisplay,
  getProperty: (name) => {
    normalizeIllustrationProperty(name, undefined)
    return {
      visible: visible.value,
      blocked: blocked.value,
      busy: busy.value,
      busyIndicatorDelay: busyIndicatorDelay.value,
      busyIndicatorSize: busyIndicatorSize.value,
      set: illustrationSet.value,
      media: media.value,
      type: type.value,
      decorative: decorative.value,
      fieldGroupIds: [...fieldGroupIds.value],
    }[name]
  },
  setProperty: (name, value) => {
    if (name === 'visible')
      return setVisible(value as boolean)
    if (name === 'fieldGroupIds')
      return setFieldGroupIds(value as string[])
    if (name === 'blocked' || name === 'busy' || name === 'busyIndicatorDelay' || name === 'busyIndicatorSize')
      return setControlProperty(name, value)
    return setValue(name, value)
  },
  bindProperty,
  unbindProperty,
  getBinding,
  getBindingInfo,
  isBound,
  bindAggregation,
  unbindAggregation,
  placeAt,
  getFieldGroupIds: () => [...fieldGroupIds.value],
  setFieldGroupIds,
  checkFieldGroupIds,
  triggerValidateFieldGroup,
  getControlsByFieldGroupId,
  getControlsByFieldGroup: getControlsByFieldGroupId,
  getTooltip: () => tooltip.value,
  setTooltip,
  getTooltip_AsString: () => getTooltipAsString(tooltip.value),
  getTooltip_Text: () => getTooltipText(tooltip.value),
  destroyTooltip,
  addStyleClass: (name) => {
    if (!styleClasses.value.includes(name))
      styleClasses.value.push(name)
    return api
  },
  removeStyleClass: (name) => {
    styleClasses.value = styleClasses.value.filter(item => item !== name)
    return api
  },
  hasStyleClass: name => styleClasses.value.includes(name),
  toggleStyleClass: (name, force) => {
    const present = styleClasses.value.includes(name)
    if (force ?? !present)
      api.addStyleClass(name)
    else
      api.removeStyleClass(name)
    return api
  },
  attachEvent: (eventId, ...args) => attachEvent(eventId, ...args),
  attachEventOnce: (eventId, ...args) => attachEventOnce(eventId, ...args),
  detachEvent,
  fireEvent,
  hasListeners,
  getModel: (modelName?: string) => modelContext.getModel(modelName),
  setModel,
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
  attachFormatError: (...args) => attachManagedObjectEvent('formatError', ...args),
  detachFormatError: (handler, listener) => detachManagedObjectEvent('formatError', handler, listener),
  fireFormatError: parameters => fireManagedObjectEvent('formatError', parameters),
  attachParseError: (...args) => attachManagedObjectEvent('parseError', ...args),
  detachParseError: (handler, listener) => detachManagedObjectEvent('parseError', handler, listener),
  fireParseError: parameters => fireManagedObjectEvent('parseError', parameters),
  attachValidationError: (...args) => attachManagedObjectEvent('validationError', ...args),
  detachValidationError: (handler, listener) => detachManagedObjectEvent('validationError', handler, listener),
  fireValidationError: parameters => fireManagedObjectEvent('validationError', parameters),
  attachValidationSuccess: (...args) => attachManagedObjectEvent('validationSuccess', ...args),
  detachValidationSuccess: (handler, listener) => detachManagedObjectEvent('validationSuccess', handler, listener),
  fireValidationSuccess: parameters => fireManagedObjectEvent('validationSuccess', parameters),
  attachModelContextChange: (...args) => attachManagedObjectEvent('modelContextChange', ...args),
  detachModelContextChange: (handler, listener) => detachManagedObjectEvent('modelContextChange', handler, listener),
  fireModelContextChange: () => fireManagedObjectEvent('modelContextChange'),
  attachValidateFieldGroup: (...args) => attachManagedObjectEvent('validateFieldGroup', ...args),
  detachValidateFieldGroup: (handler, listener) => detachManagedObjectEvent('validateFieldGroup', handler, listener),
  fireValidateFieldGroup: fieldGroupIds => triggerValidateFieldGroup(fieldGroupIds),
}
for (const item of customDataItems.value)
  item.setParent(api)
setManagedChildParent(layoutData.value, api, 'layoutData')
syncDependents(dependents.value)
syncDragDropConfig(dragDropConfig.value)

withUi5ManagedObjectFallbacks(api, ui5IllustrationMetadata, { instance: getCurrentInstance() })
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
  <svg
    v-else-if="!destroyed"
    :id="controlId"
    ref="root"
    class="sapMIllustration"
    :class="[styleClasses, props.class, { sapUiLocalBusy: busyIndicatorVisible }]"
    :style="props.style"
    :role="decorative ? 'presentation' : 'img'"
    :aria-busy="busyIndicatorVisible || undefined"
    :aria-hidden="decorative ? 'true' : undefined"
    :aria-label="decorative ? undefined : (type || undefined)"
    :aria-labelledby="ids(labelIds)"
    :aria-describedby="ids(descriptionIds)"
    :title="getTooltipText(tooltip) || undefined"
    v-bind="{ ...$attrs, ...customDataDomAttributes }"
    @selectstart="onSelectStart"
  >
    <use :href="symbolId ? `#${symbolId}` : undefined" width="100%" height="100%" :inert="busyIndicatorVisible || blocked || undefined" />
    <foreignObject v-if="busyIndicatorVisible || blocked" x="0" y="0" width="100%" height="100%">
      <div v-if="blocked && !busyIndicatorVisible" class="sapUiBlockLayer sapUiBlockLayerOnly" tabindex="0" />
      <Ui5LocalBusyIndicator
        v-if="busyIndicatorVisible"
        class="sapUiBlockLayer"
        :size="busyIndicatorSize"
        :label="busyLabel"
        :value-text="busyValueText"
      />
    </foreignObject>
  </svg>
</template>
