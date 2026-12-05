import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5ListBasePublicApi } from './ui5ListBase'
import type { Ui5NotificationListGroupProps } from './ui5NotificationListGroup'
import type { Ui5NotificationListItemProps } from './ui5NotificationListItem'

export type Ui5NotificationListItemDefinition = Ui5NotificationListItemProps | Ui5NotificationListGroupProps

export interface Ui5NotificationListProps {
  id?: string
  items?: Ui5NotificationListItemDefinition[]
  headerText?: string
  footerText?: string
  visible?: boolean
  noDataText?: string
  ariaLabelledBy?: string[]
}

export interface Ui5NotificationListPublicApi extends Pick<Ui5ListBasePublicApi, 'getAccessibilityStates' | 'getAccessibilityType' | 'getGrowingInfo' | 'getItemsContainerDomRef' | 'getSelectedContextPaths' | 'getSelectedContexts' | 'getSelectedItem' | 'getSelectedItems' | 'getSize' | 'getSwipedItem' | 'getVisibleItems' | 'getMode' | 'setSelectedContextPaths' | 'requestItems' | 'scrollToIndex'> {
  removeSelections: (...args: Parameters<Ui5ListBasePublicApi['removeSelections']>) => Ui5NotificationListPublicApi
  selectAll: (...args: Parameters<Ui5ListBasePublicApi['selectAll']>) => Ui5NotificationListPublicApi
  setSelectedItem: (...args: Parameters<Ui5ListBasePublicApi['setSelectedItem']>) => Ui5NotificationListPublicApi
  setSelectedItemById: (...args: Parameters<Ui5ListBasePublicApi['setSelectedItemById']>) => Ui5NotificationListPublicApi
  swipeOut: (...args: Parameters<Ui5ListBasePublicApi['swipeOut']>) => Ui5NotificationListPublicApi
  setMode: (...args: Parameters<Ui5ListBasePublicApi['setMode']>) => Ui5NotificationListPublicApi
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getItems: () => Ui5NotificationListItemDefinition[]
  addItem: (item: Ui5NotificationListItemDefinition) => Ui5NotificationListPublicApi
  insertItem: (item: Ui5NotificationListItemDefinition, index: number) => Ui5NotificationListPublicApi
  removeItem: (item: Ui5NotificationListItemDefinition | number) => Ui5NotificationListItemDefinition | null
  removeAllItems: () => Ui5NotificationListItemDefinition[]
  destroyItems: () => Ui5NotificationListPublicApi
  indexOfItem: (item: Ui5NotificationListItemDefinition) => number
  getAccessibilityInfo: () => { type: string, description: string }
  focus: () => Ui5NotificationListPublicApi
}
