import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5GanttChartWithTable from './Ui5GanttChartWithTable.vue'

const meta = {
  title: 'sap.gantt.simple/GanttChartWithTable',
  component: Ui5GanttChartWithTable,
  args: {
    rows: [
      { id: 'receive', title: 'Receive order', shapes: [{ id: 'a', title: 'Intake', startTime: '2026-12-07', endTime: '2026-12-09', progress: 100 }] },
      { id: 'fulfil', title: 'Fulfil order', children: [
        { id: 'stage', title: 'Stage goods', shapes: [{ id: 'b', title: 'Preparation', startTime: '2026-12-09', endTime: '2026-12-12', progress: 50 }] },
        { id: 'deliver', title: 'Deliver', shapes: [{ id: 'c', title: 'Delivery', startTime: '2026-12-12', endTime: '2026-12-14' }] },
      ] },
    ],
    relationships: [{ predecessor: 'a', successor: 'b' }, { predecessor: 'b', successor: 'c' }],
    height: '16rem',
  },
} satisfies Meta<typeof Ui5GanttChartWithTable>

export default meta
type Story = StoryObj<typeof meta>
export const Schedule: Story = {}
