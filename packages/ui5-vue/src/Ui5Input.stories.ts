import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { Ui5InputPublicApi } from './ui5Input'
import { defineComponent, h, onMounted, ref } from 'vue'
import Ui5Input from './Ui5Input.vue'
import Ui5SelectDialog from './Ui5SelectDialog.vue'

const meta = {
  title: 'sap.m/Input',
  component: Ui5Input,
  args: {
    modelValue: 'HT-1000',
    ariaLabel: 'Product ID',
    class: 'w-full',
  },
} satisfies Meta<typeof Ui5Input>

export default meta
type Story = StoryObj<typeof meta>

const suggestionItems = [
  { id: 'ht-1000', key: 'HT-1000', text: 'Notebook Basic 15', additionalText: 'Notebook' },
  { id: 'ht-1001', key: 'HT-1001', text: 'Notebook Basic 17', additionalText: 'Notebook' },
  { id: 'ht-1117', key: 'HT-1117', text: 'Wireless DSL Router / Repeater and Print Server', additionalText: 'Router' },
]

const suggestionColumns = [
  { label: 'Product', property: 'name' },
  { label: 'Supplier', property: 'supplier' },
]

const suggestionRows = [
  { id: 'row-ht-1000', cells: [{ text: 'Notebook Basic 15' }, { text: 'Very Best Screens' }] },
  { id: 'row-ht-1001', cells: [{ text: 'Notebook Basic 17' }, { text: 'Very Best Screens' }] },
  { id: 'row-ht-1117', cells: [{ text: 'Wireless DSL Router / Repeater and Print Server' }, { text: 'Technocom' }] },
]

const autoPopinSuggestionColumns = [
  { label: 'Product', property: 'name', importance: 'High' as const, autoPopinWidth: 8 },
  { label: 'Supplier', property: 'supplier', importance: 'Medium' as const, autoPopinWidth: 8 },
  { label: 'Category', property: 'category', importance: 'Low' as const, autoPopinWidth: 8 },
]

const autoPopinSuggestionRows = [
  { id: 'auto-row-1', name: 'Notebook Basic 15', supplier: 'Very Best Screens', category: 'Laptops' },
  { id: 'auto-row-2', name: 'Wireless Router', supplier: 'Technocom', category: 'Networking' },
]

function renderFocused(args: Record<string, unknown>) {
  return defineComponent({
    setup() {
      const input = ref<Ui5InputPublicApi>()
      onMounted(() => input.value?.focus())
      return () => h(Ui5Input, { ...args, ref: input })
    },
  })
}

function renderOpenSuggestions(args: Record<string, unknown>, tabular = false) {
  return defineComponent({
    setup() {
      const input = ref<Ui5InputPublicApi>()
      onMounted(() => input.value?.showItems())
      return () => h('div', { style: { position: 'absolute', top: tabular ? '100px' : '24px', left: 'max(8px, min(360px, calc(100vw - 396px)))', width: '389px', maxWidth: 'calc(100vw - 48px)' } }, [
        h(Ui5Input, { ...args, width: '389px', ref: input }),
      ])
    },
  })
}

export const Default: Story = {}

export const Disabled: Story = {
  args: { enabled: false },
}

export const Focused: Story = {
  render: args => renderFocused(args as Record<string, unknown>),
}

export const ReadOnly: Story = {
  args: { editable: false },
}

export const ErrorState: Story = {
  args: { valueState: 'Error', valueStateText: 'The product ID is invalid.' },
}

export const WarningState: Story = {
  args: { valueState: 'Warning', valueStateText: 'This product is almost out of stock.' },
}

export const SuccessState: Story = {
  args: { valueState: 'Success', valueStateText: 'The product ID is valid.' },
}

export const Cozy: Story = {
  render: args => h('div', { class: 'sapUiSizeCozy', style: 'padding: 1rem' }, [h(Ui5Input, args)]),
}

export const SuggestionsOpen: Story = {
  args: {
    modelValue: 'Notebook',
    showSuggestion: true,
    suggestionItems,
  },
  render: args => renderOpenSuggestions(args as Record<string, unknown>),
}

/** Type a quantity, use the arrow keys to browse suggestions, and confirm with Enter. */
export const NumericSuggestions: Story = {
  args: {
    modelValue: '',
    type: 'Number',
    ariaLabel: 'Order quantity',
    placeholder: 'Enter a quantity',
    showSuggestion: true,
    suggestionItems: [
      { key: '100', text: '100', enabled: false },
      { key: '120', text: '120' },
      { key: '150', text: '150' },
    ],
  },
}

export const TabularSuggestionsOpen: Story = {
  args: {
    modelValue: 'Notebook',
    showSuggestion: true,
    suggestionColumns,
    suggestionRows,
  },
  render: args => renderOpenSuggestions(args as Record<string, unknown>, true),
}

export const TabularSuggestionsAutoPopin: Story = {
  name: 'Tabular suggestions — automatic pop-in',
  args: {
    modelValue: 'Notebook',
    showSuggestion: true,
    enableTableAutoPopinMode: true,
    suggestionColumns: autoPopinSuggestionColumns,
    suggestionRows: autoPopinSuggestionRows,
  },
  render: args => renderOpenSuggestions(args as Record<string, unknown>),
}

const parityStates = [
  { id: 'default', label: 'Default', props: { modelValue: 'Product ID' } },
  { id: 'disabled', label: 'Disabled', props: { modelValue: 'Product ID', enabled: false } },
  { id: 'read-only', label: 'Read only', props: { modelValue: 'Product ID', editable: false } },
  { id: 'error', label: 'Error', props: { modelValue: '12', valueState: 'Error', valueStateText: 'Enter a valid product ID.' } },
  { id: 'warning', label: 'Warning', props: { modelValue: '12', valueState: 'Warning', valueStateText: 'This product is nearly out of stock.' } },
  { id: 'success', label: 'Success', props: { modelValue: '12', valueState: 'Success', valueStateText: 'The product ID is valid.' } },
  { id: 'information', label: 'Information', props: { modelValue: '12', valueState: 'Information', valueStateText: 'Product ID from the catalog.' } },
  { id: 'value-help', label: 'Value help', props: { modelValue: 'HT-1000', showValueHelp: true } },
  { id: 'description', label: 'Description', props: { modelValue: '12', description: 'USD', descriptionAlign: 'End', fieldWidth: '60%' } },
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
    ...parityStates.map(({ id, label, props }) => h('div', {
      key: `${density}-${id}`,
      style: {
        display: 'flex',
        alignItems: 'center',
        gap: '20px',
        minHeight: '56px',
        borderBottom: '1px solid #ddd',
      },
    }, [
      h('span', { style: { flex: '0 0 110px' } }, label),
      h(Ui5Input, {
        id: `parity-${density.toLowerCase()}-${id}`,
        width: '12rem',
        ...props,
      }),
    ])),
  ]))),
}

// Scenarios of the OpenUI5 Input sample gallery, with this library's own sample data.
export const Password: Story = { args: { modelValue: 'secret-value', type: 'Password', ariaLabel: 'Password', placeholder: 'Enter password' } }
export const Types: Story = {
  render: () => ({
    components: { Ui5Input },
    template: `<div style="display:grid;gap:0.75rem;max-width:24rem">
      <Ui5Input type="Text" placeholder="Text" aria-label="Text" />
      <Ui5Input type="Email" placeholder="name@example.com" aria-label="Email" />
      <Ui5Input type="Number" placeholder="Number" aria-label="Number" />
      <Ui5Input type="Tel" placeholder="+41 44 000 00 00" aria-label="Phone" />
      <Ui5Input type="Url" placeholder="https://example.com" aria-label="URL" />
      <Ui5Input type="Password" placeholder="Password" aria-label="Password" />
    </div>`,
  }),
}
export const Description: Story = {
  render: () => ({
    components: { Ui5Input },
    template: `<div style="display:grid;gap:0.75rem;max-width:28rem">
      <Ui5Input model-value="1,250.00" description="EUR" field-width="70%" aria-label="Amount" />
      <Ui5Input model-value="42" description="pieces" field-width="50%" aria-label="Quantity" />
      <Ui5Input model-value="18.5" description="kg per pallet" field-width="40%" aria-label="Weight" />
    </div>`,
  }),
}
export const ValueHelp: Story = { args: { modelValue: '', placeholder: 'Choose a supplier', showValueHelp: true, ariaLabel: 'Supplier' } }
export const CustomValueHelpIcon: Story = { args: { modelValue: '', placeholder: 'Pick a date range', showValueHelp: true, valueHelpIconSrc: 'sap-icon://appointment-2', ariaLabel: 'Date range' } }
export const ValueHelpOnly: Story = {
  args: { modelValue: 'Aster Supply', showValueHelp: true, valueHelpOnly: true, ariaLabel: 'Supplier' },
  render: args => ({
    components: { Ui5Input, Ui5SelectDialog },
    setup() {
      const open = ref(false)
      const value = ref(String(args.modelValue ?? ''))
      const suppliers = [
        { id: 'aster', title: 'Aster Supply' },
        { id: 'cedar', title: 'Cedar Systems' },
        { id: 'linden', title: 'Linden Parts' },
      ]
      return { args, open, value, suppliers }
    },
    template: `<Ui5Input v-bind="args" v-model="value" @value-help-request="open = true" />
      <Ui5SelectDialog
        v-model:open="open"
        title="Choose a supplier"
        :items="suppliers"
        @confirm="value = $event.parameters.selectedItem?.title ?? value"
      />`,
  }),
}
export const ClearIcon: Story = { args: { modelValue: 'Notebook', showClearIcon: true, ariaLabel: 'Search products' } }
export const Required: Story = { args: { modelValue: '', required: true, placeholder: 'Required field', ariaLabel: 'Order number' } }
export const MaxLength: Story = { args: { modelValue: 'ABC', maxLength: 5, placeholder: 'Up to 5 characters', ariaLabel: 'Code' } }
export const InformationState: Story = { args: { valueState: 'Information', valueStateText: 'The product ID is checked when you save.', ariaLabel: 'Product ID' } }
export const TextAlignment: Story = {
  render: () => ({
    components: { Ui5Input },
    template: `<div style="display:grid;gap:0.75rem;max-width:24rem">
      <Ui5Input model-value="Begin" text-align="Begin" aria-label="Begin" />
      <Ui5Input model-value="Center" text-align="Center" aria-label="Center" />
      <Ui5Input model-value="End" text-align="End" aria-label="End" />
    </div>`,
  }),
}
