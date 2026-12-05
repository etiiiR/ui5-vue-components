import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5Label from './Ui5Label.vue'

const meta = {
  title: 'sap.m/Label',
  component: Ui5Label,
  args: { text: 'Product Name' },
} satisfies Meta<typeof Ui5Label>

export default meta
type Story = StoryObj<typeof meta>

export const Basic: Story = {}
export const Invisible: Story = { args: { id: 'label-invisible', visible: false, text: 'Hidden label' } }
export const Required: Story = { args: { required: true, labelFor: 'product-name', text: 'Product Name' } }
export const Colon: Story = { args: { showColon: true, text: 'Product Name' } }
export const AccessKeyHighlight: Story = { args: { text: 'Product Name', highlightAccKeysRef: true } }
export const Bold: Story = { args: { design: 'Bold', text: 'Section title' } }
export const Wrapping: Story = { args: { wrapping: true, width: '10rem', text: 'A longer label that wraps to multiple lines' } }
export const Hyphenated: Story = { args: { wrapping: true, wrappingType: 'Hyphenated', width: '8rem', text: 'Extraordinaryinternationalizationimplementation' } }
export const WrappingLineBreaks: Story = { args: { wrapping: true, width: '10rem', text: 'First line\nSecond line' } }
export const WrappingLongWord: Story = { args: { wrapping: true, width: '10rem', text: 'SupercalifragilisticexpialidociousSupercalifragilisticexpialidocious' } }
export const Centered: Story = { args: { text: 'Product Name', width: '10rem', textAlign: 'Center' } }
export const LeftAligned: Story = { args: { text: 'Left aligned', width: '10rem', textAlign: 'Left' } }
export const RightAligned: Story = { args: { text: 'Right aligned', width: '10rem', textAlign: 'Right' } }
export const RightToLeft: Story = { args: { text: 'اسم المنتج', width: '10rem', textDirection: 'RTL', textAlign: 'Begin' } }
export const FixedWidthUnderNarrowParent: Story = { args: { text: 'Fixed width', width: '10rem' } }
export const AlignmentParity: Story = {
  render: () => ({
    components: { Ui5Label },
    template: `<main style="display:grid;grid-template-columns:repeat(5,10rem);gap:1rem;background:var(--sapBackgroundColor);padding:1rem">
      <section><Ui5Label text="Begin aligned" width="10rem" text-align="Begin" /></section>
      <section><Ui5Label text="Center aligned" width="10rem" text-align="Center" /></section>
      <section><Ui5Label text="End aligned" width="10rem" text-align="End" /></section>
      <section><Ui5Label text="Left aligned" width="10rem" text-align="Left" /></section>
      <section><Ui5Label text="Right aligned" width="10rem" text-align="Right" /></section>
    </main>`,
  }),
}
