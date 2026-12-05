import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { computed, h, shallowRef, useId } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5NavigationList from './Ui5NavigationList.vue'
import Ui5NavigationListItem from './Ui5NavigationListItem.vue'
import Ui5SideNavigation from './Ui5SideNavigation.vue'
import Ui5SideNavigationSearchField from './Ui5SideNavigationSearchField.vue'
import { getUi5TntMessage } from './ui5TntMessages'

const meta = {
  title: 'sap.tnt/SideNavigationSearchField',
  component: Ui5SideNavigationSearchField,
} satisfies Meta<typeof Ui5SideNavigationSearchField>
export default meta
type Story = StoryObj<typeof meta>

export const FilterNavigation: Story = {
  render: () => ({
    setup() {
      const items = [
        { itemKey: 'home', text: 'Home', icon: 'sap-icon://home' },
        { itemKey: 'orders', text: 'Orders', icon: 'sap-icon://sales-order' },
        { itemKey: 'shipments', text: 'Shipments', icon: 'sap-icon://shipping-status' },
        { itemKey: 'reports', text: 'Order reports', icon: 'sap-icon://bar-chart' },
      ]
      const listId = `navigation-list-${useId()}`
      const query = shallowRef('')
      const expanded = shallowRef(true)
      const status = shallowRef('')
      const matches = computed(() => items.filter(item => item.text.toLowerCase().includes(query.value.trim().toLowerCase())))
      function reportMatches() {
        status.value = matches.value.length === 1
          ? getUi5TntMessage('SIDE_NAVIGATION_SEARCH_MATCH_FOUND')
          : getUi5TntMessage('SIDE_NAVIGATION_SEARCH_MATCHES_FOUND', matches.value.length)
      }
      return () => [
        h(Ui5Button, { 'text': expanded.value ? 'Collapse navigation' : 'Expand navigation', 'aria-expanded': expanded.value, 'onPress': () => expanded.value = !expanded.value }),
        h(Ui5SideNavigation, { expanded: expanded.value, width: '16rem', style: 'height: 24rem' }, {
          filterSection: () => [
            h(Ui5SideNavigationSearchField, {
              'value': query.value,
              'ariaControls': listId,
              'onUpdate:value': (value) => {
                query.value = value
                status.value = ''
              },
              'onSearch': reportMatches,
            }),
            h('span', { class: 'sapUiInvisibleText', role: 'status' }, status.value),
          ],
          default: () => h(Ui5NavigationList, { id: listId, highlightedText: expanded.value ? query.value.trim() : '' }, () =>
            (expanded.value ? matches.value : items).map(item => h(Ui5NavigationListItem, { key: item.itemKey, ...item }))),
        }),
      ]
    },
  }),
}
