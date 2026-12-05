import type { Ui5TableCellPosition, Ui5TableClipboardCell, Ui5TableClipboardPlugins } from './ui5TableClipboard'
import { toRaw, watch } from 'vue'

const editableTarget = 'input, textarea, select, [contenteditable="true"]'
const pointerExcluded = `${editableTarget}, button, a[href], [role="button"], [role="switch"]`

export function createUi5ClipboardRowIdentity() {
  const anonymousRows = new WeakMap<object, number>()
  let nextId = 0
  return (row: object, key: unknown) => {
    if (typeof key === 'string' || typeof key === 'number')
      return ['key', key]
    const raw = toRaw(row)
    if (!anonymousRows.has(raw))
      anonymousRows.set(raw, ++nextId)
    return ['row', anonymousRows.get(raw)]
  }
}

export function useUi5TableClipboard(options: {
  plugins: () => Ui5TableClipboardPlugins
  rowCount: () => number
  columnCount: () => number
  identity: () => string
  cellAt: (position: Ui5TableCellPosition) => Ui5TableClipboardCell | undefined
  requestRows?: (start: number, length: number) => unknown
  focus?: (position: Ui5TableCellPosition) => void
}) {
  let drag: { id: number, anchor: Ui5TableCellPosition } | undefined
  const selector = () => options.plugins().cellSelector
  watch([() => selector() ? options.identity() : '', selector], (_current, [_identity, previousSelector]) => {
    previousSelector?.removeSelection()
    drag = undefined
  })

  watch(() => selector()?.getSelection(), (selection) => {
    const first = selection?.rows[0]
    if (first !== undefined && selection && options.requestRows)
      options.requestRows(first, Math.min(selection.rows.length, selector()!.getRangeLimit()))
  })

  watch(() => options.plugins().copyProvider, (provider, _old, cleanup) => {
    if (!provider)
      return
    cleanup(provider.bindSelection(() => {
      const selection = selector()?.getSelection()
      if (!selection)
        return []
      return selection.rows.flatMap((row) => {
        const cells = selection.columns.map(column => options.cellAt({ row, column }))
        if (!cells.some(Boolean))
          return []
        return [cells.map(cell => cell ? String((provider.options.extractData ? provider.options.extractData(cell) : cell.value) ?? '') : '')]
      })
    }))
  }, { immediate: true })

  function position(target: EventTarget | null) {
    const cell = target instanceof Element ? target.closest<HTMLElement>('[data-ui5-clipboard-row][data-ui5-clipboard-column]') : null
    if (!cell)
      return
    const row = Number(cell.dataset.ui5ClipboardRow)
    const column = Number(cell.dataset.ui5ClipboardColumn)
    return row >= -1 && column >= 0 && row < options.rowCount() && column < options.columnCount() ? { row, column } : undefined
  }

  function selected(row: number, column: number) {
    const selection = selector()?.getSelection()
    return Boolean(selection?.rows.includes(row) && selection.columns.includes(column))
  }

  function focus(event: Event, point: Ui5TableCellPosition) {
    if (options.focus) {
      options.focus(point)
      return
    }
    const root = event.currentTarget
    if (root instanceof Element)
      root.querySelector<HTMLElement>(`[data-ui5-clipboard-row="${point.row}"][data-ui5-clipboard-column="${point.column}"]`)?.focus()
  }

  function pointerDown(event: PointerEvent) {
    const plugin = selector()
    if (!plugin?.isSelectable() || event.defaultPrevented || event.button !== 0 || !(event.target instanceof Element) || event.target.closest(pointerExcluded))
      return
    const point = position(event.target)
    if (!point || options.rowCount() === 0)
      return
    if (point.row === -1) {
      const header = event.target.closest('[data-ui5-clipboard-row]')
      if (header?.hasAttribute('aria-haspopup') && !event.shiftKey)
        return
      plugin.select({ row: 0, column: point.column }, { row: options.rowCount() - 1, column: point.column })
      return
    }
    if (!options.cellAt(point))
      return
    const anchor = event.shiftKey ? plugin.getSelection()?.anchor ?? point : point
    plugin.select(anchor, point)
    drag = { id: event.pointerId, anchor }
    if (event.pointerType !== 'touch')
      event.preventDefault()
    focus(event, point)
  }

  function pointerMove(event: PointerEvent) {
    if (!drag || drag.id !== event.pointerId)
      return
    if (event.buttons === 0) {
      drag = undefined
      return
    }
    const point = position(event.target)
    if (point && point.row >= 0 && options.cellAt(point))
      selector()?.select(drag.anchor, point)
  }

  function pointerEnd() {
    drag = undefined
  }

  function keydown(event: KeyboardEvent) {
    const plugin = selector()
    if (!plugin?.isSelectable() || event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey || !(event.target instanceof Element) || event.target.closest(pointerExcluded))
      return
    const point = position(event.target)
    if (!point)
      return
    if (event.key === 'Escape' && plugin.hasSelection()) {
      plugin.removeSelection()
    }
    else if (event.key === ' ' && point.row === -1 && options.rowCount() > 0 && (!event.target.hasAttribute('aria-haspopup') || event.shiftKey)) {
      plugin.select({ row: 0, column: point.column }, { row: options.rowCount() - 1, column: point.column })
    }
    else if (event.key === ' ' && point.row >= 0 && options.cellAt(point)) {
      plugin.select(point)
    }
    else if (event.shiftKey && point.row >= 0 && event.key.startsWith('Arrow')) {
      const current = selected(point.row, point.column) ? plugin.getSelection() : undefined
      const base = current?.focus ?? point
      const rtl = getComputedStyle(event.target).direction === 'rtl' ? -1 : 1
      const vertical = event.key === 'ArrowDown' ? 1 : event.key === 'ArrowUp' ? -1 : 0
      const horizontal = event.key === 'ArrowRight' ? rtl : event.key === 'ArrowLeft' ? -rtl : 0
      const next = {
        row: Math.max(0, Math.min(options.rowCount() - 1, base.row + vertical)),
        column: Math.max(0, Math.min(options.columnCount() - 1, base.column + horizontal)),
      }
      if (!options.cellAt(next))
        return
      plugin.select(current?.anchor ?? point, next)
      focus(event, plugin.getSelection()?.focus ?? next)
    }
    else {
      return
    }
    event.preventDefault()
    event.stopImmediatePropagation()
  }

  function copy(event: ClipboardEvent) {
    const provider = options.plugins().copyProvider
    if (!provider || event.defaultPrevented || (event.target instanceof Element && event.target.closest(editableTarget)) || !event.clipboardData)
      return
    try {
      const text = provider.getCopyText(true)
      if (text !== undefined)
        event.clipboardData.setData('text/plain', text)
      if (selector()?.hasSelection())
        event.preventDefault()
    }
    catch (error) {
      provider.options.onError?.(error)
    }
  }

  function paste(event: ClipboardEvent) {
    const provider = options.plugins().pasteProvider
    if (!provider || event.defaultPrevented || (event.target instanceof Element && event.target.closest(editableTarget)))
      return
    const point = position(event.target)
    const origin = point && point.row >= 0 ? point : selector()?.getSelection()?.anchor
    const text = event.clipboardData?.getData('text/plain')
    if (!origin || !text)
      return
    event.preventDefault()
    void provider.paste(text, origin, options.cellAt).catch(() => {})
  }

  return { selected, pointerDown, pointerMove, pointerEnd, keydown, copy, paste }
}
