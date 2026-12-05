import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5ExpandableText from './Ui5ExpandableText.vue'

const exampleText = 'Only the first part of a long description is shown initially. ExpandableText lets users reveal or hide the remaining text without taking them away from the current table, list, or form.'
const meta = {
  title: 'sap.m/ExpandableText',
  component: Ui5ExpandableText,
  args: { visible: true, text: exampleText, maxCharacters: 52 },
  decorators: [() => ({ template: '<div style="width:20rem;padding:1rem"><story /></div>' })],
} satisfies Meta<typeof Ui5ExpandableText>

export default meta
type Story = StoryObj<typeof meta>

export const Basic: Story = {}
export const Expanded: Story = { args: { expanded: true } }
export const Popover: Story = { args: { overflowMode: 'Popover' } }
export const RightToLeft: Story = { args: { textDirection: 'RTL', textAlign: 'Begin' } }
export const PreserveWhitespace: Story = { args: { renderWhitespace: true, text: 'First line\n\nSecond line with   spaces and a long tail that needs the expand link.' } }
export const EmptyIndicator: Story = { args: { text: '', emptyIndicatorMode: 'On' } }
export const Hyphenated: Story = { args: { wrappingType: 'Hyphenated', expanded: true } }
export const Centered: Story = { args: { textAlign: 'Center' } }
export const Hidden: Story = { args: { visible: false } }
