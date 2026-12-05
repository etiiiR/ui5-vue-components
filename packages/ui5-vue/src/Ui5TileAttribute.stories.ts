import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5TileAttribute from './Ui5TileAttribute.vue'

const meta = {
  title: 'sap.m/TileAttribute',
  component: Ui5TileAttribute,
  render: args => ({
    components: { Ui5TileAttribute },
    setup: () => ({ args }),
    template: '<div class="sapMATC" style="width:14rem"><div class="sapMContainer"><Ui5TileAttribute v-bind="args"/></div></div>',
  }),
  args: { label: 'Revenue', contentConfig: { type: 'Text', text: '$ 125,000' } },
} satisfies Meta<typeof Ui5TileAttribute>

export default meta
type Story = StoryObj<typeof meta>

export const TextValue: Story = {}
export const LinkValue: Story = { args: { label: 'Details', contentConfig: { type: 'Link', text: 'View details', href: '#details' } } }
export const WithoutLabel: Story = { args: { label: null, contentConfig: { type: 'Text', text: 'Available' } } }
export const SlottedValue: Story = { render: args => ({ components: { Ui5TileAttribute }, setup: () => ({ args }), template: '<div class="sapMATC" style="width:14rem"><div class="sapMContainer"><Ui5TileAttribute v-bind="args"><strong>Custom value</strong></Ui5TileAttribute></div></div>' }) }
