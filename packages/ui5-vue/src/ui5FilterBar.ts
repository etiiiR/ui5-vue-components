/** sap.ui.core.TitleLevel (the FilterBar headerLevel). */
export type Ui5FilterBarTitleLevel = 'Auto' | 'H1' | 'H2' | 'H3' | 'H4' | 'H5' | 'H6'

/** FilterBar.INTERNAL_GROUP: the group of the (deprecated) FilterItems. */
export const UI5_FILTER_BAR_INTERNAL_GROUP = '__$INTERNAL$'
/** FilterBar#init: _nMaxFiltersByDefault, the filters shown in a value help dialog before "Show All Filters". */
export const UI5_FILTER_BAR_MAX_FILTERS_BY_DEFAULT = 7
/** The FilterBarRenderer default of filterContainerWidth: no inline width is rendered for it. */
export const UI5_FILTER_BAR_DEFAULT_CONTAINER_WIDTH = '12rem'

/** The properties shared by sap.ui.comp.filterbar.FilterItem and FilterGroupItem. */
export interface Ui5FilterItemProps {
  id?: string
  label?: string | null
  name: string
  mandatory?: boolean
  visible?: boolean
  labelTooltip?: string | null
  controlTooltip?: string | null
  /** @deprecated Since 1.87: the getter always returns true (FilterItem#getPartOfCurrentVariant). */
  partOfCurrentVariant?: boolean
  visibleInFilterBar?: boolean
  hiddenFilter?: boolean
  entitySetName?: string | null
  entityTypeName?: string | null
}

/** sap.ui.comp.filterbar.FilterGroupItem */
export interface Ui5FilterGroupItemProps extends Ui5FilterItemProps {
  groupTitle?: string | null
  groupName: string
  /** @deprecated Since 1.84: an alias of visibleInFilterBar (FilterGroupItem#setVisibleInAdvancedArea). */
  visibleInAdvancedArea?: boolean
}

export interface Ui5FilterBarProps {
  id?: string
  persistencyKey?: string
  advancedMode?: boolean
  /** @deprecated Since 1.30: use filterBarExpanded. */
  expandAdvancedArea?: boolean
  /** @deprecated Since 1.32: enables the Go button. */
  searchEnabled?: boolean
  filterBarExpanded?: boolean
  considerGroupTitle?: boolean
  showAllFilters?: boolean
  /** @deprecated Since 1.84: with no replacement. */
  showClearButton?: boolean
  showRestoreButton?: boolean
  showGoOnFB?: boolean
  showRestoreOnFB?: boolean
  showClearOnFB?: boolean
  /** @deprecated Since 1.28: use showGoOnFB. */
  showGoButton?: boolean | null
  deltaVariantMode?: boolean
  filterContainerWidth?: string
  useToolbar?: boolean
  header?: string
  showFilterConfiguration?: boolean
  useSnapshot?: boolean
  isRunningInValueHelpDialog?: boolean
  disableSearchMatchesPatternWarning?: boolean
  headerLevel?: Ui5FilterBarTitleLevel
  /** registerGetFiltersWithValues: returns the names of the filters that have a value (the Filters button count). */
  getFiltersWithValues?: (() => string[]) | null
  /** registerFetchData: the app's filter data for fetchVariant (stored as filterBarVariant JSON). */
  fetchData?: (() => unknown) | null
  /** registerApplyData: applies the filter data of applyVariant (the parsed filterBarVariant JSON). */
  applyData?: ((data: unknown, context?: string) => void) | null
  /** Internal (Ui5MacroFilterBar): the Go button text ("Apply" in the table filter popover). */
  _searchText?: string
  /** Internal (Ui5MacroFilterBar): opens its own Adapt Filters dialog instead of the FilterBar one. */
  _onFiltersPress?: (() => void) | null
  /** Internal (Ui5SmartFilterBar): renders the first focusable element (FilterBarRenderer.renderFirstFocusableElement). */
  _smart?: boolean
  /** Internal (Ui5MacroFilterBar): the filters on the filter bar, in order, that the Adapt Filters Reset restores. */
  _standardVisibleFilters?: string[] | null
}

/** The FilterBar's view of one filter (a FilterGroupItem, or a FilterItem moved to the internal group). */
export interface Ui5FilterBarItem {
  /** The id of the rendered item container (the FilterGroupItem id). */
  id: string
  name: string
  label: string
  groupName: string
  groupTitle: string
  mandatory: boolean
  visible: boolean
  visibleInFilterBar: boolean
  hiddenFilter: boolean
  labelTooltip: string | null
  controlTooltip: string | null
}

export interface Ui5FilterBarSelectionEvent {
  /** The controls of the visible filters (FilterBar#_retrieveCurrentSelectionSet). */
  selectionSet: unknown[]
}
export interface Ui5FilterBarSearchEvent extends Ui5FilterBarSelectionEvent {
  firedFromFilterBar: boolean
}
export interface Ui5FilterBarDialogClosedEvent {
  /** "SEARCH" after OK, "CANCEL" otherwise (FilterBar#showAdaptFilterDialog). */
  context: 'SEARCH' | 'CANCEL'
}
/** filterChange: from the Adapt Filters dialog, the filter shown (added) or hidden (deleted) with its control. */
export interface Ui5FilterBarFilterChangeEvent {
  filterItem?: Ui5FilterBarItem
  added?: unknown
  deleted?: unknown
  [key: string]: unknown
}

/** IdentifierUtil.replace: makes a name a valid sap.ui.core.ID part. */
export function ui5FilterBarIdentifier(name: string): string {
  const valid = /^[A-Z_][-\w.:]*$/i
  if (valid.test(name))
    return name
  const replaced = name.replace(/[^\w.:]+/g, '_')
  return valid.test(replaced) ? replaced : `A_${replaced}`
}

/** FilterItem#_createLabelControl: "<filterbar>-filterItem-<group>-<name>". */
export function ui5FilterBarLabelId(filterBarId: string, item: Pick<Ui5FilterBarItem, 'groupName' | 'name'>): string {
  const group = item.groupName ? ui5FilterBarIdentifier(item.groupName) : ''
  const name = ui5FilterBarIdentifier(item.name)
  return `${filterBarId}-filterItem-${group ? `${group}-` : ''}${name}`
}

/** FilterBar#_getMaxItemWidth: twice filterContainerWidth. */
export function ui5FilterBarMaxItemWidth(width: string): string | undefined {
  for (const unit of ['rem', '%', 'px', 'em']) {
    const index = width.indexOf(unit)
    if (index > 0) {
      const value = Number.parseInt(width.slice(0, index))
      return Number.isNaN(value) ? undefined : `${value * 2}${unit}`
    }
  }
  return undefined
}

/** FilterBarRenderer.setContainerWidth */
export function ui5FilterBarContainerStyle(width: string, useToolbar: boolean): Record<string, string> | undefined {
  if (width === UI5_FILTER_BAR_DEFAULT_CONTAINER_WIDTH)
    return undefined
  const maxWidth = useToolbar ? width : ui5FilterBarMaxItemWidth(width)
  return { 'flex-basis': width, ...(maxWidth ? { 'max-width': maxWidth } : {}) }
}

/** FilterBar _isFilterItemHidden */
export function isUi5FilterBarItemHidden(item: Ui5FilterBarItem): boolean {
  return !item.visible || !item.visibleInFilterBar || item.hiddenFilter
}

/** FilterBar#_getAllFilterItemsFlat: the items group by group, in the order the groups were added. */
export function ui5FilterBarFlatItems(items: readonly Ui5FilterBarItem[]): Ui5FilterBarItem[] {
  const groups = new Map<string, Ui5FilterBarItem[]>()
  for (const item of items) {
    const list = groups.get(item.groupName) ?? []
    list.push(item)
    groups.set(item.groupName, list)
  }
  return [...groups.values()].flat()
}

/** FilterBarLayoutRenderer.renderFilterItems: the spacer count (one per filter on the filter bar among the first max(4, n - 1)). */
export function ui5FilterBarSpacerCount(items: readonly Ui5FilterBarItem[]): number {
  const count = Math.max(4, items.length - 1)
  let spacers = 0
  for (let index = 0; index < count; index++) {
    if (items[index]?.visibleInFilterBar)
      spacers++
  }
  return spacers
}

/** FilterBar#_groupsWithVisibleFilters: the groups (with more than one group, only those with a shown filter). */
export function ui5FilterBarGroupsWithVisibleFilters(items: readonly Ui5FilterBarItem[]): string[] {
  const groups = [...new Set(items.map(item => item.groupName))]
  if (groups.length <= 1)
    return groups
  return groups.filter(group => items.some(item => item.groupName === group && !item.hiddenFilter && item.visible))
}

export interface Ui5FilterBarAdvancedGroup {
  key: string
  header: string | null
  items: Ui5FilterBarItem[]
}

/** FilterBarRenderer.renderAdvancedFilterItems*: the advanced area columns. */
export function ui5FilterBarAdvancedGroups(items: readonly Ui5FilterBarItem[]): { groups: Ui5FilterBarAdvancedGroup[], twoGroups: boolean } {
  const groupCount = ui5FilterBarGroupsWithVisibleFilters(items).length
  const twoGroups = groupCount <= 2
  const groups: Ui5FilterBarAdvancedGroup[] = []
  if (groupCount === 1) {
    const half = Math.ceil(items.length / 2)
    const chunks = items.length <= 2 ? [items.slice()] : [items.slice(0, half), items.slice(half)]
    chunks.forEach((chunk, index) => groups.push({ key: `half-${index}`, header: null, items: chunk }))
  }
  else {
    for (const item of items) {
      let group = groups.at(-1)
      if (!group || group.key !== item.groupName) {
        group = { key: item.groupName, header: item.groupName !== UI5_FILTER_BAR_INTERNAL_GROUP && groupCount > 1 ? item.groupTitle : null, items: [] }
        groups.push(group)
      }
      group.items.push(item)
    }
  }
  return { groups, twoGroups }
}

/** FilterBar#_determineVisibility: shown (in the filter bar or with a value) and not hidden. */
export function isUi5FilterBarItemVisible(item: Ui5FilterBarItem, hasValue: boolean): boolean {
  return item.visible && (item.visibleInFilterBar || hasValue) && !item.hiddenFilter
}

/** FilterBar#_onNonAdvancedModeResize: the buttons margin and the one line class. */
export function ui5FilterBarNonAdvancedLayout(buttons: DOMRect, first: DOMRect, last: DOMRect): { buttonsStyle: string, oneLine: boolean } {
  const gap = 16
  let buttonsStyle = ''
  if (buttons.x - gap >= last.x + last.width)
    buttonsStyle = `margin-top: -${last.height}px`
  if (last.width < first.width)
    buttonsStyle = ''
  return { buttonsStyle, oneLine: first.y === last.y }
}

/** FilterBar#_onAdvancedModeResize */
export function ui5FilterBarAdvancedSizeClass(width: number): 'sapUiCompFilterBarTablet' | 'sapUiCompFilterBarDesktop' | null {
  if (width > 1024)
    return 'sapUiCompFilterBarDesktop'
  if (width > 605)
    return 'sapUiCompFilterBarTablet'
  return null
}

/** One filter of a FilterBar variant (FilterBar#_determineVariantFiltersInfo). */
export interface Ui5FilterBarVariantFilter {
  group: string
  name: string
  partOfCurrentVariant: boolean
  visibleInFilterBar: boolean
  visible: boolean
}

/** FilterBar#fetchVariant: the variant content (version V3). */
export interface Ui5FilterBarVariant {
  version: 'V3'
  filterbar: Ui5FilterBarVariantFilter[]
  /** The JSON of the registered fetchData result. */
  filterBarVariant: string
  basicSearch?: string
}

export interface Ui5FilterBarAfterVariantLoadEvent {
  context?: string
  executeOnSelect?: boolean
}
