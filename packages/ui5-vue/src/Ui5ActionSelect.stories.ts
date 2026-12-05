import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5ActionSelect from './Ui5ActionSelect.vue'
import Ui5Button from './Ui5Button.vue'

const meta = {
  title: 'sap.m/ActionSelect',
  component: Ui5ActionSelect,
} satisfies Meta<typeof Ui5ActionSelect>
export default meta
type Story = StoryObj<typeof meta>

/** A Select whose picker has action buttons below the items (deprecated in SAPUI5; use Select). */
export const Default: Story = {
  render: () => () => h(Ui5ActionSelect, {
    id: 'action-select',
    modelValue: '1',
    items: [{ key: '1', text: 'One' }, { key: '2', text: 'Two' }],
  }, { buttons: () => h(Ui5Button, { id: 'action-select-button', text: 'Act' }) }),
}
