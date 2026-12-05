import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5NotificationListBaseProps, Ui5NotificationListBasePublicApi } from './ui5NotificationListBase'
import type { Ui5NotificationListItemProps } from './ui5NotificationListItem'

export interface Ui5NotificationListGroupProps extends Ui5NotificationListBaseProps {
  collapsed?: boolean
  autoPriority?: boolean
  showEmptyGroup?: boolean
  enableCollapseButtonWhenEmpty?: boolean
  showItemsCounter?: boolean
  items?: Ui5NotificationListItemProps[]
}

export interface Ui5NotificationListGroupPublicApi extends Ui5NotificationListBasePublicApi {
  getMetadata: () => Ui5ManagedObjectMetadata
  getCollapsed: () => boolean
  setCollapsed: (value: boolean) => Ui5NotificationListGroupPublicApi
  getAutoPriority: () => boolean
  setAutoPriority: (value: boolean) => Ui5NotificationListGroupPublicApi
  getShowEmptyGroup: () => boolean
  setShowEmptyGroup: (value: boolean) => Ui5NotificationListGroupPublicApi
  getEnableCollapseButtonWhenEmpty: () => boolean
  setEnableCollapseButtonWhenEmpty: (value: boolean) => Ui5NotificationListGroupPublicApi
  getShowItemsCounter: () => boolean
  setShowItemsCounter: (value: boolean) => Ui5NotificationListGroupPublicApi
  getItems: () => Ui5NotificationListItemProps[]
  getVisibleItems: () => Ui5NotificationListItemProps[]
  addItem: (item: Ui5NotificationListItemProps) => Ui5NotificationListGroupPublicApi
  insertItem: (item: Ui5NotificationListItemProps, index: number) => Ui5NotificationListGroupPublicApi
  removeItem: (item: Ui5NotificationListItemProps | number) => Ui5NotificationListItemProps | null
  removeAllItems: () => Ui5NotificationListItemProps[]
  destroyItems: () => Ui5NotificationListGroupPublicApi
  indexOfItem: (item: Ui5NotificationListItemProps) => number
  toggleCollapsed: () => Ui5NotificationListGroupPublicApi
}
