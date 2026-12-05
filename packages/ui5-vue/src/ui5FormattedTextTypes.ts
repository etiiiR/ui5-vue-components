import type { VNodeChild } from 'vue'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5FormattedTextLinkConversion = 'None' | 'ProtocolOnly' | 'All'
export type Ui5FormattedTextDirection = 'Inherit' | 'LTR' | 'RTL'
export type Ui5FormattedTextAlignment = 'Begin' | 'Center' | 'End' | 'Left' | 'Right' | 'Initial'

export interface Ui5FormattedTextProps {
  id?: string
  visible?: boolean
  htmlText?: string
  width?: string | null
  height?: string | null
  convertLinksToAnchorTags?: Ui5FormattedTextLinkConversion
  convertedLinksDefaultTarget?: string
  textDirection?: Ui5FormattedTextDirection
  textAlign?: Ui5FormattedTextAlignment
  disableStyleAttribute?: boolean
  controls?: VNodeChild[]
  tooltip?: string | null
}

export interface Ui5FormattedTextPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getFocusDomRef: () => HTMLAnchorElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5FormattedTextPublicApi
  getHtmlText: () => string
  setHtmlText: (value: string) => Ui5FormattedTextPublicApi
  getWidth: () => string | null
  setWidth: (value: string | null) => Ui5FormattedTextPublicApi
  getHeight: () => string | null
  setHeight: (value: string | null) => Ui5FormattedTextPublicApi
  getConvertLinksToAnchorTags: () => Ui5FormattedTextLinkConversion
  setConvertLinksToAnchorTags: (value: Ui5FormattedTextLinkConversion) => Ui5FormattedTextPublicApi
  getConvertedLinksDefaultTarget: () => string
  setConvertedLinksDefaultTarget: (value: string) => Ui5FormattedTextPublicApi
  getTextDirection: () => Ui5FormattedTextDirection
  setTextDirection: (value: Ui5FormattedTextDirection) => Ui5FormattedTextPublicApi
  getTextAlign: () => Ui5FormattedTextAlignment
  setTextAlign: (value: Ui5FormattedTextAlignment) => Ui5FormattedTextPublicApi
  getDisableStyleAttribute: () => boolean
  setDisableStyleAttribute: (value: boolean) => Ui5FormattedTextPublicApi
  getControls: () => VNodeChild[]
  setControls: (value: VNodeChild[]) => Ui5FormattedTextPublicApi
  addControl: (value: VNodeChild) => Ui5FormattedTextPublicApi
  insertControl: (value: VNodeChild, index: number) => Ui5FormattedTextPublicApi
  indexOfControl: (value: VNodeChild) => number
  removeControl: (index: number) => VNodeChild | null
  removeAllControls: () => VNodeChild[]
  destroyControls: () => Ui5FormattedTextPublicApi
  getProperty: (name: keyof Omit<Ui5FormattedTextProps, 'id' | 'controls' | 'tooltip'>) => unknown
  setProperty: (name: keyof Omit<Ui5FormattedTextProps, 'id' | 'controls' | 'tooltip'>, value: unknown) => Ui5FormattedTextPublicApi
  setUseLimitedRenderingRules: (value: boolean) => Ui5FormattedTextPublicApi
  getAccessibilityInfo: () => { description: string }
}
