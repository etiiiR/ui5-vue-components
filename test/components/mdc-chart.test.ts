import type { Ui5MdcChartProperty } from '../../packages/ui5-vue/src/ui5MdcChart'
import { createODataV4Model } from '@ui5-vue/odata/v4'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { createUi5ODataV4ChartDelegate } from '../../packages/ui5-vue/src/ui5MdcChart'
import Ui5MdcChart from '../../packages/ui5-vue/src/Ui5MdcChart.vue'

const properties: Ui5MdcChartProperty[] = [
  { key: 'region', path: 'Region', kind: 'dimension', label: 'Region' },
  { key: 'amount', path: 'Amount', kind: 'measure', label: 'Amount' },
  { key: 'margin', path: 'Margin', kind: 'measure', label: 'Margin', method: 'average' },
]

describe('metadata-driven chart', () => {
  it('queries OData V4 for chosen dimensions and measures and exposes an accessible table', async () => {
    const requests: URL[] = []
    const model = createODataV4Model({
      serviceUrl: 'https://example.test/odata/',
      groupId: '$direct',
      fetch: async (input) => {
        const url = new URL(String(input))
        requests.push(url)
        const apply = url.searchParams.get('$apply') ?? ''
        return Response.json({ value: apply.includes('Disabled') ? [] : [{ Region: 'Zurich', Ui5ChartMeasure0: '12.25', Ui5ChartMeasure1: -4 }] })
      },
    })
    const delegate = createUi5ODataV4ChartDelegate({ model, path: '/Sales', properties: async () => properties })
    const wrapper = mount(Ui5MdcChart, { props: { header: 'Shipment totals', delegate, measureKeys: ['amount', 'margin'], noDataText: 'No shipments found.' } })
    try {
      await flushPromises()
      expect(wrapper.vm.getPropertyInfo()).toHaveLength(3)
      expect(requests[0]?.searchParams.get('$apply')).toBe('groupby((Region),aggregate(Amount with sum as Ui5ChartMeasure0,Margin with average as Ui5ChartMeasure1))')
      expect(wrapper.get('table caption').text()).toBe('Shipment totals')
      expect(wrapper.get('table tbody').text()).toContain('12.25')
      expect(wrapper.get('table tbody').text()).toContain('-4')
      await wrapper.get('button').trigger('click')
      expect(wrapper.get('button').attributes('aria-pressed')).toBe('true')
      expect(wrapper.emitted('selectionChange')?.[0]?.[0]).toMatchObject({ key: '["Zurich"]', selected: true, row: { region: 'Zurich', margin: -4 } })
      wrapper.vm.refresh()
      await flushPromises()
      expect(requests).toHaveLength(2)
      await wrapper.setProps({ filters: [{ path: 'Region', operator: 'EQ', value1: 'Disabled' }], measureKeys: ['margin'] })
      await flushPromises()
      expect(requests.at(-1)?.searchParams.get('$apply')).toBe('filter(Region eq \'Disabled\')/groupby((Region),aggregate(Margin with average as Ui5ChartMeasure0))')
      expect(wrapper.get('[role="status"]').text()).toBe('No shipments found.')
    }
    finally {
      wrapper.unmount()
    }
  })

  it('ignores an older delegate response after refreshing the data', async () => {
    let finish!: (value: [{ region: string, amount: number }]) => void
    const fetchData = vi.fn()
      .mockImplementationOnce(() => new Promise(resolve => finish = resolve))
      .mockResolvedValueOnce([{ region: 'Latest', amount: 3 }])
    const wrapper = mount(Ui5MdcChart, { props: { header: 'Totals', delegate: { fetchProperties: () => properties, fetchData } } })
    try {
      await flushPromises()
      wrapper.vm.refresh()
      await flushPromises()
      finish([{ region: 'Stale', amount: 5 }])
      await flushPromises()
      expect(wrapper.text()).toContain('Latest')
      expect(wrapper.text()).not.toContain('Stale')
      expect(wrapper.emitted('dataLoadComplete')).toHaveLength(1)
    }
    finally {
      wrapper.unmount()
    }
  })
})
