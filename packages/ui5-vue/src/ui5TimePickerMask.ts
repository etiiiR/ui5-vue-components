import type { Ui5MaskInputRule } from './ui5MaskInput'
import { ui5LocaleChunkVersion } from '@ui5-vue/core/ui5LazyLocaleMap'
import { tokenizeUi5Mask } from './ui5MaskInput'
import { ui5TimeFormatLocaleData } from './ui5TimeFormatLocaleData'

/**
 * Port of the private `TimeSemanticMaskHelper` from `sap/m/TimePicker.js`
 * (OpenUI5 1.153). It derives the input mask, mask rules and the
 * "smart" per-character replacement used while typing into a TimePicker.
 *
 * Locale data (style patterns and abbreviated day periods) comes from the
 * pinned UI5 1.153 CLDR bundles, so no UI5 runtime is needed.
 */

export type Ui5TimePickerDayPeriodKey = 'am' | 'pm'

export interface Ui5TimePickerMaskDefinition {
  /** MaskInput mask, e.g. `h9:59` for `HH:mm` or `h9:59 AB` for `hh:mm a`. */
  mask: string
  /** Rules generated for the semantic mask (hours, minutes/seconds, day period). */
  rules: Ui5MaskInputRule[]
}

interface SemanticMaskInfo extends Ui5TimePickerMaskDefinition {
  leadingChar: string
  alternativeLeadingChar: string
  is24Hour: boolean
  amPmValues: [string, string]
  amPmMaxLength: number
}

const TIME_STYLES = new Set(['short', 'medium', 'long', 'full'])
/** UI5 MaskInput registers `9` -> `[0-9]` as a default rule; the semantic mask relies on it. */
export const ui5TimePickerDigitRule: Readonly<Ui5MaskInputRule> = Object.freeze({ maskFormatSymbol: '9', regex: '[0-9]' })

const patternCache = new Map<string, string>()
const dayPeriodCache = new Map<string, [string, string]>()
const maskCache = new Map<string, SemanticMaskInfo>()

function cacheKey(...parts: Array<string | undefined>) {
  // The locale data loads per language (ui5LazyLocaleMap): a fallback cached before the language arrived must not stick.
  return [ui5LocaleChunkVersion(), ...parts.map(part => part ?? '')].join('\u0000')
}

interface TimeFormatLocaleData {
  timeFormats: Record<'short' | 'medium' | 'long' | 'full', string>
  dayPeriods: readonly [string, string]
}

/** UI5 `Locale` language aliases relevant for CLDR bundle lookup. */
const LOCALE_ALIASES: Record<string, string> = { zh: 'zh_CN', zh_Hans: 'zh_CN', zh_Hant: 'zh_TW', no: 'nb', iw: 'he', in: 'id', sh: 'sr_Latn' }

/** Resolves a locale to its UI5 CLDR bundle, falling back like `LocaleData` to `en`. */
function getTimeFormatLocaleData(locale: string): TimeFormatLocaleData {
  const localeData = ui5TimeFormatLocaleData as unknown as Record<string, TimeFormatLocaleData | undefined>
  const parts = locale.replaceAll('_', '-').split('-').map((part, index) => {
    if (index === 0)
      return part.toLowerCase()
    return part.length === 4 ? `${part[0]!.toUpperCase()}${part.slice(1).toLowerCase()}` : part.toUpperCase()
  })
  for (let length = parts.length; length > 0; length--) {
    const key = parts.slice(0, length).join('_')
    const data = localeData[key] ?? localeData[LOCALE_ALIASES[key] ?? '']
    if (data)
      return data
  }
  return localeData.en!
}

/**
 * Returns the CLDR time pattern for a UI5 style (`short`, `medium`, `long`,
 * `full`) or the given pattern unchanged.
 */
export function getUi5TimePickerPattern(displayFormat: string | null | undefined, locale?: string): string {
  const format = displayFormat || 'medium'
  if (!TIME_STYLES.has(format))
    return format
  const key = cacheKey(format, locale)
  const cached = patternCache.get(key)
  if (cached !== undefined)
    return cached
  // Without an explicit locale the TimePicker uses the neutral CLDR root patterns.
  const pattern = locale
    ? getTimeFormatLocaleData(locale).timeFormats[format as 'short' | 'medium' | 'long' | 'full']
    : format === 'short' ? 'HH:mm' : 'HH:mm:ss'
  patternCache.set(key, pattern)
  return pattern
}

function getDayPeriods(locale: string | undefined): [string, string] {
  const key = cacheKey(locale)
  const cached = dayPeriodCache.get(key)
  if (cached)
    return cached
  const periods: [string, string] = locale ? [...getTimeFormatLocaleData(locale).dayPeriods] : ['AM', 'PM']
  dayPeriodCache.set(key, periods)
  return periods
}

/** Abbreviated CLDR day period (`LocaleData#getDayPeriods("abbreviated")`). */
export function getUi5TimePickerDayPeriod(locale: string | undefined, period: Ui5TimePickerDayPeriodKey): string | undefined {
  return getDayPeriods(locale)[period === 'am' ? 0 : 1]
}

function escapeCharClass(char: string) {
  return /[\\\]^-]/.test(char) ? `\\${char}` : char
}

function buildSemanticMask(displayFormat: string | null | undefined, locale: string | undefined): SemanticMaskInfo {
  const key = cacheKey(displayFormat ?? undefined, locale)
  const cached = maskCache.get(key)
  if (cached)
    return cached

  const pattern = getUi5TimePickerPattern(displayFormat, locale)
  let mask = pattern
    .replace(/hh/gi, 'h')
    .replace(/h(?!')/gi, 'h9')
    .replace(/'h(?=')/gi, '\'^h')

  const originalAmPm = getDayPeriods(locale)
  const amPmMaxLength = Math.max(originalAmPm[0].length, originalAmPm[1].length)
  const amPmValues = originalAmPm.map(value => value.padEnd(amPmMaxLength, ' ')) as [string, string]
  const is24Hour = pattern.includes('H')
  const leadingZero = pattern.includes('HH') || pattern.includes('hh')
  const leadingRegexChar = leadingZero ? '0' : '\\s'

  const rules: Ui5MaskInputRule[] = [
    { maskFormatSymbol: 'h', regex: is24Hour ? `[${leadingRegexChar}012]` : `[${leadingRegexChar}1]` },
    { maskFormatSymbol: '5', regex: '[0-5]' },
  ]

  mask = mask
    .replace(/'mm(?=')/g, '\'^mm')
    .replace(/mm(?!')/g, '59')
    .replace(/'ss(?=')/g, '\'^ss')
    .replace(/ss(?!')/g, '59')
    .replace(/'/g, '')

  if (mask.includes('a')) {
    let symbolCode = 65 // Capital letters are unused by the mask up to this point.
    let amPmSymbols = ''
    for (let index = 0; index < amPmMaxLength; index++) {
      const amChar = amPmValues[0][index]
      const pmChar = amPmValues[1][index]
      let allowed = amChar ? escapeCharClass(amChar) : '\\s'
      if (pmChar !== amChar)
        allowed += pmChar ? escapeCharClass(pmChar) : '\\s'
      const symbol = String.fromCharCode(symbolCode++)
      amPmSymbols += symbol
      rules.push({ maskFormatSymbol: symbol, regex: `[${allowed}]` })
    }
    mask = mask.replace(/a/g, amPmSymbols)
  }

  const info: SemanticMaskInfo = {
    mask,
    rules,
    leadingChar: leadingZero ? '0' : ' ',
    alternativeLeadingChar: leadingZero ? ' ' : '0',
    is24Hour,
    amPmValues,
    amPmMaxLength,
  }
  maskCache.set(key, info)
  return info
}

/**
 * Creates the semantic TimePicker mask. Rules are fresh objects per call so
 * consumers may mutate or destroy them without affecting the shared cache.
 */
export function createUi5TimePickerMask(displayFormat: string | null | undefined, locale?: string): Ui5TimePickerMaskDefinition {
  const { mask, rules } = buildSemanticMask(displayFormat, locale)
  return { mask, rules: rules.map(rule => ({ ...rule })) }
}

/** Adds the MaskInput default `9` digit rule when no rule overrides that symbol. */
export function withUi5TimePickerDigitRule(rules: readonly Ui5MaskInputRule[]): Ui5MaskInputRule[] {
  return rules.some(rule => (rule.getMaskFormatSymbol?.() ?? rule.maskFormatSymbol) === '9')
    ? [...rules]
    : [...rules, ui5TimePickerDigitRule]
}

function generateValues(start: number, end: number, leadingChar: string) {
  const values: string[] = []
  for (let value = start; value <= end; value++)
    values.push(value < 10 ? `${leadingChar}${value}` : String(value))
  return values
}

const MINUTE_SECOND_VALUES = generateValues(0, 59, '0')

/**
 * Normalizes typed text against the semantic TimePicker mask, applying
 * UI5's `TimeSemanticMaskHelper#replaceChar` completions (leading zeroes,
 * hour validation, and day-period prefix completion).
 */
export function normalizeUi5TimePickerValue(
  value: string,
  displayFormat: string | null | undefined,
  mask: string | null | undefined,
  rules: readonly Ui5MaskInputRule[],
  placeholder: string,
  locale?: string,
  support2400 = false,
): string {
  if (!mask || !value)
    return value

  const info = buildSemanticMask(displayFormat, locale)
  const tokens = tokenizeUi5Mask(mask, withUi5TimePickerDigitRule(rules))
  const output = tokens.map(token => token.kind === 'rule' ? placeholder : token.value)
  const isRule = (index: number) => tokens[index]?.kind === 'rule'
  const ruleAccepts = (char: string, index: number) => Boolean(tokens[index]?.kind === 'rule' && tokens[index]!.regex?.test(char))
  const nextRuleIndex = (from: number) => {
    let index = from
    while (index < tokens.length && !isRule(index))
      index++
    return index
  }
  const ruleIndexOf = (symbol: string, occurrence = 0) => {
    let seen = 0
    for (const [index, token] of tokens.entries()) {
      if (token.kind === 'rule' && token.value === symbol && seen++ === occurrence)
        return index
    }
    return -1
  }

  // Semantic indexes are only meaningful when the semantic mask is active.
  const semantic = mask === info.mask
  const hour1 = semantic ? ruleIndexOf('h') : -1
  const hour2 = hour1 !== -1 ? hour1 + 1 : -1
  const pattern = getUi5TimePickerPattern(displayFormat, locale).replace(/'(?:''|[^'])*'/g, match => ' '.repeat(match.length))
  const minutePatternIndex = pattern.indexOf('mm')
  const secondPatternIndex = pattern.indexOf('ss')
  const minuteFirst = minutePatternIndex !== -1 && (secondPatternIndex === -1 || minutePatternIndex < secondPatternIndex)
  const minute1 = semantic && minutePatternIndex !== -1 ? ruleIndexOf('5', minuteFirst ? 0 : 1) : -1
  const second1 = semantic && secondPatternIndex !== -1 ? ruleIndexOf('5', minuteFirst ? 1 : 0) : -1
  const amPm1 = semantic && info.rules.length > 2 ? ruleIndexOf('A') : -1
  const afterAmPm = amPm1 !== -1 ? amPm1 + info.amPmMaxLength : -1
  const allowedHours = info.is24Hour
    ? generateValues(0, support2400 ? 24 : 23, info.leadingChar)
    : generateValues(1, 12, info.leadingChar)
  const [amValue, pmValue] = info.amPmValues

  function replaceChar(char: string, position: number): string {
    const amPmOffset = position - amPm1
    if (position === hour1 && info.alternativeLeadingChar === char)
      return allowedHours.includes(info.leadingChar + char) ? info.leadingChar + char : info.leadingChar
    if (position === hour1 && !ruleAccepts(char, position) && allowedHours.includes(info.leadingChar + char))
      return info.leadingChar + char
    if (position === hour2 && output[hour1] === placeholder) {
      output[hour1] = info.leadingChar
      return char
    }
    if (position === hour2 && !allowedHours.includes(output[hour1] + char))
      return ''
    if ((position === minute1 || position === second1) && !ruleAccepts(char, position) && MINUTE_SECOND_VALUES.includes(`0${char}`))
      return `0${char}`
    if (amPm1 !== -1 && amPmOffset >= 0 && position < afterAmPm) {
      const currentBefore = output.slice(amPm1, position).join('')
      const amBefore = amValue.slice(0, amPmOffset)
      const pmBefore = pmValue.slice(0, amPmOffset)
      const amRemaining = amValue.slice(amPmOffset)
      const pmRemaining = pmValue.slice(amPmOffset)
      let shared = ''
      let index = amPmOffset
      for (; index < info.amPmMaxLength && amValue[index] === pmValue[index]; index++)
        shared += amValue[index]
      if (index === info.amPmMaxLength || index !== amPmOffset)
        return shared
      if (amBefore !== pmBefore) {
        if (currentBefore === amBefore)
          return amRemaining
        if (currentBefore === pmBefore)
          return pmRemaining
        return char
      }
      const lowerChar = char.toLowerCase()
      if (amValue[amPmOffset]?.toLowerCase() === lowerChar && amValue === currentBefore + amRemaining)
        return amRemaining
      if (pmValue[amPmOffset]?.toLowerCase() === lowerChar && pmValue === currentBefore + pmRemaining)
        return pmRemaining
      return char
    }
    return char
  }

  let position = 0
  for (const char of value) {
    if (position >= tokens.length)
      break
    if (!isRule(position)) {
      if (char === tokens[position]!.value) {
        position++
        continue
      }
      position = nextRuleIndex(position)
      if (position >= tokens.length)
        break
    }
    if (char === placeholder) {
      output[position] = placeholder
      position = nextRuleIndex(position + 1)
      continue
    }
    const replacement = replaceChar(char, position)
    if (!replacement || !ruleAccepts(replacement[0]!, position))
      continue
    let target = position
    for (const replacementChar of replacement) {
      target = nextRuleIndex(target)
      if (target >= tokens.length || !ruleAccepts(replacementChar, target))
        break
      output[target] = replacementChar
      target++
    }
    position = nextRuleIndex(target)
  }

  return output.join('')
}
