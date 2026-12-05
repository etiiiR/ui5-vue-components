import type { Ui5CalendarDayType } from './ui5Calendar'

export type Ui5StandardCalendarLegendItem = 'Today' | 'Selected' | 'WorkingDay' | 'NonWorkingDay'

export interface Ui5CalendarLegendItem {
  id?: string
  text?: string | null
  type?: Ui5CalendarDayType
  color?: string | null
  tooltip?: string | null
}

export interface Ui5CalendarLegendProps {
  id?: string
  /** Locale used for SAP standard labels; falls back to the browser locale. */
  locale?: string
  items?: Ui5CalendarLegendItem[]
  standardItems?: Ui5StandardCalendarLegendItem[]
  columnWidth?: string
}

export interface Ui5CalendarLegendEventListeners {
  'onUpdate:items'?: (items: Ui5CalendarLegendItem[]) => void
  'onUpdate:standardItems'?: (items: Ui5StandardCalendarLegendItem[]) => void
  'onUpdate:columnWidth'?: (width: string) => void
}

export interface Ui5CalendarLegendFilter {
  type: Ui5CalendarDayType
  color: string
}

export interface Ui5CalendarLegendPublicApi {
  getId: () => string
  getMetadata: () => import('./ui5InputBaseMetadata').Ui5ManagedObjectMetadata
  isA: (name: string | string[]) => boolean
  getStandardItems: () => Ui5StandardCalendarLegendItem[]
  setStandardItems: (items: Ui5StandardCalendarLegendItem[]) => Ui5CalendarLegendPublicApi
  getColumnWidth: () => string
  setColumnWidth: (width: string) => Ui5CalendarLegendPublicApi
  getItems: () => Ui5CalendarLegendItem[]
  addItem: (item: Ui5CalendarLegendItem) => Ui5CalendarLegendPublicApi
  insertItem: (item: Ui5CalendarLegendItem, index: number) => Ui5CalendarLegendPublicApi
  indexOfItem: (item: Ui5CalendarLegendItem) => number
  removeItem: (item: Ui5CalendarLegendItem | number) => Ui5CalendarLegendItem | null
  removeAllItems: () => Ui5CalendarLegendItem[]
  destroyItems: () => Ui5CalendarLegendPublicApi
  getActiveFilter: () => Ui5CalendarLegendFilter | null
  focusItem: (index: number) => void
}
