<script setup lang="ts">
import Ui5Calendar from './Ui5Calendar.vue'

/**
 * sap.f.CalendarInCard (SAPUI5 1.153): a Calendar for cards. The header is a toolbar with Previous, Today, Next and the
 * picker button (month and year, cycling through the month, year and year range pickers), the root is a plain `sapUiCal`
 * without the group role, and the calendar has no tab handling. All other props, slots and events are those of Ui5Calendar.
 */
defineOptions({ inheritAttrs: true })
</script>

<template>
  <Ui5Calendar :_in-card="true" />
</template>
