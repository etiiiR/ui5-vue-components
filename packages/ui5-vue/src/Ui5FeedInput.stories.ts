import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5FeedInput from './Ui5FeedInput.vue'

const meta = {
  title: 'sap.m/FeedInput',
  component: Ui5FeedInput,
  args: { placeholder: 'Post something here' },
} satisfies Meta<typeof Ui5FeedInput>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const WithAvatar: Story = { args: { iconInitials: 'AB' } }
export const NoIcon: Story = { args: { showIcon: false } }
export const CharacterCounter: Story = { args: { showExceededText: true, maxLength: 140 } }
export const Disabled: Story = { args: { enabled: false, iconInitials: 'AB' } }
export const WithAction: Story = { args: { actions: [{ icon: 'sap-icon://attachment', tooltip: 'Attach file' }] } }
