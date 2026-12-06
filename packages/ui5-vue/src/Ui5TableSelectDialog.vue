<script setup lang="ts">
import type { Ui5DialogEvent } from './ui5Dialog'
import type { Ui5TableSelectDialogEvent, Ui5TableSelectDialogProps, Ui5TableSelectDialogPublicApi, Ui5TableSelectDialogRow } from './ui5TableSelectDialog'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed, getCurrentInstance, nextTick, ref, useId, useTemplateRef, watch } from 'vue'
import Ui5Bar from './Ui5Bar.vue'
import Ui5BusyIndicator from './Ui5BusyIndicator.vue'
import Ui5Button from './Ui5Button.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { isUi5MobileDevice, isUi5PhoneDevice } from './ui5Device'
import Ui5Dialog from './Ui5Dialog.vue'
import { Ui5IBarContextProvider } from './ui5IBarContext'
import { getUi5SapMMessage } from './ui5ObjectStatusLocale'
import Ui5ResponsiveTable from './Ui5ResponsiveTable.vue'
import Ui5SearchField from './Ui5SearchField.vue'
import { getUi5SelectDialogBaseMessage } from './ui5SelectDialogBaseMessages'
import { ui5TableSelectDialogMetadata } from './ui5TableSelectDialogMetadata'
import Ui5Text from './Ui5Text.vue'
import Ui5Title from './Ui5Title.vue'
import Ui5Toolbar from './Ui5Toolbar.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5TableSelectDialogProps>(), {
  open: false,
  title: null,
  items: () => [],
  columns: () => [],
  multiSelect: false,
  growing: true,
  growingThreshold: null,
  rememberSelections: false,
  showClearButton: false,
  confirmButtonText: null,
  draggable: false,
  resizable: false,
  titleAlignment: 'Auto',
  selectedKeys: () => [],
  initialFocus: 'List',
  noDataText: null,
  searchPlaceholder: null,
  contentWidth: null,
  contentHeight: null,
  busy: false,
  busyIndicatorDelay: 1000,
})
const emit = defineEmits<{
  'update:open': [value: boolean]
  'update:selectedKeys': [value: string[]]
  'update:rememberSelections': [value: boolean]
  'update:showClearButton': [value: boolean]
  'update:growing': [value: boolean]
  'update:growingThreshold': [value: number | null]
  'update:confirmButtonText': [value: string | null]
  'update:busy': [value: boolean]
  'update:busyIndicatorDelay': [value: number]
  'confirm': [event: Ui5TableSelectDialogEvent<{ selectedItem: Ui5TableSelectDialogRow | null, selectedItems: Ui5TableSelectDialogRow[], selectedContexts: Ui5TableSelectDialogRow[] }>]
  'cancel': [event: Ui5TableSelectDialogEvent<Record<string, never>>]
  'search': [event: Ui5TableSelectDialogEvent<{ value: string, clearButtonPressed: boolean }>]
  'selectionChange': [event: Ui5TableSelectDialogEvent<{ listItem: Ui5TableSelectDialogRow, selected: boolean }>]
  'beforeOpen': [event: Ui5DialogEvent]
  'afterOpen': [event: Ui5DialogEvent]
  'beforeClose': [event: Ui5DialogEvent]
  'afterClose': [event: Ui5DialogEvent]
}>()
const openState = ref(props.open)
const selectedKeys = ref([...props.selectedKeys])
const rememberSelections = ref(props.rememberSelections)
const showClearButton = ref(props.showClearButton)
const growing = ref(props.growing)
const growingThreshold = ref(props.growingThreshold)
const confirmButtonText = ref(props.confirmButtonText)
const query = ref('')
const dialog = useTemplateRef<InstanceType<typeof Ui5Dialog>>('dialog')
const generatedId = useId()
const baseId = props.id || `ui5-table-select-dialog-${generatedId}`
const dialogId = `${baseId}-dialog`
// TableSelectDialog#init: stretch on Device.system.phone, draggable/resizable only on Device.system.desktop.
const hasNavigator = typeof navigator !== 'undefined'
const isPhone = hasNavigator && isUi5PhoneDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints > 0)
const isDesktop = !hasNavigator || !isUi5MobileDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints > 0)
let selectedAtOpen = [...selectedKeys.value]
watch(() => props.open, (value) => {
  if (value) {
    selectedAtOpen = [...selectedKeys.value]
    query.value = ''
  }
  openState.value = value
})
watch(() => props.selectedKeys, value => selectedKeys.value = [...value])
watch(() => props.rememberSelections, value => rememberSelections.value = value)
watch(() => props.showClearButton, value => showClearButton.value = value)
watch(() => props.growing, value => growing.value = value)
watch(() => props.growingThreshold, value => growingThreshold.value = value)
watch(() => props.confirmButtonText, value => confirmButtonText.value = value)
const visibleColumns = computed(() => props.columns)
const filteredItems = computed(() => {
  const needle = query.value.trim().toLocaleLowerCase()
  if (!needle)
    return props.items
  return props.items.filter(row => visibleColumns.value.some(column => String(row[column.key] ?? '').toLocaleLowerCase().includes(needle)))
})
const selectedItems = computed(() => props.items.filter((row, index) => selectedKeys.value.includes(keyFor(row, index))))
// SelectDialogBase#updateDialogAriaDescribedBy: the dialog is described by the selection indicator only while it has text.
const selectionDescriptionId = `${baseId}-selection-description`
// TableSelectDialog#_updateSelectionIndicator: TABLESELECTDIALOG_SELECTEDITEMS(_SR); the list is labelled by SELECTDIALOGBASE_LISTLABEL.
const selectionDescription = computed(() => selectedKeys.value.length ? getUi5SelectDialogBaseMessage('TABLESELECTDIALOG_SELECTEDITEMS_SR', selectedKeys.value.length) : '')
const tableLabelId = `${baseId}-table-label`
const dialogDescribedBy = ref<string[]>([])
function updateDialogAriaDescribedBy() {
  dialogDescribedBy.value = selectionDescription.value ? [selectionDescriptionId] : []
  return api
}
watch(selectionDescription, updateDialogAriaDescribedBy)
const visibleSelectedItems = computed(() => filteredItems.value.filter((row, index) => selectedKeys.value.includes(keyFor(row, props.items.includes(row) ? props.items.indexOf(row) : index))))
// sap.m.Table rows/columns for the dialog items (row key = the item's selection key).
// The items prop stands in for the bound items aggregation: growing is forwarded to the internal table (TableSelectDialog#setGrowing,
// setGrowingThreshold: growing + growingScrollToLoad), which pages them with the GrowingEnablement trigger.
const tableRows = computed(() => filteredItems.value.map(row => ({ ...row, __tsdKey: keyFor(row, props.items.includes(row) ? props.items.indexOf(row) : 0) })))
const tableColumns = computed(() => visibleColumns.value.map(column => ({ key: column.key, header: column.label, width: column.width ?? null, hAlign: column.align ?? 'Begin' })))
// Table selectionChange -> TableSelectDialog#_selectionChange: single selection confirms immediately.
function onTableSelectedKeys(keys: string[]) {
  const changed = keys.find(key => !selectedKeys.value.includes(key)) ?? selectedKeys.value.find(key => !keys.includes(key))
  if (changed === undefined)
    return
  const index = props.items.findIndex((row, position) => keyFor(row, position) === changed)
  if (index >= 0)
    selectRow(props.items[index]!, index)
}
let api!: Ui5TableSelectDialogPublicApi

function keyFor(row: Ui5TableSelectDialogRow, index: number) {
  return String(row.id ?? index)
}
function makeEvent<T extends Record<string, unknown>>(type: Ui5TableSelectDialogEvent['type'], parameters: T): Ui5TableSelectDialogEvent<T> {
  const frozen = Object.freeze({ ...parameters })
  return { type, target: api, parameters: frozen, getId: () => type, getSource: () => api, getParameter: name => frozen[name], getParameters: () => frozen }
}
function setSelectedKeys(keys: string[]) {
  selectedKeys.value = [...new Set(keys)]
  emit('update:selectedKeys', [...selectedKeys.value])
  return api
}
function selectRow(row: Ui5TableSelectDialogRow, index: number) {
  const key = keyFor(row, index)
  const selected = selectedKeys.value.includes(key)
  setSelectedKeys(props.multiSelect
    ? selected ? selectedKeys.value.filter(value => value !== key) : [...selectedKeys.value, key]
    : selected ? [] : [key])
  emit('selectionChange', makeEvent('selectionChange', { listItem: row, selected: !selected }))
  if (!props.multiSelect)
    confirm()
}
function clearSelection() {
  setSelectedKeys([])
  return api
}
function open() {
  updateDialogAriaDescribedBy()
  selectedAtOpen = [...selectedKeys.value]
  query.value = ''
  openState.value = true
  emit('update:open', true)
  nextTick(() => {
    if (props.initialFocus === 'SearchField')
      document.getElementById(`${baseId}-searchField-I`)?.focus()
  })
  return api
}
function close() {
  openState.value = false
  emit('update:open', false)
  return api
}
function onDialogOpenUpdate(value: boolean) {
  const wasOpen = openState.value
  openState.value = value
  emit('update:open', value)
  if (!value && wasOpen) {
    selectedKeys.value = [...selectedAtOpen]
    emit('update:selectedKeys', [...selectedKeys.value])
    nextTick(() => emit('cancel', makeEvent('cancel', {})))
  }
}
function confirm() {
  const rows = visibleSelectedItems.value
  const contexts = selectedItems.value
  close()
  nextTick(() => {
    emit('confirm', makeEvent('confirm', { selectedItem: rows[0] ?? null, selectedItems: rows, selectedContexts: contexts }))
    if (!rememberSelections.value)
      clearSelection()
  })
  return api
}
function cancel() {
  setSelectedKeys(selectedAtOpen)
  close()
  nextTick(() => emit('cancel', makeEvent('cancel', {})))
}
function onSearch() {
  emit('search', makeEvent('search', { value: query.value, clearButtonPressed: query.value.length === 0 }))
}
function setRememberSelections(value: boolean) {
  rememberSelections.value = value
  emit('update:rememberSelections', value)
  return api
}
function setShowClearButton(value: boolean) {
  showClearButton.value = value
  emit('update:showClearButton', value)
  return api
}
function setGrowing(value: boolean) {
  growing.value = value
  emit('update:growing', value)
  return api
}
function setGrowingThreshold(value: number | null) {
  growingThreshold.value = value
  emit('update:growingThreshold', value)
  return api
}
const busy = ref(props.busy)
const busyIndicatorDelay = ref(props.busyIndicatorDelay)
watch(() => props.busy, value => busy.value = value)
watch(() => props.busyIndicatorDelay, value => busyIndicatorDelay.value = value)
function setBusy(value: boolean) {
  busy.value = value
  emit('update:busy', value)
  return api
}
function setBusyIndicatorDelay(value: number) {
  busyIndicatorDelay.value = value
  emit('update:busyIndicatorDelay', value)
  return api
}
function setConfirmButtonText(value: string | null) {
  confirmButtonText.value = value
  emit('update:confirmButtonText', value)
  return api
}
// TableSelectDialog#init applies the localized no-data text and a 2000px content height.
const localeLanguage = useUi5LocaleLanguage()
const noDataText = ref(props.noDataText)
const contentHeight = ref(props.contentHeight)
watch(() => props.noDataText, value => noDataText.value = value)
watch(() => props.contentHeight, value => contentHeight.value = value)
api = {
  getNoDataText: () => noDataText.value || getUi5SapMMessage(localeLanguage.value, 'LIST_NO_DATA'),
  setNoDataText: (value: string | null) => {
    noDataText.value = value
    return api
  },
  getContentHeight: () => contentHeight.value || '2000px',
  setContentHeight: (value: string | null) => {
    contentHeight.value = value
    return api
  },
  getDomRef: () => dialog.value?.$el ?? null,
  getOpen: () => openState.value,
  isOpen: () => openState.value,
  open,
  close,
  confirm,
  getSelectedKeys: () => [...selectedKeys.value],
  setSelectedKeys,
  getSelectedItems: () => [...selectedItems.value],
  updateDialogAriaDescribedBy,
  clearSelection,
  getRememberSelections: () => rememberSelections.value,
  setRememberSelections,
  getShowClearButton: () => showClearButton.value,
  setShowClearButton,
  getGrowing: () => growing.value,
  setGrowing,
  getGrowingThreshold: () => growingThreshold.value,
  setGrowingThreshold,
  getBusy: () => busy.value,
  setBusy,
  getBusyIndicatorDelay: () => busyIndicatorDelay.value,
  setBusyIndicatorDelay,
  getConfirmButtonText: () => confirmButtonText.value,
  setConfirmButtonText,
  getMetadata: () => ui5TableSelectDialogMetadata,
  isA: name => ui5TableSelectDialogMetadata.isA(name),
}
defineExpose(withUi5ControlBase(api, ui5TableSelectDialogMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <!-- TableSelectDialog#init: Dialog (-dialog) with the -dialog-header Bar/Title (Clear in contentRight), -subHeader SearchField and the -table sap.m.Table. -->
  <Ui5Dialog
    :id="dialogId"
    ref="dialog"
    :open="openState"
    :aria-labelled-by="[`${baseId}-dialog-title`]"
    :title-alignment="props.titleAlignment"
    :draggable="props.draggable && isDesktop"
    :resizable="props.resizable && isDesktop"
    :stretch="isPhone"
    :content-width="props.contentWidth"
    :content-height="contentHeight || '2000px'"
    :aria-described-by="dialogDescribedBy"
    :initial-focus="props.initialFocus === 'SearchField' ? `${baseId}-searchField` : undefined"
    class="sapMTableSelectDialog"
    :busy="busy"
    :busy-indicator-delay="busyIndicatorDelay"
    @update:open="onDialogOpenUpdate"
    @before-open="event => emit('beforeOpen', event)"
    @after-open="event => emit('afterOpen', event)"
    @before-close="event => emit('beforeClose', event)"
    @after-close="event => emit('afterClose', event)"
  >
    <template #customHeader>
      <Ui5IBarContextProvider :value="{ context: 'header', styleClasses: [] }">
        <Ui5Bar :id="`${baseId}-dialog-header`" :title-alignment="props.titleAlignment">
          <template #middle>
            <Ui5Title :id="`${baseId}-dialog-title`" level="H1" :text="props.title" />
          </template>
          <template v-if="showClearButton" #right>
            <Ui5Button :id="`${baseId}-clear`" :text="getUi5SelectDialogBaseMessage('SELECTDIALOG_CLEARBUTTON')" :enabled="selectedKeys.length > 0" @press="clearSelection" />
          </template>
        </Ui5Bar>
      </Ui5IBarContextProvider>
    </template>
    <template #subHeader>
      <Ui5Bar :id="`${baseId}-subHeader`">
        <template #middle>
          <Ui5SearchField :id="`${baseId}-searchField`" v-model="query" :enabled="!busy" width="100%" :placeholder="props.searchPlaceholder || undefined" :aria-labelled-by="[`${baseId}-search-label`]" @search="onSearch" />
        </template>
      </Ui5Bar>
    </template>
    <span :id="`${baseId}-search-label`" class="sapUiInvisibleText">{{ getUi5SelectDialogBaseMessage('SELECTDIALOG_SEARCH') }}</span>
    <span :id="selectionDescriptionId" class="sapUiInvisibleText">{{ selectionDescription }}</span>
    <span :id="tableLabelId" class="sapUiInvisibleText">{{ getUi5SelectDialogBaseMessage('SELECTDIALOGBASE_LISTLABEL') }}</span>
    <!-- TableSelectDialog#init: the local busy indicator shown by _setBusy while an OData list update runs. -->
    <Ui5BusyIndicator :id="`${baseId}-busyIndicator`" class="sapMTableSelectDialogBusyIndicator" style="display: none" />
    <Ui5ResponsiveTable
      :id="`${baseId}-table`"
      :sticky="['InfoToolbar', 'ColumnHeaders']"
      :busy-indicator-delay="busyIndicatorDelay"
      :growing="growing"
      :growing-scroll-to-load="growing"
      :growing-threshold="growingThreshold || 20"
      growing-unbound
      :rows="tableRows"
      :columns="tableColumns"
      row-key="__tsdKey"
      :no-data-text="noDataText || null"
      :aria-labelled-by="[tableLabelId]"
      :mode="multiSelect ? 'MultiSelect' : 'SingleSelectMaster'"
      :include-item-in-selection="true"
      :selected-keys="selectedKeys"
      @update:selected-keys="onTableSelectedKeys"
    >
      <template v-if="multiSelect && selectedKeys.length" #infoToolbar>
        <Ui5Toolbar :active="false">
          <Ui5Text :text="getUi5SelectDialogBaseMessage('TABLESELECTDIALOG_SELECTEDITEMS', selectedKeys.length)" />
        </Ui5Toolbar>
      </template>
    </Ui5ResponsiveTable>
    <template #beginButton>
      <Ui5Button v-if="multiSelect" :id="`${baseId}-ok`" type="Emphasized" :text="confirmButtonText || getUi5SelectDialogBaseMessage('SELECT_CONFIRM_BUTTON')" @press="confirm" />
    </template>
    <template #endButton>
      <Ui5Button :id="`${baseId}-cancel`" :text="getUi5SelectDialogBaseMessage('MSGBOX_CANCEL')" @press="cancel" />
    </template>
  </Ui5Dialog>
</template>
