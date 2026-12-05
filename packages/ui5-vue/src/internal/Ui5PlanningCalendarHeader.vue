<script setup lang="ts">
import type { Ui5CalendarDateRange } from '../ui5Calendar'
import { computed, nextTick, ref } from 'vue'
import Ui5Button from '../Ui5Button.vue'
import Ui5Calendar from '../Ui5Calendar.vue'
import Ui5Label from '../Ui5Label.vue'
import Ui5OverflowToolbar from '../Ui5OverflowToolbar.vue'
import { getUi5PlanningCalendarHeaderMessage } from '../ui5PlanningCalendarHeaderMessages'
import Ui5Popover from '../Ui5Popover.vue'
import Ui5SegmentedButton from '../Ui5SegmentedButton.vue'
import Ui5Title from '../Ui5Title.vue'
import Ui5Toolbar from '../Ui5Toolbar.vue'
import Ui5ToolbarSpacer from '../Ui5ToolbarSpacer.vue'

/**
 * sap.m.PlanningCalendarHeader (PlanningCalendarHeaderRenderer): an -ActionsToolbar (title, actions, view switch) and a
 * -NavToolbar (previous, Today, next and the range picker button opening a Calendar popover).
 */
const props = withDefaults(defineProps<{
  id: string
  title?: string
  views?: Array<{ key: string, text: string }>
  selectedView?: string
  pickerText?: string
  startDate?: Date | null
  minDate?: Date | null
  maxDate?: Date | null
  locale?: string
}>(), { title: '', views: () => [], selectedView: '', pickerText: '', startDate: null, minDate: null, maxDate: null, locale: undefined })
const emit = defineEmits<{
  pressPrevious: []
  pressToday: []
  pressNext: []
  viewChange: [key: string]
  dateSelect: [date: Date]
}>()
const msg = getUi5PlanningCalendarHeaderMessage
const pickerOpen = ref(false)
const pickerButtonId = computed(() => `${props.id}-NavToolbar-PickerBtn`)
/** PlanningCalendar / SinglePlanningCalendar convert the view switch to a Select with more than four views (_convertViewSwitchToSelect). */
const viewSwitchSelect = computed(() => props.views.length > 4)
const viewItems = computed(() => props.views.map(view => ({ key: view.key, text: view.text, id: `${props.id}-ViewSwitch-${view.key}` })))
const calendarSelection = computed<Ui5CalendarDateRange[]>(() => props.startDate ? [{ startDate: props.startDate }] : [])

function openPicker() {
  pickerOpen.value = true
}
// PlanningCalendarHeader#_handlePickerDateSelect
function onPickerSelect(ranges: Ui5CalendarDateRange[]) {
  const date = ranges[0]?.startDate
  if (!date)
    return
  pickerOpen.value = false
  emit('dateSelect', date)
  void nextTick(() => document.getElementById(pickerButtonId.value)?.focus())
}
</script>

<template>
  <div :id="id" class="sapMPCHead">
    <Ui5OverflowToolbar :id="`${id}-ActionsToolbar`" class="sapMPCHeadActionsToolbar">
      <Ui5Title v-if="title" :id="`${id}-Title`" :text="title" />
      <Ui5ToolbarSpacer />
      <slot name="actions" />
      <!-- _updateViewSwitchLabelFor: the "View:" label is only visible in select mode and labels the Select. -->
      <Ui5Label v-if="viewSwitchSelect && views.length > 1" :id="`${id}-ViewSwitchLabel`" :text="msg('PCH_VIEW_SWITCH')" :label-for="`${id}-ViewSwitch-select-hiddenInput`" />
      <Ui5SegmentedButton v-if="views.length > 1" :id="`${id}-ViewSwitch`" :items="viewItems" :selected-key="selectedView" :aria-labelled-by="[`${id}-ViewSwitchLabel`]" :_forced-select-mode="viewSwitchSelect" @update:selected-key="emit('viewChange', $event)" />
    </Ui5OverflowToolbar>
    <span v-if="!viewSwitchSelect" :id="`${id}-ViewSwitchLabel`" class="sapUiInvisibleText" aria-hidden="true">{{ msg('PCH_VIEW_SWITCH') }}</span>
    <Ui5Toolbar :id="`${id}-NavToolbar`" class="sapMPCHeadNavToolbar">
      <Ui5Button :id="`${id}-NavToolbar-PrevBtn`" icon="sap-icon://slim-arrow-left" :tooltip="msg('PCH_NAVIGATE_BACKWARDS')" @press="emit('pressPrevious')" />
      <Ui5Button :id="`${id}-NavToolbar-TodayBtn`" :text="msg('PLANNINGCALENDAR_TODAY')" :aria-labelled-by="[`${id}-TodayLabel`]" @press="emit('pressToday')" />
      <Ui5Button :id="`${id}-NavToolbar-NextBtn`" icon="sap-icon://slim-arrow-right" :tooltip="msg('PCH_NAVIGATE_FORWARD')" @press="emit('pressNext')" />
      <Ui5Button :id="pickerButtonId" :text="pickerText" aria-has-popup="Dialog" :aria-labelled-by="[`${id}-SelectRangeLabel`]" @press="openPicker" />
    </Ui5Toolbar>
    <span :id="`${id}-TodayLabel`" class="sapUiInvisibleText" aria-hidden="true">{{ msg('PCH_NAVIGATE_TO_TODAY') }}</span>
    <span :id="`${id}-SelectRangeLabel`" class="sapUiInvisibleText" aria-hidden="true">{{ msg('PCH_SELECT_RANGE') }}</span>
    <span :id="`${id}-PickerLabel`" class="sapUiInvisibleText" aria-hidden="true">{{ msg('DATEPICKER_POPOVER_ACCESSIBLE_NAME') }}</span>
    <!-- PlanningCalendarHeader#_createPopup: Popover with the -Cal Calendar picker -->
    <Ui5Popover v-model:open="pickerOpen" :open-by="pickerButtonId" placement="VerticalPreferredBottom" :show-header="false" :show-arrow="false" :vertical-scrolling="false" :aria-labelled-by="[`${id}-PickerLabel`]">
      <Ui5Calendar :id="`${id}-Cal`" :selected-dates="calendarSelection" :initial-focused-date="startDate" :min-date="minDate" :max-date="maxDate" :locale="locale" @update:selected-dates="onPickerSelect" />
    </Ui5Popover>
  </div>
</template>
