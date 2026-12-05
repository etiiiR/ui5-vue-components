import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export interface Ui5HorizontalLayoutProps {
  id?: string
  /** HorizontalLayout#allowWrapping: without it every control sits in a nowrap sapUiHLayoutChildWrapper. */
  allowWrapping?: boolean
}

export interface Ui5HorizontalLayoutPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getAllowWrapping: () => boolean
  setAllowWrapping: (value: boolean) => Ui5HorizontalLayoutPublicApi
  getAccessibilityInfo: () => { children: unknown[] }
}
