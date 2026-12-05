import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5ObjectMarkerType = 'Flagged' | 'Favorite' | 'Draft' | 'Locked' | 'LockedBy' | 'Unsaved' | 'UnsavedBy'
export type Ui5ObjectMarkerVisibility = 'IconOnly' | 'TextOnly' | 'IconAndText'
export type Ui5ObjectMarkerReactiveAreaMode = 'Inline' | 'Overlay'
export type Ui5ObjectMarkerProperty = 'type' | 'reactiveAreaMode' | 'visibility' | 'additionalInfo' | 'visible' | 'tooltip'

export interface Ui5ObjectMarkerProps {
  id?: string
  type?: Ui5ObjectMarkerType | null
  reactiveAreaMode?: Ui5ObjectMarkerReactiveAreaMode
  visibility?: Ui5ObjectMarkerVisibility | null
  additionalInfo?: string
  visible?: boolean
  tooltip?: Ui5ElementTooltip
  layoutData?: unknown
  ariaLabelledBy?: string[]
  ariaDescribedBy?: string[]
}

export interface Ui5ObjectMarkerPressEvent { type: Ui5ObjectMarkerType | null, originalEvent: MouseEvent | KeyboardEvent }
export type Ui5ObjectMarkerPressHandler = (event: Ui5ObjectMarkerPressEvent, data?: unknown) => void
export interface Ui5ObjectMarkerAccessibilityInfo { type: string, description: string, focusable: boolean }
export interface Ui5ObjectMarkerPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getProperty: (name: Ui5ObjectMarkerProperty) => string | boolean | Ui5ElementTooltip
  setProperty: (name: Ui5ObjectMarkerProperty, value: string | boolean | Ui5ElementTooltip) => Ui5ObjectMarkerPublicApi
  getType: () => Ui5ObjectMarkerType | null
  setType: (value: Ui5ObjectMarkerType | null) => Ui5ObjectMarkerPublicApi
  getReactiveAreaMode: () => Ui5ObjectMarkerReactiveAreaMode
  setReactiveAreaMode: (value: Ui5ObjectMarkerReactiveAreaMode) => Ui5ObjectMarkerPublicApi
  getVisibility: () => Ui5ObjectMarkerVisibility | null
  setVisibility: (value: Ui5ObjectMarkerVisibility | null) => Ui5ObjectMarkerPublicApi
  getAdditionalInfo: () => string
  setAdditionalInfo: (value: string) => Ui5ObjectMarkerPublicApi
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5ObjectMarkerPublicApi
  getTooltip: () => Ui5ElementTooltip
  getTooltip_AsString: () => string | undefined
  getTooltip_Text: () => string | null | undefined
  setTooltip: (value: Ui5ElementTooltip) => Ui5ObjectMarkerPublicApi
  destroyTooltip: () => Ui5ObjectMarkerPublicApi
  getLayoutData: () => unknown
  setLayoutData: (value: unknown) => Ui5ObjectMarkerPublicApi
  destroyLayoutData: () => Ui5ObjectMarkerPublicApi
  getAggregation: { (name: 'tooltip'): Ui5ElementTooltip, (name: 'layoutData'): unknown, (name: string): unknown }
  setAggregation: (name: string, value: unknown) => Ui5ObjectMarkerPublicApi
  removeAggregation: (name: string, value?: unknown) => unknown
  destroyAggregation: (name: string) => Ui5ObjectMarkerPublicApi
  getAriaLabelledBy: () => string[]
  addAriaLabelledBy: (id: string) => Ui5ObjectMarkerPublicApi
  removeAriaLabelledBy: (id: string | number) => string | null
  removeAllAriaLabelledBy: () => string[]
  getAriaDescribedBy: () => string[]
  addAriaDescribedBy: (id: string) => Ui5ObjectMarkerPublicApi
  removeAriaDescribedBy: (id: string | number) => string | null
  removeAllAriaDescribedBy: () => string[]
  getAccessibilityInfo: () => Ui5ObjectMarkerAccessibilityInfo
  attachPress: ((handler: Ui5ObjectMarkerPressHandler, listener?: unknown) => Ui5ObjectMarkerPublicApi) & ((data: unknown, handler: Ui5ObjectMarkerPressHandler, listener?: unknown) => Ui5ObjectMarkerPublicApi)
  detachPress: (handler: Ui5ObjectMarkerPressHandler, listener?: unknown) => Ui5ObjectMarkerPublicApi
  firePress: (event?: MouseEvent | KeyboardEvent) => Ui5ObjectMarkerPublicApi
}
