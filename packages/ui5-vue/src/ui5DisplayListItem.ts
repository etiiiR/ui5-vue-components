import type { Ui5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5ListItemBaseProps, Ui5ListItemTextDirection } from './ui5ListItemBase'
import type { Ui5ListItemBasePropertyApi } from './ui5ListItemBaseApi'

export interface Ui5DisplayListItemProps extends Ui5ListItemBaseProps {
  label?: string | null
  value?: string | null
  valueTextDirection?: Ui5ListItemTextDirection
}

export type Ui5DisplayListItemProperty = Exclude<keyof Ui5DisplayListItemProps, 'id' | 'ariaLabelledBy'>

export interface Ui5DisplayListItemPublicApi extends Ui5ListItemBasePropertyApi<Ui5DisplayListItemPublicApi>, Ui5ControlStyleClassApi<Ui5DisplayListItemPublicApi> {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getProperty: (name: Ui5DisplayListItemProperty) => string | number | boolean | null
  setProperty: (name: Ui5DisplayListItemProperty, value: string | number | boolean | null) => Ui5DisplayListItemPublicApi
  getLabel: () => string | null
  setLabel: (value: string | null) => Ui5DisplayListItemPublicApi
  getValue: () => string | null
  setValue: (value: string | null) => Ui5DisplayListItemPublicApi
  getValueTextDirection: () => Ui5ListItemTextDirection
  setValueTextDirection: (value: Ui5ListItemTextDirection) => Ui5DisplayListItemPublicApi
  getContentAnnouncement: () => string
  getMode: () => ''
  isSelectable: () => boolean
}
