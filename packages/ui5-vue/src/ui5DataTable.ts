import type { ODataControlDescriptor, ODataControlMetadataRequest, ODataControlOverrides } from '@ui5-vue/odata/controlMetadata'
import type { ODataFilterConditionOperator } from '@ui5-vue/odata/filterConditions'
import type { ODataSorter } from '@ui5-vue/odata/model'
import type Ui5GridTable from './Ui5GridTable.vue'
import type { Ui5TableColumnDefinition, Ui5TableSortOrder } from './ui5Table'

/**
 * How Ui5DataTable moves through its rows: `Scroll` is the sap.ui.table.Table virtual scrolling ("flowing" table),
 * `Paginated` shows one page at a time with page buttons and a rows-per-page selector in the footer.
 */
export type Ui5DataTableNavigationMode = 'Scroll' | 'Paginated'

/** The control of a column's filter cell in the filter row under the column headers. */
export type Ui5DataTableFilterControl = 'tokens' | 'select' | 'boolean' | 'none'

/** A predefined entity section with inline rows or an OData child collection. */
export interface Ui5DataTableSection {
  /** Stable key, unique across all sections and nesting levels. */
  key: string
  title: string
  subtitle?: string
  /** Optional entity data for the sectionHeader slot. */
  entity?: unknown
  rows?: readonly Record<string, unknown>[]
  /** Absolute child collection path on the DataTable's model. Takes precedence over inline rows when a model is set. */
  odataPath?: string
  children?: readonly Ui5DataTableSection[]
  tableOptions?: Ui5DataTableSectionTableOptions
}

/** Serializable preferences for a child grid, independent of its row data and expansion. */
export interface Ui5DataTableSectionPreferences {
  sorters?: readonly ODataSorter[]
  columnOrder?: readonly string[]
  columns?: Readonly<Record<string, Pick<Ui5TableColumnDefinition, 'width' | 'visible'>>>
  fixedColumnCount?: number
}

/** An optional child-table configuration. Without a column source the section inherits the shared columns. */
export interface Ui5DataTableSectionTableOptions {
  /** Derive columns from an explicit metadata request, or use true to read UI.LineItem from this section's OData path. */
  metadata?: ODataControlMetadataRequest | true
  metadataOverrides?: ODataControlOverrides
  /** Use these standalone columns in place of the shared or metadata columns. */
  columnDefinitions?: readonly Ui5DataTableColumn[]
  /** Add columns after the inherited, standalone, or metadata columns. */
  additionalColumns?: readonly Ui5DataTableColumn[]
  /** Override columns by ID or property. */
  columnOverrides?: Readonly<Record<string, Partial<Ui5DataTableColumn>>>
  /** Initial sort for this grid. Defaults to the shared sort or to the section metadata's sort. */
  sorters?: readonly ODataSorter[]
  /** Grid presentation and interaction options. The DataTable owns rows, binding, and the section's DOM identity. */
  gridProps?: Omit<InstanceType<typeof Ui5GridTable>['$props'], 'id' | 'rows' | 'binding' | 'bindingContexts' | 'columnDefinitions' | 'horizontalScrollOffset'>
}

/** Load parent entities and discover their to-many navigation properties from OData metadata. */
export interface Ui5DataTableODataSections {
  /** Absolute parent entity set path on the DataTable's model (for example, `/Plans`). */
  path: string
  /** Navigation property names in display order. Defaults to all to-many navigation properties. */
  navigationProperties?: readonly string[]
  /** Parent title property. Defaults to Title, Name, or the entity key. */
  titleProperty?: string
  /** Optional parent subtitle property. */
  subtitleProperty?: string
}

export function applyUi5DataTableSort(
  current: readonly ODataSorter[],
  path: string,
  order: Ui5TableSortOrder,
  add: boolean,
): ODataSorter[] {
  const index = current.findIndex(sorter => sorter.path === path)
  if (order === 'None')
    return current.filter(sorter => sorter.path !== path)
  const sorter = { path, descending: order === 'Descending' }
  if (!add)
    return [sorter]
  return index < 0 ? [...current, sorter] : current.map((previous, position) => position === index ? sorter : previous)
}

/**
 * A sap.ui.table column with the per-column settings of the filter row. For metadata columns the defaults come from
 * the annotations (filter restrictions, FilterExpression, ValueList fixed values, Edm type); explicit values win.
 */
export interface Ui5DataTableColumn extends Ui5TableColumnDefinition {
  /** Show a filter cell for this column (default: the column has a filterProperty and the field is filterable). */
  filterable?: boolean
  /** The field description used to parse, validate and serialize the column's filter conditions. */
  filterField?: ODataControlDescriptor
  /** The operators the filter cell accepts (default: the field's filter restrictions). */
  operators?: readonly ODataFilterConditionOperator[]
  /** The most conditions the filter cell keeps (FilterExpression SingleValue/SingleRange: 1). */
  maxConditions?: number
  /** The filter cell control (default: `boolean` for Edm.Boolean, `select` for fixed value lists, else `tokens`). */
  filterControl?: Ui5DataTableFilterControl
  /** Allow sorting the column from its header menu (default: the field's sort restrictions). */
  sortable?: boolean
}

/** One entry of the paginator: a page number (1-based) or a gap between page numbers. */
export type Ui5DataTablePageItem = number | 'start-ellipsis' | 'end-ellipsis'

function range(start: number, end: number): number[] {
  return end < start ? [] : Array.from({ length: end - start + 1 }, (_, index) => start + index)
}

/**
 * The page buttons for `page` of `pageCount` (both 1-based): the first and last `boundaries` pages, `siblings` pages
 * around the current one, and an ellipsis for each hidden run, so the paginator keeps a constant number of entries
 * (`1 2 3 4 5 … 20`, `1 … 9 10 11 … 20`, `1 … 16 17 18 19 20`).
 */
export function getUi5DataTablePageItems(page: number, pageCount: number, siblings = 1, boundaries = 1): Ui5DataTablePageItem[] {
  const count = Math.max(0, Math.trunc(pageCount))
  if (!count)
    return []
  const current = Math.min(Math.max(1, Math.trunc(page)), count)
  const startPages = range(1, Math.min(boundaries, count))
  const endPages = range(Math.max(count - boundaries + 1, boundaries + 1), count)
  const siblingsStart = Math.max(Math.min(current - siblings, count - boundaries - siblings * 2 - 1), boundaries + 2)
  const siblingsEnd = Math.min(Math.max(current + siblings, boundaries + siblings * 2 + 2), endPages.length ? endPages[0]! - 2 : count - 1)
  const items: Ui5DataTablePageItem[] = [...startPages]
  if (siblingsStart > boundaries + 2)
    items.push('start-ellipsis')
  else if (boundaries + 1 < count - boundaries)
    items.push(boundaries + 1)
  items.push(...range(siblingsStart, siblingsEnd))
  if (siblingsEnd < count - boundaries - 1)
    items.push('end-ellipsis')
  else if (count - boundaries > boundaries)
    items.push(count - boundaries)
  items.push(...endPages)
  return items.filter((item, index) => items.indexOf(item) === index)
}
