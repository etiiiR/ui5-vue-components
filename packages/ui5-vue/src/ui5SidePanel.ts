export type Ui5SidePanelPosition = 'Left' | 'Right'

export interface Ui5SidePanelProps {
  id?: string
  /** Whether the action bar is expanded (item texts shown); with a single item, whether its side content is open. */
  actionBarExpanded?: boolean
  ariaLabel?: string
  sidePanelResizable?: boolean
  sidePanelWidth?: string
  sidePanelMinWidth?: string
  sidePanelMaxWidth?: string
  sidePanelResizeStep?: number
  sidePanelResizeLargerStep?: number
  sidePanelPosition?: Ui5SidePanelPosition
  /** The selectedItem association: the id of the SidePanelItem whose side content is shown. */
  selectedItem?: string | null
}

export interface Ui5SidePanelItemProps {
  id?: string
  key?: string | null
  text?: string
  icon?: string
  enabled?: boolean
}

/** A SidePanelItem as the SidePanel reads it from its slot. */
export interface Ui5SidePanelItemInfo {
  id: string
  key: string | null
  text: string
  icon: string
  enabled: boolean
}

export interface Ui5SidePanelToggleEvent {
  item: Ui5SidePanelItemInfo
  expanded: boolean
  /** The toggle event allows preventDefault (SidePanel#fireToggle). */
  preventDefault: () => void
  isDefaultPrevented: () => boolean
}

/** Resize positions of SidePanel#_setSidePanelResizePosition. */
export const UI5_SIDE_PANEL_POSITION_MIN_WIDTH = 0
export const UI5_SIDE_PANEL_POSITION_INITIAL = 1
export const UI5_SIDE_PANEL_POSITION_MAX_WIDTH = 2
/** SIDE_PANEL_SPLIT_BREAKPOINT: wider side panels get sapFSPSplitView. */
export const UI5_SIDE_PANEL_SPLIT_BREAKPOINT = 560

export function createUi5SidePanelToggleEvent(item: Ui5SidePanelItemInfo, expanded: boolean): Ui5SidePanelToggleEvent {
  let prevented = false
  return {
    item,
    expanded,
    preventDefault: () => {
      prevented = true
    },
    isDefaultPrevented: () => prevented,
  }
}

/** SidePanel#_determineVisibleItems: how many action items fit in the action bar height. */
export function ui5SidePanelVisibleItems(actionBarHeight: number, gap: number, itemHeight: number): number {
  if (!(itemHeight + gap > 0))
    return 0
  return Math.trunc((actionBarHeight + gap) / (itemHeight + gap))
}

/** SidePanel#_initItemNavigation: the items shown before the overflow item (which takes a slot when needed). */
export function ui5SidePanelOverflowLayout(itemCount: number, visibleItems: number): { showOverflow: boolean, maxItems: number } {
  const showOverflow = itemCount > visibleItems
  return { showOverflow, maxItems: showOverflow ? visibleItems - 1 : itemCount }
}

/** SidePanel#_calculatePixelWidth: percentages of the control width become pixels, other CSS sizes stay. */
export function ui5SidePanelPixelWidth(value: string | number, controlWidth: number): string {
  if (typeof value !== 'string')
    return `${value}px`
  const width = value.replace(/\s/g, '')
  return width.endsWith('%') ? `${Math.trunc(controlWidth * Number.parseFloat(width) / 100)}px` : width
}

/** SidePanel#onBeforeRendering: the expand / collapse arrow points where the action bar moves. */
export function ui5SidePanelExpandIcon(position: Ui5SidePanelPosition, actionBarExpanded: boolean): string {
  const right = position === 'Right' ? actionBarExpanded : !actionBarExpanded
  return `sap-icon://navigation-${right ? 'right' : 'left'}-arrow`
}

/** SidePanel#_getSideContentHeaderCloseBtn: a single item closes with an arrow, several items with "decline". */
export function ui5SidePanelCloseIcon(singleItem: boolean, phone: boolean, position: Ui5SidePanelPosition): string {
  if (!singleItem)
    return 'sap-icon://decline'
  return phone ? 'sap-icon://navigation-down-arrow' : `sap-icon://navigation-${position.toLowerCase()}-arrow`
}

/**
 * sap.ui.core.delegate.ItemNavigation (no cycling, page size = the visible items): the next focused index, or undefined
 * when the key does not navigate. Alt / Ctrl / Meta arrows are disabled (SidePanel#_initItemNavigation).
 */
export function ui5SidePanelNavigationIndex(event: { key: string, altKey?: boolean, ctrlKey?: boolean, metaKey?: boolean }, current: number, count: number, pageSize: number): number | undefined {
  if (count <= 0)
    return undefined
  const modified = event.altKey || event.ctrlKey || event.metaKey
  switch (event.key) {
    case 'ArrowDown':
    case 'ArrowRight':
      return modified ? undefined : Math.min(current + 1, count - 1)
    case 'ArrowUp':
    case 'ArrowLeft':
      return modified ? undefined : Math.max(current - 1, 0)
    case 'Home':
      return 0
    case 'End':
      return count - 1
    case 'PageDown':
      return Math.min(current + Math.max(pageSize, 1), count - 1)
    case 'PageUp':
      return Math.max(current - Math.max(pageSize, 1), 0)
    default:
      return undefined
  }
}
