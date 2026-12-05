import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export interface Ui5FixFlexProps {
  id?: string
  /** FixFlex#vertical: column layout (default) or a row (sapUiFixFlexRow). */
  vertical?: boolean
  /** FixFlex#fixFirst: the fixed part comes before the flexible one. */
  fixFirst?: boolean
  /** FixFlex#fixContentSize (sap.ui.core.CSSSize): height (vertical) or width of the fixed part; "auto" sizes it by content. */
  fixContentSize?: string
  /** FixFlex#minFlexSize (px): below it the whole FixFlex scrolls instead of the flexible part. */
  minFlexSize?: number
}

/** FixFlex#getScrollDelegate: the ScrollEnablement of the flexible part. */
export interface Ui5FixFlexScrollDelegate {
  getContainerDomRef: () => HTMLElement | null
  getVertical: () => boolean
  getHorizontal: () => boolean
  scrollTo: (x: number, y: number) => void
}

export interface Ui5FixFlexPublicApi {
  getId: () => string
  getDomRef: (suffix?: string) => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getVertical: () => boolean
  setVertical: (value: boolean) => Ui5FixFlexPublicApi
  getFixFirst: () => boolean
  setFixFirst: (value: boolean) => Ui5FixFlexPublicApi
  getFixContentSize: () => string
  setFixContentSize: (value: string) => Ui5FixFlexPublicApi
  getMinFlexSize: () => number
  setMinFlexSize: (value: number) => Ui5FixFlexPublicApi
  getScrollDelegate: () => Ui5FixFlexScrollDelegate
}
