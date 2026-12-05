import type { Ui5ModelBindingContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { VNode } from 'vue'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5DynamicPageBackgroundDesign = 'Standard' | 'List' | 'Solid' | 'Transparent'
export type Ui5DynamicPageMediaRange = 'Phone' | 'Tablet' | 'Desktop' | 'DesktopExtraLarge'
export type Ui5DynamicPageAggregationName = 'title' | 'header' | 'content' | 'footer' | 'landmarkInfo' | 'tooltip' | 'customData' | 'layoutData' | 'dependents' | 'dragDropConfig'
export type Ui5DynamicPageAssociationValue = string | { getId: () => string }
export type Ui5DynamicPageAssociationState = string | string[] | null
export type Ui5DynamicPagePropertyName = keyof Omit<Ui5DynamicPageProps, 'id' | 'tooltip' | 'landmarkInfo' | 'stickySubheaderProvider'>
export type Ui5DynamicPageLandmarkRole = 'None' | 'Banner' | 'Main' | 'Region' | 'Navigation' | 'Search' | 'Complementary' | 'Form' | 'ContentInfo'

export interface Ui5DynamicPageLandmarkInfo {
  rootRole?: Ui5DynamicPageLandmarkRole
  rootLabel?: string | null
  headerRole?: Ui5DynamicPageLandmarkRole
  headerLabel?: string | null
  contentRole?: Ui5DynamicPageLandmarkRole
  contentLabel?: string | null
  footerRole?: Ui5DynamicPageLandmarkRole
  footerLabel?: string | null
  headerContentLabel?: string | null
  [key: string]: unknown
}

export interface Ui5DynamicPageProps {
  id?: string
  visible?: boolean
  tooltip?: Ui5DynamicPageAggregationValue
  toggleHeaderOnTitleClick?: boolean
  showFooter?: boolean
  headerExpanded?: boolean
  headerPinned?: boolean
  preserveHeaderStateOnScroll?: boolean
  fitContent?: boolean
  backgroundDesign?: Ui5DynamicPageBackgroundDesign
  stickySubheaderProvider?: string | null
  landmarkInfo?: Ui5DynamicPageLandmarkInfo | null
  /** sap.f.DynamicPageHeader#pinnable for the header slot. */
  headerPinnable?: boolean
  /** Internal: replaces the aria-roledescription (the sap.f.semantic.SemanticPage sets "Semantic Page"). */
  _ariaRoleDescription?: string
}

export type Ui5DynamicPageAggregationValue = VNode | string | number | null | readonly (VNode | string | number | null)[]

export interface Ui5DynamicPageEvent {
  type: 'pinnedStateChange'
  target: Ui5DynamicPagePublicApi
  parameters: Readonly<{ pinned: boolean }>
  getId: () => 'pinnedStateChange'
  getSource: () => Ui5DynamicPagePublicApi
  getParameters: () => Readonly<{ pinned: boolean }>
  getParameter: (name: 'pinned') => boolean
}

export interface Ui5DynamicPageBreakpointChangeEvent {
  type: 'breakpointChange'
  target: Ui5DynamicPagePublicApi
  parameters: Readonly<{ currentRange: Ui5DynamicPageMediaRange, currentWidth: number }>
  getId: () => 'breakpointChange'
  getSource: () => Ui5DynamicPagePublicApi
  getParameters: () => Readonly<{ currentRange: Ui5DynamicPageMediaRange, currentWidth: number }>
  getParameter: (name: 'currentRange' | 'currentWidth') => Ui5DynamicPageMediaRange | number
}

export type Ui5DynamicPageEventHandler<Event> = (this: unknown, event: Event, data?: unknown) => void
export type Ui5DynamicPageBrowserEventHandler = (this: unknown, event: Event) => unknown

export interface Ui5DynamicPageScrollDelegate {
  getScrollTop: () => number
  getScrollLeft: () => number
  getScrollHeight: () => number
  getMaxScrollTop: () => number
  getContainerDomRef: () => HTMLElement | null
  scrollTo: (x: number, y: number, time?: number, callback?: () => void) => Ui5DynamicPageScrollDelegate
}

export interface Ui5DynamicPageFocusInfo {
  preventScroll?: boolean
}

export interface Ui5DynamicPagePublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getFocusDomRef: () => HTMLElement | null
  getFocusInfo: () => { id: string }
  applyFocusInfo: (focusInfo?: Ui5DynamicPageFocusInfo) => Ui5DynamicPagePublicApi
  getIdForLabel: () => string
  getScrollDelegate: () => Ui5DynamicPageScrollDelegate
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getModel: (modelName?: string) => Ui5ModelInstance | undefined
  setModel: (model: Ui5ModelInstance | null | undefined, modelName?: string) => Ui5DynamicPagePublicApi
  hasModel: (modelName?: string) => boolean
  getOwnModels: () => ReadonlyMap<string, Ui5ModelInstance>
  getBindingContext: (modelName?: string) => Ui5ModelBindingContext | null | undefined
  setBindingContext: (context: Ui5ModelBindingContext | null | undefined, modelName?: string) => Ui5DynamicPagePublicApi
  getBindingContextPath: (modelName?: string) => string | undefined
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5DynamicPagePublicApi
  addStyleClass: (name: string) => Ui5DynamicPagePublicApi
  removeStyleClass: (name: string) => Ui5DynamicPagePublicApi
  hasStyleClass: (name: string) => boolean
  toggleStyleClass: (name: string, force?: boolean) => Ui5DynamicPagePublicApi
  attachBrowserEvent: (eventType: string, handler: Ui5DynamicPageBrowserEventHandler, listener?: unknown) => Ui5DynamicPagePublicApi
  detachBrowserEvent: (eventType: string, handler: Ui5DynamicPageBrowserEventHandler, listener?: unknown) => Ui5DynamicPagePublicApi
  getAggregation: (name: Ui5DynamicPageAggregationName, defaultValue?: unknown) => unknown
  setAggregation: (name: Ui5DynamicPageAggregationName, value: unknown, suppressInvalidate?: boolean) => Ui5DynamicPagePublicApi
  addAggregation: (name: Ui5DynamicPageAggregationName, value: unknown, suppressInvalidate?: boolean) => Ui5DynamicPagePublicApi
  insertAggregation: (name: Ui5DynamicPageAggregationName, value: unknown, index: number, suppressInvalidate?: boolean) => Ui5DynamicPagePublicApi
  removeAggregation: (name: Ui5DynamicPageAggregationName, valueOrIndex: unknown, suppressInvalidate?: boolean) => unknown
  removeAllAggregation: (name: Ui5DynamicPageAggregationName, suppressInvalidate?: boolean) => unknown[]
  indexOfAggregation: (name: Ui5DynamicPageAggregationName, value: unknown) => number
  destroyAggregation: (name: Ui5DynamicPageAggregationName, suppressInvalidate?: boolean) => Ui5DynamicPagePublicApi
  getAssociation: (name: string, defaultForCreation?: null | string[]) => Ui5DynamicPageAssociationState
  setAssociation: (name: string, value: Ui5DynamicPageAssociationValue | null, suppressInvalidate?: boolean) => Ui5DynamicPagePublicApi
  addAssociation: (name: string, value: Ui5DynamicPageAssociationValue, suppressInvalidate?: boolean) => Ui5DynamicPagePublicApi
  removeAssociation: (name: string, valueOrIndex: Ui5DynamicPageAssociationValue | number, suppressInvalidate?: boolean) => string | null
  removeAllAssociation: (name: string, suppressInvalidate?: boolean) => string[]
  getProperty: (name: Ui5DynamicPagePropertyName) => unknown
  setProperty: (name: Ui5DynamicPagePropertyName, value: unknown) => Ui5DynamicPagePublicApi
  getToggleHeaderOnTitleClick: () => boolean
  setToggleHeaderOnTitleClick: (value: boolean) => Ui5DynamicPagePublicApi
  getShowFooter: () => boolean
  setShowFooter: (value: boolean) => Ui5DynamicPagePublicApi
  getHeaderExpanded: () => boolean
  setHeaderExpanded: (value: boolean) => Ui5DynamicPagePublicApi
  getHeaderPinned: () => boolean
  setHeaderPinned: (value: boolean) => Ui5DynamicPagePublicApi
  getPreserveHeaderStateOnScroll: () => boolean
  setPreserveHeaderStateOnScroll: (value: boolean) => Ui5DynamicPagePublicApi
  getFitContent: () => boolean
  setFitContent: (value: boolean) => Ui5DynamicPagePublicApi
  getBackgroundDesign: () => Ui5DynamicPageBackgroundDesign
  setBackgroundDesign: (value: Ui5DynamicPageBackgroundDesign) => Ui5DynamicPagePublicApi
  getStickySubheaderProvider: () => string | null
  setStickySubheaderProvider: (value: string | null) => Ui5DynamicPagePublicApi
  getTitle: () => unknown
  setTitle: (value: Ui5DynamicPageAggregationValue) => Ui5DynamicPagePublicApi
  getHeader: () => unknown
  setHeader: (value: Ui5DynamicPageAggregationValue) => Ui5DynamicPagePublicApi
  getContent: () => unknown
  setContent: (value: Ui5DynamicPageAggregationValue) => Ui5DynamicPagePublicApi
  getFooter: () => unknown
  setFooter: (value: Ui5DynamicPageAggregationValue) => Ui5DynamicPagePublicApi
  getLandmarkInfo: () => unknown
  setLandmarkInfo: (value: Ui5DynamicPageLandmarkInfo | VNode | null) => Ui5DynamicPagePublicApi
  destroyTitle: () => Ui5DynamicPagePublicApi
  destroyHeader: () => Ui5DynamicPagePublicApi
  destroyContent: () => Ui5DynamicPagePublicApi
  destroyFooter: () => Ui5DynamicPagePublicApi
  destroyLandmarkInfo: () => Ui5DynamicPagePublicApi
  getTooltip: () => Ui5DynamicPageAggregationValue | null
  setTooltip: (value: Ui5DynamicPageAggregationValue | null) => Ui5DynamicPagePublicApi
  getTooltip_AsString: () => string | undefined
  getTooltip_Text: () => unknown
  destroyTooltip: () => Ui5DynamicPagePublicApi
  getLayoutData: () => unknown
  setLayoutData: (value: unknown) => Ui5DynamicPagePublicApi
  destroyLayoutData: () => Ui5DynamicPagePublicApi
  attachEvent: (...args: unknown[]) => Ui5DynamicPagePublicApi
  attachEventOnce: (...args: unknown[]) => Ui5DynamicPagePublicApi
  detachEvent: (...args: unknown[]) => Ui5DynamicPagePublicApi
  fireEvent: (name: string, parameters?: Record<string, unknown>) => Ui5DynamicPagePublicApi
  attachPinnedStateChange: {
    (handler: Ui5DynamicPageEventHandler<Ui5DynamicPageEvent>, listener?: unknown): Ui5DynamicPagePublicApi
    (data: unknown, handler: Ui5DynamicPageEventHandler<Ui5DynamicPageEvent>, listener?: unknown): Ui5DynamicPagePublicApi
  }
  detachPinnedStateChange: {
    (handler: Ui5DynamicPageEventHandler<Ui5DynamicPageEvent>, listener?: unknown): Ui5DynamicPagePublicApi
    (data: unknown, handler: Ui5DynamicPageEventHandler<Ui5DynamicPageEvent>, listener?: unknown): Ui5DynamicPagePublicApi
  }
  firePinnedStateChange: (parameters: { pinned: boolean }) => Ui5DynamicPagePublicApi
  attachBreakpointChange: {
    (handler: Ui5DynamicPageEventHandler<Ui5DynamicPageBreakpointChangeEvent>, listener?: unknown): Ui5DynamicPagePublicApi
    (data: unknown, handler: Ui5DynamicPageEventHandler<Ui5DynamicPageBreakpointChangeEvent>, listener?: unknown): Ui5DynamicPagePublicApi
  }
  detachBreakpointChange: {
    (handler: Ui5DynamicPageEventHandler<Ui5DynamicPageBreakpointChangeEvent>, listener?: unknown): Ui5DynamicPagePublicApi
    (data: unknown, handler: Ui5DynamicPageEventHandler<Ui5DynamicPageBreakpointChangeEvent>, listener?: unknown): Ui5DynamicPagePublicApi
  }
  fireBreakpointChange: (parameters: { currentRange: Ui5DynamicPageMediaRange, currentWidth: number }) => Ui5DynamicPagePublicApi
  getCustomData: () => readonly unknown[]
  addCustomData: (value: unknown, suppressInvalidate?: boolean) => Ui5DynamicPagePublicApi
  insertCustomData: (value: unknown, index: number, suppressInvalidate?: boolean) => Ui5DynamicPagePublicApi
  removeCustomData: (valueOrIndex: unknown, suppressInvalidate?: boolean) => unknown
  removeAllCustomData: () => unknown[]
  indexOfCustomData: (value: unknown) => number
  getDependents: () => readonly unknown[]
  addDependent: (value: unknown, suppressInvalidate?: boolean) => Ui5DynamicPagePublicApi
  insertDependent: (value: unknown, index: number, suppressInvalidate?: boolean) => Ui5DynamicPagePublicApi
  removeDependent: (valueOrIndex: unknown, suppressInvalidate?: boolean) => unknown
  removeAllDependents: () => unknown[]
  indexOfDependent: (value: unknown) => number
  getDragDropConfig: () => readonly unknown[]
  addDragDropConfig: (value: unknown, suppressInvalidate?: boolean) => Ui5DynamicPagePublicApi
  insertDragDropConfig: (value: unknown, index: number, suppressInvalidate?: boolean) => Ui5DynamicPagePublicApi
  removeDragDropConfig: (valueOrIndex: unknown, suppressInvalidate?: boolean) => unknown
  removeAllDragDropConfig: () => unknown[]
  indexOfDragDropConfig: (value: unknown) => number
  focus: (focusInfo?: Ui5DynamicPageFocusInfo) => void
}
