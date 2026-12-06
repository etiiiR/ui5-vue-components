import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5ObjectMarker from './Ui5ObjectMarker.vue'

const meta = {
  title: 'sap.m/ObjectMarker',
  component: Ui5ObjectMarker,
  args: { type: 'Locked' },
  argTypes: {
    type: { control: 'select', options: ['Flagged', 'Favorite', 'Draft', 'Locked', 'LockedBy', 'Unsaved', 'UnsavedBy'] },
    visibility: { control: 'select', options: [null, 'IconOnly', 'TextOnly', 'IconAndText'] },
    reactiveAreaMode: { control: 'select', options: ['Inline', 'Overlay'] },
  },
} satisfies Meta<typeof Ui5ObjectMarker>
export default meta
type Story = StoryObj<typeof meta>
export const Basic: Story = {}
export const Flagged: Story = { args: { type: 'Flagged' } }
export const Draft: Story = { args: { type: 'Draft' } }
export const IconAndText: Story = { args: { type: 'Unsaved', visibility: 'IconAndText' } }
export const NamedLock: Story = { args: { type: 'LockedBy', additionalInfo: 'Alex Morgan' } }
export const Interactive: Story = { args: { type: 'Flagged' }, render: args => ({ components: { Ui5ObjectMarker }, setup: () => ({ args }), template: '<Ui5ObjectMarker v-bind="args" @press="() => {}" />' }) }
