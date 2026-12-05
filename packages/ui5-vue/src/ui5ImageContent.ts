import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export interface Ui5ImageContentProps {
  id?: string
  visible?: boolean
  src?: string | null
  description?: string | null
  ariaLabelledBy?: Ui5ImageContentAssociationValue[]
  ariaDescribedBy?: Ui5ImageContentAssociationValue[]
  layoutData?: unknown
  tooltip?: Ui5ElementTooltip
}

export type Ui5ImageContentAssociationValue = string | { getId: () => string }

export interface Ui5ImageContentPressEvent {
  readonly type: 'press'
  readonly target: Ui5ImageContentPublicApi
  readonly parameters: Readonly<Record<string, never>>
  getId: () => 'press'
  getSource: () => Ui5ImageContentPublicApi
  getParameter: (_name: string) => undefined
  getParameters: () => Readonly<Record<string, never>>
}

export type Ui5ImageContentPressHandler = (event: Ui5ImageContentPressEvent, data?: unknown) => unknown

export interface Ui5ImageContentPublicApi {
  getId: () => string
  getDomRef: () => HTMLDivElement | null
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5ImageContentPublicApi
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getAccessibilityInfo: () => { role: 'img' | 'button', type: string, description: string, focusable: boolean, enabled: boolean }
  getSrc: () => string | null
  setSrc: (value: string | null) => Ui5ImageContentPublicApi
  getDescription: () => string | null
  setDescription: (value: string | null) => Ui5ImageContentPublicApi
  getAltText: () => string
  getTooltip: () => Ui5ElementTooltip
  getTooltip_AsString: () => string | undefined
  getTooltip_Text: () => string | null | undefined
  setTooltip: (value: Ui5ElementTooltip) => Ui5ImageContentPublicApi
  destroyTooltip: () => Ui5ImageContentPublicApi
  getAriaLabelledBy: () => string[]
  addAriaLabelledBy: (value: Ui5ImageContentAssociationValue) => Ui5ImageContentPublicApi
  removeAriaLabelledBy: (value: number | Ui5ImageContentAssociationValue) => string | null
  removeAllAriaLabelledBy: () => string[]
  getAriaDescribedBy: () => string[]
  addAriaDescribedBy: (value: Ui5ImageContentAssociationValue) => Ui5ImageContentPublicApi
  removeAriaDescribedBy: (value: number | Ui5ImageContentAssociationValue) => string | null
  removeAllAriaDescribedBy: () => string[]
  getLayoutData: () => unknown
  setLayoutData: (value: unknown) => Ui5ImageContentPublicApi
  destroyLayoutData: () => Ui5ImageContentPublicApi
  getAggregation: { (name: 'tooltip'): Ui5ElementTooltip, (name: 'layoutData'): unknown, (name: string): unknown }
  setAggregation: (name: string, value: unknown) => Ui5ImageContentPublicApi
  removeAggregation: (name: string, value?: unknown) => unknown
  destroyAggregation: (name: string) => Ui5ImageContentPublicApi
  getProperty: (name: 'visible' | 'src' | 'description' | 'tooltip') => boolean | string | null
  setProperty: (name: 'visible' | 'src' | 'description' | 'tooltip', value: boolean | string | null) => Ui5ImageContentPublicApi
  firePress: () => Ui5ImageContentPublicApi
  attachPress: ((handler: Ui5ImageContentPressHandler, listener?: unknown) => Ui5ImageContentPublicApi) & ((data: unknown, handler: Ui5ImageContentPressHandler, listener?: unknown) => Ui5ImageContentPublicApi)
  detachPress: (handler: Ui5ImageContentPressHandler, listener?: unknown) => Ui5ImageContentPublicApi
}
