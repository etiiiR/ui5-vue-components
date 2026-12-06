export interface Ui5ProcessFlowLane {
  laneId: string
  position?: number
  text: string
  iconSrc?: string
}

export interface Ui5ProcessFlowNode {
  nodeId: string
  laneId: string
  title: string
  titleAbbreviation?: string
  isTitleClickable?: boolean
  children?: readonly (string | { nodeId: string, label?: string })[]
  state?: string
  stateText?: string
  texts?: readonly string[]
  selected?: boolean
}

export interface Ui5ProcessFlowProps {
  lanes?: readonly Ui5ProcessFlowLane[]
  nodes?: readonly Ui5ProcessFlowNode[]
  scrollable?: boolean
  wheelZoomable?: boolean
  showLabels?: boolean
  width?: string
  height?: string
}
