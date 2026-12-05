<script setup lang="ts">
import type { Ui5CalendarDateTypeRange, Ui5CalendarLegendAssociation } from './ui5Calendar'
import type { Ui5NonWorkingPeriod } from './ui5NonWorkingPeriod'
import type { Ui5CalendarAppointmentOccurrence } from './ui5RecurringCalendarAppointment'
import type { Ui5CalendarAppointmentProperties, Ui5UnifiedCalendarRowAppointmentHeight, Ui5UnifiedCalendarRowIntervalType } from './ui5UnifiedCalendarRow'
import { computed, ref, shallowRef, useId, useSlots, useTemplateRef, watch } from 'vue'
import Ui5CalendarRowInternal from './internal/Ui5CalendarRow.vue'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import { ui5CalendarFromWallDate, ui5CalendarInRange, ui5CalendarToWallDate } from './ui5CalendarDateInterval'

import { subscribeCalendarLegend } from './ui5CalendarLegendRegistry'
import { planningCalendarCreatePosition, planningCalendarDndScale, planningCalendarDropPosition, planningCalendarResizePosition } from './ui5PlanningCalendar'
import { expandUi5CalendarAppointments } from './ui5RecurringCalendarAppointment'
import { ui5UnifiedCalendarRowEnd, ui5UnifiedCalendarRowIntervals } from './ui5UnifiedCalendarRow'
import { useUi5CalendarIntervalAggregation } from './useUi5CalendarIntervalAggregation'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{
  id?: string
  startDate?: Date
  intervals?: number
  intervalType?: Ui5UnifiedCalendarRowIntervalType
  appointments?: Ui5CalendarAppointmentProperties[]
  intervalHeaders?: Ui5CalendarAppointmentProperties[]
  showIntervalHeaders?: boolean
  showEmptyIntervalHeaders?: boolean
  showSubIntervals?: boolean
  nonWorkingDays?: number[] | null
  nonWorkingHours?: number[] | null
  appointmentHeight?: Ui5UnifiedCalendarRowAppointmentHeight
  appointmentsReducedHeight?: boolean
  locale?: string
  timezone?: string
  width?: string
  height?: string
  enableAppointmentsDragAndDrop?: boolean
  enableAppointmentsResize?: boolean
  enableAppointmentsCreate?: boolean
  appointmentsVisualization?: 'Standard' | 'Filled'
  groupAppointmentsMode?: 'Collapsed' | 'Expanded'
  multipleAppointmentsSelection?: boolean
  nonWorkingPeriods?: Ui5NonWorkingPeriod[]
  specialDates?: Ui5CalendarDateTypeRange[]
  legend?: string | Ui5CalendarLegendAssociation | null
}>(), {
  id: undefined,
  startDate: undefined,
  intervals: 12,
  appointments: () => [],
  intervalHeaders: () => [],
  intervalType: 'Hour',
  showIntervalHeaders: true,
  showEmptyIntervalHeaders: true,
  showSubIntervals: false,
  nonWorkingDays: null,
  nonWorkingHours: null,
  appointmentHeight: 'Regular',
  appointmentsReducedHeight: false,
  groupAppointmentsMode: 'Collapsed',
  locale: undefined,
})
const emit = defineEmits<{
  /** CalendarRow#select: `appointments` are the ones whose selection changed, `multiSelect` with Ctrl / Cmd. */
  'update:appointments': [appointments: Ui5CalendarAppointmentProperties[]]
  'update:intervalHeaders': [appointments: Ui5CalendarAppointmentProperties[]]
  'select': [event: { appointmentId: string, appointments: string[], multiSelect: boolean, domRefId: string, occurrence?: Ui5CalendarAppointmentOccurrence }]
  'intervalSelect': [event: { startDate: Date, endDate: Date, subInterval: boolean }]
  'appointmentDrop': [event: { appointmentId: string, startDate: Date, endDate: Date, copy: boolean }]
  'appointmentResize': [event: { appointmentId: string, startDate: Date, endDate: Date }]
  'appointmentCreate': [event: { startDate: Date, endDate: Date }]
  'leaveRow': [event: { direction: 'left' | 'right' | 'up' | 'down' }]
}>()
const slots = useSlots()
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-calendar-row-${generatedId}`)
const row = useTemplateRef('row')
const startOverride = ref<Date>()
watch(() => props.startDate, () => startOverride.value = undefined)
const start = computed(() => ui5CalendarToWallDate(startOverride.value ?? props.startDate ?? new Date(), props.timezone))
const intervalDates = computed(() => ui5UnifiedCalendarRowIntervals(start.value, props.intervals, props.intervalType))
const endDate = computed(() => ui5UnifiedCalendarRowEnd(start.value, props.intervals, props.intervalType))
const legendLabels = shallowRef<Record<string, string>>({})
watch(() => props.legend, (value, _, onCleanup) => {
  const id = typeof value === 'string' ? value : value?.getId()
  if (!id) {
    legendLabels.value = {}
    return
  }
  onCleanup(subscribeCalendarLegend(id, state => legendLabels.value = state.typeLabels))
}, { immediate: true })
const intervalSpecialTypes = computed(() => Object.fromEntries(intervalDates.value.flatMap((date, index) => {
  const match = props.specialDates?.find(range => ui5CalendarInRange(date, {
    startDate: ui5CalendarToWallDate(range.startDate, props.timezone),
    endDate: range.endDate ? ui5CalendarToWallDate(range.endDate, props.timezone) : null,
  }))
  return match?.type ? [[index, match.type]] : []
})))
// Selection set by the user (CalendarRow#_selectAppointment) wins over the appointment's own `selected` prop.
const selectionOverrides = ref(new Map<string, boolean>())
function slotAppointments(nodes: unknown) {
  return ui5SlotChildren(nodes).flatMap((node) => {
    const props = node.props
    return props?.startDate instanceof Date && props.endDate instanceof Date ? [props as Ui5CalendarAppointmentProperties] : []
  })
}
function makeRowAppointments(data: readonly Ui5CalendarAppointmentProperties[], prefix: string) {
  const identify = (appointment: Ui5CalendarAppointmentProperties, index: number) => appointment.id ?? `${controlId.value}-${prefix}${index}`
  const expanded = expandUi5CalendarAppointments(
    data.map((appointment, index) => ({ ...appointment, id: identify(appointment, index) })),
    ui5CalendarFromWallDate(start.value, props.timezone),
    ui5CalendarFromWallDate(endDate.value, props.timezone),
    identify,
    props.timezone,
  )
  return expanded.map((appointment) => {
    const id = appointment.id
    return {
      ...appointment,
      id,
      startDate: ui5CalendarToWallDate(appointment.startDate, props.timezone),
      endDate: ui5CalendarToWallDate(appointment.endDate, props.timezone),
      type: appointment.type ?? 'Type01',
      selected: selectionOverrides.value.get(id) ?? Boolean(appointment.selected),
    }
  })
}
const appointmentData = useUi5CalendarIntervalAggregation(() => props.appointments, items => emit('update:appointments', items))
const headerData = useUi5CalendarIntervalAggregation(() => props.intervalHeaders, items => emit('update:intervalHeaders', items))
const appointments = computed(() => makeRowAppointments([...slotAppointments(slots.default?.()), ...appointmentData.items.value], 'appointment'))
const intervalHeaders = computed(() => makeRowAppointments([...slotAppointments(slots.intervalHeaders?.()), ...headerData.items.value], 'header'))
function onSelect(appointment: { id: string, selected?: boolean, groupIds?: string[] }, event?: MouseEvent | KeyboardEvent) {
  const multiSelect = props.multipleAppointmentsSelection || Boolean(event && (event.ctrlKey || event.metaKey))
  const selection = appointment.groupIds ?? [appointment.id]
  const next = new Map(selectionOverrides.value)
  const changed: string[] = []
  if (!multiSelect) {
    for (const other of appointments.value) {
      if (!selection.includes(other.id) && other.selected) {
        next.set(other.id, false)
        changed.push(other.id)
      }
    }
  }
  for (const id of selection) {
    next.set(id, !appointment.selected)
    changed.push(id)
  }
  selectionOverrides.value = next
  const occurrence = [...appointments.value, ...intervalHeaders.value].find(item => item.id === appointment.id)?.occurrence
  emit('select', { appointmentId: appointment.id, appointments: changed, multiSelect, domRefId: appointment.id, ...(occurrence ? { occurrence } : {}) })
}
function toInstants(position: { startDate: Date, endDate: Date }) {
  return {
    startDate: ui5CalendarFromWallDate(position.startDate, props.timezone),
    endDate: ui5CalendarFromWallDate(position.endDate, props.timezone),
  }
}

function onIntervalSelect(index: number, subIndex?: number, count = 1) {
  const date = intervalDates.value[index]
  if (!date)
    return
  const end = intervalDates.value[index + 1] ?? endDate.value
  const subInterval = subIndex !== undefined
  const duration = (end.getTime() - date.getTime()) / count
  const position = subIndex === undefined
    ? { startDate: date, endDate: end }
    : { startDate: new Date(date.getTime() + duration * subIndex), endDate: new Date(date.getTime() + duration * (subIndex + 1)) }
  emit('intervalSelect', { ...toInstants(position), subInterval })
}

type DragSession = { kind: 'move' | 'resize', appointment: { id: string, startDate: Date, endDate: Date } } | { kind: 'create', index: number }
const drag = shallowRef<DragSession | null>(null)

function beginDrag(event: DragEvent, session: DragSession) {
  event.dataTransfer?.setData('text/plain', '')
  drag.value = session
}

function drop(index: number, event: DragEvent) {
  const session = drag.value
  drag.value = null
  if (!session)
    return
  event.preventDefault()
  const scale = planningCalendarDndScale(props.intervalType)
  const rowStart = intervalDates.value[0] ?? start.value
  if (session.kind === 'create') {
    const first = scale === 'Hour' ? session.index * 4 : session.index
    emit('appointmentCreate', toInstants(planningCalendarCreatePosition(scale, rowStart, first, index)))
    return
  }
  const appointment = session.appointment
  if (session.kind === 'resize') {
    const position = planningCalendarResizePosition(scale, rowStart, appointment.startDate, index)
    if (position.endDate.getTime() !== appointment.endDate.getTime())
      emit('appointmentResize', { appointmentId: appointment.id, ...toInstants(position) })
    return
  }
  const position = planningCalendarDropPosition(scale, rowStart, appointment.startDate, appointment.endDate, index)
  const copy = Boolean(event.ctrlKey || event.metaKey)
  if (copy || position.startDate.getTime() !== appointment.startDate.getTime())
    emit('appointmentDrop', { appointmentId: appointment.id, ...toInstants(position), copy })
}

defineExpose({
  getStartDate: () => ui5CalendarFromWallDate(start.value, props.timezone),
  setStartDate: (date: Date) => { startOverride.value = date },
  getFocusedAppointment: () => appointments.value.find(appointment => appointment.id === row.value?.getFocusedAppointmentId()),
  getAppointments: () => [...slotAppointments(slots.default?.()), ...appointmentData.items.value],
  addAppointment: appointmentData.add,
  insertAppointment: appointmentData.insert,
  removeAppointment: appointmentData.remove,
  removeAllAppointments: appointmentData.clear,
  getIntervalHeaders: () => [...slotAppointments(slots.intervalHeaders?.()), ...headerData.items.value],
  addIntervalHeader: headerData.add,
  insertIntervalHeader: headerData.insert,
  removeIntervalHeader: headerData.remove,
  removeAllIntervalHeaders: headerData.clear,
  focusAppointment: (id: string) => row.value?.focusAppointment(id),
})
</script>

<template>
  <Ui5CalendarRowInternal
    :id="controlId"
    ref="row"
    v-bind="$attrs"
    :style="{ width, height }"
    keyboard-navigation
    :legend-type-labels="legendLabels"
    :interval-special-types="intervalSpecialTypes"
    :appointments-visualization="appointmentsVisualization"
    :group-appointments-mode="groupAppointmentsMode"
    :non-working-periods="nonWorkingPeriods"
    :enable-drag-and-drop="enableAppointmentsDragAndDrop"
    :enable-resize="enableAppointmentsResize"
    :enable-create="enableAppointmentsCreate"
    :overlay-dragging="Boolean(drag)"
    :start-date="intervalDates[0] ?? start"
    :end-date="endDate"
    :intervals="intervalDates"
    :interval-type="intervalType"
    :appointments="appointments"
    :interval-headers="intervalHeaders"
    :non-working-days="nonWorkingDays"
    :non-working-hours="nonWorkingHours"
    :show-interval-headers="showIntervalHeaders"
    :show-empty-interval-headers="showEmptyIntervalHeaders"
    :show-sub-intervals="showSubIntervals"
    :appointment-height="appointmentHeight"
    :appointments-reduced-height="appointmentsReducedHeight"
    :locale="locale"
    @appointment-select="onSelect"
    @interval-select="onIntervalSelect"
    @sub-interval-select="onIntervalSelect"
    @appointment-drag-start="(appointment, kind, event) => beginDrag(event, { kind, appointment })"
    @create-drag-start="(event, index) => beginDrag(event, { kind: 'create', index })"
    @placeholder-drag-over="(_, event) => { if (drag) event.preventDefault() }"
    @placeholder-drop="drop"
    @drag-end="drag = null"
    @leave-row="direction => emit('leaveRow', { direction })"
  >
    <template #appointmentContent="{ appointment }">
      <slot name="appointmentContent" :appointment="appointment" />
    </template>
  </Ui5CalendarRowInternal>
</template>
