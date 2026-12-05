import type { Ui5LightBoxProps } from './ui5LightBox'

export type Ui5AvatarShape = 'Circle' | 'Square'
export type Ui5AvatarSize = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'Custom'
export type Ui5AvatarColor = `Accent${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10}` | 'Random' | 'Transparent' | 'TileIcon' | 'Placeholder'
export type Ui5AvatarImageFitType = 'Cover' | 'Contain'
export type Ui5AvatarHasPopup = 'None' | 'Dialog' | 'Grid' | 'Listbox' | 'Menu' | 'Tree'
export type Ui5AvatarBadgeColor = `Accent${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10}` | `Indication${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10}`
export type Ui5AvatarBadgeValueState = 'None' | 'Error' | 'Warning' | 'Success' | 'Information'

export interface Ui5AvatarProps {
  id?: string
  src?: string | null
  initials?: string | null
  displayShape?: Ui5AvatarShape
  displaySize?: Ui5AvatarSize
  customDisplaySize?: string
  customFontSize?: string
  imageFitType?: Ui5AvatarImageFitType
  fallbackIcon?: string | null
  backgroundColor?: Ui5AvatarColor
  showBorder?: boolean
  badgeIcon?: string
  badgeTooltip?: string | null
  /** Only rendered as a class once set, like SAP's setBadgeValueState. */
  badgeValueState?: Ui5AvatarBadgeValueState
  /** Only rendered as a class once set, like SAP's setBadgeIconColor. */
  badgeIconColor?: Ui5AvatarBadgeColor
  /** sap.m.LightBox opened on press when the avatar shows an image (aggregation detailBox). */
  detailBox?: Ui5LightBoxProps | null
  decorative?: boolean
  ariaHasPopup?: Ui5AvatarHasPopup
  enabled?: boolean
  active?: boolean
  tooltip?: string | null
  ariaLabel?: string | null
  ariaLabelledBy?: string[]
  ariaDescribedBy?: string[]
}

export interface Ui5AvatarPressEvent { originalEvent?: MouseEvent | KeyboardEvent }
export interface Ui5AvatarPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  focus: () => void
  getSrc: () => string | null
  setSrc: (value: string | null) => Ui5AvatarPublicApi
  getInitials: () => string | null
  setInitials: (value: string | null) => Ui5AvatarPublicApi
  getDisplayShape: () => Ui5AvatarShape
  setDisplayShape: (value: Ui5AvatarShape) => Ui5AvatarPublicApi
  getDisplaySize: () => Ui5AvatarSize
  setDisplaySize: (value: Ui5AvatarSize) => Ui5AvatarPublicApi
  getEnabled: () => boolean
  setEnabled: (value: boolean) => Ui5AvatarPublicApi
  firePress: (event?: MouseEvent | KeyboardEvent) => Ui5AvatarPublicApi
  getAccessibilityInfo: () => { role?: string, type?: string, description?: string, focusable?: boolean, enabled?: boolean }
  getFormDoNotAdjustWidth: () => true
}
