<script setup lang="ts">
import type { Ui5P13nChangeColumnsItemsEvent, Ui5P13nColumnsItem, Ui5P13nItem } from './ui5P13n'
import { computed, h, onBeforeUnmount, reactive, ref, toRaw, watch } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5CheckBox from './Ui5CheckBox.vue'
import { Ui5P13nColumnsPanelModel } from './ui5P13n'
import { useUi5P13nMessages } from './ui5P13nMessages'
import { getUi5PlanningCalendarHeaderMessage } from './ui5PlanningCalendarHeaderMessages'
import Ui5SearchField from './Ui5SearchField.vue'
import Ui5Switch from './Ui5Switch.vue'
import Ui5Toolbar from './Ui5Toolbar.vue'

const props = withDefaults(defineProps<{
  id?: string
  items?: Ui5P13nItem[]
  columnsItems?: Ui5P13nColumnsItem[]
  visibleItemsThreshold?: number
}>(), { items: () => [], columnsItems: () => [], visibleItemsThreshold: -1 })
const emit = defineEmits<{
  'changeColumnsItems': [event: Ui5P13nChangeColumnsItemsEvent]
  'update:columnsItems': [items: Ui5P13nColumnsItem[]]
}>()
const messages = useUi5P13nMessages()
const model = reactive(new Ui5P13nColumnsPanelModel())
const search = ref('')
let publishedColumns: Ui5P13nColumnsItem[] | undefined
let searchTimer: ReturnType<typeof setTimeout> | undefined
const allSelected = computed(() => model.visibleItems.length > 0 && model.visibleItems.every(item => item.persistentSelected))
const count = computed(() => `${getUi5PlanningCalendarHeaderMessage('COLUMNSPANEL_SELECT_ALL')} (${model.countOfSelectedItems}/${model.countOfItems})`)
const moveButtons = computed(() => {
  const { up, down } = model.moveEnabled()
  return [
    { direction: 'top', text: messages.value.moveToTop, icon: 'collapse-group', enabled: up },
    { direction: 'up', text: messages.value.moveUp, icon: 'navigation-up-arrow', enabled: up },
    { direction: 'down', text: messages.value.moveDown, icon: 'navigation-down-arrow', enabled: down },
    { direction: 'bottom', text: messages.value.moveToBottom, icon: 'expand-group', enabled: down },
  ] as const
})

watch(() => [props.items, props.columnsItems] as const, ([items, columns], previous) => {
  if (previous?.[0] === items && toRaw(columns) === publishedColumns) {
    publishedColumns = undefined
    return
  }
  publishedColumns = undefined
  model.load(items, columns)
  model.tableItemsChanged = false
}, { immediate: true, deep: true })
watch(() => props.visibleItemsThreshold, threshold => model.visibleItemsThreshold = threshold, { immediate: true })
watch(search, (value) => {
  clearTimeout(searchTimer)
  if (value)
    searchTimer = setTimeout(() => model.setSearchText(value), 300)
  else
    model.setSearchText('')
})
onBeforeUnmount(() => clearTimeout(searchTimer))

function publish(event: Ui5P13nChangeColumnsItemsEvent | null) {
  if (!event)
    return
  const payload = model.changeEvent(props.columnsItems.map(item => item.columnKey))
  model.applyFilters()
  publishedColumns = payload.items
  emit('changeColumnsItems', payload)
  emit('update:columnsItems', payload.items)
}

function MoveButtons() {
  return moveButtons.value.map(button => h(Ui5Button, {
    key: button.direction,
    icon: `sap-icon://${button.icon}`,
    tooltip: button.text,
    enabled: button.enabled,
    type: 'Transparent',
    onPress: () => publish(model.moveMarked(button.direction)),
  }))
}

defineExpose({
  getOkPayload: () => model.getOkPayload(),
  getResetPayload: () => model.getOkPayload(),
  onBeforeNavigationFrom: () => model.onBeforeNavigationFrom(),
})
</script>

<template>
  <div :id="id">
    <Ui5Toolbar>
      <Ui5SearchField v-model="search" />
      <Ui5Switch :state="model.showSelectedOnly" :tooltip="messages.hideUnselected" @update:state="model.setShowSelectedOnly($event)" />
      <MoveButtons />
    </Ui5Toolbar>
    <table class="sapMListTbl" style="width: 100%">
      <thead>
        <tr>
          <th scope="col">
            <Ui5CheckBox :selected="allSelected" :enabled="model.visibleItems.length > 0" :text="count" @update:selected="publish(model.selectAll($event))" />
          </th>
        </tr>
      </thead>
      <tbody>
        <tr
          v-for="item in model.visibleItems"
          :key="item.columnKey"
          :class="{ sapMLIBSelected: model.markedColumnKey === item.columnKey }"
          tabindex="0"
          @focusin="model.markedColumnKey = item.columnKey"
          @click="model.markedColumnKey = item.columnKey"
        >
          <td>
            <Ui5CheckBox :text="item.text" :tooltip="item.tooltip" :selected="item.persistentSelected" @update:selected="publish(model.setSelected(item.columnKey, $event))" />
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
