<script setup lang="ts">
import type { Component, VNode } from 'vue'
import type { Ui5FileUploaderFileNameEvent, Ui5FileUploaderFileSizeExceedEvent, Ui5FileUploaderTypeMissmatchEvent } from './ui5FileUploader'
import type { Ui5UploaderListeners, Ui5UploadSetItem, Ui5UploadSetItemEvent, Ui5UploadSetProps, Ui5UploadSetRestrictions, Ui5UploadSetUploadCompletedEvent, Ui5UploadState } from './ui5UploadSet'
import { computed, h, nextTick, onBeforeUnmount, onMounted, reactive, ref, shallowRef, useId, watch } from 'vue'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import Ui5Button from './Ui5Button.vue'
import Ui5CustomListItem from './Ui5CustomListItem.vue'
import Ui5Dialog from './Ui5Dialog.vue'
import Ui5FileUploader from './Ui5FileUploader.vue'
import { sapIconRegistry } from './ui5IconRegistry'
import Ui5IllustratedMessage from './Ui5IllustratedMessage.vue'
import Ui5Image from './Ui5Image.vue'
import Ui5Input from './Ui5Input.vue'
import Ui5Label from './Ui5Label.vue'
import Ui5Link from './Ui5Link.vue'
import Ui5List from './Ui5List.vue'
import Ui5ObjectAttribute from './Ui5ObjectAttribute.vue'
import Ui5ObjectMarker from './Ui5ObjectMarker.vue'
import Ui5ObjectStatus from './Ui5ObjectStatus.vue'
import Ui5OverflowToolbar from './Ui5OverflowToolbar.vue'
import Ui5ProgressIndicator from './Ui5ProgressIndicator.vue'
import Ui5StandardListItem from './Ui5StandardListItem.vue'
import Ui5Text from './Ui5Text.vue'
import Ui5ToolbarSpacer from './Ui5ToolbarSpacer.vue'
import { createUi5UploadSetItemEvent, isUi5UploadSetItemRestricted, splitUi5UploadSetFileName, Ui5Uploader, ui5UploadSetEditMaxLength, ui5UploadSetItemIcon, ui5UploadSetItemRestrictions, ui5UploadSetListItemClass, ui5UploadSetTypes, validateUi5UploadSetRename } from './ui5UploadSet'
import { getUi5UploadSetMessage } from './ui5UploadSetMessages'
import Ui5UploadSetToolbarPlaceholder from './Ui5UploadSetToolbarPlaceholder.vue'

/**
 * sap.m.upload.UploadSet (SAPUI5 1.153 UploadSet, UploadSetItem, UploadSetRenderer and Uploader): a List of uploaded
 * items and incomplete (pending) items with a toolbar upload button. Each item shows its icon or thumbnail, the file name
 * link (or the rename input), markers, attributes and statuses, the restart / edit / delete / terminate buttons and,
 * while incomplete, a progress box. Files come from the upload button or drag and drop, are checked against the
 * restrictions and uploaded through the uploader (an implicit Ui5Uploader unless one is given).
 */
const props = withDefaults(defineProps<Ui5UploadSetProps>(), {
  id: undefined,
  items: () => [],
  incompleteItems: () => [],
  headerFields: () => [],
  fileTypes: null,
  maxFileNameLength: null,
  maxFileSize: null,
  mediaTypes: null,
  noDataText: null,
  noDataDescription: null,
  noDataIllustrationType: 'sapIllus-NoData',
  dragDropText: null,
  dragDropDescription: null,
  instantUpload: true,
  showIcons: true,
  terminationEnabled: true,
  uploadEnabled: true,
  uploadUrl: null,
  uploadButtonInvisible: false,
  sameFilenameAllowed: false,
  httpRequestMethod: 'Post',
  multiple: false,
  mode: 'MultiSelect',
  directory: false,
  uploader: null,
  illustratedMessage: null,
})
const emit = defineEmits<{
  'update:items': [value: Ui5UploadSetItem[]]
  'update:incompleteItems': [value: Ui5UploadSetItem[]]
  'afterItemAdded': [event: { item: Ui5UploadSetItem }]
  'fileRenamed': [event: { item: Ui5UploadSetItem }]
  'afterItemRemoved': [event: { item: Ui5UploadSetItem }]
  'afterItemEdited': [event: { item: Ui5UploadSetItem }]
  'beforeItemAdded': [event: Ui5UploadSetItemEvent]
  'beforeItemRemoved': [event: Ui5UploadSetItemEvent]
  'beforeItemEdited': [event: Ui5UploadSetItemEvent]
  'beforeUploadStarts': [event: Ui5UploadSetItemEvent]
  'uploadCompleted': [event: Ui5UploadSetUploadCompletedEvent]
  'beforeUploadTermination': [event: Ui5UploadSetItemEvent]
  'uploadTerminated': [event: { item: Ui5UploadSetItem }]
  'fileTypeMismatch': [event: { item: Ui5UploadSetItem }]
  'fileNameLengthExceeded': [event: { item: Ui5UploadSetItem }]
  'fileSizeExceeded': [event: { item: Ui5UploadSetItem, fileSize: number }]
  'mediaTypeMismatch': [event: { item: Ui5UploadSetItem }]
  'selectionChanged': [event: { items: Ui5UploadSetItem[] }]
  'itemDragStart': [event: DragEvent]
  'itemDrop': [event: DragEvent]
  /** UploadSetItem#openPressed (preventDefault keeps the URL from opening). */
  'openPressed': [event: Ui5UploadSetItemEvent]
  /** UploadSetItem#removePressed (preventDefault stops the removal). */
  'removePressed': [event: Ui5UploadSetItemEvent]
}>()
const slots = defineSlots<{ toolbarContent?: () => unknown }>()
const generatedId = useId()
const id = computed(() => props.id ?? `ui5-upload-set-${generatedId}`)
const text = getUi5UploadSetMessage

// Items: the bound items (v-model:items) and the incomplete items the control creates (v-model:incomplete-items).
const items = ref<Ui5UploadSetItem[]>(props.items.map(item => reactive({ ...item })))
watch(() => props.items, value => items.value = value.map(item => reactive({ ...item })))
const incompleteItems = ref<Ui5UploadSetItem[]>(props.incompleteItems.map(item => reactive({ ...item })))
watch(() => props.incompleteItems, value => incompleteItems.value = value.map(item => reactive({ ...item })))
function emitItems() {
  emit('update:items', [...items.value])
}
function emitIncompleteItems() {
  emit('update:incompleteItems', [...incompleteItems.value])
}
/** The list order: incomplete items (newest first), then the items (UploadSet#_projectToNewListItem). */
const allItems = computed(() => [...incompleteItems.value, ...items.value])
function uploadState(item: Ui5UploadSetItem): Ui5UploadState | null {
  return item.uploadState ?? null
}

const fileTypes = computed(() => ui5UploadSetTypes(props.fileTypes))
const mediaTypes = computed(() => ui5UploadSetTypes(props.mediaTypes))
/** UploadSet#setMode: Delete is not supported, MultiSelect not with pending uploads. */
const mode = computed(() => props.mode === 'Delete' || (props.mode === 'MultiSelect' && !props.instantUpload) ? 'None' : props.mode)

// Restrictions (UploadSetItem#_check*Restriction fire their event when an item becomes restricted).
const restrictionState = new Map<string, Ui5UploadSetRestrictions>()
function checkRestrictions(item: Ui5UploadSetItem) {
  const next = ui5UploadSetItemRestrictions(item, { fileTypes: fileTypes.value, maxFileNameLength: props.maxFileNameLength, maxFileSize: props.maxFileSize, mediaTypes: mediaTypes.value })
  const previous = restrictionState.get(item.id) ?? { fileType: false, nameLength: false, size: false, mediaType: false }
  restrictionState.set(item.id, next)
  if (next.fileType && !previous.fileType)
    emit('fileTypeMismatch', { item })
  if (next.nameLength && !previous.nameLength)
    emit('fileNameLengthExceeded', { item })
  if (next.size && !previous.size)
    emit('fileSizeExceeded', { item, fileSize: (item.file?.size ?? 0) / 1048576 })
  if (next.mediaType && !previous.mediaType)
    emit('mediaTypeMismatch', { item })
}
function isRestricted(item: Ui5UploadSetItem) {
  return isUi5UploadSetItemRestricted(restrictionState.get(item.id) ?? { fileType: false, nameLength: false, size: false, mediaType: false })
}
watch([fileTypes, () => props.maxFileNameLength, () => props.maxFileSize, mediaTypes], () => incompleteItems.value.forEach(checkRestrictions))
watch(allItems, list => list.forEach((item) => {
  if (!restrictionState.has(item.id))
    checkRestrictions(item)
}), { immediate: true })

// The uploader (UploadSet#_getActiveUploader, #registerUploaderEvents).
const implicitUploader = new Ui5Uploader({ httpRequestMethod: props.httpRequestMethod, uploadUrl: props.uploadUrl })
watch(() => props.uploadUrl, value => implicitUploader.setUploadUrl(value))
watch(() => props.httpRequestMethod, value => implicitUploader.setHttpRequestMethod(value))
const activeUploader = computed(() => props.uploader ?? implicitUploader)
const listeners: Ui5UploaderListeners = {
  uploadStarted: ({ item }) => setUploadState(item, 'Uploading'),
  uploadProgressed: ({ item, loaded, total }) => findItem(item.id) && (findItem(item.id)!.progress = Math.round(loaded / total * 100)),
  uploadCompleted: ({ item, responseXHR }) => onUploadCompleted(item, responseXHR),
  uploadAborted: ({ item }) => {
    setUploadState(item, 'Error')
    emit('uploadTerminated', { item: findItem(item.id) ?? item })
  },
}
let detachUploader: (() => void) | null = null
watch(activeUploader, (uploader) => {
  detachUploader?.()
  detachUploader = uploader.attach(listeners)
}, { immediate: true })
onBeforeUnmount(() => detachUploader?.())

function findItem(itemId: string) {
  return allItems.value.find(item => item.id === itemId)
}
function setUploadState(item: Ui5UploadSetItem, state: Ui5UploadState) {
  const target = findItem(item.id)
  if (target)
    target.uploadState = state
}
let itemToUpdate: Ui5UploadSetItem | null = null
/** UploadSet#_onUploadCompleted: the item moves from the incomplete items to the items. */
function onUploadCompleted(uploaded: Ui5UploadSetItem, response: { response: unknown, responseXML: Document | null, readyState: number, status: number, headers: string }) {
  const item = findItem(uploaded.id) ?? uploaded
  item.progress = 100
  if (itemToUpdate && props.instantUpload) {
    items.value = items.value.filter(entry => entry.id !== itemToUpdate!.id)
  }
  incompleteItems.value = incompleteItems.value.filter(entry => entry.id !== item.id)
  items.value = [item, ...items.value.filter(entry => entry.id !== item.id)]
  item.uploadState = 'Complete'
  itemToUpdate = null
  emitIncompleteItems()
  emitItems()
  emit('uploadCompleted', { item, response: response.response, responseXML: response.responseXML?.documentElement?.textContent ?? null, readyState: response.readyState, status: response.status, headers: response.headers })
}
/** UploadSet#_uploadItemIfGoodToGo */
function uploadItemIfGoodToGo(item: Ui5UploadSetItem) {
  if (uploadState(item) !== 'Ready' || isRestricted(item))
    return
  const event = createUi5UploadSetItemEvent(item)
  emit('beforeUploadStarts', event)
  if (event.isDefaultPrevented())
    return
  activeUploader.value.uploadItem(item, item.headerFields?.length ? item.headerFields : props.headerFields)
}
let itemCounter = 0
/** UploadSet#_processNewFileObjects */
function processNewFileObjects(files: ArrayLike<File>) {
  for (const file of Array.from(files)) {
    const item = reactive<Ui5UploadSetItem>({ id: `${id.value}-item${++itemCounter}`, uploadState: 'Ready', file, fileName: file.name, mediaType: file.type || null, progress: 0, uploadType: 'Native' })
    const event = createUi5UploadSetItemEvent(item)
    emit('beforeItemAdded', event)
    if (event.isDefaultPrevented())
      continue
    incompleteItems.value = [item, ...incompleteItems.value]
    checkRestrictions(item)
    emitIncompleteItems()
    emit('afterItemAdded', { item })
    if (props.instantUpload)
      uploadItemIfGoodToGo(item)
  }
}

// The upload button (UploadSet#getDefaultFileUploader) and its validation events (UploadSet#_fire*).
const fileUploader = shallowRef<{ getInputReference: () => HTMLInputElement | null } | null>(null)
function onFileUploaderChange(event: { files: File[] }) {
  if (event.files?.length)
    processNewFileObjects(event.files)
}
function mismatchItem(fileName: string, type = ''): Ui5UploadSetItem {
  const file = new File([new Blob([])], fileName, { type })
  return { id: `${id.value}-mismatch${++itemCounter}`, fileName: file.name, file, mediaType: file.type || null }
}
function onTypeMissmatch(event: Ui5FileUploaderTypeMissmatchEvent) {
  const mediaRestricted = mediaTypes.value.length > 0 && Boolean(event.mimeType) && !mediaTypes.value.includes(event.mimeType!)
  const fileRestricted = fileTypes.value.length > 0 && Boolean(event.fileType) && !fileTypes.value.includes(event.fileType!)
  const item = mismatchItem(event.fileName, event.fileType ?? '')
  if (mediaRestricted)
    emit('mediaTypeMismatch', { item })
  else if (fileRestricted)
    emit('fileTypeMismatch', { item })
}
function onFileSizeExceed(event: Ui5FileUploaderFileSizeExceedEvent) {
  emit('fileSizeExceeded', { item: { id: `${id.value}-mismatch${++itemCounter}`, fileName: event.fileName }, fileSize: event.fileSize })
}
function onFilenameLengthExceed(event: Ui5FileUploaderFileNameEvent) {
  emit('fileNameLengthExceeded', { item: { id: `${id.value}-mismatch${++itemCounter}`, fileName: event.fileName } })
}
function openFilePicker() {
  fileUploader.value?.getInputReference()?.click()
}
function renderFileUploader() {
  return h(Ui5FileUploader as Component, {
    id: `${id.value}-uploader`,
    ref: (instance: unknown) => fileUploader.value = instance as typeof fileUploader.value,
    buttonOnly: true,
    buttonText: text('UPLOADCOLLECTION_UPLOAD'),
    tooltip: text('UPLOADCOLLECTION_UPLOAD'),
    iconOnly: false,
    enabled: props.uploadEnabled,
    // The FileUploader gets the restrictions only once they are set (UploadSet#setFileTypes / #setMediaTypes).
    fileType: props.fileTypes == null ? null : fileTypes.value,
    mimeType: props.mediaTypes == null ? null : mediaTypes.value,
    maximumFilenameLength: props.maxFileNameLength,
    maximumFileSize: props.maxFileSize,
    icon: '',
    iconFirst: false,
    multiple: props.directory ? false : props.multiple,
    // style "Transparent" (UploadSet#getDefaultFileUploader), passed as button type: the toolbar clones its content.
    _buttonType: 'Transparent',
    name: 'uploadSetFileUploader',
    sameFilenameAllowed: true,
    useMultipart: false,
    sendXHR: true,
    directory: props.directory,
    onChange: onFileUploaderChange,
    onTypeMissmatch,
    onFileSizeExceed,
    onFilenameLengthExceed,
  })
}
/** UploadSet#getToolbar: the default toolbar (spacer, upload button) or the toolbarContent with the button at the placeholder. */
function toolbarContent(): VNode[] {
  const uploader = props.uploadButtonInvisible ? h('span', { 'id': `sap-ui-invisible-${id.value}-uploader`, 'class': 'sapUiHiddenPlaceholder', 'aria-hidden': 'true' }) : renderFileUploader()
  const own = ui5SlotChildren(slots.toolbarContent?.())
  if (!own.length)
    return [h(Ui5ToolbarSpacer as Component), uploader]
  const index = own.findIndex(node => node.type === Ui5UploadSetToolbarPlaceholder)
  if (index < 0)
    return [...own, uploader]
  return [...own.slice(0, index), uploader, h('span', { 'class': 'sapUiHiddenPlaceholder', 'aria-hidden': 'true' }), ...own.slice(index + 1)]
}
function renderToolbar() {
  return h(Ui5OverflowToolbar as Component, { id: `${id.value}-toolbar` }, { default: toolbarContent })
}

// Item rendering (UploadSetItem#_getListItem, DynamicItemContent, #_renderButtons, #_getProgressBox).
const editedItemId = ref<string | null>(null)
const editValue = ref('')
const editError = ref<string | null>(null)
function iconSpan(src: string, itemId: string) {
  const name = src.slice('sap-icon://'.length)
  const info = sapIconRegistry[name]
  return h('span', { 'id': `${itemId}-icon`, 'role': 'img', 'data-sap-ui-icon-content': info?.content, 'class': ['sapUiIcon', 'sapMUCItemIcon', { sapUiIconMirrorInRTL: info && !info.suppressMirroring }], 'style': 'font-family: SAP-icons;' })
}
function hidden(elementId: string) {
  return h('span', { 'id': `sap-ui-invisible-${elementId}`, 'class': 'sapUiHiddenPlaceholder', 'aria-hidden': 'true' })
}
function itemIcon(item: Ui5UploadSetItem) {
  if (item.thumbnailUrl)
    return h(Ui5Image as Component, { id: `${item.id}-thumbnail`, src: item.thumbnailUrl, decorative: false, class: 'sapMUCItemImage sapMUCItemIcon', visible: props.showIcons })
  return props.showIcons ? iconSpan(ui5UploadSetItemIcon(item.fileName, item.mediaType), item.id) : hidden(`${item.id}-icon`)
}
function withSeparators(nodes: Array<{ node: VNode, visible: boolean }>): VNode[] {
  let firstVisible = false
  return nodes.flatMap(({ node, visible }) => {
    const out = firstVisible && visible ? [h('div', { class: 'sapMUCSeparator' }, ' · '), node] : [node]
    firstVisible = firstVisible || visible
    return out
  })
}
function itemButtons(item: Ui5UploadSetItem): VNode[] {
  if (editedItemId.value === item.id) {
    return [
      h(Ui5Button as Component, { id: `${item.id}-okButton`, text: text('UPLOAD_SET_RENAME_BUTTON_TEXT'), type: 'Transparent', class: 'sapMUCOkBtn sapMUCFirstButton', onPress: () => confirmEdit(item) }),
      h(Ui5Button as Component, { id: `${item.id}-cancelButton`, text: text('UPLOAD_SET_CANCEL_BUTTON_TEXT'), type: 'Transparent', class: 'sapMUCCancelBtn sapMUCFirstButton', onPress: () => cancelEdit(item) }),
    ]
  }
  const state = uploadState(item)
  const uploading = state === 'Uploading'
  const visibleEdit = item.visibleEdit !== false && !uploading
  const visibleRemove = item.visibleRemove !== false && !uploading
  return [
    state === 'Error' ? h(Ui5Button as Component, { id: `${item.id}-restartButton`, icon: 'sap-icon://refresh', tooltip: text('UPLOAD_SET_RESTART_BUTTON_TEXT'), class: 'sapMUCFirstButton', onPress: () => restartItem(item) }) : hidden(`${item.id}-restartButton`),
    visibleEdit ? h(Ui5Button as Component, { id: `${item.id}-editButton`, icon: 'sap-icon://edit', enabled: item.enabledEdit !== false, tooltip: text('UPLOAD_SET_EDIT_BUTTON_TEXT'), ariaLabelledBy: [`${item.id}-editInvisibleText`], class: 'sapMUCEditBtn sapMUCFirstButton', onPress: () => editItem(item) }) : hidden(`${item.id}-editButton`),
    visibleRemove ? h(Ui5Button as Component, { id: `${item.id}-deleteButton`, icon: 'sap-icon://delete', enabled: item.enabledRemove !== false, tooltip: text('UPLOAD_SET_DELETE_BUTTON_TEXT'), ariaLabelledBy: [`${item.id}-deleteInvisibleText`], class: 'sapMUCDeleteBtn sapMUCFirstButton', onPress: () => deleteItem(item) }) : hidden(`${item.id}-deleteButton`),
    props.terminationEnabled && uploading ? h(Ui5Button as Component, { id: `${item.id}-terminateButton`, icon: 'sap-icon://stop', tooltip: text('UPLOAD_SET_TERMINATE_BUTTON_TEXT'), class: 'sapMUCDeleteBtn sapMUCFirstButton', onPress: () => openTerminateDialog(item) }) : hidden(`${item.id}-terminateButton`),
  ]
}
const flexItemStyle = 'order: 0; flex: 0 1 auto; min-height: auto; min-width: auto;'
function stateText(state: Ui5UploadState | null) {
  switch (state) {
    case 'Error': return text('UPLOAD_SET_ITEM_ERROR_STATE')
    case 'Ready': return text('UPLOAD_SET_ITEM_READY_STATE')
    case 'Uploading': return text('UPLOAD_SET_ITEM_UPLOADING_STATE')
    case 'Complete': return ''
    default: return 'Uploading'
  }
}
function indicatorState(state: Ui5UploadState | null) {
  switch (state) {
    case 'Error': return 'Error'
    case 'Uploading': return 'Information'
    case 'Complete':
    case 'Ready': return 'None'
    default: return 'Information'
  }
}
function progressBox(item: Ui5UploadSetItem) {
  const state = uploadState(item)
  if (state === 'Complete')
    return hidden(`${item.id}-progressBox`)
  const progress = item.progress ?? 0
  const label = (labelId: string, value: string) => h(Ui5Label as Component, { id: labelId, text: value })
  return h('div', { id: `${item.id}-progressBox`, class: 'sapMFlexBox sapMVBox sapMFlexBoxJustifyStart sapMFlexBoxAlignItemsStretch sapMFlexBoxWrapNoWrap sapMFlexBoxAlignContentStretch sapMFlexBoxBGTransparent sapMUSProgressBox', style: 'width: 20%;' }, [
    h('div', { class: 'sapMFlexItemAlignAuto sapMFlexBoxBGTransparent sapMFlexItem', style: flexItemStyle }, [
      h(Ui5ProgressIndicator as Component, { id: `${item.id}-progressIndicator`, class: 'sapMUSProgressIndicator', percentValue: progress, state: indicatorState(state) }),
    ]),
    h('div', { class: 'sapMFlexBox sapMHBox sapMFlexBoxJustifySpaceBetween sapMFlexBoxAlignItemsStretch sapMFlexBoxWrapNoWrap sapMFlexBoxAlignContentStretch sapMFlexBoxBGTransparent sapMFlexItem' }, [
      h('div', { class: 'sapMFlexItemAlignAuto sapMFlexBoxBGTransparent sapMFlexItem', style: flexItemStyle }, [label(`${item.id}-stateLabel`, stateText(state))]),
      h('div', { class: 'sapMFlexItemAlignAuto sapMFlexBoxBGTransparent sapMFlexItem', style: flexItemStyle }, [label(`${item.id}-progressLabel`, `${progress}%`)]),
    ]),
  ])
}
function fileNameArea(item: Ui5UploadSetItem): VNode[] {
  if (editedItemId.value === item.id) {
    const split = splitUi5UploadSetFileName(item.fileName)
    return [
      // Label#labelFor points at the Input's getIdForLabel (the inner input), which the label then labels.
      h(Ui5Label as Component, { id: `${item.id}-fileNameEditLabel`, text: text('UPLOAD_SET_FILE_NAME_LABEL'), labelFor: `${item.id}-fileNameEdit-inner`, class: 'sapMUCEditLabel' }),
      h(Ui5Input as Component, {
        'id': `${item.id}-fileNameEdit`,
        'class': 'sapMUCEditBox',
        'type': 'Text',
        'placeholder': text('UPLOAD_SET_FILE_NAME'),
        'fieldWidth': '73%',
        'description': `.${split.extension}`,
        'maxLength': ui5UploadSetEditMaxLength(item, props.maxFileNameLength),
        'value': editValue.value,
        'valueState': editError.value ? 'Error' : 'None',
        'valueStateText': editError.value ?? undefined,
        'showValueStateMessage': Boolean(editError.value),
        'ariaLabelledBy': [`${item.id}-fileNameEditLabel`],
        'onUpdate:value': (value: string) => editValue.value = value,
      }),
    ]
  }
  return [h(Ui5Link as Component, { id: `${item.id}-fileNameLink`, text: item.fileName ?? '', href: item.url ?? undefined, enabled: Boolean(item.url), wrapping: true, class: 'sapMUCFileName sapMUSFileName', onPress: (event: { preventDefault?: () => void }) => openItem(item, event) })]
}
function itemContent(item: Ui5UploadSetItem): VNode[] {
  const markers = item.markers ?? []
  const markersAsStatus = item.markersAsStatus ?? []
  const attributes = item.attributes ?? []
  const statuses = item.statuses ?? []
  return [
    itemIcon(item),
    // DynamicItemContent checks _bInEditMode on its renderer, so SAPUI5 1.153 never writes sapMUCEditMode.
    h('div', { id: `${item.id}-dynamicContent`, class: 'sapMUCTextContainer' }, [
      h('div', { class: 'sapMUSTextInnerContainer' }, [
        ...fileNameArea(item),
        markers.length ? h('div', { class: 'sapMUSObjectMarkerContainer', style: editedItemId.value === item.id ? 'display: none' : undefined }, markers.map(marker => h(Ui5ObjectMarker as Component, { type: marker.type, visible: marker.visible !== false, class: 'sapMUCObjectMarker' }))) : null,
        markersAsStatus.length ? h('div', { class: 'sapMUSObjectMarkersAsStatusContainer' }, markersAsStatus.map(status => h(Ui5ObjectStatus as Component, { ...status, class: 'sapMUCObjectMarkersAsStatus' }))) : null,
      ]),
      attributes.length ? h('div', { class: 'sapMUCAttrContainer' }, withSeparators(attributes.map(attribute => ({ node: h(Ui5ObjectAttribute as Component, { ...attribute, class: 'sapMUCAttr' }), visible: attribute.visible !== false })))) : null,
      statuses.length ? h('div', { class: 'sapMUCStatusContainer' }, withSeparators(statuses.map(status => ({ node: h(Ui5ObjectStatus as Component, { ...status }), visible: status.visible !== false })))) : null,
    ]),
    h('div', { class: 'sapMUSButtonContainer' }, itemButtons(item)),
    progressBox(item),
  ]
}
function renderItems(): VNode[] {
  return allItems.value.map((item, index) => h(Ui5CustomListItem as Component, {
    'key': item.id,
    'id': `${item.id}-listItem`,
    'class': ['sapMUCItem', ui5UploadSetListItemClass(index)],
    'tooltip': item.tooltip ?? undefined,
    'selected': Boolean(item.selected),
    'draggable': 'true',
    'onUpdate:selected': (value: boolean) => item.selected = value,
    'onDragstart': (event: DragEvent) => emit('itemDragStart', event),
    'onDrop': (event: DragEvent) => {
      if (!event.dataTransfer?.files?.length)
        emit('itemDrop', event)
    },
  }, { default: () => itemContent(item) }))
}

// The no data page (UploadSetRenderer#renderNoData) with the IllustratedMessage (UploadSet#_getIllustratedMessage).
const dragIndicator = ref(false)
const noDataMinHeight = ref<string | null>(null)
const illustrationLabelId = computed(() => `${id.value}-illustrationLabel`)
const illustratedMessageId = computed(() => `${id.value}-illustratedMessage`)
const illustration = computed(() => {
  if (dragIndicator.value)
    return { type: 'sapIllus-DragFilesToUpload', title: props.dragDropText || text('IllustratedMessage_TITLE_UploadCollection'), description: props.uploadEnabled ? props.dragDropDescription || text('IllustratedMessage_DESCRIPTION_UploadCollection') : ' ' }
  const own = props.illustratedMessage
  return {
    type: own?.illustrationType ?? 'sapIllus-NoData',
    title: own?.title || props.noDataText || text('UPLOAD_SET_NO_DATA_TEXT'),
    description: props.uploadEnabled ? own?.description || props.noDataDescription || text('UPLOADCOLLECTION_NO_DATA_DESCRIPTION') : ' ',
  }
})
function renderNoData() {
  const message = illustration.value
  return h('li', { id: `${id.value}-list-nodata`, tabindex: 0, class: 'sapMLIB sapMUCNoDataPage sapMLIBFocusable', style: noDataMinHeight.value ? { minHeight: noDataMinHeight.value } : undefined }, [
    h(Ui5IllustratedMessage as Component, {
      id: illustratedMessageId.value,
      illustrationType: message.type,
      illustrationSize: 'Auto',
      title: message.title,
      description: message.description,
      illustrationAriaLabelledBy: [illustrationLabelId.value],
    }, dragIndicator.value
      ? undefined
      : {
          additionalContent: () => props.uploadButtonInvisible
            ? hidden(`${id.value}-uploadButton`)
            : h(Ui5Button as Component, { id: `${id.value}-uploadButton`, enabled: props.uploadEnabled, text: text('UPLOADCOLLECTION_UPLOAD'), ariaDescribedBy: [`${illustratedMessageId.value}-title`, `${illustratedMessageId.value}-description`], onPress: openFilePicker }),
        }),
  ])
}

// Editing (UploadSet#_handleItemEdit, #_handleItemEditConfirmation, #_handleItemEditCancelation).
function editItem(item: Ui5UploadSetItem) {
  if (editedItemId.value) {
    const edited = findItem(editedItemId.value)
    if (edited)
      confirmEdit(edited)
  }
  if (editedItemId.value)
    return
  const event = createUi5UploadSetItemEvent(item)
  emit('beforeItemEdited', event)
  if (event.isDefaultPrevented())
    return
  editedItemId.value = item.id
  editValue.value = splitUi5UploadSetFileName(item.fileName).name
  editError.value = null
  void nextTick(() => {
    const input = document.getElementById(`${item.id}-fileNameEdit-inner`) as HTMLInputElement | null
    input?.focus()
    input?.select()
  })
}
function confirmEdit(item: Ui5UploadSetItem) {
  // UploadSet#_handleItemEditConfirmation reads the current value of the rename Input.
  const input = typeof document === 'undefined' ? null : document.getElementById(`${item.id}-fileNameEdit-inner`) as HTMLInputElement | null
  if (input)
    editValue.value = input.value
  const outcome = validateUi5UploadSetRename(item, editValue.value, allItems.value, props.sameFilenameAllowed)
  switch (outcome.result) {
    case 'empty':
      editError.value = text('UPLOAD_SET_TYPE_FILE_NAME')
      return
    case 'specialCharacter':
      editError.value = text('UPLOADSET_WITH_TABLE_DOCUMENT_RENAME_SPLC_VALIDATION_ERROR_MESSAGE', ['.'])
      return
    case 'exists':
      editError.value = text('UPLOAD_SET_FILE_NAME_EXISTS')
      editedItemId.value = null
      return
    case 'unchanged':
      editError.value = null
      editedItemId.value = null
      emit('afterItemEdited', { item })
      return
    case 'renamed':
      item.fileName = outcome.fileName ?? item.fileName
      editError.value = null
      editedItemId.value = null
      checkRestrictions(item)
      emitItems()
      emit('fileRenamed', { item })
  }
}
function cancelEdit(item: Ui5UploadSetItem) {
  editError.value = null
  editedItemId.value = null
  void nextTick(() => document.getElementById(`${item.id}-listItem`)?.focus())
}
/** UploadSet#_handleClick: a click elsewhere in the list confirms the edit; the cancel button cancels it. */
function onListClick(event: MouseEvent) {
  const edited = editedItemId.value ? findItem(editedItemId.value) : null
  if (!edited)
    return
  const target = event.target as HTMLElement
  const buttonId = target.closest('button')?.id ?? ''
  if (buttonId.includes('editButton') || buttonId.includes('cancelButton') || buttonId.includes('okButton'))
    return
  if (!/thumbnail|icon|deleteButton|fileNameEdit-inner/.test(target.id))
    confirmEdit(edited)
}
/** UploadSet#onkeydown: F2 edits / confirms, Escape cancels, Delete removes, Enter confirms. */
function onKeydown(event: KeyboardEvent) {
  const target = event.target as HTMLElement
  const edited = editedItemId.value ? findItem(editedItemId.value) : null
  let item: Ui5UploadSetItem | undefined
  if (edited && target.id === `${edited.id}-fileNameEdit-inner`)
    item = edited
  else if (target.id.endsWith('-listItem'))
    item = findItem(target.id.slice(0, -'-listItem'.length))
  if (!item)
    return
  switch (event.key) {
    case 'F2':
      editedItemId.value === item.id ? confirmEdit(item) : editItem(item)
      break
    case 'Escape':
      cancelEdit(item)
      break
    case 'Delete':
      if (item.enabledRemove !== false && item.visibleRemove !== false && editedItemId.value !== item.id)
        deleteItem(item)
      break
    case 'Enter':
      if (item.id === editedItemId.value)
        confirmEdit(item)
      break
  }
}

// Removing, restarting, terminating and opening items.
const deleteDialog = ref<{ item: Ui5UploadSetItem, message: string } | null>(null)
const deleteMessage = computed(() => deleteDialog.value?.message ?? '')
function deleteItem(item: Ui5UploadSetItem) {
  if (editedItemId.value) {
    const edited = findItem(editedItemId.value)
    if (edited)
      confirmEdit(edited)
    if (editedItemId.value)
      return
  }
  const pressed = createUi5UploadSetItemEvent(item)
  emit('removePressed', pressed)
  if (pressed.isDefaultPrevented())
    return
  const before = createUi5UploadSetItemEvent(item)
  emit('beforeItemRemoved', before)
  if (before.isDefaultPrevented())
    return
  deleteDialog.value = { item, message: item.fileName ? text('UPLOAD_SET_DELETE_TEXT', [item.fileName]) : text('UPLOAD_SET_DELETE_WITHOUT_FILE_NAME_TEXT') }
}
function removeItem(item: Ui5UploadSetItem) {
  const inItems = items.value.some(entry => entry.id === item.id)
  items.value = items.value.filter(entry => entry.id !== item.id)
  incompleteItems.value = incompleteItems.value.filter(entry => entry.id !== item.id)
  restrictionState.delete(item.id)
  inItems ? emitItems() : emitIncompleteItems()
}
/** UploadSet#_handleClosedDeleteDialog */
function closeDeleteDialog(confirmed: boolean) {
  const pending = deleteDialog.value
  deleteDialog.value = null
  if (!confirmed || !pending)
    return
  removeItem(pending.item)
  emit('afterItemRemoved', { item: pending.item })
  void nextTick(() => {
    const first = root.value?.querySelector<HTMLElement>('.sapMUCItem')
    ;(first ?? root.value?.querySelector<HTMLElement>('.sapMUCNoDataPage'))?.focus()
  })
}
function restartItem(item: Ui5UploadSetItem) {
  item.uploadState = 'Ready'
  uploadItemIfGoodToGo(item)
}
const terminateDialog = ref<Ui5UploadSetItem | null>(null)
function openTerminateDialog(item: Ui5UploadSetItem) {
  terminateDialog.value = item
}
/** UploadSet#_handleTerminateRequest: OK terminates an uploading item (or removes a completed one). */
function confirmTerminate() {
  const item = terminateDialog.value
  terminateDialog.value = null
  if (!item)
    return
  if (uploadState(item) === 'Uploading') {
    const event = createUi5UploadSetItemEvent(item)
    emit('beforeUploadTermination', event)
    if (!event.isDefaultPrevented())
      activeUploader.value.terminateItem(item)
  }
  else if (uploadState(item) === 'Complete') {
    removeItem(item)
  }
}
/** UploadSetItem#_handleFileNamePressed */
function openItem(item: Ui5UploadSetItem, linkEvent: { preventDefault?: () => void }) {
  linkEvent.preventDefault?.()
  const event = createUi5UploadSetItemEvent(item)
  emit('openPressed', event)
  if (!event.isDefaultPrevented() && item.url)
    window.open(item.url, '_blank', 'noopener')
}

// Drag and drop of files (UploadSet#_onDragEnterFile, #_onDropFile, #ondragleave).
const messageBox = ref<string | null>(null)
function hasFiles(event: DragEvent) {
  return Array.from(event.dataTransfer?.types ?? []).includes('Files')
}
function onDragEnter(event: DragEvent) {
  if (!hasFiles(event))
    return
  dragIndicator.value = true
  event.preventDefault()
}
function onDragOver(event: DragEvent) {
  if (hasFiles(event))
    event.preventDefault()
}
function onDragLeave(event: DragEvent) {
  if (!event.relatedTarget || !root.value?.contains(event.relatedTarget as Node))
    dragIndicator.value = false
}
async function onDrop(event: DragEvent) {
  if (!hasFiles(event))
    return
  dragIndicator.value = false
  event.preventDefault()
  if (!props.uploadEnabled)
    return
  const entries = Array.from(event.dataTransfer?.items ?? []).map(entry => ({ entry, webkit: entry.webkitGetAsEntry?.() ?? null })).filter(({ webkit }) => webkit)
  const types = entries.map(({ webkit }) => webkit!.isFile ? 'File' : 'Directory')
  if (entries.length > 1 && !props.multiple && !props.directory) {
    messageBox.value = text('UPLOADCOLLECTION_MULTIPLE_FALSE')
    return
  }
  if (entries.length > 1 && props.multiple && !types.every(type => type === 'File')) {
    messageBox.value = text('UPLOAD_SET_DIRECTORY_FALSE')
    return
  }
  if (entries.length && !props.directory && types.every(type => type === 'Directory')) {
    messageBox.value = text('UPLOAD_SET_DIRECTORY_FALSE')
    return
  }
  if (entries.length && props.directory && !types.every(type => type === 'Directory')) {
    messageBox.value = text('UPLOAD_SET_DROP_DIRECTORY')
    return
  }
  const files = entries.length ? await filesFromEntries(entries.map(({ webkit }) => webkit!)) : Array.from(event.dataTransfer?.files ?? [])
  if (files.length)
    processNewFileObjects(files)
}
/** UploadSet#_getFilesFromDataTransferItems: walks dropped directories. */
async function filesFromEntries(entries: FileSystemEntry[]): Promise<File[]> {
  const files: File[] = []
  async function walk(entry: FileSystemEntry): Promise<void> {
    if (entry.isFile) {
      files.push(await new Promise<File>((resolve, reject) => (entry as FileSystemFileEntry).file(resolve, reject)))
    }
    else if (entry.isDirectory) {
      const children = await new Promise<FileSystemEntry[]>(resolve => (entry as FileSystemDirectoryEntry).createReader().readEntries(resolve))
      await Promise.all(children.map(walk))
    }
  }
  await Promise.all(entries.map(walk))
  return files
}

// Selection.
function onSelectionChange(event: unknown) {
  const source = event as { getParameter?: (name: string) => unknown, listItems?: Array<{ getId: () => string }> }
  const listItems = (source.getParameter?.('listItems') ?? source.listItems ?? []) as Array<{ getId: () => string }>
  const changed = listItems.map(listItem => findItem(listItem.getId().replace(/-listItem$/, ''))).filter((item): item is Ui5UploadSetItem => Boolean(item))
  emit('selectionChanged', { items: changed })
}

const root = ref<HTMLElement | null>(null)
/**
 * UploadSet#onAfterRendering keeps the no data page height. The IllustratedMessage picks its size (Auto) after it is
 * mounted, so the height is taken once that size class is there.
 */
function keepNoDataHeight(frames = 20) {
  const noData = root.value?.querySelector<HTMLElement>('.sapMUCNoDataPage')
  const sized = noData?.querySelector('.sapMIllustratedMessage')?.className.match(/sapMIllustratedMessage-(Scene|Dialog|Spot|Dot|Base)/)
  if (noData && sized && noData.offsetHeight) {
    noDataMinHeight.value = `${noData.offsetHeight}px`
    return
  }
  if (frames > 0 && typeof requestAnimationFrame !== 'undefined')
    requestAnimationFrame(() => keepNoDataHeight(frames - 1))
}
onMounted(() => void nextTick(() => keepNoDataHeight()))

defineExpose({
  getId: () => id.value,
  getDomRef: () => root.value,
  getItems: () => items.value,
  getIncompleteItems: () => incompleteItems.value,
  /** UploadSet#upload: uploads all incomplete items that are ready. */
  upload: () => {
    if (props.uploadEnabled)
      incompleteItems.value.forEach(uploadItemIfGoodToGo)
  },
  uploadItem: (item: Ui5UploadSetItem) => uploadItemIfGoodToGo(findItem(item.id) ?? item),
  /** UploadSet#openFileDialog: a new file for the given item (version upload) or new items. */
  openFileDialog: (item?: Ui5UploadSetItem) => {
    if (item && !props.multiple)
      itemToUpdate = item
    openFilePicker()
  },
  getSelectedItems: () => items.value.filter(item => item.selected),
  getSelectedItem: () => {
    const selected = items.value.filter(item => item.selected)
    return selected.length ? selected : null
  },
  setSelectedItemById: (itemId: string, select = true) => {
    if (mode.value !== 'MultiSelect' && select)
      items.value.forEach(item => item.selected = false)
    const item = items.value.find(entry => entry.id === itemId)
    if (item)
      item.selected = select
  },
  selectAll: () => items.value.forEach(item => item.selected = true),
  getDefaultFileUploader: () => fileUploader.value,
  getActiveUploader: () => activeUploader.value,
  /** Adds files as new items (UploadSet#_processNewFileObjects). */
  addFiles: (files: ArrayLike<File>) => processNewFileObjects(files),
  isRestricted: (item: Ui5UploadSetItem) => isRestricted(item),
})
</script>

<template>
  <div :id="id" ref="root" :data-sap-ui="id" class="sapMUC sapMUS" @dragenter="onDragEnter" @dragover="onDragOver" @dragleave="onDragLeave" @drop="onDrop">
    <div :id="`${id}-drag-drop-area`" class="sapMUCDragDropOverlay sapMUCDragDropOverlayHide">
      <div class="sapMUCDragDropIndicator" />
    </div>
    <Ui5List
      :id="`${id}-list`"
      class="sapMUCList"
      :mode="mode"
      :list-aria-described-by="`${id}-listRoleDescription`"
      :no-data-item="renderNoData"
      @selection-change="onSelectionChange"
      @click="onListClick"
      @keydown="onKeydown"
    >
      <template #headerToolbar>
        <component :is="renderToolbar()" />
      </template>
      <template #itemControls>
        <component :is="node" v-for="node in renderItems()" :key="String(node.key)" />
      </template>
    </Ui5List>
    <Teleport to="body">
      <span :id="`${id}-listRoleDescription`" class="sapUiInvisibleText" aria-hidden="true">{{ text('UPLOAD_SET_LIST_ROLE_DESCRIPTION') }}</span>
      <span :id="illustrationLabelId" class="sapUiInvisibleText" aria-hidden="true">{{ text('UPLOAD_SET_ILLUSTRATED_MESSAGE') }}</span>
      <template v-for="item in allItems" :key="item.id">
        <span :id="`${item.id}-editInvisibleText`" class="sapUiInvisibleText" aria-hidden="true">{{ text('UPLOAD_SET_EDIT_BUTTON_ARIA_LABEL') }}</span>
        <span :id="`${item.id}-deleteInvisibleText`" class="sapUiInvisibleText" aria-hidden="true">{{ text('UPLOAD_SET_DELETE_BUTTON_ARIA_LABEL') }}</span>
      </template>
    </Teleport>
    <!-- MessageBox.warning of UploadSet#_handleItemDelete -->
    <Ui5Dialog v-if="deleteDialog" :id="`${id}-deleteDialog`" class="sapMMessageBox sapMMessageBoxWarning" type="Message" state="Warning" icon="sap-icon://warning" :title="text('UPLOAD_SET_DELETE_TITLE')" :open="true" @update:open="!$event && closeDeleteDialog(false)">
      <Ui5Text :text="deleteMessage" />
      <template #buttons>
        <Ui5Button :text="text('MSGBOX_DELETE')" type="Emphasized" @press="closeDeleteDialog(true)" />
        <Ui5Button :text="text('MSGBOX_CANCEL')" @press="closeDeleteDialog(false)" />
      </template>
    </Ui5Dialog>
    <!-- The termination Dialog of UploadSet#_handleTerminateRequest -->
    <Ui5Dialog v-if="terminateDialog" :id="`${id}-teminateDialog`" :title="text('UPLOAD_SET_TERMINATE_TITLE')" :open="true" @update:open="!$event && (terminateDialog = null)">
      <Ui5Text :text="text('UPLOAD_SET_TERMINATE_TEXT')" />
      <Ui5List>
        <template #itemControls>
          <Ui5StandardListItem :title="terminateDialog.fileName ?? ''" :icon="ui5UploadSetItemIcon(terminateDialog.fileName, terminateDialog.mediaType)" />
        </template>
      </Ui5List>
      <template #buttons>
        <Ui5Button :text="text('UPLOAD_SET_OKBUTTON_TEXT')" type="Emphasized" @press="confirmTerminate" />
        <Ui5Button :text="text('UPLOAD_SET_CANCEL_BUTTON_TEXT')" @press="terminateDialog = null" />
      </template>
    </Ui5Dialog>
    <!-- MessageBox.error of the drop restrictions -->
    <Ui5Dialog v-if="messageBox" class="sapMMessageBox sapMMessageBoxError" type="Message" state="Error" icon="sap-icon://error" :title="text('MSGBOX_TITLE_ERROR')" :open="true" @update:open="!$event && (messageBox = null)">
      <Ui5Text :text="messageBox" />
      <template #buttons>
        <Ui5Button :text="text('MSGBOX_CLOSE')" type="Emphasized" @press="messageBox = null" />
      </template>
    </Ui5Dialog>
  </div>
</template>
