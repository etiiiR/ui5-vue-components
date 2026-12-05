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

// Scenarios of the OpenUI5 IconTabBar sample gallery, with this library's own sample data.
const orderFilters = [
  { key: 'all', text: 'Orders', count: '128', showAll: true },
  { key: 'open', text: 'Open', count: '42', icon: 'sap-icon://pending', iconColor: 'Critical' as const },
  { key: 'shipped', text: 'Shipped', count: '71', icon: 'sap-icon://shipping-status', iconColor: 'Positive' as const },
  { key: 'blocked', text: 'Blocked', count: '15', icon: 'sap-icon://alert', iconColor: 'Negative' as const },
]
export const Filter: Story = { args: { selectedKey: 'all', items: [orderFilters[0]!, { key: 'sep', text: '', separator: true }, ...orderFilters.slice(1)] } }
export const IconsOnly: Story = {
  args: {
    selectedKey: 'info',
    items: [
      { key: 'info', text: '', icon: 'sap-icon://hint', tooltip: 'Information' },
      { key: 'attachments', text: '', icon: 'sap-icon://attachment', count: '3', tooltip: 'Attachments' },
      { key: 'notes', text: '', icon: 'sap-icon://notes', count: '12', tooltip: 'Notes' },
      { key: 'people', text: '', icon: 'sap-icon://group', tooltip: 'People' },
    ],
  },
}
export const TextAndCount: Story = {
  args: {
    selectedKey: 'drafts',
    items: [
      { key: 'drafts', text: 'Drafts', count: '8' },
      { key: 'review', text: 'In Review', count: '5' },
      { key: 'approved', text: 'Approved', count: '27' },
      { key: 'rejected', text: 'Rejected', count: '2' },
    ],
  },
}
export const TextOnly: Story = {
  args: {
    selectedKey: 'general',
    items: [{ key: 'general', text: 'General' }, { key: 'pricing', text: 'Pricing' }, { key: 'stock', text: 'Stock' }, { key: 'suppliers', text: 'Suppliers' }],
  },
}
export const InlineMode: Story = {
  args: {
    headerMode: 'Inline',
    selectedKey: 'week',
    items: [{ key: 'day', text: 'Today', count: '4' }, { key: 'week', text: 'This Week', count: '19' }, { key: 'month', text: 'This Month', count: '63' }],
  },
}
export const InlineModeWithIcons: Story = {
  args: {
    headerMode: 'Inline',
    selectedKey: 'mail',
    items: [
      { key: 'mail', text: 'Mail', icon: 'sap-icon://email', count: '9' },
      { key: 'calendar', text: 'Calendar', icon: 'sap-icon://appointment' },
      { key: 'tasks', text: 'Tasks', icon: 'sap-icon://task', count: '3' },
    ],
  },
}
export const Process: Story = {
  args: {
    selectedKey: 'ordered',
    items: [
      { key: 'requested', text: 'Requested', icon: 'sap-icon://request', iconColor: 'Positive' as const },
      { key: 'sep1', text: '', separator: true, icon: 'sap-icon://process' },
      { key: 'approved', text: 'Approved', icon: 'sap-icon://accept', iconColor: 'Positive' as const },
      { key: 'sep2', text: '', separator: true, icon: 'sap-icon://process' },
      { key: 'ordered', text: 'Ordered', icon: 'sap-icon://cart', iconColor: 'Critical' as const },
      { key: 'sep3', text: '', separator: true, icon: 'sap-icon://process' },
      { key: 'delivered', text: 'Delivered', icon: 'sap-icon://shipping-status', iconColor: 'Neutral' as const },
    ],
  },
}
export const Separator: Story = {
  args: {
    selectedKey: 'summary',
    items: [
      { key: 'summary', text: 'Summary', icon: 'sap-icon://overview-chart' },
      { key: 'sep', text: '', separator: true },
      { key: 'income', text: 'Income', icon: 'sap-icon://lead' },
      { key: 'costs', text: 'Costs', icon: 'sap-icon://lead-outdated' },
    ],
  },
}
const manyTabs = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'].map(month => ({ key: month.toLowerCase(), text: month }))
export const OverflowSelectList: Story = { args: { selectedKey: 'january', showOverflowSelectList: true, items: manyTabs } }
export const StartAndEndOverflow: Story = { args: { selectedKey: 'june', tabsOverflowMode: 'StartAndEnd', items: manyTabs } }
export const TransparentBackground: Story = { args: { ...TextAndCount.args, backgroundDesign: 'Transparent', headerBackgroundDesign: 'Transparent' } }
export const SubTabs: Story = {
  args: {
    selectedKey: 'laptops',
    items: [
      { key: 'overview', text: 'Overview' },
      { key: 'devices', text: 'Devices', items: [{ key: 'laptops', text: 'Laptops' }, { key: 'monitors', text: 'Monitors' }, { key: 'docks', text: 'Docking Stations' }] },
      { key: 'accessories', text: 'Accessories', items: [{ key: 'mice', text: 'Mice' }, { key: 'cables', text: 'Cables' }] },
    ],
  },
}
export const TabReordering: Story = { args: { ...TextOnly.args, enableTabReordering: true } }
export const CompactTabDensity: Story = { args: { ...IconsOnly.args, tabDensityMode: 'Compact' } }
export const HorizontalDesign: Story = {
  args: {
    selectedKey: 'open',
    items: orderFilters.slice(1).map(item => ({ ...item, design: 'Horizontal' as const })),
  },
}
export const StretchContentHeight: Story = {
  args: { ...TextOnly.args, stretchContentHeight: true },
  render: args => ({
    components: { Ui5IconTabBar },
    setup: () => ({ args }),
    template: '<div style="width:36rem;height:20rem;display:flex;flex-direction:column"><Ui5IconTabBar v-bind="args"><template #content="{ item }"><div style="padding:1rem">The content area fills the remaining height. Selected: {{ item?.text }}</div></template></Ui5IconTabBar></div>',
  }),
}
