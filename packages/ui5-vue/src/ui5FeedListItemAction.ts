import type { Ui5FeedListItemPublicApi } from './ui5FeedListItem'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export interface Ui5FeedListItemActionProps {
  id?: string
  icon?: string
  text?: string
  visible?: boolean
  /** Vue alias for SAP's `key` property, which Vue reserves for VNode identity. */
  itemKey?: string
  enabled?: boolean
}

export interface Ui5FeedListItemActionEvent {
  readonly type: 'press'
  readonly target: Ui5FeedListItemActionPublicApi
  readonly parameters: Readonly<{ item?: Ui5FeedListItemPublicApi }>
  getId: () => 'press'
  getSource: () => Ui5FeedListItemActionPublicApi
  getParameter: (name: 'item') => Ui5FeedListItemPublicApi | undefined
  getParameters: () => Readonly<{ item?: Ui5FeedListItemPublicApi }>
}

export type Ui5FeedListItemActionEventHandler = (event: Ui5FeedListItemActionEvent, data?: unknown) => unknown
export type Ui5FeedListItemActionEventAttach = ((handler: Ui5FeedListItemActionEventHandler, listener?: unknown) => Ui5FeedListItemActionPublicApi) & ((data: unknown, handler: Ui5FeedListItemActionEventHandler, listener?: unknown) => Ui5FeedListItemActionPublicApi)

export interface Ui5FeedListItemActionPublicApi {
  getId: () => string
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getProperty: (name: 'icon' | 'text' | 'visible' | 'key' | 'enabled') => string | boolean
  setProperty: (name: 'icon' | 'text' | 'visible' | 'key' | 'enabled', value: string | boolean) => Ui5FeedListItemActionPublicApi
  getIcon: () => string
  setIcon: (value: string) => Ui5FeedListItemActionPublicApi
  getText: () => string
  setText: (value: string) => Ui5FeedListItemActionPublicApi
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5FeedListItemActionPublicApi
  getKey: () => string
  setKey: (value: string) => Ui5FeedListItemActionPublicApi
  getEnabled: () => boolean
  setEnabled: (value: boolean) => Ui5FeedListItemActionPublicApi
  attachPress: Ui5FeedListItemActionEventAttach
  detachPress: (handler: Ui5FeedListItemActionEventHandler, listener?: unknown) => Ui5FeedListItemActionPublicApi
  firePress: (parameters?: { item?: Ui5FeedListItemPublicApi }) => Ui5FeedListItemActionPublicApi
}
