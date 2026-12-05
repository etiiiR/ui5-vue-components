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

// Scenarios of the OpenUI5 Tree sample gallery, with this library's own sample data.
const folderModel = new JsonModel({ nodes: [
  { title: 'Projects', icon: 'sap-icon://folder-blank', children: [
    { title: 'Website relaunch', icon: 'sap-icon://folder-blank', children: [
      { title: 'Wireframes.pdf', icon: 'sap-icon://pdf-attachment' },
      { title: 'Budget.xlsx', icon: 'sap-icon://excel-attachment' },
    ] },
    { title: 'Warehouse move', icon: 'sap-icon://folder-blank', children: [{ title: 'Floor plan.png', icon: 'sap-icon://attachment-photo' }] },
  ] },
  { title: 'Templates', icon: 'sap-icon://folder-blank', children: [{ title: 'Offer letter.docx', icon: 'sap-icon://doc-attachment' }] },
] })
function folderStory(args: Record<string, unknown>): Story {
  return {
    args: { iconPath: 'icon', ...args },
    render: storyArgs => ({ components: { Ui5Tree }, setup: () => ({ args: storyArgs, model: folderModel }), template: '<Ui5Tree v-bind="args" :model="model" />' }),
  }
}
export const WithIcons: Story = folderStory({ numberOfExpandedLevels: 2 })
export const SingleSelection: Story = folderStory({ numberOfExpandedLevels: 2, mode: 'SingleSelectMaster', includeItemInSelection: true })
export const MultiSelection: Story = folderStory({ numberOfExpandedLevels: 2, mode: 'MultiSelect', includeItemInSelection: true })
export const ExpandedFirstLevel: Story = folderStory({ numberOfExpandedLevels: 1 })
export const Empty: Story = {
  render: storyArgs => ({ components: { Ui5Tree }, setup: () => ({ args: storyArgs, model: new JsonModel({ nodes: [] }) }), template: '<Ui5Tree v-bind="args" :model="model" no-data-text="No folders yet" />' }),
}
