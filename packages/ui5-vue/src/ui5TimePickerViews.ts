export type Ui5TimePickerClockPart = 'hour' | 'minute' | 'second'

export interface Ui5TimePickerViewTime {
  hour: number
  minute: number
  second: number
}

/** Parses `HH:mm[:ss]` (the 24-hour value format of the views); invalid text gives midnight. */
export function ui5ParseTimePickerViewValue(value: string | undefined, support2400 = false): Ui5TimePickerViewTime {
  const match = /^(\d{1,2}):(\d{2})(?::(\d{2}))?$/.exec((value ?? '').trim())
  if (!match)
    return { hour: 0, minute: 0, second: 0 }
  if (support2400 && Number(match[1]) === 24)
    return { hour: 24, minute: 0, second: 0 }
  return { hour: Math.min(23, Number(match[1])), minute: Math.min(59, Number(match[2])), second: Math.min(59, Number(match[3] ?? 0)) }
}

/** TimePickerClock#modifyValue: Up / Down move to the next / previous multiple of `step`, wrapping within 0..max. */
export function ui5TimePickerStepValue(value: number, step: number, max: number, increase: boolean): number {
  const size = Math.max(1, step)
  if (value % size !== 0)
    return increase ? Math.min(max, Math.ceil(value / size) * size) % (max + 1) : Math.floor(value / size) * size
  const next = value + (increase ? size : -size)
  if (next > max)
    return 0
  if (next < 0)
    return Math.floor(max / size) * size
  return next
}

/** A dial value snapped to the nearest multiple of `step` (wrapping 60 to 0). */
export function ui5TimePickerSnapToStep(value: number, step: number, modulo: number): number {
  const size = Math.max(1, step)
  return (Math.round(value / size) * size) % modulo
}

export function ui5FormatTimePickerViewValue(time: Ui5TimePickerViewTime, withSeconds: boolean): string {
  const two = (value: number) => String(value).padStart(2, '0')
  return `${two(time.hour)}:${two(time.minute)}${withSeconds ? `:${two(time.second)}` : ''}`
}

/** The dial positions of a clock: hours every 15 degrees (labels on the even hours), minutes / seconds every 6 degrees (labels every 5). */
export function ui5TimePickerClockItems(part: Ui5TimePickerClockPart, support2400 = false): Array<{ degrees: number, label: string | null }> {
  if (part === 'hour') {
    return Array.from({ length: 24 }, (_, index) => {
      const hour = index + 1
      const degrees = hour * 15
      // TimePickerClock lastItemReplacement: the top item shows 0, or 24 with support2400.
      return { degrees, label: hour % 2 === 0 ? String(hour === 24 && !support2400 ? 0 : hour) : null }
    })
  }
  return Array.from({ length: 60 }, (_, index) => {
    const value = index + 1
    return { degrees: value * 6, label: value % 5 === 0 ? String(value === 60 ? 0 : value) : null }
  })
}

/** The degrees of the selected value on its dial (hours: 15 per hour, minutes and seconds: 6). */
export function ui5TimePickerClockDegrees(part: Ui5TimePickerClockPart, value: number): number {
  const degrees = value * (part === 'hour' ? 15 : 6)
  return degrees === 0 ? 360 : degrees
}

/** The value for a pointer angle (clockwise degrees from twelve o'clock) on the dial of `part`. */
export function ui5TimePickerClockValueAt(part: Ui5TimePickerClockPart, angle: number): number {
  const normalized = ((angle % 360) + 360) % 360
  const step = part === 'hour' ? 15 : 6
  const value = Math.round(normalized / step)
  return part === 'hour' ? value % 24 : value % 60
}

/** The 12-hour clock face of a 24-hour value: the hour 1 to 12 and whether it is PM. */
export function ui5TimePickerTo12Hour(hour: number): { hour: number, pm: boolean } {
  return { hour: hour % 12 || 12, pm: hour >= 12 }
}

/** The 24-hour value of a 12-hour face (12 AM is 0, 12 PM is 12). */
export function ui5TimePickerFrom12Hour(hour: number, pm: boolean): number {
  return (hour % 12) + (pm ? 12 : 0)
}

/** The dial items of the 12-hour hours clock: every 6 degrees, labels 1 to 12 every 30 degrees (12 at the top). */
export function ui5TimePickerClockItems12(): Array<{ degrees: number, label: string | null }> {
  return Array.from({ length: 60 }, (_, index) => {
    const degrees = (index + 1) * 6
    return { degrees, label: degrees % 30 === 0 ? String(degrees / 30) : null }
  })
}

/** The pointer angle on the 12-hour hours dial (clockwise degrees from twelve o'clock) as an hour 1 to 12. */
export function ui5TimePickerClockHour12At(angle: number): number {
  const normalized = ((angle % 360) + 360) % 360
  return Math.round(normalized / 30) % 12 || 12
}

/**
 * What a display format pattern (`HH:mm:ss`, `hh:mm a`, `H:mm`, `h:mm:ss a`) means for the views: the 12-hour face when the pattern has
 * a 12-hour hour (`h` / `K`) or the day period (`a` / `B`), and the seconds when it has an `s`. Quoted literals are ignored.
 */
export function ui5TimePickerFormatFlags(pattern: string | undefined): { hours12: boolean, showSeconds: boolean } {
  if (!pattern)
    return { hours12: false, showSeconds: true }
  const symbols = pattern.replace(/'[^']*'/g, '')
  return { hours12: /[hKaB]/.test(symbols), showSeconds: /s/.test(symbols) }
}

/** The locale's abbreviated day periods (LocaleData#getDayPeriods), e.g. ['AM', 'PM'] for en and ['vorm.', 'nachm.'] where CLDR has them. */
export function ui5TimePickerDayPeriods(locale: string | undefined): [string, string] {
  try {
    const formatter = new Intl.DateTimeFormat(locale || undefined, { hour: 'numeric', hour12: true, timeZone: 'UTC' })
    const period = (hour: number) => formatter.formatToParts(new Date(Date.UTC(2020, 0, 1, hour))).find(part => part.type === 'dayPeriod')?.value
    return [period(1) || 'AM', period(13) || 'PM']
  }
  catch {
    return ['AM', 'PM']
  }
}

type Ui5TimePatternToken = { kind: 'field', symbol: string, width: number } | { kind: 'literal', text: string }
/** Splits a CLDR time pattern (`HH:mm:ss`, `h:mm a`, `'at' H.mm`) into fields and literals. */
function tokenizeUi5TimePattern(pattern: string): Ui5TimePatternToken[] {
  const tokens: Ui5TimePatternToken[] = []
  for (let index = 0; index < pattern.length;) {
    const char = pattern[index]!
    if (char === '\'') {
      const end = pattern.indexOf('\'', index + 1)
      const text = pattern.slice(index + 1, end < 0 ? pattern.length : end)
      tokens.push({ kind: 'literal', text: text || '\'' })
      index = end < 0 ? pattern.length : end + 1
    }
    else if (/[HhKkmsa]/.test(char)) {
      let width = 1
      while (pattern[index + width] === char)
        width++
      tokens.push({ kind: 'field', symbol: char, width })
      index += width
    }
    else {
      tokens.push({ kind: 'literal', text: char })
      index++
    }
  }
  return tokens
}

/** Formats a time with a CLDR pattern (sap.ui.core.format.DateFormat time fields: H, HH, h, hh, k, K, m, s, a). */
export function ui5FormatTimeByPattern(time: Ui5TimePickerViewTime, pattern: string, dayPeriods: [string, string] = ['AM', 'PM']): string {
  return tokenizeUi5TimePattern(pattern).map((token) => {
    if (token.kind === 'literal')
      return token.text
    const pad = (value: number) => String(value).padStart(token.width, '0')
    switch (token.symbol) {
      case 'H': return pad(time.hour)
      case 'k': return pad(time.hour === 0 ? 24 : time.hour)
      case 'h': return pad(time.hour % 12 === 0 ? 12 : time.hour % 12)
      case 'K': return pad(time.hour % 12)
      case 'm': return pad(time.minute)
      case 's': return pad(time.second)
      default: return time.hour < 12 ? dayPeriods[0] : dayPeriods[1]
    }
  }).join('')
}

/** Parses a value written with a CLDR time pattern; returns null when it does not match. */
export function ui5ParseTimeByPattern(value: string, pattern: string, dayPeriods: [string, string] = ['AM', 'PM']): Ui5TimePickerViewTime | null {
  const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const tokens = tokenizeUi5TimePattern(pattern)
  const source = tokens.map(token => token.kind === 'literal'
    ? escape(token.text)
    : token.symbol === 'a' ? `(${escape(dayPeriods[0])}|${escape(dayPeriods[1])})` : `(\\d{${token.width === 1 ? '1,2' : token.width}})`).join('')
  const match = new RegExp(`^${source}$`, 'i').exec(value.trim())
  if (!match)
    return null
  let hour = 0
  let minute = 0
  let second = 0
  let pm: boolean | undefined
  let twelveHour = false
  tokens.filter(token => token.kind === 'field').forEach((token, index) => {
    const raw = match[index + 1]!
    const number = Number(raw)
    const symbol = (token as { symbol: string }).symbol
    if (symbol === 'a') {
      pm = raw.toLowerCase() === dayPeriods[1].toLowerCase()
      return
    }
    if (symbol === 'h' || symbol === 'K')
      twelveHour = true
    if (symbol === 'm')
      minute = number
    else if (symbol === 's')
      second = number
    else
      hour = symbol === 'k' && number === 24 ? 0 : symbol === 'h' ? number % 12 : number
  })
  if (twelveHour && pm)
    hour += 12
  if (hour > 23 || minute > 59 || second > 59)
    return null
  return { hour, minute, second }
}
