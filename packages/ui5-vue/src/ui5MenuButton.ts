import type { Ui5ButtonAssociationValue, Ui5ButtonTooltip, Ui5ButtonType } from './ui5Button'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import type { Ui5MenuPublicApi } from './ui5Menu'
import type { Ui5MenuItemSettings } from './ui5MenuItem'

export type Ui5MenuButtonMode = 'Regular' | 'Split'
export type Ui5MenuButtonTextDirection = 'Inherit' | 'LTR' | 'RTL'
export type Ui5MenuButtonMenuPosition = 'BeginBottom' | 'BeginTop' | 'EndBottom' | 'EndTop' | 'LeftTop' | 'LeftCenter' | 'LeftBottom' | 'RightTop' | 'RightCenter' | 'RightBottom' | 'CenterTop' | 'CenterBottom' | 'CenterCenter'
export type Ui5MenuButtonMenu = Ui5MenuPublicApi | { title?: string | null, items?: Ui5MenuItemSettings[] }

export interface Ui5MenuButtonProps {
  id?: string
  text?: string | null
  type?: Ui5ButtonType
  width?: string | null
  enabled?: boolean
  icon?: string | null
  activeIcon?: string | null
  iconDensityAware?: boolean
  textDirection?: Ui5MenuButtonTextDirection
  buttonMode?: Ui5MenuButtonMode
  menuPosition?: Ui5MenuButtonMenuPosition
  useDefaultActionOnly?: boolean
  tooltip?: Ui5ButtonTooltip
  visible?: boolean
  menu?: Ui5MenuButtonMenu | null
  ariaLabelledBy?: Ui5ButtonAssociationValue[]
  ariaDescribedBy?: Ui5ButtonAssociationValue[]
}

export interface Ui5MenuButtonEvent {
  readonly type: 'beforeMenuOpen' | 'defaultAction'
  readonly target: Ui5MenuButtonPublicApi
  readonly parameters: Readonly<Record<string, never>>
  getId: () => 'beforeMenuOpen' | 'defaultAction'
  getSource: () => Ui5MenuButtonPublicApi
  getParameter: (_name: string) => undefined
  getParameters: () => Readonly<Record<string, never>>
}

export interface Ui5MenuButtonPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getFocusDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  toString: () => string
  getAccessibilityInfo: () => { role: 'button', type: string, description: string, focusable: boolean, enabled: boolean }
  focus: () => void
  getProperty: <Name extends keyof Ui5MenuButtonProps>(name: Name) => Ui5MenuButtonProps[Name]
  setProperty: <Name extends keyof Ui5MenuButtonProps>(name: Name, value: Ui5MenuButtonProps[Name]) => Ui5MenuButtonPublicApi
  getText: () => string
  setText: (value: string | null) => Ui5MenuButtonPublicApi
  getType: () => Ui5ButtonType
  setType: (value: Ui5ButtonType) => Ui5MenuButtonPublicApi
  getWidth: () => string
  setWidth: (value: string | null) => Ui5MenuButtonPublicApi
  getEnabled: () => boolean
  setEnabled: (value: boolean) => Ui5MenuButtonPublicApi
  getVisible: () => boolean
  setVisible: (value: boolean) => Ui5MenuButtonPublicApi
  getIcon: () => string
  setIcon: (value: string | null) => Ui5MenuButtonPublicApi
  getActiveIcon: () => string | null
  setActiveIcon: (value: string | null) => Ui5MenuButtonPublicApi
  getIconDensityAware: () => boolean
  setIconDensityAware: (value: boolean) => Ui5MenuButtonPublicApi
  getTextDirection: () => Ui5MenuButtonTextDirection
  setTextDirection: (value: Ui5MenuButtonTextDirection) => Ui5MenuButtonPublicApi
  getButtonMode: () => Ui5MenuButtonMode
  setButtonMode: (value: Ui5MenuButtonMode) => Ui5MenuButtonPublicApi
  getMenuPosition: () => Ui5MenuButtonMenuPosition
  setMenuPosition: (value: Ui5MenuButtonMenuPosition) => Ui5MenuButtonPublicApi
  getUseDefaultActionOnly: () => boolean
  setUseDefaultActionOnly: (value: boolean) => Ui5MenuButtonPublicApi
  getTooltip: () => Ui5ButtonTooltip
  setTooltip: (value: Ui5ButtonTooltip) => Ui5MenuButtonPublicApi
  getAriaLabelledBy: () => Ui5ButtonAssociationValue[]
  addAriaLabelledBy: (value: Ui5ButtonAssociationValue) => Ui5MenuButtonPublicApi
  removeAriaLabelledBy: (value: Ui5ButtonAssociationValue) => Ui5ButtonAssociationValue | null
  removeAllAriaLabelledBy: () => Ui5ButtonAssociationValue[]
  getAriaDescribedBy: () => Ui5ButtonAssociationValue[]
  addAriaDescribedBy: (value: Ui5ButtonAssociationValue) => Ui5MenuButtonPublicApi
  removeAriaDescribedBy: (value: Ui5ButtonAssociationValue) => Ui5ButtonAssociationValue | null
  removeAllAriaDescribedBy: () => Ui5ButtonAssociationValue[]
  getMenu: () => Ui5MenuButtonMenu | null
  setMenu: (value: Ui5MenuButtonMenu | null) => Ui5MenuButtonPublicApi
  destroyMenu: () => Ui5MenuButtonPublicApi
  openMenuByKeyboard: () => Ui5MenuButtonPublicApi
  getIdForLabel: () => string
  getToolbarInteractive: () => { domRef?: HTMLElement | null, canOverflow: false }
  getFormDoNotAdjustWidth: () => boolean
}
