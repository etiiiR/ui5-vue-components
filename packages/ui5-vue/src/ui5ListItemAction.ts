import type { Ui5ButtonEvent } from './ui5Button'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5ListItemActionType = 'Custom' | 'Edit' | 'Delete' | 'Navigation'
export type Ui5ListItemActionProperty = 'icon' | 'text' | 'visible' | 'type'

export interface Ui5ListItemActionProps {
  id?: string
  icon?: string
  text?: string
  visible?: boolean
  type?: Ui5ListItemActionType
}

export type Ui5ListItemActionPressEvent = Ui5ButtonEvent

export interface Ui5ListItemActionInfo {
  icon: string
  text: string
  shortcut?: string
}

export interface Ui5ListItemActionPublicApi {
  getId: () => string
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getProperty: (name: Ui5ListItemActionProperty) => string | boolean
  setProperty: (name: Ui5ListItemActionProperty, value: string | boolean) => Ui5ListItemActionPublicApi
  getIcon: () => string
  setIcon: (value: string) => Ui5ListItemActionPublicApi
  getText: () => string
  setText: (value: string) => Ui5ListItemActionPublicApi
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5ListItemActionPublicApi
  getType: () => Ui5ListItemActionType
  setType: (value: Ui5ListItemActionType) => Ui5ListItemActionPublicApi
  getActionInfo: () => Ui5ListItemActionInfo
  isEffective: () => boolean
}
