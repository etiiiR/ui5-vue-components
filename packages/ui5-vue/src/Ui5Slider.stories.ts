import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5Slider from './Ui5Slider.vue'
import Ui5SliderTooltipBase from './Ui5SliderTooltipBase.vue'

const meta = {
  title: 'sap.m/Slider',
  component: Ui5Slider,
  render: args => ({
    components: { Ui5Slider },
    setup: () => ({ args }),
    template: '<div style="width:20rem;padding:3rem 1rem 1rem"><Ui5Slider v-bind="args" /></div>',
  }),
} satisfies Meta<typeof Ui5Slider>

export default meta
type Story = StoryObj<typeof meta>

export const Basic: Story = { args: { value: 35 } }
export const Disabled: Story = { args: { value: 65, enabled: false } }
export const Minimum: Story = { args: { value: 0 } }
export const Maximum: Story = { args: { value: 100 } }
export const NoProgress: Story = { args: { value: 35, progress: false } }
export const Decimal: Story = { args: { value: 2.5, min: 0, max: 5, step: 0.5 } }
export const Pressed: Story = { args: { value: 60, handlePressed: true } }
export const Tooltip: Story = { args: { value: 40, tooltip: 'Volume' } }
export const Name: Story = { args: { value: 20, name: 'volume' } }
export const Tickmarks: Story = { args: { value: 50, min: 0, max: 10, step: 1, enableTickmarks: true } }
export const TickmarksDisabled: Story = { args: { value: 3, max: 10, enableTickmarks: true, enabled: false } }
export const TickmarksWithLabels: Story = { args: { value: 3, min: 0, max: 10, step: 1, enableTickmarks: true, scale: { tickmarksBetweenLabels: 2 } } }
export const TickmarksDense: Story = { args: { value: 300, min: 0, max: 1000, step: 1, enableTickmarks: true, scale: { tickmarksBetweenLabels: 10 } } }
export const TickmarksAtMax: Story = { args: { value: 10, min: 0, max: 10, step: 1, enableTickmarks: true } }
export const TickmarksCustomLabels: Story = { args: { value: 2, min: 0, max: 4, step: 1, enableTickmarks: true, scale: { tickmarksBetweenLabels: 1, getLabel: (value: number | string) => ['XS', 'S', 'M', 'L', 'XL'][Number(value)] ?? String(value) } } }
export const AdvancedTooltip: Story = { args: { value: 35, showAdvancedTooltip: true } }
export const InputsAsTooltips: Story = { args: { value: 35, showAdvancedTooltip: true, inputsAsTooltips: true } }
const tooltipStyle = 'box-sizing:border-box;width:4rem;height:1.625rem;line-height:1.625rem;text-align:center;font-size:.875rem;font-family:var(--sapFontFamily);color:var(--sapTextColor);background:var(--sapField_Background);border:1px solid var(--sapField_BorderColor);border-radius:.25rem'
export const CustomTooltip: Story = {
  args: { value: 35, showAdvancedTooltip: true },
  render: args => ({
    components: { Ui5Slider, Ui5SliderTooltipBase },
    setup: () => ({ args, tooltipStyle, getLabel: (value: number | string) => `${value} %` }),
    template: `<div style="width:20rem;padding:3rem 1rem 1rem"><Ui5Slider v-bind="args"><template #customTooltips><Ui5SliderTooltipBase :get-label="getLabel" v-slot="{ value }"><div :style="tooltipStyle">{{ value }} %</div></Ui5SliderTooltipBase></template></Ui5Slider></div>`,
  }),
}
