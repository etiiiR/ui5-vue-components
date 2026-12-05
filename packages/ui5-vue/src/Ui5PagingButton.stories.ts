import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5PagingButton from './Ui5PagingButton.vue'

const meta = {
  title: 'sap.m/PagingButton',
  component: Ui5PagingButton,
  args: { count: 5, position: 2 },
} satisfies Meta<typeof Ui5PagingButton>
export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {}
export const FirstPosition: Story = { args: { position: 1 } }
export const LastPosition: Story = { args: { position: 5 } }
export const CustomTooltips: Story = { args: { previousButtonTooltip: 'Previous record', nextButtonTooltip: 'Next record' } }
export const VisualParityMatrix: Story = {
  render: () => ({ components: { Ui5PagingButton }, template: '<main style="display:flex;gap:3rem;padding:2rem"><section><h2>Cozy</h2><Ui5PagingButton :count="5" :position="2" /></section><section class="sapUiSizeCompact"><h2>Compact</h2><Ui5PagingButton :count="5" :position="2" /></section></main>' }),
}
