import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { Ui5CSSGridItemLayoutData, Ui5ResponsiveColumnItemLayoutData } from './ui5CSSGrid'
import { h } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5CSSGrid from './Ui5CSSGrid.vue'

type ItemLayout = Ui5CSSGridItemLayoutData | Ui5ResponsiveColumnItemLayoutData | undefined

const meta = {
  title: 'sap.ui.layout/CSSGrid',
  component: Ui5CSSGrid,
  args: { id: 'cssgrid' },
  render: storyArgs => ({
    setup: () => {
      const args = storyArgs as Record<string, unknown>
      const items = (args.items as ItemLayout[] | undefined) ?? Array.from<ItemLayout>({ length: 6 })
      return () => h(Ui5CSSGrid, args, { default: () => items.map((layoutData, index) => h(Ui5Button, { id: `item${index}`, text: `Item ${index + 1}`, width: '100%', layoutData })) })
    },
  }),
} satisfies Meta<typeof Ui5CSSGrid>

export default meta
type Story = StoryObj<typeof meta>

export const Basic: Story = {
  args: { gridTemplateColumns: 'repeat(3, 1fr)', gridGap: '1rem', items: [{ gridColumn: 'span 2' }, undefined, { gridRow: 'span 2' }, undefined, { gridColumnStart: '1', gridColumnEnd: '3' }, undefined] } as Record<string, unknown>,
}
export const AutoFlowColumn: Story = { args: { gridTemplateRows: 'repeat(2, 3rem)', gridAutoColumns: '8rem', gridAutoFlow: 'Column', gridRowGap: '0.5rem', gridColumnGap: '1rem' } }
export const BoxLayout: Story = { args: { customLayout: { type: 'GridBoxLayout', boxMinWidth: '10rem' } } }
export const BoxesPerRow: Story = { args: { customLayout: { type: 'GridBoxLayout', boxesPerRowConfig: 'XL6 L4 M3 S1' } } }
export const ResponsiveLayout: Story = {
  args: { customLayout: { type: 'GridResponsiveLayout', layout: { gridTemplateColumns: 'repeat(6, 1fr)', gridGap: '1rem' }, layoutM: { gridTemplateColumns: 'repeat(3, 1fr)', gridGap: '0.5rem' } } },
}
export const ResponsiveColumnLayout: Story = {
  args: { customLayout: { type: 'ResponsiveColumnLayout' }, items: [{ type: 'ResponsiveColumnItemLayoutData', columns: 2, rows: 2 }, undefined, { type: 'ResponsiveColumnItemLayoutData', columns: 3 }, undefined, undefined, undefined] } as Record<string, unknown>,
}
