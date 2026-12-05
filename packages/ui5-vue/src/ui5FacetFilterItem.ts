import type { InjectionKey, Ref } from 'vue'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5ListItemBaseProps } from './ui5ListItemBase'
import type { Ui5ListItemBasePropertyApi } from './ui5ListItemBaseApi'

export interface Ui5FacetFilterItemProps extends Ui5ListItemBaseProps {
  /** Vue adapter name for the SAP `key` property, which is reserved by Vue for vnode identity. */
  itemKey?: string | null
  text?: string | null
  count?: number | null
}

export type Ui5FacetFilterItemProperty = Exclude<keyof Ui5FacetFilterItemProps, 'id' | 'ariaLabelledBy'>

export interface Ui5FacetFilterItemPublicApi extends Ui5ListItemBasePropertyApi<Ui5FacetFilterItemPublicApi> {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getKey: () => string | null
  setKey: (value: string | null) => Ui5FacetFilterItemPublicApi
  getText: () => string | null
  setText: (value: string | null) => Ui5FacetFilterItemPublicApi
  getCount: () => number | null
  setCount: (value: number | null) => Ui5FacetFilterItemPublicApi
  setCounter: (value: number | null) => Ui5FacetFilterItemPublicApi
  getContentAnnouncement: () => string
  /** ManagedObject generic property access. */
  getProperty: (name: Ui5FacetFilterItemProperty) => unknown
  setProperty: (name: string, value: string | number | boolean | null) => Ui5FacetFilterItemPublicApi
}

/** Provided by FacetFilterList so its items can render FacetFilterItemRenderer's wrapping title class. */
export const ui5FacetFilterListWordWrapKey: InjectionKey<Readonly<Ref<boolean>>> = Symbol('ui5FacetFilterListWordWrap')
