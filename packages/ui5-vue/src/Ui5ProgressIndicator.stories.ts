import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5ProgressIndicator from './Ui5ProgressIndicator.vue'

const meta = {
  title: 'sap.m/ProgressIndicator',
  component: Ui5ProgressIndicator,
  args: { width: '20rem', percentValue: 45, displayValue: '45%' },
} satisfies Meta<typeof Ui5ProgressIndicator>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Half: Story = { args: { percentValue: 50, displayValue: '50%' } }
export const GreaterHalf: Story = { args: { percentValue: 72, displayValue: '72%' } }
export const Complete: Story = { args: { percentValue: 100, displayValue: '100%' } }
export const Success: Story = { args: { percentValue: 72, displayValue: '72%', state: 'Success' } }
export const Warning: Story = { args: { percentValue: 20, displayValue: '20%', state: 'Warning' } }
export const Error: Story = { args: { percentValue: 80, displayValue: '80%', state: 'Error' } }
export const Information: Story = { args: { state: 'Information' } }
export const WithoutValue: Story = { args: { showValue: false } }
export const DisplayOnly: Story = { args: { percentValue: 40, displayValue: '40%', displayOnly: true } }
export const Disabled: Story = { args: { enabled: false } }
