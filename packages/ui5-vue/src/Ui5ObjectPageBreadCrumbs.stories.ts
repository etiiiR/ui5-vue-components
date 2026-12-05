import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5HierarchicalSelect from './Ui5HierarchicalSelect.vue'
import Ui5Link from './Ui5Link.vue'
import Ui5ObjectPageBreadCrumbs from './Ui5ObjectPageBreadCrumbs.vue'
import Ui5Text from './Ui5Text.vue'

const meta = {
  title: 'sap.uxap/BreadCrumbs',
  component: Ui5ObjectPageBreadCrumbs,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Ui5ObjectPageBreadCrumbs>
export default meta
type Story = StoryObj<typeof meta>

function crumbs(count: number, width?: string) {
  return {
    render: () => () => h('div', { style: width ? { width } : undefined }, [h(Ui5ObjectPageBreadCrumbs, { id: 'bc' }, {
      default: () => Array.from({ length: count }, (_, index) => h(Ui5Link, { id: `bc-link${index}`, text: `Products level ${index + 1}`, href: '#' })),
      currentLocation: () => h(Ui5Text, { id: 'bc-current', text: 'Laptop 4711' }),
    })]),
  }
}

/** Like the SAPUI5 1.153 reference: three links and the current location. */
export const Default: Story = crumbs(3)
/** Twelve links in 400px: like SAPUI5 the first rendering keeps the trail; a resize that leaves it wrapping beyond two lines collapses it into the overflow Select. */
export const Overflow: Story = crumbs(12, '400px')
/** sap.uxap.HierarchicalSelect with first- and second-level items. */
export const HierarchicalSelect: Story = {
  render: () => () => h(Ui5HierarchicalSelect, {
    id: 'hs',
    upperCase: true,
    items: [
      { key: 'general', text: 'General' },
      { key: 'address', text: 'Address', secondLevel: true },
      { key: 'contact', text: 'Contact', secondLevel: true },
      { key: 'orders', text: 'Orders' },
    ],
  }),
}
