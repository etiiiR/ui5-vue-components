import type { Ui5MessageBundles } from '@ui5-vue/core/ui5Messages'

export type Ui5NotificationListMessageKey = 'type' | 'notifications'

/** Accessibility info of the notification list. `notifications` is sap.f SHELLBAR_NOTIFICATIONS_TOOLTIP; `type` is our own translation. */
export const ui5NotificationListMessages: Ui5MessageBundles<Ui5NotificationListMessageKey> = {
  en: { type: 'Notification List', notifications: 'Notifications' },
  de: { type: 'Benachrichtigungsliste', notifications: 'Benachrichtigungen' },
  fr: { type: 'Liste de notifications', notifications: 'Notifications' },
  it: { type: 'Elenco notifiche', notifications: 'Notifiche' },
}
