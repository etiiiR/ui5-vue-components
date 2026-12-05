<script setup lang="ts">
import type { Ui5CalendarDateRange } from './ui5Calendar'
import type { Ui5DynamicDateRangeEvent, Ui5DynamicDateRangeOption, Ui5DynamicDateRangeProps, Ui5DynamicDateRangePublicApi, Ui5DynamicDateRangeValue } from './ui5DynamicDateRange'
import type { Ui5DynamicDateRangeMessageKey } from './ui5DynamicDateRangeMessages'
import { computed, getCurrentInstance, nextTick, ref, useAttrs, useId, watch } from 'vue'
import Ui5MonthPicker from './internal/Ui5MonthPicker.vue'
import Ui5Button from './Ui5Button.vue'
import Ui5Calendar from './Ui5Calendar.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import Ui5DateTimePicker from './Ui5DateTimePicker.vue'
import { isUi5PhoneDevice } from './ui5Device'
import { ui5DynamicDateRangeDefaultOptions, ui5DynamicDateRangeStandardOptions } from './ui5DynamicDateRange'
import { getUi5FirstDayOfWeek, ui5DynamicDateRangeToDates } from './ui5DynamicDateRangeDates'
import { getUi5DynamicDateRangeMessage } from './ui5DynamicDateRangeMessages'
import { ui5DynamicDateRangeMetadata } from './ui5DynamicDateRangeMetadata'
import Ui5GroupHeaderListItem from './Ui5GroupHeaderListItem.vue'
import Ui5Input from './Ui5Input.vue'
import Ui5Label from './Ui5Label.vue'
import Ui5List from './Ui5List.vue'
import Ui5NavContainer from './Ui5NavContainer.vue'
import Ui5Page from './Ui5Page.vue'
import Ui5RadioButtonGroup from './Ui5RadioButtonGroup.vue'
import Ui5ResponsivePopover from './Ui5ResponsivePopover.vue'
import Ui5Select from './Ui5Select.vue'
import Ui5StandardListItem from './Ui5StandardListItem.vue'
import Ui5StepInput from './Ui5StepInput.vue'
import Ui5Toolbar from './Ui5Toolbar.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5DynamicDateRangeProps>(), {
  value: null,
  options: () => [],
  standardOptions: () => [...ui5DynamicDateRangeDefaultOptions],
  width: null,
  enabled: true,
  editable: true,
  required: false,
  placeholder: null,
  valueState: 'None',
  valueStateText: null,
  hideInput: false,
  showClearIcon: false,
  enableGroupHeaders: true,
  name: null,
})
const emit = defineEmits<{
  'update:value': [value: Ui5DynamicDateRangeValue | null]
  'change': [event: Ui5DynamicDateRangeEvent<{ value: Ui5DynamicDateRangeValue | null, prevValue?: Ui5DynamicDateRangeValue | null, valid: boolean }>]
  'liveChange': [value: Ui5DynamicDateRangeValue | null]
}>()
const attrs = useAttrs()
const controlId = computed(() => props.id || `ui5-ddr-${uid}`)
const uid = useId()
const root = ref<HTMLElement | null>(null)
const navContainer = ref<InstanceType<typeof Ui5NavContainer> | null>(null)
const value = ref<Ui5DynamicDateRangeValue | null>(cloneValue(props.value))
const inputText = ref('')
const isOpen = ref(false)
const optionValues = ref([...props.standardOptions])
const customGroups = ref<Array<{ name: string, header: string }>>([])
const isPhone = typeof navigator !== 'undefined' && isUi5PhoneDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints > 0)
const locale = computed(() => (typeof document !== 'undefined' && document.documentElement.lang) || (typeof navigator !== 'undefined' ? navigator.language : 'en') || 'en')
const msg = (key: Ui5DynamicDateRangeMessageKey, ...args: Array<string | number>) => getUi5DynamicDateRangeMessage(key, ...args)

function cloneValue(next: Ui5DynamicDateRangeValue | null | undefined) {
  return next ? { ...next, values: [...next.values] } : null
}
watch(() => props.value, (next) => {
  value.value = cloneValue(next)
  inputText.value = next ? formatValue(next) : ''
})
watch(() => props.standardOptions, next => optionValues.value = [...next])

// StandardDynamicDateOption groups (_Groups / _OptionsGroup)
const lastXKeys = ['LASTMINUTES', 'LASTHOURS', 'LASTDAYS', 'LASTWEEKS', 'LASTMONTHS', 'LASTQUARTERS', 'LASTYEARS']
const nextXKeys = lastXKeys.map(key => key.replace('LAST', 'NEXT'))
const lastXFamily = [...lastXKeys, ...lastXKeys.map(key => `${key}INCLUDED`)]
const nextXFamily = [...nextXKeys, ...nextXKeys.map(key => `${key}INCLUDED`)]
function standardGroup(key: string) {
  if (/^(?:DATE|DATETIME|TODAY|YESTERDAY|TOMORROW|(?:FIRST|LAST)DAY(?:WEEK|MONTH|QUARTER|YEAR))$/.test(key))
    return 1
  if (/WEEK$/.test(key))
    return 3
  if (/^(?:SPECIFICMONTH|SPECIFICMONTHINYEAR|THISMONTH|LASTMONTH|NEXTMONTH)$/.test(key))
    return 4
  if (/^(?:THIS|LAST|NEXT)QUARTER$|^QUARTER\d$/.test(key))
    return 5
  if (/^(?:THIS|LAST|NEXT)YEAR$/.test(key))
    return 6
  return 2
}

type ValueHelpType = 'int' | 'date' | 'datetime' | 'daterange' | 'month' | 'custommonth'
// StandardDynamicDateOption#getValueHelpUITypes
function valueHelpTypes(key: string): ValueHelpType[] {
  if (['DATETIME', 'FROMDATETIME', 'TODATETIME'].includes(key))
    return ['datetime']
  if (['DATE', 'FROM', 'TO'].includes(key))
    return ['date']
  if (key === 'DATERANGE')
    return ['daterange']
  if (key === 'DATETIMERANGE')
    return ['datetime', 'datetime']
  if (key === 'SPECIFICMONTH')
    return ['month']
  if (key === 'SPECIFICMONTHINYEAR')
    return ['custommonth']
  if (key === 'TODAYFROMTO')
    return ['int', 'int']
  if (lastXFamily.includes(key) || nextXFamily.includes(key))
    return ['int']
  return []
}

interface ResolvedOption extends Ui5DynamicDateRangeOption {
  title: string
  groupId: number
  groupHeader: string
  types: ValueHelpType[]
  custom: boolean
}

function optionLabel(key: string) {
  return key.toLocaleLowerCase().split(/[_ ]+/).map(part => part.charAt(0).toUpperCase() + part.slice(1)).join(' ')
}
function message(key: string, fallback: string) {
  const text = getUi5DynamicDateRangeMessage(key as Ui5DynamicDateRangeMessageKey)
  return text === key ? fallback : text
}
// StandardDynamicDateOption#getText incl. _getXPeriodTitle for the merged last/next X entries.
function standardTitle(key: string) {
  const family = lastXFamily.includes(key) ? lastXFamily : nextXFamily.includes(key) ? nextXFamily : null
  if (family) {
    const units = availableUnits(family)
    if (units.length > 1)
      return msg(family === lastXFamily ? 'DYNAMIC_DATE_LASTX_TITLE' : 'DYNAMIC_DATE_NEXTX_TITLE', units.map(unit => message(`DYNAMIC_DATE_${unit}`, optionLabel(unit))).join(' / '))
  }
  if (['FROMDATETIME', 'TODATETIME', 'DATETIMERANGE'].includes(key) && optionValues.value.includes(key.replace('DATETIME', '').replace('RANGE', '') || 'DATERANGE'))
    return `${message(`DYNAMIC_DATE_${key}_TITLE`, optionLabel(key))} (${msg('DYNAMIC_DATE_DATETIME_TITLE')})`
  return message(`DYNAMIC_DATE_${key}_TITLE`, optionLabel(key))
}
// Units (MINUTES, HOURS, ...) offered by the configured last/next options, without duplicates for the INCLUDED variants.
function availableUnits(family: string[]) {
  return [...new Set(optionValues.value.filter(key => family.includes(key)).map(key => key.slice(4).replace('INCLUDED', '')))]
}
function groupIdFor(group: string | undefined, key: string, custom: boolean) {
  if (!group)
    return custom && !ui5DynamicDateRangeStandardOptions.includes(key as never) ? 0 : standardGroup(key)
  const customIndex = customGroups.value.findIndex(entry => entry.name === group)
  if (customIndex >= 0)
    return 7 + customIndex
  const standard = ['SingleDates', 'DateRanges', 'Weeks', 'Months', 'Quarters', 'Years'].indexOf(group)
  return standard >= 0 ? standard + 1 : 100
}
function groupHeaderFor(groupId: number, group: string | undefined) {
  if (groupId >= 1 && groupId <= 6)
    return msg(`DDR_OPTIONS_GROUP_${groupId}` as Ui5DynamicDateRangeMessageKey)
  if (groupId >= 7 && groupId < 100)
    return customGroups.value[groupId - 7]?.header ?? group ?? ''
  return group ?? msg('DDR_OPTIONS_GROUP_0')
}
function resolveOption(key: string): ResolvedOption | null {
  const custom = props.options.find(option => option.key === key)
  const standard = ui5DynamicDateRangeStandardOptions.includes(key as never)
  if (!custom && !standard)
    return null
  const groupId = groupIdFor(custom?.group, key, Boolean(custom))
  return {
    key,
    text: custom?.text,
    values: custom?.values,
    group: custom?.group,
    title: custom?.text || (standard ? standardTitle(key) : optionLabel(key)),
    groupId,
    groupHeader: groupHeaderFor(groupId, custom?.group),
    // Custom options with preset values are fixed options (no value help UI).
    types: custom?.values ? [] : standard ? valueHelpTypes(key) : [],
    custom: Boolean(custom),
  }
}
function getOption(key: string): Ui5DynamicDateRangeOption | null {
  const option = resolveOption(key)
  return option ? { key: option.key, text: option.title, ...(option.group ? { group: option.group } : {}), ...(option.values ? { values: option.values } : {}) } : null
}
// DynamicDateRange#_collectValueHelpItems: sorted by group, one entry for all last X / next X options, group headers.
const resolvedOptions = computed(() => [...new Set([...props.options.map(option => option.key), ...optionValues.value])]
  .map(resolveOption)
  .filter((option): option is ResolvedOption => option !== null))
// DynamicDateRange#_collectValueHelpItems: sorted by group, Last X / Next X reduced to their first option, group headers.
function collectEntries(source: ResolvedOption[], reduce: boolean) {
  const options = [...source].sort((left, right) => left.groupId - right.groupId || ui5DynamicDateRangeStandardOptions.indexOf(left.key as never) - ui5DynamicDateRangeStandardOptions.indexOf(right.key as never))
  let lastX = false
  let nextX = false
  const reduced = !reduce
    ? options
    : options.filter((option) => {
        if (lastXFamily.includes(option.key))
          return lastX ? false : (lastX = true)
        if (nextXFamily.includes(option.key))
          return nextX ? false : (nextX = true)
        return true
      })
  const entries: Array<{ header: string } | { option: ResolvedOption }> = []
  const headers = new Set<string>()
  for (const option of reduced) {
    if (props.enableGroupHeaders && !headers.has(option.groupHeader)) {
      headers.add(option.groupHeader)
      entries.push({ header: option.groupHeader })
    }
    entries.push({ option })
  }
  return entries
}
const listEntries = computed(() => collectEntries(resolvedOptions.value, true))
function isSelectedEntry(option: ResolvedOption) {
  const operator = value.value?.operator
  if (!operator || operator === 'PARSEERROR')
    return false
  return option.key === operator
    || (lastXFamily.includes(option.key) && lastXFamily.includes(operator))
    || (nextXFamily.includes(option.key) && nextXFamily.includes(operator))
}

// DynamicDateFormat: DYNAMIC_DATE_<KEY>_FORMAT with formatted parameters, enhanced with the resulting dates for relative options.
const enhancedKeys = /^(?:TODAY|YESTERDAY|TOMORROW|(?:FIRST|LAST)DAY(?:WEEK|MONTH|QUARTER|YEAR)|(?:THIS|LAST|NEXT)(?:WEEK|MONTH|QUARTER|YEAR)|YEARTODATE|DATETOYEAR|QUARTER\d)$/
function formatDate(date: Date, withTime = false) {
  return new Intl.DateTimeFormat(locale.value, withTime ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' }).format(date)
}
function monthName(month: number) {
  return new Intl.DateTimeFormat(locale.value, { month: 'long' }).format(new Date(2000, month, 1))
}
function formatDates(dates: Date[], withTime = false) {
  const valid = dates.filter(date => !Number.isNaN(date.getTime()))
  if (!valid.length)
    return ''
  if (valid.length === 1 || (!withTime && formatDate(valid[0]!) === formatDate(valid[1]!)))
    return formatDate(valid[0]!, withTime)
  return new Intl.DateTimeFormat(locale.value, withTime ? { dateStyle: 'medium', timeStyle: 'short' } : { dateStyle: 'medium' }).formatRange(valid[0]!, valid[1]!)
}
interface DynamicDateFormatter { format: (value: Ui5DynamicDateRangeValue) => string, parse?: (text: string) => unknown }
let formatter: DynamicDateFormatter | null = null
function setFormatter(next: DynamicDateFormatter | null) {
  formatter = next && typeof next.format === 'function' ? next : null
  inputText.value = value.value ? formatValue(value.value) : ''
  return api
}
/**
 * The text of a value: DynamicDateOption#format, plus the dates in brackets (DynamicDateRange#_enhanceInputValue)
 * where the input shows them. Suggestions use the plain text and list the dates separately.
 */
function formatValue(next: Ui5DynamicDateRangeValue, enhance = true) {
  if (formatter)
    return String(formatter.format(next))
  if (next.operator === 'PARSEERROR')
    return String(next.values[1] ?? '')
  const custom = props.options.find(option => option.key === next.operator)
  if (custom?.text)
    return custom.text
  const withTime = /DATETIME/.test(next.operator)
  const params = next.values.map((item, index) => {
    if (item instanceof Date)
      return formatDate(item, withTime)
    if ((next.operator === 'SPECIFICMONTH' || next.operator === 'SPECIFICMONTHINYEAR') && index === 0)
      return monthName(Number(item))
    return String(item)
  })
  const pattern = getUi5DynamicDateRangeMessage(`DYNAMIC_DATE_${next.operator}_FORMAT` as Ui5DynamicDateRangeMessageKey, ...params)
  if (pattern === `DYNAMIC_DATE_${next.operator}_FORMAT`)
    return next.values.length ? `${resolveOption(next.operator)?.title ?? optionLabel(next.operator)} (${params.join(' – ')})` : resolveOption(next.operator)?.title ?? optionLabel(next.operator)
  // DynamicDateRange#_enhanceInputValue
  if (enhance && (enhancedKeys.test(next.operator) || ((next.operator === 'LASTDAYS' || next.operator === 'NEXTDAYS') && Number(next.values[0]) <= 1)))
    return `${pattern} (${formatDates(toDates(next))})`
  return pattern
}
inputText.value = value.value ? formatValue(value.value) : ''

let api!: Ui5DynamicDateRangePublicApi
function makeEvent<T extends Record<string, unknown>>(type: Ui5DynamicDateRangeEvent['type'], parameters: T): Ui5DynamicDateRangeEvent<T> {
  const frozen = Object.freeze({ ...parameters })
  return { type, target: api, parameters: frozen, getId: () => type, getSource: () => api, getParameter: name => frozen[name], getParameters: () => frozen }
}
function setValue(next: Ui5DynamicDateRangeValue | null) {
  value.value = cloneValue(next)
  inputText.value = next ? formatValue(next) : ''
  emit('update:value', cloneValue(value.value))
  return api
}
function toDates(next: Ui5DynamicDateRangeValue | null = value.value) {
  return ui5DynamicDateRangeToDates(next, getUi5FirstDayOfWeek(locale.value))
}

// Value help page state (DynamicDateOption#createValueHelpUI controls)
const selectedOption = ref<ResolvedOption | null>(null)
const draftDate = ref<Date | null>(null)
const draftRange = ref<[Date | null, Date | null]>([null, null])
const draftInts = ref<number[]>([1, 1])
const draftMonth = ref(new Date().getMonth())
const draftYear = ref(new Date().getFullYear())
const draftUnit = ref('')
const draftIncluded = ref(0)
const optionsPageId = computed(() => `${controlId.value}-optionsPage`)
const valueHelpPageId = computed(() => `${controlId.value}-valueHelpPage`)
const navPages = computed(() => [{ id: optionsPageId.value }, { id: valueHelpPageId.value }])
const footerVisible = ref(false)
const lastXOption = computed(() => selectedOption.value && (lastXFamily.includes(selectedOption.value.key) ? lastXFamily : nextXFamily.includes(selectedOption.value.key) ? nextXFamily : null))
const unitItems = computed(() => lastXOption.value ? availableUnits(lastXOption.value).map(unit => ({ key: unit, text: message(`DYNAMIC_DATE_${unit}`, optionLabel(unit)) })) : [])
const includedAvailable = computed(() => Boolean(lastXOption.value && optionValues.value.some(key => lastXOption.value!.includes(key) && key.endsWith('INCLUDED') && key.includes(draftUnit.value))
  && optionValues.value.some(key => lastXOption.value!.includes(key) && !key.endsWith('INCLUDED') && key.includes(draftUnit.value))))

function initDraft(option: ResolvedOption) {
  const current = value.value
  const matches = current && (current.operator === option.key || (lastXOption.value?.includes(current.operator) ?? false))
  const values = matches ? current!.values : []
  draftDate.value = values[0] instanceof Date ? values[0] : null
  draftRange.value = [values[0] instanceof Date ? values[0] : null, values[1] instanceof Date ? values[1] : null]
  draftInts.value = [typeof values[0] === 'number' ? values[0] : 1, typeof values[1] === 'number' ? values[1] : 1]
  draftMonth.value = typeof values[0] === 'number' ? values[0] : new Date().getMonth()
  draftYear.value = typeof values[1] === 'number' ? values[1] : new Date().getFullYear()
  if (lastXOption.value) {
    const operator = matches ? current!.operator : option.key
    draftUnit.value = operator.slice(4).replace('INCLUDED', '')
    draftIncluded.value = operator.endsWith('INCLUDED') ? 1 : 0
  }
}
// StandardDynamicDateOption#getValueHelpOutput
const valueHelpOutput = computed<Ui5DynamicDateRangeValue | null>(() => {
  const option = selectedOption.value
  if (!option)
    return null
  if (lastXOption.value) {
    const prefix = option.key.slice(0, 4)
    const included = includedAvailable.value ? draftIncluded.value === 1 : optionValues.value.includes(`${prefix}${draftUnit.value}INCLUDED`) && !optionValues.value.includes(`${prefix}${draftUnit.value}`)
    return { operator: `${prefix}${draftUnit.value}${included ? 'INCLUDED' : ''}`, values: [draftInts.value[0]] }
  }
  switch (option.types[0]) {
    case 'date':
    case 'datetime':
      if (option.types.length === 2)
        return draftRange.value[0] && draftRange.value[1] ? { operator: option.key, values: [...draftRange.value] } : null
      return draftDate.value ? { operator: option.key, values: [draftDate.value] } : null
    case 'daterange':
      return draftRange.value[0] && draftRange.value[1] ? { operator: option.key, values: [...draftRange.value] } : null
    case 'month':
      return { operator: option.key, values: [draftMonth.value] }
    case 'custommonth':
      return { operator: option.key, values: [draftMonth.value, draftYear.value] }
    case 'int':
      return { operator: option.key, values: option.types.length === 2 ? [draftInts.value[0], draftInts.value[1]] : [draftInts.value[0]] }
    default:
      return { operator: option.key, values: [...(option.values ?? [])] }
  }
})
// DynamicDateRange#_updateDatesLabel
const datesLabel = computed(() => {
  const output = valueHelpOutput.value
  if (!output)
    return msg('DDR_INFO_DATES_EMPTY_HINT')
  const dates = toDates(output)
  return msg('DDR_INFO_DATES', formatDates(dates, /DATETIME/.test(output.operator)))
})
const calendarSelection = computed<Ui5CalendarDateRange[]>(() => {
  if (selectedOption.value?.types[0] === 'daterange')
    return draftRange.value[0] ? [{ startDate: draftRange.value[0], endDate: draftRange.value[1] }] : []
  return draftDate.value ? [{ startDate: draftDate.value }] : []
})
function onCustomMonthSelection(ranges: Ui5CalendarDateRange[]) {
  const start = ranges[0]?.startDate
  if (!(start instanceof Date))
    return
  draftMonth.value = start.getMonth()
  draftYear.value = start.getFullYear()
}
function onCalendarSelection(ranges: Ui5CalendarDateRange[]) {
  const range = ranges[0]
  if (selectedOption.value?.types[0] === 'daterange')
    draftRange.value = [range?.startDate ?? null, range?.endDate ?? null]
  else
    draftDate.value = range?.startDate ?? null
}
function onDateTimeValue(index: number, date: Date | null) {
  if (selectedOption.value?.types.length === 2) {
    const next: [Date | null, Date | null] = [...draftRange.value]
    next[index] = date
    draftRange.value = next
  }
  else {
    draftDate.value = date
  }
}

// DynamicDateRange#_handleOptionPress
function onOptionPress(option: ResolvedOption) {
  selectedOption.value = option
  if (!option.types.length) {
    applyValue()
    return
  }
  initDraft(option)
  footerVisible.value = true
  void nextTick(() => navContainer.value?.to(valueHelpPageId.value))
}
function onNavBack() {
  footerVisible.value = false
  navContainer.value?.back()
}
// DynamicDateRange#_applyValue
function applyValue() {
  const output = valueHelpOutput.value
  if (!output)
    return
  if (output.operator === 'DATERANGE' || output.operator === 'DATETIMERANGE') {
    const [start, end] = output.values as Date[]
    if (start && end && start.getTime() > end.getTime())
      output.values.reverse()
  }
  const prevValue = cloneValue(value.value)
  setValue(output)
  emit('change', makeEvent('change', { value: cloneValue(output), prevValue, valid: true }))
  close()
}

function open(opener?: HTMLElement) {
  if (!props.enabled || !props.editable || (props.hideInput && !opener))
    return api
  selectedOption.value = null
  footerVisible.value = false
  isOpen.value = true
  void nextTick(() => navContainer.value?.to(optionsPageId.value))
  return api
}
function close() {
  isOpen.value = false
  return api
}
// DynamicDateRange#_toggleOpen (value help icon)
function toggleOpen() {
  if (isOpen.value)
    close()
  else
    open()
}
// DynamicDateRange#_handleInputChange: the typed text is parsed against the options; unknown text is a PARSEERROR value.
function onInputChange(text: string) {
  const prevValue = cloneValue(value.value)
  const trimmed = text.trim()
  if (value.value && trimmed === formatValue(value.value))
    return
  if (!trimmed) {
    setValue(null)
    emit('change', makeEvent('change', { value: null, prevValue, valid: true }))
    return
  }
  const parsed = formatter?.parse?.(trimmed) as Ui5DynamicDateRangeValue | null | undefined
  const match = parsed ?? listEntries.value.flatMap(entry => 'option' in entry && !entry.option.types.length ? [entry.option] : [])
    .map(option => ({ operator: option.key, values: [...(option.values ?? [])] }))
    .find(candidate => formatValue(candidate).toLocaleLowerCase() === trimmed.toLocaleLowerCase() || resolveOption(candidate.operator)?.title.toLocaleLowerCase() === trimmed.toLocaleLowerCase())
  if (match) {
    setValue(match)
    emit('change', makeEvent('change', { value: cloneValue(match), prevValue, valid: true }))
  }
  else {
    setValue({ operator: 'PARSEERROR', values: [msg('DDR_WRONG_VALUE'), trimmed] })
    emit('change', makeEvent('change', { value: cloneValue(value.value), prevValue, valid: false }))
  }
}
// DynamicDateRange#_handleSuggest: options without value help whose formatted text matches a word start, and for a typed
// number every single-int option with that number; each suggestion shows its dates (_addSuggestionItem).
const suggestions = ref<Array<{ key: string, text: string, additionalText?: string, value?: Ui5DynamicDateRangeValue, group?: boolean }>>([])
const suggestionItems = computed(() => suggestions.value.map(item => item.group
  ? { key: item.key, text: item.text, isA: (name: string) => name === 'sap.ui.core.SeparatorItem' }
  : { key: item.key, text: item.text, additionalText: item.additionalText }))
function onSuggest(query: string) {
  if (isOpen.value)
    close()
  const lowered = query.toLocaleLowerCase()
  const next: typeof suggestions.value = []
  const push = (entries: ReturnType<typeof collectEntries>, valueFor: (option: ResolvedOption) => Ui5DynamicDateRangeValue) => {
    for (const entry of entries) {
      if ('header' in entry) {
        next.push({ key: `group-${next.length}`, text: entry.header, group: true })
        continue
      }
      const suggestion = valueFor(entry.option)
      const dates = toDates(suggestion)
      next.push({ key: `item-${next.length}`, text: formatValue(suggestion, false), additionalText: dates.length ? formatDates(dates, /DATETIME/.test(suggestion.operator)) : '', value: suggestion })
    }
  }
  const fixed = resolvedOptions.value.filter((option) => {
    if (option.types.length)
      return false
    const text = formatValue({ operator: option.key, values: [...(option.values ?? [])] }, false).toLocaleLowerCase()
    const index = text.indexOf(lowered)
    return index === 0 || (index > 0 && text[index - 1] === ' ')
  })
  push(collectEntries(fixed, true), option => ({ operator: option.key, values: [...(option.values ?? [])] }))
  const digits = query.match(/\d+/)
  if (digits) {
    const ints = resolvedOptions.value.filter(option => option.types.length === 1 && option.types[0] === 'int')
    push(collectEntries(ints, false), option => ({ operator: option.key, values: [Number.parseInt(digits[0], 10)] }))
  }
  suggestions.value = next
}
function onSuggestionItemSelected(item: unknown) {
  const key = (item as { key?: string } | undefined)?.key ?? (item as { getKey?: () => string } | undefined)?.getKey?.()
  const suggestion = suggestions.value.find(entry => entry.key === key)?.value
  if (!suggestion)
    return
  const prevValue = cloneValue(value.value)
  setValue(suggestion)
  emit('change', makeEvent('change', { value: cloneValue(suggestion), prevValue, valid: true }))
}
function onInputLiveChange(text: string) {
  inputText.value = text
  if (!text)
    emit('liveChange', null)
}
function addStandardOption(key: string) {
  if (ui5DynamicDateRangeStandardOptions.includes(key as never) && !optionValues.value.includes(key))
    optionValues.value = [...optionValues.value, key]
  return api
}
function addGroup(name: string, header?: string) {
  if (!customGroups.value.some(group => group.name === name))
    customGroups.value = [...customGroups.value, { name, header: header || name }]
  return api
}
function setGroupHeader(name: string, header: string) {
  customGroups.value = customGroups.value.map(group => group.name === name ? { ...group, header } : group)
  return api
}
function removeCustomGroups() {
  customGroups.value = []
  return api
}

api = {
  getDomRef: () => root.value,
  getValue: () => cloneValue(value.value),
  getFormatter: () => formatter,
  setFormatter,
  setValue,
  getOption,
  addStandardOption,
  addGroup,
  setGroupHeader,
  removeCustomGroups,
  toDates: (next?: Ui5DynamicDateRangeValue | null) => toDates(next === undefined ? value.value : next),
  open,
  close,
  getMetadata: () => ui5DynamicDateRangeMetadata,
  isA: name => ui5DynamicDateRangeMetadata.isA(name),
}
defineExpose(withUi5ControlBase(api, ui5DynamicDateRangeMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <div :id="controlId" ref="root" v-bind="attrs" class="sapMDynamicDateRange" :class="{ sapMDDRHiddenInput: hideInput }" :style="{ width: width || undefined }">
    <!-- DynamicDateRange#init: DynamicDateRangeInput (-input) with the check-availability value help icon -->
    <Ui5Input
      :id="`${controlId}-input`"
      :value="inputText"
      :name="name || undefined"
      :placeholder="placeholder || undefined"
      :enabled="enabled"
      :editable="editable"
      :required="required"
      :value-state="valueState"
      :value-state-text="valueStateText || undefined"
      :show-clear-icon="showClearIcon"
      show-value-help
      value-help-icon-src="sap-icon://check-availability"
      :_accessibility-state="{ roleDescription: msg('ACC_CTR_TYPE_DYNAMIC_DATE_RANGE'), hasPopup: 'listbox' }"
      width="100%"
      show-suggestion
      :filter-suggests="false"
      :suggestion-items="suggestionItems"
      @suggest="onSuggest($event.suggestValue)"
      @suggestion-item-selected="onSuggestionItemSelected($event.selectedItem)"
      @value-help-request="toggleOpen"
      @live-change="onInputLiveChange($event.value)"
      @change="onInputChange"
    />
    <span :id="`${controlId}-RP-label`" class="sapUiInvisibleText" aria-hidden="true">{{ msg('INPUT_AVALIABLE_VALUES') }}</span>
    <!-- DynamicDateRange#_createPopup: ResponsivePopover -RP with NavContainer (options list page, value help page) -->
    <Ui5ResponsivePopover
      :id="`${controlId}-RP`"
      :open="isOpen"
      :open-by="`${controlId}-input`"
      class="sapMDDRPopover"
      :class="{ sapMDDRAutoSize: !footerVisible && !isPhone, sapUiNoContentPadding: isPhone }"
      content-width="320px"
      :content-height="footerVisible && !isPhone ? '512px' : undefined"
      :show-close-button="false"
      :show-arrow="false"
      :show-header="false"
      placement="VerticalPreferedBottom"
      :aria-labelled-by="[`${controlId}-RP-label`]"
      @update:open="isOpen = $event"
    >
      <Ui5NavContainer :id="`${controlId}-nav`" ref="navContainer" :pages="navPages">
        <template #page="{ page }">
          <Ui5Page v-if="page.id === optionsPageId" :id="optionsPageId" :show-header="isPhone" :title="isPhone ? msg('INPUT_AVALIABLE_VALUES') : undefined">
            <Ui5List :id="`${controlId}-optionsList`" show-separators="None" mode="SingleSelectMaster">
              <template #itemControls>
                <template v-for="(entry, index) in listEntries" :key="'header' in entry ? `header-${index}` : entry.option.key">
                  <Ui5GroupHeaderListItem v-if="'header' in entry" :id="`${controlId}-group-${index}`" :title="entry.header" />
                  <Ui5StandardListItem
                    v-else
                    :id="`${controlId}-option-${entry.option.key.replaceAll(' ', '')}`"
                    :title="entry.option.title"
                    :type="entry.option.types.length ? 'Navigation' : 'Active'"
                    wrapping
                    :selected="isSelectedEntry(entry.option)"
                    @press="onOptionPress(entry.option)"
                  />
                </template>
              </template>
            </Ui5List>
          </Ui5Page>
          <Ui5Page v-else :id="valueHelpPageId" class="sapMDynamicDateRangePopover" show-nav-button :title="selectedOption?.title" @nav-button-press="onNavBack">
            <template v-if="selectedOption">
              <!-- DynamicDateOption#createValueHelpUI -->
              <template v-if="lastXOption">
                <Ui5Label :text="msg('DDR_LASTNEXTX_LABEL')" width="100%" :label-for="`${controlId}-int-0`" />
                <Ui5StepInput :id="`${controlId}-int-0`" :value="draftInts[0]" :min="1" :max="9999" width="100%" @update:value="draftInts = [$event, draftInts[1] ?? 1]" />
                <template v-if="unitItems.length > 1">
                  <Ui5Label :text="msg('DDR_LASTNEXTX_TIME_UNIT_LABEL')" width="100%" :label-for="`${controlId}-unit`" />
                  <Ui5Select :id="`${controlId}-unit`" :items="unitItems" :model-value="draftUnit" width="100%" @update:model-value="draftUnit = String($event)" />
                </template>
                <template v-if="includedAvailable">
                  <Ui5Label :text="msg('DDR_LASTNEXTX_TIME_PERIODS_LABEL')" width="100%" />
                  <Ui5RadioButtonGroup :id="`${controlId}-included`" :columns="1" :selected-index="draftIncluded" :buttons="[{ text: msg('DDR_LASTNEXTX_EXCLUDE_LABEL') }, { text: msg('DDR_LASTNEXTX_INCLUDE_LABEL') }]" @update:selected-index="draftIncluded = $event" />
                </template>
              </template>
              <template v-else-if="selectedOption.types[0] === 'int'">
                <template v-for="index in selectedOption.types.length" :key="index">
                  <Ui5Label :text="msg(index === 1 ? 'DDR_TODAYFROMTO_FROM_LABEL' : 'DDR_TODAYFROMTO_TO_LABEL')" width="100%" :label-for="`${controlId}-int-${index - 1}`" />
                  <Ui5StepInput :id="`${controlId}-int-${index - 1}`" :value="draftInts[index - 1]" :min="-9999" :max="9999" width="100%" @update:value="draftInts = draftInts.map((current, position) => position === index - 1 ? $event : current)" />
                  <Ui5Label :text="msg('DDR_TODAYFROMTO_TO_ADDITIONAL_LABEL')" width="100%" />
                </template>
              </template>
              <Ui5Calendar
                v-else-if="selectedOption.types[0] === 'date' || selectedOption.types[0] === 'daterange'"
                :id="`${controlId}-calendar`"
                width="100%"
                :interval-selection="selectedOption.types[0] === 'daterange'"
                :selected-dates="calendarSelection"
                :locale="locale"
                @update:selected-dates="onCalendarSelection"
              />
              <!-- DynamicDateOption#_createMonthControl: a standalone MonthPicker -->
              <Ui5MonthPicker v-else-if="selectedOption.types[0] === 'month'" :id="`${controlId}-month`" :month="draftMonth" :locale="locale" @select="draftMonth = $event" />
              <!-- DynamicDateOption#_createCustomMonthControl: CustomMonthPicker, a Calendar showing the month picker with the year header -->
              <Ui5Calendar
                v-else-if="selectedOption.types[0] === 'custommonth'"
                :id="`${controlId}-month`"
                width="100%"
                selection-unit="month"
                :selected-dates="[{ startDate: new Date(draftYear, draftMonth, 1) }]"
                :initial-focused-date="new Date(draftYear, draftMonth, 1)"
                :locale="locale"
                @update:selected-dates="onCustomMonthSelection"
              />
              <template v-else-if="selectedOption.types[0] === 'datetime'">
                <template v-for="index in selectedOption.types.length" :key="index">
                  <Ui5Label v-if="selectedOption.types.length === 2" :text="msg(index === 1 ? 'DDR_DATETIMERANGE_FROM_LABEL' : 'DDR_DATETIMERANGE_TO_LABEL')" width="100%" :label-for="`${controlId}-datetime-${index - 1}`" />
                  <Ui5DateTimePicker :id="`${controlId}-datetime-${index - 1}`" :date-value="selectedOption.types.length === 2 ? draftRange[index - 1] : draftDate" width="100%" @update:date-value="onDateTimeValue(index - 1, $event)" />
                </template>
              </template>
            </template>
            <template #footer>
              <!-- DynamicDateRange#_createInfoDatesFooter -->
              <Ui5Toolbar design="Info" height="auto">
                <Ui5Label :id="`${controlId}-datesLabel`" :text="datesLabel" />
              </Ui5Toolbar>
            </template>
          </Ui5Page>
        </template>
      </Ui5NavContainer>
      <template v-if="footerVisible" #beginButton>
        <Ui5Button :id="`${controlId}-apply`" type="Emphasized" :text="msg('DYNAMIC_DATE_RANGE_CONFIRM')" :enabled="Boolean(valueHelpOutput)" @press="applyValue" />
      </template>
      <template v-if="footerVisible" #endButton>
        <Ui5Button :id="`${controlId}-cancel`" :text="msg('DYNAMIC_DATE_RANGE_CANCEL')" @press="close" />
      </template>
    </Ui5ResponsivePopover>
  </div>
</template>
