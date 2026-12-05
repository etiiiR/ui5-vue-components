import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5LabelPublicApi } from './ui5Label'

export type Ui5DraftIndicatorState = 'Saving' | 'Saved' | 'Clear'

export interface Ui5DraftIndicatorProps {
  id?: string
  visible?: boolean
  state?: Ui5DraftIndicatorState
  minDisplayTime?: number
  tooltip?: Ui5ElementTooltip
  layoutData?: unknown
}

export interface Ui5DraftIndicatorPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  addStyleClass: (name: string) => Ui5DraftIndicatorPublicApi
  removeStyleClass: (name: string) => Ui5DraftIndicatorPublicApi
  hasStyleClass: (name: string) => boolean
  toggleStyleClass: (name: string, force?: boolean) => Ui5DraftIndicatorPublicApi
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5DraftIndicatorPublicApi
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getProperty: (name: Ui5DraftIndicatorProperty) => Ui5DraftIndicatorState | number | boolean
  setProperty: (name: Ui5DraftIndicatorProperty, value: Ui5DraftIndicatorState | number | boolean) => Ui5DraftIndicatorPublicApi
  getAggregation: ((name: '_label') => Ui5LabelPublicApi | null) & ((name: 'tooltip') => Ui5ElementTooltip) & ((name: 'layoutData') => unknown) & ((name: string) => unknown)
  setAggregation: (name: string, value: unknown) => Ui5DraftIndicatorPublicApi
  removeAggregation: (name: string, value?: unknown) => unknown
  destroyAggregation: (name: string) => Ui5DraftIndicatorPublicApi
  getLayoutData: () => unknown
  setLayoutData: (value: unknown) => Ui5DraftIndicatorPublicApi
  destroyLayoutData: () => Ui5DraftIndicatorPublicApi
  getTooltip: () => Ui5ElementTooltip
  setTooltip: (value: Ui5ElementTooltip) => Ui5DraftIndicatorPublicApi
  getTooltip_AsString: () => string | undefined
  getTooltip_Text: () => string | null | undefined
  destroyTooltip: () => Ui5DraftIndicatorPublicApi
  getState: () => Ui5DraftIndicatorState
  setState: (state: Ui5DraftIndicatorState) => Ui5DraftIndicatorPublicApi
  getMinDisplayTime: () => number
  setMinDisplayTime: (value: number) => Ui5DraftIndicatorPublicApi
  showDraftSaving: () => void
  showDraftSaved: () => void
  clearDraftState: () => void
}

export type Ui5DraftIndicatorProperty = 'state' | 'minDisplayTime' | 'visible'
