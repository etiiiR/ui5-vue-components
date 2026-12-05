import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5GridList from './Ui5GridList.vue'
import Ui5GridListItem from './Ui5GridListItem.vue'

const meta = {
  title: 'sap.f/GridList',
  component: Ui5GridList,
} satisfies Meta<typeof Ui5GridList>
export default meta
type Story = StoryObj<typeof meta>

function list(mode: 'None' | 'MultiSelect') {
  return () => () => h('div', { style: 'width: 900px' }, [h(Ui5GridList, { id: 'gl', mode, headerText: 'Header' }, () => [1, 2, 3, 4].map(index =>
    h(Ui5GridListItem, { id: `gl-${index}`, counter: index, highlight: index === 2 ? 'Success' : 'None', type: index === 3 ? 'Active' : 'Inactive' }, () => `Item ${index}`),
  ))])
}

/** Items in a CSS grid, with counter, highlight and an active item. */
export const Default: Story = { render: list('None') }
export const MultiSelect: Story = { render: list('MultiSelect') }

// Scenarios of the OpenUI5 GridList sample gallery, with this library's own content.
const warehouses = [
  { id: 'zurich', title: 'Zurich', text: '1,240 pallets', state: 'Success' as const },
  { id: 'basel', title: 'Basel', text: '860 pallets', state: 'Warning' as const },
  { id: 'geneva', title: 'Geneva', text: '410 pallets', state: 'None' as const },
  { id: 'lugano', title: 'Lugano', text: '95 pallets', state: 'Error' as const },
  { id: 'bern', title: 'Bern', text: '730 pallets', state: 'None' as const },
  { id: 'chur', title: 'Chur', text: '120 pallets', state: 'Information' as const },
]
function warehouseList(props: Record<string, unknown>, width = '900px') {
  return () => () => h('div', { style: `width: ${width}` }, [h(Ui5GridList, { headerText: 'Warehouses', ...props }, () => warehouses.map((warehouse, index) =>
    h(Ui5GridListItem, { id: `wh-${warehouse.id}`, highlight: warehouse.state, counter: index + 1, type: 'Active' }, () => h('div', { style: 'padding: 1rem' }, [
      h('div', { class: 'sapMTitle sapMTitleStyleH6', style: 'display:block;margin-bottom:0.25rem' }, warehouse.title),
      h('div', { class: 'sapMText' }, warehouse.text),
    ])),
  ))])
}
export const SingleSelect: Story = { render: warehouseList({ mode: 'SingleSelectMaster' }) }
export const DeleteMode: Story = { render: warehouseList({ mode: 'Delete' }) }
export const BoxLayout: Story = { render: warehouseList({ customLayout: { type: 'GridBoxLayout', boxMinWidth: '12rem' } }) }
export const BoxesPerRow: Story = { render: warehouseList({ customLayout: { type: 'GridBoxLayout', boxesPerRowConfig: 'XL3 L3 M2 S1' } }) }
export const ResponsiveColumnLayout: Story = { render: warehouseList({ customLayout: { type: 'ResponsiveColumnLayout' } }) }
export const ResponsiveLayout: Story = {
  render: warehouseList({ customLayout: { type: 'GridResponsiveLayout', layout: { gridTemplateColumns: 'repeat(auto-fill, minmax(10rem, 1fr))', gridGap: '1rem' }, layoutS: { gridTemplateColumns: '1fr', gridGap: '0.5rem' } } }),
}
export const Growing: Story = { render: warehouseList({ growing: true, growingThreshold: 3 }) }
export const NarrowContainer: Story = { render: warehouseList({ customLayout: { type: 'GridBoxLayout', boxMinWidth: '10rem' } }, '22rem') }
export const NoData: Story = {
  render: () => () => h('div', { style: 'width: 600px' }, [h(Ui5GridList, { headerText: 'Warehouses', noDataText: 'No warehouses match the filter' })]),
}
