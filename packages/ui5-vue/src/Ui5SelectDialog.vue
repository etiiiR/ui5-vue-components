<script setup lang="ts">
import type { Ui5ListItem } from './ui5ListBase'
import type { Ui5SearchFieldSearchEvent } from './ui5SearchField'
import type { Ui5SelectDialogEvent, Ui5SelectDialogProps, Ui5SelectDialogPublicApi } from './ui5SelectDialog'
import type { Ui5SelectDialogBaseEvent, Ui5SelectDialogInitialFocus } from './ui5SelectDialogBase'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed, getCurrentInstance, nextTick, ref, useId, watch } from 'vue'
import Ui5Bar from './Ui5Bar.vue'
import Ui5Button from './Ui5Button.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { isUi5MobileDevice, isUi5PhoneDevice } from './ui5Device'
import Ui5Dialog from './Ui5Dialog.vue'
import { Ui5IBarContextProvider } from './ui5IBarContext'
import Ui5List from './Ui5List.vue'
import { getUi5SapMMessage } from './ui5ObjectStatusLocale'
import Ui5SearchField from './Ui5SearchField.vue'
import { createUi5SelectDialogBaseController, createUi5SelectDialogBaseTextHelpers } from './ui5SelectDialogBase'
import { getUi5SelectDialogBaseMessage } from './ui5SelectDialogBaseMessages'
import { ui5SelectDialogMetadata } from './ui5SelectDialogMetadata'
import Ui5Text from './Ui5Text.vue'
import Ui5Title from './Ui5Title.vue'
import Ui5Toolbar from './Ui5Toolbar.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5SelectDialogProps>(), {
  open: false,
  initialFocus: 'List',
  title: null,
  noDataText: null,
  multiSelect: false,
  growingThreshold: null,
  growing: true,
  contentWidth: null,
  rememberSelections: false,
  contentHeight: null,
  showClearButton: false,
  confirmButtonText: null,
  draggable: false,
  resizable: false,
  titleAlignment: 'Auto',
  searchPlaceholder: null,
  items: () => [],
  selectedKeys: () => [],
})
const emit = defineEmits<{
  'update:open': [value: boolean]
  'update:initialFocus': [value: Ui5SelectDialogInitialFocus]
  'update:title': [value: string | null]
  'update:noDataText': [value: string | null]
  'update:multiSelect': [value: boolean]
  'update:growingThreshold': [value: number | null]
  'update:growing': [value: boolean]
  'update:contentWidth': [value: string | null]
  'update:rememberSelections': [value: boolean]
  'update:contentHeight': [value: string | null]
  'update:showClearButton': [value: boolean]
  'update:confirmButtonText': [value: string | null]
  'update:draggable': [value: boolean]
  'update:resizable': [value: boolean]
  'update:titleAlignment': [value: Ui5SelectDialogProps['titleAlignment']]
  'update:searchPlaceholder': [value: string | null]
  'update:items': [value: Ui5ListItem[]]
  'update:selectedKeys': [value: string[]]
  'confirm': [event: Ui5SelectDialogEvent<{ selectedItem: Ui5ListItem | null, selectedItems: Ui5ListItem[], selectedContexts: unknown[] }>]
  'search': [event: Ui5SelectDialogEvent<{ value: string, itemsBinding: undefined, clearButtonPressed: boolean }>]
  'liveChange': [event: Ui5SelectDialogEvent<{ value: string, itemsBinding: undefined }>]
  'cancel': [event: Ui5SelectDialogEvent<Record<string, never>>]
  'selectionChange': [event: Ui5SelectDialogEvent<Record<string, unknown>>]
  'updateStarted': [event: Ui5SelectDialogEvent<Record<string, unknown>>]
  'updateFinished': [event: Ui5SelectDialogEvent<Record<string, unknown>>]
  'beforeOpen': [event: unknown]
  'afterOpen': [event: unknown]
  'beforeClose': [event: unknown]
  'afterClose': [event: unknown]
}>()
// Dynamic dispatch for event names computed at runtime (typed emit cannot express a union name).
const emitDynamic = emit as unknown as (event: string, ...args: unknown[]) => void

const generatedId = useId()
const id = props.id || `ui5-select-dialog-${generatedId}`
const dialogId = `${id}-dialog`
const searchFieldId = `${id}-searchField`
const listId = `${id}-list`
const listLabelId = `${id}-list-label`
const searchLabelId = `${id}-search-label`
const titleId = `${id}-dialog-title`
// SelectDialog#init: stretch on Device.system.phone, draggable/resizable only on Device.system.desktop.
const hasNavigator = typeof navigator !== 'undefined'
const isPhone = hasNavigator && isUi5PhoneDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints > 0)
const isDesktop = !hasNavigator || !isUi5MobileDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints > 0)
const selectionDescriptionId = `${id}-selection-description`
const textHelpers = createUi5SelectDialogBaseTextHelpers(listLabelId, getUi5SelectDialogBaseMessage('SELECTDIALOGBASE_LISTLABEL'), selectionDescriptionId)
const openState = ref(props.open)
const items = ref([...props.items])
const selectedKeys = ref([...props.selectedKeys])
const searchValue = ref('')
const filterValue = ref('')
const list = ref<InstanceType<typeof Ui5List> | null>(null)
const searchField = ref<InstanceType<typeof Ui5SearchField> | null>(null)
const localeLanguage = useUi5LocaleLanguage()
const defaultNoDataText = computed(() => getUi5SapMMessage(localeLanguage.value, 'LIST_NO_DATA'))
const searchPlaceholder = computed(() => props.searchPlaceholder || getUi5SelectDialogBaseMessage('SELECTDIALOG_SEARCH'))
const filteredItems = computed(() => {
  const query = filterValue.value.trim().toLocaleLowerCase()
  if (props.externalSearch || !query)
    return items.value
  return items.value.filter(item => `${item.title ?? ''} ${item.description ?? ''}`.toLocaleLowerCase().includes(query))
})
// SelectDialog#_updateSelectionIndicator: TABLESELECTDIALOG_SELECTEDITEMS(_SR) for the info toolbar and the dialog description.
const selectionDescription = computed(() => selectedKeys.value.length ? getUi5SelectDialogBaseMessage('TABLESELECTDIALOG_SELECTEDITEMS_SR', selectedKeys.value.length) : '')
const selectionIndicatorText = computed(() => getUi5SelectDialogBaseMessage('TABLESELECTDIALOG_SELECTEDITEMS', selectedKeys.value.length))
const dialogDescribedBy = computed(() => selectionDescription.value ? [selectionDescriptionId] : [])
const initialFocusId = computed(() => props.initialFocus === 'SearchField' ? searchFieldId : `${listId}-listUl`)
let api!: Ui5SelectDialogPublicApi
let closeIntent: 'confirm' | 'cancel' | 'external' | null = null
let selectionAtOpen = [...selectedKeys.value]
let liveSearchTimer: ReturnType<typeof setTimeout> | undefined

watch(() => props.open, (value) => {
  if (value)
    show()
  else
    close()
})
watch(() => props.items, value => items.value = [...value])
watch(() => props.selectedKeys, value => selectedKeys.value = [...value])
const baseApi = createUi5SelectDialogBaseController({
  id,
  initialFocus: props.initialFocus,
  getDialog: () => ({
    getContent: () => [searchField.value, list.value],
    getAriaDescribedBy: () => dialogDescribedBy.value,
    addAriaDescribedBy: () => undefined,
    removeAriaDescribedBy: () => undefined,
  }),
  getSearchField: () => searchField.value,
  getSelectionIndicatorText: () => selectionDescription.value,
  getSelectionIndicatorTextId: () => selectionDescriptionId,
  emit: (type, event) => emitDynamic(type, makeBaseEvent(event)),
  emitInitialFocus: value => emit('update:initialFocus', value),
  getEventSource: () => api,
})
watch(() => props.initialFocus, value => baseApi.setInitialFocus(value))

function makeEvent<T extends Record<string, unknown>>(type: Ui5SelectDialogEvent['type'], parameters: T): Ui5SelectDialogEvent<T> {
  const payload = Object.freeze({ ...parameters })
  return {
    type,
    target: api,
    parameters: payload,
    getId: () => type,
    getSource: () => api,
    getParameter: name => payload[name],
    getParameters: () => payload,
  }
}
function makeBaseEvent(event: Ui5SelectDialogBaseEvent): Ui5SelectDialogEvent {
  const type = event.type as Ui5SelectDialogEvent['type']
  const parameters = event.parameters
  return {
    type,
    target: api,
    parameters,
    getId: () => type,
    getSource: () => api,
    getParameter: name => parameters[name],
    getParameters: () => parameters,
  }
}
function setOpen(value: boolean) {
  openState.value = value
  emit('update:open', value)
  return api
}
function show(search = '') {
  closeIntent = null
  searchValue.value = search
  filterValue.value = search
  selectionAtOpen = [...selectedKeys.value]
  baseApi.updateDialogAriaDescribedBy()
  setOpen(true)
  void nextTick(() => {
    if (props.initialFocus === 'SearchField')
      searchField.value?.focus()
    else
      list.value?.getFocusDomRef()?.focus()
  })
  return api
}
function close() {
  if (!openState.value)
    return api
  closeIntent = 'external'
  return setOpen(false)
}
function finishConfirm() {
  const selected = items.value.filter(item => selectedKeys.value.includes(item.id))
  emit('confirm', makeEvent('confirm', {
    selectedItem: selected[0] ?? null,
    selectedItems: selected,
    selectedContexts: [],
  }))
  if (!props.rememberSelections)
    updateSelectedKeys([])
}
function onDialogUpdateOpen(value: boolean) {
  if (value === openState.value)
    return
  if (!value && openState.value && !closeIntent)
    closeIntent = 'cancel'
  openState.value = value
  emit('update:open', value)
}
function onDialogAfterClose(event: unknown) {
  emit('afterClose', event)
  const intent = closeIntent
  closeIntent = null
  if (intent === 'confirm') {
    finishConfirm()
  }
  else if (intent === 'cancel') {
    updateSelectedKeys([...selectionAtOpen])
    emit('cancel', makeEvent('cancel', {}))
  }
}
function cancel() {
  closeIntent = 'cancel'
  setOpen(false)
}
function confirm() {
  closeIntent = 'confirm'
  setOpen(false)
}
function updateSelectedKeys(keys: string[]) {
  selectedKeys.value = [...new Set(keys)]
  emit('update:selectedKeys', [...selectedKeys.value])
}
function onListSelectedKeys(keys: string[]) {
  if (props.externalSearch && props.multiSelect) {
    const visible = new Set(filteredItems.value.map(item => item.id))
    updateSelectedKeys([...selectedKeys.value.filter(key => !visible.has(key)), ...keys])
  }
  else {
    updateSelectedKeys(keys)
  }
}
function onSelectionChange(event: { parameters: Record<string, unknown> }) {
  const parameters = event.parameters
  baseApi.fireSelectionChange(parameters)
  if (!props.multiSelect && parameters.selected === true) {
    closeIntent = 'confirm'
    setOpen(false)
  }
}
function clearSelection() {
  list.value?.removeSelections()
  updateSelectedKeys([])
  textHelpers.getSelectionIndicatorInvisibleText().setText('')
  return api
}
function applySearch(value: string, kind: 'liveChange' | 'search', clearButtonPressed = false) {
  if (!openState.value)
    return
  filterValue.value = value
  if (kind === 'liveChange') {
    emit('liveChange', makeEvent('liveChange', { value, itemsBinding: undefined }))
  }
  else {
    emit('search', makeEvent('search', { value, itemsBinding: undefined, clearButtonPressed }))
  }
}
function onSearchLiveChange(event: { newValue: string }) {
  searchValue.value = event.newValue
  if (liveSearchTimer)
    clearTimeout(liveSearchTimer)
  if (!event.newValue)
    applySearch(event.newValue, 'liveChange')
  else
    liveSearchTimer = setTimeout(applySearch, 300, event.newValue, 'liveChange')
}
function onSearch(event: Ui5SearchFieldSearchEvent) {
  searchValue.value = event.query
  if (liveSearchTimer)
    clearTimeout(liveSearchTimer)
  applySearch(event.query, 'search', event.clearButtonPressed)
}
function setTitle(value: string | null) {
  emit('update:title', value)
  return api
}
function setMultiSelect(value: boolean) {
  emit('update:multiSelect', value)
  return api
}
function setProperty(name: keyof Ui5SelectDialogProps, value: unknown) {
  if (name === 'open')
    return value ? show() : close()
  if (name === 'initialFocus')
    return setInitialFocus(value as Ui5SelectDialogInitialFocus)
  if (name === 'selectedKeys') {
    updateSelectedKeys(value as string[])
    return api
  }
  emit(`update:${name}` as never, value as never)
  return api
}
function addItem(item: Ui5ListItem) {
  items.value.push(item)
  emit('update:items', [...items.value])
  return api
}
function insertItem(item: Ui5ListItem, index: number) {
  items.value.splice(Math.max(0, Math.min(items.value.length, index)), 0, item)
  emit('update:items', [...items.value])
  return api
}
function removeItem(item: Ui5ListItem | number) {
  const index = typeof item === 'number' ? item : items.value.findIndex(entry => entry.id === item.id)
  if (index < 0 || index >= items.value.length)
    return null
  const removed = items.value.splice(index, 1)[0] ?? null
  if (removed)
    updateSelectedKeys(selectedKeys.value.filter(key => key !== removed.id))
  emit('update:items', [...items.value])
  return removed
}
function removeAllItems() {
  const removed = [...items.value]
  items.value = []
  updateSelectedKeys([])
  emit('update:items', [])
  return removed
}
function setInitialFocus(value: Ui5SelectDialogInitialFocus) {
  baseApi.setInitialFocus(value)
  return api
}

api = {
  ...baseApi,
  getId: () => id,
  getDomRef: () => document.getElementById(dialogId),
  getMetadata: () => ui5SelectDialogMetadata,
  isA: name => ui5SelectDialogMetadata.isA(name),
  getInitialFocus: baseApi.getInitialFocus,
  setInitialFocus,
  getOpen: () => openState.value,
  isOpen: () => openState.value,
  open: show,
  close,
  getTitle: () => props.title ?? null,
  setTitle,
  getMultiSelect: () => props.multiSelect,
  setMultiSelect,
  // SelectDialog#init applies the localized list text and a 2000px content height.
  getNoDataText: () => props.noDataText || defaultNoDataText.value,
  setNoDataText: value => setProperty('noDataText', value),
  getGrowingThreshold: () => props.growingThreshold ?? null,
  setGrowingThreshold: value => setProperty('growingThreshold', value),
  getGrowing: () => props.growing,
  setGrowing: value => setProperty('growing', value),
  getRememberSelections: () => props.rememberSelections,
  setRememberSelections: value => setProperty('rememberSelections', value),
  getShowClearButton: () => props.showClearButton,
  setShowClearButton: value => setProperty('showClearButton', value),
  getConfirmButtonText: () => props.confirmButtonText ?? null,
  setConfirmButtonText: value => setProperty('confirmButtonText', value),
  getDraggable: () => props.draggable,
  setDraggable: value => setProperty('draggable', value),
  getResizable: () => props.resizable,
  setResizable: value => setProperty('resizable', value),
  getTitleAlignment: () => props.titleAlignment,
  setTitleAlignment: value => setProperty('titleAlignment', value),
  getSearchPlaceholder: () => props.searchPlaceholder ?? null,
  setSearchPlaceholder: value => setProperty('searchPlaceholder', value),
  getProperty: name => name === 'open' ? openState.value : name === 'selectedKeys' ? [...selectedKeys.value] : props[name],
  setProperty,
  getItems: () => [...items.value],
  addItem,
  insertItem,
  removeItem,
  removeAllItems,
  getSelectedItem: () => items.value.find(item => selectedKeys.value.includes(item.id)) ?? null,
  getSelectedItems: () => items.value.filter(item => selectedKeys.value.includes(item.id)),
  clearSelection,
  getContentWidth: () => props.contentWidth ?? null,
  setContentWidth: value => setProperty('contentWidth', value),
  getContentHeight: () => props.contentHeight || '2000px',
  setContentHeight: value => setProperty('contentHeight', value),
  getSelectedKeys: () => [...selectedKeys.value],
  setSelectedKeys: (keys) => {
    updateSelectedKeys(keys)
    return api
  },
  fireConfirm: (parameters) => {
    emit('confirm', makeEvent('confirm', { ...parameters, selectedContexts: parameters.selectedContexts ?? [] }))
    return api
  },
}
defineExpose(withUi5ControlBase(api, ui5SelectDialogMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <Ui5Dialog
    :id="dialogId" :open="openState" :aria-labelled-by="[titleId]" :content-width="props.contentWidth || undefined"
    :content-height="props.contentHeight || '2000px'" :stretch="isPhone" :initial-focus="initialFocusId" :resizable="props.resizable && isDesktop"
    :draggable="props.draggable && isDesktop" :title-alignment="props.titleAlignment" :aria-described-by="dialogDescribedBy"
    class="sapMSelectDialog" @update:open="onDialogUpdateOpen" @before-open="emit('beforeOpen', $event)"
    @after-open="emit('afterOpen', $event)" @before-close="emit('beforeClose', $event)" @after-close="onDialogAfterClose"
  >
    <!-- SelectDialog#init: custom header Bar (-dialog-header) with an H1 Title (-dialog-title); setShowClearButton adds the Clear button to contentRight. -->
    <template #customHeader>
      <Ui5IBarContextProvider :value="{ context: 'header', styleClasses: [] }">
        <Ui5Bar :id="`${id}-dialog-header`" :title-alignment="props.titleAlignment">
          <template #middle>
            <Ui5Title :id="titleId" level="H1" :text="props.title" />
          </template>
          <template v-if="props.showClearButton" #right>
            <Ui5Button :id="`${id}-clear`" :text="getUi5SelectDialogBaseMessage('SELECTDIALOG_CLEARBUTTON')" :enabled="selectedKeys.length > 0" @press="clearSelection" />
          </template>
        </Ui5Bar>
      </Ui5IBarContextProvider>
    </template>
    <!-- SelectDialog#init: the search field sits in the contentMiddle of the -subHeader Bar. -->
    <template #subHeader>
      <Ui5Bar :id="`${id}-subHeader`">
        <template #middle>
          <Ui5SearchField
            :id="searchFieldId" ref="searchField" v-model="searchValue" :placeholder="searchPlaceholder" width="100%"
            :aria-controls="`${listId}-listUl`" :aria-labelled-by="[searchLabelId]" @live-change="onSearchLiveChange" @search="onSearch"
          />
        </template>
      </Ui5Bar>
    </template>
    <span :id="searchLabelId" class="sapUiInvisibleText">{{ getUi5SelectDialogBaseMessage('SELECTDIALOG_SEARCH') }}</span>
    <span :id="listLabelId" class="sapUiInvisibleText">{{ textHelpers.getInvisibleText().getText() }}</span>
    <span :id="selectionDescriptionId" class="sapUiInvisibleText">{{ selectionDescription }}</span>
    <Ui5List
      :id="listId" ref="list" :items="filteredItems" :selected-keys="selectedKeys" :mode="props.multiSelect ? 'MultiSelect' : 'SingleSelectMaster'"
      :include-item-in-selection="!props.multiSelect" :growing="props.growing" :growing-threshold="props.growingThreshold || 20"
      :no-data-text="props.noDataText || defaultNoDataText" :aria-labelledby="[listLabelId]" :show-no-data="true"
      @update:selected-keys="onListSelectedKeys" @selection-change="onSelectionChange" @update-started="baseApi.fireUpdateStarted($event.parameters)"
      @update-finished="baseApi.fireUpdateFinished($event.parameters)"
    >
      <!-- SelectDialog#init / _updateSelectionIndicator: an inactive info Toolbar with a Text, shown in multi-select with a selection. -->
      <template #infoToolbar>
        <Ui5Toolbar :visible="props.multiSelect && selectedKeys.length > 0" :active="false">
          <Ui5Text :text="selectionIndicatorText" />
        </Ui5Toolbar>
      </template>
      <!-- Items render as StandardListItems (title above description) unless the consumer supplies an item template. -->
      <template v-if="$slots.item" #item="slotProps">
        <slot name="item" v-bind="slotProps" />
      </template>
    </Ui5List>
    <slot name="afterItems" />
    <template #beginButton>
      <Ui5Button v-if="props.multiSelect" :id="`${id}-ok`" :text="props.confirmButtonText || getUi5SelectDialogBaseMessage('SELECT_CONFIRM_BUTTON')" type="Emphasized" @press="confirm" />
    </template>
    <template #endButton>
      <Ui5Button :id="`${id}-cancel`" :text="getUi5SelectDialogBaseMessage('MSGBOX_CANCEL')" @press="cancel" />
    </template>
  </Ui5Dialog>
</template>

<style>
.sapMSelectDialog .sapMDialogSection {
  display: flex;
  min-height: 12rem;
  flex-direction: column;
}
.sapMSelectDialog .sapMDialogScroll,
.sapMSelectDialog .sapMDialogScrollCont {
  display: flex;
  min-height: 0;
  flex: 1;
  flex-direction: column;
}
.sapMSelectDialog .sapMList {
  min-height: 0;
  flex: 1;
}
</style>
