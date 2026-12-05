import type { InjectionKey, VNode } from 'vue'

export type Ui5MenuItemTextDirection = 'Inherit' | 'LTR' | 'RTL'
export type Ui5MenuItemSelectionMode = 'None' | 'SingleSelect' | 'MultiSelect'

export interface Ui5MenuItemSettings {
  id?: string
  text?: string
  icon?: string | null
  enabled?: boolean
  visible?: boolean
  selected?: boolean
  shortcutText?: string
  startsSection?: boolean
  textDirection?: Ui5MenuItemTextDirection
  key?: string | null
  items?: Ui5MenuItemSettings[]
  ariaDescribedBy?: Array<string | { getId: () => string }>
  tooltip?: string | null
}

export type Ui5MenuItemPressEventHandler = (event: Ui5MenuItemPressEvent) => void

export interface Ui5MenuItemPressEvent {
  readonly type: 'press'
  readonly target: Ui5MenuItemPublicApi
  readonly parameters: Readonly<Record<string, never>>
  getId: () => 'press'
  getSource: () => Ui5MenuItemPublicApi
  getParameter: (_name: string) => undefined
  getParameters: () => Readonly<Record<string, never>>
}

export interface Ui5MenuItemProps extends Omit<Ui5MenuItemSettings, 'key'> {
  /** Vue alias for SAP's `key` property because `key` is reserved by Vue's VNode API. */
  itemKey?: string | null
  /** Keyboard tab stop used by an owning menu's roving focus manager. */
  tabIndex?: number
  endContent?: VNode[]
}

export interface Ui5MenuItemPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getText: () => string
  setText: (value: string | null) => Ui5MenuItemPublicApi
  getIcon: () => string
  setIcon: (value: string | null) => Ui5MenuItemPublicApi
  getEnabled: () => boolean
  setEnabled: (value: boolean) => Ui5MenuItemPublicApi
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5MenuItemPublicApi
  getSelected: () => boolean
  setSelected: (value: boolean) => Ui5MenuItemPublicApi
  getShortcutText: () => string
  setShortcutText: (value: string | null) => Ui5MenuItemPublicApi
  getStartsSection: () => boolean
  setStartsSection: (value: boolean) => Ui5MenuItemPublicApi
  getTextDirection: () => Ui5MenuItemTextDirection
  setTextDirection: (value: Ui5MenuItemTextDirection) => Ui5MenuItemPublicApi
  getKey: () => string
  setKey: (value: string | null) => Ui5MenuItemPublicApi
  getItems: () => Ui5MenuItemSettings[]
  setItems: (value: Ui5MenuItemSettings[]) => Ui5MenuItemPublicApi
  addItem: (value: Ui5MenuItemSettings) => Ui5MenuItemPublicApi
  insertItem: (value: Ui5MenuItemSettings, index: number) => Ui5MenuItemPublicApi
  removeItem: (value: Ui5MenuItemSettings | number) => Ui5MenuItemSettings | null
  removeAllItems: () => Ui5MenuItemSettings[]
  indexOfItem: (value: Ui5MenuItemSettings) => number
  getEndContent: () => VNode[]
  addEndContent: (node: VNode) => Ui5MenuItemPublicApi
  insertEndContent: (node: VNode, index: number) => Ui5MenuItemPublicApi
  removeEndContent: (node: VNode | number | string) => VNode | null
  removeAllEndContent: () => VNode[]
  destroyEndContent: () => Ui5MenuItemPublicApi
  removeAllAriaDescribedBy: () => string[]
  getAriaDescribedBy: () => Array<string | { getId: () => string }>
  addAriaDescribedBy: (value: string | { getId: () => string }) => Ui5MenuItemPublicApi
  removeAriaDescribedBy: (value: string | { getId: () => string } | number) => string | null
  getTooltip: () => string
  setTooltip: (value: string | null) => Ui5MenuItemPublicApi
  isInteractive: () => boolean
  isFocusable: () => boolean
  isCountable: () => boolean
  firePress: () => Ui5MenuItemPublicApi
  attachPress: (handler: Ui5MenuItemPressEventHandler, listener?: unknown) => Ui5MenuItemPublicApi
  detachPress: (handler: Ui5MenuItemPressEventHandler, listener?: unknown) => Ui5MenuItemPublicApi
  getProperty: (name: 'text' | 'icon' | 'enabled' | 'visible' | 'selected' | 'shortcutText' | 'startsSection' | 'textDirection' | 'key') => string | boolean | null
  setProperty: (name: 'text' | 'icon' | 'enabled' | 'visible' | 'selected' | 'shortcutText' | 'startsSection' | 'textDirection' | 'key', value: unknown) => Ui5MenuItemPublicApi
  getMetadata: () => unknown
  isA: (name: string | string[]) => boolean
  toString: () => string
}

export const ui5MenuItemSelectionModeKey: InjectionKey<Ui5MenuItemSelectionMode> = Symbol.for('ui5-menu-item-selection-mode') as InjectionKey<Ui5MenuItemSelectionMode>
