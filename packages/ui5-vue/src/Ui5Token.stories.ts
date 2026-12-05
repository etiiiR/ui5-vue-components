import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5Token from './Ui5Token.vue'

const meta = {
  title: 'sap.m/Token',
  component: Ui5Token,
  args: {
    text: 'Selected Category',
    tokenKey: 'Hardware',
  },
} satisfies Meta<typeof Ui5Token>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const Selected: Story = { args: { selected: true } }

export const ReadOnly: Story = { args: { editable: false } }
