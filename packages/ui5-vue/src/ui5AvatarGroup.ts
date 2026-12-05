import type { Ui5AvatarSize } from './ui5Avatar'

export type Ui5AvatarGroupType = 'Group' | 'Individual'

export interface Ui5AvatarGroupItemProps {
  id?: string
  src?: string | null
  initials?: string | null
  fallbackIcon?: string | null
  tooltip?: string | null
}

export interface Ui5AvatarGroupProps {
  id?: string
  groupType?: Ui5AvatarGroupType
  avatarDisplaySize?: Ui5AvatarSize
  avatarCustomDisplaySize?: string
  avatarCustomFontSize?: string
  /** Hidden `_interactive` property of sap.f.AvatarGroup. */
  interactive?: boolean
  tooltip?: string | null
}

export interface Ui5AvatarGroupPressEvent {
  groupType: Ui5AvatarGroupType
  overflowButtonPressed: boolean
  avatarsDisplayed: number
  /** The pressed item index (Individual group), or -1. */
  itemIndex: number
}

export interface Ui5AvatarGroupPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getAvatarsDisplayed: () => number
}

/** AvatarGroup AVATAR_WIDTH / AVATAR_MARGIN_GROUP / AVATAR_MARGIN_INDIVIDUAL in rem. */
export const ui5AvatarGroupWidth: Record<string, number> = { XS: 2, S: 3, M: 4, L: 5, XL: 7 }
export const ui5AvatarGroupMarginGroup: Record<string, number> = { XS: 0.5, S: 1.25, M: 1.625, L: 2, XL: 2.75 }
export const ui5AvatarGroupMarginIndividual: Record<string, number> = { XS: 0.0625, S: 0.125, M: 0.125, L: 0.125, XL: 0.25, Custom: 0.125 }

/** AvatarGroup#_floorWithTolerance */
export function ui5FloorWithTolerance(value: number) {
  const rounded = Math.round(value)
  return Math.abs(value - rounded) < 0.01 ? rounded : Math.floor(value)
}

/** AvatarGroup#_getAvatarsToShow */
export function ui5AvatarGroupAvatarsToShow(width: number, avatarWidth: number, netWidth: number, remPx: number, actualPx?: number | null) {
  const avatarPx = actualPx || avatarWidth * remPx
  const netPx = actualPx ? (netWidth / avatarWidth) * actualPx : netWidth * remPx
  return ui5FloorWithTolerance((width - avatarPx) / netPx) + 1
}

/** AvatarGroup#_adjustAvatarsToShow */
export function ui5AvatarGroupAdjust(shown: number, total: number) {
  return total - shown > 99 ? shown - 2 : shown - 1
}
