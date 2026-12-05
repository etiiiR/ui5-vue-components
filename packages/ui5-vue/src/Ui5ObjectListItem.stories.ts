import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5List from './Ui5List.vue'
import Ui5ObjectListItem from './Ui5ObjectListItem.vue'

// Args are typed from props only: the `attributes`/status props share names with slots.
type ObjectListItemStoryArgs = InstanceType<typeof Ui5ObjectListItem>['$props']

const meta = {
  title: 'sap.m/ObjectListItem',
  component: Ui5ObjectListItem,
  args: {
    id: 'object-list-item-basic',
    title: 'Notebook Pro 15',
    intro: 'Business laptop',
    number: '1,299.00',
    numberUnit: 'EUR',
    icon: 'sap-icon://laptop',
    attributes: [{ title: 'Manufacturer', text: 'SAP' }, { title: 'Availability', text: 'In stock' }],
    firstStatus: { text: 'Available', state: 'Success' },
    secondStatus: { text: 'New', state: 'Information' },
  },
  render: args => () => h('div', { style: 'padding:1rem' }, [h(Ui5List, { width: '28rem' }, { itemControls: () => [h(Ui5ObjectListItem, args)] })]),
} satisfies Meta<ObjectListItemStoryArgs>

export default meta
type Story = StoryObj<ObjectListItemStoryArgs>
export const Basic: Story = {}
export const Highlighted: Story = { args: { highlight: 'Warning', highlightText: 'Price review required' } }
export const TitleOnly: Story = { args: { intro: null, number: null, icon: null, attributes: [], firstStatus: null, secondStatus: null } }
export const LongTitle: Story = { args: { title: 'Notebook Pro 15 with extended warranty, docking station and a spare battery pack', type: 'Navigation', numberState: 'Error' } }
export const StatusOnly: Story = { args: { attributes: [], firstStatus: { text: 'Overdue', state: 'Error' }, secondStatus: null, type: 'Active' } }
