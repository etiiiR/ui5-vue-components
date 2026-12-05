import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5LinkPressEvent } from './ui5Link'

export type Ui5ObjectIdentifierTextDirection = 'Inherit' | 'LTR' | 'RTL'
export type Ui5ObjectIdentifierReactiveAreaMode = 'Inline' | 'Overlay'
export type Ui5ObjectIdentifierEmptyIndicatorMode = 'On' | 'Off' | 'Auto'
export type Ui5ObjectIdentifierProperty = 'title' | 'text' | 'badgeNotes' | 'badgePeople' | 'badgeAttachments' | 'visible' | 'titleActive' | 'reactiveAreaMode' | 'textDirection' | 'emptyIndicatorMode'

export interface Ui5ObjectIdentifierProps {
  id?: string
  title?: string | null
  text?: string | null
  badgeNotes?: boolean | null
  badgePeople?: boolean | null
  badgeAttachments?: boolean | null
  visible?: boolean
  titleActive?: boolean
  reactiveAreaMode?: Ui5ObjectIdentifierReactiveAreaMode
  textDirection?: Ui5ObjectIdentifierTextDirection
  emptyIndicatorMode?: Ui5ObjectIdentifierEmptyIndicatorMode
  tooltip?: Ui5ElementTooltip
  ariaLabelledBy?: string[]
  layoutData?: unknown
}

export interface Ui5ObjectIdentifierTitlePressEvent {
  domRef: HTMLElement | null
  originalEvent: MouseEvent | KeyboardEvent | Ui5LinkPressEvent
}

export interface Ui5ObjectIdentifierAccessibilityInfo {
  type: string
  description: string
  focusable: boolean
}

export interface Ui5ObjectIdentifierPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getTitleDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getProperty: (name: Ui5ObjectIdentifierProperty) => string | boolean | null
  setProperty: (name: Ui5ObjectIdentifierProperty, value: string | boolean | null) => Ui5ObjectIdentifierPublicApi
  getTitle: () => string | null
  setTitle: (value: string | null) => Ui5ObjectIdentifierPublicApi
  getText: () => string | null
  setText: (value: string | null) => Ui5ObjectIdentifierPublicApi
  getBadgeNotes: () => boolean
  setBadgeNotes: (value: boolean | null) => Ui5ObjectIdentifierPublicApi
  getBadgePeople: () => boolean
  setBadgePeople: (value: boolean | null) => Ui5ObjectIdentifierPublicApi
  getBadgeAttachments: () => boolean
  setBadgeAttachments: (value: boolean | null) => Ui5ObjectIdentifierPublicApi
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5ObjectIdentifierPublicApi
  getTitleActive: () => boolean
  setTitleActive: (value: boolean) => Ui5ObjectIdentifierPublicApi
  getReactiveAreaMode: () => Ui5ObjectIdentifierReactiveAreaMode
  setReactiveAreaMode: (value: Ui5ObjectIdentifierReactiveAreaMode) => Ui5ObjectIdentifierPublicApi
  getTextDirection: () => Ui5ObjectIdentifierTextDirection
  setTextDirection: (value: Ui5ObjectIdentifierTextDirection) => Ui5ObjectIdentifierPublicApi
  getEmptyIndicatorMode: () => Ui5ObjectIdentifierEmptyIndicatorMode
  setEmptyIndicatorMode: (value: Ui5ObjectIdentifierEmptyIndicatorMode) => Ui5ObjectIdentifierPublicApi
  getTooltip: () => Ui5ElementTooltip
  getTooltip_AsString: () => string | undefined
  getTooltip_Text: () => string | null | undefined
  setTooltip: (value: Ui5ElementTooltip) => Ui5ObjectIdentifierPublicApi
  destroyTooltip: () => Ui5ObjectIdentifierPublicApi
  getLayoutData: () => unknown
  setLayoutData: (value: unknown) => Ui5ObjectIdentifierPublicApi
  destroyLayoutData: () => Ui5ObjectIdentifierPublicApi
  getAggregation: { (name: 'tooltip'): Ui5ElementTooltip, (name: 'layoutData'): unknown, (name: string): unknown }
  setAggregation: (name: string, value: unknown) => Ui5ObjectIdentifierPublicApi
  removeAggregation: (name: string, value?: unknown) => unknown
  destroyAggregation: (name: string) => Ui5ObjectIdentifierPublicApi
  getAriaLabelledBy: () => string[]
  addAriaLabelledBy: (id: string) => Ui5ObjectIdentifierPublicApi
  removeAriaLabelledBy: (id: string | number) => string | null
  removeAllAriaLabelledBy: () => string[]
  getAccessibilityInfo: () => Ui5ObjectIdentifierAccessibilityInfo
  fireTitlePress: (event: MouseEvent | KeyboardEvent) => Ui5ObjectIdentifierPublicApi
}
