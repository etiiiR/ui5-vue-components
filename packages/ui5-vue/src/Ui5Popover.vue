<script setup lang="ts">
import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { PropType } from 'vue'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5IBarParentContext } from './ui5IBarContext'

import type { Ui5PopoverAggregationName, Ui5PopoverAssociationTarget, Ui5PopoverContent, Ui5PopoverEventDelegate, Ui5PopoverGenericHandler, Ui5PopoverLifecycleEvent, Ui5PopoverLifecycleEventName, Ui5PopoverLifecycleHandler, Ui5PopoverPlacement, Ui5PopoverProps, Ui5PopoverPublicApi, Ui5PopoverTitleAlignment, Ui5PopoverValidateFieldGroupEvent, Ui5PopoverValidateFieldGroupHandler } from './ui5Popover'
import { useUi5ModelContext } from '@ui5-vue/core/ui5ModelContext'
import { cloneVNode, computed, defineComponent, getCurrentInstance, h, isVNode, nextTick, onBeforeUnmount, onBeforeUpdate, onMounted, onUpdated, reactive, ref, shallowReactive, shallowRef, toRaw, useId, useSlots, watch } from 'vue'
import { hasLocalUi5CompactDensity } from './internal/ui5OverlayDensity'
import Ui5OverlayTeleport from './internal/Ui5OverlayTeleport.vue'
import Ui5Bar from './Ui5Bar.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { createUi5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import { getTooltipAsString, getTooltipText } from './ui5ElementTooltip'
import { Ui5IBarContextProvider } from './ui5IBarContext'
import { sapIconRegistry } from './ui5IconRegistry'
import Ui5LocalBusyIndicator from './Ui5LocalBusyIndicator.vue'
import { ui5PopoverMetadata } from './ui5PopoverMetadata'
import { getUi5PopupNextZIndex } from './ui5PopupZIndex'
import Ui5Title from './Ui5Title.vue'
import { useUi5PopoverBindings } from './useUi5PopoverBindings'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5PopoverProps>(), {
  _autoClose: true,
  _ariaModal: true,
  _ariaRoleApplication: false,
  _alignTop: false,
  _sideGap: undefined,
  _alignEnd: false,
  busy: false,
  blocked: false,
  busyIndicatorDelay: 1000,
  busyIndicatorSize: 'Medium',
  visible: true,
  open: false,
  openBy: null,
  placement: 'Right',
  showHeader: true,
  title: null,
  titleAlignment: 'Auto',
  modal: false,
  offsetX: 0,
  offsetY: 0,
  showArrow: true,
  resizable: false,
  bounce: null,
  contentWidth: null,
  contentMinWidth: '',
  contentHeight: null,
  maxHeight: null,
  verticalScrolling: true,
  horizontalScrolling: true,
  enableScrolling: true,
  initialFocus: null,
  leftButton: null,
  rightButton: null,
  ariaLabelledBy: () => [],
  ariaDescribedBy: () => [],
  fieldGroupIds: () => [],
  tooltip: null,
})
const emit = defineEmits<{
  'update:busy': [value: boolean]
  'update:blocked': [value: boolean]
  'update:busyIndicatorDelay': [value: number]
  'update:busyIndicatorSize': [value: NonNullable<Ui5PopoverProps['busyIndicatorSize']>]
  'update:visible': [value: boolean]
  'update:open': [value: boolean]
  'update:title': [value: string | null]
  'update:titleAlignment': [value: Ui5PopoverTitleAlignment]
  'update:placement': [value: Ui5PopoverPlacement]
  'update:enableScrolling': [value: boolean]
  'update:verticalScrolling': [value: boolean]
  'update:horizontalScrolling': [value: boolean]
  'update:initialFocus': [value: string | HTMLElement | null]
  'update:content': [value: Ui5PopoverContent[]]
  'update:customHeader': [value: Ui5PopoverContent | null]
  'update:subHeader': [value: Ui5PopoverContent | null]
  'update:footer': [value: Ui5PopoverContent | null]
  'update:beginButton': [value: Ui5PopoverContent | null]
  'update:endButton': [value: Ui5PopoverContent | null]
  'update:leftButton': [value: string | null]
  'update:rightButton': [value: string | null]
  'update:showHeader': [value: boolean]
  'update:modal': [value: boolean]
  'update:offsetX': [value: number]
  'update:offsetY': [value: number]
  'update:showArrow': [value: boolean]
  'update:resizable': [value: boolean]
  'update:bounce': [value: boolean | null]
  'update:contentWidth': [value: string | null]
  'update:contentMinWidth': [value: string]
  'update:contentHeight': [value: string | null]
  'update:maxHeight': [value: string | null]
  'update:ariaLabelledBy': [value: string[]]
  'update:ariaDescribedBy': [value: string[]]
  'update:fieldGroupIds': [value: string[]]
  'update:tooltip': [value: Ui5ElementTooltip]
  'update:layoutData': [value: unknown]
  'beforeOpen': [event: { openBy: HTMLElement | null, preventDefault: () => void }]
  'afterOpen': [event: { openBy: HTMLElement | null }]
  'beforeClose': [event: { openBy: HTMLElement | null, preventDefault: () => void }]
  'afterClose': [event: { openBy: HTMLElement | null }]
  'validateFieldGroup': [event: Ui5PopoverValidateFieldGroupEvent]
}>()
const modelContext = useUi5ModelContext()
const emitUpdate = emit as unknown as (event: string, value: unknown) => void
let api!: Ui5PopoverPublicApi
const componentInstance = getCurrentInstance()
const explicitProperties = new Set(Object.keys(componentInstance?.vnode.props ?? {}).map(name => name.replace(/-([a-z])/g, (_match, letter: string) => letter.toUpperCase())))
const destroyed = shallowRef(false)
let cloneSequence = 0
watch(() => ({ ...props }), (next, previous) => {
  for (const name of Object.keys(next) as Array<keyof Ui5PopoverProps>) {
    if (next[name] !== previous[name])
      explicitProperties.add(name)
  }
})
const Ui5PopoverVNode = defineComponent({
  props: { node: { type: Object as PropType<Ui5PopoverContent>, required: true } },
  setup: nodeProps => () => nodeProps.node,
})

const generatedId = useId()
const slots = useSlots()
const footerBarContext: Ui5IBarParentContext = { context: 'footer', styleClasses: ['sapMTBNoBorders'] }
const popoverId = computed(() => props.id || `ui5-popover-${generatedId}`)
const controlVisible = ref(props.visible)
const openState = ref(false)
const titleState = ref(props.title)
const titleAlignmentState = ref<Ui5PopoverTitleAlignment>(props.titleAlignment)
const placementState = ref<Ui5PopoverPlacement>(props.placement)
const textSelectionAllowed = ref(true)
const propertyState = reactive({
  showHeader: props.showHeader,
  modal: props.modal,
  offsetX: props.offsetX,
  offsetY: props.offsetY,
  showArrow: props.showArrow,
  resizable: props.resizable,
  bounce: props.bounce,
  contentWidth: props.contentWidth,
  contentMinWidth: props.contentMinWidth,
  contentHeight: props.contentHeight,
  maxHeight: props.maxHeight,
  modalCssClass: '',
})
const enableScrollingState = ref(props.enableScrolling)
const verticalScrollingState = ref(props.verticalScrolling)
const horizontalScrollingState = ref(props.horizontalScrolling)
const initialFocusState = ref(props.initialFocus)
const contentState = ref<Ui5PopoverContent[]>([...(props.content ?? [])])
const aggregationState = reactive({
  customHeader: props.customHeader ?? null,
  subHeader: props.subHeader ?? null,
  footer: props.footer ?? null,
  beginButton: props.beginButton ?? (isVNode(props.leftButton) ? props.leftButton : null),
  endButton: props.endButton ?? (isVNode(props.rightButton) ? props.rightButton : null),
})
const associationState = reactive({
  fieldHelpDisplay: null as string | null,
  leftButton: getAssociationId(props.leftButton),
  rightButton: getAssociationId(props.rightButton),
})
const legacyButtonAggregations = {
  leftButton: isVNode(props.leftButton),
  rightButton: isVNode(props.rightButton),
}
const ariaLabelledByState = ref([...(props.ariaLabelledBy ?? [])])
const ariaDescribedByState = ref([...(props.ariaDescribedBy ?? [])])
const fieldGroupIdsState = ref([...(props.fieldGroupIds ?? [])])
const styleClasses = ref<string[]>([])
const validateFieldGroupListeners: Array<{ handler: (event: Ui5PopoverValidateFieldGroupEvent, data?: unknown) => unknown, data?: unknown, listener?: unknown }> = []
const lifecycleListeners: Record<Ui5PopoverLifecycleEventName, Array<{ handler: Ui5PopoverLifecycleHandler, data?: unknown, listener?: unknown }>> = {
  beforeOpen: [],
  afterOpen: [],
  beforeClose: [],
  afterClose: [],
}
const tooltipValue = shallowRef<Ui5ElementTooltip>(props.tooltip ?? null)
const layoutDataValue = shallowRef<unknown>(toRaw(props.layoutData ?? null))
const inheritedAggregations = shallowReactive({ customData: [] as unknown[], dependents: [] as unknown[], dragDropConfig: [] as unknown[] })
interface CustomDataValue { getKey?: () => string, getValue?: () => unknown, getWriteToDom?: () => boolean, setValue?: (value: unknown) => void, setWriteToDom?: (value: boolean) => void, key?: string, value?: unknown, writeToDom?: boolean }
function customDataKey(value: unknown) {
  const item = value as CustomDataValue | null
  return item?.getKey?.() ?? item?.key
}
function customDataValue(value: unknown) {
  const item = value as CustomDataValue | null
  return item?.getValue?.() ?? item?.value
}
const customDataAttrs = computed(() => Object.fromEntries(inheritedAggregations.customData.flatMap((value) => {
  const item = value as CustomDataValue
  const key = customDataKey(item)
  const content = customDataValue(item)
  return (item?.getWriteToDom?.() ?? item?.writeToDom) && key && !key.startsWith('sap-ui') && /^[\p{L}_][\p{L}\p{N}_.-]*$/u.test(key) && typeof content === 'string' ? [[`data-${key}`, content]] : []
})))
function data(): Record<string, unknown>
function data(key: string): unknown
function data(key: string, value: unknown, writeToDom?: boolean): Ui5PopoverPublicApi
function data(values: Record<string, unknown> | null): Ui5PopoverPublicApi
function data(key?: string | Record<string, unknown> | null, value?: unknown, writeToDom = false): unknown {
  if (arguments.length === 0)
    return Object.fromEntries(inheritedAggregations.customData.map(item => [customDataKey(item), customDataValue(item)]))
  if (arguments.length === 1) {
    if (key === null)
      return destroyAggregation('customData')
    if (typeof key === 'string') {
      const found = inheritedAggregations.customData.find(item => customDataKey(item) === key)
      return found ? customDataValue(found) : null
    }
    if (key && typeof key === 'object') {
      Object.entries(key).forEach(([name, value]) => data(name, value))
      return api
    }
    throw new TypeError('data() requires a key, map or null')
  }
  if (typeof key !== 'string')
    throw new TypeError('Custom data keys must be strings')
  const existing = inheritedAggregations.customData.find(item => customDataKey(item) === key) as CustomDataValue | undefined
  if (value !== null && !destroyed.value && existing?.setValue) {
    existing.setValue(value)
    if (arguments.length === 3)
      existing.setWriteToDom?.(writeToDom)
    return writeCollection('customData', [...inheritedAggregations.customData])
  }
  const next = inheritedAggregations.customData.filter(item => customDataKey(item) !== key)
  if (value !== null && !destroyed.value) {
    let currentValue: unknown = value
    const entry = { getId: () => `${popoverId.value}-data-${key}`, getKey: () => key, getValue: () => currentValue, getWriteToDom: () => writeToDom, setWriteToDom: (updated: boolean) => {
      writeToDom = updated
      inheritedAggregations.customData = [...inheritedAggregations.customData]
    }, setValue: (updated: unknown) => {
      currentValue = updated
      inheritedAggregations.customData = [...inheritedAggregations.customData]
    } }
    next.push(entry)
  }
  return writeCollection('customData', next)
}
function isInheritedAggregation(name: string): name is keyof typeof inheritedAggregations {
  return Object.hasOwn(inheritedAggregations, name)
}
function collection(name: Ui5PopoverAggregationName): unknown[] {
  return name === 'content' ? getContent() : isInheritedAggregation(name) ? [...inheritedAggregations[name]] : []
}
function aggregationId(value: unknown) {
  if (!value || typeof value !== 'object')
    return undefined
  const item = value as { getId?: () => string, id?: string, props?: { id?: string } }
  return item.getId?.() ?? item.id ?? item.props?.id
}
function writeCollection(name: Ui5PopoverAggregationName, next: unknown[]) {
  if (name === 'content') {
    contentState.value = next as Ui5PopoverContent[]
    emitContentChange()
  }
  else if (isInheritedAggregation(name)) {
    const previous = inheritedAggregations[name]
    inheritedAggregations[name] = next
    for (const value of new Set([...previous, ...next])) {
      if (!value || typeof value !== 'object' || previous.includes(value) === next.includes(value))
        continue
      const child = value as { setParent?: (parent: Ui5PopoverPublicApi | null) => void, setModel?: (model: object, name?: string) => void }
      child.setParent?.(next.includes(value) ? api : null)
      if (next.includes(value)) {
        for (const [modelName, model] of modelContext.getOwnModels())
          child.setModel?.(model, modelName)
      }
    }
  }
  return api
}
const popover = ref<HTMLElement | null>(null)
interface PopoverBrowserEventRegistration {
  eventType: string
  handler: (event: Event) => unknown
  listener: unknown
  proxy: EventListener
  element?: HTMLElement
}
const browserEventRegistrations: PopoverBrowserEventRegistration[] = []
const eventDelegates: Array<{ delegate: Ui5PopoverEventDelegate, listener: unknown, bindings: Array<{ name: string, handler: (event: Event) => void }> }> = []
function addEventDelegate(delegate: Ui5PopoverEventDelegate, listener: unknown = delegate) {
  if (!delegate || typeof delegate !== 'object')
    throw new TypeError('An event delegate object is required')
  const registration = { delegate, listener, bindings: [] as Array<{ name: string, handler: (event: Event) => void }> }
  for (const [name, callback] of Object.entries(delegate)) {
    if (!/^on[a-z]/.test(name) || typeof callback !== 'function')
      continue
    const handler = (event: Event) => callback.call(listener, event)
    const eventName = name.slice(2).toLowerCase()
    attachBrowserEvent(eventName, handler, listener)
    registration.bindings.push({ name: eventName, handler })
  }
  eventDelegates.push(registration)
  return api
}
function removeEventDelegate(delegate: Ui5PopoverEventDelegate) {
  for (let index = eventDelegates.length - 1; index >= 0; index--) {
    const registration = eventDelegates[index]!
    if (registration.delegate !== delegate)
      continue
    registration.bindings.forEach(binding => detachBrowserEvent(binding.name, binding.handler, registration.listener))
    eventDelegates.splice(index, 1)
  }
  return api
}
function notifyEventDelegates(name: 'onBeforeRendering' | 'onAfterRendering') {
  if (!popover.value)
    return
  for (const registration of [...eventDelegates]) {
    const callback = registration.delegate[name]
    if (typeof callback === 'function')
      callback.call(registration.listener)
  }
}
function findAggregatedObjects(recursive = false, predicate?: (value: unknown) => boolean, includeBindingTemplates = false) {
  const found: unknown[] = []
  const visited = new Set<unknown>()
  const visit = (value: unknown) => {
    if (value == null || visited.has(value))
      return
    if (Array.isArray(value)) {
      value.forEach(visit)
      return
    }
    if (typeof value !== 'object')
      return
    visited.add(value)
    if (!predicate || predicate(value))
      found.push(value)
    if (!recursive)
      return
    if (isVNode(value)) {
      if (Array.isArray(value.children))
        value.children.forEach(visit)
    }
    else {
      const child = value as { findAggregatedObjects?: (recursive: boolean, predicate?: (value: unknown) => boolean) => unknown[] }
      child.findAggregatedObjects?.(true, predicate).forEach(visit)
    }
  }
  for (const name of Object.keys(ui5PopoverMetadata.getAllAggregations())) {
    visit(getAggregation(name as Ui5PopoverAggregationName))
    if (includeBindingTemplates)
      visit(api.getBindingInfo(name)?.template)
  }
  return found
}
function getControlsByFieldGroupId(ids?: string | string[]) {
  const required = typeof ids === 'string' ? ids.split(',') : ids ?? []
  return [...popover.value?.querySelectorAll<HTMLElement>('[data-ui5-field-group-ids]') ?? []].filter((element) => {
    const groups = element.dataset.ui5FieldGroupIds?.split(',') ?? []
    return required.every(id => groups.includes(id))
  }).map(element => ({ getId: () => element.id, getDomRef: () => element, getFieldGroupIds: () => element.dataset.ui5FieldGroupIds?.split(',') ?? [] }))
}
const opener = ref<HTMLElement | null>(null)
const isNestedPopup = computed(() => Boolean(opener.value?.closest('.sapMPopover')))
const coords = ref({ left: 0, top: 0, side: 'Right' as 'Top' | 'Bottom' | 'Left' | 'Right', width: undefined as number | undefined })
const arrowStyle = ref<Record<string, string>>({})
const titleId = computed(() => `${popoverId.value}-title`)
// Slot presence is not reactive: track it so header/footer computeds update when a parent adds or removes a slot later.
const slotNames = shallowRef(new Set(Object.keys(slots)))
function hasSlot(name: string) {
  return slotNames.value.has(name)
}
onBeforeUpdate(() => {
  const next = new Set(Object.keys(slots))
  if (next.size !== slotNames.value.size || [...next].some(name => !slotNames.value.has(name)))
    slotNames.value = next
})
const hasCustomHeader = computed(() => Boolean(aggregationState.customHeader || hasSlot('customHeader')))
const hasHeader = computed(() => hasCustomHeader.value || (propertyState.showHeader && (titleState.value || hasSlot('header') || aggregationState.beginButton || aggregationState.endButton || hasSlot('beginButton') || hasSlot('endButton'))))
const hasHeaderActions = computed(() => Boolean(aggregationState.beginButton || aggregationState.endButton || hasSlot('beginButton') || hasSlot('endButton')))
const hasFooter = computed(() => Boolean(aggregationState.footer || hasSlot('footer')))
const labelledBy = computed(() => {
  const ids = [...(hasHeader.value && titleState.value ? [titleId.value] : []), ...ariaLabelledByState.value]
  return ids.length ? ids.join(' ') : undefined
})
const describedBy = computed(() => ariaDescribedByState.value.join(' ') || undefined)
const arrowClass = computed(() => {
  if (document.documentElement.dir.toLowerCase() === 'rtl' && placementState.value === 'PreferredLeftOrFlip')
    return 'sapMPopoverArrRight'
  return ({ Left: 'sapMPopoverArrRight', Right: 'sapMPopoverArrLeft', Top: 'sapMPopoverArrDown', Bottom: 'sapMPopoverArrUp' })[coords.value.side]
})
// PopoverRenderer: a single NavContainer / Page content adds sapMPopoverNav / sapMPopoverPage, and Popover#onBeforeRendering
// disables the popover's own scrolling for such scrollable content unless the scrolling properties were set explicitly.
const singleContent = ref<'Nav' | 'Page' | null>(null)
function scrollingSetExplicitly(name: 'verticalScrolling' | 'horizontalScrolling') {
  const rawProps = componentInstance?.vnode.props ?? {}
  const kebab = name.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)
  return rawProps[name] !== undefined || rawProps[kebab] !== undefined || scrollingSetters.has(name)
}
const scrollingSetters = new Set<string>()
const scrollingForceDisabled = computed(() => Boolean(singleContent.value) && !scrollingSetExplicitly('verticalScrolling') && !scrollingSetExplicitly('horizontalScrolling'))
/** Content can also arrive without a Popover update (e.g. a teleported NavContainer), so the scroll area is observed while rendered. */
let contentObserver: MutationObserver | undefined
watch(popover, (element) => {
  contentObserver?.disconnect()
  contentObserver = undefined
  const scroll = element?.querySelector('.sapMPopoverCont > .sapMPopoverScroll')
  if (scroll && typeof MutationObserver !== 'undefined') {
    contentObserver = new MutationObserver(detectSingleContent)
    contentObserver.observe(scroll, { childList: true, subtree: true })
  }
}, { flush: 'post' })
onBeforeUnmount(() => contentObserver?.disconnect())
function detectSingleContent() {
  const children = [...(popover.value?.querySelector('.sapMPopoverCont > .sapMPopoverScroll')?.children ?? [])]
  let only = children.length === 1 ? children[0] : null
  // A display: contents wrapper (e.g. a teleport target for moved content) does not count as content of its own.
  if (only instanceof HTMLElement && only.style.display === 'contents')
    only = only.children.length === 1 ? only.children[0]! : null
  const kind = only?.classList.contains('sapMNav') ? 'Nav' : only?.classList.contains('sapMPage') ? 'Page' : null
  if (singleContent.value !== kind)
    singleContent.value = kind
}
const popoverClasses = computed(() => [
  `sapMPopover${coords.value.side}`,
  hasHeader.value ? 'sapMPopoverWithBar' : 'sapMPopoverWithoutBar',
  aggregationState.subHeader || slots.subHeader ? 'sapMPopoverWithSubHeader' : 'sapMPopoverWithoutSubHeader',
  hasFooter.value ? 'sapMPopoverWithFooter' : 'sapMPopoverWithoutFooter',
  singleContent.value === 'Nav' && 'sapMPopoverNav',
  singleContent.value === 'Page' && 'sapMPopoverPage',
  (!verticalScrollingState.value || scrollingForceDisabled.value) && 'sapMPopoverVerScrollDisabled',
  (!horizontalScrollingState.value || scrollingForceDisabled.value) && 'sapMPopoverHorScrollDisabled',
  ...styleClasses.value,
  propertyState.showArrow && 'sapMPopoverWithArrow',
  propertyState.resizable && `sapMPopoverResizeHandle${coords.value.side === 'Bottom' ? 'BottomRight' : coords.value.side === 'Top' ? 'TopRight' : coords.value.side === 'Left' ? 'BottomLeft' : 'BottomRight'}`,
].filter(Boolean))
// Popup#open: every opened popup takes the next z-index of the shared Popup counter; the block layer sits just below it.
const zIndex = ref(0)
watch(openState, (value) => {
  if (value)
    zIndex.value = getUi5PopupNextZIndex()
}, { immediate: true, flush: 'sync' })
const popoverStyle = computed(() => ({
  zIndex: zIndex.value || undefined,
  left: `${coords.value.left}px`,
  top: `${coords.value.top}px`,
  width: coords.value.width ? `${coords.value.width}px` : undefined,
  maxHeight: propertyState.maxHeight || undefined,
}))
const contentStyle = computed(() => ({
  width: propertyState.contentWidth || undefined,
  minWidth: propertyState.contentMinWidth || undefined,
  height: propertyState.contentHeight || undefined,
}))
const blockLayerClasses = computed(() => ['sapMPopoverBLayer', ...propertyState.modalCssClass.split(/\s+/).filter(Boolean)])
const { dispose: disposeBindings, snapshotBindings, updateObjectBindingContext, ...bindingApi } = useUi5PopoverBindings(modelContext, () => api)
const inheritedState = reactive({ busy: props.busy, blocked: props.blocked, busyIndicatorDelay: props.busyIndicatorDelay, busyIndicatorSize: props.busyIndicatorSize })
const busyVisible = shallowRef(false)
watch(() => props.busy, value => inheritedState.busy = value)
watch(() => props.blocked, value => inheritedState.blocked = value)
watch(() => props.busyIndicatorDelay, value => inheritedState.busyIndicatorDelay = value)
watch(() => props.busyIndicatorSize, value => inheritedState.busyIndicatorSize = value)
watch(() => [inheritedState.busy, inheritedState.busyIndicatorDelay, openState.value, controlVisible.value] as const, ([busy, delay, open, visible], _, cleanup) => {
  busyVisible.value = false
  if (!busy || !open || !visible)
    return
  if (delay === 0) {
    busyVisible.value = true
    return
  }
  const timer = setTimeout(() => busyVisible.value = true, delay)
  cleanup(() => clearTimeout(timer))
}, { immediate: true })
function setInheritedProperty<K extends keyof typeof inheritedState>(name: K, value: (typeof inheritedState)[K]) {
  inheritedState[name] = value
  emitUpdate(`update:${name}`, value)
  return api
}
function publicMethod(name: string, ...args: unknown[]) {
  const method = (api as unknown as Record<string, unknown>)[name]
  if (typeof method !== 'function')
    throw new Error(`Unsupported Popover method: ${name}`)
  return method(...args)
}
const genericListeners = new Map<string, Array<{ handler: Ui5PopoverGenericHandler, listener: unknown, data: unknown }>>()
function attachEvent(name: string, dataOrHandler: unknown, handlerOrListener?: unknown, listener?: unknown) {
  if (name in lifecycleListeners || name === 'validateFieldGroup') {
    publicMethod(`attach${propertySuffix(name)}`, dataOrHandler, handlerOrListener, listener)
    return api
  }
  const handler = (typeof dataOrHandler === 'function' ? dataOrHandler : handlerOrListener) as Ui5PopoverGenericHandler
  if (typeof handler !== 'function')
    throw new TypeError('Event handler must be a function')
  const registrations = genericListeners.get(name) ?? []
  registrations.push({ handler, data: typeof dataOrHandler === 'function' ? undefined : dataOrHandler, listener: (typeof dataOrHandler === 'function' ? handlerOrListener : listener) ?? api })
  genericListeners.set(name, registrations)
  return api
}
function detachEvent(name: string, handler: Ui5PopoverGenericHandler, listener?: unknown) {
  if (name in lifecycleListeners || name === 'validateFieldGroup') {
    publicMethod(`detach${propertySuffix(name)}`, handler, listener)
    return api
  }
  const entries = genericListeners.get(name) ?? []
  const index = entries.findIndex(entry => entry.handler === handler && entry.listener === (listener ?? api))
  if (index >= 0)
    entries.splice(index, 1)
  return api
}
function attachEventOnce(name: string, dataOrHandler: unknown, handlerOrListener?: unknown, listener?: unknown) {
  const handler = (typeof dataOrHandler === 'function' ? dataOrHandler : handlerOrListener) as Ui5PopoverGenericHandler
  const context = (typeof dataOrHandler === 'function' ? handlerOrListener : listener) ?? api
  const data = typeof dataOrHandler === 'function' ? undefined : dataOrHandler
  const once: Ui5PopoverGenericHandler = (event) => {
    const source = event.getSource()
    const actualContext = context === api ? source : context
    source.detachEvent(name, once, actualContext)
    handler.call(actualContext, event, data)
  }
  return attachEvent(name, once, context)
}
function fireEvent(name: string, parameters?: Record<string, unknown>): Ui5PopoverPublicApi
function fireEvent(name: string, parameters: Record<string, unknown> | undefined, allowPreventDefault: true, enableEventBubbling?: boolean): boolean
function fireEvent(name: string, parameters: Record<string, unknown> | undefined, allowPreventDefault: boolean, enableEventBubbling?: boolean): Ui5PopoverPublicApi | boolean
function fireEvent(name: string, parameters: Record<string, unknown> = {}, allowPreventDefault = false, enableEventBubbling = false): Ui5PopoverPublicApi | boolean {
  let prevented = false
  let bubbleCancelled = false
  const snapshot: Readonly<Record<string, unknown>> = Object.freeze({ ...parameters, ...(name in lifecycleListeners ? { openBy: parameters.openBy ?? null } : {}) })
  const event = {
    type: name,
    target: api,
    parameters: snapshot,
    openBy: snapshot.openBy,
    fieldGroupIds: snapshot.fieldGroupIds,
    getId: () => name,
    getSource: () => api,
    getParameters: () => snapshot,
    getParameter: (key: string) => snapshot[key],
    preventDefault: () => {
      if (allowPreventDefault)
        prevented = true
    },
    isDefaultPrevented: () => prevented,
    cancelBubble: () => bubbleCancelled = true,
  }
  if (name in lifecycleListeners) {
    for (const registration of [...lifecycleListeners[name as Ui5PopoverLifecycleEventName]])
      registration.handler.call(registration.listener, event as unknown as Ui5PopoverLifecycleEvent, registration.data)
    emitUpdate(name, event)
  }
  else if (name === 'validateFieldGroup') {
    for (const registration of [...validateFieldGroupListeners])
      registration.handler.call(registration.listener, event as unknown as Ui5PopoverValidateFieldGroupEvent, registration.data)
    emitUpdate(name, event)
  }
  else {
    for (const registration of [...genericListeners.get(name) ?? []])
      registration.handler.call(registration.listener, event, registration.data)
  }
  if (enableEventBubbling && !bubbleCancelled) {
    const parent = api.getEventingParent() as { fireEvent?: Ui5PopoverPublicApi['fireEvent'] } | null
    if (parent?.fireEvent?.(name, parameters, allowPreventDefault, true) === false)
      prevented = true
  }
  return allowPreventDefault ? !prevented : api
}
function propertySuffix(name: string) {
  return name.charAt(0).toUpperCase() + name.slice(1)
}
function setProperty(name: string, value: unknown) {
  const metadata = ui5PopoverMetadata.getProperty(name)
  if (!metadata)
    throw new Error(`Unknown Popover property: ${name}`)
  const next = value ?? metadata.defaultValue
  if (metadata.type === 'boolean' && typeof next !== 'boolean' && next !== null)
    throw new TypeError(`${name} must be boolean`)
  if (metadata.type === 'int' && !Number.isInteger(next))
    throw new TypeError(`${name} must be an integer`)
  publicMethod(`set${propertySuffix(name)}`, next)
  return api
}
const styleClassApi = createUi5ControlStyleClassApi(
  () => styleClasses.value,
  value => styleClasses.value = value,
  () => popover.value,
  () => api,
)

function resolveElement(target?: string | HTMLElement | null) {
  const reference = target ?? props.openBy
  if (reference instanceof HTMLElement)
    return reference
  return typeof reference === 'string' ? document.getElementById(reference) : null
}

/** Popover#_getOpenByDomRef: the opener's popup anchor, i.e. Button#getPopupAnchorDomRef (its -inner element). */
function resolveAnchor(target?: string | HTMLElement | null) {
  const element = resolveElement(target)
  return element?.classList.contains('sapMBtn') ? element.querySelector<HTMLElement>(':scope > .sapMBtnInner') ?? element : element
}

/** Positioning getOpenerRect: the opener rect is rounded to avoid subpixel docking. */
function getOpenerRect(element: HTMLElement | null | undefined) {
  if (!element)
    return undefined
  const bcr = element.getBoundingClientRect()
  const left = Math.round(bcr.left)
  const top = Math.round(bcr.top)
  const width = Math.round(bcr.width)
  const height = Math.round(bcr.height)
  return { left, top, width, height, right: left + width, bottom: top + height, x: left, y: top }
}

function getRequestedWidth(content: HTMLElement | null) {
  const declaredWidth = propertyState.contentWidth
  // contentWidth "auto" (OverflowToolbar) sizes to the content, so the measured popover width is the requested width.
  if (!declaredWidth || !content || declaredWidth.trim() === 'auto')
    return popover.value?.getBoundingClientRect().width || 320

  const probe = document.createElement('div')
  probe.style.cssText = 'position:fixed;visibility:hidden;box-sizing:border-box;max-width:none;left:-10000px;top:0'
  probe.style.width = declaredWidth
  document.body.append(probe)
  const width = probe.getBoundingClientRect().width
  probe.remove()
  const numericWidth = Number.parseFloat(declaredWidth)
  const fallbackWidth = Number.isFinite(numericWidth)
    ? numericWidth * (declaredWidth.trim().endsWith('rem') ? Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16 : 1)
    : 0
  return Math.max(popover.value?.getBoundingClientRect().width || 0, width || fallbackWidth || 320)
}

function getIntrinsicHeaderWidth() {
  if (!popover.value)
    return 0
  const middle = popover.value.querySelector<HTMLElement>('.sapMPopoverHeader .sapMBarMiddle .sapMBarContainer')
  if (!middle)
    return 0
  const middleMinimum = 100
  const actionWidths = [...popover.value.querySelectorAll<HTMLElement>('.sapMPopoverHeader .sapMBarLeft, .sapMPopoverHeader .sapMBarRight')]
    .filter((group) => {
      const container = group.querySelector('.sapMBarContainer')
      return container ? container.children.length > 0 || Boolean(container.textContent?.trim()) : Boolean(group.textContent?.trim())
    })
    .reduce((sum, group) => {
      const container = group.querySelector<HTMLElement>('.sapMBarContainer')
      const style = getComputedStyle(group)
      const children = container ? [...container.children] : [...group.children]
      const childWidth = children.reduce((width, child) => {
        const childStyle = getComputedStyle(child)
        return width + (child as HTMLElement).getBoundingClientRect().width + (Number.parseFloat(childStyle.marginLeft) || 0) + (Number.parseFloat(childStyle.marginRight) || 0)
      }, 0)
      return sum + childWidth + (Number.parseFloat(style.paddingLeft) || 0) + (Number.parseFloat(style.paddingRight) || 0)
    }, 0)
  return middleMinimum + actionWidths
}

function calculatePosition(target?: string | HTMLElement) {
  opener.value = resolveElement(target)
  const anchor = resolveAnchor(opener.value)
  const content = popover.value?.querySelector<HTMLElement>('.sapMPopoverCont') ?? null
  const scrollArea = popover.value?.querySelector<HTMLElement>('.sapMPopoverScroll')
  scrollArea?.style.removeProperty('display')
  const rect = getOpenerRect(anchor)
  const requestedWidth = getRequestedWidth(content)
  const height = Math.round(popover.value?.getBoundingClientRect().height || 240)
  // SAP: with showArrow the arrow offset (0.5rem) and 10px margins apply; without an arrow both are 0.
  const arrowSize = propertyState.showArrow ? 8 : 0
  const edge = propertyState.showArrow ? 11 : 1
  // Popover#onAfterRendering: with an arrow `_marginTop` is 2px (plus the 1px shadow), not the 10px side margins.
  const topEdge = propertyState.showArrow ? 3 : 1
  const gap = arrowSize + 1
  const rtl = document.documentElement.dir.toLowerCase() === 'rtl'
  const preferred = placementState.value
  let side: 'Top' | 'Bottom' | 'Left' | 'Right' = preferred === 'Top' || preferred === 'Bottom' || preferred === 'Left' ? preferred : 'Right'
  if (rtl && (preferred === 'Left' || preferred === 'Right'))
    side = preferred === 'Left' ? 'Right' : 'Left'
  const horizontalGap = props._sideGap ?? (rtl && preferred === 'Right' ? arrowSize : gap)
  let oppositeFlip = false
  let preferredFlipSide: 'Top' | 'Bottom' | 'Left' | 'Right' | undefined
  if (rect) {
    const spaces = {
      top: rect.top - 11,
      bottom: window.innerHeight - rect.bottom - 11,
      left: rect.left - 11,
      right: window.innerWidth - rect.right - 11,
    }
    const logicalStart = rtl ? 'Right' : 'Left'
    const logicalEnd = rtl ? 'Left' : 'Right'
    if (preferred === 'PreferredLeftOrFlip')
      preferredFlipSide = logicalStart
    else if (preferred === 'PreferredRightOrFlip')
      preferredFlipSide = logicalEnd
    else if (preferred === 'PreferredTopOrFlip')
      preferredFlipSide = 'Top'
    else if (preferred === 'PreferredBottomOrFlip')
      preferredFlipSide = 'Bottom'
    const chooseSpaceSide = (first: 'Top' | 'Bottom' | 'Left' | 'Right', second: 'Top' | 'Bottom' | 'Left' | 'Right', requiredSpace: number, strategy: 'more' | 'preferred' | 'flip', preferredSide = first) => {
      const firstSpace = spaces[first.toLowerCase() as keyof typeof spaces]
      const secondSpace = spaces[second.toLowerCase() as keyof typeof spaces]
      if (strategy === 'flip') {
        const preferredSpace = preferredSide === first ? firstSpace : secondSpace
        return preferredSpace >= requiredSpace ? preferredSide : (preferredSide === first ? second : first)
      }
      if (strategy === 'preferred' && (preferredSide === first ? firstSpace : secondSpace) >= requiredSpace)
        return preferredSide
      if (firstSpace === secondSpace)
        return preferredSide
      return firstSpace > secondSpace ? first : second
    }
    const horizontal = (strategy: 'more' | 'preferred' | 'flip', preferredSide: 'Left' | 'Right') => chooseSpaceSide(logicalStart, logicalEnd, requestedWidth + gap, strategy, preferredSide)
    const vertical = (strategy: 'more' | 'preferred' | 'flip', preferredSide: 'Top' | 'Bottom') => chooseSpaceSide('Top', 'Bottom', height + gap, strategy, preferredSide)
    if (preferred === 'Vertical') {
      side = vertical('more', 'Bottom')
    }
    else if (preferred === 'Horizontal') {
      side = rtl ? 'Right' : horizontal('more', logicalEnd)
    }
    else if (preferred === 'VerticalPreferredTop' || preferred === 'VerticalPreferedTop') {
      side = vertical('preferred', 'Top')
    }
    else if (preferred === 'VerticalPreferredBottom' || preferred === 'VerticalPreferedBottom') {
      side = vertical('preferred', 'Bottom')
    }
    else if (preferred === 'HorizontalPreferredLeft' || preferred === 'HorizontalPreferedLeft') {
      side = rtl ? 'Right' : horizontal('preferred', logicalStart)
    }
    else if (preferred === 'HorizontalPreferredRight' || preferred === 'HorizontalPreferedRight') {
      side = rtl ? 'Right' : horizontal('preferred', logicalEnd)
    }
    else if (preferred === 'PreferredTopOrFlip') {
      side = vertical('flip', 'Top')
    }
    else if (preferred === 'PreferredBottomOrFlip') {
      side = vertical('flip', 'Bottom')
    }
    else if (preferred === 'PreferredLeftOrFlip') {
      side = rtl ? 'Right' : horizontal('flip', logicalStart)
      if (rtl)
        preferredFlipSide = 'Left'
    }
    else if (preferred === 'PreferredRightOrFlip') {
      side = rtl ? 'Right' : horizontal('flip', logicalEnd)
      if (rtl)
        preferredFlipSide = 'Right'
    }
    else if (preferred === 'Auto') {
      const horizontalFits = Math.max(spaces.left, spaces.right) >= requestedWidth + gap
      const verticalFits = Math.max(spaces.top, spaces.bottom) >= height + gap
      const preferHorizontal = window.innerWidth >= window.innerHeight
      if (preferHorizontal && horizontalFits) {
        side = rtl ? 'Right' : horizontal('more', logicalStart)
      }
      else if (!preferHorizontal && verticalFits) {
        side = vertical('more', 'Top')
      }
      else if (horizontalFits) {
        side = rtl ? 'Right' : horizontal('more', logicalStart)
      }
      else if (verticalFits) {
        side = vertical('more', 'Top')
      }
      else {
        const popoverArea = Math.max(1, requestedWidth * height)
        const availableHeight = Math.min(Math.max(0, window.innerHeight - 22), height)
        const availableWidth = Math.min(Math.max(0, window.innerWidth - 22), requestedWidth)
        const startSpace = rtl ? spaces.right : spaces.left
        const endSpace = rtl ? spaces.left : spaces.right
        const startCoverage = availableHeight * startSpace / popoverArea
        const endCoverage = availableHeight * endSpace / popoverArea
        const topCoverage = availableWidth * spaces.top / popoverArea
        const bottomCoverage = availableWidth * spaces.bottom / popoverArea
        const horizontalCoverage = Math.max(startCoverage, endCoverage)
        const verticalCoverage = Math.max(topCoverage, bottomCoverage)
        if (horizontalCoverage > verticalCoverage)
          side = rtl ? 'Right' : startCoverage >= endCoverage ? logicalStart : logicalEnd
        else if (verticalCoverage > horizontalCoverage)
          side = topCoverage >= bottomCoverage ? 'Top' : 'Bottom'
        else if (window.innerHeight > window.innerWidth)
          side = topCoverage >= bottomCoverage ? 'Top' : 'Bottom'
        else
          side = rtl ? 'Right' : startCoverage >= endCoverage ? logicalStart : logicalEnd
      }
    }
    oppositeFlip = preferredFlipSide !== undefined && side !== preferredFlipSide
  }
  const availableWidth = side === 'Left' && rect
    ? Math.min(requestedWidth, Math.max(0, rect.left - horizontalGap - edge))
    : side === 'Right' && rect
      ? Math.min(requestedWidth, Math.max(0, window.innerWidth - (oppositeFlip && preferredFlipSide === 'Left' ? rect.left : rect.right) - horizontalGap - edge))
      : Math.min(requestedWidth, Math.max(0, window.innerWidth - 2 * edge))
  const width = rtl && preferred === 'Right' && side === 'Left'
    ? Math.min(Math.max(availableWidth, getIntrinsicHeaderWidth(), (Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) * 13.25), Math.max(0, window.innerWidth - 22))
    : availableWidth
  let left = rect ? rect.left : (window.innerWidth - width) / 2
  let top = rect ? rect.top : (window.innerHeight - height) / 2
  // SAP Positioning rounds the opener and popover rects before docking.
  if (rect && (side === 'Right' || side === 'Left')) {
    top = props._alignTop ? Math.round(rect.top) : Math.round(rect.top) + (Math.round(rect.height) - height) / 2
  }
  else if (rect && (side === 'Top' || side === 'Bottom')) {
    // Positioning.computeAnchor: with an arrow the popover is centered on the opener; without one it is begin-aligned
    // ("begin top" at "begin bottom", mirrored in RTL). OverflowToolbar's _alignEnd docks the end edge instead.
    const beginAligned = rtl ? Math.round(rect.left) + Math.round(rect.width) - Math.round(width) : Math.round(rect.left)
    const endAligned = rtl ? Math.round(rect.left) : Math.round(rect.left) + Math.round(rect.width) - Math.round(width)
    left = props._alignEnd
      ? endAligned
      : propertyState.showArrow ? Math.round(rect.left) + (Math.round(rect.width) - Math.round(width)) / 2 : beginAligned
  }
  if (side === 'Right')
    left = (rect ? oppositeFlip && preferredFlipSide === 'Left' ? Math.round(rect.left) : Math.round(rect.left) + Math.round(rect.width) : left) + horizontalGap
  else if (side === 'Left')
    left = (rect ? oppositeFlip && preferredFlipSide === 'Right' ? rect.right - width : rect.left - width : left) - horizontalGap
  else if (side === 'Bottom')
    top = (rect ? oppositeFlip && preferredFlipSide === 'Top' ? rect.top : rect.bottom : top) + gap
  else if (side === 'Top')
    top = (rect ? oppositeFlip && preferredFlipSide === 'Bottom' ? rect.bottom - height : rect.top - height : top) - arrowSize
  left += propertyState.offsetX
  top += propertyState.offsetY
  coords.value = {
    left: Math.max(edge, Math.min(left, window.innerWidth - width - edge)),
    top: Math.max(topEdge, Math.min(top, window.innerHeight - height - edge)),
    side,
    width: width < requestedWidth ? Math.round(width) : undefined,
  }
  if (horizontalScrollingState.value && content && scrollArea && scrollArea.offsetWidth <= content.clientWidth)
    scrollArea.style.display = 'block'
  void nextTick(updateArrowOffset)
}

/** `Popover#_getArrowOffsetCss` via `Positioning.computeArrowOffset` (SAPUI5 1.153). */
function updateArrowOffset() {
  const popoverElement = popover.value
  const anchor = resolveAnchor(opener.value)
  const arrow = popoverElement?.querySelector<HTMLElement>(':scope > .sapMPopoverArr')
  if (!popoverElement || !anchor || !arrow || !propertyState.showArrow) {
    arrowStyle.value = {}
    return
  }
  const round = (element: Element) => {
    const bcr = element.getBoundingClientRect()
    return { left: Math.round(bcr.left), top: Math.round(bcr.top), width: Math.round(bcr.width), height: Math.round(bcr.height) }
  }
  const openerRect = round(anchor)
  const popoverRect = round(popoverElement)
  const arrowRect = arrow.getBoundingClientRect()
  // `_sap_m_Popover_ArrowOffset` falls back to 0.5rem; it is both the arrow size and the corner inset.
  const inset = (Number.parseFloat(getComputedStyle(document.documentElement).fontSize) || 16) * 0.5
  const style = getComputedStyle(popoverElement)
  const side = coords.value.side
  const rtl = document.documentElement.dir.toLowerCase() === 'rtl'
  const placeAlong = (raw: number, extent: number, arrowExtent: number) => {
    const high = extent - inset - arrowExtent
    return high < inset ? (extent - arrowExtent) / 2 : Math.min(Math.max(raw, inset), high)
  }
  if (side === 'Left' || side === 'Right') {
    const borderNear = Number.parseFloat(style.borderTopWidth) || 0
    arrowStyle.value = { top: `${placeAlong(openerRect.top - popoverRect.top - borderNear + 0.5 * (openerRect.height - arrowRect.height), popoverRect.height, arrowRect.height)}px` }
  }
  else if (rtl) {
    const borderNear = Number.parseFloat(style.borderRightWidth) || 0
    arrowStyle.value = { right: `${placeAlong(popoverRect.left + popoverRect.width - (openerRect.left + openerRect.width) + borderNear + 0.5 * (openerRect.width - arrowRect.width), popoverRect.width, arrowRect.width)}px` }
  }
  else {
    const borderNear = Number.parseFloat(style.borderLeftWidth) || 0
    arrowStyle.value = { left: `${placeAlong(openerRect.left - popoverRect.left - borderNear + 0.5 * (openerRect.width - arrowRect.width), popoverRect.width, arrowRect.width)}px` }
  }
}

function onOutsidePointer(event: PointerEvent) {
  const target = event.target as Node | null
  if (target && (popover.value?.contains(target) || opener.value?.contains(target)))
    return
  if (target instanceof Element && target.closest('[data-sap-ui-integration-popup-content]'))
    return
  if (!propertyState.modal && props._autoClose)
    close()
}
function onWindowChange() {
  calculatePosition(opener.value ?? undefined)
}
function attachListeners() {
  document.addEventListener('pointerdown', onOutsidePointer, true)
  window.addEventListener('resize', onWindowChange)
  window.addEventListener('scroll', onWindowChange, true)
}
function detachListeners() {
  document.removeEventListener('pointerdown', onOutsidePointer, true)
  window.removeEventListener('resize', onWindowChange)
  window.removeEventListener('scroll', onWindowChange, true)
}
function attachBrowserRegistration(registration: PopoverBrowserEventRegistration) {
  const element = popover.value
  if (!element || registration.element === element)
    return
  detachBrowserRegistration(registration)
  for (const eventName of registration.eventType.trim().split(/\s+/).filter(Boolean))
    element.addEventListener(eventName, registration.proxy)
  registration.element = element
}
function detachBrowserRegistration(registration: PopoverBrowserEventRegistration) {
  if (!registration.element)
    return
  for (const eventName of registration.eventType.trim().split(/\s+/).filter(Boolean))
    registration.element.removeEventListener(eventName, registration.proxy)
  registration.element = undefined
}
function bindBrowserEvents() {
  for (const registration of browserEventRegistrations)
    attachBrowserRegistration(registration)
}
function detachBrowserEvents() {
  for (const registration of browserEventRegistrations)
    detachBrowserRegistration(registration)
}
function detachAllBrowserEvents() {
  detachBrowserEvents()
  browserEventRegistrations.length = 0
}
function attachBrowserEvent(eventType: string, handler: (event: Event) => unknown, listener?: unknown) {
  if (!eventType || typeof handler !== 'function')
    return api
  const context = listener || api
  const registration: PopoverBrowserEventRegistration = {
    eventType,
    handler,
    listener: context,
    proxy: event => handler.call(context, event),
  }
  browserEventRegistrations.push(registration)
  attachBrowserRegistration(registration)
  return api
}
function detachBrowserEvent(eventType: string, handler: (event: Event) => unknown, listener?: unknown) {
  const context = listener || api
  for (let index = browserEventRegistrations.length - 1; index >= 0; index--) {
    const registration = browserEventRegistrations[index]!
    if (registration.eventType === eventType && registration.handler === handler && registration.listener === context) {
      detachBrowserRegistration(registration)
      browserEventRegistrations.splice(index, 1)
    }
  }
  return api
}
function open(target?: string | HTMLElement) {
  if (!controlVisible.value || destroyed.value)
    return api
  if (openState.value) {
    const nextOpener = resolveElement(target)
    if (!target || nextOpener === opener.value)
      return api
    close(false)
    if (!openState.value)
      nextTick(() => open(target))
    return api
  }
  let prevented = false
  const openByElement = resolveElement(target)
  fireLifecycleEvent(createLifecycleEvent('beforeOpen', openByElement))
  emit('beforeOpen', { openBy: openByElement, preventDefault: () => prevented = true })
  if (prevented || destroyed.value)
    return api
  opener.value = openByElement
  openState.value = true
  emit('update:open', true)
  nextTick(() => {
    if (destroyed.value || !openState.value)
      return
    calculatePosition(target)
    bindBrowserEvents()
    attachListeners()
    const requestedFocus = typeof initialFocusState.value === 'string'
      ? document.getElementById(initialFocusState.value)
      : initialFocusState.value
    const initialFocus = requestedFocus || popover.value?.querySelector<HTMLElement>('button:not([disabled]),[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')
    ;(initialFocus ?? popover.value)?.focus()
    fireLifecycleEvent(createLifecycleEvent('afterOpen', opener.value))
    emit('afterOpen', { openBy: opener.value })
  })
  return api
}
function openBy(target: string | HTMLElement) {
  return open(target)
}
function close(restoreFocus = true) {
  if (!openState.value)
    return api
  let prevented = false
  fireLifecycleEvent(createLifecycleEvent('beforeClose', opener.value))
  emit('beforeClose', { openBy: opener.value, preventDefault: () => prevented = true })
  if (prevented)
    return api
  detachBrowserEvents()
  openState.value = false
  emit('update:open', false)
  detachListeners()
  nextTick(() => {
    if (destroyed.value)
      return
    if (restoreFocus)
      opener.value?.focus()
    fireLifecycleEvent(createLifecycleEvent('afterClose', opener.value))
    emit('afterClose', { openBy: opener.value })
  })
  return api
}
function allowTextSelection(allow: boolean) {
  textSelectionAllowed.value = allow
  return api
}
function onSelectStart(event: Event) {
  if (!textSelectionAllowed.value) {
    event.preventDefault()
    event.stopPropagation()
  }
}
function setTitle(title: string | null) {
  titleState.value = title
  emit('update:title', title)
  return api
}
function prop(propertyName: string): unknown
function prop(propertyName: string, value: unknown): Ui5PopoverPublicApi | undefined
function prop(propertyName: string, value?: unknown): unknown {
  if (!ui5PopoverMetadata.getAllProperties()[propertyName]) {
    return undefined
  }
  const suffix = propertyName[0]!.toUpperCase() + propertyName.slice(1)
  const getter = (api as unknown as Record<string, unknown>)[`get${suffix}`]
  if (arguments.length === 1)
    return typeof getter === 'function' ? (getter as () => unknown).call(api) : undefined
  const setter = (api as unknown as Record<string, unknown>)[`set${suffix}`]
  if (typeof setter !== 'function') {
    return undefined
  }
  ;(setter as (next: unknown) => unknown).call(api, value)
  return api
}
function setVisible(value: boolean) {
  if (destroyed.value)
    return api
  controlVisible.value = value
  emit('update:visible', value)
  return api
}
type MutablePopoverProperty = 'showHeader' | 'modal' | 'offsetX' | 'offsetY' | 'showArrow' | 'resizable' | 'bounce' | 'contentWidth' | 'contentMinWidth' | 'contentHeight' | 'maxHeight'
function setPopoverProperty<K extends MutablePopoverProperty>(name: K, value: (typeof propertyState)[K]) {
  ;(propertyState as unknown as Record<MutablePopoverProperty, unknown>)[name] = value
  emitUpdate(`update:${name}`, value)
  if (openState.value)
    nextTick(() => calculatePosition(opener.value ?? undefined))
  return api
}
function setModal(modal: boolean, blockLayerClass = '') {
  propertyState.modalCssClass = blockLayerClass
  return setPopoverProperty('modal', modal)
}
function setVerticalScrolling(enabled: boolean) {
  scrollingSetters.add('verticalScrolling')
  verticalScrollingState.value = enabled
  emit('update:verticalScrolling', enabled)
  return api
}
function setHorizontalScrolling(enabled: boolean) {
  scrollingSetters.add('horizontalScrolling')
  horizontalScrollingState.value = enabled
  emit('update:horizontalScrolling', enabled)
  return api
}
function setTitleAlignment(alignment: Ui5PopoverTitleAlignment) {
  if (!['Auto', 'Start', 'Center'].includes(alignment))
    throw new TypeError('Property "titleAlignment" of sap.m.Popover must be a valid sap.m.TitleAlignment')
  titleAlignmentState.value = alignment
  emit('update:titleAlignment', alignment)
  return api
}
function setPlacement(placement: Ui5PopoverPlacement) {
  const placements: Ui5PopoverPlacement[] = ['Top', 'Bottom', 'Left', 'Right', 'Vertical', 'VerticalPreferedTop', 'VerticalPreferredTop', 'VerticalPreferedBottom', 'VerticalPreferredBottom', 'Horizontal', 'HorizontalPreferedLeft', 'HorizontalPreferredLeft', 'HorizontalPreferedRight', 'HorizontalPreferredRight', 'PreferredLeftOrFlip', 'PreferredRightOrFlip', 'PreferredTopOrFlip', 'PreferredBottomOrFlip', 'Auto']
  if (!placements.includes(placement))
    throw new TypeError('Property "placement" of sap.m.Popover must be a valid sap.m.PlacementType')
  placementState.value = placement
  emit('update:placement', placement)
  return api
}
function getEnableScrolling() {
  return enableScrollingState.value
}
function setEnableScrolling(enabled: boolean) {
  enableScrollingState.value = enabled
  verticalScrollingState.value = enabled
  horizontalScrollingState.value = enabled
  emit('update:enableScrolling', enabled)
  emit('update:verticalScrolling', enabled)
  emit('update:horizontalScrolling', enabled)
  return api
}
function getInitialFocus() {
  return initialFocusState.value
}
function setInitialFocus(target: string | HTMLElement | null) {
  initialFocusState.value = target
  emit('update:initialFocus', target)
  return api
}
function emitContentChange() {
  emit('update:content', [...contentState.value])
}
function getContent() {
  return [...contentState.value]
}
function addContent(content: Ui5PopoverContent) {
  return addAggregation('content', content)
}
function insertContent(content: Ui5PopoverContent, index: number) {
  return insertAggregation('content', content, index)
}
function indexOfContent(content: Ui5PopoverContent) {
  return contentState.value.indexOf(content)
}
function removeContent(contentOrIndex: Ui5PopoverContent | number) {
  return removeAggregation('content', contentOrIndex) as Ui5PopoverContent | null
}
function removeAllContent() {
  const removed = getContent()
  if (!removed.length)
    return removed
  contentState.value = []
  emitContentChange()
  return removed
}
function destroyContent() {
  removeAllContent()
  return api
}
type MutablePopoverAggregation = keyof typeof aggregationState
function setPopoverAggregation<K extends MutablePopoverAggregation>(name: K, content: Ui5PopoverContent | null) {
  aggregationState[name] = content
  emitUpdate(`update:${name}`, content)
  return api
}
function getAssociationId(target: Ui5PopoverAssociationTarget) {
  if (typeof target === 'string')
    return target
  if (typeof HTMLElement !== 'undefined' && target instanceof HTMLElement)
    return target.id || null
  if (isVNode(target)) {
    const id = target.props?.id
    return typeof id === 'string' ? id : null
  }
  if (target && typeof target === 'object' && 'getId' in target)
    return target.getId()
  return null
}
function setButtonAssociation(name: 'leftButton' | 'rightButton', target: Ui5PopoverAssociationTarget) {
  associationState[name] = getAssociationId(target)
  const aggregation = name === 'leftButton' ? 'beginButton' : 'endButton'
  if (isVNode(target)) {
    legacyButtonAggregations[name] = true
    setPopoverAggregation(aggregation, target)
  }
  else if (legacyButtonAggregations[name]) {
    legacyButtonAggregations[name] = false
    setPopoverAggregation(aggregation, null)
  }
  emitUpdate(`update:${name}`, associationState[name])
  return api
}
function destroyPopoverAggregation(name: MutablePopoverAggregation) {
  return setPopoverAggregation(name, null)
}
function getAggregation(name: Ui5PopoverAggregationName, defaultForCreation?: unknown) {
  if (isInheritedAggregation(name))
    return [...inheritedAggregations[name]]
  let value: unknown
  switch (name) {
    case 'content':
      value = getContent()
      break
    case 'customHeader':
      value = aggregationState.customHeader
      break
    case 'subHeader':
      value = aggregationState.subHeader
      break
    case 'footer':
      value = aggregationState.footer
      break
    case 'beginButton':
      value = aggregationState.beginButton
      break
    case 'endButton':
      value = aggregationState.endButton
      break
    case 'initialFocus':
      value = getInitialFocus()
      break
    case 'tooltip':
      value = tooltipValue.value
      break
    case 'layoutData':
      value = layoutDataValue.value
      break
  }
  return value == null && defaultForCreation != null ? defaultForCreation : value
}
function setAggregation(name: Ui5PopoverAggregationName, value: unknown) {
  if (isInheritedAggregation(name))
    return writeCollection(name, value == null ? [] : Array.isArray(value) ? [...value] : [value])
  switch (name) {
    case 'content':
      contentState.value = Array.isArray(value) ? [...value] as Ui5PopoverContent[] : value == null ? [] : [value as Ui5PopoverContent]
      emitContentChange()
      return api
    case 'customHeader': return setPopoverAggregation('customHeader', value as Ui5PopoverContent | null)
    case 'subHeader': return setPopoverAggregation('subHeader', value as Ui5PopoverContent | null)
    case 'footer': return setPopoverAggregation('footer', value as Ui5PopoverContent | null)
    case 'beginButton': return setPopoverAggregation('beginButton', value as Ui5PopoverContent | null)
    case 'endButton': return setPopoverAggregation('endButton', value as Ui5PopoverContent | null)
    case 'initialFocus': return setInitialFocus(value as string | HTMLElement | null)
    case 'tooltip': return setTooltip(value as Ui5ElementTooltip)
    case 'layoutData': return setLayoutData(value)
  }
}
function destroyAggregation(name: Ui5PopoverAggregationName) {
  if (isInheritedAggregation(name)) {
    const removed = removeAllAggregation(name)
    for (const value of removed) {
      if (value && typeof value === 'object')
        (value as { destroy?: () => void }).destroy?.()
    }
    return api
  }
  switch (name) {
    case 'content': return destroyContent()
    case 'customHeader': return destroyPopoverAggregation('customHeader')
    case 'subHeader': return destroyPopoverAggregation('subHeader')
    case 'footer': return destroyPopoverAggregation('footer')
    case 'beginButton': return destroyPopoverAggregation('beginButton')
    case 'endButton': return destroyPopoverAggregation('endButton')
    case 'initialFocus': return setInitialFocus(null)
    case 'tooltip': return destroyTooltip()
    case 'layoutData': return destroyLayoutData()
  }
}
function assertMultipleAggregation(name: Ui5PopoverAggregationName) {
  const aggregation = ui5PopoverMetadata.getAggregation(name)
  if (!aggregation)
    throw new Error(`Aggregation '${name}' does not exist in ${api}`)
  if (!aggregation.multiple)
    throw new Error(`Aggregation '${name}' of ${api} used with wrong cardinality (declared as 0..1)`)
}
function indexOfAggregation(name: Ui5PopoverAggregationName, object: unknown) {
  const aggregation = ui5PopoverMetadata.getAggregation(name)
  if (!aggregation)
    throw new Error(`Aggregation '${name}' does not exist in ${api}`)
  if (!aggregation.multiple)
    return getAggregation(name) == null ? -1 : -2
  return collection(name).indexOf(object)
}
function insertAggregation(name: Ui5PopoverAggregationName, object: unknown, index: number) {
  assertMultipleAggregation(name)
  if (object == null)
    return api
  const next = collection(name).filter(value => value !== object)
  const insertAt = index < 0 ? 0 : Math.min(index, next.length)
  next.splice(insertAt, 0, object)
  return writeCollection(name, next)
}
function addAggregation(name: Ui5PopoverAggregationName, object: unknown) {
  assertMultipleAggregation(name)
  if (object == null)
    return api
  const next = collection(name).filter(item => item !== object)
  next.push(object)
  return writeCollection(name, next)
}
function removeAggregation(name: Ui5PopoverAggregationName, objectOrIndex: unknown) {
  assertMultipleAggregation(name)
  const next = collection(name)
  const index = typeof objectOrIndex === 'number'
    ? objectOrIndex
    : typeof objectOrIndex === 'string'
      ? next.findIndex(item => aggregationId(item) === objectOrIndex)
      : next.indexOf(objectOrIndex)
  if (index < 0 || index >= next.length)
    return null
  const [removed] = next.splice(index, 1)
  writeCollection(name, next)
  return removed ?? null
}
function removeAllAggregation(name: Ui5PopoverAggregationName) {
  assertMultipleAggregation(name)
  const removed = collection(name)
  if (removed.length)
    writeCollection(name, [])
  return removed
}
function setLayoutData(value: unknown) {
  layoutDataValue.value = toRaw(value ?? null)
  emit('update:layoutData', layoutDataValue.value)
  return api
}
function destroyLayoutData() {
  return setLayoutData(null)
}
function updateAssociation(state: typeof ariaLabelledByState, event: 'update:ariaLabelledBy' | 'update:ariaDescribedBy') {
  const value = [...state.value]
  state.value = value
  emitUpdate(event, value)
}
function getAriaLabelledBy() {
  return [...ariaLabelledByState.value]
}
function addAriaLabelledBy(target: Ui5PopoverAssociationTarget) {
  const id = getAssociationId(target)
  if (id === null)
    return api
  ariaLabelledByState.value = [...ariaLabelledByState.value, id]
  updateAssociation(ariaLabelledByState, 'update:ariaLabelledBy')
  return api
}
function removeAriaLabelledBy(idOrIndex: Ui5PopoverAssociationTarget | number) {
  const index = typeof idOrIndex === 'number' ? idOrIndex : ariaLabelledByState.value.indexOf(getAssociationId(idOrIndex) ?? '')
  if (index < 0 || index >= ariaLabelledByState.value.length)
    return null
  const [removed] = ariaLabelledByState.value.splice(index, 1)
  updateAssociation(ariaLabelledByState, 'update:ariaLabelledBy')
  return removed
}
function indexOfAriaLabelledBy(id: Ui5PopoverAssociationTarget) {
  return ariaLabelledByState.value.indexOf(getAssociationId(id) ?? '')
}
function getAriaDescribedBy() {
  return [...ariaDescribedByState.value]
}
function addAriaDescribedBy(target: Ui5PopoverAssociationTarget) {
  const id = getAssociationId(target)
  if (id === null)
    return api
  ariaDescribedByState.value = [...ariaDescribedByState.value, id]
  updateAssociation(ariaDescribedByState, 'update:ariaDescribedBy')
  return api
}
function removeAriaDescribedBy(idOrIndex: Ui5PopoverAssociationTarget | number) {
  const index = typeof idOrIndex === 'number' ? idOrIndex : ariaDescribedByState.value.indexOf(getAssociationId(idOrIndex) ?? '')
  if (index < 0 || index >= ariaDescribedByState.value.length)
    return null
  const [removed] = ariaDescribedByState.value.splice(index, 1)
  updateAssociation(ariaDescribedByState, 'update:ariaDescribedBy')
  return removed
}
function indexOfAriaDescribedBy(id: Ui5PopoverAssociationTarget) {
  return ariaDescribedByState.value.indexOf(getAssociationId(id) ?? '')
}
function setFieldGroupIds(ids: string[]) {
  fieldGroupIdsState.value = [...ids]
  emit('update:fieldGroupIds', [...fieldGroupIdsState.value])
  return api
}

function setTooltip(value: Ui5ElementTooltip) {
  tooltipValue.value = value
  emit('update:tooltip', value)
  return api
}

function destroyTooltip() {
  const value = tooltipValue.value
  if (value && typeof value !== 'string')
    value.destroy?.()
  return setTooltip(null)
}
function checkFieldGroupIds(value?: string | string[]) {
  const expected = typeof value === 'string' ? (value ? value.split(',') : []) : value
  if (Array.isArray(expected))
    return expected.every(id => fieldGroupIdsState.value.includes(id))
  return fieldGroupIdsState.value.length > 0
}
function triggerValidateFieldGroup(ids: string[]) {
  fireValidateFieldGroup({ fieldGroupIds: ids })
}
function attachValidateFieldGroup(...args: [Ui5PopoverValidateFieldGroupHandler, unknown?] | [unknown, Ui5PopoverValidateFieldGroupHandler, unknown?]) {
  const [dataOrHandler, handlerOrListener, listener] = args
  const handler: Ui5PopoverValidateFieldGroupHandler = typeof dataOrHandler === 'function' ? dataOrHandler as Ui5PopoverValidateFieldGroupHandler : handlerOrListener as Ui5PopoverValidateFieldGroupHandler
  const data = typeof dataOrHandler === 'function' ? undefined : dataOrHandler
  const actualListener = typeof dataOrHandler === 'function' ? handlerOrListener : listener
  if (!validateFieldGroupListeners.some(entry => entry.handler === handler && entry.listener === actualListener))
    validateFieldGroupListeners.push({ handler, listener: actualListener, data })
  return api
}
function detachValidateFieldGroup(handler: Ui5PopoverValidateFieldGroupHandler, listener?: unknown) {
  const index = validateFieldGroupListeners.findIndex(entry => entry.handler === handler && entry.listener === listener)
  if (index >= 0)
    validateFieldGroupListeners.splice(index, 1)
  return api
}
function fireValidateFieldGroup(input: { fieldGroupIds: string[] }) {
  fireEvent('validateFieldGroup', { fieldGroupIds: Object.freeze([...input.fieldGroupIds]) }, false, true)
  return api
}
function createLifecycleEvent(type: Ui5PopoverLifecycleEventName, openBy: HTMLElement | null): Ui5PopoverLifecycleEvent {
  const parameters = Object.freeze({ openBy })
  return {
    isDefaultPrevented: () => false,
    cancelBubble: () => undefined,
    type,
    target: api,
    openBy,
    parameters,
    getId: () => type,
    getSource: () => api,
    getParameter: () => openBy,
    getParameters: () => parameters,
    preventDefault: () => undefined,
  }
}
function attachLifecycleEvent(type: Ui5PopoverLifecycleEventName, ...args: [Ui5PopoverLifecycleHandler, unknown?] | [unknown, Ui5PopoverLifecycleHandler, unknown?]) {
  const [dataOrHandler, handlerOrListener, listener] = args
  const handler = typeof dataOrHandler === 'function' ? dataOrHandler as Ui5PopoverLifecycleHandler : handlerOrListener as Ui5PopoverLifecycleHandler
  const data = typeof dataOrHandler === 'function' ? undefined : dataOrHandler
  const actualListener = (typeof dataOrHandler === 'function' ? handlerOrListener : listener) || api
  lifecycleListeners[type].push({ handler, data, listener: actualListener })
  return api
}
function detachLifecycleEvent(type: Ui5PopoverLifecycleEventName, handler: Ui5PopoverLifecycleHandler, listener?: unknown) {
  const actualListener = listener || api
  const index = lifecycleListeners[type].findIndex(entry => entry.handler === handler && entry.listener === actualListener)
  if (index >= 0)
    lifecycleListeners[type].splice(index, 1)
  return api
}
function fireLifecycleEvent(event: Ui5PopoverLifecycleEvent) {
  for (const registration of [...lifecycleListeners[event.type]])
    registration.handler.call(registration.listener, event, registration.data)
}
function firePublicLifecycleEvent(type: Ui5PopoverLifecycleEventName, parameters: { openBy?: HTMLElement | null } = {}) {
  const event = createLifecycleEvent(type, parameters.openBy ?? null)
  fireLifecycleEvent(event)
  switch (type) {
    case 'beforeOpen':
      emit('beforeOpen', event)
      break
    case 'afterOpen':
      emit('afterOpen', event)
      break
    case 'beforeClose':
      emit('beforeClose', event)
      break
    case 'afterClose':
      emit('afterClose', event)
      break
  }
  return api
}
function onFieldGroupFocusout(event: FocusEvent) {
  if (!fieldGroupIdsState.value.length)
    return
  const target = event.relatedTarget instanceof Element
    ? event.relatedTarget.closest<HTMLElement>('[data-ui5-field-group-ids]')
    : null
  const targetGroups = target?.dataset.ui5FieldGroupIds?.split(',') ?? []
  const leavingGroups = fieldGroupIdsState.value.filter(group => !targetGroups.includes(group))
  if (leavingGroups.length)
    triggerValidateFieldGroup(leavingGroups)
}
function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' && fieldGroupIdsState.value.length)
    triggerValidateFieldGroup(fieldGroupIdsState.value)
  if (event.key === 'Escape') {
    event.preventDefault()
    close()
    return
  }
  if (event.key !== 'Tab' || !popover.value)
    return

  const focusable = [...popover.value.querySelectorAll<HTMLElement>('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')]
    .filter(element => !element.hidden && element.getAttribute('aria-hidden') !== 'true')
  if (!focusable.length) {
    event.preventDefault()
    popover.value.focus()
    return
  }

  const first = focusable[0]
  const last = focusable.at(-1)!
  if (event.shiftKey && (document.activeElement === first || document.activeElement === popover.value)) {
    event.preventDefault()
    last.focus()
  }
  else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first.focus()
  }
}
watch(() => props.visible, (value) => {
  controlVisible.value = value
  if (value && props.open)
    open()
})
watch(() => props.open, (value) => {
  if (value)
    open()
  else
    close()
})
watch(() => props.openBy, () => {
  if (openState.value)
    nextTick(calculatePosition)
})
watch(() => props.titleAlignment, value => titleAlignmentState.value = value)
watch(() => props.title, value => titleState.value = value)
watch(() => props.placement, value => placementState.value = value)
watch(() => props.enableScrolling, value => enableScrollingState.value = value)
watch(() => props.verticalScrolling, value => verticalScrollingState.value = value)
watch(() => props.horizontalScrolling, value => horizontalScrollingState.value = value)
watch(() => props.initialFocus, value => initialFocusState.value = value)
watch(() => props.content, value => contentState.value = [...(value ?? [])])
watch(() => props.customHeader, value => aggregationState.customHeader = value ?? null)
watch(() => props.subHeader, value => aggregationState.subHeader = value ?? null)
watch(() => props.footer, value => aggregationState.footer = value ?? null)
watch(() => props.beginButton, value => aggregationState.beginButton = value ?? null)
watch(() => props.endButton, value => aggregationState.endButton = value ?? null)
watch(() => props.leftButton, (value) => {
  associationState.leftButton = getAssociationId(value)
  if (isVNode(value)) {
    legacyButtonAggregations.leftButton = true
    aggregationState.beginButton = value
  }
  else if (legacyButtonAggregations.leftButton) {
    legacyButtonAggregations.leftButton = false
    aggregationState.beginButton = null
  }
})
watch(() => props.rightButton, (value) => {
  associationState.rightButton = getAssociationId(value)
  if (isVNode(value)) {
    legacyButtonAggregations.rightButton = true
    aggregationState.endButton = value
  }
  else if (legacyButtonAggregations.rightButton) {
    legacyButtonAggregations.rightButton = false
    aggregationState.endButton = null
  }
})
watch(() => props.showHeader, value => propertyState.showHeader = value)
watch(() => props.modal, value => propertyState.modal = value)
watch(() => props.offsetX, value => propertyState.offsetX = value)
watch(() => props.offsetY, value => propertyState.offsetY = value)
watch(() => props.showArrow, value => propertyState.showArrow = value)
watch(() => props.resizable, value => propertyState.resizable = value)
watch(() => props.bounce, value => propertyState.bounce = value)
watch(() => props.contentWidth, value => propertyState.contentWidth = value)
watch(() => props.contentMinWidth, value => propertyState.contentMinWidth = value)
watch(() => props.contentHeight, value => propertyState.contentHeight = value)
watch(() => props.maxHeight, value => propertyState.maxHeight = value)
watch(() => props.ariaLabelledBy, value => ariaLabelledByState.value = [...(value ?? [])])
watch(() => props.ariaDescribedBy, value => ariaDescribedByState.value = [...(value ?? [])])
watch(() => props.fieldGroupIds, value => fieldGroupIdsState.value = [...(value ?? [])], { flush: 'sync' })
watch(() => props.tooltip, value => tooltipValue.value = value ?? null)
watch(() => props.layoutData, value => layoutDataValue.value = toRaw(value ?? null), { flush: 'sync' })
onBeforeUnmount(() => {
  detachListeners()
  detachAllBrowserEvents()
  destroyed.value = true
  for (const name of Object.keys(inheritedAggregations))
    destroyAggregation(name as Ui5PopoverAggregationName)
  genericListeners.clear()
  eventDelegates.splice(0)
})
onBeforeUpdate(() => notifyEventDelegates('onBeforeRendering'))
onUpdated(() => {
  detectSingleContent()
  notifyEventDelegates('onAfterRendering')
})
onMounted(() => {
  if (props.open)
    open()
})

function applySettings(settings: Record<string, unknown>) {
  for (const [name, value] of Object.entries(settings)) {
    if (name === 'id') {
      if (value !== popoverId.value)
        throw new Error('A mounted Vue control ID cannot be changed through applySettings')
    }
    else if (name === 'models' && value && typeof value === 'object') {
      if ('getProperty' in value || 'bindProperty' in value)
        api.setModel(value)
      else
        Object.entries(value).forEach(([modelName, model]) => api.setModel(model as Ui5ModelInstance, modelName))
    }
    else if (name === 'bindingContexts' && value && typeof value === 'object') {
      if ('getPath' in value)
        api.setBindingContext(value as Ui5ModelBindingContext)
      else
        Object.entries(value).forEach(([modelName, context]) => api.setBindingContext(context as Ui5ModelBindingContext, modelName))
    }
    else if (ui5PopoverMetadata.getAllProperties()[name]) {
      if ((typeof value === 'string' && /^\{[^{}]+\}$/.test(value)) || (value && typeof value === 'object' && 'path' in value))
        api.bindProperty(name, value as import('./ui5InputBase').Ui5BindingInput)
      else
        setProperty(name, value)
    }
    else if (ui5PopoverMetadata.getAllAggregations()[name]) {
      if (value && typeof value === 'object' && 'path' in value)
        api.bindAggregation(name, value as import('./ui5InputBase').Ui5BindingInput)
      else
        setAggregation(name as Ui5PopoverAggregationName, value)
    }
    else if (ui5PopoverMetadata.getAllAssociations()[name]) {
      if (Array.isArray(value)) {
        api.removeAllAssociation(name)
        value.forEach(id => api.addAssociation(name, String(id)))
      }
      else {
        api.setAssociation(name, value as Ui5PopoverAssociationTarget)
      }
    }
    else if (ui5PopoverMetadata.getAllEvents()[name]) {
      if (Array.isArray(value))
        attachEvent(name, value[0], value[1])
      else
        attachEvent(name, value)
    }
    else {
      throw new Error(`Unknown Popover setting: ${name}`)
    }
  }
  return api
}
api = {
  addEventDelegate,
  removeEventDelegate,
  findAggregatedObjects,
  findElements: findAggregatedObjects,
  getControlsByFieldGroupId,
  getControlsByFieldGroup: getControlsByFieldGroupId,
  data,
  getInterface: () => api,
  getParent: () => componentInstance?.parent?.exposed ?? null,
  getEventingParent: () => componentInstance?.parent?.exposed ?? null,
  getOriginInfo: (name) => {
    const value = api.getProperty(name)
    return value instanceof String ? (value as unknown as { originInfo?: unknown }).originInfo ?? null : null
  },
  isPropertyInitial: name => !explicitProperties.has(name) && !api.isBound(name),
  applySettings,
  clone: (suffix) => {
    const properties = Object.fromEntries(Object.keys(ui5PopoverMetadata.getAllProperties()).map(name => [name, api.getProperty(name)]))
    const cloneSuffix = suffix || `clone-${++cloneSequence}`
    const initializeBindings = snapshotBindings()
    const ownModels = [...modelContext.getOwnModels()]
    const ownContexts = [...modelContext.getOwnBindingContexts?.() ?? []]
    const customData = inheritedAggregations.customData.map(item => ({ key: customDataKey(item), value: customDataValue(item), writeToDom: (item as CustomDataValue).getWriteToDom?.() ?? false }))
    const otherCollections = { dependents: [...inheritedAggregations.dependents], dragDropConfig: [...inheritedAggregations.dragDropConfig] }
    const delegates = [...eventDelegates]
    const genericEvents = [...genericListeners].map(([name, registrations]) => ({ name, registrations: [...registrations] }))
    const lifecycleEvents = Object.entries(lifecycleListeners).map(([name, registrations]) => ({ name, registrations: [...registrations] }))
    const clonedVNode = (value: Ui5PopoverContent) => cloneVNode(value, typeof value.props?.id === 'string' ? { id: `${value.props.id}-${cloneSuffix}` } : undefined)
    return h(componentInstance!.type, {
      ...props,
      ...properties,
      ...Object.fromEntries(Object.entries(aggregationState).map(([name, value]) => [name, value ? clonedVNode(value) : null])),
      id: `${popoverId.value}-${cloneSuffix}`,
      content: getContent().map(clonedVNode),
      initialFocus: initialFocusState.value,
      tooltip: tooltipValue.value,
      layoutData: layoutDataValue.value,
      ariaLabelledBy: getAriaLabelledBy(),
      ariaDescribedBy: getAriaDescribedBy(),
      onVnodeMounted: (vnode) => {
        const clone = vnode.component?.exposed as unknown as Ui5PopoverPublicApi | undefined
        if (!clone)
          return
        for (const [name, model] of ownModels)
          clone.setModel(model, name)
        for (const [name, context] of ownContexts)
          clone.setBindingContext(context, name)
        for (const item of customData) {
          if (item.key)
            clone.data(item.key, item.value, item.writeToDom)
        }
        for (const name of ['dependents', 'dragDropConfig'] as const) {
          for (const item of otherCollections[name]) {
            const child = item as { clone?: (suffix: string) => unknown }
            clone.addAggregation(name, child?.clone ? child.clone(cloneSuffix) : isVNode(item) ? cloneVNode(item) : item)
          }
        }
        initializeBindings(clone)
        for (const registration of delegates)
          clone.addEventDelegate(registration.delegate, registration.listener)
        for (const { name, registrations } of genericEvents) {
          for (const registration of registrations)
            clone.attachEvent(name, registration.data, registration.handler, registration.listener === api ? clone : registration.listener)
        }
        for (const { name, registrations } of lifecycleEvents) {
          for (const registration of registrations)
            clone.attachEvent(name, registration.data, registration.handler, registration.listener === api ? clone : registration.listener)
        }
      },
    }, slots)
  },
  rerender: () => componentInstance?.proxy?.$forceUpdate(),
  isDestroyed: () => destroyed.value,
  destroy: () => {
    if (destroyed.value)
      return
    destroyed.value = true
    openState.value = false
    emit('update:open', false)
    controlVisible.value = false
    detachListeners()
    detachAllBrowserEvents()
    disposeBindings()
    for (const name of Object.keys(inheritedAggregations))
      destroyAggregation(name as Ui5PopoverAggregationName)
    genericListeners.clear()
    eventDelegates.splice(0)
    Object.values(lifecycleListeners).forEach(listeners => listeners.splice(0))
    validateFieldGroupListeners.splice(0)
  },
  getFocusDomRef: () => popover.value,
  focus: options => popover.value?.focus(options),
  getFocusInfo: () => ({ id: popoverId.value }),
  applyFocusInfo: (options) => {
    popover.value?.focus(options)
    return api
  },
  isFocusable: () => Boolean(popover.value && controlVisible.value),
  getFieldHelpDisplay: () => associationState.fieldHelpDisplay,
  setFieldHelpDisplay: (target) => {
    associationState.fieldHelpDisplay = getAssociationId(target)
    return api
  },
  attachFormatError: (...args: [unknown, unknown?, unknown?]) => attachEvent('formatError', ...args),
  detachFormatError: (handler, listener) => detachEvent('formatError', handler, listener),
  fireFormatError: parameters => fireEvent('formatError', parameters),
  attachParseError: (...args: [unknown, unknown?, unknown?]) => attachEvent('parseError', ...args),
  detachParseError: (handler, listener) => detachEvent('parseError', handler, listener),
  fireParseError: parameters => fireEvent('parseError', parameters),
  attachValidationError: (...args: [unknown, unknown?, unknown?]) => attachEvent('validationError', ...args),
  detachValidationError: (handler, listener) => detachEvent('validationError', handler, listener),
  fireValidationError: parameters => fireEvent('validationError', parameters),
  attachValidationSuccess: (...args: [unknown, unknown?, unknown?]) => attachEvent('validationSuccess', ...args),
  detachValidationSuccess: (handler, listener) => detachEvent('validationSuccess', handler, listener),
  fireValidationSuccess: parameters => fireEvent('validationSuccess', parameters),
  attachModelContextChange: (...args: [unknown, unknown?, unknown?]) => attachEvent('modelContextChange', ...args),
  detachModelContextChange: (handler, listener) => detachEvent('modelContextChange', handler, listener),
  fireModelContextChange: parameters => fireEvent('modelContextChange', parameters),
  getCustomData: () => collection('customData'),
  addCustomData: value => addAggregation('customData', value),
  insertCustomData: (value, index) => insertAggregation('customData', value, index),
  removeCustomData: value => removeAggregation('customData', value),
  removeAllCustomData: () => removeAllAggregation('customData'),
  destroyCustomData: () => destroyAggregation('customData'),
  indexOfCustomData: value => indexOfAggregation('customData', value),
  getDependents: () => collection('dependents'),
  addDependent: value => addAggregation('dependents', value),
  insertDependent: (value, index) => insertAggregation('dependents', value, index),
  removeDependent: value => removeAggregation('dependents', value),
  removeAllDependents: () => removeAllAggregation('dependents'),
  destroyDependents: () => destroyAggregation('dependents'),
  indexOfDependent: value => indexOfAggregation('dependents', value),
  getDragDropConfig: () => collection('dragDropConfig'),
  addDragDropConfig: value => addAggregation('dragDropConfig', value),
  insertDragDropConfig: (value, index) => insertAggregation('dragDropConfig', value, index),
  removeDragDropConfig: value => removeAggregation('dragDropConfig', value),
  removeAllDragDropConfig: () => removeAllAggregation('dragDropConfig'),
  destroyDragDropConfig: () => destroyAggregation('dragDropConfig'),
  indexOfDragDropConfig: value => indexOfAggregation('dragDropConfig', value),
  attachEvent,
  attachEventOnce,
  detachEvent,
  fireEvent,
  hasListeners: name => name in lifecycleListeners ? Boolean(lifecycleListeners[name as Ui5PopoverLifecycleEventName].length) : name === 'validateFieldGroup' ? Boolean(validateFieldGroupListeners.length) : Boolean(genericListeners.get(name)?.length),
  ...bindingApi,
  getProperty: name => publicMethod(`get${propertySuffix(name)}`),
  setProperty,
  resetProperty: (name) => {
    setProperty(name, null)
    explicitProperties.delete(name)
    return api
  },
  getBusy: () => inheritedState.busy,
  isBusy: () => inheritedState.busy,
  setBusy: value => setInheritedProperty('busy', value),
  getBlocked: () => inheritedState.blocked,
  setBlocked: value => setInheritedProperty('blocked', value),
  getBusyIndicatorDelay: () => inheritedState.busyIndicatorDelay,
  setBusyIndicatorDelay: value => setInheritedProperty('busyIndicatorDelay', value),
  getBusyIndicatorSize: () => inheritedState.busyIndicatorSize,
  setBusyIndicatorSize: value => setInheritedProperty('busyIndicatorSize', value),
  getAssociation: name => publicMethod(`get${propertySuffix(name)}`) as string | string[] | null,
  setAssociation: (name, value) => {
    if (name !== 'leftButton' && name !== 'rightButton' && name !== 'fieldHelpDisplay')
      throw new Error(`Association is not single: ${name}`)
    return publicMethod(`set${propertySuffix(name)}`, value) as Ui5PopoverPublicApi
  },
  addAssociation: (name, value) => publicMethod(`add${propertySuffix(name)}`, value) as Ui5PopoverPublicApi,
  removeAssociation: (name, value) => publicMethod(`remove${propertySuffix(name)}`, value) as string | null,
  removeAllAssociation: name => publicMethod(`removeAll${propertySuffix(name)}`) as string[],
  prop,
  getId: () => popoverId.value,
  toString: () => `Element ${ui5PopoverMetadata.getName()}#${popoverId.value}`,
  getIdForLabel: () => popoverId.value,
  getDomRef: () => popover.value,
  getVisible: () => controlVisible.value,
  setVisible,
  allowTextSelection,
  ...styleClassApi,
  getMetadata: () => ui5PopoverMetadata,
  isA: name => ui5PopoverMetadata.isA(name),
  getTooltip: () => tooltipValue.value,
  getModel: (modelName?: string) => modelContext.getModel(modelName),
  setModel(model: Ui5ModelInstance | null | undefined, modelName?: string) {
    const previous = modelContext.getModel(modelName)
    modelContext.setModel(model, modelName)
    if (previous !== modelContext.getModel(modelName))
      fireEvent('modelContextChange')
    return api
  },
  hasModel: (modelName?: string) => modelContext.hasModel(modelName),
  getOwnModels: () => modelContext.getOwnModels(),
  getBindingContext: (modelName?: string) => modelContext.getBindingContext(modelName),
  setBindingContext(context: Ui5ModelBindingContext | null | undefined, modelName?: string) {
    if (updateObjectBindingContext(context, modelName))
      return api
    const previous = modelContext.getBindingContext(modelName)
    modelContext.setBindingContext(context, modelName)
    if (previous !== modelContext.getBindingContext(modelName))
      fireEvent('modelContextChange')
    return api
  },
  getBindingContextPath: (modelName?: string) => modelContext.getBindingContext(modelName)?.getPath(),
  setTooltip,
  getTooltip_AsString: () => getTooltipAsString(tooltipValue.value),
  getTooltip_Text: () => getTooltipText(tooltipValue.value),
  destroyTooltip,
  getLayoutData: () => layoutDataValue.value,
  setLayoutData,
  destroyLayoutData,
  getAggregation,
  setAggregation,
  indexOfAggregation,
  insertAggregation,
  addAggregation,
  removeAggregation,
  removeAllAggregation,
  destroyAggregation,
  getFieldGroupIds: () => [...fieldGroupIdsState.value],
  setFieldGroupIds,
  checkFieldGroupIds,
  triggerValidateFieldGroup,
  attachValidateFieldGroup,
  detachValidateFieldGroup,
  fireValidateFieldGroup,
  attachBeforeOpen: ((...args: [Ui5PopoverLifecycleHandler, unknown?] | [unknown, Ui5PopoverLifecycleHandler, unknown?]) => attachLifecycleEvent('beforeOpen', ...args)) as Ui5PopoverPublicApi['attachBeforeOpen'],
  detachBeforeOpen: (handler, listener) => detachLifecycleEvent('beforeOpen', handler, listener),
  attachAfterOpen: ((...args: [Ui5PopoverLifecycleHandler, unknown?] | [unknown, Ui5PopoverLifecycleHandler, unknown?]) => attachLifecycleEvent('afterOpen', ...args)) as Ui5PopoverPublicApi['attachAfterOpen'],
  detachAfterOpen: (handler, listener) => detachLifecycleEvent('afterOpen', handler, listener),
  attachBeforeClose: ((...args: [Ui5PopoverLifecycleHandler, unknown?] | [unknown, Ui5PopoverLifecycleHandler, unknown?]) => attachLifecycleEvent('beforeClose', ...args)) as Ui5PopoverPublicApi['attachBeforeClose'],
  detachBeforeClose: (handler, listener) => detachLifecycleEvent('beforeClose', handler, listener),
  attachAfterClose: ((...args: [Ui5PopoverLifecycleHandler, unknown?] | [unknown, Ui5PopoverLifecycleHandler, unknown?]) => attachLifecycleEvent('afterClose', ...args)) as Ui5PopoverPublicApi['attachAfterClose'],
  detachAfterClose: (handler, listener) => detachLifecycleEvent('afterClose', handler, listener),
  fireBeforeOpen: parameters => firePublicLifecycleEvent('beforeOpen', parameters),
  fireAfterOpen: parameters => firePublicLifecycleEvent('afterOpen', parameters),
  fireBeforeClose: parameters => firePublicLifecycleEvent('beforeClose', parameters),
  fireAfterClose: parameters => firePublicLifecycleEvent('afterClose', parameters),
  attachBrowserEvent,
  detachBrowserEvent,
  getTitle: () => titleState.value,
  setTitle,
  getShowHeader: () => propertyState.showHeader,
  setShowHeader: value => setPopoverProperty('showHeader', value),
  getModal: () => propertyState.modal,
  setModal,
  getOffsetX: () => propertyState.offsetX,
  setOffsetX: value => setPopoverProperty('offsetX', value),
  getOffsetY: () => propertyState.offsetY,
  setOffsetY: value => setPopoverProperty('offsetY', value),
  getShowArrow: () => propertyState.showArrow,
  setShowArrow: value => setPopoverProperty('showArrow', value),
  getResizable: () => propertyState.resizable,
  setResizable: value => setPopoverProperty('resizable', value),
  getBounce: () => propertyState.bounce,
  setBounce: value => setPopoverProperty('bounce', value),
  getContentWidth: () => propertyState.contentWidth,
  setContentWidth: value => setPopoverProperty('contentWidth', value),
  getContentMinWidth: () => propertyState.contentMinWidth,
  setContentMinWidth: value => setPopoverProperty('contentMinWidth', value),
  getContentHeight: () => propertyState.contentHeight,
  setContentHeight: value => setPopoverProperty('contentHeight', value),
  getMaxHeight: () => propertyState.maxHeight,
  setMaxHeight: value => setPopoverProperty('maxHeight', value),
  getTitleAlignment: () => titleAlignmentState.value,
  setTitleAlignment,
  getPlacement: () => placementState.value,
  setPlacement,
  getEnableScrolling,
  setEnableScrolling,
  getVerticalScrolling: () => verticalScrollingState.value,
  setVerticalScrolling,
  getHorizontalScrolling: () => horizontalScrollingState.value,
  setHorizontalScrolling,
  getInitialFocus,
  setInitialFocus,
  destroyInitialFocus: () => setInitialFocus(null),
  getContent,
  addContent,
  insertContent,
  removeContent,
  removeAllContent,
  destroyContent,
  indexOfContent,
  getCustomHeader: () => aggregationState.customHeader,
  setCustomHeader: content => setPopoverAggregation('customHeader', content),
  destroyCustomHeader: () => destroyPopoverAggregation('customHeader'),
  getSubHeader: () => aggregationState.subHeader,
  setSubHeader: content => setPopoverAggregation('subHeader', content),
  destroySubHeader: () => destroyPopoverAggregation('subHeader'),
  getFooter: () => aggregationState.footer,
  setFooter: content => setPopoverAggregation('footer', content),
  destroyFooter: () => destroyPopoverAggregation('footer'),
  getBeginButton: () => aggregationState.beginButton,
  setBeginButton: content => setPopoverAggregation('beginButton', content),
  destroyBeginButton: () => destroyPopoverAggregation('beginButton'),
  getEndButton: () => aggregationState.endButton,
  setEndButton: content => setPopoverAggregation('endButton', content),
  destroyEndButton: () => destroyPopoverAggregation('endButton'),
  getLeftButton: () => associationState.leftButton,
  setLeftButton: button => setButtonAssociation('leftButton', button),
  getRightButton: () => associationState.rightButton,
  setRightButton: button => setButtonAssociation('rightButton', button),
  getAriaLabelledBy,
  addAriaLabelledBy,
  removeAriaLabelledBy,
  removeAllAriaLabelledBy: () => {
    const removed = getAriaLabelledBy()
    ariaLabelledByState.value = []
    updateAssociation(ariaLabelledByState, 'update:ariaLabelledBy')
    return removed
  },
  indexOfAriaLabelledBy,
  getAriaDescribedBy,
  addAriaDescribedBy,
  removeAriaDescribedBy,
  removeAllAriaDescribedBy: () => {
    const removed = getAriaDescribedBy()
    ariaDescribedByState.value = []
    updateAssociation(ariaDescribedByState, 'update:ariaDescribedBy')
    return removed
  },
  indexOfAriaDescribedBy,
  isOpen: () => openState.value,
  _getCalculatedPlacement: () => coords.value.side,
  _reposition: () => {
    if (openState.value)
      calculatePosition(opener.value ?? undefined)
  },
  open,
  openBy,
  close,
}
for (const name of Object.keys(ui5PopoverMetadata.getAllProperties())) {
  const methods = api as unknown as Record<string, unknown>
  const methodName = `set${propertySuffix(name)}`
  const setter = methods[methodName]
  if (typeof setter === 'function') {
    methods[methodName] = (...args: unknown[]) => {
      explicitProperties.add(name)
      return setter(...args)
    }
  }
}
defineExpose(withUi5ControlBase(api, ui5PopoverMetadata, { instance: getCurrentInstance(), modelContext }))
</script>

<template>
  <Ui5OverlayTeleport :compact="hasLocalUi5CompactDensity(opener)">
    <div v-if="openState && controlVisible && propertyState.modal" class="sapMPopoverBlockLayer sapUiBLy" :class="blockLayerClasses" :style="{ zIndex: zIndex ? zIndex - 2 : undefined }" aria-hidden="true" />
    <div v-if="openState && controlVisible" v-bind="{ ...$attrs, ...customDataAttrs, 'aria-busy': busyVisible || undefined }" :id="popoverId" ref="popover" class="sapUI5Scope sapMPopover sapMPopup-CTX" :class="popoverClasses" :style="popoverStyle" :title="getTooltipAsString(tooltipValue) || undefined" role="dialog" :aria-modal="props._ariaModal ? 'true' : undefined" :aria-labelledby="labelledBy" :aria-describedby="describedBy" :data-ui5-field-group-ids="fieldGroupIdsState.length ? fieldGroupIdsState.join(',') : undefined" :data-sap-ui-integration-popup-content="isNestedPopup ? '' : undefined" tabindex="-1" @keydown="onKeydown" @focusout="onFieldGroupFocusout" @selectstart="onSelectStart">
      <Ui5LocalBusyIndicator v-if="busyVisible" :id="`${popoverId}-busyIndicator`" class="sapUiBlockLayer" :size="inheritedState.busyIndicatorSize" />
      <div v-else-if="inheritedState.blocked" class="sapUiBlockLayer sapUiBlockLayerOnly" tabindex="0" aria-hidden="true" />
      <div class="sapMPopoverWrapper" :inert="busyVisible || inheritedState.blocked">
        <header v-if="hasHeader" class="sapMPopoverHeader" :class="{ sapMPopoverHeaderWithActions: hasHeaderActions }">
          <template v-if="hasCustomHeader">
            <Ui5PopoverVNode v-if="aggregationState.customHeader" :node="aggregationState.customHeader" />
            <slot v-else name="customHeader" />
          </template>
          <slot v-else name="header">
            <Ui5Bar design="Header" :title-alignment="titleAlignmentState">
              <template v-if="aggregationState.beginButton || $slots.beginButton" #left>
                <Ui5PopoverVNode v-if="aggregationState.beginButton" :node="aggregationState.beginButton" />
                <slot v-else name="beginButton" />
              </template>
              <template #middle>
                <Ui5Title :id="titleId" :text="titleState" level="Auto" title-style="Auto" class="sapMPopoverHeaderTitle sapMBarChild" />
              </template>
              <template #right>
                <Ui5PopoverVNode v-if="aggregationState.endButton" :node="aggregationState.endButton" />
                <slot v-else name="endButton" />
              </template>
            </Ui5Bar>
          </slot>
        </header>
        <header v-if="aggregationState.subHeader || $slots.subHeader" class="sapMPopoverSubHeader">
          <Ui5PopoverVNode v-if="aggregationState.subHeader" :node="aggregationState.subHeader" />
          <slot v-else name="subHeader" />
        </header>
        <div :id="`${popoverId}-cont`" class="sapMPopoverCont" :style="contentStyle" :role="props._ariaRoleApplication ? 'application' : undefined">
          <div :id="`${popoverId}-scroll`" class="sapMPopoverScroll">
            <template v-if="contentState.length">
              <Ui5PopoverVNode v-for="(content, index) in contentState" :key="index" :node="content" />
            </template>
            <slot v-else />
          </div>
        </div>
        <footer v-if="hasFooter" class="sapMPopoverFooter">
          <!-- PopoverRenderer: an IBar footer gets _applyContextClassFor("footer") and sapMTBNoBorders. -->
          <Ui5IBarContextProvider :value="footerBarContext">
            <Ui5PopoverVNode v-if="aggregationState.footer" :node="aggregationState.footer" />
            <slot v-else name="footer">
              <slot name="beginButton" /><span class="sapMBarSpacer" /><slot name="endButton" />
            </slot>
          </Ui5IBarContextProvider>
        </footer>
      </div>
      <span v-if="propertyState.showArrow" :id="`${popoverId}-arrow`" class="sapMPopoverArr" :class="arrowClass" :style="arrowStyle" />
      <div v-if="propertyState.resizable || $slots.resizeHandle" :id="`${popoverId}-resizeHandle`" class="sapMPopoverResizeHandle" aria-hidden="true">
        <slot name="resizeHandle">
          <span class="sapMPopoverResizeHandleIcon sapUiIcon" :data-sap-ui-icon-content="sapIconRegistry['resize-corner'].content" style="font-family: 'SAP-icons'" />
        </slot>
      </div>
    </div>
  </Ui5OverlayTeleport>
</template>

<style>
.sapMPopoverHeader > .sapMBar {
  width: auto;
}

.sapMPopoverHeader .sapMBarMiddle {
  text-align: start;
}

.sapMPopoverHeader .sapMBarMiddle > .sapMBarPH {
  display: flex;
}

.sapUiRtl .sapMPopoverHeader .sapMBarRight {
  padding-right: 0 !important;
  padding-left: 1rem !important;
}

.sapMPopoverHeader .sapMBarLeft:has(> .sapMBarEmpty) {
  padding: 0;
}

.sapMPopoverCont {
  box-sizing: border-box;
  max-width: 100%;
}

.sapMPopoverHeader .sapMBarMiddle .sapMBarContainer {
  box-sizing: border-box;
  min-width: min(6.25rem, calc(100% - 7rem));
  padding: 0 1rem;
}

.sapMPopoverHeaderWithActions .sapMBarMiddle .sapMBarContainer {
  max-width: calc(100% - 8rem);
  overflow: hidden;
}

.sapUiRtl .sapMPopoverHeaderWithActions .sapMBarMiddle .sapMBarContainer {
  max-width: calc(100% - 7rem);
}

body.sapUiRtl.sapUiSizeCompact .sapMPopoverHeaderWithActions .sapMBarMiddle .sapMBarContainer {
  max-width: calc(100% - 6.75rem);
}

.sapMPopoverHeaderWithActions .sapMPopoverHeaderTitle {
  max-width: 100%;
  overflow: hidden;
  text-overflow: ellipsis;
}
</style>
