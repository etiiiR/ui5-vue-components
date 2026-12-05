<script setup lang="ts">
import type { Ui5CalendarDateRange, Ui5CalendarDateTypeRange } from './ui5Calendar'
import type { Ui5CalendarDateIntervalDay } from './ui5CalendarDateInterval'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed, nextTick, ref, useId, watch } from 'vue'
import { getUi5LocaleWeekInfo } from './ui5Calendar'
import Ui5Calendar from './Ui5Calendar.vue'
import { ui5CalendarDay, ui5CalendarDayKey, ui5CalendarInRange, ui5CalendarIntervalDates, ui5CalendarIntervalMonthPage, ui5CalendarIntervalYearPage, ui5CalendarNextSelection, ui5CalendarShiftInterval, ui5CalendarSpecialDay, ui5CalendarWeekGroups } from './ui5CalendarDateInterval'
import { getUi5CalendarMessage } from './ui5CalendarMessages'
import { isUi5PhoneDevice } from './ui5Device'
import { getUi5FioriFMessage } from './ui5FioriFMessages'
import { sapIconRegistry } from './ui5IconRegistry'
import Ui5Popover from './Ui5Popover.vue'
import { getUi5StandaloneMessage } from './ui5StandaloneMessages'

/**
 * sap.ui.unified.CalendarDateInterval (SAPUI5 1.153): a Calendar whose month is a DatesRow of `days` consecutive days
 * from `startDate` (8 at most on a phone), with the day names line and the calendar week numbers.
 * - Header: previous / next move the interval by `days` (Page Up / Page Down too); the month button shows the start
 *   month (two months joined by the interval delimiter when the row spans them), the year button the start year.
 * - Pickers: without `pickerPopup`, the month button opens an inline MonthPicker of ceil(days / 3) months and the year
 *   button an inline YearPicker of floor(days / 2) years (both one row, paged by previous / next); a picked month or
 *   year keeps the focused position in the row. With `pickerPopup`, the single "Month Year" button opens a Popover with
 *   a Calendar that shows the interval as selection; a picked date becomes the start date.
 * - Days: `specialDates` (DateTypeRange types, NonWorking / Working, color marker, tooltip), `disabledDates` and
 *   `minDate` / `maxDate`, `selectedDates` with single, multiple (`singleSelection` false) or interval selection.
 * - Keyboard: arrows / Home / End move the focus; moving past the row edge shifts the interval (_focusDateExtend);
 *   Enter / Space select; Escape closes a picker or fires `cancel`.
 */
defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{
  id?: string
  startDate?: Date
  days?: number
  showDayNamesLine?: boolean
  showWeekNumbers?: boolean
  /** The first selected day (shorthand of `selectedDates`). */
  selectedDate?: Date | null
  selectedDates?: Ui5CalendarDateRange[]
  specialDates?: Ui5CalendarDateTypeRange[]
  disabledDates?: Ui5CalendarDateRange[]
  singleSelection?: boolean
  intervalSelection?: boolean
  pickerPopup?: boolean
  locale?: string
  /** CalendarDateInterval#minDate / #maxDate: days outside the range are disabled and navigation stops at it. */
  minDate?: Date | null
  maxDate?: Date | null
  width?: string
}>(), { id: undefined, startDate: undefined, days: 7, showDayNamesLine: true, showWeekNumbers: true, selectedDate: null, selectedDates: undefined, specialDates: () => [], disabledDates: () => [], singleSelection: true, intervalSelection: false, pickerPopup: false, locale: undefined, minDate: null, maxDate: null, width: undefined })
const emit = defineEmits<{
  'update:startDate': [value: Date]
  'update:selectedDate': [value: Date]
  'update:selectedDates': [value: Ui5CalendarDateRange[]]
  'select': [event: { date: Date }]
  'startDateChange': [event: { startDate: Date }]
  'cancel': []
}>()
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-calendar-date-interval-${generatedId}`)
const language = useUi5LocaleLanguage()
const locale = computed(() => props.locale || language.value || (typeof navigator === 'undefined' ? 'en-US' : navigator.language) || 'en-US')
const phone = typeof navigator !== 'undefined' && isUi5PhoneDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints > 0)
/** CalendarDateInterval#_getDays: at most 8 days on a phone. */
const dayCount = computed(() => phone && props.days > 8 ? 8 : Math.max(1, Math.floor(props.days)))
const today = new Date()
const start = ref(ui5CalendarDay(props.startDate ?? today))
watch(() => props.startDate, (value) => {
  if (value && ui5CalendarDayKey(value) !== ui5CalendarDayKey(start.value))
    start.value = ui5CalendarDay(value)
})
const initialSelection = (): Ui5CalendarDateRange[] => props.selectedDates ? [...props.selectedDates] : props.selectedDate ? [{ startDate: ui5CalendarDay(props.selectedDate) }] : []
const selection = ref<Ui5CalendarDateRange[]>(initialSelection())
watch(() => [props.selectedDates, props.selectedDate], () => selection.value = initialSelection())
const focusedKey = ref(ui5CalendarDayKey(start.value))
const weekInfo = computed(() => getUi5LocaleWeekInfo(locale.value))
const firstDay = computed(() => (weekInfo.value?.firstDay ?? 7) % 7)
const weekend = computed(() => weekInfo.value?.weekend ?? [6, 7])
const dates = computed(() => ui5CalendarIntervalDates(start.value, dayCount.value))
const dayFormatter = computed(() => new Intl.DateTimeFormat(locale.value, { dateStyle: 'long' }))
const minKey = computed(() => props.minDate ? ui5CalendarDayKey(props.minDate) : undefined)
const maxKey = computed(() => props.maxDate ? ui5CalendarDayKey(props.maxDate) : undefined)
function isDisabled(date: Date) {
  const key = ui5CalendarDayKey(date)
  return Boolean((minKey.value && key < minKey.value) || (maxKey.value && key > maxKey.value) || props.disabledDates.some(range => ui5CalendarInRange(date, range)))
}
const todayText = computed(() => getUi5FioriFMessage('CALENDAR_TODAY', [], locale.value))
const nonWorkingText = computed(() => getUi5StandaloneMessage('calendarNonWorkingDay', locale.value))
const days = computed<Ui5CalendarDateIntervalDay[]>(() => dates.value.map((date) => {
  const key = ui5CalendarDayKey(date)
  const special = ui5CalendarSpecialDay(date, props.specialDates)
  const isToday = key === ui5CalendarDayKey(today)
  const isWeekend = !special.working && (Boolean(special.nonWorking) || weekend.value.includes(date.getDay() === 0 ? 7 : date.getDay()))
  const range = selection.value.find(item => ui5CalendarInRange(date, item))
  const interval = range?.endDate ? range : null
  const tooltip = [isToday ? todayText.value : '', ...special.tooltips, isWeekend ? nonWorkingText.value : ''].filter(Boolean).join(' ')
  return {
    date,
    key,
    text: String(date.getDate()),
    label: dayFormatter.value.format(date),
    weekday: date.getDay(),
    today: isToday,
    weekend: isWeekend,
    selected: Boolean(range),
    disabled: isDisabled(date),
    specialType: special.nonWorking ? 'NonWorking' : special.type,
    specialColor: special.color,
    tooltip: tooltip || undefined,
    rangeStart: Boolean(interval && ui5CalendarDayKey(interval.startDate) === key),
    rangeEnd: Boolean(interval?.endDate && ui5CalendarDayKey(interval.endDate) === key),
    rangeBetween: Boolean(interval?.endDate && key > ui5CalendarDayKey(interval.startDate) && key < ui5CalendarDayKey(interval.endDate)),
  }
}))
const previousDisabled = computed(() => mode.value === 'days' ? Boolean(minKey.value && days.value[0]!.key <= minKey.value) : mode.value === 'months' ? monthPage.value[0] === 0 : false)
const nextDisabled = computed(() => mode.value === 'days' ? Boolean(maxKey.value && days.value.at(-1)!.key >= maxKey.value) : mode.value === 'months' ? (monthPage.value.at(-1) ?? 11) >= 11 : false)
const weekGroups = computed(() => ui5CalendarWeekGroups(dates.value, firstDay.value))
const weekdayShort = computed(() => new Intl.DateTimeFormat(locale.value, { weekday: 'short' }))
const weekdayLong = computed(() => new Intl.DateTimeFormat(locale.value, { weekday: 'long' }))
const monthFormatter = computed(() => new Intl.DateTimeFormat(locale.value, { month: 'long' }))
/**
 * Calendar#_setHeaderText with CalendarDateInterval#_getDisplayedMonths: the start month; with more than 10 days
 * (_getDaysLarge) every month up to the end of the row, joined by the interval delimiter.
 */
const monthName = computed(() => {
  const first = dates.value[0]!
  const last = dates.value.at(-1)!
  const startMonth = monthFormatter.value.format(first)
  return dayCount.value <= 10 || first.getMonth() === last.getMonth() ? startMonth : `${startMonth} – ${monthFormatter.value.format(last)}`
})
const yearText = computed(() => String(start.value.getFullYear()))
const tabStopKey = computed(() => days.value.some(day => day.key === focusedKey.value) ? focusedKey.value : days.value[0]?.key)
const width = computed(() => `${100 / days.value.length}%`)
const root = ref<HTMLElement | null>(null)

// Pickers: 'days' (DatesRow), 'months' / 'years' (inline pickers), or the Calendar popup (pickerPopup).
const mode = ref<'days' | 'months' | 'years'>('days')
const pickerYear = ref(start.value.getFullYear())
const focusedMonth = ref(start.value.getMonth())
const monthPage = computed(() => ui5CalendarIntervalMonthPage(focusedMonth.value, dayCount.value))
const yearPage = computed(() => ui5CalendarIntervalYearPage(pickerYear.value, dayCount.value))
const monthNames = computed(() => Array.from({ length: 12 }, (_, month) => monthFormatter.value.format(new Date(2000, month, 1))))
const popupOpen = ref(false)
const popupSelection = computed(() => [{ startDate: dates.value[0]!, endDate: dates.value.at(-1)! }])
const yearRangeText = computed(() => `${yearPage.value[0]} - ${yearPage.value.at(-1)}`)
const prevTitle = computed(() => getUi5CalendarMessage(locale.value, mode.value === 'years' ? 'CALENDAR_BTN_PREV_YEAR_RANGE_TITLE' : 'CALENDAR_BTN_PREV_MONTH_TITLE'))
const nextTitle = computed(() => getUi5CalendarMessage(locale.value, mode.value === 'years' ? 'CALENDAR_BTN_NEXT_YEAR_RANGE_TITLE' : 'CALENDAR_BTN_NEXT_MONTH_TITLE'))

function setStart(date: Date, fire = true) {
  start.value = ui5CalendarDay(date)
  if (fire) {
    emit('update:startDate', start.value)
    emit('startDateChange', { startDate: start.value })
  }
}
function focusIndex() {
  return Math.max(0, days.value.findIndex(day => day.key === tabStopKey.value))
}
/** _focusDateExtend: a date outside the row becomes the focused day at the same row position. */
function focusDate(date: Date, focus = true) {
  const target = ui5CalendarDay(date)
  if (isDisabled(target))
    return
  const key = ui5CalendarDayKey(target)
  if (!days.value.some(day => day.key === key)) {
    const offset = Math.min(focusIndex(), dayCount.value - 1)
    setStart(new Date(target.getFullYear(), target.getMonth(), target.getDate() - offset))
  }
  focusedKey.value = key
  if (focus)
    void nextTick(() => root.value?.querySelector<HTMLElement>(`[data-sap-day="${key}"]`)?.focus())
}
function shift(direction: -1 | 1) {
  if (direction < 0 ? previousDisabled.value : nextDisabled.value)
    return
  if (mode.value === 'months') {
    focusedMonth.value = Math.max(0, Math.min(11, (direction > 0 ? monthPage.value.at(-1)! + 1 : monthPage.value[0]! - 1)))
    return
  }
  if (mode.value === 'years') {
    pickerYear.value += direction * yearPage.value.length
    return
  }
  const focused = days.value[focusIndex()]?.date ?? start.value
  setStart(ui5CalendarShiftInterval(start.value, dayCount.value, direction))
  focusedKey.value = ui5CalendarDayKey(ui5CalendarShiftInterval(focused, dayCount.value, direction))
}
function selectDay(day: Ui5CalendarDateIntervalDay) {
  if (day.disabled)
    return
  selection.value = ui5CalendarNextSelection(selection.value, day.date, { singleSelection: props.singleSelection, intervalSelection: props.intervalSelection })
  focusedKey.value = day.key
  emit('update:selectedDates', selection.value)
  emit('update:selectedDate', day.date)
  emit('select', { date: day.date })
}
function onKeydown(event: KeyboardEvent, index: number) {
  const day = days.value[index]!
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    selectDay(day)
    return
  }
  const delta = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : event.key === 'Home' ? -index : event.key === 'End' ? days.value.length - 1 - index : 0
  if (!delta)
    return
  event.preventDefault()
  // ItemNavigation: the day the key is pressed on is the focused index for the row shift.
  focusedKey.value = day.key
  focusDate(new Date(day.date.getFullYear(), day.date.getMonth(), day.date.getDate() + delta))
}
function onRootKeydown(event: KeyboardEvent) {
  if (event.key === 'PageUp' || event.key === 'PageDown') {
    event.preventDefault()
    shift(event.key === 'PageUp' ? -1 : 1)
  }
  else if (event.key === 'F4' && !event.altKey) {
    event.preventDefault()
    if (event.shiftKey)
      openYearPicker()
    else
      openMonthPicker()
  }
  else if (event.key === 'Escape') {
    // CalendarDateInterval#onsapescape: close an open picker; in the days view fire cancel.
    if (mode.value === 'days' && !popupOpen.value)
      emit('cancel')
    closePickers()
  }
}

function openMonthPicker() {
  if (props.pickerPopup) {
    popupOpen.value = true
    return
  }
  if (mode.value === 'months') {
    closePickers()
    return
  }
  focusedMonth.value = (days.value[focusIndex()]?.date ?? start.value).getMonth()
  pickerYear.value = (days.value[focusIndex()]?.date ?? start.value).getFullYear()
  mode.value = 'months'
  void nextTick(() => root.value?.querySelector<HTMLElement>(`[data-sap-month="${focusedMonth.value}"]`)?.focus())
}
function openYearPicker() {
  if (props.pickerPopup)
    return
  pickerYear.value = (days.value[focusIndex()]?.date ?? start.value).getFullYear()
  mode.value = 'years'
  void nextTick(() => root.value?.querySelector<HTMLElement>(`[data-sap-year="${pickerYear.value}"]`)?.focus())
}
function closePickers() {
  if (popupOpen.value) {
    popupOpen.value = false
    emit('cancel')
  }
  if (mode.value !== 'days') {
    mode.value = 'days'
    void nextTick(() => root.value?.querySelector<HTMLElement>(`[data-sap-day="${tabStopKey.value}"]`)?.focus())
  }
}
/** A picked month / year keeps the focused day of the month and its position in the row (_focusDateExtend). */
function pickMonth(month: number) {
  const focused = days.value[focusIndex()]?.date ?? start.value
  const lastDay = new Date(pickerYear.value, month + 1, 0).getDate()
  mode.value = 'days'
  focusDate(new Date(pickerYear.value, month, Math.min(focused.getDate(), lastDay)))
}
function pickYear(year: number) {
  const focused = days.value[focusIndex()]?.date ?? start.value
  const lastDay = new Date(year, focused.getMonth() + 1, 0).getDate()
  mode.value = 'days'
  focusDate(new Date(year, focused.getMonth(), Math.min(focused.getDate(), lastDay)))
}
/** _handleCalendarPickerDateSelect: the date picked in the popup Calendar becomes the start date. */
function onPopupSelect(value: unknown) {
  const picked = value instanceof Date ? value : Array.isArray(value) && value[0] && (value[0] as Ui5CalendarDateRange).startDate
  if (!(picked instanceof Date))
    return
  popupOpen.value = false
  setStart(picked)
  focusedKey.value = ui5CalendarDayKey(picked)
}
const icon = (name: string) => sapIconRegistry[name]?.content

defineExpose({
  getId: () => controlId.value,
  getDomRef: () => root.value,
  getStartDate: () => new Date(start.value),
  setStartDate: (date: Date) => setStart(date, false),
  getDays: () => props.days,
  focusDate: (date: Date) => focusDate(date),
  displayDate: (date: Date) => focusDate(date, false),
  getSelectedDates: () => selection.value.map(range => ({ ...range })),
  getFocusedDate: () => new Date(days.value[focusIndex()]?.date ?? start.value),
})
</script>

<template>
  <div
    :id="controlId"
    ref="root"
    v-bind="$attrs"
    role="group"
    aria-roledescription="Calendar"
    class="sapUiCal sapUiCalInt sapUiCalDateInt"
    :class="{ sapUiCalWithDayNamesLine: showDayNamesLine, sapUiCalWithWeekNumbers: showWeekNumbers, sapUiCalIntLarge: dayCount > 10 }"
    :style="props.width ? { width: props.width } : undefined"
    @keydown="onRootKeydown"
  >
    <div :id="`${controlId}--Head`" class="sapUiCalHead">
      <button :id="`${controlId}--Head-prev`" :title="`${prevTitle} (Pageup)`" :aria-label="prevTitle" aria-keyshortcuts="Pageup" :tabindex="previousDisabled ? -1 : 0" class="sapUiCalHeadPrev" :class="{ sapUiCalDsbl: previousDisabled }" :disabled="previousDisabled || undefined" @click="shift(-1)">
        <span role="presentation" aria-hidden="true" class="sapUiIcon sapUiIconMirrorInRTL" :data-sap-ui-icon-content="icon('slim-arrow-left')" style="font-family: SAP-icons;" />
      </button>
      <div :id="`${controlId}--Head-contentLeft`" class="sapUiCalHeadContent sapUiCalHeadAlignCenter">
        <button
          v-if="mode === 'days'" :id="`${controlId}--Head-B1`"
          :title="`${getUi5CalendarMessage(locale, 'CALENDAR_HEADER_MONTH_BUTTON', monthName)} (${getUi5CalendarMessage(locale, 'CALENDAR_HEADER_MONTH_BUTTON_SHORTCUT')})`" tabindex="0"
          :aria-label="getUi5CalendarMessage(locale, 'CALENDAR_HEADER_MONTH_BUTTON', monthName)" :aria-expanded="pickerPopup ? popupOpen : undefined"
          class="sapUiCalHeadB sapUiCalHeadB1 sapUiCalHeadBFirst" :class="{ sapUiCalHeadBLast: pickerPopup }" @click="openMonthPicker"
        >
          {{ pickerPopup ? `${monthName} ${yearText}` : monthName }}
        </button>
        <button
          v-if="!pickerPopup" :id="`${controlId}--Head-B2`"
          :title="`${getUi5CalendarMessage(locale, 'CALENDAR_HEADER_YEAR_BUTTON', mode === 'years' ? yearRangeText : yearText)} (${getUi5CalendarMessage(locale, 'CALENDAR_HEADER_YEAR_BUTTON_SHORTCUT')})`" tabindex="0"
          :aria-label="mode === 'years' ? yearRangeText : getUi5CalendarMessage(locale, 'CALENDAR_HEADER_YEAR_BUTTON', yearText)"
          class="sapUiCalHeadB sapUiCalHeadB2 sapUiCalHeadBLast" :class="{ sapUiCalHeadBFirst: mode !== 'days', sapUiCalSingleYearButton: mode !== 'days' }" @click="openYearPicker"
        >
          {{ mode === 'years' ? yearRangeText : mode === 'months' ? String(pickerYear) : yearText }}
        </button>
      </div>
      <button :id="`${controlId}--Head-next`" :title="`${nextTitle} (Pagedown)`" :aria-label="nextTitle" aria-keyshortcuts="Pagedown" :tabindex="nextDisabled ? -1 : 0" class="sapUiCalHeadNext" :class="{ sapUiCalDsbl: nextDisabled }" :disabled="nextDisabled || undefined" @click="shift(1)">
        <span role="presentation" aria-hidden="true" class="sapUiIcon sapUiIconMirrorInRTL" :data-sap-ui-icon-content="icon('slim-arrow-right')" style="font-family: SAP-icons;" />
      </button>
    </div>
    <div class="sapUiCalContent">
      <div v-if="mode === 'months'" :id="`${controlId}--MP`" class="sapUiCalMonthPicker" role="grid" aria-readonly="true" aria-roledescription="Month Picker">
        <div
          v-for="month in monthPage" :id="`${controlId}--MP-m${month}`" :key="month" :data-sap-month="month" role="gridcell" class="sapUiCalItem"
          :class="{ sapUiCalItemSel: month === focusedMonth }" :tabindex="month === focusedMonth ? 0 : -1" :aria-selected="month === focusedMonth" :style="{ width: `${100 / monthPage.length}%` }"
          @click="pickMonth(month)" @keydown.enter.prevent="pickMonth(month)" @keydown.space.prevent="pickMonth(month)"
        >
          {{ monthNames[month] }}
        </div>
      </div>
      <div v-else-if="mode === 'years'" :id="`${controlId}--YP`" class="sapUiCalYearPicker" role="grid" aria-readonly="true" aria-roledescription="Year Picker">
        <div
          v-for="year in yearPage" :id="`${controlId}--YP-y${year}0101`" :key="year" :data-sap-year="year" role="gridcell" class="sapUiCalItem"
          :class="{ sapUiCalItemSel: year === start.getFullYear() }" :tabindex="year === pickerYear ? 0 : -1" :aria-selected="year === start.getFullYear()" :style="{ width: `${100 / yearPage.length}%` }"
          @click="pickYear(year)" @keydown.enter.prevent="pickYear(year)" @keydown.space.prevent="pickYear(year)"
        >
          {{ year }}
        </div>
      </div>
      <div v-else :id="`${controlId}--Month0`" role="grid" :aria-multiselectable="!singleSelection || intervalSelection ? 'true' : 'false'" class="sapUiCalDatesRow sapUiCalRow" tabindex="-1">
        <div v-if="showDayNamesLine" role="row" style="display: inline;">
          <div v-for="day in days" :id="`${controlId}--Month0-WH${day.weekday}`" :key="`wh-${day.key}`" role="columnheader" class="sapUiCalWH" :class="{ sapUiCalFirstWDay: day.weekday === firstDay }" :style="{ width }">
            <span aria-hidden="true">{{ weekdayShort.format(day.date) }}</span><span class="sapUiPseudoInvisibleText">{{ weekdayLong.format(day.date) }}</span>
          </div>
        </div>
        <div role="row">
          <div
            v-for="(day, index) in days"
            :id="`${controlId}--Month0-${day.key}`"
            :key="day.key"
            :title="day.tooltip"
            :tabindex="day.key === tabStopKey ? 0 : -1"
            :data-sap-day="day.key"
            role="gridcell"
            :aria-selected="day.selected"
            :aria-label="day.label"
            :aria-describedby="showDayNamesLine ? `${controlId}--Month0-WH${day.weekday}` : undefined"
            :aria-disabled="day.disabled || undefined"
            class="sapUiCalItem"
            :class="[`sapUiCalWDay${day.weekday}`, day.specialType && day.specialType !== 'NonWorking' ? `sapUiCalItem${day.specialType}` : undefined, {
              sapUiCalItemNow: day.today,
              sapUiCalItemWeekEnd: day.weekend,
              sapUiCalItemNonWorking: day.specialType === 'NonWorking',
              sapUiCalFirstWDay: day.weekday === firstDay,
              sapUiCalItemSel: day.selected,
              sapUiCalItemSelStart: day.rangeStart,
              sapUiCalItemSelEnd: day.rangeEnd,
              sapUiCalItemSelBetween: day.rangeBetween,
              sapUiCalItemDsbl: day.disabled,
            }]"
            :style="{ width }"
            @click="selectDay(day)"
            @keydown="onKeydown($event, index)"
          >
            <div v-if="day.specialType" class="sapUiCalSpecialDate" :style="day.specialColor ? { backgroundColor: day.specialColor } : undefined" />
            <span class="sapUiCalItemText">{{ day.text }}</span>
          </div>
        </div>
        <div v-if="showWeekNumbers" class="sapUiCalWeeksRow sapMPlanWeeksRowDayView">
          <div class="sapMPlanWeeksLabelRow" />
          <div class="sapMPlanWeeksDataRow">
            <div class="sapUiCalRowWeekNumbers">
              <div v-for="group in weekGroups" :key="group.week" class="sapUiCalRowWeekNumber" :style="{ width: `${(group.days / days.length) * 100}%` }">
                {{ getUi5CalendarMessage(locale, 'CALENDAR_DATES_ROW_WEEK_NUMBER', group.week) }}
              </div>
            </div>
          </div>
        </div>
      </div>
      <button tabindex="-1" class="sapUiCalCancel" @click="closePickers">
        {{ getUi5FioriFMessage('CALENDAR_CANCEL', [], locale) }}
      </button>
    </div>
    <Ui5Popover
      v-if="pickerPopup && popupOpen" :open="popupOpen" :open-by="`${controlId}--Head-B1`" placement="VerticalPreferredBottom"
      :show-header="false" :show-arrow="false" :vertical-scrolling="false" class="sapUiCalDateIntPopup" @update:open="value => !value && closePickers()"
    >
      <Ui5Calendar
        :id="`${controlId}--Cal`" :selected-dates="popupSelection" :min-date="minDate ?? undefined" :max-date="maxDate ?? undefined" :locale="locale"
        :initial-focused-date="dates[focusIndex()]" @update:model-value="onPopupSelect"
      />
    </Ui5Popover>
  </div>
</template>
