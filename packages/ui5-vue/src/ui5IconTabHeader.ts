import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export interface Ui5IconTabItem {
  key: string
  /** The IconTabFilter id (default "<header id>-filter<index>"). */
  id?: string
  text: string
  icon?: string
  count?: string
  enabled?: boolean
  visible?: boolean
  separator?: boolean
  tooltip?: string
  /** sap.m.IconTabFilter iconColor (sap.ui.core.IconColor), default Default. */
  iconColor?: 'Default' | 'Positive' | 'Critical' | 'Negative' | 'Neutral' | 'Contrast' | 'NonInteractive' | 'Tile' | 'Marker'
  /** sap.m.IconTabFilter design (sap.m.IconTabFilterDesign), default Vertical. */
  design?: 'Vertical' | 'Horizontal'
  /** sap.m.IconTabFilter showAll: renders the count as the main text (sapMITBAll). */
  showAll?: boolean
  /** sap.m.IconTabFilter items: sub tabs listed by the filter's expand button; the filter shows as selected for them. */
  items?: Ui5IconTabItem[]
}
export type Ui5IconTabHeaderMode = 'Standard' | 'Inline'
export type Ui5IconTabDensityMode = 'Cozy' | 'Compact' | 'Inherit'
export type Ui5IconTabOverflowMode = 'End' | 'StartAndEnd'
export interface Ui5IconTabHeaderProps {
  id?: string
  selectedKey?: string | null
  visible?: boolean
  enabled?: boolean
  mode?: Ui5IconTabHeaderMode
  showSelection?: boolean
  showOverflowSelectList?: boolean
  backgroundDesign?: string
  enableTabReordering?: boolean
  maxNestingLevel?: number
  tabDensityMode?: Ui5IconTabDensityMode
  ariaTexts?: { headerLabel?: string, headerDescription?: string } | null
  tabsOverflowMode?: Ui5IconTabOverflowMode
  items?: Ui5IconTabItem[]
  /** Internal: IconTabBar content id for aria-controls and its upperCase property. */
  ariaControls?: string
  upperCase?: boolean
}
export interface Ui5IconTabSelectEvent {
  type: 'select'
  target: Ui5IconTabHeaderPublicApi
  parameters: Readonly<{ item: Ui5IconTabItem, key: string, previousKey: string }>
  getId: () => 'select'
  getSource: () => Ui5IconTabHeaderPublicApi
  getParameters: () => Readonly<{ item: Ui5IconTabItem, key: string, previousKey: string }>
}
export interface Ui5IconTabHeaderPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getItems: () => Ui5IconTabItem[]
  addItem: (item: Ui5IconTabItem) => Ui5IconTabHeaderPublicApi
  insertItem: (item: Ui5IconTabItem, index: number) => Ui5IconTabHeaderPublicApi
  removeItem: (item: Ui5IconTabItem | number) => Ui5IconTabItem | null
  removeAllItems: () => Ui5IconTabItem[]
  getSelectedKey: () => string
  setSelectedKey: (key: string) => Ui5IconTabHeaderPublicApi
  getFocusDomRef: () => HTMLElement | null
  focus: () => Ui5IconTabHeaderPublicApi
}

/** A strip item as the overflow calculation sees it: its outer width and whether it is a separator. */
export interface Ui5IconTabStripItem {
  size: number
  separator: boolean
}

/**
 * IconTabHeader#_findFirstVisibleItem: walking back from startIndex (default: the last item), the first item that still
 * fits next to the selected tab.
 */
export function ui5IconTabFirstVisibleItem(items: readonly Ui5IconTabStripItem[], tabStripWidth: number, selectedWidth: number, startIndex = items.length - 1) {
  let firstVisible = startIndex + 1
  let width = selectedWidth
  for (let index = startIndex; index >= 0; index--) {
    const size = items[index]!.size
    if (tabStripWidth < width + size)
      break
    width += size
    firstVisible = index
  }
  return firstVisible
}

/** IconTabHeader#_findLastVisibleItem: from startIndex on, the last item that still fits; a trailing separator is dropped. */
export function ui5IconTabLastVisibleItem(items: readonly Ui5IconTabStripItem[], tabStripWidth: number, selectedWidth: number, startIndex = 0) {
  let lastVisible = startIndex - 1
  let width = selectedWidth
  let index = startIndex
  for (; index < items.length; index++) {
    const size = items[index]!.size
    if (tabStripWidth < width + size)
      break
    width += size
    lastVisible = index
  }
  if (items[index - 1]?.separator)
    lastVisible -= 1
  return lastVisible
}
