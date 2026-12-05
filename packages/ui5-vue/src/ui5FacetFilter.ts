import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5FacetFilterType = 'Simple' | 'Light'
export interface Ui5FacetFilterOption { key: string, text: string, count?: number, selected?: boolean }
export interface Ui5FacetFilterListData {
  key: string
  title: string
  active?: boolean
  /** FacetFilterList#allCount: shown as the facet's counter in the filter dialog (0 hides it). */
  allCount?: number
  items: Ui5FacetFilterOption[]
}
export interface Ui5FacetFilterProps {
  id?: string
  type?: Ui5FacetFilterType
  lists?: Ui5FacetFilterListData[]
  showPersonalization?: boolean
  liveSearch?: boolean
  showSummaryBar?: boolean
  showReset?: boolean
  showPopoverOKButton?: boolean
}
export interface Ui5FacetFilterEvent { type: 'reset' | 'confirm', target: Ui5FacetFilterPublicApi, parameters: Readonly<Record<string, unknown>> }
export interface Ui5FacetFilterPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getType: () => Ui5FacetFilterType
  setType: (value: Ui5FacetFilterType) => Ui5FacetFilterPublicApi
  getLists: () => Ui5FacetFilterListData[]
  addList: (list: Ui5FacetFilterListData) => Ui5FacetFilterPublicApi
  insertList: (list: Ui5FacetFilterListData, index: number) => Ui5FacetFilterPublicApi
  removeList: (list: Ui5FacetFilterListData | number) => Ui5FacetFilterListData | null
  removeAllLists: () => Ui5FacetFilterListData[]
  getShowReset: () => boolean
  setShowReset: (value: boolean) => Ui5FacetFilterPublicApi
  reset: () => Ui5FacetFilterPublicApi
  confirm: () => Ui5FacetFilterPublicApi
  openFilterDialog: () => Ui5FacetFilterPublicApi
}
