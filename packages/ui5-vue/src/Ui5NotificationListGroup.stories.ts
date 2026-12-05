import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5NotificationListGroup from './Ui5NotificationListGroup.vue'

const meta = {
  title: 'sap.m/NotificationListGroup',
  component: Ui5NotificationListGroup,
  args: {
    title: 'System notifications',
    items: [
      { title: 'Service restored', description: 'The service is available again.', priority: 'High', unread: true, authorName: 'Operations' },
      { title: 'Maintenance complete', description: 'Scheduled maintenance has finished.', priority: 'Low', datetime: '10 minutes ago' },
    ],
  },
} satisfies Meta<typeof Ui5NotificationListGroup>

export default meta
type Story = StoryObj<typeof meta>

export const Basic: Story = {}
export const Collapsed: Story = { args: { collapsed: true } }
export const Empty: Story = { args: { items: [], showEmptyGroup: true, enableCollapseButtonWhenEmpty: true } }
