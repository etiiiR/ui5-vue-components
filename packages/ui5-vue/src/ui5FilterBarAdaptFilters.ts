import type { Ui5FilterBarItem } from './ui5FilterBar'
import { UI5_FILTER_BAR_INTERNAL_GROUP } from './ui5FilterBar'

/** One entry of the AdaptFiltersPanel p13n model (FilterBar#showAdaptFilterDialog, AdaptFiltersPanelContent). */
export interface Ui5AdaptFiltersRow {
  name: string
  label: string
  group: string
  groupLabel: string
  tooltip: string
  required: boolean
  visibleInDialog: boolean
  /** On the filter bar (the PRESENCE_ATTRIBUTE "visible"). */
  visible: boolean
  /** The list position, -1 for the filters only reachable through "Add Filter". */
  position: number
  initiallyVisible: boolean
  hadInitialFilterValue: boolean
}

/** The dialog result applied by the FilterBar on OK: the visibility and the new order of the filters. */
export interface Ui5AdaptFiltersResult {
  visible: Record<string, boolean>
  order: string[]
}

/** The "standard" the Reset button restores (the visibility and order before any adaptation). */
export interface Ui5AdaptFiltersStandard {
  visible: Record<string, boolean>
  order: string[]
}

/** How the FilterBar renders a filter control inside the dialog (the control moves into the dialog while it is open). */
export interface Ui5AdaptFiltersControlOptions {
  labelId: string
  disabled: boolean
  valueState: 'None' | 'Information' | 'Warning' | 'Error'
  valueStateText: string
}

/** AdaptFiltersPanelContent#_sortItems: by position, the unpositioned (-1) filters last (stable). */
export function sortUi5AdaptFiltersRows<T extends Pick<Ui5AdaptFiltersRow, 'position'>>(rows: readonly T[]): T[] {
  return rows.map((row, index) => ({ row, index })).sort((a, b) => {
    if (a.row.position === b.row.position)
      return a.index - b.index
    if (a.row.position === -1)
      return 1
    if (b.row.position === -1)
      return -1
    return a.row.position - b.row.position || a.index - b.index
  }).map(entry => entry.row)
}

/**
 * FilterBar#showAdaptFilterDialog (P13nBuilder.prepareAdaptationData): the p13n data of the filters. A filter on the
 * filter bar or with a value keeps its position in the filter bar order; the others get -1. Hidden filters are left out.
 */
export function createUi5AdaptFiltersRows(items: readonly Ui5FilterBarItem[], filtersWithValues: ReadonlySet<string>, basicGroupLabel: string): Ui5AdaptFiltersRow[] {
  const rows = items.filter(item => !item.hiddenFilter).map((item, index) => {
    const isFiltered = filtersWithValues.has(item.name)
    const internal = item.groupName === UI5_FILTER_BAR_INTERNAL_GROUP
    return {
      name: item.name,
      label: item.label,
      group: item.groupName,
      groupLabel: internal ? basicGroupLabel : item.groupTitle,
      tooltip: item.controlTooltip ?? '',
      required: item.mandatory,
      visibleInDialog: item.visible,
      visible: item.visibleInFilterBar,
      position: item.visibleInFilterBar || isFiltered ? index : -1,
      initiallyVisible: item.visibleInFilterBar,
      hadInitialFilterValue: isFiltered,
    }
  })
  return sortUi5AdaptFiltersRows(rows)
}

/** The CustomListItem visible formatter of AdaptFiltersPanelContent#_getItemFactory. */
export function isUi5AdaptFiltersRowShown(row: Ui5AdaptFiltersRow, isFiltered: boolean): boolean {
  const base = row.visible || isFiltered || row.position >= 0 || row.required
  const keepAfterClearing = !row.initiallyVisible && row.hadInitialFilterValue && !isFiltered
  return row.visibleInDialog && (base || keepAfterClearing)
}

/** AdaptFiltersPanelContent#_createFilterQuery: the search on label and tooltip (case insensitive Contains). */
export function matchesUi5AdaptFiltersSearch(row: Pick<Ui5AdaptFiltersRow, 'label' | 'tooltip'>, search: string): boolean {
  const query = search.toLocaleLowerCase()
  return !query || row.label.toLocaleLowerCase().includes(query) || row.tooltip.toLocaleLowerCase().includes(query)
}

/** AdaptFiltersPanelContent#_groupComparator: the basic group first, then by group label. */
export function compareUi5AdaptFiltersGroups(a: Pick<Ui5AdaptFiltersRow, 'group' | 'groupLabel'>, b: Pick<Ui5AdaptFiltersRow, 'group' | 'groupLabel'>): number {
  const basic = (key: string) => key === 'basic' || key === UI5_FILTER_BAR_INTERNAL_GROUP
  if (basic(a.group) && !basic(b.group))
    return -1
  if (basic(b.group) && !basic(a.group))
    return 1
  return (a.groupLabel || '').localeCompare(b.groupLabel || '')
}

export interface Ui5AdaptFiltersGroup {
  key: string
  label: string
  rows: Ui5AdaptFiltersRow[]
}

/** The group view: the rows grouped (sorter with the group comparator), in model order inside a group. */
export function groupUi5AdaptFiltersRows(rows: readonly Ui5AdaptFiltersRow[], defaultGroupLabel: string): Ui5AdaptFiltersGroup[] {
  const groups: Ui5AdaptFiltersGroup[] = []
  for (const row of [...rows].map((row, index) => ({ row, index })).sort((a, b) => compareUi5AdaptFiltersGroups(a.row, b.row) || a.index - b.index).map(entry => entry.row)) {
    let group = groups.find(entry => entry.key === row.group)
    if (!group) {
      group = { key: row.group, label: row.groupLabel || defaultGroupLabel, rows: [] }
      groups.push(group)
    }
    group.rows.push(row)
  }
  return groups
}

/** AdaptFiltersPanelContent#_selectKey: an added filter goes after the last positioned filter on the filter bar. */
export function addUi5AdaptFiltersRow(rows: readonly Ui5AdaptFiltersRow[], name: string): Ui5AdaptFiltersRow[] {
  const next = rows.map(row => ({ ...row }))
  const added = next.find(row => row.name === name)
  if (!added)
    return next
  added.visible = true
  if (added.position === -1)
    added.position = next.reduce((max, row) => Math.max(max, row.position), -1) + 1
  const lastIndex = next.reduce((max, row, index) => row.visible && row.position >= 0 && row !== added && index > max ? index : max, -1)
  next.splice(next.indexOf(added), 1)
  next.splice(lastIndex + 1, 0, added)
  return next
}

/** AdaptFiltersPanelContent#_onRemoveRow: removed from the filter bar and from the list (position -1). */
export function removeUi5AdaptFiltersRow(rows: readonly Ui5AdaptFiltersRow[], name: string): Ui5AdaptFiltersRow[] {
  return sortUi5AdaptFiltersRows(rows.map(row => row.name === name ? { ...row, visible: false, position: -1, hadInitialFilterValue: false } : { ...row }))
}

/** AdaptFiltersPanelContent#_moveListItem: moves a row to the 1-based index of the sorted rows and renumbers. */
export function moveUi5AdaptFiltersRow(rows: readonly Ui5AdaptFiltersRow[], name: string, newIndex: number): Ui5AdaptFiltersRow[] {
  const sorted = sortUi5AdaptFiltersRows(rows.map(row => ({ ...row })))
  const moved = sorted.find(row => row.name === name)
  if (!moved)
    return sorted
  sorted.splice(sorted.indexOf(moved), 1)
  sorted.splice(newIndex - 1, 0, moved)
  moved.position = newIndex - 1
  sorted.forEach((row, index) => {
    if (row.position !== -1)
      row.position = index
  })
  return sorted
}

/** The OK result: the visibility of each filter and the dialog order (positioned first). */
export function ui5AdaptFiltersResult(rows: readonly Ui5AdaptFiltersRow[]): Ui5AdaptFiltersResult {
  return {
    visible: Object.fromEntries(rows.map(row => [row.name, row.visible])),
    order: sortUi5AdaptFiltersRows(rows).map(row => row.name),
  }
}

/** FilterBar#_dialogRestore: the standard visibility and order, the positions renumbered (-1 for hidden filters). */
export function resetUi5AdaptFiltersRows(rows: readonly Ui5AdaptFiltersRow[], standard: Ui5AdaptFiltersStandard): Ui5AdaptFiltersRow[] {
  const positions = new Map(standard.order.map((name, index) => [name, index]))
  const next = rows.map(row => ({ ...row, visible: standard.visible[row.name] ?? row.visible }))
    .map(row => ({ row, rank: positions.get(row.name) ?? Number.MAX_SAFE_INTEGER }))
    .sort((a, b) => Number(b.row.visible) - Number(a.row.visible) || a.rank - b.rank)
    .map(entry => entry.row)
  next.forEach((row, index) => {
    row.position = row.visible ? index : -1
  })
  return next
}

/** AdaptFiltersPanelContent _getIdSuffixFromContext */
export function ui5AdaptFiltersIdSuffix(name: string): string {
  return name.replace(/\+/g, '_ALL_').replace(/\*/g, '_ANY_').replace(/[^\w\-:.]/g, '')
}
