/**
 * sap.ui.unified.RecurrenceRule / WeeklyRecurrenceRule / MonthlyRecurrenceRule, TimeRange and the occurrence logic of
 * sap.ui.unified.calendar.RecurrenceUtils (SAPUI5 1.153), as typed data and pure functions.
 */
import type { Ui5RecurrenceType } from './ui5NonWorkingPeriod'

export type { Ui5RecurrenceType }
export type Ui5RecurrenceRuleType = 'DayOfMonth' | 'DayOfWeek'
export type Ui5WeekOfMonth = 'First' | 'Second' | 'Third' | 'Fourth' | 'Last'

export interface Ui5RecurrenceRuleProps {
  recurrenceType?: Ui5RecurrenceType
  /** Weekdays (0 = Sunday) of a weekly rule; normalized by RecurrenceRule#setDays. */
  days?: number[]
  type?: Ui5RecurrenceRuleType
  dayOfMonth?: number
  weekOfMonth?: Ui5WeekOfMonth
  /** 0 (Sunday) to 6; MonthlyRecurrenceRule#setDayOfWeek throws otherwise. */
  dayOfWeek?: number
  /** Month 0-11, or -1 to use the start date's month (yearly). */
  month?: number
}

export interface Ui5RecurringItem {
  startDate: Date
  recurrenceType: Ui5RecurrenceType
  recurrencePattern?: number
  recurrenceEndDate?: Date | null
  recurrenceRule?: Ui5RecurrenceRuleProps | null
}

export interface Ui5TimeRangeProps {
  start?: string | null
  end?: string | null
  /** SAPUI5 time pattern, default "hh:mm". */
  valueFormat?: string
}

const ONE_DAY = 86_400_000
const ONE_WEEK = 604_800_000

/** RecurrenceRule#setDays: unique integers 0-6, sorted. */
export function normalizeUi5RecurrenceDays(value: number | number[] | null | undefined): number[] {
  if (value === null || value === undefined)
    return []
  const days = new Set<number>()
  for (const entry of Array.isArray(value) ? value : [value]) {
    const day = Number(entry)
    if (!Number.isNaN(day) && day >= 0 && day <= 6)
      days.add(day)
  }
  return [...days].sort((a, b) => a - b)
}

/** MonthlyRecurrenceRule#setDayOfWeek */
export function assertUi5DayOfWeek(day: number) {
  if (day < 0 || day > 6)
    throw new Error('dayOfWeek must be between 0 (Sunday) and 6 (Saturday)')
  return day
}

function midnight(date: Date) {
  const result = new Date(date)
  result.setHours(0, 0, 0, 0)
  return result
}
function daysInMonth(year: number, month: number) {
  return new Date(year, month + 1, 0).getDate()
}
function utcDay(date: Date) {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
}
function mondayOffset(date: Date) {
  return date.getDay() === 0 ? 6 : date.getDay() - 1
}
function ruleType(rule: Ui5RecurrenceRuleProps | null | undefined): Ui5RecurrenceRuleType {
  return rule?.type ?? 'DayOfMonth'
}
function pattern(item: Ui5RecurringItem) {
  return item.recurrencePattern ?? 1
}

/** RecurrenceUtils._matchesWeekOrderInMonth */
function matchesWeekOrderInMonth(date: Date, rule: Ui5RecurrenceRuleProps) {
  if (date.getDay() !== (rule.dayOfWeek ?? 0))
    return false
  const week = rule.weekOfMonth ?? 'First'
  if (week === 'Last')
    return new Date(date.getFullYear(), date.getMonth(), date.getDate() + 7).getMonth() !== date.getMonth()
  const occurrence = Math.floor((date.getDate() - 1) / 7) + 1
  return occurrence === { First: 1, Second: 2, Third: 3, Fourth: 4 }[week]
}

/** RecurrenceUtils.hasOccurrenceOnDate */
export function hasUi5OccurrenceOnDate(item: Ui5RecurringItem, dateValue: Date): boolean {
  const start = midnight(item.startDate)
  const current = midnight(dateValue)
  const end = item.recurrenceEndDate ? new Date(item.recurrenceEndDate) : null
  end?.setHours(23, 59, 59, 999)
  if (!(current >= start && (!end || current <= end)))
    return false
  const step = pattern(item)
  const rule = item.recurrenceRule ?? null
  switch (item.recurrenceType) {
    case 'Daily': {
      const diff = Math.floor((utcDay(current) - utcDay(start)) / ONE_DAY)
      return diff >= 0 && diff % step === 0
    }
    case 'Weekly': {
      const days = rule ? normalizeUi5RecurrenceDays(rule.days) : []
      if (days.length > 0 && !days.includes(current.getDay()))
        return false
      if (days.length === 0 && current.getDay() !== start.getDay())
        return false
      const startMonday = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate() - mondayOffset(start))
      const currentMonday = Date.UTC(current.getFullYear(), current.getMonth(), current.getDate() - mondayOffset(current))
      const weeks = Math.round((currentMonday - startMonday) / ONE_WEEK)
      return weeks >= 0 && weeks % step === 0
    }
    case 'Monthly': {
      const months = (current.getFullYear() - start.getFullYear()) * 12 + (current.getMonth() - start.getMonth())
      if (months < 0 || months % step !== 0)
        return false
      if (!rule || (ruleType(rule) === 'DayOfMonth' && !rule.dayOfMonth))
        return current.getDate() === start.getDate()
      if (ruleType(rule) === 'DayOfMonth')
        return current.getDate() === rule.dayOfMonth
      return matchesWeekOrderInMonth(current, rule)
    }
    case 'Yearly': {
      const years = current.getFullYear() - start.getFullYear()
      if (years < 0 || years % step !== 0)
        return false
      if (!rule || (ruleType(rule) === 'DayOfMonth' && !rule.dayOfMonth))
        return current.getMonth() === start.getMonth() && current.getDate() === start.getDate()
      const month = (rule.month ?? -1) >= 0 ? rule.month! : start.getMonth()
      if (current.getMonth() !== month)
        return false
      if (ruleType(rule) === 'DayOfMonth')
        return current.getDate() === rule.dayOfMonth
      return matchesWeekOrderInMonth(current, rule)
    }
    default:
      return false
  }
}

/** RecurrenceUtils._getNextPotentialOccurrence */
function nextPotential(date: Date, type: Ui5RecurrenceType, step: number, canonicalDay: number | null) {
  const next = new Date(date)
  if (type === 'Daily') {
    next.setDate(next.getDate() + step)
  }
  else if (type === 'Weekly' || canonicalDay === null) {
    next.setDate(next.getDate() + 1)
  }
  else if (type === 'Monthly') {
    next.setDate(1)
    next.setMonth(next.getMonth() + step)
    next.setDate(Math.min(canonicalDay, daysInMonth(next.getFullYear(), next.getMonth())))
  }
  else {
    next.setDate(1)
    next.setFullYear(next.getFullYear() + step)
    next.setDate(Math.min(canonicalDay, daysInMonth(next.getFullYear(), next.getMonth())))
  }
  return next
}

/** RecurrenceUtils._findFirstOccurrenceInRange */
function findFirstOccurrence(item: Ui5RecurringItem, rangeStart: Date) {
  const start = item.startDate
  const step = pattern(item)
  const rule = item.recurrenceRule ?? null
  const dayOfMonthRule = ruleType(rule) === 'DayOfMonth' && !!rule?.dayOfMonth
  if (rangeStart <= start) {
    if (dayOfMonthRule && (item.recurrenceType === 'Monthly' || item.recurrenceType === 'Yearly')) {
      const result = new Date(start)
      result.setDate(1)
      if (item.recurrenceType === 'Yearly')
        result.setMonth((rule!.month ?? -1) >= 0 ? rule!.month! : start.getMonth())
      result.setDate(Math.min(rule!.dayOfMonth!, daysInMonth(result.getFullYear(), result.getMonth())))
      if (item.recurrenceType === 'Yearly' && result < midnight(start)) {
        result.setDate(1)
        result.setFullYear(result.getFullYear() + step)
        result.setDate(Math.min(rule!.dayOfMonth!, daysInMonth(result.getFullYear(), result.getMonth())))
      }
      return result
    }
    return new Date(start)
  }
  let candidate = new Date(start)
  switch (item.recurrenceType) {
    case 'Daily': {
      const diff = (utcDay(rangeStart) - utcDay(start)) / ONE_DAY
      candidate.setDate(candidate.getDate() + Math.ceil(diff / step) * step)
      break
    }
    case 'Weekly': {
      const startMonday = midnight(start)
      startMonday.setDate(startMonday.getDate() - mondayOffset(start))
      const rangeMonday = midnight(rangeStart)
      rangeMonday.setDate(rangeMonday.getDate() - mondayOffset(rangeStart))
      const weeks = Math.round((rangeMonday.getTime() - startMonday.getTime()) / ONE_WEEK)
      candidate = new Date(startMonday)
      candidate.setDate(candidate.getDate() + Math.floor(weeks / step) * step * 7)
      candidate.setHours(start.getHours(), start.getMinutes(), start.getSeconds(), start.getMilliseconds())
      break
    }
    case 'Monthly': {
      const months = (rangeStart.getFullYear() - start.getFullYear()) * 12 + (rangeStart.getMonth() - start.getMonth())
      const cycles = Math.floor(months / step)
      const dayOfWeek = ruleType(rule) === 'DayOfWeek'
      const originalDay = ruleType(rule) === 'DayOfMonth' && rule?.dayOfMonth ? rule.dayOfMonth : start.getDate()
      const target = start.getMonth() + cycles * step
      candidate.setDate(1)
      candidate.setMonth(target)
      candidate.setDate(Math.min(originalDay, daysInMonth(candidate.getFullYear(), candidate.getMonth())))
      const advance = dayOfWeek ? new Date(candidate.getFullYear(), candidate.getMonth() + 1, 0) < rangeStart : candidate < rangeStart
      if (advance) {
        candidate = new Date(start)
        candidate.setDate(1)
        candidate.setMonth(target + step)
        candidate.setDate(Math.min(originalDay, daysInMonth(candidate.getFullYear(), candidate.getMonth())))
      }
      break
    }
    case 'Yearly': {
      const cycles = Math.floor((rangeStart.getFullYear() - start.getFullYear()) / step)
      const month = (rule?.month ?? -1) >= 0 ? rule!.month! : start.getMonth()
      if (dayOfMonthRule) {
        candidate.setDate(1)
        candidate.setFullYear(start.getFullYear() + cycles * step)
        candidate.setMonth(month)
        candidate.setDate(Math.min(rule!.dayOfMonth!, daysInMonth(candidate.getFullYear(), candidate.getMonth())))
        if (candidate < rangeStart) {
          candidate.setDate(1)
          candidate.setFullYear(candidate.getFullYear() + step)
          candidate.setDate(Math.min(rule!.dayOfMonth!, daysInMonth(candidate.getFullYear(), candidate.getMonth())))
        }
      }
      else if (ruleType(rule) === 'DayOfWeek') {
        candidate.setDate(1)
        candidate.setFullYear(candidate.getFullYear() + cycles * step)
        candidate.setMonth(month)
        if (new Date(candidate.getFullYear(), candidate.getMonth() + 1, 0) < rangeStart) {
          candidate.setDate(1)
          candidate.setFullYear(candidate.getFullYear() + step)
          candidate.setMonth(month)
        }
      }
      else {
        candidate.setDate(1)
        candidate.setFullYear(candidate.getFullYear() + cycles * step)
        const day = start.getDate()
        candidate.setDate(Math.min(day, daysInMonth(candidate.getFullYear(), candidate.getMonth())))
        if (candidate < rangeStart) {
          candidate.setDate(1)
          candidate.setFullYear(candidate.getFullYear() + step)
          candidate.setDate(Math.min(day, daysInMonth(candidate.getFullYear(), candidate.getMonth())))
        }
      }
      break
    }
  }
  return candidate
}

/** RecurrenceUtils.getOccurrencesInRange: the occurrence days between rangeStart and rangeEnd. */
export function getUi5OccurrencesInRange(item: Ui5RecurringItem, rangeStart: Date, rangeEnd: Date): Date[] {
  const occurrences: Date[] = []
  const recurrenceEnd = item.recurrenceEndDate ?? null
  const rangeEndNorm = new Date(rangeEnd)
  rangeEndNorm.setHours(23, 59, 59, 999)
  if (rangeEndNorm < midnight(item.startDate) || (recurrenceEnd && rangeStart > recurrenceEnd))
    return []
  let current = findFirstOccurrence(item, rangeStart)
  const step = pattern(item)
  const effectiveEnd = new Date(recurrenceEnd && recurrenceEnd < rangeEnd ? recurrenceEnd : rangeEnd)
  effectiveEnd.setHours(23, 59, 59, 999)
  let canonicalDay: number | null = null
  if (item.recurrenceType === 'Monthly' || item.recurrenceType === 'Yearly') {
    const rule = item.recurrenceRule ?? null
    if (ruleType(rule) !== 'DayOfWeek')
      canonicalDay = rule?.dayOfMonth ? rule.dayOfMonth : item.startDate.getDate()
  }
  if (current < rangeStart)
    current = midnight(rangeStart)
  while (current <= effectiveEnd) {
    if (hasUi5OccurrenceOnDate(item, current))
      occurrences.push(new Date(current))
    current = nextPotential(current, item.recurrenceType, step, canonicalDay)
  }
  return occurrences
}

/** TimeRange#getStartDate / #getEndDate for the 24-hour patterns "HH:mm" and "hh:mm" (the default). */
export function parseUi5TimeRangeValue(value: string | null | undefined, reference = new Date(1970, 0, 1)): Date | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec((value ?? '').trim())
  if (!match)
    return null
  const hours = Number(match[1])
  const minutes = Number(match[2])
  if (hours > 23 || minutes > 59)
    return null
  const date = new Date(reference)
  date.setHours(hours, minutes, 0, 0)
  return date
}
