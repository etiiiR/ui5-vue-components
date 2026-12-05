import type { VNode } from 'vue'
import type { Ui5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import type { Ui5TileContentPriority } from './ui5TileContent'

/** Vue 3 setup API for `sap.m.ActionTileContent`. */
export interface Ui5ActionTileContentProps {
  id?: string
  priority?: Ui5TileContentPriority
  priorityText?: string | null
  tooltip?: string | null
  visible?: boolean
  headerLink?: VNode | null
  attributes?: VNode[]
  layoutData?: unknown
}

export type Ui5ActionTileContentPressHandler = (event: Ui5ActionTileContentLinkPressEvent, data?: unknown) => void

export interface Ui5ActionTileContentLinkPressEvent {
  type: 'linkPress'
  target: Ui5ActionTileContentPublicApi
  parameters: Readonly<{ ctrlKey: boolean, metaKey: boolean, attribute: unknown | null, link: unknown | null }>
  defaultPrevented: boolean
  preventDefault: () => void
  getId: () => 'linkPress'
  getSource: () => Ui5ActionTileContentPublicApi
  getParameter: (name: 'ctrlKey' | 'metaKey' | 'attribute' | 'link') => boolean | unknown | null
  getParameters: () => Readonly<{ ctrlKey: boolean, metaKey: boolean, attribute: unknown | null, link: unknown | null }>
}

export interface Ui5ActionTileContentPublicApi extends Ui5ControlStyleClassApi<Ui5ActionTileContentPublicApi> {
  getId: () => string
  getDomRef: () => HTMLDivElement | null
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5ActionTileContentPublicApi
  getMetadata: () => import('./ui5InputBaseMetadata').Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getPriority: () => Ui5TileContentPriority
  setPriority: (value: Ui5TileContentPriority) => Ui5ActionTileContentPublicApi
  getPriorityText: () => string | null
  setPriorityText: (value: string | null) => Ui5ActionTileContentPublicApi
  getAltText: () => string
  getProperty: (name: 'priority' | 'priorityText' | 'visible') => Ui5TileContentPriority | string | boolean | null
  setProperty: (name: 'priority' | 'priorityText' | 'visible', value: Ui5TileContentPriority | string | boolean | null) => Ui5ActionTileContentPublicApi
  getHeaderLink: () => VNode | null
  setHeaderLink: (value: VNode | null) => Ui5ActionTileContentPublicApi
  getAttributes: () => VNode[]
  addAttribute: (value: VNode) => Ui5ActionTileContentPublicApi
  insertAttribute: (value: VNode, index: number) => Ui5ActionTileContentPublicApi
  removeAttribute: (value: VNode | number) => VNode | null
  removeAllAttributes: () => VNode[]
  destroyAttributes: () => Ui5ActionTileContentPublicApi
  getAggregation: { (name: 'headerLink' | 'attributes'): VNode | VNode[] | null, (name: 'layoutData'): unknown, (name: string): unknown }
  setAggregation: (name: string, value: unknown) => Ui5ActionTileContentPublicApi
  removeAggregation: (name: string, value?: unknown) => unknown
  destroyAggregation: (name: string) => Ui5ActionTileContentPublicApi
  getLayoutData: () => unknown
  setLayoutData: (value: unknown) => Ui5ActionTileContentPublicApi
  destroyLayoutData: () => Ui5ActionTileContentPublicApi
  fireLinkPress: (parameters?: Partial<Ui5ActionTileContentLinkPressEvent['parameters']>) => boolean
  attachLinkPress: (...args: [Ui5ActionTileContentPressHandler, unknown?] | [unknown, Ui5ActionTileContentPressHandler, unknown?]) => Ui5ActionTileContentPublicApi
  detachLinkPress: (handler: Ui5ActionTileContentPressHandler, listener?: unknown) => Ui5ActionTileContentPublicApi
}
