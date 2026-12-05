import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5LinkTextAlign = 'Initial' | 'Begin' | 'Center' | 'End' | 'Left' | 'Right'
export type Ui5LinkTextDirection = 'Inherit' | 'LTR' | 'RTL'
export type Ui5LinkControlAccessibleRole = 'Default' | 'Button'
export type Ui5LinkAriaHasPopup = 'None' | 'Dialog' | 'Grid' | 'Listbox' | 'Menu' | 'Tree' | 'True' | 'False'
export type Ui5LinkReactiveAreaMode = 'Inline' | 'Overlay'
export type Ui5LinkEmptyIndicatorMode = 'Off' | 'On' | 'Auto'

export interface Ui5LinkProps {
  id?: string
  visible?: boolean
  text?: string
  icon?: string
  endIcon?: string
  enabled?: boolean
  target?: string | null
  rel?: string | null
  width?: string | null
  href?: string | null
  validateUrl?: boolean
  wrapping?: boolean
  textAlign?: Ui5LinkTextAlign
  textDirection?: Ui5LinkTextDirection
  subtle?: boolean
  emphasized?: boolean
  ariaHasPopup?: Ui5LinkAriaHasPopup
  accessibleRole?: Ui5LinkControlAccessibleRole
  reactiveAreaMode?: Ui5LinkReactiveAreaMode
  emptyIndicatorMode?: Ui5LinkEmptyIndicatorMode
  ariaLabelledBy?: Array<string | { getId: () => string }>
  ariaDescribedBy?: Array<string | { getId: () => string }>
  tooltip?: Ui5ElementTooltip
}

export interface Ui5LinkPressEvent {
  readonly type: 'press'
  readonly target: Ui5LinkPublicApi
  readonly parameters: Readonly<{ ctrlKey: boolean, metaKey: boolean }>
  defaultPrevented: boolean
  preventDefault: () => void
  getId: () => 'press'
  getSource: () => Ui5LinkPublicApi
  getParameter: (name: 'ctrlKey' | 'metaKey') => boolean | undefined
  getParameters: () => Readonly<{ ctrlKey: boolean, metaKey: boolean }>
}

export type Ui5LinkProperty = Exclude<keyof Ui5LinkProps, 'id' | 'ariaLabelledBy' | 'ariaDescribedBy'>

export interface Ui5LinkAccessibilityInfo {
  role: 'link' | 'button'
  type: string | undefined
  description: string
  focusable: boolean
  enabled: boolean
}

export interface Ui5LinkPublicApi {
  getId: () => string
  getDomRef: () => HTMLAnchorElement | null
  addStyleClass: (name: string) => Ui5LinkPublicApi
  removeStyleClass: (name: string) => Ui5LinkPublicApi
  hasStyleClass: (name: string) => boolean
  toggleStyleClass: (name: string, force?: boolean) => Ui5LinkPublicApi
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5LinkPublicApi
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getProperty: (name: Ui5LinkProperty) => string | boolean | null
  setProperty: (name: Ui5LinkProperty, value: string | boolean | null) => Ui5LinkPublicApi
  focus: () => void
  getAccessKeysFocusTarget: () => HTMLAnchorElement | null
  getText: () => string
  setText: (value: string) => Ui5LinkPublicApi
  getIcon: () => string
  setIcon: (value: string) => Ui5LinkPublicApi
  getEndIcon: () => string
  setEndIcon: (value: string) => Ui5LinkPublicApi
  getHref: () => string | null
  setHref: (value: string | null) => Ui5LinkPublicApi
  getEnabled: () => boolean
  setEnabled: (value: boolean) => Ui5LinkPublicApi
  getWrapping: () => boolean
  setWrapping: (value: boolean) => Ui5LinkPublicApi
  getTarget: () => string | null
  setTarget: (value: string | null) => Ui5LinkPublicApi
  getRel: () => string | null
  setRel: (value: string | null) => Ui5LinkPublicApi
  getWidth: () => string | null
  setWidth: (value: string | null) => Ui5LinkPublicApi
  getValidateUrl: () => boolean
  setValidateUrl: (value: boolean) => Ui5LinkPublicApi
  getTextAlign: () => Ui5LinkTextAlign
  setTextAlign: (value: Ui5LinkTextAlign) => Ui5LinkPublicApi
  getTextDirection: () => Ui5LinkTextDirection
  setTextDirection: (value: Ui5LinkTextDirection) => Ui5LinkPublicApi
  getSubtle: () => boolean
  setSubtle: (value: boolean) => Ui5LinkPublicApi
  getEmphasized: () => boolean
  setEmphasized: (value: boolean) => Ui5LinkPublicApi
  getAriaHasPopup: () => Ui5LinkAriaHasPopup
  setAriaHasPopup: (value: Ui5LinkAriaHasPopup) => Ui5LinkPublicApi
  getAccessibleRole: () => Ui5LinkControlAccessibleRole
  setAccessibleRole: (value: Ui5LinkControlAccessibleRole) => Ui5LinkPublicApi
  getReactiveAreaMode: () => Ui5LinkReactiveAreaMode
  setReactiveAreaMode: (value: Ui5LinkReactiveAreaMode) => Ui5LinkPublicApi
  getEmptyIndicatorMode: () => Ui5LinkEmptyIndicatorMode
  setEmptyIndicatorMode: (value: Ui5LinkEmptyIndicatorMode) => Ui5LinkPublicApi
  getTooltip: () => Ui5ElementTooltip
  getTooltip_AsString: () => string | undefined
  getTooltip_Text: () => string | null | undefined
  setTooltip: (value: Ui5ElementTooltip) => Ui5LinkPublicApi
  destroyTooltip: () => Ui5LinkPublicApi
  getAggregation: (name: string) => Ui5ElementTooltip
  setAggregation: (name: string, value: Ui5ElementTooltip) => Ui5LinkPublicApi
  removeAggregation: (name: string, value?: unknown) => unknown
  destroyAggregation: (name: string) => Ui5LinkPublicApi
  getAriaLabelledBy: () => Array<string | { getId: () => string }>
  setAriaLabelledBy: (value: Ui5LinkProps['ariaLabelledBy']) => Ui5LinkPublicApi
  addAriaLabelledBy: (value: string | { getId: () => string }) => Ui5LinkPublicApi
  removeAriaLabelledBy: (value: string | { getId: () => string }) => Ui5LinkPublicApi
  removeAllAriaLabelledBy: () => Ui5LinkPublicApi
  getAriaDescribedBy: () => Array<string | { getId: () => string }>
  setAriaDescribedBy: (value: Ui5LinkProps['ariaDescribedBy']) => Ui5LinkPublicApi
  addAriaDescribedBy: (value: string | { getId: () => string }) => Ui5LinkPublicApi
  removeAriaDescribedBy: (value: string | { getId: () => string }) => Ui5LinkPublicApi
  removeAllAriaDescribedBy: () => Ui5LinkPublicApi
  getAccessibilityInfo: () => Ui5LinkAccessibilityInfo
  getFormFormattedValue: () => string
  getFormValueProperty: () => 'text'
  getFormObservingProperties: () => ['text']
  getFormRenderAsControl: () => true
  getFormDoNotAdjustWidth: () => true
  hasLabelableHTMLElement: () => false
  _getToolbarInteractive: () => true
  _getTabindex: () => string
  _determineSelfReferencePresence: () => boolean
  firePress: (event?: Pick<MouseEvent, 'ctrlKey' | 'metaKey'>) => Ui5LinkPublicApi
}
