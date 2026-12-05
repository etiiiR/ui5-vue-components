<script setup lang="ts">
import type {
  Ui5TabContainerBackgroundDesign,
  Ui5TabContainerEvent,
  Ui5TabContainerItem,
  Ui5TabContainerProps,
  Ui5TabContainerPublicApi,
} from './ui5TabContainer'
import { computed, getCurrentInstance, ref, useId, watch } from 'vue'
import Ui5Button from './Ui5Button.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { createUi5ControlStyleClassApi } from './ui5ControlStyleClassApi'
import { sapIconRegistry } from './ui5IconRegistry'
import { ui5TabContainerMetadata } from './ui5TabContainerMetadata'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5TabContainerProps>(), {
  items: () => [],
  selectedItem: null,
  showAddNewButton: false,
  backgroundDesign: 'List',
  visible: true,
})
const emit = defineEmits<{
  'update:items': [value: Ui5TabContainerItem[]]
  'update:selectedItem': [value: Ui5TabContainerItem | null]
  'update:showAddNewButton': [value: boolean]
  'update:backgroundDesign': [value: Ui5TabContainerBackgroundDesign]
  'itemSelect': [event: Ui5TabContainerEvent]
  'itemClose': [event: Ui5TabContainerEvent]
  'addNewButtonPress': [event: Ui5TabContainerEvent]
}>()
const id = props.id || `ui5-tab-container-${useId()}`
const root = ref<HTMLElement | null>(null)
const styleClasses = ref<string[]>([])
const items = ref([...props.items])
const selected = ref<Ui5TabContainerItem | null>(null)
const showAddButton = ref(props.showAddNewButton)
const currentBackground = ref(props.backgroundDesign)
let api!: Ui5TabContainerPublicApi
watch(
  () => props.items ?? [],
  (value) => {
    items.value = [...value]
    if (!items.value.includes(selected.value as Ui5TabContainerItem))
      select(items.value[0] ?? null, false)
  },
  { deep: true },
)
watch(
  () => props.selectedItem,
  (value) => {
    selected.value = resolve(value)
  },
)
watch(
  () => props.showAddNewButton,
  value => (showAddButton.value = value),
)
watch(
  () => props.backgroundDesign,
  value => (currentBackground.value = value),
)
watch(
  items,
  (value) => {
    if (value.length && !value.includes(selected.value as Ui5TabContainerItem))
      select(value[0], false)
  },
  { deep: true },
)
function resolve(
  item: Ui5TabContainerProps['selectedItem'],
): Ui5TabContainerItem | null {
  if (!item)
    return null
  return typeof item === 'string'
    ? (items.value.find(entry => entry.id === item || entry.key === item)
      ?? null)
    : (items.value.find(
        entry =>
          entry === item
          || (!!item.id && entry.id === item.id)
          || (!!item.key && entry.key === item.key),
      ) ?? null)
}
selected.value = resolve(props.selectedItem) ?? items.value[0] ?? null
function fire(
  name: 'itemSelect' | 'itemClose' | 'addNewButtonPress',
  parameters: Record<string, unknown> = {},
) {
  const eventName = name
  let prevented = false
  const event: Ui5TabContainerEvent = {
    type: eventName,
    target: api,
    parameters: Object.freeze(parameters),
    getId: () => eventName,
    getSource: () => api,
    getParameters: () => event.parameters,
    preventDefault: () => { prevented = name !== 'addNewButtonPress' },
    isDefaultPrevented: () => prevented,
  }
  if (name === 'itemSelect')
    emit('itemSelect', event)
  else if (name === 'itemClose')
    emit('itemClose', event)
  else
    emit('addNewButtonPress', event)
  return event
}
function select(item: Ui5TabContainerItem | null, shouldEmit = true) {
  if (item && !items.value.includes(item))
    return api
  if (selected.value === item)
    return api
  // TabContainer#setSelectedItem: a prevented itemSelect keeps the current selection.
  if (item && shouldEmit && fire('itemSelect', { item }).isDefaultPrevented())
    return api
  selected.value = item
  emit('update:selectedItem', item)
  return api
}
function addItem(item: Ui5TabContainerItem) {
  items.value.push(item)
  emit('update:items', [...items.value])
  if (!selected.value)
    select(item)
  return api
}
function insertItem(item: Ui5TabContainerItem, index: number) {
  items.value.splice(Math.max(0, Math.min(index, items.value.length)), 0, item)
  emit('update:items', [...items.value])
  if (!selected.value)
    select(item)
  return api
}
function removeItem(value: Ui5TabContainerItem | number | string) {
  const index
    = typeof value === 'number'
      ? value
      : typeof value === 'string'
        ? items.value.findIndex(
            item => item.id === value || item.key === value,
          )
        : items.value.indexOf(value)
  if (index < 0 || index >= items.value.length)
    return null
  const [removed] = items.value.splice(index, 1)
  emit('update:items', [...items.value])
  if (removed === selected.value)
    select(items.value[Math.min(index, items.value.length - 1)] ?? null)
  return removed ?? null
}
function removeAllItems() {
  const removed = [...items.value]
  items.value = []
  selected.value = null
  emit('update:items', [])
  emit('update:selectedItem', null)
  return removed
}
function close(item: Ui5TabContainerItem) {
  // TabContainer itemClose handler: the item is removed only when the event is not prevented.
  if (!fire('itemClose', { item }).isDefaultPrevented())
    removeItem(item)
}
/** The close Button press bubbles to its sapMTSItemCloseBtnCnt wrapper; clicks beside the button do nothing. */
function onCloseClick(event: MouseEvent, item: Ui5TabContainerItem) {
  if (event.target instanceof Element && event.target.closest('.sapMTabStripSelectListItemCloseBtn'))
    close(item)
}
/** sap.ui.core.delegate.ItemNavigation on the tabs container: arrows/Home/End move focus, Enter/Space selects. */
const focusIndex = ref(0)
function focusTab(index: number) {
  focusIndex.value = index
  root.value?.querySelector<HTMLElement>(`[data-tab-index="${index}"]`)?.focus()
}
function onTabsFocusin(event: FocusEvent) {
  if (event.target === event.currentTarget)
    focusTab(Math.max(0, items.value.indexOf(selected.value as Ui5TabContainerItem)))
}
function onTabKeydown(event: KeyboardEvent, index: number) {
  const item = items.value[index]
  if ((event.key === 'Enter' || event.key === ' ') && item) {
    event.preventDefault()
    select(item)
    return
  }
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight' && event.key !== 'ArrowUp' && event.key !== 'ArrowDown' && event.key !== 'Home' && event.key !== 'End')
    return
  event.preventDefault()
  const last = items.value.length - 1
  const forward = event.key === 'ArrowRight' || event.key === 'ArrowDown'
  focusTab(event.key === 'Home' ? 0 : event.key === 'End' ? last : Math.min(last, Math.max(0, index + (forward ? 1 : -1))))
}
function setShowAddNewButton(value: boolean) {
  showAddButton.value = value
  emit('update:showAddNewButton', value)
  return api
}
function setBackgroundDesign(value: Ui5TabContainerBackgroundDesign) {
  currentBackground.value = value
  emit('update:backgroundDesign', value)
  return api
}
const styleClassApi = createUi5ControlStyleClassApi(
  () => styleClasses.value,
  value => (styleClasses.value = value),
  () => root.value,
  () => api,
)
api = {
  getId: () => id,
  getDomRef: () => root.value,
  getFocusDomRef: () => root.value,
  getMetadata: () => ui5TabContainerMetadata,
  isA: name => ui5TabContainerMetadata.isA(name),
  getItems: () => [...items.value],
  addItem,
  insertItem,
  removeItem,
  removeAllItems,
  destroyItems: () => {
    removeAllItems()
    return api
  },
  getSelectedItem: () => selected.value,
  setSelectedItem: value => select(resolve(value)),
  getShowAddNewButton: () => showAddButton.value,
  setShowAddNewButton,
  getBackgroundDesign: () => currentBackground.value,
  setBackgroundDesign,
  ...styleClassApi,
}
defineExpose(withUi5ControlBase(api, ui5TabContainerMetadata, { instance: getCurrentInstance() }))
const selectedContent = computed(() => selected.value?.content)
/** sap.m messagebundle TABSTRIP_ITEM_CLOSE_BTN and TABSTRIP_ADD_NEW_TAB (en). */
const closeText = 'Close'
const addNewTabText = 'Add New Tab'
/** TabStripRenderer.renderItemText: texts longer than TabStripItem.DISPLAY_TEXT_MAX_LENGTH (25) are cut and end with "...". */
function displayText(text = '') {
  return text.length > 25 ? `${text.slice(0, 25)}...` : text
}
function iconGlyph(icon: string) {
  return icon.startsWith('sap-icon://') ? sapIconRegistry[icon.slice('sap-icon://'.length)] : undefined
}
function tabId(item: Ui5TabContainerItem, index: number) {
  return item.id || `${id}-tab-${index}`
}
</script>

<template>
  <div
    v-if="props.visible"
    :id="id"
    ref="root"
    class="sapMTabContainer"
    :class="[{ sapUiShowAddNewButton: showAddButton }, styleClasses]"
    v-bind="$attrs"
  >
    <div class="sapMTabStripContainer">
      <div :id="`${id}--tabstrip`" class="sapMTabStrip sapContrastPlus">
        <div :id="`${id}--tabstrip-leftOverflowButtons`" class="sapMTSLeftOverflowButtons" />
        <div :id="`${id}--tabstrip-tabsContainer`" class="sapMTSTabsContainer sapUiScrollDelegate" tabindex="0" style="overflow: hidden" @focusin="onTabsFocusin">
          <div :id="`${id}--tabstrip-tabs`" role="tablist" class="sapMTSTabs">
            <div
              v-for="(item, index) in items"
              :id="tabId(item, index)"
              :key="item.id || item.key || index"
              :data-tab-index="index"
              class="sapMTabStripItem"
              :class="{ sapMTabStripItemSelected: item === selected, sapMTabStripItemModified: item.modified }"
              role="tab"
              :aria-posinset="index + 1"
              :aria-setsize="items.length"
              :aria-controls="`${id}-content`"
              :aria-selected="item === selected"
              tabindex="-1"
              @click="select(item)"
              @keydown="onTabKeydown($event, index)"
            >
              <!-- TabStripItem#_getImage: ImageHelper icon or image with sapMTabContIcon, decorative when the tab has text. -->
              <span
                v-if="item.icon && iconGlyph(item.icon)"
                :id="`${tabId(item, index)}-img`"
                :data-sap-ui-icon-content="iconGlyph(item.icon)?.content"
                class="sapUiIcon sapMTabContIcon"
                :class="{ sapUiIconMirrorInRTL: !iconGlyph(item.icon)?.suppressMirroring }"
                :title="item.iconTooltip || undefined"
                aria-hidden="true"
                style="font-family: SAP-icons"
              />
              <img v-else-if="item.icon" :id="`${tabId(item, index)}-img`" class="sapMImg sapMTabContIcon" :src="item.icon" :title="item.iconTooltip || undefined" alt="">
              <div class="sapMTSTexts">
                <div :id="`${tabId(item, index)}-label-addText`" class="sapMTabStripItemAddText">
                  {{ displayText(item.additionalText) }}
                </div>
                <div :id="`${tabId(item, index)}-label-text`" class="sapMTabStripItemLabel">
                  {{ displayText(item.name) }}<span v-if="item.modified" :id="`${tabId(item, index)}-label-symbol`" role="presentation" aria-hidden="true" class="sapMTabStripItemModifiedSymbol" />
                </div>
              </div>
              <div class="sapMTSItemCloseBtnCnt" @click.stop="onCloseClick($event, item)">
                <Ui5Button class="sapMTabStripSelectListItemCloseBtn" icon="sap-icon://decline" type="Transparent" :tooltip="closeText" :tab-index="-1" aria-hidden="true" />
              </div>
            </div>
          </div>
        </div>
        <div :id="`${id}--tabstrip-rightOverflowButtons`" class="sapMTSRightOverflowButtons" />
        <div :id="`${id}--tabstrip-touchArea`" class="sapMTSTouchArea">
          <Ui5Button v-if="showAddButton" class="sapMTSAddNewTabBtn" icon="sap-icon://add" type="Transparent" :tooltip="addNewTabText" @press="fire('addNewButtonPress')" />
        </div>
      </div>
    </div>
    <div
      :id="`${id}-containerContent`"
      class="sapMTabContainerContent"
      :class="`sapMTabContainerContent${currentBackground}`"
    >
      <div
        :id="`${id}-content`"
        class="sapMTabContainerInnerContent"
        role="tabpanel"
        :aria-labelledby="selected ? tabId(selected, items.indexOf(selected)) : undefined"
      >
        <slot name="content" :item="selected" :selected-item="selected" />
        <template v-if="typeof selectedContent === 'string'">
          {{ selectedContent }}
        </template>
        <component :is="selectedContent" v-else-if="selectedContent" />
        <slot v-else />
      </div>
    </div>
  </div>
</template>

<style>
/* The sap.m theme styles the TabStrip and TabContainer; only the Vue host sizing is ours. */
.sapMTabContainer {
  min-width: 0;
}
</style>
