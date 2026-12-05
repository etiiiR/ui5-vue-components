/** sap.m.StandardTile type (StandardTileType) and the TileContainer layout (TileContainer#_calculatePositions). */
export type Ui5StandardTileType = 'None' | 'Create' | 'Monitor' | 'Flag'

/** The slot of a tile in a TileContainer page: 210px wide, 242px high (tile 194x226 plus margins). */
export const UI5_TILE_SLOT_WIDTH = 210
export const UI5_TILE_SLOT_HEIGHT = 242
/** The width reserved at both sides for the scroller buttons. */
export const UI5_TILE_SCROLLER_WIDTH = 100
/** The pager row below the tile area (container height minus the scroller height). */
export const UI5_TILE_PAGER_HEIGHT = 30

export interface Ui5TileContainerLayout {
  columns: number
  rows: number
  perPage: number
  pageCount: number
  /** Offsets of the tile grid inside a page. */
  left: number
  top: number
}

/** Tiles per page from the container size: a grid of whole slots, centered in the scroll area. */
export function ui5TileContainerLayout(width: number, height: number, tileCount: number): Ui5TileContainerLayout {
  const scrollHeight = height - UI5_TILE_PAGER_HEIGHT
  const columns = Math.max(1, Math.floor((width - 2 * UI5_TILE_SCROLLER_WIDTH) / UI5_TILE_SLOT_WIDTH))
  const rows = Math.max(1, Math.floor(scrollHeight / UI5_TILE_SLOT_HEIGHT))
  const perPage = columns * rows
  return {
    columns,
    rows,
    perPage,
    pageCount: Math.max(1, Math.ceil(tileCount / perPage)),
    left: Math.max(0, (width - columns * UI5_TILE_SLOT_WIDTH) / 2),
    top: Math.max(0, (scrollHeight - rows * UI5_TILE_SLOT_HEIGHT) / 2),
  }
}

/** The transform of the tile at `index` (page by page, row by row inside the page). */
export function ui5TileContainerPosition(layout: Ui5TileContainerLayout, width: number, index: number): { x: number, y: number } {
  const page = Math.floor(index / layout.perPage)
  const inPage = index % layout.perPage
  return {
    x: page * width + layout.left + (inPage % layout.columns) * UI5_TILE_SLOT_WIDTH,
    y: layout.top + Math.floor(inPage / layout.columns) * UI5_TILE_SLOT_HEIGHT,
  }
}

/**
 * The tile index a navigation key moves to, following the SAPUI5 1.153 handlers: Left / Right cross pages, Up / Down
 * stay on the page of the current tile (undefined when there is no tile), Home / End go to the row start / end
 * (with Ctrl to the page start / end, then the first / last tile), Page Up / Down move by a page. Other keys: undefined.
 */
export function ui5TileContainerNavigate(layout: Ui5TileContainerLayout, tileCount: number, index: number, key: string, ctrl = false): number | undefined {
  const last = tileCount - 1
  if (last < 0)
    return undefined
  const clamp = (value: number) => Math.max(0, Math.min(last, value))
  const pageStart = Math.floor(index / layout.perPage) * layout.perPage
  const rowStart = pageStart + Math.floor((index - pageStart) / layout.columns) * layout.columns
  const samePage = (target: number) => target >= 0 && target <= last && Math.floor(target / layout.perPage) === Math.floor(index / layout.perPage) ? target : undefined
  switch (key) {
    case 'ArrowRight': return clamp(index + 1)
    case 'ArrowLeft': return clamp(index - 1)
    case 'ArrowDown': return samePage(index + layout.columns)
    case 'ArrowUp': return samePage(index - layout.columns)
    case 'PageDown': return clamp(index + layout.perPage)
    case 'PageUp': return clamp(index - layout.perPage)
    case 'Home': return ctrl ? (index === pageStart ? 0 : pageStart) : rowStart
    case 'End': {
      const pageEnd = Math.min(last, pageStart + layout.perPage - 1)
      return ctrl ? (index === pageEnd ? last : pageEnd) : Math.min(last, rowStart + layout.columns - 1)
    }
    default: return undefined
  }
}

/** The tile index under a dragged tile's top-left corner (relative to the container, on the page `page`). */
export function ui5TileContainerIndexAt(layout: Ui5TileContainerLayout, tileCount: number, page: number, x: number, y: number): number {
  const column = Math.max(0, Math.min(layout.columns - 1, Math.round((x - layout.left) / UI5_TILE_SLOT_WIDTH)))
  const row = Math.max(0, Math.min(layout.rows - 1, Math.round((y - layout.top) / UI5_TILE_SLOT_HEIGHT)))
  return Math.max(0, Math.min(tileCount - 1, page * layout.perPage + row * layout.columns + column))
}
