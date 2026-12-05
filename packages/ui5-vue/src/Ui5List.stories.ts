import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { Ui5ListContextMenu, Ui5ListItem } from './ui5ListBase'
import { ref } from 'vue'
import Ui5ActionListItem from './Ui5ActionListItem.vue'
import Ui5DisplayListItem from './Ui5DisplayListItem.vue'
import Ui5List from './Ui5List.vue'
import Ui5StandardListItem from './Ui5StandardListItem.vue'

const defaultListArgs = {
  headerText: 'Products',
  backgroundDesign: 'Solid' as const,
  items: [
    { id: '1', title: 'Notebook Basic 15', description: 'Computer system' },
    { id: '2', title: 'Comfort Easy', description: 'Recreation' },
    { id: '3', title: 'Ergo Screen', description: 'Flat screen monitor' },
  ],
}

const meta = {
  title: 'sap.m/List',
  component: Ui5List,
  render: args => ({
    components: { Ui5List },
    setup() {
      return { args: { ...defaultListArgs, ...args } }
    },
    template: '<ui5-list v-bind="args" />',
  }),
  args: defaultListArgs,
} satisfies Meta<typeof Ui5List>
export default meta
type Story = StoryObj<typeof meta>
export const Basic: Story = {}
export const NoData: Story = { args: { items: [], noDataText: 'No products' } }
export const ContextMenu: Story = {
  render: () => ({
    components: { Ui5List },
    setup() {
      const openedItemId = ref('')
      const contextMenu: Ui5ListContextMenu = {
        openAsContextMenu: (_event, item) => {
          openedItemId.value = (item as Ui5ListItem).id ?? ''
        },
      }
      return { listArgs: { ...defaultListArgs, contextMenu }, openedItemId }
    },
    template: '<div><ui5-list v-bind="listArgs" /><output data-testid="context-menu-item">{{ openedItemId }}</output></div>',
  }),
}
export const SlottedContextMenu: Story = {
  render: () => ({
    components: { Ui5List, Ui5StandardListItem },
    setup() {
      const openedItemId = ref('')
      const contextMenu: Ui5ListContextMenu = {
        openAsContextMenu: (_event, item) => {
          openedItemId.value = 'getId' in item ? (item as { getId: () => string }).getId() : (item as Ui5ListItem).id ?? ''
        },
      }
      return { contextMenu, openedItemId }
    },
    template: `<div><ui5-list id="slotted-context-list" :context-menu="contextMenu"><template #itemControls><ui5-standard-list-item id="slotted-context-item" title="Slotted row" description="Context menu target" /></template></ui5-list><output data-testid="context-menu-item">{{ openedItemId }}</output></div>`,
  }),
}
export const MultiSelect: Story = { args: { mode: 'MultiSelect' } }
export const MultiSelectSelectAll: Story = { args: { mode: 'MultiSelect', multiSelectMode: 'SelectAll' } }
export const SingleSelect: Story = { args: { mode: 'SingleSelect' } }
export const SingleSelectSelected: Story = { args: { mode: 'SingleSelect', selectedKeys: ['1'] } }
export const SingleSelectLeft: Story = { args: { mode: 'SingleSelectLeft' } }
export const SingleSelectMaster: Story = { args: { mode: 'SingleSelectMaster' } }
export const Delete: Story = { args: { mode: 'Delete' } }
export const Transparent: Story = { args: { backgroundDesign: 'Transparent', inset: true } }
export const DisabledRows: Story = {
  args: {
    items: [
      { id: '1', title: 'Notebook Basic 15', description: 'Computer system', enabled: false },
      { id: '2', title: 'Comfort Easy', description: 'Recreation' },
      { id: '3', title: 'Ergo Screen', description: 'Flat screen monitor' },
    ],
  },
}
export const MultiSelectSelected: Story = { args: { mode: 'MultiSelect', selectedKeys: ['1'] } }
export const ActiveRows: Story = {
  args: {
    items: [
      { id: '1', title: 'Notebook Basic 15', description: 'Computer system', type: 'Active' },
      { id: '2', title: 'Comfort Easy', description: 'Recreation' },
      { id: '3', title: 'Ergo Screen', description: 'Flat screen monitor' },
    ],
  },
}
export const ActiveRowsPressed: Story = { args: ActiveRows.args }
export const Responsive: Story = {}
export const Footer: Story = { args: { footerText: '3 products' } }
export const DisplayListItems: Story = {
  render: () => ({
    components: { Ui5DisplayListItem, Ui5List },
    template: `<ui5-list id="display-list-composition" width="24rem" show-no-data>
      <template #itemControls>
        <ui5-display-list-item id="display-list-customer" label="Customer" value="Northwind Traders" />
        <ui5-display-list-item id="display-list-supplier" label="Supplier" value="Cedar" />
      </template>
    </ui5-list>`,
  }),
}

export const ActionListItems: Story = {
  render: () => ({
    components: { Ui5ActionListItem, Ui5List },
    setup() {
      const presses = ref(0)
      return { presses }
    },
    template: `<div><ui5-list id="action-list-composition" mode="MultiSelect" width="24rem" show-no-data><template #itemControls><ui5-action-list-item id="action-list-first" text="First action" @press="presses++" /><ui5-action-list-item id="action-list-second" text="Second action" @press="presses++" /></template></ui5-list><output id="action-list-press-count">{{ presses }}</output></div>`,
  }),
}
