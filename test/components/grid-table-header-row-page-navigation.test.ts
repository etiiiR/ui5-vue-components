import type { Ui5GridTablePublicApi } from '../../packages/ui5-vue/src/ui5GridTable'
import type { Ui5TableBindingLike } from '../../packages/ui5-vue/src/ui5Table'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import Ui5GridTable from '../../packages/ui5-vue/src/Ui5GridTable.vue'

const rows = Array.from({ length: 7 }, (_, index) => ({ id: index + 1, Name: `Row ${index + 1}` }))
const columnDefinitions = [
  { property: 'id', label: 'ID' },
  { property: 'Name', label: 'Name' },
  { property: 'Hidden', label: 'Hidden', visible: false },
]

function shownNames(wrapper: ReturnType<typeof mount>) {
  return wrapper.findAll('.ui5-grid-table-scroll .sapUiTableContentRow:not(.sapUiTableRowHidden)')
    .map(row => row.findAll('[role="gridcell"]')[1]?.text())
}

describe('ui5GridTable headerRow slot', () => {
  it('renders one cell per visible column under the column headers and counts the row for ARIA', async () => {
    const wrapper = mount(Ui5GridTable, {
      props: { rows, columnDefinitions, visibleRowCount: 3 },
      slots: { headerRow: ({ column, columnIndex }: { column: { property: string }, columnIndex: number }) => h('input', { 'class': 'probe', 'data-property': column.property, 'data-index': columnIndex }) },
    })
    await nextTick()
    const extraRow = wrapper.get('thead .ui5-grid-table-header-extra-row')
    expect(extraRow.classes()).toContain('sapUiTableColHdrTr')
    expect(extraRow.attributes('aria-rowindex')).toBe('2')
    expect(extraRow.findAll('input.probe').map(input => input.attributes('data-property'))).toEqual(['id', 'Name'])
    expect(extraRow.findAll('input.probe').map(input => input.attributes('data-index'))).toEqual(['0', '1'])
    // The first data row follows the column header row and the extra row.
    expect(wrapper.find('.ui5-grid-table-scroll .sapUiTableContentRow').attributes('aria-rowindex')).toBe('3')
    expect(wrapper.get('.sapUiTable').attributes('aria-rowcount')).toBe(String(2 + rows.length))
    wrapper.unmount()
  })

  it('renders no extra row without the slot (sap.ui.table markup unchanged)', async () => {
    const wrapper = mount(Ui5GridTable, { props: { rows, columnDefinitions, visibleRowCount: 3 } })
    await nextTick()
    expect(wrapper.find('.ui5-grid-table-header-extra-row').exists()).toBe(false)
    expect(wrapper.find('.ui5-grid-table-scroll .sapUiTableContentRow').attributes('aria-rowindex')).toBe('2')
    wrapper.unmount()
  })
})

describe('ui5GridTable page navigation', () => {
  it('shows the last page from its first row, fills it with empty rows and has no vertical scrollbar', async () => {
    const wrapper = mount(Ui5GridTable, { props: { rows, columnDefinitions, rowMode: { type: 'Fixed', rowCount: 3 }, rowNavigation: 'Page', firstVisibleRow: 6 } })
    await nextTick()
    expect(shownNames(wrapper)).toEqual(['Row 7'])
    expect(wrapper.findAll('.ui5-grid-table-scroll .sapUiTableContentRow.sapUiTableRowHidden')).toHaveLength(2)
    expect(wrapper.find('.sapUiTableVSbContainer').exists()).toBe(false)
    wrapper.unmount()
  })

  it('slides the last window back in scroll navigation (sap.ui.table behaviour)', async () => {
    const wrapper = mount(Ui5GridTable, { props: { rows, columnDefinitions, rowMode: { type: 'Fixed', rowCount: 3 } } })
    await nextTick()
    ;(wrapper.vm as unknown as Ui5GridTablePublicApi).setFirstVisibleRow(6)
    await nextTick()
    expect(shownNames(wrapper)).toEqual(['Row 5', 'Row 6', 'Row 7'])
    expect(wrapper.find('.sapUiTableVSbContainer').exists()).toBe(true)
    wrapper.unmount()
  })

  it('ignores wheel scrolling and keeps the page the owner set', async () => {
    const wrapper = mount(Ui5GridTable, { attachTo: document.body, props: { rows, columnDefinitions, rowMode: { type: 'Fixed', rowCount: 3 }, rowNavigation: 'Page', firstVisibleRow: 3 } })
    await nextTick()
    wrapper.get('.ui5-grid-table-scroll').element.dispatchEvent(new WheelEvent('wheel', { deltaY: 120, bubbles: true, cancelable: true }))
    await nextTick()
    expect(shownNames(wrapper)).toEqual(['Row 4', 'Row 5', 'Row 6'])
    const api = wrapper.vm as unknown as Ui5GridTablePublicApi
    api.setFirstVisibleRow(0)
    await nextTick()
    expect(shownNames(wrapper)).toEqual(['Row 1', 'Row 2', 'Row 3'])
    wrapper.unmount()
  })

  it('requests exactly the shown page from a binding, without prefetching', async () => {
    const requestContexts = vi.fn(async (_start: number, _length: number) => [])
    const binding = {
      getLength: () => 100,
      isLengthFinal: () => true,
      contexts: { value: [] },
      requestContexts,
    } as unknown as Ui5TableBindingLike
    const wrapper = mount(Ui5GridTable, { props: { binding, columnDefinitions, rowMode: { type: 'Fixed', rowCount: 25 }, rowNavigation: 'Page', firstVisibleRow: 50 } })
    await nextTick()
    await new Promise(resolve => setTimeout(resolve, 0))
    expect(requestContexts).toHaveBeenCalledWith(50, 25)
    expect(requestContexts.mock.calls.every(([, length]) => length === 25)).toBe(true)
    wrapper.unmount()
  })
})

describe('ui5GridTable Column#minWidth of auto-width columns', () => {
  it('widens the table instead of shrinking auto columns below their minWidth', async () => {
    const wrapper = mount(Ui5GridTable, { props: { rows, columnDefinitions: [{ property: 'id', label: 'ID', width: '6rem' }, { property: 'Name', label: 'Name', minWidth: 200 }], visibleRowCount: 3 } })
    await nextTick()
    expect(wrapper.get('table.sapUiTableCtrl').attributes('style')).toMatch(/min-width: max\(100%, (?:calc\()?(?:6rem \+ 200px|200px \+ 6rem)\)?\)/)
    wrapper.unmount()
  })

  it('keeps the sap.ui.table layout when no auto column declares a minWidth', async () => {
    const wrapper = mount(Ui5GridTable, { props: { rows, columnDefinitions, visibleRowCount: 3 } })
    await nextTick()
    expect(wrapper.get('table.sapUiTableCtrl').attributes('style')).toBeUndefined()
    wrapper.unmount()
  })
})
