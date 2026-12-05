<script setup lang="ts">
import type { VNode } from 'vue'
import type { Ui5FilterBarAfterVariantLoadEvent, Ui5FilterBarDialogClosedEvent, Ui5FilterBarFilterChangeEvent, Ui5FilterBarItem, Ui5FilterBarProps, Ui5FilterBarSearchEvent, Ui5FilterBarSelectionEvent, Ui5FilterBarVariant } from './ui5FilterBar'
import type { Ui5AdaptFiltersControlOptions, Ui5AdaptFiltersResult, Ui5AdaptFiltersStandard } from './ui5FilterBarAdaptFilters'
import type { Ui5FilterBarMessageKey } from './ui5FilterBarMessages'
import { cloneVNode, computed, h, inject, nextTick, onBeforeUnmount, onBeforeUpdate, onMounted, onUpdated, ref, shallowRef, useId, watch, watchEffect } from 'vue'
import { ui5FormFieldLabelledBy } from './internal/ui5FormElementParts'
import { hideUi5ShortcutHint, ui5ShortcutHintHandlers, ui5ShortcutHintsEnabled } from './internal/ui5ShortcutHint'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import { ui5ValueHelpDialogContextKey } from './internal/ui5ValueHelpDialogContext'
import Ui5Button from './Ui5Button.vue'
import { isUi5PhoneDevice } from './ui5Device'
import { isUi5TabletDevice } from './ui5DeviceTablet'
import {
  isUi5FilterBarItemHidden,
  isUi5FilterBarItemVisible,
  UI5_FILTER_BAR_INTERNAL_GROUP,
  UI5_FILTER_BAR_MAX_FILTERS_BY_DEFAULT,
  ui5FilterBarAdvancedGroups,
  ui5FilterBarAdvancedSizeClass,
  ui5FilterBarContainerStyle,
  ui5FilterBarFlatItems,
  ui5FilterBarLabelId,
  ui5FilterBarNonAdvancedLayout,
  ui5FilterBarSpacerCount,
} from './ui5FilterBar'
import { getUi5FilterBarMessage } from './ui5FilterBarMessages'
import Ui5FilterGroupItem from './Ui5FilterGroupItem.vue'
import Ui5FilterItem from './Ui5FilterItem.vue'
import Ui5Label from './Ui5Label.vue'
import { ui5FilterBarAdaptFiltersDialog } from './ui5LazyComponents'
import Ui5OverflowToolbar from './Ui5OverflowToolbar.vue'
import Ui5Text from './Ui5Text.vue'
import Ui5Title from './Ui5Title.vue'
import Ui5ToolbarSeparator from './Ui5ToolbarSeparator.vue'
import Ui5ToolbarSpacer from './Ui5ToolbarSpacer.vue'
import { useUi5LazyComponent } from './useUi5LazyComponent'

/**
 * sap.ui.comp.filterbar.FilterBar (SAPUI5 1.153): the filters of a list report or value help, laid out by the
 * sap.ui.mdc FilterBarLayout (one line of label / field items with the Go, Clear, Restore and Adapt Filters buttons),
 * or, with useToolbar (the default), below a toolbar with the header, the variant management, the basic search and the
 * buttons. advancedMode renders the grouped columns of the value help dialog.
 *
 * Slots: default (Ui5FilterGroupItem / Ui5FilterItem, each with its filter control), basicSearch (a Ui5SearchField),
 * variantManagement (the toolbar variant management; without it the placeholder of the hidden SmartVariantManagement,
 * an invisible control, is rendered), content.
 */
const props = withDefaults(defineProps<Ui5FilterBarProps>(), {
  id: undefined,
  persistencyKey: '',
  advancedMode: false,
  expandAdvancedArea: false,
  searchEnabled: true,
  filterBarExpanded: true,
  considerGroupTitle: false,
  showAllFilters: false,
  showClearButton: false,
  showRestoreButton: true,
  showGoOnFB: true,
  showRestoreOnFB: false,
  showClearOnFB: false,
  showGoButton: null,
  deltaVariantMode: true,
  filterContainerWidth: '12rem',
  useToolbar: true,
  header: '',
  showFilterConfiguration: true,
  useSnapshot: undefined,
  isRunningInValueHelpDialog: false,
  disableSearchMatchesPatternWarning: false,
  headerLevel: 'Auto',
  getFiltersWithValues: null,
  fetchData: null,
  applyData: null,
  _searchText: undefined,
  _onFiltersPress: null,
  _standardVisibleFilters: null,
  _smart: false,
})
const emit = defineEmits<{
  'search': [payload: Ui5FilterBarSearchEvent]
  'clear': [payload: Ui5FilterBarSelectionEvent]
  'reset': [payload: Ui5FilterBarSelectionEvent]
  'cancel': []
  'filterChange': [payload: Ui5FilterBarFilterChangeEvent]
  'initialise': []
  'initialized': []
  'filtersDialogBeforeOpen': []
  'filtersDialogClosed': [payload: Ui5FilterBarDialogClosedEvent]
  'filtersDialogCancel': []
  'filtersDialogSearchForFilters': [payload: { newValue: string }]
  'assignedFiltersChanged': []
  'beforeVariantFetch': []
  'afterVariantLoad': [payload: Ui5FilterBarAfterVariantLoadEvent]
  'update:filterBarExpanded': [value: boolean]
  'update:showAllFilters': [value: boolean]
}>()
const slots = defineSlots<{
  default?: () => unknown
  basicSearch?: () => unknown
  variantManagement?: () => unknown
  content?: () => unknown
}>()

const generatedId = useId()
const id = computed(() => props.id || `ui5-filter-bar-${generatedId}`)
const isPhone = typeof navigator !== 'undefined' && isUi5PhoneDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints > 0)
const isTablet = typeof navigator !== 'undefined' && isUi5TabletDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints > 0)
function text(key: Ui5FilterBarMessageKey, ...args: Array<string | number>) {
  return getUi5FilterBarMessage(key).replace(/\{(\d+)\}/g, (_match, index: string) => String(args[Number(index)] ?? ''))
}

/** filterBarExpanded (FilterBar#init collapses it on tablets and phones). */
const expanded = ref(isPhone || isTablet ? false : props.filterBarExpanded)
watch(() => props.filterBarExpanded, value => expanded.value = value)
const showAll = ref(props.showAllFilters)
const showAllInitial = ref(true)
watch(() => props.showAllFilters, (value) => {
  showAll.value = value
  showAllInitial.value = false
})
/**
 * Visibility changes from the Adapt Filters dialog (FilterGroupItem#setVisibleInFilterBar), by filter name, with the
 * item's visibleInFilterBar property at that time: a later change of the property wins over the dialog.
 */
const visibilityOverrides = shallowRef<Record<string, { value: boolean, prop: boolean }>>({})
/** The filter order chosen in the Adapt Filters dialog, with the slot order at that time (a new slot order wins). */
const orderOverride = shallowRef<{ order: string[], slotOrder: string[] } | null>(null)

function prop(node: VNode, name: string): unknown {
  const p = (node.props ?? {}) as Record<string, unknown>
  if (name in p)
    return p[name]
  const kebab = name.replace(/[A-Z]/g, letter => `-${letter.toLowerCase()}`)
  return p[kebab]
}
function bool(node: VNode, name: string, fallback: boolean): boolean {
  const value = prop(node, name)
  if (value === undefined || value === null)
    return fallback
  return value !== false && value !== 'false'
}
function str(node: VNode, name: string): string | null {
  const value = prop(node, name)
  return typeof value === 'string' ? value : null
}

/**
 * Bumped before each re-render: slot content is not reactive, so the computeds that read the slots depend on it and
 * are re-evaluated with the new slot content (they are only evaluated during rendering).
 */
const slotVersion = ref(0)
onBeforeUpdate(() => {
  slotVersion.value++
  dropStaleOverrides()
})
/** The FilterGroupItem / FilterItem nodes of the default slot. */
function itemNodes(): VNode[] {
  void slotVersion.value
  return ui5SlotChildren(slots.default?.()).filter(node => node.type === Ui5FilterGroupItem || node.type === Ui5FilterItem)
}
function controlNode(node: VNode): VNode | undefined {
  const children = node.children as Record<string, (() => unknown) | undefined> | null | undefined
  return ui5SlotChildren(children?.default?.())[0]
}
function nodeName(node: VNode, index: number) {
  return str(node, 'name') ?? `filter${index}`
}
const nodesByName = computed(() => new Map(itemNodes().map((node, index) => [nodeName(node, index), node])))
/** FilterBar#addFilterGroupItem / #addFilterItem: the filters, the FilterItems in the internal group. */
const allItems = computed<Ui5FilterBarItem[]>(() => {
  const items = itemNodes().map((node, index) => {
    const groupItem = node.type === Ui5FilterGroupItem
    const name = nodeName(node, index)
    const ownId = str(node, 'id')
    const ownVisibility = bool(node, 'visibleInFilterBar', !groupItem) || (groupItem && bool(node, 'visibleInAdvancedArea', false))
    const override = visibilityOverrides.value[name]
    const visibleInFilterBar = override ? override.value : ownVisibility
    return {
      id: groupItem ? ownId ?? `${id.value}-filterGroupItem${index}` : `${ownId ?? `${id.value}-filterItem${index}`}__filterGroupItem`,
      name,
      label: str(node, 'label') ?? '',
      groupName: groupItem ? str(node, 'groupName') ?? UI5_FILTER_BAR_INTERNAL_GROUP : UI5_FILTER_BAR_INTERNAL_GROUP,
      groupTitle: groupItem ? str(node, 'groupTitle') ?? '' : '',
      mandatory: bool(node, 'mandatory', false),
      visible: bool(node, 'visible', true),
      // addFilterGroupItem: in advanced mode every filter is on the filter bar.
      visibleInFilterBar: props.advancedMode || visibleInFilterBar,
      hiddenFilter: bool(node, 'hiddenFilter', false),
      labelTooltip: str(node, 'labelTooltip'),
      controlTooltip: str(node, 'controlTooltip'),
    }
  })
  const flat = ui5FilterBarFlatItems(items)
  // The Adapt Filters order (FilterBar#_mAdvancedAreaFilterFlat), while the slot keeps the order it had then.
  const override = orderOverride.value
  if (!override)
    return flat
  const rank = new Map(override.order.map((name, index) => [name, index]))
  return flat.map((item, index) => ({ item, index })).sort((a, b) => (rank.get(a.item.name) ?? Number.MAX_SAFE_INTEGER) - (rank.get(b.item.name) ?? Number.MAX_SAFE_INTEGER) || a.index - b.index).map(entry => entry.item)
})
/** The slot order (FilterBar#_getAllFilterItemsFlat without the Adapt Filters order): the Reset standard order. */
const slotOrder = computed(() => ui5FilterBarFlatItems(itemNodes().map((node, index) => ({ name: nodeName(node, index), groupName: node.type === Ui5FilterGroupItem ? str(node, 'groupName') ?? UI5_FILTER_BAR_INTERNAL_GROUP : UI5_FILTER_BAR_INTERNAL_GROUP } as Ui5FilterBarItem))).map(item => item.name))
const hasFilters = computed(() => allItems.value.length > 0)

/** The filter controls, by filter name (template refs of the cloned control vnodes). */
const controls = shallowRef<Record<string, unknown>>({})
const controlRefs = new Map<string, (instance: unknown) => void>()
function controlRef(name: string) {
  let callback = controlRefs.get(name)
  if (!callback) {
    callback = (instance: unknown) => {
      if (controls.value[name] !== (instance ?? null))
        controls.value = { ...controls.value, [name]: instance ?? null }
    }
    controlRefs.set(name, callback)
  }
  return callback
}

/** The filter bar copies of the controls while the Adapt Filters dialog holds the controls ("-__clone<n>" ids). */
const barClones = shallowRef<Record<string, unknown>>({})
const barCloneRefs = new Map<string, (instance: unknown) => void>()
function barCloneRef(name: string) {
  let callback = barCloneRefs.get(name)
  if (!callback) {
    callback = (instance: unknown) => {
      if (barClones.value[name] !== (instance ?? null))
        barClones.value = { ...barClones.value, [name]: instance ?? null }
    }
    barCloneRefs.set(name, callback)
  }
  return callback
}
function definesProp(control: VNode, name: string) {
  const definition = typeof control.type === 'object' ? control.type as { props?: Record<string, unknown> } : null
  return Boolean(definition?.props && !Array.isArray(definition.props) && Object.hasOwn(definition.props, name))
}

const filtersWithValues = computed(() => new Set(props.getFiltersWithValues?.() ?? []))
const basicSearchNode = computed(() => {
  void slotVersion.value
  return ui5SlotChildren(slots.basicSearch?.())[0]
})
// In a ValueHelpDialog (ValueHelpDialog#setFilterBar, #setBasicSearchText, #_handleBasicSearchAria): the dialog fills
// in its basicSearchText and labels the basic search field with its "Search for {title}" text.
const valueHelpDialog = inject(ui5ValueHelpDialogContextKey, null)
const valueHelpSearchValue = ref(valueHelpDialog?.basicSearchText.value ?? '')
if (valueHelpDialog) {
  watch(valueHelpDialog.basicSearchText, value => valueHelpSearchValue.value = value)
  watchEffect(() => valueHelpDialog.setHasBasicSearch(Boolean(basicSearchNode.value)))
  // On a phone the dialog expands the filter bar in its search view and collapses it in the list view.
  watch(() => valueHelpDialog.phoneFilterBar.value?.expanded, (value) => {
    if (value !== undefined)
      expanded.value = value
  }, { immediate: true })
}
const valueHelpPhone = computed(() => valueHelpDialog?.phoneFilterBar.value ?? null)
let valueHelpLabelledBy: { source: unknown, label: string | null, value: string[] } | null = null
const toolbarBasicSearchNode = computed(() => {
  const node = basicSearchNode.value
  if (!node || !valueHelpDialog)
    return node
  const extra: Record<string, unknown> = {}
  // ValueHelpDialog#setFilterBar on a phone: the search field shows its search button.
  if (valueHelpPhone.value)
    extra.showSearchButton = true
  // A value bound by the consumer stays theirs.
  if (prop(node, 'value') === undefined) {
    extra.value = valueHelpSearchValue.value
    extra['onUpdate:value'] = (value: string) => valueHelpSearchValue.value = value ?? ''
  }
  const label = valueHelpDialog.searchLabelId.value
  if (label) {
    const own = prop(node, 'ariaLabelledBy')
    // A stable array: SearchField copies all its props when one of them changes.
    if (!valueHelpLabelledBy || valueHelpLabelledBy.source !== own || valueHelpLabelledBy.label !== label) {
      const ownIds = Array.isArray(own) ? own.map(String) : typeof own === 'string' && own ? own.split(/\s+/) : []
      valueHelpLabelledBy = { source: own, label, value: [...ownIds.filter(entry => entry !== label), label] }
    }
    extra.ariaLabelledBy = valueHelpLabelledBy.value
  }
  return cloneVNode(node, extra)
})
const basicSearchValue = computed(() => {
  const node = basicSearchNode.value
  if (!node)
    return ''
  const value = prop(node, 'value') ?? prop(node, 'modelValue') ?? (valueHelpDialog ? valueHelpSearchValue.value : undefined)
  return typeof value === 'string' ? value : ''
})
/** FilterBar#_getFiltersWithValuesCount: the filters with a value, plus one for a basic search term. */
const filtersWithValuesCount = computed(() => filtersWithValues.value.size + (basicSearchValue.value ? 1 : 0))

/** FilterBar#_retrieveVisibleAdvancedItems */
const visibleItems = computed(() => allItems.value.filter(item => isUi5FilterBarItemVisible(item, filtersWithValues.value.has(item.name))))
const hasAnyVisibleFiltersOnFB = computed(() => visibleItems.value.some(item => item.visibleInFilterBar))
const renderAdvancedLayout = computed(() => props.advancedMode && !props.isRunningInValueHelpDialog)
/** FilterBar#_isNewFilterBarDesign */
const newDesign = computed(() => !props.advancedMode && !props.useToolbar)

// The buttons (FilterBar#_createButtons and #onBeforeRendering).
const goVisible = computed(() => valueHelpPhone.value ? valueHelpPhone.value.showGo : props.showGoButton ?? props.showGoOnFB)
const hideShowVisible = computed(() => {
  if (isPhone)
    return false
  if (props.advancedMode)
    return visibleItems.value.length > 0 // _hasRelevantFilters
  return true
})
const hideShowText = computed(() => {
  if (props.advancedMode)
    return text(expanded.value ? 'FILTER_BAR_VH_HIDE_FILTERS' : 'FILTER_BAR_VH_SHOW_FILTERS')
  return text(expanded.value ? 'FILTER_BAR_HIDE' : 'FILTER_BAR_SHOW')
})
/** FilterBar#_updateToolbarText */
const filtersButtonText = computed(() => {
  const count = filtersWithValuesCount.value
  if (newDesign.value)
    return count ? text('FILTER_BAR_ADAPT_FILTERS', count) : text('FILTER_BAR_ADAPT_FILTERS_ZERO')
  return count ? text('FILTER_BAR_ACTIVE_FILTERS', count) : text('FILTER_BAR_ACTIVE_FILTERS_ZERO')
})
const filtersButtonVisible = computed(() => !props.advancedMode && props.showFilterConfiguration)
const variantNode = computed(() => {
  void slotVersion.value
  return ui5SlotChildren(slots.variantManagement?.())[0]
})
const separatorVisible = computed(() => Boolean(basicSearchNode.value) && !isPhone && !props.isRunningInValueHelpDialog && (Boolean(props.header) || Boolean(variantNode.value)))
const goDescriptionId = computed(() => `${id.value}-btnGo-invisibleText`)

// The filter bar layout (FilterBarLayoutRenderer.renderFilterItems).
const layoutItems = computed(() => {
  const result: Ui5FilterBarItem[] = []
  for (const item of allItems.value) {
    if (props.isRunningInValueHelpDialog && result.length === UI5_FILTER_BAR_MAX_FILTERS_BY_DEFAULT && !showAll.value)
      break
    if (!isUi5FilterBarItemHidden(item))
      result.push(item)
  }
  return result
})
const spacerCount = computed(() => ui5FilterBarSpacerCount(allItems.value))
const containerStyle = computed(() => ui5FilterBarContainerStyle(props.filterContainerWidth, props.useToolbar))
const renderFilterItems = computed(() => expanded.value || !props.useToolbar)
const showAllButtonVisible = computed(() => props.isRunningInValueHelpDialog && !showAll.value && allItems.value.filter(item => !isUi5FilterBarItemHidden(item)).length > UI5_FILTER_BAR_MAX_FILTERS_BY_DEFAULT)
const advanced = computed(() => ui5FilterBarAdvancedGroups(allItems.value))
const hintVisible = computed(() => !props.advancedMode && !isPhone && !hasAnyVisibleFiltersOnFB.value && props.useToolbar)

/** FilterBarRenderer.renderLabel / renderControl: the label (for the control) and the control at full width. */
function itemContent(item: Ui5FilterBarItem): VNode[] {
  const node = nodesByName.value.get(item.name)
  const control = node ? controlNode(node) : undefined
  const labelId = ui5FilterBarLabelId(id.value, item)
  const instance = (dialogOpen.value ? barClones.value : controls.value)[item.name]
  const labelFor = typeof HTMLElement !== 'undefined' && instance instanceof HTMLElement
    ? instance.id || null
    : instance && typeof instance === 'object' && 'getId' in instance && typeof instance.getId === 'function'
      ? instance as { getId: () => string }
      : !dialogOpen.value && typeof control?.props?.id === 'string' ? control.props.id : null
  const label = h(Ui5Label, {
    id: labelId,
    text: item.label,
    required: item.mandatory,
    textAlign: 'Begin',
    tooltip: item.labelTooltip,
    class: 'sapUiCompFilterLabel',
    labelFor,
  })
  const children: VNode[] = [label, h('div', { class: 'sapUiMdcFilterBarLayoutItemEmptyDiv' })]
  if (control) {
    const extra: Record<string, unknown> = { ...ui5FormFieldLabelledBy(control, labelId) }
    if (definesProp(control, 'width'))
      extra.width = '100%'
    if (item.controlTooltip && definesProp(control, 'tooltip'))
      extra.tooltip = item.controlTooltip
    if (dialogOpen.value) {
      // FilterBar#showAdaptFilterDialog: the control moves into the dialog, the filter bar shows a clone.
      const ownId = control.props?.id
      if (typeof ownId === 'string')
        extra.id = `${ownId}-__clone${allItems.value.indexOf(item)}`
      extra.key = `${String(control.key ?? item.name)}-clone`
      if (typeof control.type !== 'function')
        extra.ref = barCloneRef(item.name)
    }
    else if (typeof control.type !== 'function') {
      extra.ref = controlRef(item.name)
    }
    children.push(cloneVNode(control, extra, true))
  }
  return children
}
/** The control of a filter inside the Adapt Filters dialog (AdaptFiltersPanel itemFactory / FilterGroupLayout). */
function dialogControl(name: string, options: Ui5AdaptFiltersControlOptions): VNode | null {
  const node = nodesByName.value.get(name)
  const control = node ? controlNode(node) : undefined
  if (!control)
    return null
  const extra: Record<string, unknown> = { ...ui5FormFieldLabelledBy(control, options.labelId) }
  // The filter bar label no longer references the control (AdaptFiltersPanelContent#_createItemGrid).
  const barLabelId = ui5FilterBarLabelId(id.value, allItems.value.find(item => item.name === name) ?? { groupName: '', name })
  for (const key of Object.keys(extra)) {
    if (Array.isArray(extra[key]))
      extra[key] = (extra[key] as string[]).filter(entry => entry !== barLabelId)
  }
  if (definesProp(control, 'width'))
    extra.width = '100%'
  // AdaptFiltersPanelContent#_updateFilterFieldsEditMode: disabled in Sort mode.
  if (options.disabled && definesProp(control, 'enabled'))
    extra.enabled = false
  // FilterBar#_checkFilterState: the info / warning / mandatory states, unless the control is in error itself.
  const ownState = control.props?.valueState ?? control.props?.['value-state']
  if (options.valueState !== 'None' && definesProp(control, 'valueState') && (options.valueState === 'Error' || ownState !== 'Error')) {
    extra.valueState = options.valueState
    extra.valueStateText = options.valueStateText
  }
  if (typeof control.type !== 'function')
    extra.ref = controlRef(name)
  extra.key = `${String(control.key ?? name)}-dialog`
  return cloneVNode(control, extra, true)
}

/** FilterBar#_retrieveCurrentSelectionSet: the controls of the visible filters. */
function selectionSet(): unknown[] {
  return visibleItems.value.map(item => controls.value[item.name]).filter(control => control != null)
}
let searchFiredFromFilterBar = false
/** FilterBar#search */
function search() {
  emit('search', { selectionSet: selectionSet(), firedFromFilterBar: searchFiredFromFilterBar })
  valueHelpDialog?.onSearch()
  searchFiredFromFilterBar = false
  return true
}
function onGo() {
  searchFiredFromFilterBar = true
  search()
}
/** FilterBar#clear */
function clear() {
  emit('clear', { selectionSet: selectionSet() })
  emit('assignedFiltersChanged')
}
// The value help dialog's phone footer Go / Clear buttons call search / clear (ValueHelpDialog#_onGo, #_onClear).
if (valueHelpDialog) {
  valueHelpDialog.registerFilterBar({ search, clear, hasFilterItems: () => allItems.value.length > 0, getShowClearOnFB: () => Boolean(props.showClearOnFB) })
  onBeforeUnmount(() => valueHelpDialog.registerFilterBar(null))
}
/** FilterBar#reset */
function reset() {
  emit('reset', { selectionSet: selectionSet() })
}
function setFilterBarExpanded(value: boolean) {
  expanded.value = value
  emit('update:filterBarExpanded', value)
}
function setShowAllFilters(value: boolean) {
  showAll.value = value
  showAllInitial.value = false
  emit('update:showAllFilters', value)
}
/** FilterBar#_toggleHideShow */
function toggleHideShow() {
  if (hasAnyVisibleFiltersOnFB.value)
    setFilterBarExpanded(!expanded.value)
  if (showAllInitial.value)
    setShowAllFilters(allItems.value.some(item => item.mandatory))
}
/** FilterBar#_toggleAllFilters: shows the filters after the first seven and focuses the eighth. */
async function toggleAllFilters() {
  const focusName = allItems.value.filter(item => !isUi5FilterBarItemHidden(item))[UI5_FILTER_BAR_MAX_FILTERS_BY_DEFAULT]?.name
  setShowAllFilters(!showAll.value)
  await nextTick()
  const control = focusName ? controls.value[focusName] as { focus?: () => void } | undefined : undefined
  control?.focus?.()
}

// The Adapt Filters dialog.
const dialogOpen = ref(false)
// Its code loads with the first open; it opens once mounted, so the controls move into it only when it is there.
const { component: adaptFiltersDialog, mounted: onAdaptFiltersDialogMounted, ready: adaptFiltersDialogReady, request: requestAdaptFiltersDialog } = useUi5LazyComponent(ui5FilterBarAdaptFiltersDialog)
function showAdaptFilterDialog() {
  emit('filtersDialogBeforeOpen')
  if (adaptFiltersDialogReady.value) {
    dialogOpen.value = true
    return
  }
  requestAdaptFiltersDialog().then(() => dialogOpen.value = true, (error: unknown) => console.error(error))
}
/** The item's own visibleInFilterBar property (without the dialog changes). */
function ownVisibility(name: string): boolean {
  const node = nodesByName.value.get(name)
  if (!node)
    return false
  const groupItem = node.type === Ui5FilterGroupItem
  return bool(node, 'visibleInFilterBar', !groupItem) || (groupItem && bool(node, 'visibleInAdvancedArea', false))
}
function itemByName(name: string) {
  return allItems.value.find(item => item.name === name)
}
/** OK: the dialog visibility and order become the filter bar's (FilterBar#showAdaptFilterDialog close "Ok"). */
/**
 * The app owns the filter properties: once it changes an item's visibleInFilterBar (or the slot order) after the
 * dialog, its value replaces the dialog's (e.g. when it stores the dialog result or applies another view).
 */
function dropStaleOverrides() {
  const overrides = visibilityOverrides.value
  const stale = Object.keys(overrides).filter(name => !nodesByName.value.has(name) || ownVisibility(name) !== overrides[name]!.prop)
  if (stale.length)
    visibilityOverrides.value = Object.fromEntries(Object.entries(overrides).filter(([name]) => !stale.includes(name)))
  const order = orderOverride.value
  if (order && order.slotOrder.join('\n') !== slotOrder.value.join('\n'))
    orderOverride.value = null
}
function onDialogOk(result: Ui5AdaptFiltersResult) {
  const changed = allItems.value.filter(item => item.name in result.visible && result.visible[item.name] !== item.visibleInFilterBar)
  const overrides = { ...visibilityOverrides.value }
  for (const item of changed)
    overrides[item.name] = { value: result.visible[item.name]!, prop: ownVisibility(item.name) }
  visibilityOverrides.value = overrides
  const before = allItems.value.map(item => item.name)
  const order = [...result.order, ...before.filter(name => !result.order.includes(name))]
  const reordered = order.join('\n') !== before.join('\n')
  if (reordered)
    orderOverride.value = { order, slotOrder: slotOrder.value }
  if (changed.length || reordered || dialogDirty)
    emit('filterChange', {})
  dialogDirty = false
  emit('filtersDialogClosed', { context: 'SEARCH' })
  emit('assignedFiltersChanged')
}
/** The dialog "Filter" button: search, then close with OK. */
function onDialogFilter(result: Ui5AdaptFiltersResult) {
  search()
  onDialogOk(result)
}
let dialogDirty = false
/** Add / Remove in the dialog fire filterChange with the control (added / deleted) right away. */
function onDialogAdd(name: string) {
  dialogDirty = true
  const item = itemByName(name)
  emit('filterChange', { filterItem: item ? { ...item, visibleInFilterBar: true } : undefined, added: controls.value[name] ?? null })
}
function onDialogRemove(name: string) {
  dialogDirty = true
  const item = itemByName(name)
  emit('filterChange', { filterItem: item ? { ...item, visibleInFilterBar: false } : undefined, deleted: controls.value[name] ?? null })
}
/** Reset (FilterBar#_dialogRestore): the reset event lets the app restore the standard values. */
function onDialogReset() {
  dialogDirty = false
  reset()
}
function onDialogCancel() {
  dialogDirty = false
  emit('filtersDialogCancel')
  emit('cancel')
  emit('filtersDialogClosed', { context: 'CANCEL' })
}
/** The Reset target: the items' own visibility (or _standardVisibleFilters) and the slot order. */
const dialogStandard = computed<Ui5AdaptFiltersStandard>(() => {
  const standard = props._standardVisibleFilters
  const visible = Object.fromEntries(allItems.value.map(item => [item.name, standard ? standard.includes(item.name) : ownVisibility(item.name)]))
  const order = standard ? [...standard, ...slotOrder.value.filter(name => !standard.includes(name))] : slotOrder.value
  return { visible, order }
})
function onFiltersPress() {
  if (props._onFiltersPress)
    props._onFiltersPress()
  else
    showAdaptFilterDialog()
}

// FilterBarLayoutMixin#_onResize: the buttons margin and the one line / tablet / desktop classes.
const root = ref<HTMLElement | null>(null)
const buttonsStyle = ref('')
const oneLine = ref(false)
const sizeClass = ref<string | null>(null)
function onResize() {
  const element = root.value
  if (!element || element.offsetHeight === 0)
    return
  if (!props.advancedMode || props.isRunningInValueHelpDialog) {
    const buttons = element.querySelector<HTMLElement>('.sapUiMdcFilterBarLayoutButtons')
    const basicSearch = element.querySelector<HTMLElement>('.sapUiMdcFilterBarLayoutBasicSearch')
    const filters = element.querySelectorAll<HTMLElement>('.sapUiMdcFilterBarLayoutItem')
    const first = filters[0] ?? basicSearch
    const last = filters[filters.length - 1] ?? basicSearch
    if (!first || !last || !buttons)
      return
    // The margin is measured without the previous one.
    buttons.style.cssText = ''
    const layout = ui5FilterBarNonAdvancedLayout(buttons.getBoundingClientRect(), first.getBoundingClientRect(), last.getBoundingClientRect())
    buttons.style.cssText = layout.buttonsStyle
    buttonsStyle.value = layout.buttonsStyle
    oneLine.value = layout.oneLine
  }
  else {
    sizeClass.value = ui5FilterBarAdvancedSizeClass(element.offsetWidth)
  }
}
let observer: ResizeObserver | null = null
function observe() {
  observer?.disconnect()
  if (!root.value || typeof ResizeObserver === 'undefined')
    return
  observer = new ResizeObserver(() => onResize())
  observer.observe(root.value)
  const buttons = root.value.querySelector(`[id="${id.value}-item-buttons"]`)
  if (buttons)
    observer.observe(buttons)
}
// FilterBar#onAfterRendering: the resize handlers are registered again and the layout measured after each rendering.
onUpdated(() => {
  observe()
  onResize()
})
/**
 * The parent of the filter bar buttons outside the toolbar: the SmartFilterBar implements enhanceAccessibilityState,
 * so its text buttons reference their own content (aria-labelledby); the plain FilterBar does not.
 */
const buttonParent = computed(() => props._smart ? { enhanceAccessibilityState: () => {} } : null)
/** bIsInitialised (the SmartFilterBar first focusable element is focusable until then). */
const initialised = ref(false)
onMounted(() => {
  initialised.value = true
  observe()
  onResize()
  // FilterBar#fireInitialise / #fireInitialized (without a variant management to wait for).
  emit('initialise')
  emit('initialized')
})
onBeforeUnmount(() => {
  observer?.disconnect()
  hideUi5ShortcutHint()
})
/** ShortcutHintsMixin.addConfig(Go button, FILTER_BAR_GO_BTN_SHORTCUT_HINT): the "Enter" hint on focus and hover. */
const shortcutHint = ui5ShortcutHintsEnabled(isPhone) ? ui5ShortcutHintHandlers(() => `[id="${id.value}-btnGo"]`, () => text('FILTER_BAR_GO_BTN_SHORTCUT_HINT')) : {}

const rootClass = computed(() => ({
  sapUiCompFilterBar: true,
  sapUiCompFilterBarPhone: isPhone,
  sapUiCompFilterBarNonPhone: !isPhone,
  sapUiCompFilterBarWithToolbar: props.useToolbar,
  sapContrastPlus: !props.advancedMode,
  sapUiMdcFilterBarLayoutOneLine: oneLine.value && (!props.advancedMode || props.isRunningInValueHelpDialog),
  compVHSearch: Boolean(valueHelpDialog),
  ...(sizeClass.value && renderAdvancedLayout.value ? { [sizeClass.value]: true } : {}),
}))

/** FilterBar#fetchVariant: the filter visibility, the registered fetchData result and the basic search. */
function fetchVariant(): Ui5FilterBarVariant {
  emit('beforeVariantFetch')
  return {
    version: 'V3',
    filterbar: allItems.value.map(item => ({ group: item.groupName, name: item.name, partOfCurrentVariant: true, visibleInFilterBar: item.visibleInFilterBar, visible: item.visible })),
    filterBarVariant: JSON.stringify(props.fetchData?.() ?? {}),
    ...(basicSearchValue.value ? { basicSearch: basicSearchValue.value } : {}),
  }
}
/**
 * FilterBar#applyVariant: the visibility and order of the variant filters, the filterBarVariant data through applyData,
 * then afterVariantLoad.
 */
function applyVariant(variant: Partial<Ui5FilterBarVariant>, context?: string, executeOnSelect?: boolean) {
  if (variant.filterbar?.length) {
    const overrides = { ...visibilityOverrides.value }
    for (const entry of variant.filterbar) {
      if (nodesByName.value.has(entry.name))
        overrides[entry.name] = { value: entry.visibleInFilterBar, prop: ownVisibility(entry.name) }
    }
    visibilityOverrides.value = overrides
    const order = variant.filterbar.map(entry => entry.name)
    orderOverride.value = { order: [...order, ...slotOrder.value.filter(name => !order.includes(name))], slotOrder: slotOrder.value }
  }
  if (props.applyData && variant.filterBarVariant) {
    try {
      props.applyData(JSON.parse(variant.filterBarVariant), context)
    }
    catch {
      // An unreadable filterBarVariant is ignored (FilterBar#_applyVariant logs it).
    }
  }
  emit('afterVariantLoad', { context, executeOnSelect })
}

defineExpose({
  fetchVariant,
  applyVariant,
  search,
  clear,
  reset,
  showFilterDialog: showAdaptFilterDialog,
  showAdaptFilterDialog,
  isDialogOpen: () => dialogOpen.value,
  getFilterBarExpanded: () => expanded.value,
  setFilterBarExpanded,
  getShowAllFilters: () => showAll.value,
  setShowAllFilters,
  /** FilterBar#getAllFilterItems */
  getAllFilterItems: (considerOnlyVisible?: boolean) => considerOnlyVisible ? visibleItems.value.slice() : allItems.value.slice(),
  /** FilterBar#determineControlByName */
  determineControlByName: (name: string) => controls.value[name] ?? null,
  /** FilterBar#determineFilterItemByName */
  determineFilterItemByName: (name: string) => allItems.value.find(item => item.name === name) ?? null,
  /** FilterBar#fireFilterChange */
  fireFilterChange: (event: Ui5FilterBarFilterChangeEvent = {}) => emit('filterChange', event),
  /** FilterBar#fireAssignedFiltersChanged */
  fireAssignedFiltersChanged: () => emit('assignedFiltersChanged'),
  retrieveFiltersWithValues: () => [...filtersWithValues.value],
  getDomRef: () => root.value,
})
</script>

<template>
  <!-- In a value help dialog on a phone the filter bar is invisible outside the list and search views. -->
  <span v-if="valueHelpPhone && !valueHelpPhone.visible" :id="`sap-ui-invisible-${id}`" class="sapUiHiddenPlaceholder" aria-hidden="true" />
  <div v-else :id="id" ref="root" :data-sap-ui="id" :class="rootClass" v-on="shortcutHint">
    <!-- FilterBarRenderer.renderFirstFocusableElement: a SmartFilterBar outside a value help dialog. -->
    <span v-if="_smart && !isRunningInValueHelpDialog" :id="`${id}-firstfe`" :data-sap-ui="`${id}-firstfe`" class="sapUiCompFilterBarFirstFe sapUiSkipFocusFail" :tabindex="initialised ? -1 : 0" role="none" />
    <Ui5OverflowToolbar v-if="useToolbar" :id="`${id}-toolbar`" class="sapUiCompFilterBarToolbar">
      <Ui5Title :id="`${id}-HeadText`" class="sapMH4Style sapUiCompSmartChartHeader" :text="header" :level="headerLevel" :visible="Boolean(header)" />
      <!-- FilterBar#_setCollectiveSearch: in a value help dialog (advancedMode) the collective search box replaces the variant management. -->
      <Ui5Text v-if="valueHelpDialog && advancedMode && !valueHelpPhone" :id="`${valueHelpDialog.id.value}-selBox`" :visible="false" />
      <component :is="variantNode" v-else-if="variantNode" />
      <Ui5Text v-else :id="`${id}-variant`" :visible="false" />
      <Ui5ToolbarSeparator :id="`${id}-separator`" class="sapUiTinyMarginEnd" :visible="separatorVisible" />
      <component :is="toolbarBasicSearchNode" v-if="toolbarBasicSearchNode" />
      <Ui5ToolbarSpacer :id="`${id}-spacer`" :width="valueHelpDialog && basicSearchNode ? valueHelpDialog.spacerWidth.value : ''" />
      <Ui5Button :id="`${id}-btnGo`" class="sapUiCompFilterBarPaddingRightBtn" :text="_searchText ?? text('FILTER_BAR_GO')" type="Emphasized" :visible="goVisible" :enabled="searchEnabled" :aria-described-by="[goDescriptionId]" aria-keyshortcuts="Enter" @press="onGo" />
      <Ui5Button :id="`${id}-btnShowHide`" class="sapUiCompFilterBarPaddingRightBtn" :text="hideShowText" type="Transparent" :visible="hideShowVisible" :enabled="hasFilters" @press="toggleHideShow" />
      <Ui5Button :id="`${id}-btnClear`" class="sapUiCompFilterBarPaddingRightBtn" :text="text('FILTER_BAR_CLEAR')" type="Transparent" :visible="showClearOnFB" :enabled="hasFilters" @press="clear" />
      <Ui5Button :id="`${id}-btnRestore`" class="sapUiCompFilterBarPaddingRightBtn" :text="text('FILTER_BAR_RESTORE')" type="Transparent" :visible="showRestoreOnFB" :enabled="hasFilters" @press="reset" />
      <Ui5Button :id="`${id}-btnFilters`" :text="filtersButtonText" type="Transparent" :visible="filtersButtonVisible" :enabled="hasFilters" @press="onFiltersPress" />
    </Ui5OverflowToolbar>
    <template v-if="renderAdvancedLayout">
      <div v-if="allItems.length && expanded" :id="`${id}-items`" class="sapUiCompFilterBarAdvancedItems" :class="{ sapUiCompFilterBarAdvancedItemsTwoGroups: advanced.twoGroups }">
        <div v-for="group in advanced.groups" :key="group.key" class="sapUiCompFilterBarAdvancedGroup">
          <h5 v-if="group.header !== null" class="sapUiCompFilterBarAdvancedGroupHeader">
            {{ group.header }}
          </h5>
          <template v-for="item in group.items" :key="item.name">
            <div v-if="!isUi5FilterBarItemHidden(item)" :id="item.id" :data-sap-ui="item.id" class="sapUiCompFilterBarAdvancedItem">
              <component :is="node" v-for="(node, index) in itemContent(item)" :key="index" />
            </div>
          </template>
        </div>
      </div>
    </template>
    <div v-else-if="renderFilterItems" :id="`${id}-items`" class="sapUiMdcFilterBarLayoutItems">
      <div v-if="basicSearchNode && !useToolbar" :id="`${id}-item-basicSearch`" class="sapUiMdcFilterBarLayoutBasicSearch" :style="containerStyle">
        <component :is="toolbarBasicSearchNode" />
      </div>
      <div v-for="item in layoutItems" :id="item.id" :key="item.name" :data-sap-ui="item.id" class="sapUiMdcFilterBarLayoutItem" :style="containerStyle">
        <component :is="node" v-for="(node, index) in itemContent(item)" :key="index" />
      </div>
      <div v-for="index in spacerCount" :key="`spacer-${index}`" class="sapUiMdcFilterBarLayoutItemSpacer" :style="containerStyle" />
      <div v-if="!useToolbar" :id="`${id}-item-buttons`" class="sapUiMdcFilterBarLayoutButtons">
        <Ui5Button :id="`${id}-btnGo`" :managed-parent="buttonParent" class="sapUiCompFilterBarPaddingRightBtn" :text="_searchText ?? text('FILTER_BAR_GO')" type="Emphasized" :visible="goVisible" :enabled="searchEnabled" :aria-described-by="[goDescriptionId]" aria-keyshortcuts="Enter" @press="onGo" />
        <Ui5Button :id="`${id}-btnClear`" :managed-parent="buttonParent" class="sapUiCompFilterBarPaddingRightBtn" :text="text('FILTER_BAR_CLEAR')" type="Transparent" :visible="showClearOnFB" :enabled="hasFilters" @press="clear" />
        <Ui5Button :id="`${id}-btnRestore`" :managed-parent="buttonParent" class="sapUiCompFilterBarPaddingRightBtn" :text="text('FILTER_BAR_RESTORE')" type="Transparent" :visible="showRestoreOnFB" :enabled="hasFilters" @press="reset" />
        <Ui5Button :id="`${id}-btnFilters`" :managed-parent="buttonParent" :text="filtersButtonText" type="Transparent" :visible="filtersButtonVisible" :enabled="hasFilters" @press="onFiltersPress" />
      </div>
      <div v-if="showAllButtonVisible" :id="`${id}-showAll-container`" class="sapUiMdcFilterBarLayoutButtons">
        <Ui5Button :id="`${id}-btnShowAll`" :managed-parent="buttonParent" :text="text('FILTER_BAR_VH_SHOW_ALL')" type="Transparent" @press="toggleAllFilters" />
      </div>
    </div>
    <span :id="goDescriptionId" :data-sap-ui="goDescriptionId" class="sapUiInvisibleText" aria-hidden="true">{{ text('filterbar.GO_DESCRIPTION') }}</span>
    <Ui5Text v-if="hintVisible" :id="`${id}-hintText`" class="sapUiCompFilterBarHint" :text="text('FILTER_BAR_NO_FILTERS_ON_FB')" text-align="Center" />
    <div v-if="slots.content" class="sapUiCompFilterBarContent">
      <slot name="content" />
    </div>
    <!-- The dialog is a popup in the static area, not part of the filter bar DOM. -->
    <Teleport to="body">
      <component
        :is="adaptFiltersDialog"
        v-if="adaptFiltersDialog"
        :id="id"
        v-model:open="dialogOpen"
        :items="allItems"
        :filters-with-values="filtersWithValues"
        :standard="dialogStandard"
        :show-reset="showRestoreButton"
        :text="text"
        :control="dialogControl"
        :control-instance="(name: string) => controls[name]"
        @ok="onDialogOk"
        @filter="onDialogFilter"
        @add="onDialogAdd"
        @remove="onDialogRemove"
        @reset="onDialogReset"
        @cancel="onDialogCancel"
        @search-for-filters="(newValue: string) => emit('filtersDialogSearchForFilters', { newValue })"
        @vue:mounted="onAdaptFiltersDialogMounted"
      />
    </Teleport>
  </div>
</template>

<style>
/* Align the last filter action with the end of the filter area in either direction. */
.sapMTB.sapUiCompFilterBarToolbar {
  padding-inline-end: 0;
}
</style>
