import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { Ui5GridDataSettings } from './ui5GridData'
import { h } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5Grid from './Ui5Grid.vue'

/** Content controls with optional GridData, passed as the layoutData prop like SAPUI5's layoutData aggregation. */
const cells = (layouts: Array<Ui5GridDataSettings | undefined>) => () => layouts.map((layoutData, index) => h(Ui5Button, { id: `cell${index}`, text: `Cell ${index + 1}`, width: '100%', layoutData }))

const meta = {
  title: 'sap.ui.layout/Grid',
  component: Ui5Grid,
  args: { id: 'grid' },
  render: storyArgs => ({
    setup: () => {
      const args = storyArgs as Record<string, unknown>
      return () => h(Ui5Grid, args, { default: cells((args.layouts as Array<Ui5GridDataSettings | undefined>) ?? Array.from({ length: 6 }).fill(undefined)) })
    },
  }),
} satisfies Meta<typeof Ui5Grid>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const LayoutData: Story = {
  args: {
    layouts: [
      { span: 'XL2 L4 M6 S12' },
      { span: 'L4 M6 S12', indent: 'L2 M0' },
      { spanL: 6, spanM: 12, linebreakL: true },
      { span: 'L3 M6', moveForward: 'L1', visibleS: false },
      { linebreak: true, indentL: 3 },
      undefined,
    ],
  } as Record<string, unknown>,
}
export const PositionAndSpacing: Story = { args: { width: '80%', position: 'Center', hSpacing: 2, vSpacing: 0.5, defaultSpan: 'XL4 L4 M6 S12' } }
