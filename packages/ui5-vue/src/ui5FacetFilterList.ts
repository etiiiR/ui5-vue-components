import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5ListProps, Ui5ListPublicApi } from './ui5List'

export type Ui5FacetFilterListDataType = 'String' | 'Date' | 'DateTime' | 'Time' | 'Integer' | 'Float' | 'Boolean'

export interface Ui5FacetFilterListProps extends Ui5ListProps {
  title?: string | null
  wordWrap?: boolean
  multiSelect?: boolean
  active?: boolean
  enableCaseInsensitiveSearch?: boolean
  allCount?: number | null
  sequence?: number
  facetKey?: string | null
  showRemoveFacetIcon?: boolean
  retainListSequence?: boolean
  dataType?: Ui5FacetFilterListDataType
}

export interface Ui5FacetFilterListEvent {
  type: 'listOpen' | 'listClose' | 'search'
  target: Ui5FacetFilterListPublicApi
  parameters: Readonly<Record<string, unknown>>
  getSource: () => Ui5FacetFilterListPublicApi
  getParameter: (name: string) => unknown
  getParameters: () => Readonly<Record<string, unknown>>
  preventDefault: () => void
  isDefaultPrevented: () => boolean
}

type FacetFilterListListener = (event: Ui5FacetFilterListEvent, data?: unknown) => void
interface AttachFacetFilterListListener {
  (handler: FacetFilterListListener, listener?: unknown): Ui5FacetFilterListPublicApi
  (data: unknown, handler: FacetFilterListListener, listener?: unknown): Ui5FacetFilterListPublicApi
}
type DetachFacetFilterListListener = (handler: FacetFilterListListener, listener?: unknown) => Ui5FacetFilterListPublicApi

export interface Ui5FacetFilterListPublicApi extends Ui5ListPublicApi {
  getMetadata: () => Ui5ManagedObjectMetadata
  getTitle: () => string | null
  setTitle: (value: string | null) => Ui5FacetFilterListPublicApi
  getWordWrap: () => boolean
  setWordWrap: (value: boolean) => Ui5FacetFilterListPublicApi
  getMultiSelect: () => boolean
  setMultiSelect: (value: boolean) => Ui5FacetFilterListPublicApi
  getActive: () => boolean
  setActive: (value: boolean) => Ui5FacetFilterListPublicApi
  getEnableCaseInsensitiveSearch: () => boolean
  setEnableCaseInsensitiveSearch: (value: boolean) => Ui5FacetFilterListPublicApi
  getAllCount: () => number | null
  setAllCount: (value: number | null) => Ui5FacetFilterListPublicApi
  getSequence: () => number
  setSequence: (value: number) => Ui5FacetFilterListPublicApi
  getKey: () => string | null
  setKey: (value: string | null) => Ui5FacetFilterListPublicApi
  getShowRemoveFacetIcon: () => boolean
  setShowRemoveFacetIcon: (value: boolean) => Ui5FacetFilterListPublicApi
  getRetainListSequence: () => boolean
  setRetainListSequence: (value: boolean) => Ui5FacetFilterListPublicApi
  getDataType: () => Ui5FacetFilterListDataType
  setDataType: (value: Ui5FacetFilterListDataType) => Ui5FacetFilterListPublicApi
  attachListOpen: AttachFacetFilterListListener
  detachListOpen: DetachFacetFilterListListener
  attachListClose: AttachFacetFilterListListener
  detachListClose: DetachFacetFilterListListener
  attachSearch: AttachFacetFilterListListener
  detachSearch: DetachFacetFilterListListener
  fireListOpen: (parameters?: Record<string, unknown>) => Ui5FacetFilterListPublicApi
  fireListClose: (parameters?: Record<string, unknown>) => Ui5FacetFilterListPublicApi
  fireSearch: (parameters?: { term?: string }) => Ui5FacetFilterListPublicApi
}
