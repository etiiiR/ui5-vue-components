import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5Timeline from './Ui5Timeline.vue'

const meta = {
  title: 'sap.suite.ui.commons/Timeline',
  component: Ui5Timeline,
  args: {
    data: [
      { id: 'received', dateTime: '2026-11-28T10:30:00', title: 'Request received', text: 'The delivery request was created.', filterValue: 'Request', icon: 'sap-icon://inbox' },
      { id: 'reviewed', dateTime: '2026-11-29T09:15:00', title: 'Request approved', text: 'The order is ready to dispatch.', filterValue: 'Request', icon: 'sap-icon://accept' },
      { id: 'sent', dateTime: '2026-12-01T12:00:00', title: 'Order dispatched', text: 'The delivery is on its way.', filterValue: 'Delivery', icon: 'sap-icon://shipping-status' },
    ],
  },
} satisfies Meta<typeof Ui5Timeline>

export default meta
type Story = StoryObj<typeof meta>

export const Chronology: Story = {}
export const Horizontal: Story = { args: { axisOrientation: 'Horizontal', showHeaderBar: false } }
