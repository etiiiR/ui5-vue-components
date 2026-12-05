import type { Ui5FormattedTextLinkConversion } from './ui5FormattedTextTypes'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5ListItemBaseProps } from './ui5ListItemBase'
import type { Ui5ListItemBaseActionNode, Ui5ListItemBaseEvent, Ui5ListItemBaseProperty, Ui5ListItemBasePropertyApi } from './ui5ListItemBaseApi'

export type Ui5FeedListItemProperty = 'icon' | 'iconDisplayShape' | 'iconInitials' | 'iconSize' | 'activeIcon' | 'sender' | 'text' | 'moreLabel' | 'lessLabel' | 'info' | 'timestamp' | 'senderActive' | 'iconActive' | 'iconDensityAware' | 'showIcon' | 'convertLinksToAnchorTags' | 'convertedLinksDefaultTarget' | 'maxCharacters' | 'disableStyleAttribute'
export type Ui5FeedListItemIconShape = 'Circle' | 'Square'
export type Ui5FeedListItemIconSize = 'XS' | 'S' | 'M' | 'L' | 'XL'

export interface Ui5FeedListItemProps extends Ui5ListItemBaseProps {
  icon?: string | null
  iconDisplayShape?: Ui5FeedListItemIconShape
  iconInitials?: string
  iconSize?: Ui5FeedListItemIconSize
  activeIcon?: string | null
  sender?: string | null
  text?: string | null
  moreLabel?: string | null
  lessLabel?: string | null
  info?: string | null
  timestamp?: string | null
  senderActive?: boolean
  iconActive?: boolean
  iconDensityAware?: boolean
  showIcon?: boolean
  convertLinksToAnchorTags?: Ui5FormattedTextLinkConversion
  convertedLinksDefaultTarget?: string
  maxCharacters?: number | null
  disableStyleAttribute?: boolean
}

export interface Ui5FeedListItemEvent<TType extends 'senderPress' | 'iconPress'> {
  readonly type: TType
  readonly target: Ui5FeedListItemPublicApi
  readonly parameters: Readonly<{ domRef: HTMLElement | null, getDomRef: () => HTMLElement | null }>
  getId: () => TType
  getSource: () => Ui5FeedListItemPublicApi
  getParameter: (name: 'domRef' | 'getDomRef') => HTMLElement | null | (() => HTMLElement | null) | undefined
  getParameters: () => Readonly<{ domRef: HTMLElement | null, getDomRef: () => HTMLElement | null }>
}

export type Ui5FeedListItemEventHandler<TType extends 'senderPress' | 'iconPress'> = (event: Ui5FeedListItemEvent<TType>, data?: unknown) => unknown
export type Ui5FeedListItemEventAttach<TType extends 'senderPress' | 'iconPress'> = ((handler: Ui5FeedListItemEventHandler<TType>, listener?: unknown) => Ui5FeedListItemPublicApi) & ((data: unknown, handler: Ui5FeedListItemEventHandler<TType>, listener?: unknown) => Ui5FeedListItemPublicApi)

export interface Ui5FeedListItemPublicApi extends Ui5ListItemBasePropertyApi<Ui5FeedListItemPublicApi> {
  getId: () => string
  getDomRef: () => HTMLLIElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getProperty: (name: Ui5FeedListItemProperty) => string | number | boolean | null
  setProperty: (name: Ui5FeedListItemProperty | Ui5ListItemBaseProperty, value: string | number | boolean | null) => Ui5FeedListItemPublicApi
  getIcon: () => string | null
  setIcon: (value: string | null) => Ui5FeedListItemPublicApi
  getIconDisplayShape: () => Ui5FeedListItemIconShape
  setIconDisplayShape: (value: Ui5FeedListItemIconShape) => Ui5FeedListItemPublicApi
  getIconInitials: () => string
  setIconInitials: (value: string) => Ui5FeedListItemPublicApi
  getIconSize: () => Ui5FeedListItemIconSize
  setIconSize: (value: Ui5FeedListItemIconSize) => Ui5FeedListItemPublicApi
  getActiveIcon: () => string | null
  setActiveIcon: (value: string | null) => Ui5FeedListItemPublicApi
  getSender: () => string | null
  setSender: (value: string | null) => Ui5FeedListItemPublicApi
  getText: () => string | null
  setText: (value: string | null) => Ui5FeedListItemPublicApi
  getMoreLabel: () => string | null
  setMoreLabel: (value: string | null) => Ui5FeedListItemPublicApi
  getLessLabel: () => string | null
  setLessLabel: (value: string | null) => Ui5FeedListItemPublicApi
  getInfo: () => string | null
  setInfo: (value: string | null) => Ui5FeedListItemPublicApi
  getTimestamp: () => string | null
  setTimestamp: (value: string | null) => Ui5FeedListItemPublicApi
  getSenderActive: () => boolean
  setSenderActive: (value: boolean) => Ui5FeedListItemPublicApi
  getIconActive: () => boolean
  setIconActive: (value: boolean) => Ui5FeedListItemPublicApi
  getIconDensityAware: () => boolean
  setIconDensityAware: (value: boolean) => Ui5FeedListItemPublicApi
  getShowIcon: () => boolean
  setShowIcon: (value: boolean) => Ui5FeedListItemPublicApi
  getConvertLinksToAnchorTags: () => Ui5FormattedTextLinkConversion
  setConvertLinksToAnchorTags: (value: Ui5FormattedTextLinkConversion) => Ui5FeedListItemPublicApi
  getConvertedLinksDefaultTarget: () => string
  setConvertedLinksDefaultTarget: (value: string) => Ui5FeedListItemPublicApi
  getMaxCharacters: () => number | null
  setMaxCharacters: (value: number | null) => Ui5FeedListItemPublicApi
  getDisableStyleAttribute: () => boolean
  setDisableStyleAttribute: (value: boolean) => Ui5FeedListItemPublicApi
  getActions: () => Ui5ListItemBaseActionNode[]
  attachSenderPress: Ui5FeedListItemEventAttach<'senderPress'>
  detachSenderPress: (handler: Ui5FeedListItemEventHandler<'senderPress'>, listener?: unknown) => Ui5FeedListItemPublicApi
  attachIconPress: Ui5FeedListItemEventAttach<'iconPress'>
  detachIconPress: (handler: Ui5FeedListItemEventHandler<'iconPress'>, listener?: unknown) => Ui5FeedListItemPublicApi
}

export type Ui5FeedListItemBaseEvent = Ui5ListItemBaseEvent<Ui5FeedListItemPublicApi>
