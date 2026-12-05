import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5DraftIndicator from './Ui5DraftIndicator.vue'

const meta = {
  title: 'sap.m/DraftIndicator',
  component: Ui5DraftIndicator,
  args: { minDisplayTime: 1500 },
} satisfies Meta<typeof Ui5DraftIndicator>

export default meta
type Story = StoryObj<typeof meta>

export const Clear: Story = {}
export const Saving: Story = { args: { state: 'Saving' } }
export const Saved: Story = { args: { state: 'Saved' } }
