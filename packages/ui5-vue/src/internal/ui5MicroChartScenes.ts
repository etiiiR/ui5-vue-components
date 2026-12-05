import type { Ui5AreaMicroChartItem, Ui5AreaMicroChartProps, Ui5BulletMicroChartProps, Ui5ColumnMicroChartProps, Ui5ComparisonMicroChartProps, Ui5DeltaMicroChartProps, Ui5HarveyBallMicroChartProps, Ui5LineMicroChartProps, Ui5MicroChartLabel, Ui5MicroChartPoint, Ui5RadialMicroChartProps, Ui5StackedBarMicroChartProps } from '../ui5MicroChart'
import type { MicroChartScene } from './ui5MicroChartGeometry'
import { clamp, finite, lineMarks, markLine, markRect, microChartAxis, microChartColor, microChartDomain, microChartTrack, numberText, percentageText, sectorMark } from './ui5MicroChartGeometry'

const plotWidth = 240
const plotHeight = 64
const plotInset = 4
const plotEnd = plotWidth - plotInset
const plotBottom = plotHeight - plotInset

function label(item?: Ui5MicroChartLabel) {
  return item && { text: item.label, color: item.color && microChartColor(item.color) }
}

function axisProjection(points: readonly Ui5MicroChartPoint[], props: Ui5AreaMicroChartProps | Ui5LineMicroChartProps, extraY: readonly number[] = [], includeZero = false) {
  const visible = points.filter(visiblePoint)
  const x = microChartDomain(visible.map(point => point.x), props.minXValue, props.maxXValue)
  const y = microChartDomain([...visible.map(point => point.y), ...extraY], props.minYValue, props.maxYValue, includeZero)
  return {
    x: (value: number) => plotInset + x.map(value) * (plotWidth - plotInset * 2),
    y: (value: number) => plotBottom - y.map(value) * (plotHeight - plotInset * 2),
  }
}

function visiblePoint(point: Ui5MicroChartPoint): point is { x: number, y: number } {
  return finite(point.x) && finite(point.y)
}
function pointSummary(points: readonly Ui5MicroChartPoint[], locale: string) {
  return points.filter(visiblePoint).map(point => `${numberText(point.x, locale)}: ${numberText(point.y, locale)}`).join(', ')
}

export function areaMicroChart(props: Ui5AreaMicroChartProps, locale: string): MicroChartScene {
  const hasVisiblePoints = (item?: Ui5AreaMicroChartItem): item is Ui5AreaMicroChartItem => Boolean(item?.points.some(visiblePoint))
  const main = [props.chart, ...props.lines ?? []].filter(hasVisiblePoints)
  if (!main.length)
    return { marks: [], summary: [] }
  const references = [props.maxThreshold, props.minThreshold, props.innerMaxThreshold, props.innerMinThreshold, props.target].filter(hasVisiblePoints)
  const series = [...main, ...references]
  const axis = axisProjection(series.flatMap(item => item.points), props, [], true)
  const project = ({ x, y }: { x: number, y: number }) => ({ x: axis.x(x), y: axis.y(y) })
  return {
    summary: series.map(item => [item.title, pointSummary(item.points, locale)].filter(Boolean).join(' — ')),
    marks: [
      ...references.flatMap(item => lineMarks(item.points, project, {
        color: item.color ? microChartColor(item.color) : microChartAxis,
        dash: item === props.target ? '5 3' : '2 3',
      })),
      ...main.flatMap((item, index) => lineMarks(item.points, project, {
        color: microChartColor(item.color ?? props.colorPalette?.[index], index),
        fillBaseline: item === props.chart ? axis.y(0) : undefined,
      })),
    ],
    top: props.showLabel !== false ? [label(props.firstYLabel), label(props.maxLabel), label(props.lastYLabel)] : undefined,
    bottom: props.showLabel !== false ? [label(props.firstXLabel), label(props.minLabel), label(props.lastXLabel)] : undefined,
    height: props.view === 'Wide' ? 50 : undefined,
  }
}

export function lineMicroChart(props: Ui5LineMicroChartProps, locale: string): MicroChartScene {
  const lines = [
    { points: props.points ?? [], color: props.color, showPoints: props.showPoints, type: 'Solid' as const },
    ...props.lines ?? [],
  ].filter(line => line.points.some(visiblePoint))
  if (!lines.length)
    return { marks: [], summary: [] }
  const threshold = props.threshold ?? 0
  const hasThreshold = props.showThresholdLine !== false && finite(threshold)
  const axis = axisProjection(lines.flatMap(line => line.points), props, hasThreshold ? [threshold] : [])
  const project = ({ x, y }: { x: number, y: number }) => ({ x: axis.x(x), y: axis.y(y) })
  const thresholdText = props.thresholdDisplayValue || (finite(threshold) ? numberText(threshold, locale) : '')
  const summary = lines.map(line => pointSummary(line.points, locale))
  if (hasThreshold || props.showThresholdValue)
    summary.push(thresholdText)
  return {
    summary,
    marks: [
      ...(hasThreshold ? [markLine(plotInset, axis.y(threshold), plotEnd, axis.y(threshold), microChartAxis, '3 3')] : []),
      ...lines.flatMap((line, index) => lineMarks(line.points, project, {
        color: microChartColor(line.color, index),
        showPoints: line.showPoints ?? props.showPoints,
        dash: line.type === 'Dashed' ? '5 3' : line.type === 'Dotted' ? '1 3' : undefined,
      })),
    ],
    top: props.showTopLabels !== false ? [props.leftTopLabel && { text: props.leftTopLabel }, props.rightTopLabel && { text: props.rightTopLabel }].map(item => item || undefined) : undefined,
    bottom: [props.showBottomLabels !== false && props.leftBottomLabel, props.showThresholdValue && thresholdText, props.showBottomLabels !== false && props.rightBottomLabel]
      .map(text => text ? { text } : undefined),
  }
}

export function bulletMicroChart(props: Ui5BulletMicroChartProps, locale: string): MicroChartScene {
  const actual = props.actual?.value
  if (!finite(actual))
    return { marks: [], summary: [] }
  const target = finite(props.targetValue) ? props.targetValue : undefined
  const forecast = finite(props.forecastValue) ? props.forecastValue : undefined
  const thresholds = [...props.thresholds ?? []].flatMap(item => finite(item.value) ? [{ ...item, value: item.value }] : []).sort((a, b) => a.value - b.value)
  const domain = microChartDomain([actual, target, forecast, ...thresholds.map(item => item.value)].filter(finite), props.minValue, props.maxValue, !props.smallRangeAllowed)
  const x = (value: number) => plotInset + domain.map(value) * (plotWidth - plotInset * 2)
  const baseline = props.mode === 'Delta' && target !== undefined ? target : clamp(0, domain.start, domain.end)
  const scale = props.scale ?? ''
  const actualText = props.actualValueLabel || `${numberText(actual, locale)}${scale}`
  const targetText = props.targetValueLabel || (target === undefined ? '' : `${numberText(target, locale)}${scale}`)
  const actualColor = microChartColor(props.actual?.color ?? (props.mode === 'Delta' && target !== undefined ? actual >= target ? 'Good' : 'Error' : 'Neutral'))
  const scaleOpacity = ({ Lightest: 0.1, Light: 0.25, MediumLight: 0.5, Medium: 0.65, Dark: 0.8, Darkest: 1 } as const)[props.scaleColor ?? 'MediumLight']
  const delta = target === undefined ? undefined : actual - target
  const deltaText = props.deltaValueLabel || (finite(delta) ? `${numberText(delta, locale)}${scale}` : '')
  return {
    height: 36,
    summary: [actualText, targetText, forecast === undefined ? '' : `${numberText(forecast, locale)}${scale}`, deltaText].filter(Boolean),
    marks: [
      markRect(plotInset, 7, plotEnd, 29, microChartTrack, scaleOpacity),
      ...(props.showThresholds === false
        ? []
        : thresholds.map((item, index) =>
            markRect(x(thresholds[index - 1]?.value ?? domain.start), 7, x(item.value), 29, microChartColor(item.color), 0.24))),
      ...(forecast === undefined ? [] : [markRect(x(baseline), 12, x(forecast), 24, actualColor, 0.3)]),
      markRect(x(baseline), 13, x(actual), 23, actualColor),
      ...(props.showValueMarker ? [markLine(x(actual), 11, x(actual), 25, actualColor, undefined, 2)] : []),
      ...(target === undefined || props.showTargetValue === false ? [] : [markLine(x(target), 4, x(target), 32, microChartAxis, undefined, 2)]),
    ],
    top: [props.showActualValue !== false && (props.mode !== 'Delta' || props.showActualValueInDeltaMode) ? { text: actualText, color: actualColor } : undefined, props.showTargetValue !== false && targetText ? { text: targetText } : undefined],
    bottom: props.mode === 'Delta' && props.showDeltaValue !== false && deltaText ? [{ text: deltaText, color: actualColor }] : undefined,
  }
}

export function columnMicroChart(props: Ui5ColumnMicroChartProps, locale: string): MicroChartScene {
  const columns = props.columns ?? []
  if (!columns.some(column => finite(column.value)))
    return { marks: [], summary: [] }
  const domain = microChartDomain(columns.map(column => column.value).filter(finite), undefined, undefined, true)
  const y = (value: number) => plotBottom - domain.map(value) * (plotHeight - plotInset * 2)
  const step = (plotWidth - plotInset * 2) / columns.length
  const valueLabel = (column: typeof columns[number]) => column.displayValue || (finite(column.value) ? numberText(column.value, locale) : '')
  return {
    summary: columns.flatMap(column => finite(column.value) ? [[column.label, valueLabel(column)].filter(Boolean).join(': ')] : []),
    marks: [
      markLine(plotInset, y(0), plotEnd, y(0), microChartAxis, undefined, 0.6),
      ...columns.flatMap((column, index) => {
        if (!finite(column.value))
          return []
        const x = plotInset + step * index
        return [markRect(x + step * 0.17, y(0), x + step * 0.83, y(column.value), microChartColor(column.color))]
      }),
    ],
    top: props.showTopLabels !== false ? [label(props.leftTopLabel), label(props.rightTopLabel)] : undefined,
    bottom: props.showBottomLabels === false
      ? undefined
      : props.allowColumnLabels
        ? columns.map(column => column.label ? { text: column.label, color: column.color && microChartColor(column.color) } : undefined)
        : [label(props.leftBottomLabel), label(props.rightBottomLabel)],
  }
}

export function comparisonMicroChart(props: Ui5ComparisonMicroChartProps, locale: string): MicroChartScene {
  const data = (props.data ?? []).flatMap(item => finite(item.value) ? [{ ...item, value: item.value }] : [])
  const domain = microChartDomain(data.map(item => item.value), props.minValue, props.maxValue, true)
  const x = (value: number) => plotInset + domain.map(value) * (plotWidth - plotInset * 2)
  const rows = data.map((item, index) => ({
    label: item.title,
    value: item.displayValue || `${numberText(item.value, locale)}${props.scale ?? ''}`,
    marks: [
      markRect(plotInset, 3, plotEnd, 13, microChartTrack),
      markRect(x(0), 3, x(item.value), 13, microChartColor(item.color ?? props.colorPalette?.[index], index)),
      ...(domain.start < 0 && domain.end > 0 ? [markLine(x(0), 1, x(0), 15)] : []),
    ],
  }))
  return { summary: rows.map(row => [row.label, row.value].filter(Boolean).join(': ')), rows, marks: [], height: 16 }
}

export function deltaMicroChart(props: Ui5DeltaMicroChartProps, locale: string): MicroChartScene {
  if (!finite(props.value1) || !finite(props.value2))
    return { marks: [], summary: [] }
  const domain = microChartDomain([props.value1, props.value2], undefined, undefined, true)
  const x = (value: number) => plotInset + domain.map(value) * (plotWidth - plotInset * 2)
  const delta = props.value1 - props.value2
  const color = microChartColor(props.color ?? (delta >= 0 ? 'Good' : 'Error'))
  const end = x(props.value1)
  const start = x(props.value2)
  const first = [props.title1, props.displayValue1 || numberText(props.value1, locale)].filter(Boolean).join(': ')
  const second = [props.title2, props.displayValue2 || numberText(props.value2, locale)].filter(Boolean).join(': ')
  const diff = props.deltaDisplayValue || (delta > 0 ? '+' : '') + numberText(delta, locale)
  return {
    summary: [first, second, diff],
    height: props.view === 'Wide' ? 26 : 36,
    marks: [
      markLine(plotInset, 15, plotEnd, 15, microChartTrack, undefined, 5),
      markLine(start, 15, end, 15, color, undefined, 4),
      { kind: 'circle', x: start, y: 15, radius: 4, fill: microChartTrack, stroke: microChartAxis },
      { kind: 'circle', x: end, y: 15, radius: 4, fill: color },
    ],
    top: [{ text: first }, { text: second }],
    bottom: [{ text: diff, color }],
  }
}

export function stackedBarMicroChart(props: Ui5StackedBarMicroChartProps, locale: string): MicroChartScene {
  const data = (props.bars ?? []).flatMap(item => finite(item.value) && item.value >= 0 ? [{ ...item, value: item.value }] : [])
  if (!data.length)
    return { marks: [], summary: [] }
  const largest = data.reduce((largest, item) => Math.max(largest, item.value), finite(props.maxValue) ? Math.max(props.maxValue, 1) : 1)
  const total = data.reduce((sum, item) => sum + item.value / largest, 0)
  const configured = finite(props.maxValue) ? props.maxValue / largest : 0
  const absolute = configured > 0 && configured >= total
  const max = absolute ? configured : total
  const plotted = data.flatMap((item, index) => item.value || props.displayZeroValue !== false
    ? [{ ...item, color: microChartColor(item.valueColor, index) }]
    : [])
  const labels = plotted.map((item) => {
    const value = item.displayValue || (absolute ? numberText(item.value, locale) : percentageText(total ? item.value / largest / total : 0, locale, props.precision))
    return { text: [item.label, value].filter(Boolean).join(': '), color: item.color }
  })
  const zeroCount = plotted.filter(item => item.value === 0).length
  const zeroWidth = zeroCount ? Math.min(5, (plotEnd - plotInset) / zeroCount) : 0
  const available = plotEnd - plotInset - zeroWidth * zeroCount
  let offset = plotInset
  return {
    height: 22,
    summary: labels.length ? labels.map(label => label.text) : [numberText(0, locale)],
    marks: [
      markRect(plotInset, 5, plotEnd, 17, microChartTrack),
      ...plotted.map((item) => {
        const start = offset
        const ratio = max ? item.value / largest / max : 0
        offset += item.value === 0 ? zeroWidth : clamp(ratio) * available
        return markRect(start, 5, offset, 17, item.color)
      }),
    ],
    bottom: props.showLabels === false ? undefined : labels,
  }
}

export function harveyBallMicroChart(props: Ui5HarveyBallMicroChartProps, locale: string): MicroChartScene {
  const total = props.total
  const items = (props.items ?? []).flatMap(item => finite(item.fraction) ? [{ ...item, fraction: item.fraction }] : [])
  if (!finite(total) || total <= 0 || !items.length)
    return { marks: [], summary: [] }
  function valueLabel(value: number, text?: string, scale?: string, formatted?: boolean) {
    return formatted && text ? text : [text || numberText(value, locale), scale].filter(Boolean).join(' ')
  }
  const totalText = valueLabel(total, props.totalLabel, props.totalScale, props.formattedLabel)
  const itemWidth = 56
  const width = itemWidth * items.length
  const labels = items.map((item, index) => ({
    text: valueLabel(item.fraction, item.fractionLabel, item.fractionScale, item.formattedLabel),
    color: microChartColor(item.color ?? props.colorPalette?.[index], index),
  }))
  const marks = items.flatMap((item, index) => {
    const x = itemWidth * (index + 0.5)
    const color = labels[index]!.color
    const fraction = sectorMark(x, 22, 16, 0, clamp(item.fraction, 0, total) / total, color)
    return [
      { kind: 'circle' as const, x, y: 22, radius: 16, fill: microChartTrack, stroke: color },
      ...(fraction ? [fraction] : []),
    ]
  })
  return { summary: [...labels.map(item => item.text), totalText], marks, width, height: 44, top: props.showTotal === false ? undefined : [{ text: totalText }], bottom: props.showFractions === false ? undefined : labels }
}

export function radialMicroChart(props: Ui5RadialMicroChartProps, locale: string): MicroChartScene {
  const ratio = finite(props.percentage)
    ? props.percentage / 100
    : finite(props.fraction) && finite(props.total) && props.total > 0 ? clamp(props.fraction, 0, props.total) / props.total : undefined
  if (!finite(ratio))
    return { marks: [], summary: [] }
  const value = clamp(ratio)
  const color = microChartColor(props.valueColor)
  const progress = sectorMark(24, 24, 18, 0, value, color, 5)
  const text = props.showPercentageSymbol === false ? numberText(value * 100, locale, 1) : percentageText(value, locale)
  return {
    width: 48,
    height: 48,
    summary: [text],
    marks: [
      sectorMark(24, 24, 18, 0, 1, microChartTrack, 5)!,
      ...(progress ? [progress] : []),
    ],
    bottom: [{ text, color }],
  }
}
