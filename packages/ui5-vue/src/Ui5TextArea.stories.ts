import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5TextArea from './Ui5TextArea.vue'

const meta = {
  title: 'sap.m/TextArea',
  component: Ui5TextArea,
  args: { id: 'ta', placeholder: 'Write a comment', rows: 3, cols: 30 },
} satisfies Meta<typeof Ui5TextArea>

export default meta
type Story = StoryObj<typeof meta>

export const Basic: Story = {}
export const WithValue: Story = { args: { value: 'Line one\nLine two\nLine three\nLine four' } }
export const Width: Story = { args: { width: '20rem', value: 'Fixed width' } }
export const Height: Story = { args: { width: '20rem', height: '8rem', value: 'Fixed height' } }
export const Growing: Story = { args: { growing: true, growingMaxLines: 4, width: '20rem', value: 'Text areas can grow as you type.\nSecond line\nThird line' } }
export const GrowingMaxLines: Story = { args: { growing: true, growingMaxLines: 3, width: '20rem', value: '1\n2\n3\n4\n5\n6' } }
export const Counter: Story = { args: { showExceededText: true, maxLength: 10, width: '20rem', value: 'Exceeds the limit' } }
export const CounterRemaining: Story = { args: { showExceededText: true, maxLength: 40, width: '20rem', value: 'Fits' } }
export const Error: Story = { args: { valueState: 'Error', valueStateText: 'Please correct this value', value: 'Invalid value' } }
export const Warning: Story = { args: { valueState: 'Warning', value: 'Check this value' } }
export const Success: Story = { args: { valueState: 'Success', value: 'Looks good' } }
export const Information: Story = { args: { valueState: 'Information', value: 'For your information' } }
export const ReadOnly: Story = { args: { editable: false, value: 'Read only' } }
export const Disabled: Story = { args: { enabled: false, value: 'Disabled' } }
export const TextAlignEnd: Story = { args: { textAlign: 'End', value: 'Aligned' } }
