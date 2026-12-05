import type { InjectionKey, Ref } from 'vue'
import type { Ui5CSSGridItemLayoutData, Ui5CSSGridLayout } from './ui5CSSGrid'
import type { Ui5ListBaseProps } from './ui5ListBase'
import { createMetadata } from './ui5InputBaseMetadata'
import { ui5ListItemBaseMetadata } from './ui5ListItemBaseMetadata'

export type Ui5GridListMode = 'None' | 'SingleSelect' | 'SingleSelectLeft' | 'SingleSelectMaster' | 'MultiSelect'
export type Ui5GridListItemType = 'Inactive' | 'Active' | 'Navigation' | 'Detail' | 'DetailAndActive'
export type Ui5GridListHighlight = 'None' | 'Success' | 'Warning' | 'Error' | 'Information' | 'Indication01' | 'Indication02' | 'Indication03' | 'Indication04' | 'Indication05' | 'Indication06' | 'Indication07' | 'Indication08' | 'Indication09' | 'Indication10'

export interface Ui5GridListContext {
  mode: Ref<Ui5GridListMode>
  selectedIds: Ref<string[]>
  toggle: (id: string, selected: boolean) => void
}
export const ui5GridListContextKey: InjectionKey<Ui5GridListContext> = Symbol('ui5GridListContext')

/** The next selection after an item was (de)selected in `mode` (single modes keep one id). */
export function ui5GridListNextSelection(mode: Ui5GridListMode, current: readonly string[], id: string, selected: boolean): string[] {
  if (mode === 'None')
    return [...current]
  if (mode === 'MultiSelect')
    return selected ? (current.includes(id) ? [...current] : [...current, id]) : current.filter(entry => entry !== id)
  return selected ? [id] : current.filter(entry => entry !== id)
}

/** Public sap.f.GridListItem metadata (SAPUI5 1.153): a ListItemBase with the `content` default aggregation. */
export const ui5GridListItemMetadata = createMetadata(
  'sap.f.GridListItem',
  'sap.f',
  ui5ListItemBaseMetadata,
  {},
  { content: { name: 'content', type: 'sap.ui.core.Control', multiple: true, singularName: 'content', bindable: true } },
  {},
  {},
  {},
  ['getContentAnnouncement'],
  { stereotype: 'control', defaultAggregationName: 'content' },
)

/** sap.f.GridList properties: the sap.m.ListBase API plus the cssgrid `customLayout` (GridLayoutBase). */
export interface Ui5GridListProps extends Ui5ListBaseProps {
  /** GridList#customLayout: GridBasicLayout, GridBoxLayout, GridResponsiveLayout or ResponsiveColumnLayout (default: sapFGridListDefault). */
  customLayout?: Ui5CSSGridLayout | null
  /** @deprecated Use `selectedKeys` (the ListBase selection); kept for the earlier Ui5GridList API. */
  selectedIds?: string[]
}
export type Ui5GridListNavigationDirection = 'Up' | 'Down' | 'Left' | 'Right'
/** GridList#borderReached: the arrow / page navigation found no item in `direction` from (row, column). */
export interface Ui5GridListBorderReachedEvent { event: KeyboardEvent, direction: Ui5GridListNavigationDirection, row: number, column: number }
/** GridItem layoutData of a GridListItem (GridLayoutBase#setItemStyles). */
export type Ui5GridListItemLayoutData = Ui5CSSGridItemLayoutData

/**
 * GridNavigationMatrix#create: the items placed in a matrix of the grid's distinct row tops and column lefts; an item
 * spanning several cells fills each of them, free cells are null.
 */
export function ui5GridNavigationMatrix(items: readonly HTMLElement[]): (HTMLElement | null)[][] {
  const rects = items.map(item => ({ item, rect: item.getBoundingClientRect() }))
  const tops = [...new Set(rects.map(({ rect }) => Math.round(rect.top)))].sort((a, b) => a - b)
  const lefts = [...new Set(rects.map(({ rect }) => Math.round(rect.left)))].sort((a, b) => a - b)
  const matrix: (HTMLElement | null)[][] = tops.map(() => lefts.map(() => null))
  for (const { item, rect } of rects) {
    tops.forEach((top, row) => {
      if (top < Math.round(rect.top) || top >= Math.round(rect.top + Math.max(rect.height, 1)))
        return
      lefts.forEach((left, column) => {
        if (left >= Math.round(rect.left) && left < Math.round(rect.left + Math.max(rect.width, 1)))
          matrix[row]![column] = item
      })
    })
  }
  return matrix
}

/**
 * GridItemNavigation#_moveFocusDown/Up/Left/Right: the next item in the matrix (Up / Down keep the remembered column,
 * PageUp / PageDown skip at least `minSkipRows` rows); null at the border.
 */
export function ui5GridNavigationTarget(matrix: readonly (HTMLElement | null)[][], current: HTMLElement, start: { row: number, column: number }, remembered: { row: number, column: number }, direction: Ui5GridListNavigationDirection, minSkipRows = 1): { item: HTMLElement, row: number, column: number } | null {
  if (direction === 'Down' || direction === 'Up') {
    const step = direction === 'Down' ? 1 : -1
    let row = start.row
    const column = remembered.column
    let next = matrix[row]?.[column] ?? null
    let nextRow = row
    while ((step > 0 ? row < matrix.length - 1 : row > 0) && (next === current || Math.abs(row - start.row) < minSkipRows)) {
      row += step
      const cell = matrix[row]?.[column] ?? null
      if (cell) {
        next = cell
        nextRow = row
      }
    }
    if (!next || next === current)
      return null
    if (step < 0) {
      while (nextRow > 0 && matrix[nextRow - 1]?.[column] === next)
        nextRow--
    }
    return { item: next, row: nextRow, column }
  }
  const step = direction === 'Right' ? 1 : -1
  const row = remembered.row
  let column = start.column
  let next = matrix[row]?.[column] ?? null
  const width = matrix[row]?.length ?? 0
  while ((step > 0 ? column < width - 1 : column > 0) && next === current) {
    column += step
    const cell = matrix[row]?.[column] ?? null
    if (cell)
      next = cell
  }
  if (!next || next === current)
    return null
  if (step < 0) {
    while (column > 0 && matrix[row]?.[column - 1] === next)
      column--
  }
  return { item: next, row, column }
}
