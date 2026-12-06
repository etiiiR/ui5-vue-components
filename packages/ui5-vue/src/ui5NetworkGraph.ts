export type Ui5NetworkGraphOrientation = 'LeftRight' | 'RightLeft' | 'TopBottom' | 'BottomTop'

export interface Ui5NetworkGraphNode {
  key: string
  title: string
  description?: string
  status?: string
  group?: string
  x?: number
  y?: number
  visible?: boolean
  selected?: boolean
}

export interface Ui5NetworkGraphLine {
  from: string
  to: string
  labelName?: string
  lineType?: 'Solid' | 'Dashed' | 'Dotted'
  arrowPosition?: 'None' | 'End'
}

export interface Ui5NetworkGraphGroup {
  key: string
  title: string
  collapsed?: boolean
}

export interface Ui5NetworkGraphProps {
  nodes?: readonly Ui5NetworkGraphNode[]
  lines?: readonly Ui5NetworkGraphLine[]
  groups?: readonly Ui5NetworkGraphGroup[]
  width?: string
  height?: string
  orientation?: Ui5NetworkGraphOrientation
  enableZoom?: boolean
  enableWheelZoom?: boolean
  enableDragAndDrop?: boolean
  loading?: boolean
  loadingText?: string
  noData?: boolean
  noDataText?: string
}
