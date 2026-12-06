export interface Ui5GanttShape {
  id: string
  title: string
  startTime: Date | string | number
  endTime: Date | string | number
  progress?: number
  color?: string
  draggable?: boolean
}

export interface Ui5GanttRow {
  id: string
  title: string
  shapes?: readonly Ui5GanttShape[]
  children?: readonly Ui5GanttRow[]
}

export interface Ui5GanttRelationship {
  predecessor: string
  successor: string
  type?: 'FinishToStart' | 'StartToStart' | 'FinishToFinish' | 'StartToFinish'
}

export interface Ui5GanttChartProps {
  rows?: readonly Ui5GanttRow[]
  relationships?: readonly Ui5GanttRelationship[]
  startTime?: Date | string | number
  endTime?: Date | string | number
  shapeSelectionMode?: 'Single' | 'Multiple' | 'None'
  enableNowLine?: boolean
  enableVerticalLine?: boolean
  enableSelectAndDrag?: boolean
  showGanttHeader?: boolean
  snapTimeInterval?: number
  width?: string
  height?: string
  tableWidth?: string
}
