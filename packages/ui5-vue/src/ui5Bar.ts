import type { VNodeChild } from 'vue'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5BarDesign = 'Auto' | 'Header' | 'SubHeader' | 'Footer'
export type Ui5BarTitleAlignment = 'None' | 'Auto' | 'Start' | 'Center'
export type Ui5BarArea = 'contentLeft' | 'contentMiddle' | 'contentRight'
/** sap.m.IBarHTMLTag */
export type Ui5BarHTMLTag = 'Div' | 'Header' | 'Footer'
/** IBar contexts known to sap.m.Bar (BarInPageEnabler plus BarInAnyContentEnabler). */
export type Ui5BarContextName = 'footer' | 'header' | 'subheader' | 'dialogFooter'

export interface Ui5BarProps {
  id?: string
  visible?: boolean
  design?: Ui5BarDesign
  titleAlignment?: Ui5BarTitleAlignment
  enableFlexBox?: boolean
  translucent?: boolean
  contentLeft?: VNodeChild[]
  contentMiddle?: VNodeChild[]
  contentRight?: VNodeChild[]
  ariaLabelledBy?: string[]
  tooltip?: string | null
}

export interface Ui5BarPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5BarPublicApi
  getDesign: () => Ui5BarDesign
  setDesign: (value: Ui5BarDesign) => Ui5BarPublicApi
  getTitleAlignment: () => Ui5BarTitleAlignment
  setTitleAlignment: (value: Ui5BarTitleAlignment) => Ui5BarPublicApi
  getEnableFlexBox: () => boolean
  setEnableFlexBox: (value: boolean) => Ui5BarPublicApi
  getTranslucent: () => boolean
  setTranslucent: (value: boolean) => Ui5BarPublicApi
  getContentLeft: () => VNodeChild[]
  setContentLeft: (value: VNodeChild[]) => Ui5BarPublicApi
  addContentLeft: (value: VNodeChild) => Ui5BarPublicApi
  insertContentLeft: (value: VNodeChild, index: number) => Ui5BarPublicApi
  removeContentLeft: (value: number) => VNodeChild | null
  removeAllContentLeft: () => VNodeChild[]
  getContentMiddle: () => VNodeChild[]
  setContentMiddle: (value: VNodeChild[]) => Ui5BarPublicApi
  addContentMiddle: (value: VNodeChild) => Ui5BarPublicApi
  insertContentMiddle: (value: VNodeChild, index: number) => Ui5BarPublicApi
  removeContentMiddle: (value: number) => VNodeChild | null
  removeAllContentMiddle: () => VNodeChild[]
  getContentRight: () => VNodeChild[]
  setContentRight: (value: VNodeChild[]) => Ui5BarPublicApi
  addContentRight: (value: VNodeChild) => Ui5BarPublicApi
  insertContentRight: (value: VNodeChild, index: number) => Ui5BarPublicApi
  removeContentRight: (value: number) => VNodeChild | null
  removeAllContentRight: () => VNodeChild[]
  getHTMLTag: () => Ui5BarHTMLTag
  setHTMLTag: (value: Ui5BarHTMLTag) => Ui5BarPublicApi
  getContext: () => Record<Ui5BarContextName, { contextClass: string, tag: Ui5BarHTMLTag }>
  isContextSensitive: () => boolean
  /** IBar: applies the HTML tag and, for design Auto, the context classes a parent (Page, Dialog) requests. */
  applyTagAndContextClassFor: (context: Ui5BarContextName) => Ui5BarPublicApi
  /** @internal */
  _getRootAccessibilityRole: () => string
  /** @internal */
  _setRootAccessibilityRole: (value: string) => Ui5BarPublicApi
  /** @internal */
  _getRootAriaLevel: () => string | undefined
  /** @internal */
  _setRootAriaLevel: (value: string | undefined) => Ui5BarPublicApi
  /** @internal */
  _getAccessibilityRole: () => string | undefined
  getAriaLabelledBy: () => string[]
  setAriaLabelledBy: (value: string[]) => Ui5BarPublicApi
  addAriaLabelledBy: (value: string) => Ui5BarPublicApi
  removeAriaLabelledBy: (index: number) => string | null
  removeAllAriaLabelledBy: () => string[]
}
