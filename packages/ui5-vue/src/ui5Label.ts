import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5LabelDesign = 'Standard' | 'Bold'
export type Ui5LabelTextAlign = 'Begin' | 'Center' | 'End' | 'Left' | 'Right'
export type Ui5LabelTextDirection = 'Inherit' | 'LTR' | 'RTL'
export type Ui5LabelVerticalAlign = 'Inherit' | 'Top' | 'Middle' | 'Bottom'
export type Ui5LabelWrappingType = 'Normal' | 'Hyphenated'

export interface Ui5LabelOverflowToolbarLayoutData {
  isA: (name: string) => boolean
  getGroup: () => string
}

export interface Ui5LabelOverflowToolbarParent {
  isA: (name: string) => boolean
  indexOfContent: (control: unknown) => number
}

export interface Ui5LabelOverflowToolbarControlContext {
  getParent?: () => Ui5LabelOverflowToolbarParent | null
  getLayoutData?: () => unknown
}

export interface Ui5LabelAssociatedControl {
  getId: () => string
  getIdForLabel?: () => string
  hasLabelableHTMLElement?: () => boolean
  getLayoutData?: () => unknown
  getRequired?: () => boolean
  isA?: (name: string | string[]) => boolean
  getProperty?: (name: string) => unknown
  setProperty?: (name: string, value: unknown) => unknown
}

export interface Ui5LabelProps {
  id?: string
  visible?: boolean
  text?: string | null
  design?: Ui5LabelDesign
  textAlign?: Ui5LabelTextAlign
  textDirection?: Ui5LabelTextDirection
  width?: string | null
  required?: boolean
  displayOnly?: boolean
  wrapping?: boolean
  wrappingType?: Ui5LabelWrappingType
  vAlign?: Ui5LabelVerticalAlign
  showColon?: boolean
  /** Internal OpenUI5 access-key highlight reference property. */
  highlightAccKeysRef?: boolean
  labelFor?: string | Ui5LabelAssociatedControl | null
  tooltip?: Ui5ElementTooltip
  layoutData?: unknown
}

export type Ui5LabelProperty = keyof Omit<Ui5LabelProps, 'id' | 'labelFor' | 'tooltip' | 'layoutData'>

export interface Ui5LabelOverflowToolbarConfig {
  canOverflow: true
  propsUnrelatedToSize: ['design', 'required', 'displayOnly']
  onBeforeEnterOverflow: (label: Ui5LabelPublicApi & Ui5LabelOverflowToolbarControlContext) => void
  onAfterExitOverflow: (label: Ui5LabelPublicApi) => void
}

export interface Ui5LabelAccessibilityInfo {
  description: string | null
  required: boolean
}

export interface Ui5LabelPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  addStyleClass: (name: string) => Ui5LabelPublicApi
  removeStyleClass: (name: string) => Ui5LabelPublicApi
  hasStyleClass: (name: string) => boolean
  toggleStyleClass: (name: string, force?: boolean) => Ui5LabelPublicApi
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5LabelPublicApi
  getLayoutData: () => unknown
  setLayoutData: (value: unknown) => Ui5LabelPublicApi
  destroyLayoutData: () => Ui5LabelPublicApi
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getProperty: (name: Ui5LabelProperty) => string | boolean | null
  setProperty: (name: Ui5LabelProperty, value: string | boolean | null) => Ui5LabelPublicApi
  getDesign: () => Ui5LabelDesign
  setDesign: (value: Ui5LabelDesign) => Ui5LabelPublicApi
  getText: () => string | null
  setText: (value: string | null) => Ui5LabelPublicApi
  getTextAlign: () => Ui5LabelTextAlign
  setTextAlign: (value: Ui5LabelTextAlign) => Ui5LabelPublicApi
  getTextDirection: () => Ui5LabelTextDirection
  setTextDirection: (value: Ui5LabelTextDirection) => Ui5LabelPublicApi
  getWidth: () => string
  setWidth: (value: string) => Ui5LabelPublicApi
  getRequired: () => boolean
  setRequired: (value: boolean) => Ui5LabelPublicApi
  isRequired: () => boolean
  getDisplayOnly: () => boolean
  setDisplayOnly: (value: boolean) => Ui5LabelPublicApi
  isDisplayOnly: () => boolean
  getWrapping: () => boolean
  setWrapping: (value: boolean) => Ui5LabelPublicApi
  isWrapping: () => boolean
  getWrappingType: () => Ui5LabelWrappingType
  setWrappingType: (value: Ui5LabelWrappingType) => Ui5LabelPublicApi
  getVAlign: () => Ui5LabelVerticalAlign
  setVAlign: (value: Ui5LabelVerticalAlign) => Ui5LabelPublicApi
  getShowColon: () => boolean
  setShowColon: (value: boolean) => Ui5LabelPublicApi
  getHighlightAccKeysRef: () => boolean
  setHighlightAccKeysRef: (value: boolean) => Ui5LabelPublicApi
  getTooltip: () => Ui5ElementTooltip
  setTooltip: (value: Ui5ElementTooltip) => Ui5LabelPublicApi
  getTooltip_AsString: () => string | undefined
  getTooltip_Text: () => string | null | undefined
  destroyTooltip: () => Ui5LabelPublicApi
  getAggregation: (name: string) => unknown
  setAggregation: (name: string, value: unknown) => Ui5LabelPublicApi
  getLabelFor: () => string | null
  setLabelFor: (value: Ui5LabelProps['labelFor']) => Ui5LabelPublicApi
  getLabelForRendering: () => string | null
  getAccessibilityInfo: () => Ui5LabelAccessibilityInfo
  getOverflowToolbarConfig: () => Ui5LabelOverflowToolbarConfig
  getTextsToBeHyphenated: () => { main: string | null }
  getDomRefsForHyphenatedTexts: () => { main: HTMLElement | null }
  setIsInColumnHeaderContext: (value: boolean) => void
  hasLabelableHTMLElement: () => false
  _getToolbarInteractive: () => false
}
