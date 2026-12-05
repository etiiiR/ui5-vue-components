<script setup lang="ts">
import { computed } from 'vue'

/**
 * sap.ui.unified.calendar.MonthPicker (MonthPickerRenderer): a grid of the 12 months in rows of `columns`, ids `${id}-m<month>`,
 * the selected month marked with sapUiCalItemSel. Used standalone by DynamicDateOption#_createMonthControl.
 */
const props = withDefaults(defineProps<{
  id: string
  month: number
  year?: number
  columns?: number
  locale?: string
  roleDescription?: string
}>(), {
  year: () => new Date().getFullYear(),
  columns: 3,
  locale: undefined,
  roleDescription: 'Month Picker',
})
const emit = defineEmits<{ select: [month: number] }>()

const months = computed(() => {
  const wide = new Intl.DateTimeFormat(props.locale, { month: 'long' })
  return Array.from({ length: 12 }, (_, month) => {
    const date = new Date(props.year, month, 1)
    const text = wide.format(date)
    return { month, text, label: `${text} ${props.year}` }
  })
})
const rows = computed(() => Array.from({ length: Math.ceil(12 / props.columns) }, (_, row) => months.value.slice(row * props.columns, (row + 1) * props.columns)))
const width = computed(() => `${100 / props.columns}%`)

function onKeydown(event: KeyboardEvent, month: number) {
  if (event.key === 'Enter' || event.key === ' ') {
    event.preventDefault()
    emit('select', month)
    return
  }
  const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : event.key === 'ArrowDown' ? props.columns : event.key === 'ArrowUp' ? -props.columns : 0
  const next = month + step
  if (!step || next < 0 || next > 11)
    return
  event.preventDefault()
  ;(event.currentTarget as HTMLElement).parentElement?.parentElement?.querySelector<HTMLElement>(`[data-month="${next}"]`)?.focus()
}
</script>

<template>
  <div :id="id" class="sapUiCalMonthPicker" role="grid" aria-readonly="true" :aria-roledescription="roleDescription">
    <div v-for="(row, rowIndex) in rows" :key="rowIndex" role="row">
      <div
        v-for="item in row"
        :id="`${id}-m${item.month}`"
        :key="item.month"
        class="sapUiCalItem"
        :class="{ sapUiCalItemSel: item.month === month }"
        :style="{ width }"
        :tabindex="item.month === month ? 0 : -1"
        role="gridcell"
        :aria-label="item.label"
        :aria-selected="item.month === month"
        :data-month="item.month"
        @click="emit('select', item.month)"
        @keydown="onKeydown($event, item.month)"
      >
        {{ item.text }}
      </div>
    </div>
  </div>
</template>
