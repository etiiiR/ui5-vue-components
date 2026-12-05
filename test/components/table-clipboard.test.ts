import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import Ui5GridTable from '../../packages/ui5-vue/src/Ui5GridTable.vue'
import Ui5ResponsiveTable from '../../packages/ui5-vue/src/Ui5ResponsiveTable.vue'
import { parseUi5TableClipboardText, Ui5CellSelector, Ui5CopyProvider, Ui5PasteProvider } from '../../packages/ui5-vue/src/ui5TableClipboard'

const rows = [{ id: 1, name: 'Pallet', quantity: 5 }, { id: 2, name: 'Crate', quantity: 8 }]
const columns = [{ key: 'name', header: 'Item' }, { key: 'quantity', header: 'Quantity' }]
const tableCell = (row: number, column: number) => `[data-ui5-clipboard-row="${row}"][data-ui5-clipboard-column="${column}"]`

function clipboardEvent(type: 'copy' | 'paste', options: { text?: string, write?: (type: string, text: string) => void }) {
  const event = new Event(type, { bubbles: true, cancelable: true })
  Object.defineProperty(event, 'clipboardData', { value: { getData: () => options.text ?? '', setData: options.write } })
  return event
}

describe('table clipboard plugins', () => {
  it('selects a rectangular range using keyboard or pointer and clears on row reorder', async () => {
    const selector = new Ui5CellSelector()
    const listener = vi.fn()
    selector.attachSelectionChange(listener)
    const wrapper = mount(Ui5ResponsiveTable, { attachTo: document.body, props: { rows, columns, clipboardPlugins: { cellSelector: selector } } })
    try {
      await wrapper.get(tableCell(0, 0)).trigger('keydown', { key: ' ' })
      await wrapper.get(tableCell(0, 0)).trigger('keydown', { key: 'ArrowRight', shiftKey: true })
      expect(document.activeElement).toBe(wrapper.get(tableCell(0, 1)).element)
      await wrapper.get(tableCell(0, 1)).trigger('keydown', { key: 'ArrowDown', shiftKey: true })
      expect(selector.getSelection()).toMatchObject({ rows: [0, 1], columns: [0, 1] })
      expect(wrapper.findAll('[data-ui5-clipboard-selected]')).toHaveLength(4)
      expect(listener).toHaveBeenCalledTimes(3)
      wrapper.get(tableCell(0, 1)).element.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0, buttons: 1, pointerId: 3 }))
      wrapper.get(tableCell(1, 1)).element.dispatchEvent(new PointerEvent('pointermove', { bubbles: true, buttons: 1, pointerId: 3 }))
      wrapper.get(tableCell(1, 1)).element.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 3 }))
      expect(selector.getSelection()).toMatchObject({ rows: [0, 1], columns: [1] })
      await wrapper.setProps({ rows: [...rows].reverse() })
      expect(selector.hasSelection()).toBe(false)
      await wrapper.get(tableCell(-1, 1)).trigger('keydown', { key: ' ' })
      expect(selector.getSelection()).toMatchObject({ rows: [0, 1], columns: [1] })
    }
    finally {
      wrapper.unmount()
    }
  })

  it('copies a grid range and delegates eligible paste edits with skip and error details', async () => {
    const selector = new Ui5CellSelector()
    const write = vi.fn()
    const apply = vi.fn(async () => {})
    const onError = vi.fn()
    const onPaste = vi.fn()
    const copy = new Ui5CopyProvider()
    const paste = new Ui5PasteProvider({ isEditable: cell => cell.columnKey === 'quantity', apply, onError })
    paste.attachPaste(onPaste)
    const wrapper = mount(Ui5GridTable, {
      props: {
        rows,
        rowKey: 'id',
        columnDefinitions: columns.map(column => ({ property: column.key, label: column.header })),
        rowMode: { type: 'Fixed', rowCount: 2 },
        clipboardPlugins: { cellSelector: selector, copyProvider: copy, pasteProvider: paste },
      },
    })
    try {
      const first = wrapper.get(tableCell(0, 0))
      selector.select({ row: 0, column: 0 }, { row: 1, column: 1 })
      first.element.dispatchEvent(clipboardEvent('copy', { write }))
      expect(write).toHaveBeenCalledWith('text/plain', 'Pallet\t5\r\nCrate\t8')
      const event = clipboardEvent('paste', { text: 'ignore\t7\nignore\t10' })
      first.element.dispatchEvent(event)
      expect(event.defaultPrevented).toBe(true)
      expect(onPaste).toHaveBeenCalledWith(expect.objectContaining({ origin: { row: 0, column: 0 }, skipped: [{ row: 0, column: 0, reason: 'readOnly' }, { row: 1, column: 0, reason: 'readOnly' }] }))
      expect(apply).toHaveBeenCalledWith([expect.objectContaining({ row: 0, columnKey: 'quantity', text: '7' }), expect.objectContaining({ row: 1, columnKey: 'quantity', text: '10' })])
      expect(wrapper.emitted('paste')).toBeUndefined()
      apply.mockRejectedValueOnce(new Error('Invalid quantity'))
      first.element.dispatchEvent(clipboardEvent('paste', { text: 'ignore\tbad' }))
      await flushPromises()
      expect(onError).toHaveBeenCalledWith(new Error('Invalid quantity'))
    }
    finally {
      wrapper.unmount()
    }
  })

  it('reads quoted spreadsheet values and respects copy cancellation', async () => {
    expect(parseUi5TableClipboardText('"a\tb"\t"line\r\nbreak"\r\n"quote""d"\t\r\n')).toEqual([['a\tb', 'line\r\nbreak'], ['quote"d', '']])
    const writeText = vi.fn(async () => {})
    const copy = new Ui5CopyProvider({ writeText })
    copy.bindSelection(() => [['a\tb']])
    copy.attachCopy(event => event.preventDefault())
    await copy.copySelectionData(true)
    expect(writeText).not.toHaveBeenCalled()
    await copy.copySelectionData()
    expect(writeText).toHaveBeenCalledWith('"a\tb"')
  })
})
