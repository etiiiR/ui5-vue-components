<script setup lang="ts">
import type { Component, PropType, VNode } from 'vue'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5BusyIndicatorSize } from './ui5InputBase'
import type { Ui5OverflowToolbarPriority, Ui5OverflowToolbarProps, Ui5OverflowToolbarPublicApi } from './ui5OverflowToolbar'
import type { Ui5PopoverPublicApi } from './ui5Popover'
import type { Ui5ToolbarManagedEvent, Ui5ToolbarPressEvent, Ui5ToolbarPublicApi, Ui5ToolbarValidateFieldGroupEvent } from './ui5Toolbar'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { cloneVNode, computed, defineComponent, h, isVNode, nextTick, onBeforeUnmount, onMounted, onUpdated, ref, shallowRef, Teleport, triggerRef, useAttrs, useId, useSlots, watch } from 'vue'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import { isUi5PhoneDevice } from './ui5Device'
import { getUi5ObjectStatusMessage } from './ui5ObjectStatusLocale'
import { getUi5OverflowToolbarToggleButtonTooltip } from './ui5OverflowToolbarMessages'
import { ui5OverflowToolbarMetadata } from './ui5OverflowToolbarMetadata'
import Ui5Popover from './Ui5Popover.vue'
import Ui5ToggleButton from './Ui5ToggleButton.vue'
import Ui5Toolbar from './Ui5Toolbar.vue'
import { ui5ToolbarMetadata } from './ui5ToolbarMetadata'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5OverflowToolbarProps>(), {
  width: null,
  height: '',
  visible: true,
  active: false,
  enabled: true,
  design: 'Auto',
  style: 'Standard',
  ariaHasPopup: null,
  ariaLabelledBy: () => [],
  tooltip: null,
  asyncMode: false,
  _overflowButtonIndex: undefined,
  _popoverClass: undefined,
  _popoverShowArrow: false,
  _overflowButtonClass: undefined,
  _overflowButtonCustomData: undefined,
  _overflowButtonBadgeText: undefined,
  _onOverflowChange: undefined,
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
  'update:design': [value: NonNullable<Ui5OverflowToolbarProps['design']>]
  'update:style': [value: NonNullable<Ui5OverflowToolbarProps['style']>]
  'update:ariaHasPopup': [value: string | null]
  'update:tooltip': [value: Ui5ElementTooltip]
  'update:asyncMode': [value: boolean]
}>()

const attrs = useAttrs()
const slots = useSlots()
const localeLanguage = useUi5LocaleLanguage()
const controlApis = new Map<number, Record<string, unknown>>()
const controlEventBindings = new Map<number, { api: Record<string, unknown>, handler: () => void }>()
const priorityOverrides = new WeakMap<object, Ui5OverflowToolbarPriority>()
/** Toolbar.shrinkClass */
const UI5_TOOLBAR_SHRINK_CLASS = 'sapMTBShrinkItem'
interface ShrinkableLayoutData { shrinkable: boolean, minWidth: string | null, maxWidth: string | null }
function declaresProp(node: VNode, name: string) {
  const definition = typeof node.type === 'object' ? node.type as { props?: Record<string, unknown> } : null
  return Boolean(definition?.props && !Array.isArray(definition.props) && Object.hasOwn(definition.props, name))
}
/** The sap.m.ToolbarLayoutData of a content control (an instance or its settings). */
function toolbarLayoutData(node: VNode | undefined): ShrinkableLayoutData | null {
  const layoutData = (node?.props?.layoutData ?? node?.props?.['layout-data']) as Record<string, unknown> | null | undefined
  if (!layoutData || typeof layoutData !== 'object')
    return null
  const read = (name: 'shrinkable' | 'minWidth' | 'maxWidth') => {
    const getter = layoutData[`get${name[0]!.toUpperCase()}${name.slice(1)}`]
    return typeof getter === 'function' ? (getter as () => unknown).call(layoutData) : layoutData[name]
  }
  const shrinkable = read('shrinkable')
  if (shrinkable === undefined && read('minWidth') === undefined && read('maxWidth') === undefined)
    return null
  return { shrinkable: shrinkable === true, minWidth: (read('minWidth') as string | null | undefined) ?? null, maxWidth: (read('maxWidth') as string | null | undefined) ?? null }
}
/** Toolbar.isRelativeWidth (an unset width counts as relative). */
function isRelativeWidth(width: unknown) {
  return /^(?:[-+]?\d+%|auto|inherit)?$/i.test(typeof width === 'string' ? width : '')
}
/** OverflowToolbar#_markControlWithShrinkableLayoutData: a relative width and shrinkable ToolbarLayoutData. */
function isShrinkableNode(node: VNode) {
  return Boolean(toolbarLayoutData(node)?.shrinkable) && isRelativeWidth(node.props?.width)
}

const OverflowToolbarItem = defineComponent({
  name: 'Ui5OverflowToolbarItem',
  inheritAttrs: false,
  props: { node: { type: Object, required: true }, index: { type: Number, required: true }, hidden: { type: Boolean, required: true }, firstVisible: { type: Boolean, required: true }, register: { type: Function, required: true }, teleportTo: { type: null as unknown as PropType<HTMLElement | null>, default: null } },
  setup(itemProps, { expose, attrs: itemAttrs }) {
    const childApi = shallowRef<Record<string, unknown> | null>(null)
    const toolbarControlApi = {
      getId: () => typeof childApi.value?.getId === 'function' ? (childApi.value.getId as () => string)() : String((itemProps.node as VNode).props?.id ?? ''),
      isA: (name: string) => typeof childApi.value?.isA === 'function' && (childApi.value.isA as (name: string) => boolean)(name),
      _getToolbarInteractive: () => typeof childApi.value?._getToolbarInteractive === 'function' && (childApi.value._getToolbarInteractive as () => boolean)(),
      getVisible: () => !itemProps.hidden && (typeof childApi.value?.getVisible !== 'function' || (childApi.value.getVisible as () => boolean)()),
      getOverflowToolbarConfig: () => typeof childApi.value?.getOverflowToolbarConfig === 'function' ? (childApi.value.getOverflowToolbarConfig as () => unknown)() : undefined,
    }

    expose(toolbarControlApi)

    return () => {
      const node = itemProps.node as VNode
      const style = typeof node.props?.style === 'object' ? node.props.style : {}
      const target = itemProps.hidden ? itemProps.teleportTo as HTMLElement | null : null
      // OverflowToolbarAssociativePopover: the same control instance moves into the popover (Teleport keeps its state).
      // The control's parent is the OverflowToolbar (OverflowToolbar#enhanceAccessibilityState), like SAPUI5 getParent().
      const declared = typeof node.type === 'object' ? (node.type as { props?: Record<string, unknown> }).props : undefined
      const managedParent = declared && !Array.isArray(declared) && 'managedParent' in declared ? { managedParent: api } : {}
      const vnode = cloneVNode(node, {
        ...itemAttrs,
        ...managedParent,
        ...(itemProps.hidden ? overflowPropsFor(node, itemProps.index) : {}),
        // Layout data that the control does not declare stays off the DOM.
        ...(declaresProp(node, 'layoutData') ? {} : { 'layoutData': undefined, 'layout-data': undefined }),
        'class': [node.props?.class, itemAttrs.class, { sapMOTAPHidden: itemProps.hidden && priorityFor(node, itemProps.index) === 'Disappear', [UI5_TOOLBAR_SHRINK_CLASS]: !itemProps.hidden && isShrinkableNode(node) }],
        'onUpdate:visible': scheduleLayout,
        'ref': (value: unknown) => {
          childApi.value = value as Record<string, unknown> | null
          ;(itemProps.register as (index: number, api: Record<string, unknown> | null) => void)(itemProps.index, childApi.value)
        },
        'data-sapm-overflow-first-visible': itemProps.firstVisible ? '' : undefined,
        'data-sapm-overflow-index': itemProps.index,
        // Only a hidden item gets a style: a string style can be a control property (sap.ui.unified.FileUploader#style),
        // which cloneVNode would otherwise merge into CSS.
        ...(itemProps.hidden && !target ? { style: { ...style, position: 'absolute', left: '-10000px', visibility: 'hidden', pointerEvents: 'none' } } : {}),
      }, true)
      return h(Teleport, { to: target, disabled: !target }, [vnode])
    }
  },
})
const uid = useId()
const toolbar = ref<Ui5ToolbarPublicApi | null>(null)
const overflowButton = ref<InstanceType<typeof Ui5ToggleButton> | null>(null)
// A function ref: the button renders inside the content v-for, where a string ref would collect an array.
function setOverflowButton(instance: unknown) {
  overflowButton.value = (instance as InstanceType<typeof Ui5ToggleButton> | null) ?? null
}
const popover = ref<Ui5PopoverPublicApi | null>(null)
const popoverOpen = ref(false)
const popoverScroll = shallowRef<HTMLElement | null>(null)
const widthCache = new Map<number, number>()
const isPhone = typeof navigator !== 'undefined' && isUi5PhoneDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints > 0)
const overflowIndices = ref<number[]>([])
watch(overflowIndices, value => props._onOverflowChange?.([...value]), { immediate: true })
const contentOverride = shallowRef<VNode[] | null>(null)
// The content controls: fragments (v-for, template v-if, a forwarded <slot>) are flattened, each control is one toolbar item.
const content = computed(() => contentOverride.value ?? ui5SlotChildren(slots.default?.()))
function appearsInOverflowMenu(index: number): boolean {
  return priorityFor(content.value[index], index) !== 'Disappear' && componentName(content.value[index]?.type) !== 'Ui5ToolbarSeparator'
}

const baseId = computed(() => props.id || `ui5-overflow-toolbar-${uid}`)
const popoverId = computed(() => `${baseId.value}-popover`)
// OverflowToolbar#_getOverflowButtonNeeded: only controls that do not disappear require the overflow button.
const overflowButtonNeeded = computed(() => overflowIndices.value.some(appearsInOverflowMenu))
/** The content in render order, with the overflow buttons at the end or before _overflowButtonIndex (ToolHeaderRenderer). */
const barEntries = computed(() => {
  const entries: Array<{ key: string | number | symbol, node?: VNode, index: number }> = content.value.map((node, index) => ({ key: node.key ?? `ui5-overflow-item-${index}`, node, index }))
  const position = props._overflowButtonIndex === undefined ? entries.length : Math.min(Math.max(props._overflowButtonIndex, 0), entries.length)
  entries.splice(position, 0, { key: Symbol.for('ui5-overflow-buttons'), index: -1 })
  return entries
})
const popoverLabel = computed(() => getUi5ObjectStatusMessage(localeLanguage.value, 'INPUT_AVALIABLE_VALUES'))
// OverflowToolbar#_getBestPopoverPlacement
const popoverPlacement = computed(() => {
  const tag = toolbar.value?.getHTMLTag()
  return tag === 'Footer' ? 'Top' : tag === 'Header' ? 'Bottom' : 'Vertical'
})
const buttonComponents = ['Ui5Button', 'Ui5ToggleButton', 'Ui5MenuButton', 'Ui5OverflowToolbarButton', 'Ui5OverflowToolbarToggleButton', 'Ui5OverflowToolbarMenuButton']
// OverflowToolbarAssociativePopoverControls._mSupportedControls listenForEvents
const autoCloseEventsByComponent: Record<string, string[]> = {
  Ui5Button: ['press'],
  Ui5ToggleButton: ['press'],
  Ui5OverflowToolbarButton: ['press'],
  Ui5OverflowToolbarToggleButton: ['press'],
  Ui5MenuButton: ['defaultAction'],
  Ui5OverflowToolbarMenuButton: ['defaultAction'],
  Ui5CheckBox: ['select'],
  Ui5DateTimeInput: ['change'],
  Ui5DatePicker: ['change'],
  Ui5DateRangeSelection: ['change'],
  Ui5DateTimePicker: ['change'],
  Ui5TimePicker: ['change'],
}
function autoCloseEvents(node: VNode, index: number): string[] {
  const configured = configFor(index)?.autoCloseEvents
  return Array.isArray(configured) ? configured.map(String) : autoCloseEventsByComponent[componentName(node.type)] ?? []
}
// OverflowToolbarAssociativePopover#_closeOnInteraction
function closeOnInteraction(node: VNode) {
  const layoutData = node.props?.layoutData as { getCloseOverflowOnInteraction?: () => boolean, closeOverflowOnInteraction?: boolean } | undefined
  if (layoutData?.getCloseOverflowOnInteraction?.() ?? layoutData?.closeOverflowOnInteraction ?? true)
    closeOverflow()
}
// _preProcessSapMButton (Default buttons become Transparent) and the _bInOverflow trigger of the OverflowToolbar* buttons.
function overflowPropsFor(node: VNode, index: number): Record<string, unknown> {
  const name = componentName(node.type)
  const overflowProps: Record<string, unknown> = Object.fromEntries(autoCloseEvents(node, index).map(event => [`on${event.charAt(0).toUpperCase()}${event.slice(1)}`, () => closeOnInteraction(node)]))
  if (buttonComponents.includes(name) && (node.props?.type ?? 'Default') === 'Default')
    overflowProps.type = 'Transparent'
  if (name.startsWith('Ui5OverflowToolbar'))
    overflowProps.inOverflow = true
  return overflowProps
}
const asyncMode = ref(props.asyncMode)
const toolbarProps = computed(() => {
  // The UI5 `style` property (Standard/Clear) must not go through v-bind: Vue merges a
  // `style` key as CSS and turns 'Clear' into {}. It is synced via the Toolbar API below.
  const { asyncMode: _asyncMode, style: _ui5Style, _overflowButtonIndex: _buttonIndex, _popoverClass: _popoverClasses, _popoverShowArrow: _showArrow, _overflowButtonClass: _buttonClass, _overflowButtonCustomData: _buttonCustomData, _overflowButtonBadgeText: _buttonBadgeText, _onOverflowChange: _overflowChange, ...inheritedProps } = props
  return inheritedProps
})
const toolbarAttrs = computed(() => {
  const { style: _customStyle, ...inheritedAttrs } = attrs
  return inheritedAttrs
})
let resizeObserver: ResizeObserver | undefined
let resizeFrame = 0
let api!: Ui5OverflowToolbarPublicApi

function asVNode(item: unknown): VNode {
  if (isVNode(item))
    return item
  if (typeof item === 'string' || typeof item === 'number')
    return h('span', String(item))
  return h(item as Component)
}

function ownContent(): VNode[] {
  if (!contentOverride.value)
    contentOverride.value = [...content.value]
  return contentOverride.value
}

function getContent(): VNode[] {
  return [...content.value]
}

function setContent(value: unknown[] | null) {
  contentOverride.value = value?.map(asVNode) ?? []
  scheduleLayout()
  return api
}

function addContent(value: unknown) {
  ownContent().push(asVNode(value))
  triggerRef(contentOverride)
  scheduleLayout()
  return api
}

function insertContent(value: unknown, index: number) {
  const items = ownContent()
  items.splice(Math.max(0, Math.min(Math.trunc(index), items.length)), 0, asVNode(value))
  triggerRef(contentOverride)
  scheduleLayout()
  return api
}

function indexOfContent(value: unknown): number {
  const valueId = value && typeof value === 'object' && typeof (value as { getId?: unknown }).getId === 'function'
    ? (value as { getId: () => string }).getId()
    : undefined
  return content.value.findIndex((node, index) => {
    if (node === value)
      return true
    const getId = apiFor(index)?.getId
    return Boolean(valueId && (node.props?.id === valueId || (typeof getId === 'function' && (getId as () => string)() === valueId)))
  })
}

function removeContent(value: number | unknown): unknown | null {
  const items = ownContent()
  const index = typeof value === 'number' ? Math.trunc(value) : indexOfContent(value)
  if (index < 0 || index >= items.length)
    return null
  const [removed] = items.splice(index, 1)
  triggerRef(contentOverride)
  scheduleLayout()
  return removed ?? null
}

function removeAllContent(): unknown[] {
  const items = ownContent()
  const removed = items.splice(0, items.length)
  triggerRef(contentOverride)
  scheduleLayout()
  return removed
}

function destroyContent() {
  removeAllContent()
  return api
}

const contentAggregationApi = {
  getContent,
  setContent,
  addContent,
  insertContent,
  indexOfContent,
  removeContent,
  removeAllContent,
  destroyContent,
  getAggregation: (name?: 'content' | 'tooltip') => name === 'tooltip' ? toolbar.value?.getAggregation('tooltip') : getContent(),
  setAggregation: (name: 'content' | 'tooltip', value: unknown[] | Ui5ElementTooltip) => name === 'tooltip' ? (toolbar.value?.setAggregation('tooltip', value as Ui5ElementTooltip), api) : setContent(value as unknown[] | null),
  addAggregation: (name: 'content', value: unknown) => name === 'content' ? addContent(value) : api,
  insertAggregation: (name: 'content', value: unknown, index: number) => name === 'content' ? insertContent(value, index) : api,
  removeAggregation: (name: 'content', value: number | unknown) => name === 'content' ? removeContent(value) : null,
  removeAllAggregation: (_name: 'content') => removeAllContent(),
  destroyAggregation: (name: 'content' | 'tooltip') => name === 'tooltip' ? (toolbar.value?.destroyTooltip(), api) : destroyContent(),
}

watch(() => props.asyncMode, value => asyncMode.value = value)

function componentName(type: unknown): string {
  if (typeof type === 'object' && type)
    return String((type as { name?: string, __name?: string }).name ?? (type as { __name?: string }).__name ?? 'Action')
  return 'Action'
}

function apiFor(index: number): Record<string, unknown> | undefined {
  return controlApis.get(index)
}

function configFor(index: number): Record<string, unknown> | undefined {
  const getConfig = apiFor(index)?.getOverflowToolbarConfig
  if (typeof getConfig !== 'function')
    return undefined
  const config = (getConfig as () => unknown)()
  return config && typeof config === 'object' ? config as Record<string, unknown> : undefined
}

function isControlVisible(index: number): boolean {
  const getVisible = apiFor(index)?.getVisible
  return typeof getVisible !== 'function' || (getVisible as () => boolean)()
}

function indexOfControl(control: unknown): number {
  const controlId = control && typeof control === 'object' && typeof (control as { getId?: unknown }).getId === 'function'
    ? (control as { getId: () => string }).getId()
    : undefined
  return content.value.findIndex((node, index) => {
    const registeredApi = apiFor(index)
    if (registeredApi === control || node === control)
      return true
    if (!controlId)
      return false
    const getId = registeredApi?.getId
    return node.props?.id === controlId || (typeof getId === 'function' && (getId as () => string)() === controlId)
  })
}

function moveControlInSuitableCollection(control: unknown, priority: Ui5OverflowToolbarPriority): void {
  const index = indexOfControl(control)
  if (index < 0)
    return
  const registeredApi = apiFor(index)
  if (!registeredApi)
    return
  priorityOverrides.set(registeredApi, priority)
  scheduleLayout()
}

function removeContentFromControlsCollections(control: unknown): void {
  const index = indexOfControl(control)
  if (index < 0)
    return
  const registeredApi = apiFor(index)
  if (registeredApi)
    priorityOverrides.delete(registeredApi)
  scheduleLayout()
}

const firstVisibleIndex = computed(() => content.value.findIndex((node, index) => !overflowIndices.value.includes(index) && node.props?.visible !== false && isControlVisible(index)))

function priorityFor(node: ReturnType<typeof content.value.slice>[number], index: number): Ui5OverflowToolbarPriority {
  const registeredApi = apiFor(index)
  const priorityOverride = registeredApi ? priorityOverrides.get(registeredApi) : undefined
  if (priorityOverride)
    return priorityOverride
  const customImportance = configFor(index)?.getCustomImportance
  const layoutData = node.props?.layoutData as {
    getPriority?: () => string
    priority?: string
    getMoveToOverflow?: () => boolean
    moveToOverflow?: boolean
    getStayInOverflow?: () => boolean
    stayInOverflow?: boolean
  } | undefined
  const moveToOverflow = layoutData?.getMoveToOverflow?.() ?? layoutData?.moveToOverflow
  const stayInOverflow = layoutData?.getStayInOverflow?.() ?? layoutData?.stayInOverflow
  const value = (typeof customImportance === 'function' ? customImportance() : undefined)
    ?? node.props?.overflowPriority
    ?? (moveToOverflow === false ? 'NeverOverflow' : undefined)
    ?? (stayInOverflow === true ? 'AlwaysOverflow' : undefined)
    ?? layoutData?.getPriority?.()
    ?? layoutData?.priority
    ?? 'High'
  return ['Disappear', 'Low', 'Medium', 'High', 'NeverOverflow', 'AlwaysOverflow'].includes(String(value))
    ? value as Ui5OverflowToolbarPriority
    : 'High'
}

function groupFor(node: ReturnType<typeof content.value.slice>[number]): string | undefined {
  const layoutData = node.props?.layoutData as { isA?: (name: string) => boolean, getGroup?: () => unknown, group?: unknown } | undefined
  if (!layoutData || (typeof layoutData.isA === 'function' && !layoutData.isA('sap.m.OverflowToolbarLayoutData')))
    return undefined
  const group = typeof layoutData.getGroup === 'function' ? layoutData.getGroup() : layoutData.group
  return group === undefined || group === null || group === 0 || group === '0' || group === '' ? undefined : String(group)
}

function canOverflow(node: ReturnType<typeof content.value.slice>[number], index: number): boolean {
  const explicit = node.props?.canOverflow
  if (typeof explicit === 'boolean')
    return explicit
  const config = configFor(index)
  if (config)
    return config.canOverflow === true
  const name = componentName(node.type)
  return [
    'Ui5Button',
    'Ui5Breadcrumbs',
    'Ui5OverflowToolbarButton',
    'Ui5OverflowToolbarToggleButton',
    'Ui5OverflowToolbarMenuButton',
    'Ui5CheckBox',
    'Ui5ComboBox',
    'Ui5DatePicker',
    'Ui5DateRangeSelection',
    'Ui5DateTimePicker',
    'Ui5GenericTag',
    'Ui5Input',
    'Ui5Label',
    'Ui5MenuButton',
    'Ui5SearchField',
    'Ui5SegmentedButton',
    'Ui5Select',
    'Ui5TimePicker',
    'Ui5ToggleButton',
    'Ui5ToolbarSeparator',
  ].includes(name)
}

function measureLayout() {
  const root = toolbar.value?.getDomRef()
  if (!root)
    return
  const nodes = content.value
  const elementByIndex = new Map<number, HTMLElement>()
  ;[root, popoverScroll.value].forEach(container => container?.querySelectorAll<HTMLElement>('[data-sapm-overflow-index]').forEach((element) => {
    const index = Number(element.dataset.sapmOverflowIndex)
    if (Number.isInteger(index))
      elementByIndex.set(index, element)
  }))
  // ToolbarLayoutData#applyProperties: the min / max width on the control DOM (after rendering).
  elementByIndex.forEach((element, index) => {
    const layoutData = toolbarLayoutData(nodes[index])
    if (layoutData) {
      element.style.minWidth = layoutData.minWidth ?? ''
      element.style.maxWidth = layoutData.maxWidth ?? ''
    }
  })
  const candidates = nodes.map((node, index) => ({ node, index, element: elementByIndex.get(index), priority: priorityFor(node, index), group: groupFor(node) }))
    .filter(item => item.element && isControlVisible(item.index) && canOverflow(item.node, item.index) && item.priority !== 'NeverOverflow')
  const priorityOrder: Record<Ui5OverflowToolbarPriority, number> = { Disappear: 0, Low: 1, Medium: 2, High: 3, NeverOverflow: 4, AlwaysOverflow: -1 }
  const units: Array<{ items: typeof candidates, priority: Ui5OverflowToolbarPriority, index: number }> = []
  const groupedCandidates = new Map<string, typeof candidates>()
  for (const candidate of candidates) {
    if (candidate.group) {
      const group = groupedCandidates.get(candidate.group) ?? []
      group.push(candidate)
      groupedCandidates.set(candidate.group, group)
    }
    else {
      units.push({ items: [candidate], priority: candidate.priority, index: candidate.index })
    }
  }
  for (const items of groupedCandidates.values()) {
    const priority = items.reduce((highest, item) => priorityOrder[item.priority] > priorityOrder[highest] ? item.priority : highest, 'Disappear' as Ui5OverflowToolbarPriority)
    units.push({ items, priority, index: Math.max(...items.map(item => item.index)) })
  }
  // Controls in the overflow are measured with their toolbar size, cached while they were in the toolbar (OverflowToolbar#_cacheControlsInfo).
  const widthOf = (element: HTMLElement | undefined) => {
    if (!element)
      return 0
    const index = Number(element.dataset.sapmOverflowIndex)
    if (overflowIndices.value.includes(index) && widthCache.has(index))
      return widthCache.get(index)!
    // A control that became the first child (sapMBarChildFirstChild, no start margin) because the ones before it moved
    // into the overflow keeps its cached size: SAPUI5 caches the sizes with margins (OverflowToolbar#_cacheControlsInfo),
    // so the first-child margin does not feed back into the layout.
    if (element.classList.contains('sapMBarChildFirstChild') && widthCache.has(index) && overflowIndices.value.some(other => other < index))
      return widthCache.get(index)!
    const style = window.getComputedStyle(element)
    const margins = (Number.parseFloat(style.marginLeft) || 0) + (Number.parseFloat(style.marginRight) || 0)
    // OverflowToolbar#_getOptimalControlWidth: a shrinkable control counts with its min-width (relative to the toolbar).
    const node = nodes[index]
    if (node && toolbarLayoutData(node)?.shrinkable) {
      const minWidth = Number.parseFloat(style.minWidth) || 0
      if (minWidth > 0)
        return Math.round((isRelativeWidth(style.minWidth) && style.minWidth.endsWith('%') ? minWidth * root.clientWidth / 100 : minWidth) + margins)
    }
    const width = Math.round(element.getBoundingClientRect().width + margins)
    if (!overflowIndices.value.includes(index))
      widthCache.set(index, width)
    return width
  }
  // OverflowToolbar#_doLayout: $().width(), the content box without the padding (0.25rem in a standard toolbar,
  // more in a sap.tnt.ToolHeader).
  const rootStyle = window.getComputedStyle(root)
  const padding = (Number.parseFloat(rootStyle.paddingLeft) || 0) + (Number.parseFloat(rootStyle.paddingRight) || 0)
  // Without layout styles (jsdom) the standard 2 x 0.25rem applies.
  const available = Math.max(0, root.clientWidth - (rootStyle.paddingLeft === '' ? 8 : padding))
  const totalWidth = [...elementByIndex.values()]
    .filter(element => !element.classList.contains('sapMTBSpacerFlex') && isControlVisible(Number(element.dataset.sapmOverflowIndex)))
    .reduce((width, element) => width + widthOf(element), 0)
  const alwaysOverflow = units.filter(unit => unit.priority === 'AlwaysOverflow')
  const needed = alwaysOverflow.flatMap(unit => unit.items.map(item => item.index))
  const movable = units.filter(unit => unit.priority !== 'AlwaysOverflow')
    .sort((left, right) => priorityOrder[left.priority] - priorityOrder[right.priority] || right.index - left.index)
  let remaining = totalWidth - alwaysOverflow.reduce((width, unit) => width + unit.items.reduce((unitWidth, item) => unitWidth + widthOf(item.element), 0), 0)
  // OverflowToolbar#_recalculateOverflowButtonSize: the hidden clone's outerWidth(true), margins included.
  const overflowButtonElement = root.querySelector<HTMLElement>(`[id="${baseId.value}-overflowButtonClone"]`) ?? root.querySelector<HTMLElement>('.sapMOTBOverflowButton')
  const overflowButtonStyle = overflowButtonElement ? window.getComputedStyle(overflowButtonElement) : undefined
  const overflowButtonWidth = overflowButtonElement && overflowButtonElement.getBoundingClientRect().width
    ? Math.round(overflowButtonElement.getBoundingClientRect().width + (Number.parseFloat(overflowButtonStyle?.marginLeft ?? '') || 0) + (Number.parseFloat(overflowButtonStyle?.marginRight ?? '') || 0))
    : 40
  const requiresOverflowButton = () => needed.some(appearsInOverflowMenu)
  for (const unit of movable) {
    if (remaining <= available - (requiresOverflowButton() ? overflowButtonWidth : 0))
      break
    needed.push(...unit.items.map(item => item.index))
    remaining -= unit.items.reduce((unitWidth, item) => unitWidth + widthOf(item.element), 0)
  }
  needed.sort((left, right) => left - right)
  const previous = overflowIndices.value
  for (const index of needed) {
    if (previous.includes(index) || priorityFor(nodes[index], index) === 'Disappear')
      continue
    const callback = configFor(index)?.onBeforeEnterOverflow
    if (typeof callback === 'function')
      (callback as (control: Record<string, unknown>) => void)(apiFor(index) ?? {})
  }
  for (const index of previous) {
    if (needed.includes(index) || priorityFor(nodes[index], index) === 'Disappear')
      continue
    const callback = configFor(index)?.onAfterExitOverflow
    if (typeof callback === 'function')
      (callback as (control: Record<string, unknown>) => void)(apiFor(index) ?? {})
  }
  if (needed.length !== overflowIndices.value.length || needed.some((index, position) => index !== overflowIndices.value[position]))
    overflowIndices.value = needed
}

function registerControlApi(index: number, childApi: Record<string, unknown> | null) {
  const previous = controlEventBindings.get(index)
  if (previous) {
    const detachEvent = previous.api.detachEvent
    if (typeof detachEvent === 'function')
      (detachEvent as (eventId: string, handler: () => void) => unknown)('_valueChanged', previous.handler)
    controlEventBindings.delete(index)
  }
  if (childApi) {
    controlApis.set(index, childApi)
    const attachEvent = childApi.attachEvent
    if (typeof attachEvent === 'function') {
      const handler = () => scheduleLayout()
      ;(attachEvent as (eventId: string, handler: () => void) => unknown)('_valueChanged', handler)
      controlEventBindings.set(index, { api: childApi, handler })
    }
  }
  else {
    controlApis.delete(index)
  }
}

function scheduleLayout() {
  if (resizeFrame)
    cancelAnimationFrame(resizeFrame)
  if (asyncMode.value && typeof requestAnimationFrame === 'function') {
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = 0
      measureLayout()
    })
  }
  else {
    void nextTick(measureLayout)
  }
}

function scheduleLayoutFromResizeObserver() {
  if (resizeFrame)
    return
  if (typeof requestAnimationFrame === 'function') {
    resizeFrame = requestAnimationFrame(() => {
      resizeFrame = 0
      measureLayout()
    })
  }
  else {
    void nextTick(measureLayout)
  }
}

// OverflowToolbar#_overflowButtonPressed
function toggleOverflow() {
  const popoverApi = popover.value
  if (!overflowButtonNeeded.value || !popoverApi)
    return
  if (popoverApi.isOpen()) {
    popoverApi.close()
    return
  }
  popoverOpen.value = true
  popoverApi.openBy(overflowButton.value?.getDomRef() as HTMLElement)
}

// OverflowToolbarAssociativePopover#_getAllContent: the popover lists the overflowed controls in toolbar order, reversed
// for the Top placement. Teleport appends in mount order, so the controls are moved in one at a time in that order
// (the same instances, only their DOM position changes) whenever the set changes while the popover is open.
const teleportedIndices = ref<number[]>([])
let teleportRun = 0
async function syncPopoverContentOrder() {
  const run = ++teleportRun
  if (!popoverScroll.value) {
    teleportedIndices.value = []
    return
  }
  const order = [...overflowIndices.value].sort((left, right) => left - right)
  if (popoverPlacement.value === 'Top')
    order.reverse()
  if (order.length === teleportedIndices.value.length && order.every((index, position) => teleportedIndices.value[position] === index))
    return
  teleportedIndices.value = []
  await nextTick()
  for (const index of order) {
    if (run !== teleportRun)
      return
    teleportedIndices.value = [...teleportedIndices.value, index]
    await nextTick()
  }
}
let teleportSync: Promise<void> = Promise.resolve()
watch([overflowIndices, popoverScroll, popoverPlacement], () => {
  teleportSync = syncPopoverContentOrder()
})
async function waitForPopoverContent() {
  let pending: Promise<void>
  do {
    pending = teleportSync
    await pending
  } while (pending !== teleportSync)
}

// OverflowToolbar#_shiftPopupShadow: on phones the shadow is removed on the side facing the toolbar.
const phoneShadowClass = ref('')
async function onPopoverAfterOpen() {
  if (isPhone) {
    const side = popover.value?._getCalculatedPlacement()
    phoneShadowClass.value = side === 'Bottom' ? 'sapMOTAPopoverNoShadowTop' : side === 'Top' ? 'sapMOTAPopoverNoShadowBottom' : ''
  }
  popoverScroll.value = document.getElementById(`${popoverId.value}-scroll`)
  await nextTick()
  await waitForPopoverContent()
  popover.value?._reposition()
  popoverScroll.value?.querySelector<HTMLElement>('button:not([disabled]),input:not([disabled]),[tabindex]:not([tabindex="-1"])')?.focus()
}

function onPopoverBeforeClose() {
  popoverScroll.value = null
}

// OverflowToolbar#_popOverClosedHandler
function onPopoverAfterClose() {
  popoverOpen.value = false
  if (!document.activeElement || document.activeElement === document.body)
    (overflowButton.value?.getDomRef() as HTMLElement | null)?.focus()
}

function closeOverflow(): void {
  popover.value?.close()
}

const inheritedMethods = Object.fromEntries(ui5ToolbarMetadata.getAllPublicMethods().map(method => [method, (...args: unknown[]) => {
  const target = toolbar.value as unknown as Record<string, unknown> | null
  const fn = target?.[method]
  if (typeof fn !== 'function')
    return api
  const result = fn.apply(target, args)
  if (/^(?:set|add|insert|remove|destroy|bind|unbind)/.test(method))
    scheduleLayout()
  return result === target ? api : result
}]))

function getProperty(name: keyof Ui5OverflowToolbarProps): unknown {
  return name === 'asyncMode' ? asyncMode.value : (toolbar.value as unknown as Record<string, (property: string) => unknown> | null)?.getProperty?.(name)
}
function setProperty(name: keyof Ui5OverflowToolbarProps, value: unknown) {
  if (name === 'asyncMode')
    return setAsyncMode(Boolean(value))
  const target = toolbar.value as unknown as Record<string, (property: string, next: unknown) => unknown> | null
  target?.setProperty?.(name, value)
  scheduleLayout()
  return api
}
function setAsyncMode(value: boolean) {
  const nextValue = Boolean(value)
  if (asyncMode.value === nextValue)
    return api
  asyncMode.value = nextValue
  emit('update:asyncMode', asyncMode.value)
  scheduleLayout()
  return api
}

function getAccessibilityInfo() {
  const children = content.value.flatMap((node, index) => {
    if (overflowIndices.value.includes(index) || node.props?.visible === false || !isControlVisible(index))
      return []
    return [node]
  })
  if (overflowButtonNeeded.value && overflowButton.value)
    children.push(overflowButton.value as unknown as VNode)
  return { children }
}

api = {
  ...inheritedMethods,
  ...contentAggregationApi,
  getId: () => toolbar.value?.getId() ?? `ui5-overflow-toolbar-${uid}`,
  getDomRef: () => toolbar.value?.getDomRef() ?? null,
  getMetadata: () => ui5OverflowToolbarMetadata,
  isA: (name: string | string[]) => ui5OverflowToolbarMetadata.isA(name),
  toString: () => `Control sap.m.OverflowToolbar#${api.getId()}`,
  getProperty,
  setProperty,
  getAsyncMode: () => asyncMode.value,
  setAsyncMode,
  // OverflowToolbar#enhanceAccessibilityState (Toolbar's: only the active button gets the toolbar ARIA state).
  enhanceAccessibilityState: () => undefined,
  // sap.m.IBar#getHTMLTag / setHTMLTag (Page/Dialog footers set Footer, which makes the overflow popover open above).
  getHTMLTag: () => toolbar.value?.getHTMLTag() ?? 'Div',
  setHTMLTag: (tag: string) => {
    toolbar.value?.setHTMLTag(tag)
    return api
  },
  closeOverflow,
  _moveControlInSuitableCollection: moveControlInSuitableCollection,
  _removeContentFromControlsCollections: removeContentFromControlsCollections,
  getAccessibilityInfo,
} as unknown as Ui5OverflowToolbarPublicApi // inherited Toolbar methods are generated from metadata

watch(() => [toolbar.value, props.toolbarStyle ?? props.style] as const, ([target, style]) => {
  if (target && target.getStyle() !== (style ?? 'Standard'))
    target.setStyle(style ?? 'Standard')
}, { immediate: true, flush: 'post' })

onMounted(() => {
  const root = toolbar.value?.getDomRef()
  if (root && typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(scheduleLayoutFromResizeObserver)
    resizeObserver.observe(root)
    root.querySelectorAll<HTMLElement>('[data-sapm-overflow-index]').forEach(element => resizeObserver?.observe(element))
  }
  if (typeof window !== 'undefined')
    window.addEventListener('resize', scheduleLayoutFromResizeObserver)
  scheduleLayout()
})
onUpdated(scheduleLayout)
onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  for (const [index, binding] of controlEventBindings) {
    const detachEvent = binding.api.detachEvent
    if (typeof detachEvent === 'function')
      (detachEvent as (eventId: string, handler: () => void) => unknown)('_valueChanged', binding.handler)
    controlApis.delete(index)
  }
  controlEventBindings.clear()
  if (typeof window !== 'undefined')
    window.removeEventListener('resize', scheduleLayoutFromResizeObserver)
  if (resizeFrame)
    cancelAnimationFrame(resizeFrame)
})

defineExpose(api)
</script>

<template>
  <Ui5Toolbar
    ref="toolbar"
    v-bind="{ ...toolbarProps, ...toolbarAttrs }"
    class="sapMOTB"
    @press="emit('press', $event)"
    @validate-field-group="emit('validateFieldGroup', $event)"
    @format-error="emit('formatError', $event)"
    @parse-error="emit('parseError', $event)"
    @validation-error="emit('validationError', $event)"
    @validation-success="emit('validationSuccess', $event)"
    @model-context-change="emit('modelContextChange', $event)"
    @update:visible="emit('update:visible', $event)"
    @update:blocked="emit('update:blocked', $event)"
    @update:busy="emit('update:busy', $event)"
    @update:busy-indicator-delay="emit('update:busyIndicatorDelay', $event)"
    @update:busy-indicator-size="emit('update:busyIndicatorSize', $event)"
    @update:field-group-ids="emit('update:fieldGroupIds', $event)"
    @update:width="emit('update:width', $event)"
    @update:height="emit('update:height', $event)"
    @update:active="emit('update:active', $event)"
    @update:enabled="emit('update:enabled', $event)"
    @update:design="emit('update:design', $event)"
    @update:style="emit('update:style', $event)"
    @update:aria-has-popup="emit('update:ariaHasPopup', $event)"
    @update:tooltip="emit('update:tooltip', $event)"
  >
    <template v-for="entry in barEntries" :key="entry.key">
      <OverflowToolbarItem v-if="entry.node" :key="entry.key" :node="entry.node" :index="entry.index" :hidden="overflowIndices.includes(entry.index)" :first-visible="entry.index === firstVisibleIndex" :register="registerControlApi" :teleport-to="teleportedIndices.includes(entry.index) ? popoverScroll : null" />
      <!-- Explicit keys: the Toolbar tracks its children by vnode key, and v-if branches would all get key 0 / 1. -->
      <template v-else>
        <!-- OverflowToolbar#_getToggleButton("-overflowButton") -->
        <Ui5ToggleButton
          v-if="overflowButtonNeeded"
          :id="`${baseId}-overflowButton`"
          :key="`${baseId}-overflowButton`"
          :ref="setOverflowButton"
          class="sapMOTBOverflowButton"
          :class="props._overflowButtonClass"
          :custom-data="props._overflowButtonCustomData"
          :_badge-text="props._overflowButtonBadgeText"
          icon="sap-icon://overflow"
          type="Transparent"
          aria-has-popup="Menu"
          :pressed="popoverOpen"
          :aria-pressed="null"
          :tooltip="getUi5OverflowToolbarToggleButtonTooltip(localeLanguage)"
          :aria-expanded="popoverOpen"
          :aria-controls="popoverOpen ? popoverId : undefined"
          @press="toggleOverflow"
        />
        <!-- OverflowToolbarRenderer#renderOverflowButtonClone: a hidden copy (sapMTBHiddenElement, no tooltip) when content is visible. -->
        <Ui5ToggleButton
          v-if="content.length"
          :id="`${baseId}-overflowButtonClone`"
          :key="`${baseId}-overflowButtonClone`"
          class="sapMTBHiddenElement"
          icon="sap-icon://overflow"
          tooltip=""
          type="Transparent"
          aria-has-popup="Menu"
        />
      </template>
    </template>
  </Ui5Toolbar>
  <!-- OverflowToolbar#_getPopover: OverflowToolbarAssociativePopover -->
  <Ui5Popover
    v-if="overflowButtonNeeded"
    :id="popoverId"
    ref="popover"
    class="sapMOTAPopover sapMOverflowToolbarMenu-CTX"
    :class="[phoneShadowClass, props._popoverClass]"
    :show-header="false"
    :show-arrow="props._popoverShowArrow && !isPhone"
    :modal="false"
    :horizontal-scrolling="!isPhone"
    :content-width="isPhone ? '100%' : 'auto'"
    :placement="popoverPlacement"
    :_align-end="true"
    :aria-labelled-by="[`${popoverId}-label`]"
    @after-open="onPopoverAfterOpen"
    @before-close="onPopoverBeforeClose"
    @after-close="onPopoverAfterClose"
  />
  <Teleport v-if="overflowButtonNeeded" to="body">
    <span :id="`${popoverId}-label`" class="sapUiInvisibleText" aria-hidden="true">{{ popoverLabel }}</span>
  </Teleport>
</template>

<style>
.sapMOTB > .sapMOTBOverflowButton {
  margin-inline-start: auto;
  flex: 0 0 auto;
}
/* Zero specificity: the theme rules that let a toolbar child shrink (sapMTBShrinkItem, the sap.ui.comp FilterBar basic
   search) win regardless of the stylesheet order. */
:where(.sapMOTB > [data-sapm-overflow-index]:not(.sapMTBSpacerFlex)) {
  flex: 0 0 auto;
}
/* .sapMIBar.sapMTB .sapMBarChild.sapMBarChildFirstChild: only the start margin (end margins such as the sap.ui.comp
   FilterBar header's 0.5rem stay). */
.sapMIBar.sapMTB .sapMBarChild[data-sapm-overflow-first-visible] {
  margin-inline-start: 0 !important;
}
</style>
