import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5GridContainer from './Ui5GridContainer.vue'

const meta = { title: 'sap.f/GridContainer', component: Ui5GridContainer } satisfies Meta<typeof Ui5GridContainer>

export default meta
type Story = StoryObj<typeof meta>
const tile = (text: string, layoutData?: object) => h('div', { style: 'background:#e5f0fa;height:100%;display:flex;align-items:center;justify-content:center;border-radius:.5rem', layoutData }, text)
const render = (args: object) => ({ components: { Ui5GridContainer }, setup: () => ({ args, tile }), template: '<Ui5GridContainer v-bind="args"><component :is="tile(\'1x1\')" /><component :is="tile(\'2x2\', { columns: 2, rows: 2 })" /><component :is="tile(\'1x1\')" /><component :is="tile(\'3 columns\', { columns: 3 })" /><component :is="tile(\'1x1\')" /></Ui5GridContainer>' })

export const Default: Story = { args: { layout: { columnSize: '5rem', rowSize: '5rem', gap: '0.5rem' } }, render }
export const FixedColumns: Story = { args: { layout: { columns: 4, columnSize: '6rem', rowSize: '4rem', gap: '1rem' } }, render }
export const ContainerQuery: Story = { args: { containerQuery: true, layout: { columnSize: '5rem', rowSize: '5rem' }, layoutS: { columns: 2, columnSize: '1fr', rowSize: '4rem' } }, render }
