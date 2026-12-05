import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { Ui5InputBasePublicApi } from './ui5InputBase'
import { h, onMounted, ref } from 'vue'
import Ui5InputBase from './Ui5InputBase.vue'

const meta = {
  title: 'sap.m/InputBase',
  component: Ui5InputBase,
  args: {
    id: 'quantity-input-base',
    modelValue: '12',
    ariaLabel: 'Quantity',
  },
} satisfies Meta<typeof Ui5InputBase>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Focused: Story = {
  play: ({ canvasElement }) => {
    canvasElement.querySelector<HTMLInputElement>('input')?.focus()
  },
}
export const Disabled: Story = { args: { enabled: false } }
export const ReadOnly: Story = { args: { editable: false } }
export const Error: Story = { args: { valueState: 'Error', valueStateText: 'Enter a valid quantity.' } }
export const Warning: Story = { args: { valueState: 'Warning', valueStateText: 'This quantity is unusually high.' } }
export const Success: Story = { args: { valueState: 'Success', valueStateText: 'Quantity is valid.' } }
export const Information: Story = { args: { valueState: 'Information', valueStateText: 'Quantity in stock.' } }
export const Busy: Story = { args: { busy: true, busyIndicatorDelay: 0 } }
export const Blocked: Story = { args: { blocked: true } }
export const Invisible: Story = { args: { visible: false } }
export const FieldGroup: Story = { args: { fieldGroupIds: ['product-details', 'inventory'] } }
export const Icons: Story = {
  render: args => ({
    components: { Ui5InputBase },
    setup() {
      const input = ref<Ui5InputBasePublicApi>()
      onMounted(() => {
        input.value?.addBeginIcon({
          src: 'sap-icon://less',
          alt: 'Decrease quantity',
          decorative: false,
          noTabStop: true,
          press: () => {},
        })
        input.value?.addEndIcon({
          src: 'sap-icon://value-help',
          alt: 'Open value help',
          decorative: false,
          noTabStop: true,
          press: () => {},
        })
      })
      return { args, input }
    },
    template: '<Ui5InputBase ref="input" v-bind="args" />',
  }),
}

export const Compact: Story = {
  decorators: [story => ({
    components: { story },
    template: '<div class="sapUiSizeCompact"><story /></div>',
  })],
}

const parityStates = [
  { name: 'Default', props: { modelValue: 'Quantity' } },
  { name: 'Disabled', props: { modelValue: 'Quantity', enabled: false } },
  { name: 'Read only', props: { modelValue: 'Quantity', editable: false } },
  { name: 'Error', props: { modelValue: '12', valueState: 'Error', valueStateText: 'Enter a valid quantity.' } },
  { name: 'Warning', props: { modelValue: '12', valueState: 'Warning', valueStateText: 'This quantity is unusually high.' } },
  { name: 'Success', props: { modelValue: '12', valueState: 'Success', valueStateText: 'Quantity is valid.' } },
  { name: 'Information', props: { modelValue: '12', valueState: 'Information', valueStateText: 'Quantity in stock.' } },
] as const

export const VisualParityMatrix: Story = {
  name: 'Visual parity — Cozy and Compact',
  parameters: { layout: 'fullscreen' },
  render: () => h('main', {
    style: {
      boxSizing: 'border-box',
      minHeight: '100vh',
      padding: '24px',
      background: '#f5f6f7',
      fontFamily: 'var(--sapFontFamily)',
      fontSize: 'var(--sapFontSize)',
    },
  }, ['Cozy', 'Compact'].map(density => h('section', {
    key: density,
    class: density === 'Compact' ? 'sapUiSizeCompact' : undefined,
    style: { marginBottom: '28px', padding: '20px', background: '#fff' },
  }, [
    h('h2', { style: { margin: '0.83em 0', fontSize: '1.5em', fontWeight: 'bold' } }, `${density} — SAPUI5 1.153.0`),
    ...parityStates.map(({ name, props }) => h('div', {
      key: `${density}-${name}`,
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: '20px',
        minHeight: '56px',
        borderBottom: '1px solid #ddd',
      },
    }, [
      h('span', { style: { flex: '0 0 110px' } }, name),
      h(Ui5InputBase, {
        id: `parity-${density.toLowerCase()}-${name.toLowerCase().replaceAll(' ', '-')}`,
        width: '12rem',
        ...props,
      }),
    ])),
  ]))),
}
