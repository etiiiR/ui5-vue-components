<script setup lang="ts">
import type { Ui5RecurrenceRuleProps } from './ui5RecurrenceRule'

/** sap.ui.unified.MonthlyRecurrenceRule (SAPUI5 1.153): a RecurrenceRule for monthly and yearly recurrences; dayOfWeek must be 0-6. */
withDefaults(defineProps<Ui5RecurrenceRuleProps>(), { recurrenceType: undefined, days: () => [], type: 'DayOfMonth', dayOfMonth: 0, weekOfMonth: 'First', dayOfWeek: 0, month: -1 })
</script>

<template>
  <template v-if="false" />
</template>
