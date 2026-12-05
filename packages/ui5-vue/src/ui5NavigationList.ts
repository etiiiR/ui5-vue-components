import type { ComputedRef, InjectionKey, Ref } from 'vue'

/** sap.tnt.NavigationListItemDesign */
export type Ui5NavigationListItemDesign = 'Default' | 'Action'
/** sap.tnt.SideNavigationDesign */
export type Ui5SideNavigationDesign = 'Decorated' | 'Plain'
/** sap.ui.core.aria.HasPopup */
export type Ui5NavigationListAriaHasPopup = 'None' | 'Menu' | 'ListBox' | 'Tree' | 'Grid' | 'Dialog'

/** What the select / press events report as their `item` parameter. */
export interface Ui5NavigationListItemInfo {
  id: string
  key: string
  text: string
  href?: string | null
  target?: string | null
}

/** NavigationListItemBase press (allowPreventDefault), also NavigationList / SideNavigation itemPress. */
export interface Ui5NavigationListPressEvent {
  item: Ui5NavigationListItemInfo
  ctrlKey: boolean
  shiftKey: boolean
  altKey: boolean
  metaKey: boolean
  defaultPrevented: boolean
  preventDefault: () => void
}

export interface Ui5NavigationListSelectEvent {
  item: Ui5NavigationListItemInfo
}

export function createUi5NavigationListPressEvent(item: Ui5NavigationListItemInfo, source?: Partial<Pick<KeyboardEvent, 'ctrlKey' | 'shiftKey' | 'altKey' | 'metaKey'>>): Ui5NavigationListPressEvent {
  const event: Ui5NavigationListPressEvent = {
    item,
    ctrlKey: Boolean(source?.ctrlKey),
    shiftKey: Boolean(source?.shiftKey),
    altKey: Boolean(source?.altKey),
    metaKey: Boolean(source?.metaKey),
    defaultPrevented: false,
    preventDefault: () => {
      event.defaultPrevented = true
    },
  }
  return event
}

/** Provided by Ui5NavigationList to its items. */
export interface Ui5NavigationListContext {
  /** NavigationListItemBase#_isListExpanded */
  expanded: ComputedRef<boolean>
  selectedKey: Readonly<Ref<string | undefined>>
  highlightedText: ComputedRef<string>
  /** NavigationList#_selectItem */
  selectItem: (item: Ui5NavigationListItemInfo) => void
  /** NavigationList itemPress: false when a listener prevented the default. */
  pressItem: (event: Ui5NavigationListPressEvent) => boolean
  /** The list is the popover list of a collapsed item (sapTntNLPopup, NavigationListItemBase#_isInsidePopover). */
  popup: boolean
  /** Closes the popover the popup list is in. */
  closePopup?: () => void
  /** Items register so the overflow menu can act on the real item (NavigationListMenuItem#_navItem). */
  registerItem?: (id: string, api: Ui5NavigationListItemApi) => () => void
  /** NavigationList#_overflowPress */
  openOverflowMenu?: (opener: HTMLElement) => void
  /** The overflow menu is open (the overflow item shows sapTntNLIActive). */
  overflowMenuOpen?: Readonly<Ref<boolean>>
}

/** What an item exposes to its list for the overflow menu. */
export interface Ui5NavigationListItemApi {
  info: () => Ui5NavigationListItemInfo
  /** NavigationListMenuItem#onclick: press, link, then the selection of a selectable item. */
  activateFromMenu: (source?: Partial<KeyboardEvent> | MouseEvent) => void
}
export const ui5NavigationListKey: InjectionKey<Ui5NavigationListContext> = Symbol('ui5NavigationList')

/** Provided by a first-level Ui5NavigationListItem (level 1 below it) and by Ui5NavigationListGroup (level 0). */
export interface Ui5NavigationListParentContext {
  level: number
  /** NavigationListItemBase#getAllParentsEnabled */
  enabled: ComputedRef<boolean>
}
export const ui5NavigationListParentKey: InjectionKey<Ui5NavigationListParentContext> = Symbol('ui5NavigationListParent')

/** Provided by Ui5SideNavigation to its NavigationLists: shared expanded state and selection. */
export interface Ui5SideNavigationContext {
  expanded: ComputedRef<boolean>
  selectedKey: Readonly<Ref<string | undefined>>
  selectItem: (item: Ui5NavigationListItemInfo) => void
  pressItem: (event: Ui5NavigationListPressEvent) => boolean
}
export const ui5SideNavigationKey: InjectionKey<Ui5SideNavigationContext> = Symbol('ui5SideNavigation')

/** sap/base/strings/highlightText as text segments (rendered as spans instead of HTML). */
export function ui5NavigationListHighlight(text: string, highlighted: string): Array<{ text: string, highlight: boolean }> {
  const lowerText = text.toLowerCase()
  const lowerHighlight = highlighted.toLowerCase()
  if (!lowerHighlight || !lowerText.includes(lowerHighlight))
    return [{ text, highlight: false }]
  // Map indexes of the lower-cased text back to the original (toLowerCase can change the length).
  const starts: number[] = []
  const ends: number[] = []
  let originalIndex = 0
  for (const character of text) {
    const lower = character.toLowerCase()
    const originalEnd = originalIndex + character.length
    for (let i = 0; i < lower.length; i++) {
      starts.push(originalIndex)
      ends.push(originalEnd)
    }
    originalIndex = originalEnd
  }
  const segments: Array<{ text: string, highlight: boolean }> = []
  let lastEnd = 0
  let index = lowerText.indexOf(lowerHighlight)
  while (index > -1) {
    const start = starts[index]!
    const end = ends[index + lowerHighlight.length - 1]!
    if (start > lastEnd)
      segments.push({ text: text.slice(lastEnd, start), highlight: false })
    segments.push({ text: text.slice(start, end), highlight: true })
    lastEnd = end
    index = lowerText.indexOf(lowerHighlight, index + lowerHighlight.length)
  }
  if (lastEnd < text.length)
    segments.push({ text: text.slice(lastEnd), highlight: false })
  return segments
}

/** NavigationList ItemNavigation: no cycling, page size 10, next / previous disabled with Alt or Meta. */
export const UI5_NAVIGATION_LIST_PAGE_SIZE = 10
export function ui5NavigationListNavigationIndex(event: Pick<KeyboardEvent, 'key' | 'altKey' | 'metaKey'>, current: number, count: number): number | undefined {
  if (!count)
    return undefined
  const last = count - 1
  const modified = event.altKey || event.metaKey
  switch (event.key) {
    case 'ArrowUp':
    case 'ArrowLeft':
      return modified ? undefined : Math.max(current - 1, 0)
    case 'ArrowDown':
    case 'ArrowRight':
      return modified ? undefined : Math.min(current + 1, last)
    case 'Home':
      return 0
    case 'End':
      return last
    case 'PageUp':
      return Math.max(current - UI5_NAVIGATION_LIST_PAGE_SIZE, 0)
    case 'PageDown':
      return Math.min(current + UI5_NAVIGATION_LIST_PAGE_SIZE, last)
    default:
      return undefined
  }
}

/**
 * NavigationList#_getFocusDomRefs from the rendered list: first-level anchors, group headers and, under expanded
 * parents, the second-level anchors, in document order.
 */
export function ui5NavigationListFocusTargets(list: HTMLElement): HTMLElement[] {
  // In a popover the parent item is focusable only when it is selectable (NavigationListItem#_getFocusDomRefs).
  return [...list.querySelectorAll<HTMLElement>('.sapTntNLIFirstLevel > a, .sapTntNLGroup, .sapTntNLISecondLevel > a, .sapTntNLNoData > div, .sapTntNLOverflow .sapTntNLI > a')]
    .filter(element => !element.closest('.sapTntNLIItemsContainerHidden') && !element.closest('.sapTntNLIHidden') && !element.closest('.sapTntNLIInPopover.sapTntNLIUnselectable'))
}

export interface Ui5NavigationListProps {
  id?: string
  width?: string
  expanded?: boolean
  selectedKey?: string
  highlightedText?: string
  ariaLabelledBy?: string[]
  ariaDescribedBy?: string[]
  /** Internal (SideNavigationRenderer): the list renders in the fixedItem area. */
  _fixed?: boolean
  /** Internal (NavigationListItem#createListForPopup): the list in the popover of a collapsed item. */
  _popup?: boolean
  /** Internal: the selection of the real list, shown in the popup list. */
  _popupSelectedKey?: string
  /** Internal: closes the popover of the popup list. */
  _closePopup?: () => void
  /** Internal (NavigationListItem#onPopupItemSelect): a popup selection selects the real item. */
  _popupSelect?: (item: Ui5NavigationListItemInfo) => void
  /** Internal (NavigationListItem#onPopupItemPress): a popup press is the real item's press. */
  _popupPress?: (event: Ui5NavigationListPressEvent) => boolean
}

export interface Ui5NavigationListGroupProps {
  id?: string
  text?: string
  enabled?: boolean
  visible?: boolean
  expanded?: boolean
  hasExpander?: boolean
  tooltip?: string
  /** Internal (NavigationListRenderer): the first group of the list. */
  _firstGroup?: boolean
}

export interface Ui5NavigationListItemProps {
  id?: string
  text?: string
  itemKey?: string
  icon?: string
  enabled?: boolean
  visible?: boolean
  selectable?: boolean
  expanded?: boolean
  hasExpander?: boolean
  href?: string | null
  target?: string | null
  design?: Ui5NavigationListItemDesign
  ariaHasPopup?: Ui5NavigationListAriaHasPopup
  textDirection?: 'Inherit' | 'LTR' | 'RTL'
  tooltip?: string
  /** Internal (NavigationList#_getOverflowItem): the "More" item of a collapsed list. */
  _overflow?: boolean
}
