import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5BreadcrumbsSeparatorStyle = 'Slash' | 'BackSlash' | 'DoubleSlash' | 'DoubleBackSlash' | 'GreaterThan' | 'DoubleGreaterThan'

/** Vue-friendly data shape for a sap.m.Link in the Breadcrumbs links aggregation. */
export interface Ui5BreadcrumbLink {
  id?: string
  text: string
  href?: string | null
  target?: string | null
  enabled?: boolean
  tooltip?: string | null
}

export interface Ui5BreadcrumbsProps {
  id?: string
  visible?: boolean
  links?: Ui5BreadcrumbLink[]
  currentLocation?: Ui5BreadcrumbLink | null
  currentLocationText?: string | null
  separatorStyle?: Ui5BreadcrumbsSeparatorStyle
  ariaLabel?: string
}

export interface Ui5BreadcrumbsPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5BreadcrumbsPublicApi
  getLinks: () => Ui5BreadcrumbLink[]
  setLinks: (value: Ui5BreadcrumbLink[]) => Ui5BreadcrumbsPublicApi
  addLink: (value: Ui5BreadcrumbLink) => Ui5BreadcrumbsPublicApi
  insertLink: (value: Ui5BreadcrumbLink, index: number) => Ui5BreadcrumbsPublicApi
  removeLink: (value: Ui5BreadcrumbLink | number | string) => Ui5BreadcrumbLink | null
  removeAllLinks: () => Ui5BreadcrumbLink[]
  indexOfLink: (value: Ui5BreadcrumbLink) => number
  getCurrentLocationText: () => string | null
  setCurrentLocationText: (value: string | null) => Ui5BreadcrumbsPublicApi
  getCurrentLocation: () => Ui5BreadcrumbLink | null
  setCurrentLocation: (value: Ui5BreadcrumbLink | null) => Ui5BreadcrumbsPublicApi
  getSeparatorStyle: () => Ui5BreadcrumbsSeparatorStyle
  setSeparatorStyle: (value: Ui5BreadcrumbsSeparatorStyle) => Ui5BreadcrumbsPublicApi
}
