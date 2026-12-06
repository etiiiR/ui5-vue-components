import type { Ui5InteractiveLineChartPoint } from '../ui5MicroChart'
import type { MicroChartMark } from './ui5MicroChartGeometry'
import { finite, lineMarks, markLine, markRect, microChartAxis, microChartColor, microChartDomain, microChartTrack, sectorMark } from './ui5MicroChartGeometry'

export interface InteractiveMicroChartEntry<Item extends Ui5InteractiveLineChartPoint = Ui5InteractiveLineChartPoint> {
  key: string
  item: Item
  value: number
}
export type InteractiveMicroChartKind = 'bar' | 'donut' | 'line'

export function interactiveMicroChartEntries<Item extends Ui5InteractiveLineChartPoint>(items: readonly Item[], kind: InteractiveMicroChartKind): InteractiveMicroChartEntry<Item>[] {
  const keys = new Set<string>()
  return items.flatMap((item, index) => {
    if (!finite(item.value) || (kind === 'donut' && item.value < 0))
      return []
    let key = item.key ?? String(index)
    if (keys.has(key))
      key = `${key}:${index}`
    while (keys.has(key))
      key += ':'
    keys.add(key)
    return [{ key, item, value: item.value }]
  })
}

interface InteractiveMarks {
  width: number
  height: number
  base: MicroChartMark[]
  groups: Record<string, MicroChartMark[]>
  colors: Record<string, string>
}

export function interactiveMicroChartMarks(entries: readonly InteractiveMicroChartEntry[], kind: InteractiveMicroChartKind, options: {
  min?: number
  max?: number
  precedingPoint?: number
  succeedingPoint?: number
  filled?: boolean
}): InteractiveMarks {
  const colors = Object.fromEntries(entries.map(({ key, item }, index) => [key, microChartColor(item.color, index)]))
  const groups: Record<string, MicroChartMark[]> = Object.create(null)
  const values = entries.map(entry => entry.value)
  if (kind === 'bar') {
    const domain = microChartDomain(values, options.min, options.max, true)
    const x = (value: number) => 2 + domain.map(value) * 236
    for (const entry of entries) {
      groups[entry.key] = [
        markRect(2, 4, 238, 16, microChartTrack),
        markRect(x(0), 4, x(entry.value), 16, colors[entry.key]!),
        ...(domain.start < 0 && domain.end > 0 ? [markLine(x(0), 2, x(0), 18, microChartAxis)] : []),
      ]
    }
    return { width: 240, height: 20, groups, base: [], colors }
  }

  if (kind === 'donut') {
    const radius = options.filled ? 38.5 : 33
    const thickness = options.filled ? undefined : 11
    const max = values.reduce((result, value) => Math.max(result, value), 1)
    const total = values.reduce((sum, value) => sum + value / max, 0)
    let start = 0
    for (const entry of entries) {
      const end = Math.min(1, start + (total ? entry.value / max / total : 0))
      const arc = sectorMark(44, 44, radius, start, end, colors[entry.key]!, thickness)
      groups[entry.key] = arc ? [arc] : []
      start = end
    }
    return { width: 88, height: 88, groups, base: [sectorMark(44, 44, radius, 0, 1, microChartTrack, thickness)!], colors }
  }

  const prev = options.precedingPoint
  const next = options.succeedingPoint
  const points = [
    ...(finite(prev) ? [{ x: -0.55, y: prev, exterior: true }] : []),
    ...entries.map((entry, index) => ({ x: index, y: entry.value, exterior: false })),
    ...(finite(next) ? [{ x: entries.length - 0.45, y: next, exterior: true }] : []),
  ]
  const xDomain = microChartDomain(points.map(point => point.x))
  const yDomain = microChartDomain(points.map(point => point.y), options.min, options.max)
  const x = (value: number) => 12 + xDomain.map(value) * 216
  const y = (value: number) => 58 - yDomain.map(value) * 52
  const plot = lineMarks(points.filter(point => !point.exterior), point => ({ x: x(point.x), y: y(point.y) }), { color: microChartAxis })
  const first = entries[0]
  const last = entries.at(-1)
  if (finite(prev) && first)
    plot.push(markLine(x(-0.55), y(prev), x(0), y(first.value), microChartAxis, '3 3'))
  if (finite(next) && last)
    plot.push(markLine(x(entries.length - 1), y(last.value), x(entries.length - 0.45), y(next), microChartAxis, '3 3'))
  entries.forEach((entry, index) => {
    groups[entry.key] = [
      { kind: 'circle', x: x(index), y: y(entry.value), radius: 9, fill: 'transparent' },
      { kind: 'circle', x: x(index), y: y(entry.value), radius: 4, fill: colors[entry.key]! },
    ]
  })
  return { width: 240, height: 64, groups, base: plot, colors }
}
