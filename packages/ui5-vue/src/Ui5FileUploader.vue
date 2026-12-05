<script setup lang="ts">
import type { Ui5ButtonType } from './ui5Button'
import type { Ui5FileUploaderChangeEvent, Ui5FileUploaderFileNameEvent, Ui5FileUploaderFileSizeExceedEvent, Ui5FileUploaderProgressEvent, Ui5FileUploaderProps, Ui5FileUploaderRequestEvent, Ui5FileUploaderTypeMissmatchEvent, Ui5FileUploaderUploadCompleteEvent } from './ui5FileUploader'
import type { Ui5FileUploaderXhrCallbacks } from './ui5FileUploaderRequests'
import { computed, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import Ui5Button from './Ui5Button.vue'
import { normalizeUi5FileUploaderParameter, ui5FileUploaderAcceptedTypes, ui5FileUploaderButtonType, ui5FileUploaderInputValue, ui5FileUploaderTypes, ui5FileUploaderWithCredentials, validateUi5FileUploaderFiles } from './ui5FileUploader'
import { getUi5FileUploaderMessage } from './ui5FileUploaderMessages'
import { Ui5FileUploaderRequests } from './ui5FileUploaderRequests'
import { sapIconRegistry } from './ui5IconRegistry'
import Ui5Tokenizer from './Ui5Tokenizer.vue'
import { getUi5ValueStateMessage } from './ui5ValueStateMessages'

/**
 * sap.ui.unified.FileUploader (SAPUI5 1.153 FileUploader and FileUploaderRenderer): a native file input in an
 * InputBase-like field (placeholder, Tokenizer of the selected files, browse and clear icons) or, with buttonOnly, a
 * browse Button. Selected files are validated (size, name length, mime type, extension); uploads go through the
 * hidden form into an iframe or, with sendXHR, through XMLHttpRequests with parameters, headers and progress.
 */
const props = withDefaults(defineProps<Ui5FileUploaderProps>(), {
  id: undefined,
  value: '',
  enabled: true,
  uploadUrl: '',
  name: null,
  width: '',
  uploadOnChange: false,
  additionalData: null,
  sameFilenameAllowed: false,
  buttonText: null,
  fileType: null,
  multiple: false,
  maximumFileSize: null,
  mimeType: null,
  sendXHR: false,
  httpRequestMethod: 'POST',
  placeholder: null,
  style: null,
  buttonOnly: false,
  useMultipart: true,
  maximumFilenameLength: null,
  valueState: 'None',
  valueStateText: null,
  icon: '',
  iconHovered: '',
  iconSelected: '',
  iconFirst: true,
  iconOnly: false,
  directory: false,
  required: false,
  tooltip: null,
  parameters: () => [],
  headerParameters: () => [],
  xhrSettings: null,
  ariaLabelledBy: () => [],
  ariaDescribedBy: () => [],
  processBlobs: null,
  _buttonType: undefined,
})
const emit = defineEmits<{
  'update:value': [value: string]
  'change': [event: Ui5FileUploaderChangeEvent]
  'uploadComplete': [event: Ui5FileUploaderUploadCompleteEvent]
  'typeMissmatch': [event: Ui5FileUploaderTypeMissmatchEvent]
  'fileSizeExceed': [event: Ui5FileUploaderFileSizeExceedEvent]
  'fileEmpty': [event: Ui5FileUploaderFileNameEvent]
  'fileAllowed': []
  'uploadProgress': [event: Ui5FileUploaderProgressEvent]
  'uploadAborted': [event: Ui5FileUploaderRequestEvent]
  'filenameLengthExceed': [event: Ui5FileUploaderFileNameEvent]
  'uploadStart': [event: Ui5FileUploaderRequestEvent]
  'beforeDialogOpen': []
  'afterDialogClose': []
}>()
const generatedId = useId()
const id = computed(() => props.id ?? `ui5-file-uploader-${generatedId}`)
const text = getUi5FileUploaderMessage

const fileType = computed(() => ui5FileUploaderTypes(props.fileType))
const mimeType = computed(() => ui5FileUploaderTypes(props.mimeType))
const value = ref(props.value)
watch(() => props.value, next => setValue(next, false))
const selectedFileNames = ref<string[]>([])
const root = ref<HTMLElement | null>(null)
const input = ref<HTMLInputElement | null>(null)
const form = ref<HTMLFormElement | null>(null)
const focused = ref(false)
const tokenizerFocus = ref(false)

/** FileUploader#_getBrowseIconTooltip and #_getEffectivePlaceholder */
const browseIconTooltip = computed(() => {
  if (selectedFileNames.value.length > 0)
    return text('FILEUPLOADER_VALUE_HELP_TOOLTIP')
  return text(props.multiple || props.directory ? 'FILEUPLOADER_DEFAULT_MULTIPLE_PLACEHOLDER' : 'FILEUPLOADER_DEFAULT_PLACEHOLDER')
})
const effectivePlaceholder = computed(() => props.placeholder || browseIconTooltip.value)
const hasTokenizer = computed(() => !props.buttonOnly && selectedFileNames.value.length > 0)
/** FileUploader#_generateAccDescriptionText */
const accDescription = computed(() => {
  let description = ''
  if (props.tooltip)
    description += `${props.tooltip} `
  if (value.value)
    description += `${value.value} `
  else if (props.placeholder && !props.buttonOnly)
    description += `${props.placeholder} `
  return description + text('FILEUPLOADER_ACC_TEXT')
})
/** FileUploader#_getValueStateMessageText (the screen reader text) */
const valueStateSrText = computed(() => {
  const prefix = props.valueState !== 'Error' ? `${text(`FILEUPLOADER_VALUE_STATE_${props.valueState.toUpperCase()}` as Parameters<typeof text>[0])} ` : ''
  return `${prefix}${props.valueStateText || getUi5ValueStateMessage(props.valueState)}`
})
const valueStateMessageId = computed(() => `${id.value}-message`)

/**
 * FileUploader#_prepareFileUpload: the attributes the file input gets when it is created. Like SAPUI5 they stay until
 * the input is recreated (name, fileType, mimeType, multiple and directory changes); only title and disabled follow.
 */
function inputAttributes() {
  const label = props.tooltip || value.value || effectivePlaceholder.value
  const describedBy = [...props.ariaDescribedBy, `${id.value}-AccDescr`]
  if (props.valueState !== 'None' && props.valueState !== 'Error' && props.enabled)
    describedBy.push(`${valueStateMessageId.value}-sr`)
  const error = props.valueState === 'Error' && props.enabled
  const accept = mimeType.value || fileType.value ? ui5FileUploaderAcceptedTypes(fileType.value, mimeType.value) : undefined
  const baseName = props.name || id.value
  return {
    'name': props.multiple || props.directory ? `${baseName}[]` : baseName,
    'webkitdirectory': props.directory ? '' : undefined,
    'multiple': props.multiple ? '' : undefined,
    'accept': accept,
    'aria-label': label || undefined,
    'aria-labelledby': props.ariaLabelledBy.length ? props.ariaLabelledBy.join(' ') : undefined,
    'aria-describedby': describedBy.join(' '),
    'aria-invalid': error ? 'true' : undefined,
    'aria-errormessage': error ? `${valueStateMessageId.value}-sr` : undefined,
    'required': props.required ? '' : undefined,
    'aria-required': props.required ? 'true' : undefined,
    'aria-roledescription': text('FILEUPLOADER_ROLE_DESCRIPTION'),
  }
}
const frozenInputAttributes = ref(inputAttributes())
/** FileUploader#_rerenderInputField keeps the selected files of the recreated input. */
watch(() => [props.name, fileType.value?.join(','), mimeType.value?.join(','), props.multiple, props.directory], async () => {
  const files = input.value?.files
  frozenInputAttributes.value = inputAttributes()
  inputKey.value++
  await nextTick()
  if (input.value && files)
    input.value.files = files
})
const inputKey = ref(0)
/** The input attributes; '^disabled' writes disabled="disabled" like SAPUI5 (not the boolean DOM property). */
const inputBindings = computed<Record<string, unknown>>(() => ({ ...frozenInputAttributes.value, '^disabled': props.enabled ? undefined : 'disabled' }))
const inputTitle = computed(() => props.tooltip || value.value || effectivePlaceholder.value)

/** The browse Button of buttonOnly (FileUploader#onBeforeRendering, #setStyle, #_updateButtonType). */
const buttonType = computed<Ui5ButtonType>(() => {
  if (props.valueState !== 'None')
    return ui5FileUploaderButtonType(props.valueState)
  if (props._buttonType)
    return props._buttonType as Ui5ButtonType
  if (typeof props.style === 'string' && props.style)
    return props.style as Ui5ButtonType
  return 'Default'
})
const buttonText = computed(() => props.iconOnly ? '' : props.buttonText || text('FILEUPLOADER_BUTTON_TEXT'))
const buttonTooltip = computed(() => props.tooltip || browseIconTooltip.value)

function iconContent(name: string) {
  return sapIconRegistry[name]?.content
}

// Value and selection (FileUploader#setValue, #clear, #handlechange).
function setValue(next: string, fireEvent: boolean) {
  const old = value.value
  if (old === next && !props.sameFilenameAllowed)
    return
  const upload = props.uploadOnChange && next
  value.value = next
  emit('update:value', next)
  if (!next && input.value) {
    if (form.value)
      form.value.reset()
    else
      input.value.files = new DataTransfer().files
    selectedFileNames.value = []
  }
  if (fireEvent && (!props.sameFilenameAllowed || (next && old !== next)))
    emit('change', { id: id.value, newValue: next, files: Array.from(input.value?.files ?? []) })
  if (upload)
    void nextTick(() => upload && doUpload())
}
function clear() {
  form.value?.reset()
  selectedFileNames.value = []
  setValue('', false)
}
function clearSelectedFiles() {
  if (selectedFileNames.value.length > 0) {
    clear()
    emit('change', { newValue: '', files: [] })
  }
}
function handleChange(files: FileList | File[]) {
  if (!input.value || !props.enabled)
    return
  const result = validateUi5FileUploaderFiles(files, { maximumFileSize: props.maximumFileSize, maximumFilenameLength: props.maximumFilenameLength, mimeType: mimeType.value, fileType: fileType.value })
  for (const fileName of result.emptyFiles)
    emit('fileEmpty', { fileName })
  if (!result.allowed) {
    const violation = result.violation!
    if (violation.type === 'fileSizeExceed')
      emit('fileSizeExceed', violation.event)
    else if (violation.type === 'filenameLengthExceed')
      emit('filenameLengthExceed', violation.event)
    else
      emit('typeMissmatch', violation.event)
    form.value?.reset()
    setValue('', true)
    return
  }
  emit('fileAllowed')
  let next = input.value.value || (files[0]?.name ?? '')
  const slash = next.lastIndexOf('\\')
  if (slash >= 0)
    next = next.substring(slash + 1)
  if (props.multiple || props.directory)
    next = ui5FileUploaderInputValue(files)
  setValue(next, true)
  selectedFileNames.value = Array.from(files, file => file.name)
}
function onInputChange(event: Event) {
  handleChange((event.target as HTMLInputElement).files ?? [])
}

// Uploads (FileUploader#upload, #_sendFilesWithXHR, the iframe submit, #abort).
const requests = new Ui5FileUploaderRequests()
let uploading = false
let iframe: HTMLIFrameElement | null = null
const xhrCallbacks: Ui5FileUploaderXhrCallbacks = {
  uploadStart: event => emit('uploadStart', event),
  uploadProgress: event => emit('uploadProgress', event),
  uploadComplete: (event) => {
    emit('uploadComplete', event)
    uploading = false
  },
  uploadAborted: event => emit('uploadAborted', event),
  allPosted: () => {
    if (props.sameFilenameAllowed && props.uploadOnChange)
      setValue('', true)
  },
}
function sendFilesWithXhr(files: ArrayLike<Blob>) {
  if (!files.length)
    return
  requests.send(files, {
    url: props.uploadUrl,
    method: props.httpRequestMethod,
    useMultipart: props.useMultipart,
    fieldName: input.value?.name ?? String(frozenInputAttributes.value.name),
    dataFieldName: `${props.name || id.value}-data`,
    additionalData: props.additionalData,
    parameters: props.parameters.map(normalizeUi5FileUploaderParameter),
    headerParameters: props.headerParameters.map(normalizeUi5FileUploaderParameter),
    withCredentials: ui5FileUploaderWithCredentials(props.xhrSettings),
  }, xhrCallbacks)
  uploading = false
  resetValueAfterUploadStart()
}
function resetValueAfterUploadStart() {
  if (props.sameFilenameAllowed && props.uploadOnChange && props.useMultipart)
    setValue('', true)
}
function getProcessedBlobsFromArray(blobs: Blob[]): Promise<Blob[]> {
  return props.processBlobs ? props.processBlobs(blobs) : Promise.resolve(blobs)
}
function doUpload(preProcessFiles = false) {
  if (!props.enabled)
    return
  uploading = true
  if (props.sendXHR && typeof File !== 'undefined') {
    const files = Array.from(input.value?.files ?? [])
    if (preProcessFiles) {
      getProcessedBlobsFromArray(files).then(sendFilesWithXhr).catch((error: unknown) => {
        console.error(`File upload failed: ${error instanceof Error ? error.message : 'no details available'}`)
      })
    }
    else {
      sendFilesWithXhr(files)
    }
  }
  else if (form.value) {
    ensureIframe()
    form.value.submit()
    emit('uploadStart', {})
    resetValueAfterUploadStart()
  }
}
/** FileUploader#prepareFileUploadAndIFrame: the hidden iframe the form posts into (its load completes the upload). */
function ensureIframe() {
  if (iframe || typeof document === 'undefined')
    return
  iframe = document.createElement('iframe')
  iframe.style.display = 'none'
  iframe.id = `${id.value}-frame`
  iframe.name = `${id.value}-frame`
  document.body.appendChild(iframe)
  iframe.addEventListener('load', () => {
    if (!uploading)
      return
    let response: string | undefined
    try {
      response = iframe?.contentWindow?.document.body.innerHTML
    }
    catch {}
    emit('uploadComplete', { response })
    uploading = false
  })
}
function abort(headerParameterName?: string, headerParameterValue?: string) {
  requests.abort(props.useMultipart, xhrCallbacks, headerParameterName, headerParameterValue)
}

// Opening the picker and keyboard (FileUploader#openFilePicker, #onkeydown, #onkeyup, #onclick, container clicks).
function openFilePicker(event?: Event) {
  if (!input.value)
    return
  input.value.click()
  event?.preventDefault()
  event?.stopPropagation()
}
function onBrowseIconPress(event: MouseEvent) {
  if (props.enabled) {
    emit('beforeDialogOpen')
    openFilePicker(event)
  }
}
function onClearIconPress(event: MouseEvent) {
  if (props.enabled) {
    clearSelectedFiles()
    event.preventDefault()
    event.stopPropagation()
  }
}
function onRootClick(event: MouseEvent) {
  const target = event.target as HTMLElement
  if (target === input.value) {
    // FileUploader#onclick
    if (props.sameFilenameAllowed && props.enabled)
      setValue('', true)
    emit('beforeDialogOpen')
    document.body.onfocus = () => {
      emit('afterDialogClose')
      document.body.onfocus = null
    }
    return
  }
  if (target.closest('.sapMToken, .sapMTokenizerIndicator') || target.classList.contains('sapMTokenizer'))
    return
  if (target.closest('.sapUiFupBrowseIcon, .sapUiFupClearIcon'))
    return
  if (props.buttonOnly && target.closest(`[id="${id.value}-fu_button"]`)) {
    // FileUploader#_addLabelFeaturesToBrowse: the browse button opens the picker.
    event.preventDefault()
    event.stopPropagation()
    input.value?.click()
    return
  }
  if (props.enabled)
    openFilePicker()
}
function onKeydown(event: KeyboardEvent) {
  if (!props.enabled)
    return
  if (props.sameFilenameAllowed && props.uploadOnChange)
    setValue('', true)
  if (event.key === 'Enter' && !tokenizerFocus.value)
    openFilePicker(event)
}
const navigationKeys = new Set(['Tab', 'Shift', 'F6', 'PageUp', 'PageDown', 'Escape', 'End', 'Home', 'ArrowLeft', 'ArrowUp', 'ArrowRight', 'ArrowDown'])
function onKeyup(event: KeyboardEvent) {
  if (!props.enabled)
    return
  if (props.sameFilenameAllowed && props.uploadOnChange)
    setValue('', true)
  if (!tokenizerFocus.value && input.value && (event.key === 'Delete' || event.key === 'Backspace')) {
    clearSelectedFiles()
  }
  else if (event.key === 'Escape') {
    valueStateMessageOpen.value = false
  }
  else if (!tokenizerFocus.value && (event.key === ' ' || event.key === 'F4' || ((event.key === 'ArrowDown' || event.key === 'ArrowUp') && event.altKey))) {
    openFilePicker(event)
  }
  else if (!navigationKeys.has(event.key)) {
    event.preventDefault()
    event.stopPropagation()
  }
}
/** FileUploader#onsapnext / #onsapprevious: arrows move between the input and the tokens. */
function onArrowKeydown(event: KeyboardEvent) {
  if (event.key !== 'ArrowRight' && event.key !== 'ArrowDown' && event.key !== 'ArrowLeft' && event.key !== 'ArrowUp')
    return
  if (event.altKey)
    return
  const next = event.key === 'ArrowRight' || event.key === 'ArrowDown'
  if (next && event.target === input.value && hasTokenizer.value) {
    event.preventDefault()
    const token = root.value?.querySelector<HTMLElement>('.sapMToken')
    if (token) {
      tokenizerFocus.value = true
      token.focus()
    }
  }
}

// Drag and drop (FileUploader#_addLabelFeaturesToBrowse).
function onDragOver(event: DragEvent) {
  event.preventDefault()
  event.stopPropagation()
}
function onDrop(event: DragEvent) {
  event.preventDefault()
  event.stopPropagation()
  const files = event.dataTransfer?.files
  if (!files || (!props.multiple && files.length > 1) || props.directory || !input.value)
    return
  input.value.files = files
  handleChange(files)
}

// Focus and the value state message (InputBase focus class, sap.m.delegate.ValueStateMessage).
const valueStateMessageOpen = ref(false)
const valueStateMessagePosition = ref({ left: 0, top: 0 })
function openValueStateMessage() {
  if (props.valueState === 'None')
    return
  const anchor = props.buttonOnly ? root.value?.querySelector('.sapMBtnInner') : root.value
  const rect = anchor?.getBoundingClientRect()
  if (rect)
    valueStateMessagePosition.value = { left: rect.left, top: rect.bottom }
  valueStateMessageOpen.value = true
}
function onFocusIn(event: FocusEvent) {
  if (props.buttonOnly && event.target !== input.value) {
    ;(event.target as HTMLElement).blur?.()
    input.value?.focus()
  }
  if ((event.target as HTMLElement).closest?.('.sapMToken')) {
    tokenizerFocus.value = true
    focused.value = false
    return
  }
  if (tokenizerFocus.value)
    return
  focused.value = true
  openValueStateMessage()
}
function onFocusOut(event: FocusEvent) {
  const next = event.relatedTarget as Node | null
  if (next && root.value?.contains(next))
    return
  tokenizerFocus.value = false
  focused.value = false
  valueStateMessageOpen.value = false
}
watch(() => props.valueState, (state) => {
  if (!focused.value)
    return
  if (state === 'None' || state === 'Information')
    valueStateMessageOpen.value = false
  else
    openValueStateMessage()
})
const tokenizerRenderMode = computed(() => focused.value && !tokenizerFocus.value ? 'Loose' : 'Narrow')
const tokens = computed(() => selectedFileNames.value.map(fileName => ({ text: fileName, selected: false })))

onMounted(() => ensureIframe())
onBeforeUnmount(() => {
  iframe?.remove()
  iframe = null
})

/** FileUploader#checkFileReadable */
function checkFileReadable(): Promise<void> {
  return new Promise((resolve, reject) => {
    const files = input.value?.files
    if (typeof FileReader === 'undefined' || !files?.length) {
      resolve()
      return
    }
    const reader = new FileReader()
    reader.onload = () => resolve()
    reader.onerror = () => reject(reader.error)
    reader.readAsArrayBuffer(files[0]!.slice(0, 1))
  })
}

defineExpose({
  getId: () => id.value,
  getDomRef: () => root.value,
  getValue: () => value.value,
  setValue: (next: string, fireEvent = false) => setValue(next, fireEvent),
  clear,
  upload: (preProcessFiles?: boolean) => doUpload(preProcessFiles),
  abort,
  openFilePicker,
  getInputReference: () => input.value,
  getFocusDomRef: () => input.value,
  getIdForLabel: () => `${id.value}-fu`,
  checkFileReadable,
  getProcessedBlobsFromArray,
  getShortenValue: () => value.value,
  getValueStateMessageId: () => valueStateMessageId.value,
})
</script>

<template>
  <div
    :id="id"
    ref="root"
    :data-sap-ui="id"
    class="sapUiFup sapMInputBase sapUiFUM"
    :class="{ sapMInputBaseHeightMargin: !buttonOnly, sapMInputBaseDisabled: !buttonOnly && !enabled, sapUiFupButtonOnly: buttonOnly, sapUiFupDisabled: !enabled, sapMFocus: focused && !tokenizerFocus }"
    :tabindex="!buttonOnly && enabled ? -1 : undefined"
    :aria-disabled="enabled ? undefined : 'true'"
    :style="width && width !== 'auto' ? { width } : undefined"
    @click="onRootClick"
    @keydown="onKeydown($event); onArrowKeydown($event)"
    @keyup="onKeyup"
    @focusin="onFocusIn"
    @focusout="onFocusOut"
    @dragover="onDragOver"
    @dragenter="onDragOver"
    @drop="onDrop"
  >
    <div :id="`${id}-fu-container`" class="sapMInputBaseContentWrapper" :class="[{ sapMInputBaseDisabledWrapper: !enabled }, valueState !== 'None' && enabled && ['sapMInputBaseContentWrapperState', `sapMInputBaseContentWrapper${valueState}`]]">
      <form :id="`${id}-fu_form`" ref="form" style="display: inline-block;" enctype="multipart/form-data" :method="httpRequestMethod.toLowerCase()" :action="uploadUrl" :target="`${id}-frame`">
        <div class="sapUiFupInputMask">
          <input
            :id="`${id}-fu`"
            :key="inputKey"
            ref="input"
            type="file"
            v-bind="inputBindings"
            tabindex="0"
            size="1"
            :title="inputTitle"
            aria-haspopup="dialog"
            @change="onInputChange"
          >
          <input type="hidden" name="_charset_" aria-hidden="true">
          <input :id="`${id}-fu_data`" type="hidden" aria-hidden="true" :name="`${name || id}-data`" :value="additionalData || ''">
          <input v-for="(parameter, index) in parameters.map(normalizeUi5FileUploaderParameter)" :key="index" type="hidden" aria-hidden="true" :name="parameter.name || ''" :value="parameter.value || ''">
        </div>
      </form>
      <div :id="`${id}-fu-visual`" class="sapUiFupVisual">
        <Ui5Button
          v-if="buttonOnly"
          :id="`${id}-fu_button`"
          :text="buttonText"
          :tooltip="buttonTooltip"
          :type="buttonType"
          :icon="icon"
          :icon-first="iconFirst"
          :active-icon="iconSelected || null"
          :enabled="enabled"
          :tab-index="-1"
          :_suppress-aria-references="true"
        />
        <span :id="`${id}-AccDescr`" class="sapUiInvisibleText" aria-hidden="true">{{ accDescription }}</span>
        <div v-if="!buttonOnly && effectivePlaceholder" :id="`${id}-fu-placeholder`" class="sapUiFupPlaceholder">
          <div v-bind="hasTokenizer ? { class: 'sapUiPseudoInvisibleText' } : {}">
            {{ effectivePlaceholder }}
          </div>
        </div>
        <div v-if="hasTokenizer" class="sapUiFupTokenizer">
          <Ui5Tokenizer :id="`${id}-fu_tokenizer`" :editable="false" width="100%" :tokens="tokens" :render-mode="tokenizerRenderMode" />
        </div>
        <div v-if="!buttonOnly && enabled" class="sapUiFupBrowseIcon sapMInputBaseIcon" tabindex="-1">
          <span :id="`${id}-fu_browse_icon`" :data-sap-ui="`${id}-fu_browse_icon`" role="presentation" aria-hidden="true" :aria-label="browseIconTooltip" :data-sap-ui-icon-content="iconContent('browse-folder')" class="sapUiIcon sapUiIconMirrorInRTL sapUiIconPointer" style="font-family: SAP-icons;" @click="onBrowseIconPress">
            <span class="sapUiIconTitle" :title="browseIconTooltip" aria-hidden="true" />
          </span>
        </div>
        <div v-if="hasTokenizer && enabled" class="sapUiFupClearIcon sapMInputBaseIcon" tabindex="-1">
          <span :id="`${id}-fu_clear_icon`" :data-sap-ui="`${id}-fu_clear_icon`" role="presentation" aria-hidden="true" :aria-label="text('FILEUPLOADER_CLEAR_ICON_TOOLTIP')" :data-sap-ui-icon-content="iconContent('decline')" class="sapUiIcon sapUiIconMirrorInRTL sapUiIconPointer" style="font-family: SAP-icons;" @click="onClearIconPress">
            <span class="sapUiIconTitle" :title="text('FILEUPLOADER_CLEAR_ICON_TOOLTIP')" aria-hidden="true" />
          </span>
        </div>
        <div v-if="valueState !== 'None' && enabled" :id="`${valueStateMessageId}-sr`" class="sapUiPseudoInvisibleText">
          {{ valueStateSrText }}
        </div>
      </div>
    </div>
    <Teleport to="body">
      <div
        v-if="valueStateMessageOpen && enabled"
        :id="valueStateMessageId"
        class="sapMValueStateMessage"
        :class="`sapMValueStateMessage${valueState}`"
        :style="{ position: 'fixed', left: `${valueStateMessagePosition.left}px`, top: `${valueStateMessagePosition.top}px`, zIndex: 10000 }"
        role="presentation"
        aria-hidden="true"
      >
        <span :id="`${valueStateMessageId}-text`">{{ valueStateText || getUi5ValueStateMessage(valueState) }}</span>
      </div>
    </Teleport>
  </div>
</template>
