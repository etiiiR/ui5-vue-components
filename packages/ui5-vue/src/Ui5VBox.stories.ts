import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5Text from './Ui5Text.vue'
import Ui5VBox from './Ui5VBox.vue'

const meta = {
  title: 'sap.m/VBox',
  component: Ui5VBox,
  args: { width: '12rem' },
  render: args => ({
    setup: () => () => h(Ui5VBox, args, {
      default: () => [
        h(Ui5Text, { text: 'First item' }),
        h(Ui5Text, { text: 'Second item' }),
      ],
    }),
  }),
} satisfies Meta<typeof Ui5VBox>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Reverse: Story = { args: { direction: 'ColumnReverse' } }
export const Inline: Story = { args: { displayInline: true } }
