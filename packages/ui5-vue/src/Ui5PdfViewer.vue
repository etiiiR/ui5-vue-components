<script setup lang="ts">
import type { Ui5PdfViewerEvent, Ui5PdfViewerProps, Ui5PdfViewerPublicApi } from './ui5PdfViewer'
import { useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { computed, getCurrentInstance, nextTick, ref, useId, useTemplateRef, watch } from 'vue'
import Ui5Button from './Ui5Button.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import Ui5Dialog from './Ui5Dialog.vue'
import Ui5IllustratedMessage from './Ui5IllustratedMessage.vue'
import Ui5OverflowToolbar from './Ui5OverflowToolbar.vue'
import Ui5OverflowToolbarButton from './Ui5OverflowToolbarButton.vue'
import { ui5PdfViewerMessages } from './ui5PdfViewerMessages'
import { ui5PdfViewerMetadata } from './ui5PdfViewerMetadata'
import Ui5Title from './Ui5Title.vue'
import Ui5ToolbarSpacer from './Ui5ToolbarSpacer.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5PdfViewerProps>(), {
  height: '100%',
  width: '100%',
  source: null,
  errorMessage: null,
  errorPlaceholderMessage: null,
  popupHeaderTitle: null,
  title: null,
  showDownloadButton: true,
  displayType: 'Auto',
  isTrustedSource: false,
  visible: true,
})
const emit = defineEmits<{
  'update:height': [value: string]
  'update:width': [value: string]
  'update:source': [value: string | null]
  'loaded': [event: Ui5PdfViewerEvent]
  'error': [event: Ui5PdfViewerEvent]
  'sourceValidationFailed': [event: Ui5PdfViewerEvent]
}>()
const generatedId = useId()
const id = props.id || `ui5-pdf-viewer-${generatedId}`
const root = useTemplateRef<HTMLDivElement>('root')
const loaded = ref(false)
const loadFailed = ref(false)
const current = ref({ height: props.height, width: props.width, source: props.source, displayType: props.displayType })
const texts = useUi5Messages(ui5PdfViewerMessages)
/** PDFViewerRenderer._isPdfPluginEnabled. */
function isPdfPluginEnabled() {
  if (typeof navigator === 'undefined')
    return false
  if (/firefox/i.test(navigator.userAgent))
    return true
  if (typeof navigator.pdfViewerEnabled !== 'undefined')
    return navigator.pdfViewerEnabled || /HeadlessChrome/.test(navigator.userAgent)
  return ['application/pdf', 'application/x-google-chrome-pdf'].some(type => navigator.mimeTypes?.namedItem(type) !== null)
}
/** Device.system.desktop, detected like Ui5ListBase (fine pointer that can hover). */
const isDesktop = typeof window !== 'undefined' && window.matchMedia?.('(hover: hover) and (pointer: fine)').matches === true
const sourceValid = computed(() => current.value.source !== null && current.value.source !== '' && current.value.source !== undefined)
/** PDFViewer#_isEmbeddedModeAllowed / _isDisplayDownloadButton / _getRenderHeight. */
const embeddedAllowed = computed(() => current.value.displayType === 'Auto' ? isDesktop : current.value.displayType === 'Embedded')
const displayDownloadButton = computed(() => props.showDownloadButton || current.value.displayType === 'Link' || (current.value.displayType === 'Auto' && !embeddedAllowed.value))
/** PDFViewer#_bIsPopupOpen: open() on desktop moves the viewer into a Dialog. */
const popupOpen = ref(false)
/** The viewer is teleported into the Dialog content once the Dialog has rendered it, and back before it closes. */
const inPopup = ref(false)
watch(popupOpen, async (open) => {
  if (!open) {
    inPopup.value = false
    return
  }
  for (let attempt = 0; attempt < 20 && popupOpen.value; attempt++) {
    await nextTick()
    if (typeof document !== 'undefined' && document.getElementById(`${id}-popupContent`)) {
      inPopup.value = true
      return
    }
    await new Promise(resolve => setTimeout(resolve, 16))
  }
})
/** PDFViewerRenderer shouldShowToolbar: no toolbar while the viewer is shown in the popup. */
const showToolbar = computed(() => (!!props.title || displayDownloadButton.value) && !popupOpen.value)
/** PDFViewer#_getRenderWidth/_getRenderHeight: 100% in the popup, auto when embedding is not allowed. */
const renderWidth = computed(() => popupOpen.value ? '100%' : current.value.width)
const renderHeight = computed(() => popupOpen.value ? '100%' : embeddedAllowed.value ? current.value.height : 'auto')
/** PDFViewerRenderer.render: embedded content only for Embedded/Auto on desktop. */
const renderEmbedded = computed(() => (current.value.displayType === 'Embedded' || current.value.displayType === 'Auto') && isDesktop)
const pluginEnabled = isPdfPluginEnabled()
/** _bRenderPdfContent: false after an error (the download button is disabled then). */
const renderPdfContent = computed(() => !loadFailed.value)
const embeddedState = computed<'error' | 'nonTrusted' | 'pdf'>(() => {
  if (!pluginEnabled)
    return 'error'
  if (!props.isTrustedSource)
    return 'nonTrusted'
  return pluginEnabled && renderPdfContent.value && sourceValid.value && !/HeadlessChrome/.test(navigator.userAgent) ? 'pdf' : 'error'
})
/** renderPdfContent: the source gets #view=FitH (any fragment is replaced). */
const parametrizedSource = computed(() => `${(current.value.source ?? '').split('#')[0]}#view=FitH`)
const errorTitle = computed(() => props.errorPlaceholderMessage || texts.value.error)
let api!: Ui5PdfViewerPublicApi
function event(type: Ui5PdfViewerEvent['type'], target?: EventTarget | null): Ui5PdfViewerEvent {
  const parameters = target === undefined ? Object.freeze({}) : Object.freeze({ target })
  return { type, target: api, parameters, getId: () => type, getSource: () => api, getParameters: () => parameters }
}
watch(() => props.height, value => current.value.height = value)
watch(() => props.width, value => current.value.width = value)
watch(() => props.source, (value) => {
  current.value.source = value
  loaded.value = false
  loadFailed.value = false
})
watch(() => props.displayType, value => current.value.displayType = value)
/** PDFViewer#_onLoadListener: data/blob URIs count as loaded; other sources are fetched and a failed response is an error. */
function onLoad(target: EventTarget | null) {
  const source = current.value.source
  if (!pluginEnabled || !source) {
    onError(target)
    return
  }
  const fireLoaded = () => {
    loaded.value = true
    loadFailed.value = false
    emit('loaded', event('loaded'))
  }
  if (/^(?:data|blob):/.test(source)) {
    fireLoaded()
    return
  }
  fetch(source, { method: 'GET' }).then(response => response.ok ? fireLoaded() : onError(target)).catch(() => onError(target))
}
function onError(target: EventTarget | null) {
  loaded.value = false
  loadFailed.value = true
  emit('error', event('error', target))
}
function setSource(source: string | null) {
  current.value.source = source
  loaded.value = false
  loadFailed.value = false
  emit('update:source', source)
  return api
}
function setWidth(width: string) {
  current.value.width = width
  emit('update:width', width)
  return api
}
function setHeight(height: string) {
  current.value.height = height
  emit('update:height', height)
  return api
}
/** PDFViewer#downloadPDF: opens the source in a new window without an opener. */
function downloadPDF() {
  if (current.value.source && typeof window !== 'undefined')
    window.open(current.value.source, '_blank', 'noopener,noreferrer')
}
/** PDFViewer#open: a trusted source with embedding allowed opens in the desktop popup (_openOnDesktop), otherwise in a new window (_openOnMobile). */
function open() {
  if (!sourceValid.value)
    return api
  if (embeddedAllowed.value && props.isTrustedSource) {
    if (!popupOpen.value) {
      loadFailed.value = false
      loaded.value = false
      popupOpen.value = true
    }
  }
  else {
    downloadPDF()
  }
  return api
}
/** PDFViewer#_onAfterPopupClose: the viewer goes back to its own place. */
function onPopupAfterClose() {
  popupOpen.value = false
  loadFailed.value = false
  loaded.value = false
}
api = { getId: () => id, getDomRef: () => root.value, getMetadata: () => ui5PdfViewerMetadata, isA: name => ui5PdfViewerMetadata.isA(name), getSource: () => current.value.source, setSource, getWidth: () => current.value.width, setWidth, getHeight: () => current.value.height, setHeight, open }
defineExpose(withUi5ControlBase(api, ui5PdfViewerMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <!-- _openOnDesktop: Dialog -popup (sapUiContentPadding, 100% content, no scrolling) with popupButtons, Download (Emphasized) and Close. -->
  <Ui5Dialog
    v-if="props.visible"
    :id="`${id}-popup`"
    class="sapUiContentPadding"
    :open="popupOpen"
    :title="props.title || undefined"
    :show-header="true"
    content-width="100%"
    content-height="100%"
    :horizontal-scrolling="false"
    :vertical-scrolling="false"
    @update:open="value => { if (!value) popupOpen = false }"
    @after-close="onPopupAfterClose"
  >
    <!-- Teleport target only: display contents keeps the viewer at 100% of the Dialog content like oPopup.addContent(this). -->
    <div :id="`${id}-popupContent`" style="display: contents" />
    <template #buttons>
      <slot name="popupButtons" />
      <Ui5Button v-if="props.showDownloadButton" :id="`${id}-popupDownloadButton`" :text="texts.download" type="Emphasized" :enabled="renderPdfContent" @press="downloadPDF" />
      <Ui5Button :id="`${id}-popup-popupCloseButton`" :text="texts.close" @press="popupOpen = false" />
    </template>
  </Ui5Dialog>
  <Teleport v-if="props.visible" :to="inPopup ? `#${id}-popupContent` : 'body'" :disabled="!inPopup">
    <div :id="id" ref="root" role="document" :aria-label="texts.label" :style="{ width: renderWidth, height: renderHeight }" v-bind="$attrs">
      <Ui5OverflowToolbar v-if="showToolbar" :id="`${id}-overflowToolbar`" class="sapUiTinyMarginBottom">
        <Ui5Title :id="`${id}-overflowToolbar-title`" :text="props.title ?? ''" />
        <Ui5ToolbarSpacer />
        <Ui5OverflowToolbarButton v-if="displayDownloadButton" :id="`${id}-toolbarDownloadButton`" type="Transparent" icon="sap-icon://download" :text="texts.download" :tooltip="texts.download" :enabled="renderPdfContent" @press="downloadPDF" />
      </Ui5OverflowToolbar>
      <template v-if="renderEmbedded">
        <div v-if="embeddedState === 'error'" class="sapMPDFViewerError" :class="{ sapMPDFViewerEmbeddedContent: !popupOpen }">
          <slot name="errorPlaceholder">
            <Ui5IllustratedMessage :title="errorTitle" illustration-type="sapIllus-UnableToUpload" :enable-default-title-and-description="false" />
          </slot>
        </div>
        <div v-else-if="embeddedState === 'nonTrusted'" class="sapMPDFViewerNonTrustedIllustratedMessage">
          <Ui5IllustratedMessage :title="texts.nonTrustedTitle" :description="texts.nonTrustedSubtitle" illustration-type="sapIllus-UnableToLoad" :enable-default-title-and-description="false">
            <Ui5Button :id="`${id}-popupDownloadButton`" :text="texts.download" type="Emphasized" :enabled="sourceValid" @press="downloadPDF" />
          </Ui5IllustratedMessage>
        </div>
        <iframe
          v-else
          :id="`${id}-iframe`"
          :src="parametrizedSource"
          class="sapMPDFViewerContent"
          :class="{ sapMPDFViewerLoading: !loaded, sapMPDFViewerReducedContent: showToolbar }"
          :title="props.title || undefined"
          :aria-label="texts.contentLabel"
          @load="onLoad($event.currentTarget)"
          @error="onError($event.currentTarget)"
        />
      </template>
    </div>
  </Teleport>
  <span v-if="!props.visible" :id="`sap-ui-invisible-${id}`" :data-sap-ui="`sap-ui-invisible-${id}`" class="sapUiHiddenPlaceholder" aria-hidden="true" />
</template>
