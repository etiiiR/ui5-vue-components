import type { Ui5DatePickerProps, Ui5DatePickerPublicApi } from './ui5DatePicker'

export interface Ui5DateRangeSelectionProps extends Ui5DatePickerProps {
  delimiter?: string
  secondDateValue?: Date | null
  /** @deprecated Use dateValue. */
  from?: Date | null
  /** @deprecated Use secondDateValue. */
  to?: Date | null
  startDate?: string
  endDate?: string
  /** Internal compatibility switch used by the Calendar high zoom editor. */
  singleField?: boolean
}

export interface Ui5DateRangeSelectionPublicApi extends Omit<Ui5DatePickerPublicApi, 'getValue' | 'setValue' | 'getDateValue' | 'setDateValue' | 'getMetadata'> {
  getValue: () => string
  setValue: (value: string) => Ui5DateRangeSelectionPublicApi
  getId: () => string
  getDomRef: (suffix?: string) => HTMLElement | null
  getFocusDomRef: () => HTMLInputElement | null
  getIdForLabel: () => string
  focus: (options?: FocusOptions) => void
  openBy: (domRef: HTMLElement) => void
  getDateValue: () => Date | null
  setDateValue: (value: Date | null) => Ui5DateRangeSelectionPublicApi
  getSecondDateValue: () => Date | null
  setSecondDateValue: (value: Date | null) => Ui5DateRangeSelectionPublicApi
  getDelimiter: () => string
  setDelimiter: (value: string) => Ui5DateRangeSelectionPublicApi
  /** @deprecated Use getDateValue. */
  getFrom: () => Date | null
  /** @deprecated Use setDateValue. */
  setFrom: (value: Date | null) => Ui5DateRangeSelectionPublicApi
  /** @deprecated Use getSecondDateValue. */
  getTo: () => Date | null
  /** @deprecated Use setSecondDateValue. */
  setTo: (value: Date | null) => Ui5DateRangeSelectionPublicApi
  getStartDate: () => string
  getEndDate: () => string
  getFormFormattedValue: () => string
  getFormValueProperty: () => 'value'
  getFormObservingProperties: () => ['value']
  getFormRenderAsControl: () => false
  getAccessibilityInfo: () => { role: 'textbox', type: string, description: string, focusable: boolean, enabled: boolean, editable: boolean }
  isValidValue: () => boolean
  getMetadata: () => typeof import('./ui5DateRangeSelectionMetadata').ui5DateRangeSelectionMetadata
}

const HYPHEN = '-'
const ENDASH = '–'
const EMDASH = '—'

function trimDelimiters(value: string, trims: string[]) {
  let result = value
  let i = 0
  while (i < trims.length) {
    const trim = trims[i]!
    if (trim && result.endsWith(trim)) {
      result = result.slice(0, result.length - trim.length)
      i = 0
      continue
    }
    i++
  }
  i = 0
  while (i < trims.length) {
    const trim = trims[i]!
    if (trim && result.startsWith(trim)) {
      result = result.slice(trim.length)
      i = 0
      continue
    }
    i++
  }
  return result
}

/** Port of sap.m.DateRangeSelection#_splitValueByDelimiter (1.153.0). */
export function splitUi5DateRangeValueByDelimiter(value: string, delimiter: string) {
  const dashes = [HYPHEN, ENDASH, EMDASH]
  if (delimiter && !dashes.includes(delimiter))
    return value.split(delimiter)
  for (const dash of dashes) {
    if (value.indexOf(dash) > 0)
      return value.split(dash)
  }
  return value ? value.split(' ') : []
}

/**
 * Port of the text splitting part of sap.m.DateRangeSelection#_parseValue (1.153.0).
 * Returns one entry for a single date, two for a range, or more when the value cannot be split.
 */
export function splitUi5DateRangeValue(rawValue: string, delimiter: string): string[] {
  if (!delimiter || !rawValue)
    return rawValue ? [rawValue] : []
  const value = trimDelimiters(rawValue.trim(), [delimiter, ' '])
  let parts = splitUi5DateRangeValueByDelimiter(value, delimiter)
  if (parts.length === 2) {
    if (parts[0]!.endsWith(' '))
      parts[0] = parts[0]!.slice(0, -1)
    if (parts[1]!.startsWith(' '))
      parts[1] = parts[1]!.slice(1)
  }
  else {
    const interval = value.split(` ${delimiter} `)
    if ((interval.length === 1 || interval.length % 2 === 0) && parts.length % 2 === 0)
      parts = [parts.slice(0, parts.length / 2).join(delimiter), parts.slice(parts.length / 2).join(delimiter)]
    else
      parts = interval
  }
  if (!value.includes(delimiter)) {
    const bySpace = value.split(' ')
    if (bySpace.length === 2)
      parts = bySpace
  }
  return parts.length === 1 ? [value] : parts
}

/** Locale interval delimiter used when `delimiter` is empty (CLDR intervalPattern between {0} and {1}). */
export function getUi5LocaleDateRangeDelimiter(locale: string) {
  try {
    const parts = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' }).formatRangeToParts(new Date(2006, 0, 1), new Date(2007, 1, 2))
    let literal = parts.find(part => part.source === 'shared' && part.type === 'literal')?.value ?? HYPHEN
    if (literal.length > 1) {
      if (literal.startsWith(' '))
        literal = literal.slice(1)
      if (literal.endsWith(' '))
        literal = literal.slice(0, -1)
    }
    return literal || HYPHEN
  }
  catch {
    return HYPHEN
  }
}
