export type Ui5GridContainerLayoutName = 'layoutXS' | 'layoutS' | 'layoutM' | 'layoutL' | 'layoutXL'

/** sap.f.GridContainerSettings */
export interface Ui5GridContainerSettings {
  columns?: number
  columnSize?: string
  minColumnSize?: string
  maxColumnSize?: string
  rowSize?: string
  gap?: string
}

/** sap.f.GridContainerItemLayoutData */
export interface Ui5GridContainerItemLayoutData {
  columns?: number
  minRows?: number
  rows?: number
}

export interface Ui5GridContainerProps {
  id?: string
  /** Enables reordering (sap.f.dnd.GridDropInfo): drag an item or press Ctrl/Cmd+arrow; the parent reorders on `drop`. */
  dragAndDrop?: boolean
  /** GridDropInfo#dropIndicatorSize: the rows / columns of the drop indicator for the dragged item (default: the item's spans). */
  dropIndicatorSize?: ((draggedIndex: number) => Ui5GridDropIndicatorSize | null | undefined) | null
  /** DropInfo#dropPosition: Between (the moving grid indicator), On or OnOrBetween. */
  dropPosition?: Ui5GridDropPosition
  /** DropInfo#dropLayout: Horizontal (the grid indicator with Between) or Vertical. */
  dropLayout?: Ui5GridDropLayout
  width?: string
  minHeight?: string
  containerQuery?: boolean
  snapToRow?: boolean
  allowDenseFill?: boolean
  inlineBlockLayout?: boolean
  tooltip?: string | null
  layout?: Ui5GridContainerSettings | null
  layoutXS?: Ui5GridContainerSettings | null
  layoutS?: Ui5GridContainerSettings | null
  layoutM?: Ui5GridContainerSettings | null
  layoutL?: Ui5GridContainerSettings | null
  layoutXL?: Ui5GridContainerSettings | null
  ariaLabelledBy?: string[]
  ariaDescribedBy?: string[]
}

export interface Ui5GridContainerLayoutChangeEvent { layout: Ui5GridContainerLayoutName }
export interface Ui5GridContainerColumnsChangeEvent { columns: number }

export interface Ui5GridContainerPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getActiveLayout: () => Ui5GridContainerLayoutName | null
  focusItem: (index: number) => void
}

/** GridContainerRangeSet [375, 600, 1024, 1440] px: XS, S, M, L, XL. */
export function ui5GridContainerLayoutFor(width: number): Ui5GridContainerLayoutName {
  if (width < 375)
    return 'layoutXS'
  if (width < 600)
    return 'layoutS'
  if (width < 1024)
    return 'layoutM'
  return width < 1440 ? 'layoutL' : 'layoutXL'
}

/** GridContainerSettings defaults. */
export function ui5GridContainerSettings(settings?: Ui5GridContainerSettings | null): Required<Pick<Ui5GridContainerSettings, 'columnSize' | 'rowSize' | 'gap'>> & Ui5GridContainerSettings {
  return { columnSize: '80px', rowSize: '80px', gap: '16px', ...settings }
}

/** GridContainer#getActiveLayoutSettings: XS falls back to S, then layout, then the defaults. */
export function ui5ActiveGridSettings(props: Pick<Ui5GridContainerProps, Ui5GridContainerLayoutName | 'layout'>, active: Ui5GridContainerLayoutName | null) {
  const own = active ? props[active] : null
  return ui5GridContainerSettings(own ?? (active === 'layoutXS' ? props.layoutS : null) ?? props.layout ?? null)
}

/** GridContainer#_getActiveGridStyles */
export function ui5GridContainerStyles(settings: Ui5GridContainerSettings, inlineBlockLayout: boolean): Record<string, string> {
  const s = ui5GridContainerSettings(settings)
  const columns = s.columns || 'auto-fill'
  return {
    'gap': s.gap,
    'grid-template-columns': s.minColumnSize && s.maxColumnSize ? `repeat(${columns}, minmax(${s.minColumnSize}, ${s.maxColumnSize}))` : `repeat(${columns}, ${s.columnSize})`,
    'grid-auto-rows': inlineBlockLayout ? 'min-content' : s.rowSize,
  }
}

function cssSizeToPx(size: string, rem: number) {
  const match = /^(\d+(?:\.\d+)?)(px|rem)$/.exec(size)
  if (!match)
    return Number.NaN
  return Math.ceil(match[2] === 'px' ? Number(match[1]) : Number(match[1]) * rem)
}

/** GridContainerSettings#getComputedColumnsCount */
export function ui5ComputedColumnsCount(settings: Ui5GridContainerSettings, innerWidth: number, rem = 16) {
  if (settings.columns)
    return settings.columns
  const s = ui5GridContainerSettings(settings)
  const gap = cssSizeToPx(s.gap, rem)
  return Math.floor((innerWidth + gap) / (cssSizeToPx(s.columnSize, rem) + gap))
}

/** GridContainerSettings#calculateRowsForItem */
export function ui5RowsForItem(settings: Ui5GridContainerSettings, itemHeight: number, rem = 16) {
  const s = ui5GridContainerSettings(settings)
  const gap = cssSizeToPx(s.gap, rem)
  return Math.ceil((itemHeight + gap) / (cssSizeToPx(s.rowSize, rem) + gap))
}

/** GridContainerItemLayoutData#getActualRows / #hasAutoHeight */
export function ui5ActualRows(layoutData?: Ui5GridContainerItemLayoutData | null) {
  return Math.max(layoutData?.rows || 1, layoutData?.minRows || 1)
}
export function ui5HasAutoHeight(layoutData?: Ui5GridContainerItemLayoutData | null) {
  return !layoutData?.rows
}

/** GridDropInfo#drop: move the item at `draggedIndex` before / after the item at `droppedIndex`. */
export type Ui5GridDropPosition = 'Between' | 'On' | 'OnOrBetween'
export type Ui5GridDropLayout = 'Horizontal' | 'Vertical'
export interface Ui5GridDropIndicatorSize { rows: number, columns: number }
/**
 * GridDropInfo#drop: `droppedIndex` is the target item (-1 without one, e.g. an empty container), `dropPosition` Before /
 * After (On for the On drop positions). `sourceContainerId` is set when the item was dragged from another GridContainer.
 */
export interface Ui5GridContainerDropEvent { draggedIndex: number, droppedIndex: number, dropPosition: 'Before' | 'After' | 'On', sourceContainerId?: string }

/** The drag session shared by the GridContainers of the page (sap.ui.core dnd DragSession + GridDragOver context). */
export interface Ui5GridDragSession {
  containerId: string
  index: number
  rect: { width: number, height: number }
  columnsSpan: string
  rowsSpan: string
}
let gridDragSession: Ui5GridDragSession | null = null
export function ui5GetGridDragSession(): Ui5GridDragSession | null {
  return gridDragSession
}
export function ui5SetGridDragSession(session: Ui5GridDragSession | null): void {
  gridDragSession = session
}

/**
 * GridDragOver#_calculateDropBeforeOrAfter: a much wider target (more than 1.5 times the dragged item) is split at its
 * middle; otherwise the item goes before a target that precedes the current indicator position and after one that follows.
 */
export function ui5GridDropBeforeOrAfter(options: { isDraggedItem: boolean, dragWidth: number, targetLeft: number, targetWidth: number, cursorX: number, dragFromIndex: number | null, targetIndex: number }): 'Before' | 'After' {
  if (options.isDraggedItem)
    return 'Before'
  if (options.dragWidth * 1.5 < options.targetWidth)
    return options.cursorX - options.targetLeft < options.targetWidth * 0.5 ? 'Before' : 'After'
  if (options.dragFromIndex === null)
    return 'Before'
  return options.dragFromIndex > options.targetIndex ? 'Before' : 'After'
}

/** sap.ui.core DragAndDrop drop position for On / OnOrBetween and the Vertical layout: halves, or quarters around On. */
export function ui5CoreDropPosition(dropPosition: Ui5GridDropPosition, layout: Ui5GridDropLayout, rect: { left: number, top: number, width: number, height: number }, x: number, y: number): 'Before' | 'After' | 'On' {
  if (dropPosition === 'On')
    return 'On'
  const ratio = layout === 'Vertical' ? (y - rect.top) / (rect.height || 1) : (x - rect.left) / (rect.width || 1)
  if (dropPosition === 'OnOrBetween')
    return ratio < 0.25 ? 'Before' : ratio > 0.75 ? 'After' : 'On'
  return ratio < 0.5 ? 'Before' : 'After'
}
