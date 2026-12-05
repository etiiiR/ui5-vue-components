<script setup lang="ts">
import type { Ui5RecurrenceRuleProps } from './ui5RecurrenceRule'

/** sap.ui.unified.WeeklyRecurrenceRule (SAPUI5 1.153): a RecurrenceRule for weekly recurrences (the days property). */
withDefaults(defineProps<Ui5RecurrenceRuleProps>(), { recurrenceType: undefined, days: () => [], type: 'DayOfMonth', dayOfMonth: 0, weekOfMonth: 'First', dayOfWeek: 0, month: -1 })
</script>

<template>
  <template v-if="false" />
</template>
