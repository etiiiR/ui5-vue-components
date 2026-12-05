import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5RangeSlider from './Ui5RangeSlider.vue'
import Ui5SliderTooltipBase from './Ui5SliderTooltipBase.vue'

const meta = {
  title: 'sap.m/RangeSlider',
  component: Ui5RangeSlider,
  render: args => ({ components: { Ui5RangeSlider }, setup: () => ({ args }), template: '<div style="width:20rem;padding:3rem 1rem 1rem"><Ui5RangeSlider v-bind="args" /></div>' }),
  args: { range: [25, 75] },
} satisfies Meta<typeof Ui5RangeSlider>
export default meta
type Story = StoryObj<typeof meta>
export const Basic: Story = {}
export const Default: Story = { args: { range: null } }
export const Disabled: Story = { args: { enabled: false } }
export const NarrowRange: Story = { args: { range: [48, 53] } }
export const Overlap: Story = { args: { range: [40, 40] } }
export const Crossed: Story = { args: { range: [70, 20] } }
export const Decimal: Story = { args: { step: 0.5, range: [1.5, 3.5], min: 0, max: 5 } }
export const NoProgress: Story = { args: { progress: false } }
export const Name: Story = { args: { name: 'price' } }
export const Tooltip: Story = { args: { tooltip: 'Price range' } }
export const Tickmarks: Story = { args: { min: 0, max: 10, range: [3, 7], enableTickmarks: true } }
export const TickmarksDisabledOverlap: Story = { args: { max: 10, range: [3, 3], enableTickmarks: true, enabled: false } }
export const TickmarksWithLabels: Story = { args: { min: 0, max: 10, range: [2, 8], enableTickmarks: true, scale: { tickmarksBetweenLabels: 2 } } }
export const TickmarksFull: Story = { args: { min: 0, max: 10, range: [0, 10], enableTickmarks: true } }
export const AdvancedTooltip: Story = { args: { showAdvancedTooltip: true } }
export const AdvancedTooltipClose: Story = { args: { showAdvancedTooltip: true, range: [45, 50] } }
export const AdvancedTooltipEdges: Story = { args: { showAdvancedTooltip: true, range: [0, 100] } }
export const InputsAsTooltips: Story = { args: { showAdvancedTooltip: true, inputsAsTooltips: true } }
const tooltipStyle = 'box-sizing:border-box;width:4rem;height:1.625rem;line-height:1.625rem;text-align:center;font-size:.875rem;font-family:var(--sapFontFamily);color:var(--sapTextColor);background:var(--sapField_Background);border:1px solid var(--sapField_BorderColor);border-radius:.25rem'
export const CustomTooltips: Story = {
  args: { showAdvancedTooltip: true },
  render: args => ({
    components: { Ui5RangeSlider, Ui5SliderTooltipBase },
    setup: () => ({ args, tooltipStyle }),
    template: `<div style="width:20rem;padding:3rem 1rem 1rem"><Ui5RangeSlider v-bind="args"><template #customTooltips><Ui5SliderTooltipBase v-slot="{ value }"><div :style="tooltipStyle">{{ value }} €</div></Ui5SliderTooltipBase><Ui5SliderTooltipBase v-slot="{ value }"><div :style="tooltipStyle">{{ value }} €</div></Ui5SliderTooltipBase></template></Ui5RangeSlider></div>`,
  }),
}
