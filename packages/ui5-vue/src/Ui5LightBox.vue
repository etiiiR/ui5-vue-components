<script setup lang="ts">
import type { Ui5LightBoxItem, Ui5LightBoxProps, Ui5LightBoxPublicApi } from './ui5LightBox'
import { useUi5LocaleLanguage } from '@ui5-vue/core/ui5Locale'
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import Ui5BusyIndicator from './Ui5BusyIndicator.vue'
import Ui5Button from './Ui5Button.vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { isUi5MobileDevice, isUi5PhoneDevice } from './ui5Device'
import Ui5IllustratedMessage from './Ui5IllustratedMessage.vue'
import Ui5Image from './Ui5Image.vue'
import Ui5Label from './Ui5Label.vue'
import { ui5LightBoxMetadata } from './ui5LightBoxMetadata'
import { getUi5SapMMessage } from './ui5ObjectStatusLocale'
import Ui5Title from './Ui5Title.vue'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5LightBoxProps>(), {
  imageContent: () => [],
  open: false,
  visible: true,
})
const emit = defineEmits<{
  'update:imageContent': [value: Ui5LightBoxItem[]]
  'update:open': [value: boolean]
  'update:visible': [value: boolean]
}>()
const generatedId = `ui5-lightbox-${useId()}`
const id = props.id || generatedId
const localeLanguage = useUi5LocaleLanguage()
const root = ref<HTMLElement | null>(null)
const destroyed = ref(false)
const destroyStarted = ref(false)
const invalidationVersion = ref(0)
const closeButton = ref<InstanceType<typeof Ui5Button> | null>(null)
const viewportWidth = ref<number | null>(null)
const viewportHeight = ref<number | null>(null)
const phone = typeof navigator !== 'undefined' && isUi5PhoneDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints > 0)
const tablet = !phone && typeof navigator !== 'undefined' && isUi5MobileDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints > 0)
const LIGHTBOX_MIN_WIDTH = 20 * 16
const LIGHTBOX_MIN_HEIGHT = 18 * 16
// LightBoxItem#_createNativeImage: the image is loaded off-DOM to read its natural size.
const errorSizeAuto = ref(false)
const naturalSize = ref<{ width: number, height: number } | null>(null)
let nativeImage: HTMLImageElement | null = null
const imageState = ref<'loading' | 'loaded' | 'error' | 'timeout'>('loading')
const content = ref([...props.imageContent])
const isOpen = ref(props.open)
const visible = ref(props.visible)
const item = computed(() => content.value[0] ?? null)
const dialogLabel = computed(() => getUi5SapMMessage(localeLanguage.value, 'LIGHTBOX_ARIA_ENLARGED')
  .replace('{0}', item.value?.title ?? '')
  .replace('{1}', item.value?.subtitle ?? ''))
const errorTitle = computed(() => getUi5SapMMessage(localeLanguage.value, imageState.value === 'timeout' ? 'LIGHTBOX_IMAGE_TIMED_OUT' : 'LIGHTBOX_IMAGE_ERROR'))
const errorDescription = computed(() => getUi5SapMMessage(localeLanguage.value, imageState.value === 'timeout' ? 'LIGHTBOX_IMAGE_TIMED_OUT_DETAILS' : 'LIGHTBOX_IMAGE_ERROR_DETAILS'))
const closeButtonText = computed(() => getUi5SapMMessage(localeLanguage.value, 'LIGHTBOX_CLOSE_BUTTON'))
const isError = computed(() => imageState.value === 'error' || imageState.value === 'timeout')
// LightBox#onBeforeRendering: invisible popup text, extended with the error texts in the error states.
const invisiblePopupText = computed(() => isError.value
  ? `${dialogLabel.value}. ${getUi5SapMMessage(localeLanguage.value, 'LIGHTBOX_IMAGE_ERROR')} ${getUi5SapMMessage(localeLanguage.value, 'LIGHTBOX_IMAGE_ERROR_DETAILS')}`
  : dialogLabel.value)
// LightBox#_calculateFooterHeightInPx
function footerHeightPx() {
  const compact = typeof document !== 'undefined' && document.body.classList.contains('sapUiSizeCompact')
  let rem = 3
  if (compact && !item.value?.subtitle)
    rem -= 0.5
  if (item.value?.subtitle)
    rem += 0.5
  return rem * 16
}
// LightBox#_calculateOffset
function minimumOffset() {
  if (!phone && !tablet)
    return 4 * 16
  if (tablet)
    return 2 * 16
  return (viewportWidth.value ?? 0) > 320 ? 16 : 0
}
// LightBox#_getDimensions + _calculateAndSetLightBoxSize
const sizes = computed(() => {
  if (!naturalSize.value)
    return null
  const footer = footerHeightPx()
  const offset = minimumOffset()
  const availableWidth = Math.max((viewportWidth.value ?? 0) - offset, LIGHTBOX_MIN_WIDTH)
  const availableHeight = Math.max((viewportHeight.value ?? 0) - offset, LIGHTBOX_MIN_HEIGHT) - footer
  let { width, height } = naturalSize.value
  if (height <= availableHeight) {
    if (width > availableWidth) {
      height *= availableWidth / width
      width = availableWidth
    }
  }
  else if (width <= availableWidth) {
    width *= availableHeight / height
    height = availableHeight
  }
  else {
    const ratio = Math.max(width / availableWidth, height / availableHeight)
    width /= ratio
    height /= ratio
  }
  const imageWidth = Math.round(width)
  const imageHeight = Math.round(height)
  return {
    imageWidth,
    imageHeight,
    width: Math.max(LIGHTBOX_MIN_WIDTH, imageWidth),
    height: Math.max(LIGHTBOX_MIN_HEIGHT, imageHeight + footer),
    biggerThanMin: imageWidth >= LIGHTBOX_MIN_WIDTH && imageHeight >= LIGHTBOX_MIN_HEIGHT - footer,
    minSize: imageHeight < LIGHTBOX_MIN_HEIGHT - footer,
  }
})
// LightBoxRenderer#render size styles and LightBox#_onResize centered top/left.
const lightBoxStyle = computed(() => {
  const loaded = imageState.value === 'loaded' && sizes.value
  const width = loaded ? sizes.value!.width : root.value?.clientWidth ?? LIGHTBOX_MIN_WIDTH
  const height = loaded ? sizes.value!.height : root.value?.clientHeight ?? LIGHTBOX_MIN_HEIGHT
  return {
    position: 'fixed' as const,
    zIndex: 10001,
    top: `${Math.round(((viewportHeight.value ?? 0) - height) / 2)}px`,
    left: `${Math.round(((viewportWidth.value ?? 0) - width) / 2)}px`,
    width: isError.value ? 'auto' : `${loaded ? sizes.value!.width : 0}px`,
    height: isError.value ? 'auto' : `${loaded ? sizes.value!.height : 0}px`,
  }
})
function loadNativeImage(src: string | undefined) {
  naturalSize.value = null
  if (!src || typeof window === 'undefined')
    return
  const image = new window.Image()
  nativeImage = image
  image.onload = () => {
    if (nativeImage !== image)
      return
    naturalSize.value = { width: image.naturalWidth, height: image.naturalHeight }
    onImageLoad()
  }
  image.onerror = () => {
    if (nativeImage === image)
      onImageError()
  }
  image.src = src
}
watch(() => props.imageContent, value => content.value = [...value])
watch(() => props.open, (value) => {
  isOpen.value = value
  if (value) {
    startImageLoadTimeout()
    if (imageState.value === 'loading')
      loadNativeImage(item.value?.imageSrc)
    focusCloseButton()
  }
})
watch(() => props.visible, value => visible.value = value)
watch(() => item.value?.imageSrc, () => {
  clearImageLoadTimeout()
  imageState.value = 'loading'
  naturalSize.value = null
  if (isOpen.value) {
    startImageLoadTimeout()
    loadNativeImage(item.value?.imageSrc)
  }
})
// LightBox#_imageStateChanged + _setInitialFocus after re-rendering.
watch(imageState, (state) => {
  if (state !== 'loading' && isOpen.value)
    focusCloseButton()
  // LightBox#onAfterRendering: the error illustration switches to Auto when the LightBox is higher than the viewport.
  if (state === 'error' || state === 'timeout')
    void nextTick(() => errorSizeAuto.value = (root.value?.scrollHeight ?? 0) > window.innerHeight)
})
let api!: Ui5LightBoxPublicApi
let imageLoadTimeout: ReturnType<typeof setTimeout> | undefined

function clearImageLoadTimeout() {
  if (imageLoadTimeout !== undefined) {
    clearTimeout(imageLoadTimeout)
    imageLoadTimeout = undefined
  }
}

function startImageLoadTimeout() {
  clearImageLoadTimeout()
  if (imageState.value === 'loading') {
    imageLoadTimeout = setTimeout(() => {
      imageLoadTimeout = undefined
      if (imageState.value === 'loading')
        imageState.value = 'timeout'
    }, 10_000)
  }
}

function onImageLoad() {
  clearImageLoadTimeout()
  if (imageState.value === 'loading')
    imageState.value = 'loaded'
}

function onImageError() {
  clearImageLoadTimeout()
  imageState.value = 'error'
}

function updateViewportSize() {
  viewportWidth.value = window.innerWidth
  viewportHeight.value = window.innerHeight
}

onMounted(() => {
  updateViewportSize()
  window.addEventListener('resize', updateViewportSize)
  if (isOpen.value) {
    startImageLoadTimeout()
    loadNativeImage(item.value?.imageSrc)
  }
})
onBeforeUnmount(() => {
  destroy()
})

function destroy() {
  if (destroyStarted.value)
    return api
  destroyStarted.value = true
  clearImageLoadTimeout()
  if (typeof window !== 'undefined')
    window.removeEventListener('resize', updateViewportSize)
  isOpen.value = false
  content.value = []
  destroyed.value = true
  return api
}

function focusCloseButton() {
  void nextTick(() => closeButton.value?.focus())
}
function open() {
  if (!visible.value || !item.value?.imageSrc)
    return api
  if (isOpen.value)
    return api
  isOpen.value = true
  startImageLoadTimeout()
  if (imageState.value === 'loading')
    loadNativeImage(item.value.imageSrc)
  emit('update:open', true)
  focusCloseButton()
  return api
}
function close() {
  if (!isOpen.value)
    return api
  isOpen.value = false
  emit('update:open', false)
  return api
}
function setVisible(value: boolean) {
  if (visible.value === value)
    return api
  visible.value = value
  emit('update:visible', value)
  return api
}
function forceInvalidate(_origin?: unknown) {
  invalidationVersion.value++
  return api
}
function invalidate(origin?: unknown) {
  if (isOpen.value) {
    if (item.value?.imageSrc)
      forceInvalidate(origin)
    else
      close()
  }
  return api
}
function addImageContent(value: Ui5LightBoxItem) {
  content.value.push(value)
  emit('update:imageContent', [...content.value])
  return api
}
function insertImageContent(value: Ui5LightBoxItem, index: number) {
  content.value.splice(Math.max(0, Math.min(content.value.length, index)), 0, value)
  emit('update:imageContent', [...content.value])
  return api
}
function removeImageContent(value: Ui5LightBoxItem | number) {
  const index = typeof value === 'number' ? value : content.value.indexOf(value)
  if (index < 0 || index >= content.value.length)
    return null
  const removed = content.value.splice(index, 1)[0] ?? null
  emit('update:imageContent', [...content.value])
  if (!item.value)
    close()
  return removed
}
function removeAllImageContent() {
  const removed = content.value.splice(0)
  emit('update:imageContent', [])
  close()
  return removed
}
function destroyImageContent() {
  removeAllImageContent()
  return api
}
function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.stopPropagation()
    close()
  }
}
// LightBox#_fnPopupOpened: a click on the popup block layer closes the LightBox.
function onBlockLayerClick() {
  close()
}
function onFocusin(event: FocusEvent) {
  const target = event.target
  if (!(target instanceof HTMLElement) || !root.value)
    return
  const wrapsToLast = target.id === `${id}-firstfe`
  const wrapsToFirst = target.id === `${id}-lastfe`
  if (!wrapsToFirst && !wrapsToLast)
    return
  const focusableElements = [...root.value.querySelectorAll<HTMLElement>('*')]
    .filter(element => element.tabIndex >= 0
      && element.id !== `${id}-firstfe`
      && element.id !== `${id}-lastfe`)
  const nextFocus = wrapsToLast ? focusableElements.at(-1) : focusableElements[0]
  nextFocus?.focus()
}
api = {
  getId: () => id,
  getDomRef: () => destroyed.value ? null : root.value,
  getInterface: () => api,
  isDestroyed: () => destroyed.value,
  isDestroyStarted: () => destroyStarted.value,
  destroy,
  getMetadata: () => ui5LightBoxMetadata,
  isA: name => ui5LightBoxMetadata.isA(name),
  getVisible: () => visible.value,
  setVisible,
  toString: () => `Element sap.m.LightBox#${id}`,
  getImageContent: () => [...content.value],
  addImageContent,
  insertImageContent,
  indexOfImageContent: value => content.value.indexOf(value),
  removeImageContent,
  removeAllImageContent,
  destroyImageContent,
  open,
  close,
  isOpen: () => isOpen.value,
  invalidate,
  forceInvalidate,
}
defineExpose(withUi5ControlBase(api, ui5LightBoxMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <Teleport to="body">
    <template v-if="isOpen && visible && item">
      <div
        :id="id"
        :key="invalidationVersion"
        ref="root"
        v-bind="$attrs"
        class="sapMLightBox"
        :class="{ sapMLightBoxTwoLines: item.subtitle, sapMLightBoxTopCornersRadius: imageState === 'loaded' && sizes?.biggerThanMin, sapMLightBoxError: isError, sapMLightBoxMinSize: imageState === 'loaded' && sizes?.minSize }"
        :style="lightBoxStyle"
        tabindex="-1"
        role="dialog"
        aria-modal="true"
        :aria-labelledby="`${id}-invisiblePopupText`"
        @keydown="onKeydown"
        @focusin="onFocusin"
      >
        <span :id="`${id}-invisiblePopupText`" class="sapUiInvisibleText" aria-hidden="true">{{ invisiblePopupText }}</span>
        <span :id="`${id}-firstfe`" class="sapMLightBoxFirstFE sapUiSkipFocusFail" role="none" tabindex="0" />
        <Ui5BusyIndicator v-if="imageState === 'loading'" />
        <div v-else-if="isError" :class="item.subtitle ? 'sapMLightBoxErrorContainerTwoLines' : 'sapMLightBoxErrorContainer'">
          <slot name="error">
            <Ui5IllustratedMessage illustration-type="sapIllus-UnableToLoadImage" :illustration-size="phone || errorSizeAuto ? 'Auto' : 'Scene'" :enable-vertical-responsiveness="true" :title="errorTitle" :description="errorDescription" />
          </slot>
        </div>
        <div v-else :id="item.id" :class="item.subtitle ? 'sapMLightBoxImageContainerTwoLines' : 'sapMLightBoxImageContainer'">
          <Ui5Image :src="item.imageSrc" :alt="item.alt ?? null" :decorative="false" :density-aware="false" :width="sizes ? `${sizes.imageWidth}px` : null" :height="sizes ? `${sizes.imageHeight}px` : null" />
        </div>
        <div class="sapMLightBoxFooter sapContrast sapContrastPlus" :class="{ sapMLightBoxFooterTwoLines: item.subtitle }">
          <div class="sapMLightBoxTitleSection" aria-hidden="true">
            <Ui5Title :text="item.title" level="H2" :wrapping="false" class="sapMLightBoxTitle" />
            <Ui5Label v-if="item.subtitle" :text="item.subtitle" :wrapping="false" class="sapMLightBoxSubtitle" />
          </div>
          <Ui5Button :id="`${id}-closeButton`" ref="closeButton" type="Transparent" :text="closeButtonText" @press="close" />
        </div>
        <span :id="`${id}-lastfe`" class="sapMLightBoxLastFE sapUiSkipFocusFail" role="none" tabindex="0" />
      </div>
      <div id="sap-ui-blocklayer-popup" class="sapUiBLy" tabindex="0" style="z-index: 10000; visibility: visible" @click="onBlockLayerClick" />
    </template>
  </Teleport>
</template>
