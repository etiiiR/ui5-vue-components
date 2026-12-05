import type { VNode } from 'vue'
import type { Ui5FormElementParts } from './ui5FormElementParts'
import { h } from 'vue'
import Ui5Button from '../Ui5Button.vue'
import Ui5FormElement from '../Ui5FormElement.vue'
import { getUi5LayoutMessage } from '../ui5LayoutMessages'
import Ui5Title from '../Ui5Title.vue'

type SlotFn = (scope?: unknown) => unknown
export function ui5VNodeSlots(node: VNode) {
  return node.children && typeof node.children === 'object' && !Array.isArray(node.children) ? node.children as Record<string, SlotFn | undefined> : {}
}

/** A FormContainer as the layouts see it: header parts, expander state and its (FormElement) children. */
export interface Ui5FormLayoutContainer {
  id: string
  node: VNode
  title: string | undefined
  titleSlot: SlotFn | undefined
  toolbarSlot: SlotFn | undefined
  expandable: boolean
  expanded: boolean
  toggle: () => void
  layoutData: unknown
  elements: VNode[]
}

/**
 * FormLayoutRenderer#renderHeader for a container: the toolbar, or the title (sap.m.Title H5 with H6 style) and, for an
 * expandable container, the "--head" with the expander button.
 */
export function ui5FormContainerHeader(container: Ui5FormLayoutContainer): VNode[] {
  if (container.toolbarSlot)
    return [container.toolbarSlot() as VNode]
  if (!container.title && !container.titleSlot)
    return []
  const titleId = `${container.id}--title`
  const title = (withClass: boolean) => container.titleSlot
    ? h(Ui5Title, { id: titleId, class: withClass ? 'sapUiFormTitle' : undefined, level: 'H5', titleStyle: 'H6' }, { default: container.titleSlot })
    : h(Ui5Title, { id: titleId, class: withClass ? 'sapUiFormTitle' : undefined, level: 'H5', titleStyle: 'H6', text: container.title })
  if (!container.expandable)
    return [title(true)]
  return [h('div', { id: `${container.id}--head`, class: 'sapUiFormTitle sapUiFormTitleExpandable' }, [
    h(Ui5Button, {
      id: `${container.id}--Exp`,
      type: 'Transparent',
      icon: container.expanded ? 'sap-icon://slim-arrow-down' : 'sap-icon://slim-arrow-right',
      tooltip: getUi5LayoutMessage(container.expanded ? 'FORM_COLLAPSE' : 'FORM_EXPAND'),
      onPress: container.toggle,
    }),
    title(false),
  ])]
}
/** FormLayout#hasLabelledContainers: a container with title, toolbar or expander. */
export function ui5FormContainerLabelled(container: Ui5FormLayoutContainer) {
  return Boolean(container.title || container.titleSlot || container.toolbarSlot || container.expandable)
}

/** sap.ui.layout.form.GridElementData of a field or label (hCells "auto" when not set). */
export function ui5GridElementData(data: unknown): { hCells: string, vCells: number } | null {
  if (!data || typeof data !== 'object' || !('hCells' in data || 'vCells' in data))
    return null
  const { hCells, vCells } = data as { hCells?: unknown, vCells?: unknown }
  return { hCells: hCells === undefined || hCells === null ? 'auto' : String(hCells), vCells: typeof vCells === 'number' && vCells > 0 ? vCells : 1 }
}
/** sap.ui.layout.form.GridContainerData#halfGrid */
export function ui5GridContainerHalf(data: unknown) {
  return Boolean(data && typeof data === 'object' && (data as { halfGrid?: unknown }).halfGrid)
}

interface GridElement {
  visible: boolean
  parts: Ui5FormElementParts
}
/** A reserved row of a rowspan field: cells already used, separator cell set, label cells left free. */
type Reserved = 'full' | { cells: number, middle: boolean, label: number }

function td(attributes: Record<string, unknown>, children?: VNode[]) {
  return h('td', attributes, children)
}
function isFullSize(element: GridElement) {
  return element.parts.fields.length === 1 && ui5GridElementData(element.parts.fieldLayoutData[0])?.hCells === 'full'
}

/** GridLayoutRenderer#renderElement: the label and field cells of one row; returns the rows reserved by rowspans. */
function renderElement(cells: VNode[], element: GridElement, half: boolean, available: number, separator: boolean, reserved: Reserved[]): Reserved[] {
  const { label, fields, fieldLayoutData } = element.parts
  let iCells = available
  if (isFullSize(element)) {
    if (reserved.length > 0 && reserved[0] !== 'full')
      return reserved // Too many fields for one row.
    if (separator)
      iCells++
    if (label && reserved[0] !== 'full') {
      cells.push(td({ colspan: iCells, class: 'sapUiFormElementLbl sapUiGridLabelFull' }, [label]))
      return ['full']
    }
    reserved.splice(0, 1)
    const rowspan = ui5GridElementData(fieldLayoutData[0])?.vCells ?? 1
    const attributes: Record<string, unknown> = { colspan: iCells }
    if (rowspan > 1 && half) {
      attributes.rowspan = rowspan
      for (let x = 0; x < rowspan - 1; x++)
        reserved.push({ cells: iCells, middle: false, label: 0 })
    }
    cells.push(td(attributes, [fields[0]!]))
    return reserved
  }
  let middleSet = false
  let labelFromRowspan = 0
  const first = reserved[0]
  if (first && first !== 'full' && first.cells > 0) {
    iCells = iCells - first.cells + first.label
    middleSet = first.middle
    labelFromRowspan = first.label
    reserved.splice(0, 1)
  }
  let labelCells = labelFromRowspan
  if (label || labelFromRowspan > 0) {
    labelCells = 3
    if (label && labelFromRowspan === 0) {
      const hCells = ui5GridElementData(element.parts.labelLayoutData)?.hCells
      if (hCells && hCells !== 'auto' && hCells !== 'full')
        labelCells = Number.parseInt(hCells)
    }
    cells.push(td({ colspan: labelCells, class: 'sapUiFormElementLbl' }, label ? [label] : undefined))
    iCells -= labelCells
  }
  let cellsUsed = 0
  if (fields.length > 0) {
    const data = fieldLayoutData.map(ui5GridElementData)
    let autoCells = iCells
    let autoFields = fields.length
    for (const item of data) {
      if (item && item.hCells !== 'auto') {
        autoCells -= Number.parseInt(item.hCells)
        autoFields--
      }
    }
    let autoIndex = 0
    let autoCellsUsed = 0
    for (let i = 0; i < fields.length; i++) {
      const hCells = data[i]?.hCells ?? 'auto'
      const rowspan = data[i]?.vCells ?? 1
      let colspan = 1
      if (hCells === 'auto') {
        if (autoCells > 0) {
          colspan = Math.max(1, Math.floor(autoCells / autoFields))
          autoIndex++
          autoCellsUsed += colspan
          if (autoIndex === autoFields && autoCells > autoCellsUsed)
            colspan += autoCells - autoCellsUsed
        }
      }
      else {
        colspan = Number.parseInt(hCells)
      }
      cellsUsed += colspan
      if (cellsUsed > iCells) {
        // Too many fields for one row: the rest is not rendered and an empty cell fills the row.
        cellsUsed -= colspan
        break
      }
      if (rowspan > 1) {
        for (let x = 0; x < rowspan - 1; x++) {
          if (label)
            labelFromRowspan = labelCells
          const row = reserved[x]
          if (row && row !== 'full') {
            row.cells += colspan
            row.label = labelFromRowspan
          }
          else {
            reserved.push({ cells: labelCells + colspan, middle: false, label: labelFromRowspan })
          }
        }
      }
      if (separator && cellsUsed >= Math.floor(iCells / 2) && !middleSet) {
        colspan++
        middleSet = true
        if (rowspan > 1) {
          for (let x = 0; x < rowspan - 1; x++) {
            const row = reserved[x]
            if (row && row !== 'full')
              row.middle = true
          }
        }
      }
      const attributes: Record<string, unknown> = {}
      if (colspan > 1)
        attributes.colspan = colspan
      if (rowspan > 1)
        attributes.rowspan = rowspan
      cells.push(td(attributes, [fields[i]!]))
    }
  }
  if (cellsUsed < iCells) {
    let empty = iCells - cellsUsed
    if (!half && separator && !middleSet)
      empty++
    cells.push(td({ colspan: empty }))
  }
  return reserved
}

function headerCell(container: Ui5FormLayoutContainer | undefined, colspan: number) {
  const classes = ['sapUiGridHeader']
  if (container?.toolbarSlot)
    classes.push('sapUiFormContainerToolbar')
  else if (container?.title || container?.titleSlot)
    classes.push('sapUiFormContainerTitle')
  return td({ colspan, class: classes }, container ? ui5FormContainerHeader(container) : undefined)
}
function hasHeader(container: Ui5FormLayoutContainer | undefined) {
  return Boolean(container && (container.toolbarSlot || container.title || container.titleSlot))
}
function isEmptyRow(reserved: Reserved[], columns: number) {
  const first = reserved[0]
  return Boolean(first && first !== 'full' && first.cells === columns)
}

export interface Ui5FormGridLayoutOptions {
  formId: string
  singleColumn: boolean
  backgroundDesign: 'Solid' | 'Translucent' | 'Transparent'
  /** The Form title or toolbar (rendered in the title row). */
  header: VNode[]
  hasToolbar: boolean
  containers: Ui5FormLayoutContainer[]
  elementParts: (element: VNode, fallbackId: string) => Ui5FormElementParts
}

/** GridLayoutRenderer#renderForm: the Form as a 16 (single column 8) column table, half-grid containers side by side. */
export function renderUi5FormGridLayout(options: Ui5FormGridLayoutOptions): VNode {
  const { singleColumn, containers } = options
  const columns = singleColumn ? 8 : 16
  const columnsHalf = singleColumn ? 8 : 8
  const separator = !singleColumn && containers.some(container => ui5GridContainerHalf(container.layoutData))
  const gridElements = (container: Ui5FormLayoutContainer): GridElement[] => container.elements.map((node, index) => {
    const fallbackId = `${container.id}-e${index}`
    if (node.type === Ui5FormElement)
      return { visible: node.props?.visible !== false, parts: options.elementParts(node, fallbackId) }
    // Other content is rendered like a FormElement with one full-size field.
    const elementId = String(node.props?.id ?? fallbackId)
    return { visible: true, parts: { elementId, label: null, labelId: `${elementId}-label`, labelLayoutData: undefined, fields: [node], fieldIds: [elementId], fieldLayoutData: [{ hCells: 'full' }] } }
  })
  const rows: VNode[] = []
  if (options.header.length)
    rows.push(h('tr', { class: 'sapUiGridTitle' }, [h('th', { colspan: columns + (separator ? 1 : 0) }, options.header)]))

  function renderFullSize(container: Ui5FormLayoutContainer) {
    const titled = hasHeader(container)
    if (titled)
      rows.push(h('tr', { class: 'sapUiGridConteinerFirstRow sapUiGridConteinerHeaderRow' }, [headerCell(container, columns + (separator ? 1 : 0))]))
    if (container.expandable && !container.expanded)
      return
    const elements = gridElements(container).filter(element => element.visible)
    let reserved: Reserved[] = []
    let firstFound = false
    for (let j = 0; j < elements.length; j++) {
      const element = elements[j]!
      const emptyRow = isEmptyRow(reserved, columns)
      const attributes: Record<string, unknown> = {}
      const classes: string[] = []
      if (!isFullSize(element) && reserved[0] !== 'full' && !emptyRow) {
        attributes.id = element.parts.elementId
        classes.push('sapUiFormElement')
      }
      if (!firstFound) {
        firstFound = true
        if (!titled)
          classes.push('sapUiGridConteinerFirstRow')
      }
      const cells: VNode[] = []
      if (!emptyRow)
        reserved = renderElement(cells, element, false, columns, separator, reserved)
      else
        reserved.splice(0, 1)
      rows.push(h('tr', { ...attributes, class: classes.length ? classes : undefined }, cells))
      if (reserved[0] === 'full' || emptyRow)
        j--
    }
    reserved.forEach(() => rows.push(h('tr')))
  }

  function renderHalfSize(first: Ui5FormLayoutContainer, second: Ui5FormLayoutContainer | undefined) {
    const half = columns / 2
    const open = (container: Ui5FormLayoutContainer | undefined) => Boolean(container && (!container.expandable || container.expanded))
    const elements1 = open(first) ? gridElements(first) : []
    const elements2 = second && open(second) ? gridElements(second) : []
    const titled = hasHeader(first) || hasHeader(second)
    if (titled)
      rows.push(h('tr', { class: 'sapUiGridConteinerFirstRow sapUiGridConteinerHeaderRow' }, [headerCell(first, half), td({}), headerCell(second, half)]))
    if (!open(first) && second && !open(second))
      return
    let reserved1: Reserved[] = []
    let reserved2: Reserved[] = []
    let i1 = 0
    let i2 = 0
    let firstFound = false
    const side = (cells: VNode[], element: GridElement | undefined, reserved: Reserved[], emptyRow: boolean): [Reserved[], boolean] => {
      if (emptyRow) {
        const row = reserved[0]
        if (row && row !== 'full' && row.label > 0)
          cells.push(td({ colspan: row.label }))
        reserved.splice(0, 1)
        return [reserved, false]
      }
      let next = reserved
      if (element?.visible)
        next = renderElement(cells, element, true, half, false, reserved)
      else
        cells.push(td({ colspan: half }))
      return [next, next[0] !== 'full']
    }
    while (i1 < elements1.length || i2 < elements2.length) {
      const element1 = elements1[i1]
      const element2 = elements2[i2]
      const empty1 = isEmptyRow(reserved1, half)
      const empty2 = isEmptyRow(reserved2, half)
      if (element1?.visible || element2?.visible || empty1 || empty2) {
        let rowClass: string | undefined
        if (!firstFound) {
          firstFound = true
          if (!titled)
            rowClass = 'sapUiGridConteinerFirstRow'
        }
        const cells: VNode[] = []
        let advance: boolean
        ;[reserved1, advance] = side(cells, element1, reserved1, empty1)
        if (advance)
          i1++
        cells.push(td({})) // separator column
        ;[reserved2, advance] = side(cells, element2, reserved2, empty2)
        if (advance)
          i2++
        rows.push(h('tr', { class: rowClass }, cells))
      }
      else {
        i1++
        i2++
      }
    }
    for (let i = 0; i < reserved1.length || i < reserved2.length; i++)
      rows.push(h('tr'))
  }

  for (let i = 0; i < containers.length; i++) {
    const container = containers[i]!
    if (ui5GridContainerHalf(container.layoutData) && !singleColumn) {
      const next = containers[i + 1]
      if (next && ui5GridContainerHalf(next.layoutData)) {
        renderHalfSize(container, next)
        i++
      }
      else {
        renderHalfSize(container, undefined)
      }
    }
    else {
      renderFullSize(container)
    }
  }

  const classes = ['sapUiGrid']
  if (options.backgroundDesign !== 'Transparent')
    classes.push(`sapUiFormBackgr${options.backgroundDesign}`)
  if (options.hasToolbar)
    classes.push('sapUiFormToolbar')
  return h('table', {
    id: `${options.formId}--Layout`,
    role: 'presentation',
    cellpadding: '0',
    cellspacing: '0',
    style: { borderCollapse: 'collapse', tableLayout: 'fixed', width: '100%' },
    class: classes,
  }, [
    h('colgroup', [
      h('col', { span: columnsHalf }),
      separator ? h('col', { class: 'sapUiGridSpace', span: '1' }) : null,
      singleColumn ? null : h('col', { span: columnsHalf }),
    ]),
    h('tbody', rows),
  ])
}
