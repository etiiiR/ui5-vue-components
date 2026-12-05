<script setup lang="ts">
import type { Ui5CalendarDateRange, Ui5CalendarDateTypeRange, Ui5CalendarType } from './ui5Calendar'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed, nextTick, ref, useId, watch } from 'vue'
import Ui5Calendar from './Ui5Calendar.vue'
import { getUi5CalendarAccessibilityMessage } from './ui5CalendarAccessibilityMessages'
import { ui5CalendarDayKey, ui5CalendarFromWallDate, ui5CalendarIntervalMonthPage, ui5CalendarIntervalYearPage, ui5CalendarItemSelectionState, ui5CalendarItemSpecial, ui5CalendarNextItemSelection, ui5CalendarTimeKey, ui5CalendarToWallDate } from './ui5CalendarDateInterval'
import { getUi5CalendarMessage } from './ui5CalendarMessages'
import { getUi5DateTimePickerMessage } from './ui5DateTimePickerMessages'
import { isUi5PhoneDevice } from './ui5Device'
import { getUi5FioriFMessage } from './ui5FioriFMessages'
import { getUi5GenericTileMessage } from './ui5GenericTileMessages'
import { sapIconRegistry } from './ui5IconRegistry'
import Ui5Popover from './Ui5Popover.vue'
import { getUi5StandaloneMessage } from './ui5StandaloneMessages'
import { ensureUi5StaticInvisibleText } from './ui5Token'
import { useUi5CalendarIntervalAggregation } from './useUi5CalendarIntervalAggregation'

/**
 * sap.ui.unified.CalendarTimeInterval (SAPUI5 1.153): a header (previous / day / month / year / next) above a TimesRow of
 * `items` time slots of `intervalMinutes` minutes from `startDate` (6 at most on a phone); the first slot and every
 * day-period change show AM/PM in 12-hour locales, sub-hour slots show the minutes.
 * - Previous / next and Page Up / Down move the interval by `items` slots; moving the focus past the row edge shifts it.
 * - Pickers (without `pickerPopup`): the day button opens a DatesRow of floor(items * 1.5) days (at most the month's
 *   days, paged like _setDateInDatesRow), the month button a MonthPicker of floor(items / 2) months, the year button a
 *   YearPicker of floor(items / 2) years; a pick keeps the time and the row position. With `pickerPopup` only the
 *   long-date button remains and opens a Popover with a Calendar.
 * - Slots: `specialDates` (type class, tooltip), `selectedDates` with single, multiple or interval selection, the
 *   "Now" label and the static descriptions. Escape closes a picker or fires `cancel`.
 */
defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{
  id?: string
  startDate?: Date
  items?: number
  intervalMinutes?: number
  /** The first selected slot (shorthand of `selectedDates`). */
  selectedDate?: Date | null
  selectedDates?: Ui5CalendarDateRange[]
  specialDates?: Ui5CalendarDateTypeRange[]
  singleSelection?: boolean
  intervalSelection?: boolean
  pickerPopup?: boolean
  locale?: string
  timezone?: string
  primaryCalendarType?: Ui5CalendarType
  /** CalendarTimeInterval#minDate / #maxDate: items outside the range are disabled and navigation stops at it. */
  minDate?: Date | null
  maxDate?: Date | null
  width?: string
}>(), { id: undefined, startDate: undefined, items: 12, intervalMinutes: 60, selectedDate: null, selectedDates: undefined, specialDates: () => [], singleSelection: true, intervalSelection: false, pickerPopup: false, locale: undefined, timezone: undefined, primaryCalendarType: undefined, minDate: null, maxDate: null, width: undefined })
const emit = defineEmits<{
  'update:startDate': [value: Date]
  'update:selectedDate': [value: Date]
  'update:selectedDates': [value: Ui5CalendarDateRange[]]
  'select': [event: { date: Date }]
  'startDateChange': [event: { startDate: Date }]
  'cancel': []
}>()
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-calendar-time-interval-${generatedId}`)
const language = useUi5LocaleLanguage()
const locale = computed(() => props.locale || language.value || (typeof navigator === 'undefined' ? 'en-US' : navigator.language) || 'en-US')
const calendars = { Gregorian: 'gregory', Islamic: 'islamic', Japanese: 'japanese', Persian: 'persian', Buddhist: 'buddhist' } as const
const calendar = computed(() => props.primaryCalendarType ? calendars[props.primaryCalendarType] : undefined)
const toWall = (date: Date) => ui5CalendarToWallDate(date, props.timezone)
const fromWall = (date: Date) => ui5CalendarFromWallDate(date, props.timezone)
const phone = typeof navigator !== 'undefined' && isUi5PhoneDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints > 0)
/** CalendarTimeInterval#_getItems: at most 6 items on a phone. */
const itemCount = computed(() => phone && props.items > 6 ? 6 : Math.max(1, Math.floor(props.items) || 1))
const step = computed(() => Math.max(1, Math.floor(props.intervalMinutes) || 60))
const intervalMs = computed(() => step.value * 60000)
const displayKey = (date: Date) => ui5CalendarTimeKey(toWall(date))
const slotStart = (date: Date) => new Date(Math.floor(date.getTime() / 60000) * 60000)
const now = new Date()
const start = ref(slotStart(props.startDate ?? now))
watch(() => props.startDate, (value) => {
  if (value && slotStart(value).getTime() !== start.value.getTime())
    start.value = slotStart(value)
})
const selectedDates = useUi5CalendarIntervalAggregation(
  () => props.selectedDates ?? (props.selectedDate ? [{ startDate: props.selectedDate }] : []),
  dates => emit('update:selectedDates', dates),
)
const specialDates = useUi5CalendarIntervalAggregation(() => props.specialDates)
const selection = computed(() => props.singleSelection ? selectedDates.items.value.slice(0, 1) : selectedDates.items.value)
const focusedKey = ref(start.value.getTime())
const times = computed(() => Array.from({ length: itemCount.value }, (_, index) => new Date(start.value.getTime() + index * intervalMs.value)))
const timezone = computed(() => {
  try {
    return new Intl.DateTimeFormat(locale.value, { timeZone: props.timezone }).resolvedOptions().timeZone
  }
  catch {
    return undefined
  }
})
const hourParts = computed(() => new Intl.DateTimeFormat(locale.value, { hour: 'numeric', minute: step.value % 60 || toWall(start.value).getMinutes() ? '2-digit' : undefined, timeZone: timezone.value }))
const longDate = computed(() => new Intl.DateTimeFormat(locale.value, { dateStyle: 'long', calendar: calendar.value, timeZone: timezone.value }))
const timeFormat = computed(() => new Intl.DateTimeFormat(locale.value, { timeStyle: 'short', timeZone: timezone.value }))
const monthFormat = computed(() => new Intl.DateTimeFormat(locale.value, { month: 'long', calendar: calendar.value }))
// An item covers [date, date + intervalMinutes); it is disabled when it lies completely before minDate or after maxDate.
function outOfRange(date: Date) {
  return Boolean((props.minDate && date.getTime() + intervalMs.value <= props.minDate.getTime()) || (props.maxDate && date.getTime() > props.maxDate.getTime()))
}
const activateTextId = computed(() => ensureUi5StaticInvisibleText('ui5-calendar-item-activate', getUi5GenericTileMessage('SLIDETILE_ACTIVATE')))
const slots = computed(() => {
  let previousPeriod = ''
  const displayedKeys = new Set<string>()
  return times.value.map((date, index) => {
    const parts = hourParts.value.formatToParts(date)
    const hour = parts.filter(part => part.type !== 'dayPeriod' && part.type !== 'literal').map(part => part.value).join(':')
    const period = parts.find(part => part.type === 'dayPeriod')?.value ?? ''
    const showPeriod = Boolean(period) && (index === 0 || period !== previousPeriod)
    previousPeriod = period
    const key = date.getTime()
    const display = displayKey(date)
    const slotId = displayedKeys.has(display) ? `${display}-${key}` : display
    displayedKeys.add(display)
    const wallDate = toWall(date)
    const sameDay = index > 0 && ui5CalendarDayKey(wallDate) === ui5CalendarDayKey(toWall(times.value[index - 1]!))
    const heading = sameDay ? '' : monthFormat.value.format(wallDate)
    const end = new Date(date.getTime() + intervalMs.value)
    const isNow = now >= date && now < end
    const special = ui5CalendarItemSpecial(specialDates.items.value, date, end)
    const state = ui5CalendarItemSelectionState(selection.value, date, end)
    const describedBy = [
      activateTextId.value,
      special.type ? ensureUi5StaticInvisibleText(`ui5-calendar-type-${special.type}`, getUi5CalendarMessage(locale.value, 'LEGEND_UNNAMED_TYPE', String(Number(special.type.replace('Type', ''))))) : '',
      state.rangeStart ? `${controlId.value}--TimesRow-Start` : '',
      state.rangeEnd ? `${controlId.value}--TimesRow-End` : '',
    ]
    return {
      date,
      key,
      display,
      slotId,
      heading,
      text: hour,
      period: showPeriod ? period : '',
      label: `${isNow ? `${getUi5StandaloneMessage('calendarNow', locale.value)} ` : ''}${longDate.value.format(date)}, ${timeFormat.value.format(date)}`,
      now: isNow,
      disabled: outOfRange(date),
      specialType: special.type && special.type !== 'NonWorking' && special.type !== 'Working' ? special.type : undefined,
      tooltip: special.tooltips.join(' ') || undefined,
      describedBy: describedBy.filter(Boolean).join(' '),
      ...state,
    }
  })
})
const tabStopKey = computed(() => slots.value.some(slot => slot.key === focusedKey.value) ? focusedKey.value : (slots.value.find(slot => slot.now) ?? slots.value[0])?.key)
function focusIndex() {
  return Math.max(0, slots.value.findIndex(slot => slot.key === tabStopKey.value))
}
const width = computed(() => `${100 / slots.value.length}%`)
const root = ref<HTMLElement | null>(null)

// Pickers: 'times' (TimesRow), 'days' (DatesRow), 'months', 'years', or the Calendar popup (pickerPopup).
const mode = ref<'times' | 'days' | 'months' | 'years'>('times')
const pickerDate = ref(toWall(start.value))
const pickerYear = ref(pickerDate.value.getFullYear())
const focusedMonth = ref(pickerDate.value.getMonth())
/** CalendarTimeInterval#_showDayPicker / _setDateInDatesRow: floor(items * 1.5) days of the month, paged by that count. */
const pickerDays = computed(() => {
  const date = pickerDate.value
  const lastDay = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
  const count = Math.min(Math.floor(itemCount.value * 1.5), 31, lastDay)
  let first = 1 + (Math.ceil(date.getDate() / count) - 1) * count
  if (lastDay - first < count)
    first = lastDay - count + 1
  return Array.from({ length: count }, (_, index) => new Date(date.getFullYear(), date.getMonth(), first + index))
})
const monthPage = computed(() => ui5CalendarIntervalMonthPage(focusedMonth.value, Math.max(1, Math.floor(itemCount.value / 2)) * 3))
const yearPage = computed(() => ui5CalendarIntervalYearPage(pickerYear.value, Math.max(1, Math.floor(itemCount.value / 2)) * 2))
const monthNames = computed(() => Array.from({ length: 12 }, (_, month) => monthFormat.value.format(new Date(2000, month, 1))))
const dayFormat = computed(() => new Intl.DateTimeFormat(locale.value, { day: 'numeric' }))
const weekdayShort = computed(() => new Intl.DateTimeFormat(locale.value, { weekday: 'short' }))
const popupOpen = ref(false)
const previousDisabled = computed(() => {
  if (mode.value === 'times')
    return Boolean(props.minDate && slots.value[0]!.date.getTime() <= props.minDate.getTime())
  if (mode.value === 'days')
    return pickerDays.value[0]!.getDate() === 1
  if (mode.value === 'months')
    return monthPage.value[0] === 0
  return false
})
const nextDisabled = computed(() => {
  if (mode.value === 'times')
    return Boolean(props.maxDate && slots.value.at(-1)!.date.getTime() + intervalMs.value > props.maxDate.getTime())
  if (mode.value === 'days')
    return pickerDays.value.at(-1)!.getDate() === new Date(pickerDate.value.getFullYear(), pickerDate.value.getMonth() + 1, 0).getDate()
  if (mode.value === 'months')
    return (monthPage.value.at(-1) ?? 11) >= 11
  return false
})

function setStart(date: Date) {
  start.value = slotStart(date)
  emit('update:startDate', start.value)
  emit('startDateChange', { startDate: start.value })
}
/** _focusDate / _setStartDateForFocus: a slot outside the row becomes the focused slot at the same row position. */
function focusTime(date: Date, focus = true) {
  const target = slotStart(date)
  if (outOfRange(target))
    return
  const key = target.getTime()
  if (!slots.value.some(slot => slot.key === key))
    setStart(new Date(target.getTime() - Math.min(focusIndex(), itemCount.value - 1) * intervalMs.value))
  focusedKey.value = key
  if (focus)
    void nextTick(() => root.value?.querySelector<HTMLElement>(`[data-slot-key="${key}"]`)?.focus())
}
function shift(direction: -1 | 1) {
  if (direction < 0 ? previousDisabled.value : nextDisabled.value)
    return
  if (mode.value === 'days') {
    const first = pickerDays.value[0]!
    pickerDate.value = new Date(first.getFullYear(), first.getMonth(), first.getDate() + direction * pickerDays.value.length)
    return
  }
  if (mode.value === 'months') {
    focusedMonth.value = Math.max(0, Math.min(11, direction > 0 ? monthPage.value.at(-1)! + 1 : monthPage.value[0]! - 1))
    return
  }
  if (mode.value === 'years') {
    pickerYear.value += direction * yearPage.value.length
    return
  }
  const index = focusIndex()
  setStart(new Date(start.value.getTime() + direction * itemCount.value * intervalMs.value))
  focusedKey.value = start.value.getTime() + index * intervalMs.value
}
function selectSlot(slot: (typeof slots.value)[number]) {
  if (slot.disabled)
    return
  selectedDates.set(ui5CalendarNextItemSelection(selection.value, slot.date, props))
  focusedKey.value = slot.key
  emit('update:selectedDate', slot.date)
  emit('select', { date: slot.date })
}
function onKeydown(event: KeyboardEvent, index: number) {
  const slot = slots.value[index]!
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    selectSlot(slot)
    return
  }
  const delta = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : event.key === 'Home' ? -index : event.key === 'End' ? slots.value.length - 1 - index : 0
  if (!delta)
    return
  event.preventDefault()
  focusedKey.value = slot.key
  focusTime(new Date(slot.date.getTime() + delta * intervalMs.value))
}
function onRootKeydown(event: KeyboardEvent) {
  if (event.key === 'PageUp' || event.key === 'PageDown') {
    event.preventDefault()
    shift(event.key === 'PageUp' ? -1 : 1)
  }
  else if (event.key === 'Escape') {
    if (mode.value === 'times' && !popupOpen.value)
      emit('cancel')
    closePickers()
  }
}
function focusedSlotDate() {
  return toWall(slots.value[focusIndex()]?.date ?? start.value)
}
function openPicker(next: 'days' | 'months' | 'years') {
  if (props.pickerPopup) {
    popupOpen.value = true
    return
  }
  if (mode.value === next) {
    closePickers()
    return
  }
  const focused = focusedSlotDate()
  pickerDate.value = new Date(focused)
  focusedMonth.value = focused.getMonth()
  pickerYear.value = focused.getFullYear()
  mode.value = next
}
function closePickers() {
  if (popupOpen.value) {
    popupOpen.value = false
    emit('cancel')
  }
  if (mode.value !== 'times') {
    mode.value = 'times'
    void nextTick(() => root.value?.querySelector<HTMLElement>(`[data-slot-key="${tabStopKey.value}"]`)?.focus())
  }
}
/** A picked day / month / year keeps the time of the focused slot (_handleSelectDate / Month / Year). */
function pickDate(year: number, month: number, day?: number) {
  const focused = focusedSlotDate()
  const lastDay = new Date(year, month + 1, 0).getDate()
  mode.value = 'times'
  focusTime(fromWall(new Date(year, month, Math.min(day ?? focused.getDate(), lastDay), focused.getHours(), focused.getMinutes())))
}
function onPopupSelect(value: unknown) {
  const picked = value instanceof Date ? value : Array.isArray(value) && value[0] ? (value[0] as Ui5CalendarDateRange).startDate : null
  if (!(picked instanceof Date))
    return
  popupOpen.value = false
  pickDate(picked.getFullYear(), picked.getMonth(), picked.getDate())
}
const icon = (name: string) => sapIconRegistry[name]?.content
const monthName = computed(() => monthFormat.value.format(toWall(start.value)))
const dayText = computed(() => String(toWall(start.value).getDate()))
const yearText = computed(() => new Intl.DateTimeFormat(locale.value, { year: 'numeric', calendar: calendar.value, timeZone: timezone.value }).format(start.value))
const longStartDate = computed(() => longDate.value.format(start.value))

defineExpose({
  getId: () => controlId.value,
  getDomRef: () => root.value,
  getStartDate: () => new Date(start.value),
  setStartDate: (date: Date) => { start.value = slotStart(date) },
  getItems: () => props.items,
  getIntervalMinutes: () => props.intervalMinutes,
  focusDate: (date: Date) => focusTime(date),
  displayDate: (date: Date) => focusTime(date, false),
  getSelectedDates: () => selectedDates.items.value,
  addSelectedDate: selectedDates.add,
  insertSelectedDate: selectedDates.insert,
  indexOfSelectedDate: selectedDates.indexOf,
  removeSelectedDate: selectedDates.remove,
  removeAllSelectedDates: selectedDates.clear,
  destroySelectedDates: () => { selectedDates.clear() },
  getSpecialDates: () => specialDates.items.value,
  addSpecialDate: specialDates.add,
  insertSpecialDate: specialDates.insert,
  indexOfSpecialDate: specialDates.indexOf,
  removeSpecialDate: specialDates.remove,
  removeAllSpecialDates: specialDates.clear,
  destroySpecialDates: () => { specialDates.clear() },
  getMinDate: () => props.minDate,
  getMaxDate: () => props.maxDate,
  getPickerPopup: () => props.pickerPopup,
  getIntervalSelection: () => props.intervalSelection,
  getSingleSelection: () => props.singleSelection,
})
</script>

<template>
  <div
    :id="controlId" ref="root" v-bind="$attrs" role="group" aria-roledescription="Calendar" class="sapUiCal sapUiCalInt sapUiCalTimeInt"
    :style="props.width ? { width: props.width } : undefined" @keydown="onRootKeydown"
  >
    <span :id="`${controlId}--TimesRow-Start`" class="sapUiInvisibleText" aria-hidden="true">{{ getUi5CalendarAccessibilityMessage(locale, 'CALENDAR_START_DATE') }}</span>
    <span :id="`${controlId}--TimesRow-End`" class="sapUiInvisibleText" aria-hidden="true">{{ getUi5CalendarAccessibilityMessage(locale, 'CALENDAR_END_DATE') }}</span>
    <div :id="`${controlId}--Head`" class="sapUiCalHead">
      <button :id="`${controlId}--Head-prev`" :title="`${getUi5CalendarMessage(locale, 'CALENDAR_BTN_PREV_MONTH_TITLE')} (Pageup)`" :aria-label="getUi5CalendarMessage(locale, 'CALENDAR_BTN_PREV_MONTH_TITLE')" aria-keyshortcuts="Pageup" :tabindex="previousDisabled ? -1 : 0" class="sapUiCalHeadPrev" :class="{ sapUiCalDsbl: previousDisabled }" :disabled="previousDisabled || undefined" @click="shift(-1)">
        <span role="presentation" aria-hidden="true" class="sapUiIcon sapUiIconMirrorInRTL" :data-sap-ui-icon-content="icon('slim-arrow-left')" style="font-family: SAP-icons;" />
      </button>
      <div :id="`${controlId}--Head-contentLeft`" class="sapUiCalHeadContent sapUiCalHeadAlignCenter">
        <template v-if="pickerPopup">
          <button :id="`${controlId}--Head-B1`" tabindex="0" :aria-label="longStartDate" :aria-expanded="popupOpen" class="sapUiCalHeadB sapUiCalHeadB1 sapUiCalHeadBFirst sapUiCalHeadBLast" @click="openPicker('months')">
            {{ longStartDate }}
          </button>
        </template>
        <template v-else>
          <button :id="`${controlId}--Head-B0`" tabindex="0" :aria-label="`${getUi5DateTimePickerMessage(locale, 'DATETIMEPICKER_DATE')} ${dayText}`" class="sapUiCalHeadB sapUiCalHeadB0 sapUiCalHeadBFirst" @click="openPicker('days')">
            {{ dayText }}
          </button>
          <button :id="`${controlId}--Head-B1`" tabindex="0" :aria-label="getUi5CalendarMessage(locale, 'CALENDAR_HEADER_MONTH_BUTTON', monthName)" class="sapUiCalHeadB sapUiCalHeadB1" @click="openPicker('months')">
            {{ monthName }}
          </button>
          <button :id="`${controlId}--Head-B2`" tabindex="0" :aria-label="getUi5CalendarMessage(locale, 'CALENDAR_HEADER_YEAR_BUTTON', yearText)" class="sapUiCalHeadB sapUiCalHeadB2 sapUiCalHeadBLast" @click="openPicker('years')">
            {{ yearText }}
          </button>
        </template>
      </div>
      <button :id="`${controlId}--Head-next`" :title="`${getUi5CalendarMessage(locale, 'CALENDAR_BTN_NEXT_MONTH_TITLE')} (Pagedown)`" :aria-label="getUi5CalendarMessage(locale, 'CALENDAR_BTN_NEXT_MONTH_TITLE')" aria-keyshortcuts="Pagedown" :tabindex="nextDisabled ? -1 : 0" class="sapUiCalHeadNext" :class="{ sapUiCalDsbl: nextDisabled }" :disabled="nextDisabled || undefined" @click="shift(1)">
        <span role="presentation" aria-hidden="true" class="sapUiIcon sapUiIconMirrorInRTL" :data-sap-ui-icon-content="icon('slim-arrow-right')" style="font-family: SAP-icons;" />
      </button>
    </div>
    <div class="sapUiCalContent">
      <div v-if="mode === 'days'" :id="`${controlId}--DatesRow`" role="grid" aria-readonly="true" class="sapUiCalDatesRow sapUiCalRow">
        <div role="row">
          <div
            v-for="date in pickerDays" :id="`${controlId}--DatesRow-${ui5CalendarDayKey(date)}`" :key="date.getTime()" :data-sap-day="ui5CalendarDayKey(date)" role="gridcell" class="sapUiCalItem"
            :class="{ sapUiCalItemSel: date.getDate() === focusedSlotDate().getDate() && date.getMonth() === focusedSlotDate().getMonth() }" :tabindex="date.getDate() === pickerDate.getDate() ? 0 : -1"
            :aria-label="longDate.format(date)" :style="{ width: `${100 / pickerDays.length}%` }"
            @click="pickDate(date.getFullYear(), date.getMonth(), date.getDate())" @keydown.enter.prevent="pickDate(date.getFullYear(), date.getMonth(), date.getDate())"
          >
            <span class="sapUiCalDayName">{{ weekdayShort.format(date) }}</span><span class="sapUiCalItemText">{{ dayFormat.format(date) }}</span>
          </div>
        </div>
      </div>
      <div v-else-if="mode === 'months'" :id="`${controlId}--MP`" class="sapUiCalMonthPicker" role="grid" aria-readonly="true" :aria-roledescription="getUi5CalendarAccessibilityMessage(locale, 'MONTH_PICKER')">
        <div
          v-for="month in monthPage" :id="`${controlId}--MP-m${month}`" :key="month" :data-sap-month="month" role="gridcell" class="sapUiCalItem"
          :class="{ sapUiCalItemSel: month === focusedSlotDate().getMonth() }" :tabindex="month === focusedMonth ? 0 : -1" :style="{ width: `${100 / monthPage.length}%` }"
          @click="pickDate(pickerYear, month)" @keydown.enter.prevent="pickDate(pickerYear, month)"
        >
          {{ monthNames[month] }}
        </div>
      </div>
      <div v-else-if="mode === 'years'" :id="`${controlId}--YP`" class="sapUiCalYearPicker" role="grid" aria-readonly="true" :aria-roledescription="getUi5CalendarAccessibilityMessage(locale, 'YEAR_PICKER')">
        <div
          v-for="year in yearPage" :id="`${controlId}--YP-y${year}0101`" :key="year" :data-sap-year="year" role="gridcell" class="sapUiCalItem"
          :class="{ sapUiCalItemSel: year === focusedSlotDate().getFullYear() }" :tabindex="year === pickerYear ? 0 : -1" :style="{ width: `${100 / yearPage.length}%` }"
          @click="pickDate(year, focusedSlotDate().getMonth())" @keydown.enter.prevent="pickDate(year, focusedSlotDate().getMonth())"
        >
          {{ year }}
        </div>
      </div>
      <div v-else :id="`${controlId}--TimesRow`" role="grid" aria-readonly="true" :aria-multiselectable="!singleSelection || intervalSelection ? 'true' : 'false'" class="sapUiCalTimesRow sapUiCalRow">
        <div role="row" class="sapUiCalItems" tabindex="-1">
          <div
            v-for="(slot, index) in slots"
            :id="`${controlId}--TimesRow-${slot.slotId}`"
            :key="slot.key"
            :tabindex="slot.key === tabStopKey ? 0 : -1"
            :data-sap-time="slot.display"
            :data-slot-key="slot.key"
            role="gridcell"
            :title="slot.tooltip"
            :aria-selected="slot.selected"
            :aria-label="slot.label"
            :aria-describedby="slot.describedBy"
            :aria-disabled="slot.disabled || undefined"
            class="sapUiCalItem"
            :class="[slot.specialType ? `sapUiCalItem${slot.specialType}` : undefined, { sapUiCalItemNow: slot.now, sapUiCalItemSel: slot.selected, sapUiCalItemSelStart: slot.rangeStart, sapUiCalItemSelEnd: slot.rangeEnd, sapUiCalItemSelBetween: slot.rangeBetween, sapUiCalItemDsbl: slot.disabled }]"
            :style="{ width }"
            @click="selectSlot(slot)"
            @keydown="onKeydown($event, index)"
          >
            <span v-if="slot.heading" class="sapUiCalItemHead">{{ slot.heading }}</span>
            <span class="sapUiCalItemText">{{ slot.text }}<span v-if="slot.period" class="sapUiCalItemTextAmPm">{{ slot.period }}</span></span>
          </div>
        </div>
      </div>
      <span aria-hidden="true" class="sapUiHiddenPlaceholder" />
      <button tabindex="-1" class="sapUiCalCancel" @click="closePickers">
        {{ getUi5FioriFMessage('CALENDAR_CANCEL', [], locale) }}
      </button>
    </div>
    <Ui5Popover
      v-if="pickerPopup && popupOpen" :open="popupOpen" :open-by="`${controlId}--Head-B1`" placement="VerticalPreferredBottom"
      :show-header="false" :show-arrow="false" :vertical-scrolling="false" @update:open="value => !value && closePickers()"
    >
      <Ui5Calendar
        :id="`${controlId}--Cal`" :selected-dates="[{ startDate: focusedSlotDate() }]" :min-date="minDate ?? undefined" :max-date="maxDate ?? undefined" :locale="locale" :primary-calendar-type="primaryCalendarType"
        :initial-focused-date="focusedSlotDate()" @update:model-value="onPopupSelect"
      />
    </Ui5Popover>
  </div>
</template>
