import type { ODataControlDescriptor } from '@ui5-vue/odata/controlMetadata'
import type { ODataFilterConditionOperator } from '@ui5-vue/odata/filterConditions'
import type { Ui5TableColumnDefinition } from './ui5Table'

/**
 * How Ui5DataTable moves through its rows: `Scroll` is the sap.ui.table.Table virtual scrolling ("flowing" table),
 * `Paginated` shows one page at a time with page buttons and a rows-per-page selector in the footer.
 */
export type Ui5DataTableNavigationMode = 'Scroll' | 'Paginated'

/** The control of a column's filter cell in the filter row under the column headers. */
export type Ui5DataTableFilterControl = 'tokens' | 'select' | 'boolean' | 'none'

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
