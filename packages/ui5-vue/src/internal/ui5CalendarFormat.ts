import type { Ui5CalendarType } from '../ui5Calendar'

export const intlCalendarNames: Record<Ui5CalendarType, string> = {
  Gregorian: 'gregory',
  Islamic: 'islamic',
  Japanese: 'japanese',
  Persian: 'persian',
  Buddhist: 'buddhist',
}

// Each component uses a fixed set of format options and drops this cache when its locale changes.
export function createCalendarFormatter(locale: string, timeZone?: 'UTC') {
  const formatters = new Map<string, Intl.DateTimeFormat>()
  return (options: Intl.DateTimeFormatOptions, calendar?: string) => {
    const key = JSON.stringify([calendar, options])
    let formatter = formatters.get(key)
    if (!formatter) {
      formatter = new Intl.DateTimeFormat(locale, { ...options, calendar, timeZone })
      formatters.set(key, formatter)
    }
    return formatter
  }
}

export const calendarPartOptions = { day: 'numeric', month: 'numeric', year: 'numeric', era: 'short' } as const

export function readCalendarParts(date: Date, formatter: Intl.DateTimeFormat) {
  const result = { day: '', month: '', year: '', era: '' }
  for (const { type, value } of formatter.formatToParts(date)) {
    if (type === 'day' || type === 'month' || type === 'year' || type === 'era')
      result[type] = value
  }
  return result
}

export function monthKey({ era, year, month }: ReturnType<typeof readCalendarParts>) {
  return `${era}:${year}:${month}`
}

export function calendarWeekdayLabels(locale: string, firstDay: number) {
  const short = new Intl.DateTimeFormat(locale, { weekday: 'short', timeZone: 'UTC' })
  const long = new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' })
  // January 1, 2023 was a Sunday.
  return Array.from({ length: 7 }, (_, index) => {
    const date = Date.UTC(2023, 0, 1 + (firstDay + index) % 7)
    return { short: short.format(date), long: long.format(date) }
  })
}
