import type { Ui5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5TextPublicApi } from './ui5Text'

export type Ui5FeedContentSize = 'Auto' | 'XS' | 'S' | 'M' | 'L' | 'Responsive'
export type Ui5FeedContentValueColor = 'Neutral' | 'Good' | 'Critical' | 'Error' | 'None'

export interface Ui5FeedContentProps {
  id?: string
  size?: Ui5FeedContentSize
  contentText?: string | null
  subheader?: string | null
  value?: string | null
  valueColor?: Ui5FeedContentValueColor | null
  truncateValueTo?: number
  tooltip?: string | null
  visible?: boolean
  layoutData?: unknown
}

export interface Ui5FeedContentPressEvent {
  readonly type: 'press'
  readonly target: Ui5FeedContentPublicApi
  readonly parameters: Readonly<Record<string, never>>
  getId: () => 'press'
  getSource: () => Ui5FeedContentPublicApi
  getParameter: (_name: string) => undefined
  getParameters: () => Readonly<Record<string, never>>
}

export type Ui5FeedContentPressHandler = (event: Ui5FeedContentPressEvent, data?: unknown) => unknown
export type Ui5FeedContentProperty = Exclude<keyof Ui5FeedContentProps, 'id' | 'layoutData'>

export interface Ui5FeedContentPublicApi extends Ui5ControlStyleClassApi<Ui5FeedContentPublicApi> {
  getId: () => string
  getDomRef: () => HTMLDivElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getSize: () => Ui5FeedContentSize
  setSize: (value: Ui5FeedContentSize) => Ui5FeedContentPublicApi
  getContentText: () => string | null
  setContentText: (value: string | null) => Ui5FeedContentPublicApi
  getSubheader: () => string | null
  setSubheader: (value: string | null) => Ui5FeedContentPublicApi
  getValue: () => string | null
  setValue: (value: string | null) => Ui5FeedContentPublicApi
  getValueColor: () => Ui5FeedContentValueColor | null
  setValueColor: (value: Ui5FeedContentValueColor | null) => Ui5FeedContentPublicApi
  getTruncateValueTo: () => number
  setTruncateValueTo: (value: number) => Ui5FeedContentPublicApi
  getTooltip: () => string | null
  setTooltip: (value: string | null) => Ui5FeedContentPublicApi
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5FeedContentPublicApi
  getTooltip_AsString: () => string
  getAltText: () => string
  getLayoutData: () => unknown
  setLayoutData: (value: unknown) => Ui5FeedContentPublicApi
  destroyLayoutData: () => Ui5FeedContentPublicApi
  getAggregation: { (name: '_contentTextAgr'): Ui5TextPublicApi | null, (name: 'layoutData'): unknown, (name: string): unknown }
  setAggregation: (name: string, value: unknown) => Ui5FeedContentPublicApi
  removeAggregation: (name: string, value?: unknown) => unknown
  destroyAggregation: (name: string) => Ui5FeedContentPublicApi
  getProperty: (name: Ui5FeedContentProperty) => unknown
  setProperty: (name: Ui5FeedContentProperty, value: unknown) => Ui5FeedContentPublicApi
  firePress: () => Ui5FeedContentPublicApi
  attachPress: ((handler: Ui5FeedContentPressHandler, listener?: unknown) => Ui5FeedContentPublicApi) & ((data: unknown, handler: Ui5FeedContentPressHandler, listener?: unknown) => Ui5FeedContentPublicApi)
  detachPress: (handler: Ui5FeedContentPressHandler, listener?: unknown) => Ui5FeedContentPublicApi
}

export function truncateFeedValue(value: string | null | undefined, length: number): string {
  if (!value)
    return ''
  const limit = Math.max(0, Math.trunc(length))
  if (value.length >= limit && (value[limit - 1] === '.' || value[limit - 1] === ','))
    return value.substring(0, limit - 1)
  return value.substring(0, limit)
}

export function feedContentAltText(contentText: string | null | undefined, subheader: string | null | undefined, value: string | null | undefined): string {
  return [contentText, subheader, value].filter(Boolean).join('\n')
}

export function resolveFeedContentTooltip(tooltip: string | null | undefined, altText: string): string {
  return (tooltip ?? '').split('{AltText}').join(altText).split('((AltText))').join(altText)
}
