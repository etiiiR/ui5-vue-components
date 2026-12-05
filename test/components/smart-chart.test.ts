import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { defineComponent, h, shallowRef } from 'vue'
import Ui5SmartChart from '../../packages/ui5-vue/src/Ui5SmartChart.vue'
import Ui5SmartFilterBar from '../../packages/ui5-vue/src/Ui5SmartFilterBar.vue'
import { createODataV2SalesAnalyticalFixture } from '../../src/samples/odataV2SalesAnalyticalFixture'

it('reads qualified chart metadata and pages server aggregates before rendering the annotated visualization', async () => {
  const requests: URL[] = []
  const model = createODataV2SalesAnalyticalFixture(url => requests.push(url))
  const wrapper = mount(Ui5SmartChart, { props: { model, entitySet: 'Sales', chartQualifier: 'ByChannel', pageSize: 1 } })
  try {
    await vi.waitFor(() => expect(wrapper.emitted('initialise')).toHaveLength(1))
    expect(requests.filter(url => url.pathname.endsWith('/Sales'))).toHaveLength(0)
    expect(wrapper.vm.getVisibleDimensions()).toEqual(['Channel'])
    expect(wrapper.vm.getVisibleMeasures()).toEqual(['Units'])
    expect(wrapper.vm.rebindChart()).toBe(true)
    await vi.waitFor(() => expect(wrapper.findAll('tbody tr')).toHaveLength(2))
    expect(wrapper.get('[data-visualization]').attributes('data-visualization')).toBe('Donut')
    expect(wrapper.text()).toContain('Units by channel')
    expect(wrapper.emitted('dataReceived')?.[0]?.[0]).toEqual([{ Channel: 'Online', Units: 19 }, { Channel: 'Store', Units: 31 }])
    const data = requests.filter(url => url.pathname.endsWith('/Sales'))
    expect(data.map(url => url.searchParams.get('$select'))).toEqual(['Channel,Units', 'Channel,Units'])
    expect(data.at(-1)?.searchParams.get('$skiptoken')).toBe('1')
  }
  finally {
    wrapper.unmount()
  }
})

it('rebinds after the real V2 SmartFilterBar search and changes dimension and measure projections', async () => {
  const requests: URL[] = []
  const model = createODataV2SalesAnalyticalFixture(url => requests.push(url))
  const bar = shallowRef<InstanceType<typeof Ui5SmartFilterBar>>()
  const chart = shallowRef<InstanceType<typeof Ui5SmartChart>>()
  const harness = defineComponent({
    setup: () => () => [
      h(Ui5SmartFilterBar, { ref: bar, model, entitySet: 'Sales' }),
      h(Ui5SmartChart, { ref: chart, model, entitySet: 'Sales', smartFilterBar: bar.value, enableAutoBinding: true }),
    ],
  })
  const wrapper = mount(harness)
  try {
    await vi.waitFor(() => expect(wrapper.get('tbody').text()).toContain('400.00 USD'))
    expect(chart.value?.getChartType()).toBe('Column')
    const current = () => requests.filter(url => url.pathname.endsWith('/Sales')).at(-1)
    expect(current()?.searchParams.get('$select')).toBe('Region,Revenue,Currency')
    await vi.waitFor(() => expect(bar.value?.isInitialised()).toBe(true))
    bar.value!.setFilterData({ Region: { value: 'South' } }, true)
    expect(bar.value!.search(true)).toBe(true)
    await vi.waitFor(() => {
      expect(wrapper.findAll('.mdc-chart tbody tr')).toHaveLength(1)
      expect(wrapper.get('.mdc-chart tbody').text()).toContain('280.00 USD')
    })
    expect(wrapper.get('tbody').text()).not.toContain('North')
    expect(current()?.searchParams.get('$filter')).toContain('Region eq \'South\'')
    chart.value!.setVisibleDimensions(['Channel'])
    chart.value!.setVisibleMeasures(['Units'])
    await vi.waitFor(() => expect(current()?.searchParams.get('$select')).toBe('Channel,Units'))
    await vi.waitFor(() => expect(wrapper.findAll('tbody tr').map(row => row.findAll('td').map(cell => cell.text())))
      .toEqual([['Online', '5'], ['Store', '9']]))
  }
  finally {
    wrapper.unmount()
  }
})
