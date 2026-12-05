<script setup lang="ts">
import type { Ui5CalendarDateRange, Ui5CalendarDateTypeRange, Ui5CalendarPublicApi } from './ui5Calendar'
import type { Ui5DatePickerLiveChangeEvent, Ui5DatePickerNavigateEvent } from './ui5DatePicker'
import type { Ui5DateRangeSelectionProps, Ui5DateRangeSelectionPublicApi } from './ui5DateRangeSelection'
import type { Ui5InputBasePublicApi } from './ui5InputBase'
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, ref, shallowReactive, useId, watch } from 'vue'
import Ui5Button from './Ui5Button.vue'
import { getUi5LocaleWeekInfo } from './ui5Calendar'
import Ui5Calendar from './Ui5Calendar.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import Ui5DatePicker from './Ui5DatePicker.vue'
import { getUi5DatePickerFooterLabels } from './ui5DatePickerMessages'
import { getUi5DatePickerPopoverMessage } from './ui5DatePickerPopoverMessages'
import { getUi5DateRangeSelectionAccessibilityType, getUi5DateRangeSelectionPopoverName } from './ui5DateRangeSelectionAccessibilityMessages'
import { ui5DateRangeSelectionMetadata } from './ui5DateRangeSelectionMetadata'

import { isUi5PhoneDevice } from './ui5Device'
import { getTooltipText } from './ui5ElementTooltip'
import { sapIconRegistry } from './ui5IconRegistry'
import Ui5InputBase from './Ui5InputBase.vue'
import { getUi5InputBaseMessage } from './ui5InputBaseMessages'
import { ui5InputBaseMetadata } from './ui5InputBaseMetadata'

interface Ui5DateIntervalType {
  isA?: (name: string) => boolean
  getName?: () => string
  getFormatOptions?: () => { UTC?: boolean, source?: { pattern?: string }, format?: string } | undefined
  parseValue?: (value: string, sourceType: string) => unknown
  formatValue?: (value: unknown, targetType: string) => unknown
  oFormatOptions?: { UTC?: boolean, source?: { pattern?: string }, format?: string }
  oInputFormat?: { parse?: (value: string) => unknown, format?: (value: Date) => string }
}

interface Ui5ValueBinding {
  getType?: () => Ui5DateIntervalType | undefined
  getBindingInfo?: () => { type?: Ui5DateIntervalType } | undefined
}

type ManagedDateRangeApi = Omit<Ui5DateRangeSelectionPublicApi, 'getBinding'> & {
  getBinding?: (name: string) => Ui5ValueBinding | undefined
}

const props = withDefaults(defineProps<Ui5DateRangeSelectionProps>(), {
  modelValue: '',
  delimiter: '-',
  enabled: true,
  editable: true,
  showValueStateMessage: true,
  visible: true,
  required: false,
  singleField: true,
  showFooter: false,
})
const emit = defineEmits<{
  'update:modelValue': [value: string]
  'input': [value: string, event: Event]
  'liveChange': [event: Ui5DatePickerLiveChangeEvent]
  'change': [value: string, valid: boolean, event?: Event, from?: Date | null, to?: Date | null]
  'open': []
  'close': []
  'update:startDate': [value: string]
  'update:endDate': [value: string]
  'update:dateValue': [value: Date | null]
  'update:secondDateValue': [value: Date | null]
  'update:delimiter': [value: string]
  'navigate': [event: Ui5DatePickerNavigateEvent]
  'afterValueHelpOpen': []
  'afterValueHelpClose': []
  'update:visible': [value: boolean]
  'update:width': [value: string]
  'update:specialDates': [value: Ui5DateRangeSelectionProps['specialDates']]
  'update:calendarWeekNumbering': [value: Ui5DateRangeSelectionProps['calendarWeekNumbering']]
  'update:displayFormat': [value: string]
  'update:displayFormatType': [value: Ui5DateRangeSelectionProps['displayFormatType']]
  'update:secondaryCalendarType': [value: Ui5DateRangeSelectionProps['secondaryCalendarType']]
  'update:minDate': [value: Date | null]
  'update:maxDate': [value: Date | null]
  'update:showCurrentDateButton': [value: boolean]
  'update:showFooter': [value: boolean]
}>()
const setupInstance = getCurrentInstance()

const apiPropertyOverrides = shallowReactive<Record<string, unknown>>({})
const apiPropertyDefaults = ui5DateRangeSelectionMetadata.getPropertyDefaults() as Record<string, unknown>
const apiPropertyNames = Object.keys(ui5DateRangeSelectionMetadata.getAllProperties())
const effectiveSettings = computed(() => {
  const settings = { ...(props as unknown as Record<string, unknown>), ...apiPropertyOverrides }
  for (const [name, defaultValue] of Object.entries(apiPropertyDefaults)) {
    if (settings[name] == null && defaultValue != null)
      settings[name] = defaultValue
  }
  return settings as unknown as Ui5DateRangeSelectionProps
})

function getApiProperty(name: string) {
  const value = Object.hasOwn(apiPropertyOverrides, name)
    ? apiPropertyOverrides[name]
    : (props as unknown as Record<string, unknown>)[name]
  return value ?? apiPropertyDefaults[name] ?? null
}

function emitApiPropertyUpdate(name: string, value: unknown) {
  const listener = setupInstance?.vnode.props?.[`onUpdate:${name}`]
  const invoke = (candidate: unknown) => {
    if (typeof candidate === 'function')
      (candidate as (value: unknown) => void)(value)
  }
  if (Array.isArray(listener))
    listener.forEach(invoke)
  else
    invoke(listener)
}

function setApiProperty(name: string, value: unknown) {
  validateApiProperty(name, value)
  const normalized = value ?? apiPropertyDefaults[name] ?? null
  if (Object.is(getApiProperty(name), normalized))
    return
  const setterName = `set${name[0]!.toUpperCase()}${name.slice(1)}`
  const inputBaseSetter = ui5InputBaseMetadata.getProperty(name)
    ? inputBaseRef.value?.[setterName as keyof Ui5InputBasePublicApi]
    : undefined
  if (typeof inputBaseSetter === 'function')
    (inputBaseSetter as (nextValue: unknown) => unknown).call(inputBaseRef.value, normalized)
  apiPropertyOverrides[name] = normalized
  emitApiPropertyUpdate(name, normalized)
}

function validateApiProperty(name: string, value: unknown) {
  if (value == null)
    return
  const property = ui5DateRangeSelectionMetadata.getProperty(name)
  const enumValues: Record<string, readonly string[]> = {
    busyIndicatorSize: ['Medium', 'Small'],
    valueState: ['None', 'Success', 'Warning', 'Error', 'Information'],
    textAlign: ['Initial', 'Begin', 'Center', 'End', 'Left', 'Right'],
    textDirection: ['Inherit', 'LTR', 'RTL'],
    displayFormatType: ['', 'Gregorian', 'Islamic', 'Japanese', 'Persian', 'Buddhist'],
    calendarWeekNumbering: ['Default', 'ISO_8601', 'MiddleEastern', 'WesternTraditional'],
    secondaryCalendarType: ['Gregorian', 'Islamic', 'Japanese', 'Persian', 'Buddhist'],
  }
  const allowedValues = enumValues[name]
  if (allowedValues && (typeof value !== 'string' || !allowedValues.includes(value)))
    throw new TypeError(`DateRangeSelection ${name} is invalid: ${String(value)}`)
  if (!property)
    return
  if (property.type === 'boolean' && typeof value !== 'boolean')
    throw new TypeError(`DateRangeSelection ${name} must be a boolean`)
  if (property.type === 'int' && (typeof value !== 'number' || !Number.isInteger(value)))
    throw new TypeError(`DateRangeSelection ${name} must be an integer`)
  if (property.type === 'float' && (typeof value !== 'number' || !Number.isFinite(value)))
    throw new TypeError(`DateRangeSelection ${name} must be a finite number`)
  if ((property.type === 'string' || property.type.startsWith('sap.ui.core.CSS')) && typeof value !== 'string')
    throw new TypeError(`DateRangeSelection ${name} must be a string`)
  if (property.type === 'string[]' && (!Array.isArray(value) || value.some(item => typeof item !== 'string')))
    throw new TypeError(`DateRangeSelection ${name} must be an array of strings`)
}

const propValues = props as unknown as Record<string, unknown>
for (const name of apiPropertyNames) {
  watch(() => propValues[name], () => {
    delete apiPropertyOverrides[name]
  }, { flush: 'sync' })
}

let managedApi: ManagedDateRangeApi | undefined

const generatedId = useId()
const controlId = computed(() => props.id || `ui5-daterangeselection-${generatedId}`)
const resolvedLocale = computed(() => props.locale || (typeof navigator === 'undefined' ? 'en-US' : navigator.language) || 'en-US')
const phoneMode = computed(() => typeof navigator !== 'undefined' && isUi5PhoneDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints > 0))
const localeDateRangeDelimiterCache = new Map<string, string>()
const japaneseCalendarYearCache = new Map<string, number>()
const localizedDigitMapCache = new Map<string, Map<string, string>>()

function getLocaleDateRangeDelimiter(locale: string) {
  const cached = localeDateRangeDelimiterCache.get(locale)
  if (cached)
    return cached
  const formatter = new Intl.DateTimeFormat(locale, { dateStyle: 'medium' })
  const parts = formatter.formatRangeToParts(new Date(2026, 9, 19), new Date(2026, 9, 24))
  const firstEndPart = parts.findIndex(part => part.source === 'endRange')
  let lastStartPart = -1
  for (let index = 0; index < firstEndPart; index++) {
    if (parts[index]?.source === 'startRange')
      lastStartPart = index
  }
  // DateRangeSelection#_getDelimiter: only one plain space is removed on each side; CLDR thin spaces are kept.
  let delimiter = parts.slice(lastStartPart + 1, firstEndPart).map(part => part.value).join('')
  if (delimiter.length > 1 && delimiter.startsWith(' '))
    delimiter = delimiter.slice(1)
  if (delimiter.length > 1 && delimiter.endsWith(' '))
    delimiter = delimiter.slice(0, -1)
  delimiter ||= '-'
  localeDateRangeDelimiterCache.set(locale, delimiter)
  return delimiter
}

const localValue = ref(props.modelValue || '')
const localDelimiter = ref(props.delimiter)
const activeDelimiter = computed(() => localDelimiter.value || getLocaleDateRangeDelimiter(resolvedLocale.value))
function splitRange(value: string, delimiter = activeDelimiter.value) {
  const trimmedValue = value.trim()
  if (!trimmedValue)
    return { start: '', end: '' }
  if (parseIsoDate(trimmedValue) || parseDisplayDate(trimmedValue))
    return { start: trimmedValue, end: '' }

  const delimiters = delimiter === '-' || delimiter === '–' || delimiter === '—'
    ? ['-', '–', '—']
    : delimiter ? [delimiter] : []
  for (const candidate of delimiters) {
    const spacedDelimiter = ` ${candidate} `
    const index = trimmedValue.lastIndexOf(spacedDelimiter)
    if (index >= 0) {
      return {
        start: trimmedValue.slice(0, index).trim(),
        end: trimmedValue.slice(index + spacedDelimiter.length).trim(),
      }
    }

    const parts = trimmedValue.split(candidate)
    if (parts.length === 2)
      return { start: parts[0]!.trim(), end: parts[1]!.trim() }
    if (parts.length > 2) {
      for (let boundary = 1; boundary < parts.length; boundary++) {
        const start = parts.slice(0, boundary).join(candidate).trim()
        const end = parts.slice(boundary).join(candidate).trim()
        if (parseDisplayDate(start) && parseDisplayDate(end))
          return { start, end }
      }
      if (parts.length % 2 === 0) {
        const boundary = parts.length / 2
        return {
          start: parts.slice(0, boundary).join(candidate).trim(),
          end: parts.slice(boundary).join(candidate).trim(),
        }
      }
    }
  }
  return { start: trimmedValue, end: '' }
}
watch(() => props.delimiter, value => localDelimiter.value = value ?? '-')
const initialRange = parseRangeValue(localValue.value)
const localDateValue = ref<Date | null>(props.dateValue ?? props.from ?? (initialRange.valid ? initialRange.start : null))
const localSecondDateValue = ref<Date | null>(props.secondDateValue ?? props.to ?? (initialRange.valid ? initialRange.end : null))
if (props.dateValue != null || props.from != null || props.secondDateValue != null || props.to != null)
  localValue.value = formatPropertyRange(localDateValue.value, localSecondDateValue.value)
watch(() => [props.dateValue !== undefined ? props.dateValue : props.from, props.secondDateValue !== undefined ? props.secondDateValue : props.to] as const, ([start, end]) => {
  if (props.dateValue !== undefined || props.from !== undefined || props.secondDateValue !== undefined || props.to !== undefined) {
    const nextStart = props.dateValue !== undefined || props.from !== undefined ? start ?? null : localDateValue.value
    const nextEnd = props.secondDateValue !== undefined || props.to !== undefined ? end ?? null : localSecondDateValue.value
    storeRangeDates(nextStart, nextEnd)
    localValue.value = formatPropertyRange(nextStart, nextEnd)
  }
})
watch(() => props.modelValue, (value) => {
  localValue.value = value || ''
  if (props.dateValue == null && props.from == null && props.secondDateValue == null && props.to == null) {
    const parsed = parseRangeValue(localValue.value)
    storeRangeDates(parsed.valid ? parsed.start : null, parsed.valid ? parsed.end : null)
  }
})
const range = computed(() => {
  if (localDateValue.value || localSecondDateValue.value || props.startDate || props.endDate) {
    return {
      start: localDateValue.value ? toIsoDate(localDateValue.value) : props.startDate || '',
      end: localSecondDateValue.value ? toIsoDate(localSecondDateValue.value) : props.endDate || '',
    }
  }
  return splitRange(localValue.value)
})
function formatDisplayDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match)
    return value
  const [, year, month, day] = match
  const date = createUtcDate(Number(year), Number(month) - 1, Number(day))
  const displayFormat = effectiveSettings.value.displayFormat || 'medium'
  const calendar = getIntlCalendar(effectiveSettings.value.displayFormatType)
  if (['short', 'medium', 'long', 'full'].includes(displayFormat)) {
    return new Intl.DateTimeFormat(resolvedLocale.value, {
      dateStyle: displayFormat as Intl.DateTimeFormatOptions['dateStyle'],
      calendar,
      timeZone: 'UTC',
    }).format(date)
  }
  return tokenizeDisplayDatePattern(displayFormat).map(part => part.type === 'literal'
    ? part.value
    : formatDisplayDateField(date, part.value, calendar)).join('')
}

interface DisplayDatePatternPart {
  type: 'field' | 'literal'
  value: string
}

function tokenizeDisplayDatePattern(pattern: string): DisplayDatePatternPart[] {
  const parts: DisplayDatePatternPart[] = []
  let literal = ''
  let quoted = false
  for (let index = 0; index < pattern.length;) {
    const character = pattern[index]!
    if (character === '\'') {
      if (pattern[index + 1] === '\'') {
        literal += '\''
        index += 2
        continue
      }
      quoted = !quoted
      index++
      continue
    }
    if (!quoted && /[a-z]/i.test(character)) {
      if (literal) {
        parts.push({ type: 'literal', value: literal })
        literal = ''
      }
      let end = index + 1
      while (pattern[end] === character)
        end++
      const field = pattern.slice(index, end)
      if (/^(?:G+|y+|Y+|M+|L+|w+|W+|D+|d+|Q+|q+|F+|E+|c+|u+)$/.test(field))
        parts.push({ type: 'field', value: field })
      else
        literal += field
      index = end
      continue
    }
    literal += character
    index++
  }
  if (literal)
    parts.push({ type: 'literal', value: literal })
  return parts
}

function formatDisplayDateField(date: Date, token: string, calendar: string | undefined) {
  const locale = resolvedLocale.value
  const length = token.length
  const character = token[0]!
  if (character === 'M' || character === 'L') {
    const month: Intl.DateTimeFormatOptions['month'] = length === 1 ? 'numeric' : length === 2 ? '2-digit' : length === 3 ? 'short' : length === 4 ? 'long' : 'narrow'
    const options: Intl.DateTimeFormatOptions = character === 'L'
      ? { month, calendar, timeZone: 'UTC' }
      : { day: 'numeric', month, year: 'numeric', calendar, timeZone: 'UTC' }
    return new Intl.DateTimeFormat(locale, options).formatToParts(date).find(part => part.type === 'month')?.value ?? ''
  }
  if (character === 'E' || (character === 'c' && length >= 3)) {
    const weekday: Intl.DateTimeFormatOptions['weekday'] = length >= 5 ? 'narrow' : length === 4 ? 'long' : 'short'
    return new Intl.DateTimeFormat(locale, { calendar, timeZone: 'UTC', weekday }).format(date)
  }
  if (character === 'c') {
    const firstDay = getUi5LocaleWeekInfo(locale)?.firstDay ?? 1
    const day = (date.getUTCDay() - (firstDay % 7) + 7) % 7 + 1
    return formatPatternNumber(day, length)
  }
  if (character === 'G') {
    const era: Intl.DateTimeFormatOptions['era'] = length >= 5 ? 'narrow' : length === 4 ? 'long' : 'short'
    return new Intl.DateTimeFormat(locale, { calendar, era, timeZone: 'UTC' }).formatToParts(date).find(part => part.type === 'era')?.value ?? ''
  }
  if (character === 'y' || character === 'Y' || character === 'u') {
    const year = new Intl.DateTimeFormat(locale, { calendar, timeZone: 'UTC', year: length === 2 ? '2-digit' : 'numeric' }).formatToParts(date).find(part => part.type === 'year')?.value ?? ''
    if (length === 2)
      return year
    const numericYear = Number(localizedDigitsToAscii(year))
    return Number.isFinite(numericYear) ? new Intl.NumberFormat(locale, { minimumIntegerDigits: Math.min(length, 21), useGrouping: false }).format(numericYear) : year
  }
  if (character === 'd') {
    const day: Intl.DateTimeFormatOptions['day'] = length === 2 ? '2-digit' : 'numeric'
    return new Intl.DateTimeFormat(locale, { calendar, day, timeZone: 'UTC' }).formatToParts(date).find(part => part.type === 'day')?.value ?? ''
  }
  if (character === 'D') {
    const start = Date.UTC(date.getUTCFullYear(), 0, 1)
    return formatPatternNumber(Math.floor((date.getTime() - start) / 86_400_000) + 1, length)
  }
  if (character === 'F')
    return formatPatternNumber(Math.floor((date.getUTCDate() - 1) / 7) + 1, length)
  if (character === 'Q' || character === 'q') {
    const quarter = Math.floor(date.getUTCMonth() / 3) + 1
    return length >= 3 ? `Q${formatPatternNumber(quarter, 1)}` : formatPatternNumber(quarter, length)
  }
  if (character === 'w' || character === 'W') {
    const dayOfYear = Math.floor((date.getTime() - Date.UTC(date.getUTCFullYear(), 0, 1)) / 86_400_000)
    const dayOffset = new Date(Date.UTC(date.getUTCFullYear(), 0, 1)).getUTCDay()
    const week = character === 'w' ? Math.floor((dayOfYear + dayOffset) / 7) + 1 : Math.floor((date.getUTCDate() - 1 + new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), 1)).getUTCDay()) / 7) + 1
    return formatPatternNumber(week, length)
  }
  return token
}

function formatPatternNumber(value: number, minimumDigits: number) {
  return new Intl.NumberFormat(resolvedLocale.value, {
    minimumIntegerDigits: Math.min(minimumDigits, 21),
    useGrouping: false,
  }).format(value)
}

function createUtcDate(year: number, month: number, day: number) {
  const date = new Date(0)
  date.setUTCHours(0, 0, 0, 0)
  date.setUTCFullYear(year, month, day)
  return date
}

function localizedDigitsToAscii(value: string) {
  const locale = resolvedLocale.value
  let digits = localizedDigitMapCache.get(locale)
  if (!digits) {
    digits = new Map(Array.from({ length: 10 }, (_, digit) => [
      new Intl.NumberFormat(locale, { useGrouping: false }).format(digit),
      String(digit),
    ]))
    localizedDigitMapCache.set(locale, digits)
  }
  return Array.from(value).map(character => digits.get(character) ?? character).join('')
}

function getIntlCalendar(value: Ui5DateRangeSelectionProps['displayFormatType']) {
  return value ? ({ Gregorian: 'gregory', Islamic: 'islamic', Japanese: 'japanese', Persian: 'persian', Buddhist: 'buddhist' } as const)[value] : undefined
}

function toGregorianYear(year: number, calendar: string | undefined) {
  if (calendar === 'buddhist')
    return year - 543
  if (calendar === 'persian')
    return year + 621
  if (calendar?.startsWith('islamic'))
    return Math.floor((year - 1) * 354.367 / 365.242 + 622)
  return year
}
const formattedRangeValue = computed(() => formatRangeValue(parseIsoDate(range.value.start), parseIsoDate(range.value.end)))
const singleFieldValue = formattedRangeValue
const inputPlaceholder = computed(() => {
  if (effectiveSettings.value.placeholder)
    return effectiveSettings.value.placeholder
  const format = effectiveSettings.value.displayFormat || 'medium'
  // DateRangeSelection#_getPlaceholder (SAPUI5 1.153) for a style: DateFormat#getPlaceholderText of the interval format,
  // "e.g. " and a sample range ending on Dec 31 (DateFormat#getSampleValue) and starting nine days before.
  if (['short', 'medium', 'long', 'full'].includes(format)) {
    const [start, end] = placeholderSampleRange()
    return `e.g. ${formatDisplayDate(start)}${activeDelimiter.value}${formatDisplayDate(end)}`
  }
  // A custom pattern: "<pattern> <delimiter> <pattern>".
  const datePattern = format
  return `${datePattern} ${activeDelimiter.value} ${datePattern}`
})
/** DateFormat#getSampleValue for an interval: the end on a Dec 31 within min / max, the start nine days before (not before min). */
function placeholderSampleRange(): [string, string] {
  const iso = (value: unknown) => value instanceof Date ? toIsoDate(value) : value ? String(value).slice(0, 10) : ''
  const minimum = iso(effectiveSettings.value.minDate)
  const maximum = iso(effectiveSettings.value.maxDate)
  const yearEnd = (year: number) => `${String(year).padStart(4, '0')}-12-31`
  let end = yearEnd(new Date().getFullYear())
  if ((minimum && end < minimum) || (maximum && end > maximum)) {
    if (maximum)
      end = yearEnd(Number(maximum.slice(0, 4))) <= maximum ? yearEnd(Number(maximum.slice(0, 4))) : yearEnd(Number(maximum.slice(0, 4)) - 1)
    else
      end = yearEnd(Number(minimum.slice(0, 4)))
  }
  const endDate = new Date(`${end}T00:00:00Z`)
  endDate.setUTCDate(endDate.getUTCDate() - 9)
  let start = endDate.toISOString().slice(0, 10)
  if (minimum && start < minimum)
    start = minimum
  return [start, end]
}
const singleFieldText = ref(parseRangeValue(localValue.value).valid ? singleFieldValue.value : localValue.value)
const lastInputText = ref(singleFieldText.value)
watch(singleFieldValue, (value) => {
  if (!lastInputText.value || lastInputText.value === singleFieldText.value) {
    singleFieldText.value = parseRangeValue(localValue.value).valid ? value : localValue.value
    lastInputText.value = singleFieldText.value
  }
})
watch(() => [effectiveSettings.value.displayFormat, effectiveSettings.value.displayFormatType], () => {
  if (!localDateValue.value && !localSecondDateValue.value)
    return
  const nextValue = formatPropertyRange(localDateValue.value, localSecondDateValue.value)
  if (nextValue === localValue.value)
    return
  localValue.value = nextValue
  singleFieldText.value = nextValue
  lastInputText.value = nextValue
  emit('update:modelValue', nextValue)
})
const inputBaseRef = ref<Ui5InputBasePublicApi | null>(null)
const inputRef = computed(() => inputBaseRef.value?.getFocusDomRef() ?? null)
const compactMode = computed(() => Boolean(inputRef.value?.closest('.sapUiSizeCompact')))
const popupRef = ref<HTMLElement | null>(null)
const calendarRef = ref<Ui5CalendarPublicApi | null>(null)
const popupAnchor = ref<HTMLElement | null>(null)
const popupOpen = ref(false)
const popupPosition = ref({ left: 0, top: 0 })
const calendarSelection = ref<Ui5CalendarDateRange[]>([])
const popupLabel = computed(() => {
  const referencedLabels = typeof document === 'undefined'
    ? []
    : (Array.isArray(effectiveSettings.value.ariaLabelledBy) ? effectiveSettings.value.ariaLabelledBy : effectiveSettings.value.ariaLabelledBy ? [effectiveSettings.value.ariaLabelledBy] : []).map(id => typeof id === 'string' ? document.getElementById(id)?.textContent?.trim() ?? '' : '')
  const labels = inputRef.value?.labels ? Array.from(inputRef.value.labels, label => label.textContent?.trim() ?? '') : []
  return [...new Set([...labels, ...referencedLabels].filter(Boolean))].join(' ') || props.ariaLabel?.trim() || getUi5DateRangeSelectionAccessibilityType(resolvedLocale.value)
})
const popupAccessibleName = computed(() => getUi5DateRangeSelectionPopoverName(resolvedLocale.value, popupLabel.value))
const popupAccessibleNameId = computed(() => `${controlId.value}-calendar-name`)
const footerLabels = computed(() => getUi5DatePickerFooterLabels(resolvedLocale.value))
const accessibilityLabelText = computed(() => {
  const ids = Array.isArray(effectiveSettings.value.ariaLabelledBy) ? effectiveSettings.value.ariaLabelledBy : effectiveSettings.value.ariaLabelledBy ? [effectiveSettings.value.ariaLabelledBy] : []
  const referenced = ids.map(id => typeof document === 'undefined' || typeof id !== 'string' ? '' : document.getElementById(id)?.textContent?.trim() ?? '')
  const inputLabels = inputRef.value?.labels ? Array.from(inputRef.value.labels, label => label.textContent?.trim() ?? '') : []
  return [...new Set([...inputLabels, ...referenced].filter(Boolean))].join(' ')
})
const accessibilityDescriptionText = computed(() => {
  const ids = Array.isArray(effectiveSettings.value.ariaDescribedBy) ? effectiveSettings.value.ariaDescribedBy : effectiveSettings.value.ariaDescribedBy ? [effectiveSettings.value.ariaDescribedBy] : []
  return ids.map(id => typeof document === 'undefined' || typeof id !== 'string' ? '' : document.getElementById(id)?.textContent?.trim() ?? '').filter(Boolean).join(' ')
})
const calendarDates = computed(() => {
  const start = parseIsoDate(range.value.start)
  const end = parseIsoDate(range.value.end)
  return start ? [{ startDate: start, endDate: end }] : []
})
const rangeSelectionUnit = computed(() => {
  const format = effectiveSettings.value.displayFormat || 'medium'
  if (['short', 'medium', 'long', 'full'].includes(format) || /d{1,2}/.test(format))
    return 'day' as const
  if (/[ML]/.test(format))
    return 'month' as const
  if (/y/i.test(format))
    return 'year' as const
  return 'day' as const
})
const hasCompleteCalendarRange = computed(() => Boolean(calendarSelection.value[0]?.startDate && calendarSelection.value[0]?.endDate))

function parseDisplayDate(value: string) {
  const format = effectiveSettings.value.displayFormat || 'medium'
  if (['short', 'medium', 'long', 'full'].includes(format))
    return parseLocaleStyleDate(value, format as Intl.DateTimeFormatOptions['dateStyle'])

  const escapePattern = (text: string) => text.replace(/[.*+?^$|(){}[\]\\]/g, '\\$&')
  let expression = '^\\s*'
  const fields: Array<{ type: 'year' | 'month' | 'day' | 'era' | 'ignored', token: string }> = []
  for (const part of tokenizeDisplayDatePattern(format)) {
    if (part.type === 'literal') {
      expression += escapePattern(part.value)
      continue
    }
    const character = part.value[0]!
    const type = character === 'y' || character === 'Y' || character === 'u'
      ? 'year'
      : character === 'M' || character === 'L'
        ? 'month'
        : character === 'd'
          ? 'day'
          : character === 'G'
            ? 'era'
            : 'ignored'
    fields.push({ type, token: part.value })
    const textField = type === 'era' || type === 'ignored' || (type === 'month' && part.value.length >= 3)
    expression += textField ? '([\\p{L}\\p{M}\\p{N}.]+)' : '([\\p{N}]{1,8})'
  }
  expression += '\\s*$'
  const matches = new RegExp(expression, 'iu').exec(value)
  if (!matches)
    return parseLocaleStyleDate(value, 'medium')

  const locale = resolvedLocale.value
  const values: ParsedDisplayDateFields = {}
  let yearToken = ''
  fields.forEach(({ type, token }, index) => {
    const captured = (matches[index + 1] ?? '').trim()
    if (type === 'year') {
      values.year = Number(localizedDigitsToAscii(captured))
      yearToken = token
    }
    else if (type === 'month') {
      if (token.length >= 3) {
        values.monthName = captured.replace(/\.$/, '').toLocaleLowerCase(locale)
        values.monthNameWidth = token.length === 3 ? 'short' : token.length === 4 ? 'long' : 'narrow'
      }
      else {
        values.month = Number(localizedDigitsToAscii(captured))
      }
    }
    else if (type === 'day') {
      values.day = Number(localizedDigitsToAscii(captured))
    }
    else if (type === 'era') {
      values.era = captured.replace(/\.$/, '').toLocaleLowerCase(locale)
      values.eraWidth = token.length >= 5 ? 'narrow' : token.length === 4 ? 'long' : 'short'
    }
  })
  values.yearToken = yearToken
  const calendar = getIntlCalendar(effectiveSettings.value.displayFormatType)
  return findCalendarDate(values, locale, calendar)
}

interface ParsedDisplayDateFields {
  year?: number
  yearToken?: string
  month?: number
  monthName?: string
  monthNameWidth?: Intl.DateTimeFormatOptions['month']
  day?: number
  era?: string
  eraWidth?: Intl.DateTimeFormatOptions['era']
}

function findCalendarDate(values: ParsedDisplayDateFields, locale: string, calendar: string | undefined) {
  const yearToken = values.yearToken ?? ''
  const currentDate = new Date()
  const currentYearParts = new Intl.DateTimeFormat(locale, { calendar, year: 'numeric', timeZone: 'UTC' }).formatToParts(currentDate)
  const currentYear = Number(localizedDigitsToAscii(currentYearParts.find(part => part.type === 'year')?.value ?? ''))
  let year = values.year ?? currentYear
  if (yearToken.length === 2) {
    const century = Math.floor(currentYear / 100) * 100
    year += century
    if (year > currentYear + 50)
      year -= 100
    else if (year < currentYear - 50)
      year += 100
  }
  if (!Number.isFinite(year))
    return ''

  let approximateGregorianYear: number
  if (calendar === 'japanese' && values.era) {
    const calendarYearFormatter = new Intl.DateTimeFormat(locale, { calendar, era: values.eraWidth ?? 'short', year: 'numeric', timeZone: 'UTC' })
    const matchesCalendarYear = (gregorianYear: number) => {
      const dateParts = calendarYearFormatter.formatToParts(createUtcDate(gregorianYear, 6, 1))
      const candidateYear = Number(localizedDigitsToAscii(dateParts.find(part => part.type === 'year')?.value ?? ''))
      const candidateEra = (dateParts.find(part => part.type === 'era')?.value ?? '').replace(/\.$/, '').toLocaleLowerCase(locale)
      const sameYear = yearToken.length === 2 ? candidateYear % 100 === year % 100 : candidateYear === year
      return sameYear && candidateEra === values.era
    }
    const cacheKey = `${locale}:${values.era}:${year}:${yearToken.length}`
    const cachedYear = japaneseCalendarYearCache.get(cacheKey)
    if (cachedYear !== undefined) {
      approximateGregorianYear = cachedYear
    }
    else {
      approximateGregorianYear = Array.from({ length: 821 }, (_, index) => index + 1800).find(matchesCalendarYear) ?? toGregorianYear(year, calendar)
      japaneseCalendarYearCache.set(cacheKey, approximateGregorianYear)
    }
  }
  else if (calendar === 'japanese') {
    approximateGregorianYear = currentDate.getUTCFullYear() + (year - currentYear)
  }
  else {
    approximateGregorianYear = toGregorianYear(year, calendar)
  }
  const actualFormatter = new Intl.DateTimeFormat(locale, {
    calendar,
    day: 'numeric',
    era: values.era ? values.eraWidth ?? 'short' : undefined,
    month: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
  const monthNameFormatter = values.monthName
    ? new Intl.DateTimeFormat(locale, { calendar, month: values.monthNameWidth, timeZone: 'UTC' })
    : undefined
  const expectedYear = values.year === undefined ? undefined : year
  const matchesDate = (date: Date) => {
    const actualParts = actualFormatter.formatToParts(date)
    const actualYear = Number(localizedDigitsToAscii(actualParts.find(part => part.type === 'year')?.value ?? ''))
    const actualMonth = Number(localizedDigitsToAscii(actualParts.find(part => part.type === 'month')?.value ?? ''))
    const actualDay = Number(localizedDigitsToAscii(actualParts.find(part => part.type === 'day')?.value ?? ''))
    const actualEra = (actualParts.find(part => part.type === 'era')?.value ?? '').replace(/\.$/, '').toLocaleLowerCase(locale)
    const actualMonthName = monthNameFormatter?.format(date).replace(/\.$/, '').toLocaleLowerCase(locale)
    if (expectedYear !== undefined && (yearToken.length === 2 ? actualYear % 100 !== expectedYear % 100 : actualYear !== expectedYear))
      return false
    if (values.month !== undefined && actualMonth !== values.month)
      return false
    if (values.monthName && actualMonthName !== values.monthName)
      return false
    if (values.day !== undefined && actualDay !== values.day)
      return false
    if (values.era && actualEra !== values.era)
      return false
    return true
  }
  if (calendar === undefined || calendar === 'gregory' || calendar === 'buddhist' || calendar === 'japanese') {
    const months = values.month !== undefined
      ? [values.month]
      : values.monthName
        ? Array.from({ length: 12 }, (_, index) => index + 1)
        : [1]
    const candidateYears = calendar === 'japanese' ? [approximateGregorianYear - 1, approximateGregorianYear, approximateGregorianYear + 1] : [approximateGregorianYear]
    for (const candidateYear of candidateYears) {
      for (const month of months) {
        if (values.monthName) {
          const monthName = monthNameFormatter?.format(createUtcDate(candidateYear, month - 1, 15)).replace(/\.$/, '').toLocaleLowerCase(locale)
          if (monthName !== values.monthName)
            continue
        }
        const candidate = createUtcDate(candidateYear, month - 1, values.day ?? 1)
        if (matchesDate(candidate))
          return toIsoDate(new Date(candidate.getUTCFullYear(), candidate.getUTCMonth(), candidate.getUTCDate()))
      }
    }
    return ''
  }
  const startYear = Math.max(1, approximateGregorianYear - 2)
  const endYear = Math.min(9999, approximateGregorianYear + 2)
  for (let time = createUtcDate(startYear, 0, 1).getTime(); time <= createUtcDate(endYear, 11, 31).getTime(); time += 86_400_000) {
    const date = new Date(time)
    if (!matchesDate(date))
      continue
    return toIsoDate(new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()))
  }
  return ''
}
function parseLocaleStyleDate(value: string, dateStyle: Intl.DateTimeFormatOptions['dateStyle']) {
  const locale = resolvedLocale.value
  const calendar = getIntlCalendar(effectiveSettings.value.displayFormatType)
  const options = { dateStyle, calendar, timeZone: 'UTC' } satisfies Intl.DateTimeFormatOptions
  const sampleParts = new Intl.DateTimeFormat(locale, options).formatToParts(createUtcDate(2006, 10, 22))
  const fields: Array<'year' | 'month' | 'day' | 'era'> = []
  let expression = '^\\s*'
  for (const part of sampleParts) {
    if (part.type === 'year' || part.type === 'month' || part.type === 'day' || part.type === 'era') {
      fields.push(part.type)
      const textField = part.type === 'era' || (part.type === 'month' && !/\p{N}/u.test(part.value))
      expression += textField ? '([\\p{L}\\p{M}\\p{N}.]+)' : '([\\p{N}]{1,8})'
    }
    else {
      expression += part.value.replace(/[.*+?^$|(){}[\]\\]/g, '\\$&')
    }
  }
  const matches = new RegExp(`${expression}\\s*$`, 'iu').exec(value)
  if (!matches)
    return ''

  const parsed: ParsedDisplayDateFields = {}
  fields.forEach((field, index) => {
    const part = (matches[index + 1] ?? '').trim()
    if (field === 'year') {
      parsed.year = Number(localizedDigitsToAscii(part))
      const sampleYear = sampleParts.find(candidate => candidate.type === 'year')?.value ?? ''
      parsed.yearToken = sampleYear.length <= 2 ? 'yy' : 'yyyy'
    }
    else if (field === 'month') {
      const sampleMonth = sampleParts.find(candidate => candidate.type === 'month')?.value ?? ''
      if (!/\p{N}/u.test(sampleMonth)) {
        parsed.monthName = part.replace(/\.$/, '').toLocaleLowerCase(locale)
        parsed.monthNameWidth = sampleMonth.length <= 3 ? 'short' : 'long'
      }
      else {
        parsed.month = Number(localizedDigitsToAscii(part))
      }
    }
    else if (field === 'day') {
      parsed.day = Number(localizedDigitsToAscii(part))
    }
    else if (field === 'era') {
      parsed.era = part.replace(/\.$/, '').toLocaleLowerCase(locale)
      const sampleEra = sampleParts.find(candidate => candidate.type === 'era')?.value ?? ''
      parsed.eraWidth = sampleEra.length <= 1 ? 'narrow' : sampleEra.length <= 3 ? 'short' : 'long'
    }
  })
  return findCalendarDate(parsed, locale, calendar)
}
function dateIntervalType() {
  const binding = managedApi?.getBinding?.('value')
  const type = binding?.getType?.() ?? binding?.getBindingInfo?.()?.type
  return type && (type.isA?.('sap.ui.model.type.DateInterval') || type.getName?.() === 'sap.ui.model.type.DateInterval')
    ? type
    : undefined
}

function dateIntervalFormatOptions(type: Ui5DateIntervalType) {
  return type.getFormatOptions?.() ?? type.oFormatOptions ?? {}
}

function dateFromIntervalBinding(value: unknown, utc: boolean, type: Ui5DateIntervalType) {
  let parsed = value
  if (typeof parsed === 'string')
    parsed = type.oInputFormat?.parse?.(parsed) ?? parseIsoDate(parseDisplayDate(parsed)) ?? parsed
  if (typeof parsed === 'number')
    parsed = new Date(parsed)
  if (!(parsed instanceof Date) || Number.isNaN(parsed.getTime()))
    return null
  if (!utc)
    return new Date(parsed)
  const local = new Date(0)
  local.setHours(0, 0, 0, 0)
  local.setFullYear(parsed.getUTCFullYear(), parsed.getUTCMonth(), parsed.getUTCDate())
  local.setHours(parsed.getUTCHours(), parsed.getUTCMinutes(), parsed.getUTCSeconds(), parsed.getUTCMilliseconds())
  return local
}

function dateToIntervalBinding(date: Date, utc: boolean) {
  if (!utc)
    return new Date(date)
  const value = new Date(0)
  value.setUTCFullYear(date.getFullYear(), date.getMonth(), date.getDate())
  value.setUTCHours(date.getHours(), date.getMinutes(), date.getSeconds(), date.getMilliseconds())
  return value
}

function formatRangeValue(start: Date | null, end: Date | null) {
  if (!start)
    return ''
  const type = dateIntervalType()
  if (type?.formatValue) {
    const options = dateIntervalFormatOptions(type)
    const formatDates = options.source?.pattern === 'timestamp'
      ? [start.getTime(), end?.getTime() ?? null]
      : [dateToIntervalBinding(start, Boolean(options.UTC)), end ? dateToIntervalBinding(end, Boolean(options.UTC)) : null]
    const values = type.oInputFormat
      ? formatDates.map((date) => {
          if (!(date instanceof Date))
            return date
          return type.oInputFormat?.format?.(date) ?? formatDisplayDate(toIsoDate(date))
        })
      : formatDates
    try {
      const formatted = type.formatValue(values, 'string')
      if (typeof formatted === 'string')
        return formatted
    }
    catch {
      // Keep rendering with the control's display format when the binding type cannot format.
    }
  }
  return [start, end].filter((date): date is Date => Boolean(date)).map(date => formatDisplayDate(toIsoDate(date))).join(` ${activeDelimiter.value} `)
}

function parseRangeValue(value: string) {
  if (!value.trim())
    return { start: null, end: null, valid: true }

  const type = dateIntervalType()
  if (type?.parseValue) {
    try {
      const parsed = type.parseValue(value, 'string')
      if (Array.isArray(parsed)) {
        const options = dateIntervalFormatOptions(type)
        const [start, end] = normalizeDateRange(
          dateFromIntervalBinding(parsed[0], Boolean(options.UTC), type),
          dateFromIntervalBinding(parsed[1], Boolean(options.UTC), type),
        )
        return { start, end, valid: Boolean(start && (!parsed[1] || end) && isDateRangeInBounds(start, end)) }
      }
    }
    catch {
      return { start: null, end: null, valid: false }
    }
  }

  const parts = splitRange(value)
  const [start, end] = normalizeDateRange(parseDateText(parts.start.trim()), parseDateText(parts.end.trim()))
  return {
    start,
    end,
    valid: Boolean(start && (!parts.end.trim() || end) && isDateRangeInBounds(start, end)),
  }
}

function onSingleFieldInput(event: Event) {
  const value = (event.target as HTMLInputElement).value
  const previousValue = lastInputText.value
  lastInputText.value = value
  emit('input', value, event)
  managedApi?.fireInput({ value, originalEvent: event })
  if (previousValue !== value) {
    emit('liveChange', { value, previousValue })
    managedApi?.fireLiveChange({ value, previousValue })
  }
}

function onSingleFieldChange(event: Event) {
  const input = event.target as HTMLInputElement
  const text = input.value.trim()
  if (!text) {
    setRangeDates(null, null)
    singleFieldText.value = ''
    lastInputText.value = ''
    emitDateRangeChange(true, event)
    return
  }
  const parsed = parseRangeValue(text)
  if (parsed.valid && parsed.start) {
    setRangeDates(parsed.start, parsed.end, true)
    singleFieldText.value = formattedRangeValue.value
    lastInputText.value = singleFieldText.value
  }
  else {
    localValue.value = text
    singleFieldText.value = text
    lastInputText.value = text
    emit('update:modelValue', text)
  }
  emitDateRangeChange(parsed.valid, event)
}

function getChangeEventParameters() {
  const valid = parseRangeValue(localValue.value).valid
  return {
    valid,
    from: valid ? localDateValue.value : undefined,
    to: valid ? localSecondDateValue.value : undefined,
  }
}

function emitDateRangeChange(valid: boolean, event?: Event) {
  emit('change', localValue.value, valid, event, valid ? localDateValue.value : null, valid ? localSecondDateValue.value : null)
  managedApi?.fireChange({
    value: localValue.value,
    valid,
    from: valid ? localDateValue.value : undefined,
    to: valid ? localSecondDateValue.value : undefined,
  })
}

function parseIsoDate(value: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match)
    return null
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  return date.getFullYear() === Number(match[1]) && date.getMonth() === Number(match[2]) - 1 && date.getDate() === Number(match[3]) ? date : null
}

function parseDateText(value: string) {
  return parseIsoDate(value) ?? parseIsoDate(parseDisplayDate(value))
}

function toIsoDate(date: Date) {
  return `${String(date.getFullYear()).padStart(4, '0')}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function storeRangeDates(start: Date | null, end: Date | null) {
  localDateValue.value = start && !Number.isNaN(start.getTime()) ? new Date(start) : null
  localSecondDateValue.value = end && !Number.isNaN(end.getTime()) ? new Date(end) : null
}

function assertDateValue(value: Date | null): asserts value is Date | null {
  if (value !== null && (!(value instanceof Date) || Number.isNaN(value.getTime())))
    throw new TypeError('Date must be a valid JavaScript or UI5Date date object.')
}

function formatPropertyRange(start: Date | null, end: Date | null) {
  return formatRangeValue(start, end)
}

function setRangeDates(start: Date | null, end: Date | null, endOfDay = false) {
  start = start && !Number.isNaN(start.getTime()) ? new Date(start) : null
  end = end && !Number.isNaN(end.getTime()) ? new Date(end) : null
  if (end && endOfDay)
    end.setHours(23, 59, 59, 999)
  const previousStart = localDateValue.value
  const previousEnd = localSecondDateValue.value
  const previousValue = localValue.value
  storeRangeDates(start, end)
  const startValue = start ? toIsoDate(start) : ''
  const endValue = end ? toIsoDate(end) : ''
  localValue.value = formatPropertyRange(start, end)
  if (localValue.value !== previousValue)
    emit('update:modelValue', localValue.value)
  if (start?.getTime() !== previousStart?.getTime())
    emit('update:dateValue', start)
  if (end?.getTime() !== previousEnd?.getTime())
    emit('update:secondDateValue', end)
  if (startValue !== (previousStart ? toIsoDate(previousStart) : ''))
    emit('update:startDate', startValue)
  if (endValue !== (previousEnd ? toIsoDate(previousEnd) : ''))
    emit('update:endDate', endValue)
}

function normalizeDateRange(start: Date | null, end: Date | null) {
  return start && end && start.getTime() > end.getTime() ? [end, start] as const : [start, end] as const
}

function isDateRangeInBounds(start: Date | null, end: Date | null) {
  const minProperty = effectiveSettings.value.minDate
  const maxProperty = effectiveSettings.value.maxDate
  const minDate = minProperty instanceof Date ? toIsoDate(minProperty) : minProperty ? String(minProperty).slice(0, 10) : ''
  const maxDate = maxProperty instanceof Date ? toIsoDate(maxProperty) : maxProperty ? String(maxProperty).slice(0, 10) : ''
  const startValue = start ? toIsoDate(start) : ''
  const endValue = end ? toIsoDate(end) : ''
  return !(minDate && ((startValue && startValue < minDate) || (endValue && endValue < minDate)))
    && !(maxDate && ((startValue && startValue > maxDate) || (endValue && endValue > maxDate)))
}

function updatePopupPosition() {
  if (phoneMode.value) {
    popupPosition.value = { left: 0, top: 0 }
    return
  }
  const anchor = popupAnchor.value ?? inputRef.value?.closest<HTMLElement>('.sapMInputBase') ?? inputRef.value
  if (!anchor || typeof window === 'undefined')
    return
  const rect = anchor.getBoundingClientRect()
  const width = Math.min(322, window.innerWidth)
  popupPosition.value = {
    left: Math.min(Math.max(0, rect.left + 1), Math.max(0, window.innerWidth - width)),
    top: Math.min(rect.bottom + 1, Math.max(0, window.innerHeight - 350)),
  }
}

function onDocumentPointerDown(event: PointerEvent) {
  const target = event.target as Node | null
  if (target && !popupRef.value?.contains(target) && !inputRef.value?.closest('.sapMInputBase')?.contains(target) && !popupAnchor.value?.contains(target))
    closePopup()
}

function openPopup() {
  if (!effectiveSettings.value.enabled || effectiveSettings.value.blocked || !effectiveSettings.value.editable || popupOpen.value)
    return
  popupAnchor.value ??= inputRef.value?.closest<HTMLElement>('.sapMInputBase') ?? inputRef.value
  calendarSelection.value = calendarDates.value.map(item => ({ ...item, startDate: new Date(item.startDate), endDate: item.endDate ? new Date(item.endDate) : null }))
  popupOpen.value = true
  document.addEventListener('pointerdown', onDocumentPointerDown, true)
  emit('open')
  managedApi?.fireOpen()
  nextTick(() => {
    updatePopupPosition()
    const focusDate = calendarSelection.value[0]?.startDate
    if (focusDate)
      calendarRef.value?.focusDate(focusDate)
    calendarRef.value?.focus()
    emit('afterValueHelpOpen')
    managedApi?.fireAfterValueHelpOpen()
    emitNavigate(true)
  })
}

function closePopup(restoreFocus = false) {
  if (!popupOpen.value)
    return
  popupOpen.value = false
  calendarSelection.value = calendarDates.value
  singleFieldText.value = singleFieldValue.value
  lastInputText.value = singleFieldText.value
  document.removeEventListener('pointerdown', onDocumentPointerDown, true)
  emit('close')
  managedApi?.fireClose()
  emit('afterValueHelpClose')
  managedApi?.fireAfterValueHelpClose()
  popupAnchor.value = null
  if (restoreFocus)
    void nextTick(() => inputRef.value?.focus())
}

function emitNavigate(afterPopupOpened = false) {
  const startDate = calendarRef.value?.getStartDate() ?? parseIsoDate(range.value.start) ?? new Date()
  const visibleStart = new Date(startDate.getFullYear(), startDate.getMonth(), 1)
  const visibleEnd = new Date(startDate.getFullYear(), startDate.getMonth() + 1, 0)
  const parameters = { dateRange: { startDate: visibleStart, endDate: visibleEnd }, afterPopupOpened }
  emit('navigate', parameters)
  managedApi?.fireNavigate(parameters)
}

function onCalendarNavigate() {
  emitNavigate()
}

function commitCalendarRange(ranges: Ui5CalendarDateRange[]) {
  calendarSelection.value = ranges
  const selected = ranges[0]
  if (!selected?.startDate || !selected.endDate || effectiveSettings.value.showFooter)
    return
  const wasValid = parseRangeValue(localValue.value).valid
  const changed = localDateValue.value?.getTime() !== selected.startDate.getTime()
    || localSecondDateValue.value?.getTime() !== selected.endDate.getTime()
  setRangeDates(selected.startDate, selected.endDate, true)
  singleFieldText.value = formattedRangeValue.value
  lastInputText.value = singleFieldText.value
  if (changed || !wasValid) {
    emitDateRangeChange(true)
  }
  closePopup(true)
}

function confirmRange() {
  const selected = calendarSelection.value[0]
  if (!selected?.startDate || !selected.endDate)
    return
  const wasValid = parseRangeValue(localValue.value).valid
  const changed = localDateValue.value?.getTime() !== selected.startDate.getTime()
    || localSecondDateValue.value?.getTime() !== selected.endDate.getTime()
  setRangeDates(selected.startDate, selected.endDate, true)
  singleFieldText.value = formattedRangeValue.value
  lastInputText.value = singleFieldText.value
  if (changed || !wasValid) {
    emitDateRangeChange(true)
  }
  closePopup(true)
}

function onPopupKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault()
    closePopup(true)
  }
}

function onInputKeydown(event: KeyboardEvent) {
  if ((event.altKey && event.key === 'ArrowDown') || event.key === 'F4') {
    event.preventDefault()
    openPopup()
  }
  else if (event.key === 'Escape' && popupOpen.value) {
    event.preventDefault()
    closePopup(true)
  }
}

onBeforeUnmount(() => document.removeEventListener('pointerdown', onDocumentPointerDown, true))

function formatRange(start: string, end: string) {
  return start && end ? `${start} ${activeDelimiter.value} ${end}` : start || end
}

function updateStart(start: string) {
  const nextStart = parseDateText(start)
  setRangeDates(nextStart, localSecondDateValue.value)
}

function updateEnd(end: string) {
  const nextEnd = parseDateText(end)
  setRangeDates(localDateValue.value, nextEnd, true)
}

function refreshFormattedRangeValue() {
  if (!localDateValue.value && !localSecondDateValue.value)
    return
  const nextValue = formatPropertyRange(localDateValue.value, localSecondDateValue.value)
  if (nextValue === localValue.value)
    return
  localValue.value = nextValue
  singleFieldText.value = nextValue
  lastInputText.value = nextValue
  emit('update:modelValue', nextValue)
}

function getDateApiProperty(name: 'minDate' | 'maxDate' | 'initialFocusedDateValue') {
  const value = getApiProperty(name)
  if (value instanceof Date)
    return Number.isNaN(value.getTime()) ? null : new Date(value)
  if (typeof value === 'string')
    return parseIsoDate(value.slice(0, 10))
  return null
}

function setDateApiProperty(name: 'minDate' | 'maxDate' | 'initialFocusedDateValue', value: Date | null | undefined) {
  assertDateValue(value ?? null)
  setApiProperty(name, value ? new Date(value) : null)
}

const api = {
  getId: () => controlId.value,
  getDomRef: (suffix?: string) => inputBaseRef.value?.getDomRef(suffix) ?? null,
  getFocusDomRef: () => inputRef.value,
  getIdForLabel: () => inputBaseRef.value?.getIdForLabel() ?? `${controlId.value}-inner`,
  setPreferUserInteraction: (prefer: boolean) => inputBaseRef.value?.setPreferUserInteraction(prefer),
  useEnabledPropagator: (enabled: boolean) => inputBaseRef.value?.useEnabledPropagator(enabled),
  focus: (options?: FocusOptions) => inputBaseRef.value?.focus(options),
  isA: (typeName: string | string[]) => {
    const types = Array.isArray(typeName) ? typeName : [typeName]
    return ['sap.m.DateRangeSelection', 'sap.m.DatePicker', 'sap.m.DateTimeField', 'sap.m.InputBase', 'sap.ui.core.Control'].some(type => types.includes(type))
      || inputBaseRef.value?.isA(typeName) || false
  },
  openBy: (domRef: HTMLElement) => {
    popupAnchor.value = domRef
    openPopup()
  },
  getValue: () => localValue.value,
  setValue: (value: string) => {
    if (value === localValue.value)
      return api
    const previousStart = localDateValue.value
    const previousEnd = localSecondDateValue.value
    localValue.value = value
    emit('update:modelValue', value)
    const parsed = parseRangeValue(value)
    const start = parsed.valid ? parsed.start : null
    const end = parsed.valid ? parsed.end : null
    storeRangeDates(...normalizeDateRange(start, end))
    singleFieldText.value = parsed.valid ? formatRangeValue(start, end) : value
    lastInputText.value = singleFieldText.value
    if (localDateValue.value?.getTime() !== previousStart?.getTime())
      emit('update:dateValue', localDateValue.value)
    if (localSecondDateValue.value?.getTime() !== previousEnd?.getTime())
      emit('update:secondDateValue', localSecondDateValue.value)
    if ((localDateValue.value ? toIsoDate(localDateValue.value) : '') !== (previousStart ? toIsoDate(previousStart) : ''))
      emit('update:startDate', localDateValue.value ? toIsoDate(localDateValue.value) : '')
    if ((localSecondDateValue.value ? toIsoDate(localSecondDateValue.value) : '') !== (previousEnd ? toIsoDate(previousEnd) : ''))
      emit('update:endDate', localSecondDateValue.value ? toIsoDate(localSecondDateValue.value) : '')
    return api
  },
  getDateValue: () => localDateValue.value,
  setDateValue: (value: Date | null) => {
    assertDateValue(value)
    if (value?.getTime() === localDateValue.value?.getTime())
      return api
    setRangeDates(value, localSecondDateValue.value)
    return api
  },
  getSecondDateValue: () => localSecondDateValue.value,
  setSecondDateValue: (value: Date | null) => {
    assertDateValue(value)
    if (value?.getTime() === localSecondDateValue.value?.getTime())
      return api
    setRangeDates(localDateValue.value, value)
    return api
  },
  getDelimiter: () => localDelimiter.value,
  setDelimiter: (value: string) => {
    if (value === localDelimiter.value)
      return api
    localDelimiter.value = value
    setApiProperty('delimiter', value)
    return api
  },
  getChangeEventParams: getChangeEventParameters,
  getFrom: () => localDateValue.value,
  setFrom: (value: Date | null) => api.setDateValue(value),
  getTo: () => localSecondDateValue.value,
  setTo: (value: Date | null) => api.setSecondDateValue(value),
  getStartDate: () => range.value.start,
  getEndDate: () => range.value.end,
  getFormFormattedValue: () => localValue.value,
  getFormValueProperty: () => 'value' as const,
  getFormObservingProperties: () => ['value'] as const,
  getFormRenderAsControl: () => false as const,
  getAccessibilityInfo: () => ({
    role: 'textbox',
    type: getUi5DateRangeSelectionAccessibilityType(resolvedLocale.value),
    description: [
      (parseRangeValue(localValue.value).valid ? formattedRangeValue.value : localValue.value) || inputPlaceholder.value,
      accessibilityLabelText.value,
      accessibilityDescriptionText.value,
      effectiveSettings.value.required ? getUi5InputBaseMessage('ELEMENT_REQUIRED') : '',
    ].filter(Boolean).join(' '),
    focusable: effectiveSettings.value.enabled && effectiveSettings.value.visible !== false,
    enabled: effectiveSettings.value.enabled,
    editable: effectiveSettings.value.editable,
  }),
  isValidValue: () => {
    return parseRangeValue(localValue.value).valid
  },
  getMetadata: () => ui5DateRangeSelectionMetadata,
} as unknown as Ui5DateRangeSelectionPublicApi

const apiRecord = api as unknown as Record<string, unknown>
for (const name of apiPropertyNames) {
  const suffix = `${name[0]!.toUpperCase()}${name.slice(1)}`
  const getter = `get${suffix}`
  const setter = `set${suffix}`
  if (typeof apiRecord[getter] !== 'function')
    apiRecord[getter] = () => getApiProperty(name)
  if (typeof apiRecord[setter] !== 'function') {
    apiRecord[setter] = (value: unknown) => {
      setApiProperty(name, value)
      return api
    }
  }
}

Object.assign(apiRecord, {
  setDisplayFormat: (value: string) => {
    setApiProperty('displayFormat', value)
    refreshFormattedRangeValue()
    return api
  },
  setValueFormat: (value: string) => {
    setApiProperty('valueFormat', value)
    console.warn('Property valueFormat is not supported in sap.m.DateRangeSelection control.')
    return api
  },
  setDisplayFormatType: (value: string | null) => {
    if (value !== null && value !== '' && !['Gregorian', 'Islamic', 'Japanese', 'Persian', 'Buddhist'].includes(value))
      throw new TypeError(`DateRangeSelection displayFormatType is invalid: ${value}`)
    setApiProperty('displayFormatType', value)
    refreshFormattedRangeValue()
    return api
  },
  setCalendarWeekNumbering: (value: string | null) => {
    if (value !== null && !['Default', 'ISO_8601', 'MiddleEastern', 'WesternTraditional'].includes(value))
      throw new TypeError(`DateRangeSelection calendarWeekNumbering is invalid: ${value}`)
    setApiProperty('calendarWeekNumbering', value)
    return api
  },
  getMinDate: () => getDateApiProperty('minDate'),
  setMinDate: (value: Date | null) => {
    setDateApiProperty('minDate', value)
    return api
  },
  getMaxDate: () => getDateApiProperty('maxDate'),
  setMaxDate: (value: Date | null) => {
    setDateApiProperty('maxDate', value)
    return api
  },
  getInitialFocusedDateValue: () => getDateApiProperty('initialFocusedDateValue'),
  setInitialFocusedDateValue: (value: Date | null) => {
    setDateApiProperty('initialFocusedDateValue', value)
    return api
  },
  setCurrentDateButton: (value: boolean) => {
    setApiProperty('showCurrentDateButton', value)
    return api
  },
  getSpecialDates: () => [...(effectiveSettings.value.specialDates ?? [])],
  addSpecialDate: (value: Ui5CalendarDateTypeRange) => {
    const current = [...(effectiveSettings.value.specialDates ?? [])]
    if (!current.includes(value))
      setApiProperty('specialDates', [...current, value])
    return api
  },
  insertSpecialDate: (value: Ui5CalendarDateTypeRange, index: number) => {
    const current = [...(effectiveSettings.value.specialDates ?? [])].filter(item => item !== value)
    const position = Math.max(0, Math.min(current.length, Math.trunc(index)))
    current.splice(position, 0, value)
    setApiProperty('specialDates', current)
    return api
  },
  indexOfSpecialDate: (value: Ui5CalendarDateTypeRange) => (effectiveSettings.value.specialDates ?? []).indexOf(value),
  removeSpecialDate: (value: Ui5CalendarDateTypeRange | number) => {
    const current = [...(effectiveSettings.value.specialDates ?? [])]
    const index = typeof value === 'number' ? value : current.indexOf(value)
    if (!Number.isInteger(index) || index < 0 || index >= current.length)
      return null
    const [removed] = current.splice(index, 1)
    setApiProperty('specialDates', current)
    return removed ?? null
  },
  removeAllSpecialDates: () => {
    const current = [...(effectiveSettings.value.specialDates ?? [])]
    setApiProperty('specialDates', [])
    return current
  },
  destroySpecialDates: () => {
    setApiProperty('specialDates', [])
    return api
  },
  getLegend: () => {
    const value = effectiveSettings.value.legend
    return typeof value === 'string' ? value : value?.getId() ?? null
  },
  setLegend: (value: string | Ui5DateRangeSelectionProps['legend']) => {
    setApiProperty('legend', value)
    return api
  },
  getAriaLabelledBy: () => {
    const value = effectiveSettings.value.ariaLabelledBy
    return Array.isArray(value) ? value : value ? [value] : []
  },
  addAriaLabelledBy: (value: string | { getId: () => string }) => {
    const ids = (api.getAriaLabelledBy?.() ?? []) as string[]
    const id = typeof value === 'string' ? value : value.getId()
    if (!ids.includes(id))
      setApiProperty('ariaLabelledBy', [...ids, id])
    return api
  },
  removeAriaLabelledBy: (value: string | number | { getId: () => string }) => removeAssociation('ariaLabelledBy', value),
  removeAllAriaLabelledBy: () => removeAllAssociations('ariaLabelledBy'),
  getAriaDescribedBy: () => {
    const value = effectiveSettings.value.ariaDescribedBy
    return Array.isArray(value) ? value : value ? [value] : []
  },
  addAriaDescribedBy: (value: string | { getId: () => string }) => {
    const ids = (api.getAriaDescribedBy?.() ?? []) as string[]
    const id = typeof value === 'string' ? value : value.getId()
    if (!ids.includes(id))
      setApiProperty('ariaDescribedBy', [...ids, id])
    return api
  },
  removeAriaDescribedBy: (value: string | number | { getId: () => string }) => removeAssociation('ariaDescribedBy', value),
  removeAllAriaDescribedBy: () => removeAllAssociations('ariaDescribedBy'),
})

function associationPropertyIds(name: 'ariaLabelledBy' | 'ariaDescribedBy') {
  const value = effectiveSettings.value[name]
  return Array.isArray(value) ? [...value] : value ? [value] : []
}

function removeAssociation(name: 'ariaLabelledBy' | 'ariaDescribedBy', value: string | number | { getId: () => string }) {
  const ids = associationPropertyIds(name)
  const id = typeof value === 'string' ? value : typeof value === 'number' ? ids[value] : value.getId()
  const index = typeof value === 'number' ? value : ids.indexOf(id ?? '')
  if (index < 0 || index >= ids.length)
    return null
  const [removed] = ids.splice(index, 1)
  setApiProperty(name, ids)
  return removed ?? null
}

function removeAllAssociations(name: 'ariaLabelledBy' | 'ariaDescribedBy') {
  const ids = associationPropertyIds(name)
  setApiProperty(name, [])
  return ids
}

const exposedApi = new Proxy(api, {
  get(target, key, receiver) {
    if (Reflect.has(target, key))
      return Reflect.get(target, key, receiver)
    const value = inputBaseRef.value?.[key as keyof Ui5InputBasePublicApi]
    return typeof value === 'function' ? value.bind(inputBaseRef.value) : value
  },
})

managedApi = withUi5ControlBase(exposedApi, ui5DateRangeSelectionMetadata, { instance: getCurrentInstance() }) as ManagedDateRangeApi
defineExpose(managedApi)
</script>

<template>
  <Ui5InputBase
    v-if="singleField"
    :id="controlId"
    ref="inputBaseRef"
    class="sapMDatePicker sapMDateRangeSelection"
    :class="{ sapMDatePickerHiddenInput: effectiveSettings.hideInput }"
    :model-value="singleFieldText"
    :width="effectiveSettings.width || '100%'"
    :enabled="effectiveSettings.enabled"
    :blocked="effectiveSettings.blocked"
    :busy="effectiveSettings.busy"
    :busy-indicator-delay="effectiveSettings.busyIndicatorDelay"
    :busy-indicator-size="effectiveSettings.busyIndicatorSize"
    :editable="effectiveSettings.editable"
    :required="effectiveSettings.required"
    :visible="effectiveSettings.visible !== false"
    :field-group-ids="effectiveSettings.fieldGroupIds"
    :value-state="effectiveSettings.valueState"
    :value-state-text="effectiveSettings.valueStateText"
    :formatted-value-state-text="effectiveSettings.formattedValueStateText"
    :show-value-state-message="effectiveSettings.showValueStateMessage"
    :text-align="effectiveSettings.textAlign"
    :text-direction="effectiveSettings.textDirection"
    :name="effectiveSettings.name"
    :placeholder="inputPlaceholder"
    :tooltip="getTooltipText(effectiveSettings.tooltip)"
    :update-managed-value-on-input="false"
    :change-event-parameters="getChangeEventParameters"
    :aria-label="ariaLabel"
    :aria-labelledby="effectiveSettings.ariaLabelledBy"
    :aria-describedby="effectiveSettings.ariaDescribedBy"
    autocomplete="off"
    :max-length="512"
    :native-readonly="phoneMode"
    :input-aria-haspopup="effectiveSettings.enabled && effectiveSettings.editable && !effectiveSettings.blocked ? 'grid' : undefined"
    :input-aria-expanded="popupOpen"
    :input-aria-role-description="getUi5DateRangeSelectionAccessibilityType(resolvedLocale)"
    @input="(_value, event) => onSingleFieldInput(event)"
    @change="(_value, event) => onSingleFieldChange(event)"
    @keydown="onInputKeydown"
    @tap="openPopup"
  >
    <template #endIcon>
      <button v-if="effectiveSettings.editable" class="sapMInputBaseIcon sapMInputBaseIconEvents sapMInputBaseIconOnly ui5-date-range-selection-trigger" type="button" :disabled="!effectiveSettings.enabled || effectiveSettings.blocked" tabindex="-1" :aria-hidden="true" @mousedown.prevent @click="popupOpen ? closePopup(true) : openPopup()">
        <span class="sapUiIcon" :data-sap-ui-icon-content="sapIconRegistry['appointment-2'].content" style="font-family: 'SAP-icons'" aria-hidden="true" />
      </button>
    </template>
    <template #overlay>
      <Teleport to="body">
        <div v-if="popupOpen && phoneMode" class="ui5-vue-date-range-selection-phone-backdrop sapMDialogBlockLayer" aria-hidden="true" />
        <div v-if="popupOpen" :id="`${controlId}-calendar-popup`" ref="popupRef" class="sapMResponsivePopover sapMRPCalendar ui5-vue-date-range-selection-popup" :class="[phoneMode ? ['sapMDialog', 'sapMDialog-CTX', 'sapMPopup-CTX', 'sapMDialogStretched', 'sapMDialogPhone', 'sapUiPopupInitial', 'sapUiShd', 'sapUiUserSelectable', 'sapMDialogOpen', 'ui5-vue-date-range-selection-phone'] : ['sapMPopover', 'sapMPopoverWithoutBar', 'sapMPopoverWithoutSubHeader', 'sapMPopoverWithFooter', 'sapMPopup-CTX', 'sapUiShd']]" :style="{ left: `${popupPosition.left}px`, top: `${popupPosition.top}px` }" role="dialog" :aria-modal="phoneMode ? 'true' : undefined" :aria-labelledby="popupAccessibleNameId" @keydown="onPopupKeydown">
          <span :id="popupAccessibleNameId" class="sapUiInvisibleText">{{ popupAccessibleName }}</span>
          <header v-if="phoneMode" class="ui5-date-range-selection-header sapMDialogTitle sapMBar sapMHeader-CTX">
            <span class="sapMTitle">{{ accessibilityLabelText || ariaLabel?.trim() || getUi5DatePickerPopoverMessage(resolvedLocale, 'DATEPICKER_DEFAULT_TITLE') }}</span>
          </header>
          <div :class="phoneMode ? 'sapMDialogSection ui5-date-range-selection-dialog-content' : 'sapMPopoverCont sapUiScrollDelegate'" @keydown="onPopupKeydown">
            <div :class="phoneMode ? 'sapMDialogScroll' : undefined">
              <div :class="phoneMode ? 'sapMDialogScrollCont sapMDialogStretchContent' : undefined">
                <Ui5Calendar :id="`${controlId}-calendar`" ref="calendarRef" :class="{ sapUiSizeCompact: compactMode }" :locale="resolvedLocale" :min-date="effectiveSettings.minDate" :max-date="effectiveSettings.maxDate" :special-dates="effectiveSettings.specialDates" :calendar-week-numbering="effectiveSettings.calendarWeekNumbering" :primary-calendar-type="effectiveSettings.displayFormatType || null" :secondary-calendar-type="effectiveSettings.secondaryCalendarType" :legend="effectiveSettings.legend" :show-current-date-button="effectiveSettings.showCurrentDateButton" :interval-selection="true" :selection-unit="rangeSelectionUnit" :single-selection="true" :selected-dates="calendarSelection.length ? calendarSelection : calendarDates" :initial-focused-date="calendarSelection[0]?.startDate ?? calendarSelection[0]?.endDate ?? effectiveSettings.initialFocusedDateValue ?? undefined" @update:selected-dates="commitCalendarRange" @start-date-change="onCalendarNavigate" />
                <div v-if="effectiveSettings.showFooter && !phoneMode" class="ui5-vue-date-range-selection-footer sapMBar sapMIBar sapMFooter-CTX">
                  <Ui5Button :text="footerLabels.confirm" type="Emphasized" :enabled="hasCompleteCalendarRange" @press="confirmRange" />
                  <Ui5Button :text="footerLabels.cancel" @press="closePopup(true)" />
                </div>
              </div>
            </div>
          </div>
          <div v-if="phoneMode" class="sapMDialogFooter" role="region" :aria-label="getUi5DatePickerPopoverMessage(resolvedLocale, 'DIALOG_REGION_FOOTER')">
            <div class="ui5-vue-date-range-selection-footer sapMBar sapMIBar sapMFooter-CTX">
              <Ui5Button :text="footerLabels.confirm" class="sapMDialogBeginButton" type="Emphasized" :enabled="hasCompleteCalendarRange" @press="confirmRange" />
              <Ui5Button :text="footerLabels.cancel" class="sapMDialogEndButton" @press="closePopup(true)" />
            </div>
          </div>
        </div>
      </Teleport>
    </template>
  </Ui5InputBase>
  <div v-else v-show="effectiveSettings.visible !== false" :id="controlId" class="ui5-vue-date-range-selection">
    <Ui5DatePicker
      :id="`${controlId}-start`"
      :model-value="range.start"
      :locale="locale"
      :display-format="effectiveSettings.displayFormat || 'medium'"
      :min-date="effectiveSettings.minDate"
      :max-date="effectiveSettings.maxDate"
      :width="effectiveSettings.width"
      :hide-input="effectiveSettings.hideInput"
      :enabled="effectiveSettings.enabled"
      :blocked="effectiveSettings.blocked"
      :editable="effectiveSettings.editable"
      :required="effectiveSettings.required"
      :name="effectiveSettings.name"
      :placeholder="effectiveSettings.placeholder"
      :value-state="effectiveSettings.valueState"
      :value-state-text="effectiveSettings.valueStateText"
      :formatted-value-state-text="effectiveSettings.formattedValueStateText"
      :show-value-state-message="effectiveSettings.showValueStateMessage"
      :text-align="effectiveSettings.textAlign"
      :text-direction="effectiveSettings.textDirection"
      :aria-label="ariaLabel"
      :aria-labelledby="effectiveSettings.ariaLabelledBy"
      :aria-describedby="effectiveSettings.ariaDescribedBy"
      @update:model-value="updateStart"
      @input="(value, event) => emit('input', formatRange(value, range.end), event)"
      @change="(_value, valid, event) => emitDateRangeChange(valid, event)"
      @open="emit('open')"
      @close="emit('close')"
    />
    <span class="ui5-vue-date-range-selection-separator" aria-hidden="true">{{ activeDelimiter }}</span>
    <Ui5DatePicker
      :id="`${controlId}-end`"
      :model-value="range.end"
      :locale="locale"
      :display-format="effectiveSettings.displayFormat || 'medium'"
      :min-date="range.start || effectiveSettings.minDate"
      :max-date="effectiveSettings.maxDate"
      :width="effectiveSettings.width"
      :hide-input="effectiveSettings.hideInput"
      :enabled="effectiveSettings.enabled"
      :blocked="effectiveSettings.blocked"
      :editable="effectiveSettings.editable"
      :required="effectiveSettings.required"
      :name="effectiveSettings.name"
      :placeholder="effectiveSettings.placeholder"
      :value-state="effectiveSettings.valueState"
      :value-state-text="effectiveSettings.valueStateText"
      :formatted-value-state-text="effectiveSettings.formattedValueStateText"
      :show-value-state-message="effectiveSettings.showValueStateMessage"
      :text-align="effectiveSettings.textAlign"
      :text-direction="effectiveSettings.textDirection"
      :aria-label="ariaLabel"
      :aria-labelledby="effectiveSettings.ariaLabelledBy"
      :aria-describedby="effectiveSettings.ariaDescribedBy"
      @update:model-value="updateEnd"
      @input="(value, event) => emit('input', formatRange(range.start, value), event)"
      @change="(_value, valid, event) => emitDateRangeChange(valid, event)"
      @open="emit('open')"
      @close="emit('close')"
    />
  </div>
</template>

<style scoped>
.ui5-vue-date-range-selection {
  display: inline-flex;
  align-items: start;
  gap: 0.375rem;
  max-width: 100%;
}

.ui5-vue-date-range-selection-separator {
  align-self: center;
  color: var(--sapField_TextColor, #1d2d3e);
}

.ui5-vue-date-range-selection-popup {
  position: fixed;
  z-index: 10000;
  width: 20.125rem;
  max-width: calc(100vw - 0.5rem);
  border: 0;
  border-radius: 0.5rem;
  background: var(--sapGroup_ContentBackground, #fff);
  box-shadow: var(--sapContent_Shadow1, 0 0.25rem 0.5rem #0003);
}

.sapUiSizeCompact .ui5-vue-date-range-selection-popup {
  width: 17.125rem;
}

.ui5-vue-date-range-selection-phone {
  position: fixed;
  z-index: 10000;
  box-sizing: border-box;
  inset: 0;
  width: 100vw !important;
  min-width: 0 !important;
  max-width: none !important;
  height: 100vh !important;
  height: 100dvh !important;
  max-height: none !important;
  padding-bottom: env(safe-area-inset-bottom, 0);
  overflow: hidden;
  border: 0;
  border-radius: 0;
  box-shadow: none;
  display: flex;
  flex-direction: column;
}

.ui5-vue-date-range-selection-phone .sapUiCal {
  width: 100%;
}

.ui5-vue-date-range-selection-phone .sapMDialogScroll,
.ui5-vue-date-range-selection-phone .sapMDialogScrollCont,
.ui5-vue-date-range-selection-phone .sapUiCal {
  min-height: 100%;
}

.ui5-date-range-selection-header {
  display: flex;
  flex: 0 0 2.75rem;
  align-items: center;
  box-sizing: border-box;
  min-height: 2.75rem;
  padding: 0 1rem;
}

.ui5-date-range-selection-dialog-content {
  flex: 1 1 auto;
  min-height: 0;
  overflow: auto;
}

.ui5-vue-date-range-selection-footer {
  display: flex;
  justify-content: flex-end;
  gap: 0.5rem;
  box-sizing: border-box;
  padding: 0 0.5rem;
}

:global(.ui5-vue-date-range-selection-phone-backdrop) {
  position: fixed;
  z-index: 9999;
  inset: 0;
  background: var(--sapBlockLayer_Background, rgb(0 0 0 / 40%));
}

.ui5-date-range-selection-trigger {
  display: grid;
  place-items: center;
  padding: 0;
  border: 0;
  color: inherit;
  background: transparent;
  cursor: pointer;
}
</style>
