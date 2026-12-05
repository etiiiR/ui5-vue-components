import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5NavigationList from './Ui5NavigationList.vue'
import Ui5NavigationListGroup from './Ui5NavigationListGroup.vue'
import Ui5NavigationListItem from './Ui5NavigationListItem.vue'
import Ui5SideNavigation from './Ui5SideNavigation.vue'

const meta = {
  title: 'sap.tnt/SideNavigation',
  component: Ui5SideNavigation,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Ui5SideNavigation>
export default meta
type Story = StoryObj<typeof meta>

function navigation(props: Record<string, unknown> = {}) {
  return () => h('div', { style: 'height: 500px' }, [h(Ui5SideNavigation, { id: 'sn', selectedKey: 'people', ...props }, {
    default: () => h(Ui5NavigationList, { id: 'nl' }, () => [
      h(Ui5NavigationListItem, { id: 'home', itemKey: 'home', text: 'Home', icon: 'sap-icon://home' }),
      h(Ui5NavigationListItem, { id: 'people', itemKey: 'people', text: 'People', icon: 'sap-icon://group' }, () => [
        h(Ui5NavigationListItem, { id: 'active', itemKey: 'active', text: 'Active' }),
        h(Ui5NavigationListItem, { id: 'archived', itemKey: 'archived', text: 'Archived' }),
      ]),
      h(Ui5NavigationListGroup, { id: 'grp', text: 'Group' }, () => [
        h(Ui5NavigationListItem, { id: 'g1', itemKey: 'g1', text: 'Reports', icon: 'sap-icon://bar-chart' }),
      ]),
    ]),
    fixedItem: () => h(Ui5NavigationList, { id: 'fl' }, () => [
      h(Ui5NavigationListItem, { id: 'settings', itemKey: 'settings', text: 'Settings', icon: 'sap-icon://action-settings' }),
    ]),
  })])
}

/** Like the SAPUI5 1.153 reference: flexible list with sub items and a group, fixed list, selection on a parent. */
export const Default: Story = { render: () => navigation() }
/** Collapsed side navigation (icons only, vertical menubar). */
export const Collapsed: Story = { render: () => navigation({ expanded: false }) }
/** Collapsed in 200px height: the items that do not fit move into the overflow ("More") menu. */
export const CollapsedOverflow: Story = {
  render: () => () => h('div', { style: 'height: 200px' }, [h(Ui5SideNavigation, { id: 'sn', expanded: false, selectedKey: 'i5' }, {
    default: () => h(Ui5NavigationList, { id: 'nl' }, () => Array.from({ length: 8 }, (_, index) => h(Ui5NavigationListItem, { id: `i${index}`, itemKey: `i${index}`, text: `Item ${index}`, icon: 'sap-icon://home' }))),
  })]),
}
