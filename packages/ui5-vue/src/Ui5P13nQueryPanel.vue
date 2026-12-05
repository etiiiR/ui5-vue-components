<script setup lang="ts">
import type { Ui5P13nChangeEvent, Ui5P13nPanelItem } from './ui5P13nPanels'
import { computed, reactive, useId, watch } from 'vue'
import { useUi5P13nMessages } from './ui5P13nMessages'
import { Ui5P13nGroupPanelModel, Ui5P13nSortPanelModel } from './ui5P13nPanels'
import Ui5P13nQueryRow from './Ui5P13nQueryRow.vue'

/**
 * sap.m.p13n.QueryPanel (SAPUI5 1.153): `div.sapMP13nQueryPanel` with a List of CustomListItems, one per queried item and
 * a last empty row to add the next one. `kind` selects the SortPanel rows (key ComboBox, ascending / descending segmented
 * button, order text, remove button) or the GroupPanel rows (key ComboBox, remove button). Use Ui5P13nSortPanel /
 * Ui5P13nGroupPanel. The checkbox "show field as column" of the group rows, drag reordering and the sticky header are not rendered.
 */
defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{
  id?: string
  kind?: 'sort' | 'group'
  items?: Ui5P13nPanelItem[]
  queryLimit?: number
  placeholder?: string
}>(), { id: undefined, kind: 'sort', items: () => [], queryLimit: -1, placeholder: undefined })
const emit = defineEmits<{
  'change': [event: Ui5P13nChangeEvent]
  'update:items': [items: Ui5P13nPanelItem[]]
}>()
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-p13n-query-panel-${generatedId}`)
const model = reactive(props.kind === 'sort' ? new Ui5P13nSortPanelModel() : new Ui5P13nGroupPanelModel())
model.queryLimit = props.queryLimit
model.setP13nData(props.items)
model.attachChange((event) => {
  emit('change', event)
  emit('update:items', model.items.map(item => ({ ...item })))
})
watch(() => props.items, (items) => {
  model.queryLimit = props.queryLimit
  model.setP13nData(items)
}, { deep: true })
const sort = computed(() => props.kind === 'sort')
// SAP's p13n.SORT_PLACEHOLDER / p13n.GROUP_PLACEHOLDER texts.
const messages = useUi5P13nMessages()
const comboPlaceholder = computed(() => props.placeholder ?? (sort.value ? messages.value.sortBy : messages.value.groupBy))
function itemOf(key: string) {
  return key ? model.getItemByKey(key) : undefined
}
function onKeyChange(index: number, key: string) {
  if (!key)
    return
  if (model instanceof Ui5P13nSortPanelModel)
    model.selectKey(index, key, false)
  else
    model.selectKey(index, key)
}
function onOrderChange(key: string, order: string) {
  if (model instanceof Ui5P13nSortPanelModel)
    model.changeOrder(key, order === 'descending')
}
/** QueryPanel drag reordering: a queried row (not the empty template row) is dropped on the row whose position it takes (`moveRow`). */
let draggedIndex: number | null = null
function dragRowOf(event: DragEvent) {
  const row = (event.target as HTMLElement | null)?.closest<HTMLElement>('li.sapMCLI')
  const list = row?.parentElement
  return row && list ? [...list.children].indexOf(row) : -1
}
function onDragStart(event: DragEvent) {
  const index = dragRowOf(event)
  draggedIndex = index >= 0 && model.rows[index]?.key ? index : null
  if (draggedIndex !== null && event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', String(draggedIndex))
  }
}
function onDragEnd() {
  draggedIndex = null
}
function onDragOver(event: DragEvent) {
  if (draggedIndex !== null && dragRowOf(event) >= 0)
    event.preventDefault()
}
function onDrop(event: DragEvent) {
  const target = dragRowOf(event)
  if (draggedIndex === null || target < 0)
    return
  event.preventDefault()
  const from = draggedIndex
  draggedIndex = null
  model.moveRow(from, target)
}
function onOrderChangeAt(index: number, order: string) {
  const key = model.rows[index]?.key
  if (key)
    onOrderChange(key, order)
}
function onRemove(index: number) {
  model.removeRow(index)
}
defineExpose({ getP13nData: (onlyActive = false) => model.getP13nData(onlyActive), model })
</script>

<template>
  <div :id="controlId" v-bind="$attrs" role="tabpanel" class="sapMP13nQueryPanel" :class="sort ? 'sapMP13nSortPanel' : 'sapMP13nGroupPanel'" style="height: 100%;" @dragstart="onDragStart" @dragover="onDragOver" @drop="onDrop" @dragend="onDragEnd">
    <div class="sapMFlexBox sapMVBox sapMFlexBoxJustifyStart sapMFlexBoxAlignItemsStretch sapMFlexBoxWrapNoWrap sapMFlexBoxAlignContentStretch sapMFlexBoxBGTransparent">
      <div class="sapMFlexItemAlignAuto sapMFlexBoxBGTransparent sapMFlexItem" style="order: 0; flex: 0 1 auto; min-height: auto; min-width: auto;">
        <div class="sapMList sapMListBGSolid" style="width: 100%;">
          <div role="none" tabindex="-1" class="sapMListDummyArea" />
          <ul role="list" tabindex="0" class="sapMListItems sapMListUl sapMListShowSeparatorsAll sapMListModeNone">
            <li
              v-for="(row, index) in model.rows"
              :key="`${index}-${row.key}`"
              :draggable="Boolean(row.key) || undefined"
              tabindex="-1"
              role="listitem"
              :aria-setsize="model.rows.length"
              :aria-posinset="index + 1"
              class="sapMLIB sapMLIB-CTX sapMLIBShowSeparator sapMLIBTypeActive sapMLIBActionable sapMLIBHoverable sapMLIBFocusable sapMCLI"
            >
              <div class="sapMLIBContent">
                <Ui5P13nQueryRow
                  :kind="kind"
                  :row-key="row.key"
                  :descending="Boolean(itemOf(row.key)?.descending)"
                  :available="model.availableItems(index)"
                  :placeholder="comboPlaceholder"
                  @key-change="onKeyChange(index, $event)"
                  @order-change="onOrderChangeAt(index, $event)"
                  @remove="onRemove(index)"
                />
              </div>
            </li>
          </ul>
          <div role="none" tabindex="0" class="sapMListDummyArea sapMListDummyAreaSticky" />
        </div>
      </div>
    </div>
  </div>
</template>
