<script setup lang="ts">
import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { VNode } from 'vue'
import type { Ui5CustomDataSettings } from './ui5CustomData'
import type { Ui5IBarParentContext } from './ui5IBarContext'
import type { Ui5BindingHandle, Ui5BindingInfo, Ui5BindingInput, Ui5BusyIndicatorSize, Ui5EventDelegate, Ui5FieldGroupControlHandle } from './ui5InputBase'
import type { Ui5AssociationTarget, Ui5EventProviderAttach, Ui5ListBaseEvent, Ui5ListBaseEventHandler, Ui5ListBaseItem, Ui5ListBaseItemControl, Ui5ListBaseProps, Ui5ListBasePublicApi, Ui5ListContextMenu, Ui5ListGrowingDirection, Ui5ListHeaderDesign, Ui5ListHeaderLevel, Ui5ListItem, Ui5ListKeyboardMode, Ui5ListMode, Ui5ListModel, Ui5ListMultiSelectMode, Ui5ListNoData, Ui5ListSeparators, Ui5ListSticky, Ui5ListSwipeDirection, Ui5ListToolbar, Ui5NamedEventAttach } from './ui5ListBase'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { useUi5ModelContext } from '@ui5-vue/core/ui5ModelContext'
import { cloneVNode, Comment, computed, defineComponent, Fragment, getCurrentInstance, h, isVNode, nextTick, onBeforeUnmount, onBeforeUpdate, onMounted, onUpdated, provide, ref, shallowRef, toRaw, useId, useSlots, watch } from 'vue'
import { loadLegacyUi5ODataListAdapter } from './internal/loadLegacyUi5ODataListAdapter'
import { getNativeUi5ODataVersion, initializeNativeUi5V2ListBinding } from './internal/nativeUi5ODataBinding'
import Ui5Button from './Ui5Button.vue'
import Ui5CheckBox from './Ui5CheckBox.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { isUi5CssSize } from './ui5CssSize'
import { Ui5CustomData } from './ui5CustomData'
import { getTooltipAsString, getTooltipText } from './ui5ElementTooltip'
import { Ui5IBarContextProvider } from './ui5IBarContext'
import { sapIconRegistry } from './ui5IconRegistry'
import Ui5IllustratedMessage from './Ui5IllustratedMessage.vue'
import { ui5ListBaseItemActionPressKey, ui5ListBaseListItemContextKey } from './ui5ListBaseActionContext'
import { ui5ListBaseMessages } from './ui5ListBaseMessages'
import { ui5ListBaseMetadata } from './ui5ListBaseMetadata'
import { getListItemBaseMessage } from './ui5ListItemBaseApi'
import Ui5LocalBusyIndicator from './Ui5LocalBusyIndicator.vue'
import { getUi5SapMMessage } from './ui5ObjectStatusLocale'
import Ui5RadioButton from './Ui5RadioButton.vue'
import { ensureUi5StaticInvisibleText } from './ui5Token'
import { getUi5UploadSetMessage } from './ui5UploadSetMessages'

interface Ui5ListBaseInternalProps extends Ui5ListBaseProps {
  ariaRole?: 'list' | 'listbox' | 'tree'
  /** Tree owns its hierarchical positions and path-based selection. */
  treeMode?: boolean
  treeOwnsSelection?: boolean
  getEventSource?: () => Ui5ListBasePublicApi
  /**
   * sap.m.Table renders the ListBase items as a grid: `<table>` with a header row, `<tr>` items and
   * selection/delete columns, while ListBase keeps owning selection, keyboard, growing and events.
   */
  tableMode?: boolean
  /** Number of data columns rendered by the table slots (used for the no-data row span). */
  tableColumnCount?: number
  /** Adds sapMListTblHasPopin to the table body while columns are moved into pop-in rows. */
  tableHasPopin?: boolean
  /** TableRenderer: no visible column shows a header, the header row renders as sapMListTblHeaderNone (hidden). */
  tableHeaderHidden?: boolean
  /** sap.m.Table fixedLayout="Strict" dummy column, placed before or after the navigated column. */
  tableDummyColumn?: 'none' | 'beforeNavigated' | 'afterNavigated'
  /** sap.m.Table alternateRowColors: marks data rows with sapMListTblRowAlternate. */
  tableAlternateRowColors?: boolean
  /** sap.m.Table fixedLayout=false renders `table-layout: auto`. */
  tableLayoutAuto?: boolean
  tableAriaRoleDescription?: string
  tableAriaColCount?: number
  /** aria-rowindex of a table item row (defaults to index + 2, after the header row). */
  tableAriaRowIndex?: (index: number) => number
  tableAriaRowCount?: number
  /** DOM id prefix of table item rows (defaults to `${id}-`). */
  tableRowIdPrefix?: string
  /**
   * Pages the plain `items` like a bound aggregation (GrowingEnablement), for parents whose items prop stands in for the
   * bound aggregation (TableSelectDialog forwards growing to its internal table).
   */
  growingUnbound?: boolean
  growingSource?: { total: number, load: (start: number, length: number) => Promise<unknown> }
  backgroundDesign?: 'Solid' | 'Translucent' | 'Transparent'
  nestedGrouping?: boolean
  skipGroupHeaderFocus?: boolean
  /** Extra aria-describedby id of the items list (ListBase#applyAriaRoleDescription, used by sap.m.upload.UploadSet). */
  listAriaDescribedBy?: string
  /** Replaces the no-data list item (sap.m.upload.UploadSetRenderer#renderNoData renders its own sapMUCNoDataPage item). */
  noDataItem?: () => VNode
  /** sap.m.UploadCollection keeps the after dummy area next to its no-data item (UploadSet removes it). */
  noDataItemKeepsAfterArea?: boolean
  /** ListBaseRenderer#renderListStartAttributes extensions of subclasses (sap.f.GridListRenderer#renderGridAttributes). */
  itemsContainerClass?: string[]
  itemsContainerStyle?: Record<string, string>
  /** ListBaseRenderer#getNoDataAriaRole (sap.f.GridList: listitem). */
  noDataAriaRole?: string
}
defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5ListBaseInternalProps>(), {
  inset: false,
  headerText: null,
  headerLevel: 'Auto',
  headerDesign: 'Standard',
  footerText: null,
  mode: 'None',
  width: '100%',
  includeItemInSelection: false,
  showUnread: false,
  noDataText: null,
  showNoData: true,
  enableBusyIndicator: true,
  modeAnimationOn: true,
  showSeparators: 'All',
  swipeDirection: 'Both',
  contextMenu: null,
  growing: false,
  nestedGrouping: false,
  skipGroupHeaderFocus: false,
  growingThreshold: 20,
  growingTriggerText: null,
  growingScrollToLoad: false,
  growingDirection: 'Downwards',
  rememberSelections: true,
  keyboardMode: 'Navigation',
  sticky: () => [],
  multiSelectMode: 'Default',
  itemActionCount: -1,
  formsMode: false,
  items: () => [],
  selectedKeys: () => [],
  busy: false,
  blocked: false,
  tooltip: null,
  busyIndicatorDelay: 1000,
  busyIndicatorSize: 'Medium',
  visible: true,
  ariaLabelledBy: () => [],
  fieldGroupIds: () => [],
  customData: () => [],
  layoutData: null,
  dependents: () => [],
  dragDropConfig: () => [],
  ariaRole: 'list',
  backgroundDesign: 'Solid',
  tableMode: false,
  tableColumnCount: 1,
  tableHasPopin: false,
  tableHeaderHidden: false,
  tableDummyColumn: 'none',
  tableAlternateRowColors: false,
  tableLayoutAuto: false,
  tableAriaRoleDescription: undefined,
  tableAriaColCount: undefined,
  tableRowIdPrefix: undefined,
  tableAriaRowIndex: undefined,
  tableAriaRowCount: undefined,
})
const emit = defineEmits<{
  'update:items': [value: Ui5ListItem[]]
  'update:selectedKeys': [value: string[]]
  'update:mode': [value: Ui5ListMode]
  'update:inset': [value: boolean]
  'update:width': [value: string]
  'update:headerText': [value: string | null]
  'update:headerLevel': [value: Ui5ListHeaderLevel]
  'update:headerDesign': [value: Ui5ListHeaderDesign]
  'update:keyboardMode': [value: Ui5ListKeyboardMode]
  'update:formsMode': [value: boolean]
  'update:multiSelectMode': [value: Ui5ListMultiSelectMode]
  'update:footerText': [value: string | null]
  'update:swipeDirection': [value: Ui5ListSwipeDirection]
  'update:swipeContent': [value: unknown]
  'update:contextMenu': [value: Ui5ListContextMenu | null]
  'update:rememberSelections': [value: boolean]
  'update:sticky': [value: Ui5ListSticky[]]
  'update:itemActionCount': [value: number]
  'update:noDataText': [value: string | null]
  'update:noData': [value: Ui5ListNoData]
  'update:headerToolbar': [value: Ui5ListToolbar]
  'update:infoToolbar': [value: Ui5ListToolbar]
  'update:growing': [value: boolean]
  'update:growingThreshold': [value: number]
  'update:growingTriggerText': [value: string | null]
  'update:growingScrollToLoad': [value: boolean]
  'update:growingDirection': [value: Ui5ListGrowingDirection]
  'update:showUnread': [value: boolean]
  'update:enableBusyIndicator': [value: boolean]
  'update:includeItemInSelection': [value: boolean]
  'update:modeAnimationOn': [value: boolean]
  'update:busy': [value: boolean]
  'update:busyIndicatorDelay': [value: number]
  'update:busyIndicatorSize': [value: Ui5BusyIndicatorSize]
  'update:visible': [value: boolean]
  'update:blocked': [value: boolean]
  'update:tooltip': [value: Ui5ListBaseProps['tooltip']]
  'update:showNoData': [value: boolean]
  'update:showSeparators': [value: Ui5ListSeparators]
  'update:fieldGroupIds': [value: string[]]
  'update:ariaLabelledBy': [value: string[]]
  'update:fieldHelpDisplay': [value: Ui5AssociationTarget | null]
  'update:customData': [value: Ui5CustomData[]]
  'update:layoutData': [value: unknown | null]
  'update:dependents': [value: unknown[]]
  'update:dragDropConfig': [value: unknown[]]
  'validateFieldGroup': [event: Ui5ListBaseEvent]
  'selectionChange': [event: Ui5ListBaseEvent]
  'toggleOpenState': [event: Ui5ListBaseEvent]
  'select': [event: Ui5ListBaseEvent]
  'delete': [event: Ui5ListBaseEvent]
  'swipe': [event: Ui5ListBaseEvent]
  'growingStarted': [event: Ui5ListBaseEvent]
  'growingFinished': [event: Ui5ListBaseEvent]
  'itemPress': [event: Ui5ListBaseEvent]
  'beforeOpenContextMenu': [event: Ui5ListBaseEvent]
  'itemActionPress': [event: Ui5ListBaseEvent]
  'updateStarted': [event: Ui5ListBaseEvent]
  'updateFinished': [event: Ui5ListBaseEvent]
  'validationSuccess': [event: Ui5ListBaseEvent]
  'validationError': [event: Ui5ListBaseEvent]
  'parseError': [event: Ui5ListBaseEvent]
  'formatError': [event: Ui5ListBaseEvent]
  'modelContextChange': [event: Ui5ListBaseEvent]
}>()
const vueInstance = getCurrentInstance()
const modelContext = useUi5ModelContext()
const id = props.id || `ui5-listbase-${useId()}`
const localeLanguage = useUi5LocaleLanguage()
const listBaseMessages = useUi5Messages(ui5ListBaseMessages)
const unreadText = computed(() => getListItemBaseMessage(localeLanguage.value, 'LIST_ITEM_UNREAD'))
const deleteText = computed(() => getListItemBaseMessage(localeLanguage.value, 'LIST_ITEM_DELETE'))
const slots = useSlots()
const customDataItems = shallowRef<Ui5CustomData[]>([])
const customDataRevision = ref(0)
const customDataUnsubscribes = new Map<Ui5CustomData, () => void>()
const layoutData = shallowRef<unknown | null>(null)
const dependents = shallowRef<unknown[]>([])
const dragDropConfig = shallowRef<unknown[]>([...props.dragDropConfig])
const noData = shallowRef<Ui5ListNoData | undefined>(props.noData)
const messageStrip = shallowRef<VNode | null>(null)
const headerToolbar = shallowRef<Ui5ListToolbar | undefined>(props.headerToolbar)
const infoToolbar = shallowRef<Ui5ListToolbar | undefined>(props.infoToolbar)
const VNodeRenderer = defineComponent({
  name: 'Ui5ListBaseVNodeRenderer',
  props: { node: { type: null, required: true } },
  setup(vnodeProps, { expose }) {
    function getTitleId() {
      const toolbar = (vnodeProps.node as VNode).component?.exposed as { getTitleControl?: () => VNode | undefined } | undefined
      const title = toolbar?.getTitleControl?.()
      const titleApi = title?.component?.exposed as { getId?: () => string } | undefined
      const titleId = title?.props?.id ?? titleApi?.getId?.()
      return titleId == null ? '' : String(titleId)
    }
    expose({ getTitleId })
    return () => h(Fragment, null, [vnodeProps.node])
  },
})
const headerToolbarRenderer = ref<{ getTitleId: () => string } | null>(null)
const root = ref<HTMLElement | null>(null)
const itemsRoot = ref<HTMLUListElement | null>(null)
const afterDummyArea = ref<HTMLElement | null>(null)
const afterDummyTabIndex = ref(0)
const inset = ref(props.inset)
const width = ref(props.width)
const headerText = ref<string | null>(props.headerText)
const headerLevel = ref<Ui5ListHeaderLevel>(props.headerLevel)
const headerDesign = ref<Ui5ListHeaderDesign>(props.headerDesign)
const footerText = ref<string | null>(props.footerText)
const visible = ref(props.visible)
const growingTrigger = ref<HTMLDivElement | null>(null)
const growingEndTrigger = ref<HTMLSpanElement | null>(null)
const growingTriggerHidden = ref(false)
const growingTriggerActive = ref(false)
const growingStartTrigger = ref<HTMLElement | null>(null)
const items = ref([...props.items])
const boundContextsByItem = new WeakMap<object, Ui5ModelBindingContext>()
const swipeDirection = ref(props.swipeDirection)
const swipeContent = ref(props.swipeContent)
const noDataText = ref(props.noDataText)
const growingTriggerText = ref(props.growingTriggerText)
const showUnread = ref(props.showUnread)
const enableBusyIndicator = ref(props.enableBusyIndicator)
const busy = ref(props.busy)
const blocked = ref(props.blocked)
/** SAPUI5 writes aria-busy / aria-disabled once the busy or blocked state is set, not on a list that never was. */
const busyStateTouched = ref(props.busy || props.blocked)
watch([busy, blocked], () => busyStateTouched.value = true)
const tooltip = shallowRef<Ui5ListBaseProps['tooltip']>(props.tooltip ?? null)
const styleClasses = ref<string[]>([])
const busyIndicatorDelay = ref(props.busyIndicatorDelay)
const busyIndicatorSize = ref<Ui5BusyIndicatorSize>(props.busyIndicatorSize)
const busyIndicatorVisible = ref(false)
let busyIndicatorTimer: ReturnType<typeof setTimeout> | undefined
let busySectionName: string | undefined
let busySectionObserver: IntersectionObserver | undefined
let busyAnimationElement: HTMLElement | null = null
const includeItemInSelection = ref(props.includeItemInSelection)
const modeAnimationOn = ref(props.modeAnimationOn)
const showNoData = ref(props.showNoData)
const showSeparators = ref(props.showSeparators)
const contextMenu = shallowRef(props.contextMenu ?? null)
const swipedItem = shallowRef<Ui5ListBaseItem | null>(null)
const swipeClosing = ref(false)
const swipeInteractive = ref(false)
const swipeOutCallbacks: Array<(item: Ui5ListBaseItem | null, content: unknown) => void> = []
const swipeContentRoot = ref<HTMLElement | null>(null)
let rangeSelection: { index: number, selected: boolean, direction?: number } | null = null
let swipeStart: { id: number, x: number, y: number, item: Ui5ListBaseItem } | null = null
let swipePointerId: number | undefined
let growingObserver: IntersectionObserver | null = null
let growingFromScroll = false
const upwardScrollInitialized = new WeakSet<Element>()
const currentMode = ref(props.mode)
const keyboardMode = ref<Ui5ListKeyboardMode>(props.keyboardMode)
const formsMode = ref(props.formsMode)
const multiSelectMode = ref<Ui5ListMultiSelectMode>(props.multiSelectMode)
const growing = ref(props.growing)
const growingThreshold = ref(props.growingThreshold)
const growingScrollToLoad = ref(props.growingScrollToLoad)
const growingDirection = ref<Ui5ListGrowingDirection>(props.growingDirection)
const itemActionCount = ref(props.itemActionCount)
const useActionsForNavigation = ref(false)
const sticky = ref([...(props.sticky ?? [])])
// ListBaseRenderer: the header toolbar gets the Transparent auto design and sapMListHdr / sapMListHdrTBar / sapMTBHeader-CTX.
const headerToolbarContext: Ui5IBarParentContext = { autoDesign: 'Transparent', styleClasses: ['sapMListHdr', 'sapMListHdrTBar', 'sapMTBHeader-CTX'] }
// ListBaseRenderer: the info toolbar gets the Info auto design and sapMListInfoTBar inside sapMListInfoTBarContainer.
const infoToolbarContext: Ui5IBarParentContext = { autoDesign: 'Info', styleClasses: ['sapMListInfoTBar'] }
const hasHeaderToolbar = computed(() => headerToolbar.value === undefined ? Boolean(slots.headerToolbar) : Boolean(headerToolbar.value))
const hasInfoToolbar = computed(() => infoToolbar.value === undefined ? Boolean(slots.infoToolbar) : Boolean(infoToolbar.value))
const headerToolbarVisible = computed(() => headerToolbar.value === undefined ? Boolean(slots.headerToolbar) : Boolean(headerToolbar.value && headerToolbar.value.props?.visible !== false))
const infoToolbarVisible = computed(() => infoToolbar.value === undefined ? Boolean(slots.infoToolbar) : Boolean(infoToolbar.value && infoToolbar.value.props?.visible !== false))
const selectedKeys = ref([...new Set([...props.selectedKeys, ...props.items.filter(item => item.selected).map(item => item.id)])])
const activeItemId = ref<string | null>(null)
/** The item whose pop-in the pointer is over (sap.m.ColumnListItem sapMPopinHovered: row and pop-in hover as one). */
const popinHoveredItemId = ref<string | null>(null)
let activeItemTimer: ReturnType<typeof setTimeout> | undefined
const selectedContextPaths = ref([...new Set(props.items.filter(item => selectedKeys.value.includes(item.id)).map(item => item.contextPath).filter((path): path is string => Boolean(path)))])
const rememberSelections = ref(props.rememberSelections)
const fieldGroupIds = ref([...(props.fieldGroupIds ?? [])])
const ariaLabelledByIds = ref([...(props.ariaLabelledBy ?? [])])
const fieldHelpDisplay = shallowRef<Ui5AssociationTarget | null>(props.fieldHelpDisplay ?? null)
const textSelectionAllowed = ref(true)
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
const focusedIndex = ref(0)
const visibleCount = ref(Math.max(1, growingThreshold.value))
const itemsBound = ref(false)
const visibleItems = computed(() => items.value.filter(item => item.visible !== false))
const stickyStyleValue = computed(() => {
  let value = 0
  if (sticky.value.includes('HeaderToolbar') && (Boolean(headerText.value || slots.header) || headerToolbarVisible.value))
    value += 1
  if (sticky.value.includes('InfoToolbar') && infoToolbarVisible.value)
    value += 2
  if (props.tableMode && sticky.value.includes('ColumnHeaders'))
    value += 4
  return value
})
const slottedItems = shallowRef(new Map<string, Ui5ListBaseItemControl>())
const removedSlottedItemIds = shallowRef(new Set<string>())
let suppressSlottedSelectionUpdate = false
const selectedItems = computed<Ui5ListBaseItem[]>(() => getItems().filter(item => selectedKeys.value.includes(getListItemKey(item))))
const growsItems = computed(() => growing.value && (itemsBound.value || Boolean(props.growingUnbound)))
const renderedItems = computed(() => growsItems.value && !props.growingSource ? visibleItems.value.slice(0, visibleCount.value) : visibleItems.value)
/** ListBaseRenderer#renderListStartAttributes: sapMListHighlight / sapMListNavigated while an item has a highlight / is navigated. */
const itemsNeedHighlight = computed(() => [...slottedItems.value.values()].some((item) => {
  const highlight = (item as { getHighlight?: () => string }).getHighlight?.()
  return Boolean(highlight) && highlight !== 'None'
}))
const itemsNeedNavigated = computed(() => [...slottedItems.value.values()].some(item => (item as { getNavigated?: () => boolean }).getNavigated?.() === true))
const selectableItemIds = computed(() => [
  ...items.value.map(item => item.id),
  ...[...slottedItems.value.values()].filter(item => item.isSelectable()).map(item => item.getId()),
])
const allSelectableSelected = computed(() => selectableItemIds.value.length > 0 && selectableItemIds.value.every(itemId => selectedKeys.value.includes(itemId)))
const ariaLabelledBy = computed(() => {
  const labels = [...ariaLabelledByIds.value]
  if (hasHeaderToolbar.value) {
    const titleId = headerToolbarRenderer.value?.getTitleId()
    if (titleId && !labels.includes(titleId))
      labels.unshift(titleId)
  }
  else if (headerText.value && !labels.includes(`${id}-header`)) {
    labels.unshift(`${id}-header`)
  }
  return labels.filter(Boolean).join(' ') || undefined
})
let api!: Ui5ListBasePublicApi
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
    if (api)
      item.setParent(api)
    customDataUnsubscribes.set(item, item.onChange(() => customDataRevision.value++))
  }
  customDataRevision.value++
}
function setManagedChildParent(value: unknown, parent: Ui5ListBasePublicApi | null, aggregation: 'contextMenu' | 'layoutData' | 'dependents') {
  if (!value || typeof value !== 'object')
    return
  const child = toRaw(value) as { getParent?: () => unknown, setParent?: (parent: unknown, aggregationName?: string, suppressInvalidate?: boolean) => unknown }
  const currentParent = child.getParent?.()
  if (!parent && currentParent !== api)
    return
  child.setParent?.(parent, parent ? aggregation : undefined, true)
}
function setLayoutDataValue(value: unknown | null) {
  if (value !== null && typeof value !== 'object')
    throw new TypeError(`LayoutData for ListBase#${id} must be an object or null`)
  const next = value && typeof value === 'object' ? toRaw(value) : value
  if (next === layoutData.value)
    return
  setManagedChildParent(layoutData.value, null, 'layoutData')
  layoutData.value = next
  if (api)
    setManagedChildParent(next, api, 'layoutData')
}
function setContextMenuValue(value: Ui5ListContextMenu | null) {
  const next = value && typeof value === 'object' ? toRaw(value) : value
  if (sameAggregationItem(next, contextMenu.value))
    return false
  setManagedChildParent(contextMenu.value, null, 'contextMenu')
  contextMenu.value = next
  if (api)
    setManagedChildParent(next, api, 'contextMenu')
  return true
}
function setDependentsValue(values: unknown[]) {
  const next = values.map((value) => {
    if (!value || typeof value !== 'object')
      throw new TypeError(`Dependent for ListBase#${id} must be an object`)
    return toRaw(value)
  })
  for (const child of dependents.value)
    setManagedChildParent(child, null, 'dependents')
  dependents.value = [...new Set(next)]
  if (api) {
    for (const child of dependents.value)
      setManagedChildParent(child, api, 'dependents')
  }
}
const eventListeners = new Map<string, Array<{ handler: (event: Ui5ListBaseEvent, data?: unknown) => unknown, originalHandler?: (event: Ui5ListBaseEvent, data?: unknown) => unknown, once?: boolean, data?: unknown, listener: unknown }>>()
interface ListObjectBindingInfo extends Ui5BindingInfo { path: string, model?: string }
interface ActiveListObjectBinding {
  info: ListObjectBindingInfo
  modelName: string
  parentContext?: Ui5ModelBindingContext
  resolvedPath?: string
  context?: Ui5ModelBindingContext
  staticContext?: Ui5ModelBindingContext
  nativeBinding?: Ui5BindingHandle
  adapter?: Ui5BindingHandle
  stopModelWatch?: () => void
  onChange: () => void
}
const objectBindings = new Map<string, ActiveListObjectBinding>()
interface ActiveListPropertyBinding {
  propertyName: string
  info: Ui5BindingInfo & { model?: string }
  modelName: string
  resolvedPath?: string
  nativeBinding?: Ui5BindingHandle
  stopModelWatch?: () => void
  stopModelValueWatch?: () => void
  stopPropertyWatch?: () => void
  applying: boolean
  onChange: () => void
}
const propertyBindings = new Map<string, ActiveListPropertyBinding>()
interface ListAggregationBinding extends Ui5BindingHandle {
  isGrouped?: () => boolean
  attachSelectionChanged?: (handler: (event: { getParameter: (name: string) => unknown }) => void, listener?: unknown) => unknown
  detachSelectionChanged?: (handler: (event: { getParameter: (name: string) => unknown }) => void, listener?: unknown) => unknown
  attachEvent?: (eventName: string, handler: (event: { getParameter: (name: string) => unknown }) => void, listener?: unknown) => unknown
  detachEvent?: (eventName: string, handler: (event: { getParameter: (name: string) => unknown }) => void, listener?: unknown) => unknown
  attachChange?: (handler: () => void) => unknown
  detachChange?: (handler: () => void) => unknown
  getHeaderContext?: () => Ui5ModelBindingContext | undefined
  getAllCurrentContexts?: () => Ui5ModelBindingContext[]
  getContexts?: (startIndex?: number, length?: number) => Ui5ModelBindingContext[]
  getCurrentContexts?: () => Ui5ModelBindingContext[]
  requestContexts?: (startIndex?: number, length?: number) => Promise<Ui5ModelBindingContext[]>
  applyQuery?: (sorters: Array<{ path: string, descending?: boolean }>, filters?: unknown) => Promise<unknown>
  getLength?: () => number
  getPath?: () => string
}
interface ListAggregationBindingInfo extends Ui5BindingInfo { path: string, model?: string }
interface ActiveListAggregationBinding {
  info: ListAggregationBindingInfo
  modelName: string
  nativeBinding?: ListAggregationBinding
  selectionChangedHandler?: (event: { getParameter: (name: string) => unknown }) => void
  controls: unknown[]
  stopNativeV2Refresh?: () => void
  stopModelWatch?: () => void
  requestVersion: number
  updating: boolean
  onChange: () => void
}
const aggregationBindings = new Map<string, ActiveListAggregationBinding>()
/** GrowingEnablement counts: loaded items vs. the binding length (the plain visible items with growingUnbound). */
const growingCounts = computed(() => {
  if (!itemsBound.value)
    return { actual: renderedItems.value.length, total: props.growingSource?.total ?? visibleItems.value.length }
  const total = aggregationBindings.get('items')?.nativeBinding?.getLength?.() ?? items.value.length
  return { actual: items.value.length, total }
})
const hasMoreGrowingItems = computed(() => growsItems.value && growingCounts.value.actual < growingCounts.value.total)
// GrowingEnablement#_getTrigger texts: trigger title, "[ actual / total ]" info and the invisible load-more message.
const growingTriggerTitle = computed(() => growingTriggerText.value || getUi5SapMMessage(localeLanguage.value, 'LOAD_MORE_DATA'))
const growingTriggerInfo = computed(() => `[ ${growingCounts.value.actual} / ${growingCounts.value.total} ]`)
const growingTriggerMessage = computed(() => getUi5SapMMessage(localeLanguage.value, props.tableMode ? 'LOAD_MORE_ROWS_ACC_WITH_COUNT' : 'LOAD_MORE_DATA_ACC_WITH_COUNT')
  .replace('{0}', String(growingCounts.value.actual))
  .replace('{1}', String(growingCounts.value.total)))
// GrowingEnablement trigger keyboard: Enter requests a page, Space on keyup unless Shift/Escape cancelled it.
let growingSpaceCancelled = false
function onGrowingTriggerKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter') {
    event.preventDefault()
    void grow()
    return
  }
  if (event.key === ' ') {
    event.preventDefault()
    growingTriggerActive.value = true
    growingSpaceCancelled = false
    return
  }
  if (growingTriggerActive.value && (event.shiftKey || event.key === 'Escape'))
    growingSpaceCancelled = true
}
function onGrowingTriggerKeyup(event: KeyboardEvent) {
  if (event.key !== ' ' || !growingTriggerActive.value)
    return
  growingTriggerActive.value = false
  if (!growingSpaceCancelled)
    void grow()
  growingSpaceCancelled = false
}
interface ListEventDelegateRegistration {
  delegate: Ui5EventDelegate
  listener: unknown
  listeners: Array<{ element: HTMLElement, type: string, handler: EventListener }>
}
interface ListBrowserEventRegistration {
  eventType: string
  handler: (event: Event) => unknown
  listener: unknown
  listeners: Array<{ element: HTMLElement, type: string, handler: EventListener }>
}
const eventDelegateRegistrations: ListEventDelegateRegistration[] = []
const browserEventRegistrations: ListBrowserEventRegistration[] = []
const destroyed = ref(false)
let listBaseResourcesDisposed = false
watch(() => props.mode, value => currentMode.value = value)
watch(() => props.keyboardMode, value => keyboardMode.value = value)
watch(() => props.formsMode, value => formsMode.value = value)
watch(() => props.multiSelectMode, value => multiSelectMode.value = value)
watch(() => props.inset, value => inset.value = value)
watch(() => props.width, value => width.value = value)
watch(() => props.headerText, value => headerText.value = value)
watch(() => props.headerLevel, value => headerLevel.value = value)
watch(() => props.headerDesign, value => headerDesign.value = value)
watch(() => props.footerText, value => footerText.value = value)
watch(() => props.visible, value => visible.value = value)
watch(() => props.growing, (value) => {
  if (value && !growing.value)
    visibleCount.value = items.value.length
  growing.value = value
})
watch(() => props.growingThreshold, (value) => {
  growingThreshold.value = value
})
watch(() => props.growingScrollToLoad, value => growingScrollToLoad.value = value)
watch(() => props.growingDirection, value => growingDirection.value = value)
watch(() => props.growingTriggerText, value => growingTriggerText.value = value)
watch(() => props.showUnread, value => showUnread.value = value)
watch(() => props.enableBusyIndicator, value => enableBusyIndicator.value = value)
watch(() => props.busyIndicatorDelay, value => busyIndicatorDelay.value = value)
watch(() => props.busyIndicatorSize, value => busyIndicatorSize.value = value)
watch(() => props.busy, (value) => {
  busy.value = value
  updateBusyIndicator(value)
}, { immediate: true })
watch(() => props.blocked, value => blocked.value = value)
watch(() => props.tooltip, value => tooltip.value = value ?? null)
watch(() => props.includeItemInSelection, value => includeItemInSelection.value = value)
watch(() => props.modeAnimationOn, value => modeAnimationOn.value = value)
watch(() => props.showNoData, value => showNoData.value = value)
watch(() => props.showSeparators, value => showSeparators.value = value)
watch(() => props.itemActionCount, value => itemActionCount.value = value)
watch(() => props.sticky, value => sticky.value = [...(value ?? [])])
watch(() => props.swipeDirection, value => swipeDirection.value = value)
watch(() => props.swipeContent, value => swipeContent.value = value)
watch(() => props.noDataText, value => noDataText.value = value)
watch(() => props.noData, value => noData.value = value)
watch(() => props.headerToolbar, value => headerToolbar.value = value)
watch(() => props.infoToolbar, value => infoToolbar.value = value)
watch(() => props.contextMenu, value => setContextMenuValue(value ?? null))
watch(() => props.items, (value) => {
  if (aggregationBindings.has('items'))
    return
  const oldLength = items.value.length
  items.value = [...value]
  // growingUnbound: new items act like a rebinding, so paging restarts at growingThreshold (GrowingEnablement#reset)
  if (props.growingUnbound)
    visibleCount.value = Math.max(1, growingThreshold.value)
  if (rememberSelections.value) {
    const currentKeys = selectedKeys.value.filter(key => value.some(item => item.id === key))
    selectedKeys.value = currentKeys
  }
  else {
    selectedKeys.value = [...new Set([...props.selectedKeys, ...value.filter(item => item.selected).map(item => item.id)])]
    updateSelectedContextPaths()
  }
  if (value.length !== oldLength)
    fire('updateFinished', { reason: 'Change', actual: value.length, total: value.length })
})
watch(() => props.selectedKeys, (value) => {
  selectedKeys.value = [...value]
  updateSelectedContextPaths()
})
watch(() => props.rememberSelections, syncRememberSelections)
watch(() => props.fieldGroupIds, value => fieldGroupIds.value = [...(value ?? [])], { flush: 'sync' })
watch(() => props.ariaLabelledBy, value => ariaLabelledByIds.value = [...(value ?? [])], { deep: true, flush: 'sync' })
watch(() => props.fieldHelpDisplay, value => fieldHelpDisplay.value = value ?? null, { flush: 'sync' })
watch(() => props.customData, value => syncCustomData(value ?? []), { immediate: true })
watch(() => props.layoutData, value => setLayoutDataValue(value ?? null), { immediate: true })
watch(() => props.dependents, value => setDependentsValue(value ?? []), { immediate: true })
watch(() => props.dragDropConfig, value => dragDropConfig.value = [...(value ?? [])], { immediate: true })
/**
 * ListBase#getDragDropConfig: a DragInfo / DragDropInfo entry (a plain object or element with `sourceAggregation: 'items'` that
 * is not disabled) makes the items draggable (`draggable="true"` on the row, like the SAPUI5 renderer). The native
 * dragstart / dragend / drop events bubble to the list, so a plugin listens to them on the list element.
 */
const draggableItems = computed(() => dragDropConfig.value.some((entry) => {
  const config = entry as { sourceAggregation?: string, enabled?: boolean, getSourceAggregation?: () => string, getEnabled?: () => boolean } | null
  const aggregation = config?.sourceAggregation ?? config?.getSourceAggregation?.()
  const enabled = config?.enabled ?? config?.getEnabled?.() ?? true
  return aggregation === 'items' && enabled
}))
watch(
  [growingTrigger, growingEndTrigger, growingStartTrigger, () => growing.value, () => growingScrollToLoad.value, () => growingDirection.value, () => visibleCount.value, () => visibleItems.value.length],
  () => { void nextTick(observeGrowingTrigger) },
  { flush: 'post' },
)
function cleanupListBaseResources() {
  if (listBaseResourcesDisposed)
    return
  listBaseResourcesDisposed = true
  if (activeItemTimer)
    clearTimeout(activeItemTimer)
  growingObserver?.disconnect()
  for (const registration of browserEventRegistrations)
    detachListBrowserEvent(registration)
  browserEventRegistrations.length = 0
  for (const registration of eventDelegateRegistrations)
    detachListEventDelegate(registration)
  eventDelegateRegistrations.length = 0
  for (const binding of aggregationBindings.values())
    disposeListAggregationBinding(binding)
  aggregationBindings.clear()
  for (const binding of objectBindings.values())
    disposeObjectBinding(binding, false)
  objectBindings.clear()
  for (const binding of propertyBindings.values())
    disposePropertyBinding(binding)
  propertyBindings.clear()
  for (const item of slottedItems.value.values()) {
    if (item.getParent?.() === (props.getEventSource?.() ?? api))
      item.setParent?.(null)
  }
  for (const [item, unsubscribe] of customDataUnsubscribes) {
    unsubscribe()
    item.setParent(null)
  }
  customDataUnsubscribes.clear()
  clearBusySectionAlignment()
  setManagedChildParent(layoutData.value, null, 'layoutData')
  setManagedChildParent(contextMenu.value, null, 'contextMenu')
  for (const dependent of dependents.value)
    setManagedChildParent(dependent, null, 'dependents')
  if (busyIndicatorTimer)
    clearTimeout(busyIndicatorTimer)
  eventListeners.clear()
  for (const [modelName] of modelContext.getOwnModels())
    modelContext.setModel(undefined, modelName)
}
onBeforeUnmount(() => {
  destroyed.value = true
  cleanupListBaseResources()
})
onMounted(() => {
  for (const registration of browserEventRegistrations)
    attachListBrowserEvent(registration)
  for (const registration of eventDelegateRegistrations)
    attachListEventDelegate(registration)
  notifyListEventDelegates('onAfterRendering')
})
onBeforeUpdate(() => {
  notifyListEventDelegates('onBeforeRendering')
  for (const registration of browserEventRegistrations)
    detachListBrowserEvent(registration)
  for (const registration of eventDelegateRegistrations)
    detachListEventDelegate(registration)
})
onUpdated(() => {
  syncSlottedItemOrder()
  for (const registration of browserEventRegistrations)
    attachListBrowserEvent(registration)
  for (const registration of eventDelegateRegistrations)
    attachListEventDelegate(registration)
  notifyListEventDelegates('onAfterRendering')
})
function makeEvent(type: Ui5ListBaseEvent['type'], parameters: Record<string, unknown>): Ui5ListBaseEvent {
  const frozen = Object.freeze(parameters)
  let defaultPrevented = false
  const source = props.getEventSource?.() ?? api
  return { type, target: source, parameters: frozen, getId: () => type, getSource: () => source, getParameter: name => frozen[name], getParameters: () => frozen, preventDefault: () => defaultPrevented = true, isDefaultPrevented: () => defaultPrevented }
}
function fire(type: Ui5ListBaseEvent['type'], parameters: Record<string, unknown>) {
  const event = makeEvent(type, parameters)
  const registrations = eventListeners.get(type) ?? []
  for (const registration of [...registrations]) {
    if (registration.once) {
      const index = registrations.indexOf(registration)
      if (index >= 0)
        registrations.splice(index, 1)
    }
    registration.handler.call(registration.listener, event, registration.data)
  }
  emit(type as 'selectionChange', event as never)
  return event
}
function attachEvent(type: string, ...args: unknown[]) {
  const [dataOrHandler, handlerOrListener, listener] = args
  const handler = (typeof dataOrHandler === 'function' ? dataOrHandler : handlerOrListener) as (event: Ui5ListBaseEvent, data?: unknown) => unknown
  const data = typeof dataOrHandler === 'function' ? undefined : dataOrHandler
  const actualListener = (typeof dataOrHandler === 'function' ? handlerOrListener : listener) ?? props.getEventSource?.() ?? api
  const registrations = eventListeners.get(type) ?? []
  registrations.push({ handler, data, listener: actualListener })
  eventListeners.set(type, registrations)
  return api
}
function attachEventOnce(type: string, ...args: unknown[]) {
  const [dataOrHandler, handlerOrListener, listener] = args
  const originalHandler = (typeof dataOrHandler === 'function' ? dataOrHandler : handlerOrListener) as (event: Ui5ListBaseEvent, data?: unknown) => unknown
  const data = typeof dataOrHandler === 'function' ? undefined : dataOrHandler
  const actualListener = (typeof dataOrHandler === 'function' ? handlerOrListener : listener) ?? props.getEventSource?.() ?? api
  const registrations = eventListeners.get(type) ?? []
  registrations.push({ handler: originalHandler, originalHandler, once: true, data, listener: actualListener })
  eventListeners.set(type, registrations)
  return api
}
function createEventAttach(once = false): Ui5EventProviderAttach {
  return ((eventId: string, ...args: unknown[]) => once ? attachEventOnce(eventId, ...args) : attachEvent(eventId, ...args)) as Ui5EventProviderAttach
}
function createNamedEventAttach(eventId: string, once = false): Ui5NamedEventAttach {
  return ((...args: unknown[]) => once ? attachEventOnce(eventId, ...args) : attachEvent(eventId, ...args)) as Ui5NamedEventAttach
}
function detachListEventDelegate(registration: ListEventDelegateRegistration) {
  for (const { element, type, handler } of registration.listeners)
    element.removeEventListener(type, handler)
  registration.listeners.length = 0
}
function detachListBrowserEvent(registration: ListBrowserEventRegistration) {
  for (const { element, type, handler } of registration.listeners)
    element.removeEventListener(type, handler)
  registration.listeners.length = 0
}
function attachListBrowserEvent(registration: ListBrowserEventRegistration) {
  const element = root.value
  if (!element)
    return
  for (const type of registration.eventType.trim().split(/\s+/).filter(Boolean)) {
    const handler: EventListener = event => registration.handler.call(registration.listener, event)
    element.addEventListener(type, handler)
    registration.listeners.push({ element, type, handler })
  }
}
function attachBrowserEvent(eventType: string, handler: (event: Event) => unknown, listener?: unknown) {
  if (!eventType || typeof eventType !== 'string' || typeof handler !== 'function')
    return api
  const registration: ListBrowserEventRegistration = {
    eventType,
    handler,
    listener: listener || api,
    listeners: [],
  }
  browserEventRegistrations.push(registration)
  attachListBrowserEvent(registration)
  return api
}
function detachBrowserEvent(eventType: string, handler: (event: Event) => unknown, listener?: unknown) {
  const context = listener || api
  for (let index = browserEventRegistrations.length - 1; index >= 0; index--) {
    const registration = browserEventRegistrations[index]!
    if (registration.eventType !== eventType || registration.handler !== handler || registration.listener !== context)
      continue
    detachListBrowserEvent(registration)
    browserEventRegistrations.splice(index, 1)
  }
  return api
}
function attachListEventDelegate(registration: ListEventDelegateRegistration) {
  const element = root.value
  if (!element)
    return
  for (const [eventName, callback] of Object.entries(registration.delegate)) {
    if (!/^on[a-z]/.test(eventName) || typeof callback !== 'function')
      continue
    const type = eventName.slice(2).toLowerCase()
    const handler: EventListener = event => (callback as (this: unknown, event: Event) => unknown).call(registration.listener, event)
    element.addEventListener(type, handler)
    registration.listeners.push({ element, type, handler })
  }
}
function notifyListEventDelegates(methodName: 'onBeforeRendering' | 'onAfterRendering') {
  for (const registration of [...eventDelegateRegistrations]) {
    const callback = registration.delegate[methodName]
    if (typeof callback === 'function')
      (callback as (this: unknown) => unknown).call(registration.listener)
  }
}
function addEventDelegate(delegate: Ui5EventDelegate, listener?: unknown) {
  if (!delegate || typeof delegate !== 'object')
    throw new TypeError('An event delegate object is required.')
  const registration: ListEventDelegateRegistration = { delegate, listener: listener ?? delegate, listeners: [] }
  eventDelegateRegistrations.push(registration)
  attachListEventDelegate(registration)
  return api
}
function removeEventDelegate(delegate: Ui5EventDelegate) {
  for (let index = eventDelegateRegistrations.length - 1; index >= 0; index--) {
    const registration = eventDelegateRegistrations[index]!
    if (registration.delegate !== delegate)
      continue
    detachListEventDelegate(registration)
    eventDelegateRegistrations.splice(index, 1)
  }
  return api
}
function detachEvent(type: string, handler: (event: Ui5ListBaseEvent, data?: unknown) => unknown, listener?: unknown) {
  const registrations = eventListeners.get(type) ?? []
  const index = registrations.findIndex(entry => (entry.handler === handler || entry.originalHandler === handler) && entry.listener === (listener ?? props.getEventSource?.() ?? api))
  if (index >= 0)
    registrations.splice(index, 1)
  return api
}
function fireEvent(type: Ui5ListBaseEvent['type'], parameters: Record<string, unknown>) {
  fire(type, parameters)
  return api
}
function normalizeObjectBindingInfo(bindingInfo: Ui5BindingInput): ListObjectBindingInfo {
  const info = typeof bindingInfo === 'string' ? { path: bindingInfo } : { ...bindingInfo, path: bindingInfo.path ?? '' }
  const separator = info.path.indexOf('>')
  if (separator >= 0) {
    if (info.model === undefined)
      info.model = info.path.slice(0, separator)
    info.path = info.path.slice(separator + 1)
  }
  if (!info.path)
    throw new TypeError('An object binding requires a path.')
  return info
}
function normalizedModelName(modelName?: string) {
  return !modelName || modelName === 'default' ? '' : modelName
}
function resolveObjectBindingPath(info: ListObjectBindingInfo, parentContext?: Ui5ModelBindingContext) {
  if (info.path.startsWith('/'))
    return info.path
  const parentPath = parentContext?.getPath()
  return parentPath ? `${parentPath.replace(/\/$/, '')}/${info.path}` : undefined
}
function updateObjectBindingContext(active: ActiveListObjectBinding, context: Ui5ModelBindingContext | undefined) {
  const previous = modelContext.getBindingContext(active.modelName)
  if (context)
    modelContext.setBindingContext(context, active.modelName)
  else if (previous === active.context || previous === active.nativeBinding?.getBoundContext?.())
    modelContext.setBindingContext(undefined, active.modelName)
  active.context = context
  if (previous !== modelContext.getBindingContext(active.modelName))
    fire('modelContextChange', {})
}
function disposeObjectBinding(active: ActiveListObjectBinding, clearContext = true) {
  active.stopModelWatch?.()
  active.stopModelWatch = undefined
  active.nativeBinding?.detachChange?.(active.onChange)
  active.nativeBinding?.destroy?.()
  active.nativeBinding = undefined
  const key = active.modelName
  if (clearContext && active.context && modelContext.getBindingContext(key) === active.context) {
    active.context = undefined
    const previous = modelContext.getBindingContext(key)
    modelContext.setBindingContext(active.parentContext, key)
    if (previous !== modelContext.getBindingContext(key))
      fire('modelContextChange', {})
  }
}
function bindObjectToModel(active: ActiveListObjectBinding, model: Ui5ModelInstance | undefined) {
  active.nativeBinding?.detachChange?.(active.onChange)
  active.nativeBinding?.destroy?.()
  active.nativeBinding = undefined
  active.staticContext = undefined
  active.resolvedPath = resolveObjectBindingPath(active.info, active.parentContext)
  if (!model) {
    updateObjectBindingContext(active, undefined)
    return
  }
  const bindingModel = model as {
    bindContext?: (path: string, parameters?: Record<string, unknown>, parentContext?: unknown) => Ui5BindingHandle
    bindObject?: (path: string, parameters?: Record<string, unknown>, parentContext?: unknown) => Ui5BindingHandle
    getContext?: (path: string) => Ui5ModelBindingContext
  }
  const nativeParentContext = active.parentContext
    && ((active.parentContext as Ui5ModelBindingContext & { getBoundContext?: () => unknown }).getBoundContext?.() ?? active.parentContext)
  if (bindingModel.bindContext || bindingModel.bindObject) {
    active.nativeBinding = bindingModel.bindContext?.(active.info.path, active.info.parameters, nativeParentContext)
      ?? bindingModel.bindObject?.(active.info.path, active.info.parameters, nativeParentContext)
    active.nativeBinding?.attachChange?.(active.onChange)
  }
  else if (active.resolvedPath && bindingModel.getContext) {
    active.staticContext = bindingModel.getContext(active.resolvedPath)
  }
  updateObjectBindingContext(active, active.nativeBinding?.getBoundContext?.() as Ui5ModelBindingContext | undefined ?? active.staticContext)
}
function createObjectBindingAdapter(active: ActiveListObjectBinding): Ui5BindingHandle {
  const getContext = () => active.nativeBinding?.getBoundContext?.() as Ui5ModelBindingContext | undefined ?? active.context ?? active.staticContext
  return {
    getPath: () => active.info.path,
    getBoundContext: getContext,
    getObject: (path) => {
      const context = getContext()
      if (context?.getObject)
        return context.getObject(path)
      const model = modelContext.getModel(active.modelName) as { getProperty?: (path: string) => unknown } | undefined
      if (!active.resolvedPath)
        return undefined
      const objectPath = path ? `${active.resolvedPath.replace(/\/$/, '')}/${path.replace(/^\//, '')}` : active.resolvedPath
      return model?.getProperty?.(objectPath)
    },
    getValue: () => getContext()?.getObject?.(),
    attachChange: handler => active.nativeBinding?.attachChange?.(handler),
    detachChange: handler => active.nativeBinding?.detachChange?.(handler),
  }
}
function bindObject(bindingInfo: Ui5BindingInput) {
  const info = normalizeObjectBindingInfo(bindingInfo)
  const modelName = normalizedModelName(info.model)
  const parentContext = objectBindings.get(modelName)?.parentContext ?? modelContext.getBindingContext(modelName)
  unbindObject(modelName)
  const active = { info, modelName, parentContext, onChange: () => {} } as ActiveListObjectBinding
  active.adapter = createObjectBindingAdapter(active)
  active.onChange = () => {
    updateObjectBindingContext(active, active.nativeBinding?.getBoundContext?.() as Ui5ModelBindingContext | undefined ?? active.staticContext)
  }
  objectBindings.set(modelName, active)
  active.stopModelWatch = watch(() => modelContext.getModel(modelName), model => bindObjectToModel(active, model), { immediate: true, flush: 'sync' })
  return api
}
function unbindObject(modelName?: string) {
  const key = normalizedModelName(modelName)
  const active = objectBindings.get(key)
  if (!active)
    return api
  disposeObjectBinding(active)
  objectBindings.delete(key)
  return api
}
function getObjectBinding(modelName?: string) {
  const active = objectBindings.get(normalizedModelName(modelName))
  return active?.nativeBinding ?? active?.adapter
}
function normalizePropertyBindingInfo(bindingInfo: Ui5BindingInput) {
  const info = typeof bindingInfo === 'string' ? { path: bindingInfo } : { ...bindingInfo }
  const separator = info.path?.indexOf('>') ?? -1
  if (separator >= 0) {
    if (info.model === undefined)
      info.model = info.path!.slice(0, separator)
    info.path = info.path!.slice(separator + 1)
  }
  return info
}
function listPropertyAccessors(propertyName: string) {
  if (!ui5ListBaseMetadata.getProperty(propertyName))
    throw new Error(`Property "${propertyName}" does not exist in sap.m.ListBase.`)
  const suffix = propertyName[0]!.toUpperCase() + propertyName.slice(1)
  const getter = (api as unknown as Record<string, unknown>)[`get${suffix}`]
  const setter = (api as unknown as Record<string, unknown>)[`set${suffix}`]
  if (typeof getter !== 'function' || typeof setter !== 'function')
    throw new Error(`Property "${propertyName}" is not bindable in sap.m.ListBase.`)
  return {
    get: () => (getter as () => unknown).call(api),
    set: (value: unknown) => (setter as (value: unknown) => unknown).call(api, value),
  }
}
function getProperty(propertyName: string) {
  return listPropertyAccessors(propertyName).get()
}
function setProperty(propertyName: string, value: unknown, suppressInvalidate?: boolean) {
  void suppressInvalidate
  listPropertyAccessors(propertyName).set(value)
  return api
}
function resetProperty(propertyName: string, suppressInvalidate?: boolean) {
  const property = ui5ListBaseMetadata.getProperty(propertyName)
  if (!property)
    throw new Error(`Property "${propertyName}" does not exist in sap.m.ListBase.`)
  return setProperty(propertyName, property.defaultValue, suppressInvalidate)
}
function readModelPath(model: Ui5ModelInstance | undefined, path: string) {
  if (!model)
    return undefined
  const source = model as { getProperty?: (path: string) => unknown, getObject?: (path?: string) => unknown }
  if (source.getProperty)
    return source.getProperty(path)
  if (source.getObject)
    return source.getObject(path)
  return path.split('/').filter(Boolean).reduce<unknown>((value, segment) => value && typeof value === 'object' ? (value as Record<string, unknown>)[segment] : undefined, model)
}
function writeModelPath(model: Ui5ModelInstance | undefined, path: string, value: unknown) {
  if (!model)
    return
  const target = model as { setProperty?: (path: string, value: unknown) => unknown }
  if (target.setProperty) {
    target.setProperty(path, value)
    return
  }
  const segments = path.split('/').filter(Boolean)
  const last = segments.pop()
  if (!last)
    return
  let parent = model as Record<string, unknown>
  for (const segment of segments) {
    const child = parent[segment]
    if (!child || typeof child !== 'object')
      return
    parent = child as Record<string, unknown>
  }
  parent[last] = value
}
function disposePropertyBinding(active: ActiveListPropertyBinding) {
  active.stopModelWatch?.()
  active.stopModelWatch = undefined
  active.stopModelValueWatch?.()
  active.stopModelValueWatch = undefined
  active.stopPropertyWatch?.()
  active.stopPropertyWatch = undefined
  active.nativeBinding?.detachChange?.(active.onChange)
  active.nativeBinding?.destroy?.()
  active.nativeBinding = undefined
}
function getPropertyBindingMode(active: ActiveListPropertyBinding) {
  return active.info.mode ?? (active.info.formatter ? 'OneWay' : active.nativeBinding?.getBindingMode?.() ?? 'TwoWay')
}
function bindProperty(propertyName: string, bindingInfo: Ui5BindingInput) {
  const accessors = listPropertyAccessors(propertyName)
  const info = normalizePropertyBindingInfo(bindingInfo)
  if (!info.path && info.value === undefined)
    throw new TypeError(`A property binding for ListBase#${id}.${propertyName} requires a path or value.`)
  const modelName = normalizedModelName(info.model)
  unbindProperty(propertyName, true)
  const active: ActiveListPropertyBinding = { propertyName, info, modelName, applying: false, onChange: () => {} }
  const applyValue = (value: unknown) => {
    active.applying = true
    try {
      accessors.set(info.formatter ? info.formatter.call(api, value) : value)
    }
    finally {
      active.applying = false
    }
  }
  const syncFromModel = () => {
    const externalValue = active.nativeBinding?.getExternalValue?.()
    const internalValue = active.nativeBinding?.getValue?.()
    const value = externalValue !== undefined
      ? externalValue
      : internalValue !== undefined
        ? internalValue
        : active.resolvedPath ? readModelPath(modelContext.getModel(modelName), active.resolvedPath) : info.value
    if (value && typeof value === 'object' && 'then' in value && typeof (value as PromiseLike<unknown>).then === 'function') {
      void Promise.resolve(value).then(applyValue)
      return
    }
    applyValue(value)
  }
  active.onChange = syncFromModel
  if (!info.path) {
    applyValue(info.value)
  }
  else {
    const bindToModel = (model: Ui5ModelInstance | undefined) => {
      active.nativeBinding?.detachChange?.(active.onChange)
      active.nativeBinding?.destroy?.()
      active.nativeBinding = undefined
      active.resolvedPath = undefined
      active.stopModelValueWatch?.()
      active.stopModelValueWatch = undefined
      if (!model)
        return
      const contextPath = modelContext.getBindingContext(modelName)?.getPath().replace(/\/$/, '') ?? ''
      active.resolvedPath = info.path!.startsWith('/') ? info.path : `${contextPath}/${info.path}`
      const bindableModel = model as {
        bindProperty?: (path: string, context?: unknown, parameters?: Record<string, unknown>) => Ui5BindingHandle
      }
      if (bindableModel.bindProperty) {
        const context = objectBindings.get(modelName)?.nativeBinding?.getBoundContext?.() ?? modelContext.getBindingContext(modelName)
        const parameters = { ...info.parameters, ...(info.mode ? { mode: info.mode } : {}), ...(info.type ? { type: info.type } : {}), ...(info.internalType ? { internalType: info.internalType } : {}) }
        active.nativeBinding = bindableModel.bindProperty(info.path!, context, Object.keys(parameters).length ? parameters : undefined)
        active.nativeBinding?.attachChange?.(active.onChange)
      }
      if (getPropertyBindingMode(active) === 'OneTime') {
        syncFromModel()
      }
      else {
        active.stopModelValueWatch = watch(
          () => active.nativeBinding?.getValue?.() ?? readModelPath(model, active.resolvedPath!),
          active.onChange,
          { immediate: true, flush: 'sync' },
        )
      }
    }
    active.stopModelWatch = watch(() => [modelContext.getModel(modelName), modelContext.getBindingContext(modelName)] as const, ([model]) => bindToModel(model), { immediate: true, flush: 'sync' })
  }
  active.stopPropertyWatch = watch(accessors.get, (value) => {
    if (active.applying || getPropertyBindingMode(active) !== 'TwoWay' || info.formatter || !active.resolvedPath)
      return
    const binding = active.nativeBinding
    if (binding?.setExternalValue)
      void Promise.resolve(binding.setExternalValue(value)).catch(() => undefined)
    else if (binding?.setValue)
      void Promise.resolve(binding.setValue(value)).catch(() => undefined)
    else
      writeModelPath(modelContext.getModel(modelName), active.resolvedPath, value)
  }, { deep: true, flush: 'sync' })
  propertyBindings.set(propertyName, active)
  return api
}
function unbindProperty(propertyName: string, suppressReset = false) {
  const active = propertyBindings.get(propertyName)
  if (active) {
    disposePropertyBinding(active)
    propertyBindings.delete(propertyName)
    if (!suppressReset) {
      const property = ui5ListBaseMetadata.getProperty(propertyName)
      if (property)
        listPropertyAccessors(propertyName).set(property.defaultValue)
    }
  }
  return api
}
function normalizeListAggregationBindingInfo(bindingInfo: Ui5BindingInput, template?: unknown): ListAggregationBindingInfo {
  const info: ListAggregationBindingInfo = typeof bindingInfo === 'string'
    ? { path: bindingInfo }
    : { ...bindingInfo, path: bindingInfo.path ?? '' }
  const separator = info.path.indexOf('>')
  if (separator >= 0) {
    if (info.model === undefined)
      info.model = info.path.slice(0, separator)
    info.path = info.path.slice(separator + 1)
  }
  if (!info.path)
    throw new TypeError('Aggregation binding "items" requires a path.')
  if (template !== undefined) {
    if (typeof template === 'function')
      info.factory = template as ListAggregationBindingInfo['factory']
    else
      info.template = template
  }
  if (typeof info.factory !== 'function' && (!info.template || typeof info.template !== 'object'))
    throw new Error(`Missing template or factory function for aggregation items of ${api}.`)
  return info
}
function destroyListAggregationControls(controls: unknown[]) {
  for (const control of controls) {
    const destroy = control && typeof control === 'object' ? (control as { destroy?: unknown }).destroy : undefined
    if (typeof destroy === 'function')
      destroy.call(control)
  }
}
function disposeListAggregationBinding(active: ActiveListAggregationBinding, destroyItems = true): unknown[] {
  active.stopModelWatch?.()
  active.stopModelWatch = undefined
  active.requestVersion++
  if (active.selectionChangedHandler) {
    if (active.nativeBinding?.detachSelectionChanged)
      active.nativeBinding.detachSelectionChanged(active.selectionChangedHandler, api)
    else
      active.nativeBinding?.detachEvent?.('selectionChanged', active.selectionChangedHandler, api)
  }
  active.selectionChangedHandler = undefined
  active.stopNativeV2Refresh?.()
  active.stopNativeV2Refresh = undefined
  active.nativeBinding?.detachChange?.(active.onChange)
  active.nativeBinding?.destroy?.()
  active.nativeBinding = undefined
  const controls = active.controls
  active.controls = []
  if (destroyItems)
    destroyListAggregationControls(controls)
  return controls
}
function setBoundItems(active: ActiveListAggregationBinding, contexts: Ui5ModelBindingContext[], suppressUpdateFinished = false) {
  const nextControls: unknown[] = []
  const previousControlsByPath = new Map(
    items.value
      .filter(item => item.contextPath && item.control)
      .map(item => [item.contextPath!, item.control!] as const),
  )
  const nextItems = contexts.map((context, index) => {
    const contextObject = context.getObject?.()
    const values = contextObject && typeof contextObject === 'object' ? contextObject as Record<string, unknown> : {}
    const generatedId = `${id}-item-${index}`
    const contextPath = context.getPath()
    let control: unknown = previousControlsByPath.get(contextPath)
    if (control) {
      previousControlsByPath.delete(contextPath)
    }
    else if (active.info.factory) {
      control = active.info.factory(generatedId, context)
    }
    else {
      const template = active.info.template as { clone?: (suffix?: string) => unknown }
      control = typeof template.clone === 'function'
        ? template.clone(`-${index}`)
        : { ...(template as Record<string, unknown>) }
    }
    if (!control || typeof control !== 'object') {
      throw new TypeError(`The items aggregation factory for ${api} must return an object.`)
    }
    if (active.info.factory || typeof (active.info.template as { clone?: unknown } | undefined)?.clone === 'function') {
      nextControls.push(control)
    }

    const candidate = control as Record<string, unknown> & {
      getId?: () => string
      getMetadata?: () => { getProperty?: (name: string) => unknown }
      setProperty?: (name: string, value: unknown, suppressInvalidate?: boolean) => unknown
      setBindingContext?: (context: Ui5ModelBindingContext, modelName?: string) => unknown
    }
    candidate.setBindingContext?.(context, active.modelName)
    for (const [name, value] of Object.entries(values)) {
      if ((name === 'id' || name === 'contextPath') && candidate.getId)
        continue
      const cap = name[0]?.toUpperCase() + name.slice(1)
      const setter = candidate[`set${cap}`]
      if (typeof setter === 'function')
        (setter as (value: unknown) => unknown).call(control, value)
      else if (candidate.setProperty && candidate.getMetadata?.().getProperty?.(name))
        candidate.setProperty(name, value, true)
      else if (!candidate.getMetadata)
        candidate[name] = value
    }
    const getValue = (name: string) => {
      const getter = candidate[`get${name[0]?.toUpperCase()}${name.slice(1)}`]
      return typeof getter === 'function' ? (getter as () => unknown).call(control) : candidate[name]
    }
    const row: Ui5ListItem = {
      ...values,
      id: String(getValue('id') ?? values.id ?? contextPath ?? generatedId),
      contextPath,
    }
    boundContextsByItem.set(row, context)
    for (const name of ['title', 'description', 'selected', 'enabled', 'visible', 'unread', 'type']) {
      const value = getValue(name)
      if (value !== undefined)
        row[name] = value as never
    }
    if (nextControls.includes(control))
      row.control = control
    return row
  })
  const previousItems = items.value
  const previousControls = active.controls
  const previousLength = previousItems.length
  active.controls = nextControls
  items.value = nextItems
  if (rememberSelections.value) {
    const currentKeys = selectedKeys.value.filter(key => nextItems.some(item => item.id === key))
    const rememberedKeys = nextItems.filter(item => item.contextPath && selectedContextPaths.value.includes(item.contextPath)).map(item => item.id)
    selectedKeys.value = [...new Set([...currentKeys, ...rememberedKeys])]
  }
  else {
    selectedKeys.value = [...new Set([...props.selectedKeys, ...nextItems.filter(item => item.selected).map(item => item.id)])]
    updateSelectedContextPaths()
  }
  emit('update:items', [...nextItems])
  destroyListAggregationControls(previousControls.filter(control => !nextControls.includes(control)))
  if (nextItems.length !== previousLength && !suppressUpdateFinished)
    fire('updateFinished', { reason: 'Change', actual: nextItems.length, total: nextItems.length })
}
function beginBoundItemsUpdate(active: ActiveListAggregationBinding, reason: string) {
  if (active.updating)
    return
  active.updating = true
  const binding = active.nativeBinding
  fire('updateStarted', {
    reason,
    actual: items.value.length,
    total: binding?.getLength?.() ?? items.value.length,
  })
}
function finishBoundItemsUpdate(active: ActiveListAggregationBinding, reason: string) {
  if (!active.updating)
    return
  active.updating = false
  const binding = active.nativeBinding
  const actual = items.value.length
  fire('updateFinished', {
    reason,
    actual,
    total: binding?.getLength?.() ?? actual,
  })
}
function bindAggregation(aggregationName: string, bindingInfo: Ui5BindingInput, template?: unknown) {
  const aggregation = ui5ListBaseMetadata.getManagedAggregation(aggregationName)
  if (!aggregation)
    throw new Error(`Aggregation "${aggregationName}" does not exist in ${api}.`)
  if (!aggregation.multiple)
    throw new Error(`Binding of single aggregation "${aggregationName}" of ${api} is not supported.`)
  if (aggregationName !== 'items' || !aggregation.bindable)
    throw new Error(`Aggregation "${aggregationName}" cannot be bound on ${api}.`)
  const info = normalizeListAggregationBindingInfo(bindingInfo, template)
  unbindAggregation(aggregationName)
  const active: ActiveListAggregationBinding = {
    info,
    modelName: normalizedModelName(info.model),
    controls: [],
    requestVersion: 0,
    updating: false,
    onChange: () => {},
  }
  const bindToModel = (model: Ui5ModelInstance | undefined) => {
    if (active.selectionChangedHandler) {
      if (active.nativeBinding?.detachSelectionChanged)
        active.nativeBinding.detachSelectionChanged(active.selectionChangedHandler, api)
      else
        active.nativeBinding?.detachEvent?.('selectionChanged', active.selectionChangedHandler, api)
    }
    active.selectionChangedHandler = undefined
    active.stopNativeV2Refresh?.()
    active.stopNativeV2Refresh = undefined
    active.nativeBinding?.detachChange?.(active.onChange)
    active.nativeBinding?.destroy?.()
    active.nativeBinding = undefined
    active.requestVersion++
    destroyListAggregationControls(active.controls)
    active.controls = []
    if (!model) {
      setBoundItems(active, [])
      return
    }
    const listModel = model as Parameters<typeof loadLegacyUi5ODataListAdapter>[0] & {
      version?: string
      bindList?: (...args: unknown[]) => ListAggregationBinding
    }
    const bindList = listModel.bindList?.bind(listModel)
    if (!bindList)
      throw new TypeError(`Model for aggregation "${aggregationName}" does not support list binding.`)
    const parentContext = objectBindings.get(active.modelName)?.nativeBinding?.getBoundContext?.() as Ui5ModelBindingContext | undefined
      ?? modelContext.getBindingContext(active.modelName)
    const parentPath = parentContext?.getPath()
    const absolutePath = info.path.startsWith('/') || !parentPath
      ? info.path
      : `${parentPath.replace(/\/$/, '')}/${info.path.replace(/^\/+/, '')}`
    const sorters = info.sorters ?? info.sorter
    const pending = listModel.version ? undefined : loadLegacyUi5ODataListAdapter(listModel)
    const bind = (legacy?: Awaited<NonNullable<typeof pending>>) => {
      const listBinding = listModel.version
        ? bindList(absolutePath, info.parameters ?? {})
        : bindList(info.path, parentContext, sorters, info.filters, info.parameters)
      const binding = active.nativeBinding = legacy?.wrap(listBinding) ?? listBinding
      const isODataV4 = typeof (model as { isA?: unknown }).isA === 'function'
        && (model as { isA: (name: string) => boolean }).isA('sap.ui.model.odata.v4.ODataModel')
      if (!legacy?.v4 && isODataV4 && (binding.attachSelectionChanged || binding.attachEvent)) {
        active.selectionChangedHandler = async (event) => {
          const context = event.getParameter('context') as (Ui5ModelBindingContext & { isSelected?: () => boolean }) | undefined
          if (!context || !currentMode.value.includes('Select'))
            return
          if (binding.getHeaderContext?.() === context) {
            if (!context.isSelected?.())
              removeSelections(true, true)
            return
          }
          const item = getItems().find((candidate) => {
            const candidateContext = isListItemControl(candidate)
              ? candidate.getBindingContext(active.modelName)
              : boundContextsByItem.get(toRaw(candidate))
            return candidateContext === context
          })
          if (!item)
            return
          await Promise.resolve()
          const selected = context.isSelected?.() ?? false
          setSelectedItem(item, selected, selected !== isListItemSelected(item))
          if (selected && currentMode.value.includes('SingleSelect')) {
            for (const currentContext of binding.getAllCurrentContexts?.() ?? []) {
              if (currentContext !== context)
                currentContext.setSelected?.(false)
            }
          }
        }
        if (binding.attachSelectionChanged)
          binding.attachSelectionChanged(active.selectionChangedHandler, api)
        else
          binding.attachEvent?.('selectionChanged', active.selectionChangedHandler, api)
      }
      const bindChangeHandler = () => {
        if (binding !== active.nativeBinding)
          return
        legacy?.initialize(binding)
        binding.attachChange?.(active.onChange)
        if (!legacy && !listModel.version && getNativeUi5ODataVersion(listModel) === 2) {
          active.stopNativeV2Refresh = initializeNativeUi5V2ListBinding(binding, () =>
            growing.value ? visibleCount.value : (listModel.getSizeLimit?.() ?? 100),
          )
        }
        active.onChange()
      }
      const sorterItems = (Array.isArray(sorters) ? sorters : sorters == null ? [] : [sorters]) as Array<Record<string, unknown>>
      const normalizedSorters = sorterItems.map(sorter => ({
        path: String(sorter.path ?? sorter.sPath ?? ''),
        descending: Boolean(sorter.descending ?? sorter.bDescending),
      }))
      if (listModel.version && binding.applyQuery && (normalizedSorters.length > 0 || info.filters != null)) {
        void binding.applyQuery(normalizedSorters, info.filters).then(bindChangeHandler, bindChangeHandler)
      }
      else {
        bindChangeHandler()
      }
    }
    if (pending) {
      const version = active.requestVersion
      setBoundItems(active, [])
      return pending.then((legacy) => {
        if (aggregationBindings.get(aggregationName) === active && version === active.requestVersion)
          bind(legacy)
      })
    }
    bind()
  }
  active.onChange = () => {
    const binding = active.nativeBinding
    if (!binding)
      return
    const reason = binding.requestContexts ? 'Refresh' : 'Change'
    beginBoundItemsUpdate(active, reason)
    const version = ++active.requestVersion
    const length = binding.getLength?.() ?? 0
    if (binding.requestContexts) {
      const requestedLength = growing.value
        ? Math.max(1, Math.min(visibleCount.value, length || visibleCount.value))
        : length || Number(info.parameters?.$top ?? info.parameters?.pageSize ?? 20)
      void binding.requestContexts(0, Math.max(1, requestedLength)).then((contexts) => {
        if (version === active.requestVersion && binding === active.nativeBinding) {
          setBoundItems(active, contexts, true)
          finishBoundItemsUpdate(active, reason)
        }
      }).catch(() => {
        if (version === active.requestVersion && binding === active.nativeBinding) {
          setBoundItems(active, binding.getCurrentContexts?.() ?? [], true)
          finishBoundItemsUpdate(active, reason)
        }
      })
      return
    }
    const requestedLength = growing.value ? visibleCount.value : length
    const contexts = binding.getContexts?.(0, requestedLength) ?? binding.getCurrentContexts?.() ?? []
    setBoundItems(active, contexts.filter(Boolean), true)
    finishBoundItemsUpdate(active, reason)
  }
  aggregationBindings.set(aggregationName, active)
  if (aggregationName === 'items')
    itemsBound.value = true
  active.stopModelWatch = watch(
    () => [modelContext.getModel(active.modelName), modelContext.getBindingContext(active.modelName)] as const,
    ([model]) => bindToModel(model),
    { immediate: true, flush: 'sync' },
  )
  return api
}
function unbindAggregation(aggregationName: string, suppressReset = false) {
  const active = aggregationBindings.get(aggregationName)
  if (!active)
    return api
  disposeListAggregationBinding(active, !suppressReset)
  aggregationBindings.delete(aggregationName)
  if (aggregationName === 'items')
    itemsBound.value = false
  if (!suppressReset) {
    items.value = []
    selectedKeys.value = []
    updateSelectedContextPaths()
    emit('update:items', [])
  }
  return api
}
function getBinding(propertyName: string) {
  const active = propertyBindings.get(propertyName)
  if (active?.nativeBinding)
    return active.nativeBinding
  if (active) {
    const accessors = listPropertyAccessors(propertyName)
    return { getValue: accessors.get, setValue: accessors.set, getPath: () => active.info.path ?? '' }
  }
  return aggregationBindings.get(propertyName)?.nativeBinding
}
function getBindingInfo(name: string) {
  const active = propertyBindings.get(name)
  if (active)
    return { ...active.info, binding: active.nativeBinding }
  const aggregation = aggregationBindings.get(name)
  return aggregation ? { ...aggregation.info, binding: aggregation.nativeBinding } : undefined
}
function getBindingPath(name: string) {
  return propertyBindings.get(name)?.info.path ?? aggregationBindings.get(name)?.info.path
}
function isBound(name?: string) {
  return name !== undefined && (propertyBindings.has(name) || aggregationBindings.has(name))
}
function bindContext(bindingInfo: Ui5BindingInput) {
  return bindObject(bindingInfo)
}
function unbindContext(modelName?: string) {
  return unbindObject(modelName)
}
function bindElement(bindingInfo: Ui5BindingInput) {
  return bindObject(bindingInfo)
}
function unbindElement(modelName?: string) {
  return unbindObject(modelName)
}
function setModel(model: Ui5ModelInstance | null | undefined, modelName?: string) {
  modelContext.setModel(model, modelName)
  return api
}
function resetItemsBinding() {
  if (!aggregationBindings.has('items'))
    return
  removeSelections(true, false, true)
  visibleCount.value = Math.max(1, growingThreshold.value)
  updateBusyIndicator(false)
  const noDataId = `${id}-nodata`
  if (typeof document === 'undefined' || document.activeElement?.id !== noDataId)
    focusedIndex.value = -1
}
function setBindingContext(context: Ui5ModelBindingContext | null | undefined, modelName?: string) {
  const key = normalizedModelName(modelName)
  const previous = modelContext.getBindingContext(key)
  const binding = objectBindings.get(key)
  if (binding && binding.context !== context)
    unbindObject(key)
  const itemsBindingInfo = getBindingInfo('items')
  if (itemsBindingInfo && normalizedModelName(itemsBindingInfo.model) === key)
    resetItemsBinding()
  modelContext.setBindingContext(context, modelName)
  if (previous !== modelContext.getBindingContext(key))
    fire('modelContextChange', {})
  return api
}
function getElementBinding(modelName?: string) {
  return getObjectBinding(modelName)
}
function isListItemControl(item: Ui5ListBaseItem): item is Ui5ListBaseItemControl {
  return typeof (item as Ui5ListBaseItemControl).getId === 'function'
}
function isDataItemActionable(item: Ui5ListItem) {
  const includedInSelection = currentMode.value === 'SingleSelectMaster'
    || (includeItemInSelection.value && ['SingleSelect', 'SingleSelectLeft', 'MultiSelect'].includes(currentMode.value))
  const type = item.type ?? 'Inactive'
  return includedInSelection || (type !== 'Inactive' && type !== 'Detail')
}
function isDesktopDevice() {
  return typeof window !== 'undefined' && window.matchMedia?.('(hover: hover) and (pointer: fine)').matches === true
}
function getListItemKey(item: Ui5ListBaseItem): string {
  return isListItemControl(item) ? item.getId() : item.id
}
function getItems(): Ui5ListBaseItem[] {
  return [
    ...[...slottedItems.value.values()].filter(item => !removedSlottedItemIds.value.has(item.getId())),
    ...items.value,
  ]
}
function fireSelectionChangeEvent(listItems: Ui5ListBaseItem[], selectAll = false, eventItem = listItems[0]) {
  const item = eventItem
  if (!item)
    return
  fire('selectionChange', {
    listItem: item,
    listItems,
    selected: selectedKeys.value.includes(getListItemKey(item)),
    selectAll,
  })
  fire('select', { listItem: item })
}
function publishSelection(next: string[], item: Ui5ListBaseItem | null, selectAll = false, fireEvents = true, eventItems?: Ui5ListBaseItem[]) {
  const previous = selectedKeys.value
  const unique = [...new Set(next)]
  if (previous.length === unique.length && previous.every(key => unique.includes(key)))
    return
  selectedKeys.value = unique
  updateSelectedContextPaths(previous, unique)
  emit('update:selectedKeys', [...unique])
  const changedItems: Ui5ListBaseItem[] = [
    ...items.value.filter(candidate => previous.includes(candidate.id) !== unique.includes(candidate.id)),
    ...[...slottedItems.value.values()].filter(candidate => previous.includes(candidate.getId()) !== unique.includes(candidate.getId())),
  ]
  if (fireEvents)
    fireSelectionChangeEvent(eventItems ?? (changedItems.length ? changedItems : item ? [item] : []), selectAll)
}
function updateSelectedContextPaths(previousKeys = selectedKeys.value, nextKeys = selectedKeys.value) {
  if (!rememberSelections.value || !getBindingInfo('items'))
    return
  const paths = selectedContextPaths.value
  const bindingInfo = getBindingInfo('items')
  const model = modelContext.getModel(bindingInfo?.model) as Ui5ListModel | undefined
  const updatePath = (path: string, selected: boolean, context?: Ui5ModelBindingContext) => {
    const index = paths.indexOf(path)
    if (selected && index < 0)
      paths.push(path)
    else if (!selected && index >= 0)
      paths.splice(index, 1)
    const selectionContext = context ?? model?.getContext?.(path)
    selectionContext?.setSelected?.(selected)
  }
  for (const item of items.value) {
    if (!item.contextPath || previousKeys.includes(item.id) === nextKeys.includes(item.id))
      continue
    updatePath(item.contextPath, nextKeys.includes(item.id))
  }
  for (const item of slottedItems.value.values()) {
    const context = item.getBindingContext(bindingInfo?.model) ?? undefined
    const path = context?.getPath() ?? item.getBindingContextPath(bindingInfo?.model)
    if (!path || previousKeys.includes(item.getId()) === nextKeys.includes(item.getId()))
      continue
    updatePath(path, nextKeys.includes(item.getId()), context)
  }
}
function toggleItem(item: Ui5ListBaseItem, selected = !selectedKeys.value.includes(getListItemKey(item))) {
  if ('isSelectable' in item && typeof item.isSelectable === 'function' && !item.isSelectable())
    return
  if ('enabled' in item && item.enabled === false)
    return
  const itemId = getListItemKey(item)
  if (currentMode.value === 'MultiSelect' && rangeSelection) {
    const visibleItems = getVisibleItems()
    const itemIndex = visibleItems.indexOf(item)
    if (itemIndex < 0)
      return
    if (!rangeSelection.selected) {
      rangeSelection = { index: itemIndex, selected }
      const next = selected
        ? [...selectedKeys.value, itemId]
        : selectedKeys.value.filter(key => key !== itemId)
      publishSelection(next, item, false, false)
      fireSelectionChangeEvent([item])
      return
    }
    if (!selected) {
      if (isListItemControl(item) && item.getSelected()) {
        const previousSuppression = suppressSlottedSelectionUpdate
        suppressSlottedSelectionUpdate = true
        try {
          item.setSelected(true)
        }
        finally {
          suppressSlottedSelectionUpdate = previousSuppression
        }
      }
      return
    }
    const direction = itemIndex < rangeSelection.index ? -1 : 1
    const next = [...selectedKeys.value]
    const selectedRange: Ui5ListBaseItem[] = []
    for (let index = rangeSelection.index + direction; direction > 0 ? index <= itemIndex : index >= itemIndex; index += direction) {
      const candidate = visibleItems[index]!
      if (!isListItemSelectable(candidate))
        continue
      const candidateId = getListItemKey(candidate)
      if (!next.includes(candidateId)) {
        next.push(candidateId)
        selectedRange.push(candidate)
      }
      else if (candidate === item) {
        selectedRange.push(candidate)
      }
    }
    publishSelection(next, item, false, false)
    fireSelectionChangeEvent(selectedRange.length ? selectedRange : [item], false, selectedRange[0] ?? item)
    return
  }
  let next = [...selectedKeys.value]
  if (currentMode.value === 'MultiSelect')
    next = selected ? [...next, itemId] : next.filter(key => key !== itemId)
  else if (['SingleSelect', 'SingleSelectLeft', 'SingleSelectMaster'].includes(currentMode.value))
    next = selected ? [itemId] : next.filter(key => key !== itemId)
  else return
  if (selected && currentMode.value !== 'MultiSelect')
    setOtherSlottedItemsSelected(item, false)
  publishSelection(next, item, false, true, [item])
}
function setOtherSlottedItemsSelected(item: Ui5ListBaseItem, selected: boolean) {
  const id = getListItemKey(item)
  const previousSuppression = suppressSlottedSelectionUpdate
  suppressSlottedSelectionUpdate = true
  try {
    for (const candidate of slottedItems.value.values()) {
      if (candidate.getId() !== id && candidate.getSelected() !== selected)
        candidate.setSelected(selected)
    }
  }
  finally {
    suppressSlottedSelectionUpdate = previousSuppression
  }
}
function fireItemPress(listItem: unknown, srcControl: unknown) {
  setTimeout(fire, 0, 'itemPress', { listItem, srcControl })
}
/**
 * Pressing a table cell focuses the row, as sap.m.ListItemBase does: the cells are focusable for keyboard navigation, but
 * the browser would focus (and outline) the cell under the pointer first and the row only on release.
 */
let rowPressInFlight = false
function onRowMouseDown() {
  rowPressInFlight = true
  setTimeout(() => rowPressInFlight = false)
}
function onRowFocusIn(event: FocusEvent) {
  const row = event.currentTarget as HTMLElement
  if (rowPressInFlight && event.target !== row && (event.target as HTMLElement).matches('td, th'))
    row.focus({ preventScroll: true })
  if (event.target === row)
    setFirstLastVisibleCells(row)
}
/**
 * sap.m.Table#_setFirstLastVisibleCells: the custom focus frame of a row (and its pop-in) is drawn on its first and last
 * visible cells, which depend on the rendered column widths.
 */
function setFirstLastVisibleCells(row: HTMLElement, ignoreClassCheck = false) {
  if (!ignoreClassCheck && !row.classList.contains('sapMTableRowCustomFocus'))
    return
  row.querySelectorAll(':scope > .sapMTblFirstVisibleCell').forEach(cell => cell.classList.remove('sapMTblFirstVisibleCell'))
  row.querySelectorAll(':scope > .sapMTblLastVisibleCell').forEach(cell => cell.classList.remove('sapMTblLastVisibleCell'))
  let first = row.firstElementChild as HTMLElement | null
  while (first && !first.clientWidth)
    first = first.nextElementSibling as HTMLElement | null
  let last = (row.lastElementChild?.classList.contains('sapMListTblDummyCell') ? row.lastElementChild.previousElementSibling : row.lastElementChild) as HTMLElement | null
  while (last && !last.clientWidth)
    last = last.previousElementSibling as HTMLElement | null
  first?.classList.add('sapMTblFirstVisibleCell')
  last?.classList.add('sapMTblLastVisibleCell')
  const next = row.nextElementSibling as HTMLElement | null
  if (next && next.id === `${row.id}-sub`)
    setFirstLastVisibleCells(next, true)
}
/** A press in the pop-in is a press of its row (sap.m.TablePopin belongs to the ColumnListItem). */
function onPopinClick(event: MouseEvent, item: Ui5ListItem) {
  const popin = event.currentTarget as HTMLElement
  const row = popin.previousElementSibling as HTMLElement | null
  // Selecting text in the pop-in is not a press (TablePopin#ontap detectTextSelection).
  if (!row || (typeof window !== 'undefined' && window.getSelection()?.toString() && popin.contains(window.getSelection()?.anchorNode ?? null)))
    return
  onItemClick(event, item, row)
}
function onItemClick(event: MouseEvent, item: Ui5ListItem, row = event.currentTarget as HTMLElement) {
  const target = event.target as HTMLElement
  // The delete button press is handled by `informList("Delete")`; it must not press or select the row.
  if (target.closest('.sapMLIBIconDel'))
    return
  if (!target.closest('button,input,select,textarea,a,[contenteditable="true"]'))
    row.focus()
  const activeType = ['Active', 'Navigation', 'DetailAndActive'].includes(item.type ?? 'Inactive')
  const selectionTap = currentMode.value === 'SingleSelectMaster' || includeItemInSelection.value
  if (activeType && !selectionTap) {
    activeItemId.value = item.id
    if (activeItemTimer)
      clearTimeout(activeItemTimer)
    activeItemTimer = setTimeout(() => {
      if (activeItemId.value === item.id)
        activeItemId.value = null
      activeItemTimer = undefined
    }, 180)
  }
  if (!props.treeOwnsSelection && (currentMode.value === 'SingleSelectMaster' || includeItemInSelection.value))
    toggleItem(item)
  if (item.type && item.type !== 'Inactive')
    fireItemPress(item, null)
}
function onDelete(item: Ui5ListItem) {
  fire('delete', { listItem: item })
}
function getContextMenu() {
  return contextMenu.value
}
function setContextMenu(value: Ui5ListContextMenu | null) {
  if (setContextMenuValue(value))
    emit('update:contextMenu', contextMenu.value)
  return api
}
function onItemContextMenu(event: MouseEvent, item: Ui5ListBaseItem) {
  rangeSelection = null
  const menu = getContextMenu()
  if (!menu)
    return
  const beforeOpenEvent = fire('beforeOpenContextMenu', { listItem: item })
  if (beforeOpenEvent.isDefaultPrevented())
    return
  event.preventDefault()
  const bindingInfo = getBindingInfo('items')
  if (bindingInfo) {
    const model = modelContext.getModel(bindingInfo.model) as Ui5ListModel | undefined
    const context = isListItemControl(item)
      ? item.getBindingContext(bindingInfo.model)
      : item.contextPath && model?.getContext ? model.getContext(item.contextPath) : undefined
    menu.setBindingContext?.(context, bindingInfo.model)
  }
  menu.openAsContextMenu(event, item)
}
function onListContextMenu(event: MouseEvent) {
  const target = event.target
  if (!(target instanceof Element))
    return
  const row = target.closest<HTMLElement>('.sapMLIB')
  if (!row || row.parentElement !== itemsRoot.value || row.classList.contains('sapMGHLI'))
    return
  const dataIndex = row.dataset.listIndex
  const item = dataIndex === undefined
    ? slottedItems.value.get(row.id)
    : renderedItems.value[Number(dataIndex)]
  if (item)
    onItemContextMenu(event, item)
}
function setSwipeDirection(value: Ui5ListSwipeDirection) {
  const supported = ['Both', 'BeginToEnd', 'EndToBegin', 'LeftToRight', 'RightToLeft']
  if (!supported.includes(value))
    throw new TypeError(`Invalid sap.m.SwipeDirection: ${value}`)
  if (value === swipeDirection.value)
    return api
  swipeDirection.value = value
  emit('update:swipeDirection', value)
  return api
}
function setSwipeContent(value: unknown) {
  if (value === swipeContent.value)
    return api
  swipeContent.value = value
  emit('update:swipeContent', value)
  return api
}
function getSwipeDirection() {
  return swipeDirection.value
}
function getSwipeContent() {
  return swipeContent.value ?? null
}
function destroySwipeContent() {
  finishSwipeOut()
  return setSwipeContent(null)
}
function getSwipedItem() {
  return swipedItem.value
}
const swipeContentStyle = computed(() => {
  const item = swipedItem.value
  const itemElement = !item || !itemsRoot.value
    ? null
    : isListItemControl(item)
      ? [...itemsRoot.value.children].find((child): child is HTMLElement => child instanceof HTMLElement && child.id === item.getId()) ?? null
      : itemsRoot.value.querySelector<HTMLElement>(`[data-list-index="${items.value.indexOf(item)}"]`)
  return itemElement ? { top: `${(itemsRoot.value?.offsetTop ?? 0) + itemElement.offsetTop}px`, height: `${itemElement.offsetHeight}px`, opacity: 1 } : undefined
})
function swipeOut(callback?: (item: Ui5ListBaseItem | null, content: unknown) => void) {
  if (!swipedItem.value)
    return api
  if (callback)
    swipeOutCallbacks.push(callback)
  swipeClosing.value = true
  swipeInteractive.value = false
  return api
}
function finishSwipeOut() {
  const previousItem = swipedItem.value
  if (!previousItem)
    return
  swipedItem.value = null
  swipeClosing.value = false
  swipeInteractive.value = false
  const callbacks = swipeOutCallbacks.splice(0)
  for (const callback of callbacks)
    callback(previousItem, getSwipeContent())
}
function onSwipeAnimationEnd(event: AnimationEvent) {
  if (event.target !== event.currentTarget)
    return
  if (swipeClosing.value)
    finishSwipeOut()
  else
    swipeInteractive.value = true
}
function onRootPointerUp(event: PointerEvent) {
  onItemPointerUp(event)
  if (!swipedItem.value || !swipeInteractive.value || swipeClosing.value)
    return
  if (swipePointerId === event.pointerId) {
    swipePointerId = undefined
    return
  }
  if (event.target instanceof Node && swipeContentRoot.value?.contains(event.target))
    return
  swipeOut()
}
function onRootPointerCancel(event: PointerEvent) {
  if (swipeStart?.id === event.pointerId)
    swipeStart = null
  onRootPointerUp(event)
}
function onRootPointerDown(event: PointerEvent) {
  const target = event.target
  if (!(target instanceof Element) || swipeContentRoot.value?.contains(target))
    return
  const row = target.closest<HTMLElement>('.sapMLIBFocusable')
  if (!row || row.parentElement !== itemsRoot.value || target.closest('button,input,select,textarea,a,[contenteditable="true"]'))
    return
  const dataIndex = row.dataset.listIndex
  const item = dataIndex !== undefined
    ? renderedItems.value[Number(dataIndex)]
    : slottedItems.value.get(row.id)
  if (item)
    onItemPointerDown(event, item)
}
function onItemPointerDown(event: PointerEvent, item: Ui5ListBaseItem) {
  if (swipedItem.value && !(event.target instanceof Node && swipeContentRoot.value?.contains(event.target))) {
    event.preventDefault()
    event.stopPropagation()
    return
  }
  if (event.pointerType !== 'touch' && event.pointerType !== 'pen')
    return
  swipeStart = { id: event.pointerId, x: event.clientX, y: event.clientY, item }
}
function onItemPointerUp(event: PointerEvent) {
  const start = swipeStart
  swipeStart = null
  if (!start || start.id !== event.pointerId || !getSwipeContent())
    return
  const deltaX = event.clientX - start.x
  const deltaY = event.clientY - start.y
  if (Math.abs(deltaX) < 40 || Math.abs(deltaX) <= Math.abs(deltaY))
    return
  const rtl = typeof document !== 'undefined' && getComputedStyle(document.documentElement).direction === 'rtl'
  const direction = deltaX > 0 ? (rtl ? 'EndToBegin' : 'BeginToEnd') : (rtl ? 'BeginToEnd' : 'EndToBegin')
  const configured = getSwipeDirection()
  const configuredDirection = configured === 'LeftToRight' ? 'BeginToEnd' : configured === 'RightToLeft' ? 'EndToBegin' : configured
  const directionAllowed = configuredDirection === 'Both' || configuredDirection === direction
  if (!directionAllowed)
    return
  const swipeEvent = fire('swipe', { listItem: start.item, swipeContent: getSwipeContent(), srcControl: event.target, swipeDirection: direction })
  if (!swipeEvent.isDefaultPrevented()) {
    swipedItem.value = start.item
    swipeInteractive.value = false
    swipePointerId = event.pointerId
  }
}
function selectAll(fireEvent = false) {
  if (currentMode.value !== 'MultiSelect' || multiSelectMode.value === 'ClearAll')
    return api
  const keys = selectableItemIds.value
  setSlottedSelection(true)
  publishSelection(keys, null, true, fireEvent)
  return api
}
function removeSelections(all = false, fireEvent = false, detectBinding = false) {
  if (all && !detectBinding) {
    const binding = getBinding('items') as (Ui5BindingHandle & { getAllCurrentContexts?: () => Ui5ModelBindingContext[] }) | undefined
    for (const context of binding?.getAllCurrentContexts?.() ?? [])
      context.setSelected?.(false)
  }
  const next = all
    ? []
    : selectedKeys.value.filter(key => !items.value.some(item => item.id === key) && !slottedItems.value.has(key))
  if (all)
    selectedContextPaths.value = []
  setSlottedSelection(false)
  publishSelection(next, null, false, fireEvent)
  return api
}
function addItem(item: Ui5ListItem) {
  items.value = [...items.value.filter(existing => !sameAggregationItem(existing, item)), item]
  emit('update:items', [...items.value])
  return api
}
function insertItem(item: Ui5ListItem, index: number) {
  items.value.splice(Math.max(0, Math.min(items.value.length, index)), 0, item)
  emit('update:items', [...items.value])
  return api
}
function removeItem(item: Ui5ListBaseItem | number | string) {
  const currentItems = getItems()
  const index = typeof item === 'number'
    ? item
    : currentItems.findIndex(candidate => typeof item === 'string' ? getListItemKey(candidate) === item : sameAggregationItem(candidate, item))
  if (index < 0 || index >= currentItems.length)
    return null
  const removed = currentItems[index] ?? null
  if (removed && isListItemControl(removed)) {
    const next = new Set(removedSlottedItemIds.value)
    next.add(removed.getId())
    removedSlottedItemIds.value = next
    unregisterSlottedItem(removed)
  }
  else if (removed) {
    const dataIndex = items.value.indexOf(removed)
    if (dataIndex >= 0)
      items.value.splice(dataIndex, 1)
    publishSelection(selectedKeys.value.filter(key => key !== removed.id), removed, false, false)
  }
  emit('update:items', [...items.value])
  return removed
}
function removeAllItems() {
  const removed = getItems()
  const nextRemoved = new Set(removedSlottedItemIds.value)
  for (const item of slottedItems.value.values()) {
    nextRemoved.add(item.getId())
    if (item.getParent?.() === (props.getEventSource?.() ?? api))
      item.setParent?.(null)
  }
  removedSlottedItemIds.value = nextRemoved
  setSlottedSelection(false)
  slottedItems.value = new Map()
  items.value = []
  publishSelection([], null, false, false)
  emit('update:items', [])
  return removed
}
function destroyItems() {
  for (const item of getItems()) {
    if (!isListItemControl(item))
      continue
    const destroy = (item as Ui5ListBaseItemControl & { destroy?: () => unknown }).destroy
    destroy?.call(item)
  }
  removeAllItems()
  return api
}
function indexOfItem(item: Ui5ListBaseItem) {
  return getItems().findIndex(candidate => sameAggregationItem(candidate, item))
}
function getAggregationValue(aggregationName: string): unknown {
  switch (aggregationName) {
    case 'items': return [...items.value]
    case '_messageStrip': return messageStrip.value
    case 'swipeContent': return getSwipeContent()
    case 'headerToolbar': return getHeaderToolbar()
    case 'infoToolbar': return getInfoToolbar()
    case 'contextMenu': return getContextMenu()
    case 'noData': return getNoData()
    case 'tooltip': return getTooltip()
    case 'customData': return getCustomData()
    case 'layoutData': return getLayoutData()
    case 'dependents': return getDependents()
    case 'dragDropConfig': return [...dragDropConfig.value]
    default: return null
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
  const visited = new Set<unknown>([api])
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
      const value = owner === api
        ? name === 'items' ? getItems() : getAggregationValue(name)
        : owner.getAggregation?.(name, metadata.multiple ? [] : undefined)
      for (const child of Array.isArray(value) ? value : [value])
        visitChild(child)
    }
  }
  visit(api)
  return results
}
function findElements(recursive = false, condition?: (value: unknown) => boolean, includeBindingTemplates = false) {
  return findAggregatedObjects(recursive, condition, includeBindingTemplates)
}
function getControlsByFieldGroupId(ids?: string | string[]) {
  return findAggregatedObjects(true, (value) => {
    const control = value as { checkFieldGroupIds?: (fieldGroupIds?: string | string[]) => boolean }
    return typeof control.checkFieldGroupIds === 'function' && control.checkFieldGroupIds(ids)
  }) as Ui5FieldGroupControlHandle[]
}
function getControlsByFieldGroup(ids?: string | string[]) {
  return getControlsByFieldGroupId(ids)
}
function setAggregationValue(aggregationName: string, value: unknown): Ui5ListBasePublicApi {
  switch (aggregationName) {
    case '_messageStrip':
      if (value != null && !isVNode(value))
        throw new TypeError('The hidden _messageStrip aggregation requires a Vue control VNode or null.')
      messageStrip.value = value as VNode | null
      return api
    case 'swipeContent': return setSwipeContent(value)
    case 'headerToolbar': return setHeaderToolbar(value as Ui5ListToolbar)
    case 'infoToolbar': return setInfoToolbar(value as Ui5ListToolbar)
    case 'contextMenu': return setContextMenu(value as Ui5ListContextMenu | null)
    case 'noData': return setNoData(value as Ui5ListNoData)
    case 'tooltip': return setTooltip(value as Ui5ListBaseProps['tooltip'])
    case 'layoutData': return setLayoutData(value as object | null)
    default: throw new Error(`Aggregation '${aggregationName}' cannot be set directly on ${ui5ListBaseMetadata.getName()}.`)
  }
}
function sameAggregationItem(left: unknown, right: unknown) {
  return left === right
    || (left !== null && right !== null && typeof left === 'object' && typeof right === 'object' && toRaw(left) === toRaw(right))
}
function getAggregation(aggregationName: string, defaultForCreation?: unknown): unknown {
  const metadata = ui5ListBaseMetadata.getManagedAggregation(aggregationName)
  if (!metadata) {
    throw new Error(`Unknown aggregation "${aggregationName}" on ${ui5ListBaseMetadata.getName()}.`)
  }
  let value = aggregationName === 'items' ? getItems() : getAggregationValue(aggregationName)
  if ((value == null || (Array.isArray(value) && value.length === 0)) && defaultForCreation !== undefined) {
    if (metadata.multiple && !Array.isArray(defaultForCreation)) {
      throw new Error(`Aggregation '${aggregationName}' of ${ui5ListBaseMetadata.getName()} requires an array default.`)
    }
    if (!metadata.multiple && Array.isArray(defaultForCreation)) {
      throw new Error(`Aggregation '${aggregationName}' of ${ui5ListBaseMetadata.getName()} does not accept an array default.`)
    }
    value = defaultForCreation
    if (metadata.multiple) {
      if (aggregationName === 'items') {
        for (const item of defaultForCreation as Ui5ListItem[])
          addItem(item)
      }
      else if (aggregationName === 'customData') {
        for (const item of defaultForCreation as Array<Ui5CustomData | Ui5CustomDataSettings>)
          addCustomData(item)
      }
      else if (aggregationName === 'dependents') {
        for (const item of defaultForCreation as unknown[])
          addDependent(item)
      }
      else if (aggregationName === 'dragDropConfig') {
        dragDropConfig.value = [...defaultForCreation as unknown[]]
        emit('update:dragDropConfig', [...dragDropConfig.value])
      }
    }
    else {
      setAggregationValue(aggregationName, defaultForCreation)
    }
    value = getAggregationValue(aggregationName)
  }
  return Array.isArray(value) ? [...value] : value ?? null
}
function setAggregation(aggregationName: string, value: unknown, _suppressInvalidate = false): Ui5ListBasePublicApi {
  const metadata = ui5ListBaseMetadata.getManagedAggregation(aggregationName)
  if (!metadata) {
    throw new Error(`Unknown aggregation "${aggregationName}" on ${ui5ListBaseMetadata.getName()}.`)
  }
  if (metadata.multiple) {
    throw new Error(`Aggregation '${aggregationName}' of ${ui5ListBaseMetadata.getName()} used with wrong cardinality (declared as 0..n).`)
  }
  return setAggregationValue(aggregationName, value)
}
function addAggregation(aggregationName: string, value: unknown, _suppressInvalidate = false): Ui5ListBasePublicApi {
  const metadata = ui5ListBaseMetadata.getManagedAggregation(aggregationName)
  if (!metadata) {
    throw new Error(`Unknown aggregation "${aggregationName}" on ${ui5ListBaseMetadata.getName()}.`)
  }
  if (!metadata.multiple) {
    throw new Error(`Aggregation "${aggregationName}" has cardinality 0..1.`)
  }
  if (value == null)
    return api
  if (aggregationName === 'items') {
    const item = value as Ui5ListItem
    items.value = [...items.value.filter(existing => !sameAggregationItem(existing, item)), item]
    emit('update:items', [...items.value])
    return api
  }
  if (aggregationName === 'customData')
    return addCustomData(value as Ui5CustomData | Ui5CustomDataSettings)
  if (aggregationName === 'dependents')
    return addDependent(value)
  if (aggregationName === 'dragDropConfig') {
    const next = dragDropConfig.value.filter(item => item !== value)
    next.push(value)
    dragDropConfig.value = next
    emit('update:dragDropConfig', [...next])
    return api
  }
  throw new Error(`Aggregation '${aggregationName}' is not supported by ${ui5ListBaseMetadata.getName()}.`)
}
function insertAggregation(aggregationName: string, value: unknown, index: number, _suppressInvalidate = false): Ui5ListBasePublicApi {
  const metadata = ui5ListBaseMetadata.getManagedAggregation(aggregationName)
  if (!metadata) {
    throw new Error(`Unknown aggregation "${aggregationName}" on ${ui5ListBaseMetadata.getName()}.`)
  }
  if (!metadata.multiple) {
    throw new Error(`Aggregation "${aggregationName}" has cardinality 0..1.`)
  }
  if (value == null)
    return api
  const current = getAggregationValue(aggregationName) as unknown[]
  const at = index < 0 ? 0 : Math.min(Math.trunc(index), current.length)
  current.splice(at, 0, value)
  if (aggregationName === 'items') {
    items.value = current as Ui5ListItem[]
    emit('update:items', [...items.value])
  }
  else if (aggregationName === 'customData') {
    insertCustomData(value as Ui5CustomData | Ui5CustomDataSettings, at)
  }
  else if (aggregationName === 'dependents') {
    insertDependent(value, at)
  }
  else if (aggregationName === 'dragDropConfig') {
    dragDropConfig.value = current
    emit('update:dragDropConfig', [...current])
  }
  else {
    throw new Error(`Aggregation '${aggregationName}' is not supported by ${ui5ListBaseMetadata.getName()}.`)
  }
  return api
}
function removeAggregation(aggregationName: string, valueOrIndex: unknown, _suppressInvalidate = false): unknown {
  const metadata = ui5ListBaseMetadata.getManagedAggregation(aggregationName)
  if (!metadata) {
    throw new Error(`Unknown aggregation "${aggregationName}" on ${ui5ListBaseMetadata.getName()}.`)
  }
  const current = aggregationName === 'items' ? getItems() : getAggregationValue(aggregationName)
  if (!metadata.multiple)
    return null
  let index = -1
  const values = current as unknown[]
  if (typeof valueOrIndex === 'number') {
    index = valueOrIndex
  }
  else if (typeof valueOrIndex === 'string') {
    index = values.findIndex((value) => {
      const item = value as { getId?: () => string, id?: string } | null
      return item?.getId?.() === valueOrIndex || item?.id === valueOrIndex
    })
  }
  else {
    index = values.findIndex(value => sameAggregationItem(value, valueOrIndex))
  }
  if (!Number.isInteger(index) || index < 0 || index >= values.length)
    return null
  if (aggregationName === 'items')
    return removeItem(index)
  if (aggregationName === 'customData')
    return removeCustomData(index)
  if (aggregationName === 'dependents')
    return removeDependent(index)
  if (aggregationName === 'dragDropConfig') {
    const next = [...dragDropConfig.value]
    const [removed] = next.splice(index, 1)
    dragDropConfig.value = next
    emit('update:dragDropConfig', [...next])
    return removed ?? null
  }
  throw new Error(`Aggregation '${aggregationName}' is not supported by ${ui5ListBaseMetadata.getName()}.`)
}
function removeAllAggregation(aggregationName: string, _suppressInvalidate = false): unknown[] {
  const metadata = ui5ListBaseMetadata.getManagedAggregation(aggregationName)
  if (!metadata) {
    throw new Error(`Unknown aggregation "${aggregationName}" on ${ui5ListBaseMetadata.getName()}.`)
  }
  if (!metadata.multiple) {
    throw new Error(`Aggregation "${aggregationName}" has cardinality 0..1.`)
  }
  const previous = (aggregationName === 'items' ? getItems() : getAggregationValue(aggregationName)) as unknown[]
  if (aggregationName === 'items') {
    removeAllItems()
  }
  else if (aggregationName === 'customData') {
    removeAllCustomData()
  }
  else if (aggregationName === 'dependents') {
    removeAllDependents()
  }
  else if (aggregationName === 'dragDropConfig') {
    dragDropConfig.value = []
    emit('update:dragDropConfig', [])
  }
  else {
    throw new Error(`Aggregation '${aggregationName}' is not supported by ${ui5ListBaseMetadata.getName()}.`)
  }
  return previous
}
function destroyAggregation(aggregationName: string, _suppressInvalidate = false): Ui5ListBasePublicApi {
  const metadata = ui5ListBaseMetadata.getManagedAggregation(aggregationName)
  if (!metadata) {
    throw new Error(`Unknown aggregation "${aggregationName}" on ${ui5ListBaseMetadata.getName()}.`)
  }
  if (aggregationName === 'customData')
    return destroyCustomData()
  if (aggregationName === 'dependents')
    return destroyDependents()
  if (metadata.multiple) {
    const values = aggregationName === 'items' ? getItems() : getAggregationValue(aggregationName)
    for (const child of Array.isArray(values) ? values : []) {
      const destroy = (child as { destroy?: unknown } | null)?.destroy
      if (typeof destroy === 'function')
        destroy.call(child)
    }
  }
  else {
    const child = getAggregationValue(aggregationName) as { destroy?: unknown } | null
    if (typeof child?.destroy === 'function')
      child.destroy()
  }
  if (metadata.multiple)
    removeAllAggregation(aggregationName, _suppressInvalidate)
  else
    setAggregationValue(aggregationName, null)
  return api
}
function removeChild(child: unknown, aggregationName: string, suppressInvalidate = false) {
  const metadata = ui5ListBaseMetadata.getManagedAggregation(aggregationName)
  if (!metadata)
    return
  if (metadata.multiple) {
    const index = indexOfAggregation(aggregationName, child)
    if (index >= 0)
      removeAggregation(aggregationName, index, suppressInvalidate)
    return
  }
  if (sameAggregationItem(getAggregationValue(aggregationName), child))
    setAggregationValue(aggregationName, null)
}
function indexOfAggregation(aggregationName: string, value: unknown): number {
  const metadata = ui5ListBaseMetadata.getManagedAggregation(aggregationName)
  if (!metadata) {
    throw new Error(`Unknown aggregation "${aggregationName}" on ${ui5ListBaseMetadata.getName()}.`)
  }
  if (!metadata.multiple)
    return getAggregationValue(aggregationName) != null ? -2 : -1
  if (aggregationName === 'items')
    return getItems().findIndex(item => sameAggregationItem(item, value))
  return (getAggregationValue(aggregationName) as unknown[]).findIndex(item => sameAggregationItem(item, value))
}
function getSelectedContextPaths(all = false) {
  if (!all || rememberSelections.value)
    return selectedContextPaths.value.slice()
  if (!getBindingInfo('items')) {
    return []
  }
  return [
    ...items.value.filter(item => selectedKeys.value.includes(item.id)).map(item => item.contextPath).filter((path): path is string => Boolean(path)),
    ...[...slottedItems.value.values()].filter(item => selectedKeys.value.includes(item.getId())).map(item => item.getBindingContextPath(getBindingInfo('items')?.model)).filter((path): path is string => Boolean(path)),
  ]
}
function getSelectedContexts(all = false) {
  const bindingInfo = getBindingInfo('items')
  if (!bindingInfo)
    return []
  const model = modelContext.getModel(bindingInfo.model) as (Ui5ListModel & { isA?: (name: string) => boolean }) | undefined
  if (!model)
    return []
  if (model.isA?.('sap.ui.model.odata.v2.ODataModel') && all && rememberSelections.value && model.getContext)
    return getSelectedContextPaths(true).map(path => model.getContext!(path))
  if (model.isA?.('sap.ui.model.odata.v4.ODataModel') && all && rememberSelections.value) {
    const binding = getBinding('items') as (Ui5BindingHandle & { getAllCurrentContexts?: () => Ui5ModelBindingContext[] }) | undefined
    const selectedPaths = getSelectedContextPaths(true)
    return (binding?.getAllCurrentContexts?.() ?? []).filter(context => selectedPaths.includes(context.getPath()))
  }
  const selectedItems = getItems().filter(item => selectedKeys.value.includes(getListItemKey(item)))
  if (model.isA?.('sap.ui.model.odata.v2.ODataModel') || model.isA?.('sap.ui.model.odata.v4.ODataModel')) {
    return selectedItems.map((item) => {
      if (isListItemControl(item))
        return item.getBindingContext(bindingInfo.model)
      return boundContextsByItem.get(toRaw(item)) ?? (item.contextPath && model.getContext?.(item.contextPath))
    }).filter((context): context is Ui5ModelBindingContext => Boolean(context))
  }
  const getContext = model?.getContext
  if (!getContext)
    return []
  if (all && rememberSelections.value) {
    return selectedContextPaths.value.map(path => getContext.call(model, path))
  }
  return selectedItems.map((item) => {
    if (isListItemControl(item))
      return item.getBindingContext(bindingInfo.model)
    return boundContextsByItem.get(toRaw(item)) ?? (item.contextPath ? getContext.call(model, item.contextPath) : undefined)
  }).filter((context): context is Ui5ModelBindingContext => Boolean(context))
}
function setSelectedContextPaths(paths: string[] = []) {
  selectedContextPaths.value = paths || []
}
function getRememberSelections() {
  return rememberSelections.value
}
function getIncludeItemInSelection() {
  return includeItemInSelection.value
}
function setIncludeItemInSelection(value: boolean) {
  if (typeof value !== 'boolean')
    throw new TypeError('includeItemInSelection must be a boolean.')
  if (value === includeItemInSelection.value)
    return api
  includeItemInSelection.value = value
  emit('update:includeItemInSelection', value)
  return api
}
function getModeAnimationOn() {
  return modeAnimationOn.value
}
function setModeAnimationOn(value: boolean) {
  if (typeof value !== 'boolean')
    throw new TypeError('modeAnimationOn must be a boolean.')
  if (value === modeAnimationOn.value)
    return api
  modeAnimationOn.value = value
  emit('update:modeAnimationOn', value)
  return api
}
function syncRememberSelections(remember: boolean) {
  rememberSelections.value = remember
  if (!remember)
    selectedContextPaths.value = []
}
function setRememberSelections(remember: boolean | null = true) {
  const nextValue = remember ?? true
  if (typeof nextValue !== 'boolean')
    throw new TypeError('rememberSelections must be a boolean.')
  const changed = nextValue !== rememberSelections.value
  syncRememberSelections(nextValue)
  if (changed)
    emit('update:rememberSelections', nextValue)
  return api
}
function setSelectedItem(item: Ui5ListBaseItem, selected = true, fireEvent = false) {
  const listItem = getItems().find(candidate => candidate === item || toRaw(candidate) === toRaw(item))
  if (!listItem)
    return api
  const itemId = getListItemKey(listItem)
  const isSlottedItem = isListItemControl(listItem) && slottedItems.value.get(itemId) === listItem
  if (!['MultiSelect', 'SingleSelect', 'SingleSelectLeft', 'SingleSelectMaster'].includes(currentMode.value))
    return api
  if (isListItemControl(listItem) && !listItem.isSelectable()) {
    if (fireEvent)
      fireSelectionChangeEvent([listItem])
    return api
  }
  let next = [...selectedKeys.value]
  if (currentMode.value === 'MultiSelect')
    next = selected ? [...next, itemId] : next.filter(key => key !== itemId)
  else if (['SingleSelect', 'SingleSelectLeft', 'SingleSelectMaster'].includes(currentMode.value))
    next = selected ? [itemId] : next.filter(key => key !== itemId)
  else
    return api
  if (isSlottedItem) {
    const previousSuppression = suppressSlottedSelectionUpdate
    suppressSlottedSelectionUpdate = true
    try {
      listItem.setSelected(selected)
      if (selected && currentMode.value !== 'MultiSelect')
        setOtherSlottedItemsSelected(listItem, false)
    }
    finally {
      suppressSlottedSelectionUpdate = previousSuppression
    }
  }
  publishSelection(next, listItem, false, false)
  if (fireEvent)
    fireSelectionChangeEvent([listItem])
  return api
}
function setSelectedItemById(itemId: string, selected = true) {
  const item = items.value.find(candidate => candidate.id === itemId) ?? slottedItems.value.get(itemId)
  if (item)
    setSelectedItem(item, selected)
  return api
}
function setMode(mode: Ui5ListMode | null = 'None') {
  const nextMode = mode ?? 'None'
  const supportedModes: Ui5ListMode[] = ['None', 'SingleSelect', 'SingleSelectLeft', 'SingleSelectMaster', 'MultiSelect', 'Delete']
  if (!supportedModes.includes(nextMode))
    throw new TypeError(`Invalid sap.m.ListMode: ${nextMode}`)
  if (currentMode.value !== nextMode) {
    const isSelectionMode = nextMode.includes('Select')
    if (!isSelectionMode || selectedKeys.value.length > 1)
      removeSelections(true)
    currentMode.value = nextMode
    emit('update:mode', nextMode)
  }
  return api
}
function getGrowing() {
  return growing.value
}
function getInset() {
  return inset.value
}
function setInset(value: boolean) {
  if (typeof value !== 'boolean')
    throw new TypeError('inset must be a boolean.')
  if (inset.value === value)
    return api
  inset.value = value
  emit('update:inset', value)
  return api
}
function getWidth() {
  return width.value
}
function setWidth(value: string) {
  if (typeof value !== 'string' || !isUi5CssSize(value))
    throw new Error(`"${String(value)}" is of type ${typeof value}, expected sap.ui.core.CSSSize for property "width" of sap.m.List#${id}`)
  if (width.value === value)
    return api
  width.value = value
  emit('update:width', value)
  return api
}
function getVisible() {
  return visible.value
}
function setVisible(value: boolean) {
  if (typeof value !== 'boolean')
    throw new TypeError('visible must be a boolean.')
  if (visible.value === value)
    return api
  visible.value = value
  emit('update:visible', value)
  return api
}
function getStyleClassNames(value: string) {
  return value.trim().split(/\s+/).filter(Boolean)
}
function addStyleClass(value: string) {
  for (const name of getStyleClassNames(value)) {
    if (!styleClasses.value.includes(name))
      styleClasses.value.push(name)
  }
  return api
}
function removeStyleClass(value: string) {
  const names = new Set(getStyleClassNames(value))
  styleClasses.value = styleClasses.value.filter(name => !names.has(name))
  return api
}
function hasStyleClass(value: string) {
  const names = getStyleClassNames(value)
  return names.length > 0 && names.every(name => styleClasses.value.includes(name))
}
function toggleStyleClass(value: string, add = !hasStyleClass(value)) {
  return add ? addStyleClass(value) : removeStyleClass(value)
}
function normalizeStringProperty(value: unknown): string | null {
  if (value == null)
    return null
  if (typeof value === 'string' || value instanceof String)
    return value as string
  return `${value}`
}
function normalizeStringArrayProperty(value: unknown): string[] {
  if (value == null)
    return []
  if (typeof value === 'string')
    return [value]
  if (!Array.isArray(value))
    throw new TypeError('fieldGroupIds must be a string array.')
  return value.map(item => typeof item === 'string' ? item : `${item}`)
}
function getHeaderText() {
  return headerText.value
}
function setHeaderText(value: string | null) {
  const nextValue = normalizeStringProperty(value)
  if (headerText.value === nextValue)
    return api
  headerText.value = nextValue
  emit('update:headerText', nextValue)
  return api
}
function getHeaderLevel() {
  return headerLevel.value
}
function setHeaderLevel(value: Ui5ListHeaderLevel) {
  const levels: Ui5ListHeaderLevel[] = ['Auto', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6']
  if (!levels.includes(value))
    throw new TypeError(`Invalid sap.ui.core.TitleLevel: ${value}`)
  if (headerLevel.value === value)
    return api
  headerLevel.value = value
  emit('update:headerLevel', value)
  return api
}
function getHeaderDesign() {
  return headerDesign.value
}
function setHeaderDesign(value: Ui5ListHeaderDesign) {
  if (value !== 'Standard' && value !== 'Plain')
    throw new TypeError(`Invalid sap.m.ListHeaderDesign: ${value}`)
  if (headerDesign.value === value)
    return api
  headerDesign.value = value
  emit('update:headerDesign', value)
  return api
}
function getKeyboardMode() {
  return keyboardMode.value
}
function setKeyboardMode(value: Ui5ListKeyboardMode) {
  if (value !== 'Navigation' && value !== 'Edit')
    throw new TypeError(`Invalid sap.m.ListKeyboardMode: ${value}`)
  if (keyboardMode.value === value)
    return api
  keyboardMode.value = value
  emit('update:keyboardMode', value)
  return api
}
function getFormsMode() {
  return formsMode.value
}
function setFormsMode(value: boolean) {
  if (typeof value !== 'boolean')
    throw new TypeError('formsMode must be a boolean.')
  if (formsMode.value === value)
    return api
  formsMode.value = value
  emit('update:formsMode', value)
  return api
}
function getMultiSelectMode() {
  return multiSelectMode.value
}
function setMultiSelectMode(value: Ui5ListMultiSelectMode) {
  const modes: Ui5ListMultiSelectMode[] = ['Default', 'ClearAll', 'SelectAll']
  if (!modes.includes(value))
    throw new TypeError(`Invalid sap.m.MultiSelectMode: ${value}`)
  if (multiSelectMode.value === value)
    return api
  multiSelectMode.value = value
  emit('update:multiSelectMode', value)
  return api
}
function getFooterText() {
  return footerText.value
}
function setFooterText(value: string | null) {
  const nextValue = normalizeStringProperty(value)
  if (footerText.value === nextValue)
    return api
  footerText.value = nextValue
  emit('update:footerText', nextValue)
  return api
}
function setGrowing(value: boolean) {
  if (props.treeMode) {
    console.error('sap.m.Tree does not support growing.')
    return api
  }
  const nextValue = Boolean(value)
  if (growing.value !== nextValue) {
    if (nextValue)
      visibleCount.value = items.value.length
    growing.value = nextValue
    emit('update:growing', nextValue)
  }
  return api
}
function getGrowingThreshold() {
  return growingThreshold.value
}
function setGrowingThreshold(value: number | null = 20) {
  if (props.treeMode) {
    console.error('sap.m.Tree does not support growing.')
    return api
  }
  const nextValue = value ?? 20
  if (typeof nextValue !== 'number' || (!Number.isNaN(nextValue) && Math.floor(nextValue) !== nextValue))
    throw new TypeError('growingThreshold must be an integer.')
  if (Object.is(growingThreshold.value, nextValue))
    return api
  growingThreshold.value = nextValue
  emit('update:growingThreshold', nextValue)
  return api
}
function getGrowingScrollToLoad() {
  return growingScrollToLoad.value
}
function setGrowingScrollToLoad(value: boolean) {
  if (props.treeMode) {
    console.error('sap.m.Tree does not support growing.')
    return api
  }
  if (typeof value !== 'boolean')
    throw new TypeError('growingScrollToLoad must be a boolean.')
  if (growingScrollToLoad.value === value)
    return api
  growingScrollToLoad.value = value
  emit('update:growingScrollToLoad', value)
  return api
}
function getGrowingDirection() {
  return growingDirection.value
}
function setGrowingDirection(value: Ui5ListGrowingDirection) {
  if (props.treeMode) {
    console.error('sap.m.Tree does not support growing.')
    return api
  }
  if (value !== 'Upwards' && value !== 'Downwards')
    throw new TypeError(`Invalid sap.m.ListGrowingDirection: ${value}`)
  if (growingDirection.value === value)
    return api
  growingDirection.value = value
  emit('update:growingDirection', value)
  return api
}
function getGrowingTriggerText() {
  return growingTriggerText.value
}
function setGrowingTriggerText(value: string | null) {
  if (props.treeMode) {
    console.error('sap.m.Tree does not support growing.')
    return api
  }
  const nextValue = normalizeStringProperty(value)
  if (growingTriggerText.value === nextValue)
    return api
  growingTriggerText.value = nextValue
  emit('update:growingTriggerText', nextValue)
  return api
}
function getShowUnread() {
  return showUnread.value
}
function updateBusyIndicator(value: boolean) {
  clearBusySectionAlignment()
  if (busyIndicatorTimer) {
    clearTimeout(busyIndicatorTimer)
    busyIndicatorTimer = undefined
  }
  busyIndicatorVisible.value = false
  if (!value || !enableBusyIndicator.value)
    return
  const delay = Math.max(0, busyIndicatorDelay.value)
  if (delay === 0) {
    busyIndicatorVisible.value = true
    alignBusyIndicatorToSection()
    return
  }
  busyIndicatorTimer = setTimeout(() => {
    busyIndicatorVisible.value = true
    busyIndicatorTimer = undefined
    alignBusyIndicatorToSection()
  }, delay)
}
function clearBusySectionAlignment() {
  busySectionObserver?.disconnect()
  busySectionObserver = undefined
  if (busyAnimationElement) {
    busyAnimationElement.style.removeProperty('position')
    busyAnimationElement.style.removeProperty('top')
    busyAnimationElement = null
  }
}
function alignBusyIndicatorToSection() {
  void nextTick(() => {
    const list = root.value
    const Observer = list?.ownerDocument.defaultView?.IntersectionObserver
    if (!list || !busy.value || !busyIndicatorVisible.value || !Observer)
      return
    const section = busySectionName
      ? list.ownerDocument.getElementById(`${id}-${busySectionName}`)
      : list
    const indicator = list.ownerDocument.getElementById(`${id}-busyIndicator`)
    const scrollRoot = getScrollableContainer(list)
    const animation = indicator?.firstElementChild as HTMLElement | null
    if (!section || !animation || !scrollRoot)
      return

    busyAnimationElement = animation
    const observer = new Observer((entries) => {
      observer.disconnect()
      if (busySectionObserver === observer)
        busySectionObserver = undefined
      const entry = entries.at(-1)
      if (!entry || entry.intersectionRatio <= 0 || entry.intersectionRatio >= 1 || !entry.rootBounds)
        return
      if (entry.intersectionRect.height >= entry.rootBounds.height) {
        animation.style.position = 'sticky'
      }
      else {
        const visibleRatio = entry.intersectionRatio
        animation.style.top = `${((entry.boundingClientRect.top < 0 ? 1 - visibleRatio : 0) + visibleRatio / 2) * 100}%`
      }
    }, { root: scrollRoot })
    busySectionObserver = observer
    observer.observe(section)
  })
}
function getBusy() {
  return busy.value
}
function getBlocked() {
  return blocked.value
}
function setBlocked(value: boolean, _blockedSection?: string) {
  if (typeof value !== 'boolean')
    throw new TypeError('blocked must be a boolean.')
  if (blocked.value === value)
    return api
  blocked.value = value
  emit('update:blocked', value)
  return api
}
function getTooltip(): NonNullable<Ui5ListBaseProps['tooltip']> | null {
  return tooltip.value ?? null
}
function setTooltip(value: Ui5ListBaseProps['tooltip']) {
  const nextValue = value ?? null
  if (Object.is(tooltip.value, nextValue))
    return api
  tooltip.value = nextValue
  emit('update:tooltip', nextValue)
  return api
}
function destroyTooltip() {
  return setTooltip(null)
}
function setBusy(value: boolean | null = false, _busySection?: string) {
  const nextBusy = Boolean(value)
  if (busy.value === nextBusy)
    return api
  const normalizedValue = value ?? false
  if (typeof normalizedValue !== 'boolean')
    throw new TypeError('busy must be a boolean.')
  const nextValue = normalizedValue
  busySectionName = nextValue ? _busySection : undefined
  busy.value = nextValue
  emit('update:busy', nextValue)
  updateBusyIndicator(nextValue)
  return api
}
function getBusyIndicatorDelay() {
  return busyIndicatorDelay.value
}
function setBusyIndicatorDelay(value: number | null = 1000) {
  const nextValue = value ?? 1000
  if (typeof nextValue !== 'number' || (!Number.isNaN(nextValue) && !Number.isInteger(nextValue)))
    throw new TypeError('busyIndicatorDelay must be an integer.')
  if (Object.is(busyIndicatorDelay.value, nextValue))
    return api
  busyIndicatorDelay.value = nextValue
  emit('update:busyIndicatorDelay', nextValue)
  return api
}
function getBusyIndicatorSize() {
  return busyIndicatorSize.value
}
function setBusyIndicatorSize(value: Ui5BusyIndicatorSize) {
  const supported: Ui5BusyIndicatorSize[] = ['Auto', 'Small', 'Medium', 'Large', 'Section']
  if (!supported.includes(value))
    throw new TypeError(`Invalid sap.ui.core.BusyIndicatorSize: ${value}`)
  if (busyIndicatorSize.value === value)
    return api
  busyIndicatorSize.value = value
  emit('update:busyIndicatorSize', value)
  return api
}
function getEnableBusyIndicator() {
  return enableBusyIndicator.value
}
function setEnableBusyIndicator(value: boolean) {
  const nextValue: unknown = value ?? true
  if (typeof nextValue !== 'boolean')
    throw new TypeError('enableBusyIndicator must be a boolean.')
  const changed = enableBusyIndicator.value !== nextValue
  enableBusyIndicator.value = nextValue
  updateBusyIndicator(false)
  if (changed)
    emit('update:enableBusyIndicator', nextValue)
  return api
}
function setShowUnread(value: boolean) {
  if (typeof value !== 'boolean')
    throw new TypeError('showUnread must be a boolean.')
  if (showUnread.value === value)
    return api
  showUnread.value = value
  emit('update:showUnread', showUnread.value)
  return api
}
function getShowNoData() {
  return showNoData.value
}
function setShowNoData(value: boolean) {
  if (typeof value !== 'boolean')
    throw new TypeError('showNoData must be a boolean.')
  if (showNoData.value === value)
    return api
  showNoData.value = value
  emit('update:showNoData', showNoData.value)
  return api
}
function getShowSeparators() {
  return showSeparators.value
}
function setShowSeparators(value: Ui5ListSeparators) {
  const supported: Ui5ListSeparators[] = ['All', 'Inner', 'None', 'Between']
  if (!supported.includes(value))
    throw new TypeError(`Invalid sap.m.ListSeparators: ${value}`)
  if (showSeparators.value === value)
    return api
  showSeparators.value = value
  emit('update:showSeparators', value)
  return api
}
function getItemActionCount() {
  return itemActionCount.value
}
function getEffectiveItemActionCount() {
  let count = itemActionCount.value
  if (count > 0 && useActionsForNavigation.value && getItems().some(hasNavigationAction))
    count--
  return Math.min(2, Math.max(-1, count))
}
function hasNavigationAction(item: Ui5ListBaseItem) {
  if (typeof item !== 'object' || item === null || !('getActions' in item) || typeof item.getActions !== 'function')
    return false
  return (item.getActions() as unknown[]).some((action: unknown) => {
    const actionNode = action as { type?: unknown, props?: Record<string, unknown>, getType?: () => string, getVisible?: () => boolean }
    if (actionNode.getType)
      return actionNode.getType() === 'Navigation' && actionNode.getVisible?.() !== false
    const component = typeof actionNode.type === 'object' && actionNode.type !== null
      ? actionNode.type as { name?: string, __name?: string }
      : undefined
    const componentName = component?.name ?? component?.__name
    return (componentName === 'Ui5ListItemAction' || componentName === 'ListItemAction')
      && actionNode.props?.type === 'Navigation'
      && actionNode.props.visible !== false
  })
}
function setItemActionCount(value: number | null = -1) {
  const nextValue = value ?? -1
  if (typeof nextValue !== 'number' || (!Number.isNaN(nextValue) && !Number.isInteger(nextValue)))
    throw new TypeError('itemActionCount must be an integer.')
  if (Object.is(itemActionCount.value, nextValue))
    return api
  itemActionCount.value = nextValue
  emit('update:itemActionCount', nextValue)
  return api
}
function getNoDataText(checkBusy = false) {
  if (checkBusy && busy.value)
    return ''
  if (noDataText.value)
    return noDataText.value
  return getUi5SapMMessage(localeLanguage.value, 'LIST_NO_DATA')
}
function setNoDataText(value: string | null) {
  const nextValue = normalizeStringProperty(value)
  if (noDataText.value === nextValue)
    return api
  noDataText.value = nextValue
  emit('update:noDataText', nextValue)
  return api
}
/** sap.m.TableRenderer#renderNoData: the no-data cell drops sapMListTblCellNoIllustratedMessage for an IllustratedMessage. */
function isIllustratedNoData() {
  // A slot passed on by a wrapping control (Ui5ResponsiveTable) arrives as fragments around the control.
  let value: unknown = getNoData()
  while (isVNode(value) && value.type === Fragment && Array.isArray(value.children)) {
    const nodes = (value.children as unknown[]).filter(child => isVNode(child) && child.type !== Comment)
    value = nodes.length === 1 ? nodes[0] : undefined
  }
  return isVNode(value) && value.type === Ui5IllustratedMessage
}
function getNoData(): Ui5ListNoData {
  if (noData.value !== undefined)
    return noData.value
  const slotNodes = slots.noData?.() ?? []
  if (slotNodes.length === 1)
    return slotNodes[0] as Ui5ListNoData
  return slotNodes.length ? h(Fragment, null, slotNodes) : null
}
function setNoData(value: Ui5ListNoData) {
  if (noData.value === value)
    return api
  noData.value = value
  emit('update:noData', value)
  return api
}
function destroyNoData() {
  return setNoData(null)
}
function getToolbarAggregation(value: Ui5ListToolbar | undefined, slotName: 'headerToolbar' | 'infoToolbar'): Ui5ListToolbar {
  if (value !== undefined)
    return value
  const slotNodes = slots[slotName]?.() ?? []
  if (slotNodes.length === 1)
    return slotNodes[0] ?? null
  return slotNodes.length ? h(Fragment, null, slotNodes) : null
}
function getHeaderToolbar() {
  return getToolbarAggregation(headerToolbar.value, 'headerToolbar')
}
function setHeaderToolbar(value: Ui5ListToolbar) {
  headerToolbar.value = value
  emit('update:headerToolbar', value)
  return api
}
function destroyHeaderToolbar() {
  return setHeaderToolbar(null)
}
function getInfoToolbar() {
  return getToolbarAggregation(infoToolbar.value, 'infoToolbar')
}
function setInfoToolbar(value: Ui5ListToolbar) {
  infoToolbar.value = value
  emit('update:infoToolbar', value)
  return api
}
function destroyInfoToolbar() {
  return setInfoToolbar(null)
}
function onListFocus(event: FocusEvent) {
  const rows = getFocusableRows()
  const target = event.target as HTMLElement
  if (itemsRoot.value?.contains(target)) {
    afterDummyTabIndex.value = -1
    afterDummyArea.value?.setAttribute('tabindex', '-1')
  }
  const row = target.closest<HTMLElement>(slots.itemControls ? '.sapMLIBFocusable' : '[data-list-index]')
  if (row) {
    const rowIndex = rows.indexOf(row)
    if (rowIndex >= 0)
      focusedIndex.value = rowIndex
  }
  if (target !== itemsRoot.value || !rows.length)
    return
  const index = Math.max(0, Math.min(rows.length - 1, focusedIndex.value))
  focusedIndex.value = index
  if (keyboardMode.value === 'Edit') {
    const tabbables = getTabbableElements()
    if (tabbables.length) {
      const relatedTarget = event.relatedTarget
      const isReverseEntry = formsMode.value
        && relatedTarget instanceof Node
        && Boolean(relatedTarget.compareDocumentPosition(itemsRoot.value) & Node.DOCUMENT_POSITION_PRECEDING)
      ;(isReverseEntry ? tabbables.at(-1) : tabbables[0])?.focus()
      return
    }
  }
  rows[index]?.focus()
}
function onAfterDummyFocus() {
  const rows = getFocusableRows()
  if (!rows.length)
    return
  const index = Math.max(0, Math.min(rows.length - 1, focusedIndex.value))
  focusedIndex.value = index
  if (keyboardMode.value === 'Edit') {
    const tabbables = getTabbableElements(rows[index])
    if (tabbables.length) {
      ;(formsMode.value ? tabbables.at(-1) : tabbables[0])?.focus()
      return
    }
  }
  rows[index].focus()
}
function getTabbableElements(container: HTMLElement | null = itemsRoot.value) {
  const elements = container?.querySelectorAll<HTMLElement>('a[href], area[href], button, input, select, textarea, iframe, object, embed, [contenteditable="true"], [tabindex]')
  return elements
    ? [...elements].filter(element => element.tabIndex >= 0
      && !element.hasAttribute('disabled')
      && !element.closest('[hidden], [aria-hidden="true"]'))
    : []
}
function onEditModeArrowKeydown(event: KeyboardEvent, row: HTMLElement | null) {
  if (event.defaultPrevented || keyboardMode.value !== 'Edit' || !row || (event.key !== 'ArrowDown' && event.key !== 'ArrowUp'))
    return false
  if (typeof HTMLTextAreaElement !== 'undefined' && event.target instanceof HTMLTextAreaElement)
    return false
  const rows = [...(itemsRoot.value?.querySelectorAll<HTMLElement>(':scope > .sapMLIBFocusable') ?? [])]
  const currentIndex = rows.indexOf(row)
  if (currentIndex < 0)
    return false
  const direction = event.key === 'ArrowDown' ? 1 : -1
  let nextRow = rows[currentIndex + direction]
  while (nextRow?.classList.contains('sapMGHLI'))
    nextRow = rows[rows.indexOf(nextRow) + direction]
  if (!nextRow)
    return true
  const focusPosition = getTabbableElements(row).indexOf(event.target as HTMLElement)
  const nextTabbables = getTabbableElements(nextRow)
  const nextTarget = nextTabbables[focusPosition] ?? nextTabbables.at(-1)
  if (nextTarget) {
    nextTarget.focus()
    if (typeof (nextTarget as HTMLInputElement).select === 'function')
      (nextTarget as HTMLInputElement).select()
  }
  else {
    nextRow.focus()
  }
  event.preventDefault()
  return true
}
function isListItemSelected(item: Ui5ListBaseItem) {
  return isListItemControl(item) ? item.getSelected() : selectedKeys.value.includes(item.id)
}
function isListItemSelectable(item: Ui5ListBaseItem) {
  return isListItemControl(item) ? item.isSelectable() : item.enabled !== false && item.visible !== false
}
function prepareRangeSelection(item: Ui5ListBaseItem | undefined, event: KeyboardEvent) {
  const shouldClear = !event.shiftKey
    || event.ctrlKey
    || event.altKey
    || event.metaKey
    || event.key === 'F6'
    || event.code === 'Tab'
    || currentMode.value !== 'MultiSelect'
    || !item
    || !isListItemSelectable(item)
  if (shouldClear) {
    rangeSelection = null
    return
  }
  const visibleItems = getVisibleItems()
  if (!visibleItems.some(isListItemSelected))
    return
  if (!rangeSelection) {
    const itemIndex = visibleItems.indexOf(item)
    if (itemIndex >= 0)
      rangeSelection = { index: itemIndex, selected: isListItemSelected(item) }
  }
}
function extendRangeSelection(item: Ui5ListBaseItem, direction: number, event: KeyboardEvent) {
  const range = rangeSelection
  const visibleItems = getVisibleItems()
  const itemIndex = visibleItems.indexOf(item)
  let itemToSelect = visibleItems[itemIndex + direction]
  if (!range || itemIndex < 0)
    return
  if (!itemToSelect) {
    rangeSelection = null
    return
  }
  let selected = isListItemSelected(itemToSelect)
  if (range.direction !== undefined && range.direction !== direction) {
    if (range.index !== itemIndex) {
      itemToSelect = item
      selected = isListItemSelected(itemToSelect)
      if (range.selected && selected) {
        setSelectedItem(itemToSelect, false, true)
        event.preventDefault()
        return
      }
    }
    else {
      range.direction = direction
    }
  }
  else if (range.direction === undefined) {
    range.direction = direction
  }
  if (range.selected !== selected && isListItemSelectable(itemToSelect))
    setSelectedItem(itemToSelect, range.selected, true)
  event.preventDefault()
}
function onKeyup(event: KeyboardEvent) {
  if (event.key === 'Shift')
    rangeSelection = null
}
/**
 * sap.m.Table keyboard navigation (Table#setNavigationItems + _onItemNavigationBeforeFocus on a table-mode ItemNavigation):
 * the navigation items are the rows (.sapMListTblRow/.sapMGHLI) and their focusable cells, grouped per row. Left/Right stay
 * in the row, Up/Down keep the column, Home/End jump between the first/last cell and the row (on a row: first/last row).
 */
let tableFocusColumn = 0
/** ListBase#onkeydown F7: the index of the last focused element inside the row, restored on the next F7. */
let tableFocusIndexOfItem: number | undefined
function getTableNavigationGroups(): HTMLElement[][] {
  const tableRoot = root.value?.querySelector('table')
  if (!tableRoot)
    return []
  const groups: HTMLElement[][] = []
  for (const element of tableRoot.querySelectorAll<HTMLElement>('.sapMListTblRow,.sapMGHLI,.sapMTblCellFocusable,.sapMTblItemNav')) {
    if (element.matches('.sapMListTblRow,.sapMGHLI') || !groups.length)
      groups.push([element])
    else
      groups.at(-1)!.push(element)
  }
  return groups
}
function focusTableNavigationItem(element: HTMLElement | undefined) {
  if (!element)
    return false
  element.focus()
  return true
}
function onTableGridKeydown(event: KeyboardEvent) {
  const target = event.target as HTMLElement
  // ListBase#onkeydown: Enter/F2 move from a focusable cell into its first tabbable content, F2 moves from the content back to the cell.
  if (!event.shiftKey && (event.key === 'Enter' || event.key === 'F2') && target.matches('.sapMTblCellFocusable')) {
    const content = [...target.querySelectorAll<HTMLElement>('[tabindex], a[href], button, input, select, textarea')].find(element => element.tabIndex >= 0 && !element.matches(':disabled'))
    if (content) {
      event.preventDefault()
      content.focus()
    }
    return true
  }
  if (event.key === 'F2' && !target.matches('.sapMLIBFocusable, .sapMTblCellFocusable')) {
    const container = target.closest<HTMLElement>('.sapMTblCellFocusable') ?? target.closest<HTMLElement>('.sapMLIBFocusable')
    if (container) {
      event.preventDefault()
      container.focus()
      return true
    }
    return false
  }
  if (event.code === 'F7' || event.key === 'F7') {
    const focusableRow = target.closest<HTMLElement>('.sapMLIBFocusable')
    if (!focusableRow)
      return false
    // $FocusableItem.find(':sapFocusable'): focusable elements inside the row itself (the pop-in sub row is not part of it).
    const focusables = [...focusableRow.querySelectorAll<HTMLElement>('[tabindex], a[href], button, input, select, textarea')].filter(element => !element.matches(':disabled'))
    if (target === focusableRow) {
      const next = tableFocusIndexOfItem === undefined
        ? focusables.find(element => element.tabIndex >= 0 && !element.matches('.sapMTblCellFocusable'))
        : focusables[tableFocusIndexOfItem]
      if (next) {
        event.preventDefault()
        next.focus()
      }
    }
    else {
      event.preventDefault()
      tableFocusIndexOfItem = focusables.indexOf(target)
      focusableRow.focus()
    }
    return true
  }
  if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key) || event.altKey || event.ctrlKey || event.metaKey)
    return false
  const groups = getTableNavigationGroups()
  const groupIndex = groups.findIndex(group => group.includes(target))
  if (groupIndex < 0)
    return false
  const group = groups[groupIndex]!
  const column = group.indexOf(target)
  const isRow = column === 0
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    // Up/Down keep the column; a group header row only has its row item, the column is remembered for the next move.
    if (column > 0 || !groups[groupIndex]![0]!.matches('.sapMGHLI'))
      tableFocusColumn = column
    const nextGroup = groups[Math.max(0, Math.min(groups.length - 1, groupIndex + (event.key === 'ArrowDown' ? 1 : -1)))]!
    const nextColumn = nextGroup[0]!.matches('.sapMGHLI') ? 0 : Math.min(tableFocusColumn, nextGroup.length - 1)
    event.preventDefault()
    if (nextGroup !== group || nextColumn !== column)
      focusTableNavigationItem(nextGroup[nextColumn])
    if (nextGroup[0]!.closest('tbody'))
      focusedIndex.value = Math.max(0, getFocusableRows().indexOf(nextGroup[0]!))
    return true
  }
  if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
    const forward = (event.key === 'ArrowRight') !== isRtl()
    const nextColumn = Math.max(0, Math.min(group.length - 1, column + (forward ? 1 : -1)))
    event.preventDefault()
    tableFocusColumn = nextColumn
    focusTableNavigationItem(group[nextColumn])
    return true
  }
  event.preventDefault()
  if (isRow) {
    // On a row: Home/End go to the first (header) and the last row.
    focusTableNavigationItem(event.key === 'Home' ? groups[0]?.[0] : groups.at(-1)?.[0])
  }
  else if (event.key === 'Home') {
    focusTableNavigationItem(column !== 1 ? group[1] : group[0])
  }
  else {
    focusTableNavigationItem(column === group.length - 1 ? group[0] : group.at(-1))
  }
  return true
}
function isRtl() {
  return typeof document !== 'undefined' && (root.value?.closest('[dir]')?.getAttribute('dir') ?? document.documentElement.dir) === 'rtl'
}
function onKeydown(event: KeyboardEvent) {
  if (props.treeMode && event.defaultPrevented)
    return
  if (event.key === 'Enter' && fieldGroupIds.value.length)
    triggerValidateFieldGroup(fieldGroupIds.value)
  if (props.tableMode && onTableGridKeydown(event))
    return
  const target = event.target as HTMLElement
  const rows = getFocusableRows()
  const row = target.closest<HTMLElement>(slots.itemControls ? '.sapMLIBFocusable' : '[data-list-index]')
  const index = row ? rows.indexOf(row) : -1
  const dataIndex = row?.dataset.listIndex
  const item: Ui5ListBaseItem | undefined = index < 0
    ? undefined
    : dataIndex !== undefined
      ? renderedItems.value[Number(dataIndex)]
      : row?.id ? slottedItems.value.get(row.id) : undefined
  const isItemTarget = Boolean(row && row === target)
  if (onEditModeArrowKeydown(event, row))
    return
  prepareRangeSelection(isItemTarget ? item : undefined, event)
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Home' || event.key === 'End') {
    if (!isItemTarget && target !== itemsRoot.value)
      return
    if (!rows.length)
      return
    event.preventDefault()
    if ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && isItemTarget && item && currentMode.value === 'MultiSelect' && event.shiftKey && !event.ctrlKey && !event.altKey && !event.metaKey)
      extendRangeSelection(item, event.key === 'ArrowDown' ? 1 : -1, event)
    const next = event.key === 'Home' ? 0 : event.key === 'End' ? rows.length - 1 : Math.max(0, Math.min(rows.length - 1, index + (event.key === 'ArrowDown' ? 1 : -1)))
    focusedIndex.value = next
    rows[next]?.focus()
  }
  else if (event.key === ' ' && isItemTarget && item && currentMode.value !== 'None') {
    event.preventDefault()
    toggleItem(item)
  }
  else if (event.key === 'Enter' && isItemTarget && item) {
    if (isListItemControl(item)) {
      onSlottedItemPress(item)
    }
    else if (currentMode.value === 'SingleSelectMaster' || includeItemInSelection.value) {
      toggleItem(item, true)
    }
    const itemType = isListItemControl(item) ? item.getEffectiveType() : item.type
    if (itemType && itemType !== 'Inactive') {
      event.preventDefault()
      if (!isListItemControl(item))
        fireItemPress(item, null)
    }
  }
  else if (event.key === 'Delete' && isItemTarget && item && currentMode.value === 'Delete') {
    event.preventDefault()
    fire('delete', { listItem: item })
  }
  else if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'a' && currentMode.value === 'MultiSelect' && isItemTarget) {
    event.preventDefault()
    if (event.shiftKey)
      removeSelections()
    else if (!allSelectableSelected.value)
      selectAll()
    else
      removeSelections()
  }
}
function setFieldGroupIds(ids: string[]) {
  fieldGroupIds.value = normalizeStringArrayProperty(ids)
  emit('update:fieldGroupIds', [...fieldGroupIds.value])
  return api
}
function normalizeAssociationTarget(target: Ui5AssociationTarget) {
  return typeof target === 'string' ? target : target.getId()
}
function addAriaLabelledBy(target: Ui5AssociationTarget) {
  ariaLabelledByIds.value.push(normalizeAssociationTarget(target))
  emit('update:ariaLabelledBy', [...ariaLabelledByIds.value])
  return api
}
function removeAriaLabelledBy(targetOrIndex: Ui5AssociationTarget | number) {
  const targetId = typeof targetOrIndex === 'number' ? null : normalizeAssociationTarget(targetOrIndex)
  const index = typeof targetOrIndex === 'number' ? targetOrIndex : ariaLabelledByIds.value.indexOf(targetId!)
  if (index >= 0 && index < ariaLabelledByIds.value.length) {
    const [removed] = ariaLabelledByIds.value.splice(index, 1)
    emit('update:ariaLabelledBy', [...ariaLabelledByIds.value])
    return removed!
  }
  return null
}
function removeAllAriaLabelledBy() {
  const removed = [...ariaLabelledByIds.value]
  if (removed.length) {
    ariaLabelledByIds.value = []
    emit('update:ariaLabelledBy', [])
  }
  return removed
}
function getFieldHelpDisplay() {
  return fieldHelpDisplay.value == null ? null : normalizeAssociationTarget(fieldHelpDisplay.value)
}
function setFieldHelpDisplay(value: Ui5AssociationTarget | null) {
  if (value != null && typeof value !== 'string' && (typeof value !== 'object' || typeof value.getId !== 'function'))
    throw new TypeError('sap.ui.core.Element fieldHelpDisplay must be an element, ID, or null')
  fieldHelpDisplay.value = value
  emit('update:fieldHelpDisplay', value)
  return api
}
function assertManagedAssociation(associationName: string) {
  const metadata = ui5ListBaseMetadata.getManagedAssociation(associationName)
  if (!metadata)
    throw new Error(`Unknown association "${associationName}" on ${ui5ListBaseMetadata.getName()}.`)
  if (associationName !== 'ariaLabelledBy' && associationName !== 'fieldHelpDisplay')
    throw new Error(`Association '${associationName}' is not supported by ${ui5ListBaseMetadata.getName()}.`)
  return metadata
}
function getAssociation(associationName: string, defaultForCreation?: null | string[]): string | string[] | null {
  const metadata = assertManagedAssociation(associationName)
  if (!metadata.multiple) {
    if (defaultForCreation !== undefined && defaultForCreation !== null)
      throw new TypeError(`Single association '${associationName}' only accepts null as a default value`)
    return getFieldHelpDisplay()
  }
  if (!ariaLabelledByIds.value.length && defaultForCreation !== undefined) {
    if (Array.isArray(defaultForCreation))
      ariaLabelledByIds.value = [...defaultForCreation]
    else
      return null
  }
  return [...ariaLabelledByIds.value]
}
function setAssociation(associationName: string, value: Ui5AssociationTarget | Ui5AssociationTarget[] | null, _suppressInvalidate = false) {
  const metadata = assertManagedAssociation(associationName)
  if (!metadata.multiple) {
    if (Array.isArray(value))
      throw new TypeError(`Single association '${associationName}' does not accept an array`)
    return setFieldHelpDisplay(value as Ui5AssociationTarget | null)
  }
  const targets = value == null ? [] : Array.isArray(value) ? value : [value]
  ariaLabelledByIds.value = targets.map(normalizeAssociationTarget)
  emit('update:ariaLabelledBy', [...ariaLabelledByIds.value])
  return api
}
function addAssociation(associationName: string, value: Ui5AssociationTarget, _suppressInvalidate = false) {
  const metadata = assertManagedAssociation(associationName)
  if (!metadata.multiple)
    return setFieldHelpDisplay(value)
  addAriaLabelledBy(value)
  return api
}
function removeAssociation(associationName: string, valueOrIndex: string | number | Ui5AssociationTarget, _suppressInvalidate = false) {
  const metadata = assertManagedAssociation(associationName)
  if (!metadata.multiple) {
    const existing = getFieldHelpDisplay()
    const targetId = typeof valueOrIndex === 'number' ? valueOrIndex === 0 ? existing : null : normalizeAssociationTarget(valueOrIndex)
    if (existing !== null && existing === targetId) {
      setFieldHelpDisplay(null)
      return existing
    }
    return null
  }
  return removeAriaLabelledBy(valueOrIndex)
}
function removeAllAssociation(associationName: string, _suppressInvalidate = false) {
  const metadata = assertManagedAssociation(associationName)
  if (!metadata.multiple) {
    const existing = getFieldHelpDisplay()
    if (existing !== null)
      setFieldHelpDisplay(null)
    return existing === null ? [] : [existing]
  }
  return removeAllAriaLabelledBy()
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
function data(value: Record<string, unknown> | null): Ui5ListBasePublicApi
function data(key: string, value: unknown, writeToDom?: boolean): Ui5ListBasePublicApi
function data(...args: unknown[]): Record<string, unknown> | unknown | null | Ui5ListBasePublicApi {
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
        setData(key, value)
      return api
    }
  }
  if ((args.length === 2 || args.length === 3) && typeof args[0] === 'string')
    return setData(args[0], args[1], args.length === 3 ? args[2] as boolean : false)
  throw new TypeError(`data() received invalid arguments for ListBase#${id}`)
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
  setLayoutData(null)
  if (current && typeof current === 'object') {
    const destroy = (toRaw(current) as { destroy?: () => unknown }).destroy
    destroy?.call(toRaw(current))
  }
  return api
}
function getDependents() {
  return [...dependents.value]
}
function publishDependents(values: unknown[]) {
  setDependentsValue(values)
  emit('update:dependents', [...dependents.value])
}
function addDependent(value: unknown) {
  const item = normalizeDependent(value)
  if (dependents.value.includes(item))
    return api
  publishDependents([...dependents.value, item])
  return api
}
function insertDependent(value: unknown, index: number) {
  const item = normalizeDependent(value)
  const next = dependents.value.filter(existing => existing !== item)
  next.splice(Math.max(0, Math.min(next.length, Math.trunc(index) || 0)), 0, item)
  publishDependents(next)
  return api
}
function normalizeDependent(value: unknown) {
  const item = value && typeof value === 'object' ? toRaw(value) : null
  if (!item)
    throw new TypeError(`Dependent for ListBase#${id} must be an object`)
  return item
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
  publishDependents(next)
  return removed ?? null
}
function removeAllDependents() {
  const removed = [...dependents.value]
  publishDependents([])
  return removed
}
function destroyDependents() {
  for (const dependent of removeAllDependents()) {
    const destroy = (dependent as { destroy?: () => unknown }).destroy
    destroy?.call(dependent)
  }
  return api
}
function getDragDropConfig() {
  return [...dragDropConfig.value]
}
function addDragDropConfig(value: unknown) {
  return addAggregation('dragDropConfig', value)
}
function insertDragDropConfig(value: unknown, index: number) {
  return insertAggregation('dragDropConfig', value, index)
}
function removeDragDropConfig(value: unknown | number) {
  return removeAggregation('dragDropConfig', value)
}
function removeAllDragDropConfig() {
  return removeAllAggregation('dragDropConfig')
}
function indexOfDragDropConfig(value: unknown) {
  return indexOfAggregation('dragDropConfig', value)
}
function destroyDragDropConfig() {
  return destroyAggregation('dragDropConfig')
}
function checkFieldGroupIds(value?: string | string[]) {
  const expected = typeof value === 'string' ? (value ? value.split(',') : []) : value
  if (Array.isArray(expected))
    return expected.every(id => fieldGroupIds.value.includes(id))
  return fieldGroupIds.value.length > 0
}
function triggerValidateFieldGroup(ids: string[]) {
  fireValidateFieldGroup({ fieldGroupIds: ids })
  return api
}
function fireValidateFieldGroup(input: { fieldGroupIds: string[] }) {
  const ids = Object.freeze([...input.fieldGroupIds])
  fire('validateFieldGroup', { fieldGroupIds: ids })
  return api
}
function onFieldGroupFocusout(event: FocusEvent) {
  if (itemsRoot.value && !itemsRoot.value.contains(event.relatedTarget as Node | null)) {
    afterDummyTabIndex.value = 0
    afterDummyArea.value?.setAttribute('tabindex', '0')
  }
  if (!fieldGroupIds.value.length)
    return
  const target = event.relatedTarget instanceof Element
    ? event.relatedTarget.closest<HTMLElement>('[data-ui5-field-group-ids]')
    : null
  const targetGroups = target?.dataset.ui5FieldGroupIds?.split(',') ?? []
  const leavingGroups = fieldGroupIds.value.filter(group => !targetGroups.includes(group))
  if (leavingGroups.length)
    triggerValidateFieldGroup(leavingGroups)
}
let growingExternal = false
function grow(itemCount = growingThreshold.value): Promise<void> | void {
  if (!itemsBound.value) {
    if (!growsItems.value || !hasMoreGrowingItems.value || growingExternal)
      return
    const growingInfo = { ...growingCounts.value }
    if (props.growingSource) {
      growingExternal = true
      fire('updateStarted', { reason: 'Growing', ...growingInfo })
      const { load } = props.growingSource
      fire('growingStarted', growingInfo)
      return Promise.resolve().then(() => load(growingInfo.actual, itemCount)).then(() => undefined, () => undefined).finally(() => {
        growingExternal = false
        fire('updateFinished', { reason: 'Growing', ...growingCounts.value })
        fire('growingFinished', { ...growingCounts.value })
      })
    }
    fire('updateStarted', { reason: 'Growing', ...growingInfo })
    fire('growingStarted', growingInfo)
    visibleCount.value = Math.min(growingInfo.total, growingInfo.actual + itemCount)
    fire('updateFinished', { reason: 'Growing', ...growingCounts.value })
    fire('growingFinished', { ...growingCounts.value })
    return
  }
  const active = aggregationBindings.get('items')
  const binding = active?.nativeBinding
  const current = items.value.length
  const total = binding?.getLength?.() ?? current
  if (!growing.value || !active || !binding || current >= total)
    return

  const requestedLength = Math.min(total, current + itemCount)
  const growingInfo = { actual: current, total }
  fire('updateStarted', { reason: 'Growing', ...growingInfo })
  fire('growingStarted', growingInfo)
  visibleCount.value = requestedLength

  const finishGrowing = (contexts: Ui5ModelBindingContext[]) => {
    if (binding !== active.nativeBinding)
      return
    setBoundItems(active, contexts, true)
    visibleCount.value = contexts.length
    const actual = contexts.length
    const updatedGrowingInfo = { actual, total: binding.getLength?.() ?? actual }
    fire('updateFinished', { reason: 'Growing', ...updatedGrowingInfo })
    fire('growingFinished', updatedGrowingInfo)
  }

  if (binding.requestContexts) {
    const version = ++active.requestVersion
    return binding.requestContexts(0, requestedLength).then((contexts) => {
      if (version === active.requestVersion)
        finishGrowing(contexts)
    }).catch(() => {
      if (version === active.requestVersion)
        finishGrowing(binding.getCurrentContexts?.() ?? [])
    })
  }

  const contexts = binding.getContexts?.(0, requestedLength) ?? binding.getCurrentContexts?.() ?? []
  finishGrowing(contexts.filter(Boolean))
}
function observeGrowingTrigger() {
  growingObserver?.disconnect()
  growingObserver = null
  const direction = growingDirection.value
  const trigger = direction === 'Upwards' ? growingStartTrigger.value : growingEndTrigger.value
  const scrollContainer = root.value ? getScrollableContainer(root.value) : null
  // GrowingEnablement#_updateTrigger: with scroll-to-load the trigger is hidden while the scroll container has scrollbars
  growingTriggerHidden.value = Boolean(growingScrollToLoad.value && scrollContainer && scrollContainer.scrollHeight > scrollContainer.clientHeight)
  if (!trigger || !growing.value || !growingScrollToLoad.value || typeof IntersectionObserver === 'undefined')
    return
  if (direction === 'Upwards' && !scrollContainer)
    return
  if (direction === 'Upwards' && scrollContainer && !upwardScrollInitialized.has(scrollContainer)) {
    scrollContainer.scrollTop = Math.max(0, scrollContainer.scrollHeight - scrollContainer.clientHeight)
    upwardScrollInitialized.add(scrollContainer)
  }
  growingObserver = new IntersectionObserver((entries) => {
    if (growingFromScroll || !entries.some(entry => entry.target === trigger && entry.isIntersecting))
      return
    // Without scrollbars the trigger stays visible and is pressed instead (ScrollDelegate only loads on scrolling)
    if (direction === 'Downwards' && !growingTriggerHidden.value)
      return
    growingFromScroll = true
    const previousScrollHeight = direction === 'Upwards' ? scrollContainer?.scrollHeight ?? 0 : 0
    void Promise.resolve(grow()).then(() => nextTick(() => {
      if (direction === 'Upwards' && scrollContainer)
        scrollContainer.scrollTop += scrollContainer.scrollHeight - previousScrollHeight
      growingFromScroll = false
      observeGrowingTrigger()
    }))
  // ScrollEnablement loads within 100px of the bottom (10px of the top when growing upwards)
  }, { root: scrollContainer, rootMargin: direction === 'Upwards' ? '10px 0px 0px 0px' : '0px 0px 100px 0px' })
  growingObserver.observe(trigger)
}
function getGrowingInfo() {
  if (!growing.value)
    return null
  const actual = getItems().length
  if (!itemsBound.value)
    return props.growingUnbound ? { ...growingCounts.value } : { actual, total: actual }
  return { actual, total: aggregationBindings.get('items')?.nativeBinding?.getLength?.() ?? actual }
}
function requestItems(itemCount?: number) {
  if (!growing.value || (itemCount !== undefined && itemCount <= 0))
    throw new Error('The prerequisites to use \'requestItems\' are not met. Please read the documentation for more details.')
  if (itemCount !== undefined && (typeof itemCount !== 'number' || (!Number.isNaN(itemCount) && Math.floor(itemCount) !== itemCount)))
    throw new TypeError('growingThreshold must be an integer.')
  if (!itemsBound.value && !props.growingUnbound)
    return
  grow(itemCount)
}
function getScrollableContainer(element: HTMLElement) {
  for (let parent = element.parentElement; parent && parent !== element.ownerDocument.body; parent = parent.parentElement) {
    const style = element.ownerDocument.defaultView?.getComputedStyle(parent)
    if (style && [style.overflowY, style.overflowX].some(overflow => ['auto', 'scroll', 'overlay'].includes(overflow)))
      return parent
  }
  const scrollingElement = element.ownerDocument.scrollingElement
  return scrollingElement && scrollingElement.scrollHeight > scrollingElement.clientHeight ? scrollingElement : null
}
async function scrollToIndex(index: number) {
  const rootElement = root.value
  if (!rootElement || !getScrollableContainer(rootElement))
    throw new Error()

  const rows = getFocusableRows()
  if (!rows.length)
    return

  const requestedIndex = typeof index !== 'number' || index < -1 ? 0 : index
  const targetIndex = requestedIndex === -1 || requestedIndex >= rows.length ? rows.length - 1 : requestedIndex
  const itemElement = rows[targetIndex]
  if (!itemElement)
    throw new Error()
  itemElement.scrollIntoView({ block: 'nearest' })
}
function getAccessibilityStates() {
  const hasItems = items.value.length > 0 || Boolean(itemsRoot.value?.querySelector(':scope > .sapMLIB:not(.sapMListNoData):not(.sapMListTblRowNoData)'))
  if (!hasItems)
    return ''

  let description = ''
  const listId = root.value?.id
  const isRequired = listId && [...(root.value?.ownerDocument.querySelectorAll<HTMLLabelElement>('label[for]') ?? [])]
    .some(label => label.htmlFor === listId && label.classList.contains('sapMLabelRequired'))
  if (isRequired)
    description += `${getUi5SapMMessage(localeLanguage.value, 'LIST_REQUIRED')} `

  if (currentMode.value === 'Delete') {
    description += `${getUi5SapMMessage(localeLanguage.value, 'LIST_DELETABLE')} . `
  }
  else if (props.ariaRole === 'list') {
    if (currentMode.value === 'MultiSelect')
      description += `${getUi5SapMMessage(localeLanguage.value, 'LIST_MULTISELECTABLE')} . `
    else if (currentMode.value !== 'None')
      description += `${getUi5SapMMessage(localeLanguage.value, 'LIST_SELECTABLE')} . `
  }

  if (aggregationBindings.get('items')?.nativeBinding?.isGrouped?.())
    description += `${getUi5SapMMessage(localeLanguage.value, 'LIST_GROUPED')} . `

  return description
}
function getAccessibilityInfo() {
  return { description: getAccessibilityStates().trim(), focusable: true }
}
function getAccessibilityType() {
  return getUi5SapMMessage(localeLanguage.value, props.treeMode ? 'ACC_CTR_TYPE_TREE' : 'ACC_CTR_TYPE_LIST')
}
function getMode() {
  return currentMode.value
}
function getSticky() {
  return [...sticky.value]
}
function setSticky(value: Ui5ListSticky[] | null = []) {
  const supported: Ui5ListSticky[] = ['HeaderToolbar', 'InfoToolbar', 'ColumnHeaders', 'GroupHeaders']
  const next = value ?? []
  if (!Array.isArray(next) || next.some(item => !supported.includes(item)))
    throw new TypeError('Invalid sap.m.Sticky value.')
  if (sticky.value.length === next.length && sticky.value.every((item, index) => item === next[index]))
    return api
  sticky.value = [...next]
  emit('update:sticky', getSticky())
  return api
}
function getFocusDomRef() {
  return itemsRoot.value
}
function focus(options?: FocusOptions & { targetInfo?: unknown }) {
  getFocusDomRef()?.focus(options)
}
function isFocusable() {
  const target = getFocusDomRef()
  if (!target || !target.isConnected || (target.tabIndex < 0 && !target.hasAttribute('tabindex')) || typeof window === 'undefined')
    return false
  if (target.closest('.sapUiHidden,[hidden],[aria-disabled="true"],[aria-busy="true"]'))
    return false
  const rect = target.getBoundingClientRect()
  if (rect.width <= 0 || rect.height <= 0 || rect.right <= 0 || rect.bottom <= 0 || rect.left >= window.innerWidth || rect.top >= window.innerHeight)
    return false
  let current: HTMLElement | null = target
  while (current) {
    const style = window.getComputedStyle(current)
    if (style.display === 'none' || style.visibility === 'hidden' || Number(style.opacity) === 0)
      return false
    current = current.parentElement
  }
  return true
}
function getParent() {
  const owner = props.getEventSource ? vueInstance?.parent?.parent : vueInstance?.parent
  const parent = owner?.exposed as { getMetadata?: unknown } | null | undefined
  return parent && typeof parent.getMetadata === 'function' ? parent : null
}
function getItemsContainerDomRef() {
  return itemsRoot.value
}
function getVisibleItems() {
  return getItems().filter(item => isListItemControl(item) ? item.getVisible() : item.visible !== false)
}
function getSize() {
  const visibleItems = getVisibleItems()
  const isGroupHeader = (item: Ui5ListBaseItem) => isListItemControl(item) && item.isGroupHeader?.() === true
  const excludesGroupHeaders = props.nestedGrouping || props.skipGroupHeaderFocus
  const countedItems = excludesGroupHeaders ? visibleItems.filter(item => !isGroupHeader(item)) : visibleItems
  const binding = aggregationBindings.get('items')?.nativeBinding
  let size = countedItems.length

  if (binding && growing.value && growingScrollToLoad.value) {
    size = binding.getLength?.() ?? size
    if (!excludesGroupHeaders && binding.isGrouped?.())
      size += visibleItems.filter(isGroupHeader).length
  }

  return size
}
function getFocusableRows() {
  const selector = slots.itemControls ? ':scope > .sapMLIBFocusable' : '[data-list-index]'
  const rows = itemsRoot.value?.querySelectorAll<HTMLElement>(selector)
  return rows
    ? [...rows].filter(row => !row.classList.contains('sapMListNoData') && !row.classList.contains('sapMListTblRowNoData') && !(props.skipGroupHeaderFocus && props.ariaRole === 'listbox' && row.classList.contains('sapMGHLI')))
    : []
}
function registerSlottedItem(item: Ui5ListBaseItemControl) {
  if (removedSlottedItemIds.value.has(item.getId()))
    return
  const next = new Map(slottedItems.value)
  next.set(item.getId(), item)
  slottedItems.value = next
  item.setParent?.(props.getEventSource?.() ?? api)
  if (item.getSelected() && !selectedKeys.value.includes(item.getId()))
    publishSelection([...selectedKeys.value, item.getId()], item, false, false)
  onSlottedItemBindingContextChange(item)
}
function syncSlottedItemOrder() {
  if (!slots.itemControls || !itemsRoot.value || slottedItems.value.size < 2)
    return
  const current = slottedItems.value
  const ordered = new Map<string, Ui5ListBaseItemControl>()
  for (const row of itemsRoot.value.children) {
    const item = current.get((row as HTMLElement).id)
    if (item)
      ordered.set(item.getId(), item)
  }
  for (const [id, item] of current) {
    if (!ordered.has(id))
      ordered.set(id, item)
  }
  const currentOrder = [...current.keys()]
  if ([...ordered.keys()].some((id, index) => id !== currentOrder[index]))
    slottedItems.value = ordered
}
function unregisterSlottedItem(item: Ui5ListBaseItemControl) {
  if (selectedKeys.value.includes(item.getId()))
    publishSelection(selectedKeys.value.filter(key => key !== item.getId()), item, false, false)
  const next = new Map(slottedItems.value)
  next.delete(item.getId())
  slottedItems.value = next
  if (item.getParent?.() === (props.getEventSource?.() ?? api))
    item.setParent?.(null)
}
function onSlottedItemSelected(item: Ui5ListBaseItemControl, selected: boolean) {
  if (suppressSlottedSelectionUpdate || !item.isSelectable())
    return
  toggleItem(item, selected)
}
function onSlottedItemBindingContextChange(item: Pick<Ui5ListBaseItemControl, 'getBindingContextPath' | 'getSelected' | 'isSelectable' | 'setSelected'>) {
  const bindingInfo = getBindingInfo('items')
  if (!bindingInfo || !itemsBound.value || !rememberSelections.value || !item.isSelectable())
    return
  const path = item.getBindingContextPath(bindingInfo.model)
  if (!path)
    return
  const shouldSelect = selectedContextPaths.value.includes(path)
  if (item.getSelected() !== shouldSelect)
    item.setSelected(shouldSelect)
}
function onSlottedItemPress(item: Ui5ListBaseItemControl) {
  if (!props.treeOwnsSelection && (currentMode.value === 'SingleSelectMaster' || includeItemInSelection.value))
    toggleItem(item)
  if (item.getEffectiveType() !== 'Inactive')
    fireItemPress(item, item)
}
function flattenSlotFragments(nodes: VNode[]): VNode[] {
  return nodes.flatMap((node) => {
    if (node.type !== Fragment || !Array.isArray(node.children))
      return [node]
    return flattenSlotFragments(node.children.filter((child): child is VNode => typeof child === 'object' && child !== null && 'type' in child))
  })
}
// Bound instead of a static attribute: a literal `//` inside the v-for row breaks vue-tsc's template scope.
const tableDeleteIcon = 'sap-icon://decline'
/** sap.m.Table pop-in rows follow their item row; rendered from script to keep the v-for scope. */
function renderTableRowAfter(item: Ui5ListItem, index: number): VNode {
  return h(Fragment, slots.tableRowAfter?.({
    item,
    index,
    selected: selectedKeys.value.includes(item.id),
    rowId: `${props.tableRowIdPrefix ?? `${id}-`}${item.id}`,
    press: (event: MouseEvent) => onPopinClick(event, item),
    hover: (hovered: boolean) => popinHoveredItemId.value = hovered ? item.id : (popinHoveredItemId.value === item.id ? null : popinHoveredItemId.value),
  }) ?? [])
}
/** sap.m.Table group header rows precede their first item row. */
function renderTableRowBefore(item: Ui5ListItem, index: number): VNode {
  return h(Fragment, slots.tableRowBefore?.({ item, index }) ?? [])
}
/** ListItemBaseRenderer#getAccessbilityPosition: list items (not group headers) carry their position. */
function isGroupHeaderNode(node: VNode) {
  const name = typeof node.type === 'object' ? (node.type as { name?: string, __name?: string }).name ?? (node.type as { __name?: string }).__name : undefined
  return Boolean(name && name.includes('GroupHeader'))
}
function renderSlottedItems(): VNode {
  const children = flattenSlotFragments(slots.itemControls?.() ?? [])
  // ListBase#getAccessbilityPosition counts the visible items only.
  const positioned = children.filter(child => typeof child.type !== 'symbol' && !isGroupHeaderNode(child) && child.props?.visible !== false && child.props?.visible !== 'false')
  return h(Fragment, null, children.map((child, index) => {
    if (typeof child.type === 'symbol')
      return child
    const childId = typeof child.props?.id === 'string' ? child.props.id : undefined
    const existingItem = childId ? slottedItems.value.get(childId) : [...slottedItems.value.values()][index]
    const itemId = childId ?? existingItem?.getId()
    if (itemId && removedSlottedItemIds.value.has(itemId))
      return null
    const selected = !props.treeOwnsSelection && itemId && existingItem
      ? selectedKeys.value.includes(itemId)
      : Boolean(child.props?.selected)
    const getCurrentItem = () => itemId
      ? slottedItems.value.get(itemId)
      : [...slottedItems.value.values()][index]
    const position = positioned.indexOf(child)
    const cloned = cloneVNode(child, {
      'selected': selected,
      // ListItemBaseRenderer#getAccessibilityState: role "listitem" has no aria-selected.
      'aria-selected': currentMode.value !== 'None' && props.ariaRole === 'listbox' ? String(selected) : undefined,
      ...(position >= 0 && props.ariaRole === 'list' ? { 'aria-posinset': position + 1, 'aria-setsize': positioned.length } : {}),
      'onUpdate:selected': (value: boolean) => {
        const currentItem = getCurrentItem()
        if (currentItem && !props.treeOwnsSelection)
          onSlottedItemSelected(currentItem, value)
      },
      'onPress': () => {
        const currentItem = getCurrentItem()
        if (currentItem)
          onSlottedItemPress(currentItem)
      },
      'onVnodeMounted': (vnode: VNode) => {
        const mountedItem = vnode.component?.exposed as Ui5ListBaseItemControl | undefined
        if (mountedItem)
          registerSlottedItem(mountedItem)
      },
      'onVnodeUnmounted': (vnode: VNode) => {
        const unmountedItem = vnode.component?.exposed as Ui5ListBaseItemControl | undefined
        if (unmountedItem)
          unregisterSlottedItem(unmountedItem)
      },
    }, true)
    return cloned
  }))
}
function hasVisibleSlottedItems() {
  const slotItems = flattenSlotFragments(slots.itemControls?.() ?? [])
  const registeredItems = [...slottedItems.value.values()]
  if (registeredItems.length === slotItems.length)
    return registeredItems.some(item => item.getVisible())
  return slotItems.some(item => item.props?.visible !== false)
}
function onSlottedItemClick(event: MouseEvent) {
  if (!slots.itemControls || props.treeOwnsSelection)
    return
  const target = event.target as HTMLElement
  if (target.closest('button,input,select,textarea,a,[contenteditable="true"]'))
    return
  const row = target.closest<HTMLElement>('.sapMLIBFocusable')
  if (row?.parentElement === itemsRoot.value)
    row.focus()
}
function onListSelectStart(event: Event) {
  if (!textSelectionAllowed.value) {
    event.preventDefault()
    event.stopPropagation()
  }
}
function onListMouseDown(event: MouseEvent) {
  if (event.shiftKey && rangeSelection && (event.target as HTMLElement).closest('[id*="-selectMulti"]'))
    event.preventDefault()
}
function allowTextSelection(allow: boolean) {
  textSelectionAllowed.value = Boolean(allow)
  return api
}
function getSelectedItem() {
  return selectedItems.value[0] ?? null
}
function prop(name: string): unknown
function prop(name: string, value: unknown): Ui5ListBasePublicApi | undefined
function prop(name: string, value?: unknown): unknown {
  const setting = ui5ListBaseMetadata.getAllSettings()[name]
  if (!setting)
    return undefined
  const hasValue = arguments.length > 1
  const suffix = name[0]!.toUpperCase() + name.slice(1)
  if (ui5ListBaseMetadata.getProperty(name)) {
    const accessor = (api as unknown as Record<string, unknown>)[`${hasValue ? 'set' : 'get'}${suffix}`]
    if (typeof accessor !== 'function')
      return undefined
    if (hasValue) {
      (accessor as (value: unknown) => unknown).call(api, value)
      return api
    }
    return (accessor as () => unknown).call(api)
  }
  if (ui5ListBaseMetadata.getManagedAggregation(name))
    return hasValue ? setAggregation(name, value) : getAggregation(name)
  if (ui5ListBaseMetadata.getManagedAssociation(name))
    return hasValue ? setAssociation(name, value as Ui5AssociationTarget | Ui5AssociationTarget[] | null) : getAssociation(name)
  return undefined
}
function applySettings(settings: Record<string, unknown> | null | undefined, _scope?: unknown) {
  if (settings == null || Object.keys(settings).length === 0)
    return api

  for (const [name, value] of Object.entries(settings)) {
    if (name === 'id')
      continue
    if (name === 'models') {
      if (!value || typeof value !== 'object')
        throw new TypeError('models must be a simple object')
      if ('getContext' in value || 'getProperty' in value) {
        setModel(value as Ui5ModelInstance)
      }
      else {
        for (const [modelName, model] of Object.entries(value))
          setModel(model as Ui5ModelInstance, modelName === 'undefined' ? undefined : modelName)
      }
      continue
    }
    if (name === 'bindingContexts') {
      if (!value || typeof value !== 'object')
        throw new TypeError('bindingContexts must be a simple object')
      if ('getPath' in value) {
        setBindingContext(value as Ui5ModelBindingContext)
      }
      else {
        for (const [modelName, context] of Object.entries(value))
          setBindingContext(context as Ui5ModelBindingContext, modelName === 'undefined' ? undefined : modelName)
      }
      continue
    }
    if (name === 'objectBindings') {
      if (typeof value === 'string' || (typeof value === 'object' && value !== null && 'path' in value)) {
        bindObject(value as Ui5BindingInput)
      }
      else if (value && typeof value === 'object') {
        for (const [modelName, binding] of Object.entries(value))
          bindObject({ ...(typeof binding === 'string' ? { path: binding } : binding), model: modelName === 'undefined' ? undefined : modelName })
      }
      else {
        throw new TypeError('objectBindings must be a string or simple object')
      }
      continue
    }

    if (ui5ListBaseMetadata.getAllProperties()[name]) {
      const property = ui5ListBaseMetadata.getAllProperties()[name]!
      if (property.bindable && value && typeof value === 'object' && ('path' in value || 'parts' in value || 'formatter' in value))
        bindProperty(name, value as Ui5BindingInput)
      else
        setProperty(name, value)
      continue
    }
    const aggregation = ui5ListBaseMetadata.getManagedAggregation(name)
    if (aggregation) {
      if (aggregation.multiple) {
        const addAll = (entries: unknown[]) => {
          for (const entry of entries) {
            if (Array.isArray(entry))
              addAll(entry)
            else
              addAggregation(name, entry)
          }
        }
        if (Array.isArray(value))
          addAll(value)
        else if (value != null)
          addAggregation(name, value)
      }
      else {
        if (Array.isArray(value) && value.length > 1)
          throw new Error(`Tried to add an array to the single aggregation '${name}'`)
        setAggregation(name, Array.isArray(value) ? value[0] ?? null : value)
      }
      continue
    }
    if (ui5ListBaseMetadata.getManagedAssociation(name)) {
      setAssociation(name, value as Ui5AssociationTarget | Ui5AssociationTarget[] | null)
      continue
    }
    if (ui5ListBaseMetadata.getAllEvents()[name]) {
      const registrations = typeof value === 'function' ? [[value]] : Array.isArray(value) && Array.isArray(value[0]) ? value : [value]
      for (const registration of registrations) {
        const args = Array.isArray(registration) ? registration : [registration]
        if (typeof args[0] === 'function')
          attachEvent(name, args[0] as Ui5ListBaseEventHandler, args[1])
        else if (args.length > 1 && typeof args[1] === 'function')
          attachEvent(name, args[0], args[1] as Ui5ListBaseEventHandler, args[2])
        else
          throw new TypeError(`Event setting '${name}' expects a handler or listener tuple`)
      }
      continue
    }
    if (!ui5ListBaseMetadata.hasSpecialSetting(name))
      throw new Error(`ManagedObject.apply: encountered unknown setting '${name}' for class '${ui5ListBaseMetadata.getName()}' (value:'${String(value)}')`)
  }
  return api
}
function getSelectedItems() {
  return [...selectedItems.value]
}
function setSlottedSelection(selected: boolean) {
  const previousSuppression = suppressSlottedSelectionUpdate
  suppressSlottedSelectionUpdate = true
  try {
    for (const item of slottedItems.value.values()) {
      if (item.isSelectable() && item.getSelected() !== selected)
        item.setSelected(selected)
    }
  }
  finally {
    suppressSlottedSelectionUpdate = previousSuppression
  }
}
let listBaseCloneSequence = 0
function clone(idSuffix?: string, localIds?: string[], options?: Record<string, unknown>): VNode {
  if (!vueInstance?.type)
    throw new Error('The Vue component type is unavailable for cloning.')

  const cloneChildren = options === undefined || options.cloneChildren === true
  const cloneBindings = options === undefined || options.cloneBindings === true
  const suffix = idSuffix || `clone-${++listBaseCloneSequence}`
  const cloneLocalIds = localIds ?? (cloneChildren
    ? [...findAggregatedObjects(true, undefined, true).flatMap((child) => {
        const getChildId = (child as { getId?: unknown }).getId
        return typeof getChildId === 'function' ? [(getChildId as () => string).call(child)] : []
      }), id]
    : [])
  const clonedMessageStrip = cloneChildren ? cloneAggregationValue(getAggregationValue('_messageStrip'), suffix, cloneLocalIds) as VNode | null : null
  const clonedProps: Record<string, unknown> = { id: `${id}-${suffix}` }
  const bindings: Array<{ name: string, aggregation: boolean, info: Ui5BindingInfo }> = []

  for (const name of Object.keys(ui5ListBaseMetadata.getAllProperties())) {
    const isBoundProperty = isBound(name)
    if (isBoundProperty && cloneBindings) {
      const info = getBindingInfo(name)
      if (info)
        bindings.push({ name, aggregation: false, info })
      continue
    }
    const value = getProperty(name)
    clonedProps[name] = Array.isArray(value) ? [...value] : value
  }

  for (const [name, metadata] of Object.entries(ui5ListBaseMetadata.getAllAggregations())) {
    const isBoundAggregation = isBound(name)
    if (isBoundAggregation && cloneBindings) {
      const info = getBindingInfo(name)
      if (info)
        bindings.push({ name, aggregation: true, info })
      continue
    }
    const value = cloneChildren ? getAggregationValue(name) : metadata.multiple ? [] : null
    clonedProps[name] = cloneChildren ? cloneAggregationValue(value, suffix, cloneLocalIds) : value
  }
  if (cloneChildren) {
    for (const name of Object.keys(ui5ListBaseMetadata.getAllAssociations())) {
      const value = getAssociation(name)
      clonedProps[name] = Array.isArray(value)
        ? value.map(target => remapLocalAssociation(target, suffix, cloneLocalIds))
        : remapLocalAssociation(value, suffix, cloneLocalIds)
    }
  }

  const cloneOptions = options ? Object.fromEntries(Object.entries(options).filter(([key]) => key !== 'cloneChildren' && key !== 'cloneBindings')) : {}
  if (cloneBindings || clonedMessageStrip) {
    clonedProps.onVnodeMounted = (vnode: VNode) => {
      const clonedApi = vnode.component?.exposed as Ui5ListBasePublicApi | null | undefined
      if (!clonedApi)
        return
      if (clonedMessageStrip)
        clonedApi.setAggregation('_messageStrip', clonedMessageStrip)
      if (!cloneBindings)
        return
      for (const [modelName, model] of modelContext.getOwnModels())
        clonedApi.setModel(model, modelName)
      for (const registration of eventDelegateRegistrations) {
        if (registration.delegate.bClone === true)
          clonedApi.addEventDelegate(registration.delegate, registration.listener)
      }
      for (const binding of bindings) {
        if (binding.aggregation && !cloneChildren)
          continue
        if (binding.aggregation)
          clonedApi.bindAggregation(binding.name, binding.info)
        else
          clonedApi.bindProperty(binding.name, binding.info)
      }
    }
  }
  return h(vueInstance.type, { ...clonedProps, ...cloneOptions, id: `${id}-${suffix}` }, cloneChildren ? slots : undefined)
}
function cloneAggregationValue(value: unknown, suffix: string, localIds?: string[]): unknown {
  if (Array.isArray(value))
    return value.map(item => cloneAggregationValue(item, suffix, localIds))
  if (!value || typeof value !== 'object')
    return value
  if (isVNode(value))
    return cloneVNode(value)
  const child = value as { clone?: (idSuffix?: string, localIds?: string[]) => unknown }
  if (typeof child.clone === 'function')
    return child.clone(suffix, localIds)
  return { ...value }
}
function destroy(_suppressInvalidate = false) {
  if (destroyed.value)
    return
  destroyed.value = true
  for (const name of Object.keys(ui5ListBaseMetadata.getAllAggregations()))
    destroyAggregation(name, true)
  for (const name of Object.keys(ui5ListBaseMetadata.getAllPrivateAggregations()))
    destroyAggregation(name, true)
  cleanupListBaseResources()
}
function remapLocalAssociation(value: string | null, suffix: string, localIds?: string[]): string | null {
  return value && localIds?.includes(value) ? `${value}-${suffix}` : value
}
function placeAt(reference: string | Element | { getDomRef: () => Element | null }, position: 'first' | 'last' | 'only' | number = 'last') {
  let target: Element | null
  if (typeof reference === 'string') {
    target = typeof document === 'undefined' ? null : document.getElementById(reference)
  }
  else if (typeof reference === 'object' && reference !== null && 'getDomRef' in reference && typeof reference.getDomRef === 'function') {
    target = reference.getDomRef()
  }
  else {
    target = reference as Element
  }

  const element = root.value
  if (!target || !element)
    throw new Error(`placeAt() requires a mounted list and an existing DOM target for Element ${ui5ListBaseMetadata.getName()}#${id}`)
  if (target === element || element.contains(target))
    throw new Error(`placeAt() target must not be the list or its descendant for Element ${ui5ListBaseMetadata.getName()}#${id}`)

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
    else if (typeof position === 'number' && Number.isInteger(position)) {
      const siblings = [...target.children].filter(child => child !== placed)
      target.insertBefore(placed, siblings[Math.max(0, Math.min(position, siblings.length))] ?? null)
    }
    else {
      target.appendChild(placed)
    }
  })
  return api
}
api = {
  getId: (suffix?: string) => suffix ? `${id}-${suffix}` : id,
  applySettings,
  isDestroyed: () => destroyed.value,
  getInterface: () => api,
  getOriginInfo: (_propertyName: string) => null,
  toString: () => `Element ${ui5ListBaseMetadata.getName()}#${id}`,
  prop,
  getIdForLabel: () => id,
  getDomRef: (suffix?: string) => suffix ? typeof document === 'undefined' ? null : document.getElementById(`${id}-${suffix}`) : root.value,
  destroy,
  clone,
  focus,
  isFocusable,
  getParent,
  placeAt,
  getMetadata: () => ui5ListBaseMetadata,
  isA: name => ui5ListBaseMetadata.isA(name),
  getProperty,
  setProperty,
  resetProperty,
  addStyleClass,
  removeStyleClass,
  toggleStyleClass,
  hasStyleClass,
  addEventDelegate,
  removeEventDelegate,
  attachBrowserEvent,
  detachBrowserEvent,
  findAggregatedObjects,
  findElements,
  getControlsByFieldGroupId,
  getControlsByFieldGroup,
  getModel: (modelName?: string) => modelContext.getModel(modelName),
  setModel,
  hasModel: (modelName?: string) => modelContext.hasModel(modelName),
  getOwnModels: () => modelContext.getOwnModels(),
  getBindingContext: (modelName?: string) => modelContext.getBindingContext(modelName),
  setBindingContext,
  getBindingContextPath: (modelName?: string) => modelContext.getBindingContext(modelName)?.getPath(),
  bindProperty,
  unbindProperty,
  bindAggregation,
  unbindAggregation,
  bindItems: (bindingInfo, template) => bindAggregation('items', bindingInfo, template),
  unbindItems: (suppressReset?: boolean) => unbindAggregation('items', suppressReset),
  getBinding,
  getBindingInfo,
  getBindingPath,
  isBound,
  bindObject,
  unbindObject,
  getObjectBinding,
  bindContext,
  unbindContext,
  bindElement,
  unbindElement,
  getElementBinding,
  getContextMenu,
  setContextMenu,
  destroyContextMenu: () => destroyAggregation('contextMenu', true),
  getFieldGroupIds: () => [...fieldGroupIds.value],
  setFieldGroupIds,
  checkFieldGroupIds,
  triggerValidateFieldGroup,
  fireValidateFieldGroup,
  attachEvent: createEventAttach(),
  attachEventOnce: createEventAttach(true),
  detachEvent,
  attachValidationSuccess: createNamedEventAttach('validationSuccess'),
  detachValidationSuccess: (handler, listener) => detachEvent('validationSuccess', handler, listener),
  fireValidationSuccess: parameters => fireEvent('validationSuccess', { ...parameters }),
  attachValidationError: createNamedEventAttach('validationError'),
  detachValidationError: (handler, listener) => detachEvent('validationError', handler, listener),
  fireValidationError: parameters => fireEvent('validationError', { ...parameters }),
  attachParseError: createNamedEventAttach('parseError'),
  detachParseError: (handler, listener) => detachEvent('parseError', handler, listener),
  fireParseError: parameters => fireEvent('parseError', { ...parameters }),
  attachFormatError: createNamedEventAttach('formatError'),
  detachFormatError: (handler, listener) => detachEvent('formatError', handler, listener),
  fireFormatError: parameters => fireEvent('formatError', { ...parameters }),
  attachModelContextChange: createNamedEventAttach('modelContextChange'),
  detachModelContextChange: (handler, listener) => detachEvent('modelContextChange', handler, listener),
  fireModelContextChange: parameters => fireEvent('modelContextChange', parameters ?? {}),
  attachSelect: createNamedEventAttach('select'),
  detachSelect: (handler, listener) => detachEvent('select', handler, listener),
  fireSelect: parameters => fireEvent('select', parameters),
  attachSelectionChange: createNamedEventAttach('selectionChange'),
  detachSelectionChange: (handler, listener) => detachEvent('selectionChange', handler, listener),
  fireSelectionChange: parameters => fireEvent('selectionChange', parameters),
  attachDelete: createNamedEventAttach('delete'),
  detachDelete: (handler, listener) => detachEvent('delete', handler, listener),
  fireDelete: parameters => fireEvent('delete', parameters),
  attachSwipe: createNamedEventAttach('swipe'),
  detachSwipe: (handler, listener) => detachEvent('swipe', handler, listener),
  fireSwipe: parameters => fireEvent('swipe', parameters),
  attachGrowingStarted: createNamedEventAttach('growingStarted'),
  detachGrowingStarted: (handler, listener) => detachEvent('growingStarted', handler, listener),
  fireGrowingStarted: parameters => fireEvent('growingStarted', parameters),
  attachGrowingFinished: createNamedEventAttach('growingFinished'),
  detachGrowingFinished: (handler, listener) => detachEvent('growingFinished', handler, listener),
  fireGrowingFinished: parameters => fireEvent('growingFinished', parameters),
  attachItemPress: createNamedEventAttach('itemPress'),
  detachItemPress: (handler, listener) => detachEvent('itemPress', handler, listener),
  fireItemPress: parameters => fireEvent('itemPress', parameters),
  attachBeforeOpenContextMenu: createNamedEventAttach('beforeOpenContextMenu'),
  detachBeforeOpenContextMenu: (handler, listener) => detachEvent('beforeOpenContextMenu', handler, listener),
  fireBeforeOpenContextMenu: parameters => fireEvent('beforeOpenContextMenu', parameters),
  attachItemActionPress: createNamedEventAttach('itemActionPress'),
  detachItemActionPress: (handler, listener) => detachEvent('itemActionPress', handler, listener),
  fireItemActionPress: parameters => fireEvent('itemActionPress', parameters),
  attachUpdateStarted: createNamedEventAttach('updateStarted'),
  detachUpdateStarted: (handler, listener) => detachEvent('updateStarted', handler, listener),
  fireUpdateStarted: parameters => fireEvent('updateStarted', parameters),
  attachUpdateFinished: createNamedEventAttach('updateFinished'),
  detachUpdateFinished: (handler, listener) => detachEvent('updateFinished', handler, listener),
  fireUpdateFinished: parameters => fireEvent('updateFinished', parameters),
  attachValidateFieldGroup: createNamedEventAttach('validateFieldGroup'),
  detachValidateFieldGroup: (handler, listener) => detachEvent('validateFieldGroup', handler, listener),
  getItems,
  getAggregation,
  setAggregation,
  addAggregation,
  insertAggregation,
  removeAggregation,
  removeAllAggregation,
  destroyAggregation,
  _removeChild: removeChild,
  indexOfAggregation,
  addItem,
  insertItem,
  removeItem,
  removeAllItems,
  destroyItems,
  indexOfItem,
  getSelectedItem,
  getSelectedItems,
  getSelectedContexts,
  getSelectedContextPaths,
  setSelectedContextPaths,
  getRememberSelections,
  setRememberSelections,
  getIncludeItemInSelection,
  setIncludeItemInSelection,
  getModeAnimationOn,
  setModeAnimationOn,
  setSelectedItem,
  setSelectedItemById,
  removeSelections,
  selectAll,
  getGrowingInfo,
  requestItems,
  scrollToIndex,
  getAccessibilityStates,
  getAccessibilityType,
  getAccessibilityInfo,
  allowTextSelection,
  getAriaLabelledBy: () => [...ariaLabelledByIds.value],
  addAriaLabelledBy,
  removeAriaLabelledBy,
  removeAllAriaLabelledBy,
  getFieldHelpDisplay,
  setFieldHelpDisplay,
  getAssociation,
  setAssociation,
  addAssociation,
  removeAssociation,
  removeAllAssociation,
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
  removeDragDropConfig,
  removeAllDragDropConfig,
  indexOfDragDropConfig,
  destroyDragDropConfig,
  getInset,
  setInset,
  getWidth,
  setWidth,
  getVisible,
  setVisible,
  getHeaderText,
  setHeaderText,
  getHeaderLevel,
  setHeaderLevel,
  getHeaderDesign,
  setHeaderDesign,
  getKeyboardMode,
  setKeyboardMode,
  getFormsMode,
  setFormsMode,
  getMultiSelectMode,
  setMultiSelectMode,
  getFooterText,
  setFooterText,
  getMode,
  setMode,
  getGrowing,
  setGrowing,
  getGrowingThreshold,
  setGrowingThreshold,
  getGrowingScrollToLoad,
  setGrowingScrollToLoad,
  getGrowingDirection,
  setGrowingDirection,
  getGrowingTriggerText,
  setGrowingTriggerText,
  getShowUnread,
  getBusy,
  isBusy: getBusy,
  setBusy,
  getBlocked,
  setBlocked,
  getTooltip,
  getTooltip_AsString: () => getTooltipAsString(getTooltip()),
  getTooltip_Text: () => getTooltipText(getTooltip()),
  setTooltip,
  destroyTooltip,
  getBusyIndicatorDelay,
  setBusyIndicatorDelay,
  getBusyIndicatorSize,
  setBusyIndicatorSize,
  setShowUnread,
  getEnableBusyIndicator,
  setEnableBusyIndicator,
  getShowNoData,
  setShowNoData,
  getShowSeparators,
  setShowSeparators,
  getNoDataText,
  setNoDataText,
  getNoData,
  setNoData,
  destroyNoData,
  getHeaderToolbar,
  setHeaderToolbar,
  destroyHeaderToolbar,
  getInfoToolbar,
  setInfoToolbar,
  destroyInfoToolbar,
  getItemActionCount,
  get bUseActionsForNavigation() { return useActionsForNavigation.value },
  set bUseActionsForNavigation(value: boolean) { useActionsForNavigation.value = Boolean(value) },
  setItemActionCount,
  getFocusDomRef,
  getItemsContainerDomRef,
  getVisibleItems,
  getSize,
  getSticky,
  setSticky,
  getSwipeDirection,
  setSwipeDirection,
  getSwipeContent,
  setSwipeContent,
  destroySwipeContent,
  getSwipedItem,
  swipeOut,
}
const apiProperties = api as unknown as Record<string, unknown>
for (const [propertyName, property] of Object.entries(ui5ListBaseMetadata.getAllProperties())) {
  const setterName = `set${propertyName[0]!.toUpperCase()}${propertyName.slice(1)}`
  const setter = apiProperties[setterName]
  if (typeof setter !== 'function')
    continue
  apiProperties[setterName] = (...args: unknown[]) => {
    if (args.length === 0)
      args.push(property.defaultValue)
    else
      args[0] ??= property.defaultValue
    return (setter as (this: Ui5ListBasePublicApi, ...args: unknown[]) => unknown).apply(api, args)
  }
}
withUi5ControlBase(api, ui5ListBaseMetadata, { instance: getCurrentInstance() })
defineExpose(Object.assign(api, {
  fireTreeToggleOpenState: (parameters: Record<string, unknown>) => fire('toggleOpenState', parameters),
}))
for (const item of customDataItems.value)
  item.setParent(api)
setManagedChildParent(layoutData.value, api, 'layoutData')
setManagedChildParent(contextMenu.value, api, 'contextMenu')
for (const dependent of dependents.value)
  setManagedChildParent(dependent, api, 'dependents')
provide(ui5ListBaseItemActionPressKey, {
  getItemActionCount: getEffectiveItemActionCount,
  itemActionPress: (action, listItem) => fire('itemActionPress', { action, listItem }),
})
provide(ui5ListBaseListItemContextKey, {
  getModelContext: () => modelContext,
  getItemsModelName: () => getBindingInfo('items')?.model,
  getMode: () => currentMode.value,
  getIncludeItemInSelection: () => includeItemInSelection.value,
  getShowUnread: () => showUnread.value,
  getAriaRole: () => props.ariaRole,
  getNestedGrouping: () => props.nestedGrouping,
  deleteItem: (itemId: string) => {
    const item = slottedItems.value.get(itemId)
    if (item)
      fire('delete', { listItem: item })
  },
  onItemBindingContextChange: onSlottedItemBindingContextChange,
})
</script>

<template>
  <div v-if="visible && !destroyed" :id="id" ref="root" v-bind="{ ...$attrs, ...customDataDomAttributes }" class="sapMList" :class="[`sapMListBG${props.backgroundDesign}`, stickyStyleValue > 0 && `sapMSticky${stickyStyleValue}`, { sapMListInsetBG: inset, sapMListBusy: busy, sapMListSwipable: !!getSwipeContent(), sapMSticky: stickyStyleValue > 0 }, styleClasses]" :style="{ width }" :title="getTooltipAsString(getTooltip()) || undefined" :aria-busy="busyStateTouched ? busy : undefined" :aria-disabled="busyStateTouched ? busy : undefined" :data-ui5-field-group-ids="fieldGroupIds.length ? fieldGroupIds.join(',') : undefined" @focusout="onFieldGroupFocusout" @selectstart="onListSelectStart" @mousedown="onListMouseDown" @pointerdown="onRootPointerDown" @pointerup="onRootPointerUp" @pointercancel="onRootPointerCancel">
    <VNodeRenderer v-if="messageStrip" :node="messageStrip" />
    <div v-if="!hasHeaderToolbar && (headerText || $slots.header)" :id="`${id}-header`" class="sapMListHdr sapMListHdrText" role="heading" :aria-level="headerLevel === 'Auto' ? undefined : Number(headerLevel.slice(1))">
      <slot name="header">
        {{ headerText }}
      </slot>
    </div>
    <Ui5IBarContextProvider v-if="hasHeaderToolbar" :value="headerToolbarContext">
      <VNodeRenderer v-if="headerToolbar" ref="headerToolbarRenderer" :node="headerToolbar" />
      <slot v-else name="headerToolbar" />
    </Ui5IBarContextProvider>
    <div v-if="hasInfoToolbar" class="sapMListInfoTBarContainer">
      <Ui5IBarContextProvider :value="infoToolbarContext">
        <VNodeRenderer v-if="infoToolbar" :node="infoToolbar" />
        <slot v-else name="infoToolbar" />
      </Ui5IBarContextProvider>
    </div>
    <!-- GrowingEnablement#render: -triggerList with the CustomListItem trigger (above the items when growing upwards) -->
    <div v-if="hasMoreGrowingItems && growingDirection === 'Upwards'" :id="`${id}-triggerList`" class="sapMListUl sapMGrowingList" :style="growingTriggerHidden ? { display: 'none' } : undefined">
      <div :id="`${id}-trigger`" class="sapMLIB sapMLIB-CTX sapMLIBShowSeparator sapMLIBTypeActive sapMLIBActionable sapMLIBHoverable sapMLIBFocusable sapMCLI" :class="{ sapMLIBActive: growingTriggerActive }" tabindex="0" role="button" :aria-labelledby="`${id}-triggerText`" :aria-describedby="`${id}-triggerMessage`" @click="grow()" @keydown="onGrowingTriggerKeydown" @keyup="onGrowingTriggerKeyup">
        <div :id="`${id}-trigger-content`" class="sapMLIBContent">
          <div class="sapMGrowingListTrigger">
            <div class="sapMSLIDiv sapMGrowingListTriggerText">
              <span :id="`${id}-triggerText`" class="sapMSLITitle">{{ growingTriggerTitle }}</span>
            </div>
            <div :id="`${id}-triggerInfo`" class="sapMGrowingListDescription sapMSLIDescription" style="display: block">
              {{ growingTriggerInfo }}
            </div>
            <div :id="`${id}-triggerMessage`" class="sapUiInvisibleText">
              {{ growingTriggerMessage }}
            </div>
          </div>
        </div>
      </div>
    </div>
    <span v-if="hasMoreGrowingItems && growingScrollToLoad && growingDirection === 'Upwards'" ref="growingStartTrigger" class="sapMListGrowingStart" aria-hidden="true" />
    <div :id="`${id}-before`" :class="{ sapMListDummyArea: isDesktopDevice() }" role="none" tabindex="-1" />
    <ul v-if="!props.tableMode" :id="`${id}-listUl`" ref="itemsRoot" class="sapMListItems sapMListUl" :class="[{ sapMListHasGrowing: hasMoreGrowingItems && !growingTriggerHidden }, getEffectiveItemActionCount() === -1 || currentMode !== 'Delete' ? `sapMListMode${currentMode}` : undefined, `sapMListShowSeparators${showSeparators}`, { sapMListHighlight: itemsNeedHighlight, sapMListNavigated: itemsNeedNavigated }, props.itemsContainerClass]" :style="props.itemsContainerStyle" :role="props.ariaRole" :tabindex="renderedItems.length || $slots.itemControls || showNoData ? 0 : undefined" :aria-labelledby="ariaLabelledBy" :aria-label="props.treeMode && !ariaLabelledBy ? id : undefined" :aria-describedby="[footerText ? `${id}-footer` : '', props.listAriaDescribedBy ?? (props.ariaRole === 'list' ? ensureUi5StaticInvisibleText('ui5-list-role-description', getUi5UploadSetMessage('LIST_ROLE_DESCRIPTION')) : '')].filter(Boolean).join(' ') || undefined" :aria-multiselectable="props.ariaRole !== 'list' && currentMode === 'MultiSelect' ? 'true' : undefined" @focus="onListFocus" @focusin="onListFocus" @keydown="onKeydown" @keyup="onKeyup" @click="onSlottedItemClick" @contextmenu="onListContextMenu">
      <template v-if="$slots.itemControls">
        <VNodeRenderer :node="renderSlottedItems()" />
      </template>
      <li v-for="(item, index) in renderedItems" :key="item.id" :data-list-index="index" :draggable="draggableItems || undefined" class="sapMLIB sapMLIB-CTX sapMLIBShowSeparator sapMLIBFocusable sapMSLI" :class="[`sapMLIBType${item.type ?? 'Inactive'}`, { sapMSLINoTitleAdapt: item.title && item.adaptTitleSize === false, sapMSLIWrapping: item.title && item.wrapping, sapMLIBActive: activeItemId === item.id, sapMLIBActionable: isDesktopDevice() && isDataItemActionable(item), sapMLIBHoverable: isDesktopDevice() && isDataItemActionable(item) && activeItemId !== item.id, sapMSLIWithDescription: item.title && item.description, sapMLIBSelected: currentMode !== 'None' && currentMode !== 'Delete' && selectedKeys.includes(item.id), sapMLIBUnread: showUnread && item.unread }]" :aria-selected="currentMode !== 'None' ? selectedKeys.includes(item.id) : undefined" tabindex="-1" :role="props.ariaRole === 'listbox' ? 'option' : 'listitem'" @click="onItemClick($event, item)">
        <Ui5CheckBox v-if="currentMode === 'MultiSelect'" :id="`${id}-${item.id}-selectMulti`" class="sapMLIBSelectM" :active-handling="false" :selected="selectedKeys.includes(item.id)" :enabled="item.enabled !== false" :aria-label="`Select ${item.title || item.id}`" @click.stop @update:selected="toggleItem(item, $event)" />
        <Ui5RadioButton v-else-if="currentMode === 'SingleSelectLeft'" :id="`${id}-${item.id}-selectSingle`" class="sapMLIBSelectS" :group-name="`${id}-selection`" :active-handling="false" :selected="selectedKeys.includes(item.id)" :enabled="item.enabled !== false" :aria-label="`Select ${item.title || item.id}`" @click.stop @update:selected="toggleItem(item, $event)" />
        <span v-if="showUnread && item.unread" class="sapMLIBUnreadIndicator" :aria-label="unreadText" />
        <slot name="item" :item="item" :index="index" :selected="selectedKeys.includes(item.id)">
          <div class="sapMLIBContent">
            <div class="sapMSLIDiv">
              <div :class="item.description && item.title ? 'sapMSLITitle' : 'sapMSLITitleOnly'">
                {{ item.title || item.id }}
              </div>
              <div v-if="item.description && item.title" class="sapMSLIDescription">
                {{ item.description }}
              </div>
            </div>
          </div>
        </slot>
        <Ui5RadioButton v-if="currentMode === 'SingleSelect'" :id="`${id}-${item.id}-selectSingle`" class="sapMLIBSelectS" :group-name="`${id}-selection`" :active-handling="false" :selected="selectedKeys.includes(item.id)" :enabled="item.enabled !== false" :aria-label="`Select ${item.title || item.id}`" @click.stop @update:selected="toggleItem(item, $event)" />
        <Ui5Button v-if="currentMode === 'Delete'" :id="`${id}-${item.id}-imgDel`" class="sapMLIBIconDel sapMLIBSelectD" type="Transparent" icon="sap-icon://decline" :tooltip="deleteText" @press="onDelete(item)" />
      </li>
      <VNodeRenderer v-if="props.noDataItem && showNoData && !getVisibleItems().length && !hasVisibleSlottedItems() && !busy" :node="props.noDataItem()" />
      <li v-else-if="showNoData && !getVisibleItems().length && !hasVisibleSlottedItems() && !busy" :id="`${id}-nodata`" :role="props.noDataAriaRole" :aria-level="props.treeMode ? 1 : undefined" class="sapMLIB sapMListNoData sapMLIBTypeInactive" :class="{ sapMLIBFocusable: isDesktopDevice() }" tabindex="-1">
        <div :id="`${id}-nodata-text`" class="sapMListNoDataText">
          <template v-if="typeof noData === 'string'">
            {{ noData }}
          </template>
          <VNodeRenderer v-else-if="noData" :node="noData" />
          <slot v-else-if="noData === undefined" name="noData">
            {{ getNoDataText() }}
          </slot>
          <template v-else>
            {{ getNoDataText() }}
          </template>
        </div>
      </li>
    </ul>
    <table
      v-else
      :id="`${id}-listUl`"
      ref="itemsRoot"
      class="sapMListTbl sapMListUl"
      :class="[`sapMListMode${currentMode}`, `sapMListShowSeparators${showSeparators}`, { sapMListHasGrowing: hasMoreGrowingItems && !growingTriggerHidden }]"
      :style="props.tableLayoutAuto ? { tableLayout: 'auto' } : undefined"
      role="grid"
      :aria-roledescription="props.tableAriaRoleDescription"
      :aria-colcount="props.tableAriaColCount"
      :aria-rowcount="props.tableAriaRowCount"
      tabindex="0"
      :aria-labelledby="ariaLabelledBy"
      :aria-describedby="footerText ? `${id}-footer` : undefined"
      :aria-multiselectable="currentMode === 'MultiSelect' ? 'true' : undefined"
      @focus="onListFocus"
      @focusin="onListFocus"
      @keydown="onKeydown"
      @keyup="onKeyup"
      @click="onSlottedItemClick"
      @contextmenu="onListContextMenu"
    >
      <thead class="sapMTableTHead">
        <tr v-if="props.tableHeaderHidden" :id="`${id}-tblHeader`" class="sapMListTblHeaderNone" role="row" aria-hidden="true">
          <th class="sapMTableTH sapMListTblHighlightCol" role="none" />
          <th v-if="currentMode === 'MultiSelect' || currentMode === 'SingleSelectLeft'" class="sapMTableTH sapMListTblSelCol" role="none" />
          <slot name="tableHeaderCells" :mode="currentMode" />
          <th v-if="currentMode === 'SingleSelect' || currentMode === 'Delete'" class="sapMTableTH sapMListTblSelCol" role="none" />
          <th v-if="props.tableDummyColumn === 'beforeNavigated'" class="sapMTableTH sapMListTblDummyCell" role="none" />
          <th class="sapMTableTH sapMListTblNavigatedCol" role="none" />
          <th v-if="props.tableDummyColumn === 'afterNavigated'" class="sapMTableTH sapMListTblDummyCell" role="none" />
        </tr>
        <tr v-else :id="`${id}-tblHeader`" class="sapMListTblRow sapMListTblHeader sapMLIBFocusable sapMTableRowCustomFocus" role="row" aria-rowindex="1" tabindex="-1">
          <th class="sapMTableTH sapMListTblHighlightCol" role="none" />
          <!-- TableRenderer ModeCol: multiSelectMode ClearAll renders the clear-all icon (Table#_getClearAllIcon, disabled without a selection). -->
          <th
            v-if="currentMode === 'MultiSelect' || currentMode === 'SingleSelectLeft'"
            :id="`${id}-tblHeadModeCol`"
            class="sapMTableTH sapMListTblSelCol"
            :class="{ sapMTableClearAll: currentMode === 'MultiSelect' && multiSelectMode === 'ClearAll' }"
            :title="currentMode === 'MultiSelect' && multiSelectMode === 'ClearAll' ? listBaseMessages.deselectAll : undefined"
            role="columnheader"
            @click="currentMode === 'MultiSelect' && multiSelectMode === 'ClearAll' && selectedKeys.length && removeSelections(false, true)"
          >
            <span
              v-if="currentMode === 'MultiSelect' && multiSelectMode === 'ClearAll'"
              :id="`${id}-clearSelection`"
              class="sapUiIcon sapUiIconMirrorInRTL"
              :class="{ sapMTableDisableClearAll: !selectedKeys.length }"
              :data-sap-ui-icon-content="sapIconRegistry['clear-all']!.content"
              role="presentation"
              aria-hidden="true"
              style="font-family: SAP-icons;"
            />
            <Ui5CheckBox v-if="currentMode === 'MultiSelect' && multiSelectMode !== 'ClearAll'" :id="`${id}-sa`" class="sapMLIBSelectM" :active-handling="false" :selected="renderedItems.length > 0 && renderedItems.every(item => selectedKeys.includes(item.id))" :aria-label="listBaseMessages.selectAll" @update:selected="$event ? selectAll(true) : removeSelections(false, true)" />
          </th>
          <slot name="tableHeaderCells" :mode="currentMode" />
          <th v-if="currentMode === 'SingleSelect' || currentMode === 'Delete'" class="sapMTableTH sapMListTblSelCol" role="none" />
          <th v-if="props.tableDummyColumn === 'beforeNavigated'" class="sapMTableTH sapMListTblDummyCell" role="none" />
          <th class="sapMTableTH sapMListTblNavigatedCol" role="none" />
          <th v-if="props.tableDummyColumn === 'afterNavigated'" class="sapMTableTH sapMListTblDummyCell" role="none" />
        </tr>
      </thead>
      <tbody class="sapMListItems sapMTableTBody" :class="{ sapMListTblHasPopin: props.tableHasPopin }">
        <template v-if="$slots.itemControls">
          <VNodeRenderer :node="renderSlottedItems()" />
        </template>
        <template v-for="(item, index) in renderedItems" :key="item.id">
          <VNodeRenderer :node="renderTableRowBefore(item, index)" />
          <tr :id="`${props.tableRowIdPrefix ?? `${id}-`}${item.id}`" :data-list-index="index" :draggable="draggableItems || undefined" class="sapMLIB sapMLIB-CTX sapMLIBFocusable sapMLIBShowSeparator sapMListTblRow" :class="[`sapMLIBType${item.type ?? 'Inactive'}`, { sapMTableRowCustomFocus: props.tableHasPopin || !!props.tableDummyColumn, sapMPopinHovered: popinHoveredItemId === item.id, sapMLIBActive: activeItemId === item.id, sapMLIBActionable: isDesktopDevice() && isDataItemActionable(item), sapMLIBHoverable: isDesktopDevice() && isDataItemActionable(item) && activeItemId !== item.id, sapMLIBSelected: selectedKeys.includes(item.id), sapMListTblRowAlternate: props.tableAlternateRowColors }]" role="row" :aria-rowindex="props.tableAriaRowIndex ? props.tableAriaRowIndex(index) : index + 2" :aria-selected="currentMode !== 'None' ? selectedKeys.includes(item.id) : undefined" tabindex="-1" @mousedown="onRowMouseDown" @focusin="onRowFocusIn" @click="onItemClick($event, item)">
            <td class="sapMListTblHighlightCell" role="none" />
            <td v-if="currentMode === 'MultiSelect'" :id="`${props.tableRowIdPrefix ?? `${id}-`}${item.id}-ModeCell`" class="sapMListTblSelCol sapMTblCellFocusable" role="gridcell" aria-colindex="1" :aria-selected="selectedKeys.includes(item.id)" tabindex="-1">
              <Ui5CheckBox :id="`${id}-${item.id}-selectMulti`" class="sapMLIBSelectM" :active-handling="false" :selected="selectedKeys.includes(item.id)" :enabled="item.enabled !== false" :aria-label="`Select ${item.title || item.id}`" @click.stop @update:selected="toggleItem(item, $event)" />
            </td>
            <td v-else-if="currentMode === 'SingleSelectLeft'" :id="`${props.tableRowIdPrefix ?? `${id}-`}${item.id}-ModeCell`" class="sapMListTblSelCol sapMTblCellFocusable" role="gridcell" aria-colindex="1" :aria-selected="selectedKeys.includes(item.id)" tabindex="-1">
              <Ui5RadioButton :id="`${id}-${item.id}-selectSingle`" class="sapMLIBSelectS" :group-name="`${id}-selection`" :active-handling="false" :selected="selectedKeys.includes(item.id)" :enabled="item.enabled !== false" :aria-label="`Select ${item.title || item.id}`" @click.stop @update:selected="toggleItem(item, $event)" />
            </td>
            <slot name="tableCells" :item="item" :index="index" :selected="selectedKeys.includes(item.id)" />
            <td v-if="currentMode === 'SingleSelect'" :id="`${props.tableRowIdPrefix ?? `${id}-`}${item.id}-ModeCell`" class="sapMListTblSelCol sapMTblCellFocusable" role="gridcell" :aria-colindex="props.tableColumnCount + 1" :aria-selected="selectedKeys.includes(item.id)" tabindex="-1">
              <Ui5RadioButton :id="`${id}-${item.id}-selectSingle`" class="sapMLIBSelectS" :group-name="`${id}-selection`" :active-handling="false" :selected="selectedKeys.includes(item.id)" :enabled="item.enabled !== false" :aria-label="`Select ${item.title || item.id}`" @click.stop @update:selected="toggleItem(item, $event)" />
            </td>
            <td v-else-if="currentMode === 'Delete'" :id="`${props.tableRowIdPrefix ?? `${id}-`}${item.id}-ModeCell`" class="sapMListTblNavCol sapMTblCellFocusable" role="gridcell" :aria-colindex="props.tableColumnCount + 1" tabindex="-1" @click.stop>
              <Ui5Button class="sapMLIBDelete" type="Transparent" :icon="tableDeleteIcon" :aria-label="`Delete ${item.title || item.id}`" @press="onDelete(item)" />
            </td>
            <td v-if="props.tableDummyColumn === 'beforeNavigated'" class="sapMListTblDummyCell" role="none" />
            <td class="sapMListTblNavigatedCell" role="none" />
            <td v-if="props.tableDummyColumn === 'afterNavigated'" class="sapMListTblDummyCell" role="none" />
          </tr>
          <VNodeRenderer :node="renderTableRowAfter(item, index)" />
        </template>
        <tr v-if="showNoData && !getVisibleItems().length && !hasVisibleSlottedItems() && !busy" :id="`${id}-nodata`" class="sapMLIB sapMListTblRow sapMLIBTypeInactive sapMListTblRowNoData sapMLIBShowSeparator" :class="{ sapMLIBFocusable: isDesktopDevice() }" tabindex="-1">
          <td role="none" />
          <td :id="`${id}-nodata-text`" class="sapMListTblCell sapMListTblCellNoData" :class="{ sapMListTblCellNoIllustratedMessage: !isIllustratedNoData() }" :colspan="props.tableColumnCount + (currentMode === 'None' ? 0 : 1)">
            <template v-if="typeof noData === 'string'">
              {{ noData }}
            </template>
            <VNodeRenderer v-else-if="noData" :node="noData" />
            <slot v-else-if="noData === undefined" name="noData">
              {{ getNoDataText() }}
            </slot>
            <template v-else>
              {{ getNoDataText() }}
            </template>
          </td>
          <td v-if="props.tableDummyColumn === 'beforeNavigated'" role="none" />
          <td role="none" />
          <td v-if="props.tableDummyColumn === 'afterNavigated'" role="none" />
        </tr>
      </tbody>
      <tfoot v-if="$slots.tableFooterCells" class="sapMTableTFoot">
        <tr class="sapMListTblFooter" role="row" :aria-rowindex="props.tableAriaRowCount">
          <td class="sapMListTblHighlightCell" role="none" />
          <td v-if="currentMode === 'MultiSelect' || currentMode === 'SingleSelectLeft'" class="sapMListTblSelCol" role="none" />
          <slot name="tableFooterCells" />
          <td v-if="currentMode === 'SingleSelect' || currentMode === 'Delete'" class="sapMListTblSelCol" role="none" />
          <td v-if="props.tableDummyColumn === 'beforeNavigated'" class="sapMListTblDummyCell" role="none" />
          <td class="sapMListTblNavigatedCell" role="none" />
          <td v-if="props.tableDummyColumn === 'afterNavigated'" class="sapMListTblDummyCell" role="none" />
        </tr>
      </tfoot>
    </table>
    <slot v-if="props.tableMode" name="tableAfter" />
    <!-- UploadSetRenderer#renderNoData skips the after dummy area while its own no-data item shows. -->
    <div v-if="props.noDataItemKeepsAfterArea || !(props.noDataItem && showNoData && !getVisibleItems().length && !hasVisibleSlottedItems() && !busy)" :id="`${id}-after`" ref="afterDummyArea" :class="{ sapMListDummyArea: isDesktopDevice(), sapMListDummyAreaSticky: isDesktopDevice() }" role="none" :tabindex="afterDummyTabIndex" @focus="onAfterDummyFocus" />
    <div v-if="swipedItem && getSwipeContent()" :id="`${id}-swp`" ref="swipeContentRoot" class="sapMListSwp" :class="swipeClosing ? 'sapMListSwpOutAnim' : 'sapMListSwpInAnim'" :style="swipeContentStyle" @animationend="onSwipeAnimationEnd">
      <VNodeRenderer v-if="isVNode(swipeContent)" :node="swipeContent" />
      <slot v-else name="swipeContent" :item="swipedItem" :direction="getSwipeDirection()" />
    </div>
    <div v-if="blocked || busyIndicatorVisible" class="sapUiBlockLayer" :class="{ sapUiLocalBusy: busyIndicatorVisible }" :aria-busy="busyIndicatorVisible ? 'true' : undefined">
      <Ui5LocalBusyIndicator v-if="busyIndicatorVisible" :id="`${id}-busyIndicator`" :size="busyIndicatorSize" :label="listBaseMessages.loading" :value-text="listBaseMessages.loading" />
    </div>
    <div v-if="hasMoreGrowingItems && growingDirection === 'Downwards'" :id="`${id}-triggerList`" class="sapMListUl sapMGrowingList" :style="growingTriggerHidden ? { display: 'none' } : undefined">
      <div :id="`${id}-trigger`" ref="growingTrigger" class="sapMLIB sapMLIB-CTX sapMLIBShowSeparator sapMLIBTypeActive sapMLIBActionable sapMLIBHoverable sapMLIBFocusable sapMCLI" :class="{ sapMLIBActive: growingTriggerActive }" tabindex="0" role="button" :aria-labelledby="`${id}-triggerText`" :aria-describedby="`${id}-triggerMessage`" @click="grow()" @keydown="onGrowingTriggerKeydown" @keyup="onGrowingTriggerKeyup">
        <div :id="`${id}-trigger-content`" class="sapMLIBContent">
          <div class="sapMGrowingListTrigger">
            <div class="sapMSLIDiv sapMGrowingListTriggerText">
              <span :id="`${id}-triggerText`" class="sapMSLITitle">{{ growingTriggerTitle }}</span>
            </div>
            <div :id="`${id}-triggerInfo`" class="sapMGrowingListDescription sapMSLIDescription" style="display: block">
              {{ growingTriggerInfo }}
            </div>
            <div :id="`${id}-triggerMessage`" class="sapUiInvisibleText">
              {{ growingTriggerMessage }}
            </div>
          </div>
        </div>
      </div>
    </div>
    <span v-if="hasMoreGrowingItems && growingScrollToLoad && growingDirection === 'Downwards'" ref="growingEndTrigger" class="sapMListGrowingEnd" aria-hidden="true" />
    <footer v-if="footerText || $slots.footer" :id="`${id}-footer`" class="sapMListFtr">
      <slot name="footer">
        {{ footerText }}
      </slot>
    </footer>
  </div>
  <span v-else :id="`sap-ui-invisible-${id}`" class="sapUiHiddenPlaceholder" aria-hidden="true" />
</template>

<style>
/* sap.m library.css `.sapMList`: the list root is transparent; rows, headers and footers carry the list background. */
.sapMList {
  position: relative;
  box-sizing: border-box;
  margin: 0;
  padding: 0;
  z-index: 0;
}
.sapMListSwp {
  position: absolute;
  right: 0.5em;
  z-index: 1;
  display: flex;
  align-items: center;
  margin-top: -1px;
  overflow: hidden;
  pointer-events: auto;
}
.sapMListHdr:not(.sapMListHdrTBar),
.sapMListFtr {
  min-height: 2.75rem;
  padding: 0.75rem 1rem;
  box-sizing: border-box;
  background: var(--sapList_HeaderBackground);
  color: var(--sapList_HeaderTextColor);
  font-weight: 600;
}
.sapMListFtr {
  height: 2rem;
  min-height: 2rem;
  padding: 0 1rem;
  line-height: 2rem;
  background: var(--sapList_FooterBackground);
  color: var(--sapList_FooterTextColor);
  font-size: var(--sapFontSize);
  font-weight: 400;
}
.sapUiSizeCompact .sapMListFtr {
  padding-block: 0;
}
.sapMListHdrText {
  height: 3rem;
  min-height: 0;
  padding: 0 1rem;
  border-bottom: 1px solid var(--sapGroup_TitleBorderColor);
  background: var(--sapGroup_TitleBackground);
  color: var(--sapGroup_TitleTextColor);
  font-family: var(--sapFontHeaderFamily);
  font-size: 1rem;
  font-weight: 400;
  line-height: 3rem;
}
.sapMListHdr h1,
.sapMListHdr h2,
.sapMListHdr h3,
.sapMListHdr h4,
.sapMListHdr h5,
.sapMListHdr h6 {
  margin: 0;
  font: inherit;
}
.sapMListItems {
  margin: 0;
  padding: 0;
  list-style: none;
}
/* These list items keep the theme's own layout; :where() keeps the original .sapMLIB specificity so theme rules (e.g. .sapMListTblRow) still win. */
.sapMLIB:not(
  :where(
    .sapMGHLI,
    .sapMCLI,
    .sapFGLI,
    .sapMILI,
    .sapMObjLItem,
    .sapMListTblRow,
    .sapMMsgViewItem,
    .sapMMultiComboBoxItem,
    .sapMNLIB,
    .sapMUCNoDataPage
  )
) {
  position: relative;
  display: flex;
  min-height: 3rem;
  align-items: center;
  gap: 0.75rem;
  padding: 0.5rem 1rem;
  border-bottom: 1px solid var(--sapList_BorderColor);
  box-sizing: border-box;
  cursor: default;
}
/* sap_horizon overrides the base `.sapMSLI{height:3rem}` with `.sapMSLI{height:2.75rem}`. */
.sapMLIB:not(:where(.sapMMsgViewItem, .sapMMultiComboBoxItem)).sapMSLI {
  height: 2.75rem;
  min-height: 0;
  gap: 0;
  padding: 0 1rem;
}
.sapMLIB:not(.sapMMsgViewItem, .sapMMultiComboBoxItem).sapMSLI.sapMSLIThumbnail,
.sapMLIB:not(.sapMMsgViewItem, .sapMMultiComboBoxItem).sapMSLI.sapMSLINoIconInset,
.sapMLIB:not(.sapMMsgViewItem, .sapMMultiComboBoxItem).sapMSLI.sapMSLIWithDescription,
.sapMLIB:not(.sapMMsgViewItem, .sapMMultiComboBoxItem).sapMSLI.sapMSLINoTitleAdapt {
  height: 5rem;
}
.sapUiSizeCompact .sapMSLI.sapMSLIWithDescription > .sapMLIBSelectS,
.sapUiSizeCompact .sapMSLI.sapMSLIWithDescription > .sapMLIBSelectM,
.sapUiSizeCompact .sapMSLI.sapMSLIWrapping > .sapMLIBSelectS,
.sapUiSizeCompact .sapMSLI.sapMSLIWrapping > .sapMLIBSelectM {
  align-self: flex-start;
  margin-top: 0.725rem;
}
.sapMLIB:not(.sapMMsgViewItem, .sapMMultiComboBoxItem).sapMSLI > .sapMLIBContent {
  display: flex;
  align-items: center;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.sapMLIB:not(.sapMMsgViewItem, .sapMMultiComboBoxItem).sapMSLI .sapMSLIDiv {
  display: flex;
  flex: auto;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
  line-height: normal;
}
.sapMLIB:not(.sapMMsgViewItem, .sapMMultiComboBoxItem).sapMSLI.sapMSLIWithDescription > .sapMLIBContent > .sapMSLIDiv {
  flex-direction: column;
}
.sapMLIB:not(.sapMMsgViewItem, .sapMMultiComboBoxItem).sapMSLI .sapMSLITitle,
.sapMLIB:not(.sapMMsgViewItem, .sapMMultiComboBoxItem).sapMSLI .sapMSLITitleOnly,
.sapMLIB:not(.sapMMsgViewItem, .sapMMultiComboBoxItem).sapMSLI .sapMSLIDescription {
  flex: 1 1 auto;
  overflow: hidden;
  white-space: nowrap;
  text-overflow: ellipsis;
}
.sapMLIB:not(.sapMMsgViewItem, .sapMMultiComboBoxItem).sapMSLI .sapMSLITitle,
.sapMLIB:not(.sapMMsgViewItem, .sapMMultiComboBoxItem).sapMSLI .sapMSLITitleOnly {
  color: var(--sapList_TextColor);
  font-size: var(--sapFontLargeSize);
}
.sapMLIB:not(.sapMMsgViewItem, .sapMMultiComboBoxItem).sapMSLI .sapMSLIDescription {
  padding-top: 0.75rem;
  color: var(--sapContent_LabelColor);
  font-size: 0.875rem;
}
.sapMLIB:not(.sapMMsgViewItem, .sapMMultiComboBoxItem).sapMSLI.sapMLIBActive .sapMSLIDescription {
  color: var(--sapList_Active_TextColor);
}
.sapUiSizeCompact .sapMLIB:not(.sapMMsgViewItem, .sapMMultiComboBoxItem).sapMSLI {
  height: 2rem;
  padding-block: 0;
}
.sapUiSizeCompact .sapMLIB:not(.sapMMsgViewItem, .sapMMultiComboBoxItem).sapMSLI.sapMSLIWithDescription,
.sapUiSizeCompact .sapMLIB:not(.sapMMsgViewItem, .sapMMultiComboBoxItem).sapMSLI.sapMSLINoTitleAdapt {
  height: 5rem;
}
.sapUiSizeCompact .sapMLIB:not(.sapMMsgViewItem, .sapMMultiComboBoxItem).sapMSLI .sapMSLITitle,
.sapUiSizeCompact .sapMLIB:not(.sapMMsgViewItem, .sapMMultiComboBoxItem).sapMSLI .sapMSLITitleOnly {
  font-size: 0.875rem;
}
/* SAP `.sapMSLI.sapMSLIWrapping`, restated above the fixed list-item heights declared here. */
.sapMLIB:not(.sapMMsgViewItem, .sapMMultiComboBoxItem).sapMSLI.sapMSLIWrapping {
  height: auto;
  min-height: 3rem;
}
.sapUiSizeCompact .sapMLIB:not(.sapMMsgViewItem, .sapMMultiComboBoxItem).sapMSLI.sapMSLIWrapping {
  height: auto;
  min-height: 2rem;
}
.sapMLIB:not(.sapMMsgViewItem, .sapMMultiComboBoxItem).sapMSLI.sapMSLIWrapping .sapMSLITitle,
.sapMLIB:not(.sapMMsgViewItem, .sapMMultiComboBoxItem).sapMSLI.sapMSLIWrapping .sapMSLITitleOnly,
.sapMLIB:not(.sapMMsgViewItem, .sapMMultiComboBoxItem).sapMSLI.sapMSLIWrapping .sapMSLIDescription,
.sapMLIB:not(.sapMMsgViewItem, .sapMMultiComboBoxItem).sapMSLI.sapMSLIWrapping > .sapMLIBContent,
.sapMLIB:not(.sapMMsgViewItem, .sapMMultiComboBoxItem).sapMSLI.sapMSLIWrapping .sapMSLIDiv {
  white-space: normal;
  word-wrap: break-word;
}
/* SAP `.sapMTokenizerTokensPopup .sapMListUl > .sapMLIB.sapMSLIWrapping`, which the rules above would otherwise outrank. */
.sapMTokenizerTokensPopup .sapMListUl > .sapMLIB:not(.sapMMsgViewItem, .sapMMultiComboBoxItem).sapMSLI.sapMSLIWrapping {
  min-height: 2.5rem;
}
.sapUiSizeCompact
  .sapMTokenizerTokensPopup
  .sapMListUl
  > .sapMLIB:not(.sapMMsgViewItem, .sapMMultiComboBoxItem).sapMSLI.sapMSLIWrapping {
  min-height: 2rem;
}
.sapMLIBSelected {
  background: var(--sapList_SelectionBackgroundColor);
}
.sapMLIBUnread .sapMLIBTitle {
  font-weight: 700;
}
.sapMLIBTitle {
  flex: 1;
  min-width: 0;
}
.sapMLIBDescription {
  color: var(--sapContent_LabelColor);
}
.sapMLIBSelectM,
.sapMLIBSelectS {
  flex: 0 0 auto;
  margin-right: 0.75rem;
}
.sapMLIB > .sapMLIBSelectM:first-child,
.sapMLIB > .sapMLIBSelectS:first-child {
  margin-left: -0.8125rem;
}
.sapUiSizeCompact .sapMLIB > .sapMLIBSelectM:first-child,
.sapUiSizeCompact .sapMLIB > .sapMLIBSelectS:first-child {
  margin-left: -0.5rem;
}
.sapUiSizeCompact .sapMLIB > .sapMLIBSelectM + .sapMLIBTitle,
.sapUiSizeCompact .sapMLIB > .sapMLIBSelectS + .sapMLIBTitle {
  margin-left: -0.5rem;
}
.sapMLIBUnreadIndicator {
  width: 0.5rem;
  height: 0.5rem;
  border-radius: 50%;
  background: var(--sapInformativeColor);
}
.sapMListModeSingleSelect .sapMLIB,
.sapMListModeSingleSelectLeft .sapMLIB {
  cursor: pointer;
}
.sapUiSizeCompact
  .sapMLIB:not(
    :where(
      .sapMGHLI,
      .sapMCLI,
      .sapMILI,
      .sapMObjLItem,
      .sapMListTblRow,
      .sapMMsgViewItem,
      .sapMMultiComboBoxItem,
      .sapMNLIB
    )
  ) {
  min-height: 2rem;
  padding-block: 0.25rem;
}
.sapUiSizeCompact .sapMListHdr:not(.sapMListHdrTBar),
.sapUiSizeCompact .sapMListFtr {
  min-height: 2rem;
  padding-block: 0.375rem;
}
.sapUiSizeCompact .sapMListFtr {
  padding-block: 0;
}
.sapUiSizeCompact .sapMListHdrText {
  padding-block: 0;
}
</style>
