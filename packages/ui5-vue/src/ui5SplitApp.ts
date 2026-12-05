import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5SplitContainerProps, Ui5SplitContainerPublicApi } from './ui5SplitContainer'

export type Ui5SplitAppHomeIcon = string | Record<string, string> | null

export interface Ui5SplitAppProps extends Ui5SplitContainerProps {
  homeIcon?: Ui5SplitAppHomeIcon
}

export interface Ui5SplitAppOrientationChangeEvent {
  readonly landscape: boolean
}

export interface Ui5SplitAppPublicApi extends Omit<Ui5SplitContainerPublicApi, 'getMetadata' | 'isA' | 'getProperty' | 'setProperty'> {
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getProperty: (name: string | 'homeIcon') => unknown
  setProperty: (name: string | 'homeIcon', value: unknown) => Ui5SplitAppPublicApi
  getHomeIcon: () => Ui5SplitAppHomeIcon
  setHomeIcon: (value: Ui5SplitAppHomeIcon) => Ui5SplitAppPublicApi
}
