<script setup lang="ts">
import type { Ui5ComboBoxItem } from './ui5ComboBoxBase'
import type { Ui5ValueState } from './ui5InputBase'
import type { Ui5ListEvent, Ui5ListPublicApi } from './ui5List'
import { computed, ref, watch } from 'vue'
import Ui5Bar from './Ui5Bar.vue'
import Ui5Button from './Ui5Button.vue'
import Ui5CheckBox from './Ui5CheckBox.vue'
import { getUi5ComboBoxCloseButtonText } from './ui5ComboBoxMessages'
import { getUi5DeviceSystem } from './ui5DocumentEnvironment'
import Ui5Input from './Ui5Input.vue'
import Ui5List from './Ui5List.vue'
import { getUi5MultiComboBoxMessage } from './ui5MultiComboBoxMessages'
import Ui5ResponsivePopover from './Ui5ResponsivePopover.vue'
import Ui5StandardListItem from './Ui5StandardListItem.vue'
import Ui5Title from './Ui5Title.vue'
import Ui5ToggleButton from './Ui5ToggleButton.vue'
import Ui5Toolbar from './Ui5Toolbar.vue'
import { getUi5ValueStateMessage } from './ui5ValueStateMessages'
import { readMultiComboBoxItem as read } from './useUi5MultiComboBoxSelection'

const props = defineProps<{
  id: string
  title?: string
  formattedValueStateText?: string | null
  open: boolean
  anchor: HTMLElement | null
  width: number
  query: string
  highlightQuery: string
  valueState: Ui5ValueState
  valueStateText: string | null
  showValueStateMessage: boolean
  maxHeight?: string | null
  items: Ui5ComboBoxItem[]
  selectedItems: Ui5ComboBoxItem[]
  itemId: (item: Ui5ComboBoxItem) => string
  showSelectAll: boolean
  showSecondaryValues: boolean
  allSelected: boolean
  totalCount: number
}>()
const emit = defineEmits<{
  'update:open': [open: boolean]
  'select': [item: Ui5ComboBoxItem, selected: boolean]
  'selectAll': []
  'queryChange': [value: string, event?: Event]
  'cancel': []
  'afterClose': []
}>()
const phone = typeof navigator !== 'undefined' && getUi5DeviceSystem(navigator.userAgent) === 'phone'
const actionIcons = { close: 'sap-icon://decline', selected: 'sap-icon://multiselect-all' }
const selectedOnly = ref(false)
watch(() => props.open, () => selectedOnly.value = false)
const listItems = computed(() => selectedOnly.value ? props.items.filter(item => props.selectedItems.includes(item)) : props.items)
const list = ref<Ui5ListPublicApi | null>(null)
watch(list, value => value?.applyAriaRole('listbox'), { flush: 'post' })
const selectedIds = computed(() => props.selectedItems.map(props.itemId))
const showStateHeader = computed(() => props.showValueStateMessage && props.valueState !== 'None')
const stateMessage = computed(() => props.formattedValueStateText || props.valueStateText || getUi5ValueStateMessage(props.valueState))
const selectAllText = computed(() => getUi5MultiComboBoxMessage('MULTICOMBOBOX_SELECT_ALL_CHECKBOX', [props.selectedItems.length, props.totalCount]))
function titleParts(item: Ui5ComboBoxItem) {
  const text = String(read(item, 'text') ?? '')
  const value = props.highlightQuery.toLowerCase()
  if (!value)
    return [{ text, matched: false }]
  const parts: Array<{ text: string, matched: boolean }> = []
  let cursor = 0
  while (cursor < text.length) {
    const index = text.toLowerCase().indexOf(value, cursor)
    if (index < 0) {
      parts.push({ text: text.slice(cursor), matched: false })
      break
    }
    parts.push({ text: text.slice(cursor, index), matched: false }, { text: text.slice(index, index + value.length), matched: true })
    cursor = index + value.length
  }
  return parts
}
function onSelectionChange(event: Ui5ListEvent) {
  const { listItem, selected } = event.getParameters() as { listItem: { getId: () => string }, selected: boolean }
  const item = props.items.find(item => props.itemId(item) === listItem.getId())
  if (item)
    emit('select', item, selected)
}
defineExpose({
  focusFirstItem: () => {
    const root = list.value?.getDomRef()
    const target = root?.querySelector<HTMLElement>(props.showSelectAll ? '[role="checkbox"]' : '[role="option"]')
    target?.focus()
  },
})
</script>

<template>
  <Ui5ResponsivePopover
    :id="id"
    :open="open"
    :open-by="anchor"
    :show-arrow="false"
    :show-header="phone || showStateHeader"
    :show-close-button="false"
    :offset-x="1"
    :horizontal-scrolling="false"
    :content-width="`${width}px`"
    :max-height="maxHeight || undefined"
    :initial-focus="phone ? `${id}-input-inner` : anchor?.querySelector('input') ?? null"
    placement="Vertical"
    :class="{ sapMDialogPhone: phone }"
    class="sapMSuggestionsPopover sapMComboBoxBasePicker sapMMultiComboBoxPicker sapMMultiComboBoxPicker-CTX sapUiNoContentPadding ui5-multicombobox-picker"
    @update:open="emit('update:open', $event)"
    @after-close="emit('afterClose')"
  >
    <template v-if="phone" #customHeader>
      <Ui5Bar title-alignment="Auto" class="sapMHeader-CTX">
        <template #middle>
          <Ui5Title :text="title || getUi5MultiComboBoxMessage('COMBOBOX_PICKER_TITLE')" level="H1" />
        </template>
        <template #right>
          <Ui5Button :icon="actionIcons.close" @press="emit('cancel')" />
        </template>
      </Ui5Bar>
    </template>
    <template v-if="!phone && showStateHeader" #header>
      <div class="sapMValueStateHeaderRoot sapMIBar-CTX" :class="`sapMValueStateHeader${valueState}`" style="width:100%">
        <span :id="`${id}-valueState`" class="sapMValueStateHeaderText"><slot name="valueState">{{ stateMessage }}</slot></span>
      </div>
    </template>
    <template v-if="phone" #subHeader>
      <Ui5Toolbar height="100%" class="sapMIBar-CTX sapMSubHeader-CTX">
        <Ui5Input :id="`${id}-input`" class="sapMTBShrinkItem" width="100%" :value="query || highlightQuery" :value-state="valueState" :show-value-state-message="false" @input="(value, event) => emit('queryChange', value, event)" />
        <Ui5ToggleButton :icon="actionIcons.selected" :tooltip="getUi5MultiComboBoxMessage('SHOW_SELECTED_BUTTON')" :enabled="false" :pressed="selectedOnly" @update:pressed="selectedOnly = $event" />
      </Ui5Toolbar>
    </template>
    <template v-if="phone" #beginButton>
      <Ui5Button :text="getUi5ComboBoxCloseButtonText()" @press="emit('update:open', false)" />
    </template>
    <div v-if="phone && showStateHeader" class="sapMValueStateHeaderRoot" :class="`sapMValueStateHeader${valueState}`">
      <span :id="`${id}-valueState`" class="sapMValueStateHeaderText"><slot name="valueState">{{ stateMessage }}</slot></span>
    </div>
    <Ui5List :id="`${id}-list`" ref="list" mode="MultiSelect" show-separators="None" :selected-keys="selectedIds" include-item-in-selection :sticky="showSelectAll ? ['HeaderToolbar'] : []" @selection-change="onSelectionChange">
      <template v-if="showSelectAll" #headerToolbar>
        <Ui5Toolbar design="Transparent" class="sapMMultiComboBoxSelectAll sapMListHdr sapMListHdrTBar sapMTBHeader-CTX">
          <Ui5CheckBox :selected="allSelected" :text="selectAllText" @select="emit('selectAll')" />
        </Ui5Toolbar>
      </template>
      <template #itemControls>
        <Ui5StandardListItem
          v-for="item in listItems"
          :id="itemId(item)"
          :key="itemId(item)"
          :title="String(read(item, 'text') ?? '')"
          :info="showSecondaryValues ? String(read(item, 'additionalText') ?? '') : ''"
          :selected="selectedIds.includes(itemId(item))"
          wrapping
          :wrap-char-limit="10000"
          type="Active"
          class="sapMComboBoxBaseListItem sapMMultiComboBoxItem"
          :class="{ sapMMultiComboBoxItemSelected: !phone && selectedIds.includes(itemId(item)) }"
        >
          <template #title>
            <span :id="`${itemId(item)}-titleText`" aria-live="polite"><template v-for="(part, index) in titleParts(item)" :key="index"><span v-if="part.matched" class="sapMInputHighlight">{{ part.text }}</span><template v-else>{{ part.text }}</template></template></span>
          </template>
          <template #beforeContent>
            <div class="sapMCb sapMLIBSelectM" role="presentation">
              <div class="sapMCbBg sapMCbActiveStateOff sapMCbMark" :class="{ sapMCbHoverable: !phone, sapMCbMarkChecked: selectedIds.includes(itemId(item)) }" />
            </div>
          </template>
        </Ui5StandardListItem>
      </template>
    </Ui5List>
  </Ui5ResponsivePopover>
</template>

<style>
.sapMMultiComboBoxPicker .sapMCb {
  font-weight: normal;
}
</style>
