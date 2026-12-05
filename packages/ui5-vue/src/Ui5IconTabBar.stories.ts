import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5IconTabBar from './Ui5IconTabBar.vue'

const meta = {
  title: 'sap.m/IconTabBar',
  component: Ui5IconTabBar,
  args: { selectedKey: 'overview', items: [{ key: 'overview', text: 'Overview' }, { key: 'details', text: 'Details' }, { key: 'history', text: 'History' }] },
  render: args => ({
    components: { Ui5IconTabBar },
    setup: () => ({ args }),
    template: '<div style="width:36rem;min-height:16rem"><Ui5IconTabBar v-bind="args"><template #content="{ item }"><div style="padding:1rem">Content for {{ item?.text }}</div></template></Ui5IconTabBar></div>',
  }),
} satisfies Meta<typeof Ui5IconTabBar>
export default meta
type Story = StoryObj<typeof meta>
export const Basic: Story = {}
export const Collapsed: Story = { args: { expanded: false } }
export const NotExpandable: Story = { args: { expandable: false } }
