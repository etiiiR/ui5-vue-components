import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export interface Ui5IconTabSeparatorProps {
  id?: string
  visible?: boolean
  icon?: string
  iconDensityAware?: boolean
}

export interface Ui5IconTabSeparatorPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5IconTabSeparatorPublicApi
  getIcon: () => string
  setIcon: (value: string | null) => Ui5IconTabSeparatorPublicApi
  getIconDensityAware: () => boolean
  setIconDensityAware: (value: boolean) => Ui5IconTabSeparatorPublicApi
  getProperty: (name: 'visible' | 'icon' | 'iconDensityAware') => boolean | string
  setProperty: (name: 'visible' | 'icon' | 'iconDensityAware', value: boolean | string | null) => Ui5IconTabSeparatorPublicApi
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
}
