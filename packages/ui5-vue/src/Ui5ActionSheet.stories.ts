import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h, ref } from 'vue'
import Ui5ActionSheet from './Ui5ActionSheet.vue'
import Ui5Button from './Ui5Button.vue'

const meta = {
  title: 'sap.m/ActionSheet',
  component: Ui5ActionSheet,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Ui5ActionSheet>
export default meta
type Story = StoryObj<typeof meta>

/** Like the SAPUI5 1.153 reference: an Accept button with icon, a plain, a disabled and an invisible button. */
export const Default: Story = {
  render: () => () => {
    const open = ref(true)
    return h('div', { style: 'width:600px;height:400px;padding:40px' }, [
      h(Ui5Button, { id: 'opener', text: 'Open', onPress: () => open.value = !open.value }),
      h(Ui5ActionSheet, { 'id': 'as', 'open': open.value, 'openBy': 'opener', 'onUpdate:open': (value: boolean) => open.value = value }, () => [
        h(Ui5Button, { id: 'as-b1', text: 'Accept', type: 'Accept', icon: 'sap-icon://accept' }),
        h(Ui5Button, { id: 'as-b2', text: 'Edit' }),
        h(Ui5Button, { id: 'as-b3', text: 'Disabled', enabled: false }),
        h(Ui5Button, { id: 'as-b4', text: 'Hidden', visible: false }),
      ]),
    ])
  },
}
