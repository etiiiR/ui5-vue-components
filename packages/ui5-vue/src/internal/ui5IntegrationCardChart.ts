import type { Ui5CardExtension, Ui5CardModels } from '../ui5IntegrationCard'
import { getUi5CardValue, resolveUi5CardBinding } from '../ui5IntegrationCard'

interface ChartField {
  name: string
  value: unknown
  displayValue: unknown
}

interface ChartPoint {
  label: string
  /** The category (x) part of the label, without the time. */
  category: string
  /** The second category axis of a heatmap. */
  row: string
  colorGroup: string
  time: number | null
  waterfallType: string
  values: Array<number | null>
}

const aliases: Record<string, string> = {
  stackedbar: 'stacked_bar',
  stackedcolumn: 'stacked_column',
}

function record(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
}

function records(value: unknown) {
  return Array.isArray(value) ? value.map(record) : []
}

function text(value: unknown) {
  return typeof value === 'string' || typeof value === 'number' ? String(value) : ''
}

function fields(content: Record<string, unknown>, kind: 'Measure' | 'Dimension', role?: string, fallback = true): ChartField[] {
  const definitions = records(content[kind === 'Measure' ? 'measures' : 'dimensions'])
    .map(field => ({ name: text(field.name ?? field.label), value: field.value, displayValue: field.displayValue }))
  const feeds = records(content.feeds).filter(feed => feed.type === kind)
  const roleFeeds = role && feeds.filter(feed => feed.uid === role)
  if (role && !fallback && !roleFeeds?.length)
    return []
  const selectedFeeds = roleFeeds && roleFeeds.length ? roleFeeds : feeds
  const names = new Set(selectedFeeds.flatMap(feed => Array.isArray(feed.values) ? feed.values : []))
  return names.size
    ? [...names].flatMap(name => definitions.filter(field => field.name === name))
    : definitions
}

type ChartAxis = 0 | 1
/** A bullet chart draws its forecast behind the actual bar and its target as a tick across it. */
type ChartShape = 'bar' | 'line' | 'target' | 'forecast'
type BulletRole = 'forecastValues' | 'actualValues' | 'additionalValues' | 'targetValues'
const bulletRoles: readonly BulletRole[] = ['forecastValues', 'actualValues', 'additionalValues', 'targetValues']

function chartTime(value: unknown) {
  const encoded = typeof value === 'string' ? /^\/Date\((-?\d+)(?:[+-]\d{4})?\)\/$/.exec(value) : undefined
  const valueOf = encoded ? Number(encoded[1]) : value
  const time = valueOf instanceof Date
    ? valueOf.getTime()
    : typeof valueOf === 'number' || typeof valueOf === 'string' ? new Date(valueOf).getTime() : NaN
  return Number.isFinite(time) ? time : null
}

function timeLabel(time: number) {
  const iso = new Date(time).toISOString()
  return iso.endsWith('T00:00:00.000Z') ? iso.slice(0, 10) : iso.slice(0, 16).replace('T', ' ')
}

export function isTimeChart(type: string) {
  return type.startsWith('timeseries_') || type.startsWith('dual_timeseries_') || type === 'time_bubble' || type === 'time_bullet'
}

/** Rows in the order a time axis reads them: by time, without the rows whose time is not a date. */
function timeOrder(points: readonly ChartPoint[], timed: boolean) {
  const order = points.map((point, index) => ({ point, index })).filter(({ point }) => !timed || point.time !== null)
  if (timed)
    order.sort((a, b) => a.point.time! - b.point.time!)
  return order
}

export function integrationCardChart(
  content: Record<string, unknown>,
  data: readonly unknown[],
  models: Ui5CardModels,
  formatters?: Ui5CardExtension['formatters'],
) {
  const bind = (value: unknown, data?: unknown) => resolveUi5CardBinding(value, { ...models, data }, formatters)
  const configuredType = text(bind(content.chartType)).toLowerCase().replace(/^info\//, '') || 'bar'
  const type = Object.hasOwn(aliases, configuredType) ? aliases[configuredType]! : configuredType
  const circular = type === 'donut' || type === 'pie'
  const timed = isTimeChart(type)
  const dual = type.includes('dual_')
  const combination = type.endsWith('combination')
  const scatter = type.endsWith('scatter') || type.endsWith('bubble')
  const waterfall = type.endsWith('waterfall')
  const bullet = type.endsWith('bullet')
  const heatmap = type === 'heatmap'
  const treemap = type === 'treemap'
  const radar = type === 'radar'
  const timeField = timed ? (fields(content, 'Dimension', 'timeAxis', false)[0] ?? fields(content, 'Dimension')[0]) : undefined
  const colorFields = scatter || radar ? fields(content, 'Dimension', 'color', false) : []
  const waterfallField = waterfall ? fields(content, 'Dimension', 'waterfallType', false)[0] : undefined
  let rowFields = heatmap ? fields(content, 'Dimension', 'categoryAxis2', false) : []
  const excluded = new Set([waterfallField?.name, timeField?.name, ...colorFields.map(field => field.name), ...rowFields.map(field => field.name)])
  const dimensionRole = circular ? 'color' : waterfall || heatmap || radar ? 'categoryAxis' : treemap ? 'title' : undefined
  let dimensions = fields(content, 'Dimension', dimensionRole).filter(field => !excluded.has(field.name))
  if (heatmap && !rowFields.length) {
    // Without feeds the first dimension runs along the columns and the second down the rows.
    rowFields = dimensions.slice(1, 2)
    dimensions = dimensions.slice(0, 1)
  }
  let measures = fields(content, 'Measure', circular ? 'size' : heatmap ? 'color' : radar ? 'valueAxis' : undefined)
  let secondary: ChartField[] = []
  let roles: BulletRole[] = []
  if (bullet) {
    const assigned = bulletRoles.map(role => ({ role, measures: fields(content, 'Measure', role, false) }))
    if (assigned.some(entry => entry.measures.length)) {
      measures = assigned.flatMap(entry => entry.measures)
      roles = assigned.flatMap(entry => entry.measures.map(() => entry.role))
    }
    else {
      // Without feeds the first measure is the actual value and the second the target.
      roles = measures.map((_, index): BulletRole => index === 0 ? 'actualValues' : index === 1 ? 'targetValues' : 'forecastValues')
    }
  }
  if (treemap) {
    const tone = fields(content, 'Measure', 'color', false)[0]
    const size = fields(content, 'Measure', 'size', false)[0] ?? measures.find(measure => measure.name !== tone?.name)
    measures = [size, tone].filter((measure): measure is ChartField => Boolean(measure))
  }
  if (scatter) {
    const roles = timed ? ['valueAxis'] : ['valueAxis', 'valueAxis2']
    if (type.endsWith('bubble'))
      roles.push('bubbleWidth')
    const axes = roles.map(role => fields(content, 'Measure', role, false)[0])
    const unassigned = measures.filter(measure => !axes.some(axis => axis?.name === measure.name))
    measures = axes.flatMap(axis => axis ?? unassigned.shift() ?? [])
  }
  if (dual) {
    const primary = fields(content, 'Measure', 'valueAxis', false)
    secondary = fields(content, 'Measure', 'valueAxis2', false)
    if (!secondary.length && measures.length > 1) {
      secondary = measures.slice(1)
      measures = [measures[0]!, ...secondary]
    }
    else if (secondary.length) {
      measures = [...(primary.length ? primary : measures.filter(measure => !secondary.some(field => field.name === measure.name))), ...secondary]
    }
  }
  if (!measures.length && !records(content.measures).length)
    measures.push({ name: '', value: '{value}', displayValue: undefined })
  const series = (circular || heatmap ? measures.slice(0, 1) : measures).map(measure => measure.name)
  const shown = (field: ChartField, row: unknown) => text(bind(field.displayValue, row) ?? bind(field.value, row))
  const rawPoints: ChartPoint[] = data.map((row, index) => {
    const time = timeField ? chartTime(bind(timeField.value, row)) : null
    const displayedTime = timeField && time !== null ? text(bind(timeField.displayValue, row)) || timeLabel(time) : ''
    const category = dimensions.map(dimension => shown(dimension, row)).filter(Boolean).join(' / ')
    const rowLabel = rowFields.map(field => shown(field, row)).filter(Boolean).join(' / ')
    return {
      time,
      category,
      row: rowLabel,
      label: [displayedTime, category, rowLabel].filter(Boolean).join(' / ') || text(getUi5CardValue(row, 'name')) || String(index + 1),
      // A treemap colours its tiles by the top level of the hierarchy.
      colorGroup: (treemap ? dimensions.slice(0, 1) : colorFields).map(field => shown(field, row)).join(' / '),
      waterfallType: waterfallField ? text(bind(waterfallField.value, row)).toLowerCase() : '',
      values: measures.slice(0, series.length).map((measure) => {
        const value = bind(measure.value, row)
        const number = typeof value === 'number' || (typeof value === 'string' && value.trim()) ? Number(value) : NaN
        return Number.isFinite(number) ? number : null
      }),
    }
  })
  const points = waterfall
    ? waterfallRanges(rawPoints, timeOrder(rawPoints, timed).map(({ index }) => index)).map((ranges, index) => ({ ...rawPoints[index]!, values: ranges.map(range => range?.value ?? null) }))
    : rawPoints
  const properties = record(content.chartProperties)
  const title = record(bind(properties.title ?? content.title, data))
  const legend = record(bind(properties.legend ?? content.legend, data))
  const plotArea = record(bind(properties.plotArea ?? content.plotArea, data))
  const dataLabel = record(plotArea.dataLabel)
  const dataShape = record(plotArea.dataShape)
  const axes = series.map((name): ChartAxis => secondary.some(measure => measure.name === name) ? 1 : 0)
  const axisSeries = [0, 0]
  const shapes = axes.map((axis, index): ChartShape => {
    const slot = axisSeries[axis]!
    axisSeries[axis] = slot + 1
    if (bullet)
      return roles[index] === 'targetValues' ? 'target' : roles[index] === 'forecastValues' ? 'forecast' : 'bar'
    const configured = dataShape[axis === 0 ? 'primaryAxis' : 'secondaryAxis']
    if (type.endsWith('line') || type === 'area')
      return 'line'
    if (combination) {
      const shape = Array.isArray(configured) ? configured[slot] : undefined
      return shape === 'line' || (shape !== 'bar' && (axis === 1 || (!type.includes('stacked') && index > 0))) ? 'line' : 'bar'
    }
    return 'bar'
  })
  return {
    type,
    series,
    axes,
    shapes,
    points,
    title: text(title.text) || 'Analytical data',
    titleVisible: title.visible !== false,
    legendVisible: legend.visible !== false,
    dataLabels: dataLabel.visible === true,
    showTotal: dataLabel.showTotal === true,
    categoryLabels: record(record(properties.categoryAxis).label).visible !== false && record(plotArea.categoryAxisText).visible !== false,
    valueLabels: record(record(properties.valueAxis).label).visible !== false && record(plotArea.valueAxisText).visible !== false,
    secondaryLabels: record(record(properties.valueAxis2).label).visible !== false,
    tooltips: bind(content.tooltips) === true,
    minHeight: text(bind(content.minHeight)) || '14rem',
  }
}

export const chartWidth = 400
export const chartHeight = 224

interface ValueRange { from: number, to: number, value: number }

function groupRanges(points: readonly ChartPoint[], axes: readonly ChartAxis[], shapes: readonly ChartShape[], stacked: boolean, normalized: boolean) {
  return points.map(({ values }) => {
    const positiveSum = [0, 0]
    const negativeSum = [0, 0]
    if (normalized) {
      values.forEach((value, series) => {
        const axis = axes[series] ?? 0
        positiveSum[axis] = positiveSum[axis]! + Math.max(value ?? 0, 0)
        negativeSum[axis] = negativeSum[axis]! - Math.min(value ?? 0, 0)
      })
    }
    const positive = [0, 0]
    const negative = [0, 0]
    return values.map((value, series): ValueRange | null => {
      if (value === null)
        return null
      const axis = axes[series] ?? 0
      const pile = value < 0 ? negative : positive
      const stack = stacked && shapes[series] === 'bar'
      const from = stack ? pile[axis]! : 0
      const to = from + (normalized ? value / ((value < 0 ? negativeSum[axis] : positiveSum[axis]) || 1) * 100 : value)
      if (stack)
        pile[axis] = to
      return { from, to, value }
    })
  })
}

/** Running totals in reading order (`sequence`, time order on a time axis); rows outside the sequence get no ranges. */
function waterfallRanges(points: readonly ChartPoint[], sequence: readonly number[] = points.map((_, index) => index)) {
  let running = 0
  const increments: ChartPoint['values'][] = []
  const result: Array<Array<ValueRange | null>> = points.map(({ values }) => values.map(() => null))
  for (const index of sequence) {
    const { values, waterfallType } = points[index]!
    const subtotal = /^subtotal:(\d+)$/.exec(waterfallType)
    const aggregate = waterfallType === 'total' ? increments : subtotal ? increments.slice(-Number(subtotal[1])) : null
    if (!aggregate)
      increments.push(values)
    const entries = aggregate ? values.map((_, series) => aggregate.reduce((sum, entry) => sum + (entry[series] ?? 0), 0)) : values
    let from = aggregate ? 0 : running
    const ranges = entries.map((value): ValueRange | null => {
      if (value === null)
        return null
      const range = { from, to: from + value, value }
      from = range.to
      return range
    })
    if (!aggregate)
      running = from
    result[index] = ranges
  }
  return result
}

export function cartesianChart(type: string, points: readonly ChartPoint[], axes: readonly ChartAxis[], shapes: readonly ChartShape[]) {
  const bullet = type.endsWith('bullet')
  const horizontal = type.endsWith('bar') || type.includes('horizontal_') || type === 'bullet'
  const normalized = type.includes('100_')
  // A bullet stacks its additional values on the actual value.
  const stacked = type.includes('stacked') || bullet
  const dual = axes.includes(1)
  const timed = isTimeChart(type)
  const waterfall = type.endsWith('waterfall')
  const frame = horizontal
    ? { left: 96, right: 374, top: dual ? 36 : 16, bottom: 199 }
    : { left: 42, right: dual ? 346 : 384, top: 16, bottom: 191 }
  const order = timeOrder(points, timed)
  const ranges = waterfall ? waterfallRanges(points, order.map(({ index }) => index)) : groupRanges(points, axes, shapes, stacked, normalized)
  const domains = [{ low: 0, high: 0 }, { low: 0, high: 0 }]
  for (const { index } of order) {
    ranges[index]?.forEach((range, series) => {
      if (range) {
        const domain = domains[axes[series] ?? 0]!
        domain.low = Math.min(domain.low, range.from, range.to)
        domain.high = Math.max(domain.high, range.from, range.to)
      }
    })
  }
  if (normalized) {
    domains.forEach((domain) => {
      domain.low = domain.low < 0 ? -100 : 0
      domain.high = domain.high > 0 ? 100 : 0
    })
  }
  if (dual && domains.some(domain => domain.low < 0) && domains.some(domain => domain.high > 0)) {
    // Match zero baselines across axes while keeping their units and tick labels independent.
    const ratio = domains.find(domain => domain.low < 0 && domain.high > 0)
    const lowToHigh = ratio ? -ratio.low / ratio.high : 1
    for (const domain of domains) {
      domain.high = Math.max(domain.high, -domain.low / lowToHigh)
      domain.low = Math.min(domain.low, -domain.high * lowToHigh)
    }
  }
  const scale = (value: number, axis: ChartAxis = 0) => {
    const { low, high } = domains[axis]!
    const portion = (value - low) / (high - low || 1)
    return horizontal ? frame.left + portion * (frame.right - frame.left) : frame.bottom - portion * (frame.bottom - frame.top)
  }
  const start = horizontal ? frame.top : frame.left
  const stop = horizontal ? frame.bottom : frame.right
  const step = (stop - start) / Math.max(1, order.length)
  const timeStart = order[0]?.point.time ?? 0
  const timeSpan = (order.at(-1)?.point.time ?? timeStart) - timeStart
  let minGap = timeSpan
  if (timed && timeSpan) {
    for (let i = 1; i < order.length; i++) {
      const gap = order[i]!.point.time! - order[i - 1]!.point.time!
      if (gap > 0)
        minGap = Math.min(minGap, gap)
    }
  }
  const groupSize = Math.min(step, minGap ? (stop - start) * minGap / (timeSpan + minGap) : step) * 0.76
  const timePad = shapes.some(shape => shape !== 'line') ? groupSize / 2 : 0
  const timeCenter = (time: number) => timeSpan ? start + timePad + (time - timeStart) / timeSpan * (stop - start - 2 * timePad) : (start + stop) / 2
  const barBands = new Map<number, number>()
  const bands = new Set<number>()
  shapes.forEach((shape, index) => {
    if (shape === 'bar') {
      const band = stacked ? (axes[index] ?? 0) : waterfall ? 0 : index
      barBands.set(index, band)
      bands.add(band)
    }
  })
  const bandOrder = [...bands]
  const thickness = groupSize / (bandOrder.length || 1)
  const positions = order.map(({ point }, orderIndex) => timed ? timeCenter(point.time!) : start + (orderIndex + 0.5) * step)
  const marks = order.flatMap(({ index }, rank) => {
    const center = positions[rank]!
    return ranges[index]!.flatMap((range, series) => {
      if (!range)
        return []
      const axis = axes[series] ?? 0
      const shape = shapes[series] ?? 'bar'
      const { from, to, value } = range
      // A bullet's actual bar is half as thick as the forecast behind it and the target across it.
      const size = bullet ? (shape === 'bar' ? groupSize / 2 : groupSize) : thickness
      const band = bullet ? center - size / 2 : center - groupSize / 2 + Math.max(0, bandOrder.indexOf(barBands.get(series) ?? -1)) * thickness
      const extent = shape === 'target' ? 3 : Math.abs(scale(to, axis) - scale(from, axis))
      const origin = shape === 'target' ? scale(to, axis) - 1.5 : Math.min(scale(to, axis), scale(from, axis))
      const box = horizontal
        ? { x: origin, y: band, width: extent, height: size }
        : { x: band, y: origin, width: size, height: extent }
      return {
        index,
        rank,
        series,
        value,
        box,
        shape,
        x: horizontal ? scale(value, axis) : center,
        y: horizontal ? center : scale(value, axis),
      }
    })
  }).sort((a, b) => Number(b.shape === 'forecast') - Number(a.shape === 'forecast'))
  const connectors = waterfall
    ? order.flatMap(({ index }, rank) => {
        const last = ranges[index]!.filter(Boolean).at(-1)
        const next = order[rank + 1]?.point
        if (!last || !next || [points[index]?.waterfallType, next.waterfallType].some(type => type && type !== 'null'))
          return []
        const startBand = positions[rank]! + groupSize / 2
        const endBand = positions[rank + 1]! - groupSize / 2
        const value = scale(last.to)
        return [horizontal ? { x1: value, x2: value, y1: startBand, y2: endBand } : { x1: startBand, x2: endBand, y1: value, y2: value }]
      })
    : []
  const paths = shapes.flatMap((shape, series) => {
    if (shape !== 'line')
      return []
    const segments: Array<typeof marks> = []
    for (const mark of marks.filter(mark => mark.series === series)) {
      const previous = segments.at(-1)
      if (previous?.at(-1)?.rank === mark.rank - 1)
        previous.push(mark)
      else
        segments.push([mark])
    }
    return segments.map((segment) => {
      const first = segment[0]!
      const last = segment.at(-1)!
      const line = segment.map(({ x, y }) => `${x} ${y}`).join(' L')
      return {
        series,
        line: `M${line}`,
        area: type === 'area' ? `M${first.x} ${scale(0)} L${line} L${last.x} ${scale(0)} Z` : undefined,
      }
    })
  })
  const labelEvery = Math.max(1, Math.ceil(order.length / (horizontal ? 10 : 5)))
  // Dates close together on a time axis would print over each other: skip a label too near the previous one.
  const labelGap = horizontal ? 14 : 66
  let lastLabel = Number.NEGATIVE_INFINITY
  const labels = order.flatMap(({ point }, index) => {
    const position = positions[index]!
    if (timed ? position - lastLabel < labelGap : index % labelEvery !== 0)
      return []
    lastLabel = position
    return [{ text: point.label, position }]
  })
  const axisTicks = (axis: ChartAxis) => {
    const { low, high } = domains[axis]!
    return [...new Set([low, 0, high])].map(value => ({ value, position: scale(value, axis) }))
  }
  const ticks = axisTicks(0)
  const secondaryTicks = dual ? axisTicks(1) : []
  const totals = stacked && !normalized && !dual && shapes.every(shape => shape === 'bar')
    ? order.flatMap(({ point }, rank) => {
        const values = point.values.filter((value): value is number => value !== null)
        return values.length
          ? [{
              value: values.reduce((sum, value) => sum + value, 0),
              category: positions[rank]!,
              position: scale(values.reduce((sum, value) => sum + Math.max(value, 0), 0)),
            }]
          : []
      })
    : []
  return { horizontal, frame, zero: scale(0), marks, paths, labels, ticks, secondaryTicks, totals, connectors, normalized }
}

export function scatterChart(points: readonly ChartPoint[], bubble: boolean, timed: boolean) {
  const frame = { left: 46, right: 384, top: 16, bottom: 188 }
  const available = points.flatMap(({ values, colorGroup, time }, index) => {
    const [x, y, size] = timed ? [time, ...values] : values
    return x == null || y == null || (bubble && (size == null || size <= 0)) ? [] : [{ x, y, size: size ?? 0, colorGroup, index }]
  })
  const startX = timed ? available[0]?.x ?? 0 : 0
  const domain = available.reduce((domain, { x, y, size }) => ({
    minX: Math.min(domain.minX, x),
    maxX: Math.max(domain.maxX, x),
    minY: Math.min(domain.minY, y),
    maxY: Math.max(domain.maxY, y),
    maxSize: Math.max(domain.maxSize, size),
  }), { minX: startX, maxX: startX, minY: 0, maxY: 0, maxSize: 0 })
  const scaleX = (value: number) => frame.left + (value - domain.minX) / (domain.maxX - domain.minX || 1) * (frame.right - frame.left)
  const scaleY = (value: number) => frame.bottom - (value - domain.minY) / (domain.maxY - domain.minY || 1) * (frame.bottom - frame.top)
  const palette = new Map<string, number>()
  const marks = available.map((point) => {
    if (!palette.has(point.colorGroup))
      palette.set(point.colorGroup, palette.size)
    return { index: point.index, x: scaleX(point.x), y: scaleY(point.y), radius: bubble ? Math.max(3, 15 * Math.sqrt(point.size / domain.maxSize)) : 5, color: palette.get(point.colorGroup)! }
  })
  return {
    frame,
    xTicks: [...new Set(timed ? [domain.minX, domain.maxX] : [domain.minX, 0, domain.maxX])].map(value => ({ value: timed ? timeLabel(value) : value, position: scaleX(value) })),
    yTicks: [...new Set([domain.minY, 0, domain.maxY])].map(value => ({ value, position: scaleY(value) })),
    marks,
    legend: [...palette].flatMap(([name, index]) => name ? [{ name, index }] : []),
  }
}

export function circularChart(points: readonly ChartPoint[]) {
  const entries = points.flatMap(({ label, values }, index) => {
    const value = values[0]
    return typeof value === 'number' && value > 0 ? [{ label, index, value }] : []
  })
  const total = entries.reduce((sum, entry) => sum + entry.value, 0)
  let offset = 0
  return entries.map((entry) => {
    const size = entry.value / total * 100
    const angle = (offset + size / 2) / 100 * Math.PI * 2 - Math.PI / 2
    const slice = { ...entry, size, offset, angle }
    offset += size
    return slice
  })
}

function uniqueLabels(values: readonly string[]) {
  return [...new Set(values)]
}

function valueRange(values: readonly number[]) {
  const low = Math.min(...values)
  const high = Math.max(...values)
  return { low, high, intensity: (value: number) => high === low ? 1 : (value - low) / (high - low) }
}

/** A grid of the first category axis (columns) against the second (rows), shaded by the colour measure. */
export function heatmapChart(points: readonly ChartPoint[]) {
  const frame = { left: 96, right: 392, top: 8, bottom: 196 }
  const columns = uniqueLabels(points.map(point => point.category))
  const rows = uniqueLabels(points.map(point => point.row))
  const width = (frame.right - frame.left) / Math.max(1, columns.length)
  const height = (frame.bottom - frame.top) / Math.max(1, rows.length)
  const cells = points.flatMap((point, index) => {
    const value = point.values[0]
    return typeof value === 'number' ? [{ index, value, column: columns.indexOf(point.category), row: rows.indexOf(point.row) }] : []
  })
  const range = valueRange(cells.map(cell => cell.value))
  return {
    frame,
    low: range.low,
    high: range.high,
    columns: columns.map((text, index) => ({ text, position: frame.left + (index + 0.5) * width })),
    rows: rows.map((text, index) => ({ text, position: frame.top + (index + 0.5) * height })),
    // A one-unit gap between the cells keeps the grid readable without painting a border colour.
    marks: cells.map(cell => ({
      index: cell.index,
      value: cell.value,
      intensity: range.intensity(cell.value),
      box: { x: frame.left + cell.column * width + 0.5, y: frame.top + cell.row * height + 0.5, width: Math.max(0, width - 1), height: Math.max(0, height - 1) },
    })),
  }
}

interface TreemapTile { index: number, area: number, size: number, tone: number | null, group: string }
type TreemapRect = TreemapTile & { x: number, y: number, width: number, height: number }

/** The worst aspect ratio of a row of tiles laid along a side of length `side` (squarified treemap). */
function worstRatio(row: readonly TreemapTile[], side: number) {
  const sum = row.reduce((total, tile) => total + tile.area, 0)
  return Math.max(...row.map(tile => Math.max(side * side * tile.area / (sum * sum), sum * sum / (side * side * tile.area))))
}

function squarify(tiles: readonly TreemapTile[], bounds: { x: number, y: number, width: number, height: number }) {
  const result: TreemapRect[] = []
  let { x, y, width, height } = bounds
  let remaining = [...tiles]
  while (remaining.length) {
    const side = Math.min(width, height)
    const row = [remaining[0]!]
    while (row.length < remaining.length && worstRatio([...row, remaining[row.length]!], side) <= worstRatio(row, side))
      row.push(remaining[row.length]!)
    remaining = remaining.slice(row.length)
    const area = row.reduce((total, tile) => total + tile.area, 0)
    if (width >= height) {
      const column = area / height
      let top = y
      for (const tile of row) {
        const tall = tile.area / column
        result.push({ ...tile, x, y: top, width: column, height: tall })
        top += tall
      }
      x += column
      width -= column
    }
    else {
      const band = area / width
      let left = x
      for (const tile of row) {
        const wide = tile.area / band
        result.push({ ...tile, x: left, y, width: wide, height: band })
        left += wide
      }
      y += band
      height -= band
    }
  }
  return result
}

/** Tiles sized by the size measure; shaded by the colour measure, otherwise coloured by the top level of the hierarchy. */
export function treemapChart(points: readonly ChartPoint[]) {
  const bounds = { x: 0, y: 0, width: chartWidth, height: chartHeight }
  const tiles = points.flatMap((point, index) => {
    const [size, tone = null] = point.values
    return typeof size === 'number' && size > 0 ? [{ index, size, tone, group: point.colorGroup || point.label, area: 0 }] : []
  }).sort((a, b) => b.size - a.size)
  const total = tiles.reduce((sum, tile) => sum + tile.size, 0)
  for (const tile of tiles)
    tile.area = tile.size / total * bounds.width * bounds.height
  const shaded = tiles.some(tile => tile.tone !== null)
  const range = valueRange(tiles.flatMap(tile => tile.tone ?? []))
  const groups = new Map<string, number>()
  const marks = squarify(tiles, bounds).map((tile) => {
    if (!groups.has(tile.group))
      groups.set(tile.group, groups.size)
    return {
      index: tile.index,
      color: groups.get(tile.group)!,
      intensity: shaded && tile.tone !== null ? range.intensity(tile.tone) : undefined,
      box: { x: tile.x + 1, y: tile.y + 1, width: Math.max(0, tile.width - 2), height: Math.max(0, tile.height - 2) },
      // Room for a label: roughly 6 units per character of an 11 unit font.
      characters: tile.height >= 18 ? Math.floor((tile.width - 8) / 6) : 0,
    }
  })
  return {
    marks,
    shaded,
    low: range.low,
    high: range.high,
    legend: shaded ? [] : [...groups].map(([name, index]) => ({ name, index })),
  }
}

/** One spoke per category; one polygon per measure, or per colour group when a single measure is split by colour. */
export function radarChart(points: readonly ChartPoint[], series: readonly string[]) {
  const center = { x: chartWidth / 2, y: chartHeight / 2 }
  const radius = 84
  const spokes = uniqueLabels(points.map(point => point.category))
  const byColor = series.length === 1 && points.some(point => point.colorGroup)
  const keys = byColor ? uniqueLabels(points.map(point => point.colorGroup)) : [...series]
  const high = Math.max(0, ...points.flatMap(point => point.values.filter((value): value is number => value !== null)))
  const angle = (spoke: number) => -Math.PI / 2 + spoke / Math.max(1, spokes.length) * Math.PI * 2
  const at = (spoke: number, portion: number) => ({
    x: center.x + Math.cos(angle(spoke)) * radius * portion,
    y: center.y + Math.sin(angle(spoke)) * radius * portion,
  })
  const marks = points.flatMap((point, index) => point.values.flatMap((value, measure) => {
    if (value === null)
      return []
    const spoke = spokes.indexOf(point.category)
    const key = byColor ? keys.indexOf(point.colorGroup) : measure
    return [{ index, series: measure, color: key, spoke, value, ...at(spoke, high ? Math.max(0, value) / high : 0) }]
  }))
  const polygons = keys.map((name, key) => {
    const vertices = marks.filter(mark => mark.color === key).sort((a, b) => a.spoke - b.spoke)
    return { key, name, path: vertices.length ? `M${vertices.map(({ x, y }) => `${x} ${y}`).join(' L')} Z` : '' }
  })
  return {
    center,
    high,
    spokes: spokes.map((text, spoke) => {
      const end = at(spoke, 1)
      const label = at(spoke, 1.16)
      const cos = Math.cos(angle(spoke))
      return { text, end, label, anchor: Math.abs(cos) < 0.2 ? 'middle' : cos > 0 ? 'start' : 'end' }
    }),
    rings: [0.25, 0.5, 0.75, 1].map(portion => `M${spokes.map((_, spoke) => `${at(spoke, portion).x} ${at(spoke, portion).y}`).join(' L')} Z`),
    marks,
    polygons,
    legend: polygons.map(({ name, key }) => ({ name, index: key })).filter(entry => entry.name),
  }
}
