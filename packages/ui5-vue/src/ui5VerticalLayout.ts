import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export interface Ui5VerticalLayoutProps {
  id?: string
  /** VerticalLayout#width (sap.ui.core.CSSSize); unset leaves the inline-block at its content width. */
  width?: string | null
  /** VerticalLayout#enabled (EnabledPropagator). */
  enabled?: boolean
}

export interface Ui5VerticalLayoutPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getWidth: () => string | null
  setWidth: (value: string | null) => Ui5VerticalLayoutPublicApi
  getEnabled: () => boolean
  setEnabled: (value: boolean) => Ui5VerticalLayoutPublicApi
  getAccessibilityInfo: () => { children: unknown[] }
}
