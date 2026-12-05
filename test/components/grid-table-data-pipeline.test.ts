import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h, nextTick } from 'vue'
import Ui5GridTable from '../../packages/ui5-vue/src/Ui5GridTable.vue'
import Ui5TableColumn from '../../packages/ui5-vue/src/Ui5TableColumn.vue'

interface PipelineRow { [field: string]: unknown, Name?: string | null, Amount?: number | null, Category?: string }

function mountTable(rows: PipelineRow[], props: Record<string, unknown> = {}) {
  return mount(Ui5GridTable, {
    props: { rows, visibleRowCount: 10, ...props },
    slots: {
      default: () => [
        h(Ui5TableColumn, { property: 'Name', label: 'Name', sortProperty: 'Name', filterProperty: 'Name' }),
        h(Ui5TableColumn, { property: 'Amount', label: 'Amount', sortProperty: 'Amount', filterProperty: 'Amount' }),
        h(Ui5TableColumn, { property: 'Category', label: 'Category', sortProperty: 'Category', filterProperty: 'Category' }),
      ],
    },
  })
}

function columnTexts(wrapper: ReturnType<typeof mountTable>, columnIndex: number) {
  return wrapper.findAll('.ui5-grid-table-scroll .sapUiTableContentRow:not(.sapUiTableRowHidden)')
    .map(row => row.findAll('[role="gridcell"]')[columnIndex]?.text())
    .filter((text): text is string => text !== undefined)
}

describe('ui5GridTable client data pipeline', () => {
  it('sorts numbers with empty values first (ascending) or last (descending)', async () => {
    const wrapper = mountTable([{ Amount: 3 }, { Amount: null }, { Amount: 1 }, { Amount: 20 }, { Amount: 2 }])
    const api = wrapper.vm as any
    await nextTick()

    api.sort('Amount', 'Ascending')
    await nextTick()
    expect(columnTexts(wrapper, 1)).toEqual(['', '1', '2', '3', '20'])

    api.sort('Amount', 'Descending')
    await nextTick()
    expect(columnTexts(wrapper, 1)).toEqual(['20', '3', '2', '1', ''])
    wrapper.unmount()
  })

  it('sorts strings naturally and case-insensitively', async () => {
    const wrapper = mountTable([{ Name: 'item 10' }, { Name: 'Item 2' }, { Name: 'item 1' }, { Name: 'Banana' }, { Name: 'apple' }])
    const api = wrapper.vm as any
    await nextTick()

    api.sort('Name', 'Ascending')
    await nextTick()
    expect(columnTexts(wrapper, 0)).toEqual(['apple', 'Banana', 'item 1', 'Item 2', 'item 10'])
    wrapper.unmount()
  })

  it('keeps equal rows in their original order and combines criteria with add', async () => {
    const wrapper = mountTable([
      { Name: 'a', Category: 'Y' },
      { Name: 'b', Category: 'X' },
      { Name: 'c', Category: 'Y' },
      { Name: 'd', Category: 'X' },
    ])
    const api = wrapper.vm as any
    await nextTick()

    api.sort('Category', 'Ascending')
    await nextTick()
    expect(columnTexts(wrapper, 0)).toEqual(['b', 'd', 'a', 'c'])

    api.sort('Name', 'Descending', true)
    await nextTick()
    expect(columnTexts(wrapper, 0)).toEqual(['d', 'b', 'c', 'a'])
    wrapper.unmount()
  })

  it('filters rows case-insensitively and restores them when the filter is cleared', async () => {
    const wrapper = mountTable([{ Name: 'Notebook Basic' }, { Name: 'Monitor' }, { Name: 'notebook Pro' }])
    const api = wrapper.vm as any
    await nextTick()

    api.filter('Name', 'NOTEBOOK')
    await nextTick()
    expect(columnTexts(wrapper, 0)).toEqual(['Notebook Basic', 'notebook Pro'])

    api.filter('Name', null)
    await nextTick()
    expect(columnTexts(wrapper, 0)).toEqual(['Notebook Basic', 'Monitor', 'notebook Pro'])
    wrapper.unmount()
  })

  it('filters and sorts together', async () => {
    const wrapper = mountTable([{ Name: 'b 2' }, { Name: 'a 1' }, { Name: 'b 1' }, { Name: 'c' }])
    const api = wrapper.vm as any
    await nextTick()

    api.filter('Name', 'b')
    api.sort('Name', 'Ascending')
    await nextTick()
    expect(columnTexts(wrapper, 0)).toEqual(['b 1', 'b 2'])
    wrapper.unmount()
  })
})

describe('ui5GridTable selection state', () => {
  const manyRows = Array.from({ length: 2000 }, (_, index) => ({ Name: `Row ${index}`, Amount: index }))

  it('selects all rows of a large table and clears the select-all state when one row is deselected', async () => {
    const wrapper = mountTable(manyRows, { selectionMode: 'MultiToggle' })
    const api = wrapper.vm as any
    await nextTick()

    await wrapper.get('.ui5-grid-table-select-all').trigger('click')
    expect(api.getSelectedIndices()).toHaveLength(2000)
    expect(wrapper.get('.ui5-grid-table-select-all').classes()).toContain('sapUiTableCheckBoxSelected')
    // Ten rendered rows in the scrolling body (the row-header column mirrors them).
    expect(wrapper.findAll('.ui5-grid-table-scroll .sapUiTableContentRow.sapUiTableRowSel')).toHaveLength(10)
    expect(wrapper.emitted('rowSelectionChange')?.[0]?.[0]).toMatchObject({ selectAll: true })

    await wrapper.findAll('.sapUiTableRowSelectionCell')[0]!.trigger('click')
    expect(api.getSelectedIndices()).toHaveLength(1999)
    expect(api.isIndexSelected(0)).toBe(false)
    expect(api.isIndexSelected(1)).toBe(true)
    expect(wrapper.get('.ui5-grid-table-select-all').classes()).not.toContain('sapUiTableCheckBoxSelected')
    expect(wrapper.emitted('rowSelectionChange')?.[1]?.[0]).toMatchObject({ rowIndices: [0], selectAll: false })
    wrapper.unmount()
  })

  it('reports exactly the changed indices when the selection changes', async () => {
    const wrapper = mountTable(manyRows.slice(0, 5), { selectionMode: 'MultiToggle' })
    const api = wrapper.vm as any
    await nextTick()

    const cells = () => wrapper.findAll('.sapUiTableRowSelectionCell')
    await cells()[1]!.trigger('click')
    await cells()[3]!.trigger('click')
    await cells()[1]!.trigger('click')

    expect(api.getSelectedIndices()).toEqual([3])
    expect(wrapper.emitted('rowSelectionChange')?.map(([event]) => (event as { rowIndices: number[] }).rowIndices)).toEqual([[1], [3], [1]])
    expect(wrapper.emitted('selectionChange')?.at(-1)?.[1]).toEqual([3])
    wrapper.unmount()
  })

  it('keeps a single selection when the selection mode is Single', async () => {
    const wrapper = mountTable(manyRows.slice(0, 5), { selectionMode: 'Single' })
    const api = wrapper.vm as any
    await nextTick()

    const cells = () => wrapper.findAll('.sapUiTableRowSelectionCell')
    await cells()[0]!.trigger('click')
    await cells()[2]!.trigger('click')

    expect(api.getSelectedIndices()).toEqual([2])
    expect(api.getSelectedIndex()).toBe(2)
    expect(wrapper.emitted('rowSelectionChange')?.[1]?.[0]).toMatchObject({ rowIndices: [0, 2] })
    wrapper.unmount()
  })
})
