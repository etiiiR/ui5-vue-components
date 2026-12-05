import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5ToolbarProps, Ui5ToolbarPublicApi } from './ui5Toolbar'

export type Ui5OverflowToolbarPriority = 'Disappear' | 'Low' | 'Medium' | 'High' | 'NeverOverflow' | 'AlwaysOverflow'

export interface Ui5OverflowToolbarProps extends Ui5ToolbarProps {
  asyncMode?: boolean
  /** Internal (sap.tnt.ToolHeaderRenderer): the overflow button renders before this content index instead of at the end. */
  _overflowButtonIndex?: number
  /** Internal (sap.tnt.ToolHeader#_getPopover): extra classes of the overflow popover. */
  _popoverClass?: string
  /** Internal (sap.tnt.ToolHeader#_getPopover): the overflow popover shows its arrow. */
  _popoverShowArrow?: boolean
  /** Internal (sap.f.ShellBar Factory#getOverflowToolbar): extra classes of the overflow button. */
  _overflowButtonClass?: string
  /** Internal (sap.f.ShellBar#_updateNotificationsIndicators): custom data (the badge) of the overflow button. */
  _overflowButtonCustomData?: unknown[]
  /** Internal (sap.f.ShellBar Factory#getOverflowToolbar): replaces the overflow button's badge invisible text. */
  _overflowButtonBadgeText?: (value: string) => string
  /** Internal (sap.f.ShellBar notifications #_onBeforeEnterOverflow / #_onAfterExitOverflow): the content indices in the overflow. */
  _onOverflowChange?: (indices: number[]) => void
}

export interface Ui5OverflowToolbarPublicApi extends Omit<Ui5ToolbarPublicApi, 'getMetadata' | 'isA' | 'toString' | 'getProperty' | 'setProperty'> {
  firePress: () => Ui5OverflowToolbarPublicApi
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getProperty: (name: keyof Ui5OverflowToolbarProps) => unknown
  setProperty: (name: keyof Ui5OverflowToolbarProps, value: unknown) => Ui5OverflowToolbarPublicApi
  getAsyncMode: () => boolean
  setAsyncMode: (value: boolean) => Ui5OverflowToolbarPublicApi
  closeOverflow: () => void
  _moveControlInSuitableCollection: (control: unknown, priority: Ui5OverflowToolbarPriority) => void
  _removeContentFromControlsCollections: (control: unknown) => void
}
