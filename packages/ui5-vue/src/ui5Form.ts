import type { InjectionKey, Ref } from 'vue'
import type { Ui5GridData, Ui5GridDataSettings } from './ui5GridData'
import type { Ui5ResponsiveFlowLayoutData } from './ui5ResponsiveFlowLayout'
import { createUi5GridData } from './ui5GridData'

export interface Ui5FormLayout {
  backgroundDesign?: 'Solid' | 'Translucent' | 'Transparent'
}

export interface Ui5ColumnContainerData {
  columnsXL?: number
  columnsL?: number
  columnsM?: number
}

export interface Ui5ColumnElementData {
  cellsLarge?: number
  cellsSmall?: number
}

export interface Ui5ColumnLayout extends Ui5FormLayout, Ui5ColumnContainerData {
  type: 'ColumnLayout'
  labelCellsLarge?: number
  emptyCellsLarge?: number
  /** Pixels subtracted from the 600 / 1024 / 1440 breakpoints (sap.uxap.BlockBase form adjustment: 16). */
  breakpointOffset?: number
}

export interface Ui5ResponsiveGridLayout extends Ui5FormLayout, Ui5ColumnContainerData {
  type: 'ResponsiveGridLayout'
  labelSpanXL?: number
  labelSpanL?: number
  labelSpanM?: number
  labelSpanS?: number
  emptySpanXL?: number
  emptySpanL?: number
  emptySpanM?: number
  emptySpanS?: number
  adjustLabelSpan?: boolean
  singleContainerFullSize?: boolean
  breakpointXL?: number
  breakpointL?: number
  breakpointM?: number
}

/** Compatibility layout for applications migrating sap.ui.layout.form.GridLayout. */
export interface Ui5GridLayout extends Ui5FormLayout {
  type: 'GridLayout'
  singleColumn?: boolean
}

export interface Ui5GridContainerData {
  halfGrid?: boolean
}

export interface Ui5GridElementData {
  hCells?: number | `${number}` | 'auto' | 'full'
  vCells?: number
}

/** Compatibility layout backed by the Vue ResponsiveFlowLayout. */
export interface Ui5ResponsiveLayout extends Ui5FormLayout {
  type: 'ResponsiveLayout'
}

export type Ui5FormLayoutConfig = Ui5ColumnLayout | Ui5ResponsiveGridLayout | Ui5GridLayout | Ui5ResponsiveLayout
export type Ui5FormContainerLayoutData = Ui5ColumnContainerData | Ui5GridDataSettings | Ui5GridData | Ui5GridContainerData | Ui5ResponsiveFlowLayoutData
export type Ui5FormElementLayoutData = Ui5ColumnElementData | Ui5ResponsiveFlowLayoutData
export type Ui5FormFieldLayoutData = Ui5ColumnElementData | Ui5GridDataSettings | Ui5GridData | Ui5GridElementData | Ui5ResponsiveFlowLayoutData

export interface Ui5FormProps {
  id?: string
  title?: string
  editable?: boolean
  width?: string
  ariaLabelledBy?: readonly string[]
  layout?: Ui5FormLayoutConfig
}

export interface Ui5FormContainerProps {
  id?: string
  title?: string
  visible?: boolean
  expandable?: boolean
  ariaLabelledBy?: readonly string[]
  layoutData?: Ui5FormContainerLayoutData
}

export interface Ui5FormElementProps {
  id?: string
  label?: string
  labelFor?: string
  visible?: boolean
  layoutData?: Ui5FormElementLayoutData
  labelLayoutData?: Ui5FormFieldLayoutData
}

export interface Ui5SemanticFormElementProps extends Ui5FormElementProps {
  /** Display values, in field order. Null and undefined represent empty fields. */
  values?: readonly (string | number | null | undefined)[]
  fieldLabels?: readonly string[]
  delimiter?: string
}

type Breakpoint = 'S' | 'M' | 'L' | 'XL'

export interface Ui5FormLayoutState {
  type: Ui5FormLayoutConfig['type']
  columns: number
  label: number
  empty: number
  breakpoint: Breakpoint
  editable: boolean
  narrowColumn?: boolean
}

export const ui5FormLayoutKey: InjectionKey<Readonly<Ref<Ui5FormLayoutState>>> = Symbol('ui5FormLayout')
export const ui5FormContainerLayoutKey: InjectionKey<Readonly<Ref<Ui5FormLayoutState>>> = Symbol('ui5FormContainerLayout')
export const ui5FormVisibilityKey: InjectionKey<{
  count: Readonly<Ref<number>>
  register: () => () => void
}> = Symbol('ui5FormVisibility')

function bounded(value: number | undefined, fallback: number, min: number, max: number) {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0
    ? Math.max(min, Math.min(max, value))
    : fallback
}

export function resolveUi5ColumnLayout(layout: Ui5ColumnLayout, width: number, editable: boolean): Ui5FormLayoutState {
  const breakpoint = width > 1440 ? 'XL' : width > 1024 ? 'L' : width > 600 ? 'M' : 'S'
  const limits = { S: 1, M: 3, L: 4, XL: 6 }
  const columns = breakpoint === 'S' ? 1 : bounded(layout[`columns${breakpoint}`], breakpoint === 'M' ? 1 : 2, 1, limits[breakpoint])
  const narrowColumn = width / columns <= 600
  const label = narrowColumn ? 12 : bounded(layout.labelCellsLarge, 4, 1, 12)
  const empty = label === 12 ? 0 : bounded(layout.emptyCellsLarge, 0, 0, 11 - label)
  return { type: layout.type, columns, label, empty, breakpoint, editable, narrowColumn }
}

export function resolveUi5FormLayout(layout: Ui5FormLayoutConfig, width: number, editable: boolean): Ui5FormLayoutState {
  if (layout.type === 'ColumnLayout')
    return resolveUi5ColumnLayout(layout, width, editable)
  if (layout.type === 'GridLayout') {
    return { type: layout.type, columns: layout.singleColumn ? 8 : 16, label: 3, empty: 0, breakpoint: 'L', editable }
  }
  if (layout.type === 'ResponsiveLayout') {
    return { type: layout.type, columns: 1, label: 0, empty: 0, breakpoint: 'S', editable }
  }
  const m = layout.breakpointM ?? 600
  const l = Math.max(m, layout.breakpointL ?? 1024)
  const xl = Math.max(l, layout.breakpointXL ?? 1440)
  const breakpoint = width > xl ? 'XL' : width > l ? 'L' : width > m ? 'M' : 'S'
  const small = bounded(layout.labelSpanS, 12, 1, 12)
  const medium = bounded(layout.labelSpanM, 2, 1, 12)
  const large = bounded(layout.labelSpanL, 4, 1, 12)
  const columnsM = bounded(layout.columnsM, 1, 1, 12)
  const columnsL = bounded(layout.columnsL, Math.max(2, columnsM), columnsM, 12)
  const columns = { S: 1, M: columnsM, L: columnsL, XL: bounded(layout.columnsXL, columnsL, columnsL, 12) }[breakpoint]
  const align = layout.adjustLabelSpan !== false
  const labelL = align && columnsL === 1 ? medium : large
  const label = { S: small, M: align && columnsM > 1 ? large : medium, L: labelL, XL: bounded(layout.labelSpanXL, labelL, 1, 12) }[breakpoint]
  const emptyL = bounded(layout.emptySpanL, 0, 0, 11)
  const empty = { S: bounded(layout.emptySpanS, 0, 0, 11), M: bounded(layout.emptySpanM, 0, 0, 11), L: emptyL, XL: bounded(layout.emptySpanXL, emptyL, 0, 11) }[breakpoint]
  return { type: layout.type, columns, label, empty, breakpoint, editable }
}

export const ui5FormConfigKey: InjectionKey<Readonly<Ref<Ui5FormLayoutConfig>>> = Symbol('ui5FormConfig')

export function ui5FormGridData(data: Ui5FormContainerLayoutData | Ui5FormFieldLayoutData | undefined, breakpoint: Breakpoint) {
  if (!data)
    return {}
  const settings = data as Ui5GridDataSettings
  const legacy = ({ S: 'Small', M: 'Medium', L: 'Large', XL: null } as const)[breakpoint]
  const spanKey = `span${breakpoint}` as const
  const visibleKey = `visible${breakpoint}` as const
  const breakKey = `linebreak${breakpoint}` as const
  function size(value: string | null | undefined) {
    const parts = new Map(Array.from(value?.matchAll(/(XL|[LMS])(\d+)/g) ?? [], match => [match[1], Number(match[2])]))
    return parts.get(breakpoint) ?? (breakpoint === 'XL' ? parts.get('L') : undefined)
  }
  if ('getProperty' in data) {
    return {
      span: data.getProperty(spanKey) ?? size(data.getProperty('span')),
      indent: data.getProperty(`indent${breakpoint}`) ?? size(data.getProperty('indent')),
      visible: data.getProperty(visibleKey),
      linebreak: data.getProperty('linebreak') || data.getProperty(breakKey),
    }
  }
  return {
    span: settings[spanKey] ?? (legacy ? settings[`span${legacy}`] : undefined) ?? size(settings.span),
    indent: settings[`indent${breakpoint}`] ?? (legacy ? settings[`indent${legacy}`] : undefined) ?? size(settings.indent),
    visible: settings[visibleKey] ?? (legacy ? settings[`visibleOn${legacy}`] : undefined),
    linebreak: settings.linebreak || settings[breakKey],
  }
}

export function ui5FormContainerColumns(state: Ui5FormLayoutState, data?: Ui5FormContainerLayoutData) {
  if (state.type === 'GridLayout')
    return data && 'halfGrid' in data && data.halfGrid ? 8 : state.columns
  if (state.type === 'ResponsiveGridLayout')
    return bounded(ui5FormGridData(data, state.breakpoint).span, Math.floor(12 / state.columns), 1, 12)
  if (state.type !== 'ColumnLayout' || state.breakpoint === 'S')
    return 1
  return bounded((data as Ui5ColumnContainerData | undefined)?.[`columns${state.breakpoint}`], data && state.breakpoint !== 'M' ? Math.min(2, state.columns) : 1, 1, state.columns)
}

export function ui5FormElementCells(
  state: Ui5FormLayoutState,
  data: Ui5FormElementLayoutData | undefined,
  hasLabel: boolean,
  labelData?: Ui5FormFieldLayoutData,
  full = false,
) {
  const tracks = state.type === 'GridLayout' ? state.columns : 12
  let label = hasLabel ? state.label : 0
  if (hasLabel && state.type === 'ResponsiveGridLayout')
    label = bounded(ui5FormGridData(labelData, state.breakpoint).span, label, 1, tracks)
  if (hasLabel && state.type === 'ColumnLayout') {
    const settings = labelData as Ui5ColumnElementData | undefined
    label = bounded(state.narrowColumn ? settings?.cellsSmall : settings?.cellsLarge, label, 1, tracks)
  }
  if (hasLabel && state.type === 'GridLayout') {
    const hCells = labelData && 'hCells' in labelData ? Number(labelData.hCells) : undefined
    label = full ? tracks : bounded(hCells, label, 1, tracks)
  }
  const available = Math.max(1, tracks - (label === tracks ? 0 : label) - state.empty)
  const columnData = data as Ui5ColumnElementData | undefined
  const requested = state.narrowColumn ? columnData?.cellsSmall : columnData?.cellsLarge
  return { label, field: state.type === 'ColumnLayout' ? bounded(requested, available, 1, available) : available, tracks }
}

export function ui5FormFieldCells(state: Ui5FormLayoutState, available: number, data: readonly (Ui5FormFieldLayoutData | undefined)[]) {
  const items = data.map((entry) => {
    if (state.type === 'ResponsiveGridLayout') {
      const item = ui5FormGridData(entry, state.breakpoint)
      return { ...item, rows: 1 }
    }
    if (state.type === 'ColumnLayout') {
      const settings = entry as Ui5ColumnElementData | undefined
      const requested = state.narrowColumn ? settings?.cellsSmall : settings?.cellsLarge
      return { span: requested !== undefined && requested > 0 ? requested : undefined, indent: undefined, visible: true, linebreak: false, rows: 1 }
    }
    const legacy = entry as Ui5GridElementData | undefined
    const slots = legacy?.hCells
    return { span: slots === 'full' ? available : Number(slots) || undefined, indent: undefined, visible: true, linebreak: false, rows: Math.max(1, Math.trunc(legacy?.vCells ?? 1)) }
  })
  let free = available - items.reduce((sum, item) => sum + (item.visible === false ? 0 : (item.span ?? 0) + (item.indent ?? 0)), 0)
  let auto = items.filter(item => item.visible !== false && item.span === undefined).length
  return items.map((item) => {
    let span = item.span
    if (item.visible !== false && span === undefined) {
      span = Math.max(1, Math.floor(free / auto))
      free -= span
      auto--
    }
    return { ...item, span: bounded(span, 1, 1, available) }
  })
}

/*
 * ColumnLayout (SAPUI5 1.153 ColumnLayout / ColumnLayoutRenderer): container spans, label and field cells and the media
 * classes, ported 1:1 so the Form renders SAPUI5's DOM for this layout.
 */
interface Sizes { Size: number, Break: boolean, FirstRow: boolean }
export interface Ui5ColumnContainerSize { S: Sizes, M: Sizes, L: Sizes, XL: Sizes }
export interface Ui5ColumnLayoutColumns { M: number, L: number, XL: number }

/** ColumnLayout#_getContainerSize: span, break and first-row flags of a container per size. */
export function columnLayoutContainerSize(containers: ReadonlyArray<{ elements: number, layoutData?: Ui5ColumnContainerData }>, index: number, columns: Ui5ColumnLayoutColumns): Ui5ColumnContainerSize {
  const own = containers[index]!.layoutData
  const size = (): Sizes => ({ Size: 1, Break: false, FirstRow: false })
  const options: Ui5ColumnContainerSize = { S: size(), M: size(), L: size(), XL: size() }
  const ld = (data: Ui5ColumnContainerData | undefined) => data ? { M: data.columnsM ?? 1, L: data.columnsL ?? 2, XL: data.columnsXL ?? 2 } : null
  const defaults = (count: number, target: Sizes, total: number, position: number, maxContainer: boolean) => {
    if (total < count) {
      target.Size = Math.floor(count / total)
      if (maxContainer && target.Size * total < count)
        target.Size = target.Size + count - target.Size * total
    }
    target.Break = count > 1 && position > 0 && position % count === 0
    target.FirstRow = total > 1 && position < count
  }
  const ownLd = ld(own)
  if (ownLd) {
    options.M.Size = ownLd.M
    options.L.Size = ownLd.L
    options.XL.Size = ownLd.XL
  }
  if (containers.length === 1) {
    if (!ownLd) {
      options.M.Size = columns.M
      options.L.Size = columns.L
      options.XL.Size = columns.XL
    }
    for (const key of ['S', 'M', 'L', 'XL'] as const)
      options[key].FirstRow = true
    return options
  }
  let maxElements = 0
  let maxContainer = 0
  let usedLd = false
  let defaultContainers = 0
  const remaining = { ...columns }
  containers.forEach((container, position) => {
    const other = ld(container.layoutData)
    if (!other) {
      if (maxElements < container.elements) {
        maxElements = container.elements
        maxContainer = position
      }
      defaultContainers++
    }
    else {
      usedLd = true
      remaining.M -= other.M
      remaining.L -= other.L
      remaining.XL -= other.XL
    }
  })
  options.S.FirstRow = containers.length > 1 && index === 0
  options.S.Break = index > 0
  if (!usedLd) {
    for (const key of ['M', 'L', 'XL'] as const)
      defaults(columns[key], options[key], containers.length, index, index === maxContainer)
    return options
  }
  if (!ownLd) {
    for (const key of ['M', 'L', 'XL'] as const) {
      if (defaultContainers < remaining[key])
        defaults(remaining[key], options[key], defaultContainers, index, index === maxContainer)
    }
  }
  const rows = { M: { columns: 0, lineBreak: false, first: true }, L: { columns: 0, lineBreak: false, first: true }, XL: { columns: 0, lineBreak: false, first: true } }
  const lineBreak = (row: typeof rows.M, count: number, used: number) => {
    if (used) {
      if (row.columns + used <= count) {
        row.columns += used
        row.lineBreak = false
      }
      else {
        row.columns = used
        row.lineBreak = count > 1
        row.first = false
      }
    }
    else if (row.columns < count) {
      row.columns++
      row.lineBreak = false
    }
    else {
      row.columns = 1
      row.lineBreak = count > 1
      row.first = false
    }
  }
  for (let position = 0; position <= index; position++) {
    const other = ld(containers[position]!.layoutData)
    for (const key of ['M', 'L', 'XL'] as const)
      lineBreak(rows[key], columns[key], other ? other[key] : 0)
  }
  for (const key of ['M', 'L', 'XL'] as const) {
    options[key].Break = rows[key].lineBreak
    options[key].FirstRow = rows[key].first
  }
  return options
}

interface CellSize { Size: number, Break: boolean, Space: number }
export interface Ui5ColumnFieldSize { S: CellSize, L: CellSize }

/**
 * ColumnLayout#_getFieldSize: the cells of the label (field === 'label') or of a field of an element on small and large
 * sizes, from the ColumnElementData of the label and the fields.
 */
export function columnLayoutFieldSize(element: { label?: Ui5ColumnElementData | null | false, fields: ReadonlyArray<Ui5ColumnElementData | null | undefined> }, field: number | 'label', labelCellsLarge: number, emptyCellsLarge: number): Ui5ColumnFieldSize {
  const COLUMNS = 12
  const hasLabel = element.label !== false && element.label !== undefined
  const labelLd = element.label || null
  const ld = field === 'label' ? labelLd : element.fields[field] ?? null
  const options: Ui5ColumnFieldSize = { S: { Size: COLUMNS, Break: false, Space: 0 }, L: { Size: COLUMNS, Break: false, Space: 0 } }
  let labelS = COLUMNS
  let labelL = labelCellsLarge
  const small = (data: Ui5ColumnElementData) => data.cellsSmall ?? 12
  const large = (data: Ui5ColumnElementData) => data.cellsLarge ?? 8
  if (ld) {
    options.S.Size = small(ld) === -1 ? COLUMNS : small(ld)
    options.L.Size = large(ld) === -1 ? COLUMNS : large(ld)
  }
  if (field === 'label') {
    if (!ld || small(ld) === -1)
      options.S.Size = labelS
    if (!ld || large(ld) === -1)
      options.L.Size = labelL
    return options
  }
  let columnsS = COLUMNS
  let columnsL = COLUMNS - emptyCellsLarge
  if (hasLabel) {
    if (labelLd) {
      labelS = small(labelLd) === -1 ? labelS : small(labelLd)
      labelL = large(labelLd) === -1 ? labelL : large(labelLd)
    }
    if (labelS < COLUMNS)
      columnsS -= labelS
    if (labelL < COLUMNS)
      columnsL -= labelL
  }
  else {
    labelS = 0
    labelL = 0
  }
  const fields = element.fields
  if (fields.length === 1) {
    if (!ld || small(ld) === -1)
      options.S.Size = columnsS
    else if (hasLabel && options.S.Size > columnsS)
      options.S.Break = true
    if (!ld || large(ld) === -1)
      options.L.Size = columnsL
    else if (hasLabel && options.L.Size > columnsL)
      options.L.Break = true
    return options
  }
  interface Row { available: number, first: number, last: number, firstDefault: number, defaults: number }
  const newRow = (available: number, first = 0): Row => ({ available, first, last: 999, firstDefault: -1, defaults: 0 })
  const rowsS: Row[] = [newRow(columnsS)]
  const rowsL: Row[] = [newRow(columnsL)]
  const create = (rows: Row[], index: number, count: number) => {
    rows.at(-1)!.last = index - 1
    rows.push(newRow(count, index))
  }
  const checkLd = (rows: Row[], cells: number, useColumns: number, index: number) => {
    const row = rows.at(-1)!
    if (row.available - row.defaults < cells)
      create(rows, index, cells <= useColumns ? useColumns : COLUMNS)
    rows.at(-1)!.available -= cells
  }
  const checkDefault = (rows: Row[], count: number, index: number) => {
    if (rows.at(-1)!.available === rows.at(-1)!.defaults)
      create(rows, index, count)
    const row = rows.at(-1)!
    if (row.firstDefault < 0)
      row.firstDefault = index
    row.defaults++
  }
  fields.forEach((data, index) => {
    if (data && small(data) > 0)
      checkLd(rowsS, small(data), columnsS, index)
    else
      checkDefault(rowsS, columnsS, index)
    if (data && large(data) > 0)
      checkLd(rowsL, large(data), columnsL, index)
    else
      checkDefault(rowsL, columnsL, index)
  })
  const determine = (rows: Row[], ldCells: number, target: CellSize, labelSize: number) => {
    const row = rows.find(item => field >= item.first && field <= item.last)!
    if (ldCells <= 0)
      target.Size = Math.floor(row.available / row.defaults)
    if (field === row.first && field > 0) {
      target.Break = true
      if (labelSize > 0 && labelSize < COLUMNS && target.Size <= COLUMNS - labelSize)
        target.Space = labelSize
    }
    if (field === row.firstDefault) {
      const remain = row.available - row.defaults * target.Size
      if (remain > 0)
        target.Size += remain
    }
  }
  determine(rowsS, ld ? small(ld) : -1, options.S, labelS)
  determine(rowsL, ld ? large(ld) : -1, options.L, labelL)
  return options
}

/** ColumnLayout#_reflow: the media class and wide / small columns from the layout width. */
export function columnLayoutMedia(width: number, layout: { columnsM: number, columnsL: number, columnsXL: number, labelCellsLarge: number, breakpointOffset?: number }) {
  let media: 'Phone' | 'Tablet' | 'Desktop' | 'LargeDesktop' = 'Phone'
  let columns = 1
  const offset = layout.breakpointOffset ?? 0
  if (width > 600 - offset && width <= 1024 - offset) {
    media = 'Tablet'
    columns = layout.columnsM
  }
  else if (width > 1024 - offset && width <= 1440 - offset) {
    media = 'Desktop'
    columns = layout.columnsL
  }
  else if (width > 1440 - offset) {
    media = 'LargeDesktop'
    columns = layout.columnsXL
  }
  return { media, wide: layout.labelCellsLarge < 12 && width / columns > 600 }
}

/** One visible FormContainer of a ColumnLayout Form: its element count and layout data decide every container's span. */
export interface Ui5FormColumnContainerEntry {
  id: string
  elements: number
  layoutData?: Ui5ColumnContainerData
  element: HTMLElement | null
  /** Setup order of the container (document order for the initial rendering). */
  order: number
  /** FormLayout#isContainerLabelled: title, toolbar, ariaLabelledBy or expander. */
  labelled: boolean
}
export const ui5FormColumnRegistryKey: InjectionKey<{
  entries: Readonly<Ref<readonly Ui5FormColumnContainerEntry[]>>
  register: (entry: Ui5FormColumnContainerEntry) => () => void
  nextOrder: () => number
}> = Symbol('ui5FormColumnRegistry')
/** A FormContainer counts its visible FormElements (ColumnLayout#_getContainerSize uses the largest container). */
export const ui5FormContainerElementsKey: InjectionKey<{ register: () => () => void }> = Symbol('ui5FormContainerElements')

/*
 * ResponsiveGridLayout (SAPUI5 1.153 ResponsiveGridLayout): each container is a Grid of its labels and fields, inside a
 * ResponsiveGridLayoutPanel when it has a title / toolbar / expander; several containers sit in a main Grid. The GridData
 * of every label, field and container is computed here like the layout's _getLayoutDataForControl / _setLayoutDataForLinebreak.
 */
export interface Ui5ResponsiveGridLayoutSettings {
  labelSpanXL: number
  labelSpanL: number
  labelSpanM: number
  labelSpanS: number
  adjustLabelSpan: boolean
  emptySpanXL: number
  emptySpanL: number
  emptySpanM: number
  emptySpanS: number
  columnsXL: number
  columnsL: number
  columnsM: number
  singleContainerFullSize: boolean
  breakpointXL: number
  breakpointL: number
  breakpointM: number
  backgroundDesign: 'Solid' | 'Translucent' | 'Transparent'
}
export function responsiveGridLayoutSettings(layout: Ui5ResponsiveGridLayout): Ui5ResponsiveGridLayoutSettings {
  return {
    labelSpanXL: layout.labelSpanXL ?? -1,
    labelSpanL: layout.labelSpanL ?? 4,
    labelSpanM: layout.labelSpanM ?? 2,
    labelSpanS: layout.labelSpanS ?? 12,
    adjustLabelSpan: layout.adjustLabelSpan ?? true,
    emptySpanXL: layout.emptySpanXL ?? -1,
    emptySpanL: layout.emptySpanL ?? 0,
    emptySpanM: layout.emptySpanM ?? 0,
    emptySpanS: layout.emptySpanS ?? 0,
    columnsXL: layout.columnsXL ?? -1,
    columnsL: layout.columnsL ?? 2,
    columnsM: layout.columnsM ?? 1,
    singleContainerFullSize: layout.singleContainerFullSize ?? true,
    breakpointXL: layout.breakpointXL ?? 1440,
    breakpointL: layout.breakpointL ?? 1024,
    breakpointM: layout.breakpointM ?? 600,
    backgroundDesign: layout.backgroundDesign ?? 'Translucent',
  }
}

type GridSize = 'XL' | 'L' | 'M' | 'S'
const GRID_SIZES: readonly GridSize[] = ['XL', 'L', 'M', 'S']
/** GridData#_getEffectiveSpan{XLarge,Large,Medium,Small} (XL falls back to L, like the layout's oXL.getEffectiveSpan). */
export function gridDataEffectiveSpan(data: Ui5GridData, size: GridSize): number | undefined {
  const own = (property: 'spanXL' | 'spanL' | 'spanM' | 'spanS', pattern: RegExp) => {
    const value = data.getProperty(property) as number | null
    if (value && value > 0 && value < 13)
      return value
    const match = pattern.exec((data.getProperty('span') as string | null) ?? '')
    return match ? Number.parseInt(match[1]!) : undefined
  }
  const large = () => own('spanL', /\bL([1-9]|1[0-2])(?:\s|$)/i)
  if (size === 'XL')
    return own('spanXL', /XL([1-9]|1[0-2])(?:\s|$)/i) || large()
  if (size === 'L')
    return large()
  if (size === 'M')
    return own('spanM', /M([1-9]|1[0-2])(?:\s|$)/i)
  return own('spanS', /S([1-9]|1[0-2])(?:\s|$)/i)
}
const emptySpan = (settings: Ui5ResponsiveGridLayoutSettings, size: GridSize) => size === 'XL' ? (settings.emptySpanXL < 0 ? settings.emptySpanL : settings.emptySpanXL) : settings[`emptySpan${size}`]

/** The label spans of a container (labelSpan* with the adjustLabelSpan rules). */
export function responsiveGridLabelSpans(settings: Ui5ResponsiveGridLayoutSettings, visibleContainers: number, containerData: Ui5GridData | null): Record<GridSize, number> {
  const spans: Record<GridSize, number> = { XL: settings.labelSpanXL, L: settings.labelSpanL, M: settings.labelSpanM, S: settings.labelSpanS }
  if (settings.adjustLabelSpan) {
    if (visibleContainers >= 1 && settings.columnsM > 1)
      spans.M = settings.labelSpanL
    if (containerData && gridDataEffectiveSpan(containerData, 'L') === 12) {
      spans.L = settings.labelSpanM
      spans.M = settings.labelSpanM
    }
    if (visibleContainers === 1 || settings.columnsL === 1) {
      spans.L = settings.labelSpanM
      spans.M = settings.labelSpanM
    }
  }
  if (spans.XL < 0)
    spans.XL = spans.L
  return spans
}

/** The GridData of a label without own GridData: a line break and the label spans. */
export function responsiveGridLabelData(spans: Record<GridSize, number>): Ui5GridData {
  return createUi5GridData({ span: `XL${spans.XL} L${spans.L} M${spans.M} S${spans.S}`, linebreak: true, indentXL: 0, indentL: 0, indentM: 0, indentS: 0 })._setStylesInternal('sapUiFormElementLbl')
}

/** The GridData of a field without own GridData: its share of the space next to the label, wrapping to new rows. */
export function responsiveGridFieldData(settings: Ui5ResponsiveGridLayoutSettings, spans: Record<GridSize, number>, label: { data: Ui5GridData | null } | null, fields: ReadonlyArray<Ui5GridData | null>, index: number): Ui5GridData {
  interface SizeState { id: GridSize, labelSpan: number, span: number, spanFields: number, firstField: boolean, defaultFields: number, row: number, myRow: boolean, freeFields: number, finished: boolean }
  const states: SizeState[] = GRID_SIZES.map(id => ({ id, labelSpan: spans[id], span: 0, spanFields: 0, firstField: false, defaultFields: 0, row: 0, myRow: false, freeFields: 0, finished: false }))
  for (const state of states) {
    state.span = 12 - emptySpan(settings, state.id)
    if (label) {
      const effective = label.data ? gridDataEffectiveSpan(label.data, state.id) : undefined
      if (effective)
        state.labelSpan = effective
      if (state.labelSpan < 12)
        state.span -= state.labelSpan
    }
    state.spanFields = state.span
  }
  let defaultFields = 1
  let firstField = false
  fields.forEach((data, position) => {
    if (position !== index) {
      if (data) {
        for (const state of states) {
          const effective = gridDataEffectiveSpan(data, state.id)
          if (effective && effective < state.span)
            state.span -= effective
        }
      }
      else {
        defaultFields++
      }
    }
    else if (defaultFields === 1) {
      firstField = true
    }
  })
  const multiLine: SizeState[] = []
  for (const state of states) {
    state.firstField = firstField
    state.defaultFields = defaultFields
    if (state.span < defaultFields) {
      Object.assign(state, { defaultFields: 0, row: 0, myRow: false, freeFields: state.spanFields, span: state.spanFields, finished: false })
      multiLine.push(state)
    }
  }
  if (multiLine.length) {
    fields.forEach((data, position) => {
      const fieldData = position !== index ? data : null
      for (const state of multiLine) {
        if (state.finished)
          continue
        let effective = 1
        if (fieldData) {
          effective = gridDataEffectiveSpan(fieldData, state.id) ?? 0
          state.span -= effective
        }
        if (state.freeFields >= effective) {
          state.freeFields -= effective
          if (!fieldData)
            state.defaultFields++
        }
        else if (state.myRow) {
          state.finished = true
        }
        else {
          state.freeFields = state.spanFields - effective
          state.row++
          if (fieldData) {
            state.defaultFields = 0
            state.span = state.spanFields - effective
          }
          else {
            state.defaultFields = 1
            state.span = state.spanFields
          }
          if (position === index)
            state.firstField = true
        }
        if (position === index)
          state.myRow = true
      }
    })
  }
  const settingsOut: Ui5GridDataSettings = {}
  const parts: string[] = []
  for (const state of states) {
    let span: number
    if (state.id !== 'S' || state.labelSpan < 12) {
      const base = Math.floor(state.span / state.defaultFields)
      span = state.firstField ? base + (state.span - base * state.defaultFields) : base
    }
    else {
      span = 12
    }
    parts.push(`${state.id}${span}`)
    const breakHere = state.firstField && state.row > 0
    settingsOut[`linebreak${state.id}`] = breakHere
    settingsOut[`indent${state.id}`] = breakHere ? state.labelSpan : 0
  }
  settingsOut.span = parts.join(' ')
  settingsOut.linebreak = firstField && !label
  return createUi5GridData(settingsOut)
}

/** ResponsiveGridLayout _setLayoutDataForLinebreak: line breaks and the first / last row and column classes of a container. */
export function responsiveGridContainerData(settings: Ui5ResponsiveGridLayoutSettings, position: number, total: number, next: Ui5GridData | null): Ui5GridData {
  const { columnsM, columnsL, columnsXL } = settings
  const lastRow = (columns: number) => position > columns * (Math.ceil(total / columns) - 1)
  const flags = {
    breakL: position % columnsL === 1,
    lastL: position % columnsL === 0,
    lastRowL: lastRow(columnsL),
    firstRowL: position <= columnsL,
    breakM: position % columnsM === 1,
    lastM: position % columnsM === 0,
    lastRowM: lastRow(columnsM),
    firstRowM: position <= columnsM,
    breakXL: false,
    lastXL: position % columnsL === 0,
    lastRowXL: lastRow(columnsL),
    firstRowXL: position <= columnsL,
  }
  if (columnsXL > 0) {
    flags.breakXL = position % columnsXL === 1
    flags.lastXL = position % columnsXL === 0
    flags.lastRowXL = lastRow(columnsXL)
    flags.firstRowXL = position <= columnsXL
  }
  if (next) {
    const nextBreak = (size: 'XL' | 'L' | 'M') => next.getProperty('linebreak') || next.getProperty(`linebreak${size}`)
    if (nextBreak('XL')) {
      flags.lastXL = true
      flags.lastRowXL = false
    }
    if (nextBreak('L')) {
      flags.lastL = true
      flags.lastRowL = false
    }
    if (nextBreak('M')) {
      flags.lastM = true
      flags.lastRowM = false
    }
  }
  const styles = [
    flags.lastXL && 'sapUiFormResGridLastContXL',
    flags.lastL && 'sapUiFormResGridLastContL',
    flags.lastM && 'sapUiFormResGridLastContM',
    flags.lastRowXL && 'sapUiFormResGridLastRowXL',
    flags.lastRowL && 'sapUiFormResGridLastRowL',
    flags.lastRowM && 'sapUiFormResGridLastRowM',
    flags.firstRowXL && 'sapUiFormResGridFirstRowXL',
    flags.firstRowL && 'sapUiFormResGridFirstRowL',
    flags.firstRowM && 'sapUiFormResGridFirstRowM',
  ].filter(Boolean).join(' ')
  const data = createUi5GridData({ linebreakL: flags.breakL, linebreakM: flags.breakM, ...(columnsXL > 0 ? { linebreakXL: flags.breakXL } : {}) })
  return data._setStylesInternal(styles)
}

/** ResponsiveGridLayout _createMainGrid: the default span of the main Grid from the column counts. */
export function responsiveGridMainDefaultSpan(settings: Ui5ResponsiveGridLayoutSettings) {
  const xl = settings.columnsXL >= 0 ? `XL${Math.floor(12 / settings.columnsXL)} ` : ''
  return `${xl}L${Math.floor(12 / settings.columnsL)} M${Math.floor(12 / settings.columnsM)} S12`
}

/** The container Grid media of a single container: its width against the layout breakpoints (inclusive). */
export function responsiveGridMedia(width: number, settings: Pick<Ui5ResponsiveGridLayoutSettings, 'breakpointM' | 'breakpointL' | 'breakpointXL'>) {
  return width <= settings.breakpointM ? 'Phone' : width <= settings.breakpointL ? 'Tablet' : width <= settings.breakpointXL ? 'Desktop' : 'LargeDesktop'
}

/** What a ResponsiveGridLayout Form tells its containers: the main Grid media (null without a main Grid) and the visible container count. */
export const ui5FormResponsiveGridKey: InjectionKey<{
  mainGridMedia: () => 'Phone' | 'Tablet' | 'Desktop' | 'LargeDesktop' | null
  visibleContainers: () => number
}> = Symbol('ui5FormResponsiveGrid')
