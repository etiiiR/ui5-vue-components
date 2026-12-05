import type { Ui5IconTabDensityMode, Ui5IconTabHeaderMode, Ui5IconTabItem, Ui5IconTabOverflowMode, Ui5IconTabSelectEvent } from './ui5IconTabHeader'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export interface Ui5IconTabBarProps {
  id?: string
  showSelection?: boolean
  expandable?: boolean
  expanded?: boolean
  selectedKey?: string | null
  upperCase?: boolean
  stretchContentHeight?: boolean
  applyContentPadding?: boolean
  backgroundDesign?: string
  headerMode?: Ui5IconTabHeaderMode
  showOverflowSelectList?: boolean
  headerBackgroundDesign?: string
  enableTabReordering?: boolean
  maxNestingLevel?: number
  tabDensityMode?: Ui5IconTabDensityMode
  ariaTexts?: { headerLabel?: string, headerDescription?: string } | null
  tabsOverflowMode?: Ui5IconTabOverflowMode
  items?: Ui5IconTabItem[]
  visible?: boolean
  /** Internal: a style class of the IconTabHeader (a ResponsivePaddingsEnablement sapUi-Std-Padding class of the owner). */
  _headerClass?: string
}
export interface Ui5IconTabBarExpandEvent {
  type: 'expand'
  target: Ui5IconTabBarPublicApi
  parameters: Readonly<{ expand: boolean, collapse: boolean }>
  getId: () => 'expand'
  getSource: () => Ui5IconTabBarPublicApi
  getParameters: () => Readonly<{ expand: boolean, collapse: boolean }>
}
export interface Ui5IconTabBarPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getItems: () => Ui5IconTabItem[]
  addItem: (item: Ui5IconTabItem) => Ui5IconTabBarPublicApi
  insertItem: (item: Ui5IconTabItem, index: number) => Ui5IconTabBarPublicApi
  removeItem: (item: Ui5IconTabItem | number) => Ui5IconTabItem | null
  removeAllItems: () => Ui5IconTabItem[]
  destroyItems: () => Ui5IconTabBarPublicApi
  getSelectedKey: () => string
  setSelectedKey: (key: string) => Ui5IconTabBarPublicApi
  getExpanded: () => boolean
  setExpanded: (expanded: boolean) => Ui5IconTabBarPublicApi
  getSelectedItem: () => Ui5IconTabItem | null
  getFocusDomRef: () => HTMLElement | null
}
export interface Ui5IconTabBarSelectEvent extends Omit<Ui5IconTabSelectEvent, 'target' | 'getSource'> {
  target: Ui5IconTabBarPublicApi
  getSource: () => Ui5IconTabBarPublicApi
}
