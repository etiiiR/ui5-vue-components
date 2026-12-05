import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { ConcreteComponent } from 'vue'
import { JsonModel } from '@ui5-vue/core/models/jsonModel'
import Ui5Tree from './Ui5Tree.vue'

const model = new JsonModel({ nodes: [
  { title: 'Products', children: [
    { title: 'Hardware', children: [{ title: 'Monitor' }, { title: 'Keyboard' }] },
    { title: 'Software', children: [{ title: 'Office' }] },
  ] },
] })

const meta = {
  title: 'sap.m/Tree',
  // Ui5Tree is generic over the model data, which Storybook's component inference cannot express.
  component: Ui5Tree as unknown as ConcreteComponent,
  args: { path: '/nodes', arrayNames: ['children'], numberOfExpandedLevels: 2 },
  // Storybook clones args, which strips the JsonModel prototype; pass the live model instance directly.
  render: args => ({
    components: { Ui5Tree },
    setup: () => ({ args, model }),
    template: '<Ui5Tree v-bind="args" :model="model" />',
  }),
} satisfies Meta<Record<string, unknown>>
export default meta
type Story = StoryObj<Record<string, unknown>>
export const Basic: Story = {}
export const Collapsed: Story = { args: { numberOfExpandedLevels: 0 } }
