import type { Ui5CalendarDateRange, Ui5CalendarDateTypeRange } from './ui5Calendar'
import { ui5DateTimeToTimezoneWallTime, ui5TimezoneWallTimeToDate } from './ui5DateTimeFormat'

export interface Ui5CalendarDateIntervalDay {
  date: Date
  key: string
  text: string
  label: string
  weekday: number
  today: boolean
  weekend: boolean
  selected: boolean
  /** Outside minDate / maxDate or in disabledDates (sapUiCalItemDsbl). */
  disabled?: boolean
  /** The DateTypeRange type of a specialDates entry (sapUiCalItem<Type>), NonWorking / Working adjust the weekend. */
  specialType?: string
  specialColor?: string
  tooltip?: string
  rangeStart?: boolean
  rangeEnd?: boolean
  rangeBetween?: boolean
}

/** CalendarDateInterval#_getDates: `days` consecutive dates from the start date (at midnight). */
export function ui5CalendarIntervalDates(start: Date, days: number): Date[] {
  const count = Math.max(1, Math.floor(days))
  return Array.from({ length: count }, (_, index) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + index))
}

/** `YYYYMMDD`, the data-sap-day attribute. */
export function ui5CalendarDayKey(date: Date): string {
  return `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`
}

/** The calendar week of a date: week 1 contains January 1 when weeks start on Sunday (US), else the ISO week. */
export function ui5CalendarWeekNumber(date: Date, firstDayOfWeek: number): number {
  if (firstDayOfWeek === 0) {
    const jan1 = new Date(date.getFullYear(), 0, 1)
    const dayOfYear = Math.round((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - Date.UTC(date.getFullYear(), 0, 1)) / 86400000)
    return Math.floor((dayOfYear + jan1.getDay()) / 7) + 1
  }
  const target = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()))
  const dayNumber = target.getUTCDay() || 7
  target.setUTCDate(target.getUTCDate() + 4 - dayNumber)
  const yearStart = Date.UTC(target.getUTCFullYear(), 0, 1)
  return Math.ceil(((target.getTime() - yearStart) / 86400000 + 1) / 7)
}

/** The week number groups of the interval: [week number, number of days in the row] in order. */
export function ui5CalendarWeekGroups(dates: readonly Date[], firstDayOfWeek: number): Array<{ week: number, days: number }> {
  const groups: Array<{ week: number, days: number }> = []
  for (const date of dates) {
    const week = ui5CalendarWeekNumber(date, firstDayOfWeek)
    const last = groups.at(-1)
    if (last?.week === week)
      last.days += 1
    else
      groups.push({ week, days: 1 })
  }
  return groups
}

/** Previous / next interval start: moves by the number of days of the interval. */
export function ui5CalendarShiftInterval(start: Date, days: number, direction: -1 | 1): Date {
  return new Date(start.getFullYear(), start.getMonth(), start.getDate() + direction * Math.max(1, Math.floor(days)))
}

/** CalendarMonthInterval: `months` consecutive months from the start date (day 1 of the start month). */
export function ui5CalendarIntervalMonths(start: Date, months: number): Date[] {
  const count = Math.max(1, Math.floor(months))
  return Array.from({ length: count }, (_, index) => new Date(start.getFullYear(), start.getMonth() + index, 1))
}

/** `YYYYMM01`, the data-sap-month attribute. */
export function ui5CalendarMonthKey(date: Date): string {
  return ui5CalendarDayKey(new Date(date.getFullYear(), date.getMonth(), 1))
}

export function ui5CalendarMonthArithmetic(locale: string, calendar?: string) {
  const format = new Intl.DateTimeFormat(locale, { calendar, day: 'numeric', numberingSystem: 'latn' })
  const gregorian = format.resolvedOptions().calendar === 'gregory'
  function start(date: Date) {
    if (gregorian)
      return new Date(date.getFullYear(), date.getMonth(), 1)
    const day = Number(format.formatToParts(date).find(part => part.type === 'day')?.value ?? 1)
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() - day + 1)
  }
  function add(date: Date, count: number) {
    if (gregorian)
      return new Date(date.getFullYear(), date.getMonth() + count, 1)
    let current = start(date)
    for (let index = 0; index < Math.abs(count); index++) {
      current.setDate(current.getDate() + (count < 0 ? -1 : 35))
      current = start(current)
    }
    return current
  }
  return { start, add }
}

/** CalendarTimeInterval: `items` consecutive slots of `intervalMinutes` from the start date (seconds cleared). */
export function ui5CalendarIntervalTimes(start: Date, items: number, intervalMinutes: number): Date[] {
  const count = Math.max(1, Math.floor(items))
  const step = Math.max(1, Math.floor(intervalMinutes))
  return Array.from({ length: count }, (_, index) => new Date(start.getFullYear(), start.getMonth(), start.getDate(), start.getHours(), start.getMinutes() + index * step))
}

/** `YYYYMMDDHHmm`, the data-sap-time attribute. */
export function ui5CalendarTimeKey(date: Date): string {
  return `${ui5CalendarDayKey(date)}${String(date.getHours()).padStart(2, '0')}${String(date.getMinutes()).padStart(2, '0')}`
}

/** Previous / next month interval start: moves by the number of months. */
export function ui5CalendarShiftMonthInterval(start: Date, months: number, direction: -1 | 1): Date {
  return new Date(start.getFullYear(), start.getMonth() + direction * Math.max(1, Math.floor(months)), 1)
}

/** Previous / next time interval start: moves by the covered minutes (`items` x `intervalMinutes`). */
export function ui5CalendarShiftTimeInterval(start: Date, items: number, intervalMinutes: number, direction: -1 | 1): Date {
  return new Date(start.getFullYear(), start.getMonth(), start.getDate(), start.getHours(), start.getMinutes() + direction * Math.max(1, Math.floor(items)) * Math.max(1, Math.floor(intervalMinutes)))
}

/** A date at midnight. */
export function ui5CalendarDay(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}

/** Whether `date` lies in a DateRange (an open end means the start day only). */
export function ui5CalendarInRange(date: Date, range: Ui5CalendarDateRange): boolean {
  const key = ui5CalendarDayKey(date)
  return key >= ui5CalendarDayKey(range.startDate) && key <= ui5CalendarDayKey(range.endDate ?? range.startDate)
}

/**
 * DatesRow special dates: the first DateTypeRange (other than NonWorking / Working) gives the type class, marker color
 * and tooltip; a NonWorking range marks the day non-working, a Working range makes a weekend day working.
 */
export function ui5CalendarSpecialDay(date: Date, specialDates: readonly Ui5CalendarDateTypeRange[]): { type?: string, color?: string, tooltips: string[], nonWorking?: boolean, working?: boolean } {
  const matching = specialDates.filter(range => ui5CalendarInRange(date, range))
  const typed = matching.find(range => range.type && range.type !== 'NonWorking' && range.type !== 'Working' && range.type !== 'None')
  const nonWorking = matching.some(range => range.type === 'NonWorking' || range.secondaryType === 'NonWorking')
  const working = matching.some(range => range.type === 'Working' || range.secondaryType === 'Working')
  return {
    type: typed?.type,
    color: typed?.color ?? undefined,
    tooltips: matching.map(range => range.tooltip).filter((tooltip): tooltip is string => Boolean(tooltip)),
    nonWorking: nonWorking || undefined,
    working: working || undefined,
  }
}

/** MonthPicker paging of CalendarDateInterval: ceil(days / 3) months, the page containing `month` (clipped to December). */
export function ui5CalendarIntervalMonthPage(month: number, days: number): number[] {
  const count = Math.min(12, Math.max(1, Math.ceil(days / 3)))
  let first = Math.floor(month / count) * count
  if (first + count > 12)
    first = 12 - count
  return Array.from({ length: count }, (_, index) => first + index)
}

/** YearPicker of CalendarDateInterval: floor(days / 2) years (max 20) centered on `year`. */
export function ui5CalendarIntervalYearPage(year: number, days: number): number[] {
  const count = Math.min(20, Math.max(1, Math.floor(days / 2)))
  const first = year - Math.floor(count / 2)
  return Array.from({ length: count }, (_, index) => first + index)
}

/** The next selection of a calendar click: single day, interval (start, then end) or multiple days (toggle). */
export function ui5CalendarNextSelection(current: readonly Ui5CalendarDateRange[], date: Date, options: { singleSelection: boolean, intervalSelection: boolean }): Ui5CalendarDateRange[] {
  return ui5CalendarNextRangeSelection(current, ui5CalendarDay(date), options, ui5CalendarDayKey)
}

export function ui5CalendarNextRangeSelection(
  current: readonly Ui5CalendarDateRange[],
  date: Date,
  options: { singleSelection: boolean, intervalSelection: boolean },
  key: (value: Date) => string,
): Ui5CalendarDateRange[] {
  if (options.intervalSelection) {
    const pending = current[0]
    if (pending && !pending.endDate) {
      const [startDate, endDate] = key(date) < key(pending.startDate) ? [date, pending.startDate] : [pending.startDate, date]
      return [{ startDate, endDate }]
    }
    return [{ startDate: date, endDate: null }]
  }
  if (options.singleSelection)
    return [{ startDate: date }]
  const exists = current.some(range => !range.endDate && key(range.startDate) === key(date))
  return exists ? current.filter(range => range.endDate || key(range.startDate) !== key(date)) : [...current, { startDate: date }]
}

export function ui5CalendarUnitInRange(date: Date, range: Ui5CalendarDateRange, key: (value: Date) => string): boolean {
  const target = key(date)
  return target >= key(range.startDate) && target <= key(range.endDate ?? range.startDate)
}

export function ui5CalendarToWallDate(date: Date, timezone?: string): Date {
  const wallTime = timezone ? ui5DateTimeToTimezoneWallTime(date, timezone) : undefined
  if (!wallTime)
    return date
  const local = new Date(0)
  local.setFullYear(wallTime.getUTCFullYear(), wallTime.getUTCMonth(), wallTime.getUTCDate())
  local.setHours(wallTime.getUTCHours(), wallTime.getUTCMinutes(), wallTime.getUTCSeconds(), wallTime.getUTCMilliseconds())
  return local
}

export function ui5CalendarFromWallDate(date: Date, timezone?: string): Date {
  if (!timezone)
    return date
  const wallTime = new Date(0)
  wallTime.setUTCFullYear(date.getFullYear(), date.getMonth(), date.getDate())
  wallTime.setUTCHours(date.getHours(), date.getMinutes(), date.getSeconds(), date.getMilliseconds())
  return ui5TimezoneWallTimeToDate(wallTime, timezone) ?? date
}

/**
 * MonthsRow / TimesRow selection of an item (a month start or a time slot start): single, multiple (toggle) or interval
 * (start, then end), compared by time.
 */
export function ui5CalendarNextItemSelection(current: readonly Ui5CalendarDateRange[], date: Date, options: { singleSelection: boolean, intervalSelection: boolean }): Ui5CalendarDateRange[] {
  const item = new Date(date)
  if (options.intervalSelection) {
    const pending = current[0]
    if (pending && !pending.endDate) {
      const [startDate, endDate] = item < pending.startDate ? [item, pending.startDate] : [pending.startDate, item]
      return [{ startDate, endDate }]
    }
    return [{ startDate: item, endDate: null }]
  }
  if (options.singleSelection)
    return [{ startDate: item }]
  const exists = current.some(range => !range.endDate && range.startDate.getTime() === item.getTime())
  return exists ? current.filter(range => range.endDate || range.startDate.getTime() !== item.getTime()) : [...current, { startDate: item }]
}

/** The selection state of an item covering [start, end): selected, and the interval start / end / between classes. */
export function ui5CalendarItemSelectionState(ranges: readonly Ui5CalendarDateRange[], start: Date, end: Date): { selected: boolean, rangeStart: boolean, rangeEnd: boolean, rangeBetween: boolean } {
  const startTime = start.getTime()
  const endTime = end.getTime()
  const range = ranges.find(item => item.startDate.getTime() < endTime && (item.endDate ?? item.startDate).getTime() >= startTime)
  const interval = range?.endDate ? range : null
  return {
    selected: Boolean(range),
    rangeStart: Boolean(interval && interval.startDate.getTime() >= startTime && interval.startDate.getTime() < endTime),
    rangeEnd: Boolean(interval?.endDate && interval.endDate.getTime() >= startTime && interval.endDate.getTime() < endTime),
    rangeBetween: Boolean(interval?.endDate && interval.startDate.getTime() < startTime && interval.endDate.getTime() >= endTime),
  }
}

/** The special type, color and tooltips of the DateTypeRanges overlapping an item covering [start, end). */
export function ui5CalendarItemSpecial(specialDates: readonly Ui5CalendarDateTypeRange[], start: Date, end: Date): { type?: string, color?: string, tooltips: string[] } {
  const matching = specialDates.filter(range => range.startDate.getTime() < end.getTime() && (range.endDate ?? range.startDate).getTime() >= start.getTime())
  const typed = matching.find(range => range.type && range.type !== 'None')
  return { type: typed?.type, color: typed?.color ?? undefined, tooltips: matching.map(range => range.tooltip).filter((tooltip): tooltip is string => Boolean(tooltip)) }
}
