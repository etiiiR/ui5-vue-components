import type { InjectionKey, Ref } from 'vue'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export const ui5NavContainerPageActiveKey: InjectionKey<Readonly<Ref<boolean>>> = Symbol('ui5NavContainerPageActive')

export interface Ui5NavPage { id: string, title?: string, [key: string]: unknown }
export interface Ui5NavContainerProps {
  id?: string
  autoFocus?: boolean
  height?: string
  width?: string
  visible?: boolean
  defaultTransitionName?: string
  pages?: Ui5NavPage[]
  initialPage?: string | null
}
export type Ui5NavDirection = 'to' | 'back' | 'backToPage' | 'backToTop'
export interface Ui5NavContainerEvent {
  type: 'navigate' | 'afterNavigate' | 'navigationFinished'
  target: Ui5NavContainerPublicApi
  parameters: Readonly<{ from: Ui5NavPage | null, fromId: string, to: Ui5NavPage | null, toId: string, firstTime: boolean, isTo: boolean, isBack: boolean, isBackToTop: boolean, isBackToPage: boolean, direction: Ui5NavDirection, data?: unknown }>
  preventDefault: () => void
  isDefaultPrevented: () => boolean
  getId: () => string
  getSource: () => Ui5NavContainerPublicApi
  getParameters: () => Ui5NavContainerEvent['parameters']
}
export interface Ui5NavContainerPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getPages: () => Ui5NavPage[]
  addPage: (page: Ui5NavPage) => Ui5NavContainerPublicApi
  insertPage: (page: Ui5NavPage, index: number) => Ui5NavContainerPublicApi
  removePage: (page: Ui5NavPage | string | number) => Ui5NavPage | null
  removeAllPages: () => Ui5NavPage[]
  getPage: (id: string) => Ui5NavPage | null
  getCurrentPage: () => Ui5NavPage | null
  getPreviousPage: () => Ui5NavPage | null
  currentPageIsTopPage: () => boolean
  to: (page: string | Ui5NavPage, transitionName?: string, data?: unknown) => Ui5NavContainerPublicApi
  back: (data?: unknown) => Ui5NavContainerPublicApi
  backToPage: (pageId: string, data?: unknown) => Ui5NavContainerPublicApi
  backToTop: (data?: unknown) => Ui5NavContainerPublicApi
  insertPreviousPage: (pageId: string) => Ui5NavContainerPublicApi
  focus: () => Ui5NavContainerPublicApi
}
