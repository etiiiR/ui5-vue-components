export type Ui5VizType = 'bar' | 'column' | 'line' | 'donut' | 'pie'

export interface Ui5VizField {
  name: string
  value: string | ((row: Readonly<Record<string, unknown>>) => unknown)
}

export interface Ui5VizDataset {
  dimensions: readonly Ui5VizField[]
  measures: readonly Ui5VizField[]
  data: readonly Readonly<Record<string, unknown>>[]
}

export interface Ui5VizFeed {
  uid: string
  type: 'Dimension' | 'Measure'
  values: readonly string[]
}

export interface Ui5VizProperties {
  title?: { text?: string, visible?: boolean }
  legend?: { visible?: boolean }
  plotArea?: { colorPalette?: readonly string[] }
  interaction?: { selectability?: { mode?: 'single' | 'multiple' | 'none' } }
}

export interface Ui5VizFrameProps {
  vizType?: Ui5VizType
  dataset?: Ui5VizDataset
  feeds?: readonly Ui5VizFeed[]
  vizProperties?: Ui5VizProperties
  legendVisible?: boolean
  width?: string
  height?: string
  noDataText?: string
}
