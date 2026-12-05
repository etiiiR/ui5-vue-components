import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5ToolbarSpacer from './Ui5ToolbarSpacer.vue'

const meta = {
  title: 'sap.m/ToolbarSpacer',
  component: Ui5ToolbarSpacer,
  render: args => ({
    components: { Ui5ToolbarSpacer },
    setup: () => ({ args }),
    template: '<div class="spacer-example" style="display:flex;width:24rem;align-items:center;border:1px solid var(--sapToolbar_BorderColor);padding:.5rem"><span>Start</span><Ui5ToolbarSpacer v-bind="args"/><span>End</span></div>',
  }),
} satisfies Meta<typeof Ui5ToolbarSpacer>

export default meta
type Story = StoryObj<typeof meta>

export const Flexible: Story = {}
export const FixedWidth: Story = { args: { width: '4rem' } }
export const WithTooltip: Story = { args: { tooltip: 'Toolbar spacing' } }
export const Hidden: Story = { args: { visible: false } }
