import type { ODataControlDescriptor, ODataControlMetadataRequest, ODataControlOverrides } from '@ui5-vue/odata/controlMetadata'
import type { ODataContext, ODataFilterDescriptor, ODataListBinding, ODataListParameters, ODataModel } from '@ui5-vue/odata/model'
import type { ODataDraftSession } from '@ui5-vue/odata/v4'
import type { Ui5ColumnImportance } from './ui5Column'
import type { Ui5FioriEntityActionOptions, Ui5FioriEntityActionScope } from './ui5FioriEntityActions'
import type { Ui5FioriTableNoDataMessageKey } from './ui5FioriTableNoDataMessages'
import type { Ui5IllustratedMessageSize } from './ui5IllustratedMessage'
import type { Ui5ResponsiveTableColumn } from './ui5ResponsiveTable'
import type { Ui5TableColumnDefinition } from './ui5Table'
import type { ODataTableSettingsState, useODataTableSettings } from './useODataTableSettings'

export interface Ui5MacroColumnOverride {
  grid?: Partial<Ui5TableColumnDefinition>
  responsive?: Partial<Omit<Ui5ResponsiveTableColumn, 'key'>>
}

export interface Ui5MacroTableProps extends Ui5FioriEntityActionOptions {
  renderer?: 'grid' | 'responsive'
  metadata: ODataControlMetadataRequest
  model: ODataModel
  /** Externally owned binding, or null to defer loading without creating a binding. */
  listBinding?: ODataListBinding | null
  /** Collection to bind. Defaults to the metadata request path, resolved against its context. */
  path?: string
  rowKey?: string
  title?: string
  /** Append the binding's final row count to the default toolbar title. */
  showRowCount?: boolean
  /** Show the table-level filter shortcut in the default toolbar. */
  showFilterAction?: boolean
  pageSize?: number
  listParameters?: ODataListParameters
  overrides?: ODataControlOverrides
  columnOverrides?: Readonly<Record<string, Ui5MacroColumnOverride>>
  settings?: ReturnType<typeof useODataTableSettings>
  /** A submitted filter snapshot. Null defers reads until a valid search is available. */
  resultSearch?: { filters: readonly ODataFilterDescriptor[], searchText?: string, live?: boolean } | null
  deferredSearchText?: string
  /** Empty table message (default illustratedMessage-Auto, as sap.fe tables). deferredSearchText replaces the description before the first search. */
  noDataMessageMode?: Ui5MacroTableNoDataMessageMode
  searchText?: string
  standardState?: ODataTableSettingsState
  variantManagement?: boolean
  annotationActions?: boolean
  draftRowStatus?: boolean
  enableExport?: boolean
  exportFileName?: string
  draftStatusColumn?: string
  gridOptions?: Record<string, unknown>
  responsiveOptions?: Record<string, unknown>
  draft?: ODataDraftSession
  editable?: (field: ODataControlDescriptor, context: ODataContext) => boolean
  /** Opens the row: the responsive renderer makes the whole row clickable, the grid renderer links this column. Navigation remains application-owned. */
  navigationProperty?: string
  /**
   * Row selection (sap.fe macros:Table selectionMode): Auto selects one row when the table has annotated actions,
   * Single and Multi always select (the selection is emitted with selection-change), None never.
   */
  selectionMode?: Ui5MacroTableSelectionMode
  /** Responsive renderer: show shimmering placeholder rows while the first rows are read (default true). */
  skeleton?: boolean
  /** Responsive renderer: keep every column header on one line, shortened with an ellipsis (the full text is the tooltip). */
  truncateColumnHeaders?: boolean
  /** Responsive renderer: the sap.ui.mdc Show / Hide Details toggle (on in sap.fe responsive tables). */
  showDetailsButton?: boolean
  /** Responsive renderer: column importances hidden while details are hidden (sap.fe: Low, Medium and None). */
  detailsButtonSetting?: readonly Ui5ColumnImportance[]
}

export interface Ui5MacroTableSlotContext extends Ui5FioriEntityActionScope {
  fields: readonly ODataControlDescriptor[]
  binding?: ODataListBinding
  settings: ReturnType<typeof useODataTableSettings>
  selectedContexts: readonly ODataContext[]
  titleId: string
  titleText: string
  rowCount?: number
  canExport: boolean
  exporting: boolean
  downloadCsv: (fileName?: string) => Promise<void>
}

export interface Ui5MacroTableCellSlotContext {
  field?: ODataControlDescriptor
  context?: ODataContext
  value: unknown
}

export type Ui5MacroTableSelectionMode = 'Auto' | 'None' | 'Single' | 'Multi'

/** How an empty table says so (sap.fe table `modeForNoDataMessage`): an sap.m.IllustratedMessage of that size, or a text. */
export type Ui5MacroTableNoDataMessageMode = 'text' | `illustratedMessage-${Ui5IllustratedMessageSize}`

export interface Ui5MacroTableNoDataMessage {
  illustrationType: 'sapIllus-BeforeSearch' | 'sapIllus-NoFilterResults' | 'sapIllus-NoEntries'
  title: Ui5FioriTableNoDataMessageKey
  description: Ui5FioriTableNoDataMessageKey
}

/**
 * The no-data message of a Fiori elements table (SAPUI5 1.153 sap.fe.macros TableAPI#setUpNoDataInformation and
 * #setTableNoDataIllustratedMessage):
 * - a filter bar table before its first search: BeforeSearch, "Let's get some results";
 * - after a search: NoFilterResults, "No results found", with "Try changing your filter criteria." when filters or a
 *   search text are applied (live mode without filters: "When there are, you'll see them here.");
 * - a table without filter bar (object page): NoEntries, "There are no entries yet", or NoFilterResults when its own
 *   column filters or search are applied.
 */
export function ui5MacroTableNoDataMessage(state: {
  /** The filter bar's submitted search; null before the first search, undefined without a filter bar. */
  resultSearch: Ui5MacroTableProps['resultSearch']
  /** Filters or a search text applied to the table itself (column filters, table search). */
  tableFiltered: boolean
}): Ui5MacroTableNoDataMessage {
  const filtered: Ui5MacroTableNoDataMessage = { illustrationType: 'sapIllus-NoFilterResults', title: 'titleNoSearchResults', description: 'textWithFilter' }
  const { resultSearch } = state
  if (resultSearch === null)
    return { illustrationType: 'sapIllus-BeforeSearch', title: 'titleBeforeSearch', description: 'textBeforeSearch' }
  if (resultSearch === undefined)
    return state.tableFiltered ? filtered : { illustrationType: 'sapIllus-NoEntries', title: 'titleNoData', description: 'textNoFiltersNoData' }
  if (resultSearch.filters.length || resultSearch.searchText || state.tableFiltered)
    return filtered
  return { illustrationType: 'sapIllus-NoFilterResults', title: 'titleNoSearchResults', description: resultSearch.live ? 'textNoFiltersNoData' : 'textBeforeSearch' }
}
