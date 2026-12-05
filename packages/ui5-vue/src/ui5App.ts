import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5NavContainerEvent, Ui5NavContainerProps, Ui5NavContainerPublicApi } from './ui5NavContainer'

export type Ui5AppHomeIcon = string | Record<string, string> | null
export interface Ui5AppProps extends Ui5NavContainerProps {
  homeIcon?: Ui5AppHomeIcon
  backgroundColor?: string | null
  backgroundImage?: string | null
  backgroundRepeat?: boolean
  backgroundOpacity?: number
  mobileWebAppCapable?: boolean
  isTopLevel?: boolean
}
export interface Ui5AppOrientationChangeEvent {
  type: 'orientationChange'
  target: Ui5AppPublicApi
  parameters: { landscape: boolean }
  getId: () => string
  getSource: () => Ui5AppPublicApi
  getParameters: () => { landscape: boolean }
}
export interface Ui5AppPublicApi extends Ui5NavContainerPublicApi {
  getMetadata: () => Ui5ManagedObjectMetadata
  getHomeIcon: () => Ui5AppHomeIcon
  setHomeIcon: (value: Ui5AppHomeIcon) => Ui5AppPublicApi
  getBackgroundColor: () => string | null
  setBackgroundColor: (value: string | null) => Ui5AppPublicApi
  getBackgroundImage: () => string | null
  setBackgroundImage: (value: string | null) => Ui5AppPublicApi
  getBackgroundRepeat: () => boolean
  setBackgroundRepeat: (value: boolean) => Ui5AppPublicApi
  getBackgroundOpacity: () => number
  setBackgroundOpacity: (value: number) => Ui5AppPublicApi
  getMobileWebAppCapable: () => boolean
  setMobileWebAppCapable: (value: boolean) => Ui5AppPublicApi
  getIsTopLevel: () => boolean
  setIsTopLevel: (value: boolean) => Ui5AppPublicApi
}
export type Ui5AppEvent = Ui5NavContainerEvent | Ui5AppOrientationChangeEvent
