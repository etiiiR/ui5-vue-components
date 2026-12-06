export interface Ui5TimelineItemProps {
  dateTime?: Date | string
  filterValue?: string
  icon?: string
  iconTooltip?: string
  maxCharacters?: number
  status?: string
  title?: string
  text?: string
  userName?: string
  userNameClickable?: boolean
  userPicture?: string
}

export interface Ui5TimelineEntry extends Ui5TimelineItemProps {
  id?: string | number
}

export interface Ui5TimelineProps {
  alignment?: 'Left' | 'Right'
  axisOrientation?: 'Vertical' | 'Horizontal'
  data?: readonly Ui5TimelineEntry[]
  enableDoubleSided?: boolean
  enableScroll?: boolean
  growing?: boolean
  growingThreshold?: number
  groupByType?: 'None' | 'Year' | 'Month' | 'Day'
  height?: string
  noDataText?: string
  showHeaderBar?: boolean
  showIcons?: boolean
  showItemFilter?: boolean
  showSearch?: boolean
  showSort?: boolean
  sort?: boolean
  sortOldestFirst?: boolean
  width?: string
}

export function getTimelineDate(value?: Date | string) {
  if (!value)
    return null
  const date = new Date(value)
  return Number.isFinite(date.getTime()) ? date : null
}
