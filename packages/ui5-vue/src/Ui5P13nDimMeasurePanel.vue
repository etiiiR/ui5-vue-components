<script setup lang="ts">
import type { Ui5P13nDimMeasureField, Ui5P13nDimMeasureItem, Ui5P13nDimMeasurePayload } from './ui5P13n'
import { computed, ref } from 'vue'
import Ui5CheckBox from './Ui5CheckBox.vue'
import { useUi5P13nMessages } from './ui5P13nMessages'
import Ui5SearchField from './Ui5SearchField.vue'
import Ui5Select from './Ui5Select.vue'
import Ui5Switch from './Ui5Switch.vue'
import Ui5Toolbar from './Ui5Toolbar.vue'

const props = withDefaults(defineProps<{
  items?: Ui5P13nDimMeasureField[]
  availableChartTypes?: Array<{ key: string, text: string }>
}>(), { items: () => [], availableChartTypes: () => [] })

const emit = defineEmits<{
  changeChartType: [event: { chartTypeKey: string }]
  changeDimMeasureItems: [event: { items: Ui5P13nDimMeasureItem[] }]
}>()
const chartTypeKey = defineModel<string>('chartTypeKey', { default: '' })
const dimMeasureItems = defineModel<Ui5P13nDimMeasureItem[]>('dimMeasureItems', { default: () => [] })
const messages = useUi5P13nMessages()
const search = ref('')
const selectedOnly = ref(false)

const fields = computed(() => new Map(props.items.map(field => [field.columnKey, field])))
const state = computed(() => new Map(dimMeasureItems.value.map(item => [item.columnKey, item])))
const rows = computed(() => props.items.map((field, index) => ({
  visible: field.visible === true,
  index,
  ...state.value.get(field.columnKey),
  columnKey: field.columnKey,
})).sort((a, b) => Number(b.visible) - Number(a.visible) || (a.index ?? 0) - (b.index ?? 0)))
const filteredRows = computed(() => {
  const needle = search.value.toLocaleLowerCase().trim()
  return rows.value.filter((item) => {
    const field = fields.value.get(item.columnKey)
    return (!selectedOnly.value || item.visible) && [field?.text, field?.tooltip, item.columnKey].some(text => text?.toLocaleLowerCase().includes(needle))
  })
})

function roles(field: Ui5P13nDimMeasureField | undefined) {
  if (field?.roles)
    return [...field.roles]
  return field?.aggregationRole?.toLowerCase() === 'measure'
    ? [{ key: 'axis1', text: 'Axis 1' }, { key: 'axis2', text: 'Axis 2' }]
    : [{ key: 'category', text: 'Category' }, { key: 'series', text: 'Series' }]
}

function updateChartType(key: string) {
  chartTypeKey.value = key
  emit('changeChartType', { chartTypeKey: key })
}

function publish(next: Ui5P13nDimMeasureItem[]) {
  let index = 0
  dimMeasureItems.value = next
    .filter(item => item.visible || state.value.has(item.columnKey))
    .map(item => ({ ...item, index: item.visible ? index++ : undefined }))
  emit('changeDimMeasureItems', { items: dimMeasureItems.value })
}

function updateRow(key: string, change: Partial<Ui5P13nDimMeasureItem>) {
  publish(rows.value.map(row => row.columnKey === key ? { ...row, ...change } : row))
}

function moveRow(key: string, direction: -1 | 1) {
  const visible = filteredRows.value.filter(row => row.visible)
  const index = visible.findIndex(row => row.columnKey === key)
  const target = visible[index + direction]
  if (index < 0 || !target)
    return
  const next = [...rows.value]
  const from = next.findIndex(row => row.columnKey === key)
  const to = next.findIndex(row => row.columnKey === target.columnKey)
  const [row] = next.splice(from, 1)
  next.splice(to, 0, row!)
  publish(next)
}

function getOkPayload(): Ui5P13nDimMeasurePayload {
  return {
    chartTypeKey: chartTypeKey.value,
    dimMeasureItems: rows.value.filter(row => row.visible || state.value.has(row.columnKey)),
  }
}

defineExpose({ getOkPayload, getResetPayload: getOkPayload })
</script>

<template>
  <div>
    <Ui5Toolbar>
      <Ui5Select :model-value="chartTypeKey" :items="availableChartTypes" aria-label="Chart Type" @update:model-value="updateChartType" />
      <Ui5SearchField v-model="search" />
      <Ui5Switch v-model:state="selectedOnly" :tooltip="messages.hideUnselected" />
    </Ui5Toolbar>
    <table class="sapMListTbl" style="width: 100%">
      <thead>
        <tr>
          <th scope="col">
            {{ messages.field }}
          </th>
          <th scope="col">
            Role
          </th>
          <th scope="col">
            <span class="sapUiInvisibleText">Order</span>
          </th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="row in filteredRows" :key="row.columnKey">
          <td>
            <Ui5CheckBox
              :text="fields.get(row.columnKey)?.text ?? row.columnKey"
              :selected="row.visible"
              @update:selected="updateRow(row.columnKey, { visible: $event, role: row.role ?? roles(fields.get(row.columnKey))[0]?.key })"
            />
          </td>
          <td>
            <Ui5Select
              :model-value="row.role"
              :items="roles(fields.get(row.columnKey))"
              :enabled="row.visible"
              :aria-label="`Role for ${fields.get(row.columnKey)?.text ?? row.columnKey}`"
              @update:model-value="updateRow(row.columnKey, { role: $event })"
            />
          </td>
          <td>
            <button type="button" class="sapMBtn" :title="messages.moveUp" :aria-label="messages.moveUp" :disabled="!row.visible" @click="moveRow(row.columnKey, -1)">
              ↑
            </button>
            <button type="button" class="sapMBtn" :title="messages.moveDown" :aria-label="messages.moveDown" :disabled="!row.visible" @click="moveRow(row.columnKey, 1)">
              ↓
            </button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
