import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5GenericTag from './Ui5GenericTag.vue'

// Args are typed from props only: the `value` prop shares its name with a slot.
type GenericTagStoryArgs = InstanceType<typeof Ui5GenericTag>['$props']

const meta = {
  title: 'sap.m/GenericTag',
  component: Ui5GenericTag,
  decorators: [() => ({ template: '<div style="padding:1rem"><story /></div>' })],
  args: { text: 'Quarterly revenue', status: 'Success' },
  argTypes: {
    status: { control: 'select', options: ['None', 'Error', 'Warning', 'Success', 'Information'] },
    design: { control: 'select', options: ['Full', 'StatusIconHidden'] },
    valueState: { control: 'select', options: ['None', 'Error'] },
  },
} satisfies Meta<GenericTagStoryArgs>

export default meta
type Story = StoryObj<GenericTagStoryArgs>

export const Basic: Story = {}
export const Statuses: Story = { render: () => ({ components: { Ui5GenericTag }, template: '<div style="display:flex;gap:1rem"><Ui5GenericTag text="Error" status="Error"/><Ui5GenericTag text="Warning" status="Warning"/><Ui5GenericTag text="Success" status="Success"/><Ui5GenericTag text="Information" status="Information"/><Ui5GenericTag text="Neutral"/></div>' }) }
export const StatusIconHidden: Story = { args: { design: 'StatusIconHidden' } }
export const ErrorValue: Story = { args: { valueState: 'Error' } }
export const WithValue: Story = { args: { text: 'Project cost', status: 'Error', value: { id: 'cost', number: '315', unit: 'K', state: 'Error', emphasized: true } } }
export const NeutralValue: Story = { args: { text: 'Budget', status: 'None', value: { id: 'budget', number: '1200', unit: 'EUR', emphasized: false } } }
