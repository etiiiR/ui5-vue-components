<script setup lang="ts">
import type { Ui5NonWorkingPeriod } from '../ui5NonWorkingPeriod'
import { computed, nextTick, onBeforeUnmount, onMounted, onUpdated, ref, watch } from 'vue'
import { getUi5LocaleWeekInfo } from '../ui5Calendar'
import { useUi5CalendarRowMessages } from '../ui5CalendarRowMessages'
import { isUi5PhoneDevice } from '../ui5Device'
import { sapIconRegistry } from '../ui5IconRegistry'
import { nonWorkingPeriodsForCell, workingAndNonWorkingSegments } from '../ui5NonWorkingPeriod'
import { getUi5PlanningCalendarHeaderMessage } from '../ui5PlanningCalendarHeaderMessages'

/**
 * sap.ui.unified.CalendarRow (CalendarRowRenderer): -Apps with one sapUiCalendarRowAppsInt per interval, the -Now marker and
 * absolutely positioned appointments stacked into levels (CalendarRow#_positionAppointments).
 */
const props = defineProps<{
  id: string
  startDate: Date
  endDate: Date
  intervals: Date[]
  intervalType: 'Hour' | 'Day' | 'Week' | 'OneMonth' | 'Month'
  appointments: Ui5CalendarRowAppointment[]
  intervalHeaders?: Ui5CalendarRowAppointment[]
  /** CalendarRow#nonWorkingDays (0 = Sunday); undefined uses the locale weekend. */
  nonWorkingDays?: number[] | null
  /** CalendarRow#nonWorkingHours (0-23), used for the Hour interval type. */
  nonWorkingHours?: number[] | null
  showIntervalHeaders?: boolean
  /** CalendarRow#showSubIntervals (PlanningCalendarView#showSubIntervals). */
  showSubIntervals?: boolean
  /** CalendarRow#nonWorkingPeriods (PlanningCalendarRow#nonWorkingPeriods): non-working parts of hours, Hour interval type only. */
  nonWorkingPeriods?: Ui5NonWorkingPeriod[]
  /** CalendarRow#appointmentHeight (sap.ui.unified.CalendarAppointmentHeight), default Regular. */
  appointmentHeight?: 'HalfSize' | 'Regular' | 'Large' | 'Automatic'
  /** CalendarRow#appointmentsReducedHeight (deprecated): a Regular appointment without text takes one level. */
  appointmentsReducedHeight?: boolean
  keyboardNavigation?: boolean
  appointmentsVisualization?: 'Standard' | 'Filled'
  groupAppointmentsMode?: 'Collapsed' | 'Expanded'
  legendTypeLabels?: Record<string, string>
  intervalSpecialTypes?: Record<number, string>
  timezone?: string
  showEmptyIntervalHeaders?: boolean
  /** PlanningCalendarRow#enableAppointmentsDragAndDrop / enableAppointmentsResize / enableAppointmentsCreate. */
  enableDragAndDrop?: boolean
  enableResize?: boolean
  enableCreate?: boolean
  /** sapUiCalendarRowAppsOverlayDragging: the placeholders accept drops while an appointment is dragged. */
  overlayDragging?: boolean
  moveIndicator?: { index: number, width: number }
  /** PlanningCalendarRow#noAppointmentsText, shown by the single-day list (default "No Entries"). */
  noAppointmentsText?: string
  /** OneMonth on sizes S/M: the locale for the start / duration texts of the single-day list. */
  locale?: string
}>()
const emit = defineEmits<{
  appointmentSelect: [appointment: Ui5CalendarRowAppointment, event: MouseEvent | KeyboardEvent]
  intervalSelect: [index: number]
  subIntervalSelect: [index: number, subIndex: number, count: number]
  appointmentDragStart: [appointment: Ui5CalendarRowAppointment, kind: 'move' | 'resize', event: DragEvent]
  createDragStart: [event: DragEvent, index: number]
  placeholderDragEnter: [index: number, event: DragEvent]
  placeholderDragLeave: [index: number]
  placeholderDragOver: [index: number, event: DragEvent]
  placeholderDrop: [index: number, event: DragEvent]
  dragEnd: []
  leaveRow: [direction: 'left' | 'right' | 'up' | 'down']
}>()

/**
 * PlanningCalendarRowTimeline drag & drop: CalendarRow#_isOneMonthsRowOnSmallSizes has none; otherwise the
 * sapUiCalendarRowAppsOverlay holds one sapUiCalendarRowAppsPlaceholder per interval (Hour: per 15 minutes).
 */
const oneMonthsRowOnSmallSizes = computed(() => props.intervalType === 'OneMonth' && props.intervals.length === 1)
const dndEnabled = computed(() => (props.enableDragAndDrop || props.enableResize || props.enableCreate) && !oneMonthsRowOnSmallSizes.value)
const placeholderCount = computed(() => props.intervals.length * (props.intervalType === 'Hour' ? 4 : 1))
const placeholderWidth = computed(() => 100 / Math.max(placeholderCount.value, 1))
const moveIndicatorStyle = computed(() => {
  const indicator = props.moveIndicator
  if (!indicator)
    return undefined
  const offset = indicator.index * placeholderWidth.value
  return {
    left: `${offset}%`,
    width: props.intervalType === 'Hour' ? `max(${placeholderWidth.value}%, ${indicator.width}px)` : `${placeholderWidth.value}%`,
    maxWidth: `${100 - offset}%`,
    height: '100%',
  }
})
/** PlanningCalendarRowTimeline#onmousedown: a press on a resize handle resizes, on an interval creates, elsewhere drags. */
let mouseDownTarget: 'resize' | 'interval' | null = null
function onMouseDown(event: MouseEvent) {
  const classes = (event.target as HTMLElement | null)?.classList
  mouseDownTarget = classes?.contains('sapUiCalendarAppResizeHandle') ? 'resize' : classes?.contains('sapUiCalendarRowAppsInt') ? 'interval' : null
}
function onAppointmentDragStart(appointment: Ui5CalendarRowAppointment, event: DragEvent) {
  const resizing = mouseDownTarget === 'resize'
  if (appointment.groupIds || oneMonthsRowOnSmallSizes.value || (resizing ? !props.enableResize : !props.enableDragAndDrop || mouseDownTarget === 'interval')) {
    event.preventDefault()
    return
  }
  emit('appointmentDragStart', appointment, resizing ? 'resize' : 'move', event)
}
function onIntervalDragStart(event: DragEvent, index: number) {
  if (!props.enableCreate || oneMonthsRowOnSmallSizes.value || mouseDownTarget !== 'interval') {
    event.preventDefault()
    return
  }
  emit('createDragStart', event, index)
}
const TOP_BOT_APP_MARGIN = 4
const apps = ref<HTMLElement | null>(null)
const row = ref<HTMLElement | null>(null)
const focusedAppointmentId = ref<string>()
const dummyApp = ref<HTMLElement | null>(null)
const tops = ref<Record<string, number>>({})
const appsHeight = ref<number | undefined>(undefined)
const now = ref(new Date())
const messages = useUi5CalendarRowMessages()
let nowTimer: ReturnType<typeof setInterval> | undefined

const intervalWidth = computed(() => 100 / Math.max(props.intervals.length, 1))
const rangeMs = computed(() => Math.max(props.endDate.getTime() - props.startDate.getTime(), 1))

/**
 * CalendarRowRenderer#renderInterval sub-intervals: Hour 4, Day/Week/OneMonth 24 hours (non-working by nonWorkingHours),
 * Month the days of that month (non-working by the non-working days, offset by the month's first weekday).
 */
function subIntervals(date: Date) {
  if (!props.showSubIntervals)
    return []
  if (props.intervalType === 'Hour')
    return Array.from({ length: 4 }).fill(false)
  if (props.intervalType === 'Month') {
    const days = new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()
    const offset = new Date(date.getFullYear(), date.getMonth(), 1).getDay()
    const nonWorkingDays = Array.isArray(props.nonWorkingDays) ? props.nonWorkingDays : [0, 6]
    return Array.from({ length: days }, (_, index) => nonWorkingDays.includes((index + offset) % 7))
  }
  const offset = props.startDate.getHours()
  return Array.from({ length: 24 }, (_, index) => (props.nonWorkingHours ?? []).includes((index + offset) % 24))
}
/** CalendarRowRenderer#renderInterval: the working / non-working parts of an hour interval (none for other interval types). */
function hourSegments(date: Date) {
  if (props.intervalType !== 'Hour' || !props.nonWorkingPeriods?.length)
    return []
  const periods = nonWorkingPeriodsForCell(props.nonWorkingPeriods, date)
  return periods.length ? workingAndNonWorkingSegments(date, periods) : []
}
const appointmentSize = computed(() => props.appointmentHeight ?? 'Regular')
/** CalendarRow#_getAppointmentRowCount: HalfSize 1, Regular 2 (1 when reduced and without text), Large 3, Automatic 1 plus text and description. */
function appointmentRowCount(appointment: Ui5CalendarRowAppointment) {
  switch (props.appointmentHeight ?? 'Regular') {
    case 'HalfSize':
      return 1
    case 'Large':
      return 3
    case 'Automatic':
      return 1 + (appointment.text ? 1 : 0) + ((appointment as { description?: string }).description ? 1 : 0)
    default:
      return props.appointmentsReducedHeight && !appointment.text && !(appointment as { description?: string }).description ? 1 : 2
  }
}
// CalendarRow#_calculateVisibleAppointments: begin/end are the distances (in %) from the row start and end.
const phone = typeof navigator !== 'undefined' && isUi5PhoneDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints > 0)
const visibleAppointments = computed(() => {
  const visible = props.appointments.filter(appointment => appointment.endDate > props.startDate && appointment.startDate < props.endDate)
  const grouped = props.intervalType === 'Month' && (props.groupAppointmentsMode === 'Collapsed' || (props.keyboardNavigation && phone))
  const result: Ui5CalendarRowAppointment[] = []
  const groups = new Map<number, Ui5CalendarRowAppointment[]>()
  const firstDay = (getUi5LocaleWeekInfo(props.locale ?? 'en')?.firstDay ?? 7) % 7
  for (const appointment of visible) {
    if (!grouped || appointment.endDate.getTime() - appointment.startDate.getTime() >= 7 * 86400000) {
      result.push(appointment)
      continue
    }
    const start = new Date(Math.max(appointment.startDate.getTime(), props.startDate.getTime()))
    const end = new Date(Math.min(appointment.endDate.getTime() - 1, props.endDate.getTime() - 1))
    const buckets = new Set([start, end].map(date => new Date(date.getFullYear(), date.getMonth(), date.getDate() - (date.getDay() - firstDay + 7) % 7).getTime()))
    for (const bucket of buckets) {
      const entries = groups.get(bucket) ?? []
      entries.push(appointment)
      groups.set(bucket, entries)
    }
  }
  for (const [bucket, entries] of groups) {
    if (entries.length === 1) {
      if (!result.includes(entries[0]!))
        result.push(entries[0]!)
      continue
    }
    const startDate = new Date(bucket)
    const endDate = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + 7)
    const type = entries.every(item => item.type === entries[0]?.type) ? entries[0]?.type : 'None'
    result.push({
      id: `${props.id}-Group-${bucket}`,
      title: String(entries.length),
      startDate,
      endDate,
      type,
      selected: entries.every(item => item.selected),
      groupIds: entries.map(item => item.id),
    })
  }
  return result.map((appointment) => {
    const begin = Math.max(0, (appointment.startDate.getTime() - props.startDate.getTime()) / rangeMs.value * 100)
    const end = Math.max(0, (props.endDate.getTime() - appointment.endDate.getTime()) / rangeMs.value * 100)
    return { appointment, begin, end, rowCount: appointmentRowCount(appointment) }
  }).sort((left, right) => left.begin - right.begin)
})

// Levels: an appointment takes the lowest level not used by an overlapping, already placed appointment.
const levels = computed(() => {
  const result: Record<string, number> = {}
  const placed: Array<{ begin: number, endPos: number, level: number, rowCount: number }> = []
  for (const info of visibleAppointments.value) {
    const endPos = 100 - info.end
    const blocked = new Set<number>()
    for (const other of placed) {
      if (info.begin < other.endPos && endPos > other.begin) {
        for (let level = other.level; level < other.level + other.rowCount; level++)
          blocked.add(level)
      }
    }
    let level = 0
    while ([...Array(info.rowCount).keys()].some(offset => blocked.has(level + offset)))
      level++
    result[info.appointment.id] = level
    placed.push({ begin: info.begin, endPos, level, rowCount: info.rowCount })
  }
  return result
})

// CalendarRow#_getNonWorkingDays / _isNonWorkingInterval: Hour intervals use nonWorkingHours, day intervals nonWorkingDays.
function isNonWorking(date: Date) {
  if (props.intervalType === 'Hour')
    return (props.nonWorkingHours ?? []).includes(date.getHours())
  if (props.intervalType === 'Month')
    return false
  return (Array.isArray(props.nonWorkingDays) ? props.nonWorkingDays : [0, 6]).includes(date.getDay())
}

// CalendarRow#_calculateVisibleIntervalHeaders: a header covers the intervals that lie completely inside its range.
const visibleIntervalHeaders = computed(() => {
  const count = props.intervals.length
  return (props.intervalHeaders ?? []).flatMap((appointment) => {
    let first = -1
    let last = -1
    props.intervals.forEach((start, index) => {
      const end = (props.intervals[index + 1] ?? props.endDate).getTime() - 60_000
      if (appointment.startDate.getTime() <= start.getTime() && appointment.endDate.getTime() >= end) {
        if (first < 0)
          first = index
        last = index
      }
    })
    return first < 0 ? [] : [{ appointment, left: intervalWidth.value * first, right: intervalWidth.value * (count - last - 1) }]
  })
})
const showHeaders = computed(() => props.showIntervalHeaders !== false && (props.showEmptyIntervalHeaders !== false || visibleIntervalHeaders.value.length > 0))
function isLastOfType(index: number) {
  const next = props.intervals[index + 1]
  if (!next)
    return false
  if (props.intervalType === 'Hour')
    return next.getHours() === 0
  if (props.intervalType === 'Month')
    return next.getMonth() === 0
  return next.getDate() === 1
}
// CalendarRow#_updateNowMarker
const nowPosition = computed(() => {
  const offset = now.value.getTime() - props.startDate.getTime()
  return offset >= 0 && offset <= rangeMs.value ? offset / rangeMs.value * 100 : null
})

function timeText(appointment: Ui5CalendarRowAppointment) {
  const format = new Intl.DateTimeFormat(props.locale, { dateStyle: 'medium', timeStyle: 'short', timeZone: props.timezone })
  return `${format.format(appointment.startDate)} - ${format.format(appointment.endDate)}`
}

function appointmentDescription(appointment: Ui5CalendarRowAppointment) {
  const description = timeText(appointment)
  if (!props.keyboardNavigation)
    return description
  return [
    description,
    appointment.type && props.legendTypeLabels?.[appointment.type],
  ].filter(Boolean).join('. ')
}

function appointmentStaticDescriptions(appointment: Ui5CalendarRowAppointment) {
  if (!props.keyboardNavigation)
    return undefined
  return [
    `${props.id}-listItemText`,
    `${props.id}-appointmentText`,
    appointment.selected && `${props.id}-selectedText`,
    appointment.tentative && `${props.id}-tentativeText`,
  ].filter(Boolean).join(' ')
}

function getFocusedAppointmentId() {
  const appointmentIds = oneMonthsRowOnSmallSizes.value
    ? singleDayItems.value.filter(item => !item.isHeader).map(item => item.appointment.id)
    : visibleAppointments.value.map(item => item.appointment.id)
  return focusedAppointmentId.value && appointmentIds.includes(focusedAppointmentId.value) ? focusedAppointmentId.value : appointmentIds[0]
}

function focusAppointment(id: string) {
  const target = [...row.value?.querySelectorAll<HTMLElement>('[data-ui5-appointment]') ?? []].find(element => element.id === id)
  if (target) {
    focusedAppointmentId.value = id
    target.focus()
  }
}

function navigateAppointments(event: KeyboardEvent) {
  if (!props.keyboardNavigation)
    return
  const horizontal = ['ArrowLeft', 'ArrowRight'].includes(event.key)
  const vertical = ['ArrowUp', 'ArrowDown'].includes(event.key)
  if (vertical) {
    emit('leaveRow', event.key === 'ArrowUp' ? 'up' : 'down')
    return
  }
  if (!horizontal && event.key !== 'Home' && event.key !== 'End')
    return
  const positions = [...row.value?.querySelectorAll<HTMLElement>('[data-ui5-appointment]') ?? []]
  const index = positions.indexOf(event.currentTarget as HTMLElement)
  const rtl = horizontal && row.value && getComputedStyle(row.value).direction === 'rtl'
  const forward = event.key === 'ArrowRight' || event.key === 'ArrowDown'
  const delta = forward !== Boolean(rtl) ? 1 : -1
  const target = positions[event.key === 'Home' ? 0 : event.key === 'End' ? positions.length - 1 : index + delta]
  event.preventDefault()
  event.stopPropagation()
  if (target)
    focusAppointment(target.id)
  else if (horizontal)
    emit('leaveRow', event.key === 'ArrowLeft' ? 'left' : 'right')
}

defineExpose({ getFocusedAppointmentId, focusAppointment })

/**
 * CalendarRowRenderer#renderSingleDayInterval (OneMonth on sizes S/M): the appointments and interval headers of the
 * row's day as a list, sorted by CalendarAppointment._getComparer, each with CalendarAppointment#_getDateRangeIntersectionText.
 */
const ONE_DAY = 86_400_000
const dayStart = computed(() => new Date(props.startDate.getFullYear(), props.startDate.getMonth(), props.startDate.getDate()))
const dayAppointments = computed(() => props.appointments.filter(appointment => appointment.endDate.getTime() > dayStart.value.getTime() && appointment.startDate.getTime() < dayStart.value.getTime() + ONE_DAY))
const singleDayItems = computed(() => {
  const start = dayStart.value.getTime()
  const next = start + ONE_DAY
  const headers = (props.intervalHeaders ?? []).filter(header => !(header.startDate.getTime() >= next || header.endDate.getTime() <= start))
  const items = [...dayAppointments.value.map(appointment => ({ appointment, isHeader: false })), ...headers.map(appointment => ({ appointment, isHeader: true }))]
  const wholeDay = (appointment: Ui5CalendarRowAppointment) => appointment.startDate.getTime() <= start && appointment.endDate.getTime() >= next
  return items.sort((left, right) => {
    const leftWhole = wholeDay(left.appointment)
    const rightWhole = wholeDay(right.appointment)
    if (leftWhole !== rightWhole)
      return leftWhole ? -1 : 1
    return left.appointment.startDate.getTime() - right.appointment.startDate.getTime() || right.appointment.endDate.getTime() - left.appointment.endDate.getTime()
  }).map(item => ({ ...item, ...dateRangeIntersectionText(item.appointment), rowCount: appointmentRowCount(item.appointment) }))
})
function dateRangeIntersectionText(appointment: Ui5CalendarRowAppointment) {
  const start = dayStart.value.getTime()
  const next = start + ONE_DAY
  const appStart = appointment.startDate.getTime()
  const appEnd = appointment.endDate.getTime()
  const time = (date: Date) => new Intl.DateTimeFormat(props.locale, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(date)
  const unit = (value: number, kind: 'hour' | 'minute') => new Intl.NumberFormat(props.locale, { style: 'unit', unit: kind, unitDisplay: 'short' }).format(value)
  if (appStart > next || appEnd < start)
    return { startText: '', endText: undefined }
  if (appStart <= start && appEnd >= next)
    return { startText: getUi5PlanningCalendarHeaderMessage('PLANNINGCALENDAR_ALLDAY'), endText: undefined }
  if (appStart < start)
    return { startText: getUi5PlanningCalendarHeaderMessage('PLANNINGCALENDAR_UNTIL'), endText: time(appointment.endDate) }
  if (appEnd > next)
    return { startText: getUi5PlanningCalendarHeaderMessage('PLANNINGCALENDAR_FROM'), endText: time(appointment.startDate) }
  const duration = appEnd - appStart
  const endText = duration < 3_600_000
    ? unit(duration / 60_000, 'minute')
    : duration % 3_600_000 === 0
      ? unit(duration / 3_600_000, 'hour')
      : getUi5PlanningCalendarHeaderMessage('PLANNINGCALENDAR_APP_DURATION', unit(Math.floor(duration / 3_600_000), 'hour'), unit(duration / 60_000 % 60, 'minute'))
  return { startText: time(appointment.startDate), endText }
}
// CalendarRow#_positionAppointments: top = level * appointment height (+ interval header height); -Apps grows to fit the levels.
function positionAppointments() {
  if (oneMonthsRowOnSmallSizes.value)
    return
  const dummy = dummyApp.value
  const container = apps.value
  if (!dummy || !container)
    return
  dummy.style.display = ''
  const style = getComputedStyle(dummy)
  const height = dummy.offsetHeight + (Number.parseFloat(style.marginTop) || 0) + (Number.parseFloat(style.marginBottom) || 0)
  dummy.style.display = 'none'
  if (height <= 0)
    return
  const head = container.querySelector<HTMLElement>('.sapUiCalendarRowAppsIntHead')
  // jQuery outerHeight(true): the interval head height including its margins.
  const headStyle = head ? getComputedStyle(head) : null
  const staticHeight = head && headStyle ? head.offsetHeight + (Number.parseFloat(headStyle.marginTop) || 0) + (Number.parseFloat(headStyle.marginBottom) || 0) : 0
  const next: Record<string, number> = {}
  let maxLevel = 0
  for (const info of visibleAppointments.value) {
    const level = levels.value[info.appointment.id] ?? 0
    next[info.appointment.id] = height * level + staticHeight + (head ? 0 : TOP_BOT_APP_MARGIN)
    maxLevel = Math.max(maxLevel, level + info.rowCount - 1)
  }
  tops.value = next
  appsHeight.value = height * (maxLevel + 1) + staticHeight + (head ? 0 : TOP_BOT_APP_MARGIN)
}

watch(() => [props.appointments, props.startDate, props.endDate, showHeaders.value], () => void nextTick(positionAppointments))
onMounted(() => {
  positionAppointments()
  nowTimer = setInterval(() => now.value = new Date(), 60_000)
})
onUpdated(() => {
  if (dummyApp.value?.style.display !== 'none')
    positionAppointments()
})
onBeforeUnmount(() => {
  if (nowTimer)
    clearInterval(nowTimer)
})
</script>

<script lang="ts">
/** An appointment as the row renders it; also the scope of the appointmentContent slot. */
export interface Ui5CalendarRowAppointment {
  id: string
  title?: string
  text?: string
  startDate: Date
  endDate: Date
  type?: string
  tooltip?: string
  selected?: boolean
  /** CalendarAppointment#icon (sap-icon:// URI), #tentative, #color (CSS color, replaces the type colour) and #description. */
  icon?: string
  tentative?: boolean
  color?: string
  description?: string
  groupIds?: string[]
}
</script>

<template>
  <div :id="id" ref="row" class="sapUiCalendarRow">
    <template v-if="keyboardNavigation">
      <span :id="`${id}-listItemText`" class="sapUiInvisibleText">{{ messages.listItem }}</span>
      <span :id="`${id}-appointmentText`" class="sapUiInvisibleText">{{ messages.appointment }}</span>
      <span :id="`${id}-selectedText`" class="sapUiInvisibleText">{{ messages.selected }}</span>
      <span :id="`${id}-tentativeText`" class="sapUiInvisibleText">{{ messages.tentative }}</span>
    </template>
    <div v-if="oneMonthsRowOnSmallSizes" :id="`${id}-Apps`" class="sapUiCalendarRowApps" role="list" tabindex="-1">
      <!-- renderSingleDayInterval; the non-working check is made for interval 1, i.e. the next day, as SAPUI5 does -->
      <div
        :id="`${id}-AppsInt1`"
        class="sapUiCalendarRowAppsInt sapUiCalendarMonthRowAppsS sapUiCalendarRowAppsIntFirst sapUiCalendarRowAppsIntLast"
        :class="{ sapUiCalendarRowAppsNoWork: isNonWorking(new Date(dayStart.getFullYear(), dayStart.getMonth(), dayStart.getDate() + 1)), sapUiCalendarRowAppsIntNoHead: !showHeaders }"
        style="width: 100%"
      >
        <div v-if="showHeaders" class="sapUiCalendarRowAppsIntHead" />
        <div v-for="(item, index) in singleDayItems" :key="item.appointment.id" class="sapUiCalendarAppContainer">
          <div class="sapUiCalendarAppContainerLeft">
            <div class="sapUiCalendarAppStart">
              {{ item.startText }}
            </div>
            <div class="sapUiCalendarAppEnd">
              {{ item.endText }}
            </div>
          </div>
          <div class="sapUiCalendarAppContainerRight">
            <div
              v-if="item.isHeader"
              :id="item.appointment.id"
              class="sapUiCalendarRowAppsIntHead sapUiCalendarRowAppsIntHeadFirst"
              :class="[item.appointment.type && item.appointment.type !== 'None' ? `sapUiCalendarRowAppsIntHead${item.appointment.type}` : '', { sapUiCalendarRowAppsIntHeadSel: item.appointment.selected }]"
              :title="item.appointment.tooltip"
              role="listitem"
              :aria-labelledby="`${item.appointment.id}-Descr`"
              @click.stop="emit('appointmentSelect', item.appointment, $event)"
            >
              <div class="sapUiCalendarIntervalHeaderCont">
                <span v-if="item.appointment.title" :id="`${item.appointment.id}-Title`" class="sapUiCalendarRowAppsIntHeadTitle">{{ item.appointment.title }}</span>
                <span v-if="item.appointment.text" :id="`${item.appointment.id}-Text`" class="sapUiCalendarRowAppsIntHeadText">{{ item.appointment.text }}</span>
                <span :id="`${item.appointment.id}-Descr`" class="sapUiInvisibleText">{{ appointmentDescription(item.appointment) }}</span>
              </div>
            </div>
            <div
              v-else
              :id="item.appointment.id"
              class="sapUiCalendarApp"
              :class="[`sapUiCalendarAppHeight${item.rowCount}`, !item.appointment.color && item.appointment.type && item.appointment.type !== 'None' ? `sapUiCalendarApp${item.appointment.type}` : '', { sapUiCalendarAppSel: item.appointment.selected, sapUiCalendarAppTent: item.appointment.tentative, sapUiCalendarAppTitleOnly: item.rowCount === 1, sapUiCalendarAppWithIcon: item.appointment.icon }]"
              :style="item.appointment.color ? { borderLeftColor: item.appointment.color } : undefined"
              data-sap-level="-1"
              role="listitem"
              :tabindex="(keyboardNavigation ? getFocusedAppointmentId() === item.appointment.id : index === 0) ? 0 : -1"
              :aria-describedby="appointmentStaticDescriptions(item.appointment)"
              data-ui5-appointment
              :title="item.appointment.tooltip"
              :aria-labelledby="[item.appointment.title && `${item.appointment.id}-Title`, `${item.appointment.id}-Descr`, item.appointment.text && `${item.appointment.id}-Text`].filter(Boolean).join(' ')"
              @focus="focusedAppointmentId = item.appointment.id"
              @keydown="navigateAppointments"
              @click.stop="emit('appointmentSelect', item.appointment, $event)"
              @keydown.enter.space.prevent="emit('appointmentSelect', item.appointment, $event)"
            >
              <div class="sapUiCalendarAppCont">
                <span v-if="item.appointment.icon" :id="`${item.appointment.id}-Icon`" role="presentation" aria-hidden="true" class="sapUiIcon sapUiIconMirrorInRTL sapUiCalendarAppIcon" :data-sap-ui-icon-content="sapIconRegistry[item.appointment.icon.replace('sap-icon://', '')]?.content" style="font-family: SAP-icons;" />
                <div class="sapUiCalendarAppTitleWrapper">
                  <span v-if="item.appointment.title" :id="`${item.appointment.id}-Title`" class="sapUiCalendarAppTitle">{{ item.appointment.title }}</span>
                  <span v-if="item.appointment.text && appointmentSize !== 'HalfSize'" :id="`${item.appointment.id}-Text`" class="sapUiCalendarAppText">{{ item.appointment.text }}</span>
                  <span v-if="item.appointment.description && appointmentSize !== 'HalfSize' && (appointmentSize !== 'Regular' || !item.appointment.text)" :id="`${item.appointment.id}-Info`" class="sapUiCalendarAppDescription">{{ item.appointment.description }}</span>
                </div>
                <span :id="`${item.appointment.id}-Descr`" class="sapUiInvisibleText">{{ appointmentDescription(item.appointment) }}</span>
              </div>
            </div>
          </div>
        </div>
        <div v-if="!dayAppointments.length" class="sapUiCalendarNoApps">
          {{ noAppointmentsText || getUi5PlanningCalendarHeaderMessage('PLANNINGCALENDAR_ROW_NO_APPOINTMENTS') }}
        </div>
        <div :id="`${id}-Now`" class="sapUiCalendarRowNow" style="display: none" />
        <div :id="`${id}-DummyApp`" class="sapUiCalendarApp sapUiCalendarAppTitleOnly sapUiCalendarAppDummy" style="margin: 0px; height: 0px" />
        <template v-if="showSubIntervals">
          <div v-for="(nonWorking, subIndex) in subIntervals(dayStart)" :key="subIndex" class="sapUiCalendarRowAppsSubInt" :class="{ sapUiCalendarRowAppsNoWork: nonWorking }" :style="{ width: `${100 / subIntervals(dayStart).length}%` }" />
        </template>
      </div>
    </div>
    <div v-else :id="`${id}-Apps`" ref="apps" class="sapUiCalendarRowApps" role="list" tabindex="-1" :style="appsHeight === undefined ? undefined : { height: `${appsHeight}px` }" @mousedown="onMouseDown">
      <div v-if="dndEnabled" class="sapUiCalendarRowAppsOverlay" :class="{ sapUiCalendarRowAppsOverlayDragging: overlayDragging }">
        <div
          v-for="index in placeholderCount"
          :key="index"
          class="sapUiCalendarRowAppsPlaceholder"
          :style="{ width: `${placeholderWidth}%` }"
          @dragenter="emit('placeholderDragEnter', index - 1, $event)"
          @dragleave="emit('placeholderDragLeave', index - 1)"
          @dragover="emit('placeholderDragOver', index - 1, $event)"
          @drop="emit('placeholderDrop', index - 1, $event)"
        />
        <div v-if="moveIndicator" class="sapUiDnDIndicator" data-drop-position="On" aria-hidden="true" :style="moveIndicatorStyle" />
      </div>
      <div
        v-for="(date, index) in intervals"
        :id="`${id}-AppsInt${index}`"
        :key="date.getTime()"
        class="sapUiCalendarRowAppsInt"
        :class="[{ sapUiCalendarRowAppsNoWork: isNonWorking(date), sapUiCalendarRowAppsIntNoHead: !showHeaders, sapUiCalendarRowAppsIntFirst: index > 0 && isLastOfType(index - 1), sapUiCalendarRowAppsIntLast: isLastOfType(index) }, intervalSpecialTypes?.[index] && `sapUiCalendarRowAppsInt${intervalSpecialTypes[index]}`]"
        :style="{ position: 'relative', width: `${intervalWidth}%` }"
        :draggable="enableCreate ? 'true' : undefined"
        @click="emit('intervalSelect', index)"
        @dragstart="onIntervalDragStart($event, index)"
        @dragend="emit('dragEnd')"
      >
        <div v-if="hourSegments(date).length" class="sapUiCalendarRowAppsIntNoWork">
          <div v-for="(segment, segmentIndex) in hourSegments(date)" :key="segmentIndex" :class="{ sapUiCalendarRowAppsNoWork: segment.type === 'nonWorking' }" :style="{ width: `${segment.duration / 60 * 100}%`, height: 'inherit', display: 'inline-block' }" />
        </div>
        <div v-if="showHeaders" class="sapUiCalendarRowAppsIntHead" />
        <template v-for="(nonWorking, subIndex) in subIntervals(date)" :key="subIndex">
          <div class="sapUiCalendarRowAppsSubInt" :class="{ sapUiCalendarRowAppsNoWork: nonWorking }" :style="{ width: `${100 / subIntervals(date).length}%` }" @click="event => { if (keyboardNavigation) { event.stopPropagation(); emit('subIntervalSelect', index, subIndex, subIntervals(date).length) } }" />
        </template>
      </div>
      <template v-if="showHeaders">
        <div
          v-for="header in visibleIntervalHeaders"
          :id="header.appointment.id"
          :key="header.appointment.id"
          class="sapUiCalendarRowAppsIntHead sapUiCalendarRowAppsIntHeadFirst"
          :class="[header.appointment.type && header.appointment.type !== 'None' ? `sapUiCalendarRowAppsIntHead${header.appointment.type}` : '', { sapUiCalendarRowAppsIntHeadSel: header.appointment.selected }]"
          :style="{ left: `${header.left}%`, right: `${header.right}%` }"
          :title="header.appointment.tooltip"
          role="listitem"
          :aria-labelledby="`${header.appointment.id}-Descr`"
          @click.stop="emit('appointmentSelect', header.appointment, $event)"
        >
          <div class="sapUiCalendarIntervalHeaderCont">
            <span v-if="header.appointment.title" :id="`${header.appointment.id}-Title`" class="sapUiCalendarRowAppsIntHeadTitle">{{ header.appointment.title }}</span>
            <span v-if="header.appointment.text" :id="`${header.appointment.id}-Text`" class="sapUiCalendarRowAppsIntHeadText">{{ header.appointment.text }}</span>
            <span :id="`${header.appointment.id}-Descr`" class="sapUiInvisibleText">{{ timeText(header.appointment) }}</span>
          </div>
        </div>
      </template>
      <div v-show="nowPosition !== null" :id="`${id}-Now`" class="sapUiCalendarRowNow" :style="nowPosition === null ? undefined : { left: `${nowPosition}%` }" />
      <div
        v-for="info in visibleAppointments"
        :id="info.appointment.id"
        :key="info.appointment.id"
        class="sapUiCalendarApp"
        :class="[`sapUiCalendarAppHeight${info.rowCount}`, !info.appointment.color && info.appointment.type && info.appointment.type !== 'None' ? `sapUiCalendarApp${info.appointment.type}` : '', { sapUiCalendarAppSel: info.appointment.selected, sapUiCalendarAppTent: info.appointment.tentative, sapUiCalendarAppTitleOnly: info.rowCount === 1, sapUiCalendarAppWithIcon: info.appointment.icon }]"
        :style="{ left: `${info.begin}%`, right: `${info.end}%`, top: tops[info.appointment.id] === undefined ? undefined : `${tops[info.appointment.id]}px`, borderInlineStartColor: info.appointment.color || undefined, backgroundColor: appointmentsVisualization === 'Filled' ? info.appointment.color || undefined : undefined }"
        :data-sap-level="levels[info.appointment.id]"
        role="listitem"
        :tabindex="keyboardNavigation && getFocusedAppointmentId() === info.appointment.id ? 0 : -1"
        :aria-describedby="appointmentStaticDescriptions(info.appointment)"
        data-ui5-appointment
        :title="info.appointment.tooltip"
        :aria-labelledby="[info.appointment.title && `${info.appointment.id}-Title`, `${info.appointment.id}-Descr`, info.appointment.text && `${info.appointment.id}-Text`].filter(Boolean).join(' ')"
        :draggable="dndEnabled && !info.appointment.groupIds && (enableDragAndDrop || enableResize) ? 'true' : undefined"
        :data-sap-ui-draggable="dndEnabled && !info.appointment.groupIds && (enableDragAndDrop || enableResize) ? 'true' : undefined"
        @focus="focusedAppointmentId = info.appointment.id"
        @keydown="navigateAppointments"
        @click.stop="emit('appointmentSelect', info.appointment, $event)"
        @keydown.enter.space.prevent="emit('appointmentSelect', info.appointment, $event)"
        @dragstart="onAppointmentDragStart(info.appointment, $event)"
        @dragend="emit('dragEnd')"
      >
        <div class="sapUiCalendarAppCont">
          <span v-if="info.appointment.icon" :id="`${info.appointment.id}-Icon`" role="presentation" aria-hidden="true" class="sapUiIcon sapUiIconMirrorInRTL sapUiCalendarAppIcon" :data-sap-ui-icon-content="sapIconRegistry[info.appointment.icon.replace('sap-icon://', '')]?.content" style="font-family: SAP-icons;" />
          <div class="sapUiCalendarAppTitleWrapper">
            <span v-if="info.appointment.title" :id="`${info.appointment.id}-Title`" class="sapUiCalendarAppTitle">{{ info.appointment.title }}</span>
            <span v-if="info.appointment.text && appointmentSize !== 'HalfSize'" :id="`${info.appointment.id}-Text`" class="sapUiCalendarAppText">{{ info.appointment.text }}</span>
            <span v-if="info.appointment.description && appointmentSize !== 'HalfSize' && (appointmentSize !== 'Regular' || !info.appointment.text)" :id="`${info.appointment.id}-Info`" class="sapUiCalendarAppDescription">{{ info.appointment.description }}</span>
          </div>
          <span v-if="keyboardNavigation && info.appointment.startDate < startDate" class="sapUiCalendarAppArrowIconLeft" aria-hidden="true">‹</span>
          <span v-if="keyboardNavigation && info.appointment.endDate > endDate" class="sapUiCalendarAppArrowIconRight" aria-hidden="true">›</span>
          <slot name="appointmentContent" :appointment="info.appointment" />
          <span :id="`${info.appointment.id}-Descr`" class="sapUiInvisibleText">{{ appointmentDescription(info.appointment) }}</span>
        </div>
        <span v-if="enableResize && !info.appointment.groupIds && !oneMonthsRowOnSmallSizes" class="sapUiCalendarAppResizeHandle" />
      </div>
      <div :id="`${id}-DummyApp`" ref="dummyApp" class="sapUiCalendarApp sapUiCalendarAppTitleOnly sapUiCalendarAppDummy sapUiCalendarAppHeight1" />
    </div>
  </div>
</template>

<style scoped>
.sapUiCalendarRowAppsOverlay.sapUiCalendarRowAppsOverlayDragging {
  inset: 0;
  display: flex;
  direction: ltr;
}
</style>
