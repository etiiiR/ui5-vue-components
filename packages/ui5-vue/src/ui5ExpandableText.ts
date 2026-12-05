import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5ExpandableTextDirection = 'Inherit' | 'LTR' | 'RTL'
export type Ui5ExpandableTextWrappingType = 'Normal' | 'Hyphenated'
export type Ui5ExpandableTextAlign = 'Begin' | 'Center' | 'End' | 'Left' | 'Right'
export type Ui5ExpandableTextOverflowMode = 'InPlace' | 'Popover'
export type Ui5ExpandableTextEmptyIndicatorMode = 'Off' | 'On' | 'Auto'

export interface Ui5ExpandableTextProps {
  id?: string
  visible?: boolean
  text?: string
  textDirection?: Ui5ExpandableTextDirection
  wrappingType?: Ui5ExpandableTextWrappingType
  textAlign?: Ui5ExpandableTextAlign
  renderWhitespace?: boolean
  overflowMode?: Ui5ExpandableTextOverflowMode
  maxCharacters?: number
  expanded?: boolean
  emptyIndicatorMode?: Ui5ExpandableTextEmptyIndicatorMode
  tooltip?: string | null
}

export type Ui5ExpandableTextProperty = Exclude<keyof Ui5ExpandableTextProps, 'id'>

export interface Ui5ExpandableTextPublicApi {
  getId: () => string
  getDomRef: () => HTMLDivElement | null
  getTextDomRef: () => HTMLSpanElement | null
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5ExpandableTextPublicApi
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getProperty: (name: Ui5ExpandableTextProperty) => string | number | boolean | null
  setProperty: (name: Ui5ExpandableTextProperty, value: string | number | boolean | null) => Ui5ExpandableTextPublicApi
  getText: (normalize?: boolean) => string
  setText: (value: string) => Ui5ExpandableTextPublicApi
  getTextDirection: () => Ui5ExpandableTextDirection
  setTextDirection: (value: Ui5ExpandableTextDirection) => Ui5ExpandableTextPublicApi
  getWrappingType: () => Ui5ExpandableTextWrappingType
  setWrappingType: (value: Ui5ExpandableTextWrappingType) => Ui5ExpandableTextPublicApi
  getTextAlign: () => Ui5ExpandableTextAlign
  setTextAlign: (value: Ui5ExpandableTextAlign) => Ui5ExpandableTextPublicApi
  getRenderWhitespace: () => boolean
  setRenderWhitespace: (value: boolean) => Ui5ExpandableTextPublicApi
  getOverflowMode: () => Ui5ExpandableTextOverflowMode
  setOverflowMode: (value: Ui5ExpandableTextOverflowMode) => Ui5ExpandableTextPublicApi
  getMaxCharacters: () => number
  setMaxCharacters: (value: number) => Ui5ExpandableTextPublicApi
  getExpanded: () => boolean
  setExpanded: (value: boolean) => Ui5ExpandableTextPublicApi
  getEmptyIndicatorMode: () => Ui5ExpandableTextEmptyIndicatorMode
  setEmptyIndicatorMode: (value: Ui5ExpandableTextEmptyIndicatorMode) => Ui5ExpandableTextPublicApi
  getTooltip: () => string | null
  setTooltip: (value: string | null) => Ui5ExpandableTextPublicApi
  isExpandable: () => boolean
  getDisplayedText: () => string
  getAccessibilityInfo: () => { description: string }
  hasLabelableHTMLElement: () => false
}
