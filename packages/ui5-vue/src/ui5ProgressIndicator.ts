import type { Ui5ElementTooltip } from './ui5ElementTooltip'

export type Ui5ProgressIndicatorState = 'None' | 'Error' | 'Warning' | 'Success' | 'Information'
export type Ui5ProgressIndicatorTextDirection = 'Inherit' | 'LTR' | 'RTL'
export type Ui5ProgressIndicatorProperty = 'enabled' | 'state' | 'displayValue' | 'percentValue' | 'showValue' | 'width' | 'height' | 'textDirection' | 'displayOnly' | 'displayAnimation' | 'visible'
export type Ui5ProgressIndicatorAssociation = string | { getId: () => string }

export interface Ui5ProgressIndicatorProps {
  id?: string
  enabled?: boolean
  state?: Ui5ProgressIndicatorState
  displayValue?: string | null
  percentValue?: number
  showValue?: boolean
  width?: string | null
  height?: string | null
  textDirection?: Ui5ProgressIndicatorTextDirection
  displayOnly?: boolean
  displayAnimation?: boolean
  ariaLabelledBy?: Array<string | { getId: () => string }>
  ariaDescribedBy?: Array<string | { getId: () => string }>
  tooltip?: Ui5ElementTooltip
  layoutData?: unknown
  visible?: boolean
}

export interface Ui5ProgressIndicatorPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => import('./ui5InputBaseMetadata').Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getProperty: (name: Ui5ProgressIndicatorProperty) => string | number | boolean | null
  setProperty: (name: Ui5ProgressIndicatorProperty, value: string | number | boolean | null) => Ui5ProgressIndicatorPublicApi
  focus: () => void
  getFocusDomRef: () => HTMLElement | null
  getAccessibilityInfo: () => { role: 'progressbar', type: string, description: string }
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5ProgressIndicatorPublicApi
  getEnabled: () => boolean
  setEnabled: (value: boolean) => Ui5ProgressIndicatorPublicApi
  getPercentValue: () => number
  setPercentValue: (value: number) => Ui5ProgressIndicatorPublicApi
  getDisplayValue: () => string | null
  setDisplayValue: (value: string | null) => Ui5ProgressIndicatorPublicApi
  getState: () => Ui5ProgressIndicatorState
  setState: (value: Ui5ProgressIndicatorState) => Ui5ProgressIndicatorPublicApi
  getShowValue: () => boolean
  setShowValue: (value: boolean) => Ui5ProgressIndicatorPublicApi
  getWidth: () => string | null
  setWidth: (value: string | null) => Ui5ProgressIndicatorPublicApi
  getHeight: () => string | null
  setHeight: (value: string | null) => Ui5ProgressIndicatorPublicApi
  getTextDirection: () => Ui5ProgressIndicatorTextDirection
  setTextDirection: (value: Ui5ProgressIndicatorTextDirection) => Ui5ProgressIndicatorPublicApi
  getDisplayOnly: () => boolean
  setDisplayOnly: (value: boolean) => Ui5ProgressIndicatorPublicApi
  getDisplayAnimation: () => boolean
  setDisplayAnimation: (value: boolean) => Ui5ProgressIndicatorPublicApi
  getAriaLabelledBy: () => string[]
  addAriaLabelledBy: (value: Ui5ProgressIndicatorAssociation) => Ui5ProgressIndicatorPublicApi
  removeAriaLabelledBy: (value: Ui5ProgressIndicatorAssociation | number) => string | null
  removeAllAriaLabelledBy: () => string[]
  getAriaDescribedBy: () => string[]
  addAriaDescribedBy: (value: Ui5ProgressIndicatorAssociation) => Ui5ProgressIndicatorPublicApi
  removeAriaDescribedBy: (value: Ui5ProgressIndicatorAssociation | number) => string | null
  removeAllAriaDescribedBy: () => string[]
  getTooltip: () => Ui5ElementTooltip
  setTooltip: (value: Ui5ElementTooltip) => Ui5ProgressIndicatorPublicApi
  getTooltip_AsString: () => string | undefined
  getTooltip_Text: () => string | null | undefined
  destroyTooltip: () => Ui5ProgressIndicatorPublicApi
  getLayoutData: () => unknown
  setLayoutData: (value: unknown) => Ui5ProgressIndicatorPublicApi
  destroyLayoutData: () => Ui5ProgressIndicatorPublicApi
  getAggregation: (name: string) => unknown
  setAggregation: (name: string, value: unknown) => Ui5ProgressIndicatorPublicApi
  destroyAggregation: (name: string) => Ui5ProgressIndicatorPublicApi
}
