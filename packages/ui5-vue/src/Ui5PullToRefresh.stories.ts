import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5PullToRefresh from './Ui5PullToRefresh.vue'

const meta = {
  title: 'sap.m/PullToRefresh',
  component: Ui5PullToRefresh,
  render: args => ({
    components: { Ui5PullToRefresh },
    setup: () => ({ args }),
    template: '<div style="width:calc(24rem - 15px)"><Ui5PullToRefresh v-bind="args" /></div>',
  }),
} satisfies Meta<typeof Ui5PullToRefresh>

export default meta
type Story = StoryObj<typeof meta>

export const Desktop: Story = { args: { description: 'Last updated just now', touchMode: false } }
export const Touch: Story = { args: { description: 'Last updated just now', touchMode: true } }
export const TouchCustomIcon: Story = {
  args: {
    description: 'Last updated just now',
    touchMode: true,
    showIcon: true,
    customIcon: 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32"%3E%3Ccircle cx="16" cy="16" r="14" fill="%230064d9"/%3E%3Cpath d="M10 16h12M16 10v12" stroke="white" stroke-width="3"/%3E%3C/svg%3E',
  },
}

export const TouchOverrides: Story = {
  args: { description: 'Last updated just now', touchMode: true },
  render: () => ({
    components: { Ui5PullToRefresh },
    template: '<div style="width:calc(24rem - 15px)"><Ui5PullToRefresh class="p2r-consumer-override" style="border-radius: 8px; outline: 2px solid rgb(0, 100, 217)" description="Last updated just now" :touch-mode="true" /></div>',
  }),
}
