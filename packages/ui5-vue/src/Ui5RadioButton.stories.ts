import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5RadioButton from './Ui5RadioButton.vue'

const meta = {
  title: 'sap.m/RadioButton',
  component: Ui5RadioButton,
  render: args => ({
    setup: () => () => h('div', [
      h(Ui5RadioButton, { ...args, id: 'radio-option-a', text: 'Option A', groupName: 'radio-story', selected: true }),
      h(Ui5RadioButton, { ...args, id: 'radio-option-b', text: 'Option B', groupName: 'radio-story' }),
    ]),
  }),
} satisfies Meta<typeof Ui5RadioButton>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Disabled: Story = { args: { enabled: false, selected: true } }
export const ReadOnly: Story = { args: { editable: false, selected: true } }
export const Error: Story = { args: { valueState: 'Error' } }
export const Wrapping: Story = { args: { wrapping: true, width: '9rem' } }
