import type { Ui5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5ListItemBaseProps, Ui5ListItemTextDirection } from './ui5ListItemBase'
import type { Ui5ListItemBasePropertyApi } from './ui5ListItemBaseApi'

export interface Ui5GroupHeaderListItemProps extends Ui5ListItemBaseProps {
  title?: string | null
  count?: string | null
  upperCase?: boolean
  titleTextDirection?: Ui5ListItemTextDirection
  tooltip?: Ui5ElementTooltip
}

export type Ui5GroupHeaderListItemProperty = Exclude<keyof Ui5GroupHeaderListItemProps, 'id' | 'ariaLabelledBy' | 'tooltip'>

export interface Ui5GroupHeaderListItemPublicApi extends Ui5ListItemBasePropertyApi<Ui5GroupHeaderListItemPublicApi>, Ui5ControlStyleClassApi<Ui5GroupHeaderListItemPublicApi> {
  getId: () => string
  getParent: () => unknown
  setParent: (parent: unknown) => Ui5GroupHeaderListItemPublicApi
  getList: () => unknown
  getTable: () => unknown
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getProperty: (name: Ui5GroupHeaderListItemProperty) => string | number | boolean | null
  setProperty: (name: Ui5GroupHeaderListItemProperty, value: string | number | boolean | null) => Ui5GroupHeaderListItemPublicApi
  getTitle: () => string
  setTitle: (value: string | null) => Ui5GroupHeaderListItemPublicApi
  getCount: () => string
  setCount: (value: string | null) => Ui5GroupHeaderListItemPublicApi
  getUpperCase: () => boolean
  setUpperCase: (value: boolean) => Ui5GroupHeaderListItemPublicApi
  getTitleTextDirection: () => Ui5ListItemTextDirection
  setTitleTextDirection: (value: Ui5ListItemTextDirection) => Ui5GroupHeaderListItemPublicApi
  getMode: () => 'None'
  shouldClearLastValue: () => true
  isGroupHeader: () => true
  getContentAnnouncement: () => string
  getTooltip: () => Ui5ElementTooltip
  setTooltip: (value: Ui5ElementTooltip) => Ui5GroupHeaderListItemPublicApi
  getTooltip_AsString: () => string | undefined
  getTooltip_Text: () => string | null | undefined
  destroyTooltip: () => Ui5GroupHeaderListItemPublicApi
}
