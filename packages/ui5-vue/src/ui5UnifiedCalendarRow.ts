import type { Ui5CalendarAppointmentOccurrence, Ui5RecurringCalendarAppointmentSettings } from './ui5RecurringCalendarAppointment'

export type Ui5UnifiedCalendarRowIntervalType = 'Hour' | 'Day' | 'Week' | 'OneMonth' | 'Month'
export type Ui5UnifiedCalendarRowAppointmentHeight = 'HalfSize' | 'Regular' | 'Large' | 'Automatic'

export interface Ui5CalendarAppointmentProperties extends Ui5RecurringCalendarAppointmentSettings {
  occurrence?: Ui5CalendarAppointmentOccurrence
  id?: string
  startDate: Date
  endDate: Date
  title?: string
  text?: string
  description?: string
  type?: string
  tooltip?: string
  selected?: boolean
  icon?: string
  tentative?: boolean
  color?: string
}

/** CalendarRow#_getIntervals: the start of each of the `count` intervals (hours, days or months from the start date). */
export function ui5UnifiedCalendarRowIntervals(start: Date, count: number, type: Ui5UnifiedCalendarRowIntervalType): Date[] {
  const n = Math.max(1, Math.floor(count))
  return Array.from({ length: n }, (_, index) => {
    if (type === 'Hour')
      return new Date(start.getFullYear(), start.getMonth(), start.getDate(), start.getHours() + index)
    if (type === 'Month')
      return new Date(start.getFullYear(), start.getMonth() + index, 1)
    return new Date(start.getFullYear(), start.getMonth(), start.getDate() + index)
  })
}

/** The end of the last interval (exclusive). */
export function ui5UnifiedCalendarRowEnd(start: Date, count: number, type: Ui5UnifiedCalendarRowIntervalType): Date {
  return ui5UnifiedCalendarRowIntervals(start, count + 1, type).at(-1)!
}
