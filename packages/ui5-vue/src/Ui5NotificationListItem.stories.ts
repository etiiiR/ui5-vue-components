import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5NotificationListItem from './Ui5NotificationListItem.vue'

const meta = {
  title: 'sap.m/NotificationListItem',
  component: Ui5NotificationListItem,
  args: {
    title: 'Quarterly report is ready',
    description: 'The report contains the latest results and is ready to review with the team.',
    authorName: 'Finance team',
    datetime: '5 minutes ago',
    authorInitials: 'FT',
    priority: 'High',
    unread: true,
  },
} satisfies Meta<typeof Ui5NotificationListItem>

export default meta
type Story = StoryObj<typeof meta>

export const Basic: Story = {}
export const WithoutAvatar: Story = { args: { authorInitials: null, authorPicture: undefined } }
export const Compact: Story = { parameters: { compact: true } }
export const LongDescription: Story = { args: { authorInitials: null, description: 'The report contains the latest results and is ready to review with the team. '.repeat(4).trim() } }
