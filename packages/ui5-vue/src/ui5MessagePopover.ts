import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5MessageTypeFilter, Ui5MessageViewItem } from './ui5MessageView'
import type { Ui5PopoverPlacement } from './ui5Popover'

export type Ui5MessagePopoverAsyncDescriptionHandler = NonNullable<import('./ui5MessageView').Ui5MessageViewProps['asyncDescriptionHandler']>
export type Ui5MessagePopoverAsyncUrlHandler = NonNullable<import('./ui5MessageView').Ui5MessageViewProps['asyncURLHandler']>

export interface Ui5MessagePopoverProps {
  id?: string
  open?: boolean
  openBy?: string | HTMLElement | null
  placement?: Extract<Ui5PopoverPlacement, 'Vertical' | 'Top' | 'Bottom'>
  initiallyExpanded?: boolean
  groupItems?: boolean
  items?: Ui5MessageViewItem[]
  asyncDescriptionHandler?: Ui5MessagePopoverAsyncDescriptionHandler | null
  asyncURLHandler?: Ui5MessagePopoverAsyncUrlHandler | null
}

export interface Ui5MessagePopoverPublicApi {
  getInitiallyExpanded: () => boolean
  setInitiallyExpanded: (value: boolean) => Ui5MessagePopoverPublicApi
  getPlacement: () => NonNullable<Ui5MessagePopoverProps['placement']>
  setPlacement: (value: NonNullable<Ui5MessagePopoverProps['placement']>) => Ui5MessagePopoverPublicApi
  getGroupItems: () => boolean
  setGroupItems: (value: boolean) => Ui5MessagePopoverPublicApi
  getAsyncDescriptionHandler: () => Ui5MessagePopoverAsyncDescriptionHandler | null
  setAsyncDescriptionHandler: (value: Ui5MessagePopoverAsyncDescriptionHandler | null) => Ui5MessagePopoverPublicApi
  getAsyncURLHandler: () => Ui5MessagePopoverAsyncUrlHandler | null
  setAsyncURLHandler: (value: Ui5MessagePopoverAsyncUrlHandler | null) => Ui5MessagePopoverPublicApi
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  isOpen: () => boolean
  openBy: (opener: string | HTMLElement) => Ui5MessagePopoverPublicApi
  close: () => Ui5MessagePopoverPublicApi
  toggle: (opener: string | HTMLElement) => Ui5MessagePopoverPublicApi
  navigateBack: () => Ui5MessagePopoverPublicApi
  getItems: () => Ui5MessageViewItem[]
  addItem: (item: Ui5MessageViewItem) => Ui5MessagePopoverPublicApi
  insertItem: (item: Ui5MessageViewItem, index: number) => Ui5MessagePopoverPublicApi
  removeItem: (item: Ui5MessageViewItem | string | number) => Ui5MessageViewItem | null
  removeAllItems: () => Ui5MessageViewItem[]
  getMessageTypeFilter: () => Ui5MessageTypeFilter
  setMessageTypeFilter: (value: Ui5MessageTypeFilter) => Ui5MessagePopoverPublicApi
  getSelectedItem: () => Ui5MessageViewItem | null
}

export interface Ui5MessagePopoverEvent {
  type: 'beforeOpen' | 'afterOpen' | 'beforeClose' | 'afterClose' | 'itemSelect' | 'listSelect' | 'longtextLoaded' | 'urlValidated' | 'activeTitlePress'
  target: Ui5MessagePopoverPublicApi
  parameters: Readonly<Record<string, unknown>>
  getId: () => string
  getSource: () => Ui5MessagePopoverPublicApi
  getParameters: () => Readonly<Record<string, unknown>>
  getParameter: (name: string) => unknown
}
