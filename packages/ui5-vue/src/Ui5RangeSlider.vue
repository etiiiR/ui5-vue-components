<script setup lang="ts">
import type { Ui5RangeSliderChangeEvent, Ui5RangeSliderProperty, Ui5RangeSliderProps, Ui5RangeSliderPublicApi } from './ui5RangeSlider'
import type { Ui5SliderTickmarkItem } from './ui5SliderShared'
import type { Ui5SliderTooltipLabelFormatter } from './ui5SliderTooltipBase'
import { computed, getCurrentInstance, nextTick, onBeforeUnmount, onMounted, provide, ref, shallowRef, useId, useSlots, watch } from 'vue'
import { withUi5ControlBase } from './ui5ControlBase'
import { ui5RangeSliderMetadata } from './ui5RangeSliderMetadata'
import { getUi5SliderMessage } from './ui5SliderMessages'
import { buildSliderTickmarkLayout, buildSliderTickmarks, containsNode, getDecimalPrecisionOfNumber, getMaxTooltipWidth, getPercentOfValue, getSliderScrollableParent, horizontalPadding, isSliderScrolledIntoView, SLIDER_CONSTANTS, sliderPopupZIndex, sliderToFixed } from './ui5SliderShared'
import { ui5SliderTooltipParentKey } from './ui5SliderTooltipBase'
import { getUi5ValueStateMessage } from './ui5ValueStateMessages'

type Range = [number, number]
type HandleIndex = 0 | 1

defineOptions({ inheritAttrs: false })
const props = withDefaults(defineProps<Ui5RangeSliderProps>(), {
  width: '100%',
  enabled: true,
  name: '',
  min: 0,
  max: 100,
  step: 1,
  progress: true,
  value: 0,
  value2: 100,
  range: null,
  showHandleTooltip: true,
  showAdvancedTooltip: false,
  inputsAsTooltips: false,
  enableTickmarks: false,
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
  'update:value2': [value: number]
  'update:range': [value: Range]
  'update:showHandleTooltip': [value: boolean]
  'update:showAdvancedTooltip': [value: boolean]
  'update:inputsAsTooltips': [value: boolean]
  'update:enableTickmarks': [value: boolean]
  'update:visible': [value: boolean]
  'update:tooltip': [value: string | null]
  'change': [event: Ui5RangeSliderChangeEvent]
  'liveChange': [event: Ui5RangeSliderChangeEvent]
}>()

const { HANDLE_HALF_WIDTH, TOOLTIP_BORDER, CHARACTER_WIDTH_PX, TOOLTIP_SIDE_PADDING, RANGE_MOVEMENT_THRESHOLD } = SLIDER_CONSTANTS
const generatedId = useId()
const id = computed(() => props.id || `ui5-range-slider-${generatedId}`)
const slots = useSlots()
const root = ref<HTMLDivElement | null>(null)
const innerRef = ref<HTMLDivElement | null>(null)
const progressRef = ref<HTMLDivElement | null>(null)
const handle1 = ref<HTMLSpanElement | null>(null)
const handle2 = ref<HTMLSpanElement | null>(null)
const tickmarksRef = ref<HTMLUListElement | null>(null)
const tooltipPopupRef = ref<HTMLDivElement | null>(null)
const tooltipContainerRef = ref<HTMLDivElement | null>(null)
const tooltipInputRefs = [ref<HTMLInputElement | null>(null), ref<HTMLInputElement | null>(null)] as const
const current = ref({
  width: props.width,
  enabled: props.enabled,
  name: props.name,
  min: props.min,
  max: props.max,
  step: validStep(props.step),
  progress: props.progress,
  showHandleTooltip: props.showHandleTooltip,
  showAdvancedTooltip: props.showAdvancedTooltip,
  inputsAsTooltips: props.inputsAsTooltips,
  enableTickmarks: props.enableTickmarks,
  visible: props.visible,
  tooltip: props.tooltip,
})
const range = ref<Range>(props.range ? [props.range[0], props.range[1]] : [props.value, props.value2])
let api!: Ui5RangeSliderPublicApi
const isRtl = ref(false)
const handleSide = computed(() => isRtl.value ? 'right' : 'left')
const labelIds = computed(() => ({ start: `${id.value}-leftHandleLabel`, end: `${id.value}-rightHandleLabel`, range: `${id.value}-rangeLabel` }))
const inputTooltipTextId = computed(() => `${id.value}-input-tooltip`)
const tooltipIds = computed(() => [`${id.value}-leftTooltip`, `${id.value}-rightTooltip`] as const)
const tooltipPopupId = computed(() => `${id.value}-tooltipContainer`)
const decimalPrecision = computed(() => getDecimalPrecisionOfNumber(current.value.step))
const forwardedLabels = computed(() => props.ariaLabelledBy.filter(Boolean).join(' '))

function validStep(step: number) {
  return step > 0 ? step : 1
}
function percentOfValue(value: number) {
  return getPercentOfValue(value, current.value.min, current.value.max)
}
// customTooltips aggregation: RangeSlider uses the slot tooltips only when at least two register.
const customTooltips = shallowRef<{ getLabel: () => Ui5SliderTooltipLabelFormatter | null | undefined }[]>([])
const hasCustomTooltips = computed(() => Boolean(slots.customTooltips))
// Slider#_formatValueByCustomElement
function formatValue(value: number | string, priority?: 'scale') {
  const label = current.value.enableTickmarks ? props.scale?.getLabel : undefined
  let formatted = label ? `${label(value, api)}` : `${value}`
  const tooltipLabel = priority || customTooltips.value.length < 2 ? undefined : customTooltips.value[0]?.getLabel()
  if (current.value.showAdvancedTooltip && tooltipLabel)
    formatted = `${tooltipLabel(value, api)}`
  return formatted
}
function isNotNumerical(value: number | string) {
  return Number.isNaN(Number(formatValue(value)))
}

// RangeSlider#_adjustRangeValue
function adjustRangeValue(value: number) {
  const { min, max, step } = current.value
  let next = value
  const modulo = Math.abs((next - min) % step)
  if (modulo !== 0)
    next = modulo * 2 >= step ? next + step - modulo : next - modulo
  next = Math.max(min, Math.min(max, next))
  if (!Number.isInteger(step))
    next = Number.parseFloat(next.toFixed(decimalPrecision.value))
  return next
}
// RangeSlider#_updateRangePropertyDependencies
function updateRange(next: Range) {
  const digits = decimalPrecision.value
  const value = Number(next[0].toFixed(digits))
  const value2 = Number(next[1].toFixed(digits))
  const [oldValue, oldValue2] = range.value
  if (value === oldValue && value2 === oldValue2)
    return
  range.value = [value, value2]
  if (value !== oldValue)
    emit('update:value', value)
  if (value2 !== oldValue2)
    emit('update:value2', value2)
  emit('update:range', [value, value2])
}
function setRange(next: Range) {
  updateRange([adjustRangeValue(next[0]), adjustRangeValue(next[1])])
  return api
}
function updateHandle(index: HandleIndex, value: number) {
  const next: Range = [...range.value]
  next[index] = value
  updateRange(next)
}
// RangeSlider#onBeforeRendering: the first rendering snaps the initial range.
setRange(range.value)
let initialFocusRange: Range = [0, 100]

const progressBarSize = computed(() => {
  const offsets = [percentOfValue(range.value[isRtl.value ? 1 : 0]), percentOfValue(range.value[isRtl.value ? 0 : 1])]
  const start = `${Math.min(...offsets)}%`
  const end = `${100 - Math.max(...offsets)}%`
  return { left: isRtl.value ? end : start, right: isRtl.value ? start : end }
})
const fixedRange = computed(() => range.value.map(value => sliderToFixed(value, decimalPrecision.value)) as [string, string])
const rangeAnnouncement = computed(() => getUi5SliderMessage('RANGE_SLIDER_RANGE_ANNOUNCEMENT')
  .replace('{0}', formatValue(fixedRange.value[0]))
  .replace('{1}', formatValue(fixedRange.value[1])))
const handlesOverlap = computed(() => range.value[0] === range.value[1])
// RangeSlider#_updateHandlesAriaLabels swaps the start/end labels while the handles are crossed.
const ariaHandlesSwapped = ref(false)
const ariaLabelsTouched = ref(false)
watch(range, ([start, end]) => {
  if ((start > end && !ariaHandlesSwapped.value) || (start < end && ariaHandlesSwapped.value)) {
    ariaHandlesSwapped.value = !ariaHandlesSwapped.value
    ariaLabelsTouched.value = true
  }
}, { immediate: true })
const handles = computed(() => ([0, 1] as const).map((index) => {
  const position = index === 0 ? 'start' : 'end'
  const value = range.value[index]
  const labelId = labelIds.value[(index === 0) !== ariaHandlesSwapped.value ? 'start' : 'end']
  const scaleLabel = formatValue(sliderToFixed(value, decimalPrecision.value))
  const notNumerical = isNotNumerical(value)
  return {
    id: `${id.value}-handle${index + 1}`,
    index,
    position,
    labelledBy: ariaLabelsTouched.value ? labelId : `${forwardedLabels.value} ${labelId}`.trim(),
    valueNow: notNumerical ? String(value) : scaleLabel,
    valueText: notNumerical ? scaleLabel : undefined,
    title: current.value.showHandleTooltip && !current.value.showAdvancedTooltip ? formatValue(value) : undefined,
    left: `${percentOfValue(value)}%`,
    pressed: pressedHandles.value[index],
  }
}))

const rootClasses = computed(() => ['sapMSlider', 'sapMRangeSlider', !current.value.enabled && 'sapMSliderDisabled'])
const innerClasses = computed(() => ['sapMSliderInner', !current.value.enabled && 'sapMSliderInnerDisabled'])
const progressClasses = computed(() => ['sapMSliderProgress', current.value.enableTickmarks && 'sapMSliderProgressWithTickmarks'])
const rootTitle = computed(() => current.value.tooltip && current.value.showHandleTooltip ? formatValue(current.value.tooltip) : undefined)
const maxTooltipWidth = computed(() => getMaxTooltipWidth(current.value.min, current.value.max, current.value.step))

// RangeSliderRenderer#applyTickmarkStyles: tickmarks between the handles are active.
const tickmarks = computed<Ui5SliderTickmarkItem[]>(() => {
  if (!current.value.enableTickmarks)
    return []
  const { min, max, step } = current.value
  const startTick = Math.floor((range.value[0] - min) / step)
  const endTick = Math.floor((range.value[1] - min) / step)
  return buildSliderTickmarks({
    min,
    max,
    step,
    tickmarksBetweenLabels: props.scale?.tickmarksBetweenLabels ?? 0,
    formatLabel: value => formatValue(value, 'scale'),
    isActive: index => index >= Math.min(startTick, endTick) && index <= Math.max(startTick, endTick),
    firstActive: range.value[0] === min,
    lastActive: range.value[1] === max,
  })
})
const scaleWidth = ref(0)
const tickmarkLayout = computed(() => buildSliderTickmarkLayout(tickmarks.value, scaleWidth.value))

// Advanced tooltips (SliderTooltipContainer with leftTooltip/rightTooltip).
const tooltipOpen = ref(false)
const tooltipsSwapped = ref(false)
const tooltipLastValid = ref<Range>([0, 0])
const tooltipErrors = ref<[boolean, boolean]>([false, false])
const tooltipPopupStyle = ref<Record<string, string>>({})
const tooltipContainerStyle = ref<Record<string, string>>({ left: '0%', right: '0%' })
const tooltipMessageStyle = ref<Record<string, string>>({})
const tooltipErrorMessage = computed(() => getUi5ValueStateMessage('Error'))
// Tooltip DOM order is fixed (left, right); _swapTooltips makes the left one follow the end handle while crossed.
const tooltipValues = computed(() => {
  const start = Number.parseFloat(sliderToFixed(range.value[0], decimalPrecision.value))
  const end = Number.parseFloat(sliderToFixed(range.value[1], decimalPrecision.value))
  return (tooltipsSwapped.value ? [end, start] : [start, end]) as Range
})
function tooltipIndexForHandle(index: HandleIndex): HandleIndex {
  return (tooltipsSwapped.value ? 1 - index : index) as HandleIndex
}
function swapTooltips() {
  const [start, end] = range.value
  if ((start >= end && !tooltipsSwapped.value) || (start < end && tooltipsSwapped.value))
    tooltipsSwapped.value = !tooltipsSwapped.value
}
const ariaControls = computed(() => ([0, 1] as const).map(index => tooltipOpenedOnce.value && current.value.showAdvancedTooltip && !hasCustomTooltips.value
  ? tooltipIds.value[current.value.inputsAsTooltips ? tooltipIndexForHandle(index) : index]
  : undefined))
const tooltipOpenedOnce = ref(false)
provide(ui5SliderTooltipParentKey, {
  register: (tooltip) => {
    const index = customTooltips.value.length
    customTooltips.value = [...customTooltips.value, tooltip]
    return {
      value: computed(() => tooltipValues.value[index === 0 ? 0 : 1]),
      unregister: () => {
        customTooltips.value = customTooltips.value.filter(item => item !== tooltip)
      },
    }
  },
})
let scrollDebounce: ReturnType<typeof setTimeout> | undefined
let closedFromOverflow = false

function showTooltips() {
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
      'top': `${bounds.top + window.scrollY - SLIDER_CONSTANTS.FOLLOW_OF_TOLERANCE}px`,
      'left': `${bounds.left + window.scrollX}px`,
    }
    tooltipOpen.value = true
    tooltipOpenedOnce.value = true
    document.addEventListener('scroll', onDocumentScroll, true)
  }
  syncTooltipInputs()
  adjustTooltipsContainer()
}
function hideTooltips() {
  if (!tooltipOpen.value)
    return
  tooltipOpen.value = false
  tooltipErrors.value = [false, false]
  document.removeEventListener('scroll', onDocumentScroll, true)
}
function syncTooltipInputs() {
  tooltipLastValid.value = [...tooltipValues.value]
  tooltipErrors.value = [false, false]
  tooltipInputRefs.forEach((input, index) => {
    if (input.value)
      input.value.value = String(tooltipValues.value[index])
  })
}
// RangeSlider#_adjustTooltipsContainer -> SliderTooltipContainer#_positionRangeTooltips
function adjustTooltipsContainer() {
  void nextTick(() => {
    repositionTooltips()
    swapTooltips()
  })
}
function repositionTooltips() {
  const slider = root.value
  const container = tooltipContainerRef.value
  const tooltip = container?.firstElementChild as HTMLElement | null | undefined
  if (!slider || !container || !tooltip || !tooltipOpen.value)
    return
  const { min, max } = current.value
  const rtl = isRtl.value
  const startProperty = rtl ? 'right' : 'left'
  const endProperty = rtl ? 'left' : 'right'
  const [low, high] = range.value[0] > range.value[1] ? [range.value[1], range.value[0]] : range.value
  const startPct = getPercentOfValue(low, min, max)
  const endPct = getPercentOfValue(high, min, max)
  const tooltipWidth = tooltip.getBoundingClientRect().width
  const startValue = getPercentOfValue(+tooltipValues.value[0], min, max)
  const endValue = getPercentOfValue(+tooltipValues.value[1], min, max)
  const sliderWidth = slider.clientWidth - horizontalPadding(slider)
  const correction = ((((tooltipWidth - TOOLTIP_SIDE_PADDING) + CHARACTER_WIDTH_PX) / 2) / sliderWidth) * 100
  const sticking = startPct - correction - (correction * 2 - (endPct - startPct)) / 2
  const css: Record<string, string> = { 'min-width': `${(2 * tooltipWidth) + (TOOLTIP_BORDER * 2)}px` }
  css[startProperty] = `calc(${startValue}% - ${(tooltipWidth / 2) - HANDLE_HALF_WIDTH}px)`
  css[endProperty] = `calc(${100 - endValue}% - ${tooltipWidth - ((tooltipWidth / 2) - HANDLE_HALF_WIDTH - TOOLTIP_BORDER)}px)`
  let overlapped = false
  const progressWidth = progressRef.value?.getBoundingClientRect().width
  if (progressWidth !== undefined && progressWidth <= (tooltipWidth / 2) + (tooltipWidth - HANDLE_HALF_WIDTH)) {
    css[startProperty] = `calc(${sticking}% + ${HANDLE_HALF_WIDTH}px)`
    overlapped = true
  }
  for (const [property, value] of Object.entries(css))
    container.style.setProperty(property, value)
  const containerBox = container.getBoundingClientRect()
  const sliderBox = slider.getBoundingClientRect()
  const stickToStart = () => {
    css[startProperty] = '0'
  }
  const stickToEnd = () => {
    css[endProperty] = `calc(0% - ${2 * HANDLE_HALF_WIDTH}px)`
    if (overlapped)
      css[startProperty] = `calc(100% - ${tooltipWidth + (tooltipWidth - 2 * HANDLE_HALF_WIDTH)}px)`
  }
  if (containerBox.left + containerBox.width > sliderBox.left + sliderBox.width)
    (rtl ? stickToStart : stickToEnd)()
  if (containerBox.left <= sliderBox.left)
    (rtl ? stickToEnd : stickToStart)()
  tooltipContainerStyle.value = { ...css }
  const style = window.getComputedStyle(tooltip)
  const tooltipHeight = tooltip.getBoundingClientRect().height + Number.parseFloat(style.marginTop) + Number.parseFloat(style.marginBottom)
  tooltipPopupStyle.value = { ...tooltipPopupStyle.value, top: `${sliderBox.top + window.scrollY - tooltipHeight}px` }
  const parent = slider.parentElement
  if (parent && !isSliderScrolledIntoView(slider, getSliderScrollableParent(parent))) {
    closedFromOverflow = true
    hideTooltips()
  }
  void nextTick(positionTooltipMessage)
}
function onDocumentScroll() {
  clearTimeout(scrollDebounce)
  scrollDebounce = setTimeout(repositionTooltips, 0)
}
function positionTooltipMessage() {
  const index = tooltipErrors.value.indexOf(true)
  const tooltip = index === -1 ? null : document.getElementById(tooltipIds.value[index as HandleIndex])
  if (!tooltip)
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
watch(range, () => {
  if (!tooltipOpen.value)
    return
  syncTooltipInputs()
  adjustTooltipsContainer()
})

function makeEvent(type: 'change' | 'liveChange'): Ui5RangeSliderChangeEvent {
  const parameters = Object.freeze({ range: [...range.value] as Range })
  return { type, target: api, parameters, getId: () => type, getSource: () => api, getParameters: () => parameters }
}
function fireChangeAndLiveChange() {
  emit('change', makeEvent('change'))
  emit('liveChange', makeEvent('liveChange'))
}
function handleIndexOf(target: EventTarget | null): HandleIndex | -1 {
  const position = target instanceof HTMLElement ? target.getAttribute('data-range-val') : null
  return position === 'start' ? 0 : position === 'end' ? 1 : -1
}
function setHandleRef(index: HandleIndex, element: unknown) {
  const target = index === 0 ? handle1 : handle2
  target.value = element instanceof HTMLSpanElement ? element : null
}
function setTooltipInputRef(index: HandleIndex, element: unknown) {
  tooltipInputRefs[index].value = element instanceof HTMLInputElement ? element : null
}
function handleElement(index: HandleIndex) {
  return index === 0 ? handle1.value : handle2.value
}

// RangeSlider#_updateSliderValues: one handle, or both when the progress bar has focus.
function updateSliderValues(offset: number, target: EventTarget | null) {
  const { min, max } = current.value
  const values = range.value
  const index = handleIndexOf(target)
  const sign = offset < 0 ? -1 : 1
  const moving: HandleIndex[] = index > -1 ? [index as HandleIndex] : [0, 1]
  let rangeMax = Math.max(...values)
  let rangeMin = Math.min(...values)
  if (moving.length === 1)
    rangeMin = rangeMax = values[moving[0]!]
  let next = offset
  if (rangeMax + next > max) {
    next = sign * (Math.abs(max) - Math.abs(rangeMax))
  }
  else if (rangeMin + next < min) {
    next = Math.abs(rangeMin) - Math.abs(min)
    next = next < 0 ? next : sign * next
  }
  const start = [...values]
  for (const handleIndex of moving)
    updateHandle(handleIndex, start[handleIndex]! + next)
}
function longStep() {
  const { min, max, step } = current.value
  return (max - min) / step > 10 ? (max - min) / 10 : step
}
function onKeydown(event: KeyboardEvent) {
  const target = event.target
  const targetIsHandle = target instanceof HTMLElement && target.classList.contains('sapMSliderHandle')
  if (event.key === 'F2' && current.value.showAdvancedTooltip && current.value.inputsAsTooltips && targetIsHandle) {
    const index = handleIndexOf(target)
    tooltipInputRefs[tooltipIndexForHandle(index === 0 ? 0 : 1)].value?.focus()
  }
  if (event.key === ' ')
    event.preventDefault()
  const modifiers = event.ctrlKey || event.metaKey || event.shiftKey || event.altKey
  const increaseKey = event.key === 'ArrowUp' || event.key === (isRtl.value ? 'ArrowLeft' : 'ArrowRight')
  const decreaseKey = event.key === 'ArrowDown' || event.key === (isRtl.value ? 'ArrowRight' : 'ArrowLeft')
  if (increaseKey || decreaseKey || event.key === 'PageUp' || event.key === 'PageDown') {
    const direction = increaseKey || event.key === 'PageUp' ? 1 : -1
    const long = modifiers || event.key === 'PageUp' || event.key === 'PageDown'
    if (long && event.altKey)
      return
    event.preventDefault()
    if (long)
      event.stopPropagation()
    if (current.value.enabled) {
      updateSliderValues(direction * (long ? longStep() : current.value.step), target)
      fireChangeAndLiveChange()
    }
  }
  else if ((event.key === '+' || event.key === '-') && !modifiers) {
    event.preventDefault()
    if (current.value.enabled) {
      updateSliderValues((event.key === '+' ? 1 : -1) * current.value.step, target)
      fireChangeAndLiveChange()
    }
  }
  else if (event.key === 'Home' && !modifiers) {
    event.preventDefault()
    const index = handleIndexOf(target)
    const rangeValue = index === -1 ? undefined : range.value[index]
    if (current.value.enabled && rangeValue !== current.value.min) {
      updateHandle(index === 1 ? 1 : 0, current.value.min)
      fireChangeAndLiveChange()
    }
  }
  else if (event.key === 'End' && !modifiers) {
    event.preventDefault()
    if (current.value.enabled) {
      updateSliderValues(current.value.max, target)
      fireChangeAndLiveChange()
    }
  }
  else if (event.key === 'Escape') {
    setRange(initialFocusRange)
    fireChangeAndLiveChange()
  }
}

// RangeSlider#ontouchstart / _ontouchmove / _ontouchend
const pressedHandles = ref<[boolean, boolean]>([false, false])
let sliderWidth = 0
let sliderPaddingLeft = 0
let sliderOffsetLeft = 0
let activePointerId: number | null = null
let dragHandles: HandleIndex[] = []
let dragInitialPosition = 0
let dragInitialRange: Range = [0, 0]
let liveChangeLastValue: number[] = []
function recalculateStyles() {
  if (!root.value)
    return
  const style = window.getComputedStyle(root.value)
  sliderPaddingLeft = Number.parseFloat(style.paddingLeft)
  sliderWidth = root.value.getBoundingClientRect().width - sliderPaddingLeft - Number.parseFloat(style.paddingRight)
  sliderOffsetLeft = root.value.getBoundingClientRect().left + window.scrollX
}
function calculateHandlePosition(pageX: number) {
  const { min, max } = current.value
  let value = ((pageX - sliderPaddingLeft - sliderOffsetLeft) / sliderWidth) * (max - min) + min
  if (isRtl.value)
    value = max - value + min
  return adjustRangeValue(value)
}
function closestHandle(event: PointerEvent): HandleIndex {
  const first = Math.abs(event.pageX - (handle1.value?.offsetLeft ?? 0) - sliderPaddingLeft - sliderOffsetLeft)
  const second = Math.abs(event.clientX - (handle2.value?.offsetLeft ?? 0) - sliderPaddingLeft - sliderOffsetLeft)
  return first > second ? 1 : 0
}
function onPointerDown(event: PointerEvent) {
  if (!current.value.enabled || event.button || activePointerId !== null)
    return
  recalculateStyles()
  if (event.target instanceof HTMLInputElement && ['number', 'text'].includes(event.target.type))
    return
  const value = calculateHandlePosition(event.pageX)
  const values = range.value
  let moving: HandleIndex[] = [0, 1]
  const index = handleIndexOf(event.target)
  const handlesDistance = Math.abs((handle1.value?.offsetLeft ?? 0) - (handle2.value?.offsetLeft ?? 0))
  const minValue = Math.min(...values)
  const maxValue = Math.max(...values)
  const handleHalfWidth = (handle1.value?.getBoundingClientRect().width ?? 0) / 2
  const totalNumberOfValues = Math.abs(current.value.min) + Math.abs(current.value.max)
  const percentOfHandle = (handleHalfWidth * 100) / (innerRef.value?.getBoundingClientRect().width || 1)
  const handleValue = (percentOfHandle / 100) * totalNumberOfValues
  if (value < minValue || value < minValue + handleValue || value > maxValue || value > (maxValue - handleValue) || handlesDistance <= RANGE_MOVEMENT_THRESHOLD) {
    moving = [closestHandle(event)]
    updateHandle(moving[0]!, value)
    emit('liveChange', makeEvent('liveChange'))
  }
  else if (index !== -1) {
    moving = [index]
  }
  activePointerId = event.pointerId
  dragHandles = moving
  dragInitialPosition = value
  dragInitialRange = [...range.value]
  document.addEventListener('pointermove', onPointerMove)
  document.addEventListener('pointerup', onPointerUp)
  document.addEventListener('pointercancel', onPointerUp)
  const pressed: [boolean, boolean] = [...pressedHandles.value]
  for (const handleIndex of moving)
    pressed[handleIndex] = true
  pressedHandles.value = pressed
  if (moving.length === 2)
    setTimeout(() => progressRef.value?.focus(), 0)
}
// RangeSlider#_getNormalizedRange
function normalizedRange(values: Range, initial: Range, moving: HandleIndex[]): Range {
  const { min, max } = current.value
  const selected = Math.abs(initial[0] - initial[1])
  const normalized: number[] = []
  for (let index = 0; index < values.length; index++) {
    normalized[index] = values[index]! < min ? min : values[index]!
    normalized[index] = values[index]! > max ? max : normalized[index]!
    if (moving.length === 2) {
      if (normalized[0] === min) {
        normalized[1] = normalized[0]! + selected
      }
      else {
        const other = Math.abs(index - 1)
        normalized[other] = normalized[index]! <= min ? normalized[index]! + selected : normalized[other]!
        normalized[other] = normalized[index]! >= max ? normalized[index]! - selected : normalized[other]!
      }
    }
  }
  return normalized as Range
}
function onPointerMove(event: PointerEvent) {
  if (event.pointerId !== activePointerId || !current.value.enabled)
    return
  event.preventDefault()
  const { min, max } = current.value
  const offset = calculateHandlePosition(event.pageX) - dragInitialPosition
  const moved = dragInitialRange.map(value => value + offset)
  let temp = normalizedRange(range.value, dragInitialRange, dragHandles)
  const equal = moved.every((value, index) => value === temp[index])
  const inBoundaries = moved.every(value => value >= min && value <= max)
  const onBoundaries = temp.includes(min) || temp.includes(max)
  if (!equal) {
    if (dragHandles.length === 1 || inBoundaries || !onBoundaries) {
      for (const handleIndex of dragHandles)
        updateHandle(handleIndex, dragInitialRange[handleIndex] + offset)
    }
    temp = normalizedRange(range.value, dragInitialRange, dragHandles)
  }
  if (range.value.some((value, index) => value !== liveChangeLastValue[index])) {
    liveChangeLastValue = [...range.value]
    emit('liveChange', makeEvent('liveChange'))
  }
  setRange(temp)
}
function onPointerUp(event: PointerEvent) {
  if (event.pointerId !== activePointerId)
    return
  activePointerId = null
  document.removeEventListener('pointermove', onPointerMove)
  document.removeEventListener('pointerup', onPointerUp)
  document.removeEventListener('pointercancel', onPointerUp)
  pressedHandles.value = [false, false]
  if (initialFocusRange[0] !== range.value[0] || initialFocusRange[1] !== range.value[1]) {
    initialFocusRange = [...range.value]
    emit('change', makeEvent('change'))
  }
  if (tooltipOpen.value)
    syncTooltipInputs()
}

function onFocusIn() {
  if (current.value.showAdvancedTooltip)
    showTooltips()
}
function onFocusOut(event: FocusEvent) {
  if (!current.value.showAdvancedTooltip)
    return
  if (containsNode(root.value, event.relatedTarget) || containsNode(tooltipPopupRef.value, event.relatedTarget))
    return
  hideTooltips()
}
function onMouseOver() {
  if (!current.value.showAdvancedTooltip)
    return
  const tooltipFocused = containsNode(tooltipPopupRef.value, document.activeElement)
  if (!tooltipOpen.value)
    showTooltips()
  else if (!tooltipFocused)
    adjustTooltipsContainer()
}
function onMouseOut(event: MouseEvent) {
  if (!current.value.showAdvancedTooltip || !tooltipPopupRef.value)
    return
  if (containsNode(root.value, document.activeElement) || containsNode(tooltipPopupRef.value, document.activeElement))
    return
  if (containsNode(root.value, event.relatedTarget) || root.value === event.relatedTarget || containsNode(tooltipPopupRef.value, event.relatedTarget))
    return
  hideTooltips()
}

// SliderTooltipContainer / SliderTooltip handlers.
function onTooltipContainerKeydown(event: KeyboardEvent) {
  if (event.key !== 'Tab' && event.key !== 'F2')
    return
  event.preventDefault()
  const index = tooltipIds.value.findIndex(tooltipId => containsNode(document.getElementById(tooltipId), event.target))
  const handleIndex = index === -1 ? 0 : tooltipIndexForHandle(index as HandleIndex)
  handleElement(handleIndex)?.focus()
}
function onTooltipContainerMouseOut(event: MouseEvent) {
  if (containsNode(root.value, document.activeElement) || containsNode(tooltipPopupRef.value, document.activeElement)
    || containsNode(root.value, event.relatedTarget) || containsNode(tooltipPopupRef.value, event.relatedTarget)) {
    return
  }
  hideTooltips()
}
function onTooltipContainerFocusOut(event: FocusEvent) {
  if (containsNode(root.value, event.relatedTarget) || containsNode(tooltipPopupRef.value, event.relatedTarget))
    return
  if (closedFromOverflow) {
    handle1.value?.focus()
    closedFromOverflow = false
  }
  hideTooltips()
}
// SliderTooltip#_validateValue -> RangeSlider#handleTooltipChange
function validateTooltipValue(tooltipIndex: HandleIndex) {
  const input = tooltipInputRefs[tooltipIndex].value
  const value = Number.parseFloat(input?.value ?? '')
  if (Number.isNaN(value) || value < current.value.min || value > current.value.max) {
    const errors: [boolean, boolean] = [...tooltipErrors.value]
    errors[tooltipIndex] = true
    tooltipErrors.value = errors
    void nextTick(positionTooltipMessage)
    return
  }
  const errors: [boolean, boolean] = [...tooltipErrors.value]
  errors[tooltipIndex] = false
  tooltipErrors.value = errors
  const swappedBefore = tooltipsSwapped.value
  const handleIndex = tooltipIndexForHandle(tooltipIndex)
  updateHandle(handleIndex, adjustRangeValue(value))
  swapTooltips()
  if (swappedBefore !== tooltipsSwapped.value)
    void nextTick(() => tooltipInputRefs[tooltipIndex].value?.focus())
  fireChangeAndLiveChange()
  syncTooltipInputs()
  adjustTooltipsContainer()
}
function onTooltipInputKeydown(event: KeyboardEvent, tooltipIndex: HandleIndex) {
  if (event.key === 'Enter') {
    validateTooltipValue(tooltipIndex)
  }
  else if (event.key === 'Escape') {
    const input = tooltipInputRefs[tooltipIndex].value
    if (input)
      input.value = String(tooltipLastValid.value[tooltipIndex])
    const errors: [boolean, boolean] = [...tooltipErrors.value]
    errors[tooltipIndex] = false
    tooltipErrors.value = errors
  }
}

let resizeObserver: ResizeObserver | undefined
function measure() {
  scaleWidth.value = tickmarksRef.value?.getBoundingClientRect().width ?? 0
  if (tooltipOpen.value && root.value) {
    tooltipPopupStyle.value = { ...tooltipPopupStyle.value, width: `${root.value.clientWidth - horizontalPadding(root.value)}px` }
    adjustTooltipsContainer()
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
  setRange(range.value)
})
watch(() => props.max, (value) => {
  current.value.max = value
  setRange(range.value)
})
watch(() => props.step, value => current.value.step = validStep(value))
watch(() => props.progress, value => current.value.progress = value)
watch(() => props.value, value => setValue(value))
watch(() => props.value2, value => setValue2(value))
watch(() => props.range, (value) => {
  if (value)
    setRange([value[0], value[1]])
})
watch(() => props.showHandleTooltip, value => current.value.showHandleTooltip = value)
watch(() => props.showAdvancedTooltip, (value) => {
  current.value.showAdvancedTooltip = value
  if (!value)
    hideTooltips()
})
watch(() => props.inputsAsTooltips, value => current.value.inputsAsTooltips = value)
watch(() => props.enableTickmarks, value => current.value.enableTickmarks = value)
watch(() => props.visible, value => current.value.visible = value)
watch(() => props.tooltip, value => current.value.tooltip = value)

function setValue(value: number) {
  if (typeof value !== 'number' || !Number.isFinite(value))
    return api
  updateRange([adjustRangeValue(value), range.value[1]])
  return api
}
function setValue2(value: number) {
  updateRange([range.value[0], adjustRangeValue(value)])
  return api
}
function setProperty(name: Ui5RangeSliderProperty, value: unknown) {
  if (name === 'value')
    return setValue(Number(value))
  if (name === 'value2')
    return setValue2(Number(value))
  if (name === 'range')
    return Array.isArray(value) ? setRange([Number(value[0]), Number(value[1])]) : api
  const next = name === 'width' || name === 'name' ? String(value ?? '') : name === 'tooltip' ? (value === null ? null : String(value)) : name === 'min' || name === 'max' ? Number(value) : name === 'step' ? validStep(Number(value)) : Boolean(value)
  Object.assign(current.value, { [name]: next })
  emit(`update:${name}` as never, next as never)
  if (name === 'min' || name === 'max')
    setRange(range.value)
  if (name === 'showAdvancedTooltip' && !next)
    hideTooltips()
  return api
}
function getProperty(name: Ui5RangeSliderProperty): unknown {
  if (name === 'value')
    return range.value[0]
  if (name === 'value2')
    return range.value[1]
  if (name === 'range')
    return [...range.value]
  return current.value[name]
}
// RangeSlider#getFocusDomRef: the focused part of the slider, else the progress bar.
function getFocusDomRef() {
  if (root.value && document.activeElement && root.value.contains(document.activeElement))
    return document.activeElement as HTMLElement
  return progressRef.value
}
function focus() {
  getFocusDomRef()?.focus()
  return api
}

api = {
  getId: () => id.value,
  getDomRef: () => root.value,
  getMetadata: () => ui5RangeSliderMetadata,
  isA: name => ui5RangeSliderMetadata.isA(name),
  getProperty,
  setProperty,
  getRange: () => [...range.value],
  setRange,
  getValue: () => range.value[0],
  setValue,
  getValue2: () => range.value[1],
  setValue2,
  getMin: () => current.value.min,
  setMin: value => setProperty('min', value),
  getMax: () => current.value.max,
  setMax: value => setProperty('max', value),
  getStep: () => current.value.step,
  setStep: value => setProperty('step', value),
  getEnabled: () => current.value.enabled,
  setEnabled: value => setProperty('enabled', value),
  getFocusDomRef,
  focus,
}
defineExpose(withUi5ControlBase(api, ui5RangeSliderMetadata, { instance: getCurrentInstance() }))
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
    <div :id="`${id}-inner`" ref="innerRef" :class="innerClasses">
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
      <div
        v-if="current.progress"
        :id="`${id}-progress`"
        ref="progressRef"
        :tabindex="current.enabled ? 0 : undefined"
        :aria-disabled="current.enabled ? undefined : 'true'"
        role="slider"
        aria-orientation="horizontal"
        :aria-valuemin="sliderToFixed(current.min)"
        :aria-valuemax="sliderToFixed(current.max)"
        :aria-valuenow="Math.abs(range[1] - range[0])"
        :aria-valuetext="rangeAnnouncement"
        :aria-labelledby="`${forwardedLabels} ${labelIds.range}`.trim()"
        :class="progressClasses"
        :style="{ left: progressBarSize.left, right: progressBarSize.right }"
      />
      <span
        v-for="item in handles"
        :id="item.id"
        :key="item.id"
        :ref="element => setHandleRef(item.index, element)"
        :data-range-val="item.position"
        :aria-labelledby="item.labelledBy"
        :aria-describedby="current.inputsAsTooltips ? inputTooltipTextId : undefined"
        :aria-keyshortcuts="current.inputsAsTooltips && current.enabled ? 'F2' : undefined"
        :aria-controls="ariaControls[item.index]"
        :title="item.title"
        :data-ui5-handle-position="item.position"
        :aria-disabled="current.enabled ? undefined : 'true'"
        role="slider"
        aria-orientation="horizontal"
        :aria-valuemin="sliderToFixed(current.min)"
        :aria-valuemax="sliderToFixed(current.max)"
        :aria-valuenow="item.valueNow"
        :aria-valuetext="item.valueText"
        :tabindex="current.enabled ? 0 : undefined"
        class="sapMSliderHandle"
        :class="{ sapMSliderHandlePressed: item.pressed, sapMSliderHandleOverlap: handlesOverlap }"
        :style="{ [handleSide]: item.left }"
      />
      <span :id="labelIds.start" aria-hidden="true" class="sapUiInvisibleText">{{ getUi5SliderMessage('RANGE_SLIDER_LEFT_HANDLE') }}</span>
      <span :id="labelIds.end" aria-hidden="true" class="sapUiInvisibleText">{{ getUi5SliderMessage('RANGE_SLIDER_RIGHT_HANDLE') }}</span>
      <span :id="labelIds.range" aria-hidden="true" class="sapUiInvisibleText">{{ getUi5SliderMessage('RANGE_SLIDER_RANGE_HANDLE') }}</span>
    </div>
    <div v-if="!current.enableTickmarks" class="sapMSliderLabels">
      <div class="sapMSliderRangeLabel">
        {{ current.min }}
      </div>
      <div class="sapMSliderRangeLabel" :style="{ width: `${maxTooltipWidth}px` }">
        {{ current.max }}
      </div>
    </div>
    <input v-if="current.name" :id="`${id}-input`" type="text" :name="current.name" :value="range[0]" :disabled="!current.enabled" class="sapMSliderInput" :start="fixedRange[0]" :end="fixedRange[1]">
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
        <div :id="`${tooltipPopupId}-container`" ref="tooltipContainerRef" class="sapMSliderTooltipContainer" :class="{ sapMSliderTooltipContainerDisabled: !current.enabled }" :style="tooltipContainerStyle">
          <slot v-if="hasCustomTooltips" name="customTooltips" />
          <template v-else>
            <div
              v-for="tooltipIndex in ([0, 1] as const)"
              :id="tooltipIds[tooltipIndex]"
              :key="tooltipIndex"
              class="sapMSliderTooltip"
              :class="{ sapMSliderTooltipNonEditableWrapper: !current.inputsAsTooltips, sapMSliderTooltipErrorState: tooltipErrors[tooltipIndex] }"
              :style="{ width: `${maxTooltipWidth}px` }"
            >
              <input
                :id="`${tooltipIds[tooltipIndex]}-input`"
                :ref="element => setTooltipInputRef(tooltipIndex, element)"
                class="sapMSliderTooltipInput"
                :class="{ sapMSliderTooltipNonEditable: !current.inputsAsTooltips, sapMSliderTooltipNotEditable: !current.inputsAsTooltips }"
                :aria-label="getUi5SliderMessage('SLIDER_INPUT_LABEL')"
                :aria-invalid="tooltipErrors[tooltipIndex] ? 'true' : undefined"
                :aria-errormessage="tooltipErrors[tooltipIndex] ? `${tooltipIds[tooltipIndex]}-message` : undefined"
                tabindex="-1"
                :value="tooltipValues[tooltipIndex]"
                type="number"
                :step="current.step"
                @keydown="onTooltipInputKeydown($event, tooltipIndex)"
                @focusout="validateTooltipValue(tooltipIndex)"
              >
            </div>
          </template>
        </div>
      </div>
      <template v-for="tooltipIndex in ([0, 1] as const)" :key="`message-${tooltipIndex}`">
        <div v-if="tooltipErrors[tooltipIndex]" :id="`${tooltipIds[tooltipIndex]}-message`" class="sapMValueStateMessage sapMValueStateMessageError sapMValueStateMessageBottom" :style="tooltipMessageStyle" role="presentation">
          <div class="sapMFT">
            {{ tooltipErrorMessage }}
          </div>
        </div>
      </template>
    </Teleport>
  </div>
  <span v-else :id="`sap-ui-invisible-${id}`" :data-sap-ui="`sap-ui-invisible-${id}`" class="sapUiHiddenPlaceholder" aria-hidden="true" />
</template>
