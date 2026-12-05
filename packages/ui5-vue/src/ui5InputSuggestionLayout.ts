export type Ui5SuggestionImportance = 'High' | 'Medium' | 'Low' | 'None'

export interface Ui5InputSuggestionColumnLayout {
  source: unknown
  index: number
  label: string
  visible: boolean
  hidden: boolean
  popin: boolean
  demandPopin: boolean
  minScreenWidth: string
  importance: Ui5SuggestionImportance
  popinDisplay: 'Block' | 'Inline' | 'WithoutHeader'
  threshold: number
  width?: string | null
}

const screenWidths: Record<string, number> = {
  phone: 240,
  tablet: 600,
  desktop: 1024,
  xxsmall: 240,
  xsmall: 320,
  small: 480,
  medium: 560,
  large: 768,
  xlarge: 960,
  xxlarge: 1120,
}

function readColumnValue(column: unknown, name: string): unknown {
  if (!column || typeof column !== 'object')
    return undefined
  const source = column as Record<string, unknown>
  const getter = source[`get${name[0]!.toUpperCase()}${name.slice(1)}`]
  if (typeof getter === 'function')
    return (getter as () => unknown).call(column)
  return source[name]
}

function readColumnLabel(column: unknown): string {
  const direct = readColumnValue(column, 'label')
    ?? readColumnValue(column, 'header')
  if (typeof direct === 'string')
    return direct
  const header = readColumnValue(column, 'header')
    ?? readColumnValue(column, 'label')
  const headerText = readColumnValue(header, 'text')
  if (typeof headerText === 'string')
    return headerText
  if (header && typeof header === 'object') {
    const getText = (header as Record<string, unknown>).getText
    if (typeof getText === 'function') {
      const text = (getText as () => unknown).call(header)
      if (typeof text === 'string')
        return text
    }
  }
  const property = readColumnValue(column, 'property')
  return typeof property === 'string' ? property : ''
}

function normalizeImportance(value: unknown): Ui5SuggestionImportance {
  return value === 'High' || value === 'Low' || value === 'Medium' || value === 'None'
    ? value
    : 'None'
}

function widthInRem(value: unknown, autoPopinWidth: unknown, baseFontSize: number): number {
  if (typeof value === 'string') {
    const match = /^\s*(\d+(?:\.\d+)?)\s*(px|em|rem)\s*$/i.exec(value)
    if (match) {
      const amount = Number(match[1])
      const unit = match[2]!.toLowerCase()
      return unit === 'px' ? amount / baseFontSize : amount
    }
  }
  const parsedAutoWidth = Number(autoPopinWidth)
  return Number.isFinite(parsedAutoWidth) && parsedAutoWidth >= 0 ? parsedAutoWidth : 8
}

function minScreenWidthInPixels(value: unknown, baseFontSize: number): number {
  if (typeof value !== 'string' || !value.trim())
    return 0
  const normalized = value.trim().toLowerCase()
  if (screenWidths[normalized] != null)
    return screenWidths[normalized]!
  const match = /^(\d+(?:\.\d+)?)(px|em|rem)$/i.exec(normalized)
  if (!match)
    return 0
  const amount = Number(match[1])
  return match[2]!.toLowerCase() === 'px' ? amount : amount * baseFontSize
}

/** Mirrors sap.m.Table auto-popin column ordering and minScreenWidth calculation. */
export function getSuggestionColumnLayout(
  columns: unknown[],
  options: { autoPopinMode: boolean, availableWidth: number, baseFontSize?: number },
): Ui5InputSuggestionColumnLayout[] {
  const baseFontSize = options.baseFontSize && options.baseFontSize > 0 ? options.baseFontSize : 16
  const visibleColumns = columns.map((source, index) => ({
    source,
    index,
    visible: readColumnValue(source, 'visible') !== false,
    importance: normalizeImportance(readColumnValue(source, 'importance')),
  })).filter(column => column.visible)

  const thresholds = new Map<number, { width: number, text: string }>()
  let autoMostImportantColumnIndex = -1
  if (options.autoPopinMode && visibleColumns.length) {
    const groups = (['High', 'Medium', 'Low'] as const).map(importance => visibleColumns.filter(column =>
      (column.importance === 'None' ? 'Medium' : column.importance) === importance,
    ))
    const mostImportantColumn = groups.find(group => group.length > 0)?.[0]
    autoMostImportantColumnIndex = mostImportantColumn?.index ?? -1
    let accumulatedWidth = 1.25 // SingleSelectMaster mode, table padding and border tolerance.
    for (const group of groups) {
      for (const column of group) {
        accumulatedWidth += widthInRem(
          readColumnValue(column.source, 'width'),
          readColumnValue(column.source, 'autoPopinWidth'),
          baseFontSize,
        )
        if (column.index !== autoMostImportantColumnIndex) {
          const threshold = Number(accumulatedWidth.toFixed(2))
          thresholds.set(column.index, { width: threshold * baseFontSize, text: `${threshold.toFixed(2)}rem` })
        }
      }
    }
  }

  let layouts = visibleColumns.map((column) => {
    const configuredDemandPopin = readColumnValue(column.source, 'demandPopin') === true
    const configuredMinScreenWidth = readColumnValue(column.source, 'minScreenWidth')
    const autoThreshold = thresholds.get(column.index)
    const minScreenWidth = options.autoPopinMode ? autoThreshold?.text ?? '' : String(configuredMinScreenWidth ?? '')
    const threshold = options.autoPopinMode
      ? autoThreshold?.width ?? 0
      : minScreenWidthInPixels(configuredMinScreenWidth, baseFontSize)
    const demandPopin = options.autoPopinMode
      ? column.index !== autoMostImportantColumnIndex
      : configuredDemandPopin
    const isHidden = threshold > 0 && options.availableWidth < threshold
    const importance = column.importance
    const label = readColumnLabel(column.source)
    const configuredWidth = readColumnValue(column.source, 'width')
    const configuredPopinDisplay = readColumnValue(column.source, 'popinDisplay')
    const popinDisplay: Ui5InputSuggestionColumnLayout['popinDisplay'] = configuredPopinDisplay === 'Inline' || configuredPopinDisplay === 'WithoutHeader'
      ? configuredPopinDisplay
      : 'Block'
    return {
      ...column,
      label,
      hidden: isHidden && !demandPopin,
      popin: isHidden && demandPopin,
      demandPopin,
      minScreenWidth,
      importance,
      popinDisplay,
      threshold,
      width: typeof configuredWidth === 'string' ? configuredWidth : null,
    }
  })

  // Match TableRenderer: if manual media settings hide every visible column,
  // keep the column with the smallest minScreenWidth rendered.
  if (layouts.length && layouts.every(column => column.hidden || column.popin)) {
    const fallback = [...layouts].sort((left, right) => left.threshold - right.threshold || left.index - right.index)[0]!
    layouts = layouts.map(column => column.index === fallback.index
      ? { ...column, hidden: false, popin: false }
      : column)
  }

  return layouts
}
