<script setup lang="ts">
import type { Ui5PlanningCalendarAppointment, Ui5PlanningCalendarEvent, Ui5PlanningCalendarProps, Ui5PlanningCalendarPublicApi, Ui5PlanningCalendarRow, Ui5PlanningCalendarSize, Ui5PlanningCalendarView, Ui5PlanningCalendarViewKey } from './ui5PlanningCalendar'
import { computed, defineComponent, getCurrentInstance, h, onBeforeUnmount, onMounted, ref, shallowRef, useId, watch } from 'vue'
import Ui5CalendarRow from './internal/Ui5CalendarRow.vue'
import Ui5PlanningCalendarHeader from './internal/Ui5PlanningCalendarHeader.vue'
import Ui5PlanningCalendarIntervalRow from './internal/Ui5PlanningCalendarIntervalRow.vue'
import Ui5PlanningCalendarMonthView from './internal/Ui5PlanningCalendarMonthView.vue'
import Ui5CheckBox from './Ui5CheckBox.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { getUi5SapMMessage } from './ui5ObjectStatusLocale'
import { buildPlanningCalendarIntervals, getPlanningCalendarSize, planningCalendarCreatePosition, planningCalendarDndScale, planningCalendarDropPosition, planningCalendarResizePosition, shiftPlanningCalendarDate, toPlanningCalendarDate } from './ui5PlanningCalendar'
import { getUi5PlanningCalendarHeaderMessage } from './ui5PlanningCalendarHeaderMessages'
import { ui5PlanningCalendarMetadata } from './ui5PlanningCalendarMetadata'
import { expandUi5CalendarAppointments } from './ui5RecurringCalendarAppointment'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5PlanningCalendarProps>(), {
  id: undefined,
  startDate: () => new Date(),
  viewKey: 'Hour',
  rows: () => [],
  singleSelection: true,
  stickyHeader: false,
  width: null,
  height: null,
  showRowHeaders: true,
  showIntervalHeaders: true,
  showEmptyIntervalHeaders: true,
  noDataText: null,
  minDate: null,
  maxDate: null,
  showDayNamesLine: false,
  showWeekNumbers: false,
  ariaLabelledBy: () => [],
})

const emit = defineEmits<{
  'update:startDate': [value: Date]
  'update:viewKey': [value: string]
  'update:rows': [value: Ui5PlanningCalendarRow[]]
  'startDateChange': [event: Ui5PlanningCalendarEvent]
  'viewChange': [event: Ui5PlanningCalendarEvent]
  'rowHeaderPress': [event: Ui5PlanningCalendarEvent]
  'rowHeaderClick': [event: Ui5PlanningCalendarEvent]
  'appointmentSelect': [event: Ui5PlanningCalendarEvent]
  'intervalSelect': [event: Ui5PlanningCalendarEvent]
  'rowSelectionChange': [event: Ui5PlanningCalendarEvent]
  'appointmentDrop': [event: Ui5PlanningCalendarEvent]
  'appointmentDragEnter': [event: Ui5PlanningCalendarEvent]
  'appointmentResize': [event: Ui5PlanningCalendarEvent]
  'appointmentCreate': [event: Ui5PlanningCalendarEvent]
}>()
// Dynamic dispatch for event names computed at runtime (typed emit cannot express a union name).
const emitDynamic = emit as unknown as (event: string, ...args: unknown[]) => void

const generatedId = useId()
const root = ref<HTMLElement | null>(null)
// PlanningCalendar#_adjustColumnHeadersTopOffset: with stickyHeader the sticky interval row sits below the (sticky) header.
const headerHeight = ref(0)
let headerObserver: ResizeObserver | undefined
onMounted(() => {
  const header = root.value?.querySelector<HTMLElement>('.sapMPCHead')
  if (!header)
    return
  headerHeight.value = header.offsetHeight
  if (typeof ResizeObserver !== 'undefined') {
    headerObserver = new ResizeObserver(() => headerHeight.value = header.offsetHeight)
    headerObserver.observe(header)
  }
})
onBeforeUnmount(() => headerObserver?.disconnect())
const startDate = ref(toPlanningCalendarDate(props.startDate))
const viewKey = ref(props.viewKey)
const rows = ref<Ui5PlanningCalendarRow[]>([...props.rows])
const selectedAppointmentIds = ref<string[]>([])
const controlId = computed(() => props.id || `ui5-planning-calendar-${generatedId}`)
const locale = computed(() => typeof navigator === 'undefined' ? 'en' : navigator.language || 'en')
/** PlanningCalendar#_handleResize / determineSize: sapMSize0/1/2 from the control width; it sets the intervals and the pop-in. */
const size = ref<Ui5PlanningCalendarSize>(2)
let sizeObserver: ResizeObserver | undefined
onMounted(() => {
  const update = () => {
    if (root.value?.offsetWidth)
      size.value = getPlanningCalendarSize(root.value.offsetWidth)
  }
  update()
  if (typeof ResizeObserver !== 'undefined' && root.value) {
    sizeObserver = new ResizeObserver(update)
    sizeObserver.observe(root.value)
  }
})
onBeforeUnmount(() => sizeObserver?.disconnect())
/** The selected custom view (PlanningCalendar#_getView) or null for a built-in view key. */
const activeView = computed<Ui5PlanningCalendarView | null>(() => props.views?.find(view => view.key === viewKey.value) ?? null)
/** CalendarIntervalType of the selected view. */
const intervalType = computed<Ui5PlanningCalendarViewKey>(() => activeView.value?.intervalType ?? (viewKey.value as Ui5PlanningCalendarViewKey))
/** PlanningCalendar#_getIntervals for a custom view: intervalsS / M / L (defaults 6 / 8 / 12). */
const intervalCountOverride = computed(() => activeView.value ? [activeView.value.intervalsS ?? 6, activeView.value.intervalsM ?? 8, activeView.value.intervalsL ?? 12][size.value] : undefined)
const intervals = computed(() => buildPlanningCalendarIntervals(startDate.value, intervalType.value, locale.value, size.value, intervalCountOverride.value))
/** PlanningCalendar#_formatPickerText: yMMMMd (Hour: a second date only across midnight; Day/Week: start - end), yMMMM (OneMonth), y (Month). */
const dateRangeText = computed(() => {
  const first = intervals.value[0]?.date ?? startDate.value
  const last = intervals.value.at(-1)?.date ?? startDate.value
  const dayFormat = new Intl.DateTimeFormat(locale.value, { month: 'long', day: 'numeric', year: 'numeric' })
  let begin: string
  let end: string | undefined
  if (intervalType.value === 'Hour') {
    begin = dayFormat.format(first)
    end = first.getDate() !== last.getDate() ? dayFormat.format(last) : undefined
  }
  else if (intervalType.value === 'OneMonth') {
    begin = new Intl.DateTimeFormat(locale.value, { month: 'long', year: 'numeric' }).format(first)
  }
  else if (intervalType.value === 'Month') {
    const yearFormat = new Intl.DateTimeFormat(locale.value, { year: 'numeric' })
    begin = yearFormat.format(first)
    end = first.getFullYear() !== last.getFullYear() ? yearFormat.format(last) : undefined
  }
  else {
    begin = dayFormat.format(first)
    end = dayFormat.format(last)
  }
  return end ? `${begin} - ${end}` : begin
})
// End of the visible range: one interval unit after the last interval start.
const rangeEndDate = computed(() => {
  const last = intervals.value.at(-1)?.date ?? startDate.value
  const end = new Date(last.getTime())
  if (intervalType.value === 'Hour')
    end.setHours(end.getHours() + 1)
  else if (intervalType.value === 'Month')
    end.setMonth(end.getMonth() + 1)
  else
    end.setDate(end.getDate() + 1)
  return end
})
const visibleAppointmentRange = computed(() => {
  const day = rowsDay.value
  return oneMonthSmall.value
    ? [day, new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1)] as const
    : [intervals.value[0]?.date ?? startDate.value, rangeEndDate.value] as const
})
const visibleAppointments = computed(() => new Map(rows.value.map((row) => {
  const [from, to] = visibleAppointmentRange.value
  return [row, expandUi5CalendarAppointments(row.appointments ?? [], from, to, (item, index) => item.id ?? `${appointmentId(row, item)}-${index}`)] as const
})))
const calendarRowIntervalType = computed(() => intervalType.value)
const noRowsText = computed(() => props.noDataText ?? getUi5SapMMessage(locale.value, 'LIST_NO_DATA'))
// PlanningCalendar standard views (PLANNINGCALENDAR_* view descriptions), replaced by the custom views when given.
const builtInViewItems = [
  { key: 'Hour', text: getUi5PlanningCalendarHeaderMessage('PLANNINGCALENDAR_HOURS') },
  { key: 'Day', text: getUi5PlanningCalendarHeaderMessage('PLANNINGCALENDAR_DAYS') },
  { key: 'Week', text: getUi5PlanningCalendarHeaderMessage('PLANNINGCALENDAR_WEEK') },
  { key: 'OneMonth', text: getUi5PlanningCalendarHeaderMessage('PLANNINGCALENDAR_ONE_MONTH') },
  { key: 'Month', text: getUi5PlanningCalendarHeaderMessage('PLANNINGCALENDAR_MONTHS') },
]
const viewItems = computed(() => props.views?.length ? props.views.map(view => ({ key: view.key, text: view.description })) : builtInViewItems)
let api!: Ui5PlanningCalendarPublicApi

watch(() => props.startDate, value => startDate.value = toPlanningCalendarDate(value, startDate.value))
watch(() => props.viewKey, value => viewKey.value = value)
watch(() => props.rows, value => rows.value = [...value])

function makeEvent(type: string, parameters: Record<string, unknown> = {}): Ui5PlanningCalendarEvent {
  const frozen = Object.freeze({ ...parameters })
  return {
    type,
    target: api,
    parameters: frozen,
    getId: () => type,
    getSource: () => api,
    getParameter: name => frozen[name],
    getParameters: () => frozen,
  }
}

function fire(type: 'startDateChange' | 'viewChange' | 'rowHeaderPress' | 'rowHeaderClick' | 'appointmentSelect' | 'intervalSelect' | 'rowSelectionChange' | 'appointmentDrop' | 'appointmentResize' | 'appointmentCreate', parameters: Record<string, unknown> = {}) {
  emitDynamic(type, makeEvent(type, parameters))
  return api
}

function setStartDate(value: Date | string) {
  const next = toPlanningCalendarDate(value, startDate.value)
  const minDate = props.minDate == null ? null : toPlanningCalendarDate(props.minDate)
  const maxDate = props.maxDate == null ? null : toPlanningCalendarDate(props.maxDate)
  if (minDate && next < minDate)
    next.setTime(minDate.getTime())
  if (maxDate && next > maxDate)
    next.setTime(maxDate.getTime())
  startDate.value = next
  emit('update:startDate', next)
  fire('startDateChange')
  return api
}

function setViewKey(value: string) {
  if (!viewItems.value.some(item => item.key === value))
    throw new TypeError(`Unsupported sap.m.PlanningCalendar viewKey: ${String(value)}`)
  if (viewKey.value === value)
    return api
  viewKey.value = value
  emit('update:viewKey', value)
  fire('viewChange')
  return api
}

function onViewKeyUpdate(value: string) {
  return setViewKey(value as Ui5PlanningCalendarViewKey)
}

function setRows(value: Ui5PlanningCalendarRow[]) {
  rows.value = [...value]
  emit('update:rows', rows.value)
  return api
}

function insertRow(row: Ui5PlanningCalendarRow, index: number) {
  const next = rows.value.filter(entry => entry !== row)
  next.splice(Number.isFinite(index) ? Math.max(0, Math.min(next.length, Math.trunc(index))) : next.length, 0, row)
  return setRows(next)
}
function removeRow(row: Ui5PlanningCalendarRow | number | string) {
  const index = typeof row === 'number'
    ? row
    : rows.value.findIndex(entry => entry === row || (typeof row === 'string' && (entry.id === row || entry.key === row)))
  if (!Number.isInteger(index) || index < 0 || index >= rows.value.length)
    return null
  const removed = rows.value[index] ?? null
  setRows(rows.value.filter((_entry, position) => position !== index))
  return removed
}
function removeAllRows() {
  const removed = [...rows.value]
  setRows([])
  return removed
}
/** PlanningCalendar#selectAllRows: selecting all is ignored with singleSelection; deselecting always works. */
function selectAllRows(select: boolean) {
  if (select && props.singleSelection)
    return api
  setRows(rows.value.map(row => ({ ...row, selected: Boolean(select) })))
  return api
}
function getSelectedAppointments() {
  return rows.value.flatMap(row => (visibleAppointments.value.get(row) ?? []).filter(appointment => selectedAppointmentIds.value.includes(appointmentId(row, appointment))))
}
function page(direction: -1 | 1) {
  setStartDate(shiftPlanningCalendarDate(startDate.value, intervalType.value, direction, size.value, intervalCountOverride.value))
  return api
}

function selectRow(row: Ui5PlanningCalendarRow) {
  const selected = !row.selected
  const next = rows.value.map(current => ({ ...current, selected: props.singleSelection ? current === row && selected : current === row ? selected : Boolean(current.selected) }))
  setRows(next)
  fire('rowSelectionChange', { rows: next.filter(item => Boolean(item.selected)) })
  fire('rowHeaderPress', { headerId: `${row.id ?? row.key ?? row.title ?? 'row'}-Head`, row })
  fire('rowHeaderClick', { headerId: `${row.id ?? row.key ?? row.title ?? 'row'}-Head`, row })
}

const allRowsSelected = computed(() => rows.value.length > 0 && rows.value.every(row => row.selected))
// handleSelectAll: selecting fires rowSelectionChange with the rows that changed.
function onSelectAll(selected: boolean) {
  const changed = selected ? rows.value.filter(row => !row.selected) : rows.value.filter(row => row.selected)
  selectAllRows(selected)
  fire('rowSelectionChange', { rows: changed })
}
function toggleRowSelection(row: Ui5PlanningCalendarRow, selected: boolean) {
  setRows(rows.value.map(current => current === row ? { ...current, selected } : current))
  fire('rowSelectionChange', { rows: [rows.value.find(current => (current.id ?? current.key) === (row.id ?? row.key)) ?? row] })
}

function fireRowHeaderPress(row: Ui5PlanningCalendarRow) {
  fire('rowHeaderPress', { headerId: `${row.id ?? row.key ?? row.title ?? 'row'}-Head`, row })
  return api
}

function fireAppointmentSelect(row: Ui5PlanningCalendarRow, appointment: Ui5PlanningCalendarAppointment) {
  const id = appointment.id ?? `${row.id ?? row.key ?? 'row'}-${appointment.title ?? 'appointment'}`
  selectedAppointmentIds.value = selectedAppointmentIds.value.includes(id) ? [] : [id]
  fire('appointmentSelect', { appointment, appointments: [appointment], multiSelect: false, domRefId: id, row })
  return api
}

api = {
  getId: () => controlId.value,
  getDomRef: () => root.value,
  getMetadata: () => ui5PlanningCalendarMetadata,
  isA: name => (Array.isArray(name) ? name : [name]).some(type => ui5PlanningCalendarMetadata.isA(type)),
  getStartDate: () => new Date(startDate.value.getTime()),
  setStartDate,
  getViewKey: () => viewKey.value,
  setViewKey,
  getRows: () => [...rows.value],
  setRows,
  addRow: (row: Ui5PlanningCalendarRow) => insertRow(row, rows.value.length),
  insertRow,
  removeRow,
  removeAllRows,
  destroyRows: () => {
    removeAllRows()
    return api
  },
  getSelectedRows: () => rows.value.filter(row => Boolean(row.selected)),
  selectAllRows,
  getSelectedAppointments,
  nextPage: () => page(1),
  previousPage: () => page(-1),
  fireRowHeaderPress,
  fireAppointmentSelect,
}

function appointmentId(row: Ui5PlanningCalendarRow, appointment: Ui5PlanningCalendarAppointment) {
  return appointment.id ?? `${row.id ?? row.key ?? 'row'}-${appointment.title ?? 'appointment'}`
}

/**
 * OneMonth view on sizes S and M (PlanningCalendar#_iSize < 2): the OneMonthDatesRow is a month grid (mode 0/1) that picks
 * the day all rows show (_setRowsStartDate); the CalendarRows list that day's appointments (intervals = 1).
 */
const oneMonthSmall = computed(() => intervalType.value === 'OneMonth' && size.value < 2)
const pickedDay = ref<Date | null>(null)
const rowsDay = computed(() => {
  const picked = pickedDay.value
  const month = intervals.value[0]?.date ?? startDate.value
  return picked && picked.getFullYear() === month.getFullYear() && picked.getMonth() === month.getMonth() ? picked : new Date(month.getFullYear(), month.getMonth(), 1)
})
function selectMonthDay(date: Date) {
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  // _handleCalendarSelect: a day of another month moves the start date there and fires startDateChange.
  if (day.getFullYear() !== startDate.value.getFullYear() || day.getMonth() !== startDate.value.getMonth()) {
    setStartDate(day)
    fire('startDateChange')
  }
  pickedDay.value = day
  fire('intervalSelect', { startDate: day, endDate: new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1, 0, 0, 0, -1), subInterval: false, row: undefined })
}

function selectInterval(intervalIndex: number, row: Ui5PlanningCalendarRow) {
  const interval = intervals.value[intervalIndex]
  if (!interval)
    return
  const endDate = new Date(interval.date.getTime())
  if (intervalType.value === 'Hour')
    endDate.setHours(endDate.getHours() + 1)
  else
    endDate.setDate(endDate.getDate() + 1)
  fire('intervalSelect', { startDate: interval.date, endDate, subInterval: false, row })
}

const exposedApi = withUi5ControlBase(api, ui5PlanningCalendarMetadata, { instance: getCurrentInstance() }) as typeof api & { getAppointmentHeight?: () => 'HalfSize' | 'Regular' | 'Large' | 'Automatic', getAppointmentsReducedHeight?: () => boolean }
defineExpose(exposedApi)

/**
 * One drag session across all rows. Moving between enabled rows requires an appointmentDragEnter listener.
 * Resizing and creating stay in their own row.
 */
type PlanningCalendarDragSession
  = { kind: 'move' | 'resize', row: Ui5PlanningCalendarRow, appointment: Ui5PlanningCalendarAppointment, width: number }
    | { kind: 'create', row: Ui5PlanningCalendarRow, startIndex: number | null }
const dragSession = shallowRef<PlanningCalendarDragSession | null>(null)
const dropTarget = shallowRef<{ row: Ui5PlanningCalendarRow, index: number, allowed: boolean } | null>(null)
const instance = getCurrentInstance()
function hasAppointmentDragEnterListener() {
  return Boolean(instance?.vnode.props?.onAppointmentDragEnter)
}
function dndScale() {
  return planningCalendarDndScale(calendarRowIntervalType.value)
}
function rowStartDate() {
  return intervals.value[0]?.date ?? startDate.value
}
function overlayDragging(row: Ui5PlanningCalendarRow) {
  const session = dragSession.value
  if (!session)
    return false
  if (session.kind === 'move')
    return Boolean(row.enableAppointmentsDragAndDrop && (session.row === row || hasAppointmentDragEnterListener()))
  return session.row === row
}
function beginDrag(event: DragEvent, session: PlanningCalendarDragSession) {
  if (event.dataTransfer) {
    event.dataTransfer.setData('text/plain', '')
    event.dataTransfer.effectAllowed = session.kind === 'move' ? 'copyMove' : 'move'
  }
  dropTarget.value = null
  dragSession.value = session
}
function endDrag() {
  dragSession.value = null
  dropTarget.value = null
}
function placeholderDragEnter(row: Ui5PlanningCalendarRow, index: number) {
  const session = dragSession.value
  if (!session)
    return
  let allowed = overlayDragging(row)
  if (allowed && session.kind === 'create')
    session.startIndex ??= index
  if (allowed && session.kind === 'move' && hasAppointmentDragEnterListener()) {
    const position = planningCalendarDropPosition(dndScale(), rowStartDate(), toPlanningCalendarDate(session.appointment.startDate), toPlanningCalendarDate(session.appointment.endDate), index)
    let prevented = false
    const event = { ...makeEvent('appointmentDragEnter', { appointment: session.appointment, startDate: position.startDate, endDate: position.endDate, calendarRow: row }), preventDefault: () => prevented = true }
    emit('appointmentDragEnter', event)
    allowed = !prevented
  }
  dropTarget.value = { row, index, allowed }
}
function isCurrentDropTarget(row: Ui5PlanningCalendarRow, index: number) {
  return dropTarget.value?.row === row && dropTarget.value.index === index
}
function placeholderDragLeave(row: Ui5PlanningCalendarRow, index: number) {
  if (isCurrentDropTarget(row, index))
    dropTarget.value = null
}
function placeholderDragOver(row: Ui5PlanningCalendarRow, index: number, event: DragEvent) {
  if (!dragSession.value)
    return
  if (!isCurrentDropTarget(row, index))
    placeholderDragEnter(row, index)
  const allowed = dropTarget.value?.allowed
  if (allowed)
    event.preventDefault()
  if (event.dataTransfer)
    event.dataTransfer.dropEffect = allowed ? (dragSession.value?.kind === 'move' && (event.metaKey || event.ctrlKey) ? 'copy' : 'move') : 'none'
}
function placeholderDrop(row: Ui5PlanningCalendarRow, index: number, event: DragEvent) {
  const session = dragSession.value
  const allowed = isCurrentDropTarget(row, index) && dropTarget.value?.allowed
  endDrag()
  if (!session || !allowed)
    return
  event.preventDefault()
  const scale = dndScale()
  if (session.kind === 'create') {
    const position = planningCalendarCreatePosition(scale, rowStartDate(), session.startIndex ?? index, index)
    fire('appointmentCreate', { ...position, calendarRow: row })
    return
  }
  const appStart = toPlanningCalendarDate(session.appointment.startDate)
  const appEnd = toPlanningCalendarDate(session.appointment.endDate)
  if (session.kind === 'resize') {
    const position = planningCalendarResizePosition(scale, rowStartDate(), appStart, index)
    if (appEnd.getTime() === position.endDate.getTime())
      return
    fire('appointmentResize', { appointment: session.appointment, ...position, calendarRow: row })
    return
  }
  const position = planningCalendarDropPosition(scale, rowStartDate(), appStart, appEnd, index)
  if (appStart.getTime() === position.startDate.getTime() && session.row === row)
    return
  fire('appointmentDrop', { appointment: session.appointment, ...position, calendarRow: row, copy: Boolean(event.metaKey || event.ctrlKey) })
}
/** The CalendarRow of a PlanningCalendarRow, rendered in its own cell (desktop) or in the pop-in sub row (sapMSize0/1). */
const CalendarRowFor = defineComponent({
  props: { calendarRow: { type: Object as () => Ui5PlanningCalendarRow, required: true } },
  setup(componentProps) {
    return () => {
      const row = componentProps.calendarRow
      const appointments = visibleAppointments.value.get(row) ?? []
      return h(Ui5CalendarRow, {
        id: `${row.id ?? row.key ?? 'row'}-CalRow`,
        startDate: oneMonthSmall.value ? rowsDay.value : intervals.value[0]?.date ?? startDate.value,
        endDate: oneMonthSmall.value ? new Date(rowsDay.value.getFullYear(), rowsDay.value.getMonth(), rowsDay.value.getDate() + 1) : rangeEndDate.value,
        intervals: oneMonthSmall.value ? [rowsDay.value] : intervals.value.map(interval => interval.date),
        noAppointmentsText: row.noAppointmentsText,
        locale: locale.value,
        intervalType: calendarRowIntervalType.value,
        appointments: appointments.map(appointment => ({ id: appointmentId(row, appointment), title: appointment.title, text: appointment.text, type: appointment.type ?? 'Type01', tooltip: appointment.tooltip ?? appointment.title, startDate: toPlanningCalendarDate(appointment.startDate), endDate: toPlanningCalendarDate(appointment.endDate), selected: selectedAppointmentIds.value.includes(appointmentId(row, appointment)) })),
        intervalHeaders: (row.intervalHeaders ?? []).map(header => ({ id: appointmentId(row, header), title: header.title, text: header.text, type: header.type ?? 'Type01', tooltip: header.tooltip, startDate: toPlanningCalendarDate(header.startDate), endDate: toPlanningCalendarDate(header.endDate), selected: selectedAppointmentIds.value.includes(appointmentId(row, header)) })),
        nonWorkingDays: row.nonWorkingDays,
        nonWorkingHours: row.nonWorkingHours,
        nonWorkingPeriods: row.nonWorkingPeriods,
        showSubIntervals: Boolean(activeView.value?.showSubIntervals),
        showIntervalHeaders: props.showIntervalHeaders,
        showEmptyIntervalHeaders: props.showEmptyIntervalHeaders,
        appointmentHeight: exposedApi.getAppointmentHeight?.() ?? 'Regular',
        appointmentsReducedHeight: exposedApi.getAppointmentsReducedHeight?.() ?? false,
        onAppointmentSelect: (info: { id: string }) => {
          const appointment = [...appointments, ...(row.intervalHeaders ?? [])].find(item => appointmentId(row, item) === info.id)
          if (appointment)
            fireAppointmentSelect(row, appointment)
        },
        onIntervalSelect: (index: number) => selectInterval(index, row),
        enableDragAndDrop: Boolean(row.enableAppointmentsDragAndDrop),
        enableResize: Boolean(row.enableAppointmentsResize),
        enableCreate: Boolean(row.enableAppointmentsCreate),
        overlayDragging: overlayDragging(row),
        moveIndicator: dragSession.value?.kind === 'move' && dropTarget.value?.row === row && dropTarget.value.allowed
          ? { index: dropTarget.value.index, width: dragSession.value.width }
          : undefined,
        onAppointmentDragStart: (info: { id: string }, kind: 'move' | 'resize', event: DragEvent) => {
          const appointment = appointments.find(item => appointmentId(row, item) === info.id)
          if (appointment) {
            const width = (event.currentTarget as HTMLElement).getBoundingClientRect().width
            beginDrag(event, { kind, row, appointment, width })
          }
        },
        onCreateDragStart: (event: DragEvent) => beginDrag(event, { kind: 'create', row, startIndex: null }),
        onPlaceholderDragEnter: (index: number) => placeholderDragEnter(row, index),
        onPlaceholderDragLeave: (index: number) => placeholderDragLeave(row, index),
        onPlaceholderDragOver: (index: number, event: DragEvent) => placeholderDragOver(row, index, event),
        onPlaceholderDrop: (index: number, event: DragEvent) => placeholderDrop(row, index, event),
        onDragEnd: endDrag,
      })
    }
  },
})
/** CalendarRow column: minScreenWidth Desktop with demandPopin, so below the desktop size it pops in under the row header. */
const popin = computed(() => size.value < 2 && props.showRowHeaders)
</script>

<template>
  <div
    :id="controlId"
    ref="root"
    v-bind="$attrs"
    class="sapMPlanCal"
    :class="[`sapMSize${size}`, { sapMPlanCalMultiSel: !singleSelection, sapMPlanCalNoHead: !showRowHeaders, sapMPCSticky: stickyHeader }]"
    :style="{ width: width ?? undefined, height: height ?? undefined }"
    role="region"
    :aria-roledescription="getUi5PlanningCalendarHeaderMessage('PLANNINGCALENDAR')"
    :aria-labelledby="ariaLabelledBy.join(' ') || undefined"
  >
    <!-- PlanningCalendar#_getHeader: sap.m.PlanningCalendarHeader (-Header) with toolbarContent as its actions -->
    <Ui5PlanningCalendarHeader
      :id="`${controlId}-Header`"
      :views="viewItems"
      :selected-view="viewKey"
      :picker-text="dateRangeText"
      :start-date="startDate"
      :min-date="props.minDate == null ? null : toPlanningCalendarDate(props.minDate)"
      :max-date="props.maxDate == null ? null : toPlanningCalendarDate(props.maxDate)"
      :locale="locale"
      @press-previous="page(-1)"
      @press-next="page(1)"
      @press-today="setStartDate(new Date())"
      @view-change="onViewKeyUpdate"
      @date-select="setStartDate"
    >
      <template #actions>
        <slot name="toolbarContent" />
      </template>
    </Ui5PlanningCalendarHeader>
    <!-- PlanningCalendar#_createTable: sap.m.Table -Table (info toolbar with the interval row, row header and CalendarRow columns) -->
    <div :id="`${controlId}-Table`" class="sapMList sapMListBGSolid" :class="{ sapMSticky: stickyHeader, sapMSticky2: stickyHeader }" :aria-labelledby="`${controlId}-Descr`">
      <div class="sapMListInfoTBarContainer" :style="stickyHeader ? { top: `${headerHeight}px` } : undefined">
        <div :id="`${controlId}-InfoToolbar`" class="sapMIBar sapMTBInactive sapMTB sapMTBNewFlex sapMTBStandard sapMTB-Transparent-CTX sapMPlanCalInfoToolbar sapMListInfoTBar" style="height: auto" role="toolbar">
          <!-- PlanningCalendar#_oCalendarHeader (sapMPlanCalHead): the row-header-wide area left of the interval row -->
          <div v-if="showRowHeaders" :id="`${controlId}-CalHead`" class="sapMPlanCalHead sapMBarChild">
            <!-- positionSelectAllCheckBox: with row headers the -All CheckBox sits in the calendar header area -->
            <Ui5CheckBox v-if="!singleSelection" :id="`${controlId}-All`" :text="getUi5PlanningCalendarHeaderMessage('COLUMNSPANEL_SELECT_ALL')" :selected="allRowsSelected" @update:selected="onSelectAll" />
          </div>
          <Ui5CheckBox v-else-if="!singleSelection" :id="`${controlId}-All`" class="sapMBarChild" :text="getUi5PlanningCalendarHeaderMessage('COLUMNSPANEL_SELECT_ALL')" :selected="allRowsSelected" @update:selected="onSelectAll" />
          <Ui5PlanningCalendarMonthView
            v-if="oneMonthSmall"
            :id="`${controlId}-OneMonthsRow`"
            class="sapMBarChild"
            :month="intervals[0]?.date ?? startDate"
            :selected-date="rowsDay"
            :focused-date="pickedDay"
            :locale="locale"
            @select="selectMonthDay"
          />
          <Ui5PlanningCalendarIntervalRow
            v-else
            :id="`${controlId}-${calendarRowIntervalType === 'Hour' ? 'TimesRow' : calendarRowIntervalType === 'Month' ? 'MonthsRow' : 'DatesRow'}`"
            class="sapMBarChild"
            :intervals="intervals.map(interval => interval.date)"
            :interval-type="calendarRowIntervalType"
            :locale="locale"
            @select="index => rows[0] && selectInterval(index, rows[0])"
          />
        </div>
      </div>
      <table :id="`${controlId}-Table-listUl`" class="sapMListTbl sapMListUl sapMListShowSeparatorsAll" :class="singleSelection ? 'sapMListModeSingleSelectMaster' : 'sapMListModeMultiSelect'" role="grid" :aria-rowcount="rows.length">
        <thead>
          <tr class="sapMListTblHeader sapMListTblHeaderNone" aria-hidden="true">
            <th v-if="!singleSelection" class="sapMListTblSelCol" />
            <th v-if="showRowHeaders" class="sapMListTblCell sapMListTblHeaderCell sapMPlanCalRowHead" />
            <th v-if="!popin" class="sapMListTblCell sapMListTblHeaderCell sapMPlanCalAppRow" style="width: 80%" />
          </tr>
        </thead>
        <tbody :id="`${controlId}-Table-tblBody`" class="sapMListItems sapMTableTBody" :class="{ sapMListTblHasPopin: popin }">
          <tr v-if="!rows.length" :id="`${controlId}-Table-nodata`" class="sapMLIB sapMListTblRow sapMLIBTypeInactive sapMListNoData">
            <td :colspan="(showRowHeaders ? 2 : 1) + (singleSelection ? 0 : 1)" class="sapMListTblCell sapMListNoDataText">
              {{ noRowsText }}
            </td>
          </tr>
          <!-- PlanningCalendarRow: a ColumnListItem with the row header (StandardListItem) and the CalendarRow -->
          <template v-for="row in rows" :key="row.id ?? row.key ?? row.title">
            <tr
              :id="`${row.id ?? row.key ?? 'row'}-CLI`"
              class="sapMLIB sapMLIB-CTX sapMLIBShowSeparator sapMLIBTypeInactive sapMListTblRow sapMLIBFocusable"
              :class="{ sapMLIBSelected: row.selected }"
              role="row"
              tabindex="-1"
              :aria-selected="Boolean(row.selected)"
            >
              <!-- Table MultiSelect mode (PlanningCalendar#_setSelectionMode): the leading selection column -->
              <td v-if="!singleSelection" class="sapMListTblSelCol">
                <Ui5CheckBox :id="`${row.id ?? row.key ?? 'row'}-CLI-selectMulti`" class="sapMLIBSelectM" :active-handling="false" :selected="Boolean(row.selected)" @update:selected="selected => toggleRowSelection(row, selected)" />
              </td>
              <td v-if="showRowHeaders" :id="`${row.id ?? row.key ?? 'row'}-Head`" class="sapMListTblCell sapMPlanCalRowHead" role="rowheader" tabindex="0" @click="selectRow(row)" @keydown.enter.space.prevent="selectRow(row)">
                <div class="sapMLIB sapMSLI" :class="{ sapMSLIWithDescription: row.text }">
                  <div class="sapMLIBContent">
                    <img v-if="row.icon && !row.icon.startsWith('sap-icon://')" :src="row.icon" alt="" class="sapMSLIImg">
                    <div class="sapMSLIDiv">
                      <div :class="row.text ? 'sapMSLITitle' : 'sapMSLITitleOnly'">
                        {{ row.title }}
                      </div>
                      <div v-if="row.text" class="sapMSLIDescription">
                        {{ row.text }}
                      </div>
                    </div>
                  </div>
                </div>
              </td>
              <td v-if="!popin" class="sapMListTblCell sapMPlanCalAppRow" role="gridcell">
                <CalendarRowFor :calendar-row="row" />
              </td>
            </tr>
            <!-- Table pop-in (CalendarRow column: minScreenWidth Desktop, demandPopin): the CalendarRow moves into the sub row -->
            <tr v-if="popin" :id="`${row.id ?? row.key ?? 'row'}-CLI-sub`" class="sapMListTblSubRow" role="none">
              <td :id="`${row.id ?? row.key ?? 'row'}-CLI-subcell`" class="sapMListTblSubRowCell" role="none" :colspan="singleSelection ? 1 : 2">
                <div :id="`${row.id ?? row.key ?? 'row'}-CLI-subcont`" class="sapMListTblSubCnt sapMTblCellFocusable sapMListTblSubCntBlock" role="gridcell" tabindex="-1" :aria-selected="Boolean(row.selected)">
                  <div class="sapMListTblSubCntRow sapMPlanCalAppRow">
                    <div class="sapMListTblSubCntVal sapMListTblSubCntValBlock">
                      <CalendarRowFor :calendar-row="row" />
                    </div>
                  </div>
                </div>
              </td>
            </tr>
          </template>
        </tbody>
      </table>
    </div>
    <!-- PlanningCalendarRenderer: -Descr (PLANNINGCALENDAR) and -SelDescr (PLANNINGCALENDAR_VIEW) invisible texts -->
    <span :id="`${controlId}-Descr`" class="sapUiInvisibleText">{{ getUi5PlanningCalendarHeaderMessage('PLANNINGCALENDAR') }}</span>
    <span :id="`${controlId}-SelDescr`" class="sapUiInvisibleText">{{ getUi5PlanningCalendarHeaderMessage('PLANNINGCALENDAR_VIEW') }}</span>
  </div>
</template>
