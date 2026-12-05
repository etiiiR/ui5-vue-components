import type { Ui5CalendarLegendItem, Ui5StandardCalendarLegendItem } from './ui5CalendarLegend'

/** sap.m.PlanningCalendarLegend (SAPUI5 1.153): a CalendarLegend with a header and a second list for the appointment items. */
export interface Ui5PlanningCalendarLegendProps {
  id?: string
  /** Locale used for SAP standard labels; falls back to the browser locale. */
  locale?: string
  items?: Ui5CalendarLegendItem[]
  standardItems?: Ui5StandardCalendarLegendItem[]
  /** The default "auto" (CalendarLegend's default is 120px). */
  columnWidth?: string | null
  /** The header of the items list; the localized default is used when undefined. */
  itemsHeader?: string
  /** The header of the appointment items list; the localized default is used when undefined. */
  appointmentItemsHeader?: string
  appointmentItems?: Ui5CalendarLegendItem[]
  /** sap.f.PlanningCalendarInCardLegend#visibleLegendItemsCount: the items shown before the "More (n)" item (all when undefined). */
  visibleLegendItemsCount?: number
}

export interface Ui5PlanningCalendarLegendPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getStandardItems: () => Ui5StandardCalendarLegendItem[]
  getItems: () => Ui5CalendarLegendItem[]
  getAppointmentItems: () => Ui5CalendarLegendItem[]
}

/** PlanningCalendarLegend.findLegendItemForItem: the legend text of an item's type, else the type itself. */
export function findUi5PlanningLegendText(legend: { items?: Ui5CalendarLegendItem[], appointmentItems?: Ui5CalendarLegendItem[] } | null | undefined, special: { type?: string, appointment?: boolean }) {
  const items = special.appointment ? legend?.appointmentItems : legend?.items
  const text = items?.find(item => item.type === special.type)?.text
  return text || special.type
}
