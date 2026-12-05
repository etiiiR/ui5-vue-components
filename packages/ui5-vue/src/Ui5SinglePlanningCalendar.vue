<script setup lang="ts">
import type { Ui5PlanningCalendarAppointment } from './ui5PlanningCalendar'
import type { Ui5SinglePlanningCalendarEvent, Ui5SinglePlanningCalendarProps, Ui5SinglePlanningCalendarPublicApi, Ui5SinglePlanningCalendarViewKey } from './ui5SinglePlanningCalendar'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { computed, getCurrentInstance, onBeforeUnmount, onMounted, ref, shallowRef, useId, watch } from 'vue'
import Ui5PlanningCalendarHeader from './internal/Ui5PlanningCalendarHeader.vue'
import Ui5PlanningCalendarIntervalRow from './internal/Ui5PlanningCalendarIntervalRow.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { sapIconRegistry } from './ui5IconRegistry'
import { nonWorkingPeriodsForCell, workingAndNonWorkingSegments } from './ui5NonWorkingPeriod'
import { toPlanningCalendarDate } from './ui5PlanningCalendar'
import { getUi5PlanningCalendarHeaderMessage } from './ui5PlanningCalendarHeaderMessages'
import { expandUi5CalendarAppointments } from './ui5RecurringCalendarAppointment'
import { isUi5SinglePlanningCalendarNonWorkingDay, isUi5SinglePlanningCalendarVisibleHour } from './ui5SinglePlanningCalendar'
import { ui5SinglePlanningCalendarMessages } from './ui5SinglePlanningCalendarMessages'
import { ui5SinglePlanningCalendarMetadata } from './ui5SinglePlanningCalendarMetadata'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5SinglePlanningCalendarProps>(), {
  id: undefined,
  title: '',
  startDate: () => new Date(),
  viewKey: 'Week',
  startHour: 0,
  endHour: 24,
  fullDay: true,
  appointments: () => [],
  ariaLabelledBy: () => [],
  enableAppointmentsDragAndDrop: false,
  enableAppointmentsResize: false,
  enableAppointmentsCreate: false,
})

const emit = defineEmits<{
  'update:startDate': [value: Date]
  'update:viewKey': [value: Ui5SinglePlanningCalendarViewKey]
  'update:startHour': [value: number]
  'update:endHour': [value: number]
  'update:fullDay': [value: boolean]
  'update:appointments': [value: Ui5PlanningCalendarAppointment[]]
  'startDateChange': [event: Ui5SinglePlanningCalendarEvent]
  'viewChange': [event: Ui5SinglePlanningCalendarEvent]
  'appointmentSelect': [event: Ui5SinglePlanningCalendarEvent]
  'intervalSelect': [event: Ui5SinglePlanningCalendarEvent]
  'cellPress': [event: Ui5SinglePlanningCalendarEvent]
  'moreLinkPress': [event: Ui5SinglePlanningCalendarEvent]
  'appointmentDrop': [event: Ui5SinglePlanningCalendarEvent]
  'appointmentResize': [event: Ui5SinglePlanningCalendarEvent]
  'appointmentCreate': [event: Ui5SinglePlanningCalendarEvent]
  'update:enableAppointmentsDragAndDrop': [value: boolean]
  'update:enableAppointmentsResize': [value: boolean]
  'update:enableAppointmentsCreate': [value: boolean]
}>()
// Dynamic dispatch for event names computed at runtime (typed emit cannot express a union name).
const emitDynamic = emit as unknown as (event: string, ...args: unknown[]) => void

interface CalendarDay { date: Date, label: string, ariaLabel: string, inMonth: boolean }

const generatedId = useId()
const root = ref<HTMLElement | null>(null)
const title = ref(props.title)
const startDate = ref(toPlanningCalendarDate(props.startDate))
const viewKey = ref(props.viewKey)
const startHour = ref(props.startHour)
const endHour = ref(props.endHour)
const fullDay = ref(props.fullDay)
const isNonWorkingDay = (date: Date) => isUi5SinglePlanningCalendarNonWorkingDay(date, props.specialDates)
/** DatesRow special date of a column header day (the first matching specialDates range). */
function specialDayOf(date: Date) {
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()
  const toDay = (value: Date | string) => {
    const parsed = new Date(value)
    return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate()).getTime()
  }
  const match = (props.specialDates ?? []).find(range => range.endDate ? toDay(range.startDate) <= day && day <= toDay(range.endDate) : toDay(range.startDate) === day)
  return match ? { type: match.type ?? 'None', tooltip: (match as { tooltip?: string }).tooltip } : null
}
const appointments = ref([...props.appointments])
const firstDayOfWeek = ref(-1)
const calendarWeekNumbering = ref('Default')
const headerTitle = ref<string | null>(null)
const selectedAppointments = shallowRef<Ui5PlanningCalendarAppointment[]>([])
/** firstDayOfWeek -1 uses the locale's first day of the week (CLDR via Intl.Locale weekInfo; en-US: Sunday), like SAPUI5. */
function localeWeekInfo(tag: string) {
  try {
    interface WeekData { firstDay: number, minimalDays?: number }
    const intlLocale = new Intl.Locale(tag) as unknown as { getWeekInfo?: () => WeekData, weekInfo?: WeekData }
    const info = intlLocale.getWeekInfo?.() ?? intlLocale.weekInfo
    if (!info)
      return { firstDay: 1, minimalDays: 4 }
    // Browsers dropped weekInfo.minimalDays; CLDR uses 4 (ISO) for Monday-start locales and 1 for Sunday/Saturday-start ones.
    const firstDay = info.firstDay % 7
    return { firstDay, minimalDays: info.minimalDays ?? (firstDay === 1 ? 4 : 1) }
  }
  catch {
    return { firstDay: 1, minimalDays: 4 }
  }
}
/** sap.ui.core.date.CalendarWeekNumbering: Default follows the locale; the explicit values fix the first day and the minimal days of week 1. */
const weekConfig = computed(() => {
  const numbering = ({ ISO_8601: { firstDay: 1, minimalDays: 4 }, MiddleEastern: { firstDay: 6, minimalDays: 1 }, WesternTraditional: { firstDay: 0, minimalDays: 1 } } as Record<string, { firstDay: number, minimalDays: number }>)[calendarWeekNumbering.value]
  return numbering ?? localeWeekInfo(locale.value)
})
const weekStart = computed(() => firstDayOfWeek.value >= 0 ? firstDayOfWeek.value : weekConfig.value.firstDay)
const controlId = computed(() => props.id || `ui5-single-planning-calendar-${generatedId}`)
const locale = computed(() => typeof navigator === 'undefined' ? 'en' : navigator.language || 'en')
const messages = useUi5Messages(ui5SinglePlanningCalendarMessages)
const viewItems = computed(() => [
  { key: 'Day', text: messages.value.day },
  { key: 'WorkWeek', text: messages.value.workWeek },
  { key: 'Week', text: messages.value.week },
  { key: 'Month', text: messages.value.month },
])
const viewLabelFormat = computed(() => new Intl.DateTimeFormat(locale.value, { weekday: 'short', day: 'numeric', month: 'short' }))
const firstHour = computed(() => fullDay.value ? 0 : Math.max(0, Math.min(23, startHour.value)))
const lastHour = computed(() => fullDay.value ? 23 : Math.max(firstHour.value, Math.min(23, endHour.value - 1)))
const days = computed<CalendarDay[]>(() => {
  const anchor = new Date(startDate.value)
  const monthView = viewKey.value === 'Month'
  let first: Date
  let count: number
  if (monthView) {
    first = new Date(anchor.getFullYear(), anchor.getMonth(), 1)
    const mondayOffset = (first.getDay() - weekStart.value + 7) % 7
    first.setDate(first.getDate() - mondayOffset)
    // SinglePlanningCalendarMonthGrid: iCellsInView = 42 (always six weeks).
    count = 42
  }
  else {
    first = new Date(anchor.getFullYear(), anchor.getMonth(), anchor.getDate())
    if (viewKey.value === 'Week')
      first.setDate(first.getDate() - ((first.getDay() - weekStart.value + 7) % 7))
    else if (viewKey.value === 'WorkWeek')
      first.setDate(first.getDate() - ((first.getDay() + 6) % 7))
    count = viewKey.value === 'Day' ? 1 : viewKey.value === 'WorkWeek' ? 5 : 7
  }
  return Array.from({ length: count! }, (_, index) => {
    const date = new Date(first)
    date.setDate(first.getDate() + index)
    return {
      date,
      label: viewLabelFormat.value.format(date),
      ariaLabel: new Intl.DateTimeFormat(locale.value, { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' }).format(date),
      inMonth: date.getMonth() === anchor.getMonth(),
    }
  })
})
const visibleAppointments = computed(() => {
  const first = days.value[0]?.date
  const last = days.value.at(-1)?.date
  return first && last
    ? expandUi5CalendarAppointments(appointments.value, first, nextDay(last), (item, index) => item.id ?? `${controlId.value}-series-${index}`)
    : []
})
const headerRange = computed(() => {
  const rangeDays = days.value
  if (!rangeDays.length)
    return ''
  // SinglePlanningCalendar#_formatPickerText: yMMMM in the Month view, otherwise yMMMMd for the start and " - " plus the end.
  if (viewKey.value === 'Month')
    return new Intl.DateTimeFormat(locale.value, { month: 'long', year: 'numeric' }).format(startDate.value ?? rangeDays[0]!.date)
  const format = new Intl.DateTimeFormat(locale.value, { month: 'long', day: 'numeric', year: 'numeric' })
  const first = rangeDays[0]!.date
  const last = rangeDays.at(-1)!.date
  return first.getTime() === last.getTime() ? format.format(first) : `${format.format(first)} - ${format.format(last)}`
})
// SinglePlanningCalendarGridRenderer#renderRowHeaders: the hour text with an AM/PM span when the locale uses it.
const rowHeaders = computed(() => Array.from({ length: lastHour.value - firstHour.value + 1 }, (_, index) => {
  const parts = new Intl.DateTimeFormat(locale.value, { hour: 'numeric' }).formatToParts(new Date(2020, 0, 1, firstHour.value + index))
  return { text: parts.filter(part => part.type === 'hour').map(part => part.value).join(''), amPm: parts.find(part => part.type === 'dayPeriod')?.value ?? '' }
}))
// SinglePlanningCalendarMonthGrid density sizes (rem) and maximum visible appointments per day (3 cozy, 4 compact).
const monthSizes = computed(() => {
  const compact = typeof document !== 'undefined' && Boolean(root.value?.closest('.sapUiSizeCompact') ?? document.body.classList.contains('sapUiSizeCompact'))
  return compact ? { appHeight: 1.5625, cellHeaderHeight: 1.5, maxApps: 4 } : { appHeight: 2.125, cellHeaderHeight: 1.75, maxApps: 3 }
})
/**
 * SinglePlanningCalendarMonthGridRenderer#getBorderThickness for sap_horizon. The 1.153 check uses indexOf("_hc") as a boolean,
 * which is truthy (-1) for the standard theme, so the high-contrast values apply: 0.4375rem on today, otherwise 0.1875rem.
 */
function monthBorderThickness(day: Date) {
  return day.toDateString() === new Date().toDateString() ? 0.4375 : 0.1875
}
const weekText = computed(() => new Intl.DisplayNames(locale.value, { type: 'dateTimeField' }).of('weekOfYear') ?? messages.value.week)
/** CalendarUtils.calculateWeekNumber: week 1 is the first week (starting on firstDay) with at least minimalDays days in the year. */
function weekNumber(date: Date) {
  const { minimalDays } = weekConfig.value
  const firstDay = weekStart.value
  const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate())
  const weekStartOf = (time: number) => time - (((new Date(time).getUTCDay() - firstDay) + 7) % 7) * 86_400_000
  const firstWeekStart = (year: number) => {
    const jan1 = Date.UTC(year, 0, 1)
    const start = weekStartOf(jan1)
    return (start + 7 * 86_400_000 - jan1) / 86_400_000 >= minimalDays ? start : start + 7 * 86_400_000
  }
  const thisWeek = weekStartOf(day)
  let year = new Date(day).getUTCFullYear() + 1
  while (firstWeekStart(year) > thisWeek)
    year--
  return Math.floor((thisWeek - firstWeekStart(year)) / (7 * 86_400_000)) + 1
}
// SinglePlanningCalendarMonthGrid#_calculateAppointmentsLevelsAndWidth: per week, each appointment spans its days in that week and
// takes the lowest free level; appointments beyond the visible levels are counted in the day's "More" link.
const monthWeeks = computed(() => {
  const weeks: Array<{ index: number, number: number, days: CalendarDay[], maxLevel: number, appointments: Array<{ item: Ui5PlanningCalendarAppointment, column: number, width: number, level: number }>, more: Array<{ column: number, count: number, date: Date }> }> = []
  for (let index = 0; index * 7 < days.value.length; index++) {
    const weekDays = days.value.slice(index * 7, index * 7 + 7)
    const weekStartDate = weekDays[0]!.date
    const weekEndDate = nextDay(weekDays.at(-1)!.date)
    const occupied: boolean[][] = Array.from({ length: 7 }, () => [])
    const placed: Array<{ item: Ui5PlanningCalendarAppointment, column: number, width: number, level: number }> = []
    const hidden = Array.from<number>({ length: 7 }).fill(0)
    const items = visibleAppointments.value
      // The month grid compares CalendarDates, so the end date's day is included.
      .filter(item => appointmentDate(item.startDate) < weekEndDate && startOfDay(appointmentDate(item.endDate)) >= weekStartDate)
      .sort((left, right) => appointmentDate(left.startDate).getTime() - appointmentDate(right.startDate).getTime())
    for (const item of items) {
      const start = appointmentDate(item.startDate)
      const end = appointmentDate(item.endDate)
      const column = Math.max(0, weekDays.findIndex(day => day.date.toDateString() === (start < weekStartDate ? weekStartDate : start).toDateString()))
      const lastDay = startOfDay(end) >= weekEndDate ? 6 : Math.max(column, weekDays.findIndex(day => day.date.toDateString() === end.toDateString()))
      const width = lastDay - column + 1
      let level = 0
      while (Array.from({ length: width }, (_, offset) => occupied[column + offset]![level]).some(Boolean))
        level++
      for (let offset = 0; offset < width; offset++)
        occupied[column + offset]![level] = true
      const visibleLevels = monthSizes.value.maxApps
      if (level < visibleLevels - 1 || (level === visibleLevels - 1 && occupied.slice(column, column + width).every(slots => slots.filter(Boolean).length <= visibleLevels))) {
        placed.push({ item, column, width, level })
      }
      else {
        for (let offset = 0; offset < width; offset++)
          hidden[column + offset] = (hidden[column + offset] ?? 0) + 1
      }
    }
    const more = hidden.flatMap((count, column) => count ? [{ column, count: count + placed.filter(entry => entry.level === monthSizes.value.maxApps - 1 && column >= entry.column && column < entry.column + entry.width).length, date: weekDays[column]!.date }] : [])
    const visible = placed.filter(entry => !(entry.level === monthSizes.value.maxApps - 1 && more.some(link => link.column >= entry.column && link.column < entry.column + entry.width)))
    weeks.push({ index, number: weekNumber(weekStartDate), days: weekDays, maxLevel: Math.min(Math.max(0, ...occupied.map(slots => slots.length)), monthSizes.value.maxApps), appointments: visible, more })
  }
  return weeks
})
function dayKey(date: Date) {
  return `${date.getFullYear()}${String(date.getMonth() + 1).padStart(2, '0')}${String(date.getDate()).padStart(2, '0')}`
}

watch(() => props.title, value => title.value = value)
watch(() => props.startDate, value => startDate.value = toPlanningCalendarDate(value, startDate.value))
watch(() => props.viewKey, value => viewKey.value = value)
watch(() => props.startHour, value => startHour.value = value)
watch(() => props.endHour, value => endHour.value = value)
watch(() => props.fullDay, value => fullDay.value = value)
watch(() => props.appointments, value => appointments.value = [...value])

let api!: Ui5SinglePlanningCalendarPublicApi

function makeEvent(type: string, parameters: Record<string, unknown> = {}): Ui5SinglePlanningCalendarEvent {
  const frozen = Object.freeze({ ...parameters })
  return { type, target: api, parameters: frozen, getId: () => type, getSource: () => api, getParameter: name => frozen[name], getParameters: () => frozen }
}

function fire(type: 'startDateChange' | 'viewChange' | 'appointmentSelect' | 'intervalSelect' | 'cellPress' | 'moreLinkPress' | 'appointmentDrop' | 'appointmentResize' | 'appointmentCreate', parameters: Record<string, unknown> = {}) {
  emitDynamic(type, makeEvent(type, parameters))
}

function setTitle(value: string) {
  title.value = value
  return api
}

function setStartDate(value: Date | string) {
  startDate.value = toPlanningCalendarDate(value)
  emit('update:startDate', new Date(startDate.value))
  fire('startDateChange', { date: new Date(startDate.value) })
  return api
}

function setViewKey(value: Ui5SinglePlanningCalendarViewKey) {
  if (!viewItems.value.some(item => item.key === value))
    throw new TypeError(`Unsupported sap.m.SinglePlanningCalendar view: ${String(value)}`)
  if (viewKey.value !== value) {
    viewKey.value = value
    emit('update:viewKey', value)
    fire('viewChange')
  }
  return api
}

function setAppointments(value: Ui5PlanningCalendarAppointment[]) {
  appointments.value = [...value]
  emit('update:appointments', appointments.value)
  return api
}

function insertAppointment(appointment: Ui5PlanningCalendarAppointment, index: number) {
  const next = appointments.value.filter(entry => entry !== appointment)
  next.splice(Number.isFinite(index) ? Math.max(0, Math.min(next.length, Math.trunc(index))) : next.length, 0, appointment)
  return setAppointments(next)
}
function removeAppointment(appointment: Ui5PlanningCalendarAppointment | number | string) {
  const index = typeof appointment === 'number'
    ? appointment
    : appointments.value.findIndex(entry => entry === appointment || (typeof appointment === 'string' && entry.id === appointment))
  if (!Number.isInteger(index) || index < 0 || index >= appointments.value.length)
    return null
  const removed = appointments.value[index] ?? null
  setAppointments(appointments.value.filter((_entry, position) => position !== index))
  selectedAppointments.value = selectedAppointments.value.filter(entry => entry !== removed)
  return removed
}
function removeAllAppointments() {
  const removed = [...appointments.value]
  setAppointments([])
  selectedAppointments.value = []
  return removed
}
/** SinglePlanningCalendar#setFirstDayOfWeek: -1 (locale default) to 6; invalid values are rejected. */
function setFirstDayOfWeek(value: number) {
  if (!Number.isInteger(value) || value < -1 || value > 6) {
    console.error(`${value} is not a valid value to the property firstDayOfWeek. Valid values are from -1 to 6.`)
    return undefined
  }
  firstDayOfWeek.value = value
  return api
}
function setCalendarWeekNumbering(value: string | null) {
  calendarWeekNumbering.value = value ?? 'Default'
  return api
}
/** SinglePlanningCalendar#setHeaderTitle sets the displayed header text without changing `title`. */
function setHeaderTitle(text: string) {
  headerTitle.value = text
  return api
}
function getViewByKey(key: string) {
  const views = (api as unknown as { getViews?: () => Array<{ getKey?: () => string }> }).getViews?.() ?? []
  return views.find(view => view.getKey?.() === key) ?? null
}
function setStartHour(value: number) {
  if (!Number.isInteger(value) || value < 0 || value > 23)
    throw new RangeError('startHour must be an integer from 0 through 23')
  startHour.value = value
  emit('update:startHour', value)
  return api
}

function setEndHour(value: number) {
  if (!Number.isInteger(value) || value < 1 || value > 24)
    throw new RangeError('endHour must be an integer from 1 through 24')
  endHour.value = value
  emit('update:endHour', value)
  return api
}

function setFullDay(value: boolean) {
  fullDay.value = value
  emit('update:fullDay', value)
  return api
}

function page(direction: -1 | 1) {
  const next = new Date(startDate.value)
  if (viewKey.value === 'Day')
    next.setDate(next.getDate() + direction)
  else if (viewKey.value === 'WorkWeek' || viewKey.value === 'Week')
    next.setDate(next.getDate() + 7 * direction)
  else
    next.setMonth(next.getMonth() + direction, 1)
  setStartDate(next)
}

function nextPage() {
  page(1)
  return api
}

function previousPage() {
  page(-1)
  return api
}

function appointmentDate(value: Date | string) {
  return toPlanningCalendarDate(value)
}

// SinglePlanningCalendarGrid row heights (rem): hour rows 4.3125 cozy / 3 compact, blocker rows 2.125 / 1.5625.
const gridSizes = computed(() => {
  const compact = typeof document !== 'undefined' && Boolean(root.value?.closest('.sapUiSizeCompact') ?? document.body.classList.contains('sapUiSizeCompact'))
  return compact ? { rowHeight: 3, blockerRowHeight: 1.5625 } : { rowHeight: 4.3125, blockerRowHeight: 2.125 }
})
// SinglePlanningCalendarGrid#_isAllDayAppointment: starts and ends at midnight.
function isAllDay(item: Ui5PlanningCalendarAppointment) {
  const start = appointmentDate(item.startDate)
  const end = appointmentDate(item.endDate)
  return start.getHours() === 0 && start.getMinutes() === 0 && end.getHours() === 0 && end.getMinutes() === 0 && end > start
}
// SinglePlanningCalendarGridRenderer#renderAppointment: top/bottom from the row height (_calculateTopPosition/_calculateBottomPosition);
// overlapping appointments share the column in equal chunks (100 / (maxLevel + 1)) by level.
function appointmentsForDay(day: CalendarDay) {
  const rowHeight = gridSizes.value.rowHeight
  const entries = visibleAppointments.value
    .filter(item => !isAllDay(item) && appointmentDate(item.startDate) < nextDay(day.date) && appointmentDate(item.endDate) > day.date)
    .map((item) => {
      const start = appointmentDate(item.startDate)
      const end = appointmentDate(item.endDate)
      const startsBefore = start < day.date || start.getHours() < firstHour.value
      const endsAfter = end >= nextDay(day.date) || end.getHours() > lastHour.value || (end.getHours() === lastHour.value + 1 && end.getMinutes() > 0)
      const top = startsBefore ? 0 : rowHeight * (start.getHours() - firstHour.value) + rowHeight / 60 * start.getMinutes()
      const bottom = endsAfter ? 0 : rowHeight * (lastHour.value + 1 - end.getHours()) - rowHeight / 60 * end.getMinutes()
      return { item, start, end, top, bottom, level: 0, maxLevel: 0 }
    })
    .sort((left, right) => left.start.getTime() - right.start.getTime() || right.end.getTime() - left.end.getTime())
  const groups: typeof entries[] = []
  for (const entry of entries) {
    const group = groups.at(-1)
    if (group && group.some(other => other.end > entry.start))
      group.push(entry)
    else
      groups.push([entry])
  }
  for (const group of groups) {
    const levelEnds: Date[] = []
    for (const entry of group) {
      let level = levelEnds.findIndex(levelEnd => levelEnd <= entry.start)
      if (level < 0)
        level = levelEnds.length
      levelEnds[level] = entry.end
      entry.level = level
    }
    for (const entry of group)
      entry.maxLevel = levelEnds.length - 1
  }
  return entries.map((entry) => {
    const chunk = 100 / (entry.maxLevel + 1)
    return { item: entry.item, level: entry.level, style: { top: `${entry.top}rem`, bottom: `${entry.bottom}rem`, left: `${chunk * entry.level}%`, width: `${chunk}%` } }
  })
}
// SinglePlanningCalendarGrid#_getBlockersToRender: all-day appointments in the blockers row, by column span and level.
// _isBlockerVisible / _calculateBlockersLevelsAndWidth compare CalendarDates, so the end date's day is included.

/**
 * SinglePlanningCalendarGrid drag & drop (_configureAppointmentsDragAndDrop / _configureBlockersDragAndDrop /
 * _configureAppointmentsResize / _configureAppointmentsCreate): 30-minute IntervalPlaceholders per column and one blocker
 * placeholder per day are the drop targets; the overlay holding them is shown (sapMSinglePCOverlayDragging) while dragging.
 */
const enableDragAndDrop = ref(Boolean(props.enableAppointmentsDragAndDrop))
const enableResize = ref(Boolean(props.enableAppointmentsResize))
const enableCreate = ref(Boolean(props.enableAppointmentsCreate))
watch(() => props.enableAppointmentsDragAndDrop, value => enableDragAndDrop.value = Boolean(value))
watch(() => props.enableAppointmentsResize, value => enableResize.value = Boolean(value))
watch(() => props.enableAppointmentsCreate, value => enableCreate.value = Boolean(value))
const PLACEHOLDER_MS = 30 * 60_000
type DragState = { kind: 'move' | 'resizeTop' | 'resizeBottom', appointment: Ui5PlanningCalendarAppointment } | { kind: 'create', start: Date, column: number }
const dragState = shallowRef<DragState | null>(null)
let resizeHandle: 'top' | 'bottom' | null = null
/** The 30-minute placeholder dates of a column, from the first visible hour. */
function placeholderDates(date: Date) {
  return Array.from({ length: rowHeaders.value.length * 2 }, (_, index) => new Date(date.getFullYear(), date.getMonth(), date.getDate(), firstHour.value, index * 30))
}
function isFullDayAppointment(item: Ui5PlanningCalendarAppointment) {
  return isAllDay(item)
}
function startDrag(event: DragEvent, state: DragState) {
  try {
    event.dataTransfer?.setData('text/plain', '')
  }
  catch {}
  dragState.value = state
}
function onAppointmentDragStart(event: DragEvent, item: Ui5PlanningCalendarAppointment) {
  // A press on a resize handle turns the drag into a resize (SinglePlanningCalendarGrid#_isResizingPerformed).
  if (resizeHandle && enableResize.value) {
    startDrag(event, { kind: resizeHandle === 'top' ? 'resizeTop' : 'resizeBottom', appointment: item })
    resizeHandle = null
    return
  }
  if (!enableDragAndDrop.value) {
    event.preventDefault()
    return
  }
  startDrag(event, { kind: 'move', appointment: item })
}
function onRowDragStart(event: DragEvent, date: Date, hour: number, column: number) {
  if (!enableCreate.value) {
    event.preventDefault()
    return
  }
  const target = event.currentTarget as HTMLElement | null
  const half = target && event.offsetY > target.offsetHeight / 2 ? 30 : 0
  startDrag(event, { kind: 'create', start: new Date(date.getFullYear(), date.getMonth(), date.getDate(), hour, half), column })
}
function onPlaceholderDragOver(event: DragEvent, column: number) {
  const state = dragState.value
  // _configureAppointmentsCreate: creating stays in the column it started in.
  if (state && (state.kind !== 'create' || state.column === column))
    event.preventDefault()
}
function endDrag() {
  dragState.value = null
  resizeHandle = null
}
/** Grid placeholder drop: move (appointmentDrop), resize (_calcResizeNewHoursAppPos -> appointmentResize) or create (appointmentCreate). */
function onPlaceholderDrop(event: DragEvent, date: Date) {
  const state = dragState.value
  endDrag()
  if (!state)
    return
  event.preventDefault()
  if (state.kind === 'create') {
    const startTime = Math.min(state.start.getTime(), date.getTime())
    const endTime = Math.max(state.start.getTime(), date.getTime()) + PLACEHOLDER_MS
    fire('appointmentCreate', { startDate: new Date(startTime), endDate: new Date(endTime) })
    return
  }
  const appStart = appointmentDate(state.appointment.startDate)
  const appEnd = appointmentDate(state.appointment.endDate)
  if (state.kind === 'move') {
    const fullDay = isFullDayAppointment(state.appointment)
    if (!fullDay && appStart.getTime() === date.getTime())
      return
    // A full-day appointment dropped into the grid lasts one hour; others keep their duration.
    const endDate = new Date(date.getTime() + (fullDay ? 3_600_000 : appEnd.getTime() - appStart.getTime()))
    fire('appointmentDrop', { appointment: state.appointment, startDate: new Date(date), endDate, copy: Boolean(event.metaKey || event.ctrlKey) })
    return
  }
  const bottom = state.kind === 'resizeBottom'
  const boundary = bottom ? appStart.getTime() : appEnd.getTime()
  const startDate = new Date(Math.min(boundary, date.getTime()))
  const endDate = new Date(Math.max(boundary, date.getTime() + PLACEHOLDER_MS))
  if (startDate.getTime() === appStart.getTime() && endDate.getTime() === appEnd.getTime())
    return
  fire('appointmentResize', { appointment: state.appointment, startDate, endDate })
}
/** Blocker placeholder drop (_configureBlockersDragAndDrop): the day start; full-day appointments keep their duration. */
function onBlockerPlaceholderDrop(event: DragEvent, date: Date) {
  const state = dragState.value
  endDrag()
  if (!state || state.kind !== 'move')
    return
  event.preventDefault()
  const fullDay = isFullDayAppointment(state.appointment)
  const appStart = appointmentDate(state.appointment.startDate)
  const startDate = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  if (fullDay && appStart.getTime() === startDate.getTime())
    return
  const endDate = new Date(startDate.getTime() + (fullDay ? appointmentDate(state.appointment.endDate).getTime() - appStart.getTime() : 0))
  fire('appointmentDrop', { appointment: state.appointment, startDate, endDate, copy: Boolean(event.metaKey || event.ctrlKey) })
}
/**
 * SinglePlanningCalendarMonthGrid#_configureAppointmentsDragAndDrop: one placeholder per day; the drop shifts the
 * appointment by whole days as CalendarDates, so start / end come back as local midnights.
 */
function onMonthAppointmentDragStart(event: DragEvent, item: Ui5PlanningCalendarAppointment) {
  if (!enableDragAndDrop.value) {
    event.preventDefault()
    return
  }
  startDrag(event, { kind: 'move', appointment: item })
}
function onMonthPlaceholderDrop(event: DragEvent, date: Date) {
  const state = dragState.value
  endDrag()
  if (!state || state.kind !== 'move')
    return
  event.preventDefault()
  const midnight = (value: Date) => new Date(value.getFullYear(), value.getMonth(), value.getDate())
  const appStart = midnight(appointmentDate(state.appointment.startDate))
  const appEnd = midnight(appointmentDate(state.appointment.endDate))
  const cell = midnight(date)
  if (appStart.getTime() === cell.getTime())
    return
  const offset = Math.round((Date.UTC(cell.getFullYear(), cell.getMonth(), cell.getDate()) - Date.UTC(appStart.getFullYear(), appStart.getMonth(), appStart.getDate())) / 86_400_000)
  const endDate = new Date(appEnd.getFullYear(), appEnd.getMonth(), appEnd.getDate() + offset)
  fire('appointmentDrop', { appointment: state.appointment, startDate: cell, endDate, copy: Boolean(event.metaKey || event.ctrlKey) })
}
/** renderResizeHandles: a handle only where the appointment starts / ends inside the visible hours. */
function resizeHandles(item: Ui5PlanningCalendarAppointment, date: Date) {
  const visibleStart = new Date(date.getFullYear(), date.getMonth(), date.getDate(), firstHour.value)
  const visibleEnd = new Date(date.getFullYear(), date.getMonth(), date.getDate(), lastHour.value, 59, 59)
  return { top: appointmentDate(item.startDate) >= visibleStart, bottom: appointmentDate(item.endDate) <= visibleEnd }
}
/** SinglePlanningCalendarGrid date formatter yyyyMMdd-HHmm (cell keys, data-sap-start-date / -end-date). */
function cellKey(date: Date, hour: number) {
  const cell = new Date(date.getFullYear(), date.getMonth(), date.getDate(), hour)
  return `${dayKey(cell)}-${String(cell.getHours()).padStart(2, '0')}00`
}
const cellInfoFormat = computed(() => new Intl.DateTimeFormat(locale.value, { dateStyle: 'full', timeStyle: 'medium' }))
/** _getCellStartEndInfo (CALENDAR_START_TIME / CALENDAR_END_TIME) plus SPC_CELL_DESCRIPTION when the hour has appointments (two text nodes, no separator). */
function cellDescription(date: Date, hour: number) {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate(), hour)
  const end = new Date(date.getFullYear(), date.getMonth(), date.getDate(), hour + 1)
  // SAPUI5's CLDR time pattern separates AM/PM with a narrow no-break space (U+202F); some Intl versions use a plain space.
  const format = (value: Date) => cellInfoFormat.value.formatToParts(value).map((part, index, parts) => part.type === 'literal' && parts[index + 1]?.type === 'dayPeriod' ? '\u202F' : part.value).join('')
  const info = `Start Time: ${format(start)}, End Time: ${format(end)}`
  // _doesContainAppointments: an appointment (all-day included) that starts or ends inside the cell.
  const containsAppointments = visibleAppointments.value.some((item) => {
    const appStart = appointmentDate(item.startDate).getTime()
    const appEnd = appointmentDate(item.endDate).getTime()
    return (appStart >= start.getTime() && appStart < end.getTime()) || (appEnd > start.getTime() && appEnd <= end.getTime())
  })
  return containsAppointments ? `${info}Contains appointments` : info
}
/** SinglePlanningCalendarGridRenderer#renderRows: working / non-working parts of an hour cell (none without non-working periods). */
function hourSegments(date: Date, hour: number) {
  if (!props.nonWorkingPeriods?.length)
    return []
  const cellStart = new Date(date.getFullYear(), date.getMonth(), date.getDate(), hour)
  const periods = nonWorkingPeriodsForCell(props.nonWorkingPeriods, cellStart)
  return periods.length ? workingAndNonWorkingSegments(cellStart, periods) : []
}
const arrowGlyphs = { left: sapIconRegistry['arrow-left']?.content, right: sapIconRegistry['arrow-right']?.content }
function startOfDay(date: Date) {
  return new Date(date.getFullYear(), date.getMonth(), date.getDate())
}
const blockers = computed(() => {
  if (viewKey.value === 'Month' || !days.value.length)
    return { items: [] as Array<{ item: Ui5PlanningCalendarAppointment, column: number, span: number, level: number, startsBefore: boolean, endsAfter: boolean }>, maxLevel: -1 }
  const first = days.value[0]!.date
  const columns = days.value.length
  const levelEnds: number[] = []
  const items = visibleAppointments.value.filter(isAllDay)
    .map(item => ({ item, startColumn: Math.round((appointmentDate(item.startDate).getTime() - first.getTime()) / 86_400_000), endColumn: Math.round((startOfDay(appointmentDate(item.endDate)).getTime() - first.getTime()) / 86_400_000) + 1 }))
    .filter(entry => entry.endColumn > 0 && entry.startColumn < columns)
    .sort((left, right) => left.startColumn - right.startColumn)
    .map((entry) => {
      const column = Math.max(0, entry.startColumn)
      const end = Math.min(columns, entry.endColumn)
      let level = levelEnds.findIndex(levelEnd => levelEnd <= column)
      if (level < 0)
        level = levelEnds.length
      levelEnds[level] = end
      return { item: entry.item, column, span: end - column, level, startsBefore: entry.startColumn < 0, endsAfter: entry.endColumn > columns }
    })
  return { items, maxLevel: levelEnds.length - 1 }
})
// SinglePlanningCalendarGridRenderer#renderNowMarker
const now = ref(new Date())
const nowMarker = computed(() => {
  const date = now.value
  if (!days.value.some(day => day.date.toDateString() === date.toDateString()) || date.getHours() < firstHour.value || date.getHours() > lastHour.value)
    return null
  const parts = new Intl.DateTimeFormat(locale.value, { hour: 'numeric', minute: '2-digit' }).formatToParts(date)
  return {
    top: gridSizes.value.rowHeight * (date.getHours() - firstHour.value) + gridSizes.value.rowHeight / 60 * date.getMinutes(),
    text: parts.filter(part => part.type !== 'dayPeriod').map(part => part.value).join('').trim(),
    amPm: parts.find(part => part.type === 'dayPeriod')?.value ?? '',
  }
})
let nowTimer: ReturnType<typeof setInterval> | undefined
onMounted(() => nowTimer = setInterval(() => now.value = new Date(), 60_000))
onBeforeUnmount(() => nowTimer && clearInterval(nowTimer))

function nextDay(date: Date) {
  const next = new Date(date)
  next.setDate(next.getDate() + 1)
  return next
}

function isAppointmentSelected(appointment: Ui5PlanningCalendarAppointment) {
  return selectedAppointments.value.some(item => appointment.occurrence
    ? item.occurrence?.id === appointment.occurrence.id
    : item === appointment)
}

function selectAppointment(appointment: Ui5PlanningCalendarAppointment) {
  selectedAppointments.value = isAppointmentSelected(appointment) ? [] : [appointment]
  fire('appointmentSelect', { appointment, appointments: [appointment], originalEvent: null })
}

function selectInterval(day: CalendarDay, hour: number) {
  const from = new Date(day.date)
  from.setHours(hour, 0, 0, 0)
  const to = new Date(from)
  to.setHours(to.getHours() + 1)
  const parameters = { startDate: from, endDate: to, originalEvent: null }
  fire('cellPress', parameters)
  fire('intervalSelect', parameters)
}

function onViewUpdate(value: string) {
  setViewKey(value as Ui5SinglePlanningCalendarViewKey)
}

function getViewKey() {
  return viewKey.value
}

api = {
  getId: () => controlId.value,
  getDomRef: () => root.value,
  getMetadata: () => ui5SinglePlanningCalendarMetadata,
  isA: name => (Array.isArray(name) ? name : [name]).some(type => ui5SinglePlanningCalendarMetadata.isA(type)),
  getTitle: () => title.value,
  setTitle,
  getStartDate: () => new Date(startDate.value),
  setStartDate,
  getViewKey,
  setViewKey,
  getStartHour: () => startHour.value,
  setStartHour,
  getEndHour: () => endHour.value,
  setEndHour,
  getFullDay: () => fullDay.value,
  setFullDay,
  getEnableAppointmentsDragAndDrop: () => enableDragAndDrop.value,
  setEnableAppointmentsDragAndDrop: (value: boolean) => {
    enableDragAndDrop.value = value
    emit('update:enableAppointmentsDragAndDrop', value)
    return api
  },
  getEnableAppointmentsResize: () => enableResize.value,
  setEnableAppointmentsResize: (value: boolean) => {
    enableResize.value = value
    emit('update:enableAppointmentsResize', value)
    return api
  },
  getEnableAppointmentsCreate: () => enableCreate.value,
  setEnableAppointmentsCreate: (value: boolean) => {
    enableCreate.value = value
    emit('update:enableAppointmentsCreate', value)
    return api
  },
  getAppointments: () => [...appointments.value],
  setAppointments,
  addAppointment: (appointment: Ui5PlanningCalendarAppointment) => insertAppointment(appointment, appointments.value.length),
  insertAppointment,
  removeAppointment,
  removeAllAppointments,
  destroyAppointments: () => {
    removeAllAppointments()
    return api
  },
  getSelectedAppointments: () => [...selectedAppointments.value],
  getFirstDayOfWeek: () => firstDayOfWeek.value,
  setFirstDayOfWeek,
  getCalendarWeekNumbering: () => calendarWeekNumbering.value,
  setCalendarWeekNumbering,
  setHeaderTitle,
  getViewByKey,
  nextPage,
  previousPage,
}

defineExpose(withUi5ControlBase(api, ui5SinglePlanningCalendarMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <section
    :id="controlId"
    ref="root"
    v-bind="$attrs"
    class="sapMSinglePC"
    role="region"
    :aria-roledescription="getUi5PlanningCalendarHeaderMessage('SPC_CONTROL_NAME')"
    :aria-labelledby="ariaLabelledBy.join(' ') || (headerTitle ?? title ? `${controlId}-Header-Title` : undefined)"
  >
    <!-- SinglePlanningCalendar#_getHeader: sap.m.PlanningCalendarHeader (-Header) with title, actions and the view switch -->
    <Ui5PlanningCalendarHeader
      :id="`${controlId}-Header`"
      :title="headerTitle ?? title ?? ''"
      :views="viewItems"
      :selected-view="viewKey"
      :picker-text="headerRange"
      :start-date="startDate"
      :locale="locale"
      @press-previous="page(-1)"
      @press-next="page(1)"
      @press-today="setStartDate(new Date())"
      @view-change="onViewUpdate"
      @date-select="setStartDate"
    >
      <template #actions>
        <slot name="actions" />
      </template>
    </Ui5PlanningCalendarHeader>
    <!-- SinglePlanningCalendarMonthGrid (-MonthGrid): day names, then one sapMSPCMonthWeek per week with week number, day cells and the appointments row -->
    <div v-if="viewKey === 'Month'" :id="`${controlId}-MonthGrid`" class="sapMSinglePCGrid sapMSPCMonthGrid" role="group">
      <div :id="`${controlId}-MonthGrid-Names`" class="sapMSPCMonthDayNames">
        <div
          v-for="(day, index) in days.slice(0, 7)"
          :id="`${controlId}-MonthGrid-WH${day.date.getDay()}`"
          :key="index"
          class="sapUiCalWH"
          :class="{ sapUiCalFirstWDay: index === 0, sapUiCalItemWeekEnd: isNonWorkingDay(day.date) }"
          :aria-label="new Intl.DateTimeFormat(locale, { weekday: 'long' }).format(day.date)"
        >
          {{ new Intl.DateTimeFormat(locale, { weekday: 'short' }).format(day.date) }}
        </div>
      </div>
      <div class="sapMSinglePCGridContent">
        <div v-for="week in monthWeeks" :key="week.number + week.days[0]!.date.toISOString()" class="sapMSPCMonthWeek" role="grid">
          <div :id="`${controlId}-MonthGrid-week-${week.number}`" class="sapMSPCMonthWeekNumber" role="row" :aria-label="`${weekText} ${week.number}`">
            <span role="gridcell">{{ week.number }}</span>
          </div>
          <div class="sapMSPCMonthDays" :class="`sapMSPCMonthDaysMax${week.maxLevel}`" role="row">
            <div
              v-for="day in week.days"
              :key="day.date.toISOString()"
              class="sapMSPCMonthDay"
              :class="{ sapMSPCMonthDayToday: day.date.toDateString() === new Date().toDateString(), nonWorkingTimeframe: isNonWorkingDay(day.date) }"
              role="gridcell"
              tabindex="-1"
              :aria-labelledby="`${dayKey(day.date)}-Descr ${controlId}-MonthGrid-week-${week.number}`"
              @click="selectInterval(day, 0)"
            >
              <div class="sapMSinglePCOverlay" :class="{ sapMSinglePCOverlayDragging: dragState?.kind === 'move' }">
                <div class="sapMSinglePCPlaceholder" @dragover="onPlaceholderDragOver($event, -1)" @drop="onMonthPlaceholderDrop($event, day.date)" />
              </div>
              <div v-if="day.date.toDateString() === new Date().toDateString()" class="sapMSPCMonthNowMarker">
                <div class="specialDateIndicator" />
                <div class="sapMSPCMonthDayNumber">
                  {{ day.date.getDate() }}
                </div>
              </div>
              <template v-else>
                <div class="specialDateIndicator" />
                <div class="sapMSPCMonthDayNumber">
                  {{ day.date.getDate() }}
                </div>
              </template>
              <span :id="`${dayKey(day.date)}-Descr`" class="sapUiInvisibleText">{{ day.ariaLabel }}</span>
            </div>
            <div role="gridcell">
              <div class="sapMSinglePCBlockers sapUiCalendarRowVisFilled" role="list" tabindex="-1">
                <div
                  v-for="placed in week.appointments"
                  :id="`${placed.item.id ?? placed.item.title}-${placed.column}_${week.index}`"
                  :key="`${placed.item.id ?? placed.item.title}-${placed.column}`"
                  class="sapMSinglePCAppointmentWrap sapUiCalendarRowApps"
                  :class="placed.item.type && placed.item.type !== 'None' ? `sapUiCalendarApp${placed.item.type}` : ''"
                  :style="{ left: `calc(${placed.column * 100 / 7}% + ${monthBorderThickness(week.days[placed.column]!.date)}rem)`, right: `calc(${(7 - placed.column - placed.width) * 100 / 7}% + ${monthBorderThickness(week.days[placed.column]!.date)}rem)`, top: `${placed.level * monthSizes.appHeight + monthSizes.cellHeaderHeight}rem` }"
                  :data-sap-level="placed.level"
                  :data-sap-width="placed.width"
                  :data-sap-ui-related="placed.item.id"
                  role="listitem"
                  tabindex="0"
                  :title="placed.item.tooltip || placed.item.title"
                  :draggable="enableDragAndDrop ? 'true' : 'false'"
                  :data-sap-ui-draggable="enableDragAndDrop ? 'true' : 'false'"
                  @dragstart.stop="onMonthAppointmentDragStart($event, placed.item)"
                  @dragend="endDrag"
                  @click.stop="selectAppointment(placed.item)"
                  @keydown.enter.space.prevent="selectAppointment(placed.item)"
                >
                  <div class="sapUiCalendarApp" :class="{ sapUiCalendarAppSel: isAppointmentSelected(placed.item) || placed.item.selected }">
                    <div class="sapUiCalendarAppCont">
                      <span v-if="placed.item.title" :id="`${placed.item.id}-${placed.column}_${week.index}-Title`" class="sapUiCalendarAppTitle">{{ placed.item.title }}</span>
                    </div>
                  </div>
                </div>
                <!-- SinglePlanningCalendarMonthGridRenderer#renderMoreLink -->
                <div
                  v-for="more in week.more"
                  :key="`more-${more.column}`"
                  class="sapMSPCMonthLnkMore"
                  :style="{ left: `calc(${more.column * 100 / 7}% + 0.0625rem)`, right: `calc(${(6 - more.column) * 100 / 7}% + 0.0625rem)`, top: `${(monthSizes.maxApps - 1) * monthSizes.appHeight + monthSizes.cellHeaderHeight}rem`, zIndex: 1 }"
                >
                  <a class="sapMLnk" href="#" role="button" @click.prevent.stop="fire('moreLinkPress', { date: more.date })">{{ getUi5PlanningCalendarHeaderMessage('SPC_MORE_LINK', more.count) }}</a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <!-- SinglePlanningCalendarGrid (-Grid): DatesRow column headers, row headers and one column per day -->
    <div v-else :id="`${controlId}-Grid`" class="sapMSinglePCGrid">
      <Ui5PlanningCalendarIntervalRow :id="`${controlId}-Grid-columnHeaders`" class="sapMSinglePCColumnHeader" :intervals="days.map(day => day.date)" interval-type="Day" :locale="locale" :is-non-working="isNonWorkingDay" :special-day="specialDayOf" :first-day-of-week="weekStart" cell-role="columnheader" day-aria-labels @select="index => days[index] && selectInterval(days[index], firstHour)" />
      <!-- SinglePlanningCalendarGridRenderer#renderBlockersContainer: all-day appointments -->
      <div class="sapMSinglePCBlockersRow" role="grid">
        <!-- renderBlockersRow: the blocker columns use the plain weekend; special dates are not applied there. -->
        <div class="sapMSinglePCBlockersColumns" role="row" :style="{ height: `${(blockers.maxLevel + 1) * gridSizes.blockerRowHeight + 0.1875}rem` }">
          <div class="sapMSinglePCOverlay" :class="{ sapMSinglePCOverlayDragging: dragState?.kind === 'move' }">
            <div v-for="day in days" :key="`blocker-placeholder-${day.date.getTime()}`" class="sapMSinglePCPlaceholder" @dragover="onPlaceholderDragOver($event, -1)" @drop="onBlockerPlaceholderDrop($event, day.date)" />
          </div>
          <div
            v-for="day in days"
            :key="day.date.toISOString()"
            class="sapMSinglePCBlockersColumn"
            :class="{ sapMSinglePCBlockersColumnToday: day.date.toDateString() === new Date().toDateString(), sapMSinglePCBlockersColumnWeekend: day.date.getDay() === 0 || day.date.getDay() === 6 }"
            role="gridcell"
            tabindex="-1"
            :aria-labelledby="`${controlId}-BlockersLabel fullDay-${dayKey(day.date)}-Descr`"
          >
            <span :id="`fullDay-${dayKey(day.date)}-Descr`" class="sapUiInvisibleText">{{ day.ariaLabel }}</span>
          </div>
          <div role="gridcell">
            <div class="sapMSinglePCBlockers sapUiCalendarRowVisFilled" role="list" tabindex="-1" :aria-labelledby="`${controlId}-BlockersLabel`">
              <div
                v-for="blocker in blockers.items"
                :id="blocker.item.id ?? `${blocker.item.title}-${blocker.column}_${blocker.level}`"
                :key="`${blocker.item.id ?? blocker.item.title}-blocker`"
                class="sapMSinglePCAppointmentWrap sapUiCalendarRowApps"
                :class="blocker.item.type && blocker.item.type !== 'None' ? `sapUiCalendarApp${blocker.item.type}` : ''"
                :style="{ top: `${gridSizes.blockerRowHeight * blocker.level + 0.0625}rem`, left: `${blocker.column * 100 / days.length}%`, right: `${(days.length - blocker.column - blocker.span) * 100 / days.length}%` }"
                :data-sap-level="blocker.level"
                :data-sap-ui-related="blocker.item.id"
                role="listitem"
                tabindex="0"
                :draggable="enableDragAndDrop ? 'true' : 'false'"
                :data-sap-ui-draggable="enableDragAndDrop ? 'true' : 'false'"
                :title="blocker.item.tooltip || blocker.item.title"
                @dragstart.stop="onAppointmentDragStart($event, blocker.item)"
                @dragend="endDrag"
                @click.stop="selectAppointment(blocker.item)"
                @keydown.enter.space.prevent="selectAppointment(blocker.item)"
              >
                <div class="sapUiCalendarApp" :class="{ sapUiCalendarAppSel: isAppointmentSelected(blocker.item) || blocker.item.selected }">
                  <!-- renderBlockerAppointment: arrows when the appointment runs past the view, the title directly in the content. -->
                  <div class="sapUiCalendarAppCont">
                    <span v-if="blocker.startsBefore" class="sapUiIcon sapUiCalendarAppArrowIconLeft sapUiCalendarAppArrowIcon" :data-sap-ui-icon-content="arrowGlyphs.left" role="img" aria-hidden="true" style="font-family: SAP-icons" />
                    <span v-if="blocker.item.title" :id="`${blocker.item.id}-Title`" class="sapUiCalendarAppTitle">{{ blocker.item.title }}</span>
                    <span v-if="blocker.endsAfter" class="sapUiIcon sapUiCalendarAppArrowIconRight sapUiCalendarAppArrowIcon" :data-sap-ui-icon-content="arrowGlyphs.right" role="img" aria-hidden="true" style="font-family: SAP-icons" />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div class="sapMSinglePCGridContent">
        <div class="sapMSinglePCRowHeaders">
          <span v-for="(hour, index) in rowHeaders" :key="index" class="sapMSinglePCRowHeader" :class="`sapMSinglePCRowHeader${firstHour + index}`">{{ hour.text }}<span v-if="hour.amPm" class="sapMSinglePCRowHeaderAMPM">{{ ` ${hour.amPm}` }}</span></span>
        </div>
        <div v-if="nowMarker" :id="`${controlId}-Grid-nowMarker`" class="sapMSinglePCNowMarker" :style="{ top: `${nowMarker.top}rem` }">
          <span :id="`${controlId}-Grid-nowMarkerText`" class="sapMSinglePCNowMarkerText">{{ nowMarker.text }}<span v-if="nowMarker.amPm" :id="`${controlId}-Grid-nowMarkerAMPM`" class="sapMSinglePCNowMarkerAMPM">{{ nowMarker.amPm }}</span></span>
        </div>
        <div class="sapMSinglePCColumns" role="grid" :aria-labelledby="`${controlId}-AppointmentsLabel`">
          <div
            v-for="(day, column) in days"
            :key="day.date.toISOString()"
            class="sapMSinglePCColumn"
            :class="{ sapMSinglePCColumnToday: day.date.toDateString() === new Date().toDateString(), sapMSinglePCColumnWeekend: isNonWorkingDay(day.date) }"
            role="row"
            :data-sap-day="`${dayKey(day.date)}-0000`"
          >
            <div class="sapMSinglePCOverlay" :class="{ sapMSinglePCOverlayDragging: dragState }">
              <div
                v-for="placeholder in placeholderDates(day.date)"
                :key="placeholder.getTime()"
                class="sapMSinglePCPlaceholder"
                :data-sap-start-date="cellKey(placeholder, placeholder.getHours()).replace(/00$/, String(placeholder.getMinutes()).padStart(2, '0'))"
                @dragover="onPlaceholderDragOver($event, column)"
                @drop="onPlaceholderDrop($event, placeholder)"
              />
            </div>
            <div
              v-for="(rowHeader, index) in rowHeaders"
              :key="`${rowHeader.text}${rowHeader.amPm}`"
              class="sapMSinglePCRow"
              :style="{ height: `${gridSizes.rowHeight}rem` }"
              role="gridcell"
              tabindex="-1"
              :class="{ sapMSinglePCNonWorkingRow: !isUi5SinglePlanningCalendarVisibleHour(firstHour + index, startHour, endHour) }"
              :data-sap-hour="firstHour + index"
              :data-sap-start-date="cellKey(day.date, firstHour + index)"
              :data-sap-end-date="cellKey(day.date, firstHour + index + 1)"
              :aria-labelledby="`${cellKey(day.date, firstHour + index)}-Descr`"
              :draggable="enableCreate ? 'true' : undefined"
              @click="selectInterval(day, firstHour + index)"
              @dragstart="onRowDragStart($event, day.date, firstHour + index, column)"
              @dragend="endDrag"
            >
              <!-- renderRows: the cell description (start/end and whether it contains appointments), then the non-working parts by height -->
              <span :id="`${cellKey(day.date, firstHour + index)}-Descr`" class="sapUiInvisibleText">{{ cellDescription(day.date, firstHour + index) }}</span>
              <template v-for="(segment, segmentIndex) in hourSegments(day.date, firstHour + index)" :key="segmentIndex">
                <div :class="{ sapMSinglePCNonWorkingPeriod: segment.type === 'nonWorking' }" :style="{ height: `${segment.duration / 60 * 100}%` }" />
              </template>
            </div>
            <div v-if="appointmentsForDay(day).length" class="sapMSinglePCAppointments sapUiCalendarRowVisFilled" role="gridcell">
              <div
                v-for="(appointment, index) in appointmentsForDay(day)"
                :id="`${appointment.item.id ?? `${dayKey(day.date)}-${appointment.item.title}`}-${column}_${index}`"
                :key="appointment.item.id ?? `${day.date.toISOString()}-${appointment.item.title}`"
                class="sapMSinglePCAppointmentWrap sapUiCalendarRowApps"
                :class="appointment.item.type && appointment.item.type !== 'None' ? `sapUiCalendarApp${appointment.item.type}` : ''"
                :style="appointment.style"
                tabindex="0"
                :title="appointment.item.tooltip || appointment.item.title"
                :data-sap-ui-related="appointment.item.id"
                :draggable="enableDragAndDrop || enableResize ? 'true' : 'false'"
                :data-sap-ui-draggable="enableDragAndDrop ? 'true' : 'false'"
                @click.stop="selectAppointment(appointment.item)"
                @keydown.enter.space.prevent="selectAppointment(appointment.item)"
                @dragstart.stop="onAppointmentDragStart($event, appointment.item)"
                @dragend="endDrag"
              >
                <!-- renderAppointment: min-height from the row height minus the paddings (0.125 + 0.125 + 0.0625rem), halved. -->
                <div class="sapUiCalendarApp" :class="{ sapUiCalendarAppSel: isAppointmentSelected(appointment.item) || appointment.item.selected }" :style="{ minHeight: `${(gridSizes.rowHeight - 0.3125) / 2}rem` }">
                  <div class="sapUiCalendarAppCont">
                    <div class="sapUiCalendarAppointmentWrapper">
                      <span v-if="appointment.item.title" :id="`${appointment.item.id}-${column}_${index}-Title`" class="sapUiCalendarAppTitle">{{ appointment.item.title }}</span>
                      <span v-if="appointment.item.text" :id="`${appointment.item.id}-${column}_${index}-Text`" class="sapUiCalendarAppText">{{ appointment.item.text }}</span>
                    </div>
                  </div>
                  <template v-if="enableResize">
                    <span v-if="resizeHandles(appointment.item, day.date).bottom" class="sapMSinglePCAppResizeHandleBottom" @mousedown="resizeHandle = 'bottom'" />
                    <span v-if="resizeHandles(appointment.item, day.date).top" class="sapMSinglePCAppResizeHandleTop" @mousedown="resizeHandle = 'top'" />
                  </template>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <span :id="`${controlId}-BlockersLabel`" class="sapUiInvisibleText">{{ getUi5PlanningCalendarHeaderMessage('SPC_BLOCKERS') }}</span>
      <span :id="`${controlId}-AppointmentsLabel`" class="sapUiInvisibleText">{{ getUi5PlanningCalendarHeaderMessage('SPC_APPOINTMENTS') }}</span>
    </div>
  </section>
</template>
