import type { Ui5ElementTooltip } from './ui5ElementTooltip'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5ObjectStatusState
  = | 'None'
    | 'Success'
    | 'Warning'
    | 'Error'
    | 'Information'
    | `Indication${'01' | '02' | '03' | '04' | '05' | '06' | '07' | '08' | '09' | '10' | '11' | '12' | '13' | '14' | '15' | '16' | '17' | '18' | '19' | '20'}`

export type Ui5ObjectStatusReactiveAreaMode = 'Inline' | 'Overlay'
export type Ui5ObjectStatusTextDirection = 'Inherit' | 'LTR' | 'RTL'
export type Ui5ObjectStatusEmptyIndicatorMode = 'On' | 'Off' | 'Auto'

export interface Ui5ObjectStatusPressEvent {
  readonly type: 'press'
  readonly target: Ui5ObjectStatusPublicApi
  readonly parameters: Readonly<Record<string, never>>
  getId: () => 'press'
  getSource: () => Ui5ObjectStatusPublicApi
  getParameter: (_name: string) => undefined
  getParameters: () => Readonly<Record<string, never>>
}

export type Ui5ObjectStatusPressHandler = (event: Ui5ObjectStatusPressEvent, data?: unknown) => unknown

export interface Ui5ObjectStatusProps {
  id?: string
  text?: string | null
  title?: string | null
  state?: Ui5ObjectStatusState | null
  icon?: string | null
  iconDensityAware?: boolean
  active?: boolean
  reactiveAreaMode?: Ui5ObjectStatusReactiveAreaMode
  inverted?: boolean
  textDirection?: Ui5ObjectStatusTextDirection
  emptyIndicatorMode?: Ui5ObjectStatusEmptyIndicatorMode
  stateAnnouncementText?: string | null
  tooltip?: Ui5ElementTooltip
  layoutData?: object | null
  visible?: boolean
  ariaLabel?: string
  ariaLabelledBy?: Array<string | { getId: () => string }>
  ariaDescribedBy?: Array<string | { getId: () => string }>
}

export interface Ui5ObjectStatusPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  addStyleClass: (name: string) => Ui5ObjectStatusPublicApi
  removeStyleClass: (name: string) => Ui5ObjectStatusPublicApi
  hasStyleClass: (name: string) => boolean
  toggleStyleClass: (name: string, force?: boolean) => Ui5ObjectStatusPublicApi
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getProperty: (name: keyof Omit<Ui5ObjectStatusProps, 'id' | 'ariaLabel' | 'ariaLabelledBy' | 'ariaDescribedBy' | 'layoutData'>) => string | boolean | Ui5ElementTooltip
  setProperty: (name: keyof Omit<Ui5ObjectStatusProps, 'id' | 'ariaLabel' | 'ariaLabelledBy' | 'ariaDescribedBy' | 'layoutData'>, value: string | boolean | Ui5ElementTooltip) => Ui5ObjectStatusPublicApi
  getText: () => string
  setText: (value: string | null) => Ui5ObjectStatusPublicApi
  getTitle: () => string
  setTitle: (value: string | null) => Ui5ObjectStatusPublicApi
  getState: () => Ui5ObjectStatusState
  setState: (value: Ui5ObjectStatusState | null) => Ui5ObjectStatusPublicApi
  getIcon: () => string | null
  setIcon: (value: string | null) => Ui5ObjectStatusPublicApi
  getIconDensityAware: () => boolean
  setIconDensityAware: (value: boolean) => Ui5ObjectStatusPublicApi
  getActive: () => boolean
  setActive: (value: boolean) => Ui5ObjectStatusPublicApi
  getReactiveAreaMode: () => Ui5ObjectStatusReactiveAreaMode
  setReactiveAreaMode: (value: Ui5ObjectStatusReactiveAreaMode) => Ui5ObjectStatusPublicApi
  getInverted: () => boolean
  setInverted: (value: boolean) => Ui5ObjectStatusPublicApi
  getTextDirection: () => Ui5ObjectStatusTextDirection
  setTextDirection: (value: Ui5ObjectStatusTextDirection) => Ui5ObjectStatusPublicApi
  getEmptyIndicatorMode: () => Ui5ObjectStatusEmptyIndicatorMode
  setEmptyIndicatorMode: (value: Ui5ObjectStatusEmptyIndicatorMode) => Ui5ObjectStatusPublicApi
  getStateAnnouncementText: () => string | null
  setStateAnnouncementText: (value: string | null) => Ui5ObjectStatusPublicApi
  getTooltip: () => Ui5ElementTooltip
  getTooltip_AsString: () => string | undefined
  getTooltip_Text: () => string | null | undefined
  setTooltip: (value: Ui5ElementTooltip) => Ui5ObjectStatusPublicApi
  destroyTooltip: () => Ui5ObjectStatusPublicApi
  getAggregation: {
    (name: 'tooltip'): Ui5ElementTooltip
    (name: 'layoutData'): unknown
  }
  setAggregation: {
    (name: 'tooltip', value: Ui5ElementTooltip): Ui5ObjectStatusPublicApi
    (name: 'layoutData', value: unknown): Ui5ObjectStatusPublicApi
  }
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5ObjectStatusPublicApi
  getLayoutData: () => unknown
  setLayoutData: (value: unknown) => Ui5ObjectStatusPublicApi
  destroyLayoutData: () => Ui5ObjectStatusPublicApi
  destroyAggregation: (name: 'tooltip' | 'layoutData') => Ui5ObjectStatusPublicApi
  getAriaLabelledBy: () => Array<string | { getId: () => string }>
  setAriaLabelledBy: (value: Ui5ObjectStatusProps['ariaLabelledBy']) => Ui5ObjectStatusPublicApi
  addAriaLabelledBy: (value: string | { getId: () => string }) => Ui5ObjectStatusPublicApi
  removeAriaLabelledBy: (value: string | { getId: () => string }) => Ui5ObjectStatusPublicApi
  removeAllAriaLabelledBy: () => Ui5ObjectStatusPublicApi
  getAriaDescribedBy: () => Array<string | { getId: () => string }>
  setAriaDescribedBy: (value: Ui5ObjectStatusProps['ariaDescribedBy']) => Ui5ObjectStatusPublicApi
  addAriaDescribedBy: (value: string | { getId: () => string }) => Ui5ObjectStatusPublicApi
  removeAriaDescribedBy: (value: string | { getId: () => string }) => Ui5ObjectStatusPublicApi
  removeAllAriaDescribedBy: () => Ui5ObjectStatusPublicApi
  isActive: () => boolean
  isEmpty: () => boolean
  getAccessibilityInfo: () => { description: string }
  getFormFormattedValue: () => string
  getFormValueProperty: () => 'text'
  getFormObservingProperties: () => ['text', 'title']
  getFormRenderAsControl: () => true
  attachPress: ((handler: Ui5ObjectStatusPressHandler, listener?: unknown) => Ui5ObjectStatusPublicApi) & ((data: unknown, handler: Ui5ObjectStatusPressHandler, listener?: unknown) => Ui5ObjectStatusPublicApi)
  detachPress: (handler: Ui5ObjectStatusPressHandler, listener?: unknown) => Ui5ObjectStatusPublicApi
  firePress: () => Ui5ObjectStatusPublicApi
}
