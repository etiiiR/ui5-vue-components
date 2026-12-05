import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h, nextTick } from 'vue'
import Ui5GridTable from '../../packages/ui5-vue/src/Ui5GridTable.vue'

const rows = Array.from({ length: 20 }, (_, index) => ({ ProductId: `P${index}`, Name: `Product ${index}` }))

function mountEditableTable() {
  const wrapper = mount(Ui5GridTable, {
    attachTo: document.body,
    props: {
      rows,
      visibleRowCount: 3,
      rowHeight: 33,
      selectionMode: 'None',
      columnDefinitions: [{
        property: 'Name',
        label: 'Product',
        cell: ({ row }: { row: Record<string, unknown> }) => h('input', { 'aria-label': String(row.ProductId), 'value': row.Name }),
      }],
    },
  })
  const scrollbar = wrapper.get('.sapUiTableVSb').element as HTMLElement
  Object.defineProperties(scrollbar, {
    scrollHeight: { configurable: true, value: rows.length * 33 },
    clientHeight: { configurable: true, value: 3 * 33 },
  })
  return wrapper
}

function visibleRowIndexes(wrapper: ReturnType<typeof mountEditableTable>) {
  return wrapper.findAll('.sapUiTableCtrl tbody > .sapUiTableContentRow').map(row => row.attributes('aria-rowindex'))
}

describe('sap.ui.table wheel scrolling with cell editors', () => {
  it('scrolls rows when the wheel is used over a focused cell input and leaves action mode', async () => {
    const wrapper = mountEditableTable()
    try {
      const cell = wrapper.get('.sapUiTableDataCell[data-ui5-row-index="0"]').element as HTMLElement
      const input = cell.querySelector('input')!
      input.focus()
      input.dispatchEvent(new FocusEvent('focusin', { bubbles: true }))
      await nextTick()
      expect(document.activeElement).toBe(input)

      const wheel = new WheelEvent('wheel', { deltaY: 33, deltaMode: WheelEvent.DOM_DELTA_PIXEL, bubbles: true, cancelable: true })
      input.dispatchEvent(wheel)
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
      await nextTick()

      expect(wheel.defaultPrevented).toBe(true)
      // aria-rowindex counts the column header row, so the first data row is 2.
      expect(visibleRowIndexes(wrapper)).toEqual(['3', '4', '5'])
      expect(document.activeElement).not.toBe(input)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('scrolls rows when the table itself sits inside a dialog (popup context class on an ancestor)', async () => {
    const dialog = document.createElement('div')
    dialog.className = 'sapMDialog sapMPopup-CTX'
    document.body.append(dialog)
    const wrapper = mount(Ui5GridTable, {
      attachTo: dialog,
      props: { rows, visibleRowCount: 3, rowHeight: 33, selectionMode: 'None', columnDefinitions: [{ property: 'Name', label: 'Product' }] },
    })
    const scrollbar = wrapper.get('.sapUiTableVSb').element as HTMLElement
    Object.defineProperties(scrollbar, { scrollHeight: { configurable: true, value: rows.length * 33 }, clientHeight: { configurable: true, value: 3 * 33 } })
    try {
      const cell = wrapper.get('.sapUiTableDataCell[data-ui5-row-index="0"]').element as HTMLElement
      const wheel = new WheelEvent('wheel', { deltaY: 33, deltaMode: WheelEvent.DOM_DELTA_PIXEL, bubbles: true, cancelable: true })
      cell.dispatchEvent(wheel)
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
      await nextTick()
      expect(wheel.defaultPrevented).toBe(true)
      expect(visibleRowIndexes(wrapper as never)).toEqual(['3', '4', '5'])
    }
    finally {
      wrapper.unmount()
      dialog.remove()
    }
  })

  it('leaves the wheel to an open dropdown list rendered in a popup', async () => {
    const wrapper = mountEditableTable()
    const popup = document.createElement('div')
    popup.className = 'sapMPopup-CTX sapMSltPicker'
    const list = document.createElement('ul')
    popup.append(list)
    wrapper.get('.ui5-grid-table-scroll').element.append(popup)
    try {
      const wheel = new WheelEvent('wheel', { deltaY: 33, deltaMode: WheelEvent.DOM_DELTA_PIXEL, bubbles: true, cancelable: true })
      list.dispatchEvent(wheel)
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
      await nextTick()

      expect(wheel.defaultPrevented).toBe(false)
      expect(visibleRowIndexes(wrapper)).toEqual(['2', '3', '4'])
    }
    finally {
      popup.remove()
      wrapper.unmount()
    }
  })
})
