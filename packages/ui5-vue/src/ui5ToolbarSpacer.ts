import type { Ui5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export interface Ui5ToolbarSpacerProps {
  id?: string
  visible?: boolean
  width?: string
  tooltip?: Ui5ElementTooltip
  layoutData?: unknown
}

export interface Ui5ToolbarSpacerPublicApi extends Ui5ControlStyleClassApi<Ui5ToolbarSpacerPublicApi> {
  getId: () => string
  getIdForLabel: () => string
  getDomRef: () => HTMLElement | null
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5ToolbarSpacerPublicApi
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getProperty: (name: 'width' | 'visible') => string | boolean
  setProperty: (name: 'width' | 'visible', value: string | boolean | null) => Ui5ToolbarSpacerPublicApi
  getWidth: () => string
  setWidth: (value: string | null) => Ui5ToolbarSpacerPublicApi
  getTooltip: () => Ui5ElementTooltip
  setTooltip: (value: Ui5ElementTooltip) => Ui5ToolbarSpacerPublicApi
  getTooltip_AsString: () => string | undefined
  getTooltip_Text: () => string | null | undefined
  getLayoutData: () => unknown
  setLayoutData: (value: unknown) => Ui5ToolbarSpacerPublicApi
  destroyLayoutData: () => Ui5ToolbarSpacerPublicApi
  destroyTooltip: () => Ui5ToolbarSpacerPublicApi
  getAggregation: (name: string) => unknown
  setAggregation: (name: string, value: unknown) => Ui5ToolbarSpacerPublicApi
}
