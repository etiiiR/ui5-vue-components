import type { Meta, StoryObj } from '@storybook/vue3'
import Ui5WheelSlider from './Ui5WheelSlider.vue'
import Ui5WheelSliderContainer from './Ui5WheelSliderContainer.vue'

const meta = {
  title: 'sap.m/WheelSlider',
  component: Ui5WheelSlider,
  parameters: { layout: 'centered' },
  render: args => ({
    components: { Ui5WheelSlider, Ui5WheelSliderContainer },
    setup: () => ({ args }),
    template: '<Ui5WheelSliderContainer width="20rem" height="30rem"><Ui5WheelSlider v-bind="args" /></Ui5WheelSliderContainer>',
  }),
  args: {
    label: 'Hours',
    selectedKey: '03',
    items: Array.from({ length: 12 }, (_, index) => ({ key: String(index).padStart(2, '0'), text: String(index).padStart(2, '0') })),
  },
} satisfies Meta<typeof Ui5WheelSlider>

export default meta
type Story = StoryObj<typeof meta>

export const Collapsed: Story = {}
export const Expanded: Story = { args: { isExpanded: true } }
export const NonCyclic: Story = { args: { isCyclic: false, isExpanded: true } }
