import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5Button from './Ui5Button.vue'
import Ui5OverflowToolbar from './Ui5OverflowToolbar.vue'
import Ui5OverflowToolbarButton from './Ui5OverflowToolbarButton.vue'
import Ui5ToolbarSeparator from './Ui5ToolbarSeparator.vue'
import Ui5ToolbarSpacer from './Ui5ToolbarSpacer.vue'

const meta = {
  title: 'sap.m/OverflowToolbar',
  component: Ui5OverflowToolbar,
  render: args => ({
    components: { Ui5Button, Ui5OverflowToolbar, Ui5OverflowToolbarButton, Ui5ToolbarSeparator, Ui5ToolbarSpacer },
    setup: () => ({ args }),
    template: '<div style="width:100%;resize:horizontal;overflow:auto"><Ui5OverflowToolbar v-bind="args"><Ui5Button text="Create" type="Emphasized" /><Ui5ToolbarSpacer /><Ui5OverflowToolbarButton text="Share" icon="sap-icon://share" /><Ui5ToolbarSeparator /><Ui5Button text="Settings" icon="sap-icon://action-settings" /><Ui5Button text="Export" icon="sap-icon://excel-attachment" /></Ui5OverflowToolbar></div>',
  }),
  args: { design: 'Auto', style: 'Standard', width: '100%' },
} satisfies Meta<typeof Ui5OverflowToolbar>

export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {}
export const Narrow: Story = { args: { width: '20rem' } }
export const AsyncMode: Story = { args: { width: '20rem', asyncMode: true } }
