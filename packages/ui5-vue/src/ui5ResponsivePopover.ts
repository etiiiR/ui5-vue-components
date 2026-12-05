import type { VNodeChild } from 'vue'
import type { Ui5ControlEvent } from './ui5ControlBase'
import type { Ui5DialogProps, Ui5DialogTitleAlignment } from './ui5Dialog'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5PopoverPlacement } from './ui5Popover'

export type Ui5ResponsivePopoverOpener = string | HTMLElement | { getDomRef: () => HTMLElement | null }
export interface Ui5ResponsivePopoverProps extends Pick<Ui5DialogProps, 'visible' | 'busy' | 'blocked' | 'busyIndicatorDelay' | 'busyIndicatorSize' | 'fieldGroupIds'> {
  id?: string
  open?: boolean
  openBy?: Ui5ResponsivePopoverOpener | null
  placement?: Ui5PopoverPlacement
  showHeader?: boolean
  title?: string | null
  icon?: string | null
  modal?: boolean | null
  offsetX?: number | null
  offsetY?: number | null
  showArrow?: boolean
  contentWidth?: string | null
  contentHeight?: string | null
  horizontalScrolling?: boolean
  verticalScrolling?: boolean
  showCloseButton?: boolean
  /** Internal: forwarded to the inner Popover's Popup#setAutoClose (MessagePopover keeps it open on outside interaction). */
  _autoClose?: boolean
  /** Internal: dock the desktop Popover's end edge to the opener (IconTabFilter overflow popover _adaptPositionParams). */
  _alignEnd?: boolean
  /** Internal: forwarded to the inner Popover's _setAriaModal (MessagePopover omits aria-modal). Hidden in SAPUI5 1.153. */
  _ariaModal?: boolean
  resizable?: boolean
  titleAlignment?: Ui5DialogTitleAlignment
  initialFocus?: string | HTMLElement | null
  ariaLabelledBy?: string[]
  ariaDescribedBy?: string[]
}
export type Ui5ResponsivePopoverLifecycle = 'beforeOpen' | 'afterOpen' | 'beforeClose' | 'afterClose'
export type Ui5ResponsivePopoverProperty = Exclude<keyof Ui5ResponsivePopoverProps, 'id' | 'open' | 'openBy' | '_autoClose' | '_alignEnd' | '_ariaModal' | 'initialFocus' | 'ariaLabelledBy' | 'ariaDescribedBy'>
type PropertyMethods = {
  [K in Ui5ResponsivePopoverProperty as `get${Capitalize<K>}`]-?: () => Ui5ResponsivePopoverProps[K]
} & {
  [K in Ui5ResponsivePopoverProperty as `set${Capitalize<K>}`]-?: (value: Ui5ResponsivePopoverProps[K]) => Ui5ResponsivePopoverPublicApi
}
type LifecycleMethods = {
  [K in Ui5ResponsivePopoverLifecycle as `attach${Capitalize<K>}`]: (handler: (event: Ui5ControlEvent) => void, listener?: unknown) => Ui5ResponsivePopoverPublicApi
} & {
  [K in Ui5ResponsivePopoverLifecycle as `detach${Capitalize<K>}`]: (handler: (event: Ui5ControlEvent) => void, listener?: unknown) => Ui5ResponsivePopoverPublicApi
} & {
  [K in Ui5ResponsivePopoverLifecycle as `fire${Capitalize<K>}`]: (parameters?: Record<string, unknown>) => Ui5ResponsivePopoverPublicApi
}
export type Ui5ResponsivePopoverSingleAggregation = 'customHeader' | 'subHeader' | 'beginButton' | 'endButton' | 'footer'
type AggregationMethods = {
  [K in Ui5ResponsivePopoverSingleAggregation as `get${Capitalize<K>}`]: () => VNodeChild
} & {
  [K in Ui5ResponsivePopoverSingleAggregation as `set${Capitalize<K>}`]: (node: VNodeChild) => Ui5ResponsivePopoverPublicApi
} & {
  [K in Ui5ResponsivePopoverSingleAggregation as `destroy${Capitalize<K>}`]: () => Ui5ResponsivePopoverPublicApi
}
export interface Ui5ResponsivePopoverPublicApi extends PropertyMethods, LifecycleMethods, AggregationMethods {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getProperty: (name: string) => unknown
  setProperty: (name: string, value: unknown) => Ui5ResponsivePopoverPublicApi
  getContent: () => VNodeChild[]
  addContent: (node: VNodeChild) => Ui5ResponsivePopoverPublicApi
  insertContent: (node: VNodeChild, index: number) => Ui5ResponsivePopoverPublicApi
  indexOfContent: (node: VNodeChild) => number
  removeContent: (node: VNodeChild | number | string) => VNodeChild
  removeAllContent: () => VNodeChild[]
  destroyContent: () => Ui5ResponsivePopoverPublicApi
  getInitialFocus: () => string | null
  setInitialFocus: (value: string | HTMLElement | { getId: () => string } | null) => Ui5ResponsivePopoverPublicApi
  getAriaLabelledBy: () => string[]
  getAriaDescribedBy: () => string[]
  addStyleClass: (name: string) => Ui5ResponsivePopoverPublicApi
  removeStyleClass: (name: string) => Ui5ResponsivePopoverPublicApi
  toggleStyleClass: (name: string, force?: boolean) => Ui5ResponsivePopoverPublicApi
  hasStyleClass: (name: string) => boolean
  isOpen: () => boolean
  isPhone: () => boolean
  open: (opener?: Ui5ResponsivePopoverOpener) => Ui5ResponsivePopoverPublicApi
  openBy: (opener: Ui5ResponsivePopoverOpener) => Ui5ResponsivePopoverPublicApi
  close: () => Ui5ResponsivePopoverPublicApi
}
