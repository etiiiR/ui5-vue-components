import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5Button from './Ui5Button.vue'
import Ui5Toolbar from './Ui5Toolbar.vue'
import Ui5ToolbarSeparator from './Ui5ToolbarSeparator.vue'
import Ui5ToolbarSpacer from './Ui5ToolbarSpacer.vue'

const meta = {
  title: 'sap.m/Toolbar',
  component: Ui5Toolbar,
  render: args => ({
    components: { Ui5Button, Ui5Toolbar, Ui5ToolbarSeparator, Ui5ToolbarSpacer },
    setup: () => ({ args }),
    template: '<Ui5Toolbar v-bind="args"><Ui5Button text="Create" type="Emphasized" /><Ui5ToolbarSpacer /><Ui5ToolbarSeparator /><Ui5Button text="Settings" icon="sap-icon://action-settings" /></Ui5Toolbar>',
  }),
  args: { design: 'Auto', style: 'Standard', width: '100%' },
  argTypes: {
    design: { control: 'select', options: ['Auto', 'Transparent', 'Info', 'Solid'] },
    style: { control: 'inline-radio', options: ['Standard', 'Clear'] },
  },
} satisfies Meta<typeof Ui5Toolbar>

export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {}
export const Transparent: Story = { args: { design: 'Transparent', style: 'Clear' } }
export const Info: Story = { args: { design: 'Info', style: 'Standard' } }
export const Solid: Story = { args: { design: 'Solid', style: 'Standard' } }
export const Active: Story = { args: { active: true, ariaLabelledBy: ['toolbar-title'] } }
export const DisabledItems: Story = { args: { enabled: false } }
export const Busy: Story = { args: { busy: true, busyIndicatorDelay: 0 } }
export const AccessibilityRoleThreshold: Story = {
  render: () => ({
    components: { Ui5Button, Ui5Toolbar },
    template: '<main style="display:grid;gap:1rem;padding:1rem"><Ui5Toolbar width="100%" data-cy="single-interactive"><Ui5Button text="Settings" /></Ui5Toolbar><Ui5Toolbar width="100%" data-cy="multiple-interactive"><Ui5Button text="Create" /><Ui5Button text="Settings" /></Ui5Toolbar></main>',
  }),
}
