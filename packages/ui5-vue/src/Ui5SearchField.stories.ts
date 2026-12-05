import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { defineComponent, h, ref } from 'vue'
import Ui5SearchField from './Ui5SearchField.vue'

const meta = {
  title: 'sap.m/SearchField',
  component: Ui5SearchField,
  args: { placeholder: 'Search products', width: '24rem' },
} satisfies Meta<typeof Ui5SearchField>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const WithValue: Story = { args: { value: 'Notebook Basic 15' } }
export const Disabled: Story = { args: { enabled: false, value: 'Notebook Basic 15' } }
export const NoSearchButton: Story = { args: { showSearchButton: false } }
export const RefreshButton: Story = { args: { showRefreshButton: true, value: 'Notebook' } }
export const Compact: Story = { render: args => h('div', { class: 'sapUiSizeCompact', style: 'width:24rem' }, [h(Ui5SearchField, args)]) }

export const Suggestions: Story = {
  args: {
    enableSuggestions: true,
    suggestionItems: [
      { key: 'notebook', text: 'Notebook Basic 15', description: 'Product' },
      { key: 'router', text: 'Wireless DSL Router', description: 'Product' },
    ],
  },
  render: args => defineComponent({
    setup: () => {
      const search = ref()
      return () => h('div', { style: 'width:24rem;padding:1rem' }, [h(Ui5SearchField, { ...args, ref: search }), h('button', { style: 'margin-top:1rem', onClick: () => search.value?.suggest(true) }, 'Show suggestions')])
    },
  }),
}

export const VisualParityMatrix: Story = {
  name: 'Visual parity — Cozy and Compact',
  parameters: { layout: 'fullscreen' },
  render: () => h('main', { style: 'display:grid;grid-template-columns:20rem 20rem;gap:1.5rem;padding:2rem;background:var(--sapBackgroundColor)' }, [
    h('div', { style: 'display:grid;gap:1rem' }, [h(Ui5SearchField, { 'placeholder': 'Search', 'aria-label': 'Cozy search' }), h(Ui5SearchField, { 'value': 'Product', 'placeholder': 'Search', 'aria-label': 'Cozy search with value' }), h(Ui5SearchField, { 'enabled': false, 'value': 'Product', 'placeholder': 'Search', 'aria-label': 'Disabled search' }), h(Ui5SearchField, { 'showRefreshButton': true, 'placeholder': 'Refresh', 'aria-label': 'Refresh search' })]),
    h('div', { class: 'sapUiSizeCompact', style: 'display:grid;align-content:start;gap:1rem' }, [h(Ui5SearchField, { 'placeholder': 'Search', 'aria-label': 'Compact search' }), h(Ui5SearchField, { 'value': 'Product', 'placeholder': 'Search', 'aria-label': 'Compact search with value' }), h(Ui5SearchField, { 'enabled': false, 'value': 'Product', 'placeholder': 'Search', 'aria-label': 'Compact disabled search' }), h(Ui5SearchField, { 'showRefreshButton': true, 'placeholder': 'Refresh', 'aria-label': 'Compact refresh search' })]),
  ]),
}
