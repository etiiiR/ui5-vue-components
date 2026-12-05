import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5CheckBox from './Ui5CheckBox.vue'
import './checkbox-parity.css'

const meta = {
  title: 'sap.m/CheckBox',
  component: Ui5CheckBox,
  args: {
    modelValue: true,
    text: 'Heavy Weight',
  },
} satisfies Meta<typeof Ui5CheckBox>

export default meta
type Story = StoryObj<typeof meta>

export const Selected: Story = {}

export const Unselected: Story = {
  args: { modelValue: false },
}

export const Disabled: Story = {
  args: { enabled: false },
}

export const VisualParityMatrix: Story = {
  render: () => ({
    components: { Ui5CheckBox },
    template: `
        <main class="ui5-checkbox-parity-page parity-page">
        <section class="ui5-checkbox-parity-density">
          <h2>Cozy</h2>
          <div v-for="state in states" :key="'cozy-' + state.id" class="ui5-checkbox-parity-row parity-row">
            <span class="ui5-checkbox-parity-caption parity-caption">{{ state.label }}</span>
            <Ui5CheckBox :id="'parity-cozy-' + state.id" v-bind="state.props" />
          </div>
        </section>
        <section class="sapUiSizeCompact ui5-checkbox-parity-density">
          <h2>Compact</h2>
          <div v-for="state in states" :key="'compact-' + state.id" class="ui5-checkbox-parity-row parity-row">
            <span class="ui5-checkbox-parity-caption parity-caption">{{ state.label }}</span>
            <Ui5CheckBox :id="'parity-compact-' + state.id" v-bind="state.props" />
          </div>
        </section>
      </main>
    `,
    setup() {
      return {
        states: [
          { id: 'unchecked', label: 'Unchecked', props: { text: 'Heavy Weight' } },
          { id: 'selected', label: 'Selected', props: { text: 'Heavy Weight', selected: true } },
          { id: 'partial', label: 'Partially selected', props: { text: 'Heavy Weight', selected: true, partiallySelected: true } },
          { id: 'required', label: 'Required', props: { text: 'Heavy Weight', required: true } },
          { id: 'disabled', label: 'Disabled', props: { text: 'Heavy Weight', enabled: false } },
          { id: 'read-only', label: 'Read only', props: { text: 'Heavy Weight', editable: false } },
          { id: 'display-only', label: 'Display only', props: { text: 'Heavy Weight', displayOnly: true } },
          { id: 'error', label: 'Error', props: { text: 'Heavy Weight', valueState: 'Error' } },
          { id: 'warning', label: 'Warning', props: { text: 'Heavy Weight', valueState: 'Warning' } },
          { id: 'success', label: 'Success', props: { text: 'Heavy Weight', valueState: 'Success' } },
          { id: 'information', label: 'Information', props: { text: 'Heavy Weight', valueState: 'Information' } },
          { id: 'error-custom-tooltip', label: 'Custom value-state tooltip', props: { text: 'Heavy Weight', valueState: 'Error', tooltip: 'Weight', valueStateText: 'Required field' } },
          { id: 'readonly-error', label: 'Read only error', props: { text: 'Heavy Weight', valueState: 'Error', editable: false } },
          { id: 'disabled-error', label: 'Disabled error', props: { text: 'Heavy Weight', valueState: 'Error', enabled: false } },
          { id: 'display-only-error', label: 'Display only error', props: { text: 'Heavy Weight', valueState: 'Error', displayOnly: true } },
        ],
      }
    },
  }),
}
