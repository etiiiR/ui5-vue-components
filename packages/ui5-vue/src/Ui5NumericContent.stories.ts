// @unocss-include
import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { Ui5NumericContentPublicApi } from './ui5NumericContent'
import { defineComponent, h, onBeforeUnmount, onMounted, shallowRef } from 'vue'
import Ui5NumericContent from './Ui5NumericContent.vue'

const meta = {
  title: 'sap.m/NumericContent',
  component: Ui5NumericContent,
  args: { value: '1,234', scale: 'K', animateTextChange: false },
} satisfies Meta<typeof Ui5NumericContent>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Good: Story = { args: { value: '82.4', scale: '%', valueColor: 'Good' } }
export const CriticalWithTrend: Story = { args: { value: '12', scale: 'M', valueColor: 'Critical', indicator: 'Up' } }
export const Error: Story = { args: { value: '3', scale: 'items', valueColor: 'Error', indicator: 'Down' } }
export const WithIcon: Story = { args: { value: '42', scale: null, icon: 'sap-icon://world', iconDescription: 'World' } }
export const NarrowWithIcon: Story = { args: { value: '42', scale: 'M', icon: 'sap-icon://world', iconDescription: 'World', width: '4rem' } }
export const Loading: Story = { args: { state: 'Loading', value: '42' } }
export const Disabled: Story = { args: { state: 'Disabled', value: '42', scale: null } }
export const Failed: Story = { args: { state: 'Failed', value: '42', scale: null, valueColor: 'Error' } }
export const Busy: Story = { args: { busy: true, busyIndicatorDelay: 0, value: '42' } }
export const Blocked: Story = { args: { blocked: true, value: '42' } }
export const WithoutMargin: Story = { args: { withMargin: false, width: '12rem' } }
export const FormatterValue: Story = { args: { formatterValue: true, value: '1.2K' } }
export const FormatterValueWithScaleProperty: Story = { args: { formatterValue: true, value: '1.2', scale: 'K' } }
export const TruncatedFraction: Story = { args: { value: '12,345', scale: null, truncateValueTo: 4 } }
export const FocusedClickable: Story = { args: { value: '42', scale: null, icon: 'sap-icon://world', onPress: () => undefined } }
export const TailwindOverrides: Story = {
  args: { value: '42', scale: 'K', class: 'm-0 border-0 rounded-none p-0 opacity-50', style: { margin: '0', padding: '0', border: '0', borderRadius: '0' } },
  render: args => defineComponent({
    setup() {
      const api = shallowRef<Ui5NumericContentPublicApi>()
      const storyWindow = window as Window & { __ui5NumericContentApi?: Ui5NumericContentPublicApi }
      onMounted(() => {
        storyWindow.__ui5NumericContentApi = api.value
      })
      onBeforeUnmount(() => {
        delete storyWindow.__ui5NumericContentApi
      })
      return () => h(Ui5NumericContent, { ...args, ref: api })
    },
  }),
}
