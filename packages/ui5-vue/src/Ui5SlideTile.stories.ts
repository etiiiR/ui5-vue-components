import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5SlideTile from './Ui5SlideTile.vue'

const meta = {
  title: 'sap.m/SlideTile',
  component: Ui5SlideTile,
  args: { displayTime: 3000, width: '20rem', height: '18rem', tiles: [{ id: 'sales', header: 'Sales Overview', subheader: 'Quarterly performance' }, { id: 'orders', header: 'Open Orders', subheader: '42 orders require attention' }] },
} satisfies Meta<typeof Ui5SlideTile>
export default meta
type Story = StoryObj<typeof meta>
export const Basic: Story = {}
export const Actions: Story = { args: { scope: 'Actions' } }
