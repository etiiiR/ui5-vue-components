/** Shared SAPUI5 1.153 sap.m.Slider / sap.m.RangeSlider logic (SliderUtilities, SliderRenderer tickmarks, ResponsiveScale). */

// SliderUtilities.CONSTANTS
export const SLIDER_CONSTANTS = {
  CHARACTER_WIDTH_PX: 8,
  F2_KEYCODE: 113,
  RANGE_MOVEMENT_THRESHOLD: 32,
  SLIDER_SIDE_PADDING: 17,
  TOOLTIP_SIDE_PADDING: 8,
  HANDLE_HALF_WIDTH: 16,
  TOOLTIP_BORDER: 1,
  FOLLOW_OF_TOLERANCE: 24,
  TICKMARKS_MAX_POSSIBLE: 101,
  TICKMARKS_MIN_SIZE_SMALL: 8,
  TICKMARKS_MIN_SIZE_WITH_LABEL: 80,
} as const

/** Slider#getDecimalPrecisionOfNumber */
export function getDecimalPrecisionOfNumber(value: number) {
  if (Math.floor(value) === value)
    return 0
  const text = value.toString()
  const dot = text.indexOf('.')
  const exponent = text.indexOf('e-')
  if (exponent !== -1) {
    const power = +text.slice(exponent + 2)
    return dot !== -1 ? power + text.slice(dot + 1, exponent).length : power
  }
  return dot !== -1 ? text.length - dot - 1 : 0
}

/** Slider#toFixed */
export function sliderToFixed(value: number, digits = getDecimalPrecisionOfNumber(value)) {
  return `${value.toFixed(Math.min(20, Math.max(0, digits)))}`
}

/** SliderUtilities.getPercentOfValue */
export function getPercentOfValue(value: number, min: number, max: number) {
  return ((value - min) / (max - min)) * 100
}

/** Slider#_getMaxTooltipWidth */
export function getMaxTooltipWidth(min: number, max: number, step: number) {
  const range = [Math.abs(min), Math.abs(max)] as const
  const largest = range[0] > range[1] ? range[0] : range[1]
  return (largest.toString().length + getDecimalPrecisionOfNumber(step) + 1) * SLIDER_CONSTANTS.CHARACTER_WIDTH_PX
}

export interface Ui5SliderTickmarkItem { key: string, label?: string, left?: string, width?: string, active?: string }

export interface Ui5SliderTickmarkOptions {
  min: number
  max: number
  step: number
  tickmarksBetweenLabels: number
  formatLabel: (value: string) => string
  isActive: (index: number, count: number) => boolean
  firstActive: boolean
  lastActive: boolean
}

/** SliderRenderer#renderTickmarks with sap.m.ResponsiveScale#calcNumberOfTickmarks. */
export function buildSliderTickmarks(options: Ui5SliderTickmarkOptions): Ui5SliderTickmarkItem[] {
  const { min, max, step, tickmarksBetweenLabels } = options
  const size = Math.abs(min - max)
  let count = Math.floor(size / step) + 1
  if (count > SLIDER_CONSTANTS.TICKMARKS_MAX_POSSIBLE) {
    const maxPossible = count - 1
    let tickmarksCount: number = SLIDER_CONSTANTS.TICKMARKS_MAX_POSSIBLE
    while (tickmarksCount > 1 && (maxPossible / tickmarksCount) % 1 !== 0)
      tickmarksCount--
    count = tickmarksCount
  }
  count = Math.floor(count)
  const distance = getPercentOfValue(min + Math.ceil(Math.floor(size / step) / count) * step, min, max)
  const valueOfPercent = (percent: number) => Number(sliderToFixed((percent * (max - min) / 100) + min, getDecimalPrecisionOfNumber(step)))
  const label = (value: number, key: string): Ui5SliderTickmarkItem => ({
    key,
    left: `${getPercentOfValue(value, min, max)}%`,
    label: options.formatLabel(sliderToFixed(value, getDecimalPrecisionOfNumber(step))),
  })
  const items: Ui5SliderTickmarkItem[] = [label(min, 'label-min'), { key: 'tick-0', width: `${distance}%`, active: String(options.firstActive) }]
  for (let index = 1; index < count - 1; index++) {
    if (tickmarksBetweenLabels && index % tickmarksBetweenLabels === 0)
      items.push(label(valueOfPercent(index * distance), `label-${index}`))
    items.push({ key: `tick-${index}`, width: `${distance}%`, active: String(options.isActive(index, count)) })
  }
  items.push(label(max, 'label-max'), { key: 'tick-last', width: '0', active: String(options.lastActive) })
  return items
}

/** ResponsiveScale#getHiddenTickmarksLabels */
export function getHiddenTickmarksLabels(totalLabels: number, offsetLeftPx: number) {
  const hidden: boolean[] = Array.from({ length: totalLabels })
  let start = Math.ceil(1 / (offsetLeftPx / SLIDER_CONSTANTS.TICKMARKS_MIN_SIZE_WITH_LABEL))
  if (start === 1)
    return hidden
  start--
  start |= start >> 1
  start |= start >> 2
  start |= start >> 4
  start |= start >> 8
  start |= start >> 16
  start++
  start = start >> 1
  let jump = start << 1
  while (start) {
    let position = start
    while (position < ((totalLabels / 2) + jump)) {
      hidden[position] = true
      hidden[totalLabels - position - 1] = true
      position += jump
    }
    start = start >> 1
    jump = start << 1
  }
  return hidden
}

/** ResponsiveScale#handleResize as per-item inline styles, keyed by tickmark item key. */
export function buildSliderTickmarkLayout(items: Ui5SliderTickmarkItem[], scaleWidth: number) {
  const styles = new Map<string, Record<string, string>>()
  if (!items.length || !scaleWidth)
    return styles
  const ticks = items.filter(item => item.label === undefined)
  const labels = items.filter(item => item.label !== undefined)
  const showTickmarks = (scaleWidth / ticks.length) >= SLIDER_CONSTANTS.TICKMARKS_MIN_SIZE_SMALL
  if (!showTickmarks) {
    for (const tick of ticks)
      styles.set(tick.key, { visibility: 'hidden' })
  }
  const offsetLeftPx = scaleWidth * Number.parseFloat(labels[1]?.left ?? '0') / 100
  const hidden = getHiddenTickmarksLabels(labels.length, offsetLeftPx)
  labels.forEach((labelItem, index) => {
    const position = items.indexOf(labelItem)
    const sibling = items[position + 1] ?? items[position - 1]
    const hide = Boolean(hidden[index]) && !showTickmarks
    if (hide)
      styles.set(labelItem.key, { display: 'none' })
    if (sibling && sibling.label === undefined) {
      if (hide)
        styles.set(sibling.key, { visibility: 'hidden' })
      else
        styles.delete(sibling.key)
    }
  })
  return styles
}

/** Popup z-index: above every positioned ancestor, at least SAP's initial popup level. */
export function sliderPopupZIndex(element: Element | null) {
  let highest = 0
  for (let parent = element; parent && parent !== document.body; parent = parent.parentElement) {
    const zIndex = Number.parseInt(window.getComputedStyle(parent).zIndex, 10)
    if (Number.isFinite(zIndex))
      highest = Math.max(highest, zIndex)
  }
  return Math.max(10, highest + 1)
}

/** SliderUtilities.getElementScrollableParent */
export function getSliderScrollableParent(element: HTMLElement | null): HTMLElement {
  if (!element)
    return document.body
  return element.scrollHeight >= element.clientHeight ? element : getSliderScrollableParent(element.parentElement)
}

/** SliderUtilities.isScrolledIntoView */
export function isSliderScrolledIntoView(element: HTMLElement, container: HTMLElement) {
  const containerBox = container.getBoundingClientRect()
  const top = element.getBoundingClientRect().top
  const tolerance = SLIDER_CONSTANTS.FOLLOW_OF_TOLERANCE
  return !((containerBox.top - tolerance) > top || (containerBox.top + containerBox.height - tolerance) < top)
}

export function horizontalPadding(element: HTMLElement) {
  const style = window.getComputedStyle(element)
  return Number.parseFloat(style.paddingLeft) + Number.parseFloat(style.paddingRight)
}

export function containsNode(container: Element | null, node: EventTarget | null) {
  return Boolean(container && node instanceof Node && container !== node && container.contains(node))
}
