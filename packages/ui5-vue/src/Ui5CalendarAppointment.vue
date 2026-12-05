<script setup lang="ts">
import type { Ui5CalendarAppointmentProperties } from './ui5UnifiedCalendarRow'
/**
 * sap.ui.unified.CalendarAppointment as a data element of Ui5UnifiedCalendarRow (renders nothing): the row reads its
 * props from the slot. `type` is Type01 to Type20 or None, `selected` marks the appointment selected.
 */
defineOptions({ inheritAttrs: false })
const props = defineProps<Ui5CalendarAppointmentProperties>()
defineExpose({
  getId: () => props.id,
  getStartDate: () => props.startDate,
  getEndDate: () => props.endDate,
  getTitle: () => props.title,
  getText: () => props.text,
  getDescription: () => props.description,
  getType: () => props.type,
  getTooltip: () => props.tooltip,
  getSelected: () => props.selected ?? false,
  getTentative: () => props.tentative ?? false,
  getIcon: () => props.icon,
  getColor: () => props.color,
})
</script>

<template>
  <span hidden />
</template>
