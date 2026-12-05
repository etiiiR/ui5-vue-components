import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export interface Ui5LightBoxItem {
  id?: string
  imageSrc: string
  alt?: string
  title: string
  subtitle?: string
}
export interface Ui5LightBoxProps {
  id?: string
  imageContent?: Ui5LightBoxItem[]
  open?: boolean
  visible?: boolean
}
export interface Ui5LightBoxPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getInterface: () => Ui5LightBoxPublicApi
  isDestroyed: () => boolean
  isDestroyStarted: () => boolean
  destroy: () => Ui5LightBoxPublicApi
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5LightBoxPublicApi
  toString: () => string
  getImageContent: () => Ui5LightBoxItem[]
  addImageContent: (item: Ui5LightBoxItem) => Ui5LightBoxPublicApi
  insertImageContent: (item: Ui5LightBoxItem, index: number) => Ui5LightBoxPublicApi
  indexOfImageContent: (item: Ui5LightBoxItem) => number
  removeImageContent: (item: Ui5LightBoxItem | number) => Ui5LightBoxItem | null
  removeAllImageContent: () => Ui5LightBoxItem[]
  destroyImageContent: () => Ui5LightBoxPublicApi
  open: () => Ui5LightBoxPublicApi
  close: () => Ui5LightBoxPublicApi
  isOpen: () => boolean
  invalidate: (origin?: unknown) => Ui5LightBoxPublicApi
  forceInvalidate: (origin?: unknown) => Ui5LightBoxPublicApi
}
