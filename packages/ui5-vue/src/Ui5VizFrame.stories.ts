import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5VizFrame from './Ui5VizFrame.vue'

const meta = {
  title: 'sap.viz.ui5.controls/VizFrame',
  component: Ui5VizFrame,
  args: {
    dataset: {
      dimensions: [{ name: 'Region', value: '{region}' }],
      measures: [{ name: 'Orders', value: '{orders}' }, { name: 'Returns', value: '{returns}' }],
      data: [
        { region: 'Central', orders: 62, returns: 4 },
        { region: 'North', orders: 37, returns: 3 },
        { region: 'West', orders: 51, returns: 8 },
      ],
    },
    vizProperties: { title: { text: 'Orders by region' } },
  },
} satisfies Meta<typeof Ui5VizFrame>

export default meta
type Story = StoryObj<typeof meta>

export const Columns: Story = {}
export const Pie: Story = { args: { vizType: 'pie', feeds: [{ uid: 'size', type: 'Measure', values: ['Orders'] }] } }
