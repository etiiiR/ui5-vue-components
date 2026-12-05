import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5TableTitle from './Ui5TableTitle.vue'

const meta = { title: 'sap.m.table/Title', component: Ui5TableTitle, args: { title: 'Products', totalCount: 1234 } } satisfies Meta<typeof Ui5TableTitle>

export default meta
type Story = StoryObj<typeof meta>

export const TotalCount: Story = {}
export const SelectedOfTotal: Story = { args: { selectedCount: 5 } }
export const ExtendedView: Story = { args: { selectedCount: 5, showExtendedView: true } }
export const SelectedOnly: Story = { args: { totalCount: 0, selectedCount: 3 } }
