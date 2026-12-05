import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5List from '../../packages/ui5-vue/src/Ui5List.vue'
import Ui5ResponsiveTable from '../../packages/ui5-vue/src/Ui5ResponsiveTable.vue'

const rows = [{ name: 'Alpha' }, { name: 'Beta' }]
const columns = [{ key: 'name', header: 'Name' }]

describe('draggable rows through dragDropConfig', () => {
  it('has no draggable attribute without a drag config', () => {
    const wrapper = mount(Ui5ResponsiveTable, { props: { rows, columns } })
    expect(wrapper.findAll('tbody tr.sapMListTblRow').every(row => row.attributes('draggable') === undefined)).toBe(true)
  })

  it('marks the table rows draggable for a DragInfo with sourceAggregation items', () => {
    const wrapper = mount(Ui5ResponsiveTable, { props: { rows, columns }, attrs: { dragDropConfig: [{ sourceAggregation: 'items' }] } })
    const tableRows = wrapper.findAll('tbody tr.sapMListTblRow')
    expect(tableRows).toHaveLength(2)
    expect(tableRows.every(row => row.attributes('draggable') === 'true')).toBe(true)
  })

  it('ignores disabled configs and other aggregations', () => {
    const disabled = mount(Ui5ResponsiveTable, { props: { rows, columns }, attrs: { dragDropConfig: [{ sourceAggregation: 'items', enabled: false }] } })
    expect(disabled.find('tbody tr.sapMListTblRow').attributes('draggable')).toBeUndefined()
    const other = mount(Ui5ResponsiveTable, { props: { rows, columns }, attrs: { dragDropConfig: [{ sourceAggregation: 'other' }] } })
    expect(other.find('tbody tr.sapMListTblRow').attributes('draggable')).toBeUndefined()
  })

  it('lets a plugin listen to the native dragstart bubbling from a row', async () => {
    const started: string[] = []
    const wrapper = mount(Ui5ResponsiveTable, {
      props: { rows, columns },
      attrs: { dragDropConfig: [{ sourceAggregation: 'items' }], onDragstart: (event: DragEvent) => started.push((event.target as HTMLElement).textContent ?? '') },
    })
    await wrapper.findAll('tbody tr.sapMListTblRow')[1]!.trigger('dragstart')
    expect(started).toHaveLength(1)
    expect(started[0]).toContain('Beta')
  })

  it('marks list items draggable too', () => {
    const wrapper = mount(Ui5List, { props: { items: [{ id: 'a', title: 'A' }], dragDropConfig: [{ sourceAggregation: 'items' }] } })
    expect(wrapper.find('li.sapMLIB').attributes('draggable')).toBe('true')
  })
})
