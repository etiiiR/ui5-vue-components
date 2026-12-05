import type { VNode } from 'vue'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5ObjectAttributeTextDirection = 'Inherit' | 'LTR' | 'RTL'
export type Ui5ObjectAttributeReactiveAreaMode = 'Inline' | 'Overlay'
export type Ui5ObjectAttributeAriaHasPopup = 'None' | 'Dialog' | 'Grid' | 'ListBox' | 'Menu' | 'Tree'

export interface Ui5ObjectAttributeProps {
  id?: string
  visible?: boolean
  title?: string | null
  text?: string | null
  active?: boolean | null
  textDirection?: Ui5ObjectAttributeTextDirection
  reactiveAreaMode?: Ui5ObjectAttributeReactiveAreaMode
  ariaHasPopup?: Ui5ObjectAttributeAriaHasPopup
  layoutData?: unknown
  tooltip?: Ui5ElementTooltip
}

export type Ui5ObjectAttributeProperty = Exclude<keyof Ui5ObjectAttributeProps, 'id' | 'tooltip'>

export interface Ui5ObjectAttributePressEvent {
  readonly type: 'press'
  readonly target: Ui5ObjectAttributePublicApi
  readonly parameters: Readonly<{ domRef: HTMLElement | null }>
  readonly originalEvent: MouseEvent | KeyboardEvent | undefined
  getId: () => 'press'
  getSource: () => Ui5ObjectAttributePublicApi
  getParameter: (name: 'domRef') => HTMLElement | null
  getParameters: () => Readonly<{ domRef: HTMLElement | null }>
}

export interface Ui5ObjectAttributeAccessibilityInfo {
  description: string
  focusable: boolean
  role?: 'link'
}

export interface Ui5ObjectAttributePublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getFocusDomRef: () => HTMLElement | null
  getPopupAnchorDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getProperty: (name: Ui5ObjectAttributeProperty) => string | boolean | null
  setProperty: (name: Ui5ObjectAttributeProperty, value: string | boolean | null) => Ui5ObjectAttributePublicApi
  getTitle: () => string | null
  setTitle: (value: string | null) => Ui5ObjectAttributePublicApi
  getText: () => string | null
  setText: (value: string | null) => Ui5ObjectAttributePublicApi
  getActive: () => boolean | null
  setActive: (value: boolean | null) => Ui5ObjectAttributePublicApi
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5ObjectAttributePublicApi
  getTextDirection: () => Ui5ObjectAttributeTextDirection
  setTextDirection: (value: Ui5ObjectAttributeTextDirection) => Ui5ObjectAttributePublicApi
  getReactiveAreaMode: () => Ui5ObjectAttributeReactiveAreaMode
  setReactiveAreaMode: (value: Ui5ObjectAttributeReactiveAreaMode) => Ui5ObjectAttributePublicApi
  getAriaHasPopup: () => Ui5ObjectAttributeAriaHasPopup
  setAriaHasPopup: (value: Ui5ObjectAttributeAriaHasPopup) => Ui5ObjectAttributePublicApi
  getTooltip: () => Ui5ElementTooltip
  getTooltip_AsString: () => string | undefined
  getTooltip_Text: () => string | null | undefined
  setTooltip: (value: Ui5ElementTooltip) => Ui5ObjectAttributePublicApi
  destroyTooltip: () => Ui5ObjectAttributePublicApi
  getLayoutData: () => unknown
  setLayoutData: (value: unknown) => Ui5ObjectAttributePublicApi
  destroyLayoutData: () => Ui5ObjectAttributePublicApi
  getAccessibilityInfo: () => Ui5ObjectAttributeAccessibilityInfo
  firePress: (event?: MouseEvent | KeyboardEvent) => Ui5ObjectAttributePublicApi
  getCustomContent: () => VNode | null
  setCustomContent: (value: VNode | null) => Ui5ObjectAttributePublicApi
  destroyCustomContent: () => Ui5ObjectAttributePublicApi
  getAggregation: {
    (name: 'tooltip'): Ui5ElementTooltip
    (name: 'customContent'): VNode | null
    (name: 'layoutData'): unknown
    (name: string): unknown
  }
  setAggregation: {
    (name: 'tooltip', value: Ui5ElementTooltip): Ui5ObjectAttributePublicApi
    (name: 'customContent', value: VNode | null): Ui5ObjectAttributePublicApi
    (name: 'layoutData', value: unknown): Ui5ObjectAttributePublicApi
    (name: string, value: unknown): Ui5ObjectAttributePublicApi
  }
  removeAggregation: (name: string, value?: unknown) => unknown
  destroyAggregation: (name: string) => Ui5ObjectAttributePublicApi
}
