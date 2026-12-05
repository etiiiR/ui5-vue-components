import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5Text from './Ui5Text.vue'

const meta = {
  title: 'sap.m/Text',
  component: Ui5Text,
  args: { text: 'Text controls display longer content with natural line wrapping.' },
} satisfies Meta<typeof Ui5Text>

export default meta
type Story = StoryObj<typeof meta>

export const Basic: Story = {}
export const NoWrap: Story = { args: { wrapping: false, width: '12rem', text: 'A long line that is truncated with an ellipsis' } }
export const MaxLines: Story = { args: { maxLines: 2, width: '12rem', text: 'A longer paragraph that is clamped to two lines to keep a dense list readable without hiding its full text value.' } }
export const Hyphenated: Story = { args: { text: 'Extraordinaryinternationalizationimplementation', wrapping: true, wrappingType: 'Hyphenated', width: '8rem' } }
export const EmptyIndicator: Story = { args: { text: '', emptyIndicatorMode: 'On' } }
export const RightToLeft: Story = { args: { text: 'Text direction follows the writing direction.', textDirection: 'RTL', textAlign: 'Begin', width: '12rem' } }
export const Hidden: Story = { args: { visible: false, text: 'Hidden text' } }
