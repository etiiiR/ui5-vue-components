import type { Ui5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5ListItemBaseProps } from './ui5ListItemBase'
import type { Ui5ListItemBasePropertyApi } from './ui5ListItemBaseApi'

export interface Ui5ActionListItemProps extends Ui5ListItemBaseProps {
  text?: string | null
}

export type Ui5ActionListItemProperty = Exclude<keyof Ui5ActionListItemProps, 'id' | 'ariaLabelledBy'>

export interface Ui5ActionListItemPublicApi extends Ui5ListItemBasePropertyApi<Ui5ActionListItemPublicApi>, Ui5ControlStyleClassApi<Ui5ActionListItemPublicApi> {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getProperty: (name: Ui5ActionListItemProperty) => string | number | boolean | null
  setProperty: (name: Ui5ActionListItemProperty, value: string | number | boolean | null) => Ui5ActionListItemPublicApi
  getText: () => string | null
  setText: (value: string | null) => Ui5ActionListItemPublicApi
  getMode: () => 'None'
  getContentAnnouncement: () => string | null
  press: () => void
}
