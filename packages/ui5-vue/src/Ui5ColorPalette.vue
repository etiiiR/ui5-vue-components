<script setup lang="ts">
import type { Ui5ColorPaletteColorSelectEvent, Ui5ColorPaletteProps, Ui5ColorPalettePublicApi } from './ui5ColorPalette'
import type { Ui5ColorPaletteMessageKey } from './ui5ColorPaletteMessages'
import { formatUi5Message, useUi5Messages } from '@ui5-vue/core/ui5Messages'
import { computed, getCurrentInstance, nextTick, ref, useId, watch } from 'vue'
import { ui5ColorPaletteDefaultColors } from './ui5ColorPalette'
import { ui5ColorPaletteMessages } from './ui5ColorPaletteMessages'
import { ui5ColorPaletteMetadata } from './ui5ColorPaletteMetadata'
import { withUi5ControlBase } from './ui5ControlBase'

defineOptions({ inheritAttrs: false })

const props = withDefaults(defineProps<Ui5ColorPaletteProps>(), {
  id: undefined,
  visible: true,
  colors: () => [...ui5ColorPaletteDefaultColors],
  selectedColor: null,
  _isInPopover: false,
})

const emit = defineEmits<{
  'colorSelect': [event: Ui5ColorPaletteColorSelectEvent]
  'liveChange': [event: Record<string, unknown>]
  'update:colors': [value: string[]]
  'update:selectedColor': [value: string | null]
  'update:visible': [value: boolean]
}>()

const generatedId = useId()
const messages = useUi5Messages(ui5ColorPaletteMessages)
const root = ref<HTMLElement | null>(null)
let publicApi: Ui5ColorPalettePublicApi
const controlId = computed(() => props.id || `ui5-color-palette-${generatedId}`)
const values = ref({
  visible: props.visible,
  colors: [...props.colors],
  selectedColor: props.selectedColor,
  isInPopover: props._isInPopover,
})
const defaultColor = ref<string | null>(null)
const showDefaultColorButton = ref(false)
const showMoreColorsButton = ref(false)
const showRecentColorsSection = ref(false)
const recentColors = ref<string[]>([])
const displayMode = ref('Default')
const isMainRegionSelection = ref(true)
const defaultColorSelected = ref(false)
const colorPickerValue = ref('#ffffff')
const colorPickerOpen = ref(false)
const swatches = ref<HTMLElement[]>([])

watch(() => props.visible, value => values.value.visible = value)
watch(() => props.colors, value => values.value.colors = [...value])
watch(() => props.selectedColor, value => values.value.selectedColor = value)
watch(() => props._isInPopover, value => values.value.isInPopover = value)

const colorNames: Record<string, Ui5ColorPaletteMessageKey> = {
  gold: 'colorGold',
  darkorange: 'colorDarkorange',
  indianred: 'colorIndianred',
  darkmagenta: 'colorDarkmagenta',
  cornflowerblue: 'colorCornflowerblue',
  deepskyblue: 'colorDeepskyblue',
  darkcyan: 'colorDarkcyan',
  olivedrab: 'colorOlivedrab',
  darkslategray: 'colorDarkslategray',
  azure: 'colorAzure',
  white: 'colorWhite',
  lightgray: 'colorLightgray',
  darkgray: 'colorDarkgray',
  dimgray: 'colorDimgray',
  black: 'colorBlack',
}
const defaultColorHex: Record<string, string> = {
  gold: '#FFB200',
  darkorange: '#FF8C00',
  indianred: '#CD5C5C',
  darkmagenta: '#8B008B',
  cornflowerblue: '#6495ED',
  deepskyblue: '#00BFFF',
  darkcyan: '#008B8B',
  olivedrab: '#6B8E23',
  darkslategray: '#2F4F4F',
  azure: '#F0FFFF',
  white: '#FFFFFF',
  lightgray: '#D3D3D3',
  darkgray: '#A9A9A9',
  dimgray: '#696969',
  black: '#000000',
}

function isValidColor(value: unknown): value is string {
  if (typeof value !== 'string' || !value.trim())
    return false
  const css = (root.value?.ownerDocument.defaultView ?? globalThis) as { CSS?: { supports?: (property: string, value: string) => boolean } }
  const supports = css.CSS?.supports
  return supports ? supports.call(css.CSS, 'color', value) : /^#[\da-f]{3,8}$/i.test(value) || /^[a-z]+$/i.test(value)
}

function getColorName(color: string) {
  const normalized = color.toLowerCase()
  const namedColor = colorNames[normalized]
    ? normalized
    : Object.keys(defaultColorHex).find(name => defaultColorHex[name].toLowerCase() === normalized)
  return messages.value[namedColor ? colorNames[namedColor] : 'custom']
}

function getSwatchLabel(color: string, index: number, recent = false) {
  return formatUi5Message(messages.value[recent ? 'recentColor' : 'predefinedColor'], index + 1, getColorName(color))
}

function makeEvent(value: string | null, defaultAction: boolean): Ui5ColorPaletteColorSelectEvent {
  const parameters = Object.freeze({ value, defaultAction })
  return { type: 'colorSelect', target: publicApi, parameters, getId: () => 'colorSelect', getSource: () => publicApi, getParameter: name => parameters[name], getParameters: () => parameters }
}

function pushToRecentColors(color: string) {
  if (!color)
    return publicApi
  const colors = recentColors.value.filter(candidate => candidate !== color)
  recentColors.value = [color, ...colors].slice(0, 5)
  return publicApi
}

function fireColorSelect(color: string | null, defaultAction = false) {
  emit('colorSelect', makeEvent(color, defaultAction))
  defaultColorSelected.value = defaultAction
  values.value.selectedColor = color
  emit('update:selectedColor', color)
  if (color)
    pushToRecentColors(color)
  return publicApi
}

function setColors(colors: string[]) {
  if (!Array.isArray(colors) || colors.length < 2 || colors.length > 15 || colors.some(color => !isValidColor(color)))
    throw new Error('Cannot set property \'colors\' - array must have minimum 2 and maximum 15 valid CSS colors')
  values.value.colors = [...colors]
  emit('update:colors', [...colors])
  return publicApi
}

function setSelectedColor(color: string | null) {
  if (color !== null && !isValidColor(color))
    throw new Error(`Cannot set property 'selectedColor' - invalid value: ${color}`)
  values.value.selectedColor = color
  emit('update:selectedColor', color)
  return publicApi
}

function setVisible(visible: boolean) {
  values.value.visible = Boolean(visible)
  emit('update:visible', values.value.visible)
  return publicApi
}

function setProperty(name: keyof Ui5ColorPaletteProps, value: unknown) {
  if (name === 'colors')
    return setColors(value as string[])
  if (name === 'selectedColor')
    return setSelectedColor(value as string | null)
  if (name === 'visible')
    return setVisible(Boolean(value))
  if (name === '_isInPopover')
    values.value.isInPopover = Boolean(value)
  return publicApi
}

function getProperty(name: keyof Ui5ColorPaletteProps) {
  if (name === 'id')
    return controlId.value
  if (name === '_isInPopover')
    return values.value.isInPopover
  return values.value[name]
}

function getDomRef() {
  return root.value
}

function setDefaultColor(color: string | null) {
  if (color !== null && !isValidColor(color))
    throw new Error(`Cannot set internal property '_defaultColor' - invalid value: ${color}`)
  defaultColor.value = color
  return publicApi
}

function setShowDefaultColorButton(value: boolean) {
  showDefaultColorButton.value = Boolean(value)
  return publicApi
}

function setShowMoreColorsButton(value: boolean) {
  showMoreColorsButton.value = Boolean(value)
  return publicApi
}

function setShowRecentColorsSection(value: boolean) {
  showRecentColorsSection.value = Boolean(value)
  return publicApi
}

function setColorPickerSelectedColor(color: string) {
  if (!isValidColor(color))
    throw new Error(`Cannot set the selected color - invalid value: ${color}`)
  colorPickerValue.value = color
  return publicApi
}

function setDisplayMode(mode: string) {
  displayMode.value = mode
  return publicApi
}

function focusSwatch(index: number) {
  const bounded = Math.max(0, Math.min(index, values.value.colors.length - 1))
  nextTick(() => swatches.value[bounded]?.focus())
}

function onSwatchKeydown(event: KeyboardEvent, index: number) {
  const columns = 5
  let next = index
  if (event.key === 'ArrowRight')
    next = index + 1
  else if (event.key === 'ArrowLeft')
    next = index - 1
  else if (event.key === 'ArrowDown')
    next = index + columns
  else if (event.key === 'ArrowUp')
    next = index - columns
  else if (event.key === 'Home' && values.value.isInPopover)
    next = 0
  else if (event.key === 'End' && values.value.isInPopover)
    next = values.value.colors.length - 1
  else return
  event.preventDefault()
  focusSwatch(next)
}

function openColorPicker() {
  colorPickerValue.value = values.value.selectedColor || '#ffffff'
  colorPickerOpen.value = true
}
function confirmColorPicker() {
  colorPickerOpen.value = false
  isMainRegionSelection.value = false
  fireColorSelect(colorPickerValue.value)
}

publicApi = {
  getId: () => controlId.value,
  getDomRef,
  getMetadata: () => ui5ColorPaletteMetadata,
  isA: name => ui5ColorPaletteMetadata.isA(name),
  toString: () => `Control sap.m.ColorPalette#${controlId.value}`,
  getVisible: () => values.value.visible,
  setVisible,
  getColors: () => [...values.value.colors],
  setColors,
  getSelectedColor: () => values.value.selectedColor,
  setSelectedColor,
  getProperty,
  setProperty,
  pushToRecentColors,
  setColorPickerSelectedColor,
  _setDefaultColor: setDefaultColor,
  _getDefaultColor: () => defaultColor.value,
  _setShowDefaultColorButton: setShowDefaultColorButton,
  _getShowDefaultColorButton: () => showDefaultColorButton.value,
  _setShowMoreColorsButton: setShowMoreColorsButton,
  _getShowMoreColorsButton: () => showMoreColorsButton.value,
  _setShowRecentColorsSection: setShowRecentColorsSection,
  _getShowRecentColorsSection: () => showRecentColorsSection.value,
  _getRecentColors: () => [...recentColors.value],
  _setDisplayMode: setDisplayMode,
  _getDisplayMode: () => displayMode.value,
}

defineExpose(withUi5ControlBase(publicApi, ui5ColorPaletteMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <div
    v-if="values.visible"
    :id="controlId"
    ref="root"
    class="sapMColorPalette"
    v-bind="$attrs"
  >
    <Ui5Button
      v-if="showDefaultColorButton"
      :id="`${controlId}-btnDefaultColor`"
      class="sapMColorPaletteDefaultColorBtn"
      :text="messages.defaultColor"
      type="Transparent"
      width="100%"
      @press="fireColorSelect(defaultColor, true)"
    />
    <div v-if="showDefaultColorButton" class="sapMColorPaletteSeparator">
      <hr>
    </div>

    <div :id="`${controlId}-swatchCont-paletteColor`" class="sapMColorPaletteContent" data-sap-ui-region="main-colors-palette" role="region" :aria-label="formatUi5Message(messages.predefinedColorsRegion, values.colors.length)">
      <div
        v-for="(color, index) in values.colors"
        :key="`${color}-${index}`"
        :ref="(element) => { if (element) swatches[index] = element as HTMLElement }"
        class="sapMColorPaletteSquare"
        :class="{ sapMColorPaletteSquareSelected: isMainRegionSelection && color === values.selectedColor }"
        :data-sap-ui-color="color"
        :tabindex="index === 0 || (isMainRegionSelection && color === values.selectedColor) ? 0 : -1"
        :title="getSwatchLabel(color, index)"
        role="button"
        :aria-label="getSwatchLabel(color, index)"
        :aria-pressed="isMainRegionSelection && color === values.selectedColor"
        @click="isMainRegionSelection = true; fireColorSelect(color)"
        @keydown="onSwatchKeydown($event, index)"
        @keydown.enter.prevent="fireColorSelect(color)"
        @keyup.space.prevent="fireColorSelect(color)"
      >
        <div :style="{ backgroundColor: color }" />
      </div>
    </div>

    <div v-if="showMoreColorsButton" class="sapMColorPaletteSeparator">
      <hr>
    </div>
    <Ui5Button
      v-if="showMoreColorsButton"
      :id="`${controlId}-btnMoreColors`"
      :text="messages.moreColors"
      type="Transparent"
      width="100%"
      aria-has-popup="dialog"
      @press="openColorPicker"
    />
    <div v-if="showRecentColorsSection" class="sapMColorPaletteSeparator">
      <hr>
    </div>
    <div v-if="showRecentColorsSection" :id="`${controlId}-swatchCont-recentColors`" class="sapMColorPaletteContent" data-sap-ui-region="recent-colors-palette" role="region" :aria-label="formatUi5Message(messages.recentColorsRegion, recentColors.length)">
      <div
        v-for="index in 5"
        :key="index"
        class="sapMColorPaletteSquare"
        :class="{ sapMColorPaletteSquareSelected: !isMainRegionSelection && index === 1 && values.selectedColor, sapMRecentColorSquareDisabled: !recentColors[index - 1] }"
        :data-sap-ui-color="recentColors[index - 1] || ''"
        tabindex="-1"
        :title="getSwatchLabel(recentColors[index - 1] || 'Custom', index - 1, true)"
        role="button"
        :aria-label="getSwatchLabel(recentColors[index - 1] || 'Custom', index - 1, true)"
        :aria-pressed="!isMainRegionSelection && index === 1 && recentColors[0] === values.selectedColor"
        @click="recentColors[index - 1] && (isMainRegionSelection = false, fireColorSelect(recentColors[index - 1]!))"
      >
        <div :style="{ backgroundColor: recentColors[index - 1] }" />
      </div>
    </div>

    <div v-if="colorPickerOpen" class="sapMDialog sapMColorPaletteColorDialog" role="dialog" aria-modal="true" :aria-labelledby="`${controlId}-picker-title`">
      <div class="sapMDialogTitleGroup">
        <h2 :id="`${controlId}-picker-title`">
          {{ messages.changeColor }}
        </h2>
      </div>
      <input v-model="colorPickerValue" type="color" :aria-label="messages.colorInput">
      <div class="sapMDialogFooter">
        <Ui5Button :text="messages.ok" type="Emphasized" @press="confirmColorPicker" />
        <Ui5Button :text="messages.cancel" @press="colorPickerOpen = false" />
      </div>
    </div>
  </div>
</template>
