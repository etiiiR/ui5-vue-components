<script setup lang="ts">
import type { Ui5CalendarDayType } from './ui5Calendar'
import type { Ui5StandardCalendarLegendItem } from './ui5CalendarLegend'
import type { Ui5PlanningCalendarLegendProps, Ui5PlanningCalendarLegendPublicApi } from './ui5PlanningCalendarLegend'
import { computed, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { getUi5CalendarLegendTranslation } from './ui5CalendarLegendMessages'
import { registerCalendarLegend, setCalendarLegendTypeLabels } from './ui5CalendarLegendRegistry'
import { getUi5FioriFMessage } from './ui5FioriFMessages'
import { getUi5MessagePageMessage } from './ui5MessagePageMessages'

/**
 * sap.m.PlanningCalendarLegend (SAPUI5 1.153): the CalendarLegend with a "Calendar" header over the standard and custom
 * items, and an "Appointments" header over the appointment items (round color markers). Its default column width is "auto".
 */
const props = withDefaults(defineProps<Ui5PlanningCalendarLegendProps>(), {
  id: undefined,
  locale: undefined,
  items: () => [],
  standardItems: () => ['Today', 'Selected', 'WorkingDay', 'NonWorkingDay'],
  columnWidth: 'auto',
  itemsHeader: undefined,
  appointmentItemsHeader: undefined,
  appointmentItems: () => [],
  visibleLegendItemsCount: undefined,
})
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-planning-calendar-legend-${generatedId}`)
const root = ref<HTMLElement | null>(null)
const requestedLocale = computed(() => props.locale || (typeof navigator === 'undefined' ? 'en' : navigator.language) || 'en')
const translation = computed(() => getUi5CalendarLegendTranslation(requestedLocale.value))
// PlanningCalendarLegend#setColumnWidth: undefined and null use the "auto" default.
const columnWidth = computed(() => props.columnWidth ?? 'auto')
const itemsHeader = computed(() => props.itemsHeader ?? getUi5MessagePageMessage('PLANNING_CALENDAR_LEGEND_ITEMS_HEADER'))
const appointmentItemsHeader = computed(() => props.appointmentItemsHeader ?? getUi5MessagePageMessage('PLANNING_CALENDAR_LEGEND_APPOINTMENT_ITEMS_HEADER'))

const dayTypes = Array.from({ length: 20 }, (_, i) => `Type${String(i + 1).padStart(2, '0')}`) as Ui5CalendarDayType[]
/** CalendarLegend#_getItemType: items without a type take the next type not used in the same list. */
function typesOf(items: typeof props.items) {
  const used = new Set(items.map(item => item.type).filter((type): type is Ui5CalendarDayType => !!type && type !== 'None'))
  const unused = dayTypes.filter(type => !used.has(type))
  let index = 0
  return items.map(item => (item.type && item.type !== 'None' ? item.type : (unused[index++] ?? 'None')))
}
const standard = computed(() => props.standardItems.map((name: Ui5StandardCalendarLegendItem) => ({
  id: `${controlId.value}-${name}`,
  label: translation.value.items[name],
  className: `sapUiUnifiedLegend${name}`,
  color: null as string | null,
  tooltip: undefined as string | undefined,
  colorClasses: ['sapUiUnifiedLegendSquareColor'],
})))
function entries(items: typeof props.items, prefix: string, colorClasses: string[]) {
  const types = typesOf(items)
  return items.map((item, index) => {
    const type = types[index]!
    return {
      id: item.id || `${controlId.value}-${prefix}-${index}`,
      label: item.text,
      className: `sapUiCalLegDayType${type === 'NonWorking' ? type : type.slice(4)}`,
      color: item.color ?? null,
      tooltip: item.tooltip ?? undefined,
      colorClasses,
      type,
    }
  })
}
const custom = computed(() => entries(props.items, 'item', ['sapUiUnifiedLegendSquareColor']))
const appointments = computed(() => entries(props.appointmentItems, 'appointment', ['sapUiUnifiedLegendSquareColor', 'sapMPlanCalLegendAppCircle']))
const firstList = computed(() => [...standard.value, ...custom.value])
const showItemsHeader = computed(() => !!itemsHeader.value && firstList.value.length > 0)
const showAppointmentsHeader = computed(() => !!appointmentItemsHeader.value && appointments.value.length > 0)
const showSeparatorOnly = computed(() => !appointmentItemsHeader.value && appointments.value.length > 0 && firstList.value.length > 0)
// aria-owns: the standard items, then the appointment items, then the custom items (_getAllItems).
const ownedIds = computed(() => [...standard.value, ...appointments.value, ...custom.value].map(item => item.id).join(' '))
const total = computed(() => firstList.value.length)
/** PlanningCalendarInCardLegend: the standard items, then the first `visibleLegendItemsCount` custom items and a "More (n)" item for the hidden custom ones. */
const visibleList = computed(() => props.visibleLegendItemsCount === undefined ? firstList.value : [...standard.value, ...custom.value.slice(0, Math.max(0, props.visibleLegendItemsCount))])
const hiddenCount = computed(() => firstList.value.length - visibleList.value.length)
const moreText = computed(() => `${getUi5FioriFMessage('CALENDAR_LEGEND_MORE')} (${hiddenCount.value})`)

function publishTypeLabels() {
  const labels: Record<string, string> = {}
  for (const item of [...custom.value, ...appointments.value]) {
    if (item.type !== 'None' && item.label && !labels[item.type])
      labels[item.type] = item.label
  }
  setCalendarLegendTypeLabels(controlId.value, labels)
}
let unregister: (() => void) | undefined
watch([custom, appointments], publishTypeLabels)
onMounted(() => {
  unregister = registerCalendarLegend(controlId.value)
  publishTypeLabels()
})
onBeforeUnmount(() => unregister?.())

defineExpose<Ui5PlanningCalendarLegendPublicApi>({
  getId: () => controlId.value,
  getDomRef: () => root.value,
  getStandardItems: () => [...props.standardItems],
  getItems: () => [...props.items],
  getAppointmentItems: () => [...props.appointmentItems],
})
</script>

<template>
  <div :id="controlId" ref="root" class="sapUiUnifiedLegend sapMPlanCalLegend" role="list" :aria-label="translation.label" :aria-owns="ownedIds">
    <template v-if="showItemsHeader">
      <div class="sapMPlanCalLegendHeader" role="listitem" aria-level="3">
        {{ itemsHeader }}
      </div>
      <div role="listitem">
        <hr>
      </div>
    </template>
    <div class="sapUiUnifiedLegendItems" :style="{ columnWidth, MozColumnWidth: columnWidth, WebkitColumnWidth: columnWidth }">
      <div
        v-for="(item, index) in visibleList" :id="item.id" :key="item.id" class="sapUiUnifiedLegendItem" :class="item.className" :title="item.tooltip"
        role="listitem" :aria-posinset="index + 1" :aria-setsize="total"
      >
        <div class="sapUiUnifiedLegendSquare">
          <div :class="item.colorClasses" :style="item.color ? { backgroundColor: item.color } : undefined" />
        </div>
        <div :id="`${item.id}-Text`" class="sapUiUnifiedLegendDescription">
          {{ item.label }}
        </div>
      </div>
      <div v-if="hiddenCount > 0" role="listitem" class="sapUiUnifiedLegendItem sapUiCalLegMoreText">
        <div class="sapUiUnifiedLegendSquare">
          <div />
        </div>
        <div class="sapUiUnifiedLegendDescription">
          {{ moreText }}
        </div>
      </div>
    </div>
    <template v-if="showAppointmentsHeader">
      <div class="sapMPlanCalLegendHeader" role="listitem" aria-level="3">
        {{ appointmentItemsHeader }}
      </div>
      <div role="listitem">
        <hr>
      </div>
    </template>
    <div v-else-if="showSeparatorOnly" role="listitem">
      <hr>
    </div>
    <div class="sapUiUnifiedLegendItems" :style="{ columnWidth, MozColumnWidth: columnWidth, WebkitColumnWidth: columnWidth }">
      <div
        v-for="(item, index) in appointments" :id="item.id" :key="item.id" class="sapUiUnifiedLegendItem" :class="item.className" :title="item.tooltip"
        role="listitem" :aria-posinset="index + 1" :aria-setsize="appointments.length"
      >
        <div class="sapUiUnifiedLegendSquare">
          <div :class="item.colorClasses" :style="item.color ? { backgroundColor: item.color } : undefined" />
        </div>
        <div :id="`${item.id}-Text`" class="sapUiUnifiedLegendDescription">
          {{ item.label }}
        </div>
      </div>
    </div>
  </div>
</template>
