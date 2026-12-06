export type Ui5MicroChartSize = 'Auto' | 'XS' | 'S' | 'M' | 'L' | 'Responsive'
/** SAP semantic ValueColor names and themeable CSS colors. */
export type Ui5MicroChartColor = string

export interface Ui5MicroChartBaseProps {
  ariaLabel?: string
  size?: Ui5MicroChartSize
  width?: string
  height?: string
  isResponsive?: boolean
  hideOnNoData?: boolean
  noDataText?: string
  onPress?: (event: MouseEvent) => void
}

export interface Ui5MicroChartLabel {
  label: string
  color?: Ui5MicroChartColor
}

export interface Ui5MicroChartPoint {
  x: number
  y: number | null
}

export type Ui5AreaMicroChartPoint = Ui5MicroChartPoint
export type Ui5LineMicroChartPoint = Ui5MicroChartPoint
export type Ui5AreaMicroChartLabel = Ui5MicroChartLabel
export type Ui5ColumnMicroChartLabel = Ui5MicroChartLabel

export interface Ui5AreaMicroChartItem {
  points: readonly Ui5MicroChartPoint[]
  title?: string
  color?: Ui5MicroChartColor
}

interface AxisBounds {
  minXValue?: number
  maxXValue?: number
  minYValue?: number
  maxYValue?: number
}

export interface Ui5AreaMicroChartProps extends Ui5MicroChartBaseProps, AxisBounds {
  chart?: Ui5AreaMicroChartItem
  lines?: readonly Ui5AreaMicroChartItem[]
  target?: Ui5AreaMicroChartItem
  maxThreshold?: Ui5AreaMicroChartItem
  minThreshold?: Ui5AreaMicroChartItem
  innerMaxThreshold?: Ui5AreaMicroChartItem
  innerMinThreshold?: Ui5AreaMicroChartItem
  firstXLabel?: Ui5MicroChartLabel
  firstYLabel?: Ui5MicroChartLabel
  lastXLabel?: Ui5MicroChartLabel
  lastYLabel?: Ui5MicroChartLabel
  maxLabel?: Ui5MicroChartLabel
  minLabel?: Ui5MicroChartLabel
  colorPalette?: readonly Ui5MicroChartColor[]
  showLabel?: boolean
  view?: 'Normal' | 'Wide'
}

export interface Ui5LineMicroChartLine {
  points: readonly Ui5MicroChartPoint[]
  color?: Ui5MicroChartColor
  type?: 'Solid' | 'Dashed' | 'Dotted'
  showPoints?: boolean
}

export interface Ui5LineMicroChartProps extends Ui5MicroChartBaseProps, AxisBounds {
  points?: readonly Ui5MicroChartPoint[]
  lines?: readonly Ui5LineMicroChartLine[]
  color?: Ui5MicroChartColor
  threshold?: number
  thresholdDisplayValue?: string
  showThresholdLine?: boolean
  showThresholdValue?: boolean
  showPoints?: boolean
  leftTopLabel?: string
  rightTopLabel?: string
  leftBottomLabel?: string
  rightBottomLabel?: string
  showTopLabels?: boolean
  showBottomLabels?: boolean
}

export interface Ui5BulletMicroChartData {
  value: number | null
  color?: Ui5MicroChartColor
}

export interface Ui5BulletMicroChartProps extends Ui5MicroChartBaseProps {
  actual?: Ui5BulletMicroChartData
  thresholds?: readonly Ui5BulletMicroChartData[]
  forecastValue?: number
  targetValue?: number
  minValue?: number
  maxValue?: number
  actualValueLabel?: string
  deltaValueLabel?: string
  targetValueLabel?: string
  scale?: string
  scaleColor?: 'Lightest' | 'Light' | 'MediumLight' | 'Medium' | 'Dark' | 'Darkest'
  mode?: 'Actual' | 'Delta'
  showActualValue?: boolean
  showActualValueInDeltaMode?: boolean
  showDeltaValue?: boolean
  showTargetValue?: boolean
  showValueMarker?: boolean
  showThresholds?: boolean
  smallRangeAllowed?: boolean
}

export interface Ui5ColumnMicroChartData {
  value: number | null
  label?: string
  displayValue?: string
  color?: Ui5MicroChartColor
}

export interface Ui5ColumnMicroChartProps extends Ui5MicroChartBaseProps {
  columns?: readonly Ui5ColumnMicroChartData[]
  leftTopLabel?: Ui5MicroChartLabel
  rightTopLabel?: Ui5MicroChartLabel
  leftBottomLabel?: Ui5MicroChartLabel
  rightBottomLabel?: Ui5MicroChartLabel
  allowColumnLabels?: boolean
  showTopLabels?: boolean
  showBottomLabels?: boolean
}

export interface Ui5ComparisonMicroChartData {
  value: number | null
  title?: string
  displayValue?: string
  color?: Ui5MicroChartColor
}

export interface Ui5ComparisonMicroChartProps extends Ui5MicroChartBaseProps {
  data?: readonly Ui5ComparisonMicroChartData[]
  scale?: string
  minValue?: number
  maxValue?: number
  colorPalette?: readonly Ui5MicroChartColor[]
  view?: 'Normal' | 'Responsive' | 'Wide'
  shrinkable?: boolean
}

export interface Ui5DeltaMicroChartProps extends Ui5MicroChartBaseProps {
  value1?: number | null
  value2?: number | null
  title1?: string
  title2?: string
  displayValue1?: string
  displayValue2?: string
  deltaDisplayValue?: string
  color?: Ui5MicroChartColor
  view?: 'Normal' | 'Responsive' | 'Wide'
}

export interface Ui5StackedBarMicroChartBar {
  value: number | null
  valueColor?: Ui5MicroChartColor
  displayValue?: string
  label?: string
}

export interface Ui5StackedBarMicroChartProps extends Ui5MicroChartBaseProps {
  bars?: readonly Ui5StackedBarMicroChartBar[]
  maxValue?: number
  precision?: number
  displayZeroValue?: boolean
  showLabels?: boolean
}

export interface Ui5HarveyBallMicroChartItem {
  fraction: number | null
  fractionLabel?: string
  fractionScale?: string
  color?: Ui5MicroChartColor
  formattedLabel?: boolean
}

export interface Ui5HarveyBallMicroChartProps extends Ui5MicroChartBaseProps {
  total?: number | null
  totalLabel?: string
  totalScale?: string
  items?: readonly Ui5HarveyBallMicroChartItem[]
  colorPalette?: readonly Ui5MicroChartColor[]
  showTotal?: boolean
  showFractions?: boolean
  formattedLabel?: boolean
  alignContent?: 'Left' | 'Center' | 'Right'
  xsWidth?: boolean
}

export interface Ui5RadialMicroChartProps extends Ui5MicroChartBaseProps {
  total?: number | null
  fraction?: number | null
  percentage?: number | null
  valueColor?: Ui5MicroChartColor
  showPercentageSymbol?: boolean
  alignContent?: 'Left' | 'Center' | 'Right'
}

export interface Ui5InteractiveMicroChartDatum {
  key?: string
  label?: string
  value: number | null
  displayedValue?: string
  selected?: boolean
  color?: Ui5MicroChartColor
}

export type Ui5InteractiveBarChartBar = Ui5InteractiveMicroChartDatum
export type Ui5InteractiveDonutChartSegment = Ui5InteractiveMicroChartDatum

export interface Ui5InteractiveLineChartPoint extends Ui5InteractiveMicroChartDatum {
  secondaryLabel?: string
}

export interface Ui5InteractiveMicroChartProps extends Ui5MicroChartBaseProps {
  selectedKeys?: readonly string[]
  selectionEnabled?: boolean
  showError?: boolean
  errorMessageTitle?: string
  errorMessage?: string
}

export interface Ui5InteractiveBarChartProps extends Ui5InteractiveMicroChartProps {
  bars?: readonly Ui5InteractiveBarChartBar[]
  displayedBars?: number
  labelWidth?: string
  min?: number
  max?: number
}

export interface Ui5InteractiveDonutChartProps extends Ui5InteractiveMicroChartProps {
  segments?: readonly Ui5InteractiveDonutChartSegment[]
  displayedSegments?: number
  filled?: boolean
}

export interface Ui5InteractiveLineChartProps extends Ui5InteractiveMicroChartProps {
  points?: readonly Ui5InteractiveLineChartPoint[]
  displayedPoints?: number
  precedingPoint?: number
  succeedingPoint?: number
}

export interface Ui5MicroChartSelection<T extends Ui5InteractiveMicroChartDatum> {
  key: string
  item: T
  selected: boolean
  selectedItems: T[]
  selectedKeys: string[]
}
