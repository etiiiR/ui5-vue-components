<script setup lang="ts">
import type { Ui5ColorPickerChangeEvent, Ui5ColorPickerProps, Ui5ColorPickerPublicApi } from './ui5ColorPicker'
import { computed, nextTick, onBeforeUnmount, onMounted, onUpdated, reactive, ref, useId, watch } from 'vue'
import { announce } from './internal/invisibleMessage'
import Ui5Button from './Ui5Button.vue'
import { Ui5ColorModel, ui5ColorPickerAlphaSliderBackground } from './ui5ColorPicker'
import { getUi5ColorPickerMessage } from './ui5ColorPickerMessages'
import { isUi5PhoneDevice } from './ui5Device'
import Ui5InputBase from './Ui5InputBase.vue'
import Ui5RadioButtonGroup from './Ui5RadioButtonGroup.vue'
import Ui5Slider from './Ui5Slider.vue'

/**
 * sap.ui.unified.ColorPicker (SAPUI5 1.153): a color box, hue and alpha sliders, the old / new color, the hex field and the
 * RGB and HSV (or HSL) input fields with the toggle button. The colorString accepts hex, CSS names, rgb(a), hsv and, in
 * HSL mode, hsl(a); change events carry r, g, b, h, s, v, l, hex and alpha.
 * Layouts like ColorPickerRenderer: Default (toggle button between RGB and HSV/HSL fields), Large (all fields, the RGB / HSL
 * output RadioButtonGroup enabling one field set) and Simplified (box, hue slider, swatches and hex). On a phone the sliders
 * and swatches move into `.sapUiCPPhoneContent` and the toggle cycles Hex → HSL → RGB fields; at high zoom (viewport width
 * <= 320px, _isHighZoom) the effective layout is Simplified with the hex field next to the swatches (`.sapUiCPHexRow`).
 * The color box takes pointer input only (sap.ui.unified._ColorPickerBox has no keyboard handling in 1.153).
 */
const props = withDefaults(defineProps<Ui5ColorPickerProps>(), { id: undefined, colorString: null, mode: 'HSV', displayMode: 'Default' })
const emit = defineEmits<{ 'change': [event: Ui5ColorPickerChangeEvent], 'liveChange': [event: Ui5ColorPickerChangeEvent], 'update:colorString': [value: string] }>()
const generatedId = useId()
const controlId = computed(() => props.id || `ui5-color-picker-${generatedId}`)
const root = ref<HTMLElement | null>(null)
const box = ref<HTMLElement | null>(null)

const model = new Ui5ColorModel(props.mode)
// The reactive mirror of the color object and the field texts.
const view = reactive({ r: 255, g: 255, b: 255, h: 0, s: 0, l: 100, v: 100, a: 1, hex: 'ffffff', old: '#ffffff', oldA: 1, formatHSL: false })
const hexError = ref(false)
const rgbVisible = ref(true)
/** Device.system.phone: the phone layout and the Hex → HSL → RGB field cycle (sVisibleFiled). */
const phone = typeof navigator !== 'undefined' && isUi5PhoneDevice(navigator.userAgent, navigator.platform, navigator.maxTouchPoints > 0)
const phoneNextFields = ref<'Hex' | 'HSL' | 'RGB'>('HSL')
const hexVisible = ref(phone)
const hideHex = ref(false)
/** _isHighZoom: a viewport of 320px or less (200% zoom) renders the Simplified layout. */
function viewportWidth() {
  return typeof window === 'undefined' ? 1024 : (window.visualViewport?.width || window.innerWidth)
}
const highZoom = ref(viewportWidth() <= 320)
function onZoomChange() {
  highZoom.value = viewportWidth() <= 320
}
onMounted(() => {
  window.addEventListener('resize', onZoomChange)
  window.visualViewport?.addEventListener('resize', onZoomChange)
})
onBeforeUnmount(() => {
  window.removeEventListener('resize', onZoomChange)
  window.visualViewport?.removeEventListener('resize', onZoomChange)
})
const effectiveDisplayMode = computed(() => (highZoom.value ? 'Simplified' : props.displayMode))
const phoneLayout = computed(() => phone && !highZoom.value)
// ColorPicker toggle button: announce the mode that becomes visible with its current field values (_getColorFieldsAnnouncementText).
function colorModeAnnouncement(mode: 'RGB' | 'HSL' | 'HSV' | 'Hex') {
  const m = getUi5ColorPickerMessage
  const percent = m('COLORPICKER_PERCENTAGE')
  if (mode === 'Hex')
    return m('COLORPICKER_COLOR_MODE_CHANGED', [mode, ''])
  const values = mode === 'RGB'
    ? `${m('COLORPICKER_RED')} ${view.r}, ${m('COLORPICKER_GREEN')} ${view.g}, ${m('COLORPICKER_BLUE')} ${view.b}, ${m('COLORPICKER_ALPHA')} ${view.a}`
    : mode === 'HSL'
      ? `${m('COLORPICKER_HUE')} ${view.h}, ${m('COLORPICKER_SAT')} ${view.s} ${percent}, ${m('COLORPICKER_LIGHTNESS')} ${view.l} ${percent}, ${m('COLORPICKER_ALPHA')} ${view.a}`
      : `${m('COLORPICKER_HUE')} ${view.h}, ${m('COLORPICKER_SAT')} ${view.s} ${percent}, ${m('COLORPICKER_VALUE')} ${view.v}, ${m('COLORPICKER_ALPHA')} ${view.a}`
  return m('COLORPICKER_COLOR_MODE_CHANGED', [mode, values])
}
/** _toggleFields: desktop toggles the RGB / HSV(HSL) fields; a phone cycles Hex → HSL → RGB → Hex. */
function toggleColorMode() {
  const nextMode = phone ? phoneNextFields.value : rgbVisible.value ? (props.mode === 'HSL' ? 'HSL' : 'HSV') : 'RGB'
  const text = colorModeAnnouncement(nextMode)
  if (!phone) {
    rgbVisible.value = !rgbVisible.value
  }
  else if (phoneNextFields.value === 'HSL') {
    hexVisible.value = false
    rgbVisible.value = false
    hideHex.value = true
    phoneNextFields.value = 'RGB'
  }
  else if (phoneNextFields.value === 'RGB') {
    hexVisible.value = false
    hideHex.value = true
    rgbVisible.value = true
    phoneNextFields.value = 'Hex'
  }
  else {
    hexVisible.value = true
    hideHex.value = false
    phoneNextFields.value = 'HSL'
  }
  announce(text)
}
/** Large: the output RadioButtonGroup (RGB / HSL) sets formatHSL and enables only that field set (_toggleInputsEnabled). */
function onOutputFormatSelect(index: number) {
  model.color.formatHSL = index === 1
  sync()
  fire(true, true)
}
const rgbInputsEnabled = computed(() => effectiveDisplayMode.value !== 'Large' || !view.formatHSL)
const hslvInputsEnabled = computed(() => effectiveDisplayMode.value !== 'Large' || view.formatHSL)
const outputButtons = computed(() => [
  { class: 'sapUiCPRB', tooltip: getUi5ColorPickerMessage('COLORPICKER_SELECT_RGB_TOOLTIP') },
  { class: 'sapUiCPRB', tooltip: getUi5ColorPickerMessage('COLORPICKER_SELECT_HSL_TOOLTIP') },
])

function sync() {
  const c = model.color
  Object.assign(view, { r: c.r, g: c.g, b: c.b, h: c.h, s: c.s, l: c.l, v: c.v, a: c.a, hex: c.hex.slice(1), old: c.old, oldA: c.oldA, formatHSL: !!c.formatHSL })
}
function apply(colorString: string | null | undefined) {
  model.mode = props.mode
  if (colorString)
    model.parse(colorString)
  sync()
}
apply(props.colorString)
watch(() => props.colorString, (value) => {
  if (value && value !== model.cssString())
    apply(value)
})
watch(() => props.mode, (mode) => {
  model.mode = mode
  apply(props.colorString ?? model.cssString())
})

function fire(change: boolean, live: boolean) {
  const parameters = model.eventParameters()
  emit('update:colorString', parameters.colorString)
  if (live)
    emit('liveChange', parameters)
  if (change)
    emit('change', parameters)
}
const hslMode = computed(() => props.mode === 'HSL')

function setRgb(channel: 'r' | 'g' | 'b', value: string) {
  const next = { r: view.r, g: view.g, b: view.b, [channel]: Math.min(255, Math.max(0, Number.parseInt(value) || 0)) }
  model.processRgb(next.r, next.g, next.b)
  sync()
  fire(true, true)
}
function setHsx(channel: 'h' | 's' | 'x', value: string) {
  const limits = { h: 360, s: 100, x: 100 }
  const number = Math.min(limits[channel], Math.max(0, Number.parseInt(value) || 0))
  const c = model.color
  const next = { h: c.h, s: c.s, x: hslMode.value ? c.l : c.v, [channel]: number }
  model.processHsx(next.h, next.s, next.x)
  sync()
  fire(true, true)
}
function setHue(hue: number) {
  const c = model.color
  model.processHsx(hue, c.s, hslMode.value ? c.l : c.v)
  sync()
  fire(false, true)
}
function setAlpha(alpha: number) {
  model.setAlpha(alpha)
  sync()
  fire(false, true)
}
function setAlphaText(value: string) {
  model.setAlpha(Number.parseFloat(value))
  sync()
  fire(true, true)
}
function setHex(text: string) {
  let hex = text.trim().toLowerCase().replace(/^#/, '')
  let alpha = 1
  if (/^[\da-f]{8}$/.test(hex)) {
    alpha = Number((Number.parseInt(hex.slice(6, 8), 16) / 255).toFixed(2))
    hex = hex.slice(0, 6)
  }
  if (!/^(?:[\da-f]{3}|[\da-f]{6})$/.test(hex)) {
    hexError.value = true
    return
  }
  hexError.value = false
  if (hex.length === 3)
    hex = [...hex].map(ch => ch + ch).join('')
  model.processHex(hex)
  model.color.a = alpha
  model.color.formatHSL = false
  sync()
  fire(true, true)
}

// The color box (_ColorPickerBox#calculateValuesFromEvent): a square of the box width; x is the value (HSV) or the
// lightness (HSL), y the inverse saturation; RTL mirrors x.
function pointerAt(event: PointerEvent, live: boolean) {
  const el = box.value
  if (!el)
    return
  const rect = el.getBoundingClientRect()
  const size = rect.width
  const rtl = document.documentElement.dir === 'rtl'
  const x = Math.min(1, Math.max(0, (rtl ? rect.right - event.clientX : event.clientX - rect.left) / size))
  const y = Math.min(1, Math.max(0, (event.clientY - rect.top) / size))
  const c = model.color
  model.processHsx(c.h, Math.round((1 - y) * 100), Math.round(x * 100))
  sync()
  fire(!live, true)
}
function onBoxDown(event: PointerEvent) {
  box.value?.setPointerCapture?.(event.pointerId)
  pointerAt(event, true)
}
function onBoxMove(event: PointerEvent) {
  if (box.value?.hasPointerCapture?.(event.pointerId))
    pointerAt(event, true)
}
function onBoxUp(event: PointerEvent) {
  if (box.value?.hasPointerCapture?.(event.pointerId)) {
    box.value.releasePointerCapture(event.pointerId)
    fire(true, false)
  }
}

/** _updateCursorPosition: left = value (lightness) and top = 1 - saturation of the box size, minus half the cursor and 1px. */
const boxSize = ref(0)
const cursorSize = ref(0)
let boxObserver: ResizeObserver | undefined
function measureBox() {
  boxSize.value = box.value?.offsetWidth ?? 0
  cursorSize.value = box.value?.querySelector<HTMLElement>('.sapUiColorPicker-ColorPickerCircle')?.offsetWidth ?? 0
}
onMounted(() => {
  measureBox()
  if (typeof ResizeObserver !== 'undefined' && box.value) {
    boxObserver = new ResizeObserver(measureBox)
    boxObserver.observe(box.value)
  }
})
onBeforeUnmount(() => boxObserver?.disconnect())
const cursorStyle = computed(() => {
  const value = hslMode.value ? view.l : view.v
  const rtl = typeof document !== 'undefined' && document.documentElement.dir === 'rtl'
  if (!boxSize.value)
    return { left: `${rtl ? 100 - value : value}%`, top: `${100 - view.s}%` }
  let x = Math.round(value * boxSize.value / 100)
  if (rtl)
    x = boxSize.value - x
  const y = Math.round((1 - view.s / 100) * boxSize.value)
  return { left: `${Math.round(Math.max(x, 0) - cursorSize.value / 2 - 1)}px`, top: `${Math.round(Math.max(y, 0) - cursorSize.value / 2 - 1)}px` }
})
const boxStyle = computed(() => ({ 'background-color': `hsl(${view.h}, 100%, 50%)` }))
const newColor = computed(() => `rgba(${view.r}, ${view.g}, ${view.b}, ${view.a})`)
const oldColor = computed(() => {
  const hex = view.old.replace('#', '')
  const [r, g, b] = [0, 2, 4].map(i => Number.parseInt(hex.slice(i, i + 2), 16))
  return `rgba(${r}, ${g}, ${b}, ${view.oldA})`
})
function updateAlphaBackground() {
  const inner = root.value?.querySelector<HTMLElement>('.sapUiColorPicker-ColorPickerAlphaSlider .sapMSliderInner')
  if (inner)
    inner.style.setProperty('background-image', `linear-gradient(to right, rgba(${view.r}, ${view.g}, ${view.b}, 0), rgb(${view.r}, ${view.g}, ${view.b})), url("${ui5ColorPickerAlphaSliderBackground}")`)
}
onMounted(() => nextTick(updateAlphaBackground))
onUpdated(updateAlphaBackground)

const rows = computed(() => ({
  rgb: [
    { key: 'r' as const, label: 'R', title: getUi5ColorPickerMessage('COLORPICKER_RED'), value: view.r },
    { key: 'g' as const, label: 'G', title: getUi5ColorPickerMessage('COLORPICKER_GREEN'), value: view.g },
    { key: 'b' as const, label: 'B', title: getUi5ColorPickerMessage('COLORPICKER_BLUE'), value: view.b },
  ],
}))

/** The shared bindings of the hue / alpha sliders, the hex field and the RGB, HSV/HSL and alpha fields. */
const hueSlider = computed(() => ({ 'id': `${controlId.value}-hSLD`, 'class': 'sapUiColorPicker-ColorPickerSlider', 'min': 0, 'max': 360, 'step': 1, 'value': view.h, 'aria-label': getUi5ColorPickerMessage('COLORPICKER_HUE_SLIDER') }))
const alphaSlider = computed(() => ({ 'id': `${controlId.value}-aSLD`, 'class': 'sapUiColorPicker-ColorPickerAlphaSlider', 'min': 0, 'max': 1, 'step': 0.01, 'value': view.a, 'aria-label': getUi5ColorPickerMessage('COLORPICKER_ALPHA_SLIDER') }))
const hexField = computed(() => ({ 'id': `${controlId.value}-hxF`, 'class': 'sapUiColorPicker-ColorPickerHexField', 'modelValue': view.hex, 'valueState': hexError.value ? 'Error' as const : 'None' as const, 'aria-label': getUi5ColorPickerMessage('COLORPICKER_HEX') }))
function rgbField(row: { key: 'r' | 'g' | 'b', title: string, value: number }) {
  return { 'id': `${controlId.value}-${row.key}F`, 'class': 'sapUiColorPicker-ColorPickerInputFieldsLeft', 'modelValue': String(row.value), 'aria-label': row.title, 'enabled': rgbInputsEnabled.value }
}
function alphaField(suffix: 'aF' | 'aF2') {
  return { 'id': `${controlId.value}-${suffix}`, 'class': 'sapUiColorPicker-ColorPickerInputFieldsRight hideForHSV sapUnifiedA', 'modelValue': String(view.a), 'aria-label': getUi5ColorPickerMessage('COLORPICKER_ALPHA') }
}
function hsxField(key: 'h' | 's' | 'l' | 'v') {
  const labels = { h: 'COLORPICKER_HUE', s: 'COLORPICKER_SAT', l: 'COLORPICKER_LIGHTNESS', v: 'COLORPICKER_VALUE' } as const
  const extra = key === 'l' ? ' hideForHSV' : key === 'v' ? ' hideForHSL' : ''
  return { 'id': `${controlId.value}-${key}F`, 'class': `sapUiColorPicker-ColorPickerInputFieldsRight${extra}`, 'modelValue': String(view[key]), 'aria-label': getUi5ColorPickerMessage(labels[key]), 'enabled': hslvInputsEnabled.value }
}

defineExpose<Ui5ColorPickerPublicApi>({
  getId: () => controlId.value,
  getDomRef: () => root.value,
  getRGB: () => ({ r: view.r, g: view.g, b: view.b }),
  isColor: colorString => new Ui5ColorModel(props.mode).parse(colorString, true),
})
</script>

<template>
  <div
    :id="controlId" ref="root" role="group" :aria-label="getUi5ColorPickerMessage('COLOR_PICKER_TITLE')"
    class="sapUiColorPicker-ColorPickerMatrix sapUnifiedColorPicker"
    :class="[`sapUiColorPicker-${effectiveDisplayMode}`, { sapUiColorPickerHSL: hslMode, sapUiCPPhone: phone, sapUiCPHighZoom: highZoom, sapUiCPDisplayRGB: rgbVisible, sapUiCPHexVisible: hexVisible, sapUiCPHideHex: hideHex }]"
  >
    <div
      :id="`${controlId}-cpBox`" ref="box" role="presentation" class="sapUiColorPicker-ColorPickerBox" :style="boxStyle"
      @pointerdown="onBoxDown" @pointermove="onBoxMove" @pointerup="onBoxUp"
    >
      <div :id="`${controlId}-cpBox-cpCur`" class="sapUiColorPicker-ColorPickerCircle" :style="cursorStyle" />
    </div>
    <!-- Phone (not zoomed): sliders and swatches in .sapUiCPPhoneContent -->
    <div v-if="phoneLayout && effectiveDisplayMode !== 'Large'" class="sapUiCPPhoneContent">
      <div class="sapUiCPSlidersPhone">
        <div v-if="effectiveDisplayMode === 'Default'" class="sapUiCPSlidersWrapper">
          <Ui5Slider v-bind="hueSlider" @live-change="setHue($event.parameters.value)" @change="setHue($event.parameters.value)" />
          <Ui5Slider v-bind="alphaSlider" @live-change="setAlpha($event.parameters.value)" @change="setAlpha($event.parameters.value)" />
        </div>
        <Ui5Slider v-else v-bind="hueSlider" @live-change="setHue($event.parameters.value)" @change="setHue($event.parameters.value)" />
      </div>
      <Ui5InputBase v-if="effectiveDisplayMode === 'Simplified'" v-bind="hexField" @change="setHex($event)" />
      <div class="sapUiCPComparisonWrapper sapUiCPComparisonWrapperPhone">
        <div :id="`${controlId}-ocBox`" class="sapUiColorPicker-ColorPickerOldColor" :style="{ 'background-color': oldColor }" />
        <div :id="`${controlId}-ncBox`" class="sapUiColorPicker-ColorPickerNewColor" :style="{ 'background-color': newColor }" />
      </div>
      <div v-if="effectiveDisplayMode === 'Simplified'" class="sapUiCPHexWrapper">
        <div class="sapUiCPHexText">
          Hex
        </div>
      </div>
    </div>
    <template v-else>
      <div v-if="effectiveDisplayMode !== 'Simplified'" class="sapUiCPSlidersWrapper">
        <Ui5Slider v-bind="hueSlider" @live-change="setHue($event.parameters.value)" @change="setHue($event.parameters.value)" />
        <Ui5Slider v-bind="alphaSlider" @live-change="setAlpha($event.parameters.value)" @change="setAlpha($event.parameters.value)" />
      </div>
      <Ui5Slider v-else v-bind="hueSlider" @live-change="setHue($event.parameters.value)" @change="setHue($event.parameters.value)" />
      <!-- renderDesktopSwatchesAndHexFields -->
      <div v-if="highZoom" class="sapUiCPHexRow">
        <div class="sapUiCPComparisonWrapper">
          <div :id="`${controlId}-ocBox`" class="sapUiColorPicker-ColorPickerOldColor" :title="getUi5ColorPickerMessage('COLOR_PICKER_CURRENT_COLOR_TOOLTIP')" :style="{ 'background-color': oldColor }" />
          <div :id="`${controlId}-ncBox`" class="sapUiColorPicker-ColorPickerNewColor" :title="getUi5ColorPickerMessage('COLOR_PICKER_NEW_COLOR_TOOLTIP')" :style="{ 'background-color': newColor }" />
        </div>
        <div class="sapUiCPHexWrapper">
          <Ui5InputBase v-bind="hexField" @change="setHex($event)" />
          <span class="sapUiCPHexText">Hex</span>
        </div>
      </div>
      <template v-else>
        <div class="sapUiCPComparisonWrapper">
          <div :id="`${controlId}-ocBox`" class="sapUiColorPicker-ColorPickerOldColor" :title="getUi5ColorPickerMessage('COLOR_PICKER_CURRENT_COLOR_TOOLTIP')" :style="{ 'background-color': oldColor }" />
          <div :id="`${controlId}-ncBox`" class="sapUiColorPicker-ColorPickerNewColor" :title="getUi5ColorPickerMessage('COLOR_PICKER_NEW_COLOR_TOOLTIP')" :style="{ 'background-color': newColor }" />
        </div>
        <div class="sapUiCPHexWrapper">
          <span class="sapUiCPHexText">Hex</span>
        </div>
        <Ui5InputBase v-bind="hexField" @change="setHex($event)" />
      </template>
    </template>
    <!-- renderLargeColorPicker: the output format radio buttons and all fields -->
    <template v-if="effectiveDisplayMode === 'Large'">
      <Ui5RadioButtonGroup :buttons="outputButtons" :selected-index="view.formatHSL ? 1 : 0" @select="onOutputFormatSelect($event.parameters.selectedIndex)" />
      <div class="sapUiCPRGBA">
        <template v-for="row in rows.rgb" :key="row.key">
          <Ui5InputBase v-bind="rgbField(row)" @change="setRgb(row.key, $event)" />
          <div class="sapUiCPEmptyDiv" />
        </template>
        <Ui5InputBase v-bind="alphaField('aF')" @change="setAlphaText($event)" />
      </div>
      <div class="sapUiCPRGBText">
        <span class="sapUiCPText">R</span><div class="sapUiCPEmptyDiv" /><span class="sapUiCPText">G</span><div class="sapUiCPEmptyDiv" /><span class="sapUiCPText">B</span><div class="sapUiCPEmptyDiv" /><span class="sapUiCPText" />
      </div>
      <div class="sapUiCPHSLV">
        <Ui5InputBase v-bind="hsxField('h')" @change="setHsx('h', $event)" />
        <div class="sapUiCPEmptyDiv" />
        <Ui5InputBase v-bind="hsxField('s')" @change="setHsx('s', $event)" />
        <div class="sapUiCPPercentSymbol">
          %
        </div>
        <Ui5InputBase v-if="hslMode" v-bind="hsxField('l')" @change="setHsx('x', $event)" />
        <Ui5InputBase v-else v-bind="hsxField('v')" @change="setHsx('x', $event)" />
        <div class="sapUiCPPercentSymbol" :style="hslMode ? undefined : { visibility: 'hidden' }">
          %
        </div>
        <Ui5InputBase v-bind="alphaField('aF2')" @change="setAlphaText($event)" />
      </div>
      <div class="sapUiCPHSLVText">
        <span class="sapUiCPText">H</span><div class="sapUiCPEmptyDiv" /><span class="sapUiCPText">S</span><div class="sapUiCPEmptyDiv" /><span class="sapUiCPText">{{ hslMode ? 'L' : 'V' }}</span><div class="sapUiCPEmptyDiv" /><span class="sapUiCPText">A</span>
      </div>
    </template>
    <!-- renderDefaultColorPicker: the RGB and HSV/HSL field rows behind the toggle button -->
    <div v-else-if="effectiveDisplayMode === 'Default'" class="sapUiCPDefaultWrapper">
      <template v-if="phoneLayout">
        <Ui5InputBase v-bind="hexField" @change="setHex($event)" />
        <div class="sapUiCPHexText">
          Hex
        </div>
      </template>
      <div class="sapUiCPDefaultRGB">
        <template v-for="row in rows.rgb" :key="row.key">
          <Ui5InputBase v-bind="rgbField(row)" @change="setRgb(row.key, $event)" />
          <div class="sapUiCPEmptyDiv" />
        </template>
        <Ui5InputBase v-bind="alphaField('aF')" @change="setAlphaText($event)" />
      </div>
      <div class="sapUiCPDefaultHSLV">
        <Ui5InputBase v-bind="hsxField('h')" @change="setHsx('h', $event)" />
        <div class="sapUiCPEmptyDiv" />
        <Ui5InputBase v-bind="hsxField('s')" @change="setHsx('s', $event)" />
        <div class="sapUiCPPercentSymbol">
          %
        </div>
        <Ui5InputBase v-bind="hsxField('l')" @change="setHsx('x', $event)" />
        <Ui5InputBase v-bind="hsxField('v')" @change="setHsx('x', $event)" />
        <div v-if="hslMode" class="sapUiCPPercentSymbol">
          %
        </div>
        <div v-else class="sapUiCPEmptyDiv" />
        <Ui5InputBase v-bind="alphaField('aF2')" @change="setAlphaText($event)" />
      </div>
      <Ui5Button
        :id="`${controlId}-toggleMode`" icon="sap-icon://source-code" :type="phone ? 'Default' : 'Transparent'" :tooltip="getUi5ColorPickerMessage('COLORPICKER_TOGGLE_BTN_TOOLTIP')"
        @press="toggleColorMode"
      />
      <div class="sapUiCPRGBText">
        <span class="sapUiCPText">R</span><div class="sapUiCPEmptyDiv" /><span class="sapUiCPText">G</span><div class="sapUiCPEmptyDiv" /><span class="sapUiCPText">B</span><div class="sapUiCPEmptyDiv" /><span class="sapUiCPText">{{ displayMode === 'Default' ? 'A' : '' }}</span>
      </div>
      <div class="sapUiCPHSLVText">
        <span class="sapUiCPText">H</span><div class="sapUiCPEmptyDiv" /><span class="sapUiCPText">S</span><div class="sapUiCPEmptyDiv" /><span class="sapUiCPText">{{ hslMode ? 'L' : 'V' }}</span><div class="sapUiCPEmptyDiv" /><span class="sapUiCPText">A</span>
      </div>
    </div>
  </div>
</template>
