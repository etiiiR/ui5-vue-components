import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5Tokenizer from './Ui5Tokenizer.vue'

const meta = {
  title: 'sap.m/Tokenizer',
  component: Ui5Tokenizer,
  args: {
    tokens: [
      { key: 'network', text: 'Network' },
      { key: 'hardware', text: 'Hardware' },
      { key: 'software', text: 'Software' },
    ],
    width: '24rem',
  },
} satisfies Meta<typeof Ui5Tokenizer>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}

export const MultiLine: Story = { args: { multiLine: true, showClearAll: true } }

export const ReadOnly: Story = { args: { editable: false } }

export const Disabled: Story = { args: { enabled: false } }

export const Overflow: Story = { args: { width: '12rem' } }

export const OneLongToken: Story = { args: { width: '10rem', tokens: [{ key: 'long', text: 'A very long token text that cannot fit' }] } }

export const AllHidden: Story = { args: { width: '5rem' } }

export const OverflowReadOnly: Story = { args: { width: '12rem', editable: false } }
