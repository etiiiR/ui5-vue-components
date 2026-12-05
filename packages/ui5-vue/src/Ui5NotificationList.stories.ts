import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5NotificationList from './Ui5NotificationList.vue'

const meta = {
  title: 'sap.m/NotificationList',
  component: Ui5NotificationList,
  args: {
    headerText: 'Notifications',
    items: [
      { title: 'System update', description: 'A new system update is available.', priority: 'High', unread: true, authorName: 'Platform team', datetime: 'Now' },
      { title: 'Daily summary', items: [{ title: 'Three new activities', description: 'Review recent activity.' }, { title: 'Build completed', priority: 'Low' }], showItemsCounter: true },
    ],
  },
} satisfies Meta<typeof Ui5NotificationList>

export default meta
type Story = StoryObj<typeof meta>

export const Basic: Story = {}
export const Empty: Story = { args: { items: [], noDataText: 'No notifications' } }
