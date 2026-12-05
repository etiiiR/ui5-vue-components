import { getUi5FilterBarMessage } from './ui5FilterBarMessages'
import { ui5PeriodDateFormatLocaleData } from './ui5PeriodDateFormatLocaleData'

/**
 * sap.ui.comp.odata.PeriodDateFormat with the FiscalFormat / CalendarFormat symbols and the sap.ui.comp.odata.type
 * FiscalDate / CalendarDate value formats: fiscal and calendar period values ("2024001") shown in the locale's "yM"
 * order ("001/2024" in English).
 */
export type Ui5FiscalType = 'IsFiscalYear' | 'IsFiscalPeriod' | 'IsFiscalYearPeriod' | 'IsFiscalQuarter' | 'IsFiscalYearQuarter' | 'IsFiscalWeek' | 'IsFiscalYearWeek' | 'IsDayOfFiscalYear'
export type Ui5CalendarType = 'IsCalendarYear' | 'IsCalendarWeek' | 'IsCalendarMonth' | 'IsCalendarQuarter' | 'IsCalendarYearWeek' | 'IsCalendarYearMonth' | 'IsCalendarYearQuarter'
export type Ui5PeriodDateType = Ui5FiscalType | Ui5CalendarType

/** FiscalMetadata.aAnnotations (in their order). */
export const UI5_FISCAL_TYPES: readonly Ui5FiscalType[] = ['IsFiscalYear', 'IsFiscalPeriod', 'IsFiscalYearPeriod', 'IsFiscalQuarter', 'IsFiscalYearQuarter', 'IsFiscalWeek', 'IsFiscalYearWeek', 'IsDayOfFiscalYear']
/** CalendarMetadata annotations. */
export const UI5_CALENDAR_TYPES: readonly Ui5CalendarType[] = ['IsCalendarYear', 'IsCalendarWeek', 'IsCalendarMonth', 'IsCalendarQuarter', 'IsCalendarYearWeek', 'IsCalendarYearMonth', 'IsCalendarYearQuarter']

/** FiscalDate.FiscalDateFormatter / CalendarDate.CalendarDateFormatter */
const valueFormats: Record<Ui5PeriodDateType, string> = {
  IsFiscalYear: 'YYYY',
  IsFiscalPeriod: 'PPP',
  IsFiscalYearPeriod: 'YYYYPPP',
  IsFiscalQuarter: 'Q',
  IsFiscalYearQuarter: 'YYYYQ',
  IsFiscalWeek: 'WW',
  IsFiscalYearWeek: 'YYYYWW',
  IsDayOfFiscalYear: 'd',
  IsCalendarYear: 'YYYY',
  IsCalendarWeek: 'WW',
  IsCalendarMonth: 'MM',
  IsCalendarQuarter: 'Q',
  IsCalendarYearWeek: 'YYYYWW',
  IsCalendarYearMonth: 'YYYYMM',
  IsCalendarYearQuarter: 'YYYYQ',
}

interface SymbolPatterns { format: RegExp, parse: RegExp }
const year: SymbolPatterns = { format: /[1-9]\d{3}/, parse: /\d{1,4}/ }
const quarter: SymbolPatterns = { format: /[1-4]/, parse: /[1-4]/ }
/** FiscalFormat.oSymbols */
const fiscalSymbols: Record<string, SymbolPatterns> = {
  y: year,
  Y: year,
  P: { format: /\d{3}/, parse: /\d{1,3}/ },
  W: { format: /0[1-9]|[1-4]\d|5[0-3]/, parse: /\d{1,2}/ },
  d: { format: /371|370|3[0-6]\d|[12]\d{2}|[1-9]\d|[1-9]/, parse: /[1-9]/ },
  Q: quarter,
  q: quarter,
}
/** CalendarFormat.oSymbols */
const calendarSymbols: Record<string, SymbolPatterns> = {
  y: year,
  Y: year,
  M: { format: /0[1-9]|1[0-2]/, parse: /\d{1,2}/ },
  W: { format: /0[1-9]|[1-4]\d|5[0-3]/, parse: /\d{1,2}/ },
  Q: quarter,
  q: quarter,
}

interface PatternPart { symbol?: string, digits: number, value?: string }

function localePattern(locale: string) {
  const normalized = locale.replaceAll('-', '_')
  const [language, region] = normalized.split('_')
  return ui5PeriodDateFormatLocaleData[`${language?.toLowerCase()}_${region?.toUpperCase()}`]
    ?? ui5PeriodDateFormatLocaleData[language?.toLowerCase() ?? '']
    ?? ui5PeriodDateFormatLocaleData.en!
}

/** PeriodDateFormat#parseCldrDatePattern */
function parsePattern(pattern: string, symbols: Record<string, SymbolPatterns>): PatternPart[] {
  const parts: PatternPart[] = []
  let previous = ''
  for (const char of pattern) {
    if (char === previous) {
      parts.at(-1)!.digits++
      continue
    }
    parts.push(symbols[char] ? { symbol: char, digits: 1 } : { value: char, digits: 1 })
    previous = char
  }
  return parts
}

/** PeriodDateFormat.parseYear: a two- or three-digit year in the current century window. */
function parseYear(text: string) {
  let value = Number.parseInt(text, 10)
  const current = new Date().getUTCFullYear()
  const century = Math.floor(current / 100)
  const difference = century * 100 + value - current
  if (text.length === 3)
    value += Math.floor((century - 1) / 10) * 1000
  else if (difference < -70)
    value += (century + 1) * 100
  else if (difference < 30)
    value += century * 100
  else
    value += (century - 1) * 100
  return String(value)
}

export interface Ui5PeriodDateFormat {
  /** The display pattern ("PPP/YYYY"; empty for a single part). */
  pattern: string
  format: (value: string | null | undefined) => string
  /** The value of a display text, or the text when it does not match. */
  parse: (text: string) => string | null
  validate: (value: string) => boolean
  /** FISCAL_VALIDATION_FAILS / CALENDAR_VALIDATION_FAILS with the example value of the type. */
  errorMessage: () => string
}

/** PeriodDateFormat for a fiscal or calendar annotation type in a locale. */
export function createUi5PeriodDateFormat(type: Ui5PeriodDateType, locale: string): Ui5PeriodDateFormat {
  const fiscal = type.startsWith('IsFiscal') || type === 'IsDayOfFiscalYear'
  const symbols = fiscal ? fiscalSymbols : calendarSymbols
  const valueFormat = valueFormats[type]
  // Two parts use the locale's "yM" order with the year and the period symbols of the value format.
  let pattern = valueFormat
  if (valueFormat.length > 4) {
    const yearPart = valueFormat.slice(0, valueFormat.lastIndexOf('Y') + 1)
    const periodPart = valueFormat.slice(valueFormat.lastIndexOf('Y') + 1)
    // PeriodDateFormat: the CJK characters of the pattern are removed.
    pattern = localePattern(locale).replace(/[\u4E00-\u9FAF\u3000-\u303F\u3040-\u309F\u30A0-\u30FF\uFF00-\uFFEF]+/g, '').replace(/y+/i, yearPart).replace(/m+/i, periodPart)
  }
  const parts = parsePattern(pattern, symbols)
  const symbolParts = parts.filter(part => part.symbol)
  const isYear = (part: PatternPart) => part.symbol === 'y' || part.symbol === 'Y'
  const ordered = [...symbolParts.filter(isYear), ...symbolParts.filter(part => !isYear(part))]
  const valueRegex = new RegExp(`^${ordered.map(part => `(${symbols[part.symbol!]!.format.source})`).join('')}$`)
  const validationRegex = new RegExp(`^(${ordered.map(part => symbols[part.symbol!]!.format.source).join(')(')})$`)
  const parseRegex = new RegExp(`^${parts.map(part => part.symbol ? `(${symbols[part.symbol]!.parse.source})` : '\\D+?').join('')}$`)
  const result: Ui5PeriodDateFormat = {
    pattern: parts.length > 1 ? pattern : '',
    format(value) {
      if (typeof value !== 'string')
        return ''
      const match = valueRegex.exec(value)
      if (!match || parts.length < 2)
        return value
      // The value holds the year first, then the period.
      const groups = new Map(ordered.map((part, index) => [part, match[index + 1]!]))
      return parts.map(part => part.symbol ? groups.get(part)! : part.value).join('')
    },
    parse(text) {
      if (!text)
        return null
      const match = parseRegex.exec(text)
      if (!match)
        return text
      const groups = symbolParts.map((part, index) => {
        const group = match[index + 1]!
        if (group.length >= part.digits)
          return group
        return isYear(part) ? parseYear(group) : group.padStart(part.digits, '0')
      })
      const years = groups.filter((_, index) => isYear(symbolParts[index]!))
      return [...years, ...groups.filter((_, index) => !isYear(symbolParts[index]!))].join('')
    },
    validate: value => validationRegex.test(value),
    errorMessage() {
      const fullYear = String(new Date().getFullYear())
      const examples: Record<Ui5PeriodDateType, string> = {
        IsFiscalYear: fullYear,
        IsFiscalPeriod: '001',
        IsFiscalYearPeriod: `${fullYear}001`,
        IsFiscalQuarter: '1',
        IsFiscalYearQuarter: `${fullYear}1`,
        IsFiscalWeek: '01',
        IsFiscalYearWeek: `${fullYear}01`,
        IsDayOfFiscalYear: '1',
        IsCalendarYear: fullYear,
        IsCalendarWeek: '01',
        IsCalendarMonth: '01',
        IsCalendarQuarter: '1',
        IsCalendarYearWeek: `${fullYear}01`,
        IsCalendarYearMonth: `${fullYear}01`,
        IsCalendarYearQuarter: `${fullYear}1`,
      }
      return getUi5FilterBarMessage(fiscal ? 'FISCAL_VALIDATION_FAILS' : 'CALENDAR_VALIDATION_FAILS', locale).replace('{0}', result.format(examples[type]))
    },
  }
  return result
}

/** The display placeholder of a period type (FilterProvider: the PeriodDateFormat pattern). */
export function ui5PeriodDatePlaceholder(type: Ui5PeriodDateType, locale: string) {
  return createUi5PeriodDateFormat(type, locale).pattern
}
