import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5HBoxPublicApi } from './ui5HBox'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export interface Ui5LinkTileContentProps {
  id?: string
  iconSrc?: string | null
  linkText?: string
  linkHref?: string | null
  tooltip?: Ui5ElementTooltip
}

export interface Ui5LinkTileContentPressEvent {
  readonly type: 'linkPress'
  readonly target: Ui5LinkTileContentPublicApi
  readonly parameters: Readonly<{ ctrlKey: boolean, metaKey: boolean }>
  defaultPrevented: boolean
  preventDefault: () => void
  getId: () => 'linkPress'
  getSource: () => Ui5LinkTileContentPublicApi
  getParameter: (name: 'ctrlKey' | 'metaKey') => boolean
  getParameters: () => Readonly<{ ctrlKey: boolean, metaKey: boolean }>
}

export type Ui5LinkTileContentPressHandler = (event: Ui5LinkTileContentPressEvent, data?: unknown) => unknown

export interface Ui5LinkTileContentPublicApi {
  getId: () => string
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getProperty: (name: 'iconSrc' | 'linkText' | 'linkHref') => string | null
  setProperty: (name: 'iconSrc' | 'linkText' | 'linkHref', value: string | null) => Ui5LinkTileContentPublicApi
  getIconSrc: () => string | null
  setIconSrc: (value: string | null) => Ui5LinkTileContentPublicApi
  getLinkText: () => string
  setLinkText: (value: string) => Ui5LinkTileContentPublicApi
  getLinkHref: () => string | null
  setLinkHref: (value: string | null) => Ui5LinkTileContentPublicApi
  getTooltip: () => Ui5ElementTooltip
  setTooltip: (value: Ui5ElementTooltip) => Ui5LinkTileContentPublicApi
  getTooltip_AsString: () => string | undefined
  getTooltip_Text: () => string | null | undefined
  destroyTooltip: () => Ui5LinkTileContentPublicApi
  getAggregation: (name: string) => unknown
  setAggregation: (name: string, value: unknown) => Ui5LinkTileContentPublicApi
  destroyAggregation: (name: string) => Ui5LinkTileContentPublicApi
  getLinkTileContentInstance: () => Ui5HBoxPublicApi | null
  fireLinkPress: (parameters?: Partial<{ ctrlKey: boolean, metaKey: boolean }>) => Ui5LinkTileContentPublicApi
  attachLinkPress: ((handler: Ui5LinkTileContentPressHandler, listener?: unknown) => Ui5LinkTileContentPublicApi) & ((data: unknown, handler: Ui5LinkTileContentPressHandler, listener?: unknown) => Ui5LinkTileContentPublicApi)
  detachLinkPress: (handler: Ui5LinkTileContentPressHandler, listener?: unknown) => Ui5LinkTileContentPublicApi
}
