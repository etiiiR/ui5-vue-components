import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5FlexBox from './Ui5FlexBox.vue'

const meta = {
  title: 'sap.m/FlexBox',
  component: Ui5FlexBox,
  args: { width: '22rem', gap: '0.5rem', alignItems: 'Center' },
} satisfies Meta<typeof Ui5FlexBox>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: args => ({ components: { Ui5FlexBox }, setup: () => ({ args }), template: '<Ui5FlexBox v-bind="args"><div class="sample-item">First</div><div class="sample-item">Second</div><div class="sample-item">Third</div></Ui5FlexBox>' }),
}
export const Column: Story = { args: { direction: 'Column', alignItems: 'Start' }, ...Default }
export const Wrapping: Story = { args: { width: '12rem', wrap: 'Wrap', gap: '0.5rem' }, ...Default }
export const ListRenderType: Story = { args: { renderType: 'List' }, ...Default }
