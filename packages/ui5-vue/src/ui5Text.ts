import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5TextDirection = 'Inherit' | 'LTR' | 'RTL'
export type Ui5TextAlign = 'Initial' | 'Begin' | 'Center' | 'End' | 'Left' | 'Right'
export type Ui5TextWrappingType = 'Normal' | 'Hyphenated'
export type Ui5TextEmptyIndicatorMode = 'On' | 'Off' | 'Auto'

export interface Ui5TextProps {
  id?: string
  visible?: boolean
  text?: string | null
  textDirection?: Ui5TextDirection
  wrapping?: boolean
  wrappingType?: Ui5TextWrappingType
  textAlign?: Ui5TextAlign
  width?: string | null
  maxLines?: number | null
  renderWhitespace?: boolean
  emptyIndicatorMode?: Ui5TextEmptyIndicatorMode
  tooltip?: Ui5ElementTooltip
  layoutData?: unknown
}

export type Ui5TextProperty = Exclude<keyof Ui5TextProps, 'id' | 'tooltip' | 'layoutData'>

export interface Ui5TextAccessibilityInfo {
  description: string
}

export interface Ui5TextPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  addStyleClass: (name: string) => Ui5TextPublicApi
  removeStyleClass: (name: string) => Ui5TextPublicApi
  hasStyleClass: (name: string) => boolean
  toggleStyleClass: (name: string, force?: boolean) => Ui5TextPublicApi
  getTextDomRef: () => HTMLElement | null
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5TextPublicApi
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getProperty: (name: Ui5TextProperty) => string | number | boolean | null
  setProperty: (name: Ui5TextProperty, value: string | number | boolean | null) => Ui5TextPublicApi
  getText: (normalize?: boolean) => string
  setText: (value: string) => Ui5TextPublicApi
  getTextDirection: () => Ui5TextDirection
  setTextDirection: (value: Ui5TextDirection) => Ui5TextPublicApi
  getWrapping: () => boolean
  setWrapping: (value: boolean) => Ui5TextPublicApi
  getWrappingType: () => Ui5TextWrappingType
  setWrappingType: (value: Ui5TextWrappingType) => Ui5TextPublicApi
  getTextAlign: () => Ui5TextAlign
  setTextAlign: (value: Ui5TextAlign) => Ui5TextPublicApi
  getWidth: () => string | null
  setWidth: (value: string | null) => Ui5TextPublicApi
  getMaxLines: () => number | null
  setMaxLines: (value: number | null) => Ui5TextPublicApi
  getRenderWhitespace: () => boolean
  setRenderWhitespace: (value: boolean) => Ui5TextPublicApi
  getEmptyIndicatorMode: () => Ui5TextEmptyIndicatorMode
  setEmptyIndicatorMode: (value: Ui5TextEmptyIndicatorMode) => Ui5TextPublicApi
  getTooltip: () => Ui5ElementTooltip
  setTooltip: (value: Ui5ElementTooltip) => Ui5TextPublicApi
  getTooltip_AsString: () => string | undefined
  getTooltip_Text: () => string | null | undefined
  destroyTooltip: () => Ui5TextPublicApi
  getLayoutData: () => unknown
  setLayoutData: (value: unknown) => Ui5TextPublicApi
  destroyLayoutData: () => Ui5TextPublicApi
  getAggregation: (name: string) => unknown
  setAggregation: (name: string, value: unknown) => Ui5TextPublicApi
  destroyAggregation: (name: string) => Ui5TextPublicApi
  hasMaxLines: () => boolean
  getAccessibilityInfo: () => Ui5TextAccessibilityInfo
  getTextsToBeHyphenated: () => { main: string }
  getDomRefsForHyphenatedTexts: () => { main: HTMLElement | null }
  getFormFormattedValue: () => string
  getFormValueProperty: () => 'text'
  getFormObservingProperties: () => ['text']
  getFormRenderAsControl: () => true
  hasLabelableHTMLElement: () => false
  _getToolbarInteractive: () => false
}
