import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5ActionTile from './Ui5ActionTile.vue'
import Ui5Text from './Ui5Text.vue'
import Ui5TileContent from './Ui5TileContent.vue'

const meta = {
  title: 'sap.m/ActionTile',
  component: Ui5ActionTile,
  args: { header: 'Review supplier invoice', subheader: 'Due today', priority: 'High', priorityText: 'High priority', headerImage: 'sap-icon://task', enableIconFrame: true },
  render: args => ({
    components: { Ui5ActionTile },
    setup: () => ({ args }),
    template: '<div style="padding:1rem"><Ui5ActionTile v-bind="args"><template #tileContent><div style="padding:.5rem 0">Invoice 47110032<br>Vendor: Northwind Trading</div></template></Ui5ActionTile></div>',
  }),
} satisfies Meta<typeof Ui5ActionTile>
export default meta
type Story = StoryObj<typeof meta>
export const Basic: Story = {}
export const DynamicHeight: Story = { args: { enableDynamicHeight: true } }
export const Badge: Story = { args: { badgeIcon: 'sap-icon://accept', badgeValueState: 'Success' } }

export const Parity: Story = {
  args: { header: 'Review supplier invoice', subheader: 'Due today', priority: 'High', priorityText: 'High priority', headerImage: 'sap-icon://task', enableIconFrame: true },
  render: args => ({
    components: { Ui5ActionTile, Ui5TileContent, Ui5Text },
    setup: () => ({ args }),
    template: '<Ui5ActionTile v-bind="args"><Ui5TileContent footer="Updated today"><Ui5Text text="Invoice 47110032" /></Ui5TileContent></Ui5ActionTile>',
  }),
}

export const ParityBadge: Story = { ...Parity, args: { ...Parity.args, badgeIcon: 'sap-icon://accept', badgeValueState: 'Success' } }
