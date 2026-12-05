import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { Ui5MdcChartProperty } from './index'
import { h, shallowRef, useTemplateRef } from 'vue'
import { createODataV4Model, createUi5ODataV4ChartDelegate, Ui5Button, Ui5MdcChart } from './index'

const meta = { title: 'sap.ui.mdc/Chart', component: Ui5MdcChart } satisfies Meta<typeof Ui5MdcChart>
export default meta
type Story = StoryObj<typeof meta>

const properties: Ui5MdcChartProperty[] = [
  { key: 'region', path: 'Region', kind: 'dimension', label: 'Region', dataType: 'Edm.String' },
  { key: 'revenue', path: 'Revenue', kind: 'measure', label: 'Revenue', dataType: 'Edm.Decimal' },
  { key: 'margin', path: 'Margin', kind: 'measure', label: 'Margin', dataType: 'Edm.Decimal' },
]
const sales = [
  { Region: 'North', Revenue: 121, Margin: 26 },
  { Region: 'South', Revenue: 87, Margin: 13 },
  { Region: 'West', Revenue: 41, Margin: -8 },
]
export const ODataV4RevenueByRegion: Story = {
  args: { header: 'Regional sales', delegate: { fetchProperties: () => [], fetchData: () => [] } },
  render: () => ({
    setup() {
      const chart = useTemplateRef('chart')
      const status = shallowRef('')
      const filtered = shallowRef(false)
      const model = createODataV4Model({
        serviceUrl: 'https://storybook.example.test/analytics/',
        groupId: '$direct',
        fetch: async (resource) => {
          const { searchParams } = new URL(String(resource))
          const query = searchParams.get('$apply') ?? ''
          const rows = query.includes('Region eq \'North\'') ? sales.filter(sale => sale.Region === 'North') : sales
          return Response.json({ value: rows.map(sale => ({ Region: sale.Region, Ui5ChartMeasure0: sale.Revenue, Ui5ChartMeasure1: sale.Margin })) })
        },
      })
      const delegate = createUi5ODataV4ChartDelegate({ model, path: '/Sales', properties: () => properties })
      return () => [
        h(Ui5Button, { text: filtered.value ? 'Show all regions' : 'Filter to North', onPress: () => filtered.value = !filtered.value }),
        h(Ui5Button, { text: 'Refresh chart', onPress: () => (chart.value as InstanceType<typeof Ui5MdcChart>)?.refresh() }),
        h(Ui5MdcChart, {
          ref: 'chart',
          header: 'Regional sales',
          delegate,
          dimensionKeys: ['region'],
          measureKeys: ['revenue', 'margin'],
          filters: filtered.value ? [{ path: 'Region', operator: 'EQ', value1: 'North' }] : undefined,
          onSelectionChange: event => status.value = `${event.row.region} ${event.selected ? 'selected' : 'deselected'}`,
        }),
        h('p', { role: 'status' }, status.value),
      ]
    },
  }),
}
