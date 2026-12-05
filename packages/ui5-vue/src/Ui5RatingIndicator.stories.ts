import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5RatingIndicator from './Ui5RatingIndicator.vue'

const meta = {
  title: 'sap.m/RatingIndicator',
  component: Ui5RatingIndicator,
  args: { value: 3.5 },
} satisfies Meta<typeof Ui5RatingIndicator>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Empty: Story = { args: { value: 0 } }
export const Full: Story = { args: { value: 4, visualMode: 'Full' } }
export const DisplayOnly: Story = { args: { value: 3.5, displayOnly: true } }
export const Disabled: Story = { args: { value: 3.5, enabled: false } }
export const ReadOnly: Story = { args: { value: 3.5, editable: false } }
export const Focused: Story = { args: { value: 3.5 } }
export const CustomSize: Story = { args: { value: 4, iconSize: '2rem' } }
