import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5NavContainerEvent, Ui5NavContainerPublicApi, Ui5NavPage } from './ui5NavContainer'

export type Ui5SplitAppMode = 'ShowHideMode' | 'StretchCompressMode' | 'PopoverMode' | 'HideMode'
export type Ui5SplitContainerNavigationEvent = Ui5NavContainerEvent
export type Ui5SplitContainerProperty
  = | 'defaultTransitionNameDetail'
    | 'defaultTransitionNameMaster'
    | 'mode'
    | 'masterButtonText'
    | 'masterButtonTooltip'
    | 'backgroundColor'
    | 'backgroundImage'
    | 'backgroundRepeat'
    | 'backgroundOpacity'
    | 'width'
    | 'height'
    | 'visible'
export interface Ui5SplitContainerProps {
  id?: string
  defaultTransitionNameDetail?: string
  defaultTransitionNameMaster?: string
  mode?: Ui5SplitAppMode
  masterButtonText?: string | null
  masterButtonTooltip?: string | null
  backgroundColor?: string | null
  backgroundImage?: string | null
  backgroundRepeat?: boolean
  backgroundOpacity?: number
  masterPages?: Ui5NavPage[]
  detailPages?: Ui5NavPage[]
  initialMaster?: string | null
  initialDetail?: string | null
  width?: string
  height?: string
  visible?: boolean
}
export interface Ui5SplitContainerPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getProperty: (name: Ui5SplitContainerProperty) => string | boolean | number | null
  setProperty: (name: Ui5SplitContainerProperty, value: string | boolean | number | null) => Ui5SplitContainerPublicApi
  getDefaultTransitionNameDetail: () => string
  setDefaultTransitionNameDetail: (value: string) => Ui5SplitContainerPublicApi
  getDefaultTransitionNameMaster: () => string
  setDefaultTransitionNameMaster: (value: string) => Ui5SplitContainerPublicApi
  getMode: () => Ui5SplitAppMode
  setMode: (value: Ui5SplitAppMode) => Ui5SplitContainerPublicApi
  getMasterButtonText: () => string | null
  setMasterButtonText: (value: string | null) => Ui5SplitContainerPublicApi
  getMasterButtonTooltip: () => string | null
  setMasterButtonTooltip: (value: string | null) => Ui5SplitContainerPublicApi
  getBackgroundColor: () => string | null
  setBackgroundColor: (value: string | null) => Ui5SplitContainerPublicApi
  getBackgroundImage: () => string | null
  setBackgroundImage: (value: string | null) => Ui5SplitContainerPublicApi
  getBackgroundRepeat: () => boolean
  setBackgroundRepeat: (value: boolean) => Ui5SplitContainerPublicApi
  getBackgroundOpacity: () => number
  getMasterPages: () => Ui5NavPage[]
  getDetailPages: () => Ui5NavPage[]
  addMasterPage: (page: Ui5NavPage) => Ui5SplitContainerPublicApi
  insertMasterPage: (page: Ui5NavPage, index: number) => Ui5SplitContainerPublicApi
  removeMasterPage: (page: Ui5NavPage | string | number) => Ui5NavPage | null
  removeAllMasterPages: () => Ui5NavPage[]
  addDetailPage: (page: Ui5NavPage) => Ui5SplitContainerPublicApi
  insertDetailPage: (page: Ui5NavPage, index: number) => Ui5SplitContainerPublicApi
  removeDetailPage: (page: Ui5NavPage | string | number) => Ui5NavPage | null
  removeAllDetailPages: () => Ui5NavPage[]
  indexOfMasterPage: (page: Ui5NavPage | string) => number
  indexOfDetailPage: (page: Ui5NavPage | string) => number
  getMasterPage: (pageId: string) => Ui5NavPage | null
  getDetailPage: (pageId: string) => Ui5NavPage | null
  getPage: (pageId: string, master?: boolean) => Ui5NavPage | null
  getCurrentMasterPage: () => Ui5NavPage | null
  getCurrentDetailPage: () => Ui5NavPage | null
  getCurrentPage: (master?: boolean) => Ui5NavPage | null
  getPreviousPage: (master?: boolean) => Ui5NavPage | null
  to: (pageId: string, transitionName?: string, data?: unknown) => Ui5SplitContainerPublicApi
  backToPage: (pageId: string, data?: unknown) => Ui5SplitContainerPublicApi
  insertPreviousPage: (pageId: string) => Ui5SplitContainerPublicApi
  addPage: (page: Ui5NavPage, master?: boolean) => Ui5SplitContainerPublicApi
  toMaster: (pageId: string, transitionName?: string, data?: unknown) => Ui5SplitContainerPublicApi
  backMaster: (data?: unknown) => Ui5SplitContainerPublicApi
  backMasterToPage: (pageId: string, data?: unknown) => Ui5SplitContainerPublicApi
  backToTopMaster: (data?: unknown) => Ui5SplitContainerPublicApi
  toDetail: (pageId: string, transitionName?: string, data?: unknown) => Ui5SplitContainerPublicApi
  backDetail: (data?: unknown) => Ui5SplitContainerPublicApi
  backDetailToPage: (pageId: string, data?: unknown) => Ui5SplitContainerPublicApi
  backToTopDetail: (data?: unknown) => Ui5SplitContainerPublicApi
  setBackgroundOpacity: (value: number) => Ui5SplitContainerPublicApi
  getWidth: () => string
  setWidth: (value: string) => Ui5SplitContainerPublicApi
  getHeight: () => string
  setHeight: (value: string) => Ui5SplitContainerPublicApi
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5SplitContainerPublicApi
  showMaster: () => Ui5SplitContainerPublicApi
  hideMaster: () => Ui5SplitContainerPublicApi
  isMasterShown: () => boolean
  getMasterNavContainer: () => Ui5NavContainerPublicApi | null
  getDetailNavContainer: () => Ui5NavContainerPublicApi | null
}
