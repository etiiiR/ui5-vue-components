import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import Ui5GridTable from '../../packages/ui5-vue/src/Ui5GridTable.vue'
import { Ui5ODataV4Aggregation } from '../../packages/ui5-vue/src/ui5ODataV4Aggregation'
import { createODataV4AggregationFixture, createSalesAggregation } from '../../src/samples/odataV4AggregationFixture'

it('binds V4 dimensions, selectively shows subtotals, and keeps grand totals in sync on a group change', async () => {
  const requests: URL[] = []
  const model = createODataV4AggregationFixture(url => requests.push(url))
  const binding = model.bindList('/Sales', { pageSize: 6, $filter: 'Region eq \'North\'' })
  const plugin = new Ui5ODataV4Aggregation({
    aggregation: createSalesAggregation('Region'),
    groupHeaderFormatter: (context, path) => `${path}: ${String(context?.getProperty?.(path))}`,
  })
  const view = mount(Ui5GridTable, {
    attachTo: document.body,
    props: {
      binding,
      plugins: [plugin],
      columnDefinitions: [{ property: 'Region' }, { property: 'Channel' }, { property: 'Revenue' }, { property: 'Units' }],
      rowMode: { type: 'Fixed', rowCount: 6 },
      selectionMode: 'None',
    },
  })
  try {
    await vi.waitFor(() => expect(view.text()).toContain('Grand total'))
    expect(view.get('.ui5-grid-aggregation-value').text()).toBe('200 USD')
    expect(view.text()).toContain('Region: North')
    expect(view.find('.sapUiTableGroupMode [aria-label="Region: North"]').exists()).toBe(true)
    expect(plugin.getGrandTotals()).toEqual([{ Revenue: 200, Currency: 'USD' }])
    const queries = () => requests.flatMap(url => url.searchParams.get('$apply') ?? [])
    expect(queries().find(query => query.startsWith('filter(') && !query.includes('groupby'))).toMatch(/^filter\(\(?Region eq 'North'\)?\)\/aggregate\(Revenue with sum as Revenue,Currency\)$/)
    expect(queries().some(query => query.startsWith('filter(') && query.endsWith('/groupby((Region),aggregate(Revenue with sum as Revenue,Currency))'))).toBe(true)

    const context = binding.getAllCurrentContexts()[0]!
    await context.expand()
    await vi.waitFor(() => expect(view.text()).toContain('Online'))
    expect(queries().some(query => query.endsWith('/groupby((Region,Channel),aggregate(Revenue with sum as Revenue,Currency,Units with sum as Units))'))).toBe(true)

    await plugin.setAggregation(createSalesAggregation('Channel'))
    await vi.waitFor(() => expect(view.text()).toContain('Channel: Online'))
    expect(plugin.getAggregation()?.groupLevels).toEqual(['Channel'])
    expect(binding.getAggregation()?.groupLevels).toEqual(['Channel'])
    expect(queries().some(query => query.startsWith('filter(') && query.endsWith('/groupby((Channel),aggregate(Revenue with sum as Revenue,Currency))'))).toBe(true)
    await vi.waitFor(() => expect(view.text()).toContain('Grand total'))
    expect(view.text()).not.toContain('Region: North')
    plugin.setEnabled(false)
    await vi.waitFor(() => expect(binding.getAggregation()).toBeUndefined())
    expect(view.text()).not.toContain('Grand total')
  }
  finally {
    view.unmount()
    binding.destroy()
  }
})
