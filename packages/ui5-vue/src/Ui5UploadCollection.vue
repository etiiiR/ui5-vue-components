<script setup lang="ts">
import type { Component, VNode } from 'vue'
import type { Ui5FileUploaderFileNameEvent, Ui5FileUploaderFileSizeExceedEvent, Ui5FileUploaderTypeMissmatchEvent } from './ui5FileUploader'
import type { Ui5FileUploaderXhrCallbacks } from './ui5FileUploaderRequests'
import type { Ui5UploadCollectionChangeEvent, Ui5UploadCollectionItem, Ui5UploadCollectionParameter, Ui5UploadCollectionProps, Ui5UploadCollectionRequestEvent, Ui5UploadCollectionUploadCompleteEvent } from './ui5UploadCollection'
import { computed, h, nextTick, onMounted, onUpdated, reactive, ref, shallowRef, useId, watch } from 'vue'
import { ui5SlotChildren } from './internal/ui5SlotChildren'
import Ui5BusyIndicator from './Ui5BusyIndicator.vue'
import Ui5Button from './Ui5Button.vue'
import Ui5CustomListItem from './Ui5CustomListItem.vue'
import Ui5Dialog from './Ui5Dialog.vue'
import Ui5FileUploader from './Ui5FileUploader.vue'
import { Ui5FileUploaderRequests } from './ui5FileUploaderRequests'
import { sapIconRegistry } from './ui5IconRegistry'
import Ui5Image from './Ui5Image.vue'
import Ui5Input from './Ui5Input.vue'
import Ui5Label from './Ui5Label.vue'
import Ui5Link from './Ui5Link.vue'
import Ui5List from './Ui5List.vue'
import Ui5ObjectAttribute from './Ui5ObjectAttribute.vue'
import Ui5ObjectMarker from './Ui5ObjectMarker.vue'
import Ui5ObjectStatus from './Ui5ObjectStatus.vue'
import Ui5OverflowToolbar from './Ui5OverflowToolbar.vue'
import Ui5StandardListItem from './Ui5StandardListItem.vue'
import Ui5Text from './Ui5Text.vue'
import Ui5Title from './Ui5Title.vue'
import Ui5ToolbarSpacer from './Ui5ToolbarSpacer.vue'
import { splitUi5UploadCollectionFilename, ui5UploadCollectionIcon, ui5UploadCollectionListItemClass, validateUi5UploadCollectionRename } from './ui5UploadCollection'
import Ui5UploadCollectionToolbarPlaceholder from './Ui5UploadCollectionToolbarPlaceholder.vue'
import { getUi5UploadSetMessage } from './ui5UploadSetMessages'

/**
 * sap.m.UploadCollection (SAPUI5 1.153, deprecated since 1.88): a List of attachments with the "Attachments (n)" toolbar
 * and its upload button, items with icon (link-like when they have a URL), file name link or rename input, markers,
 * attributes, statuses and the Rename / Delete buttons. Files upload right away (instantUpload) or are listed as pending
 * until upload(); the change event lets the app add header parameters (for example a CSRF token or a slug) first.
 *
 * Migration: use Ui5UploadSet (list) or Ui5UploadSetwithTable (table) for new code.
 */
const props = withDefaults(defineProps<Ui5UploadCollectionProps>(), {
  id: undefined,
  items: () => [],
  fileType: null,
  maximumFilenameLength: null,
  maximumFileSize: null,
  mimeType: null,
  multiple: false,
  noDataText: null,
  noDataDescription: null,
  sameFilenameAllowed: false,
  showSeparators: 'All',
  uploadEnabled: true,
  uploadUrl: '../../../upload',
  instantUpload: true,
  numberOfAttachmentsText: null,
  mode: 'None',
  uploadButtonInvisible: false,
  terminationEnabled: true,
  headerParameters: () => [],
  parameters: () => [],
})
const emit = defineEmits<{
  'update:items': [value: Ui5UploadCollectionItem[]]
  'change': [event: Ui5UploadCollectionChangeEvent]
  'fileDeleted': [event: { documentId: string | null | undefined, item: Ui5UploadCollectionItem }]
  'filenameLengthExceed': [event: { documentId?: string, files: Array<{ name: string }> }]
  'fileRenamed': [event: { documentId: string | null | undefined, fileName: string, item: Ui5UploadCollectionItem }]
  'fileSizeExceed': [event: { documentId?: string, fileSize: number, files: Array<{ name: string, fileSize: number }> }]
  'typeMissmatch': [event: { documentId?: string, fileType?: string, mimeType?: string, files: Array<{ name: string, fileType?: string, mimeType?: string }> }]
  'uploadComplete': [event: Ui5UploadCollectionUploadCompleteEvent]
  'uploadTerminated': [event: Ui5UploadCollectionRequestEvent]
  'beforeUploadStarts': [event: Ui5UploadCollectionRequestEvent]
  'selectionChange': [event: { selectedItem: Ui5UploadCollectionItem | null, selectedItems: Ui5UploadCollectionItem[], selectAll: boolean }]
  /** UploadCollectionItem#press (instead of opening the URL). */
  'itemPress': [event: { item: Ui5UploadCollectionItem }]
}>()
const slots = defineSlots<{ toolbarContent?: () => unknown, infoToolbar?: () => unknown }>()
const generatedId = useId()
const id = computed(() => props.id ?? `ui5-upload-collection-${generatedId}`)
const text = getUi5UploadSetMessage

const items = ref<Ui5UploadCollectionItem[]>(props.items.map(item => reactive({ ...item })))
watch(() => props.items, value => items.value = value.map(item => reactive({ ...item })))
/** Files being uploaded (instantUpload) or waiting for upload() (pending). */
interface Ui5UploadCollectionRow { id: string, fileName: string, file: File, status: 'uploading' | 'pending', percent: number, requestId: string }
const rows = ref<Ui5UploadCollectionRow[]>([])
const allCount = computed(() => rows.value.length + items.value.length)

// The upload button (UploadCollection#_getFileUploader) and the uploads.
const uploaderCounter = ref(1)
const fileUploader = shallowRef<{ getInputReference: () => HTMLInputElement | null } | null>(null)
const extraHeaders: Ui5UploadCollectionParameter[] = []
const extraParameters: Ui5UploadCollectionParameter[] = []
let requestId = 0
const requestIdName = `requestId${Date.now()}`
const requests = new Ui5FileUploaderRequests()
let rowCounter = 0
function onFileUploaderChange(event: { files: File[] }) {
  const files = Array.from(event.files ?? [])
  if (!files.length)
    return
  extraHeaders.length = 0
  extraParameters.length = 0
  emit('change', { files, addHeaderParameter: parameter => extraHeaders.push(parameter), addParameter: parameter => extraParameters.push(parameter) })
  requestId++
  const created = files.map<Ui5UploadCollectionRow>(file => reactive({ id: `${id.value}-upload${++rowCounter}`, fileName: file.name, file, status: props.instantUpload ? 'uploading' : 'pending', percent: 0, requestId: String(requestId) }))
  rows.value = [...created.reverse(), ...rows.value]
  if (props.instantUpload)
    void nextTick(() => send(created))
  else
    uploaderCounter.value++
}
function headerParameterLookup(headers: Array<{ name: string | null, value: string | null }>) {
  return (name?: string) => {
    const list = headers.map(header => ({ name: String(header.name), value: String(header.value) }))
    return name ? list.find(header => header.name === name) : list
  }
}
function send(toSend: Ui5UploadCollectionRow[]) {
  const headers = [...props.headerParameters, ...extraHeaders, { name: requestIdName, value: toSend[0]?.requestId ?? '' }]
  const callbacks: Ui5FileUploaderXhrCallbacks = {
    uploadStart: (event) => {
      // UploadCollection#_onUploadStart adds the language and lets the app add headers (beforeUploadStarts).
      event.requestHeaders?.push({ name: 'accept-language', value: (typeof navigator !== 'undefined' ? navigator.language : 'en') || 'en' })
      emit('beforeUploadStarts', { fileName: event.fileName ?? '', getHeaderParameter: headerParameterLookup(event.requestHeaders ?? []), addHeaderParameter: parameter => event.requestHeaders?.push(parameter) })
    },
    uploadProgress: (event) => {
      const row = toSend.find(entry => entry.fileName === event.fileName)
      if (row && event.lengthComputable)
        row.percent = Math.round(event.loaded / event.total * 100)
    },
    uploadComplete: (event) => {
      rows.value = rows.value.filter(entry => entry.fileName !== event.fileName || !toSend.includes(entry))
      const file = { fileName: event.fileName ?? '', responseRaw: event.responseRaw, reponse: event.response, status: event.status ?? 0, headers: event.headers ?? {}, requestHeaders: event.requestHeaders ?? [] }
      emit('uploadComplete', { files: [file], readyStateXHR: event.readyStateXHR ?? 4, response: event.response, status: event.status ?? 0, getParameter: name => (file as Record<string, unknown>)[name] })
    },
    uploadAborted: (event) => {
      rows.value = rows.value.filter(entry => entry.fileName !== event.fileName)
      emit('uploadTerminated', { fileName: event.fileName ?? '', getHeaderParameter: headerParameterLookup(event.requestHeaders ?? []) })
    },
  }
  for (const row of toSend)
    row.status = 'uploading'
  requests.send(toSend.map(row => row.file), { url: props.uploadUrl, method: 'POST', useMultipart: false, fieldName: 'uploadCollection', dataFieldName: 'uploadCollection-data', additionalData: null, parameters: [...props.parameters, ...extraParameters], headerParameters: headers }, callbacks)
}
/** UploadCollection#upload: sends the pending files. */
function upload() {
  if (!props.instantUpload)
    send(rows.value.filter(row => row.status === 'pending'))
}
function typeFromName(fileName: string) {
  const index = fileName.lastIndexOf('.')
  return index < 0 ? '' : fileName.slice(index + 1)
}
function renderFileUploader() {
  return h(Ui5FileUploader as Component, {
    id: `${id.value}-${uploaderCounter.value}-uploader`,
    key: uploaderCounter.value,
    ref: (instance: unknown) => fileUploader.value = instance as typeof fileUploader.value,
    buttonOnly: true,
    buttonText: text(props.instantUpload ? 'UPLOADCOLLECTION_UPLOAD' : 'UPLOADCOLLECTION_ADD'),
    iconOnly: false,
    enabled: props.uploadEnabled,
    fileType: props.fileType,
    icon: '',
    iconFirst: false,
    // style "Transparent", passed as button type: the toolbar clones its content (see Ui5FileUploader#_buttonType).
    _buttonType: 'Transparent',
    maximumFilenameLength: props.maximumFilenameLength,
    maximumFileSize: props.maximumFileSize,
    mimeType: props.mimeType,
    multiple: props.multiple,
    name: 'uploadCollection',
    sameFilenameAllowed: true,
    uploadUrl: props.uploadUrl,
    useMultipart: false,
    sendXHR: true,
    onChange: onFileUploaderChange,
    onFilenameLengthExceed: (event: Ui5FileUploaderFileNameEvent) => emit('filenameLengthExceed', { files: [{ name: event.fileName }] }),
    onFileSizeExceed: (event: Ui5FileUploaderFileSizeExceedEvent) => emit('fileSizeExceed', { fileSize: event.fileSize, files: [{ name: event.fileName, fileSize: event.fileSize }] }),
    onTypeMissmatch: (event: Ui5FileUploaderTypeMissmatchEvent) => emit('typeMissmatch', { fileType: event.fileType ?? typeFromName(event.fileName), mimeType: event.mimeType, files: [{ name: event.fileName, fileType: event.fileType, mimeType: event.mimeType }] }),
  })
}
const titleText = computed(() => props.numberOfAttachmentsText || text('UPLOADCOLLECTION_ATTACHMENTS', [allCount.value]))
/** UploadCollection#_getListHeader: the default toolbar or the toolbarContent with the button at the placeholder. */
function toolbarContent(): VNode[] {
  const uploader = props.uploadButtonInvisible ? h('span', { 'class': 'sapUiHiddenPlaceholder', 'aria-hidden': 'true' }) : renderFileUploader()
  const own = ui5SlotChildren(slots.toolbarContent?.())
  if (!own.length)
    return [h(Ui5Title as Component, { id: `${id.value}-numberOfAttachmentsTitle`, text: titleText.value }), h(Ui5ToolbarSpacer as Component), uploader]
  const index = own.findIndex(node => node.type === Ui5UploadCollectionToolbarPlaceholder)
  return index < 0 ? own : [...own.slice(0, index), uploader, h('span', { 'class': 'sapUiHiddenPlaceholder', 'aria-hidden': 'true' }), ...own.slice(index + 1)]
}

// Editing, deleting, terminating.
const editedId = ref<string | null>(null)
const editValue = ref('')
const editError = ref<string | null>(null)
function startEdit(item: Ui5UploadCollectionItem) {
  if (editedId.value && editedId.value !== item.id) {
    const edited = items.value.find(entry => entry.id === editedId.value)
    if (edited)
      confirmEdit(edited)
    if (editedId.value)
      return
  }
  editedId.value = item.id
  editValue.value = splitUi5UploadCollectionFilename(item.fileName ?? '').name
  editError.value = null
  void nextTick(() => (document.getElementById(`${item.id}-ta_editFileName-inner`) as HTMLInputElement | null)?.focus())
}
function confirmEdit(item: Ui5UploadCollectionItem) {
  const input = document.getElementById(`${item.id}-ta_editFileName-inner`) as HTMLInputElement | null
  if (input)
    editValue.value = input.value
  const outcome = validateUi5UploadCollectionRename(item, editValue.value, items.value, props.sameFilenameAllowed)
  if (outcome.result === 'empty' || outcome.result === 'exists') {
    editError.value = text(outcome.result === 'empty' ? 'UPLOADCOLLECTION_TYPE_FILENAME' : 'UPLOADCOLLECTION_EXISTS')
    return
  }
  editedId.value = null
  editError.value = null
  if (outcome.result === 'renamed') {
    item.fileName = outcome.fileName
    emit('update:items', [...items.value])
    emit('fileRenamed', { documentId: item.documentId, fileName: outcome.fileName!, item })
  }
}
function cancelEdit() {
  editedId.value = null
  editError.value = null
}
const deleteTarget = shallowRef<Ui5UploadCollectionItem | Ui5UploadCollectionRow | null>(null)
const deleteText = computed(() => {
  const name = deleteTarget.value?.fileName
  return name ? text('UPLOADCOLLECTION_DELETE_TEXT', [name]) : text('UPLOADCOLLECTION_DELETE_WITHOUT_FILENAME_TEXT')
})
function closeDelete(confirmed: boolean) {
  const target = deleteTarget.value
  deleteTarget.value = null
  if (!confirmed || !target)
    return
  if ('status' in target) {
    rows.value = rows.value.filter(row => row.id !== target.id)
    return
  }
  items.value = items.value.filter(item => item.id !== target.id)
  emit('update:items', [...items.value])
  emit('fileDeleted', { documentId: target.documentId, item: target })
}
const terminateTarget = shallowRef<Ui5UploadCollectionRow | null>(null)
function confirmTerminate() {
  const target = terminateTarget.value
  terminateTarget.value = null
  if (target)
    requests.abort(false, { uploadAborted: () => {} }, requestIdName, target.requestId)
  rows.value = rows.value.filter(row => row.id !== target?.id)
  if (target)
    emit('uploadTerminated', { fileName: target.fileName, getHeaderParameter: () => undefined })
}
function pressItem(item: Ui5UploadCollectionItem) {
  emit('itemPress', { item })
  if (item.url && !editError.value)
    window.open(item.url, '_blank', 'noopener')
}

// Rendering (UploadCollection#_mapItemToListItem, #_renderContent, #_getButtons, #_createIcon).
const markerWidths = ref<Record<string, number>>({})
const root = ref<HTMLElement | null>(null)
/** UploadCollection#_truncateFileName: the file name leaves room for the markers. */
onUpdated(measureMarkers)
onMounted(() => {
  void nextTick(measureMarkers)
  // The marker widths depend on the 72 font: measure again once it is loaded.
  if (typeof document !== 'undefined')
    void document.fonts?.ready.then(measureMarkers)
})
function measureMarkers() {
  const next: Record<string, number> = {}
  for (const item of items.value) {
    const markers = root.value?.querySelectorAll<HTMLElement>(`[id="${item.id}-cli"] .sapMUCObjectMarker`) ?? []
    let width = 0
    markers.forEach(marker => width += marker.offsetWidth + 8)
    if (width)
      next[item.id] = width
  }
  if (JSON.stringify(next) !== JSON.stringify(markerWidths.value))
    markerWidths.value = next
}
function iconNode(item: Ui5UploadCollectionItem) {
  const label = item.ariaLabelForPicture || item.fileName || ''
  if (item.thumbnailUrl)
    return h(Ui5Image as Component, { id: `${item.id}-ia_imageHL`, src: item.thumbnailUrl, decorative: false, alt: label, class: 'sapMUCItemImage sapMUCItemIcon', onPress: () => pressItem(item) })
  const src = ui5UploadCollectionIcon(item.fileName)
  const info = sapIconRegistry[src.slice('sap-icon://'.length)]
  const active = Boolean(item.url)
  const placeholder = src === 'sap-icon://card' ? (active ? 'sapMUCItemPlaceholder' : 'sapMUCItemPlaceholderInactive') : null
  return h('span', {
    'id': `${item.id}-ia_iconHL`,
    'role': active ? 'button' : 'img',
    'tabindex': active ? 0 : undefined,
    'aria-label': label,
    'data-sap-ui-icon-content': info?.content,
    'class': ['sapUiIcon', active ? 'sapMUCItemIcon sapUiIconPointer' : 'sapMUCItemIconInactive', placeholder, { sapUiIconMirrorInRTL: info && !info.suppressMirroring }],
    'style': 'font-family: SAP-icons;',
    'onClick': active ? () => pressItem(item) : undefined,
  })
}
function separated(nodes: VNode[]): VNode[] {
  return nodes.flatMap((node, index) => index < nodes.length - 1 ? [node, h('div', { class: 'sapMUCSeparator' }, ' · ')] : [node])
}
function itemButtons(item: Ui5UploadCollectionItem): VNode[] {
  if (!props.instantUpload)
    return [h(Ui5Button as Component, { id: `${item.id}-deleteButton`, icon: 'sap-icon://decline', tooltip: text('UPLOADCOLLECTION_DELETEBUTTON_TEXT'), enabled: item.enableDelete !== false, class: 'sapMUCDeleteBtn', onPress: () => deleteTarget.value = item })]
  if (editedId.value === item.id) {
    return [
      h(Ui5Button as Component, { id: `${item.id}-okButton`, text: text('UPLOADCOLLECTION_RENAMEBUTTON_TEXT'), type: 'Transparent', class: 'sapMUCOkBtn sapMUCFirstButton', onPress: () => confirmEdit(item) }),
      h(Ui5Button as Component, { id: `${item.id}-cancelButton`, text: text('UPLOADCOLLECTION_CANCELBUTTON_TEXT'), type: 'Transparent', class: 'sapMUCCancelBtn', onPress: cancelEdit }),
    ]
  }
  const buttons: Array<{ node: VNode, edit: boolean }> = []
  if (item.visibleEdit !== false)
    buttons.push({ edit: true, node: h(Ui5Button as Component, { id: `${item.id}-editButton`, icon: 'sap-icon://edit', tooltip: text('UPLOADCOLLECTION_EDITBUTTON_TEXT'), enabled: item.enableEdit !== false, onPress: () => startEdit(item) }) })
  if (item.visibleDelete !== false)
    buttons.push({ edit: false, node: h(Ui5Button as Component, { id: `${item.id}-deleteButton`, icon: 'sap-icon://decline', tooltip: text('UPLOADCOLLECTION_DELETEBUTTON_TEXT'), enabled: item.enableDelete !== false, onPress: () => deleteTarget.value = item }) })
  // UploadCollection#_renderButtons: sapMUCFirstButton on all but the last button.
  return buttons.map(({ node, edit }, index) => h(node, { class: [edit ? 'sapMUCEditBtn' : 'sapMUCDeleteBtn', { sapMUCFirstButton: index < buttons.length - 1 }] }))
}
function fileNameNode(item: Ui5UploadCollectionItem) {
  if (editedId.value === item.id) {
    const split = splitUi5UploadCollectionFilename(item.fileName ?? '')
    const max = props.maximumFilenameLength ?? 0
    return h(Ui5Input as Component, {
      'id': `${item.id}-ta_editFileName`,
      'class': 'sapMUCEditBox',
      'type': 'Text',
      'value': editValue.value,
      'fieldWidth': '75%',
      'description': split.extension,
      'maxLength': max - split.extension.length > 0 ? max - split.extension.length : undefined,
      'valueState': editError.value ? 'Error' : 'None',
      'valueStateText': editError.value ?? undefined,
      'showValueStateMessage': Boolean(editError.value),
      'onUpdate:value': (value: string) => editValue.value = value,
    })
  }
  const width = markerWidths.value[item.id]
  return h(Ui5Link as Component, { id: `${item.id}-ta_filenameHL`, class: 'sapMUCFileName', text: item.fileName ?? '', enabled: Boolean(item.url), style: width ? `max-width: calc(100% - ${width}px)` : undefined, onPress: () => pressItem(item) })
}
function renderItem(item: Ui5UploadCollectionItem, index: number, count: number) {
  const markers = item.markers ?? []
  const attributes = item.attributes ?? []
  const statuses = item.statuses ?? []
  return h(Ui5CustomListItem as Component, { 'key': item.id, 'id': `${item.id}-cli`, 'class': ['sapMUCItem', ui5UploadCollectionListItemClass(index, count)], 'tooltip': item.tooltip ?? undefined, 'selected': Boolean(item.selected), 'onUpdate:selected': (value: boolean) => item.selected = value }, {
    default: () => [
      iconNode(item),
      h('span', { class: 'sapMUCTextButtonContainer' }, [
        h('div', { class: ['sapMUCTextContainer', { sapMUCEditMode: editedId.value === item.id }] }, [
          fileNameNode(item),
          markers.length ? h('div', { class: 'sapMUCObjectMarkerContainer', style: editedId.value === item.id ? 'display: none' : undefined }, markers.map(marker => h(Ui5ObjectMarker as Component, { type: marker.type, visible: marker.visible !== false, class: 'sapMUCObjectMarker' }))) : null,
          attributes.length ? h('div', { class: 'sapMUCAttrContainer', tabindex: -1 }, separated(attributes.map(attribute => h(Ui5ObjectAttribute as Component, { ...attribute, class: 'sapMUCAttr' })))) : null,
          statuses.length ? h('div', { class: 'sapMUCStatusContainer', tabindex: -1 }, separated(statuses.map(status => h(Ui5ObjectStatus as Component, { ...status, tooltip: `${status.title ?? ''}:${status.text ?? ''}` })))) : null,
        ]),
        h('div', { class: 'sapMUCButtonContainer' }, itemButtons(item)),
      ]),
    ],
  })
}
function renderRow(row: Ui5UploadCollectionRow, index: number, count: number) {
  const uploading = row.status === 'uploading'
  return h(Ui5CustomListItem as Component, { key: row.id, id: `${row.id}-cli`, class: ['sapMUCItem', ui5UploadCollectionListItemClass(index, count)] }, {
    default: () => [
      uploading ? h(Ui5BusyIndicator as Component, { id: `${row.id}-ia_indicator`, class: 'sapMUCloadingIcon' }) : iconNode({ id: row.id, fileName: row.fileName }),
      h('span', { class: 'sapMUCTextButtonContainer' }, [
        h('div', { class: 'sapMUCTextContainer' }, [
          h(Ui5Link as Component, { id: `${row.id}-ta_filenameHL`, class: 'sapMUCFileName', text: row.fileName, enabled: false }),
          uploading ? h(Ui5Label as Component, { id: `${row.id}-ta_progress`, class: 'sapMUCProgress', text: text('UPLOADCOLLECTION_UPLOADING', [row.percent]) }) : h('div', { class: 'sapMUCAttrContainer', tabindex: -1 }, [h(Ui5ObjectAttribute as Component, { text: String(row.file.size), class: 'sapMUCAttr' })]),
        ]),
        h('div', { class: 'sapMUCButtonContainer' }, [
          uploading
            ? h(Ui5Button as Component, { id: `${row.id}-terminateButton`, icon: 'sap-icon://decline', tooltip: text('UPLOADCOLLECTION_TERMINATEBUTTON_TEXT'), visible: props.terminationEnabled, class: 'sapMUCDeleteBtn', onPress: () => terminateTarget.value = row })
            : h(Ui5Button as Component, { id: `${row.id}-deleteButton`, icon: 'sap-icon://decline', tooltip: text('UPLOADCOLLECTION_DELETEBUTTON_TEXT'), class: 'sapMUCDeleteBtn', onPress: () => deleteTarget.value = row }),
        ]),
      ]),
    ],
  })
}
function renderItems(): VNode[] {
  const count = allCount.value
  return [...rows.value.map((row, index) => renderRow(row, index, count)), ...items.value.map((item, index) => renderItem(item, rows.value.length + index, count))]
}
function icon(name: string, size: string) {
  return h('span', { 'role': 'presentation', 'aria-hidden': 'true', 'aria-label': name, 'data-sap-ui-icon-content': sapIconRegistry[name]?.content, 'class': ['sapUiIcon', { sapUiIconMirrorInRTL: !sapIconRegistry[name]?.suppressMirroring }], 'style': `font-family: SAP-icons; font-size: ${size};` })
}
/** UploadCollectionRenderer#renderNoData */
function renderNoData() {
  return h('li', { id: `${id.value}-list-nodata`, tabindex: 0, role: 'listitem', class: 'sapMLIBFocusable sapMLIB sapMUCNoDataPage' }, [
    icon('document', '6rem'),
    h('div', { id: `${id.value}-no-data-text`, class: 'sapMUCNoDataText' }, props.noDataText || text('UPLOADCOLLECTION_NO_DATA_TEXT')),
    props.uploadEnabled ? h('div', { id: `${id.value}-no-data-description`, class: 'sapMUCNoDataDescription' }, props.noDataDescription || text('UPLOADCOLLECTION_NO_DATA_DESCRIPTION')) : null,
  ])
}

// Drag and drop (UploadCollection#_onDragEnterUIArea … #_onDropOnUploadCollection).
const overlayVisible = ref(false)
const overlayActive = ref(false)
function hasFiles(event: DragEvent) {
  return Array.from(event.dataTransfer?.types ?? []).includes('Files')
}
function onDragEnter(event: DragEvent) {
  if (props.uploadEnabled && hasFiles(event)) {
    overlayVisible.value = true
    overlayActive.value = (event.target as HTMLElement).classList?.contains('sapMUCDragDropOverlay')
  }
}
function onDragLeave(event: DragEvent) {
  if (!event.relatedTarget || !root.value?.contains(event.relatedTarget as Node))
    overlayVisible.value = false
}
function onDrop(event: DragEvent) {
  if (!hasFiles(event))
    return
  event.preventDefault()
  overlayVisible.value = false
  if (!props.uploadEnabled)
    return
  const files = Array.from(event.dataTransfer?.files ?? [])
  if (!props.multiple && files.length > 1) {
    dropError.value = true
    return
  }
  onFileUploaderChange({ files })
}
const dropError = ref(false)

defineExpose({
  getId: () => id.value,
  getDomRef: () => root.value,
  getItems: () => items.value,
  upload,
  /** UploadCollection#openFileDialog */
  openFileDialog: () => fileUploader.value?.getInputReference()?.click(),
  getSelectedItems: () => items.value.filter(item => item.selected),
  getSelectedItem: () => items.value.find(item => item.selected) ?? null,
  setSelectedItemById: (itemId: string, select = true) => {
    const item = items.value.find(entry => entry.id === itemId)
    if (item)
      item.selected = select
  },
  selectAll: () => items.value.forEach(item => item.selected = true),
  downloadItem: (item: Ui5UploadCollectionItem) => {
    if (!item.url)
      return false
    window.open(item.url, '_blank', 'noopener')
    return true
  },
  getInternalRequestHeaderNames: () => [requestIdName, 'accept-language'],
})
</script>

<template>
  <div :id="id" ref="root" :data-sap-ui="id" class="sapMUC" @dragenter="onDragEnter" @dragover.prevent @dragleave="onDragLeave" @drop="onDrop">
    <div :id="`${id}-drag-drop-area`" class="sapMUCDragDropOverlay" :class="{ sapMUCDragDropOverlayHide: !overlayVisible, sapMUCDropIndicator: overlayActive }">
      <div class="sapMUCDragDropIndicator">
        <component :is="icon('upload-to-cloud', '4rem')" />
        <Ui5Text :text="text(overlayActive ? 'UPLOADCOLLECTION_DROP_FILE_INDICATOR' : 'UPLOADCOLLECTION_DRAG_FILE_INDICATOR')" />
      </div>
    </div>
    <Ui5List :id="`${id}-list`" class="sapMUCList" :mode="mode" :show-separators="showSeparators" :aria-labelled-by="[`${id}-numberOfAttachmentsTitle`]" :list-aria-described-by="`${id}-listRoleDescription`" :no-data-item="renderNoData" :no-data-item-keeps-after-area="true" @selection-change="emit('selectionChange', { selectedItem: items.find(item => item.selected) ?? null, selectedItems: items.filter(item => item.selected), selectAll: false })">
      <template #headerToolbar>
        <component :is="h(Ui5OverflowToolbar as Component, { id: `${id}-toolbar` }, { default: toolbarContent })" />
      </template>
      <template v-if="slots.infoToolbar" #infoToolbar>
        <slot name="infoToolbar" />
      </template>
      <template #itemControls>
        <component :is="node" v-for="node in renderItems()" :key="String(node.key)" />
      </template>
    </Ui5List>
    <Teleport to="body">
      <span :id="`${id}-listRoleDescription`" class="sapUiInvisibleText" aria-hidden="true">{{ text('LIST_ROLE_DESCRIPTION') }}</span>
    </Teleport>
    <Ui5Dialog v-if="deleteTarget" :id="`${id}-deleteDialog`" class="sapMMessageBox sapMMessageBoxWarning" type="Message" state="Warning" icon="sap-icon://warning" :title="text('UPLOADCOLLECTION_DELETE_TITLE')" :open="true" @update:open="!$event && closeDelete(false)">
      <Ui5Text :text="deleteText" />
      <template #buttons>
        <Ui5Button :text="text('UPLOADCOLLECTION_OKBUTTON_TEXT')" type="Emphasized" @press="closeDelete(true)" />
        <Ui5Button :text="text('UPLOADCOLLECTION_CANCELBUTTON_TEXT')" @press="closeDelete(false)" />
      </template>
    </Ui5Dialog>
    <Ui5Dialog v-if="terminateTarget" :id="`${id}-teminateDialog`" :title="text('UPLOADCOLLECTION_TERMINATE_TITLE')" :open="true" @update:open="!$event && (terminateTarget = null)">
      <Ui5Text :text="text('UPLOADCOLLECTION_TERMINATE_TEXT')" />
      <Ui5List>
        <template #itemControls>
          <Ui5StandardListItem :title="terminateTarget.fileName" :icon="ui5UploadCollectionIcon(terminateTarget.fileName)" />
        </template>
      </Ui5List>
      <template #buttons>
        <Ui5Button :text="text('UPLOADCOLLECTION_OKBUTTON_TEXT')" type="Emphasized" @press="confirmTerminate" />
        <Ui5Button :text="text('UPLOADCOLLECTION_CANCELBUTTON_TEXT')" @press="terminateTarget = null" />
      </template>
    </Ui5Dialog>
    <Ui5Dialog v-if="dropError" class="sapMMessageBox sapMMessageBoxError" type="Message" state="Error" icon="sap-icon://error" :title="text('MSGBOX_TITLE_ERROR')" :open="true" @update:open="!$event && (dropError = false)">
      <Ui5Text :text="text('UPLOADCOLLECTION_MULTIPLE_FALSE')" />
      <template #buttons>
        <Ui5Button :text="text('MSGBOX_CLOSE')" type="Emphasized" @press="dropError = false" />
      </template>
    </Ui5Dialog>
  </div>
</template>
