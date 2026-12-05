import { getUi5TimePickerPattern } from './ui5TimePickerMask'

type DateTimeFieldKind = 'year' | 'month' | 'day' | 'hour' | 'minute' | 'second' | 'dayPeriod' | 'era' | 'weekday' | 'fractionalSecond' | 'timeZoneName'
type DateTimePatternToken = { kind: 'literal', value: string } | { kind: 'field', symbol: string, length: number }
type DateTimeParts = Partial<Record<DateTimeFieldKind, string>>

const styles = new Set(['short', 'medium', 'long', 'full'])
const bidiMarks = /[\u200E\u200F\u061C\u202A-\u202E\u2066-\u2069]/g

export function isUi5DateTimeStyle(value: string) {
  const parts = value.split('/')
  return parts.length <= 2 && parts.every(part => styles.has(part))
}

function styleOptions(pattern: string): Pick<Intl.DateTimeFormatOptions, 'dateStyle' | 'timeStyle'> | undefined {
  const [dateStyle, timeStyle] = pattern.split('/')
  if (!styles.has(dateStyle ?? '') || (timeStyle !== undefined && !styles.has(timeStyle)))
    return undefined
  return { dateStyle: dateStyle as Intl.DateTimeFormatOptions['dateStyle'], timeStyle: (timeStyle ?? dateStyle) as Intl.DateTimeFormatOptions['timeStyle'] }
}

function utcDateFromParts(year: number, month: number, day: number, hour: number, minute: number, second: number, millisecond = 0) {
  const date = new Date(0)
  date.setUTCFullYear(year, month - 1, day)
  date.setUTCHours(hour, minute, second, millisecond)
  return date
}

function datePartsInTimezone(date: Date, timezone: string) {
  const parts = new Intl.DateTimeFormat('en-CA-u-nu-latn', {
    calendar: 'gregory',
    timeZone: timezone,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23',
  }).formatToParts(date)
  const value = (type: Intl.DateTimeFormatPartTypes) => Number(parts.find(part => part.type === type)?.value)
  const year = value('year')
  const month = value('month')
  const day = value('day')
  const hour = value('hour')
  const minute = value('minute')
  const second = value('second')
  if ([year, month, day, hour, minute, second].some(part => !Number.isFinite(part)))
    return undefined
  return { year, month, day, hour: hour === 24 ? 0 : hour, minute, second }
}

export function ui5DateTimeToTimezoneWallTime(date: Date, timezone: string) {
  try {
    const parts = datePartsInTimezone(date, timezone)
    return parts ? utcDateFromParts(parts.year, parts.month, parts.day, parts.hour, parts.minute, parts.second, date.getUTCMilliseconds()) : undefined
  }
  catch {
    return undefined
  }
}

export function ui5TimezoneWallTimeToDate(date: Date, timezone: string) {
  const wallTime = utcDateFromParts(date.getUTCFullYear(), date.getUTCMonth() + 1, date.getUTCDate(), date.getUTCHours(), date.getUTCMinutes(), date.getUTCSeconds(), date.getUTCMilliseconds())
  let instant = wallTime.getTime()
  try {
    for (let attempt = 0; attempt < 5; attempt++) {
      const actualWallTime = ui5DateTimeToTimezoneWallTime(new Date(instant), timezone)
      if (!actualWallTime)
        return undefined
      const difference = wallTime.getTime() - actualWallTime.getTime()
      if (difference === 0)
        return new Date(instant)
      instant += difference
    }
  }
  catch {
    return undefined
  }
  const resolvedWallTime = ui5DateTimeToTimezoneWallTime(new Date(instant), timezone)
  return resolvedWallTime?.getTime() === wallTime.getTime() ? new Date(instant) : undefined
}

function tokenize(pattern: string): DateTimePatternToken[] {
  const tokens: DateTimePatternToken[] = []
  for (let index = 0; index < pattern.length;) {
    const character = pattern[index]!
    if (character === '\'') {
      if (pattern[index + 1] === '\'') {
        tokens.push({ kind: 'literal', value: '\'' })
        index += 2
        continue
      }
      let literal = ''
      index++
      while (index < pattern.length) {
        if (pattern[index] === '\'') {
          if (pattern[index + 1] === '\'') {
            literal += '\''
            index += 2
            continue
          }
          index++
          break
        }
        literal += pattern[index++]
      }
      tokens.push({ kind: 'literal', value: literal })
      continue
    }
    if (/[A-Z]/i.test(character)) {
      let end = index + 1
      while (pattern[end] === character)
        end++
      tokens.push({ kind: 'field', symbol: character, length: end - index })
      index = end
      continue
    }
    let end = index + 1
    while (end < pattern.length && !/[A-Z']/i.test(pattern[end]!))
      end++
    tokens.push({ kind: 'literal', value: pattern.slice(index, end) })
    index = end
  }
  return tokens
}

function numberFormatter(locale: string, digits = 1) {
  return new Intl.NumberFormat(locale, { useGrouping: false, minimumIntegerDigits: digits })
}

function intlPart(date: Date, locale: string, calendar: string, options: Intl.DateTimeFormatOptions, type: Intl.DateTimeFormatPartTypes) {
  return new Intl.DateTimeFormat(locale, { ...options, calendar, timeZone: 'UTC' }).formatToParts(date).find(part => part.type === type)?.value ?? ''
}

function formatField(date: Date, token: Extract<DateTimePatternToken, { kind: 'field' }>, locale: string, calendar: string, timezone?: string, timezoneDate = date) {
  const { symbol, length } = token
  const dateOptions = { calendar, timeZone: 'UTC' }
  if ('yYur'.includes(symbol)) {
    const value = intlPart(date, locale, calendar, { year: length === 2 ? '2-digit' : 'numeric', ...dateOptions }, 'year')
    return length >= 4 && /^\d+$/.test(value) ? value.padStart(length, '0') : value
  }
  if (symbol === 'M' || symbol === 'L') {
    const options: Intl.DateTimeFormatOptions = length === 1 ? { month: 'numeric' } : length === 2 ? { month: '2-digit' } : { month: length === 3 ? 'short' : length === 4 ? 'long' : 'narrow' }
    return intlPart(date, locale, calendar, { ...options, ...dateOptions }, 'month')
  }
  if (symbol === 'd')
    return intlPart(date, locale, calendar, { day: length === 2 ? '2-digit' : 'numeric', ...dateOptions }, 'day')
  if (symbol === 'E' || symbol === 'e' || symbol === 'c') {
    const width = length <= 3 ? 'short' : length === 4 ? 'long' : 'narrow'
    return intlPart(date, locale, calendar, { weekday: width, ...dateOptions }, 'weekday')
  }
  if ('HhKk'.includes(symbol)) {
    const hour = date.getUTCHours()
    const value = symbol === 'H' ? hour : symbol === 'k' ? hour || 24 : symbol === 'K' ? hour % 12 : hour % 12 || 12
    return numberFormatter(locale, length === 2 ? 2 : 1).format(value)
  }
  if (symbol === 'm')
    return numberFormatter(locale, length === 2 ? 2 : 1).format(date.getUTCMinutes())
  if (symbol === 's')
    return numberFormatter(locale, length === 2 ? 2 : 1).format(date.getUTCSeconds())
  if (symbol === 'S')
    return String(date.getUTCMilliseconds()).padStart(3, '0').slice(0, length)
  if (symbol === 'a' || symbol === 'b' || symbol === 'B')
    return intlPart(date, locale, calendar, { hour: 'numeric', hour12: true, ...dateOptions }, 'dayPeriod')
  if (symbol === 'G')
    return intlPart(date, locale, calendar, { era: length >= 4 ? 'long' : length === 5 ? 'narrow' : 'short', ...dateOptions }, 'era')
  if ('zZOvV'.includes(symbol) && timezone) {
    const zoneWidth = length >= 4 ? 'long' : 'short'
    return new Intl.DateTimeFormat(locale, { timeZone: timezone, timeZoneName: zoneWidth }).formatToParts(timezoneDate).find(part => part.type === 'timeZoneName')?.value ?? ''
  }
  return symbol.repeat(length)
}

export function formatUi5DateTimeValue(date: Date, pattern: string, locale: string, calendar = 'gregory', timezone?: string, timezoneDate?: Date) {
  const options = styleOptions(pattern)
  if (options) {
    return new Intl.DateTimeFormat(locale, { ...options, calendar, timeZone: 'UTC' }).format(date)
  }
  return tokenize(pattern).map(token => token.kind === 'literal' ? token.value : formatField(date, token, locale, calendar, timezone, timezoneDate)).join('')
}

function normalizeInput(value: string, locale: string) {
  return value.replace(bidiMarks, '').replace(/[\u00A0\u202F]/g, ' ').trim().toLocaleLowerCase(locale)
}

function escapeRegex(value: string) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '[\\s\\u00a0\\u202f]+')
}

function parseLocalizedParts(value: string, parts: Intl.DateTimeFormatPart[], locale: string): DateTimeParts | undefined {
  const captured: Array<{ type: string, text: string }> = []
  let expression = '^'
  for (const part of parts) {
    if (part.type === 'literal') {
      expression += escapeRegex(part.value)
    }
    else if (['year', 'month', 'day', 'hour', 'minute', 'second', 'dayPeriod', 'era', 'weekday', 'fractionalSecond', 'timeZoneName'].includes(part.type)) {
      expression += (part.type === 'month' && /\p{L}/u.test(part.value)) || ['dayPeriod', 'era', 'weekday', 'timeZoneName'].includes(part.type)
        ? '([\\p{L}\\p{M}\\p{N}.+−-]+)'
        : '([\\p{N}]{1,6})'
      captured.push({ type: part.type, text: part.value })
    }
    else {
      expression += escapeRegex(part.value)
    }
  }
  const match = new RegExp(`${expression}$`, 'iu').exec(normalizeInput(value, locale))
  if (!match)
    return undefined
  const parsed: DateTimeParts = {}
  captured.forEach(({ type }, index) => {
    parsed[type as DateTimeFieldKind] = match[index + 1]
  })
  return parsed
}

function parsePattern(value: string, pattern: string, locale: string): DateTimeParts | undefined {
  const fields: Array<{ type: DateTimeFieldKind, token: Extract<DateTimePatternToken, { kind: 'field' }> }> = []
  let expression = '^'
  for (const token of tokenize(pattern)) {
    if (token.kind === 'literal') {
      expression += escapeRegex(token.value)
      continue
    }
    const { symbol, length } = token
    let type: DateTimeFieldKind | undefined
    let textual = false
    if ('yYuUr'.includes(symbol)) {
      type = 'year'
    }
    else if ('ML'.includes(symbol)) {
      type = 'month'
      textual = length >= 3
    }
    else if (symbol === 'd') {
      type = 'day'
    }
    else if ('HhKk'.includes(symbol)) {
      type = 'hour'
    }
    else if (symbol === 'm') {
      type = 'minute'
    }
    else if (symbol === 's') {
      type = 'second'
    }
    else if (symbol === 'S') {
      type = 'fractionalSecond'
    }
    else if ('abB'.includes(symbol)) {
      type = 'dayPeriod'
      textual = true
    }
    else if (symbol === 'G') {
      type = 'era'
      textual = true
    }
    else if ('Eec'.includes(symbol)) {
      type = 'weekday'
      textual = true
    }
    else if ('zZOvV'.includes(symbol)) {
      type = 'timeZoneName'
      textual = true
    }
    if (!type) {
      expression += escapeRegex(symbol.repeat(length))
      continue
    }
    fields.push({ type, token })
    expression += textual ? '([\\p{L}\\p{M}\\p{N}.+−-]+)' : '([\\p{N}]{1,6})'
  }
  const match = new RegExp(`${expression}$`, 'iu').exec(normalizeInput(value, locale))
  if (!match)
    return undefined
  const parsed: DateTimeParts = {}
  fields.forEach(({ type }, index) => {
    parsed[type] = match[index + 1]
  })
  return parsed
}

function parseNumber(value: string | undefined, locale: string) {
  if (!value)
    return undefined
  const digits = new Intl.NumberFormat(locale, { useGrouping: false }).format(9876543210)
  const ascii = new Map([...digits].reverse().map((digit, index) => [digit, String(index)]))
  const parsed = Number([...value].map(character => ascii.get(character) ?? character).join(''))
  return Number.isFinite(parsed) ? parsed : undefined
}

function parseMonth(value: string | undefined, locale: string, year: number, era?: string, parseMonthText?: (value: string, year: number, era?: string) => number | undefined) {
  const numeric = parseNumber(value, locale)
  if (numeric !== undefined)
    return numeric
  return value ? parseMonthText?.(value, year, era) : undefined
}

function parseDayPeriod(value: string | undefined, locale: string) {
  if (!value)
    return undefined
  const labels = [0, 13].map((hour) => {
    const date = new Date(Date.UTC(2020, 0, 1, hour))
    return new Intl.DateTimeFormat(locale, { hour: 'numeric', hour12: true, timeZone: 'UTC' }).formatToParts(date).find(part => part.type === 'dayPeriod')?.value
  })
  const normalized = value.toLocaleLowerCase(locale)
  if (normalized === labels[0]?.toLocaleLowerCase(locale))
    return 'am'
  if (normalized === labels[1]?.toLocaleLowerCase(locale))
    return 'pm'
  return undefined
}

export function parseUi5DateTimeValue(value: string, pattern: string, locale: string, calendar = 'gregory', resolveDate?: (year: number, month: number, day: number, era?: string) => Date | undefined, parseMonthText?: (value: string, year: number, era?: string) => number | undefined) {
  if (!value.trim())
    return undefined
  let parsed: DateTimeParts | undefined
  const options = styleOptions(pattern)
  if (options) {
    const sample = new Date(Date.UTC(2006, 10, 22, 13, 45, 56))
    parsed = parseLocalizedParts(value, new Intl.DateTimeFormat(locale, { ...options, calendar, timeZone: 'UTC' }).formatToParts(sample), locale)
  }
  else {
    parsed = parsePattern(value, pattern, locale)
  }
  if (!parsed)
    return undefined

  let year = parseNumber(parsed.year, locale) ?? new Date().getFullYear()
  const month = parseMonth(parsed.month, locale, year, parsed.era, parseMonthText)
  const day = parseNumber(parsed.day, locale)
  if (parsed.year && parsed.year.length === 2)
    year += year < 50 ? 2000 : 1900
  if (!month || !day)
    return undefined
  const hourInput = parseNumber(parsed.hour, locale) ?? 0
  const minute = parseNumber(parsed.minute, locale) ?? 0
  const second = parseNumber(parsed.second, locale) ?? 0
  const millisecond = Number((parsed.fractionalSecond ?? '').padEnd(3, '0').slice(0, 3)) || 0
  const dayPeriod = parseDayPeriod(parsed.dayPeriod, locale)
  const hasTwelveHourPattern = pattern.includes('h') || pattern.includes('K') || (styleOptions(pattern) !== undefined && Boolean(parsed.dayPeriod))
  const hour = hasTwelveHourPattern
    ? (hourInput % 12) + (dayPeriod === 'pm' ? 12 : 0)
    : pattern.includes('k') && hourInput === 24 ? 0 : hourInput
  if (hour < 0 || hour > 23 || minute < 0 || minute > 59 || second < 0 || second > 59)
    return undefined

  const date = resolveDate?.(year, month, day, parsed.era)
  if (resolveDate && !date)
    return undefined
  const result = date ?? new Date(0)
  if (!date) {
    result.setUTCFullYear(year, month - 1, day)
    if (result.getUTCFullYear() !== year || result.getUTCMonth() !== month - 1 || result.getUTCDate() !== day)
      return undefined
  }
  result.setUTCHours(hour, minute, second, millisecond)
  return result
}

export function getUi5DateTimeTimePattern(pattern: string, locale: string) {
  const styles = styleOptions(pattern)
  if (styles) {
    const timeStyle = styles.timeStyle ?? styles.dateStyle ?? 'medium'
    return getUi5TimePickerPattern(timeStyle, locale)
  }
  if (pattern.includes('/'))
    return getUi5DateTimeTimePattern(pattern.split('/')[1] ?? pattern, locale)
  const tokens = tokenize(pattern)
  const timeIndexes = tokens.flatMap((token, index) => token.kind === 'field' && 'HhKkmsSaBb'.includes(token.symbol) ? [index] : [])
  const timePattern = timeIndexes.length
    ? tokens.slice(timeIndexes[0], timeIndexes.at(-1)! + 1).filter(token => token.kind === 'literal' || (token.kind === 'field' && 'HhKkmsSaBb'.includes(token.symbol))).map(token => token.kind === 'literal' ? token.value : token.symbol.repeat(token.length)).join('')
    : ''
  return /[HhKkms]/.test(timePattern) ? timePattern.trim() : getUi5TimePickerPattern('medium', locale)
}

export function getUi5DateTimePlaceholder(pattern: string, locale: string, calendar = 'gregory') {
  const styles = styleOptions(pattern)
  if (styles) {
    const sample = new Date(Date.UTC(2000, 10, 20, 10, 10, 10))
    const parts = new Intl.DateTimeFormat(locale, { ...styles, calendar, timeZone: 'UTC' }).formatToParts(sample)
    return parts.map((part) => {
      if (part.type === 'literal')
        return part.value
      if (part.type === 'year')
        return 'yyyy'
      if (part.type === 'month')
        return /\p{L}/u.test(part.value) ? 'MMM' : part.value.length > 1 ? 'MM' : 'M'
      if (part.type === 'day')
        return part.value.length > 1 ? 'dd' : 'd'
      if (part.type === 'hour')
        return part.value.length > 1 ? (parts.some(item => item.type === 'dayPeriod') ? 'hh' : 'HH') : (parts.some(item => item.type === 'dayPeriod') ? 'h' : 'H')
      if (part.type === 'minute')
        return 'mm'
      if (part.type === 'second')
        return 'ss'
      if (part.type === 'dayPeriod')
        return 'a'
      return part.value
    }).join('')
  }
  return tokenize(pattern).map((token) => {
    if (token.kind === 'literal')
      return token.value
    const { symbol, length } = token
    if ('yYuUr'.includes(symbol))
      return 'y'.repeat(length)
    if ('ML'.includes(symbol))
      return length >= 3 ? symbol.repeat(length) : symbol.repeat(length === 1 ? 1 : 2)
    if (symbol === 'd' || 'HhKkms'.includes(symbol))
      return symbol.repeat(length === 1 ? 1 : 2)
    if ('abB'.includes(symbol))
      return 'a'
    if (symbol === 'S')
      return 'S'.repeat(length)
    return symbol.repeat(length)
  }).join('')
}
