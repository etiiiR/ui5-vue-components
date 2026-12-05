import type { Ui5AvatarColor } from './ui5Avatar'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5NotificationListBaseProps, Ui5NotificationListBasePublicApi, Ui5NotificationPriority } from './ui5NotificationListBase'

export interface Ui5NotificationListItemProps extends Ui5NotificationListBaseProps {
  description?: string
  authorInitials?: string | null
  truncate?: boolean
  hideShowMoreButton?: boolean
  authorAvatarColor?: Ui5AvatarColor
  processingMessage?: unknown
}

export interface Ui5NotificationListItemPublicApi extends Ui5NotificationListBasePublicApi {
  getMetadata: () => Ui5ManagedObjectMetadata
  getDescription: () => string
  setDescription: (value: string) => Ui5NotificationListItemPublicApi
  getAuthorInitials: () => string | null
  setAuthorInitials: (value: string | null) => Ui5NotificationListItemPublicApi
  getTruncate: () => boolean
  setTruncate: (value: boolean) => Ui5NotificationListItemPublicApi
  getHideShowMoreButton: () => boolean
  setHideShowMoreButton: (value: boolean) => Ui5NotificationListItemPublicApi
  getAuthorAvatarColor: () => Ui5AvatarColor
  setAuthorAvatarColor: (value: Ui5AvatarColor) => Ui5NotificationListItemPublicApi
  getAccessibilityInfo: () => { type: string, description: string, focusable: boolean }
}

export type Ui5NotificationListItemPriority = Ui5NotificationPriority
