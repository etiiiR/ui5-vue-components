import type { Ui5MicroChartColor, Ui5MicroChartPoint } from '../ui5MicroChart'

const semanticColors: Readonly<Record<string, string>> = {
  Good: 'var(--sapPositiveColor, #256f3a)',
  Error: 'var(--sapNegativeColor, #aa0808)',
  Critical: 'var(--sapCriticalColor, #e76500)',
  Neutral: 'var(--sapNeutralColor, #788fa6)',
  Information: 'var(--sapInformativeColor, #0070f2)',
  None: 'var(--sapNeutralColor, #788fa6)',
}
export const microChartTrack = 'var(--sapNeutralBackground, #eaecee)'
export const microChartAxis = 'var(--sapContent_LabelColor, #556b82)'

export function microChartColor(color?: Ui5MicroChartColor, index?: number): string {
  if (color)
    return Object.hasOwn(semanticColors, color) ? semanticColors[color]! : color
  if (index !== undefined)
    return `var(--sapChart_OrderedColor_${index % 11 + 1}, ${['#1973c6', '#5376bc', '#2f8878', '#9564a4'][index % 4]})`
  return semanticColors.Neutral!
}

export interface MicroChartText {
  text: string
  color?: string
}
export type MicroChartMark
  = | { kind: 'rect', x: number, y: number, width: number, height: number, fill: string, opacity?: number, radius?: number }
    | { kind: 'line', x1: number, y1: number, x2: number, y2: number, stroke: string, width?: number, dash?: string }
    | { kind: 'path', d: string, fill: string, stroke?: string, width?: number, dash?: string, opacity?: number }
    | { kind: 'circle', x: number, y: number, radius: number, fill: string, stroke?: string }

export interface MicroChartScene {
  summary: string[]
  marks: MicroChartMark[]
  top?: readonly (MicroChartText | undefined)[]
  bottom?: readonly (MicroChartText | undefined)[]
  rows?: readonly { label?: string, value?: string, marks: MicroChartMark[] }[]
  height?: number
  width?: number
}

export function finite(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value)
}

export function numberText(value: number, locale: string, precision = 2) {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: finite(precision) ? Math.min(20, Math.max(0, Math.trunc(precision))) : 2 }).format(value)
}
export function percentageText(ratio: number, locale: string, precision = 1) {
  const maximumFractionDigits = finite(precision) ? Math.min(20, Math.max(0, Math.trunc(precision))) : 1
  return new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits }).format(ratio)
}

export function clamp(value: number, min = 0, max = 1) {
  return Math.min(max, Math.max(min, value))
}

export function microChartDomain(data: readonly number[], min?: number, max?: number, zero = false) {
  const low = data.reduce((value, item) => Math.min(value, item), zero || !data.length ? 0 : Infinity)
  const high = data.reduce((value, item) => Math.max(value, item), zero || !data.length ? 0 : -Infinity)
  const start = finite(min) ? min : low
  const end = finite(max) ? max : high
  const base = Math.min(start, end)
  const maxValue = Math.max(start, end)
  const span = maxValue - base
  return {
    start: base,
    end: maxValue,
    map(value: number) {
      if (!span)
        return 0.5
      // Normalize first to keep interpolation finite for extreme values crossing zero.
      if (!Number.isFinite(span))
        return clamp((value / 2 - base / 2) / (maxValue / 2 - base / 2))
      return clamp((value - base) / span)
    },
  }
}

export function markRect(x1: number, y1: number, x2: number, y2: number, fill: string, opacity?: number): MicroChartMark {
  return { kind: 'rect', x: Math.min(x1, x2), y: Math.min(y1, y2), width: Math.abs(x2 - x1), height: Math.abs(y2 - y1), fill, opacity, radius: 1.5 }
}
export function markLine(x1: number, y1: number, x2: number, y2: number, stroke = microChartAxis, dash?: string, width = 1): MicroChartMark {
  return { kind: 'line', x1, y1, x2, y2, stroke, dash, width }
}

interface Coordinate {
  x: number
  y: number
}
export function lineMarks(points: readonly Ui5MicroChartPoint[], project: (point: Coordinate) => Coordinate, options: {
  color: string
  showPoints?: boolean
  dash?: string
  fillBaseline?: number
}): MicroChartMark[] {
  const segments: Coordinate[][] = []
  let line: Coordinate[] = []
  for (const point of points) {
    if (finite(point.x) && finite(point.y)) {
      line.push(project({ x: point.x, y: point.y }))
    }
    else if (line.length) {
      segments.push(line)
      line = []
    }
  }
  if (line.length)
    segments.push(line)
  return segments.flatMap((points) => {
    const marks: MicroChartMark[] = []
    const path = points.map(({ x, y }, index) => `${index ? 'L' : 'M'} ${x} ${y}`).join(' ')
    const first = points[0]!
    const last = points.at(-1)!
    if (points.length > 1) {
      if (options.fillBaseline !== undefined) {
        marks.push({ kind: 'path', d: `${path} L ${last.x} ${options.fillBaseline} L ${first.x} ${options.fillBaseline} Z`, fill: options.color, opacity: 0.22 })
      }
      marks.push({ kind: 'path', d: path, fill: 'none', stroke: options.color, width: 2, dash: options.dash })
    }
    if (points.length === 1 || options.showPoints) {
      marks.push(...points.map(({ x, y }) => ({ kind: 'circle' as const, x, y, radius: 2.8, fill: options.color })))
    }
    return marks
  })
}

export function sectorMark(x: number, y: number, radius: number, start: number, end: number, color: string, thickness?: number): MicroChartMark | undefined {
  const fraction = end - start
  if (fraction <= 0)
    return
  const point = (angle: number) => [
    x + radius * Math.sin(angle * Math.PI * 2),
    y - radius * Math.cos(angle * Math.PI * 2),
  ].join(' ')
  if (fraction >= 0.999999) {
    const full = `M ${point(start)} A ${radius} ${radius} 0 0 1 ${point(start + 0.5)} A ${radius} ${radius} 0 0 1 ${point(end)}`
    return { kind: 'path', d: `${full} Z`, fill: thickness ? 'none' : color, stroke: thickness ? color : undefined, width: thickness }
  }
  const arc = `${point(start)} A ${radius} ${radius} 0 ${fraction > 0.5 ? 1 : 0} 1 ${point(end)}`
  return thickness
    ? { kind: 'path', d: `M ${arc}`, fill: 'none', stroke: color, width: thickness }
    : { kind: 'path', d: `M ${x} ${y} L ${arc} Z`, fill: color }
}
