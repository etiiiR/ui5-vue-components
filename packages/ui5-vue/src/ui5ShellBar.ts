import type { Ui5MenuButtonMenu } from './ui5MenuButton'
import type { Ui5OverflowToolbarPriority } from './ui5OverflowToolbar'

/** The ShellBarRangeSet (Device.media.initRangeSet in sap.f.ShellBar): borders 600, 1024, 1440 and 1920 px. */
export type Ui5ShellBarMediaRange = 'Phone' | 'Tablet' | 'Desktop' | 'LargeDesktop' | 'ExtraLargeDesktop'

export interface Ui5ShellBarProps {
  id?: string
  /** The main title (a Title, or the MenuButton of the menu when it has items). */
  title?: string
  secondTitle?: string
  /** URI of the home icon (company or product logo). */
  homeIcon?: string
  /** Custom tooltip of the home icon; "Logo" when empty. */
  homeIconTooltip?: string
  showMenuButton?: boolean
  showNavButton?: boolean
  showCopilot?: boolean
  showSearch?: boolean
  showNotifications?: boolean
  showProductSwitcher?: boolean
  notificationsNumber?: string
  /** The menu aggregation (sap.m.Menu) attached to the main title. */
  menu?: Ui5MenuButtonMenu | null
}

export interface Ui5ShellBarButtonEvent {
  /** The pressed button element. */
  button: HTMLElement | null
}
export interface Ui5ShellBarHomeIconEvent {
  /** The pressed home icon element. */
  icon: HTMLElement | null
}
export interface Ui5ShellBarCopilotEvent extends Ui5ShellBarButtonEvent {
  /** @deprecated Since 1.121 (always null). */
  image: null
}
export interface Ui5ShellBarAvatarEvent {
  /** The pressed profile avatar element. */
  avatar: HTMLElement | null
}

/** Device.media.getCurrentRange("ShellBarRangeSet", width) */
export function ui5ShellBarMediaRange(width: number): Ui5ShellBarMediaRange {
  if (width < 600)
    return 'Phone'
  if (width < 1024)
    return 'Tablet'
  if (width < 1440)
    return 'Desktop'
  if (width < 1920)
    return 'LargeDesktop'
  return 'ExtraLargeDesktop'
}

/** Kinds of the controls ShellBar#_assignControlsToOverflowToolbar puts after the ToolbarSpacer, in that order. */
export type Ui5ShellBarToolbarControl = 'search' | 'copilot' | 'notifications'

/** ShellBar#_assignControlsToOverflowToolbar: Search, CoPilot and Notifications (each when shown) before the additional content. */
export function ui5ShellBarToolbarControls(options: { showSearch: boolean, showCopilot: boolean, showNotifications: boolean }): Ui5ShellBarToolbarControl[] {
  const controls: Ui5ShellBarToolbarControl[] = []
  if (options.showSearch)
    controls.push('search')
  if (options.showCopilot)
    controls.push('copilot')
  if (options.showNotifications)
    controls.push('notifications')
  return controls
}

/**
 * The OverflowToolbarLayoutData priority of a toolbar control: Low (Factory / AdditionalContentSupport) unless set, and
 * AlwaysOverflow for everything in the Phone range (ResponsiveHandler#_transformToPhoneState).
 */
export function ui5ShellBarToolbarPriority(phone: boolean, own?: Ui5OverflowToolbarPriority): Ui5OverflowToolbarPriority {
  return phone ? 'AlwaysOverflow' : own ?? 'Low'
}

/** Which control holds the main title (ShellBar#_assignControlsToAdditionalBox). */
export function ui5ShellBarTitleControl(options: { title: string, showMenuButton: boolean, menuItemCount: number }): 'title' | 'megaMenu' | null {
  if (!options.title)
    return null
  if (options.showMenuButton)
    return 'title'
  return options.menuItemCount > 0 ? 'megaMenu' : 'title'
}

/** Accessibility#updateNotificationsNumber: the notifications tooltip with the number while the button is not in the overflow. */
export function ui5ShellBarNotificationsTooltip(tooltip: string, notificationsNumber: string, inOverflow: boolean) {
  const value = inOverflow ? '' : notificationsNumber
  return value ? `${value} ${tooltip}` : tooltip
}
