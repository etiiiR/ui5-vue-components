import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5RadioButtonGroup from './Ui5RadioButtonGroup.vue'

const meta = {
  title: 'sap.m/RadioButtonGroup',
  component: Ui5RadioButtonGroup,
  args: {
    buttons: [
      { id: 'standard', text: 'Standard delivery' },
      { id: 'express', text: 'Express delivery' },
      { id: 'pickup', text: 'Pick up in store' },
    ],
  },
} satisfies Meta<typeof Ui5RadioButtonGroup>

export default meta
type Story = StoryObj<typeof meta>

const five = [{ text: 'Option A' }, { text: 'Option B', enabled: false }, { text: 'Option C' }, { text: 'Option D' }, { text: 'Option E' }]

export const Basic: Story = {}
export const Columns: Story = { args: { columns: 2, selectedIndex: 1 } }
export const OneRow: Story = { args: { columns: 3 } }
export const ColumnsDisabledButton: Story = { args: { columns: 2, buttons: five } }
export const NoSelection: Story = { args: { selectedIndex: -1 } }
export const ReadOnlyError: Story = { args: { editable: false, valueState: 'Error', required: true } }
export const Disabled: Story = { args: { enabled: false } }
export const Error: Story = { args: { valueState: 'Error' } }
export const Warning: Story = { args: { valueState: 'Warning', selectedIndex: 2 } }
export const Success: Story = { args: { valueState: 'Success' } }
export const Information: Story = { args: { valueState: 'Information' } }
export const Width: Story = { args: { width: '10rem', buttons: [{ text: 'Short' }, { text: 'A much longer option text that is truncated' }] } }
export const Wrapping: Story = { args: { buttons: [{ text: 'A much longer option text that wraps onto the next line', wrapping: true, width: '10rem' }, { text: 'Short' }] } }
export const NoText: Story = { args: { columns: 3, buttons: [{}, {}, {}] } }
