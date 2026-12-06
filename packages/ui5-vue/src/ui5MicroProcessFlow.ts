export type Ui5MicroProcessFlowRenderType = 'NoWrap' | 'Scrolling' | 'ScrollingWithResizer' | 'Wrap'
export type Ui5MicroProcessFlowState = 'Standard' | 'None' | 'Error' | 'Success' | 'Warning' | 'Information'

export interface Ui5MicroProcessFlowProps {
  ariaLabel?: string
  renderType?: Ui5MicroProcessFlowRenderType
  width?: string
}

export interface Ui5MicroProcessFlowItemProps {
  itemKey?: string
  icon?: string
  title?: string
  state?: Ui5MicroProcessFlowState
  showIntermediary?: boolean
  stepWidth?: string
  showSeparator?: boolean
}

export interface Ui5MicroProcessFlowItemPressEvent {
  item: Readonly<Ui5MicroProcessFlowItemProps>
  originalEvent: MouseEvent
  getParameter: (name: 'item') => Readonly<Ui5MicroProcessFlowItemProps>
}
