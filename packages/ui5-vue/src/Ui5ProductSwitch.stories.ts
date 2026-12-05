import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5ProductSwitch from './Ui5ProductSwitch.vue'

const meta = { title: 'sap.f/ProductSwitch', component: Ui5ProductSwitch } satisfies Meta<typeof Ui5ProductSwitch>

export default meta
type Story = StoryObj<typeof meta>
const items = [1, 2, 3, 4, 5].map(i => ({ title: `Product ${i}`, subTitle: i % 2 ? `Subtitle ${i}` : null, src: 'sap-icon://home', targetSrc: `#product-${i}` }))

const wrap = (args: object) => ({ components: { Ui5ProductSwitch }, setup: () => ({ args }), template: '<div style="width:600px"><Ui5ProductSwitch v-bind="args" /></div>' })
export const Default: Story = { args: { items }, render: wrap }
export const Selected: Story = { args: { items: items.map((item, i) => ({ ...item, id: `p${i}` })), selectedItem: 'p1' }, render: wrap }
export const ManyProducts: Story = { args: { items: [...items, ...items] }, render: wrap }
