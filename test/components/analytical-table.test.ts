import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { Ui5AnalyticalColumn } from '../../packages/ui5-vue/src/ui5AnalyticalTable'
import Ui5AnalyticalTable from '../../packages/ui5-vue/src/Ui5AnalyticalTable.vue'
import { createODataV2SalesAnalyticalFixture } from '../../src/samples/odataV2SalesAnalyticalFixture'

it('loads V2 subtotals and grand totals and expands only the requested analytical group', async () => {
  const requests: URL[] = []
  const model = createODataV2SalesAnalyticalFixture(url => requests.push(url))
  const wrapper = mount(Ui5AnalyticalTable, {
    attachTo: document.body,
    props: {
      model,
      entitySet: 'Sales',
      pageSize: 2,
      rowMode: { type: 'Fixed', rowCount: 8 },
      columns: [
        new Ui5AnalyticalColumn({ leadingProperty: 'Region', grouped: true, showIfGrouped: true, groupHeaderFormatter: value => `Region ${String(value)}` }),
        new Ui5AnalyticalColumn({ leadingProperty: 'Channel' }),
        new Ui5AnalyticalColumn({ leadingProperty: 'Revenue', summed: true }),
        new Ui5AnalyticalColumn({ leadingProperty: 'Units' }),
      ],
    },
  })
  const queries = () => requests.filter(url => url.pathname.endsWith('/Sales')).map(url => url.searchParams)
  try {
    await vi.waitFor(() => expect(wrapper.text()).toContain('Region North'))
    await vi.waitFor(() => expect(wrapper.text()).toContain('1000.00 USD'))
    expect(wrapper.find('[role="treegrid"]').exists()).toBe(true)
    expect(wrapper.vm.getGrandTotals()[0]).toMatchObject({ Revenue: '1000.00', Currency: 'USD' })
    expect(wrapper.vm.getRows()[0]).toMatchObject({ Region: 'North', Revenue: '400.00' })
    expect(wrapper.vm.getRows()[0]?.Units).toBeUndefined()
    expect(queries().some(query => query.get('$select') === 'Revenue,Currency')).toBe(true)
    expect(queries().some(query => query.get('$select') === 'Region,Revenue,Currency')).toBe(true)
    expect(queries().some(query => query.get('$filter')?.includes('Region eq'))).toBe(false)

    await wrapper.get('td.sapUiTableDataCell[data-ui5-row-index="0"]').trigger('keydown', { key: 'ArrowRight' })
    await vi.waitFor(() => expect(wrapper.text()).toContain('160.00 USD'))
    expect(wrapper.text()).toContain('Subtotal · Region North')
    expect(wrapper.text()).toContain('Online')
    expect(wrapper.vm.isExpanded(0)).toBe(true)
    expect(wrapper.vm.getRows()[1]).toMatchObject({ Region: 'North', Channel: 'Online', Revenue: '160.00', Units: 8 })
    expect(queries().at(-1)?.get('$filter')).toContain('Region eq \'North\'')
    expect(queries().at(-1)?.get('$select')).toBe('Region,Channel,Revenue,Currency,Units')
    await wrapper.vm.collapse(0)
    expect(wrapper.text()).not.toContain('160.00 USD')
    await wrapper.setProps({ groupLevels: ['Channel'], sumOnTop: true })
    await vi.waitFor(() => expect(wrapper.vm.getRows()[0]).toMatchObject({ Revenue: '1000.00' }))
    await vi.waitFor(() => expect(wrapper.text()).toContain('Channel: Online'))
    expect(wrapper.vm.isExpanded(1)).toBe(false)
  }
  finally {
    wrapper.unmount()
  }
})
