import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5QuickViewGroupElementType = 'text' | 'link' | 'phone' | 'mobile' | 'email' | 'pageLink'
export interface Ui5QuickViewGroupElement {
  id?: string
  visible?: boolean
  label?: string
  value?: string
  url?: string
  target?: string
  type?: Ui5QuickViewGroupElementType
  pageLinkId?: string
  emailSubject?: string
}
export interface Ui5QuickViewGroup {
  id?: string
  visible?: boolean
  heading?: string
  elements?: Ui5QuickViewGroupElement[]
}
export interface Ui5QuickViewAvatar {
  src?: string
  initials?: string
  fallbackIcon?: string
  tooltip?: string
}
export interface Ui5QuickViewPageProps {
  id?: string
  pageId?: string
  header?: string
  title?: string
  titleUrl?: string
  crossAppNavCallback?: (() => unknown) | null
  description?: string
  icon?: string
  fallbackIcon?: string | null
  groups?: Ui5QuickViewGroup[]
  avatar?: Ui5QuickViewAvatar | null
}
export interface Ui5QuickViewPagePublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getPageId: () => string
  setPageId: (value: string) => Ui5QuickViewPagePublicApi
  getHeader: () => string
  setHeader: (value: string) => Ui5QuickViewPagePublicApi
  getTitle: () => string
  setTitle: (value: string) => Ui5QuickViewPagePublicApi
  getTitleUrl: () => string
  setTitleUrl: (value: string) => Ui5QuickViewPagePublicApi
  getCrossAppNavCallback: () => (() => unknown) | null
  setCrossAppNavCallback: (value: (() => unknown) | null) => Ui5QuickViewPagePublicApi
  getDescription: () => string
  setDescription: (value: string) => Ui5QuickViewPagePublicApi
  getIcon: () => string
  setIcon: (value: string) => Ui5QuickViewPagePublicApi
  getFallbackIcon: () => string | null
  setFallbackIcon: (value: string | null) => Ui5QuickViewPagePublicApi
  getGroups: () => Ui5QuickViewGroup[]
  addGroup: (value: Ui5QuickViewGroup) => Ui5QuickViewPagePublicApi
  insertGroup: (value: Ui5QuickViewGroup, index: number) => Ui5QuickViewPagePublicApi
  removeGroup: (value: Ui5QuickViewGroup | number) => Ui5QuickViewGroup | null
  removeAllGroups: () => Ui5QuickViewGroup[]
  indexOfGroup: (value: Ui5QuickViewGroup) => number
  getAvatar: () => Ui5QuickViewAvatar | null
  setAvatar: (value: Ui5QuickViewAvatar | null) => Ui5QuickViewPagePublicApi
  getProperty: (name: keyof Ui5QuickViewPageProps) => unknown
  setProperty: (name: keyof Ui5QuickViewPageProps, value: unknown) => Ui5QuickViewPagePublicApi
}
export interface Ui5QuickViewPageNavigateEvent {
  pageLinkId: string
  source: Ui5QuickViewGroupElement
}
