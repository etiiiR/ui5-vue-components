import type { ODataContext } from '@ui5-vue/odata/model'
import type { InjectionKey, VNode } from 'vue'
import type { Ui5ColumnImportance, Ui5ColumnPopinDisplay, Ui5ColumnPublicApi, Ui5ColumnSortOrder, Ui5ColumnTextAlign, Ui5ColumnVerticalAlign } from './ui5Column'
import type { Ui5ListBasePublicApi } from './ui5ListBase'

/** Vue data-column settings corresponding to the sap.m.Column aggregation. */
export interface Ui5ResponsiveTableColumn {
  key: string
  path?: string
  header: string
  width?: string | null
  hAlign?: Ui5ColumnTextAlign
  vAlign?: Ui5ColumnVerticalAlign
  styleClass?: string | null
  visible?: boolean
  minScreenWidth?: string | null
  demandPopin?: boolean
  popinDisplay?: Ui5ColumnPopinDisplay
  mergeDuplicates?: boolean
  mergeFunctionName?: string
  importance?: Ui5ColumnImportance
  autoPopinWidth?: number
  sortIndicator?: Ui5ColumnSortOrder
  headerMenu?: Ui5ResponsiveTableHeaderMenu | null
}

export interface Ui5ResponsiveTableResolvedColumn extends Ui5ResponsiveTableColumn {
  id?: string
  headerRequired?: boolean
  headerSlot?: () => VNode[]
  footer?: unknown
  footerSlot?: () => VNode[]
  footerText?: string
  columnApi?: Ui5ColumnPublicApi
  headerMenuAnchor?: Ui5ColumnPublicApi
}

export interface Ui5ResponsiveTableHeaderMenu {
  openBy?: (anchor: Ui5ColumnPublicApi | HTMLElement) => unknown
  getAriaHasPopupType?: () => string
}

export interface Ui5ResponsiveTableGroupHeaderContext {
  table: { isA: (name: string) => boolean }
  getGroupHeaderColSpan: () => number
}

export type Ui5ResponsiveTableSeparators = 'All' | 'Inner' | 'None' | 'Between'
export type Ui5ResponsiveTableHeaderLevel = 'Auto' | 'H1' | 'H2' | 'H3' | 'H4' | 'H5' | 'H6'

export interface Ui5ResponsiveTablePublicApi extends Pick<Ui5ListBasePublicApi, 'getSticky' | 'setSticky'> {
  getSelectedBindingContexts: () => ODataContext[]
  removeSelections: (all?: boolean, fireEvent?: boolean) => Ui5ResponsiveTablePublicApi
  getInset: () => boolean
  setInset: (value: boolean) => Ui5ResponsiveTablePublicApi
  getWidth: () => string
  setWidth: (value: string) => Ui5ResponsiveTablePublicApi
  getHeaderText: () => string
  setHeaderText: (value: string | null) => Ui5ResponsiveTablePublicApi
  getFooterText: () => string
  setFooterText: (value: string | null) => Ui5ResponsiveTablePublicApi
  getShowNoData: () => boolean
  setShowNoData: (value: boolean) => Ui5ResponsiveTablePublicApi
  getNoDataText: () => string
  setNoDataText: (value: string | null) => Ui5ResponsiveTablePublicApi
  getShowSeparators: () => Ui5ResponsiveTableSeparators
  setShowSeparators: (value: Ui5ResponsiveTableSeparators) => Ui5ResponsiveTablePublicApi
  getHeaderLevel: () => Ui5ResponsiveTableHeaderLevel
  setHeaderLevel: (value: Ui5ResponsiveTableHeaderLevel) => Ui5ResponsiveTablePublicApi
  getAutoPopinMode: () => boolean
  setAutoPopinMode: (value: boolean) => Ui5ResponsiveTablePublicApi
  getContextualWidth: () => string | number
  setContextualWidth: (value: string | number) => Ui5ResponsiveTablePublicApi
  getShowOverlay: () => boolean
  setShowOverlay: (value: boolean) => Ui5ResponsiveTablePublicApi
  getColumns: () => Ui5ResponsiveTableColumnSource[]
  indexOfColumn: (column: Ui5ResponsiveTableColumnSource | string) => number
  addColumn: (column: Ui5ResponsiveTableColumnSource) => Ui5ResponsiveTablePublicApi
  insertColumn: (column: Ui5ResponsiveTableColumnSource, index: number) => Ui5ResponsiveTablePublicApi
  removeColumn: (column: Ui5ResponsiveTableColumnSource | number | string) => Ui5ResponsiveTableColumnSource | null
  removeAllColumns: () => Ui5ResponsiveTableColumnSource[]
  destroyColumns: () => Ui5ResponsiveTablePublicApi
  getHiddenInPopin: () => Ui5ColumnImportance[]
  setHiddenInPopin: (value: Ui5ColumnImportance[] | null) => Ui5ResponsiveTablePublicApi
  getFixedLayout: () => boolean | 'Strict'
  setFixedLayout: (value: boolean | 'Strict' | 'true' | 'false') => Ui5ResponsiveTablePublicApi
  getPopinLayout: () => 'Block' | 'GridLarge' | 'GridSmall'
  setPopinLayout: (value: 'Block' | 'GridLarge' | 'GridSmall') => Ui5ResponsiveTablePublicApi
  getBackgroundDesign: () => 'Solid' | 'Translucent' | 'Transparent'
  setBackgroundDesign: (value: 'Solid' | 'Translucent' | 'Transparent') => Ui5ResponsiveTablePublicApi
  getAlternateRowColors: () => boolean
  setAlternateRowColors: (value: boolean) => Ui5ResponsiveTablePublicApi
  focus: (focusInfo?: FocusOptions) => void
  /** Members inherited from sap.m.ListBase (items, selection, growing, swipe, events, ...). */
  [inherited: string]: unknown
}

/** Event fired by the table (own and inherited from sap.m.ListBase), with the table as source. */
export interface Ui5ResponsiveTableEvent {
  type: string
  target: Ui5ResponsiveTablePublicApi
  parameters: Record<string, unknown>
  getId: () => string
  getSource: () => Ui5ResponsiveTablePublicApi
  getParameter: (name: string) => unknown
  getParameters: () => Record<string, unknown>
  preventDefault: () => void
  isDefaultPrevented: () => boolean
}

export const ui5ResponsiveTableGroupHeaderContextKey: InjectionKey<Ui5ResponsiveTableGroupHeaderContext> = Symbol('ui5-responsive-table-group-header')

/** A row-field binding paired with a sap.m.Column API instance. */
export interface Ui5ResponsiveTableColumnBinding {
  key: string
  path?: string
  column: Ui5ColumnPublicApi
}

export type Ui5ResponsiveTableColumnSource = Ui5ResponsiveTableColumn | Ui5ResponsiveTableColumnBinding

export interface Ui5ResponsiveTableCellSlotContext {
  item: Ui5ResponsiveTableRow
  row: Ui5ResponsiveTableRow
  column: Ui5ResponsiveTableColumn
  value: unknown
  index: number
  bindingContext: ODataContext | undefined
}

export function resolveUi5ResponsiveTableColumn(source: Ui5ResponsiveTableColumnSource): Ui5ResponsiveTableResolvedColumn {
  if (!('column' in source))
    return source

  const column = source.column
  const slotApi = column as Ui5ColumnPublicApi & { getHeaderSlot?: () => (() => VNode[]) | undefined, getFooterSlot?: () => (() => VNode[]) | undefined }
  const header = column.getHeader() as { getText?: () => unknown, getDomRef?: () => HTMLElement | null, getRequired?: () => boolean } | null
  const footer = column.getFooter() as { getText?: () => unknown, getDomRef?: () => HTMLElement | null } | null
  const headerText = typeof header?.getText === 'function'
    ? header.getText()
    : header?.getDomRef?.()?.textContent
  const footerText = typeof footer?.getText === 'function'
    ? footer.getText()
    : footer?.getDomRef?.()?.textContent

  return {
    key: source.key,
    path: source.path,
    id: column.getId(),
    columnApi: column,
    headerMenu: column.getHeaderMenuInstance() as Ui5ResponsiveTableHeaderMenu | null,
    headerMenuAnchor: column,
    header: typeof headerText === 'string' ? headerText : '',
    headerSlot: slotApi.getHeaderSlot?.(),
    headerRequired: header?.getRequired?.() ?? false,
    footer,
    footerSlot: slotApi.getFooterSlot?.(),
    footerText: typeof footerText === 'string' ? footerText : undefined,
    width: column.getWidth(),
    hAlign: column.getHAlign(),
    vAlign: column.getVAlign(),
    styleClass: column.getStyleClass(),
    visible: column.getVisible(),
    minScreenWidth: column.getMinScreenWidth(),
    demandPopin: column.getDemandPopin(),
    popinDisplay: column.getPopinDisplay(),
    mergeDuplicates: column.getMergeDuplicates(),
    mergeFunctionName: column.getMergeFunctionName(),
    importance: column.getImportance(),
    autoPopinWidth: column.getAutoPopinWidth(),
    sortIndicator: column.getSortIndicator(),
  }
}

export type Ui5ResponsiveTableRow = Record<string, unknown>
