<script setup lang="ts">
import type {
  Ui5TimePickerSliderColumnKey,
  Ui5TimePickerSlidersEvent,
  Ui5TimePickerSlidersProps,
  Ui5TimePickerSlidersPublicApi,
} from './ui5TimePickerSliders'
import type { Ui5WheelSliderPublicApi } from './ui5WheelSlider'
import { computed, getCurrentInstance, nextTick, ref, useId, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { getUi5FlexibleDayPeriodName } from './ui5FlexibleDayPeriod'
import { sapIconRegistry } from './ui5IconRegistry'
import { getUi5TimePickerPattern } from './ui5TimePickerMask'
import { getUi5TimePickerMessage } from './ui5TimePickerMessages'
import { ui5TimePickerSlidersMetadata } from './ui5TimePickerSlidersMetadata'
import Ui5WheelSlider from './Ui5WheelSlider.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5TimePickerSlidersProps>(), {
  minutesStep: 1,
  secondsStep: 1,
  value: null,
  valueFormat: null,
  support2400: false,
})
const emit = defineEmits<{
  'update:value': [value: string | null]
  'change': [event: Ui5TimePickerSlidersEvent]
  'currentTime': []
}>()
/** SAP locale ids use underscores (`ar_EG`); Intl requires BCP 47 tags (`ar-EG`). */
function toIntlLocale(locale: string | null | undefined) {
  return locale ? locale.replaceAll('_', '-') : undefined
}
let api!: Ui5TimePickerSlidersPublicApi
const id = props.id || `ui5-time-picker-sliders-${useId()}`
const root = ref<HTMLElement | null>(null)
const localeId = ref(props.localeId)
const displayFormat = ref(props.displayFormat)
const minutesStep = ref(Math.max(1, props.minutesStep || 1))
const secondsStep = ref(Math.max(1, props.secondsStep || 1))
const width = ref(props.width)
const height = ref(props.height)
const valueFormat = ref(props.valueFormat)
const labelText = ref(props.labelText)
const localValue = ref<string | null>(props.value)
const support2400 = ref(props.support2400)
const clockMode = ref(props.clockMode ?? false)
const showCurrentTimeButton = ref(props.showCurrentTimeButton ?? false)
const hour = ref(0)
const endOfDay = ref(false)
const minute = ref(0)
const second = ref(0)
const minuteItemValue = ref(0)
const secondItemValue = ref(0)
const period = ref<'am' | 'pm'>('am')
const expandedColumn = ref<Ui5TimePickerSliderColumnKey | null>(null)
const activeClockKey = ref<Ui5TimePickerSliderColumnKey>('hours')
/** TimePickerClocks sub-ids (`-btnH`, `-clockM`, `-now`, ...), only when the control has an id. */
function clockPartId(suffix: string, key?: Ui5TimePickerSliderColumnKey) {
  if (!props.id)
    return undefined
  const letter = key === 'hours' ? 'H' : key === 'minutes' ? 'M' : key === 'seconds' ? 'S' : ''
  return `${props.id}-${suffix}${letter}`
}
const columnRefs = new Map<Ui5TimePickerSliderColumnKey, Ui5WheelSliderPublicApi>()
const hourCycle12 = computed(() => {
  const locale = localeId.value || undefined
  if (displayFormat.value)
    return /[hK]/.test(displayFormat.value) && !/[Hk]/.test(displayFormat.value)
  return (
    new Intl.DateTimeFormat(toIntlLocale(locale), { hour: 'numeric' })
      .resolvedOptions()
      .hourCycle
      ?.startsWith('h1') ?? false
  )
})
const effectiveDisplayFormat = computed(() => displayFormat.value || getUi5TimePickerPattern('medium', toIntlLocale(localeId.value)))
const columns = computed(() => {
  const format = effectiveDisplayFormat.value
  const result: {
    key: Ui5TimePickerSliderColumnKey
    label: string
    values: (number | string)[]
    selected: number | string
  }[] = []
  const tokens = format.match(/HH|H|kk|k|KK|K|hh|h|mm|m|ss|[sa]/g) || ['H', 'mm']
  const hourToken = tokens.find(
    token =>
      token === 'H' || token === 'HH' || token === 'k' || token === 'kk' || token === 'K' || token === 'KK' || token === 'h' || token === 'hh',
  )
  if (hourToken) {
    const vals = hourToken.startsWith('h')
      ? range(1, 12)
      : hourToken.startsWith('K')
        ? range(0, 11)
        : hourToken.startsWith('k')
          ? range(1, 24)
          : range(0, support2400.value ? 24 : 23)
    result.push({
      key: 'hours',
      label: getUi5TimePickerMessage(localeId.value, 'TIMEPICKER_LBL_HOURS'),
      values: vals,
      selected: hourToken.startsWith('h')
        ? hour.value % 12 || 12
        : hourToken.startsWith('K')
          ? hour.value % 12
          : hourToken.startsWith('k')
            ? hour.value || 24
            : endOfDay.value
              ? 24
              : hour.value,
    })
  }
  if (tokens.some(token => token === 'm' || token === 'mm')) {
    result.push({
      key: 'minutes',
      label: getUi5TimePickerMessage(localeId.value, 'TIMEPICKER_LBL_MINUTES'),
      values: stepValues(minutesStep.value, minuteItemValue.value),
      selected: minute.value,
    })
  }
  if (tokens.some(token => token === 's' || token === 'ss')) {
    result.push({
      key: 'seconds',
      label: getUi5TimePickerMessage(localeId.value, 'TIMEPICKER_LBL_SECONDS'),
      values: stepValues(secondsStep.value, secondItemValue.value),
      selected: second.value,
    })
  }
  if (tokens.includes('a')) {
    result.push({
      key: 'period',
      label: getUi5TimePickerMessage(localeId.value, 'TIMEPICKER_LBL_AMPM'),
      values: localizedPeriods(localeId.value),
      selected: localizedPeriods(localeId.value)[period.value === 'pm' ? 1 : 0]!,
    })
  }
  return result
})
const renderedColumns = computed(() => typeof document !== 'undefined' && document.documentElement.dir === 'rtl' ? [...columns.value].reverse() : columns.value)
const activeClock = computed(() => columns.value.find(column => column.key === activeClockKey.value && column.key !== 'period') ?? columns.value.find(column => column.key !== 'period'))
const clockFace = computed(() => {
  const column = activeClock.value
  if (!column)
    return { angleStep: 6, visualItems: [], selected: 0, selectedAngle: 360, selectedText: '0', min: 0, max: 59 }
  const isHours = column.key === 'hours'
  const tokens = effectiveDisplayFormat.value.match(/HH|H|kk|k|KK|K|hh|h|mm|m|ss|[sa]/g) || []
  const hourToken = tokens.find(token => /^[HK]+$/i.test(token)) ?? 'H'
  const isTwelveHour = isHours && (hourToken.startsWith('h') || hourToken.startsWith('K'))
  const zeroBasedTwelveHour = isHours && hourToken.startsWith('K')
  const max = isHours ? (isTwelveHour ? 12 : 24) : 60
  const min = zeroBasedTwelveHour || (isHours && !isTwelveHour && !hourToken.startsWith('k')) ? 0 : 1
  const displayStep = isHours ? (isTwelveHour ? 1 : 2) : 5
  const angleStep = isTwelveHour ? 6 : 360 / max
  const visualCount = 360 / angleStep
  const multiplier = visualCount / max
  const replacement = isHours ? (isTwelveHour ? zeroBasedTwelveHour ? 0 : -1 : hourToken.startsWith('k') || support2400.value ? 24 : 0) : 0
  const values: number[] = []
  if (isTwelveHour && zeroBasedTwelveHour) {
    values.push(...range(1, 11), 0)
  }
  else {
    const firstValue = isTwelveHour ? min : displayStep
    for (let value = firstValue; value < max; value += displayStep)
      values.push(value)
    values.push(replacement === -1 ? max : replacement)
  }
  const items = Array.from({ length: visualCount }, (_, index) => {
    const position = index + 1
    const valueIndex = position / (displayStep * multiplier) - 1
    const hasValue = position % (displayStep * multiplier) === 0
    const value = hasValue ? values[valueIndex] : undefined
    return { angle: position * angleStep, value, label: value === undefined ? '' : String(value) }
  })
  const rawSelected = Number(column.selected)
  const selected = rawSelected === 0 && replacement !== -1 ? max : rawSelected
  const selectedAngle = (isTwelveHour ? (zeroBasedTwelveHour && selected === 0 ? 12 : selected) * (360 / values.length) : selected * angleStep) || 360
  const selectedText = rawSelected === replacement && replacement !== -1 ? String(replacement) : String(rawSelected)
  const ariaMin = isHours ? min : 0
  const ariaMax = isHours
    ? isTwelveHour
      ? zeroBasedTwelveHour ? 11 : 12
      : hourToken.startsWith('k') || (support2400.value && !hourToken.startsWith('k'))
        ? 24
        : 23
    : max - 1
  return { angleStep, visualItems: items, selected: rawSelected, selectedAngle, selectedText, min: ariaMin, max: ariaMax }
})
function range(from: number, to: number, step = 1) {
  const values: number[] = []
  for (let i = from; i <= to; i += Math.max(1, step)) values.push(i)
  return values
}
function localizedPeriods(locale?: string) {
  const fmt = new Intl.DateTimeFormat(toIntlLocale(locale), {
    hour: 'numeric',
    hour12: true,
  })
  return [0, 12].map(
    hours =>
      fmt
        .formatToParts(new Date(2000, 0, 1, hours))
        .find(part => part.type === 'dayPeriod')
        ?.value
        || (hours ? 'PM' : 'AM'),
  )
}
function normalizePeriod(value: string, locale?: string) {
  return value.replace(/[\u061c\u200e\u200f\u202a\u202b\u202c]/g, '').replace(/[.\s]/g, '').toLocaleLowerCase(toIntlLocale(locale))
}
function flexibleDayPeriodName(hour: number, minute: number, token: string, locale?: string) {
  return getUi5FlexibleDayPeriodName(hour, minute, token, locale)
}
function localizedNumber(value: number, locale?: string, minimumIntegerDigits = 1) {
  return new Intl.NumberFormat(toIntlLocale(locale), {
    useGrouping: false,
    minimumIntegerDigits,
  }).format(value)
}
function parseLocalizedNumber(value: string, locale?: string) {
  const formatter = new Intl.NumberFormat(toIntlLocale(locale), { useGrouping: false })
  const digits = new Map(Array.from({ length: 10 }, (_, digit) => [formatter.format(digit), String(digit)]))
  return Number(Array.from(value, character => digits.get(character) ?? character).join(''))
}
function stepValues(step: number, selected: number) {
  const values = range(0, 59, step)
  return values.includes(selected) ? values : [...values, selected].sort((a, b) => a - b)
}
function parseValue(input: string | null) {
  if (!input)
    return
  const fmt = valueFormat.value || effectiveDisplayFormat.value
  const tokens = fmt.match(/HH|H|kk|k|KK|K|hh|h|mm|m|ss|B{1,5}|[sa]/g) || []
  const re = new RegExp(
    `^${fmt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/HH|H|kk|k|KK|K|hh|h|mm|m|ss|B{1,5}|[sa]/g, token => (token === 'a' || token.startsWith('B') ? '(.+?)' : '(\\p{N}{1,2})'))}$`,
    'iu',
  )
  const values = input.match(re)
  if (!values)
    return
  let parsedHour: number | undefined
  let parsedMinute = 0
  let parsedSecond = 0
  let parsedPeriod: 'am' | 'pm' = 'am'
  let flexiblePeriod: string | undefined
  let invalidPeriod = false
  tokens.forEach((token, index) => {
    const raw = values[index + 1]!
    if (/^[HK]+$/i.test(token)) {
      parsedHour = parseLocalizedNumber(raw, localeId.value)
    }
    else if (token === 'm' || token === 'mm') {
      parsedMinute = parseLocalizedNumber(raw, localeId.value)
    }
    else if (token === 's' || token === 'ss') {
      parsedSecond = parseLocalizedNumber(raw, localeId.value)
    }
    else if (token === 'a') {
      const period = normalizePeriod(raw, localeId.value)
      const [am, pm] = localizedPeriods(localeId.value).map(value => normalizePeriod(value, localeId.value))
      if (period === pm)
        parsedPeriod = 'pm'
      else if (period === am)
        parsedPeriod = 'am'
      else
        invalidPeriod = true
    }
    else if (token.startsWith('B')) {
      flexiblePeriod = raw
    }
  })
  if (invalidPeriod)
    return
  if (parsedHour !== undefined) {
    const hourToken = tokens.find(token => /^[HK]+$/i.test(token)) ?? 'H'
    const isValidHour = hourToken.startsWith('h')
      ? parsedHour >= 1 && parsedHour <= 12
      : hourToken.startsWith('K')
        ? parsedHour >= 0 && parsedHour <= 11
        : hourToken.startsWith('k')
          ? parsedHour >= 1 && parsedHour <= 24
          : parsedHour >= 0 && (parsedHour <= 23 || (support2400.value && parsedHour === 24))
    if (!isValidHour || !Number.isInteger(parsedHour) || parsedMinute < 0 || parsedMinute > 59 || parsedSecond < 0 || parsedSecond > 59)
      return
    if (flexiblePeriod) {
      const period = normalizePeriod(flexiblePeriod, localeId.value)
      const baseHour = hourToken.startsWith('h') || hourToken.startsWith('K')
        ? hourToken.startsWith('K') ? parsedHour : parsedHour % 12
        : hourToken.startsWith('k') ? parsedHour % 24 : parsedHour
      const basePeriod = normalizePeriod(flexibleDayPeriodName(baseHour, parsedMinute, tokens.find(token => token.startsWith('B'))!, localeId.value), localeId.value)
      const shiftedPeriod = baseHour < 12
        ? normalizePeriod(flexibleDayPeriodName(baseHour + 12, parsedMinute, tokens.find(token => token.startsWith('B'))!, localeId.value), localeId.value)
        : basePeriod
      if (hourToken.startsWith('h') || hourToken.startsWith('K')) {
        if (period !== basePeriod && period !== shiftedPeriod)
          return
        parsedPeriod = period === shiftedPeriod ? 'pm' : 'am'
      }
      else if (baseHour < 12 && period === shiftedPeriod) {
        parsedHour = baseHour + 12
      }
      else if (period !== basePeriod) {
        return
      }
    }
    endOfDay.value = hourToken.startsWith('H') && support2400.value && parsedHour === 24
    if (hourToken.startsWith('h'))
      parsedHour = (parsedHour % 12) + (parsedPeriod === 'pm' ? 12 : 0)
    else if (hourToken.startsWith('K'))
      parsedHour = (parsedHour % 12) + (parsedPeriod === 'pm' ? 12 : 0)
    else if (hourToken.startsWith('k'))
      parsedHour %= 24
    else if (endOfDay.value)
      parsedHour = 0
    hour.value = Math.min(23, Math.max(0, parsedHour))
  }
  minute.value = Math.min(59, Math.max(0, parsedMinute))
  second.value = Math.min(59, Math.max(0, parsedSecond))
  if (endOfDay.value)
    minute.value = second.value = 0
  minuteItemValue.value = minute.value
  secondItemValue.value = second.value
  period.value = hour.value >= 12 ? 'pm' : 'am'
}
function pad(value: number, token: string) {
  return localizedNumber(value, localeId.value, token.length === 2 ? 2 : 1)
}
function formatValue() {
  const fmt = valueFormat.value || effectiveDisplayFormat.value
  return fmt.replace(/HH|H|kk|k|KK|K|hh|h|mm|m|ss|B{1,5}|[sa]/g, (token) => {
    if (token === 'H' || token === 'HH') {
      return pad(endOfDay.value && support2400.value ? 24 : hour.value, token)
    }
    if (token === 'k' || token === 'kk')
      return pad(hour.value || 24, token)
    if (token === 'K' || token === 'KK')
      return pad(hour.value % 12, token)
    if (token === 'h' || token === 'hh')
      return pad(hour.value % 12 || 12, token)
    if (token === 'm' || token === 'mm')
      return pad(minute.value, token)
    if (token === 's' || token === 'ss')
      return pad(second.value, token)
    if (token.startsWith('B'))
      return flexibleDayPeriodName(hour.value, minute.value, token, localeId.value)
    return localizedPeriods(localeId.value)[period.value === 'pm' ? 1 : 0]!
  })
}
function makeEvent(value: string): Ui5TimePickerSlidersEvent {
  const parameters = Object.freeze({ value })
  return {
    type: 'change',
    target: api,
    parameters,
    getId: () => 'change',
    getSource: () => api,
    getParameter: name => parameters[name],
    getParameters: () => parameters,
  }
}
function selectValue(
  key: Ui5TimePickerSliderColumnKey,
  selected: number | string,
) {
  if (endOfDay.value && (key === 'minutes' || key === 'seconds'))
    return
  if (key === 'hours') {
    const wasEndOfDay = endOfDay.value
    const n = Number(selected)
    const hourToken = effectiveDisplayFormat.value.match(/HH|H|kk|k|KK|K|hh|h|mm|m|ss|[sa]/g)?.find(token => /^[HK]+$/i.test(token)) ?? 'H'
    endOfDay.value = hourToken.startsWith('H') && n === 24 && support2400.value
    hour.value = hourToken.startsWith('h') || hourToken.startsWith('K')
      ? n % 12 + (period.value === 'pm' ? 12 : 0)
      : hourToken.startsWith('k')
        ? n === 24 ? 0 : n
        : n === 24 ? 0 : n
    if (endOfDay.value && !wasEndOfDay) {
      previousTime = { minute: minute.value, second: second.value }
      minute.value = second.value = 0
    }
    else if (wasEndOfDay && !endOfDay.value && previousTime) {
      minute.value = previousTime.minute
      second.value = previousTime.second
    }
  }
  else if (key === 'minutes') {
    minute.value = Number(selected)
    if (minute.value > 0)
      endOfDay.value = false
  }
  else if (key === 'seconds') {
    second.value = Number(selected)
    if (second.value > 0)
      endOfDay.value = false
  }
  else {
    const values = localizedPeriods(localeId.value)
    period.value = selected === 'pm' || selected === values[1] ? 'pm' : 'am'
    if (hourCycle12.value)
      hour.value = (hour.value % 12) + (period.value === 'pm' ? 12 : 0)
  }
  if (clockMode.value)
    commitSelection()
  if (clockMode.value && key !== 'period') {
    const keys = columns.value.filter(item => item.key !== 'period').map(item => item.key)
    const index = keys.indexOf(key)
    activeClockKey.value = keys[Math.min(index + 1, keys.length - 1)] ?? key
  }
}
function selectClockPosition(event: PointerEvent) {
  const column = activeClock.value
  if (!column)
    return
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect()
  const dx = event.clientX - rect.left - rect.width / 2
  const dy = event.clientY - rect.top - rect.height / 2
  const angle = (Math.atan2(dy, dx) * 180 / Math.PI + 90 + 360) % 360
  let value: number
  if (column.key === 'hours') {
    const hourToken = effectiveDisplayFormat.value.match(/HH|H|kk|k|KK|K|hh|h/)?.[0] ?? 'HH'
    const zeroBasedTwelveHour = hourToken.startsWith('K')
    const oneBased24Hour = hourToken.startsWith('k')
    const total = hourCycle12.value ? 12 : 24
    const index = Math.round(angle / (360 / total)) % total
    value = hourCycle12.value ? zeroBasedTwelveHour ? index : (index || 12) : oneBased24Hour ? (index || 24) : index
    if (!hourCycle12.value && !oneBased24Hour && value === 0 && support2400.value)
      value = 24
  }
  else {
    const step = column.key === 'minutes' ? minutesStep.value : secondsStep.value
    value = Math.round((angle / 6) / step) * step % 60
  }
  selectValue(column.key, value)
}
function onClockKeydown(event: KeyboardEvent) {
  const direction = event.key === 'PageUp' || event.key === 'ArrowUp'
    ? 1
    : event.key === 'PageDown' || event.key === 'ArrowDown'
      ? -1
      : 0
  if (direction && (event.key === 'PageUp' || event.key === 'PageDown')) {
    const key = event.ctrlKey || event.metaKey
      ? 'seconds'
      : event.shiftKey
        ? 'minutes'
        : 'hours'
    const column = columns.value.find(item => item.key === key)
    if (!column)
      return
    event.preventDefault()
    const index = column.values.indexOf(column.selected)
    const next = (index + direction + column.values.length) % column.values.length
    selectValue(key, column.values[next]!)
    activeClockKey.value = key
    return
  }
  if (event.key === 'a' || event.key === 'A' || event.key === 'p' || event.key === 'P') {
    const periodColumn = columns.value.find(item => item.key === 'period')
    if (!periodColumn)
      return
    event.preventDefault()
    selectValue('period', periodColumn.values[event.key.toLowerCase() === 'p' ? 1 : 0]!)
    return
  }
  const column = activeClock.value
  if (!column || !direction || event.altKey || event.metaKey)
    return
  event.preventDefault()
  const values = column.values
  const index = values.indexOf(column.selected)
  const next = (index + direction + values.length) % values.length
  selectValue(column.key, values[next]!)
}
function displayClockValue(column: typeof columns.value[number]) {
  const value = column.key === 'hours' && hourCycle12.value
    ? Number(column.selected)
    : Number(column.selected)
  const token = column.key === 'hours'
    ? effectiveDisplayFormat.value.match(/HH|H|kk|k|KK|K|hh|h/)?.[0] ?? 'HH'
    : column.key === 'minutes'
      ? effectiveDisplayFormat.value.match(/mm|m/)?.[0] ?? 'mm'
      : effectiveDisplayFormat.value.match(/ss|s/)?.[0] ?? 'ss'
  return pad(value, token)
}
function getTimeValues() {
  const date = new Date()
  date.setHours(hour.value, minute.value, second.value, 0)
  return date
}
let previousTime: { minute: number, second: number } | undefined
function commitSelection() {
  minuteItemValue.value = minute.value
  secondItemValue.value = second.value
  const value = formatValue()
  localValue.value = value
  emit('update:value', value)
  emit('change', makeEvent(value))
}
function collapseAll() {
  for (const slider of columnRefs.values()) {
    if (slider.getIsExpanded())
      slider.setIsExpanded(false)
  }
  expandedColumn.value = null
  return api
}
function openFirstSlider() {
  const first = columns.value[0]?.key
  if (first) {
    columnRefs.get(first)?.setIsExpanded(true)
    void nextTick(() => columnRefs.get(first)?.focus())
  }
  return api
}
function setColumnRef(key: Ui5TimePickerSliderColumnKey, slider: unknown) {
  if (slider)
    columnRefs.set(key, slider as Ui5WheelSliderPublicApi)
  else columnRefs.delete(key)
}
function setExpanded(key: Ui5TimePickerSliderColumnKey, expanded: boolean) {
  if (expanded) {
    for (const [otherKey, slider] of columnRefs) {
      if (otherKey !== key && slider.getIsExpanded())
        slider.setIsExpanded(false)
    }
    expandedColumn.value = key
  }
  else if (expandedColumn.value === key) {
    expandedColumn.value = null
  }
}
function onSliderKeydown(event: KeyboardEvent) {
  if (clockMode.value || !['Home', 'End', 'ArrowLeft', 'ArrowRight'].includes(event.key))
    return
  const index = columns.value.findIndex(column => columnRefs.get(column.key)?.getDomRef() === event.target)
  if (index < 0)
    return
  const last = columns.value.length - 1
  const next = event.key === 'Home' ? 0 : event.key === 'End' ? last : (index + (event.key === 'ArrowLeft' ? -1 : 1) + last + 1) % (last + 1)
  const column = columns.value[next]
  if (column && !(endOfDay.value && (column.key === 'minutes' || column.key === 'seconds'))) {
    event.preventDefault()
    columnRefs.get(column.key)?.focus()
  }
}
function onContainerWheel(event: WheelEvent) {
  const slider = expandedColumn.value ? columnRefs.get(expandedColumn.value) : null
  const inner = slider?.getDomRef()?.querySelector('.sapMTimePickerSlider')
  if (!inner)
    return
  const forwarded = new WheelEvent('wheel', { cancelable: true, deltaX: event.deltaX, deltaY: event.deltaY, deltaMode: event.deltaMode })
  inner.dispatchEvent(forwarded)
  if (forwarded.defaultPrevented)
    event.preventDefault()
}
function columnItems(column: typeof columns.value[number]) {
  return column.values.map((value, index) => ({
    key: column.key === 'period' ? index === 0 ? 'am' : 'pm' : String(value),
    text: typeof value === 'number' ? String(value).padStart(column.key === 'hours' && !/HH|hh|kk|KK/.test(effectiveDisplayFormat.value) ? 1 : 2, '0') : value,
  }))
}
function setMinutesStep(value: number) {
  minutesStep.value = Math.max(1, value || 1)
  return api
}
function setSecondsStep(value: number) {
  secondsStep.value = Math.max(1, value || 1)
  return api
}
function setValue(value: string | null) {
  localValue.value = value
  if (value) {
    parseValue(value)
  }
  else {
    hour.value = 0
    endOfDay.value = false
    minute.value = 0
    second.value = 0
    period.value = 'am'
  }
  emit('update:value', value)
  return api
}
function setLocaleId(value: string) {
  localeId.value = value
  return api
}
function setDisplayFormat(value: string) {
  displayFormat.value = value
  return api
}
function setLabelText(value: string) {
  labelText.value = value
  return api
}
function setWidth(value: string) {
  width.value = value
  return api
}
function setHeight(value: string) {
  height.value = value
  return api
}
function setValueFormat(value: string | null) {
  valueFormat.value = value
  return api
}
function setSupport2400(value: boolean) {
  support2400.value = value
  return api
}
watch(
  () => props.value,
  (value) => {
    localValue.value = value
    parseValue(value)
  },
  { immediate: true },
)
watch(
  () => props.localeId,
  value => (localeId.value = value),
)
watch(
  () => props.displayFormat,
  value => (displayFormat.value = value),
)
watch(
  () => props.minutesStep,
  value => (minutesStep.value = Math.max(1, value || 1)),
)
watch(
  () => props.secondsStep,
  value => (secondsStep.value = Math.max(1, value || 1)),
)
watch(
  () => props.width,
  value => (width.value = value),
)
watch(
  () => props.height,
  value => (height.value = value),
)
watch(
  () => props.valueFormat,
  value => (valueFormat.value = value),
)
watch(
  () => props.labelText,
  value => (labelText.value = value),
)
watch(
  () => props.support2400,
  value => (support2400.value = value),
)
watch(() => props.clockMode, value => clockMode.value = value ?? false)
watch(() => props.showCurrentTimeButton, value => showCurrentTimeButton.value = value ?? false)
api = {
  getId: () => id,
  getDomRef: () => root.value,
  getMetadata: () => ui5TimePickerSlidersMetadata,
  isA: name => ui5TimePickerSlidersMetadata.isA(name),
  getLocaleId: () => localeId.value,
  setLocaleId,
  // TimePickerSliders#init applies the locale's medium time pattern.
  getDisplayFormat: () => displayFormat.value || getUi5TimePickerPattern('medium', toIntlLocale(localeId.value) ?? (typeof navigator === 'undefined' ? undefined : navigator.language)),
  setDisplayFormat,
  getLabelText: () => labelText.value,
  setLabelText,
  getMinutesStep: () => minutesStep.value,
  setMinutesStep,
  getSecondsStep: () => secondsStep.value,
  setSecondsStep,
  getWidth: () => width.value,
  setWidth,
  getHeight: () => height.value,
  setHeight,
  getValue: () => localValue.value,
  setValue,
  getValueFormat: () => valueFormat.value,
  setValueFormat,
  getSupport2400: () => support2400.value,
  setSupport2400,
  getTimeValues,
  collapseAll,
  openFirstSlider,
  focus: () => {
    root.value?.focus()
    return api
  },
}
defineExpose(withUi5ControlBase(api, ui5TimePickerSlidersMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <div
    :id="id"
    ref="root"
    v-bind="$attrs"
    :class="clockMode ? 'sapMTPClocksContainer' : 'sapMTimePickerContainer'"
    :style="{
      width: clockMode ? undefined : width,
      height: clockMode ? undefined : height,
    }"
    :aria-label="clockMode ? labelText || undefined : `${labelText || ''} ${getUi5TimePickerMessage(localeId, 'TIMEPICKER_SCREENREADER_TAG')}`.trim()"
    :role="clockMode ? 'group' : undefined"
    @keydown="onSliderKeydown"
    @wheel="onContainerWheel"
  >
    <template v-if="clockMode">
      <div class="sapMTPCButtons" dir="ltr" @keydown="onClockKeydown">
        <template v-for="(column, index) in columns.filter(item => item.key !== 'period')" :key="column.key">
          <button :id="clockPartId('btn', column.key)" class="sapMBtnBase sapMBtn sapMTPClockValueButton" :class="{ sapMTPClockValueButtonActive: activeClock?.key === column.key }" type="button" role="spinbutton" :aria-label="column.label" :aria-valuemin="column.key === 'hours' ? clockFace.min : 0" :aria-valuemax="column.key === 'hours' ? clockFace.max : 59" :aria-valuenow="Number(column.selected)" :aria-valuetext="displayClockValue(column)" @click="activeClockKey = column.key">
            <span class="sapMBtnInner sapMBtnHoverable sapMFocusable sapMBtnText sapMBtnDefault" :class="{ sapMToggleBtnPressed: activeClock?.key === column.key }">
              <span class="sapMBtnContent">{{ displayClockValue(column) }}</span>
            </span>
          </button>
          <span v-if="index < columns.filter(item => item.key !== 'period').length - 1" aria-hidden="true">:</span>
        </template>
        <div v-if="columns.some(item => item.key === 'period')" class="sapMSegB" role="group" :aria-label="getUi5TimePickerMessage(localeId, 'TIMEPICKER_LBL_AMPM')">
          <button v-for="item in columns.find(column => column.key === 'period')?.values" :key="item" type="button" class="sapMSegBBtn" :aria-pressed="item === localizedPeriods(localeId)[period === 'pm' ? 1 : 0]" @click="selectValue('period', item)">
            {{ item }}
          </button>
        </div>
        <button v-if="showCurrentTimeButton" :id="clockPartId('now')" class="sapMBtnBase sapMBtn sapMTPNow" type="button" :aria-label="getUi5TimePickerMessage(localeId, 'TIMEPICKER_TOOLTIP_NOW')" :title="getUi5TimePickerMessage(localeId, 'TIMEPICKER_TOOLTIP_NOW')" @click="emit('currentTime')">
          <span class="sapMBtnInner sapMBtnHoverable sapMFocusable sapMBtnIconFirst sapMBtnTransparent">
            <span class="sapUiIcon sapMBtnIcon sapMIcon" :data-sap-ui-icon-content="sapIconRegistry.present!.content" aria-hidden="true" style="font-family: 'SAP-icons'" />
          </span>
        </button>
      </div>
      <div class="sapMTPCClocks" role="group" :aria-label="activeClock?.label" tabindex="0" @keydown="onClockKeydown">
        <div :id="clockPartId('clock', activeClock?.key)" class="sapMTPClock sapMTPCDisplay" aria-hidden="true">
          <div class="sapMTPCDial" :data-label="activeClock?.label" />
          <div class="sapMTPCItems">
            <div v-for="item in clockFace.visualItems" :key="item.angle" class="sapMTPCItem" :class="`sapMTPCDeg${item.angle}`">
              <span v-if="item.value === undefined" class="sapMTPCMidDot" />
              <template v-else>
                <span class="sapMTPCDot" />
                <span class="sapMTPCNumber">{{ item.label }}</span>
              </template>
            </div>
            <div class="sapMTPCSelectedItem sapMTPCItem" :class="`sapMTPCDeg${clockFace.selectedAngle}`">
              <div class="sapMTPCMarker" />
              <div class="sapMTPCNumber sapMTPCSelected">
                {{ clockFace.selectedText }}
              </div>
            </div>
          </div>
          <div class="sapMTPClockCover" @pointerdown.prevent="selectClockPosition" />
        </div>
      </div>
    </template>
    <template v-else>
      <div class="sapMTimePickerContainerLabel">
        {{ labelText }}
      </div>
      <Ui5WheelSlider
        v-for="column in renderedColumns"
        :id="`${id}-${column.key}`"
        :key="column.key"
        :ref="(slider) => setColumnRef(column.key, slider)"
        time-picker
        :time-picker-locale="localeId"
        :time-picker-enabled="!(endOfDay && (column.key === 'minutes' || column.key === 'seconds'))"
        :label="column.label"
        :items="columnItems(column)"
        :selected-key="column.key === 'period' ? period : String(column.selected)"
        :is-cyclic="column.key !== 'period' && column.values.length > 2"
        :is-expanded="expandedColumn === column.key"
        @update:is-expanded="setExpanded(column.key, $event)"
        @selected-key-change="selectValue(column.key, $event.getParameter('newKey')!)"
        @collapsed="commitSelection"
      />
    </template>
  </div>
</template>

<style>
html:dir(rtl) .sapMTimePickerContainer .sapMTPColumn:not(:last-child),
html:dir(rtl) .sapMTimePickerContainer .sapMTPColumn.sapMTPSliderExpanded:not(:last-child) {
  margin-right: 0;
  margin-left: 0.5rem;
}
</style>
