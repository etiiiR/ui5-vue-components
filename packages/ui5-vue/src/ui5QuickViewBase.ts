import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5NavContainerEvent, Ui5NavContainerPublicApi, Ui5NavPage } from './ui5NavContainer'

export interface Ui5QuickViewBaseProps {
  id?: string
  pages?: Ui5NavPage[]
  initialPage?: string | null
  visible?: boolean
  width?: string
  height?: string
}

export interface Ui5QuickViewBaseEvent extends Omit<Ui5NavContainerEvent, 'target' | 'getSource' | 'getParameters'> {
  target: Ui5QuickViewBasePublicApi
  parameters: Ui5NavContainerEvent['parameters'] & { navOrigin?: unknown, isTopPage?: boolean }
  getSource: () => Ui5QuickViewBasePublicApi
  getParameters: () => Ui5QuickViewBaseEvent['parameters']
}

export interface Ui5QuickViewBasePublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getPages: () => Ui5NavPage[]
  addPage: (page: Ui5NavPage) => Ui5QuickViewBasePublicApi
  insertPage: (page: Ui5NavPage, index: number) => Ui5QuickViewBasePublicApi
  removePage: (page: Ui5NavPage | string | number) => Ui5NavPage | null
  removeAllPages: () => Ui5NavPage[]
  navigateBack: () => void
  getNavContainer: () => Ui5NavContainerPublicApi | null
  /** QuickViewBase#_processKeyboard: Shift+Enter navigates back. */
  processKeyboard: (event: KeyboardEvent) => void
}
