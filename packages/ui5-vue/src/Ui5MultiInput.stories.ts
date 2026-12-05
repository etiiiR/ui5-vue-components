import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import Ui5MultiInput from './Ui5MultiInput.vue'

const meta = {
  title: 'sap.m/MultiInput',
  component: Ui5MultiInput,
  args: {
    id: 'multi-input-categories',
    ariaLabel: 'Additional Categories',
    suggestionItems: [
      { key: 'AC', text: 'Accessories' },
      { key: 'FO', text: 'Food' },
      { key: 'SO', text: 'Software' },
    ],
  },
} satisfies Meta<typeof Ui5MultiInput>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  render: args => ({
    components: { Ui5MultiInput },
    setup() {
      const tokens = ref([{ key: 'AC', text: 'Accessories' }])
      return { args, tokens }
    },
    template: '<Ui5MultiInput v-bind="args" v-model:tokens="tokens" style="width: 20rem" />',
  }),
}

export const Overflow: Story = {
  render: args => ({
    components: { Ui5MultiInput },
    setup() {
      const tokens = ref([{ key: 'AC', text: 'Accessories' }, { key: 'FO', text: 'Food' }, { key: 'SO', text: 'Software' }, { key: 'HW', text: 'Hardware' }])
      return { args, tokens }
    },
    template: '<Ui5MultiInput v-bind="args" v-model:tokens="tokens" style="width: 20rem" />',
  }),
}

export const Empty: Story = {
  render: args => ({
    components: { Ui5MultiInput },
    setup: () => ({ args }),
    template: '<Ui5MultiInput v-bind="args" placeholder="Enter categories" style="width: 20rem" />',
  }),
}

export const ReadOnly: Story = {
  render: args => ({
    components: { Ui5MultiInput },
    setup() {
      const tokens = ref([{ key: 'AC', text: 'Accessories' }, { key: 'FO', text: 'Food' }, { key: 'SO', text: 'Software' }, { key: 'HW', text: 'Hardware' }])
      return { args, tokens }
    },
    template: '<Ui5MultiInput v-bind="args" v-model:tokens="tokens" :editable="false" style="width: 20rem" />',
  }),
}

export const Disabled: Story = {
  render: args => ({
    components: { Ui5MultiInput },
    setup() {
      const tokens = ref([{ key: 'AC', text: 'Accessories' }])
      return { args, tokens }
    },
    template: '<Ui5MultiInput v-bind="args" v-model:tokens="tokens" :enabled="false" style="width: 20rem" />',
  }),
}

// Scenarios of the OpenUI5 MultiInput sample gallery, with this library's own sample data.
const regions = [
  { key: 'NE', text: 'North East' },
  { key: 'NW', text: 'North West' },
  { key: 'SE', text: 'South East' },
  { key: 'SW', text: 'South West' },
  { key: 'CE', text: 'Central' },
]
export const MaxTokens: Story = {
  args: { suggestionItems: regions, maxTokens: 2, ariaLabel: 'Regions (at most two)' },
  render: args => ({
    components: { Ui5MultiInput },
    setup: () => ({ args, tokens: ref([{ key: 'NE', text: 'North East' }]) }),
    template: '<Ui5MultiInput v-bind="args" v-model:tokens="tokens" style="width: 20rem" />',
  }),
}
export const ValueHelp: Story = {
  args: { suggestionItems: regions, showValueHelp: true, ariaLabel: 'Regions' },
  render: args => ({
    components: { Ui5MultiInput },
    setup: () => ({ args, tokens: ref([{ key: 'CE', text: 'Central' }]) }),
    template: '<Ui5MultiInput v-bind="args" v-model:tokens="tokens" style="width: 20rem" />',
  }),
}
export const WithoutSuggestions: Story = {
  args: { suggestionItems: [], showSuggestion: false, placeholder: 'Type a value and press Enter', ariaLabel: 'Tags' },
  render: args => ({
    components: { Ui5MultiInput },
    setup: () => ({ args, tokens: ref([]) }),
    template: '<Ui5MultiInput v-bind="args" v-model:tokens="tokens" style="width: 20rem" />',
  }),
}
export const MultiLineMode: Story = {
  args: { suggestionItems: regions, enableMultiLineMode: true, ariaLabel: 'Regions' },
  render: args => ({
    components: { Ui5MultiInput },
    setup: () => ({ args, tokens: ref(regions.slice(0, 4)) }),
    template: '<Ui5MultiInput v-bind="args" v-model:tokens="tokens" style="width: 14rem" />',
  }),
}
