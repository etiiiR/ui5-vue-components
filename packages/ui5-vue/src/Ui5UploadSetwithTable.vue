<script setup lang="ts">
import type { Component, VNode } from 'vue'
import type { Ui5FileUploaderFileNameEvent, Ui5FileUploaderTypeMissmatchEvent } from './ui5FileUploader'
import type { Ui5UploadSetHeaderField } from './ui5UploadSet'
import type { Ui5FilePreviewKind, Ui5UploaderTableItemListeners, Ui5UploadItem, Ui5UploadSetwithTableActionPlaceholderType, Ui5UploadSetwithTableProps, Ui5UploadSetwithTableUploadCompletedEvent } from './ui5UploadSetwithTable'
import { computed, h, onBeforeUnmount, onMounted, provide, ref, shallowRef, useId, watch } from 'vue'
import Ui5Bar from './Ui5Bar.vue'
import Ui5Button from './Ui5Button.vue'
import Ui5Carousel from './Ui5Carousel.vue'
import Ui5Dialog from './Ui5Dialog.vue'
import Ui5FileUploader from './Ui5FileUploader.vue'
import Ui5IllustratedMessage from './Ui5IllustratedMessage.vue'
import Ui5Image from './Ui5Image.vue'
import Ui5Input from './Ui5Input.vue'
import Ui5Label from './Ui5Label.vue'
import Ui5PdfViewer from './Ui5PdfViewer.vue'
import Ui5Text from './Ui5Text.vue'
import Ui5Title from './Ui5Title.vue'
import { createUi5UploadSetItemEvent, splitUi5UploadSetFileName, ui5UploadSetTypes } from './ui5UploadSet'
import { getUi5UploadSetMessage } from './ui5UploadSetMessages'
import { assertUi5FileNameValidationConfig, isUi5FileSizeWithinPreviewLimit, UI5_UPLOAD_ITEM_VDS_FILE_TYPE, UI5_UPLOAD_ITEM_VDS_MEDIA_TYPE, ui5FilePreviewKind, Ui5UploaderTableItem, ui5UploadItemForRow, ui5UploadSetwithTableKey, ui5UploadSetwithTableRenameMaxLength, validateUi5UploadSetwithTableName } from './ui5UploadSetwithTable'

/**
 * sap.m.plugins.UploadSetwithTable (SAPUI5 1.153): upload behaviour for a table the consumer renders in the default slot.
 * The slot gets the no data IllustratedMessage (`noData`) and the drop handlers (`dropTarget`) to put on the table;
 * Ui5ActionsPlaceholder components in the table get the upload button. Selected or dropped files become UploadItems that
 * are validated (itemValidationHandler) and uploaded with the UploaderTableItem; rows map to items through the
 * rowConfiguration for renaming (dialog), preview (FilePreviewDialog) and download.
 */
const props = withDefaults(defineProps<Ui5UploadSetwithTableProps>(), {
  fileTypes: null,
  maxFileNameLength: null,
  maxFileSize: null,
  mediaTypes: null,
  uploadUrl: null,
  httpRequestMethod: 'Post',
  multiple: false,
  uploadButtonInvisible: false,
  uploadEnabled: true,
  itemValidationHandler: null,
  directory: false,
  cloudFilePickerEnabled: false,
  cloudFilePickerServiceUrl: '',
  cloudFilePickerButtonText: '',
  fileNameValidationConfig: null,
  uploader: null,
  headerFields: () => [],
  rowConfiguration: null,
  noDataIllustration: null,
  previewDialog: null,
})
const emit = defineEmits<{
  itemRenamed: [event: { item: Ui5UploadItem }]
  itemRenameCanceled: [event: { item: Ui5UploadItem }]
  beforeUploadStarts: [event: { item: Ui5UploadItem, preventDefault: () => void, isDefaultPrevented: () => boolean }]
  uploadCompleted: [event: Ui5UploadSetwithTableUploadCompletedEvent]
  fileTypeMismatch: [event: { item: Ui5UploadItem }]
  fileNameLengthExceeded: [event: { item: Ui5UploadItem }]
  fileSizeExceeded: [event: { item: Ui5UploadItem }]
  mediaTypeMismatch: [event: { item: Ui5UploadItem }]
  beforeInitiatingItemUpload: [event: { item: Ui5UploadItem }]
  /** UploadItem#uploadProgress */
  uploadProgress: [event: { item: Ui5UploadItem, loaded: number, total: number }]
  /** UploadItem upload termination (Uploader#uploadTerminated). */
  uploadTerminated: [event: { item: Ui5UploadItem }]
  onActivated: [event: { oPlugin: unknown }]
  onDeactivated: [event: { control: unknown }]
}>()
defineSlots<{ default?: (props: { noData: VNode, dropTarget: { onDragenter: (event: DragEvent) => void, onDragover: (event: DragEvent) => void, onDrop: (event: DragEvent) => void } }) => unknown }>()
const generatedId = useId()
const id = `ui5-upload-set-with-table-${generatedId}`
const text = getUi5UploadSetMessage
watch(() => props.fileNameValidationConfig, value => assertUi5FileNameValidationConfig(value), { immediate: true })

const fileTypes = computed(() => props.fileTypes == null ? null : ui5UploadSetTypes(props.fileTypes))
const mediaTypes = computed(() => props.mediaTypes == null ? null : (typeof props.mediaTypes === 'string' ? props.mediaTypes.split(',') : props.mediaTypes))

// The uploader (UploadSetwithTable#_getActiveUploader, #registerUploaderEvents).
const implicitUploader = new Ui5UploaderTableItem({ uploadUrl: props.uploadUrl, httpRequestMethod: props.httpRequestMethod })
watch(() => props.uploadUrl, value => implicitUploader.uploadUrl = value)
watch(() => props.httpRequestMethod, value => implicitUploader.httpRequestMethod = value)
const activeUploader = computed(() => props.uploader ?? implicitUploader)
const listeners: Ui5UploaderTableItemListeners = {
  uploadStarted: ({ item }) => item.uploadState = 'Uploading',
  uploadProgressed: ({ item, loaded, total }) => emit('uploadProgress', { item, loaded, total }),
  uploadCompleted: ({ item, responseXHR }) => {
    if (itemToUpdate.value) {
      itemToUpdate.value.fileName = item.fileName
      itemToUpdate.value.file = item.file
      itemToUpdate.value = null
    }
    item.uploadState = 'Complete'
    emit('uploadCompleted', { item, response: responseXHR.response, responseXML: responseXHR.responseXML?.documentElement?.textContent ?? null, responseText: responseXHR.responseText, readyState: responseXHR.readyState, status: responseXHR.status, headers: responseXHR.headers })
  },
  uploadTerminated: ({ item }) => {
    item.uploadState = 'Error'
    emit('uploadTerminated', { item })
  },
}
let detach: (() => void) | null = null
watch(activeUploader, (uploader) => {
  detach?.()
  detach = uploader.attach(listeners)
}, { immediate: true })

// Items and uploads (UploadSetwithTable#_processSelectedFileObjects, #_initateItemUpload, #_uploadItemIfGoodToGo).
const itemToUpdate = shallowRef<Ui5UploadItem | null>(null)
let counter = 0
function createItem(file: File): Ui5UploadItem {
  let current = file
  let mediaType: string | null = file.type || null
  // UploadSetwithTable#_setInitialFileSettings: untyped .vds files get the VDS media type.
  if (!file.type && splitUi5UploadSetFileName(file.name, true).extension === UI5_UPLOAD_ITEM_VDS_FILE_TYPE) {
    current = new File([file], file.name, { type: UI5_UPLOAD_ITEM_VDS_MEDIA_TYPE })
    mediaType = UI5_UPLOAD_ITEM_VDS_MEDIA_TYPE
  }
  return { id: `${id}-item${++counter}`, uploadState: 'Ready', file: current, fileName: file.name, mediaType, fileSize: file.size }
}
function uploadIfGoodToGo(item: Ui5UploadItem) {
  if (item.uploadState !== 'Ready')
    return
  const event = createUi5UploadSetItemEvent(item as never) as unknown as { item: Ui5UploadItem, preventDefault: () => void, isDefaultPrevented: () => boolean }
  emit('beforeUploadStarts', event)
  if (event.isDefaultPrevented())
    return
  const headers: Ui5UploadSetHeaderField[] = [...props.headerFields, ...(item.headerFields ?? [])]
  activeUploader.value.uploadItem(item, headers)
}
function initiateItemUpload(item: Ui5UploadItem) {
  emit('beforeInitiatingItemUpload', { item })
  if (itemToUpdate.value)
    itemToUpdate.value = item
  uploadIfGoodToGo(item)
}
function processSelectedFiles(files: ArrayLike<File>) {
  const list = Array.from(files)
  for (const file of list) {
    const item = createItem(file)
    if (typeof props.itemValidationHandler === 'function') {
      const result = props.itemValidationHandler({ oItem: item, iTotalItemsForUpload: list.length })
      if (result && typeof result.then === 'function') {
        result.then(validated => validated && initiateItemUpload(validated)).catch((rejected: unknown) => {
          if (rejected && itemToUpdate.value && (rejected as Ui5UploadItem).id === itemToUpdate.value.id)
            itemToUpdate.value = null
        })
      }
      else {
        console.error('Invalid usage, missing Promise: ItemValidationHandler callback expects Promise to be returned.')
      }
    }
    else {
      initiateItemUpload(item)
    }
  }
}

// The upload button (UploadSetwithTable#getDefaultFileUploader) and the actions of the placeholders.
const fileUploader = shallowRef<{ getInputReference: () => HTMLInputElement | null } | null>(null)
function standIn(fileName: string, type = ''): Ui5UploadItem {
  const file = new File([new Blob([])], fileName, { type })
  return { id: `${id}-mismatch${++counter}`, fileName, file, mediaType: type || null }
}
function onTypeMissmatch(event: Ui5FileUploaderTypeMissmatchEvent) {
  const mediaRestricted = Boolean(mediaTypes.value?.length) && Boolean(event.mimeType) && !mediaTypes.value!.includes(event.mimeType!)
  const fileRestricted = Boolean(fileTypes.value?.length) && Boolean(event.fileType) && !fileTypes.value!.includes(event.fileType!)
  const item = standIn(event.fileName, event.mimeType ?? '')
  if (mediaRestricted)
    emit('mediaTypeMismatch', { item })
  else if (fileRestricted)
    emit('fileTypeMismatch', { item })
}
function renderFileUploader() {
  return h(Ui5FileUploader as Component, {
    id: `${id}-uploader`,
    ref: (instance: unknown) => fileUploader.value = instance as typeof fileUploader.value,
    buttonOnly: true,
    buttonText: text('UPLOADSET_WITH_TABLE_UPLOADBUTTON_TEXT'),
    tooltip: text('UPLOADSET_WITH_TABLE_UPLOADBUTTON_TEXT'),
    iconOnly: false,
    enabled: props.uploadEnabled,
    icon: '',
    iconFirst: false,
    // style "Transparent", passed as button type: toolbars clone their content (see Ui5FileUploader#_buttonType).
    _buttonType: 'Transparent',
    name: 'UploadSetwithTableFileUploader',
    sameFilenameAllowed: true,
    fileType: fileTypes.value,
    mimeType: mediaTypes.value,
    maximumFilenameLength: props.maxFileNameLength,
    maximumFileSize: props.maxFileSize,
    multiple: props.directory ? false : props.multiple,
    useMultipart: false,
    sendXHR: true,
    directory: props.directory,
    onChange: (event: { files: File[] }) => event.files?.length && processSelectedFiles(event.files),
    onTypeMissmatch,
    onFileSizeExceed: (event: Ui5FileUploaderFileNameEvent) => emit('fileSizeExceeded', { item: standIn(event.fileName) }),
    onFilenameLengthExceed: (event: Ui5FileUploaderFileNameEvent) => emit('fileNameLengthExceeded', { item: standIn(event.fileName) }),
  })
}
const cloudPickerMessage = ref(false)
function renderAction(placeholderFor: Ui5UploadSetwithTableActionPlaceholderType) {
  if (placeholderFor === 'UploadButtonPlaceholder')
    return props.uploadButtonInvisible ? null : renderFileUploader()
  if (placeholderFor === 'CloudFilePickerButtonPlaceholder' && props.cloudFilePickerEnabled) {
    // sap.suite.ui.commons.CloudFilePicker is not part of this package: the button reports that it is unavailable.
    return h(Ui5Button as Component, { text: props.cloudFilePickerButtonText || text('UPLOAD_SET_DEFAULT_CFP_BUTTON_TEXT'), onPress: () => cloudPickerMessage.value = true })
  }
  return null
}
const uploadEnabled = computed(() => props.uploadEnabled)
provide(ui5UploadSetwithTableKey, { renderAction, uploadEnabled })
/** UploadSetwithTable#fileSelectionHandler */
function fileSelectionHandler() {
  fileUploader.value?.getInputReference()?.click()
}

// The no data illustration (UploadSetwithTable#_getDefaultNoDataIllustration) and the drop handling (#_onDropFile).
function renderNoData() {
  const own = props.noDataIllustration
  return h(Ui5IllustratedMessage as Component, {
    class: 'sapMUSTP-IllustratedMessage-container',
    illustrationType: own?.illustrationType ?? 'sapIllus-DragFilesToUpload',
    illustrationSize: own?.illustrationSize ?? 'Small',
    title: own?.title ?? text('UPLOADSET_WITH_TABLE_NO_DATA_TEXT'),
    description: own?.description ?? text('UPLOADSET_WITH_TABLE_NO_DATA_DESCRIPTION'),
  })
}
const dropMessage = ref<string | null>(null)
function hasFiles(event: DragEvent) {
  return Array.from(event.dataTransfer?.types ?? []).includes('Files')
}
async function onDrop(event: DragEvent) {
  if (!hasFiles(event))
    return
  event.preventDefault()
  if (!props.uploadEnabled) {
    console.error('Upload is not enabled, to continue uploading with drag and drop of files enable property \'UploadEnabled\' ')
    return
  }
  const entries = Array.from(event.dataTransfer?.items ?? []).map(entry => ({ entry, webkit: entry.webkitGetAsEntry?.() ?? null })).filter(({ webkit }) => webkit)
  const types = entries.map(({ webkit }) => webkit!.isFile ? 'File' : 'Directory')
  if (entries.length > 1 && !props.multiple && !props.directory)
    return void (dropMessage.value = text('UPLOADSET_WITH_TABLE_MULTIPLE_RESTRICTED'))
  if (entries.length > 1 && props.multiple && !types.every(type => type === 'File'))
    return void (dropMessage.value = text('UPLOADSET_WITH_TABLE_DIRECTORY_RESTRICTED'))
  if (entries.length && !props.directory && types.every(type => type === 'Directory'))
    return void (dropMessage.value = text('UPLOADSET_WITH_TABLE_DIRECTORY_RESTRICTED'))
  if (entries.length && props.directory && !types.every(type => type === 'Directory'))
    return void (dropMessage.value = text('UPLOADSET_WITH_TABLE_DROP_DIRECTORY_ALLOWED'))
  const files = entries.length ? await filesFromEntries(entries) : Array.from(event.dataTransfer?.files ?? [])
  if (files.length)
    processSelectedFiles(files)
}
async function filesFromEntries(entries: Array<{ entry: DataTransferItem, webkit: FileSystemEntry | null }>): Promise<File[]> {
  const files: File[] = []
  async function walk(entry: FileSystemEntry, item?: DataTransferItem): Promise<void> {
    if (entry.isFile) {
      const direct = item?.getAsFile?.()
      files.push(direct ?? await new Promise<File>((resolve, reject) => (entry as FileSystemFileEntry).file(resolve, reject)))
    }
    else if (entry.isDirectory) {
      const children = await new Promise<FileSystemEntry[]>(resolve => (entry as FileSystemDirectoryEntry).createReader().readEntries(resolve))
      await Promise.all(children.map(child => walk(child)))
    }
  }
  await Promise.all(entries.map(({ entry, webkit }) => walk(webkit!, entry)))
  return files
}
const dropTarget = {
  onDragenter: (event: DragEvent) => hasFiles(event) && event.preventDefault(),
  onDragover: (event: DragEvent) => hasFiles(event) && event.preventDefault(),
  onDrop,
}

// Rows as items (UploadSetwithTable#getItemForContext, #getItemsMap).
function getItemForContext(row: unknown): Ui5UploadItem {
  return ui5UploadItemForRow(row, props.rowConfiguration, `${id}-row${++counter}`)
}
function requireRowConfiguration(action: string) {
  if (props.rowConfiguration)
    return true
  console.error(`Row configuration is not set for the plugin. ${action} is not possible.`)
  return false
}

// Renaming (UploadSetwithTable#renameItem, #_getFileRenameDialog, #_handleItemRename*).
const renameItemState = shallowRef<Ui5UploadItem | null>(null)
const renameValue = ref('')
const renameError = ref<string | null>(null)
const discardDialog = ref(false)
const renameIsUrl = computed(() => Boolean(renameItemState.value?.url) && !renameItemState.value?.mediaType)
const renameSplit = computed(() => splitUi5UploadSetFileName(renameItemState.value?.fileName))
function renameItem(row: unknown) {
  if (!requireRowConfiguration('Rename action') || !row)
    return
  const item = getItemForContext(row)
  renameItemState.value = item
  renameValue.value = splitUi5UploadSetFileName(item.fileName).name
  renameError.value = null
}
function validateRename(value: string) {
  renameValue.value = value
  const result = validateUi5UploadSetwithTableName(value, renameIsUrl.value, props.fileNameValidationConfig)
  if (result.state === 'None')
    renameError.value = null
  else if (result.key === 'empty')
    renameError.value = text('UPLOADSET_WITH_TABLE_DOCUMENT_RENAME_EMPTY_NAME_VALIDATION_ERROR_MESSAGE')
  else
    renameError.value = text('UPLOADSET_WITH_TABLE_DOCUMENT_RENAME_SPLC_VALIDATION_ERROR_MESSAGE', [result.characters ?? ''])
}
function closeRename(item: Ui5UploadItem | null, renamed: boolean) {
  renameItemState.value = null
  discardDialog.value = false
  if (item && renamed)
    emit('itemRenamed', { item })
  else if (item)
    emit('itemRenameCanceled', { item })
}
function confirmRename() {
  const item = renameItemState.value
  if (!item || renameError.value)
    return
  if (renameSplit.value.name === renameValue.value)
    return closeRename(item, false)
  if (renameIsUrl.value && renameValue.value.includes('.')) {
    renameError.value = text('UPLOADSET_WITH_TABLE_DOCUMENT_RENAME_SPLC_VALIDATION_ERROR_MESSAGE', ['.'])
    return
  }
  item.fileName = renameSplit.value.extension ? `${renameValue.value}.${renameSplit.value.extension}` : renameValue.value
  closeRename(item, true)
}
function cancelRename() {
  const item = renameItemState.value
  if (item && renameSplit.value.name !== renameValue.value)
    discardDialog.value = true
  else
    closeRename(item, false)
}

// Preview (FilePreviewDialog) and download.
const previewItems = shallowRef<Ui5UploadItem[]>([])
const previewIndex = ref(-1)
const previewOpen = computed(() => previewIndex.value >= 0)
const previewSettings = computed(() => ({ showCarouselArrows: props.previewDialog?.showCarouselArrows ?? true, maxFileSizeforPreview: props.previewDialog?.maxFileSizeforPreview ?? null }))
/** UploadSetwithTable#openFilePreview: the row's item and the other rows (only the item without carousel arrows). */
function openFilePreview(row: unknown, rows: unknown[] = [row]) {
  if (!requireRowConfiguration('File preview'))
    return
  const items = rows.map(getItemForContext)
  const index = Math.max(0, rows.indexOf(row))
  previewItems.value = previewSettings.value.showCarouselArrows ? items : [items[index]!]
  previewIndex.value = previewSettings.value.showCarouselArrows ? index : 0
}
const previewItem = computed(() => previewItems.value[previewIndex.value] ?? null)
function previewKind(item: Ui5UploadItem): Ui5FilePreviewKind | 'tooLarge' | 'placeholder' {
  if (!isUi5FileSizeWithinPreviewLimit(item, previewSettings.value.maxFileSizeforPreview))
    return 'tooLarge'
  if (item.previewable === false)
    return 'placeholder'
  return ui5FilePreviewKind(item)
}
function previewPage(item: Ui5UploadItem) {
  const kind = previewKind(item)
  const message = (description: string) => h(Ui5IllustratedMessage as Component, { illustrationType: 'sapIllus-NoData', title: item.fileName ?? '', description, enableVerticalResponsiveness: true })
  let content: VNode
  switch (kind) {
    case 'tooLarge':
      return message(text('FILE_PREVIEW_DIALOG_MAX_PREVIEW_SIZE_EXCEEDED', [previewSettings.value.maxFileSizeforPreview ?? '']))
    case 'image':
      content = h(Ui5Image as Component, { src: item.url ?? '', class: 'image-scale' })
      break
    case 'pdf':
      content = h(Ui5PdfViewer as Component, { source: item.url ?? '', showDownloadButton: false, isTrustedSource: Boolean(item.isTrustedSource) })
      break
    case 'video':
      content = typeof document !== 'undefined' && document.createElement('video').canPlayType(item.mediaType ?? '') ? h('video', { controls: true, width: '100%', height: '100%', src: item.url ?? '' }) : message(text('FILE_PREVIEW_DIALOG_NO_PREVIEW_AVAILABLE_MSG'))
      break
    default:
      // Text (RichTextEditor), VDS (sap.ui.vk) and custom pages are not part of this package: they show the message.
      content = message(text('FILE_PREVIEW_DIALOG_NO_PREVIEW_AVAILABLE_MSG'))
  }
  return h('div', { class: 'sapMFlexBox sapMVBox sapMFlexBoxJustifyCenter sapMFlexBoxAlignItemsCenter sapMFlexBoxAlignContentCenter sapMFlexBoxFit sapMFlexBoxBGTransparent' }, [content])
}
const previewPages = computed(() => previewItems.value.map(item => ({ id: `${item.id}-page`, title: item.fileName ?? '' })))
function onPreviewPageChanged(event: { getParameters?: () => { newActivePageId?: string }, parameters?: { newActivePageId?: string } }) {
  const pageId = event.getParameters?.().newActivePageId ?? event.parameters?.newActivePageId
  const index = previewPages.value.findIndex(page => page.id === pageId || pageId?.endsWith(page.id))
  if (index >= 0)
    previewIndex.value = index
}
function download(row: unknown, askForLocation = false) {
  if (!requireRowConfiguration('Download'))
    return false
  return activeUploader.value.download(getItemForContext(row), [], askForLocation)
}
function closePreview() {
  previewIndex.value = -1
  previewItems.value = []
}

/** UploadSetwithTable#uploadItemViaUrl / #uploadItemWithoutFile: an item uploaded once the promise resolves. */
function uploadItemViaUrl(name: string, url: string, promise: Promise<unknown>) {
  const item = createItem(new File([new Blob([])], name))
  item.url = url
  promise.then(() => initiateItemUpload(item)).catch(() => {})
  return item
}
function uploadItemWithoutFile(promise: Promise<unknown>) {
  const item = createItem(new File([new Blob([])], '-'))
  promise.then(() => initiateItemUpload(item)).catch(() => {})
  return item
}

onMounted(() => emit('onActivated', { oPlugin: api }))
onBeforeUnmount(() => {
  detach?.()
  emit('onDeactivated', { control: null })
})
const api = {
  getDefaultFileUploader: () => fileUploader.value,
  getActiveUploader: () => activeUploader.value,
  fileSelectionHandler,
  getItemForContext,
  getItemsMap: (rows: unknown[]) => Promise.resolve(rows.map(getItemForContext)),
  openFilePreview,
  download,
  renameItem,
  uploadItemViaUrl,
  uploadItemWithoutFile,
  /** UploadItem#terminateUpload */
  terminateUpload: (item: Ui5UploadItem) => activeUploader.value.terminateItem(item),
  /** Updates the given item's file with the next selection (version upload). */
  setItemToUpdate: (item: Ui5UploadItem | null) => itemToUpdate.value = item,
}
defineExpose(api)
</script>

<template>
  <slot :no-data="renderNoData()" :drop-target="dropTarget" />
  <!-- UploadSetwithTable#_getFileRenameDialog -->
  <Ui5Dialog v-if="renameItemState" :title="text('UPLOADSET_WITH_TABLE_DOCUMENT_RENAME_DIALOG_TEXT')" content-width="33.375rem" content-height="10.125rem" :open="true" @update:open="!$event && cancelRename()">
    <div class="sapMFlexBox sapMVBox sapMFlexBoxJustifyStart sapMFlexBoxAlignItemsStretch sapMFlexBoxWrapNoWrap sapMFlexBoxAlignContentStretch sapMFlexBoxBGTransparent">
      <div class="sapMFlexItemAlignAuto sapMFlexBoxBGTransparent sapMFlexItem" style="order: 0; flex: 0 1 auto; min-height: auto; min-width: auto;">
        <Ui5Label :id="`${id}-renameLabel`" class="sapUiMediumMarginTop sapUiMediumMarginBegin sapUiSmallMarginEnd" :text="text('UPLOADSET_WITH_TABLE_DOCUMENT_RENAME_INPUT_LABEL')" :label-for="`${id}-renameInput-inner`" required />
      </div>
    </div>
    <Ui5Input
      :id="`${id}-renameInput`"
      class="sapUiTinyMarginTop sapUiMediumMarginBegin"
      type="Text"
      width="75%"
      :value="renameValue"
      :max-length="ui5UploadSetwithTableRenameMaxLength(renameItemState, maxFileNameLength)"
      :value-state="renameError ? 'Error' : 'None'"
      :value-state-text="renameError ?? undefined"
      :show-value-state-message="Boolean(renameError)"
      :aria-labelled-by="[`${id}-renameLabel`]"
      :aria-described-by="[`${id}-renameExtension`]"
      @live-change="validateRename(String(($event as { value?: string })?.value ?? $event))"
      @update:value="validateRename($event)"
    />
    <Ui5Text :id="`${id}-renameExtension`" class="sapUiTinyMarginBegin sapUiTinyMarginTop" :text="renameSplit.extension ? `.${renameSplit.extension}` : ''" />
    <template #buttons>
      <Ui5Button :id="`${id}-renameApply`" type="Emphasized" :text="text('UPLOADSET_WITH_TABLE_DOCUMENT_RENAME_APPLY_BUTTON_TEXT')" @press="confirmRename" />
      <Ui5Button :id="`${id}-renameCancel`" :text="text('UPLOADSET_WITH_TABLE_CANCELBUTTON_TEXT')" @press="cancelRename" />
    </template>
  </Ui5Dialog>
  <!-- MessageBox.warning of UploadSetwithTable#_handleItemRenameCancel -->
  <Ui5Dialog v-if="discardDialog" class="sapMMessageBox sapMMessageBoxWarning" type="Message" state="Warning" icon="sap-icon://warning" :title="text('MSGBOX_TITLE_WARNING')" :open="true" @update:open="!$event && (discardDialog = false)">
    <Ui5Text :text="text('UPLOADSET_WITH_TABLE_DOCUMENT_RENAME_DISCARD_POPUP_CHANGES_TEXT')" />
    <template #buttons>
      <Ui5Button type="Emphasized" :text="text('UPLOADSET_WITH_TABLE_DOCUMENT_RENAME_SAVE_BUTTON_TEXT')" @press="discardDialog = false; confirmRename()" />
      <Ui5Button :text="text('UPLOADSET_WITH_TABLE_DOCUMENT_RENAME_DISCARD_CHANGES_BUTTON_TEXT')" @press="closeRename(renameItemState, false)" />
    </template>
  </Ui5Dialog>
  <!-- sap.m.upload.FilePreviewDialog -->
  <Ui5Dialog v-if="previewOpen && previewItem" :horizontal-scrolling="false" :vertical-scrolling="false" content-width="100%" content-height="80vh" :open="true" @update:open="!$event && closePreview()">
    <template #customHeader>
      <Ui5Bar>
        <template #contentLeft>
          <Ui5Title class="sapMDialogTitle" level="H1" :text="previewItem.fileName ?? ''" />
        </template>
      </Ui5Bar>
    </template>
    <Ui5Carousel class="sapMFilePreviewDialogCarousel" :show-page-indicator="previewSettings.showCarouselArrows" :pages="previewPages" :active-page="previewPages[previewIndex]?.id" @page-changed="onPreviewPageChanged">
      <template #page="{ index }">
        <component :is="previewPage(previewItems[index]!)" />
      </template>
    </Ui5Carousel>
    <template #buttons>
      <Ui5Button type="Emphasized" :text="text('UPLOAD_SET_TABLE_FILE_PREVIEW_DIALOG_DOWNLOAD')" @press="activeUploader.download(previewItem, [], true)" />
      <Ui5Button :text="text('UPLOAD_SET_TABLE_FILE_PREVIEW_DIALOG_CLOSE')" @press="closePreview" />
    </template>
  </Ui5Dialog>
  <!-- MessageBox.error of the drop restrictions; the cloud file picker (sap.suite.ui.commons) is not available -->
  <Ui5Dialog v-if="dropMessage || cloudPickerMessage" class="sapMMessageBox sapMMessageBoxError" type="Message" state="Error" icon="sap-icon://error" :title="text('MSGBOX_TITLE_ERROR')" :open="true" @update:open="!$event && (dropMessage = null, cloudPickerMessage = false)">
    <Ui5Text :text="dropMessage ?? 'CloudFilePicker Control not available.'" />
    <template #buttons>
      <Ui5Button type="Emphasized" :text="text('MSGBOX_CLOSE')" @press="dropMessage = null; cloudPickerMessage = false" />
    </template>
  </Ui5Dialog>
</template>
