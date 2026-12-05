import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5FacetFilterItem from './Ui5FacetFilterItem.vue'

const meta = {
  title: 'sap.m/FacetFilterItem',
  component: Ui5FacetFilterItem,
  args: { itemKey: 'walldorf', text: 'Walldorf', count: 18, type: 'Active' },
  render: args => ({
    components: { Ui5FacetFilterItem },
    setup: () => ({ args }),
    template: '<ul style="width:20rem;margin:0;padding:0;list-style:none"><Ui5FacetFilterItem v-bind="args" @press="() => {}" /></ul>',
  }),
} satisfies Meta<typeof Ui5FacetFilterItem>
export default meta
type Story = StoryObj<typeof meta>
export const Basic: Story = {}
export const Selected: Story = { args: { selected: true } }
