import type { Ui5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5ObjectNumberState = 'None' | 'Error' | 'Warning' | 'Success' | 'Information'
export type Ui5ObjectNumberTextDirection = 'Inherit' | 'LTR' | 'RTL'
export type Ui5ObjectNumberTextAlign = 'Begin' | 'Center' | 'End' | 'Left' | 'Right'
export type Ui5ObjectNumberEmptyIndicatorMode = 'Off' | 'On' | 'Auto'
export type Ui5ObjectNumberReactiveAreaMode = 'Inline' | 'Overlay'
export type Ui5ObjectNumberDisplayMode = 'Default' | 'Currency' | 'Unit'

export interface Ui5ObjectNumberProps {
  id?: string
  number?: string | null
  numberUnit?: string | null
  unit?: string | null
  displayMode?: Ui5ObjectNumberDisplayMode
  maxPrecision?: number | null
  useSymbol?: boolean
  emphasized?: boolean
  state?: Ui5ObjectNumberState
  textDirection?: Ui5ObjectNumberTextDirection
  textAlign?: Ui5ObjectNumberTextAlign
  active?: boolean
  reactiveAreaMode?: Ui5ObjectNumberReactiveAreaMode
  inverted?: boolean
  emptyIndicatorMode?: Ui5ObjectNumberEmptyIndicatorMode
  ariaLabelledBy?: Array<string | { getId: () => string }>
  ariaDescribedBy?: Array<string | { getId: () => string }>
  layoutData?: unknown
  tooltip?: Ui5ElementTooltip
  visible?: boolean
}

export interface Ui5ObjectNumberPressEvent {
  readonly type: 'press'
  readonly target: Ui5ObjectNumberPublicApi
  readonly parameters: Readonly<Record<string, never>>
  getId: () => 'press'
  getSource: () => Ui5ObjectNumberPublicApi
  getParameter: (_name: string) => undefined
  getParameters: () => Readonly<Record<string, never>>
}

export interface Ui5ObjectNumberEvent {
  readonly type: string
  readonly target: Ui5ObjectNumberPublicApi
  getId: () => string
  getSource: () => Ui5ObjectNumberPublicApi
  getParameter: (name: string) => unknown
  getParameters: () => Readonly<Record<string, unknown>>
}

export interface Ui5ObjectNumberPublicApi extends Ui5ControlStyleClassApi<Ui5ObjectNumberPublicApi> {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5ObjectNumberPublicApi
  focus: () => void
  getNumber: () => string | null
  setNumber: (value: string | null) => Ui5ObjectNumberPublicApi
  getUnit: () => string | null
  setUnit: (value: string | null) => Ui5ObjectNumberPublicApi
  getDisplayMode: () => Ui5ObjectNumberDisplayMode
  setDisplayMode: (value: Ui5ObjectNumberDisplayMode) => Ui5ObjectNumberPublicApi
  getMaxPrecision: () => number | null
  setMaxPrecision: (value: number | null) => Ui5ObjectNumberPublicApi
  getUseSymbol: () => boolean
  setUseSymbol: (value: boolean) => Ui5ObjectNumberPublicApi
  getNumberUnit: () => string | null
  setNumberUnit: (value: string | null) => Ui5ObjectNumberPublicApi
  getEmphasized: () => boolean
  setEmphasized: (value: boolean) => Ui5ObjectNumberPublicApi
  getState: () => Ui5ObjectNumberState
  setState: (value: Ui5ObjectNumberState) => Ui5ObjectNumberPublicApi
  getActive: () => boolean
  setActive: (value: boolean) => Ui5ObjectNumberPublicApi
  getReactiveAreaMode: () => Ui5ObjectNumberReactiveAreaMode
  setReactiveAreaMode: (value: Ui5ObjectNumberReactiveAreaMode) => Ui5ObjectNumberPublicApi
  getTextDirection: () => Ui5ObjectNumberTextDirection
  setTextDirection: (value: Ui5ObjectNumberTextDirection) => Ui5ObjectNumberPublicApi
  getTextAlign: () => Ui5ObjectNumberTextAlign
  setTextAlign: (value: Ui5ObjectNumberTextAlign) => Ui5ObjectNumberPublicApi
  getInverted: () => boolean
  setInverted: (value: boolean) => Ui5ObjectNumberPublicApi
  getEmptyIndicatorMode: () => Ui5ObjectNumberEmptyIndicatorMode
  setEmptyIndicatorMode: (value: Ui5ObjectNumberEmptyIndicatorMode) => Ui5ObjectNumberPublicApi
  getTooltip: () => Ui5ElementTooltip
  getTooltip_AsString: () => string | undefined
  getTooltip_Text: () => string | null | undefined
  setTooltip: (value: Ui5ElementTooltip) => Ui5ObjectNumberPublicApi
  destroyTooltip: () => Ui5ObjectNumberPublicApi
  getAggregation: {
    (name: 'tooltip'): Ui5ElementTooltip
    (name: 'layoutData'): unknown
    (name: string): unknown
  }
  setAggregation: {
    (name: 'tooltip', value: Ui5ElementTooltip): Ui5ObjectNumberPublicApi
    (name: 'layoutData', value: unknown): Ui5ObjectNumberPublicApi
    (name: string, value: unknown): Ui5ObjectNumberPublicApi
  }
  removeAggregation: (name: string, value?: unknown) => unknown
  destroyAggregation: (name: string) => Ui5ObjectNumberPublicApi
  getLayoutData: () => unknown
  setLayoutData: (value: unknown) => Ui5ObjectNumberPublicApi
  destroyLayoutData: () => Ui5ObjectNumberPublicApi
  getAriaLabelledBy: () => NonNullable<Ui5ObjectNumberProps['ariaLabelledBy']>
  setAriaLabelledBy: (values: NonNullable<Ui5ObjectNumberProps['ariaLabelledBy']>) => Ui5ObjectNumberPublicApi
  addAriaLabelledBy: (value: NonNullable<Ui5ObjectNumberProps['ariaLabelledBy']>[number]) => Ui5ObjectNumberPublicApi
  removeAriaLabelledBy: (value: NonNullable<Ui5ObjectNumberProps['ariaLabelledBy']>[number]) => Ui5ObjectNumberPublicApi
  removeAllAriaLabelledBy: () => Ui5ObjectNumberPublicApi
  getAriaDescribedBy: () => NonNullable<Ui5ObjectNumberProps['ariaDescribedBy']>
  setAriaDescribedBy: (values: NonNullable<Ui5ObjectNumberProps['ariaDescribedBy']>) => Ui5ObjectNumberPublicApi
  addAriaDescribedBy: (value: NonNullable<Ui5ObjectNumberProps['ariaDescribedBy']>[number]) => Ui5ObjectNumberPublicApi
  removeAriaDescribedBy: (value: NonNullable<Ui5ObjectNumberProps['ariaDescribedBy']>[number]) => Ui5ObjectNumberPublicApi
  removeAllAriaDescribedBy: () => Ui5ObjectNumberPublicApi
  getAccessibilityInfo: () => { description: string }
  firePress: () => Ui5ObjectNumberPublicApi
  attachEvent: (eventId: string, handler: (event: Ui5ObjectNumberEvent) => void, listener?: unknown) => Ui5ObjectNumberPublicApi
  detachEvent: (eventId: string, handler: (event: Ui5ObjectNumberEvent) => void, listener?: unknown) => Ui5ObjectNumberPublicApi
  fireEvent: (eventId: string, parameters?: Record<string, unknown>) => Ui5ObjectNumberPublicApi
}
