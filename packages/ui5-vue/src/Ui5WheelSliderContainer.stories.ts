import type { Meta, StoryObj } from '@storybook/vue3'
import Ui5WheelSliderContainer from './Ui5WheelSliderContainer.vue'

const meta = {
  title: 'sap.m/WheelSliderContainer',
  component: Ui5WheelSliderContainer,
  parameters: { layout: 'centered' },
  render: args => ({
    components: { Ui5WheelSliderContainer },
    setup: () => ({ args }),
    template: '<Ui5WheelSliderContainer v-bind="args"><div class="sapMWS sapMWSExpanded" tabindex="-1" style="display:inline-block;vertical-align:middle;width:6rem">Hours</div><div class="sapMWS" tabindex="-1" style="display:inline-block;vertical-align:middle;width:6rem">Minutes</div></Ui5WheelSliderContainer>',
  }),
} satisfies Meta<typeof Ui5WheelSliderContainer>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = { args: { width: '24rem', height: '12rem' } }
