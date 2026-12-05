<script setup lang="ts">
import type { Ui5P13nChangeEvent, Ui5P13nPanelItem } from './ui5P13nPanels'
import { computed, inject, onBeforeUnmount, reactive, useId, watch } from 'vue'
import Ui5Button from './Ui5Button.vue'
import { useUi5P13nMessages } from './ui5P13nMessages'
import { ui5P13nPopupContextKey, Ui5P13nSelectionPanelModel } from './ui5P13nPanels'
import Ui5ResponsiveTable from './Ui5ResponsiveTable.vue'
import Ui5SearchField from './Ui5SearchField.vue'
import Ui5Switch from './Ui5Switch.vue'
import Ui5Toolbar from './Ui5Toolbar.vue'

/**
 * sap.m.p13n.SelectionPanel (SAPUI5 1.153): a `div.sapMSelectionPanel` with a multi-select responsive table (Field column,
 * a "clear all" header in the selection column, draggable rows for reordering). The state lives in Ui5P13nSelectionPanelModel;
 * `items` is the P13n data (name, label, visible), `change` fires like BasePanel#change (Add, Remove, Move, SelectAll,
 * DeselectAll, RangeSelect). The search field, the "show selected" switch and the move buttons of the panel header are not rendered.
 */
defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<{
  id?: string
  items?: Ui5P13nPanelItem[]
  fieldColumn?: string
  activeColumn?: string
  enableReorder?: boolean
  /** The toolbar with the search field and the "Hide (All) Unselected" switch. */
  showHeader?: boolean
  /** The "(selected/total)" count in the field column header. */
  enableCount?: boolean
  /** Opt-in move buttons (to top, up, down, to bottom) for the focused row in the header toolbar. */
  showMoveButtons?: boolean
}>(), { id: undefined, items: () => [], fieldColumn: undefined, activeColumn: '', enableReorder: true, showHeader: false, enableCount: false, showMoveButtons: false })
const emit = defineEmits<{
  'change': [event: Ui5P13nChangeEvent]
  'update:items': [items: Ui5P13nPanelItem[]]
}>()
const messages = useUi5P13nMessages()
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-p13n-selection-panel-${generatedId}`)
const model = reactive(new Ui5P13nSelectionPanelModel())
model.setP13nData(props.items)
model.attachChange((event) => {
  emit('change', event)
  emit('update:items', model.items.map(item => ({ ...item })))
})
watch(() => props.items, items => model.setP13nData(items), { deep: true })
const popup = inject(ui5P13nPopupContextKey, null)
const unregisterPanel = popup?.registerPanel({ onReset: () => model.onReset() })
onBeforeUnmount(() => unregisterPanel?.())
const rows = computed(() => model.visibleItems.map(item => ({ id: item.name, name: item.name, label: item.label })))
const selectedKeys = computed(() => model.visibleItems.filter(item => item.visible).map(item => item.name))
const fieldHeader = computed(() => {
  const label = props.fieldColumn ?? messages.value.field
  return props.enableCount ? `${label} (${model.selectedCount}/${model.visibleItems.length})` : label
})
const columns = computed(() => [{ key: 'label', header: fieldHeader.value }, { key: 'filler', header: props.activeColumn, width: '30%', hAlign: 'Center' as const }])
/** BasePanel drag reordering (DragDropInfo on the table items): the dragged row is dropped on the row whose index it takes. */
let draggedName: string | null = null
function rowOf(event: DragEvent) {
  return (event.target as HTMLElement | null)?.closest<HTMLElement>('tbody tr[data-list-index]') ?? null
}
function onDragStart(event: DragEvent) {
  const row = rowOf(event)
  const index = Number(row?.dataset.listIndex)
  draggedName = row && Number.isInteger(index) ? model.visibleItems[index]?.name ?? null : null
  if (draggedName && event.dataTransfer) {
    event.dataTransfer.effectAllowed = 'move'
    event.dataTransfer.setData('text/plain', draggedName)
  }
}
function onDragEnd() {
  draggedName = null
}
function onDragOver(event: DragEvent) {
  if (props.enableReorder && draggedName && rowOf(event))
    event.preventDefault()
}
function onDrop(event: DragEvent) {
  const row = rowOf(event)
  if (!props.enableReorder || !draggedName || !row)
    return
  event.preventDefault()
  const name = draggedName
  draggedName = null
  model.moveItem(name, Number(row.dataset.listIndex))
}
/** The row a click or focus selected is the one the move buttons act on (BasePanel#_moveSelectedItem). */
function onRowFocus(event: Event) {
  const row = (event.target as HTMLElement | null)?.closest<HTMLElement>('tbody tr[data-list-index]')
  const index = Number(row?.dataset.listIndex)
  const name = row && Number.isInteger(index) ? model.visibleItems[index]?.name : undefined
  if (name)
    model.selectedName = name
}
const moveEnabled = computed(() => model.moveButtonsEnabled())
function moveSelected(target: 'Up' | 'Down' | 'Top' | 'Bottom') {
  if (target === 'Top')
    model.moveSelected(0)
  else if (target === 'Bottom')
    model.moveSelected(model.visibleItems.length - 1)
  else
    model.moveSelected(target)
}
function onSearch(value: string) {
  model.searchText = value ?? ''
}
function onShowSelected(value: boolean) {
  model.showSelectedOnly = value
}
function onSelectedKeys(keys: string[]) {
  const before = new Set(selectedKeys.value)
  const after = new Set(keys)
  const added = [...after].filter(key => !before.has(key))
  const removed = [...before].filter(key => !after.has(key))
  if (added.length)
    model.selectionChange(added, true, { selectAll: added.length === model.visibleItems.length && added.length > 1 })
  if (removed.length)
    model.selectionChange(removed, false)
}
defineExpose({ getSelectedFields: () => model.getSelectedFields(), getP13nData: (onlyActive = false) => model.getP13nData(onlyActive), model })
</script>

<template>
  <div :id="controlId" v-bind="$attrs" role="tabpanel" class="sapMSelectionPanel SelectionPanelHover" style="height: 100%;" @dragstart="onDragStart" @dragover="onDragOver" @drop="onDrop" @dragend="onDragEnd" @click="onRowFocus" @focusin="onRowFocus">
    <div class="sapMFlexBox sapMVBox sapMFlexBoxJustifyStart sapMFlexBoxAlignItemsStretch sapMFlexBoxWrapNoWrap sapMFlexBoxAlignContentStretch sapMFlexBoxBGTransparent">
      <div class="sapMFlexItemAlignAuto sapMFlexBoxBGTransparent sapMFlexItem" style="order: 0; flex: 0 1 auto; min-height: auto; min-width: auto;">
        <Ui5ResponsiveTable
          :id="`${controlId}-table`"
          :rows="rows"
          :columns="columns"
          row-key="id"
          mode="MultiSelect"
          :selected-keys="selectedKeys"
          :drag-drop-config="enableReorder ? [{ sourceAggregation: 'items' }] : []"
          @update:selected-keys="onSelectedKeys"
        >
          <template v-if="showHeader" #headerToolbar>
            <Ui5Toolbar :id="`${controlId}-header`" class="sapMListHdr sapMListHdrTBar sapMTBHeader-CTX">
              <Ui5SearchField :id="`${controlId}-search`" width="100%" class="sapMTBShrinkItem" style="max-width: 16rem;" @live-change="onSearch($event.newValue)" @search="onSearch($event.query ?? '')" />
              <span class="sapMTBSpacer sapMTBSpacerFlex sapMBarChild" />
              <div class="sapMFlexBox sapMHBox sapMFlexBoxJustifyStart sapMFlexBoxAlignItemsCenter sapMFlexBoxWrapNoWrap sapMFlexBoxAlignContentStretch sapMFlexBoxBGTransparent sapMSelectionPanelFiltersContainer sapMBarChild" style="column-gap: 0.5rem;">
                <div class="sapMFlexItemAlignAuto sapMFlexBoxBGTransparent sapMFlexItem" style="order: 0; flex: 0 1 auto; min-height: auto; min-width: auto;">
                  <span :id="`${controlId}-showSelectedLabel`" class="sapMLabel sapMLabelMaxWidth sapMSelectionPanelFilters" style="text-align: left;">
                    <div class="sapMLabelInner" style="justify-content: flex-start;">
                      <span class="sapMLabelTextWrapper"><bdi class="sapUiSelectable">{{ messages.hideUnselected }}</bdi></span><span data-colon=":" class="sapMLabelColonAndRequired" />
                    </div>
                  </span>
                </div>
                <div class="sapMFlexItemAlignAuto sapMFlexBoxBGTransparent sapMFlexItem" style="order: 0; flex: 0 1 auto; min-height: auto; min-width: auto;">
                  <Ui5Switch :id="`${controlId}-showSelected`" :state="model.showSelectedOnly" :aria-labelled-by="[`${controlId}-showSelectedLabel`]" @update:state="onShowSelected" />
                </div>
              </div>
              <template v-if="showMoveButtons">
                <Ui5Button :id="`${controlId}-moveTop`" type="Transparent" icon="sap-icon://collapse-group" :tooltip="messages.moveToTop" :enabled="moveEnabled.up" @press="moveSelected('Top')" />
                <Ui5Button :id="`${controlId}-moveUp`" type="Transparent" icon="sap-icon://slim-arrow-up" :tooltip="messages.moveUp" :enabled="moveEnabled.up" @press="moveSelected('Up')" />
                <Ui5Button :id="`${controlId}-moveDown`" type="Transparent" icon="sap-icon://slim-arrow-down" :tooltip="messages.moveDown" :enabled="moveEnabled.down" @press="moveSelected('Down')" />
                <Ui5Button :id="`${controlId}-moveBottom`" type="Transparent" icon="sap-icon://expand-group" :tooltip="messages.moveToBottom" :enabled="moveEnabled.down" @press="moveSelected('Bottom')" />
              </template>
            </Ui5Toolbar>
          </template>
        </Ui5ResponsiveTable>
      </div>
    </div>
  </div>
</template>
