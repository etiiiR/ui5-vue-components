<script setup lang="ts">
import type { CSSProperties } from 'vue'
import type { Ui5ColorPaletteColorSelectEvent, Ui5ColorPalettePublicApi } from './ui5ColorPalette'
import type { Ui5ColorPalettePopoverColorSelectEvent, Ui5ColorPalettePopoverProps, Ui5ColorPalettePopoverPublicApi } from './ui5ColorPalettePopover'
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, ref, useId, watch } from 'vue'
import { ui5ColorPaletteDefaultColors } from './ui5ColorPalette'
import Ui5ColorPalette from './Ui5ColorPalette.vue'
import { getUi5ColorPalettePopoverMessage } from './ui5ColorPalettePopoverMessages'
import { ui5ColorPalettePopoverMetadata } from './ui5ColorPalettePopoverMetadata'
import { withUi5ControlBase } from './ui5ControlBase'
import { isUi5PhoneDevice } from './ui5Device'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5ColorPalettePopoverProps>(), {
  id: undefined,
  defaultColor: null,
  colors: () => [...ui5ColorPaletteDefaultColors],
  selectedColor: null,
  showDefaultColorButton: true,
  showMoreColorsButton: true,
  showRecentColorsSection: true,
  displayMode: 'Default',
})
const emit = defineEmits<{
  'colorSelect': [event: Ui5ColorPalettePopoverColorSelectEvent]
  'liveChange': [event: Record<string, unknown>]
  'update:defaultColor': [value: string | null]
  'update:colors': [value: string[]]
  'update:selectedColor': [value: string | null]
  'update:showDefaultColorButton': [value: boolean]
  'update:showMoreColorsButton': [value: boolean]
  'update:showRecentColorsSection': [value: boolean]
  'update:displayMode': [value: NonNullable<Ui5ColorPalettePopoverProps['displayMode']>]
}>()
const emitPropertyUpdate = emit as (event: string, value: unknown) => void

const generatedId = useId()
const controlId = computed(() => props.id || `ui5-color-palette-popover-${generatedId}`)
const values = ref({
  defaultColor: props.defaultColor,
  colors: [...props.colors],
  selectedColor: props.selectedColor,
  showDefaultColorButton: props.showDefaultColorButton,
  showMoreColorsButton: props.showMoreColorsButton,
  showRecentColorsSection: props.showRecentColorsSection,
  displayMode: props.displayMode,
})
const palette = ref<Ui5ColorPalettePublicApi | null>(null)
const pendingPickerColor = ref<string | null>(null)
const popover = ref<HTMLElement | null>(null)
const isOpen = ref(false)
const anchorRect = ref<DOMRect | null>(null)
const isPhone = ref(false)
const position = computed(() => {
  if (!anchorRect.value || typeof window === 'undefined')
    return {}
  const width = Math.min(280, window.innerWidth - 16)
  const left = Math.max(8, Math.min(anchorRect.value.left, window.innerWidth - width - 8))
  const top = Math.min(anchorRect.value.bottom + 8, window.innerHeight - 440)
  return { position: 'fixed' as const, left: `${left}px`, top: `${Math.max(8, top)}px` }
})
const popoverStyle = computed<CSSProperties>(() => isPhone.value
  ? { position: 'fixed', inset: '0', width: '100vw', height: '100vh', maxWidth: 'none', maxHeight: 'none', overflow: 'auto' }
  : position.value)
let opener: HTMLElement | null = null
let api!: Ui5ColorPalettePopoverPublicApi

function handleOutsideClick(event: MouseEvent) {
  const target = event.target
  if (target instanceof Node && !popover.value?.contains(target) && !opener?.contains(target))
    close()
}
function updatePosition() {
  if (opener?.isConnected)
    anchorRect.value = opener.getBoundingClientRect()
}
function syncPalette() {
  if (!palette.value)
    return
  palette.value._setDefaultColor(values.value.defaultColor)
  palette.value._setShowDefaultColorButton(values.value.showDefaultColorButton)
  palette.value._setShowMoreColorsButton(values.value.showMoreColorsButton)
  palette.value._setShowRecentColorsSection(values.value.showRecentColorsSection)
  palette.value._setDisplayMode(values.value.displayMode ?? 'Default')
  if (pendingPickerColor.value !== null) {
    palette.value.setColorPickerSelectedColor(pendingPickerColor.value)
    pendingPickerColor.value = null
  }
}

watch(() => props.defaultColor, (value) => {
  values.value.defaultColor = value
  palette.value?._setDefaultColor(value)
})
watch(() => props.selectedColor, (value) => {
  values.value.selectedColor = value
  palette.value?.setSelectedColor(value)
})
watch(() => props.colors, (value) => {
  values.value.colors = [...value]
  palette.value?.setColors([...value])
})
watch(() => props.showDefaultColorButton, (value) => {
  values.value.showDefaultColorButton = value
  palette.value?._setShowDefaultColorButton(value)
})
watch(() => props.showMoreColorsButton, (value) => {
  values.value.showMoreColorsButton = value
  palette.value?._setShowMoreColorsButton(value)
})
watch(() => props.showRecentColorsSection, (value) => {
  values.value.showRecentColorsSection = value
  palette.value?._setShowRecentColorsSection(value)
})
watch(() => props.displayMode, (value) => {
  values.value.displayMode = value
  palette.value?._setDisplayMode(value ?? 'Default')
})

function resolveDomRef(control: HTMLElement | { getDomRef: () => HTMLElement | null }): HTMLElement | null {
  return control instanceof HTMLElement ? control : control.getDomRef()
}
function openBy(control: HTMLElement | { getDomRef: () => HTMLElement | null }) {
  const element = resolveDomRef(control)
  if (!element)
    return api
  opener = element
  anchorRect.value = element.getBoundingClientRect()
  // ColorPalettePopover#_createPopover: showHeader and the Cancel end button only for Device.system.phone.
  isPhone.value = isUi5PhoneDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints > 0)
  isOpen.value = true
  document.addEventListener('pointerdown', handleOutsideClick)
  window.addEventListener('resize', updatePosition)
  window.addEventListener('scroll', updatePosition, true)
  nextTick(() => {
    syncPalette()
    const selected = popover.value?.querySelector<HTMLElement>('.sapMColorPaletteSquareSelected')
    const first = popover.value?.querySelector<HTMLElement>('.sapMColorPaletteSquare[tabindex="0"]')
    ;(selected ?? first)?.focus()
  })
  return api
}
function close() {
  isOpen.value = false
  document.removeEventListener('pointerdown', handleOutsideClick)
  window.removeEventListener('resize', updatePosition)
  window.removeEventListener('scroll', updatePosition, true)
  nextTick(() => opener?.focus())
  return api
}
const title = computed(() => getUi5ColorPalettePopoverMessage('COLOR_PALETTE_TITLE'))
const cancelText = computed(() => getUi5ColorPalettePopoverMessage('COLOR_PALETTE_CANCEL'))
function onKeydown(event: KeyboardEvent) {
  if (event.key === 'Escape') {
    event.preventDefault()
    close()
    return
  }
  // ColorPalette (_isInPopover) fires _colorNotSelected when tabbing out of the palette; the popover then
  // prevents the tab navigation (_handleNextOrPreviousUponPaletteClose) and closes.
  if (event.key === 'Tab' && popover.value) {
    const focusable = [...popover.value.querySelectorAll<HTMLElement>('button:not([disabled]), [tabindex="0"]')]
    const boundary = event.shiftKey ? focusable[0] : focusable.at(-1)
    if (!focusable.length || document.activeElement === boundary) {
      event.preventDefault()
      event.stopPropagation()
      close()
    }
  }
}
function makeColorSelectEvent(event: Ui5ColorPaletteColorSelectEvent): Ui5ColorPalettePopoverColorSelectEvent {
  const parameters = Object.freeze({ value: event.getParameter('value') as string | null, defaultAction: Boolean(event.getParameter('defaultAction')) })
  return { type: 'colorSelect', target: api, parameters, getId: () => 'colorSelect', getSource: () => api, getParameter: name => parameters[name], getParameters: () => parameters }
}
function onColorSelect(event: Ui5ColorPaletteColorSelectEvent) {
  emit('update:selectedColor', event.getParameter('value') as string | null)
  emit('colorSelect', makeColorSelectEvent(event))
  close()
}
function setValue(name: keyof Ui5ColorPalettePopoverProps, value: unknown) {
  if (name === 'colors') {
    values.value.colors = [...value as string[]]
    palette.value?.setColors(values.value.colors)
  }
  else if (name === 'defaultColor') {
    values.value.defaultColor = value as string | null
    palette.value?._setDefaultColor(values.value.defaultColor)
  }
  else if (name === 'selectedColor') {
    values.value.selectedColor = value as string | null
    palette.value?.setSelectedColor(values.value.selectedColor)
  }
  else if (name === 'showDefaultColorButton') {
    values.value.showDefaultColorButton = Boolean(value)
    palette.value?._setShowDefaultColorButton(values.value.showDefaultColorButton)
  }
  else if (name === 'showMoreColorsButton') {
    values.value.showMoreColorsButton = Boolean(value)
    palette.value?._setShowMoreColorsButton(values.value.showMoreColorsButton)
  }
  else if (name === 'showRecentColorsSection') {
    values.value.showRecentColorsSection = Boolean(value)
    palette.value?._setShowRecentColorsSection(values.value.showRecentColorsSection)
  }
  else if (name === 'displayMode') {
    values.value.displayMode = value as NonNullable<Ui5ColorPalettePopoverProps['displayMode']>
    palette.value?._setDisplayMode(values.value.displayMode)
  }
  const eventName = `update:${name}` as `update:${string}`
  emitPropertyUpdate(eventName, value)
  return api
}
function getValue(name: keyof Ui5ColorPalettePopoverProps) {
  return name === 'id' ? props.id : values.value[name]
}
onBeforeUnmount(() => {
  isOpen.value = false
  document.removeEventListener('pointerdown', handleOutsideClick)
  window.removeEventListener('resize', updatePosition)
  window.removeEventListener('scroll', updatePosition, true)
})
onMounted(syncPalette)

api = {
  getId: () => controlId.value,
  getDomRef: () => popover.value,
  getMetadata: () => ui5ColorPalettePopoverMetadata,
  isA: name => ui5ColorPalettePopoverMetadata.isA(name),
  toString: () => `Control sap.m.ColorPalettePopover#${controlId.value}`,
  getDefaultColor: () => values.value.defaultColor,
  setDefaultColor: value => setValue('defaultColor', value),
  getColors: () => [...values.value.colors],
  setColors: value => setValue('colors', [...value]),
  getSelectedColor: () => values.value.selectedColor,
  setSelectedColor: value => setValue('selectedColor', value),
  getShowDefaultColorButton: () => values.value.showDefaultColorButton,
  setShowDefaultColorButton: value => setValue('showDefaultColorButton', value),
  getShowMoreColorsButton: () => values.value.showMoreColorsButton,
  setShowMoreColorsButton: value => setValue('showMoreColorsButton', value),
  getShowRecentColorsSection: () => values.value.showRecentColorsSection,
  setShowRecentColorsSection: value => setValue('showRecentColorsSection', value),
  getDisplayMode: () => values.value.displayMode,
  setDisplayMode: value => setValue('displayMode', value),
  getProperty: getValue,
  setProperty: (name, value) => setValue(name, value),
  openBy,
  close,
  setColorPickerSelectedColor: (color) => {
    if (palette.value)
      palette.value.setColorPickerSelectedColor(color)
    else
      pendingPickerColor.value = color
    return api
  },
}
defineExpose(withUi5ControlBase(api, ui5ColorPalettePopoverMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <Teleport to="body">
    <div
      v-if="isOpen"
      :id="`${controlId}-colorPalettePopover`"
      ref="popover"
      class="sapMColorPaletteContainer"
      :class="isPhone ? 'sapMDialog sapMColorPalettePopoverPhone' : 'sapMPopover'"
      :style="popoverStyle"
      role="dialog"
      aria-modal="true"
      :aria-label="title"
      @keydown="onKeydown"
    >
      <div v-if="isPhone" class="sapMDialogTitleGroup">
        <h2 class="sapMDialogTitle">
          {{ title }}
        </h2>
      </div>
      <!-- PopoverRenderer: the palette sits in -popover-cont (sapMPopoverCont) > -popover-scroll inside sapMPopoverWrapper on desktop. -->
      <div v-if="!isPhone" class="sapMPopoverWrapper">
        <div :id="`${controlId}-popover-cont`" class="sapMPopoverCont">
          <div :id="`${controlId}-popover-scroll`" class="sapMPopoverScroll">
            <Ui5ColorPalette
              :id="`${controlId}-palette`"
              ref="palette"
              :colors="values.colors"
              :selected-color="values.selectedColor"
              :_is-in-popover="true"
              @color-select="onColorSelect"
              @live-change="emit('liveChange', $event)"
            />
          </div>
        </div>
      </div>
      <Ui5ColorPalette
        v-else
        :id="`${controlId}-palette`"
        ref="palette"
        :colors="values.colors"
        :selected-color="values.selectedColor"
        :_is-in-popover="true"
        @color-select="onColorSelect"
        @live-change="emit('liveChange', $event)"
      />
      <div v-if="isPhone" class="sapMDialogFooter">
        <button type="button" class="sapMBtn sapMBtnTransparent" @click="close">
          {{ cancelText }}
        </button>
      </div>
    </div>
  </Teleport>
</template>
