import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h, ref } from 'vue'
import Ui5Button from './Ui5Button.vue'
import { useUi5P13nMessages } from './ui5P13nMessages'
import Ui5P13nPopup from './Ui5P13nPopup.vue'
import Ui5P13nSelectionPanel from './Ui5P13nSelectionPanel.vue'
import Ui5P13nSortPanel from './Ui5P13nSortPanel.vue'

const meta = {
  title: 'sap.m.p13n/Popup',
  component: Ui5P13nPopup,
} satisfies Meta<typeof Ui5P13nPopup>
export default meta
type Story = StoryObj<typeof meta>

/** The popup with a selection and a sort panel; OK, Cancel and Escape close it with a reason. */
export const Default: Story = {
  render: () => ({
    setup() {
      const open = ref(false)
      const messages = useUi5P13nMessages()
      return () => h('div', [
        h(Ui5Button, { id: 'p13n-open', text: messages.value.open, onPress: () => { open.value = true } }),
        h(Ui5P13nPopup, { 'id': 'p13n', 'title': messages.value.settings, 'open': open.value, 'onUpdate:open': (value: boolean) => { open.value = value }, 'panels': [{ key: 'columns', title: messages.value.fields }, { key: 'sort', title: messages.value.sort }] }, {
          'panel-columns': () => h(Ui5P13nSelectionPanel, { items: [{ name: 'a', label: 'Alpha', visible: true }, { name: 'b', label: 'Beta', visible: false }] }),
          'panel-sort': () => h(Ui5P13nSortPanel, { items: [{ name: 'a', label: 'Alpha', sorted: true }, { name: 'b', label: 'Beta' }] }),
        }),
      ])
    },
  }),
}
