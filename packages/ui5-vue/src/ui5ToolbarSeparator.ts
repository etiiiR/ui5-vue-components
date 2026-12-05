import type { Ui5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'

export interface Ui5ToolbarSeparatorProps {
  id?: string
  visible?: boolean
  tooltip?: Ui5ElementTooltip
  layoutData?: unknown
}

export interface Ui5ToolbarSeparatorOverflowControl {
  getId: () => string
  getIdForLabel: () => string
  getDomRef: () => HTMLElement | null
}

export interface Ui5OverflowToolbarConfig {
  canOverflow: true
  onBeforeEnterOverflow: (control: Ui5ToolbarSeparatorOverflowControl) => void
  onAfterExitOverflow: (control: Ui5ToolbarSeparatorOverflowControl) => void
}

export interface Ui5ToolbarSeparatorPublicApi extends Ui5ControlStyleClassApi<Ui5ToolbarSeparatorPublicApi> {
  getId: () => string
  getIdForLabel: () => string
  getDomRef: () => HTMLDivElement | null
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5ToolbarSeparatorPublicApi
  getProperty: (name: 'visible') => boolean
  setProperty: (name: 'visible', value: boolean) => Ui5ToolbarSeparatorPublicApi
  getTooltip: () => Ui5ElementTooltip
  setTooltip: (value: Ui5ElementTooltip) => Ui5ToolbarSeparatorPublicApi
  getTooltip_AsString: () => string | undefined
  getTooltip_Text: () => string | null | undefined
  getLayoutData: () => unknown
  setLayoutData: (value: unknown) => Ui5ToolbarSeparatorPublicApi
  destroyLayoutData: () => Ui5ToolbarSeparatorPublicApi
  destroyTooltip: () => Ui5ToolbarSeparatorPublicApi
  getAggregation: (name: string) => unknown
  setAggregation: (name: string, value: unknown) => Ui5ToolbarSeparatorPublicApi
  removeAggregation: (name: string, value?: unknown) => unknown
  destroyAggregation: (name: string) => Ui5ToolbarSeparatorPublicApi
  getMetadata: () => import('./ui5InputBaseMetadata').Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getOverflowToolbarConfig: () => Ui5OverflowToolbarConfig
}
