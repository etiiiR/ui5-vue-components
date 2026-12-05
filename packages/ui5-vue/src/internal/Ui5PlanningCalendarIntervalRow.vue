<script setup lang="ts">
import { computed } from 'vue'

/**
 * The PlanningCalendar interval header row: sap.ui.unified.calendar.TimesRow (Hour), DatesRow (Day, Week, OneMonth)
 * or MonthsRow (Month), rendered without their own header line like inside the PlanningCalendar info toolbar.
 */
const props = defineProps<{
  id: string
  intervals: Date[]
  intervalType: 'Hour' | 'Day' | 'Week' | 'OneMonth' | 'Month'
  locale?: string
  /** MonthRenderer bNonWorking: overrides the plain Saturday/Sunday weekend check (special dates, row non-working days). */
  isNonWorking?: (date: Date) => boolean
  /**
   * DatesRow details used by the SinglePlanningCalendar column headers: the special date type of a day (sapUiCalSpecialDate,
   * sapUiCalItemNonWorking / sapUiCalItemWorking and its tooltip), the first day of the week (sapUiCalWDay / sapUiCalFirstWDay),
   * the cell role and the "Weekday Month Day, Year" aria-label.
   */
  specialDay?: (date: Date) => { type: string, tooltip?: string } | null
  firstDayOfWeek?: number
  cellRole?: string
  dayAriaLabels?: boolean
}>()
const emit = defineEmits<{ select: [index: number] }>()
const width = computed(() => `${100 / Math.max(props.intervals.length, 1)}%`)
const rowClass = computed(() => props.intervalType === 'Hour' ? 'sapUiCalTimesRow' : props.intervalType === 'Month' ? 'sapUiCalMonthsRow' : 'sapUiCalDatesRow sapUiCalNoNameLine')
const itemsId = computed(() => `${props.id}-${props.intervalType === 'Hour' ? 'times' : props.intervalType === 'Month' ? 'months' : 'days'}`)

function pad(value: number) {
  return String(value).padStart(2, '0')
}
function isToday(date: Date) {
  const now = new Date()
  if (props.intervalType === 'Hour')
    return date.toDateString() === now.toDateString() && date.getHours() === now.getHours()
  if (props.intervalType === 'Month')
    return date.getFullYear() === now.getFullYear() && date.getMonth() === now.getMonth()
  return date.toDateString() === now.toDateString()
}
const dayAriaFormat = computed(() => new Intl.DateTimeFormat(props.locale, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }))
/** DatesRowRenderer aria-label: "Sunday October 18, 2026" (weekday and date without the separating comma). */
function dayAriaLabel(date: Date) {
  return dayAriaFormat.value.format(date).replace(/^([^,]+),\s*/, '$1 ')
}
function dayClasses(date: Date) {
  if (props.firstDayOfWeek === undefined || props.intervalType === 'Hour' || props.intervalType === 'Month')
    return []
  const special = props.specialDay?.(date)
  return [
    `sapUiCalWDay${date.getDay()}`,
    { sapUiCalFirstWDay: date.getDay() === props.firstDayOfWeek, sapUiCalItemNonWorking: special?.type === 'NonWorking', sapUiCalItemWorking: special?.type === 'Working' },
  ]
}
/** DatesRowRenderer: a special date's tooltip, otherwise "Non-Working Day" for every non-working day (weekend included). */
function dayTooltip(date: Date) {
  if (props.firstDayOfWeek === undefined)
    return undefined
  const special = props.specialDay?.(date)
  return special?.tooltip ?? (isWeekEnd(date) ? 'Non-Working Day' : undefined)
}
function isWeekEnd(date: Date) {
  if (props.intervalType === 'Hour' || props.intervalType === 'Month')
    return false
  return props.isNonWorking ? props.isNonWorking(date) : date.getDay() === 0 || date.getDay() === 6
}
// TimesRowRenderer#renderTimes: the hour text with the AM/PM marker on the first item of each AM/PM block.
const cells = computed(() => {
  const hourFormat = new Intl.DateTimeFormat(props.locale, { hour: 'numeric' })
  const dayName = new Intl.DateTimeFormat(props.locale, { weekday: 'short' })
  const monthName = new Intl.DateTimeFormat(props.locale, { month: 'short' })
  let previousDayPeriod = ''
  return props.intervals.map((date) => {
    const key = `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}${props.intervalType === 'Hour' ? pad(date.getHours()) + pad(date.getMinutes()) : ''}`
    if (props.intervalType === 'Hour') {
      const parts = hourFormat.formatToParts(date)
      const dayPeriod = parts.find(part => part.type === 'dayPeriod')?.value ?? ''
      const text = parts.filter(part => part.type === 'hour').map(part => part.value).join('')
      const amPm = dayPeriod && dayPeriod !== previousDayPeriod ? dayPeriod : ''
      previousDayPeriod = dayPeriod
      return { key, date, text, amPm, dayName: '' }
    }
    if (props.intervalType === 'Month')
      return { key, date, text: monthName.format(date), amPm: '', dayName: '' }
    return { key, date, text: String(date.getDate()), amPm: '', dayName: dayName.format(date) }
  })
})
</script>

<template>
  <div :id="id" class="sapUiCalRow" :class="rowClass" role="grid">
    <div :id="itemsId" class="sapUiCalItems" role="row">
      <div
        v-for="(cell, index) in cells"
        :id="`${id}-${cell.key}`"
        :key="cell.key"
        class="sapUiCalItem"
        :class="[dayClasses(cell.date), { sapUiCalItemNow: isToday(cell.date), sapUiCalItemWeekEnd: isWeekEnd(cell.date) }]"
        :style="{ width }"
        :title="dayTooltip(cell.date)"
        :aria-label="dayAriaLabels ? dayAriaLabel(cell.date) : undefined"
        :role="cellRole || 'gridcell'"
        tabindex="-1"
        :data-sap-day="intervalType === 'Hour' ? undefined : cell.key.slice(0, 8)"
        :data-sap-time="intervalType === 'Hour' ? cell.key : undefined"
        @click="emit('select', index)"
      >
        <div v-if="specialDay?.(cell.date)" class="sapUiCalSpecialDate" />
        <span class="sapUiCalItemText">{{ cell.text }}<span v-if="cell.amPm" class="sapUiCalItemTextAmPm">{{ cell.amPm }}</span></span>
        <span v-if="cell.dayName" class="sapUiCalDayName">{{ cell.dayName }}</span>
      </div>
    </div>
  </div>
</template>
