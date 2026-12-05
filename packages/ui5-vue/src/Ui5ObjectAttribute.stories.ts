import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { Ui5ObjectAttributePressEvent } from './ui5ObjectAttribute'
import { h } from 'vue'
import Ui5ObjectAttribute from './Ui5ObjectAttribute.vue'

const meta = {
  title: 'sap.m/ObjectAttribute',
  component: Ui5ObjectAttribute,
  args: { title: 'Customer', text: 'Northwind Traders' },
} satisfies Meta<typeof Ui5ObjectAttribute>

export default meta
type Story = StoryObj<typeof meta>

export const Basic: Story = {}
export const Active: Story = { args: { title: 'Customer', text: 'Northwind Traders', active: true, ariaHasPopup: 'Dialog' } }
export const TextOnly: Story = { args: { title: null, text: 'Northwind Traders', active: true, reactiveAreaMode: 'Overlay' } }
export const RightToLeft: Story = { args: { title: 'العميل', text: 'Northwind Traders', textDirection: 'RTL' } }
export const Interactive: Story = {
  args: { title: 'Customer', text: 'Northwind Traders', active: true, ariaHasPopup: 'Dialog' },
  render: args => ({
    setup() {
      return () => h(Ui5ObjectAttribute, {
        ...args,
        'data-press-count': '0',
        'onPress': (event: Ui5ObjectAttributePressEvent) => {
          const root = event.parameters.domRef
          const count = Number(root?.getAttribute('data-press-count') ?? 0) + 1
          root?.setAttribute('data-press-count', String(count))
        },
      })
    },
  }),
}
export const Invisible: Story = { args: { id: 'object-attribute-invisible', visible: false } }
