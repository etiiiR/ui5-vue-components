import type { VNode } from 'vue'
import type { Ui5ButtonType } from './ui5Button'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5PageBackgroundDesign = 'Standard' | 'List' | 'Solid' | 'Transparent'
export type Ui5PageTitleLevel = 'Auto' | 'H1' | 'H2' | 'H3' | 'H4' | 'H5' | 'H6'
export type Ui5PageTitleAlignment = 'Auto' | 'Start' | 'Center'

export type Ui5AccessibleLandmarkRole = 'None' | 'Banner' | 'Main' | 'Region' | 'Navigation' | 'Search' | 'Complementary' | 'Form' | 'ContentInfo'

/** sap.m.PageAccessibleLandmarkInfo settings; omitted roles use the SAP defaults. */
export interface Ui5PageAccessibleLandmarkInfo {
  rootRole?: Ui5AccessibleLandmarkRole
  rootLabel?: string | null
  contentRole?: Ui5AccessibleLandmarkRole
  contentLabel?: string | null
  headerRole?: Ui5AccessibleLandmarkRole
  headerLabel?: string | null
  subHeaderRole?: Ui5AccessibleLandmarkRole
  subHeaderLabel?: string | null
  footerRole?: Ui5AccessibleLandmarkRole
  footerLabel?: string | null
}

export interface Ui5PageProps {
  id?: string
  title?: string | null
  titleLevel?: Ui5PageTitleLevel
  titleAlignment?: Ui5PageTitleAlignment
  showNavButton?: boolean
  navButtonType?: Ui5ButtonType
  showHeader?: boolean
  showSubHeader?: boolean
  showFooter?: boolean
  enableScrolling?: boolean
  backgroundDesign?: Ui5PageBackgroundDesign
  floatingFooter?: boolean
  contentOnlyBusy?: boolean
  navButtonText?: string | null
  navButtonTooltip?: string | null
  icon?: string | null
  landmarkInfo?: Ui5PageAccessibleLandmarkInfo | null
}

export interface Ui5PageEvent {
  type: 'navButtonPress'
  target: Ui5PagePublicApi
  parameters: Readonly<Record<string, never>>
  getId: () => 'navButtonPress'
  getSource: () => Ui5PagePublicApi
  getParameters: () => Readonly<Record<string, never>>
}

export interface Ui5PageNavButtonTapEvent extends Omit<Ui5PageEvent, 'type' | 'getId'> {
  type: 'navButtonTap'
  getId: () => 'navButtonTap'
}

export interface Ui5PagePublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getProperty: (name: keyof Omit<Ui5PageProps, 'id' | 'landmarkInfo'>) => string | boolean | null
  setProperty: (name: keyof Omit<Ui5PageProps, 'id' | 'landmarkInfo'>, value: string | boolean | null) => Ui5PagePublicApi
  getTitle: () => string
  setTitle: (value: string | null) => Ui5PagePublicApi
  getTitleLevel: () => Ui5PageTitleLevel
  setTitleLevel: (value: Ui5PageTitleLevel) => Ui5PagePublicApi
  getTitleAlignment: () => Ui5PageTitleAlignment
  setTitleAlignment: (value: Ui5PageTitleAlignment) => Ui5PagePublicApi
  getShowNavButton: () => boolean
  setShowNavButton: (value: boolean) => Ui5PagePublicApi
  getNavButtonType: () => Ui5ButtonType
  setNavButtonType: (value: Ui5ButtonType) => Ui5PagePublicApi
  getShowHeader: () => boolean
  setShowHeader: (value: boolean) => Ui5PagePublicApi
  getShowSubHeader: () => boolean
  setShowSubHeader: (value: boolean) => Ui5PagePublicApi
  getShowFooter: () => boolean
  setShowFooter: (value: boolean) => Ui5PagePublicApi
  getEnableScrolling: () => boolean
  setEnableScrolling: (value: boolean) => Ui5PagePublicApi
  getBackgroundDesign: () => Ui5PageBackgroundDesign
  setBackgroundDesign: (value: Ui5PageBackgroundDesign) => Ui5PagePublicApi
  getFloatingFooter: () => boolean
  setFloatingFooter: (value: boolean) => Ui5PagePublicApi
  getContentOnlyBusy: () => boolean
  setContentOnlyBusy: (value: boolean) => Ui5PagePublicApi
  getNavButtonText: () => string
  setNavButtonText: (value: string | null) => Ui5PagePublicApi
  getNavButtonTooltip: () => string
  setNavButtonTooltip: (value: string | null) => Ui5PagePublicApi
  getIcon: () => string
  setIcon: (value: string | null) => Ui5PagePublicApi
  getContent: () => readonly unknown[]
  getCustomHeader: () => unknown
  getSubHeader: () => unknown
  getFooter: () => unknown
  addContent: (node: VNode) => Ui5PagePublicApi
  insertContent: (node: VNode, index: number) => Ui5PagePublicApi
  removeContent: (node: VNode | number | string) => VNode | null
  removeAllContent: () => VNode[]
  destroyContent: () => Ui5PagePublicApi
  addHeaderContent: (node: VNode) => Ui5PagePublicApi
  insertHeaderContent: (node: VNode, index: number) => Ui5PagePublicApi
  removeHeaderContent: (node: VNode | number | string) => VNode | null
  removeAllHeaderContent: () => VNode[]
  destroyHeaderContent: () => Ui5PagePublicApi
  setCustomHeader: (node: VNode | null) => Ui5PagePublicApi
  destroyCustomHeader: () => Ui5PagePublicApi
  setSubHeader: (node: VNode | null) => Ui5PagePublicApi
  destroySubHeader: () => Ui5PagePublicApi
  setFooter: (node: VNode | null) => Ui5PagePublicApi
  destroyFooter: () => Ui5PagePublicApi
  getHeaderContent: () => readonly unknown[]
  getLandmarkInfo: () => Ui5PageAccessibleLandmarkInfo | null
  setLandmarkInfo: (value: Ui5PageAccessibleLandmarkInfo | null) => Ui5PagePublicApi
  getScrollDelegate: () => HTMLElement | null
  scrollTo: (y: number, time?: number) => Ui5PagePublicApi
  scrollToElement: (element: HTMLElement | { getDomRef: () => HTMLElement | null }, time?: number, offset?: [number, number]) => Ui5PagePublicApi
  focus: () => Ui5PagePublicApi
}
