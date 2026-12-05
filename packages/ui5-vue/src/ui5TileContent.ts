import type { InjectionKey, VNode } from 'vue'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5TileContentFooterColor = 'Neutral' | 'Good' | 'Critical' | 'Error'
export type Ui5TileContentFrameType = 'OneByOne' | 'TwoByOne' | 'TwoThirds' | 'Auto' | 'TwoByHalf' | 'OneByHalf' | 'Stretch'
export type Ui5TileContentPriority = 'VeryHigh' | 'High' | 'Medium' | 'Low' | 'None'
export type Ui5TileContentState = 'Loading' | 'Loaded' | 'Failed' | 'Disabled'

export interface Ui5TileContentParentContext {
  mode: string
  frameType: Ui5TileContentFrameType
  subheader?: string | null
  state?: string
  scope?: string
}

/** Internal context provided by the parent GenericTile implementation. */
export const ui5TileContentParentContextKey: InjectionKey<Ui5TileContentParentContext> = Symbol('ui5-tile-content-parent')

export interface Ui5TileContentProps {
  id?: string
  visible?: boolean
  footer?: string | null
  footerColor?: Ui5TileContentFooterColor
  size?: string
  unit?: string | null
  disabled?: boolean
  frameType?: Ui5TileContentFrameType
  priority?: Ui5TileContentPriority
  priorityText?: string | null
  additionalPriority?: Ui5TileContentPriority
  additionalPriorityText?: string | null
  state?: Ui5TileContentState
  tooltip?: string | null
  layoutData?: unknown
  /** Vue equivalent of SAP's default aggregation; prefer the default slot. */
  content?: VNode | null
}

export type Ui5TileContentProperty = keyof Pick<Ui5TileContentProps, 'visible' | 'footer' | 'footerColor' | 'size' | 'unit' | 'disabled' | 'frameType' | 'priority' | 'priorityText' | 'additionalPriority' | 'additionalPriorityText' | 'state' | 'tooltip'>

export interface Ui5TileContentPublicApi {
  getId: () => string
  getDomRef: () => HTMLDivElement | null
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5TileContentPublicApi
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getFooter: () => string
  setFooter: (value: string | null) => Ui5TileContentPublicApi
  getFooterColor: () => Ui5TileContentFooterColor
  setFooterColor: (value: Ui5TileContentFooterColor) => Ui5TileContentPublicApi
  getSize: () => string
  setSize: (value: string) => Ui5TileContentPublicApi
  getUnit: () => string
  setUnit: (value: string | null) => Ui5TileContentPublicApi
  getDisabled: () => boolean
  setDisabled: (value: boolean) => Ui5TileContentPublicApi
  getFrameType: () => Ui5TileContentFrameType
  setFrameType: (value: Ui5TileContentFrameType) => Ui5TileContentPublicApi
  getPriority: () => Ui5TileContentPriority
  setPriority: (value: Ui5TileContentPriority) => Ui5TileContentPublicApi
  getPriorityText: () => string
  setPriorityText: (value: string | null) => Ui5TileContentPublicApi
  getAdditionalPriority: () => Ui5TileContentPriority
  setAdditionalPriority: (value: Ui5TileContentPriority) => Ui5TileContentPublicApi
  getAdditionalPriorityText: () => string
  setAdditionalPriorityText: (value: string | null) => Ui5TileContentPublicApi
  getState: () => Ui5TileContentState
  setState: (value: Ui5TileContentState) => Ui5TileContentPublicApi
  getTooltip: () => string | null
  setTooltip: (value: string | null) => Ui5TileContentPublicApi
  getAltText: () => string
  getTooltip_AsString: () => string
  getProperty: (name: Ui5TileContentProperty) => unknown
  setProperty: (name: Ui5TileContentProperty, value: unknown) => Ui5TileContentPublicApi
  setRenderFooter: (value: boolean) => Ui5TileContentPublicApi
  setRenderContent: (value: boolean) => Ui5TileContentPublicApi
  getContent: () => unknown | null
  setContent: (value: VNode | null) => Ui5TileContentPublicApi
  getLayoutData: () => unknown
  setLayoutData: (value: unknown) => Ui5TileContentPublicApi
  destroyLayoutData: () => Ui5TileContentPublicApi
  getAggregation: { (name: 'content'): unknown | null, (name: 'layoutData'): unknown, (name: string): unknown }
  setAggregation: (name: string, value: unknown) => Ui5TileContentPublicApi
  removeAggregation: (name: string, value?: unknown) => unknown
  destroyAggregation: (name: string) => Ui5TileContentPublicApi
}

export function tileContentFooterText(footer: string | null | undefined, unit: string | null | undefined, rtl = false) {
  if (unit && footer)
    return rtl ? `${footer}, ${unit}` : `${unit}, ${footer}`
  return unit || footer || ''
}

export function tileContentAltText(values: Pick<Ui5TileContentProps, 'footer' | 'unit' | 'priority' | 'priorityText' | 'additionalPriority' | 'additionalPriorityText'>, contentText = '') {
  const result: string[] = []
  if (values.priorityText && values.priority && values.priority !== 'None')
    result.push(values.priorityText)
  if (values.additionalPriorityText && values.additionalPriority && values.additionalPriority !== 'None')
    result.push(values.additionalPriorityText)
  if (contentText)
    result.push(contentText)
  if (values.unit)
    result.push(values.unit)
  if (values.footer)
    result.push(values.footer)
  return result.join('\n')
}
