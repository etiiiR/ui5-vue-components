import type { VNode } from 'vue'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5TitleLevel = 'Auto' | 'H1' | 'H2' | 'H3' | 'H4' | 'H5' | 'H6'
export type Ui5TitleTextAlign = 'Initial' | 'Begin' | 'Center' | 'End' | 'Left' | 'Right'
export type Ui5TitleTextDirection = 'Inherit' | 'LTR' | 'RTL'
export type Ui5TitleWrappingType = 'Normal' | 'Hyphenated'
export type Ui5TitleContent = VNode

export interface Ui5CoreTitleLike {
  getId: () => string
  getText: () => string
  getLevel: () => Ui5TitleLevel
  getTooltip_AsString: () => string
}

export type Ui5TitleAssociation = string | Ui5CoreTitleLike | null

export interface Ui5TitleProps {
  id?: string
  visible?: boolean
  text?: string | null
  level?: Ui5TitleLevel
  titleStyle?: Ui5TitleLevel
  width?: string | null
  textAlign?: Ui5TitleTextAlign
  textDirection?: Ui5TitleTextDirection
  wrapping?: boolean
  wrappingType?: Ui5TitleWrappingType
  tooltip?: Ui5ElementTooltip
  layoutData?: unknown
  /** UI5 association ID; the associated core title is supplied by the consumer. */
  title?: Ui5TitleAssociation
  /** Vue VNode equivalent for SAP's single content aggregation. */
  content?: Ui5TitleContent | null
  /** Internal (sap.f.shellBar.Accessibility#onAfterRenderingSecondTitle): overrides the rendered aria-level. */
  _ariaLevel?: string
}

export type Ui5TitleProperty = Exclude<keyof Ui5TitleProps, 'id' | 'title' | 'tooltip' | 'layoutData' | '_ariaLevel'>

export interface Ui5TitleAccessibilityInfo {
  role: 'heading'
  description: string
  focusable: false
}

export interface Ui5TitlePublicApi {
  getId: () => string
  getDomRef: (id?: string) => HTMLElement | null
  getTextDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getProperty: (name: Ui5TitleProperty) => string | number | boolean | null
  setProperty: (name: Ui5TitleProperty, value: string | number | boolean | null) => Ui5TitlePublicApi
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5TitlePublicApi
  getText: () => string | null
  setText: (value: string | null) => Ui5TitlePublicApi
  getLevel: () => Ui5TitleLevel
  setLevel: (value: Ui5TitleLevel) => Ui5TitlePublicApi
  getTitleStyle: () => Ui5TitleLevel
  setTitleStyle: (value: Ui5TitleLevel) => Ui5TitlePublicApi
  getWidth: () => string | null
  setWidth: (value: string | null) => Ui5TitlePublicApi
  getTextAlign: () => Ui5TitleTextAlign
  setTextAlign: (value: Ui5TitleTextAlign) => Ui5TitlePublicApi
  getTextDirection: () => Ui5TitleTextDirection
  setTextDirection: (value: Ui5TitleTextDirection) => Ui5TitlePublicApi
  getWrapping: () => boolean
  setWrapping: (value: boolean) => Ui5TitlePublicApi
  getWrappingType: () => Ui5TitleWrappingType
  setWrappingType: (value: Ui5TitleWrappingType) => Ui5TitlePublicApi
  getTooltip: () => Ui5ElementTooltip
  setTooltip: (value: Ui5ElementTooltip) => Ui5TitlePublicApi
  getTooltip_AsString: () => string
  getTooltip_Text: () => string | null | undefined
  destroyTooltip: () => Ui5TitlePublicApi
  getLayoutData: () => unknown
  setLayoutData: (value: unknown) => Ui5TitlePublicApi
  destroyLayoutData: () => Ui5TitlePublicApi
  getAggregation: (name: string) => unknown
  setAggregation: (name: string, value: unknown) => Ui5TitlePublicApi
  destroyAggregation: (name: string) => Ui5TitlePublicApi
  getTitle: () => string | null
  setTitle: (value: Ui5TitleAssociation) => Ui5TitlePublicApi
  getContent: () => Ui5TitleContent | null
  setContent: (value: Ui5TitleContent | null) => Ui5TitlePublicApi
  destroyContent: () => Ui5TitlePublicApi
  getAccessibilityInfo: () => Ui5TitleAccessibilityInfo
  getTextsToBeHyphenated: () => { main: string }
  getDomRefsForHyphenatedTexts: () => { main: HTMLElement | null } | undefined
  _getToolbarInteractive: () => false
}
