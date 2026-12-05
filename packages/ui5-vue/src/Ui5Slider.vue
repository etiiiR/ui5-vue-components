<script setup lang="ts">
import type { Ui5SliderChangeEvent, Ui5SliderProperty, Ui5SliderProps, Ui5SliderPublicApi } from './ui5Slider'
import type { Ui5SliderTickmarkItem } from './ui5SliderShared'
import type { Ui5SliderTooltipLabelFormatter } from './ui5SliderTooltipBase'
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, provide, ref, shallowRef, useAttrs, useId, useSlots, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { getUi5SliderMessage } from './ui5SliderMessages'
import { ui5SliderMetadata } from './ui5SliderMetadata'
import { buildSliderTickmarkLayout, buildSliderTickmarks, containsNode, getDecimalPrecisionOfNumber, getMaxTooltipWidth, getSliderScrollableParent, horizontalPadding, isSliderScrolledIntoView, SLIDER_CONSTANTS, sliderPopupZIndex, sliderToFixed } from './ui5SliderShared'
import { ui5SliderTooltipParentKey } from './ui5SliderTooltipBase'
import { getUi5ValueStateMessage } from './ui5ValueStateMessages'

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5SliderProps>(), {
  width: '100%',
  enabled: true,
  name: '',
  min: 0,
  max: 100,
  step: 1,
  progress: true,
  value: 0,
  showHandleTooltip: true,
  showAdvancedTooltip: false,
  inputsAsTooltips: false,
  enableTickmarks: false,
  handlePressed: false,
  visible: true,
  tooltip: null,
  ariaLabelledBy: () => [],
  scale: null,
})
const emit = defineEmits<{
  'update:width': [value: string]
  'update:enabled': [value: boolean]
  'update:name': [value: string]
  'update:min': [value: number]
  'update:max': [value: number]
  'update:step': [value: number]
  'update:progress': [value: boolean]
  'update:value': [value: number]
  'update:showHandleTooltip': [value: boolean]
  'update:showAdvancedTooltip': [value: boolean]
  'update:inputsAsTooltips': [value: boolean]
  'update:enableTickmarks': [value: boolean]
  'update:handlePressed': [value: boolean]
  'update:visible': [value: boolean]
  'update:tooltip': [value: string | null]
  'change': [event: Ui5SliderChangeEvent]
  'liveChange': [event: Ui5SliderChangeEvent]
}>()

const { SLIDER_SIDE_PADDING, HANDLE_HALF_WIDTH, FOLLOW_OF_TOLERANCE } = SLIDER_CONSTANTS

const generatedId = useId()
const id = computed(() => props.id || `ui5-slider-${generatedId}`)
const root = ref<HTMLDivElement | null>(null)
const handle = ref<HTMLSpanElement | null>(null)
const tickmarksRef = ref<HTMLUListElement | null>(null)
const tooltipPopupRef = ref<HTMLDivElement | null>(null)
const tooltipRef = ref<HTMLDivElement | null>(null)
const tooltipContainerRef = ref<HTMLDivElement | null>(null)
const slots = useSlots()
const tooltipInputRef = ref<HTMLInputElement | null>(null)
const current = ref({
  width: props.width,
  enabled: props.enabled,
  name: props.name,
  min: props.min,
  max: props.max,
  step: validStep(props.step),
  progress: props.progress,
  value: props.value,
  showHandleTooltip: props.showHandleTooltip,
  showAdvancedTooltip: props.showAdvancedTooltip,
  inputsAsTooltips: props.inputsAsTooltips,
  enableTickmarks: props.enableTickmarks,
  handlePressed: props.handlePressed,
  visible: props.visible,
  tooltip: props.tooltip,
})
let api!: Ui5SliderPublicApi
const isRtl = ref(false)
const handleSide = computed(() => isRtl.value ? 'right' : 'left')
const handleLabelId = computed(() => `${id.value}-handle-label`)
const inputTooltipTextId = computed(() => `${id.value}-input-tooltip`)
const tooltipId = computed(() => `${id.value}-leftTooltip`)
const tooltipPopupId = computed(() => `${id.value}-tooltipContainer`)

function validStep(step: number) {
  return step > 0 ? step : 1
}
const toFixed = sliderToFixed
function percentOfValue(value: number) {
  return ((value - current.value.min) / (current.value.max - current.value.min)) * 100
}
// Slider#_formatValueByCustomElement: only a scale's getLabel can reformat the value here.
function formatValue(value: number | string, priority?: 'scale') {
  const label = current.value.enableTickmarks ? props.scale?.getLabel : undefined
  let formatted = label ? `${label(value, api)}` : `${value}`
  const tooltipLabel = priority ? undefined : customTooltips.value[0]?.getLabel()
  if (current.value.showAdvancedTooltip && tooltipLabel)
    formatted = `${tooltipLabel(value, api)}`
  return formatted
}
const propertiesInvalid = computed(() => {
  const { min, max, step } = current.value
  return min >= max || step > (max - min)
})

// Slider#setValue snapping, clamping and fixed-point rounding.
function normalizeValue(value: number, snap = true) {
  const { min, max, step } = current.value
  let next = value
  const modulo = Math.abs((next - min) % step)
  if (snap && modulo !== 0)
    next = modulo * 2 >= step ? next + step - modulo : next - modulo
  next = Math.max(min, Math.min(max, next))
  return Number(toFixed(next, getDecimalPrecisionOfNumber(step)))
}
function applyValue(value: number, snap = true) {
  if (typeof value !== 'number' || !Number.isFinite(value))
    return false
  const next = normalizeValue(value, snap)
  if (next === current.value.value)
    return false
  current.value.value = next
  emit('update:value', next)
  return true
}
if (!propertiesInvalid.value && Number.isFinite(current.value.value))
  current.value.value = normalizeValue(current.value.value)

const progressValue = computed(() => propertiesInvalid.value ? undefined : `${Math.max(percentOfValue(current.value.value), 0)}%`)
const formattedValue = computed(() => formatValue(toFixed(current.value.value, getDecimalPrecisionOfNumber(current.value.step))))
const valueTextNotNumerical = computed(() => Number.isNaN(Number(formatValue(current.value.value))))
const ariaValueNow = computed(() => {
  if (current.value.enableTickmarks && props.scale?.getLabel && !valueTextNotNumerical.value)
    return formatValue(current.value.value)
  return toFixed(current.value.value)
})
const ariaLabelledBy = computed(() => `${props.ariaLabelledBy.filter(Boolean).join(' ')} ${handleLabelId.value}`.trim())

// Extra classes of the parent (the Slider's addStyleClass), e.g. the ColorPicker slider classes.
const attrs = useAttrs()
const rootClasses = computed(() => ['sapMSlider', !current.value.enabled && 'sapMSliderDisabled', attrs.class])
const innerClasses = computed(() => ['sapMSliderInner', current.value.handlePressed && 'sapMSliderPressed', !current.value.enabled && 'sapMSliderInnerDisabled'])
const progressClasses = computed(() => ['sapMSliderProgress', current.value.enableTickmarks && 'sapMSliderProgressWithTickmarks'])
const rootTitle = computed(() => current.value.tooltip && current.value.showHandleTooltip ? formatValue(current.value.tooltip) : undefined)
const handleTitle = computed(() => current.value.showHandleTooltip && !current.value.showAdvancedTooltip ? formattedValue.value : undefined)

// SliderRenderer#renderTickmarks with sap.m.ResponsiveScale.
const tickmarks = computed<Ui5SliderTickmarkItem[]>(() => {
  if (!current.value.enableTickmarks)
    return []
  const progress = Number.parseInt(progressValue.value ?? '', 10) / 100
  return buildSliderTickmarks({
    min: current.value.min,
    max: current.value.max,
    step: current.value.step,
    tickmarksBetweenLabels: props.scale?.tickmarksBetweenLabels ?? 0,
    formatLabel: value => formatValue(value, 'scale'),
    isActive: (index, count) => index <= progress * count,
    firstActive: true,
    lastActive: current.value.value === current.value.max,
  })
})

// ResponsiveScale#handleResize: hide dense tickmarks and overlapping labels.
const scaleWidth = ref(0)
const tickmarkLayout = computed(() => buildSliderTickmarkLayout(tickmarks.value, scaleWidth.value))

// Advanced tooltip (SliderTooltipContainer + SliderTooltip).
const tooltipOpen = ref(false)
const tooltipValue = ref(0)
const tooltipLastValidValue = ref(0)
const tooltipErrorState = ref(false)
const tooltipPopupStyle = ref<Record<string, string>>({})
const tooltipContainerLeft = ref('0%')
const tooltipMessageStyle = ref<Record<string, string>>({})
const tooltipWidth = computed(() => getMaxTooltipWidth(current.value.min, current.value.max, current.value.step))
// customTooltips aggregation: tooltips from the customTooltips slot register here; only the first is used.
const customTooltips = shallowRef<{ getLabel: () => Ui5SliderTooltipLabelFormatter | null | undefined }[]>([])
const hasCustomTooltips = computed(() => Boolean(slots.customTooltips))
provide(ui5SliderTooltipParentKey, {
  register: (tooltip) => {
    customTooltips.value = [...customTooltips.value, tooltip]
    return {
      value: tooltipValue,
      unregister: () => {
        customTooltips.value = customTooltips.value.filter(item => item !== tooltip)
      },
    }
  },
})
const tooltipEditable = computed(() => current.value.inputsAsTooltips)
const tooltipErrorMessage = computed(() => getUi5ValueStateMessage('Error'))
let valueBeforeFocus = 0
let scrollDebounce: ReturnType<typeof setTimeout> | undefined
let closedFromOverflow = false

function showTooltip() {
  if (!root.value)
    return
  if (!tooltipOpen.value) {
    const bounds = root.value.getBoundingClientRect()
    tooltipPopupStyle.value = {
      'width': `${root.value.clientWidth - horizontalPadding(root.value)}px`,
      'position': 'absolute',
      'display': 'block',
      'visibility': 'visible',
      'z-index': `${sliderPopupZIndex(root.value)}`,
      'top': `${bounds.top + window.scrollY - FOLLOW_OF_TOLERANCE}px`,
      'left': `${bounds.left + window.scrollX}px`,
    }
    tooltipOpen.value = true
    document.addEventListener('scroll', onDocumentScroll, true)
  }
  updateTooltipValue(current.value.value)
}
function hideTooltip() {
  if (!tooltipOpen.value)
    return
  tooltipOpen.value = false
  tooltipErrorState.value = false
  document.removeEventListener('scroll', onDocumentScroll, true)
}
function updateTooltipValue(value: number) {
  tooltipValue.value = value
  tooltipLastValidValue.value = value
  tooltipErrorState.value = false
  if (tooltipInputRef.value)
    tooltipInputRef.value.value = String(value)
  void nextTick(repositionTooltip)
}
function repositionTooltip() {
  const slider = root.value
  const popup = tooltipPopupRef.value
  const tooltip = tooltipContainerRef.value?.firstElementChild as HTMLElement | null | undefined
  if (!slider || !popup || !tooltip || !tooltipOpen.value)
    return
  const tooltipBox = tooltip.getBoundingClientRect()
  const sliderBox = slider.getBoundingClientRect()
  const tooltipOuterWidth = tooltipBox.width
  const style = window.getComputedStyle(tooltip)
  const tooltipHeight = tooltipBox.height + Number.parseFloat(style.marginTop) + Number.parseFloat(style.marginBottom)
  const percent = percentOfValue(+tooltipValue.value)
  const sidePaddingPercent = (100 * SLIDER_SIDE_PADDING) / sliderBox.width
  const tooltipPercent = (100 * tooltipOuterWidth) / sliderBox.width
  if (percent + sidePaddingPercent < tooltipPercent / 2)
    tooltipContainerLeft.value = '0'
  else if (percent - sidePaddingPercent > 100 - tooltipPercent / 2)
    tooltipContainerLeft.value = `calc(100% - ${tooltipOuterWidth - HANDLE_HALF_WIDTH * 2}px)`
  else
    tooltipContainerLeft.value = `calc(${percent}% - ${(tooltipOuterWidth / 2) - HANDLE_HALF_WIDTH}px)`
  tooltipPopupStyle.value = { ...tooltipPopupStyle.value, top: `${sliderBox.top + window.scrollY - tooltipHeight}px` }
  const parent = slider.parentElement
  if (parent && !isSliderScrolledIntoView(slider, getSliderScrollableParent(parent))) {
    closedFromOverflow = true
    hideTooltip()
  }
  void nextTick(positionTooltipMessage)
}
function onDocumentScroll() {
  clearTimeout(scrollDebounce)
  scrollDebounce = setTimeout(repositionTooltip, 0)
}
function positionTooltipMessage() {
  const tooltip = tooltipRef.value
  if (!tooltip || !tooltipErrorState.value)
    return
  const box = tooltip.getBoundingClientRect()
  tooltipMessageStyle.value = {
    'position': 'absolute',
    'z-index': `${sliderPopupZIndex(tooltipPopupRef.value)}`,
    'min-width': `${box.width}px`,
    'top': `${box.bottom + window.scrollY}px`,
    'left': `${box.left + window.scrollX}px`,
  }
}
function focusHandle() {
  handle.value?.focus()
}

function makeEvent(type: 'change' | 'liveChange', value: number): Ui5SliderChangeEvent {
  const parameters = Object.freeze({ value })
  return { type, target: api, parameters, getId: () => type, getSource: () => api, getParameters: () => parameters }
}
function fireChangeAndLiveChange(value: number) {
  emit('change', makeEvent('change', value))
  emit('liveChange', makeEvent('liveChange', value))
}
function showTooltipsIfNeeded() {
  if (current.value.showAdvancedTooltip)
    showTooltip()
}
function setValue(value: number) {
  if (applyValue(value) && tooltipOpen.value)
    updateTooltipValue(current.value.value)
  return api
}
function stepBy(direction: 1 | -1, step = 1) {
  if (Math.floor(step) !== step || !Number.isFinite(step))
    return api
  if (applyValue(current.value.value + direction * step * current.value.step, false) && tooltipOpen.value)
    updateTooltipValue(current.value.value)
  return api
}
function stepUp(step?: number) {
  return stepBy(1, step)
}
function stepDown(step?: number) {
  return stepBy(-1, step)
}
function longStep() {
  const { min, max, step } = current.value
  return (max - min) / step > 10 ? (max - min) / 10 : step
}
function changeBy(direction: 1 | -1, amount?: number) {
  if (!current.value.enabled)
    return
  const old = current.value.value
  if (amount === undefined)
    stepBy(direction)
  else
    setValue(old + direction * (amount || 1))
  if (direction * (current.value.value - old) > 0)
    fireChangeAndLiveChange(current.value.value)
}
function changeTo(target: number) {
  const moves = target === current.value.min ? current.value.value > target : current.value.value < target
  if (current.value.enabled && moves) {
    setValue(target)
    fireChangeAndLiveChange(target)
  }
}

function onKeydown(event: KeyboardEvent) {
  if (event.key === 'F2' && current.value.showAdvancedTooltip && current.value.inputsAsTooltips) {
    tooltipInputRef.value?.focus()
  }
  if (event.key === ' ')
    event.preventDefault()
  const modifiers = event.ctrlKey || event.metaKey || event.shiftKey || event.altKey
  const increaseKey = event.key === 'ArrowUp' || event.key === (isRtl.value ? 'ArrowLeft' : 'ArrowRight')
  const decreaseKey = event.key === 'ArrowDown' || event.key === (isRtl.value ? 'ArrowRight' : 'ArrowLeft')
  if (increaseKey || decreaseKey || event.key === 'PageUp' || event.key === 'PageDown') {
    const direction = increaseKey || event.key === 'PageUp' ? 1 : -1
    if (modifiers || event.key === 'PageUp' || event.key === 'PageDown') {
      if (event.altKey)
        return
      event.preventDefault()
      event.stopPropagation()
      changeBy(direction, longStep())
    }
    else {
      event.preventDefault()
      changeBy(direction)
    }
    showTooltipsIfNeeded()
  }
  else if ((event.key === '+' || event.key === '-') && !modifiers) {
    changeBy(event.key === '+' ? 1 : -1)
    showTooltipsIfNeeded()
  }
  else if (event.key === 'Home' || event.key === 'End') {
    if (modifiers)
      return
    event.preventDefault()
    changeTo(event.key === 'Home' ? current.value.min : current.value.max)
    showTooltipsIfNeeded()
  }
  else if (event.key === 'Escape') {
    setValue(valueBeforeFocus)
  }
}

// Slider#ontouchstart / _ontouchmove / _ontouchend (mouse and touch).
let dragOffsetX = 0
let sliderWidth = 0
let sliderOffsetLeft = 0
let initialValue = 0
let activePointerId: number | null = null
function setHandlePressed(pressed: boolean) {
  current.value.handlePressed = pressed
  emit('update:handlePressed', pressed)
}
function valueFromPageX(pageX: number) {
  const { min, max } = current.value
  const value = (((pageX - dragOffsetX - sliderOffsetLeft) / sliderWidth) * (max - min)) + min
  return isRtl.value ? max - value + min : value
}
function onPointerDown(event: PointerEvent) {
  if (!(event.target instanceof HTMLElement && event.target.className.includes('sapMInput')))
    event.preventDefault()
  focusHandle()
  if (!current.value.enabled || event.button || activePointerId !== null || !root.value)
    return
  activePointerId = event.pointerId
  document.addEventListener('pointermove', onPointerMove)
  document.addEventListener('pointerup', onPointerUp)
  document.addEventListener('pointercancel', onPointerUp)
  const style = window.getComputedStyle(root.value)
  const paddingLeft = Number.parseFloat(style.paddingLeft)
  const bounds = root.value.getBoundingClientRect()
  sliderWidth = bounds.width - paddingLeft - Number.parseFloat(style.paddingRight)
  sliderOffsetLeft = bounds.left + window.scrollX
  dragOffsetX = paddingLeft
  initialValue = current.value.value
  setHandlePressed(true)
  const handleElement = handle.value
  if (handleElement && event.target === handleElement) {
    const handleBox = handleElement.getBoundingClientRect()
    dragOffsetX = (event.pageX - (handleBox.left + window.scrollX)) + paddingLeft - (handleElement.clientWidth / 2)
  }
  else {
    dragOffsetX = paddingLeft
    const old = current.value.value
    setValue(valueFromPageX(event.pageX))
    if (old !== current.value.value)
      emit('liveChange', makeEvent('liveChange', current.value.value))
  }
}
function onPointerMove(event: PointerEvent) {
  if (event.pointerId !== activePointerId || !current.value.enabled)
    return
  event.preventDefault()
  const old = current.value.value
  setValue(valueFromPageX(event.pageX))
  if (old !== current.value.value)
    emit('liveChange', makeEvent('liveChange', current.value.value))
}
function onPointerUp(event: PointerEvent) {
  if (event.pointerId !== activePointerId)
    return
  activePointerId = null
  document.removeEventListener('pointermove', onPointerMove)
  document.removeEventListener('pointerup', onPointerUp)
  document.removeEventListener('pointercancel', onPointerUp)
  if (!current.value.enabled)
    return
  setHandlePressed(false)
  if (initialValue !== current.value.value)
    emit('change', makeEvent('change', current.value.value))
}

function onFocusIn() {
  valueBeforeFocus = current.value.value
  showTooltipsIfNeeded()
}
function onFocusOut(event: FocusEvent) {
  if (!current.value.showAdvancedTooltip)
    return
  if (containsNode(root.value, event.relatedTarget) || containsNode(tooltipPopupRef.value, event.relatedTarget))
    return
  hideTooltip()
}
function onMouseOver() {
  if (!current.value.showAdvancedTooltip)
    return
  const tooltipFocused = containsNode(tooltipPopupRef.value, document.activeElement)
  if (!tooltipOpen.value)
    showTooltip()
  else if (!tooltipFocused)
    updateTooltipValue(current.value.value)
}
function onMouseOut(event: MouseEvent) {
  if (!current.value.showAdvancedTooltip || !tooltipPopupRef.value)
    return
  if (containsNode(root.value, document.activeElement) || containsNode(tooltipPopupRef.value, document.activeElement))
    return
  if (containsNode(root.value, event.relatedTarget) || root.value === event.relatedTarget || containsNode(tooltipPopupRef.value, event.relatedTarget))
    return
  hideTooltip()
}

// SliderTooltipContainer / SliderTooltip handlers.
function onTooltipContainerKeydown(event: KeyboardEvent) {
  if (event.key === 'Tab' || event.key === 'F2') {
    event.preventDefault()
    focusHandle()
  }
}
function onTooltipContainerMouseOut(event: MouseEvent) {
  if (containsNode(root.value, document.activeElement) || containsNode(tooltipPopupRef.value, document.activeElement)
    || containsNode(root.value, event.relatedTarget) || containsNode(tooltipPopupRef.value, event.relatedTarget)) {
    return
  }
  hideTooltip()
}
function onTooltipContainerFocusOut(event: FocusEvent) {
  if (containsNode(root.value, event.relatedTarget) || containsNode(tooltipPopupRef.value, event.relatedTarget))
    return
  if (closedFromOverflow) {
    focusHandle()
    closedFromOverflow = false
  }
  hideTooltip()
}
function validateTooltipValue() {
  const value = Number.parseFloat(tooltipInputRef.value?.value ?? '')
  if (Number.isNaN(value) || value < current.value.min || value > current.value.max) {
    tooltipErrorState.value = true
    void nextTick(positionTooltipMessage)
    return
  }
  updateTooltipValue(value)
  setValue(value)
  fireChangeAndLiveChange(value)
}
function onTooltipInputKeydown(event: KeyboardEvent) {
  if (event.key === 'Enter') {
    validateTooltipValue()
  }
  else if (event.key === 'Escape') {
    updateTooltipValue(tooltipLastValidValue.value)
  }
}

let resizeObserver: ResizeObserver | undefined
function measure() {
  scaleWidth.value = tickmarksRef.value?.getBoundingClientRect().width ?? 0
  if (tooltipOpen.value && root.value) {
    tooltipPopupStyle.value = { ...tooltipPopupStyle.value, width: `${root.value.clientWidth - horizontalPadding(root.value)}px` }
    void nextTick(repositionTooltip)
  }
}
onMounted(() => {
  isRtl.value = root.value ? window.getComputedStyle(root.value).direction === 'rtl' : false
  if (typeof ResizeObserver !== 'undefined') {
    resizeObserver = new ResizeObserver(measure)
    if (root.value)
      resizeObserver.observe(root.value)
  }
  measure()
})
watch(tickmarksRef, () => void nextTick(measure))
watch(root, (element, previous) => {
  if (previous)
    resizeObserver?.unobserve(previous)
  if (element)
    resizeObserver?.observe(element)
})
onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  clearTimeout(scrollDebounce)
  document.removeEventListener('scroll', onDocumentScroll, true)
  document.removeEventListener('pointermove', onPointerMove)
  document.removeEventListener('pointerup', onPointerUp)
  document.removeEventListener('pointercancel', onPointerUp)
})

watch(() => props.width, value => current.value.width = value)
watch(() => props.enabled, value => current.value.enabled = value)
watch(() => props.name, value => current.value.name = value)
watch(() => props.min, (value) => {
  current.value.min = value
  setValue(current.value.value)
})
watch(() => props.max, (value) => {
  current.value.max = value
  setValue(current.value.value)
})
watch(() => props.step, value => current.value.step = validStep(value))
watch(() => props.progress, value => current.value.progress = value)
watch(() => props.value, value => setValue(value))
watch(() => props.showHandleTooltip, value => current.value.showHandleTooltip = value)
watch(() => props.showAdvancedTooltip, (value) => {
  current.value.showAdvancedTooltip = value
  if (!value)
    hideTooltip()
})
watch(() => props.inputsAsTooltips, value => current.value.inputsAsTooltips = value)
watch(() => props.enableTickmarks, value => current.value.enableTickmarks = value)
watch(() => props.handlePressed, value => current.value.handlePressed = value)
watch(() => props.visible, value => current.value.visible = value)
watch(() => props.tooltip, value => current.value.tooltip = value)

function setProperty(name: Ui5SliderProperty, value: number | boolean | string | null) {
  if (name === 'value')
    return setValue(Number(value))
  const next = name === 'width' || name === 'name' ? String(value ?? '') : name === 'tooltip' ? (value === null ? null : String(value)) : name === 'min' || name === 'max' ? Number(value) : name === 'step' ? validStep(Number(value)) : Boolean(value)
  Object.assign(current.value, { [name]: next })
  emit(`update:${name}` as never, next as never)
  if (name === 'min' || name === 'max')
    setValue(current.value.value)
  if (name === 'showAdvancedTooltip' && !next)
    hideTooltip()
  return api
}
function getProperty(name: Ui5SliderProperty) {
  return current.value[name] as number | boolean | string | null
}
function focus() {
  focusHandle()
  return api
}

api = {
  getId: () => id.value,
  getDomRef: () => root.value,
  getMetadata: () => ui5SliderMetadata,
  isA: name => ui5SliderMetadata.isA(name),
  getProperty,
  setProperty,
  getFormFormattedValue: () => api.getValue(),
  getFormValueProperty: () => 'value',
  getFormObservingProperties: () => ['value'],
  getFormRenderAsControl: () => false,
  getValue: () => current.value.value,
  setValue,
  getMin: () => current.value.min,
  setMin: value => setProperty('min', value),
  getMax: () => current.value.max,
  setMax: value => setProperty('max', value),
  getStep: () => current.value.step,
  setStep: value => setProperty('step', value),
  getEnabled: () => current.value.enabled,
  setEnabled: value => setProperty('enabled', value),
  stepUp,
  stepDown,
  getFocusDomRef: () => handle.value,
  focus,
}
defineExpose(withUi5ControlBase(api, ui5SliderMetadata, { instance: getCurrentInstance() }))
</script>

<template>
  <div
    v-if="current.visible"
    :id="id"
    ref="root"
    :class="rootClasses"
    :style="{ width: current.width }"
    :title="rootTitle"
    @pointerdown="onPointerDown"
    @keydown="onKeydown"
    @focusin="onFocusIn"
    @focusout="onFocusOut"
    @mouseover="onMouseOver"
    @mouseout="onMouseOut"
  >
    <div :id="`${id}-inner`" :class="innerClasses">
      <ul v-if="tickmarks.length" ref="tickmarksRef" class="sapMSliderTickmarks">
        <template v-for="item in tickmarks" :key="item.key">
          <li v-if="item.label !== undefined" class="sapMSliderTickLabel" :style="{ [handleSide]: item.left, ...tickmarkLayout.get(item.key) }">
            <div class="sapMSliderLabel">
              {{ item.label }}
            </div>
          </li>
          <li v-else :data-ui5-active-tickmark="item.active" class="sapMSliderTick" :style="{ width: item.width, ...tickmarkLayout.get(item.key) }" />
        </template>
      </ul>
      <div v-if="current.progress" :id="`${id}-progress`" aria-hidden="true" :class="progressClasses" :style="{ width: progressValue, border: progressValue === '0%' ? 'none' : undefined }" />
      <span
        :id="`${id}-handle`"
        ref="handle"
        :title="handleTitle"
        :aria-describedby="current.inputsAsTooltips ? inputTooltipTextId : undefined"
        :aria-keyshortcuts="current.inputsAsTooltips && current.enabled ? 'F2' : undefined"
        :aria-disabled="current.enabled ? undefined : 'true'"
        role="slider"
        aria-orientation="horizontal"
        :aria-valuemin="toFixed(current.min)"
        :aria-valuemax="toFixed(current.max)"
        :aria-valuenow="ariaValueNow"
        :aria-valuetext="valueTextNotNumerical ? formatValue(current.value) : undefined"
        :aria-labelledby="ariaLabelledBy"
        :aria-controls="current.inputsAsTooltips && tooltipOpen && !hasCustomTooltips ? tooltipId : undefined"
        :tabindex="current.enabled ? 0 : undefined"
        class="sapMSliderHandle"
        :style="{ [handleSide]: progressValue }"
      />
    </div>
    <span :id="handleLabelId" aria-hidden="true" class="sapUiInvisibleText">{{ getUi5SliderMessage('SLIDER_HANDLE') }}</span>
    <input v-if="current.name" :id="`${id}-input`" type="text" :name="current.name" :value="formattedValue" :disabled="!current.enabled" class="sapMSliderInput">
    <Teleport v-if="current.inputsAsTooltips" to="body">
      <span :id="inputTooltipTextId" class="sapUiInvisibleText" aria-hidden="true">{{ getUi5SliderMessage('SLIDER_INPUT_TOOLTIP') }}</span>
    </Teleport>
    <Teleport v-if="current.showAdvancedTooltip && tooltipOpen" to="body">
      <div
        :id="tooltipPopupId"
        ref="tooltipPopupRef"
        :style="tooltipPopupStyle"
        @keydown="onTooltipContainerKeydown"
        @mouseout="onTooltipContainerMouseOut"
        @focusout="onTooltipContainerFocusOut"
      >
        <div :id="`${tooltipPopupId}-container`" ref="tooltipContainerRef" class="sapMSliderTooltipContainer" :class="{ sapMSliderTooltipContainerDisabled: !current.enabled }" :style="{ [handleSide]: tooltipContainerLeft, [isRtl ? 'left' : 'right']: '0%' }">
          <slot v-if="hasCustomTooltips" name="customTooltips" :value="tooltipValue" />
          <div v-else :id="tooltipId" ref="tooltipRef" class="sapMSliderTooltip" :class="{ sapMSliderTooltipNonEditableWrapper: !tooltipEditable, sapMSliderTooltipErrorState: tooltipErrorState }" :style="{ width: `${tooltipWidth}px` }">
            <input
              :id="`${tooltipId}-input`"
              ref="tooltipInputRef"
              class="sapMSliderTooltipInput"
              :class="{ sapMSliderTooltipNonEditable: !tooltipEditable, sapMSliderTooltipNotEditable: !tooltipEditable }"
              :aria-label="getUi5SliderMessage('SLIDER_INPUT_LABEL')"
              :aria-invalid="tooltipErrorState ? 'true' : undefined"
              :aria-errormessage="tooltipErrorState ? `${tooltipId}-message` : undefined"
              tabindex="-1"
              :value="tooltipValue"
              type="number"
              :step="current.step"
              @keydown="onTooltipInputKeydown"
              @focusout="validateTooltipValue"
            >
          </div>
        </div>
      </div>
      <div v-if="tooltipErrorState" :id="`${tooltipId}-message`" class="sapMValueStateMessage sapMValueStateMessageError sapMValueStateMessageBottom" :style="tooltipMessageStyle" role="presentation">
        <div class="sapMFT">
          {{ tooltipErrorMessage }}
        </div>
      </div>
    </Teleport>
  </div>
  <span v-else :id="`sap-ui-invisible-${id}`" :data-sap-ui="`sap-ui-invisible-${id}`" class="sapUiHiddenPlaceholder" aria-hidden="true" />
</template>
