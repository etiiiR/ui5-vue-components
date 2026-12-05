<script setup lang="ts">
import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { Component, PropType, VNode } from 'vue'
import type { Ui5CustomData, Ui5CustomDataSettings } from './ui5CustomData'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5BindingHandle, Ui5BindingInfo, Ui5BindingInput, Ui5BusyIndicatorSize, Ui5EventDelegate, Ui5FieldGroupControlHandle } from './ui5InputBase'
import type { Ui5ToolbarAssociationValue, Ui5ToolbarBarContext, Ui5ToolbarBarContextName, Ui5ToolbarDesign, Ui5ToolbarEventAttachArguments, Ui5ToolbarInternalProps, Ui5ToolbarManagedEvent, Ui5ToolbarManagedEventHandler, Ui5ToolbarPressEvent, Ui5ToolbarProperty, Ui5ToolbarPublicApi, Ui5ToolbarStyle, Ui5ToolbarValidateFieldGroupEvent, Ui5ToolbarValidateFieldGroupHandler } from './ui5Toolbar'
import { useUi5ModelContext } from '@ui5-vue/core/ui5ModelContext'
import { cloneVNode, computed, defineComponent, Fragment, getCurrentInstance, h, inject, isVNode, nextTick, onBeforeMount, onBeforeUnmount, onBeforeUpdate, onMounted, onUpdated, provide, ref, shallowRef, toRaw, triggerRef, useAttrs, useSlots, watch } from 'vue'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import { withUi5ControlBase } from './ui5ControlBase'
import { createUi5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import { isUi5CssSize } from './ui5CssSize'
import { Ui5CustomData as Ui5CustomDataClass } from './ui5CustomData'
import { getTooltipAsString, getTooltipText } from './ui5ElementTooltip'
import { ui5IBarContextKey } from './ui5IBarContext'
import Ui5LocalBusyIndicator from './Ui5LocalBusyIndicator.vue'
import { useUi5LocalBusyIndicatorTexts } from './ui5LocalBusyIndicatorMessages'
import { ui5ToolbarMetadata } from './ui5ToolbarMetadata'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<{
  id?: string
  managedParent?: Ui5ToolbarPublicApi | null
  visible?: boolean
  blocked?: boolean
  busy?: boolean
  busyIndicatorDelay?: number
  busyIndicatorSize?: Ui5BusyIndicatorSize
  fieldGroupIds?: string[]
  width?: string | null
  height?: string
  active?: boolean
  enabled?: boolean
  design?: Ui5ToolbarDesign
  style?: Ui5ToolbarStyle
  toolbarStyle?: Ui5ToolbarStyle
  ariaHasPopup?: string | null
  ariaLabelledBy?: string[]
  tooltip?: Ui5ElementTooltip
  customData?: Array<Ui5CustomData | Ui5CustomDataSettings>
  dependents?: unknown[]
  layoutData?: object | null
  dragDropConfig?: unknown[]
  fieldHelpDisplay?: Ui5ToolbarAssociationValue | null
} & Ui5ToolbarInternalProps>(), {
  visible: true,
  blocked: false,
  busy: false,
  busyIndicatorDelay: 1000,
  busyIndicatorSize: 'Medium',
  fieldGroupIds: () => [],
  width: null,
  height: '',
  active: false,
  enabled: true,
  design: 'Auto',
  style: 'Standard',
  ariaHasPopup: null,
  ariaLabelledBy: () => [],
  tooltip: null,
  customData: () => [],
  dependents: () => [],
  layoutData: null,
  dragDropConfig: () => [],
  fieldHelpDisplay: null,
})

const emit = defineEmits<{
  'press': [event: Ui5ToolbarPressEvent]
  'validateFieldGroup': [event: Ui5ToolbarValidateFieldGroupEvent]
  'formatError': [event: Ui5ToolbarManagedEvent]
  'parseError': [event: Ui5ToolbarManagedEvent]
  'validationError': [event: Ui5ToolbarManagedEvent]
  'validationSuccess': [event: Ui5ToolbarManagedEvent]
  'modelContextChange': [event: Ui5ToolbarManagedEvent]
  'update:visible': [value: boolean]
  'update:blocked': [value: boolean]
  'update:busy': [value: boolean]
  'update:busyIndicatorDelay': [value: number]
  'update:busyIndicatorSize': [value: Ui5BusyIndicatorSize]
  'update:fieldGroupIds': [value: string[]]
  'update:width': [value: string | null]
  'update:height': [value: string]
  'update:active': [value: boolean]
  'update:enabled': [value: boolean]
  'update:design': [value: Ui5ToolbarDesign]
  'update:style': [value: Ui5ToolbarStyle]
  'update:ariaHasPopup': [value: string | null]
  'update:tooltip': [value: Ui5ElementTooltip]
  'update:customData': [value: Ui5CustomData[]]
  'update:dependents': [value: unknown[]]
  'update:layoutData': [value: unknown | null]
  'update:dragDropConfig': [value: unknown[]]
  'update:fieldHelpDisplay': [value: string | null]
}>()

const { label: busyLabel, valueText: busyValueText } = useUi5LocalBusyIndicatorTexts()

const barContexts: Readonly<Record<Ui5ToolbarBarContextName, Ui5ToolbarBarContext>> = {
  footer: {
    contextClass: 'sapMFooter-CTX sapContrast sapContrastPlus',
    internalAriaLabel: 'BAR_ARIA_DESCRIPTION_FOOTER',
    tag: 'Footer',
  },
  header: {
    contextClass: 'sapMHeader-CTX',
    internalAriaLabel: 'BAR_ARIA_DESCRIPTION_HEADER',
    tag: 'Header',
  },
  subheader: {
    contextClass: 'sapMSubHeader-CTX',
    internalAriaLabel: 'BAR_ARIA_DESCRIPTION_SUBHEADER',
    tag: 'Header',
  },
}

interface ToolbarBrowserEventBinding { eventType: string, handler: (event: Event) => unknown, listener: unknown, nativeListeners: Array<{ type: string, handler: EventListener }> }
interface ToolbarEventDelegateBinding { delegate: Record<string, unknown>, listener: unknown, nativeListeners: Array<{ type: string, handler: EventListener }> }
interface ActiveToolbarObjectBinding {
  info: Ui5BindingInfo
  modelName: string
  parentContext?: Ui5ModelBindingContext | null
  binding?: Ui5BindingHandle
  context?: Ui5ModelBindingContext
  onChange: () => void
  stopModelWatch?: () => void
}
interface ActiveToolbarPropertyBinding {
  info: Ui5BindingInfo
  modelName: string
  nativeBinding?: Ui5BindingHandle
  stopModelWatch?: () => void
  stopContextWatch?: () => void
  stopValueWatch?: () => void
  sequence: number
  applyingValue: boolean
  onChange: () => void
}
interface ToolbarListBinding extends Ui5BindingHandle {
  attachChange?: (handler: () => void) => unknown
  detachChange?: (handler: () => void) => unknown
  getContexts?: (startIndex?: number, length?: number) => Ui5ModelBindingContext[]
  getCurrentContexts?: () => Ui5ModelBindingContext[]
  getLength?: () => number
}
interface ActiveToolbarAggregationBinding {
  aggregationName: string
  info: Ui5BindingInfo
  modelName: string
  nativeBinding?: ToolbarListBinding
  items: unknown[]
  stopModelWatch?: () => void
  stopContextWatch?: () => void
  onChange: () => void
}

const ToolbarContent = defineComponent({
  name: 'Ui5ToolbarContent',
  props: {
    enabled: { type: Boolean, required: true },
    managedParent: { type: Object as PropType<Ui5ToolbarPublicApi>, required: true },
    items: { type: Array, required: true },
    onInteractiveControlCountChange: { type: Function as PropType<(count: number) => void>, required: true },
    onContentInstancesChange: { type: Function as PropType<(instances: unknown[]) => void>, required: true },
  },
  setup(contentProps, { slots }) {
    const interactiveElements = new Set(['button', 'input', 'select', 'textarea', 'option', 'fieldset'])
    // Keyed by the child's position (or key): Vue does not reset a replaced function ref, so vnode keys would pile up.
    const componentRefs = new Map<PropertyKey, unknown>()
    let interactiveControlCount = 0
    function updateInteractiveControlCount() {
      const nextCount = [...componentRefs.values()].filter(isInteractiveToolbarControl).length
      if (nextCount !== interactiveControlCount) {
        interactiveControlCount = nextCount
        contentProps.onInteractiveControlCountChange(nextCount)
      }
      contentProps.onContentInstancesChange([...componentRefs.values()])
    }
    function setComponentRef(node: VNode, key: PropertyKey, value: unknown) {
      // Toolbar#_getToolbarInteractiveControlsCount counts the content only, not hidden helpers (the overflow button clone).
      if (String(node.props?.class ?? '').split(/\s+/).includes('sapMTBHiddenElement'))
        return
      if (value == null) {
        componentRefs.delete(key)
      }
      else {
        componentRefs.set(key, value)
      }
      updateInteractiveControlCount()
    }
    let position = 0
    function flattenAndPropagate(nodes: VNode[]): VNode[] {
      return nodes.flatMap((node) => {
        if (node.type === Fragment && Array.isArray(node.children))
          return flattenAndPropagate(node.children as VNode[])
        const key: PropertyKey = node.key ?? `#${position++}`
        const ref = (value: unknown) => setComponentRef(node, key, value)
        const declaredProps = typeof node.type === 'object' ? (node.type as { props?: Record<string, unknown> }).props : undefined
        const managedParentProps = declaredProps && 'managedParent' in declaredProps ? { managedParent: contentProps.managedParent } : {}
        const trackingProps = { ...managedParentProps, ref }
        if (contentProps.enabled)
          return [cloneVNode(node, { class: 'sapMBarChild', ...trackingProps }, true)]
        if (typeof node.type === 'string') {
          return interactiveElements.has(node.type.toLowerCase()) ? [cloneVNode(node, { class: 'sapMBarChild', disabled: true, ...trackingProps }, true)] : [cloneVNode(node, { class: 'sapMBarChild', ...trackingProps }, true)]
        }
        if (declaredProps && 'enabled' in declaredProps)
          return [cloneVNode(node, { class: 'sapMBarChild', enabled: false, ...trackingProps }, true)]
        if (declaredProps && 'disabled' in declaredProps)
          return [cloneVNode(node, { class: 'sapMBarChild', disabled: true, ...trackingProps }, true)]
        return [cloneVNode(node, { class: 'sapMBarChild', ...trackingProps }, true)]
      })
    }
    return () => {
      const managedNodes = (contentProps.items as unknown[]).map((item) => {
        if (isVNode(item))
          return item
        if (typeof item === 'string' || typeof item === 'number')
          return h('span', String(item))
        return h(item as Component)
      })
      position = 0
      const children = flattenAndPropagate([...(slots.default?.() ?? []), ...managedNodes])
      // An OverflowToolbar item wraps its control (node prop): the control's visible property decides.
      const control = (node: VNode) => (node.type as { name?: string }).name === 'Ui5OverflowToolbarItem' && isVNode(node.props?.node) ? node.props.node as VNode : node
      const firstVisibleIndex = children.findIndex(node => control(node).props?.visible !== false)
      return h(Fragment, null, children.map((node, index) => index === firstVisibleIndex ? cloneVNode(node, { class: 'sapMBarChildFirstChild' }, true) : node))
    }
  },
})

const instance = getCurrentInstance()
const modelContext = useUi5ModelContext()
const objectBindings = new Map<string, ActiveToolbarObjectBinding>()
const propertyBindings = new Map<string, ActiveToolbarPropertyBinding>()
const aggregationBindings = new Map<string, ActiveToolbarAggregationBinding>()
let generatedToolbarCloneId = 0
const attrs = useAttrs()
const slots = useSlots()
const root = ref<HTMLElement | null>(null)
const styleClasses = ref<string[]>([])
const destroyed = ref(false)
const destroyStarted = ref(false)
const textSelectionAllowed = ref(false)
const htmlTag = ref('Div')
const blocked = ref(props.blocked)
const busy = ref(props.busy)
const busyIndicatorDelay = ref(props.busyIndicatorDelay)
const busyIndicatorSize = ref<Ui5BusyIndicatorSize>(props.busyIndicatorSize)
const busyIndicatorVisible = ref(false)
const tooltip = shallowRef<Ui5ElementTooltip>(props.tooltip)
const customDataItems = shallowRef<Ui5CustomData[]>([])
const dependents = shallowRef<unknown[]>([])
const layoutData = shallowRef<unknown | null>(null)
const dragDropConfigs = shallowRef<unknown[]>([])
const fieldHelpDisplay = shallowRef<Ui5ToolbarAssociationValue | null>(props.fieldHelpDisplay ?? null)
const customDataRevision = ref(0)
const customDataUnsubscribes = new Map<Ui5CustomData, () => void>()
const customDataDomAttributes = computed(() => {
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
})
const tooltipAsString = computed(() => getTooltipAsString(tooltip.value))
let busyIndicatorTimer: ReturnType<typeof setTimeout> | undefined
const activeButton = ref<HTMLButtonElement | null>(null)
const browserEventBindings: ToolbarBrowserEventBinding[] = []
const eventDelegateBindings: ToolbarEventDelegateBinding[] = []
let browserEventElement: HTMLElement | null = null
let eventDelegateElement: HTMLElement | null = null
const width = ref(props.width)
const visible = ref(props.visible)
const fieldGroupIds = ref([...props.fieldGroupIds])
const height = ref(props.height)
const active = ref(props.active)
const enabled = ref(props.enabled)
const interactiveControlCount = ref(0)
const contentControlInstances = shallowRef<unknown[]>([])
const design = ref(props.design)
const toolbarStyle = ref(props.toolbarStyle ?? props.style)
const ariaHasPopup = ref(props.ariaHasPopup)
const labelledBy = ref([...props.ariaLabelledBy])
const contentOverride = shallowRef<VNode[] | null>(null)
const pressListeners: Array<(event: Ui5ToolbarPressEvent) => void> = []
const managedEventListeners = new Map<string, Array<{ handler: Ui5ToolbarManagedEventHandler, data?: unknown, listener?: unknown, once: boolean }>>()
onBeforeUnmount(() => {
  destroy()
})
const id = computed(() => props.id || `ui5-toolbar-${instance?.uid ?? 0}`)
// BarInPageEnabler#_getRootAccessibilityRole / _setRootAccessibilityRole (Dialog uses 'heading', FacetFilter 'group').
const rootAccessibilityRole = ref<string | null>(props._rootAccessibilityRole ?? null)
watch(() => props._rootAccessibilityRole, value => rootAccessibilityRole.value = value ?? null)
const rootAriaLevel = ref<string | undefined>(undefined)
// Toolbar#_getAccessibilityRole
function getAccessibilityRole() {
  const rootRole = rootAccessibilityRole.value || 'toolbar'
  if (active.value)
    return 'button'
  return interactiveControlCount.value < 2 && rootRole === 'toolbar' ? '' : rootRole
}
// ToolbarRenderer#decorateRootElement writes the accessibility state only for inactive toolbars with a role.
const role = computed(() => active.value ? undefined : getAccessibilityRole() || undefined)
const rootLabelledBy = computed(() => {
  if (!role.value)
    return undefined
  return labelledBy.value.length ? labelledBy.value.join(' ') : getTitleId() || undefined
})
const autoDesign = ref<Ui5ToolbarDesign | null>(null)
const activeDesign = computed(() => design.value === 'Auto' ? autoDesign.value ?? 'Auto' : design.value)
const effectiveContent = computed(() => contentOverride.value ?? [])
const textContent = ref('')
const activeButtonId = computed(() => `sapMTBActiveButton${id.value}`)
function isInteractiveToolbarControl(value: unknown): boolean {
  if (!value || typeof value !== 'object')
    return false
  const api = value as { isA?: (name: string) => boolean, _getToolbarInteractive?: () => boolean, getVisible?: () => boolean }
  const getToolbarInteractive = api._getToolbarInteractive
  return api.isA?.('sap.m.IToolbarInteractiveControl') === true
    && typeof getToolbarInteractive === 'function'
    && getToolbarInteractive.call(api)
    && api.getVisible?.() !== false
}
function setInteractiveControlCount(count: number) {
  interactiveControlCount.value = count
}
function setContentInstances(instances: unknown[]) {
  contentControlInstances.value = instances
}
type Ui5ToolbarAriaHasPopup = 'dialog' | 'grid' | 'listbox' | 'menu' | 'tree' | 'true' | 'false'
const ariaHasPopupValue = computed<Ui5ToolbarAriaHasPopup | undefined>(() => ariaHasPopup.value ? ariaHasPopup.value.toLowerCase() as Ui5ToolbarAriaHasPopup : undefined)
let api: Ui5ToolbarPublicApi

function normalizeCustomData(value: Ui5CustomData | Ui5CustomDataSettings) {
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
function data(...args: unknown[]): Record<string, unknown> | unknown | null | Ui5ToolbarPublicApi {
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
    throw new TypeError(`When data() is called with one argument, this argument must be a string, an object or null, but is ${typeof argument}:${String(argument)} (on UI Element with ID '${id.value}')`)
  }
  if (args.length === 2 || args.length === 3) {
    const [key, value, writeToDom = false] = args
    if (typeof key !== 'string' || (args.length === 3 && typeof writeToDom !== 'boolean'))
      throw new TypeError(`data() expects a string key and a boolean writeToDom flag (on UI Element with ID '${id.value}')`)
    return setData(key, value, writeToDom as boolean)
  }
  throw new TypeError(`data() may only be called with 0-3 arguments (on UI Element with ID '${id.value}')`)
}

watch(() => props.width, (value) => {
  width.value = value
})
watch(() => props.visible, (value) => {
  visible.value = value
})
watch(() => props.blocked, value => blocked.value = value)
watch(() => props.busy, value => busy.value = value)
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
watch(() => props.fieldGroupIds, (value) => {
  fieldGroupIds.value = [...value]
})
watch(() => props.height, (value) => {
  height.value = value
})
watch(() => props.active, (value) => {
  active.value = value
})
watch(() => props.enabled, (value) => {
  enabled.value = value
})
watch(() => props.design, (value) => {
  design.value = value
})
watch(() => props.toolbarStyle ?? props.style, (value) => {
  toolbarStyle.value = value
})
watch(() => props.ariaHasPopup, (value) => {
  ariaHasPopup.value = value
})
watch(() => props.ariaLabelledBy, (value) => {
  labelledBy.value = [...value]
})
watch(() => props.tooltip, updateTooltip)
onUpdated(() => {
  rebindBrowserEvents(root.value)
  rebindEventDelegates(root.value)
  notifyAfterRendering()
  const nextText = root.value?.textContent?.trim().replace(/\s+/g, ' ') ?? ''
  if (nextText !== textContent.value)
    textContent.value = nextText
})

function updateWidth(value: string | null) {
  const nextValue = value ?? null
  if (nextValue !== null && !isUi5CssSize(nextValue))
    throw new Error(`"${String(nextValue)}" is of type ${typeof nextValue}, expected sap.ui.core.CSSSize for property "width" of sap.m.Toolbar#${id.value}`)
  if (width.value === nextValue)
    return api
  width.value = nextValue
  emit('update:width', nextValue)
  return api
}
function updateVisible(value: boolean) {
  if (visible.value === value)
    return api
  visible.value = value
  emit('update:visible', value)
  return api
}
function updateBlocked(value: boolean) {
  if (typeof value !== 'boolean')
    throw new TypeError('Property "blocked" of sap.m.Toolbar must be a boolean')
  if (blocked.value === value)
    return api
  blocked.value = value
  emit('update:blocked', value)
  return api
}
function updateBusy(value: boolean) {
  if (typeof value !== 'boolean')
    throw new TypeError('Property "busy" of sap.m.Toolbar must be a boolean')
  if (busy.value === value)
    return api
  busy.value = value
  emit('update:busy', value)
  return api
}
function updateBusyIndicatorDelay(value: number) {
  if (!Number.isInteger(value))
    throw new TypeError('Property "busyIndicatorDelay" of sap.m.Toolbar must be an integer')
  if (busyIndicatorDelay.value === value)
    return api
  busyIndicatorDelay.value = value
  emit('update:busyIndicatorDelay', value)
  return api
}
function updateBusyIndicatorSize(value: Ui5BusyIndicatorSize) {
  if (!['Auto', 'Large', 'Medium', 'Section', 'Small'].includes(value))
    throw new TypeError('Property "busyIndicatorSize" of sap.m.Toolbar must be a valid sap.ui.core.BusyIndicatorSize')
  if (busyIndicatorSize.value === value)
    return api
  busyIndicatorSize.value = value
  emit('update:busyIndicatorSize', value)
  return api
}
function updateFieldGroupIds(value: string[]) {
  if (!Array.isArray(value))
    throw new TypeError('Property "fieldGroupIds" of sap.m.Toolbar must be a string array')
  fieldGroupIds.value = [...value]
  emit('update:fieldGroupIds', [...fieldGroupIds.value])
  return api
}
function updateHeight(value: string | null) {
  const nextValue = value ?? ''
  if (!isUi5CssSize(nextValue))
    throw new Error(`"${String(nextValue)}" is of type ${typeof nextValue}, expected sap.ui.core.CSSSize for property "height" of sap.m.Toolbar#${id.value}`)
  if (height.value === nextValue)
    return api
  height.value = nextValue
  emit('update:height', nextValue)
  return api
}
function updateActive(value: boolean) {
  if (active.value === value)
    return api
  active.value = value
  emit('update:active', value)
  return api
}
function updateEnabled(value: boolean) {
  if (enabled.value === value)
    return api
  enabled.value = value
  emit('update:enabled', value)
  return api
}
function updateDesign(value: Ui5ToolbarDesign, setAutoDesign = false) {
  if (setAutoDesign) {
    if (autoDesign.value === value)
      return api
    autoDesign.value = value
    return api
  }
  if (design.value === value)
    return api
  design.value = value
  emit('update:design', value)
  return api
}
function setHTMLTag(value: string) {
  if (htmlTag.value === value)
    return api
  htmlTag.value = value
  return api
}
function getContextOptions(context: string): Ui5ToolbarBarContext | null {
  return Object.hasOwn(barContexts, context) ? barContexts[context as Ui5ToolbarBarContextName] : null
}
function applyContextClassFor(context: Ui5ToolbarBarContextName | string) {
  const options = getContextOptions(context)
  if (options && design.value === 'Auto') {
    styleClasses.value = [...new Set([...styleClasses.value, ...options.contextClass.split(/\s+/)])]
  }
  return api
}
// Page#onBeforeRendering and PageRenderer#renderBarControl for a toolbar used as page header, subheader or footer.
const parentBarContext = inject(ui5IBarContextKey, null)
provide(ui5IBarContextKey, null)
watch(() => parentBarContext?.value, (context) => {
  if (!context)
    return
  if (context.autoDesign)
    autoDesign.value = context.autoDesign
  styleClasses.value = [...new Set([...styleClasses.value, ...(context.context ? ['sapMIBar-CTX'] : []), ...(context.leadingClasses ?? [])])]
  if (context.context)
    applyContextClassFor(context.context)
  styleClasses.value = [...new Set([...styleClasses.value, ...context.styleClasses])]
  if (context.ariaLabelledBy && !labelledBy.value.length)
    labelledBy.value = [context.ariaLabelledBy]
}, { immediate: true })
function applyTag(context: Ui5ToolbarBarContextName | string) {
  const options = getContextOptions(context)
  if (options)
    setHTMLTag(options.tag)
  return api
}
function applyTagAndContextClassFor(context: string) {
  applyTag(context)
  if (!styleClasses.value.includes('sapMIBar-CTX'))
    styleClasses.value = [...styleClasses.value, 'sapMIBar-CTX']
  return applyContextClassFor(context)
}
function updateStyle(value: Ui5ToolbarStyle) {
  if (toolbarStyle.value === value)
    return api
  toolbarStyle.value = value
  emit('update:style', value)
  return api
}
function updateAriaHasPopup(value: string | null) {
  if (ariaHasPopup.value === value)
    return api
  ariaHasPopup.value = value
  emit('update:ariaHasPopup', value)
  return api
}
function setManagedChildParent(value: unknown, parent: Ui5ToolbarPublicApi | null, aggregation = 'tooltip') {
  if (!value || typeof value !== 'object')
    return
  const child = toRaw(value) as { getParent?: () => unknown, setParent?: (parent: unknown, aggregationName?: string, suppressInvalidate?: boolean) => unknown }
  const currentParent = child.getParent?.()
  if (parent && currentParent && currentParent !== parent)
    throw new Error(`${aggregation === 'dependents' ? 'Dependent' : aggregation === 'layoutData' ? 'LayoutData' : aggregation === 'dragDropConfig' ? 'DragDropConfig' : 'Tooltip'} already belongs to another parent`)
  if (!parent && currentParent !== api)
    return
  child.setParent?.(parent, parent ? aggregation : undefined, true)
}
function normalizeDependent(value: unknown) {
  if (!value || typeof value !== 'object')
    throw new TypeError(`Dependent for Control sap.m.Toolbar#${id.value} must be an object`)
  return toRaw(value)
}
function updateDependents(values: unknown[], emitChange = true) {
  const next = [...new Set(values.map(normalizeDependent))]
  for (const item of next) {
    const child = item as { getParent?: () => unknown }
    const parent = child.getParent?.()
    if (parent && parent !== api && !dependents.value.includes(item))
      throw new Error('Dependent already belongs to another parent')
  }
  for (const item of dependents.value)
    setManagedChildParent(item, null, 'dependents')
  dependents.value = next
  for (const item of next)
    setManagedChildParent(item, api, 'dependents')
  if (emitChange)
    emit('update:dependents', [...next])
}
function getDependents() {
  return [...dependents.value]
}
function addDependent(value: unknown) {
  const item = normalizeDependent(value)
  if (!dependents.value.includes(item))
    updateDependents([...dependents.value, item])
  return api
}
function insertDependent(value: unknown, index: number) {
  const item = normalizeDependent(value)
  const next = dependents.value.filter(existing => existing !== item)
  next.splice(Math.max(0, Math.min(next.length, Math.trunc(index) || 0)), 0, item)
  updateDependents(next)
  return api
}
function indexOfDependent(value: unknown) {
  return dependents.value.indexOf(value && typeof value === 'object' ? toRaw(value) : value)
}
function removeDependent(value: number | unknown) {
  const index = typeof value === 'number' ? value : indexOfDependent(value)
  if (!Number.isInteger(index) || index < 0 || index >= dependents.value.length)
    return null
  const next = [...dependents.value]
  const [removed] = next.splice(index, 1)
  updateDependents(next)
  return removed ?? null
}
function removeAllDependents() {
  const removed = [...dependents.value]
  if (removed.length)
    updateDependents([])
  return removed
}
function destroyDependents() {
  for (const item of removeAllDependents())
    (item as { destroy?: () => unknown }).destroy?.()
  return api
}
function getLayoutData() {
  return layoutData.value
}
function updateLayoutData(value: unknown | null, emitChange = true) {
  if (value !== null && typeof value !== 'object')
    throw new TypeError(`LayoutData for Control sap.m.Toolbar#${id.value} must be an object or null`)
  const next = value && typeof value === 'object' ? toRaw(value) : value
  if (next === layoutData.value)
    return api
  setManagedChildParent(next, api, 'layoutData')
  setManagedChildParent(layoutData.value, null, 'layoutData')
  layoutData.value = next
  if (emitChange)
    emit('update:layoutData', next)
  return api
}
function setLayoutData(value: unknown | null) {
  return updateLayoutData(value)
}
function destroyLayoutData() {
  const current = layoutData.value
  updateLayoutData(null)
  if (current && typeof current === 'object')
    (toRaw(current) as { destroy?: () => unknown }).destroy?.()
  return api
}
function updateDragDropConfigs(values: unknown[], emitChange = true) {
  const next = [...new Set(values.map((value) => {
    if (!value || typeof value !== 'object')
      throw new TypeError(`DragDropConfig for Control sap.m.Toolbar#${id.value} must be an object`)
    return toRaw(value)
  }))]
  for (const item of next) {
    const child = item as { getParent?: () => unknown }
    const parent = child.getParent?.()
    if (parent && parent !== api && !dragDropConfigs.value.includes(item))
      throw new Error('DragDropConfig already belongs to another parent')
  }
  for (const item of dragDropConfigs.value)
    setManagedChildParent(item, null, 'dragDropConfig')
  dragDropConfigs.value = next
  for (const item of next)
    setManagedChildParent(item, api, 'dragDropConfig')
  if (emitChange)
    emit('update:dragDropConfig', [...next])
}
function getDragDropConfig() {
  return [...dragDropConfigs.value]
}
function addDragDropConfig(value: unknown) {
  if (!value || typeof value !== 'object')
    throw new TypeError(`DragDropConfig for Control sap.m.Toolbar#${id.value} must be an object`)
  const item = toRaw(value)
  if (!dragDropConfigs.value.includes(item))
    updateDragDropConfigs([...dragDropConfigs.value, item])
  return api
}
function insertDragDropConfig(value: unknown, index: number) {
  if (!value || typeof value !== 'object')
    throw new TypeError(`DragDropConfig for Control sap.m.Toolbar#${id.value} must be an object`)
  const item = toRaw(value)
  const next = dragDropConfigs.value.filter(existing => existing !== item)
  next.splice(Math.max(0, Math.min(next.length, Math.trunc(index) || 0)), 0, item)
  updateDragDropConfigs(next)
  return api
}
function indexOfDragDropConfig(value: unknown) {
  return dragDropConfigs.value.indexOf(value && typeof value === 'object' ? toRaw(value) : value)
}
function removeDragDropConfig(value: number | unknown) {
  const index = typeof value === 'number' ? value : indexOfDragDropConfig(value)
  if (!Number.isInteger(index) || index < 0 || index >= dragDropConfigs.value.length)
    return null
  const next = [...dragDropConfigs.value]
  const [removed] = next.splice(index, 1)
  updateDragDropConfigs(next)
  return removed ?? null
}
function removeAllDragDropConfig() {
  const removed = [...dragDropConfigs.value]
  if (removed.length)
    updateDragDropConfigs([])
  return removed
}
function destroyDragDropConfig() {
  for (const item of removeAllDragDropConfig())
    (item as { destroy?: () => unknown }).destroy?.()
  return api
}
function getFieldHelpDisplay() {
  return typeof fieldHelpDisplay.value === 'string' ? fieldHelpDisplay.value : fieldHelpDisplay.value?.getId() ?? null
}
function setFieldHelpDisplay(value: Ui5ToolbarAssociationValue | null) {
  if (value !== null && typeof value !== 'string' && (typeof value !== 'object' || typeof value.getId !== 'function'))
    throw new TypeError('sap.ui.core.Element fieldHelpDisplay must be an element, ID, or null')
  const next = value && typeof value === 'object' ? toRaw(value) : value
  if (next === fieldHelpDisplay.value)
    return api
  fieldHelpDisplay.value = next
  emit('update:fieldHelpDisplay', getFieldHelpDisplay())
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
function disposePropertyBinding(binding: ActiveToolbarPropertyBinding) {
  binding.sequence++
  binding.stopModelWatch?.()
  binding.stopContextWatch?.()
  binding.stopValueWatch?.()
  binding.nativeBinding?.detachChange?.(binding.onChange)
  binding.nativeBinding?.destroy?.()
  binding.nativeBinding = undefined
}
function applyBoundProperty(name: string, binding: ActiveToolbarPropertyBinding, value: unknown) {
  if (propertyBindings.get(name) !== binding)
    return
  binding.applyingValue = true
  try {
    setProperty(name as Ui5ToolbarProperty, value)
  }
  finally {
    binding.applyingValue = false
  }
}
function bindProperty(name: Ui5ToolbarProperty, bindingInput: Ui5BindingInput) {
  if (!ui5ToolbarMetadata.getManagedProperty(name))
    throw new Error(`Property "${name}" does not exist or cannot be bound on sap.m.Toolbar.`)
  const info = normalizeBindingInfo(bindingInput)
  if (!info.path && !Object.hasOwn(info, 'value'))
    throw new TypeError('A property binding requires a path or a static value.')
  unbindProperty(name, true)
  const modelName = info.model ?? ''
  const active: ActiveToolbarPropertyBinding = { info, modelName, sequence: 0, applyingValue: false, onChange: () => {} }
  active.onChange = () => {
    const sequence = ++active.sequence
    const model = modelContext.getModel(modelName)
    const rawValue = active.nativeBinding?.getExternalValue?.() ?? active.nativeBinding?.getValue?.()
      ?? (info.path ? readModelPath(model, bindingPath(modelName, info.path)) : info.value)
    let formatted: unknown
    try {
      formatted = info.formatter ? info.formatter.call(api, rawValue) : rawValue
    }
    catch {
      return
    }
    const apply = (value: unknown) => {
      if (propertyBindings.get(name) === active && active.sequence === sequence)
        applyBoundProperty(name, active, value)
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
    active.nativeBinding = undefined
    if (!model || !info.path) {
      if (Object.hasOwn(info, 'value'))
        active.onChange()
      return
    }
    const bindable = model as Ui5ModelInstance & { bindProperty?: (path: string, context?: unknown, parameters?: Record<string, unknown>) => Ui5BindingHandle }
    const parameters = { ...info.parameters, ...(info.mode ? { mode: info.mode } : {}), ...(info.type ? { type: info.type } : {}), ...(info.internalType ? { internalType: info.internalType } : {}) }
    active.nativeBinding = bindable.bindProperty?.(info.path, modelContext.getBindingContext(modelName), Object.keys(parameters).length ? parameters : undefined)
    if (info.mode === 'OneTime') {
      active.stopModelWatch?.()
      active.stopModelWatch = undefined
      active.stopContextWatch?.()
      active.stopContextWatch = undefined
      active.onChange()
      return
    }
    active.nativeBinding?.attachChange?.(active.onChange)
    if (!active.nativeBinding) {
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
      if (model && info.mode === 'OneTime') {
        active.stopModelWatch?.()
        active.stopModelWatch = undefined
      }
      bindToModel(model)
    }, { immediate: true, flush: 'sync' })
    if (info.mode !== 'OneTime')
      active.stopContextWatch = watch(() => modelContext.getBindingContext(modelName), () => bindToModel(modelContext.getModel(modelName)), { flush: 'sync' })
  }
  else {
    active.onChange()
  }
  return api
}
function unbindProperty(name: Ui5ToolbarProperty, suppressReset = false) {
  const active = propertyBindings.get(name)
  if (!active)
    return api
  disposePropertyBinding(active)
  propertyBindings.delete(name)
  if (!suppressReset) {
    const metadata = ui5ToolbarMetadata.getManagedProperty(name)
    if (metadata && Object.hasOwn(metadata, 'defaultValue'))
      setProperty(name, metadata.defaultValue)
  }
  return api
}
function getBinding(name: string): Ui5BindingHandle | undefined {
  const active = propertyBindings.get(name)
  if (!active)
    return aggregationBindings.get(name)?.nativeBinding
  return active.nativeBinding ?? {
    getValue: () => getProperty(name as Ui5ToolbarProperty),
    setValue: value => setProperty(name as Ui5ToolbarProperty, value),
    getPath: () => active.info.path ?? '',
  }
}
function getBindingInfo(name: string) {
  const propertyBinding = propertyBindings.get(name)
  if (propertyBinding)
    return { ...propertyBinding.info, binding: propertyBinding.nativeBinding }
  const aggregationBinding = aggregationBindings.get(name)
  if (aggregationBinding)
    return { ...aggregationBinding.info, binding: aggregationBinding.nativeBinding }
  return undefined
}
function isBound(name?: string) {
  if (name !== undefined)
    return propertyBindings.has(name) || aggregationBindings.has(name)
  return propertyBindings.size > 0 || aggregationBindings.size > 0 || objectBindings.size > 0
}
function setBoundAggregationItems(name: string, items: unknown[]) {
  switch (name) {
    case 'content':
      contentOverride.value = items.map(asVNode)
      triggerRef(contentOverride)
      break
    case 'customData':
      syncCustomData(items as Array<Ui5CustomData | Ui5CustomDataSettings>)
      break
    case 'dependents':
      updateDependents(items)
      break
    case 'dragDropConfig':
      updateDragDropConfigs(items)
      break
    default:
      throw new Error(`Aggregation "${name}" cannot be bound on sap.m.Toolbar.`)
  }
}
function destroyBoundAggregationItems(items: unknown[]) {
  for (const item of items) {
    if (!item || typeof item !== 'object' || isVNode(item)) {
      continue
    }
    ;(toRaw(item) as { destroy?: () => unknown }).destroy?.()
  }
}
function bindItemContext(item: unknown, active: ActiveToolbarAggregationBinding, context: Ui5ModelBindingContext, id: string): unknown {
  if (isVNode(item)) {
    const previousHook = item.props?.onVnodeMounted
    return cloneVNode(item, {
      ...(typeof item.props?.id === 'string' ? {} : { id }),
      onVnodeMounted: (vnode: VNode) => {
        if (typeof previousHook === 'function')
          previousHook(vnode)
        else if (Array.isArray(previousHook))
          previousHook.forEach(hook => typeof hook === 'function' && hook(vnode))
        const childApi = vnode.component?.exposed as { setBindingContext?: (value: Ui5ModelBindingContext, modelName?: string) => unknown } | undefined
        childApi?.setBindingContext?.(context, active.modelName)
      },
    })
  }
  if (item && typeof item === 'object') {
    const childApi = item as { setBindingContext?: (value: Ui5ModelBindingContext, modelName?: string) => unknown }
    childApi.setBindingContext?.(context, active.modelName)
  }
  return item
}
function materializeBoundAggregationItem(active: ActiveToolbarAggregationBinding, context: Ui5ModelBindingContext, index: number) {
  const itemId = `${id.value}-${active.aggregationName}-${index}`
  let item: unknown
  if (active.info.factory) {
    item = active.info.factory.call(api, itemId, context)
  }
  else {
    const template = active.info.template
    const templateClone = template && typeof template === 'object' ? (template as { clone?: (suffix?: string) => unknown }).clone : undefined
    if (typeof templateClone === 'function')
      item = templateClone.call(template, `${active.aggregationName}-${index}`)
    else if (isVNode(template))
      item = cloneVNode(template, { id: itemId })
    else
      throw new Error(`Aggregation template for "${active.aggregationName}" cannot be cloned.`)
  }
  return bindItemContext(item, active, context, itemId)
}
function bindAggregation(name: string, bindingInput: Ui5BindingInput, templateOrFactory?: unknown) {
  const aggregation = ui5ToolbarMetadata.getManagedAggregation(name)
  if (!aggregation)
    throw new Error(`Aggregation "${name}" does not exist in ${api}.`)
  if (!aggregation.multiple)
    throw new Error(`Binding of single aggregation "${name}" of ${api} is not supported.`)
  const info = normalizeBindingInfo(bindingInput)
  if (templateOrFactory !== undefined) {
    if (typeof templateOrFactory === 'function')
      info.factory = templateOrFactory as Ui5BindingInfo['factory']
    else
      info.template = templateOrFactory
  }
  if (!info.path)
    throw new TypeError(`Aggregation binding "${name}" requires a path.`)
  if (typeof info.factory !== 'function' && (info.template == null || typeof info.template !== 'object'))
    throw new Error(`Missing template or factory function for aggregation "${name}" of ${api}.`)
  if (!['content', 'customData', 'dependents', 'dragDropConfig'].includes(name))
    throw new Error(`Aggregation "${name}" cannot be bound on sap.m.Toolbar.`)

  unbindAggregation(name)
  const active: ActiveToolbarAggregationBinding = {
    aggregationName: name,
    info,
    modelName: info.model ?? '',
    items: [],
    onChange: () => {},
  }
  const bindToModel = (model: Ui5ModelInstance | undefined) => {
    active.nativeBinding?.detachChange?.(active.onChange)
    active.nativeBinding?.destroy?.()
    active.nativeBinding = undefined
    const previousItems = active.items
    active.items = []
    setBoundAggregationItems(name, [])
    destroyBoundAggregationItems(previousItems)
    if (!model)
      return
    const listModel = model as Ui5ModelInstance & {
      bindList?: (path: string, context?: unknown, sorters?: unknown, filters?: unknown, parameters?: Record<string, unknown>) => ToolbarListBinding
    }
    if (typeof listModel.bindList !== 'function')
      throw new TypeError(`Model for aggregation "${name}" does not support list binding.`)
    const context = objectBindings.get(active.modelName)?.binding?.getBoundContext?.() ?? modelContext.getBindingContext(active.modelName)
    active.nativeBinding = listModel.bindList(info.path!, context, info.sorters ?? info.sorter, info.filters, info.parameters)
    active.nativeBinding.attachChange?.(active.onChange)
    active.onChange()
  }
  active.onChange = () => {
    const binding = active.nativeBinding
    if (!binding)
      return
    const count = binding.getLength?.()
    const contexts = count === undefined
      ? binding.getCurrentContexts?.() ?? binding.getContexts?.(0) ?? []
      : binding.getContexts?.(0, count) ?? []
    const next = contexts.map((context, index) => materializeBoundAggregationItem(active, context, index))
    const previousItems = active.items
    active.items = next
    setBoundAggregationItems(name, next)
    destroyBoundAggregationItems(previousItems)
  }
  aggregationBindings.set(name, active)
  active.stopModelWatch = watch(() => modelContext.getModel(active.modelName), bindToModel, { immediate: true, flush: 'sync' })
  active.stopContextWatch = watch(() => modelContext.getBindingContext(active.modelName), () => bindToModel(modelContext.getModel(active.modelName)), { flush: 'sync' })
  return api
}
function unbindAggregation(name: string, suppressReset = false) {
  const active = aggregationBindings.get(name)
  if (!active)
    return api
  active.stopModelWatch?.()
  active.stopContextWatch?.()
  active.nativeBinding?.detachChange?.(active.onChange)
  active.nativeBinding?.destroy?.()
  aggregationBindings.delete(name)
  const previousItems = active.items
  active.items = []
  if (!suppressReset) {
    setBoundAggregationItems(name, [])
    destroyBoundAggregationItems(previousItems)
  }
  return api
}
function findAggregatedObjects(recursive = false, condition?: (value: unknown) => boolean, includeBindingTemplates = false) {
  interface AggregationOwner {
    getId?: () => string
    getMetadata?: () => { getAllAggregations?: () => Record<string, { multiple?: boolean }> }
    getAggregation?: (name: string, defaultValue?: unknown) => unknown
    getBindingInfo?: (name: string) => { template?: unknown } | undefined
  }
  const found: unknown[] = []
  const visited = new Set<unknown>([api])
  let visit: (owner: AggregationOwner) => void
  const visitChild = (child: unknown) => {
    if (!child || (typeof child !== 'object' && typeof child !== 'function') || typeof (child as AggregationOwner).getId !== 'function')
      return
    if (!condition || condition(child))
      found.push(child)
    if (recursive && !visited.has(child)) {
      visited.add(child)
      visit(child as AggregationOwner)
    }
  }
  visit = (owner) => {
    const aggregations = owner.getMetadata?.().getAllAggregations?.() ?? {}
    if (includeBindingTemplates && owner.getBindingInfo) {
      for (const name of Object.keys(aggregations))
        visitChild(owner.getBindingInfo(name)?.template)
    }
    for (const [name, metadata] of Object.entries(aggregations)) {
      if (!owner.getAggregation)
        continue
      const aggregation = owner === api && name === 'content'
        ? contentControlInstances.value
        : owner.getAggregation(name, metadata.multiple ? [] : undefined)
      for (const child of Array.isArray(aggregation) ? aggregation : [aggregation])
        visitChild(child)
    }
  }
  visit(api as unknown as AggregationOwner)
  return found
}
function findElements(recursive = false, condition?: (value: unknown) => boolean, includeBindingTemplates = false) {
  return findAggregatedObjects(recursive, condition, includeBindingTemplates)
}
function writeBoundProperty(name: Ui5ToolbarProperty, value: unknown) {
  const binding = propertyBindings.get(name)
  if (!binding?.applyingValue && binding?.nativeBinding?.getBindingMode?.() === 'TwoWay')
    binding.nativeBinding.setValue?.(value)
}
function updateWithBinding(name: Ui5ToolbarProperty, value: unknown, update: () => Ui5ToolbarPublicApi) {
  const result = update()
  writeBoundProperty(name, value)
  return result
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
function disposeObjectBinding(binding: ActiveToolbarObjectBinding) {
  binding.stopModelWatch?.()
  binding.binding?.detachChange?.(binding.onChange)
  binding.binding?.destroy?.()
  binding.binding = undefined
  binding.context = undefined
}
function applySettings(settings: Record<string, unknown>) {
  if (!settings || typeof settings !== 'object' || Array.isArray(settings))
    throw new TypeError('Settings for sap.m.Toolbar must be an object')
  for (const [name, value] of Object.entries(settings)) {
    if (name === 'id') {
      if (value != null && String(value) !== id.value)
        throw new Error('The id setting cannot be changed after the Vue component is mounted.')
    }
    else if (ui5ToolbarMetadata.hasProperty(name)) {
      setProperty(name as Ui5ToolbarProperty, value)
    }
    else if (ui5ToolbarMetadata.hasAggregation(name)) {
      const aggregation = ui5ToolbarMetadata.getManagedAggregation(name)
      if (aggregation?.multiple) {
        for (const child of Array.isArray(value) ? value : [value])
          api.addAggregation(name as 'content' | 'customData' | 'dependents' | 'dragDropConfig', child)
      }
      else {
        api.setAggregation(name as 'tooltip' | 'layoutData', value)
      }
    }
    else if (ui5ToolbarMetadata.hasAssociation(name)) {
      if (name === 'ariaLabelledBy') {
        api.removeAllAriaLabelledBy()
        for (const id of Array.isArray(value) ? value : value == null ? [] : [value])
          api.addAriaLabelledBy(String(id))
      }
      else if (name === 'fieldHelpDisplay') {
        setFieldHelpDisplay(value as Ui5ToolbarAssociationValue | null)
      }
    }
    else if (ui5ToolbarMetadata.hasEvent(name) && typeof value === 'function') {
      attachEvent(name, value as Ui5ToolbarManagedEventHandler)
    }
    else if (name === 'models' && value && typeof value === 'object') {
      for (const [modelName, model] of Object.entries(value))
        modelContext.setModel(model as Ui5ModelInstance, modelName)
    }
    else if (name === 'bindingContexts' && value && typeof value === 'object') {
      for (const [modelName, context] of Object.entries(value))
        setManagedBindingContext(context as Ui5ModelBindingContext, modelName)
    }
    else {
      throw new Error(`Unknown setting "${name}" on sap.m.Toolbar.`)
    }
  }
  return api
}
function clone(idSuffix?: string, localIds?: string[], options?: Record<string, unknown>): VNode {
  if (!instance?.type)
    throw new Error('The Vue component type is unavailable for cloning.')
  const suffix = idSuffix || `clone-${++generatedToolbarCloneId}`
  const cloneChildren = options === undefined ? true : Boolean(options.cloneChildren)
  const cloneBindings = options === undefined ? true : Boolean(options.cloneBindings)
  const internalIds = localIds ?? (cloneChildren
    ? [...findAggregatedObjects(true, undefined, true).map(child => (child as { getId: () => string }).getId()), id.value]
    : [])
  const internalIdSet = new Set(internalIds)
  const remapId = (value: string) => internalIdSet.has(value) ? `${value}-${suffix}` : value
  const cloneChild = (value: unknown): unknown => {
    if (value instanceof Ui5CustomDataClass)
      return new Ui5CustomDataClass({ key: value.getKey(), value: value.getValue(), writeToDom: value.getWriteToDom() })
    if (value && typeof value === 'object' && 'clone' in value && typeof value.clone === 'function')
      return value.clone(suffix, internalIds, options)
    return value
  }
  const cloneProps: Record<string, unknown> = { ...attrs }
  for (const name of Object.keys(ui5ToolbarMetadata.getAllProperties())) {
    const value = getProperty(name as Ui5ToolbarProperty)
    cloneProps[name] = Array.isArray(value) ? [...value] : value
  }
  cloneProps.id = `${id.value}-${suffix}`
  let clonedContent: VNode[] = []
  if (cloneChildren) {
    clonedContent = currentContent().map((node) => {
      const childApi = node.component?.exposed as { clone?: (suffix?: string, localIds?: string[], options?: Record<string, unknown>) => unknown } | undefined
      if (typeof childApi?.clone === 'function')
        return childApi.clone(suffix, internalIds, options) as VNode
      const childId = node.props?.id
      return cloneVNode(node, typeof childId === 'string' ? { id: remapId(childId) } : null)
    })
    cloneProps.tooltip = cloneChild(tooltip.value)
    cloneProps.customData = getCustomData().map(cloneChild)
    cloneProps.dependents = getDependents().map(cloneChild)
    cloneProps.layoutData = cloneChild(getLayoutData())
    cloneProps.dragDropConfig = getDragDropConfig().map(cloneChild)
    cloneProps.ariaLabelledBy = api.getAriaLabelledBy().map(remapId)
    const fieldHelpDisplayId = getFieldHelpDisplay()
    cloneProps.fieldHelpDisplay = fieldHelpDisplayId == null ? null : remapId(fieldHelpDisplayId)
  }
  else {
    cloneProps.tooltip = null
    cloneProps.customData = []
    cloneProps.dependents = []
    cloneProps.layoutData = null
    cloneProps.dragDropConfig = []
    cloneProps.ariaLabelledBy = []
    cloneProps.fieldHelpDisplay = null
  }
  if (cloneBindings) {
    cloneProps.onVnodeMounted = (vnode: VNode) => {
      const clonedApi = vnode.component?.exposed as Ui5ToolbarPublicApi | undefined
      if (!clonedApi)
        return
      for (const [modelName, model] of modelContext.getOwnModels())
        clonedApi.setModel(model, modelName)
      for (const [modelName, context] of modelContext.getOwnBindingContexts?.() ?? [])
        clonedApi.setBindingContext(context, modelName)
      for (const binding of objectBindings.values())
        clonedApi.bindObject(binding.info)
      for (const [name, binding] of propertyBindings)
        clonedApi.bindProperty(name as Ui5ToolbarProperty, binding.info)
      for (const [name, binding] of aggregationBindings)
        clonedApi.bindAggregation(name, binding.info)
    }
  }
  return h(instance.type, cloneProps, cloneChildren ? { default: () => clonedContent } : undefined)
}
function placeAt(reference: string | Element | { getDomRef: () => Element | null }, position: 'first' | 'last' | 'only' | number = 'last') {
  const target = typeof reference === 'string'
    ? typeof document === 'undefined' ? null : document.getElementById(reference)
    : typeof reference === 'object' && reference !== null && 'getDomRef' in reference && typeof reference.getDomRef === 'function'
      ? reference.getDomRef()
      : reference as Element
  const element = root.value
  if (!target || !element)
    throw new Error(`placeAt() requires a mounted toolbar and an existing DOM target for ${api}.`)
  if (target === element || element.contains(target))
    throw new Error(`placeAt() target must not be the toolbar or its descendant for ${api}.`)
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
function bindObject(bindingInput: Ui5BindingInput) {
  const info = normalizeBindingInfo(bindingInput)
  if (!info.path)
    throw new TypeError('An object binding requires a path.')
  const modelName = info.model ?? ''
  const previous = objectBindings.get(modelName)
  const parentContext = previous ? previous.parentContext : modelContext.getBindingContext(modelName)
  if (previous)
    disposeObjectBinding(previous)
  const active: ActiveToolbarObjectBinding = { info, modelName, parentContext, onChange: () => {} }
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
function destroy(): Ui5ToolbarPublicApi {
  if (destroyStarted.value)
    return api
  destroyStarted.value = true
  clearTimeout(busyIndicatorTimer)
  pressListeners.length = 0
  managedEventListeners.clear()
  destroyCustomData()
  destroyDependents()
  destroyDragDropConfig()
  destroyLayoutData()
  destroyTooltip()
  for (const name of [...aggregationBindings.keys()])
    unbindAggregation(name, true)
  for (const [modelName, binding] of objectBindings) {
    disposeObjectBinding(binding)
    modelContext.setBindingContext(undefined, modelName)
  }
  objectBindings.clear()
  for (const binding of propertyBindings.values())
    disposePropertyBinding(binding)
  propertyBindings.clear()
  rebindBrowserEvents(null)
  rebindEventDelegates(null)
  browserEventBindings.length = 0
  eventDelegateBindings.length = 0
  contentOverride.value = []
  modelContext.setModel(undefined)
  destroyed.value = true
  return api
}
function browserEventNames(eventType: string) {
  return eventType.trim().split(/\s+/).filter(Boolean).map(type => type.split('.')[0]!).filter(Boolean)
}
function attachBrowserEventBinding(binding: ToolbarBrowserEventBinding, element: HTMLElement | null) {
  if (!element)
    return
  for (const type of browserEventNames(binding.eventType)) {
    const handler = binding.handler.bind(binding.listener) as EventListener
    element.addEventListener(type, handler)
    binding.nativeListeners.push({ type, handler })
  }
}
function rebindBrowserEvents(element: HTMLElement | null) {
  if (browserEventElement === element)
    return
  if (browserEventElement) {
    for (const binding of browserEventBindings) {
      for (const nativeListener of binding.nativeListeners)
        browserEventElement.removeEventListener(nativeListener.type, nativeListener.handler)
      binding.nativeListeners.length = 0
    }
  }
  browserEventElement = element
  for (const binding of browserEventBindings)
    attachBrowserEventBinding(binding, element)
}
function attachBrowserEvent(eventType: string, handler: (event: Event) => unknown, listener?: unknown) {
  if (!eventType || typeof eventType !== 'string' || typeof handler !== 'function')
    return api
  const binding: ToolbarBrowserEventBinding = { eventType, handler, listener: listener || api, nativeListeners: [] }
  browserEventBindings.push(binding)
  attachBrowserEventBinding(binding, browserEventElement ?? root.value)
  return api
}
function detachBrowserEvent(eventType: string, handler: (event: Event) => unknown, listener?: unknown) {
  if (!eventType || typeof eventType !== 'string' || typeof handler !== 'function')
    return api
  const context = listener || api
  for (let index = browserEventBindings.length - 1; index >= 0; index--) {
    const binding = browserEventBindings[index]!
    if (binding.eventType !== eventType || binding.handler !== handler || binding.listener !== context)
      continue
    if (browserEventElement) {
      for (const nativeListener of binding.nativeListeners)
        browserEventElement.removeEventListener(nativeListener.type, nativeListener.handler)
    }
    browserEventBindings.splice(index, 1)
  }
  return api
}
function attachEventDelegate(binding: ToolbarEventDelegateBinding, element: HTMLElement | null) {
  if (!element)
    return
  for (const [eventName, candidate] of Object.entries(binding.delegate)) {
    if (!/^on[a-z]/.test(eventName) || typeof candidate !== 'function')
      continue
    const type = eventName.slice(2).toLowerCase()
    const handler: EventListener = event => (candidate as (event: Event) => unknown).call(binding.listener, event)
    element.addEventListener(type, handler)
    binding.nativeListeners.push({ type, handler })
  }
}
function rebindEventDelegates(element: HTMLElement | null) {
  if (eventDelegateElement === element)
    return
  for (const binding of eventDelegateBindings) {
    for (const nativeListener of binding.nativeListeners)
      eventDelegateElement?.removeEventListener(nativeListener.type, nativeListener.handler)
    binding.nativeListeners.length = 0
  }
  eventDelegateElement = element
  for (const binding of eventDelegateBindings)
    attachEventDelegate(binding, element)
}
function addEventDelegate(delegate: Ui5EventDelegate, listener?: unknown) {
  if (!delegate || typeof delegate !== 'object')
    throw new TypeError('An event delegate object is required.')
  removeEventDelegate(delegate)
  const binding: ToolbarEventDelegateBinding = { delegate, listener: listener ?? delegate, nativeListeners: [] }
  eventDelegateBindings.push(binding)
  attachEventDelegate(binding, eventDelegateElement ?? root.value)
  return api
}
function removeEventDelegate(delegate: Ui5EventDelegate) {
  for (let index = eventDelegateBindings.length - 1; index >= 0; index--) {
    const binding = eventDelegateBindings[index]!
    if (binding.delegate !== delegate)
      continue
    for (const nativeListener of binding.nativeListeners)
      eventDelegateElement?.removeEventListener(nativeListener.type, nativeListener.handler)
    eventDelegateBindings.splice(index, 1)
  }
  return api
}
function notifyBeforeRendering() {
  for (const binding of [...eventDelegateBindings]) {
    const handler = binding.delegate.onBeforeRendering
    if (typeof handler === 'function')
      handler.call(binding.listener)
  }
}
function notifyAfterRendering() {
  for (const binding of [...eventDelegateBindings]) {
    const handler = binding.delegate.onAfterRendering
    if (typeof handler === 'function')
      handler.call(binding.listener)
  }
}
function updateTooltip(value: Ui5ElementTooltip) {
  const next = value ?? null
  if (next === tooltip.value) {
    if (next && typeof next !== 'string')
      setManagedChildParent(next, api)
    return api
  }
  if (next && typeof next !== 'string')
    setManagedChildParent(next, api)
  const previous = tooltip.value
  if (previous && typeof previous !== 'string')
    setManagedChildParent(previous, null)
  tooltip.value = next
  emit('update:tooltip', next)
  return api
}
function destroyTooltip() {
  const current = tooltip.value
  updateTooltip(null)
  if (current && typeof current !== 'string')
    current.destroy?.()
  return api
}

function fireValidateFieldGroup(parameters: { fieldGroupIds: string[] }) {
  return fireEvent('validateFieldGroup', { fieldGroupIds: [...parameters.fieldGroupIds] }) as Ui5ToolbarPublicApi
}
function triggerValidateFieldGroup(ids: string[]) {
  fireValidateFieldGroup({ fieldGroupIds: ids })
}
function checkFieldGroupIds(ids?: string | string[]) {
  const expected = typeof ids === 'string' ? (ids ? ids.split(',') : []) : ids
  if (Array.isArray(expected))
    return expected.every(id => fieldGroupIds.value.includes(id))
  return fieldGroupIds.value.length > 0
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
function getControlsByFieldGroup(ids?: string | string[]) {
  return getControlsByFieldGroupId(ids)
}
function attachValidateFieldGroup(...args: [Ui5ToolbarValidateFieldGroupHandler, unknown?] | [unknown, Ui5ToolbarValidateFieldGroupHandler, unknown?]) {
  return attachEvent('validateFieldGroup', ...args as unknown as Ui5ToolbarEventAttachArguments)
}
function detachValidateFieldGroup(handler: Ui5ToolbarValidateFieldGroupHandler, listener?: unknown) {
  return detachEvent('validateFieldGroup', handler as unknown as Ui5ToolbarManagedEventHandler, listener)
}

function firePress(): Ui5ToolbarPublicApi {
  fireToolbarPress()
  return api
}
function createManagedEvent(eventId: string, parameters: Record<string, unknown>) {
  const frozen = Object.freeze({ ...parameters })
  let defaultPrevented = false
  let bubblingCancelled = false
  const event: Ui5ToolbarManagedEvent = {
    type: eventId,
    target: api,
    parameters: frozen,
    get defaultPrevented() { return defaultPrevented },
    preventDefault: () => defaultPrevented = true,
    cancelBubble: () => bubblingCancelled = true,
    getId: () => eventId,
    getSource: () => api,
    getParameter: name => frozen[name],
    getParameters: () => frozen,
  }
  return { event, isBubblingCancelled: () => bubblingCancelled }
}
function normalizeManagedEventId(eventId: string) {
  if (typeof eventId !== 'string' || !eventId)
    throw new TypeError('EventProvider event id must be a non-empty string')
}
function attachEvent<TListener = unknown>(eventId: string, ...args: Ui5ToolbarEventAttachArguments<TListener>) {
  normalizeManagedEventId(eventId)
  const [first, second, third] = args
  const hasData = typeof first !== 'function'
  const handler = (hasData ? second : first) as Ui5ToolbarManagedEventHandler
  const listener = (hasData ? third : second) as unknown
  if (typeof handler !== 'function')
    throw new TypeError('EventProvider handler must be a function')
  if (listener && typeof listener !== 'object')
    throw new TypeError('EventProvider listener must be an object')
  const registrations = managedEventListeners.get(eventId) ?? []
  registrations.push({ handler, data: hasData ? first : undefined, listener: listener === api ? undefined : listener, once: false })
  managedEventListeners.set(eventId, registrations)
  return api
}
function attachEventOnce<TListener = unknown>(eventId: string, ...args: Ui5ToolbarEventAttachArguments<TListener>) {
  attachEvent(eventId, ...args)
  const registrations = managedEventListeners.get(eventId)
  if (registrations?.length)
    registrations[registrations.length - 1]!.once = true
  return api
}
function detachEvent<TListener = unknown>(eventId: string, handler: Ui5ToolbarManagedEventHandler<TListener>, listener?: TListener) {
  normalizeManagedEventId(eventId)
  if (typeof handler !== 'function')
    throw new TypeError('EventProvider handler must be a function')
  if (listener && typeof listener !== 'object')
    throw new TypeError('EventProvider listener must be an object')
  const registrations = managedEventListeners.get(eventId)
  const index = registrations?.findIndex(entry => entry.handler === handler && entry.listener === (listener === api ? undefined : listener)) ?? -1
  if (registrations && index >= 0) {
    registrations.splice(index, 1)
    if (!registrations.length)
      managedEventListeners.delete(eventId)
  }
  return api
}
function fireEvent(eventId: string, parametersOrAllowPreventDefault?: Record<string, unknown> | boolean, allowPreventDefaultOrBubbling = false, _enableEventBubbling = false): Ui5ToolbarPublicApi | boolean {
  normalizeManagedEventId(eventId)
  const suppliedParameters = typeof parametersOrAllowPreventDefault === 'object' && parametersOrAllowPreventDefault !== null ? parametersOrAllowPreventDefault : {}
  const parameters = eventId === 'press' && suppliedParameters.srcControl === undefined ? { ...suppliedParameters, srcControl: api } : suppliedParameters
  const allowPreventDefault = typeof parametersOrAllowPreventDefault === 'boolean' ? parametersOrAllowPreventDefault : allowPreventDefaultOrBubbling
  const { event } = createManagedEvent(eventId, parameters)
  for (const registration of [...(managedEventListeners.get(eventId) ?? [])]) {
    if (registration.once) {
      const current = managedEventListeners.get(eventId)
      const index = current?.indexOf(registration) ?? -1
      if (current && index >= 0)
        current.splice(index, 1)
      if (!current?.length)
        managedEventListeners.delete(eventId)
    }
    registration.handler.call(registration.listener ?? api, event, registration.data)
  }
  if (eventId === 'press') {
    const pressEvent = Object.assign(event, { srcControl: parameters.srcControl, isDefaultPrevented: () => event.defaultPrevented }) as Ui5ToolbarManagedEvent & Ui5ToolbarPressEvent
    emit('press', pressEvent)
    for (const listener of [...pressListeners])
      listener(pressEvent)
  }
  else if (eventId === 'validateFieldGroup') {
    emit(eventId, Object.assign(event, { isDefaultPrevented: () => event.defaultPrevented }) as unknown as Ui5ToolbarValidateFieldGroupEvent)
  }
  else {
    switch (eventId) {
      case 'formatError':
        emit('formatError', event)
        break
      case 'parseError':
        emit('parseError', event)
        break
      case 'validationError':
        emit('validationError', event)
        break
      case 'validationSuccess':
        emit('validationSuccess', event)
        break
      case 'modelContextChange':
        emit('modelContextChange', event)
        break
    }
  }
  return allowPreventDefault ? !event.defaultPrevented : api
}
function hasListeners(eventId: string) {
  if (destroyed.value || typeof eventId !== 'string' || !eventId)
    return false
  const vueEventName = `on${eventId[0]!.toUpperCase()}${eventId.slice(1)}`
  return Boolean(managedEventListeners.get(eventId)?.length || (eventId === 'press' && pressListeners.length) || instance?.vnode.props?.[vueEventName])
}
function fireToolbarPress(originalEvent?: MouseEvent | KeyboardEvent) {
  const parameters = Object.freeze({ srcControl: api })
  const { event } = createManagedEvent('press', parameters)
  const pressEvent = Object.assign(event, { srcControl: api, ...(originalEvent ? { originalEvent } : {}), parameters, isDefaultPrevented: () => event.defaultPrevented }) as Ui5ToolbarManagedEvent & Ui5ToolbarPressEvent
  for (const registration of [...(managedEventListeners.get('press') ?? [])]) {
    if (registration.once) {
      const current = managedEventListeners.get('press')
      const index = current?.indexOf(registration) ?? -1
      if (current && index >= 0)
        current.splice(index, 1)
      if (!current?.length)
        managedEventListeners.delete('press')
    }
    registration.handler.call(registration.listener ?? api, pressEvent, registration.data)
  }
  emit('press', pressEvent)
  for (const listener of [...pressListeners])
    listener(pressEvent)
}
function handleUserPress(originalEvent?: MouseEvent | KeyboardEvent) {
  if (!active.value || !enabled.value)
    return
  fireToolbarPress(originalEvent)
}
function onClick(event: MouseEvent) {
  if (event.target === event.currentTarget)
    handleUserPress(event)
}
function onActiveButtonClick(event: MouseEvent) {
  event.stopPropagation()
  handleUserPress(event)
}
function onFocusin(event: FocusEvent) {
  if (active.value && event.target === root.value)
    activeButton.value?.focus()
  if (event.target === activeButton.value)
    root.value?.classList.add('sapMTBFocused')
}
function onFocusout(event: FocusEvent) {
  if (event.target === activeButton.value)
    root.value?.classList.remove('sapMTBFocused')
  if (fieldGroupIds.value.length) {
    const nextControl = event.relatedTarget instanceof Element
      ? event.relatedTarget.closest<HTMLElement>('[data-ui5-field-group-ids]')
      : null
    const nextGroups = nextControl?.dataset.ui5FieldGroupIds?.split(',') ?? []
    const leavingGroups = fieldGroupIds.value.filter(group => !nextGroups.includes(group))
    if (leavingGroups.length)
      triggerValidateFieldGroup(leavingGroups)
  }
}
interface ToolbarNavigationTarget {
  control?: { isA?: (name: string) => boolean, focus?: () => unknown }
  root: HTMLElement
  focus: HTMLElement
}
const toolbarFocusableSelector = 'button:not(:disabled), a[href], input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])'
function getToolbarNavigationTargets(): ToolbarNavigationTarget[] {
  return contentControlInstances.value.flatMap((instance) => {
    if (instance instanceof HTMLElement) {
      if (!instance.matches(toolbarFocusableSelector) || instance.closest('[hidden],[inert],.sapUiHidden,[aria-disabled="true"]'))
        return []
      return [{ root: instance, focus: instance }]
    }
    if (!isInteractiveToolbarControl(instance))
      return []
    const control = instance as {
      getDomRef?: () => HTMLElement | null
      getFocusDomRef?: () => HTMLElement | null
      getEnabled?: () => boolean
      focus?: () => unknown
    }
    if (control.getEnabled?.() === false)
      return []
    const rootElement = control.getDomRef?.()
    const focusElement = control.getFocusDomRef?.()
      ?? (rootElement?.matches(toolbarFocusableSelector) ? rootElement : rootElement?.querySelector<HTMLElement>(toolbarFocusableSelector))
    if (!rootElement || !focusElement || !root.value?.contains(focusElement)
      || rootElement.closest('[hidden],[inert],.sapUiHidden,[aria-disabled="true"]')
      || focusElement.matches(':disabled,[aria-disabled="true"]')) {
      return []
    }
    return [{ control, root: rootElement, focus: focusElement }]
  })
}
function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter' && fieldGroupIds.value.length)
    triggerValidateFieldGroup(fieldGroupIds.value)
  if (active.value && event.target === root.value && (event.key === 'Enter' || event.key === ' ')) {
    event.preventDefault()
    activeButton.value?.click()
  }
  const forward = event.key === 'ArrowRight' || event.key === 'ArrowDown'
  const backward = event.key === 'ArrowLeft' || event.key === 'ArrowUp'
  if ((!forward && !backward) || event.ctrlKey || event.altKey || event.metaKey)
    return
  const activeElement = document.activeElement
  if (!root.value?.contains(activeElement))
    return
  const targets = getToolbarNavigationTargets()
  const currentIndex = targets.findIndex(target => target.focus === activeElement || target.root.contains(activeElement))
  if (currentIndex < 0)
    return
  const current = targets[currentIndex]!
  const controlsUsingLeftRightArrows = ['sap.m.Slider', 'sap.m.RangeSlider', 'sap.m.MultiInput']
  const controlsUsingUpDownArrows = [
    ...controlsUsingLeftRightArrows,
    'sap.m.Select',
    'sap.m.ComboBox',
    'sap.m.MultiComboBox',
    'sap.m.MenuButton',
    'sap.m.Breadcrumbs',
    'sap.m.OverflowToolbarTokenizer',
    'sap.m.Tokenizer',
    'sap.m.SearchField',
  ]
  if ((event.key === 'ArrowLeft' || event.key === 'ArrowRight')
    ? controlsUsingLeftRightArrows.some(type => current.control?.isA?.(type))
    : controlsUsingUpDownArrows.some(type => current.control?.isA?.(type))) {
    return
  }
  if (activeElement instanceof HTMLInputElement && !activeElement.readOnly) {
    const start = activeElement.selectionStart
    const end = activeElement.selectionEnd
    const atBoundary = forward
      ? start === activeElement.value.length
      : start === 0
    if (start !== end || !atBoundary)
      return
  }
  if ((forward && currentIndex === targets.length - 1) || (backward && currentIndex === 0))
    return
  const next = targets[currentIndex + (forward ? 1 : -1)]
  if (!next)
    return
  event.preventDefault()
  if (next.control?.focus)
    next.control.focus()
  else
    next.focus.focus()
}

function currentContent(): VNode[] {
  if (contentOverride.value)
    return [...contentOverride.value]
  return [...(slots.default?.() ?? [])]
}
function ownContent(): VNode[] {
  if (!contentOverride.value)
    contentOverride.value = currentContent()
  return contentOverride.value
}
function asVNode(item: unknown): VNode {
  if (isVNode(item))
    return item
  if (typeof item === 'string' || typeof item === 'number')
    return h('span', String(item))
  return h(item as Component)
}
function addContent(content: unknown): Ui5ToolbarPublicApi {
  ownContent().push(asVNode(content))
  triggerRef(contentOverride)
  return api
}
function insertContent(content: unknown, index: number): Ui5ToolbarPublicApi {
  const items = ownContent()
  items.splice(Math.max(0, Math.min(index, items.length)), 0, asVNode(content))
  triggerRef(contentOverride)
  return api
}
function indexOfContent(content: unknown): number {
  return currentContent().findIndex(item => item === content)
}
function removeContent(content: number | unknown): unknown | null {
  const items = ownContent()
  const index = typeof content === 'number' ? content : items.findIndex(item => item === content)
  if (index < 0)
    return null
  const [removed] = items.splice(index, 1)
  triggerRef(contentOverride)
  return removed ?? null
}
function removeAllContent(): unknown[] {
  const items = ownContent()
  const removed = items.splice(0, items.length)
  triggerRef(contentOverride)
  return removed
}
function destroyContent(): Ui5ToolbarPublicApi {
  removeAllContent()
  return api
}
function getProperty(name: Ui5ToolbarProperty): unknown {
  if (!ui5ToolbarMetadata.getManagedProperty(name))
    throw new Error(`Property "${name}" does not exist in ${api}`)
  if (name === 'visible')
    return visible.value
  if (name === 'blocked')
    return blocked.value
  if (name === 'busy')
    return busy.value
  if (name === 'busyIndicatorDelay')
    return busyIndicatorDelay.value
  if (name === 'busyIndicatorSize')
    return busyIndicatorSize.value
  if (name === 'fieldGroupIds')
    return [...fieldGroupIds.value]
  if (name === 'width')
    return width.value
  if (name === 'height')
    return height.value
  if (name === 'active')
    return active.value
  if (name === 'enabled')
    return enabled.value
  if (name === 'design')
    return design.value
  if (name === 'style')
    return toolbarStyle.value
  if (name === 'ariaHasPopup')
    return ariaHasPopup.value
  throw new Error(`Property "${name}" does not exist in ${api}`)
}
function getParent() {
  return props.managedParent ?? null
}
function setProperty(name: Ui5ToolbarProperty, value: unknown): Ui5ToolbarPublicApi {
  if (!ui5ToolbarMetadata.getManagedProperty(name))
    throw new Error(`Property "${name}" does not exist in ${api}`)
  if (name === 'visible')
    updateVisible(Boolean(value))
  else if (name === 'blocked')
    updateBlocked(value as boolean)
  else if (name === 'busy')
    updateBusy(value as boolean)
  else if (name === 'busyIndicatorDelay')
    updateBusyIndicatorDelay(value as number)
  else if (name === 'busyIndicatorSize')
    updateBusyIndicatorSize(value as Ui5BusyIndicatorSize)
  else if (name === 'fieldGroupIds')
    updateFieldGroupIds(value as string[])
  else if (name === 'width')
    updateWidth(value as string | null)
  else if (name === 'height')
    updateHeight(value as string | null)
  else if (name === 'active')
    updateActive(Boolean(value))
  else if (name === 'enabled')
    updateEnabled(Boolean(value))
  else if (name === 'design')
    updateDesign(value as Ui5ToolbarDesign)
  else if (name === 'style')
    updateStyle(value as Ui5ToolbarStyle)
  else if (name === 'ariaHasPopup')
    updateAriaHasPopup(value as string | null)
  writeBoundProperty(name, value)
  return api
}
function prop(name: string): unknown
function prop(name: string, value: unknown): Ui5ToolbarPublicApi | undefined
function prop(name: string, value?: unknown): unknown {
  if (!ui5ToolbarMetadata.getManagedProperty(name))
    return undefined
  if (arguments.length === 1)
    return getProperty(name as Ui5ToolbarProperty)
  return setProperty(name as Ui5ToolbarProperty, value)
}
function setContent(value: unknown[] | null): Ui5ToolbarPublicApi {
  contentOverride.value = value?.map(asVNode) ?? []
  return api
}
function getTitleControl(): VNode | undefined {
  // The OverflowToolbar wraps each content control in an item component (its node prop is the control).
  const content = ui5SlotChildren(currentContent()).map((node) => {
    const wrapper = node.type as { name?: string }
    return wrapper.name === 'Ui5OverflowToolbarItem' && isVNode(node.props?.node) ? node.props.node as VNode : node
  })
  return content.find((node) => {
    const component = node.type as {
      name?: string
      __name?: string
      interfaces?: string[]
      metadata?: { interfaces?: string[] }
      getMetadata?: () => { isInstanceOf?: (name: string) => boolean, getInterfaces?: () => string[] }
    }
    const metadata = component.getMetadata?.()
    const implementsTitle = metadata?.isInstanceOf?.('sap.ui.core.ITitle')
      ?? metadata?.getInterfaces?.().includes('sap.ui.core.ITitle')
      ?? component.metadata?.interfaces?.includes('sap.ui.core.ITitle')
      ?? component.interfaces?.includes('sap.ui.core.ITitle')
      ?? (component.name === 'Ui5Title' || component.__name === 'Ui5Title')
    return implementsTitle && node.props?.visible !== false
  })
}
function getTitleId(): string {
  return String(getTitleControl()?.props?.id ?? '')
}
function getAccessibilityInfo() {
  return { children: currentContent() }
}
function getFocusDomRef(): HTMLElement | null {
  return destroyed.value ? null : active.value ? activeButton.value : root.value
}
function getFocusInfo() {
  return { id: activeButtonId.value }
}
function applyFocusInfo(_info?: { id: string }) {
  getFocusDomRef()?.focus()
}
function focus() {
  getFocusDomRef()?.focus()
}
function isFocusable() {
  const target = getFocusDomRef()
  if (!target || !target.isConnected || !visible.value || blocked.value || busyIndicatorVisible.value || target.tabIndex < 0 || target.hasAttribute('disabled') || target.closest('.sapUiHidden,[hidden],[inert]') || target.getAttribute('aria-disabled') === 'true')
    return false
  const view = target.ownerDocument.defaultView
  if (!view)
    return false
  for (let element: HTMLElement | null = target; element; element = element.parentElement) {
    const style = view.getComputedStyle(element)
    if (element.hidden || style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0)
      return false
  }
  const rect = target.getBoundingClientRect()
  const left = Math.max(0, rect.left)
  const right = Math.min(view.innerWidth, rect.right)
  const top = Math.max(0, rect.top)
  const bottom = Math.min(view.innerHeight, rect.bottom)
  if (right <= left || bottom <= top)
    return false
  const x = Math.floor((left + right) / 2)
  const y = Math.floor((top + bottom) / 2)
  const elements = target.ownerDocument.elementsFromPoint?.(x, y)
  if (!elements?.length)
    return true
  const targetIndex = elements.findIndex(element => element === target || element.contains(target))
  const blockLayerIndex = elements.findIndex(element => element.classList.contains('sapUiBLy') || element.classList.contains('sapUiBlockLayer'))
  return targetIndex !== -1 && (blockLayerIndex === -1 || targetIndex < blockLayerIndex)
}

const styleClassApi = createUi5ControlStyleClassApi(
  () => styleClasses.value,
  value => styleClasses.value = value,
  () => visible.value ? root.value : null,
  () => api,
)

api = {
  getId: () => id.value,
  getIdForLabel: () => id.value,
  getParent: () => destroyed.value ? null : getParent(),
  getDomRef: (suffix) => {
    const element = !destroyed.value && visible.value ? root.value : null
    if (!element || !suffix)
      return element
    return element.ownerDocument.getElementById(`${id.value}-${suffix}`)
  },
  clone,
  placeAt,
  applySettings,
  destroy,
  getInterface: () => api,
  isDestroyStarted: () => destroyStarted.value,
  isDestroyed: () => destroyed.value,
  allowTextSelection: (allow) => {
    textSelectionAllowed.value = allow
    return api
  },
  getVisible: () => visible.value,
  setVisible: value => updateWithBinding('visible', value, () => updateVisible(value)),
  getBlocked: () => blocked.value,
  setBlocked: value => updateWithBinding('blocked', value, () => updateBlocked(value)),
  getBusy: () => busy.value,
  setBusy: value => updateWithBinding('busy', value, () => updateBusy(value)),
  isBusy: () => busy.value,
  getBusyIndicatorDelay: () => busyIndicatorDelay.value,
  setBusyIndicatorDelay: value => updateWithBinding('busyIndicatorDelay', value, () => updateBusyIndicatorDelay(value)),
  getBusyIndicatorSize: () => busyIndicatorSize.value,
  setBusyIndicatorSize: value => updateWithBinding('busyIndicatorSize', value, () => updateBusyIndicatorSize(value)),
  getMetadata: () => ui5ToolbarMetadata,
  isA: name => ui5ToolbarMetadata.isA(name),
  getModel: modelName => modelContext.getModel(modelName),
  setModel: (model, modelName) => {
    modelContext.setModel(model, modelName)
    return api
  },
  hasModel: modelName => modelContext.hasModel(modelName),
  getOwnModels: () => modelContext.getOwnModels(),
  getBindingContext: modelName => modelContext.getBindingContext(modelName),
  setBindingContext: (context, modelName) => {
    const key = modelName ?? ''
    const active = objectBindings.get(key)
    if (active && active.context !== context) {
      disposeObjectBinding(active)
      objectBindings.delete(key)
    }
    setManagedBindingContext(context, key)
    return api
  },
  getBindingContextPath: modelName => modelContext.getBindingContext(modelName)?.getPath(),
  bindProperty,
  unbindProperty,
  getBinding,
  getBindingInfo,
  isBound,
  bindAggregation,
  unbindAggregation,
  findAggregatedObjects,
  findElements,
  bindObject,
  bindContext: bindObject,
  bindElement: bindObject,
  unbindObject,
  unbindContext: unbindObject,
  unbindElement: unbindObject,
  getObjectBinding,
  getElementBinding: getObjectBinding,
  ...styleClassApi,
  toString: () => `Control sap.m.Toolbar#${id.value}`,
  getProperty,
  setProperty,
  prop: prop as Ui5ToolbarPublicApi['prop'],
  getWidth: () => width.value,
  setWidth: value => updateWithBinding('width', value, () => updateWidth(value)),
  getHeight: () => height.value,
  setHeight: value => updateWithBinding('height', value, () => updateHeight(value)),
  getActive: () => active.value,
  setActive: value => updateWithBinding('active', value, () => updateActive(value)),
  getEnabled: () => enabled.value,
  setEnabled: value => updateWithBinding('enabled', value, () => updateEnabled(value)),
  getDesign: () => design.value,
  getActiveDesign: () => activeDesign.value,
  isContextSensitive: () => design.value === 'Auto',
  getHTMLTag: () => htmlTag.value,
  setHTMLTag,
  applyTagAndContextClassFor,
  _applyContextClassFor: applyContextClassFor,
  _applyTag: applyTag,
  _getContextOptions: getContextOptions,
  setDesign: (value, setAutoDesign) => updateWithBinding('design', value, () => updateDesign(value, setAutoDesign)),
  getStyle: () => toolbarStyle.value,
  setStyle: value => updateWithBinding('style', value, () => updateStyle(value)),
  getAriaHasPopup: () => ariaHasPopup.value,
  setAriaHasPopup: value => updateWithBinding('ariaHasPopup', value, () => updateAriaHasPopup(value)),
  getTooltip: () => tooltip.value,
  setTooltip: updateTooltip,
  getTooltip_AsString: () => tooltipAsString.value,
  getTooltip_Text: () => getTooltipText(tooltip.value),
  destroyTooltip,
  getOriginInfo: _propertyName => null,
  getAriaLabelledBy: () => [...labelledBy.value],
  addAriaLabelledBy: (value) => {
    if (!labelledBy.value.includes(value))
      labelledBy.value.push(value)
    return api
  },
  removeAllAriaLabelledBy: () => {
    const values = [...labelledBy.value]
    labelledBy.value = []
    return values
  },
  removeAriaLabelledBy: (value) => {
    const idToRemove = typeof value === 'string' ? value : value.getId()
    const index = labelledBy.value.indexOf(idToRemove)
    if (index < 0)
      return null
    return labelledBy.value.splice(index, 1)[0] ?? null
  },
  getAggregation: name => name === 'tooltip' ? tooltip.value : name === 'customData' ? getCustomData() : name === 'dependents' ? getDependents() : name === 'layoutData' ? getLayoutData() : name === 'dragDropConfig' ? getDragDropConfig() : currentContent(),
  indexOfAggregation: (name, value) => {
    if (name === 'content')
      return indexOfContent(value)
    if (name === 'customData')
      return indexOfCustomData(value as Ui5CustomData | string)
    if (name === 'dependents')
      return indexOfDependent(value)
    if (name === 'dragDropConfig')
      return indexOfDragDropConfig(value)
    if (name === 'tooltip')
      return tooltip.value == null ? -1 : -2
    if (name === 'layoutData')
      return layoutData.value == null ? -1 : -2
    return -1
  },
  setAggregation: (name, value) => name === 'tooltip' ? updateTooltip(value as Ui5ElementTooltip) : name === 'customData' ? (syncCustomData(value as Array<Ui5CustomData | Ui5CustomDataSettings> ?? []), emit('update:customData', [...customDataItems.value]), api) : name === 'dependents' ? (updateDependents(value as unknown[] ?? []), api) : name === 'layoutData' ? setLayoutData(value) : name === 'dragDropConfig' ? (updateDragDropConfigs(value as unknown[] ?? []), api) : setContent(value as unknown[] | null),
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
  getLayoutData,
  setLayoutData,
  destroyLayoutData,
  getDragDropConfig,
  addDragDropConfig,
  insertDragDropConfig,
  indexOfDragDropConfig,
  removeDragDropConfig,
  removeAllDragDropConfig,
  destroyDragDropConfig,
  getFieldHelpDisplay,
  setFieldHelpDisplay,
  addEventDelegate,
  removeEventDelegate,
  attachBrowserEvent,
  detachBrowserEvent,
  data: data as Ui5ToolbarPublicApi['data'],
  getContent: () => currentContent(),
  setContent,
  addContent,
  insertContent,
  indexOfContent,
  removeContent,
  removeAllContent,
  destroyContent,
  addAggregation: (name, content) => name === 'customData' ? addCustomData(content as Ui5CustomData | Ui5CustomDataSettings) : name === 'dependents' ? addDependent(content) : name === 'dragDropConfig' ? addDragDropConfig(content) : addContent(content),
  insertAggregation: (name, content, index) => name === 'customData' ? insertCustomData(content as Ui5CustomData | Ui5CustomDataSettings, index) : name === 'dependents' ? insertDependent(content, index) : name === 'dragDropConfig' ? insertDragDropConfig(content, index) : insertContent(content, index),
  removeAggregation: (name, content) => name === 'customData' ? removeCustomData(content as Ui5CustomData | string | number) : name === 'dependents' ? removeDependent(content) : name === 'dragDropConfig' ? removeDragDropConfig(content) : removeContent(content),
  removeAllAggregation: name => name === 'customData' ? removeAllCustomData() : name === 'dependents' ? removeAllDependents() : name === 'dragDropConfig' ? removeAllDragDropConfig() : removeAllContent(),
  destroyAggregation: name => name === 'tooltip' ? destroyTooltip() : name === 'customData' ? destroyCustomData() : name === 'dependents' ? destroyDependents() : name === 'layoutData' ? destroyLayoutData() : name === 'dragDropConfig' ? destroyDragDropConfig() : destroyContent(),
  getTitleControl,
  getTitleId,
  _getAccessibilityRole: getAccessibilityRole,
  // Toolbar#enhanceAccessibilityState: only the active button gets the toolbar's ARIA state (no active button here).
  enhanceAccessibilityState: () => undefined,
  _getRootAccessibilityRole: () => rootAccessibilityRole.value || 'toolbar',
  _setRootAccessibilityRole: (value: string) => {
    rootAccessibilityRole.value = value
    return api
  },
  _getRootAriaLevel: () => rootAriaLevel.value,
  _setRootAriaLevel: (value: string) => {
    rootAriaLevel.value = value
    return api
  },
  getAccessibilityInfo,
  getFieldGroupIds: () => [...fieldGroupIds.value],
  setFieldGroupIds: value => updateWithBinding('fieldGroupIds', value, () => updateFieldGroupIds(value)),
  checkFieldGroupIds,
  getControlsByFieldGroupId,
  getControlsByFieldGroup,
  triggerValidateFieldGroup,
  attachValidateFieldGroup,
  detachValidateFieldGroup,
  fireValidateFieldGroup,
  getFocusDomRef,
  getFocusInfo,
  applyFocusInfo,
  focus,
  isFocusable,
  attachPress: (handler) => {
    if (!pressListeners.includes(handler))
      pressListeners.push(handler)
    return api
  },
  detachPress: (handler) => {
    const index = pressListeners.indexOf(handler)
    if (index >= 0)
      pressListeners.splice(index, 1)
    return api
  },
  firePress,
  attachEvent,
  attachEventOnce,
  detachEvent,
  fireEvent,
  hasListeners,
  attachFormatError: (...args) => attachEvent('formatError', ...args),
  detachFormatError: (handler, listener) => detachEvent('formatError', handler, listener),
  fireFormatError: (parameters = {}) => {
    fireEvent('formatError', parameters)
    return api
  },
  attachParseError: (...args) => attachEvent('parseError', ...args),
  detachParseError: (handler, listener) => detachEvent('parseError', handler, listener),
  fireParseError: (parameters = {}) => {
    fireEvent('parseError', parameters)
    return api
  },
  attachValidationError: (...args) => attachEvent('validationError', ...args),
  detachValidationError: (handler, listener) => detachEvent('validationError', handler, listener),
  fireValidationError: (parameters = {}) => {
    fireEvent('validationError', parameters)
    return api
  },
  attachValidationSuccess: (...args) => attachEvent('validationSuccess', ...args),
  detachValidationSuccess: (handler, listener) => detachEvent('validationSuccess', handler, listener),
  fireValidationSuccess: (parameters = {}) => {
    fireEvent('validationSuccess', parameters)
    return api
  },
  attachModelContextChange: (...args) => attachEvent('modelContextChange', ...args),
  detachModelContextChange: (handler, listener) => detachEvent('modelContextChange', handler, listener),
  fireModelContextChange: (parameters = {}) => {
    fireEvent('modelContextChange', parameters)
    return api
  },
}
syncCustomData(props.customData ?? [])
watch(() => props.customData, value => syncCustomData(value ?? []))
updateDependents(props.dependents ?? [], false)
watch(() => props.dependents, value => updateDependents(value ?? [], false))
updateLayoutData(props.layoutData ?? null, false)
watch(() => props.layoutData, value => updateLayoutData(value ?? null, false))
updateDragDropConfigs(props.dragDropConfig ?? [], false)
watch(() => props.dragDropConfig, value => updateDragDropConfigs(value ?? [], false))
watch(() => props.fieldHelpDisplay, value => fieldHelpDisplay.value = value ?? null)
watch(root, (element) => {
  rebindBrowserEvents(element)
  rebindEventDelegates(element)
}, { flush: 'post' })
if (tooltip.value && typeof tooltip.value !== 'string')
  setManagedChildParent(tooltip.value, api)
defineExpose(withUi5ControlBase(api, ui5ToolbarMetadata, { instance, modelContext }))
onBeforeMount(notifyBeforeRendering)
onBeforeUpdate(notifyBeforeRendering)
onMounted(() => {
  rebindBrowserEvents(root.value)
  rebindEventDelegates(root.value)
  notifyAfterRendering()
})
</script>

<template>
  <span
    v-if="!destroyed && !visible"
    :id="`sap-ui-invisible-${id}`"
    :data-sap-ui="`sap-ui-invisible-${id}`"
    aria-hidden="true"
    class="sapUiHiddenPlaceholder"
  />
  <component
    :is="htmlTag"
    v-else-if="!destroyed"
    :id="id"
    ref="root"
    v-bind="{ ...attrs, ...customDataDomAttributes }"
    class="sapMIBar sapMTB sapMTBNewFlex"
    :class="[styleClasses, `sapMTB${toolbarStyle}`, `sapMTB-${activeDesign}-CTX`, { sapMTBActive: active, sapMTBInactive: !active, sapUiSelectable: textSelectionAllowed, sapUiLocalBusy: busyIndicatorVisible }]"
    :style="{ position: busyIndicatorVisible || blocked ? 'relative' : undefined, width: width || undefined, height: height || undefined, ...((attrs.style as object) || {}) }"
    :role="role"
    :aria-busy="busyIndicatorVisible ? 'true' : undefined"
    :aria-labelledby="rootLabelledBy"
    :title="tooltipAsString"
    :data-ui5-field-group-ids="fieldGroupIds.length ? fieldGroupIds.join(',') : undefined"
    data-sap-ui-fastnavgroup="true"
    @click="onClick"
    @keydown="onKeydown"
    @focusin="onFocusin"
    @focusout="onFocusout"
  >
    <button
      v-if="active"
      :id="activeButtonId"
      ref="activeButton"
      class="sapMTBActiveButton"
      type="button"
      :disabled="!enabled"
      :aria-label="labelledBy.length || getTitleId() ? undefined : textContent || undefined"
      :aria-labelledby="labelledBy.length ? labelledBy.join(' ') : getTitleId() || undefined"
      :aria-haspopup="ariaHasPopupValue"
      :title="tooltipAsString"
      @click="onActiveButtonClick"
    />
    <ToolbarContent :enabled="enabled" :managed-parent="api" :items="effectiveContent" :on-interactive-control-count-change="setInteractiveControlCount" :on-content-instances-change="setContentInstances">
      <slot v-if="!contentOverride" />
    </ToolbarContent>
    <div v-if="blocked" :id="`${id}-blockedLayer`" class="sapUiBlockLayer sapUiBlockLayerOnly" aria-hidden="true" />
    <Ui5LocalBusyIndicator v-if="busyIndicatorVisible" :id="`${id}-busyIndicator`" class="sapUiBlockLayer" :size="busyIndicatorSize" :label="busyLabel" :value-text="busyValueText" />
  </component>
</template>

<style>
.sapMTB {
  display: flex;
  align-items: center;
  box-sizing: border-box;
  height: var(--sapElement_LineHeight, 2.75rem);
  padding-inline: 0.5rem;
  overflow: hidden;
  white-space: nowrap;
  text-size-adjust: none;
  background: var(--sapToolbar_Background);
}
.sapMTB > * {
  flex-shrink: 0;
}
html[dir='rtl'] .sapMIBar.sapMTB .sapMBarChild {
  margin-left: 0;
  margin-right: 0.25rem;
}
html[dir='rtl'] .sapMIBar.sapMTB .sapMBarChild ~ .sapMBarChild {
  margin: 0 0.5rem 0 0;
}
html[dir='rtl'] .sapMIBar.sapMTB .sapMBarChild.sapMBarChildFirstChild {
  margin-right: 0;
}
.sapMTB.sapMTB-Transparent-CTX {
  background: transparent;
}
.sapMTBStandard {
  border-bottom: 1px solid var(--sapGroup_TitleBorderColor);
}
.sapMTBClear {
  border-bottom: 0;
}
.sapMTB.sapMTB-Solid-CTX {
  background: var(--sapList_HeaderBackground);
}
.sapMTB.sapMTB-Info-CTX {
  height: var(--_sap_m_Toolbar_Height, 2rem);
  padding-inline: 1rem;
  background: var(--sapInfobar_NonInteractive_Background);
}
.sapUiSizeCompact .sapMTB {
  height: var(--_sap_m_Toolbar_Height, 2rem);
}
.sapMTBActive,
.sapMTBActive > * {
  cursor: pointer;
}
.sapMTBActive.sapMTBFocused {
  outline: none;
  box-shadow: inset 0 0 0 var(--sapContent_FocusWidth) var(--sapContent_FocusColor);
}
.sapMTBActiveButton {
  position: relative;
  width: 0;
  height: 0;
  margin: 0;
  padding: 0;
  border: 0;
  opacity: 0;
  z-index: -1;
  overflow: hidden;
  pointer-events: none;
}
</style>
