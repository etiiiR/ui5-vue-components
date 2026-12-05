import type { Ui5RecurrenceRuleProps, Ui5RecurrenceType } from './ui5RecurrenceRule'
import { ui5CalendarFromWallDate, ui5CalendarToWallDate } from './ui5CalendarDateInterval'
import { getUi5OccurrencesInRange } from './ui5RecurrenceRule'

export interface Ui5RecurringCalendarAppointmentSettings {
  recurrenceType?: Ui5RecurrenceType
  recurrencePattern?: number
  recurrenceEndDate?: Date | null
  recurrenceRule?: Ui5RecurrenceRuleProps | null
  /** Timezone in which the appointment repeats. Defaults to the calendar's timezone. */
  recurrenceTimezone?: string
}

export interface Ui5CalendarAppointmentOccurrence {
  id: string
  seriesId: string
  startDate: Date
  endDate: Date
}

interface Appointment extends Ui5RecurringCalendarAppointmentSettings {
  id?: string
  startDate: Date | string
  endDate: Date | string
  occurrence?: Ui5CalendarAppointmentOccurrence
}

export function expandUi5CalendarAppointments<T extends Appointment>(
  appointments: readonly T[],
  rangeStart: Date,
  rangeEnd: Date,
  getSeriesId: (appointment: T, index: number) => string,
  calendarTimezone?: string,
): T[] {
  return appointments.flatMap((appointment, index): T[] => {
    if (!appointment.recurrenceType || appointment.occurrence)
      return [appointment]
    const start = new Date(appointment.startDate)
    const end = new Date(appointment.endDate)
    const duration = end.getTime() - start.getTime()
    if (!Number.isFinite(duration) || duration < 0 || !(rangeStart < rangeEnd))
      return []

    const timezone = appointment.recurrenceTimezone ?? calendarTimezone
    const wallStart = ui5CalendarToWallDate(start, timezone)
    const earliest = ui5CalendarToWallDate(new Date(rangeStart.getTime() - duration), timezone)
    const latest = ui5CalendarToWallDate(new Date(rangeEnd.getTime() - 1), timezone)
    earliest.setHours(0, 0, 0, 0)
    // When no zone is set, the wall-date helper returns its input.
    const recurrenceEnd = appointment.recurrenceEndDate
      ? ui5CalendarToWallDate(new Date(appointment.recurrenceEndDate), timezone)
      : null
    const seriesId = getSeriesId(appointment, index)
    return getUi5OccurrencesInRange({
      startDate: wallStart,
      recurrenceType: appointment.recurrenceType,
      recurrencePattern: appointment.recurrencePattern,
      recurrenceRule: appointment.recurrenceRule,
      recurrenceEndDate: recurrenceEnd,
    }, earliest, latest).flatMap((date) => {
      date.setHours(wallStart.getHours(), wallStart.getMinutes(), wallStart.getSeconds(), wallStart.getMilliseconds())
      const startDate = ui5CalendarFromWallDate(date, timezone)
      const endDate = new Date(startDate.getTime() + duration)
      if (startDate < start || startDate >= rangeEnd || (duration ? endDate <= rangeStart : startDate < rangeStart))
        return []
      const id = `${seriesId}--occurrence-${startDate.getTime()}`
      return [{ ...appointment, id, startDate, endDate, occurrence: { id, seriesId, startDate, endDate } }]
    })
  })
}
