import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5Input from './Ui5Input.vue'
import Ui5Label from './Ui5Label.vue'
import Ui5SimpleForm from './Ui5SimpleForm.vue'
import Ui5Text from './Ui5Text.vue'
import Ui5Title from './Ui5Title.vue'

const meta = {
  title: 'sap.ui.layout.form/SimpleForm',
  component: Ui5SimpleForm,
  args: { title: 'Address', width: '44rem' },
  render: args => ({
    setup: () => () => h(Ui5SimpleForm, args, () => [
      h(Ui5Title, { text: 'Contact' }),
      h(Ui5Label, { text: 'Name' }),
      args.editable ? h(Ui5Input, { value: 'Lina Keller' }) : h(Ui5Text, { text: 'Lina Keller' }),
      h(Ui5Title, { text: 'Delivery' }),
      h(Ui5Label, { text: 'City' }),
      args.editable ? h(Ui5Input, { value: 'Zurich' }) : h(Ui5Text, { text: 'Zurich' }),
    ]),
  }),
} satisfies Meta<typeof Ui5SimpleForm>

export default meta
type Story = StoryObj<typeof meta>

export const Editable: Story = { args: { editable: true } }
export const Display: Story = {}
