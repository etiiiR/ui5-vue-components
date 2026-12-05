import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5SliderTooltipBase from './Ui5SliderTooltipBase.vue'

const meta = {
  title: 'sap.m/SliderTooltipBase',
  component: Ui5SliderTooltipBase,
  args: { modelValue: 42 },
  render: args => ({
    components: { Ui5SliderTooltipBase },
    setup: () => ({ args }),
    template: '<Ui5SliderTooltipBase v-bind="args" v-slot="{ value }"><span style="display:inline-block;padding:.25rem .5rem;border:1px solid var(--sapField_BorderColor);border-radius:.25rem;background:var(--sapField_Background);color:var(--sapTextColor);font-family:var(--sapFontFamily)">{{ value }}</span></Ui5SliderTooltipBase>',
  }),
} satisfies Meta<typeof Ui5SliderTooltipBase>
export default meta
type Story = StoryObj<typeof meta>
export const Basic: Story = {}
