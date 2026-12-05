export interface Ui5TableTitleProps {
  id?: string
  /** The number of rows; 0 hides the total. */
  totalCount?: number
  /** The number of selected rows. */
  selectedCount?: number
  /** "Selected: 2, Rows: 10" instead of "Selected: 2 of 10". */
  showExtendedView?: boolean
  visible?: boolean
  /** The text of the sap.m.Title in the title aggregation (or use the title slot). */
  title?: string | null
}

export type Ui5TableTitleCountKind = 'selectedRowCount' | 'totalCount' | 'selectedCount' | 'none'

/** TitleRenderer: which count text is shown for the total and selected counts. */
export function ui5TableTitleCountKind(totalCount: number, selectedCount: number): Ui5TableTitleCountKind {
  if (selectedCount > 0 && totalCount > 0)
    return 'selectedRowCount'
  if (totalCount > 0)
    return 'totalCount'
  return selectedCount > 0 ? 'selectedCount' : 'none'
}
