import type { Ui5DataTableSectionPreferences } from './ui5DataTable'
import type { Ui5FioriAnalyticalViewMode } from './ui5FioriFloorplans'
import type { ODataTableSettingsState, useODataTableSettings } from './useODataTableSettings'
import { resolveAnalyticalViewMode } from './ui5FioriFloorplans'

export interface ODataTableVariant {
  /** The key 'standard' is reserved for the built-in view. */
  key: string
  name: string
  state: ODataTableSettingsState
  favorite?: boolean
  /** Apply Automatically: selecting the view also runs the search (SmartVariantManagement executeOnSelect). */
  executeOnSelect?: boolean
  /** Shared with all users (the Public option of Save View). */
  public?: boolean
  /** The user who created the view (the Created By column of Manage Views). */
  author?: string
  /** A view of another user: it can be selected, but not overwritten, renamed or deleted. */
  readOnly?: boolean
}

/** The select event of Ui5ODataTableVariants: the view and whether it applies automatically. */
export interface ODataTableVariantSelectEvent {
  key: string
  executeOnSelect: boolean
}

export interface ODataTableVariantCollection {
  items: readonly ODataTableVariant[]
  defaultKey?: string
}

export interface Ui5ODataTableVariantsPanelScope {
  settings: ReturnType<typeof useODataTableSettings>
  variants?: ODataTableVariantCollection
  setVariants: (value: ODataTableVariantCollection) => void
}

export interface Ui5ODataTableVariantsSlotContext {
  items: { key: string, text?: string | null, favorite?: boolean, changeable?: boolean, rename?: boolean, remove?: boolean }[]
  selectedKey: string
  defaultKey: string
  modified: boolean
  select: (key: string) => boolean
}

function sameSectionPreferences(a: Ui5DataTableSectionPreferences, b: Ui5DataTableSectionPreferences) {
  if (a.fixedColumnCount !== b.fixedColumnCount)
    return false
  if (a.columnOrder?.length !== b.columnOrder?.length || a.columnOrder?.some((key, index) => key !== b.columnOrder?.[index]))
    return false
  if (a.sorters?.length !== b.sorters?.length || a.sorters?.some((sorter, index) => {
    const other = b.sorters?.[index]
    return sorter.path !== other?.path || Boolean(sorter.descending) !== Boolean(other?.descending)
  })) {
    return false
  }
  const bColumns = b.columns ?? {}
  const aColumns = Object.entries(a.columns ?? {})
  return aColumns.length === Object.keys(bColumns).length && aColumns.every(([key, column]) => {
    const other = bColumns[key]
    return Object.hasOwn(bColumns, key) && column.width === other?.width && column.visible === other?.visible
  })
}

export function sameTableSettings(a: ODataTableSettingsState, b: ODataTableSettingsState, defaultViewMode?: Ui5FioriAnalyticalViewMode) {
  if (defaultViewMode && resolveAnalyticalViewMode(a.viewMode, defaultViewMode) !== resolveAnalyticalViewMode(b.viewMode, defaultViewMode))
    return false
  if ((a.searchText?.trim() ?? '') !== (b.searchText?.trim() ?? ''))
    return false
  if ((a.groupPath || undefined) !== (b.groupPath || undefined))
    return false
  if ((a.pageSize || undefined) !== (b.pageSize || undefined) || (a.navigationMode || undefined) !== (b.navigationMode || undefined))
    return false
  const aSections = Object.entries(a.sectionPreferences ?? {})
  const bSections = b.sectionPreferences ?? {}
  if (aSections.length !== Object.keys(bSections).length || aSections.some(([key, preferences]) =>
    !Object.hasOwn(bSections, key) || !sameSectionPreferences(preferences, bSections[key]!))) {
    return false
  }
  const aWidths = Object.entries(a.widths ?? {})
  if (aWidths.length !== Object.keys(b.widths ?? {}).length || aWidths.some(([key, width]) => b.widths?.[key] !== width))
    return false
  if (a.columns.length !== b.columns.length || a.sorters.length !== b.sorters.length)
    return false
  if (!a.columns.every((column, i) => column.key === b.columns[i]?.key && column.visible === b.columns[i]?.visible))
    return false
  if (!a.sorters.every((sorter, i) => sorter.path === b.sorters[i]?.path && !!sorter.descending === !!b.sorters[i]?.descending))
    return false

  if (a.filterFieldPaths?.length !== b.filterFieldPaths?.length || a.filterFieldPaths?.some((path, index) => path !== b.filterFieldPaths?.[index]))
    return false

  const aConditions = Object.entries(a.conditions ?? {}).filter(([, conditions]) => conditions.length)
  const bConditions = Object.entries(b.conditions ?? {}).filter(([, conditions]) => conditions.length)
  if (aConditions.length !== bConditions.length || aConditions.some(([key, conditions]) => {
    const other = b.conditions?.[key]
    return conditions.length !== other?.length || conditions.some((condition, index) => {
      const candidate = other[index]
      return condition.operator !== candidate?.operator || condition.value.trim() !== candidate.value.trim()
        || !!condition.exclude !== !!candidate.exclude
        || (condition.operator === 'BT' && condition.endValue?.trim() !== candidate.endValue?.trim())
    })
  })) {
    return false
  }

  const aFilters = Object.entries(a.filters).filter(([, value]) => value.trim())
  const bFilterCount = Object.values(b.filters).filter(value => value.trim()).length
  return aFilters.length === bFilterCount && aFilters.every(([key, value]) => Object.hasOwn(b.filters, key) && value.trim() === b.filters[key]?.trim())
}
