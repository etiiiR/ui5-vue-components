import type { Meta, StoryObj } from '@storybook/vue3'
import type { Ui5DialogEvent } from './ui5Dialog'
import { ref } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5Dialog from './Ui5Dialog.vue'
import Ui5Text from './Ui5Text.vue'

const meta = {
  parameters: { docs: { story: { inline: false, height: '420px' } } },
  title: 'sap.m/Dialog',
  component: Ui5Dialog,
  args: { id: 'dialog-demo', title: 'Dialog title', open: true, contentWidth: '30rem' },
  render: args => ({
    components: { Ui5Dialog, Ui5Button, Ui5Text },
    setup() {
      const open = ref(args.open)
      return { args, open }
    },
    template: `<div><ui5-button text="Open dialog" @press="open = true"/><ui5-dialog v-bind="args" v-model:open="open"><ui5-text text="This content is rendered in the dialog body."/><template #beginButton><ui5-button text="Cancel" @press="open = false"/></template><template #endButton><ui5-button text="Save" type="Emphasized" @press="open = false"/></template></ui5-dialog></div>`,
  }),
} satisfies Meta<typeof Ui5Dialog>

export default meta
type Story = StoryObj<typeof meta>

export const Standard: Story = {}

export const DragAndResize: Story = {
  args: { draggable: true, resizable: true },
}

export const Fullscreen: Story = {
  render: () => ({
    components: { Ui5Dialog, Ui5Button, Ui5Text },
    setup: () => ({ open: ref(true) }),
    template: `<ui5-dialog id="dialog-fullscreen" title="Dialog title" content-width="30rem" :open="open" :show-full-screen-button="true" @update:open="open = $event"><ui5-text text="This content is rendered in the dialog body."/><template #beginButton><ui5-button text="Cancel" @press="open = false"/></template><template #endButton><ui5-button text="Save" type="Emphasized" @press="open = false"/></template></ui5-dialog>`,
  }),
}

export const PhoneStretch: Story = {
  args: { id: 'dialog-phone-stretch', title: 'Phone dialog', open: true, stretchOnPhone: true },
}

export const Message: Story = {
  args: { id: 'dialog-message', title: 'Delete item?', type: 'Message', state: 'Warning', open: true, contentWidth: '26rem' },
  render: args => ({
    components: { Ui5Dialog, Ui5Button, Ui5Text },
    setup: () => ({ args }),
    template: `<ui5-dialog v-bind="args"><ui5-text text="This action cannot be undone."/><template #endButton><ui5-button text="Delete" type="Emphasized"/></template></ui5-dialog>`,
  }),
}

export const CloseOriginProbe: Story = {
  render: () => ({
    components: { Ui5Button, Ui5Dialog },
    setup() {
      const open = ref(true)
      const dialog = ref<InstanceType<typeof Ui5Dialog> | null>(null)
      const origin = ref('not-closed')
      function onBeforeClose(event: Ui5DialogEvent) {
        const button = event.getParameter('origin') as { getId?: () => string } | null
        origin.value = button?.getId?.() ?? 'null'
      }
      return { open, dialog, origin, onBeforeClose }
    },
    template: `<div>
      <ui5-button id="dialog-origin-open" text="Open" @press="open = true" />
      <ui5-dialog ref="dialog" id="dialog-origin-probe" title="Origin probe" :open="open" @update:open="open = $event" @before-close="onBeforeClose">
        <ui5-button id="dialog-origin-programmatic-close" text="Close programmatically" @press="dialog?.close()" />
        <template #beginButton><ui5-button id="dialog-origin-button" text="Close" @press="open = false" /></template>
      </ui5-dialog>
      <output id="dialog-origin-output" :data-origin="origin">{{ origin }}</output>
    </div>`,
  }),
}
