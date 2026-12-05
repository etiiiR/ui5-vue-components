import { ui5ColorNames } from './ui5ColorNames'

export type Ui5ColorPickerMode = 'HSV' | 'HSL'
export type Ui5ColorPickerDisplayMode = 'Default' | 'Large' | 'Simplified'

export interface Ui5ColorPickerProps {
  id?: string
  colorString?: string | null
  mode?: Ui5ColorPickerMode
  displayMode?: Ui5ColorPickerDisplayMode
}

export interface Ui5ColorPickerChangeEvent {
  r: number
  g: number
  b: number
  h: number
  s: number
  v: number
  l: number
  /** The alpha value 0-1. */
  alpha: number
  hex: string
  formatHSL: boolean
  colorString: string
}

export interface Ui5ColorPickerPopoverProps extends Ui5ColorPickerProps {
  open?: boolean
  /** The opener element. */
  openBy?: HTMLElement | null
}

export interface Ui5ColorPickerPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getRGB: () => { r: number, g: number, b: number }
  isColor: (colorString: string) => boolean
}

export interface Ui5ColorState {
  r: number
  g: number
  b: number
  h: number
  s: number
  l: number
  v: number
  a: number
  oldA: number
  hex: string
  old: string
  formatHSL?: boolean
}

function clamp(value: number, min: number, max: number) {
  return Math.min(Math.max(Number.isNaN(value) ? 0 : value, min), max)
}

/** ColorPicker#_calculateRGB (HSV) */
export function ui5HsvToRgb(hue: number, sat: number, val: number) {
  const h = (hue % 360) / 60
  const s = sat / 100
  const v = val / 100
  const c = v * s
  const x = c * (1 - Math.abs((h % 2) - 1))
  const m = v - c
  const [r, g, b] = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][Math.floor(h)] ?? [0, 0, 0]
  return { r: Math.floor((r + m) * 255), g: Math.floor((g + m) * 255), b: Math.floor((b + m) * 255) }
}

/** ColorPicker#_calculateRGBAdvanced (HSL) */
export function ui5HslToRgb(hueValue: number, satValue: number, litValue: number) {
  const hue = clamp(hueValue, 0, 360) % 360
  const sat = satValue > 100 ? 1 : satValue < 0 ? 0 : satValue / 100
  const lit = litValue > 100 ? 1 : litValue < 0 ? 0 : litValue / 100
  const d = sat * (1 - Math.abs(2 * lit - 1))
  const m = 255 * (lit - 0.5 * d)
  const x = d * (1 - Math.abs((hue / 60) % 2 - 1))
  const mx = m + 255 * x
  const md = m + 255 * d
  const channels = [[md, mx, m], [mx, md, m], [m, md, mx], [m, mx, md], [mx, m, md], [md, m, mx]][Math.floor(hue / 60)] ?? [0, 0, 0]
  return { r: Math.round(channels[0]!), g: Math.round(channels[1]!), b: Math.round(channels[2]!) }
}

/** ColorPicker#_calculateHEX (no #) */
export function ui5RgbToHex(r: number, g: number, b: number) {
  return [r, g, b].map(value => value.toString(16).padStart(2, '0')).join('').toLowerCase()
}

/** ColorPicker#_calculateHSV */
export function ui5RgbToHsv(r: number, g: number, b: number) {
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const delta = max - min
  const v = Math.round(max * 100 / 255)
  let s = max === 0 ? 0 : 100 * delta / max
  let h = 0
  if (s === 0)
    h = 0
  else if (r === max)
    h = 60 * (g - b) / delta
  else if (g === max)
    h = 120 + 60 * (b - r) / delta
  else if (b === max)
    h = 240 + 60 * (r - g) / delta
  if (h < 0)
    h += 359.9
  h = Math.round(h)
  s = Math.round(s)
  return { h, s, v }
}

/** ColorPicker#_calculateHSL (the hue stays 360 when it already is and the result is 0) */
export function ui5RgbToHsl(r: number, g: number, b: number, previousHue = 0) {
  const max = Math.max(r, g, b)
  const min = Math.min(r, g, b)
  const d = (max - min) / 255
  let lit = (max + min) / 510
  const denominator = 1 - Math.abs(2 * lit - 1)
  const lVal = lit === 0 ? 0 : d / denominator
  let sat = denominator !== 0 ? lVal : 0
  let hue = 0
  lit = Math.round(lit * 100)
  sat = Math.round(sat * 100)
  if (!(lit === 0 || sat === 0 || r + g + b === 765)) {
    const c = max - min
    if (max === r)
      hue = ((g - b) / c) % 6
    if (max === g)
      hue = (b - r) / c + 2
    if (max === b)
      hue = (r - g) / c + 4
    if (c === 0)
      hue = 0
    hue *= 60
    if (hue < 0)
      hue += 360
  }
  return { h: hue !== 0 || previousHue !== 360 ? Math.round(hue) : previousHue, s: sat, l: lit }
}

/** ColorPicker#_getValueInRange */
export function ui5ColorValueInRange(value: number, min: number, max: number) {
  return clamp(value, min, max)
}

/** The ColorPicker color object with its parsing, conversion and event semantics. */
export class Ui5ColorModel {
  color: Ui5ColorState = { r: 255, g: 255, b: 255, h: 0, s: 0, l: 100, v: 100, a: 1, oldA: 1, hex: '#ffffff', old: '#ffffff' }

  constructor(public mode: Ui5ColorPickerMode = 'HSV') {}

  get hslMode() {
    return this.mode === 'HSL'
  }

  /** ColorPicker#_processHexChanges */
  processHex(hexValue: string) {
    const c = this.color
    c.r = Number.parseInt(hexValue.slice(0, 2), 16)
    c.g = Number.parseInt(hexValue.slice(2, 4), 16)
    c.b = Number.parseInt(hexValue.slice(4, 6), 16)
    if (this.hslMode)
      Object.assign(c, ui5RgbToHsl(c.r, c.g, c.b, c.h))
    else Object.assign(c, ui5RgbToHsv(c.r, c.g, c.b))
    c.hex = `#${hexValue.toLowerCase()}`
  }

  /** ColorPicker#_processRGBChanges: the red / green / blue input fields. */
  processRgb(r: number, g: number, b: number) {
    const c = this.color
    const red = Math.round(r)
    const green = Math.round(g)
    const blue = Math.round(b)
    const pureWhite = red + green + blue === 765
    if (this.hslMode) {
      Object.assign(c, ui5RgbToHsl(red, green, blue, c.h))
    }
    else if (!pureWhite) {
      Object.assign(c, ui5RgbToHsv(red, green, blue))
    }
    c.r = red
    c.g = green
    c.b = blue
    c.hex = `#${ui5RgbToHex(red, green, blue)}`
  }

  /** ColorPicker#_processHSVChanges / #_processHSLChanges: the hue / saturation / value (lightness) input fields. */
  processHsx(h: number, s: number, x: number) {
    const c = this.color
    const hue = this.hslMode && h > 360 ? h % 360 : h
    const rgb = this.hslMode ? ui5HslToRgb(hue, s, x) : ui5HsvToRgb(hue, s, x)
    c.r = rgb.r
    c.g = rgb.g
    c.b = rgb.b
    c.hex = `#${ui5RgbToHex(c.r, c.g, c.b)}`
    c.h = hue
    c.s = s
    if (this.hslMode)
      c.l = x
    else c.v = x
  }

  /** ColorPicker#_handleAlphaValueChange / #_updateAlphaValue */
  setAlpha(alpha: number) {
    this.color.a = clamp(alpha, 0, 1)
  }

  /** ColorPicker#_parseColorString: false when the string is no color; checkOnly does not change the state. */
  parse(input: string, checkOnly = false): boolean {
    const c = this.color
    let value = input
    if (value.startsWith('#'))
      value = value.slice(1)
    value = value.trim().toLowerCase()
    const named = ui5ColorNames[value]
    if (named) {
      if (checkOnly)
        return true
      let hex = named
      if (hex.length === 8) {
        c.a = c.oldA = Number((Number.parseInt(hex.slice(6, 8), 16) / 255).toFixed(2))
        hex = hex.slice(0, 6)
      }
      this.processHex(hex)
      c.old = c.hex
      if (this.hslMode)
        c.formatHSL = false
      return true
    }
    if (/^(?:[\da-f]{3}|[\da-f]{6})$/i.test(value)) {
      if (checkOnly)
        return true
      const hex = value.length === 3 ? [...value].map(ch => ch + ch).join('') : value
      this.processHex(hex)
      c.old = c.hex
      if (this.hslMode)
        c.formatHSL = false
      return true
    }
    if (value.startsWith('rgb'))
      return this.parseRgb(value, checkOnly)
    if (this.hslMode)
      return this.parseHsl(value, checkOnly)
    if (value.startsWith('hsv'))
      return this.parseHsv(value, checkOnly)
    return false
  }

  private parseRgb(value: string, checkOnly: boolean) {
    const c = this.color
    const rgba = value.startsWith('rgba')
    const channel = '(?:\\d{1,2}|1\\d{2}|2[0-4]\\d|25[0-5])'
    const re = rgba
      ? new RegExp(`^(?:${channel},){3}(?:0|0\\.\\d+|\\.\\d+|1)$`)
      : new RegExp(`^(?:${channel},){2}${channel}$`)
    const body = value.slice(rgba ? 4 : 3).replace('(', '').replace(')', '').split(' ').join('')
    if (re.test(body)) {
      if (checkOnly)
        return true
      const parts = body.split(',')
      this.processHex(ui5RgbToHex(Number.parseInt(parts[0]!), Number.parseInt(parts[1]!), Number.parseInt(parts[2]!)))
      c.old = c.hex
      if (rgba)
        c.a = c.oldA = Number.parseFloat(parts[3]!)
      return true
    }
    if (this.hslMode)
      c.formatHSL = false
    return false
  }

  private parseHsv(value: string, checkOnly: boolean) {
    const re = /^(?:\d{1,2}|[12]\d{2}|3[0-5]\d|360),(?:\d{1,2}|100),(?:\d{1,2}|100)$/
    const body = value.slice(3).replace('(', '').replace(')', '').split(' ').join('')
    if (!re.test(body))
      return false
    if (checkOnly)
      return true
    const [h, s, v] = body.split(',').map(part => Number.parseInt(part))
    const rgb = ui5HsvToRgb(h!, s!, v!)
    const c = this.color
    Object.assign(c, rgb, { h, s, v, hex: `#${ui5RgbToHex(rgb.r, rgb.g, rgb.b)}` })
    c.old = c.hex
    return true
  }

  private parseHsl(value: string, checkOnly: boolean) {
    const start = value.slice(0, 4)
    const hsla = start === 'hsla'
    if (!hsla && start !== 'hsl(')
      return false
    const parts = value.slice(hsla ? 4 : 3).replace('(', '').replace(')', '').split(' ').join('').split(',')
    const h = Number.parseInt(parts[0]!)
    let s = Number.parseFloat(parts[1]!)
    let l = Number.parseFloat(parts[2]!)
    let a = 1
    if (hsla)
      a = Number.parseFloat(parts[3]!)
    else if (parts[3] && Number.parseFloat(parts[3]) >= 0)
      return false
    s = s < 1 && s > 0 ? s * 100 : s
    l = l < 1 && l > 0 ? l * 100 : l
    if (!(h >= 0 && h <= 360 && s >= 0 && s <= 100 && l >= 0 && l <= 100 && a >= 0 && a <= 1))
      return false
    if (checkOnly)
      return true
    // SAPUI5 passes (hue, saturation, lightness) to _calculateRGB, which delegates to the HSL formula in HSL mode.
    const rgb = ui5HslToRgb(h, s, l)
    const c = this.color
    Object.assign(c, rgb, { h, s, l, hex: `#${ui5RgbToHex(rgb.r, rgb.g, rgb.b)}`, a, oldA: a, formatHSL: true })
    c.old = c.hex
    return true
  }

  /** ColorPicker#_getCSSColorString */
  cssString() {
    const c = this.color
    if (c.formatHSL)
      return c.a < 1 ? `hsla(${c.h},${c.s}%,${c.l}%, ${c.a})` : `hsl(${c.h},${c.s}%,${c.l}%)`
    return c.a < 1 ? `rgba(${c.r},${c.g},${c.b}, ${c.a})` : `rgb(${c.r},${c.g},${c.b})`
  }

  /** The parameters of the change and liveChange events (#_updateColorStringProperty). */
  eventParameters(): Ui5ColorPickerChangeEvent {
    const c = this.color
    return { r: c.r, g: c.g, b: c.b, h: c.h, s: c.s, v: c.v, l: c.l, alpha: c.a, hex: c.hex, formatHSL: !!c.formatHSL, colorString: this.cssString() }
  }
}

/**
 * sap/ui/unified/img/ColorPicker/Alphaslider_BG.png (OpenUI5 1.153, Apache-2.0): the 10x10 checkerboard behind the alpha
 * slider gradient (ColorPicker#_updateAlphaBackground).
 */
export const ui5ColorPickerAlphaSliderBackground = 'data:image/png;base64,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'
