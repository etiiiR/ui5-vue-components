import type { VNodeChild } from 'vue'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5ViewSettingsTitleAlignment = 'Auto' | 'Start' | 'Center' | 'None'
export type Ui5ViewSettingsFilterSearchOperator = 'AnyWordStartsWith' | 'Contains' | 'StartsWith' | 'Equals'

export interface Ui5ViewSettingsItem {
  key: string
  text: string
  enabled?: boolean
  selected?: boolean
  tooltip?: string
  /** ViewSettingsItem#wrapping: the list item text wraps instead of truncating. */
  wrapping?: boolean
  values?: Ui5ViewSettingsItem[]
  multiSelect?: boolean
  /** sap.m.ViewSettingsCustomItem#customControl: shown on the filter detail page instead of the value list. */
  customControl?: VNodeChild | VNodeChild[]
  /** sap.m.ViewSettingsCustomItem#filterCount: the counter of a custom filter item. */
  filterCount?: number
}

export interface Ui5ViewSettingsCustomTab extends Ui5ViewSettingsItem {
  icon?: string
  title?: string
  content?: VNodeChild | VNodeChild[]
}

export interface Ui5ViewSettingsDialogProps {
  id?: string
  open?: boolean
  title?: string | null
  sortDescending?: boolean
  groupDescending?: boolean
  filterSearchOperator?: Ui5ViewSettingsFilterSearchOperator
  titleAlignment?: Ui5ViewSettingsTitleAlignment
  sortItems?: Ui5ViewSettingsItem[]
  groupItems?: Ui5ViewSettingsItem[]
  filterItems?: Ui5ViewSettingsItem[]
  presetFilterItems?: Ui5ViewSettingsItem[]
  customTabs?: Ui5ViewSettingsCustomTab[]
  selectedSortKey?: string | null
  selectedGroupKey?: string | null
  selectedPresetFilterKey?: string | null
  selectedFilterKeys?: Record<string, Record<string, boolean>>
}

export interface Ui5ViewSettingsDialogEvent<T extends Record<string, unknown> = Record<string, unknown>> {
  readonly type: 'confirm' | 'cancel' | 'reset' | 'resetFilters' | 'filterDetailPageOpened'
  readonly target: Ui5ViewSettingsDialogPublicApi
  readonly parameters: Readonly<T>
  getId: () => Ui5ViewSettingsDialogEvent['type']
  getSource: () => Ui5ViewSettingsDialogPublicApi
  getParameter: (name: keyof T) => T[keyof T] | undefined
  getParameters: () => Readonly<T>
}

// A type alias (not an interface) so it satisfies Record<string, unknown> event parameter constraints.
// eslint-disable-next-line ts/consistent-type-definitions
export type Ui5ViewSettingsDialogConfirmParameters = {
  sortItem: Ui5ViewSettingsItem | null
  sortDescending: boolean
  groupItem: Ui5ViewSettingsItem | null
  groupDescending: boolean
  presetFilterItem: Ui5ViewSettingsItem | null
  filterItems: Ui5ViewSettingsItem[]
  filterKeys: Record<string, boolean>
  filterCompoundKeys: Record<string, Record<string, boolean>>
  filterString: string
}

export interface Ui5ViewSettingsDialogPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getTitle: () => string | null
  setTitle: (value: string | null) => Ui5ViewSettingsDialogPublicApi
  getOpen: () => boolean
  isOpen: () => boolean
  open: (pageId?: string) => Ui5ViewSettingsDialogPublicApi
  close: () => Ui5ViewSettingsDialogPublicApi
  confirm: () => Ui5ViewSettingsDialogPublicApi
  reset: () => Ui5ViewSettingsDialogPublicApi
  getSelectedSortItem: () => Ui5ViewSettingsItem | null
  setSelectedSortItem: (itemOrKey: Ui5ViewSettingsItem | string | null) => Ui5ViewSettingsDialogPublicApi
  getSelectedGroupItem: () => Ui5ViewSettingsItem | null
  setSelectedGroupItem: (itemOrKey: Ui5ViewSettingsItem | string | null) => Ui5ViewSettingsDialogPublicApi
  getSelectedPresetFilterItem: () => Ui5ViewSettingsItem | null
  setSelectedPresetFilterItem: (itemOrKey: Ui5ViewSettingsItem | string | null) => Ui5ViewSettingsDialogPublicApi
  setFilterSearchCallback: (callback: ((query: string, text: string, item?: Ui5ViewSettingsItem) => boolean) | null) => Ui5ViewSettingsDialogPublicApi
  setSelectedFilterKeys: (keys: Record<string, boolean>) => Ui5ViewSettingsDialogPublicApi
  getSelectedFilterCompoundKeys: () => Record<string, Record<string, boolean>>
  setSelectedFilterCompoundKeys: (keys: Record<string, Record<string, boolean>>) => Ui5ViewSettingsDialogPublicApi
  getCustomTabs: () => Ui5ViewSettingsCustomTab[]
  addCustomTab: (tab: Ui5ViewSettingsCustomTab) => Ui5ViewSettingsDialogPublicApi
  insertCustomTab: (tab: Ui5ViewSettingsCustomTab, index: number) => Ui5ViewSettingsDialogPublicApi
  removeCustomTab: (tabOrIndex: Ui5ViewSettingsCustomTab | number) => Ui5ViewSettingsCustomTab | null
  removeAllCustomTabs: () => Ui5ViewSettingsCustomTab[]
  destroyCustomTabs: () => Ui5ViewSettingsDialogPublicApi
  indexOfCustomTab: (tab: Ui5ViewSettingsCustomTab) => number
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
}
