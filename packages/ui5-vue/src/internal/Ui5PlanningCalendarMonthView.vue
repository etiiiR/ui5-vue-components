<script setup lang="ts">
import { computed } from 'vue'
import { getUi5LocaleWeekInfo } from '../ui5Calendar'
import { getUi5CalendarLegendTranslation } from '../ui5CalendarLegendMessages'
import { getUi5CalendarMessage } from '../ui5CalendarMessages'

/**
 * sap.ui.unified.calendar.OneMonthDatesRow in mode 0/1 (PlanningCalendar OneMonth view on sizes S and M): rendered by
 * MonthRenderer as a month grid (sapUiCalMonthView) of six weeks with the day name line; picks the rows' day.
 */
const props = defineProps<{
  id: string
  /** Any date of the displayed month. */
  month: Date
  selectedDate: Date | null
  /** The date with tabindex 0 (ItemNavigation focus); the first visible day until a date is focused. */
  focusedDate?: Date | null
  locale: string
}>()
const emit = defineEmits<{ select: [date: Date] }>()

const weekInfo = computed(() => {
  try {
    const info = getUi5LocaleWeekInfo(props.locale)
    if (info)
      return { firstDay: info.firstDay % 7, weekend: info.weekend.map(day => day % 7) }
  }
  catch { /* CLDR English fallback below. */ }
  return { firstDay: 0, weekend: [0, 6] }
})
function pad(value: number) {
  return String(value).padStart(2, '0')
}
function dayKey(date: Date) {
  return `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}`
}
function sameDay(left: Date | null | undefined, right: Date) {
  return Boolean(left) && left!.getFullYear() === right.getFullYear() && left!.getMonth() === right.getMonth() && left!.getDate() === right.getDate()
}
const days = computed(() => {
  const first = new Date(props.month.getFullYear(), props.month.getMonth(), 1)
  first.setDate(1 - ((first.getDay() - weekInfo.value.firstDay + 7) % 7))
  return Array.from({ length: 42 }, (_, index) => new Date(first.getFullYear(), first.getMonth(), first.getDate() + index))
})
const weeks = computed(() => Array.from({ length: 6 }, (_, index) => days.value.slice(index * 7, index * 7 + 7)))
const dayNames = computed(() => {
  const short = new Intl.DateTimeFormat(props.locale, { weekday: 'short' })
  const long = new Intl.DateTimeFormat(props.locale, { weekday: 'long' })
  return days.value.slice(0, 7).map(date => ({ day: date.getDay(), short: short.format(date), long: long.format(date) }))
})
const ariaFormat = computed(() => new Intl.DateTimeFormat(props.locale, { month: 'long', day: 'numeric', year: 'numeric' }))
const nonWorkingText = computed(() => getUi5CalendarLegendTranslation(props.locale).items.NonWorkingDay)
const focusKey = computed(() => dayKey(props.focusedDate ?? days.value[0]!))

function day(date: Date) {
  const otherMonth = date.getMonth() !== props.month.getMonth()
  const weekEnd = weekInfo.value.weekend.includes(date.getDay())
  // MonthRenderer#renderDay class order: WDay, FirstWDay, OtherMonth, Now, Sel, WeekEnd and OtherMonth again for days outside the focusable range.
  const classes = ['sapUiCalItem', `sapUiCalWDay${date.getDay()}`]
  if (date.getDay() === weekInfo.value.firstDay)
    classes.push('sapUiCalFirstWDay')
  if (otherMonth)
    classes.push('sapUiCalItemOtherMonth')
  if (sameDay(new Date(), date))
    classes.push('sapUiCalItemNow')
  if (sameDay(props.selectedDate, date))
    classes.push('sapUiCalItemSel')
  if (weekEnd)
    classes.push('sapUiCalItemWeekEnd')
  if (otherMonth)
    classes.push('sapUiCalItemOtherMonth')
  return { key: dayKey(date), classes, otherMonth, title: weekEnd ? nonWorkingText.value : undefined, ariaLabel: ariaFormat.value.format(date) }
}
function select(date: Date) {
  // OneMonthDatesRow#checkDateFocusable: days of the other months are not selectable.
  if (date.getMonth() === props.month.getMonth())
    emit('select', date)
}
</script>

<template>
  <div :id="id" role="grid" :aria-roledescription="getUi5CalendarMessage(locale, 'CALENDAR_DIALOG')" aria-multiselectable="false" class="sapUiCalMonthView sapUiCalNoWeekNum" tabindex="-1">
    <div role="row" style="overflow: hidden">
      <div v-for="(name, index) in dayNames" :id="`${id}-WH${index}`" :key="name.day" role="columnheader" class="sapUiCalWH" :class="{ sapUiCalFirstWDay: index === 0 }">
        <span aria-hidden="true">{{ name.short }}</span>
        <span class="sapUiPseudoInvisibleText">{{ name.long }}</span>
      </div>
    </div>
    <div v-for="(week, weekIndex) in weeks" :key="weekIndex" role="row">
      <div
        v-for="date in week"
        :id="`${id}-${day(date).key}`"
        :key="day(date).key"
        :class="day(date).classes"
        :title="day(date).title"
        :tabindex="day(date).key === focusKey ? 0 : -1"
        :data-sap-day="day(date).key"
        role="gridcell"
        :aria-label="day(date).ariaLabel"
        :aria-disabled="day(date).otherMonth ? 'true' : undefined"
        @click="select(date)"
      >
        <span class="sapUiCalItemText">{{ date.getDate() }}</span>
      </div>
    </div>
  </div>
</template>
