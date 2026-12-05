import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import Ui5BusyDialog from './Ui5BusyDialog.vue'
import Ui5Button from './Ui5Button.vue'

const meta = {
  parameters: { docs: { story: { inline: false, height: '420px' } } },
  title: 'sap.m/BusyDialog',
  component: Ui5BusyDialog,
  args: { id: 'busy-dialog' },
  render: args => ({
    components: { Ui5Button, Ui5BusyDialog },
    setup() {
      const busyDialog = ref<{ open: () => unknown } | null>(null)
      return { args, busyDialog }
    },
    template: '<div><Ui5Button text="Open Busy Dialog" @press="busyDialog?.open()" /><Ui5BusyDialog ref="busyDialog" v-bind="args" /></div>',
  }),
} satisfies Meta<typeof Ui5BusyDialog>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const WithMessage: Story = { args: { text: 'Please wait while the operation is in progress.' } }
export const Titled: Story = { args: { title: 'Loading data', text: 'Please wait…' } }
export const Cancellable: Story = { args: { title: 'Saving changes', text: 'Your changes are being saved.', showCancelButton: true } }
