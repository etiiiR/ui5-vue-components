import type { ODataContext, ODataFilterDescriptor, ODataListBindingEventHandler, ODataListParameters, ODataSorter } from '@ui5-vue/odata/model'
import type { ODataV2Model } from '@ui5-vue/odata/v2'
import type { Ui5MacroColumnOverride } from './ui5MacroTable'
import type { ODataTableVariantCollection } from './ui5ODataTableVariants'

export interface Ui5SmartTableFilterBar {
  getFilters: () => ODataFilterDescriptor[]
  getBasicSearchValue?: () => string
  getParameterBindingPath?: () => string
  attachSearch?: (handler: () => void) => () => void
}

export interface Ui5SmartTableVariantState extends ODataTableVariantCollection {
  currentVariantId?: string
}

export interface Ui5SmartTableVariantStore {
  load: (key: string) => Ui5SmartTableVariantState | null | Promise<Ui5SmartTableVariantState | null>
  save: (key: string, state: Ui5SmartTableVariantState) => void | Promise<void>
}

export interface Ui5SmartTableProps {
  model: ODataV2Model
  entitySet: string
  tableBindingPath?: string
  tableType?: 'Table' | 'ResponsiveTable'
  header?: string
  showRowCount?: boolean
  enableAutoBinding?: boolean
  initiallyVisibleFields?: readonly string[] | string
  ignoredFields?: readonly string[] | string
  requestAtLeastFields?: readonly string[] | string
  smartFilterBar?: Ui5SmartTableFilterBar | null
  pageSize?: number
  rowKey?: string
  persistencyKey?: string
  variantStore?: Ui5SmartTableVariantStore
  useVariantManagement?: boolean
  listParameters?: ODataListParameters
  columnOverrides?: Readonly<Record<string, Ui5MacroColumnOverride>>
  enableExport?: boolean
  initialNoDataText?: string
}

export interface Ui5SmartTableBindingParams {
  path: string
  filters: ODataFilterDescriptor[]
  sorter: ODataSorter[]
  parameters: ODataListParameters
  events: {
    dataRequested?: ODataListBindingEventHandler
    dataReceived?: ODataListBindingEventHandler
  }
  preventTableBind?: boolean
}

export interface Ui5SmartTableRebindEvent {
  bindingParams: Ui5SmartTableBindingParams
  preventDefault: () => void
}

export interface Ui5SmartTableDataReceived {
  contexts: readonly ODataContext[]
  count?: number
  data?: unknown
  error?: unknown
}

export function createUi5SmartTableLocalVariantStore(storage?: Pick<Storage, 'getItem' | 'setItem'>): Ui5SmartTableVariantStore {
  const prefix = 'sap.ui.comp.smarttable.'
  return {
    load(key) {
      const backend = storage ?? (typeof localStorage === 'undefined' ? undefined : localStorage)
      const value = JSON.parse(backend?.getItem(prefix + key) ?? 'null') as Ui5SmartTableVariantState | null
      return value && Array.isArray(value.items) && value.items.every(item => item && typeof item.key === 'string' && typeof item.name === 'string'
        && Array.isArray(item.state?.columns) && Array.isArray(item.state.sorters) && item.state.filters && typeof item.state.filters === 'object')
        ? value
        : null
    },
    save(key, state) {
      const backend = storage ?? (typeof localStorage === 'undefined' ? undefined : localStorage)
      backend?.setItem(prefix + key, JSON.stringify(state))
    },
  }
}
