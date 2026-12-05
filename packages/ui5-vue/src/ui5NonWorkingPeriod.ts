/**
 * sap.ui.unified.NonWorkingPeriod / RecurringNonWorkingPeriod with its TimeRange, and the RecurrenceUtils helpers the
 * SinglePlanningCalendarGrid uses to split an hour cell into working and non-working parts (SAPUI5 1.153).
 */
export type Ui5RecurrenceType = 'Daily' | 'Weekly' | 'Monthly' | 'Yearly'

export interface Ui5NonWorkingPeriod {
  /** NonWorkingPeriod#date: the day of the period (the first occurrence of a recurring one). */
  date: Date | string
  /** TimeRange start / end ("HH:mm", 24-hour). */
  timeRange: { start: string, end: string }
  /** RecurringNonWorkingPeriod: recurrenceType, recurrencePattern (default 1) and recurrenceEndDate. */
  recurrenceType?: Ui5RecurrenceType
  recurrencePattern?: number
  recurrenceEndDate?: Date | string | null
  /** RecurrenceRule (DayOfWeek): the weekdays (0 = Sunday) of a Weekly recurrence. */
  recurrenceDays?: number[]
}

export interface Ui5NonWorkingSegment {
  type: 'working' | 'nonWorking'
  /** Minutes of the hour. */
  duration: number
}

const ONE_DAY = 86_400_000

function day(value: Date | string) {
  const date = new Date(value)
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}
function withTime(value: Date | string, time: string) {
  const [hours = 0, minutes = 0] = time.split(':').map(Number)
  const date = day(value)
  date.setHours(hours, minutes, 0, 0)
  return date
}
/** NonWorkingPeriod#getStartDate / #getEndDate: the date with the TimeRange start / end time. */
export function nonWorkingPeriodStart(period: Ui5NonWorkingPeriod) {
  return withTime(period.date, period.timeRange.start)
}
export function nonWorkingPeriodEnd(period: Ui5NonWorkingPeriod) {
  return withTime(period.date, period.timeRange.end)
}
/** NonWorkingPeriod#getDurationInMinutes */
export function nonWorkingPeriodDuration(period: Ui5NonWorkingPeriod) {
  return Math.abs(nonWorkingPeriodStart(period).getTime() - nonWorkingPeriodEnd(period).getTime()) / 60_000
}

/** NonWorkingPeriod#hasNonWorkingAtDate (single period) or RecurrenceUtils.hasOccurrenceOnDate (recurring period). */
export function hasNonWorkingPeriodOnDate(period: Ui5NonWorkingPeriod, date: Date) {
  const start = day(period.date)
  const current = day(date)
  if (!period.recurrenceType)
    return current >= start && current <= nonWorkingPeriodEnd(period)
  const end = period.recurrenceEndDate ? day(period.recurrenceEndDate) : null
  if (current < start || (end && current > end))
    return false
  const pattern = Math.max(1, period.recurrencePattern ?? 1)
  const daysDiff = Math.round((Date.UTC(current.getFullYear(), current.getMonth(), current.getDate()) - Date.UTC(start.getFullYear(), start.getMonth(), start.getDate())) / ONE_DAY)
  switch (period.recurrenceType) {
    case 'Daily':
      return daysDiff % pattern === 0
    case 'Weekly': {
      const days = period.recurrenceDays ?? []
      if (days.length ? !days.includes(current.getDay()) : current.getDay() !== start.getDay())
        return false
      const weekStart = (date: Date) => Date.UTC(date.getFullYear(), date.getMonth(), date.getDate() - date.getDay())
      return Math.round((weekStart(current) - weekStart(start)) / (7 * ONE_DAY)) % pattern === 0
    }
    case 'Monthly':
      return current.getDate() === start.getDate() && ((current.getFullYear() - start.getFullYear()) * 12 + current.getMonth() - start.getMonth()) % pattern === 0
    case 'Yearly':
      return current.getDate() === start.getDate() && current.getMonth() === start.getMonth() && (current.getFullYear() - start.getFullYear()) % pattern === 0
  }
}

/** NonWorkingPeriod#hasNonWorkingAtHour */
export function hasNonWorkingPeriodAtHour(period: Ui5NonWorkingPeriod, date: Date) {
  const start = nonWorkingPeriodStart(period)
  const startHours = start.getHours()
  const itemEnd = startHours + (start.getMinutes() + nonWorkingPeriodDuration(period)) / 60
  const time = date.getHours() + date.getMinutes() / 60
  return date.getHours() === startHours || (itemEnd >= time && startHours <= date.getHours())
}

/** SinglePlanningCalendarGridRenderer: the periods of one hour cell, sorted by start minutes (and longer ends first). */
export function nonWorkingPeriodsForCell(periods: readonly Ui5NonWorkingPeriod[], cellStart: Date) {
  return periods
    .filter(period => hasNonWorkingPeriodOnDate(period, cellStart))
    .sort((left, right) => nonWorkingPeriodStart(left).getMinutes() - nonWorkingPeriodStart(right).getMinutes() || nonWorkingPeriodEnd(right).getMinutes() - nonWorkingPeriodEnd(left).getMinutes())
    .filter(period => hasNonWorkingPeriodAtHour(period, cellStart))
}

/** RecurrenceUtils.calculateDurationInCell */
function durationInCell(period: Ui5NonWorkingPeriod, cellStart: Date, currentPoint: number) {
  const start = nonWorkingPeriodStart(period)
  let duration = nonWorkingPeriodDuration(period)
  if (start.getHours() < cellStart.getHours()) {
    duration -= (cellStart.getHours() * 60 + cellStart.getMinutes()) - (start.getHours() * 60 + start.getMinutes())
  }
  else if (start.getHours() === cellStart.getHours() && start.getMinutes() > 0) {
    duration = nonWorkingPeriodDuration(period) + currentPoint > 60 ? 60 - currentPoint : nonWorkingPeriodDuration(period)
  }
  else if (start.getHours() === cellStart.getHours() && nonWorkingPeriodEnd(period).getHours() <= cellStart.getHours() + 1) {
    duration = nonWorkingPeriodDuration(period)
  }
  else {
    duration = 60 - currentPoint
  }
  return duration
}

/** RecurrenceUtils.getWorkingAndNonWorkingSegments: the hour split into working / non-working minutes. */
export function workingAndNonWorkingSegments(cellStart: Date, periods: readonly Ui5NonWorkingPeriod[]): Ui5NonWorkingSegment[] {
  const segments: Ui5NonWorkingSegment[] = []
  let currentPoint = 0
  let index = 0
  while (currentPoint < 60) {
    const period = periods[index]
    if (!period) {
      segments.push({ type: 'working', duration: 60 - currentPoint })
      return segments
    }
    const start = nonWorkingPeriodStart(period)
    let duration = durationInCell(period, cellStart, currentPoint)
    if (duration > 60 && start.getHours() < cellStart.getHours()) {
      segments.push({ type: 'nonWorking', duration: 60 })
      return segments
    }
    if (start.getMinutes() === currentPoint || start.getHours() < cellStart.getHours()) {
      segments.push({ type: 'nonWorking', duration })
      index++
    }
    else {
      duration = start.getMinutes() - currentPoint
      segments.push({ type: 'working', duration })
    }
    if (duration <= 0)
      return segments
    currentPoint += duration
  }
  return segments
}
