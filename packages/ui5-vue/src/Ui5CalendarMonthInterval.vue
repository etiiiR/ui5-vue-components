<script setup lang="ts">
import type { Ui5CalendarDateRange, Ui5CalendarDateTypeRange, Ui5CalendarType } from './ui5Calendar'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed, nextTick, ref, useId, watch } from 'vue'
import Ui5Calendar from './Ui5Calendar.vue'
import { getUi5CalendarAccessibilityMessage } from './ui5CalendarAccessibilityMessages'
import { ui5CalendarDayKey, ui5CalendarFromWallDate, ui5CalendarIntervalYearPage, ui5CalendarItemSelectionState, ui5CalendarItemSpecial, ui5CalendarMonthArithmetic, ui5CalendarNextRangeSelection, ui5CalendarToWallDate } from './ui5CalendarDateInterval'
import { getUi5CalendarMessage } from './ui5CalendarMessages'
import { isUi5PhoneDevice } from './ui5Device'
import { getUi5FioriFMessage } from './ui5FioriFMessages'
import { getUi5GenericTileMessage } from './ui5GenericTileMessages'
import { sapIconRegistry } from './ui5IconRegistry'
import Ui5Popover from './Ui5Popover.vue'
import { getUi5StandaloneMessage } from './ui5StandaloneMessages'
import { ensureUi5StaticInvisibleText } from './ui5Token'
import { useUi5CalendarIntervalAggregation } from './useUi5CalendarIntervalAggregation'

/**
 * sap.ui.unified.CalendarMonthInterval (SAPUI5 1.153): a header (previous / year / next) above a MonthsRow of `months`
 * consecutive months from `startDate` (6 at most on a phone).
 * - Previous / next and Page Up / Down move the interval by `months`; moving the focus past the row edge shifts it by
 *   the focused position (_setStartDateForFocus).
 * - The year button opens an inline YearPicker of floor(months / 2) years (centered, paged by previous / next); a picked
 *   year keeps the focused month and row position. With `pickerPopup` it opens a Popover with a Calendar instead.
 * - Months: `specialDates` (DateTypeRange type class and tooltip), `selectedDates` with single, multiple or interval
 *   selection, the "Current Month" label and the static "To activate, press enter." / type / range descriptions.
 * - Escape closes a picker or fires `cancel`.
 */
defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{
  id?: string
  startDate?: Date
  months?: number
  /** The first selected month (shorthand of `selectedDates`). */
  selectedDate?: Date | null
  selectedDates?: Ui5CalendarDateRange[]
  specialDates?: Ui5CalendarDateTypeRange[]
  singleSelection?: boolean
  intervalSelection?: boolean
  pickerPopup?: boolean
  locale?: string
  timezone?: string
  primaryCalendarType?: Ui5CalendarType
  /** CalendarMonthInterval#minDate / #maxDate: months outside the range are disabled and navigation stops at it. */
  minDate?: Date | null
  maxDate?: Date | null
  width?: string
}>(), { id: undefined, startDate: undefined, months: 12, selectedDate: null, selectedDates: undefined, specialDates: () => [], singleSelection: true, intervalSelection: false, pickerPopup: false, locale: undefined, timezone: undefined, primaryCalendarType: undefined, minDate: null, maxDate: null, width: undefined })
const emit = defineEmits<{
  'update:startDate': [value: Date]
  'update:selectedDate': [value: Date]
  'update:selectedDates': [value: Ui5CalendarDateRange[]]
  'select': [event: { date: Date }]
  'startDateChange': [event: { startDate: Date }]
  'cancel': []
}>()
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-calendar-month-interval-${generatedId}`)
const language = useUi5LocaleLanguage()
const locale = computed(() => props.locale || language.value || (typeof navigator === 'undefined' ? 'en-US' : navigator.language) || 'en-US')
const calendars = { Gregorian: 'gregory', Islamic: 'islamic', Japanese: 'japanese', Persian: 'persian', Buddhist: 'buddhist' } as const
const calendar = computed(() => props.primaryCalendarType ? calendars[props.primaryCalendarType] : undefined)
const toWall = (date: Date) => ui5CalendarToWallDate(date, props.timezone)
const fromWall = (date: Date) => ui5CalendarFromWallDate(date, props.timezone)
const phone = typeof navigator !== 'undefined' && isUi5PhoneDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints > 0)
/** CalendarMonthInterval#_getMonths: at most 6 months on a phone. */
const monthCount = computed(() => phone && props.months > 6 ? 6 : Math.max(1, Math.floor(props.months) || 1))
const today = new Date()
const arithmetic = computed(() => ui5CalendarMonthArithmetic(locale.value, calendar.value))
const monthStart = (date: Date) => arithmetic.value.start(date)
const monthKey = (date: Date) => ui5CalendarDayKey(monthStart(date))
const rangeKey = (date: Date) => monthKey(toWall(date))
const start = ref(monthStart(toWall(props.startDate ?? today)))
watch(() => [props.startDate, props.timezone, arithmetic.value] as const, ([value], [, previousTimezone]) => {
  start.value = monthStart(toWall(value ?? ui5CalendarFromWallDate(start.value, previousTimezone)))
})
const selectedDates = useUi5CalendarIntervalAggregation(
  () => props.selectedDates ?? (props.selectedDate ? [{ startDate: props.selectedDate }] : []),
  dates => emit('update:selectedDates', dates),
)
const specialDates = useUi5CalendarIntervalAggregation(() => props.specialDates)
const selection = computed(() => props.singleSelection ? selectedDates.items.value.slice(0, 1) : selectedDates.items.value)
const focusedKey = ref(monthKey(start.value))
const nowKey = computed(() => rangeKey(today))
const months = computed(() => Array.from({ length: monthCount.value }, (_, index) => arithmetic.value.add(start.value, index)))
const longFormatter = computed(() => new Intl.DateTimeFormat(locale.value, { month: 'long', year: 'numeric', calendar: calendar.value }))
const shortFormatter = computed(() => new Intl.DateTimeFormat(locale.value, { month: 'short', calendar: calendar.value }))
const minKey = computed(() => props.minDate ? rangeKey(props.minDate) : undefined)
const maxKey = computed(() => props.maxDate ? rangeKey(props.maxDate) : undefined)
const outOfRange = (key: string) => Boolean((minKey.value && key < minKey.value) || (maxKey.value && key > maxKey.value))
/** The static descriptions of the items: "To activate, press enter.", the special type and the range ends. */
const activateTextId = computed(() => ensureUi5StaticInvisibleText('ui5-calendar-item-activate', getUi5GenericTileMessage('SLIDETILE_ACTIVATE')))
const items = computed(() => months.value.map((date) => {
  const end = fromWall(arithmetic.value.add(date, 1))
  const instant = fromWall(date)
  const key = monthKey(date)
  const special = ui5CalendarItemSpecial(specialDates.items.value, instant, end)
  const state = ui5CalendarItemSelectionState(selection.value, instant, end)
  const describedBy = [
    activateTextId.value,
    special.type ? ensureUi5StaticInvisibleText(`ui5-calendar-type-${special.type}`, getUi5CalendarMessage(locale.value, 'LEGEND_UNNAMED_TYPE', String(Number(special.type.replace('Type', ''))))) : '',
    state.rangeStart ? `${controlId.value}--MonthsRow-Start` : '',
    state.rangeEnd ? `${controlId.value}--MonthsRow-End` : '',
  ]
  return {
    date,
    key,
    text: shortFormatter.value.format(date),
    label: `${key === nowKey.value ? `${getUi5StandaloneMessage('calendarCurrentMonth', locale.value)} ` : ''}${longFormatter.value.format(date)}`,
    now: key === nowKey.value,
    disabled: outOfRange(key),
    specialType: special.type && special.type !== 'NonWorking' && special.type !== 'Working' ? special.type : undefined,
    tooltip: special.tooltips.join(' ') || undefined,
    describedBy: describedBy.filter(Boolean).join(' '),
    ...state,
  }
}))
const tabStopKey = computed(() => items.value.some(item => item.key === focusedKey.value) ? focusedKey.value : items.value[0]?.key)
function focusIndex() {
  return Math.max(0, items.value.findIndex(item => item.key === tabStopKey.value))
}
const width = computed(() => `${100 / items.value.length}%`)
const root = ref<HTMLElement | null>(null)

// Year picker ('years') or the Calendar popup (pickerPopup).
const mode = ref<'months' | 'years'>('months')
const pickerYear = ref(start.value.getFullYear())
const yearPage = computed(() => ui5CalendarIntervalYearPage(pickerYear.value, monthCount.value))
const popupOpen = ref(false)
const previousDisabled = computed(() => mode.value === 'months' && Boolean(minKey.value && items.value[0]!.key <= minKey.value))
const nextDisabled = computed(() => mode.value === 'months' && Boolean(maxKey.value && items.value.at(-1)!.key >= maxKey.value))
const yearRange = computed(() => {
  const firstYear = months.value[0]!.getFullYear()
  const lastYear = months.value.at(-1)!.getFullYear()
  return firstYear === lastYear ? String(firstYear) : `${firstYear} – ${lastYear}`
})
const prevTitle = computed(() => getUi5CalendarMessage(locale.value, mode.value === 'years' ? 'CALENDAR_BTN_PREV_YEAR_RANGE_TITLE' : 'CALENDAR_BTN_PREV_MONTH_TITLE'))
const nextTitle = computed(() => getUi5CalendarMessage(locale.value, mode.value === 'years' ? 'CALENDAR_BTN_NEXT_YEAR_RANGE_TITLE' : 'CALENDAR_BTN_NEXT_MONTH_TITLE'))

function setStart(date: Date) {
  start.value = monthStart(date)
  const startDate = fromWall(start.value)
  emit('update:startDate', startDate)
  emit('startDateChange', { startDate })
}
/** _focusDate / _setStartDateForFocus: a month outside the row becomes the focused month at the same row position. */
function focusMonth(date: Date, focus = true) {
  const target = monthStart(date)
  const key = monthKey(target)
  if (outOfRange(key))
    return
  if (!items.value.some(item => item.key === key))
    setStart(arithmetic.value.add(target, -Math.min(focusIndex(), monthCount.value - 1)))
  focusedKey.value = key
  if (focus)
    void nextTick(() => root.value?.querySelector<HTMLElement>(`[data-sap-month="${key}"]`)?.focus())
}
function shift(direction: -1 | 1) {
  if (direction < 0 ? previousDisabled.value : nextDisabled.value)
    return
  if (mode.value === 'years') {
    pickerYear.value += direction * yearPage.value.length
    return
  }
  const index = focusIndex()
  setStart(arithmetic.value.add(start.value, monthCount.value * direction))
  focusedKey.value = monthKey(arithmetic.value.add(start.value, index))
}
function selectItem(item: (typeof items.value)[number]) {
  if (item.disabled)
    return
  const date = fromWall(item.date)
  selectedDates.set(ui5CalendarNextRangeSelection(selection.value, date, props, rangeKey))
  focusedKey.value = item.key
  emit('update:selectedDate', date)
  emit('select', { date })
}
function onKeydown(event: KeyboardEvent, index: number) {
  const item = items.value[index]!
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    selectItem(item)
    return
  }
  const delta = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : event.key === 'Home' ? -index : event.key === 'End' ? items.value.length - 1 - index : 0
  if (!delta)
    return
  event.preventDefault()
  focusedKey.value = item.key
  focusMonth(arithmetic.value.add(item.date, delta))
}
function onRootKeydown(event: KeyboardEvent) {
  if (event.key === 'PageUp' || event.key === 'PageDown') {
    event.preventDefault()
    shift(event.key === 'PageUp' ? -1 : 1)
  }
  else if (event.key === 'F4' && event.shiftKey) {
    event.preventDefault()
    openYearPicker()
  }
  else if (event.key === 'Escape') {
    if (mode.value === 'months' && !popupOpen.value)
      emit('cancel')
    closePickers()
  }
}
function openYearPicker() {
  if (props.pickerPopup) {
    popupOpen.value = true
    return
  }
  if (mode.value === 'years') {
    closePickers()
    return
  }
  pickerYear.value = (items.value[focusIndex()]?.date ?? start.value).getFullYear()
  mode.value = 'years'
  void nextTick(() => root.value?.querySelector<HTMLElement>(`[data-sap-year="${pickerYear.value}"]`)?.focus())
}
function closePickers() {
  if (popupOpen.value) {
    popupOpen.value = false
    emit('cancel')
  }
  if (mode.value !== 'months') {
    mode.value = 'months'
    void nextTick(() => root.value?.querySelector<HTMLElement>(`[data-sap-month="${tabStopKey.value}"]`)?.focus())
  }
}
/** _handleSelectYear: the focused month in the picked year, at the same row position. */
function pickYear(year: number) {
  const focused = items.value[focusIndex()]?.date ?? start.value
  mode.value = 'months'
  focusMonth(new Date(year, focused.getMonth(), 1))
}
/** _handleCalendarDateSelect: the year of the date picked in the popup Calendar, keeping the focused month. */
function onPopupSelect(value: unknown) {
  const picked = value instanceof Date ? value : Array.isArray(value) && value[0] ? (value[0] as Ui5CalendarDateRange).startDate : null
  if (!(picked instanceof Date))
    return
  popupOpen.value = false
  pickYear(picked.getFullYear())
}
const icon = (name: string) => sapIconRegistry[name]?.content

defineExpose({
  getId: () => controlId.value,
  getDomRef: () => root.value,
  getStartDate: () => fromWall(new Date(start.value)),
  setStartDate: (date: Date) => { start.value = monthStart(toWall(date)) },
  getMonths: () => props.months,
  focusDate: (date: Date) => focusMonth(toWall(date)),
  displayDate: (date: Date) => focusMonth(toWall(date), false),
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
    :id="controlId" ref="root" v-bind="$attrs" role="group" aria-roledescription="Calendar" class="sapUiCal sapUiCalInt sapUiCalMonthInt"
    :style="props.width ? { width: props.width } : undefined" @keydown="onRootKeydown"
  >
    <span :id="`${controlId}--MonthsRow-Start`" class="sapUiInvisibleText" aria-hidden="true">{{ getUi5CalendarAccessibilityMessage(locale, 'CALENDAR_START_DATE') }}</span>
    <span :id="`${controlId}--MonthsRow-End`" class="sapUiInvisibleText" aria-hidden="true">{{ getUi5CalendarAccessibilityMessage(locale, 'CALENDAR_END_DATE') }}</span>
    <div :id="`${controlId}--Head`" class="sapUiCalHead">
      <button :id="`${controlId}--Head-prev`" :title="`${prevTitle} (Pageup)`" :aria-label="prevTitle" aria-keyshortcuts="Pageup" :tabindex="previousDisabled ? -1 : 0" class="sapUiCalHeadPrev" :class="{ sapUiCalDsbl: previousDisabled }" :disabled="previousDisabled || undefined" @click="shift(-1)">
        <span role="presentation" aria-hidden="true" class="sapUiIcon sapUiIconMirrorInRTL" :data-sap-ui-icon-content="icon('slim-arrow-left')" style="font-family: SAP-icons;" />
      </button>
      <div :id="`${controlId}--Head-contentLeft`" class="sapUiCalHeadContent sapUiCalHeadAlignCenter">
        <button :id="`${controlId}--Head-B2`" tabindex="0" :aria-expanded="pickerPopup ? popupOpen : undefined" class="sapUiCalHeadB sapUiCalHeadB2 sapUiCalHeadBFirst sapUiCalHeadBLast" @click="openYearPicker">
          {{ yearRange }}
        </button>
      </div>
      <button :id="`${controlId}--Head-next`" :title="`${nextTitle} (Pagedown)`" :aria-label="nextTitle" aria-keyshortcuts="Pagedown" :tabindex="nextDisabled ? -1 : 0" class="sapUiCalHeadNext" :class="{ sapUiCalDsbl: nextDisabled }" :disabled="nextDisabled || undefined" @click="shift(1)">
        <span role="presentation" aria-hidden="true" class="sapUiIcon sapUiIconMirrorInRTL" :data-sap-ui-icon-content="icon('slim-arrow-right')" style="font-family: SAP-icons;" />
      </button>
    </div>
    <div class="sapUiCalContent">
      <div v-if="mode === 'years'" :id="`${controlId}--YP`" class="sapUiCalYearPicker" role="grid" aria-readonly="true" :aria-roledescription="getUi5CalendarAccessibilityMessage(locale, 'YEAR_PICKER')">
        <div
          v-for="year in yearPage" :id="`${controlId}--YP-y${year}0101`" :key="year" :data-sap-year="year" role="gridcell" class="sapUiCalItem"
          :class="{ sapUiCalItemSel: year === start.getFullYear() }" :tabindex="year === pickerYear ? 0 : -1" :aria-selected="year === start.getFullYear()" :style="{ width: `${100 / yearPage.length}%` }"
          @click="pickYear(year)" @keydown.enter.prevent="pickYear(year)" @keydown.space.prevent="pickYear(year)"
        >
          {{ year }}
        </div>
      </div>
      <div v-else :id="`${controlId}--MonthsRow`" role="grid" aria-readonly="true" :aria-multiselectable="!singleSelection || intervalSelection ? 'true' : 'false'" class="sapUiCalMonthsRow sapUiCalRow">
        <div role="row" class="sapUiCalItems" tabindex="-1">
          <div
            v-for="(item, index) in items"
            :id="`${controlId}--MonthsRow-${item.key}`"
            :key="item.key"
            :tabindex="item.key === tabStopKey ? 0 : -1"
            :data-sap-month="item.key"
            role="gridcell"
            :title="item.tooltip"
            :aria-selected="item.selected"
            :aria-label="item.label"
            :aria-describedby="item.describedBy"
            :aria-disabled="item.disabled || undefined"
            class="sapUiCalItem"
            :class="[item.specialType ? `sapUiCalItem${item.specialType}` : undefined, { sapUiCalItemNow: item.now, sapUiCalItemSel: item.selected, sapUiCalItemSelStart: item.rangeStart, sapUiCalItemSelEnd: item.rangeEnd, sapUiCalItemSelBetween: item.rangeBetween, sapUiCalItemDsbl: item.disabled }]"
            :style="{ width }"
            @click="selectItem(item)"
            @keydown="onKeydown($event, index)"
          >
            <span class="sapUiCalItemText">{{ item.text }}</span>
          </div>
        </div>
      </div>
      <button tabindex="-1" class="sapUiCalCancel" @click="closePickers">
        {{ getUi5FioriFMessage('CALENDAR_CANCEL', [], locale) }}
      </button>
    </div>
    <Ui5Popover
      v-if="pickerPopup && popupOpen" :open="popupOpen" :open-by="`${controlId}--Head-B2`" placement="VerticalPreferredBottom"
      :show-header="false" :show-arrow="false" :vertical-scrolling="false" @update:open="value => !value && closePickers()"
    >
      <Ui5Calendar
        :id="`${controlId}--Cal`" selection-unit="year" :min-date="minDate ?? undefined" :max-date="maxDate ?? undefined" :locale="locale" :primary-calendar-type="primaryCalendarType"
        :initial-focused-date="items[0]?.date" @update:model-value="onPopupSelect" @update:selected-dates="onPopupSelect"
      />
    </Ui5Popover>
  </div>
</template>
