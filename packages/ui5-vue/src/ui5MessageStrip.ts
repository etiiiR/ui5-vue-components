import type { VNodeChild } from 'vue'
import { createMetadata, ui5ControlMetadata } from './ui5InputBaseMetadata'

export type Ui5MessageStripType = 'Information' | 'Success' | 'Warning' | 'Error'
export type Ui5MessageStripColorSet = 'Default' | 'ColorSet1' | 'ColorSet2'

export interface Ui5MessageStripProps {
  id?: string
  text?: string
  type?: Ui5MessageStripType
  colorSet?: Ui5MessageStripColorSet
  colorScheme?: number
  customIcon?: string
  showIcon?: boolean
  showCloseButton?: boolean
  enableFormattedText?: boolean
  visible?: boolean
  link?: VNodeChild | null
}

export interface Ui5MessageStripCloseEvent {
  type: 'close'
  target: Ui5MessageStripPublicApi
  parameters: Readonly<Record<string, never>>
  getId: () => string
  getSource: () => Ui5MessageStripPublicApi
  getParameter: () => undefined
  getParameters: () => Readonly<Record<string, never>>
}

export type Ui5MessageStripCloseHandler = (event: Ui5MessageStripCloseEvent, data?: unknown) => void

export interface Ui5MessageStripPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => typeof ui5MessageStripMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getText: () => string
  setText: (value: string) => Ui5MessageStripPublicApi
  getType: () => Ui5MessageStripType
  setType: (value: Ui5MessageStripType) => Ui5MessageStripPublicApi
  getColorSet: () => Ui5MessageStripColorSet
  setColorSet: (value: Ui5MessageStripColorSet) => Ui5MessageStripPublicApi
  getColorScheme: () => number
  setColorScheme: (value: number) => Ui5MessageStripPublicApi
  getCustomIcon: () => string
  setCustomIcon: (value: string) => Ui5MessageStripPublicApi
  getShowIcon: () => boolean
  setShowIcon: (value: boolean) => Ui5MessageStripPublicApi
  getShowCloseButton: () => boolean
  setShowCloseButton: (value: boolean) => Ui5MessageStripPublicApi
  getEnableFormattedText: () => boolean
  setEnableFormattedText: (value: boolean) => Ui5MessageStripPublicApi
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5MessageStripPublicApi
  getLink: () => VNodeChild | null
  setLink: (value: VNodeChild | null) => Ui5MessageStripPublicApi
  destroyLink: () => Ui5MessageStripPublicApi
  getProperty: (name: keyof Ui5MessageStripProps) => unknown
  setProperty: (name: keyof Omit<Ui5MessageStripProps, 'id'>, value: unknown) => Ui5MessageStripPublicApi
  getAccessibilityInfo: () => { description: string }
  close: () => void
  attachClose: (...args: [Ui5MessageStripCloseHandler, unknown?] | [unknown, Ui5MessageStripCloseHandler, unknown?]) => Ui5MessageStripPublicApi
  detachClose: (handler: Ui5MessageStripCloseHandler, listener?: unknown) => Ui5MessageStripPublicApi
}

export const ui5MessageStripMetadata = createMetadata(
  'sap.m.MessageStrip',
  'sap.m',
  ui5ControlMetadata,
  {
    text: { name: 'text', type: 'string', defaultValue: '', group: 'Data' },
    type: { name: 'type', type: 'sap.ui.core.message.MessageType', defaultValue: 'Information', group: 'Appearance' },
    colorSet: { name: 'colorSet', type: 'sap.m.MessageStripColorSet', defaultValue: 'Default', group: 'Appearance', since: '1.143' },
    colorScheme: { name: 'colorScheme', type: 'int', defaultValue: 1, group: 'Appearance', since: '1.143' },
    customIcon: { name: 'customIcon', type: 'sap.ui.core.URI', defaultValue: '', group: 'Appearance' },
    showIcon: { name: 'showIcon', type: 'boolean', defaultValue: false, group: 'Appearance' },
    showCloseButton: { name: 'showCloseButton', type: 'boolean', defaultValue: false, group: 'Appearance' },
    enableFormattedText: { name: 'enableFormattedText', type: 'boolean', defaultValue: false, group: 'Appearance', since: '1.50' },
  },
  {
    link: { name: 'link', type: 'sap.m.Link', multiple: false, singularName: 'link' },
    controls: { name: 'controls', type: 'sap.m.Link', multiple: true, singularName: 'control', since: '1.129' },
  },
  {},
  { close: { name: 'close', type: 'sap.ui.base.Event' } },
  {},
  ['close', 'getAccessibilityInfo'],
  { stereotype: 'control', defaultAggregationName: 'link' },
)
