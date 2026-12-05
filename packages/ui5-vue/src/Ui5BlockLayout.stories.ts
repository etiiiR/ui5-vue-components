import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { Ui5BlockLayoutCellProps, Ui5BlockLayoutRowProps } from './ui5BlockLayout'
import { h } from 'vue'
import Ui5BlockLayout from './Ui5BlockLayout.vue'
import Ui5BlockLayoutCell from './Ui5BlockLayoutCell.vue'
import Ui5BlockLayoutRow from './Ui5BlockLayoutRow.vue'
import Ui5Text from './Ui5Text.vue'

type RowSpec = Ui5BlockLayoutRowProps & { cells: Ui5BlockLayoutCellProps[] }
const text = 'Lorem ipsum dolor sit amet, consetetur sadipscing elitr, sed diam nonumy eirmod tempor invidunt ut labore.'

const meta = {
  title: 'sap.ui.layout/BlockLayout',
  component: Ui5BlockLayout,
  args: { id: 'bl' },
  render: storyArgs => ({
    setup: () => {
      const args = storyArgs as Record<string, unknown>
      return () => h('div', { style: `width: ${String(args.containerWidth ?? '100%')}` }, [h(Ui5BlockLayout, args, {
        default: () => (args.rows as RowSpec[]).map(({ cells, ...row }) => h(Ui5BlockLayoutRow, row, {
          default: () => cells.map(cell => h(Ui5BlockLayoutCell, cell, { default: () => h(Ui5Text, { text }) })),
        })),
      })])
    },
  }),
} satisfies Meta<typeof Ui5BlockLayout>

export default meta
type Story = StoryObj<typeof meta>

const twoRows: RowSpec[] = [
  { id: 'r0', cells: [{ id: 'c00', title: 'First' }, { id: 'c01', title: 'Second', titleAlignment: 'Center' }] },
  { id: 'r1', cells: [{ id: 'c10', title: 'Wide', width: 2 }, { id: 'c11', title: 'Narrow' }, { id: 'c12', title: 'Narrow', titleLevel: 'H4' }] },
]
export const Default: Story = { args: { rows: twoRows } as Record<string, unknown> }
export const Light: Story = { args: { background: 'Light', rows: [...twoRows, { id: 'r2', rowColorSet: 'ColorSet2', cells: [{ id: 'c20', title: 'Third row' }] }, { id: 'r3', rowColorSet: 'ColorSet2', cells: [{ id: 'c30', title: 'Inverted' }] }] } as Record<string, unknown> }
export const Accent: Story = { args: { background: 'Accent', rows: [{ id: 'r0', accentCells: ['c01', 'c03'], cells: [{ id: 'c00', title: 'One' }, { id: 'c01', title: 'Two' }, { id: 'c02', title: 'Three' }, { id: 'c03', title: 'Four' }] }] } as Record<string, unknown> }
export const MixedDesktop: Story = { args: { background: 'Mixed', containerWidth: '1100px', rows: [{ id: 'r0', accentCells: ['c01'], cells: [{ id: 'c00', title: 'One', width: 2 }, { id: 'c01', title: 'Accented', width: 1 }] }] } as Record<string, unknown> }
export const Scrollable: Story = { args: { rows: [{ id: 'r0', scrollable: true, cells: Array.from({ length: 6 }, (_, index) => ({ id: `c0${index}`, title: `Cell ${index + 1}`, width: 30 })) }] } as Record<string, unknown> }
/** Like the SAPUI5 sample BlockLayoutCustomBackgroundPerCell: colored cells on the Default background. */
export const CellColors: Story = {
  args: {
    rows: [
      { id: 'r0', cells: [{ id: 'c00', title: 'Color set 1, shade A', backgroundColorSet: 'ColorSet1', backgroundColorShade: 'ShadeA' }, { id: 'c01', title: 'Color set 5, shade C', backgroundColorSet: 'ColorSet5', backgroundColorShade: 'ShadeC' }] },
      { id: 'r1', cells: [{ id: 'c10', title: 'Color set 9, shade B', backgroundColorSet: 'ColorSet9', backgroundColorShade: 'ShadeB' }, { id: 'c11', title: 'Color set 7, shade D', backgroundColorSet: 'ColorSet7', backgroundColorShade: 'ShadeD' }, { id: 'c12', title: 'Only a color set (ignored)', backgroundColorSet: 'ColorSet2' }] },
    ],
  } as Record<string, unknown>,
}
/** Dashboard background: the cells are cards on the layout background. */
export const Dashboard: Story = { args: { background: 'Dashboard', rows: [{ id: 'r0', cells: [{ id: 'c00', title: 'Set 1 A', backgroundColorSet: 'ColorSet1', backgroundColorShade: 'ShadeA' }, { id: 'c01', title: 'Plain card' }, { id: 'c02', title: 'Plain card' }] }] } as Record<string, unknown> }
