import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5HBox from './Ui5HBox.vue'
import Ui5Text from './Ui5Text.vue'

const meta = {
  title: 'sap.m/HBox',
  component: Ui5HBox,
  args: { width: '12rem' },
  render: args => ({
    setup: () => () => h(Ui5HBox, args, {
      default: () => [
        h(Ui5Text, { text: 'First item' }),
        h(Ui5Text, { text: 'Second item' }),
      ],
    }),
  }),
} satisfies Meta<typeof Ui5HBox>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Reverse: Story = { args: { direction: 'RowReverse' } }
export const Inline: Story = { args: { displayInline: true } }
