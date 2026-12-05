import type { InjectionKey, Ref } from 'vue'
import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'
import { reactive } from 'vue'

/** sap.ui.layout.BlockBackgroundType / BlockRowColorSets / BlockLayoutCellColorSet / BlockLayoutCellColorShade. */
export type Ui5BlockBackgroundType = 'Default' | 'Light' | 'Mixed' | 'Accent' | 'Dashboard'
export type Ui5BlockRowColorSet = 'ColorSet1' | 'ColorSet2' | 'ColorSet3' | 'ColorSet4'
export type Ui5BlockLayoutCellColorSet = `ColorSet${1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11}`
export type Ui5BlockLayoutCellColorShade = 'ShadeA' | 'ShadeB' | 'ShadeC' | 'ShadeD' | 'ShadeE' | 'ShadeF'
/** BlockLayout.CONSTANTS.SIZES: S < 600, M < 1024, L < 1440, XL. */
export type Ui5BlockLayoutSize = 'S' | 'M' | 'L' | 'XL'

export const BLOCK_ROW_COLOR_SETS: readonly Ui5BlockRowColorSet[] = ['ColorSet1', 'ColorSet2', 'ColorSet3', 'ColorSet4']

/** BlockLayout#_onParentResize: the first size whose limit is above the width (0 width: not measured yet). */
export function blockLayoutSize(width: number): Ui5BlockLayoutSize | null {
  if (width <= 0)
    return null
  return width < 600 ? 'S' : width < 1024 ? 'M' : width < 1440 ? 'L' : 'XL'
}

/** BlockLayoutRenderer#addContent: a row's color set (its own or the next of the four), inverted after an equal row. */
export function blockLayoutRowClasses(rowColorSets: ReadonlyArray<Ui5BlockRowColorSet | null | undefined>): string[] {
  const classes: string[] = []
  rowColorSets.forEach((colorSet, index) => {
    const base = `sapUiBlockLayoutBackground${colorSet || BLOCK_ROW_COLOR_SETS[index % BLOCK_ROW_COLOR_SETS.length]}`
    classes.push(index > 0 && classes[index - 1] === base ? `${base}Inverted` : base)
  })
  return classes
}

/** sap.ui.layout.BlockLayoutCellData settings: the cell's flex size per breakpoint (default 1). */
export interface Ui5BlockLayoutCellDataSettings {
  sSize?: number
  mSize?: number
  lSize?: number
  xlSize?: number
}

export interface Ui5BlockLayoutCellData extends Required<Ui5BlockLayoutCellDataSettings> {
  setSize: (size: number) => Ui5BlockLayoutCellData
}

/** Creates reactive sizing data for a BlockLayoutCell. */
export function createUi5BlockLayoutCellData(settings: Ui5BlockLayoutCellDataSettings = {}): Ui5BlockLayoutCellData {
  const data: Ui5BlockLayoutCellData = reactive({
    sSize: settings.sSize ?? 1,
    mSize: settings.mSize ?? 1,
    lSize: settings.lSize ?? 1,
    xlSize: settings.xlSize ?? 1,
    setSize(size: number): Ui5BlockLayoutCellData {
      data.mSize = size
      data.lSize = size
      data.xlSize = size
      return data
    },
  })
  return data
}
export interface Ui5BlockLayoutCellArrangementInput {
  /** BlockLayoutCell#width: sets mSize / lSize / xlSize (BlockLayoutCellData#setSize) when not 0. */
  width?: number
  layoutData?: Ui5BlockLayoutCellDataSettings | null
}
/** BlockLayoutCellData sizes of a cell, with the cell width applied like BlockLayoutCell#setWidth / setLayoutData. */
export function blockLayoutCellSizes(cell: Ui5BlockLayoutCellArrangementInput) {
  const data = cell.layoutData ?? {}
  const width = cell.width ?? 0
  return {
    S: data.sSize ?? 1,
    M: width !== 0 ? width : data.mSize ?? 1,
    L: width !== 0 ? width : data.lSize ?? 1,
    XL: width !== 0 ? width : data.xlSize ?? 1,
  }
}
/** BlockLayoutRow#_calcArrangementForSize: the flex sizes of the cells, grouped into the sub-rows of one breakpoint. */
export function blockLayoutRowArrangement(cells: readonly Ui5BlockLayoutCellArrangementInput[], size: Ui5BlockLayoutSize): number[][] {
  const sizes = cells.map(cell => blockLayoutCellSizes(cell)[size])
  if (size === 'M' && cells.length >= 3 && cells.length < 5) {
    // _generateArrangementForMCase
    if (cells.length === 3)
      return sizes.every(value => value === sizes[0]) ? [[1, 1, 1]] : [[1, 1], [1]]
    return [[1, 1], [1, 1]]
  }
  // _generateArrangement: BlockLayoutCellData#breakRowOnSSize is true, the other sizes never break.
  const arrangement: number[][] = [[]]
  sizes.forEach((value, index) => {
    arrangement.at(-1)!.push(value)
    if (size === 'S' && index + 1 < sizes.length)
      arrangement.push([])
  })
  return arrangement
}

/** BlockLayoutCellRenderer#getCellColor: both the color set and the shade are needed. */
export function blockLayoutCellColorClass(colorSet?: string | null, shade?: string | null) {
  if (!colorSet || !shade)
    return ''
  return `sapUiBlockLayoutCellColor${colorSet.replace('ColorSet', '')}${shade.replace('Shade', '')}`
}

/** What a BlockLayoutRow passes down to one of its cells (BlockLayoutRowRenderer#renderContent). */
export interface Ui5BlockLayoutCellRowContext {
  flexWidth?: number
  scrollable: boolean
  classes: string[]
}

export interface Ui5BlockLayoutContext {
  background: Readonly<Ref<Ui5BlockBackgroundType>>
  size: Readonly<Ref<Ui5BlockLayoutSize | null>>
}
export const ui5BlockLayoutKey: InjectionKey<Ui5BlockLayoutContext> = Symbol('ui5BlockLayout')

export interface Ui5BlockLayoutProps {
  id?: string
  background?: Ui5BlockBackgroundType
  keepFontSize?: boolean
}
export interface Ui5BlockLayoutRowProps {
  id?: string
  scrollable?: boolean
  rowColorSet?: Ui5BlockRowColorSet
  /** BlockLayoutRow#accentCells: ids of the accented cells (Accent and Mixed backgrounds). */
  accentCells?: string[]
}
export interface Ui5BlockLayoutCellProps {
  id?: string
  title?: string
  titleAlignment?: 'Begin' | 'Center' | 'End' | 'Left' | 'Right'
  titleLevel?: 'Auto' | 'H1' | 'H2' | 'H3' | 'H4' | 'H5' | 'H6'
  width?: number
  backgroundColorSet?: Ui5BlockLayoutCellColorSet
  backgroundColorShade?: Ui5BlockLayoutCellColorShade
  layoutData?: Ui5BlockLayoutCellDataSettings
}

interface Ui5ControlCommon<Self> {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  readonly __self?: Self
}
export interface Ui5BlockLayoutPublicApi extends Ui5ControlCommon<Ui5BlockLayoutPublicApi> {
  getBackground: () => Ui5BlockBackgroundType
  setBackground: (value: Ui5BlockBackgroundType) => Ui5BlockLayoutPublicApi
  getKeepFontSize: () => boolean
  setKeepFontSize: (value: boolean) => Ui5BlockLayoutPublicApi
}
export interface Ui5BlockLayoutRowPublicApi extends Ui5ControlCommon<Ui5BlockLayoutRowPublicApi> {
  getScrollable: () => boolean
  setScrollable: (value: boolean) => Ui5BlockLayoutRowPublicApi
  getRowColorSet: () => Ui5BlockRowColorSet | undefined
  setRowColorSet: (value: Ui5BlockRowColorSet) => Ui5BlockLayoutRowPublicApi
  getAccentCells: () => string[]
  addAccentCell: (cell: string | { getId: () => string }) => Ui5BlockLayoutRowPublicApi
  removeAccentCell: (cell: string | { getId: () => string }) => string | null
  removeAllAccentCells: () => string[]
}
export interface Ui5BlockLayoutCellPublicApi extends Ui5ControlCommon<Ui5BlockLayoutCellPublicApi> {
  getTitle: () => string
  setTitle: (value: string) => Ui5BlockLayoutCellPublicApi
  getTitleAlignment: () => NonNullable<Ui5BlockLayoutCellProps['titleAlignment']>
  setTitleAlignment: (value: NonNullable<Ui5BlockLayoutCellProps['titleAlignment']>) => Ui5BlockLayoutCellPublicApi
  getTitleLevel: () => NonNullable<Ui5BlockLayoutCellProps['titleLevel']>
  setTitleLevel: (value: NonNullable<Ui5BlockLayoutCellProps['titleLevel']>) => Ui5BlockLayoutCellPublicApi
  getWidth: () => number
  setWidth: (value: number) => Ui5BlockLayoutCellPublicApi
  getBackgroundColorSet: () => Ui5BlockLayoutCellColorSet | undefined
  setBackgroundColorSet: (value: Ui5BlockLayoutCellColorSet) => Ui5BlockLayoutCellPublicApi
  getBackgroundColorShade: () => Ui5BlockLayoutCellColorShade | undefined
  setBackgroundColorShade: (value: Ui5BlockLayoutCellColorShade) => Ui5BlockLayoutCellPublicApi
}
