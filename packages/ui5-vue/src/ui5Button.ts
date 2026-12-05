import type { Ui5BadgeCustomData } from './ui5BadgeCustomData'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export type Ui5ButtonType
  = | 'Default'
    | 'Back'
    | 'Accept'
    | 'Reject'
    | 'Transparent'
    | 'Ghost'
    | 'Up'
    | 'Unstyled'
    | 'Emphasized'
    | 'Critical'
    | 'Negative'
    | 'Success'
    | 'Neutral'
    | 'Attention'

export type Ui5ButtonTextDirection = 'Inherit' | 'LTR' | 'RTL'
export type Ui5ButtonAccessibleRole = 'Default' | 'Link'
export type Ui5ButtonAriaHasPopup = 'None' | 'Dialog' | 'Grid' | 'Listbox' | 'Menu' | 'Tree' | 'True'
export type Ui5ButtonBadgeStyle = 'Default' | 'Attention'
export type Ui5ButtonAssociationValue = string | { getId: () => string }
export interface Ui5ButtonTooltipBaseLike {
  getText?: () => string | null | undefined
  destroy?: () => unknown
}
export type Ui5ButtonTooltip = string | Ui5ButtonTooltipBaseLike | null

export interface Ui5ButtonProps {
  id?: string
  /**
   * The aggregation parent (SAPUI5 getParent()), set by containers such as the Toolbar: a parent with
   * enhanceAccessibilityState makes a text button reference its own content in aria-labelledby.
   */
  managedParent?: { enhanceAccessibilityState?: unknown } | null
  /** Internal: replaces Button#_updateBadgeInvisibleText (the sap.f.ShellBar notifications buttons). */
  _badgeText?: (value: string) => string
  /** Internal: drops aria-labelledby / aria-describedby (the FileUploader browse button removes them after rendering). */
  _suppressAriaReferences?: boolean
  text?: string
  type?: Ui5ButtonType
  width?: string | null
  enabled?: boolean
  icon?: string
  iconFirst?: boolean
  activeIcon?: string | null
  iconDensityAware?: boolean
  textDirection?: Ui5ButtonTextDirection
  ariaHasPopup?: Ui5ButtonAriaHasPopup
  accessibleRole?: Ui5ButtonAccessibleRole
  highlightAccKeysRef?: boolean
  accesskey?: string
  badgeStyle?: Ui5ButtonBadgeStyle
  customData?: unknown[]
  tooltip?: Ui5ButtonTooltip
  visible?: boolean
  busy?: boolean
  busyIndicatorDelay?: number
  busyIndicatorSize?: 'Small' | 'Medium' | 'Large' | 'Auto' | 'Section'
  blocked?: boolean
  fieldGroupIds?: string[]
  ariaLabel?: string
  ariaLabelledBy?: Ui5ButtonAssociationValue[]
  ariaDescribedBy?: Ui5ButtonAssociationValue[]
  tabIndex?: number
}

export interface Ui5ButtonEvent {
  readonly type: 'press' | 'tap'
  readonly target: Ui5ButtonPublicApi
  readonly parameters: Readonly<Record<string, never>>
  getId: () => 'press' | 'tap'
  getSource: () => Ui5ButtonPublicApi
  getParameter: (_name: string) => undefined
  getParameters: () => Readonly<Record<string, never>>
}

export type Ui5ButtonEventHandler = (event: Ui5ButtonEvent, data?: unknown) => unknown
export interface Ui5ButtonValidateFieldGroupEvent {
  readonly type: 'validateFieldGroup'
  readonly target: Ui5ButtonPublicApi
  readonly parameters: Readonly<{ fieldGroupIds: readonly string[] }>
  getId: () => 'validateFieldGroup'
  getSource: () => Ui5ButtonPublicApi
  getParameter: (name: 'fieldGroupIds') => readonly string[]
  getParameters: () => Readonly<{ fieldGroupIds: readonly string[] }>
}
export type Ui5ButtonValidateFieldGroupHandler = (event: Ui5ButtonValidateFieldGroupEvent, data?: unknown) => unknown
export interface Ui5ButtonFieldGroupControlHandle {
  getId: () => string
  getDomRef: () => HTMLElement
  getFieldGroupIds: () => string[]
  checkFieldGroupIds: (ids?: string | string[]) => boolean
}

export interface Ui5ButtonPublicApi {
  getId: () => string
  getDomRef: () => HTMLButtonElement | null
  getFocusDomRef: () => HTMLButtonElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  _getToolbarInteractive: () => true
  toString: () => string
  getAccessibilityInfo: () => { role: 'button' | 'link', type: string, description: string, focusable: boolean, enabled: boolean }
  focus: () => void
  getProperty: <Name extends keyof Ui5ButtonProps>(name: Name) => Ui5ButtonProps[Name]
  setProperty: <Name extends keyof Ui5ButtonProps>(name: Name, value: Ui5ButtonProps[Name]) => Ui5ButtonPublicApi
  getText: () => string
  setText: (value: string) => Ui5ButtonPublicApi
  getType: () => Ui5ButtonType
  setType: (value: Ui5ButtonType) => Ui5ButtonPublicApi
  getWidth: () => string
  setWidth: (value: string | null) => Ui5ButtonPublicApi
  getEnabled: () => boolean
  setEnabled: (value: boolean) => Ui5ButtonPublicApi
  getIcon: () => string
  setIcon: (value: string) => Ui5ButtonPublicApi
  getIconFirst: () => boolean
  setIconFirst: (value: boolean) => Ui5ButtonPublicApi
  getActiveIcon: () => string | null
  setActiveIcon: (value: string | null) => Ui5ButtonPublicApi
  getIconDensityAware: () => boolean
  setIconDensityAware: (value: boolean) => Ui5ButtonPublicApi
  getTextDirection: () => Ui5ButtonTextDirection
  setTextDirection: (value: Ui5ButtonTextDirection) => Ui5ButtonPublicApi
  getAriaHasPopup: () => Ui5ButtonAriaHasPopup
  setAriaHasPopup: (value: Ui5ButtonAriaHasPopup) => Ui5ButtonPublicApi
  getAccessibleRole: () => Ui5ButtonAccessibleRole
  setAccessibleRole: (value: Ui5ButtonAccessibleRole) => Ui5ButtonPublicApi
  getBadgeStyle: () => Ui5ButtonBadgeStyle
  setBadgeStyle: (value: Ui5ButtonBadgeStyle) => Ui5ButtonPublicApi
  getCustomData: () => unknown[]
  addCustomData: (value: unknown) => Ui5ButtonPublicApi
  insertCustomData: (value: unknown, index: number) => Ui5ButtonPublicApi
  removeCustomData: (value: unknown | number) => unknown | null
  removeAllCustomData: () => unknown[]
  destroyCustomData: () => Ui5ButtonPublicApi
  indexOfCustomData: (value: unknown) => number
  getBadgeCustomData: () => Ui5BadgeCustomData | undefined
  removeBadgeCustomData: () => unknown | null
  setBadgeMinValue: (value: number) => Ui5ButtonPublicApi
  setBadgeMaxValue: (value: number) => Ui5ButtonPublicApi
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5ButtonPublicApi
  getBlocked: () => boolean
  setBlocked: (value: boolean) => Ui5ButtonPublicApi
  getBusy: () => boolean
  setBusy: (value: boolean) => Ui5ButtonPublicApi
  isBusy: () => boolean
  getBusyIndicatorDelay: () => number
  setBusyIndicatorDelay: (value: number) => Ui5ButtonPublicApi
  getBusyIndicatorSize: () => NonNullable<Ui5ButtonProps['busyIndicatorSize']>
  setBusyIndicatorSize: (value: NonNullable<Ui5ButtonProps['busyIndicatorSize']>) => Ui5ButtonPublicApi
  getFieldGroupIds: () => string[]
  setFieldGroupIds: (value: string[]) => Ui5ButtonPublicApi
  getTooltip: () => Ui5ButtonTooltip
  setTooltip: (value: Ui5ButtonTooltip) => Ui5ButtonPublicApi
  getTooltip_AsString: () => string | undefined
  getTooltip_Text: () => string | null | undefined
  destroyTooltip: () => Ui5ButtonPublicApi
  checkFieldGroupIds: (ids?: string | string[]) => boolean
  getControlsByFieldGroupId: (ids?: string | string[]) => Ui5ButtonFieldGroupControlHandle[]
  getControlsByFieldGroup: Ui5ButtonPublicApi['getControlsByFieldGroupId']
  triggerValidateFieldGroup: (ids: string[]) => void
  getAriaLabelledBy: () => string[]
  addAriaLabelledBy: (value: Ui5ButtonAssociationValue) => Ui5ButtonPublicApi
  removeAriaLabelledBy: (value: Ui5ButtonAssociationValue | number) => string | null
  removeAllAriaLabelledBy: () => string[]
  getAriaDescribedBy: () => string[]
  addAriaDescribedBy: (value: Ui5ButtonAssociationValue) => Ui5ButtonPublicApi
  removeAriaDescribedBy: (value: Ui5ButtonAssociationValue | number) => string | null
  removeAllAriaDescribedBy: () => string[]
  firePress: () => Ui5ButtonPublicApi
  fireTap: () => Ui5ButtonPublicApi
  attachPress: ((handler: Ui5ButtonEventHandler, listener?: unknown) => Ui5ButtonPublicApi) & ((data: unknown, handler: Ui5ButtonEventHandler, listener?: unknown) => Ui5ButtonPublicApi)
  detachPress: (handler: Ui5ButtonEventHandler, listener?: unknown) => Ui5ButtonPublicApi
  attachTap: Ui5ButtonPublicApi['attachPress']
  detachTap: Ui5ButtonPublicApi['detachPress']
  attachValidateFieldGroup: ((handler: Ui5ButtonValidateFieldGroupHandler, listener?: unknown) => Ui5ButtonPublicApi) & ((data: unknown, handler: Ui5ButtonValidateFieldGroupHandler, listener?: unknown) => Ui5ButtonPublicApi)
  detachValidateFieldGroup: (handler: Ui5ButtonValidateFieldGroupHandler, listener?: unknown) => Ui5ButtonPublicApi
  fireValidateFieldGroup: (parameters: { fieldGroupIds: string[] }) => Ui5ButtonPublicApi
}
