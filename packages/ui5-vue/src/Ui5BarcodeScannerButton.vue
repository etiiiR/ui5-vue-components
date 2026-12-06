<script setup lang="ts">
import type { Ui5BarcodeResult, Ui5BarcodeScannerButtonProps, Ui5BrowserBarcodeDetector } from './ui5BarcodeScannerButton'
import { nextTick, onBeforeUnmount, ref, useId, useTemplateRef } from 'vue'
import Ui5Button from './Ui5Button.vue'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5BarcodeScannerButtonProps>(), { provideFallback: true })
const emit = defineEmits<{
  scanSuccess: [result: Ui5BarcodeResult]
  scanFail: [error: Error]
  inputLiveUpdate: [event: { newValue: string }]
  customInput: []
}>()

const headingId = `ui5-barcode-dialog-${useId()}`
const dialog = useTemplateRef<HTMLDialogElement>('dialog')
const camera = useTemplateRef<HTMLVideoElement>('camera')
const manualInput = useTemplateRef<HTMLInputElement>('manualInput')
const isOpen = ref(false)
const mode = ref<'camera' | 'manual'>('camera')
const pending = ref(false)
const manualValue = ref('')
const feedback = ref('')
let scanId = 0
let stream: MediaStream | undefined
let timer: ReturnType<typeof setTimeout> | undefined

function stopCamera() {
  scanId++
  clearTimeout(timer)
  const video = camera.value
  if (video)
    video.srcObject = null
  stream?.getTracks().forEach(track => track.stop())
  stream = undefined
  pending.value = false
}

function closeDialog() {
  stopCamera()
  isOpen.value = false
  if (dialog.value?.open)
    dialog.value.close?.()
}

function cancel() {
  if (!isOpen.value)
    return
  closeDialog()
  emit('scanSuccess', { text: '', format: '', cancelled: true })
}

async function openManual() {
  stopCamera()
  if (props.disableBarcodeInputDialog) {
    closeDialog()
    emit('customInput')
    return
  }
  mode.value = 'manual'
  await nextTick()
  manualInput.value?.focus()
}

function submitManual() {
  if (!manualValue.value.trim())
    return
  const text = manualValue.value
  closeDialog()
  emit('scanSuccess', { text, format: '', cancelled: false })
}

function onManualInput(event: Event) {
  emit('inputLiveUpdate', { newValue: (event.target as HTMLInputElement).value })
}

function fail(error: unknown) {
  const reason = error instanceof Error ? error : new Error(String(error))
  emit('scanFail', reason)
  if (props.provideFallback) {
    feedback.value = 'Camera scanning is unavailable. Enter the barcode below.'
    void openManual()
  }
  else {
    closeDialog()
  }
}

async function detectFrame(token: number, detector: Ui5BrowserBarcodeDetector) {
  const video = camera.value
  if (token !== scanId || !video)
    return
  try {
    const results = video.readyState >= 2 ? await detector.detect(video) : []
    if (token !== scanId)
      return
    const [result] = results
    if (result) {
      closeDialog()
      emit('scanSuccess', { text: result.rawValue, format: result.format, cancelled: false })
      return
    }
    timer = setTimeout(() => void detectFrame(token, detector), 120)
  }
  catch (error) {
    if (token === scanId)
      fail(error)
  }
}

async function scan() {
  if (props.disabled || isOpen.value)
    return
  feedback.value = ''
  manualValue.value = ''
  mode.value = 'camera'
  isOpen.value = true
  pending.value = true
  const token = ++scanId
  await nextTick()
  if (token !== scanId)
    return
  if (!dialog.value?.open && dialog.value?.showModal)
    dialog.value.showModal()
  const Detector = (globalThis as typeof globalThis & { BarcodeDetector?: new () => Ui5BrowserBarcodeDetector }).BarcodeDetector
  if (!Detector || !navigator.mediaDevices?.getUserMedia) {
    fail(new Error('Camera barcode scanning is unavailable in this browser.'))
    return
  }

  try {
    const acquired = await navigator.mediaDevices.getUserMedia({
      audio: false,
      video: {
        facingMode: { ideal: props.facingMode ?? (props.preferFrontCamera ? 'user' : 'environment') },
        frameRate: props.frameRate === undefined ? undefined : { ideal: props.frameRate },
      },
    })
    if (token !== scanId || !camera.value) {
      acquired.getTracks().forEach(track => track.stop())
      return
    }
    stream = acquired
    const [track] = acquired.getVideoTracks()
    if (track && props.zoom !== undefined) {
      const capabilities = track.getCapabilities() as MediaTrackCapabilities & { zoom?: { min: number, max: number } }
      if (capabilities.zoom) {
        const zoom = Math.max(capabilities.zoom.min, Math.min(props.zoom, capabilities.zoom.max))
        await track.applyConstraints({ advanced: [{ zoom } as MediaTrackConstraintSet] }).catch(() => undefined)
      }
    }
    if (token !== scanId || !camera.value)
      return
    camera.value.srcObject = stream
    await camera.value.play()
    if (token !== scanId)
      return
    pending.value = false
    void detectFrame(token, new Detector())
  }
  catch (error) {
    if (token === scanId)
      fail(error)
  }
}

onBeforeUnmount(stopCamera)
defineExpose({ scan, cancel })
</script>

<template>
  <span v-bind="$attrs" :style="{ display: 'inline-block', width }">
    <Ui5Button icon="sap-icon://bar-code" tooltip="Barcode Scanner" width="100%" :enabled="!disabled" @press="scan" />
  </span>
  <dialog v-if="isOpen" ref="dialog" class="ui5-barcode-dialog" :aria-labelledby="headingId" @cancel.prevent="cancel">
    <h2 :id="headingId">
      {{ dialogTitle || 'Scan barcode' }}
    </h2>
    <p v-if="feedback" role="status">
      {{ feedback }}
    </p>
    <div v-if="mode === 'camera'">
      <p v-if="pending" role="status">
        Opening camera…
      </p>
      <video ref="camera" autoplay playsinline muted :hidden="pending" />
    </div>
    <form v-else class="ui5-barcode-dialog__form" @submit.prevent="submitManual">
      <label>
        Barcode
        <input ref="manualInput" v-model="manualValue" type="text" autocomplete="off" required @input="onManualInput">
      </label>
      <button type="submit" :disabled="!manualValue.trim()">
        Use barcode
      </button>
    </form>
    <div class="ui5-barcode-dialog__actions">
      <button v-if="mode === 'camera' && provideFallback && !keepCameraScan" type="button" @click="openManual">
        Enter barcode
      </button>
      <button type="button" @click="cancel">
        Cancel
      </button>
    </div>
  </dialog>
</template>

<style>
.ui5-barcode-dialog {
  max-width: min(90vw, 34rem);
  padding: 1.25rem;
  border: 1px solid var(--sapList_BorderColor, #89919a);
  border-radius: 0.5rem;
  color: var(--sapTextColor, #1d2d3e);
  background: var(--sapGroup_ContentBackground, white);
}

.ui5-barcode-dialog::backdrop {
  background: rgb(0 0 0 / 45%);
}
.ui5-barcode-dialog h2 {
  margin-top: 0;
}
.ui5-barcode-dialog video {
  max-width: 100%;
}

.ui5-barcode-dialog__form,
.ui5-barcode-dialog__actions {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
  align-items: flex-end;
}

.ui5-barcode-dialog__form label {
  display: grid;
  gap: 0.25rem;
}

.ui5-barcode-dialog__actions {
  justify-content: flex-end;
  margin-top: 0.75rem;
}

.ui5-barcode-dialog input,
.ui5-barcode-dialog button {
  font: inherit;
  border: 1px solid var(--sapField_BorderColor, #89919a);
  border-radius: 0.25rem;
  background: var(--sapField_Background, white);
  color: var(--sapField_TextColor, #1d2d3e);
  padding: 0.375rem 0.625rem;
}
</style>
