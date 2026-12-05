<script setup lang="ts">
import type { Ui5CalendarAppointmentProperties } from './ui5UnifiedCalendarRow'
import { expandUi5CalendarAppointments } from './ui5RecurringCalendarAppointment'

defineOptions({ inheritAttrs: false })
const props = defineProps<Ui5CalendarAppointmentProperties>()

function createOccurrenceClones(from: Date, to: Date): Ui5CalendarAppointmentProperties[] {
  if (!props.recurrenceType)
    return []
  return expandUi5CalendarAppointments([props], from, new Date(to.getTime() + 1), () => props.id ?? 'series')
}

defineExpose({
  getId: () => props.id,
  getStartDate: () => props.startDate,
  getEndDate: () => props.endDate,
  getRecurrenceType: () => props.recurrenceType,
  getRecurrencePattern: () => props.recurrencePattern ?? 1,
  getRecurrenceEndDate: () => props.recurrenceEndDate,
  getRecurrenceRule: () => props.recurrenceRule,
  createOccurrenceClones,
  getOccurrencesInRange: (from: Date, to: Date) => createOccurrenceClones(from, to).map(occurrence => occurrence.startDate),
})
</script>

<template>
  <span hidden />
</template>
