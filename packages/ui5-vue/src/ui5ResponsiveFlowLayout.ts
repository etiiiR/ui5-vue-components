import type { Ui5ManagedObjectMetadata } from './ui5InputBaseMetadata'

export interface Ui5ResponsiveFlowLayoutData {
  minWidth?: number
  weight?: number
  linebreak?: boolean
  margin?: boolean
  linebreakable?: boolean
}

export interface Ui5ResponsiveFlowLayoutProps {
  id?: string
  responsive?: boolean
  ariaLabelledBy?: string[]
  /** ResponsiveFlowLayout#_getAccessibleRole: the role of the root (layouts using the control set one). */
  role?: string
  /** ResponsiveFlowLayout#_addContentClass: an extra class for the content of a control at a position of its line. */
  contentClass?: (childKey: string, index: number) => string | null | undefined
}

export interface Ui5ResponsiveFlowLayoutPublicApi {
  getId: () => string
  getDomRef: () => HTMLElement | null
  getMetadata: () => Ui5ManagedObjectMetadata
  getResponsive: () => boolean
  setResponsive: (value: boolean) => Ui5ResponsiveFlowLayoutPublicApi
}

/** One control of a row (ResponsiveFlowLayout#updateRows): its layout data and the controls kept on its line. */
export interface Ui5ResponsiveFlowItem<T> {
  child: T
  /** "<control id>-cont<row>_<index>" */
  id: string
  minWidth: number
  weight: number
  linebreakable: boolean
  padding: boolean
  breakWith: Array<Ui5ResponsiveFlowItem<T>>
}
export interface Ui5ResponsiveFlowRow<T> { cont: Array<Ui5ResponsiveFlowItem<T>> }

/** ResponsiveFlowLayout#updateRows: rows split at linebreak, non-linebreakable controls stay with the previous one. */
export function responsiveFlowLayoutRows<T>(entries: Array<{ child: T, id: string, data?: Ui5ResponsiveFlowLayoutData | null }>): Array<Ui5ResponsiveFlowRow<T>> {
  const rows: Array<Ui5ResponsiveFlowRow<T>> = []
  for (const { child, id, data } of entries) {
    if (!rows.length || data?.linebreak)
      rows.push({ cont: [] })
    const row = rows.at(-1)!
    const item: Ui5ResponsiveFlowItem<T> = {
      child,
      id: `${id}-cont${rows.length - 1}_${row.cont.length}`,
      minWidth: data?.minWidth ?? 100,
      weight: data?.weight ?? 1,
      linebreakable: data?.linebreakable ?? true,
      padding: data?.margin ?? true,
      breakWith: [],
    }
    const last = item.linebreakable ? undefined : row.cont.findLast(other => other.linebreakable)
    if (last)
      last.breakWith.push(item)
    else
      row.cont.push(item)
  }
  return rows
}

/** ResponsiveFlowLayout getTargetWrapping: a control starts a new line when the weighted widths exceed the width. */
export function responsiveFlowTargetWrapping<T>(row: Ui5ResponsiveFlowRow<T>, width: number): Array<Ui5ResponsiveFlowRow<T>> {
  const result: Array<Ui5ResponsiveFlowRow<T>> = []
  let lineStart = 0
  for (let j = 0; j < row.cont.length; j++) {
    let totalWeight = 0
    for (let k = lineStart; k <= j; k++)
      totalWeight += row.cont[k]!.weight
    let currentWidth = 0
    for (let k = lineStart; k <= j; k++)
      currentWidth += Math.max(Math.floor(width / totalWeight * row.cont[k]!.weight), row.cont[k]!.minWidth)
    if (!result.length || currentWidth > width) {
      if (result.length)
        lineStart = j
      result.push({ cont: [] })
    }
    result.at(-1)!.cont.push(row.cont[j]!)
  }
  return result
}

export interface Ui5ResponsiveFlowContainer<T> {
  item: Ui5ResponsiveFlowItem<T>
  /** Container width in percent and min-width in px. */
  width: number
  minWidth: number
  /** The widths of the controls of a multi container (the item first, then its breakWith controls). */
  multi: Array<{ item: Ui5ResponsiveFlowItem<T>, width: number }>
}

/** ResponsiveFlowLayout#renderContent: the percentages of the containers of a line (and of multi containers). */
export function responsiveFlowLine<T>(line: Ui5ResponsiveFlowRow<T>, width: number): Array<Ui5ResponsiveFlowContainer<T>> {
  const totalWeight = line.cont.reduce((sum, item) => sum + item.weight, 0)
  let rowWidth = 100
  return line.cont.map((item, j) => {
    let multiWeight = 0
    let minWidth = item.minWidth
    if (item.breakWith.length) {
      multiWeight = item.weight + item.breakWith.reduce((sum, other) => sum + other.weight, 0)
      minWidth = item.minWidth + item.breakWith.reduce((sum, other) => sum + other.minWidth, 0)
    }
    const percentMin = Math.ceil(width > 0 ? minWidth / width * 100 : 0)
    const percent = Math.floor(100 / totalWeight * item.weight)
    let containerWidth = percent !== 100 && percentMin > percent ? percentMin : percent
    containerWidth = Math.min(rowWidth, containerWidth)
    rowWidth -= containerWidth
    if (rowWidth > 0 && j === line.cont.length - 1)
      containerWidth += rowWidth
    const multi: Array<{ item: Ui5ResponsiveFlowItem<T>, width: number }> = []
    if (item.breakWith.length) {
      let total = Math.floor(100 / multiWeight * item.weight)
      multi.push({ item, width: total })
      item.breakWith.forEach((other, index) => {
        let share = Math.floor(100 / multiWeight * other.weight)
        total += share
        if (total < 100 && index === item.breakWith.length - 1)
          share += 100 - total
        multi.push({ item: other, width: share })
      })
    }
    return { item, width: containerWidth, minWidth, multi }
  })
}
