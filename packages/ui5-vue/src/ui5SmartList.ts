import type { ODataContext, ODataFilterInput, ODataListParameters, ODataSorter } from '@ui5-vue/odata/model'

export interface Ui5SmartListBindingParams {
  path: string
  parameters: ODataListParameters
  filters?: ODataFilterInput | null
  sorters: ODataSorter[]
  preventListBind?: boolean
}

export interface Ui5SmartListRebindEvent {
  bindingParams: Ui5SmartListBindingParams
  preventDefault: () => void
}

export interface Ui5SmartListDataReceived {
  contexts: readonly ODataContext[]
  count?: number
  error?: unknown
}
