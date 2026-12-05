import type { Ui5NavContainerEvent, Ui5NavPage } from './ui5NavContainer'

export const flexibleColumns = ['begin', 'mid', 'end'] as const
export type Ui5FlexibleColumn = typeof flexibleColumns[number]
export type Ui5FlexibleColumnLayoutType = keyof typeof desktopWidths
export type Ui5FlexibleColumnWidths = readonly [begin: number, mid: number, end: number]
export type Ui5FlexibleColumnCapacity = 1 | 2 | 3
export type Ui5FlexibleColumnLayoutDataForDesktop = Partial<Record<Uncapitalize<Exclude<Ui5FlexibleColumnLayoutType, 'OneColumn' | 'MidColumnFullScreen' | 'EndColumnFullScreen'>>, string>>
export type Ui5FlexibleColumnLayoutDataForTablet = Ui5FlexibleColumnLayoutDataForDesktop

export interface Ui5FlexibleColumnLayoutData {
  desktopLayoutData?: Ui5FlexibleColumnLayoutDataForDesktop
  tabletLayoutData?: Ui5FlexibleColumnLayoutDataForTablet
}

export interface Ui5FlexibleColumnLayoutAccessibleLandmarkInfo {
  firstColumnLabel?: string
  middleColumnLabel?: string
  lastColumnLabel?: string
  firstColumnBackArrowLabel?: string
  middleColumnForwardArrowLabel?: string
  middleColumnBackArrowLabel?: string
  lastColumnForwardArrowLabel?: string
}

export interface Ui5FlexibleColumnLayoutProps {
  id?: string
  autoFocus?: boolean
  restoreFocusOnBackNavigation?: boolean
  backgroundDesign?: 'Transparent' | 'Solid' | 'Translucent'
  defaultTransitionNameBeginColumn?: string
  defaultTransitionNameMidColumn?: string
  defaultTransitionNameEndColumn?: string
  initialBeginColumnPage?: string
  initialMidColumnPage?: string
  initialEndColumnPage?: string
  beginColumnPages?: Ui5NavPage[]
  midColumnPages?: Ui5NavPage[]
  endColumnPages?: Ui5NavPage[]
  landmarkInfo?: Ui5FlexibleColumnLayoutAccessibleLandmarkInfo
  layoutData?: Ui5FlexibleColumnLayoutData
  phoneBreakpoint?: number
  tabletBreakpoint?: number
  phoneColumn?: Ui5FlexibleColumn
  visible?: boolean
}

export interface Ui5FlexibleColumnStateChange {
  layout: Ui5FlexibleColumnLayoutType
  maxColumnsCount: Ui5FlexibleColumnCapacity
  isNavigationArrow: boolean
  isResize: boolean
}

export interface Ui5FlexibleColumnDistributionChange {
  layout: Ui5FlexibleColumnLayoutType
  media: 'desktop' | 'tablet'
  columnsSizes: string
}

export interface Ui5FlexibleColumnNavigationEvent extends Ui5NavContainerEvent {
  column: Ui5FlexibleColumn
}

export interface Ui5FlexibleColumnLayoutSlotContext {
  columns: readonly Ui5FlexibleColumn[]
  visible: readonly Ui5FlexibleColumn[]
  widths: Ui5FlexibleColumnWidths
  layout: Ui5FlexibleColumnLayoutType
  maxColumnsCount: Ui5FlexibleColumnCapacity
}

const desktopWidths = {
  OneColumn: [100, 0, 0],
  TwoColumnsBeginExpanded: [67, 33, 0],
  TwoColumnsMidExpanded: [33, 67, 0],
  ThreeColumnsMidExpanded: [25, 50, 25],
  ThreeColumnsEndExpanded: [25, 25, 50],
  ThreeColumnsMidExpandedEndHidden: [33, 67, 0],
  ThreeColumnsBeginExpandedEndHidden: [67, 33, 0],
  MidColumnFullScreen: [0, 100, 0],
  EndColumnFullScreen: [0, 0, 100],
} as const satisfies Record<string, Ui5FlexibleColumnWidths>

const tabletWidths: Partial<Record<Ui5FlexibleColumnLayoutType, Ui5FlexibleColumnWidths>> = {
  ThreeColumnsMidExpanded: [0, 67, 33],
  ThreeColumnsEndExpanded: [0, 33, 67],
}

export function getFlexibleColumnCapacity(width: number, phoneBreakpoint = 960, tabletBreakpoint = 1280): Ui5FlexibleColumnCapacity {
  return width >= tabletBreakpoint ? 3 : width >= phoneBreakpoint ? 2 : 1
}

export function getFlexibleColumnWidths(
  layout: Ui5FlexibleColumnLayoutType,
  capacity: Ui5FlexibleColumnCapacity,
  data?: Ui5FlexibleColumnLayoutData,
  phoneColumn?: Ui5FlexibleColumn,
  contentWidth = Number.POSITIVE_INFINITY,
): Ui5FlexibleColumnWidths {
  const desktop: Ui5FlexibleColumnWidths = desktopWidths[layout]
  if (capacity === 1) {
    if (desktop.includes(100))
      return desktop
    if (phoneColumn && (desktop[flexibleColumns.indexOf(phoneColumn)]! > 0 || layout.startsWith('Three')))
      return [phoneColumn === 'begin' ? 100 : 0, phoneColumn === 'mid' ? 100 : 0, phoneColumn === 'end' ? 100 : 0]
    return layout.startsWith('Three') ? desktopWidths.EndColumnFullScreen : desktopWidths.MidColumnFullScreen
  }

  const defaults = (capacity === 2 ? tabletWidths[layout] : undefined) ?? desktop
  const mediaData = capacity === 3 ? data?.desktopLayoutData : data?.tabletLayoutData
  const key = (layout.charAt(0).toLowerCase() + layout.slice(1)) as keyof Ui5FlexibleColumnLayoutDataForDesktop
  const custom = mediaData?.[key]?.split('/').map(Number)
  if (!custom || custom.length !== 3 || custom.some((value, index) => !Number.isFinite(value) || (defaults[index] === 0 ? value !== 0 : value <= 0 || value * contentWidth / 100 < 312)))
    return defaults
  const [begin, mid, end] = custom as [number, number, number]
  const sum = begin + mid + end
  if (Math.round(sum) !== 100)
    return defaults
  const expandingBegin = defaults[0] >= 50
  const expandingEnd = defaults[2] >= 50
  if (expandingBegin ? begin < mid : expandingEnd ? end <= mid : mid <= begin || mid < end)
    return defaults
  return custom.map(value => value * 100 / sum) as [number, number, number]
}

type LayoutActions = Partial<Record<'begin' | 'end', Ui5FlexibleColumnLayoutType>>

const layoutActions: Partial<Record<Ui5FlexibleColumnLayoutType, LayoutActions>> = {
  TwoColumnsBeginExpanded: { begin: 'TwoColumnsMidExpanded' },
  TwoColumnsMidExpanded: { begin: 'TwoColumnsBeginExpanded' },
  ThreeColumnsMidExpanded: { begin: 'ThreeColumnsMidExpandedEndHidden', end: 'ThreeColumnsEndExpanded' },
  ThreeColumnsEndExpanded: { end: 'ThreeColumnsMidExpanded' },
  ThreeColumnsMidExpandedEndHidden: { begin: 'ThreeColumnsBeginExpandedEndHidden', end: 'ThreeColumnsMidExpanded' },
  ThreeColumnsBeginExpandedEndHidden: { begin: 'ThreeColumnsMidExpandedEndHidden' },
}

export function getFlexibleColumnActions(layout: Ui5FlexibleColumnLayoutType) {
  return layoutActions[layout] ?? {}
}
