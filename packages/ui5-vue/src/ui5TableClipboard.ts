import { markRaw, shallowRef } from 'vue'

export interface Ui5TableCellPosition {
  row: number
  column: number
}

export interface Ui5TableClipboardCell extends Ui5TableCellPosition {
  rowData: Record<string, unknown>
  columnKey: string
  value: unknown
  context?: unknown
}

export interface Ui5TableCellSelection {
  anchor: Ui5TableCellPosition
  focus: Ui5TableCellPosition
  rows: number[]
  columns: number[]
}

export class Ui5CellSelector {
  readonly type = 'sap.m.plugins.CellSelector'
  readonly selection = shallowRef<Ui5TableCellSelection>()
  private readonly enabled = shallowRef(true)
  private readonly listeners = new Set<(selection: Ui5TableCellSelection | undefined) => void>()
  private rangeLimit = 200

  constructor(options: { enabled?: boolean, rangeLimit?: number } = {}) {
    markRaw(this)
    this.enabled.value = options.enabled ?? true
    this.setRangeLimit(options.rangeLimit ?? 200)
  }

  getEnabled() { return this.enabled.value }
  setEnabled(enabled: boolean) {
    this.enabled.value = enabled
    if (!enabled)
      this.removeSelection()
    return this
  }

  getRangeLimit() { return this.rangeLimit }
  setRangeLimit(limit: number) {
    if (!Number.isSafeInteger(limit) || limit < 1)
      throw new RangeError('Cell selection range limit must be a positive integer.')
    this.rangeLimit = limit
    return this
  }

  getSelection() { return this.selection.value }
  hasSelection() { return Boolean(this.selection.value) }
  isSelectable() { return this.getEnabled() }

  attachSelectionChange(listener: (selection: Ui5TableCellSelection | undefined) => void) {
    this.listeners.add(listener)
    return this
  }

  detachSelectionChange(listener: (selection: Ui5TableCellSelection | undefined) => void) {
    this.listeners.delete(listener)
    return this
  }

  select(anchor: Ui5TableCellPosition, focus: Ui5TableCellPosition = anchor) {
    if (!this.getEnabled())
      return
    if (![anchor.row, anchor.column, focus.row, focus.column].every(value => Number.isSafeInteger(value) && value >= 0))
      throw new RangeError('Cell positions must have non-negative integer coordinates.')
    const row = focus.row
    const current = this.getSelection()
    if (current && current.anchor.row === anchor.row && current.anchor.column === anchor.column && current.focus.row === row && current.focus.column === focus.column)
      return
    const sequence = (a: number, b: number) => Array.from({ length: Math.abs(a - b) + 1 }, (_, index) => Math.min(a, b) + index)
    this.publish({
      anchor: { ...anchor },
      focus: { row, column: focus.column },
      rows: sequence(anchor.row, row),
      columns: sequence(anchor.column, focus.column),
    })
  }

  removeSelection() {
    if (this.selection.value)
      this.publish(undefined)
    return this
  }

  private publish(selection: Ui5TableCellSelection | undefined) {
    this.selection.value = selection
    for (const listener of this.listeners)
      listener(selection)
  }
}

export interface Ui5TableCopyEvent {
  data: string[][]
  preventDefault: () => void
}

export interface Ui5TablePasteEdit extends Ui5TableClipboardCell {
  text: string
}

export interface Ui5TableClipboardPasteEvent {
  text: string
  data: string[][]
  edits: Ui5TablePasteEdit[]
  skipped: Array<{ row: number, column: number, reason: 'readOnly' | 'outsideTable' }>
  origin: Ui5TableCellPosition
  preventDefault: () => void
}

export class Ui5CopyProvider {
  readonly type = 'sap.m.plugins.CopyProvider'
  private readonly listeners = new Set<(event: Ui5TableCopyEvent) => void>()
  private selectionReader?: () => string[][]

  constructor(readonly options: {
    extractData?: (cell: Ui5TableClipboardCell) => unknown
    writeText?: (text: string) => Promise<void>
    onError?: (error: unknown) => void
  } = {}) { markRaw(this) }

  bindSelection(reader: () => string[][]) {
    this.selectionReader = reader
    return () => {
      if (this.selectionReader === reader)
        this.selectionReader = undefined
    }
  }

  attachCopy(listener: (event: Ui5TableCopyEvent) => void) {
    this.listeners.add(listener)
    return this
  }

  detachCopy(listener: (event: Ui5TableCopyEvent) => void) {
    this.listeners.delete(listener)
    return this
  }

  getSelectionData() { return this.selectionReader?.() ?? [] }

  getCopyText(fireCopyEvent = false) {
    const data = this.getSelectionData()
    if (!data.length)
      return
    let prevented = false
    if (fireCopyEvent) {
      const event = {
        data,
        preventDefault: () => {
          prevented = true
        },
      }
      for (const listener of this.listeners)
        listener(event)
    }
    if (!prevented)
      return data.map(row => row.map(escapeClipboardValue).join('\t')).join('\r\n')
  }

  async copySelectionData(fireCopyEvent = false) {
    const text = this.getCopyText(fireCopyEvent)
    if (text === undefined)
      return
    try {
      if (this.options.writeText)
        await this.options.writeText(text)
      else if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText)
        await navigator.clipboard.writeText(text)
      else
        throw new Error('Clipboard writing requires a secure context.')
    }
    catch (error) {
      this.options.onError?.(error)
      throw error
    }
  }
}

function escapeClipboardValue(value: string) {
  return /["\t\r\n]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value
}

export function parseUi5TableClipboardText(text: string): string[][] {
  if (!text)
    return []
  const data: string[][] = []
  let row: string[] = []
  let value = ''
  let quoted = false
  for (let index = 0; index < text.length; index++) {
    const character = text[index]!
    if (character === '"') {
      if (quoted && text[index + 1] === '"') {
        value += '"'
        index++
      }
      else if (quoted || !value) {
        quoted = !quoted
      }
      else {
        value += character
      }
    }
    else if (!quoted && (character === '\t' || character === '\r' || character === '\n')) {
      row.push(value)
      value = ''
      if (character !== '\t') {
        data.push(row)
        row = []
        if (character === '\r' && text[index + 1] === '\n')
          index++
      }
    }
    else {
      value += character
    }
  }
  if (value || row.length || !/[\r\n]$/.test(text))
    data.push([...row, value])
  return data
}

export class Ui5PasteProvider {
  readonly type = 'sap.m.plugins.PasteProvider'
  private readonly listeners = new Set<(event: Ui5TableClipboardPasteEvent) => void>()

  constructor(readonly options: {
    isEditable: (cell: Ui5TableClipboardCell) => boolean
    apply: (edits: readonly Ui5TablePasteEdit[]) => void | Promise<void>
    onError?: (error: unknown) => void
  }) { markRaw(this) }

  attachPaste(listener: (event: Ui5TableClipboardPasteEvent) => void) {
    this.listeners.add(listener)
    return this
  }

  detachPaste(listener: (event: Ui5TableClipboardPasteEvent) => void) {
    this.listeners.delete(listener)
    return this
  }

  async paste(text: string, origin: Ui5TableCellPosition, cellAt: (position: Ui5TableCellPosition) => Ui5TableClipboardCell | undefined) {
    const data = parseUi5TableClipboardText(text)
    const edits: Ui5TablePasteEdit[] = []
    const skipped: Ui5TableClipboardPasteEvent['skipped'] = []
    let prevented = false
    const event: Ui5TableClipboardPasteEvent = {
      text,
      data,
      edits,
      skipped,
      origin,
      preventDefault: () => {
        prevented = true
      },
    }
    try {
      data.forEach((values, row) => values.forEach((text, column) => {
        const position = { row: origin.row + row, column: origin.column + column }
        const cell = cellAt(position)
        if (cell && this.options.isEditable(cell))
          edits.push({ ...cell, text })
        else
          skipped.push({ ...position, reason: cell ? 'readOnly' : 'outsideTable' })
      }))
      for (const listener of this.listeners)
        listener(event)
      if (!prevented && edits.length)
        await this.options.apply(edits)
    }
    catch (error) {
      this.options.onError?.(error)
      throw error
    }
    return event
  }
}

export interface Ui5TableClipboardPlugins {
  cellSelector?: Ui5CellSelector
  copyProvider?: Ui5CopyProvider
  pasteProvider?: Ui5PasteProvider
}
