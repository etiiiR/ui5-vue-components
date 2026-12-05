import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5CarouselIndicatorPlacement = 'Top' | 'Bottom' | 'OverContentTop' | 'OverContentBottom'
export type Ui5CarouselArrowsPlacement = 'Content' | 'PageIndicator'
export type Ui5CarouselScrollMode = 'SinglePage' | 'VisiblePages'
export type Ui5CarouselBackgroundDesign = 'Solid' | 'Transparent' | 'Translucent'
export type Ui5CarouselBorderDesign = 'Solid' | 'None'
export type Ui5CarouselProperty = 'height' | 'width' | 'loop' | 'showPageIndicator' | 'pageIndicatorPlacement' | 'showBusyIndicator' | 'arrowsPlacement' | 'backgroundDesign' | 'pageIndicatorBackgroundDesign' | 'pageIndicatorBorderDesign'
export interface Ui5CarouselLayout {
  visiblePagesCount?: number
  scrollMode?: Ui5CarouselScrollMode
  responsive?: boolean
  minPageWidth?: number
}
export interface Ui5CarouselPage { id: string, title?: string, content?: unknown }
export interface Ui5CarouselProps {
  id?: string
  height?: string
  width?: string
  loop?: boolean
  showPageIndicator?: boolean
  pageIndicatorPlacement?: Ui5CarouselIndicatorPlacement
  showBusyIndicator?: boolean
  arrowsPlacement?: Ui5CarouselArrowsPlacement
  backgroundDesign?: Ui5CarouselBackgroundDesign
  pageIndicatorBackgroundDesign?: Ui5CarouselBackgroundDesign
  pageIndicatorBorderDesign?: Ui5CarouselBorderDesign
  pages?: Ui5CarouselPage[]
  customLayout?: Ui5CarouselLayout | null
  activePage?: string | Ui5CarouselPage
  ariaLabelledBy?: string[]
  visible?: boolean
}
export interface Ui5CarouselPageChangedEvent {
  type: 'pageChanged' | 'beforePageChanged'
  target: Ui5CarouselPublicApi
  parameters: Readonly<{ oldActivePageId?: string, newActivePageId?: string, activePages: number[] }>
  getId: () => string
  getSource: () => Ui5CarouselPublicApi
  getParameters: () => Readonly<{ oldActivePageId?: string, newActivePageId?: string, activePages: number[] }>
}
export interface Ui5CarouselPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getProperty: (name: Ui5CarouselProperty) => unknown
  setProperty: (name: Ui5CarouselProperty, value: unknown) => Ui5CarouselPublicApi
  getHeight: () => string
  setHeight: (value: string | null) => Ui5CarouselPublicApi
  getWidth: () => string
  setWidth: (value: string | null) => Ui5CarouselPublicApi
  getLoop: () => boolean
  setLoop: (value: boolean | null) => Ui5CarouselPublicApi
  getShowPageIndicator: () => boolean
  setShowPageIndicator: (value: boolean | null) => Ui5CarouselPublicApi
  getPageIndicatorPlacement: () => Ui5CarouselIndicatorPlacement
  setPageIndicatorPlacement: (value: Ui5CarouselIndicatorPlacement | null) => Ui5CarouselPublicApi
  getArrowsPlacement: () => Ui5CarouselArrowsPlacement
  setArrowsPlacement: (value: Ui5CarouselArrowsPlacement | null) => Ui5CarouselPublicApi
  getBackgroundDesign: () => Ui5CarouselBackgroundDesign
  setBackgroundDesign: (value: Ui5CarouselBackgroundDesign | null) => Ui5CarouselPublicApi
  getPageIndicatorBackgroundDesign: () => Ui5CarouselBackgroundDesign
  setPageIndicatorBackgroundDesign: (value: Ui5CarouselBackgroundDesign | null) => Ui5CarouselPublicApi
  getPageIndicatorBorderDesign: () => Ui5CarouselBorderDesign
  setPageIndicatorBorderDesign: (value: Ui5CarouselBorderDesign | null) => Ui5CarouselPublicApi
  getPages: () => Ui5CarouselPage[]
  getCustomLayout: () => Ui5CarouselLayout | null
  setCustomLayout: (layout: Ui5CarouselLayout | null) => Ui5CarouselPublicApi
  addPage: (page: Ui5CarouselPage) => Ui5CarouselPublicApi
  insertPage: (page: Ui5CarouselPage, index: number) => Ui5CarouselPublicApi
  indexOfPage: (page: Ui5CarouselPage | string) => number
  removePage: (page: Ui5CarouselPage | string) => Ui5CarouselPage | null
  removeAllPages: () => Ui5CarouselPage[]
  destroyPages: () => Ui5CarouselPublicApi
  getActivePage: () => string | null
  setActivePage: (page: string | Ui5CarouselPage | null) => Ui5CarouselPublicApi
  getShowBusyIndicator: () => false
  setShowBusyIndicator: () => Ui5CarouselPublicApi
  next: () => Ui5CarouselPublicApi
  previous: () => Ui5CarouselPublicApi
  getFocusDomRef: () => HTMLElement | null
}
