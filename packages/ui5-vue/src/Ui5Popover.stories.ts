import type { Meta, StoryObj } from '@storybook/vue3'
import { ref } from 'vue'
import Ui5Bar from './Ui5Bar.vue'
import Ui5Button from './Ui5Button.vue'
import Ui5Popover from './Ui5Popover.vue'
import Ui5Text from './Ui5Text.vue'
import Ui5Title from './Ui5Title.vue'

const meta = {
  parameters: { docs: { story: { inline: false, height: '420px' } } },
  title: 'sap.m/Popover',
  component: Ui5Popover,
  args: { id: 'customer-popover', title: 'Customer details', placement: 'Right', contentWidth: '20rem' },
  render: args => ({
    components: { Ui5Button, Ui5Popover, Ui5Text },
    setup() {
      const open = ref(true)
      return { args, open }
    },
    template: '<div style="padding: 8rem"><button id="popover-trigger" type="button" style="width:80px;height:40px">Customer</button><ui5-popover v-bind="args" v-model:open="open" open-by="popover-trigger"><ui5-text text="Northwind Traders"/><template #endButton><ui5-button text="Open profile"/></template></ui5-popover></div>',
  }),
} satisfies Meta<typeof Ui5Popover>

export default meta
type Story = StoryObj<typeof meta>

export const Standard: Story = {}
export const Left: Story = { args: { placement: 'Left' } }
export const Top: Story = { args: { placement: 'Top' } }
export const Bottom: Story = { args: { placement: 'Bottom' } }

export const Modal: Story = { args: { modal: true, title: 'Confirm action', placement: 'Bottom' } }

export const Nested: Story = {
  render: () => ({
    components: { Ui5Popover },
    setup() {
      return { parentOpen: ref(true), nestedOpen: ref(true) }
    },
    template: '<div style="padding: 8rem"><button id="parent-trigger" type="button">Parent</button><ui5-popover id="parent-popover" title="Parent" open-by="parent-trigger" :open="parentOpen"><button id="nested-trigger" type="button">Open nested</button><ui5-popover id="nested-popover" title="Nested" open-by="nested-trigger" :open="nestedOpen"><button id="nested-action" type="button">Nested action</button></ui5-popover></ui5-popover></div>',
  }),
}

export const WithoutHeader: Story = { args: { showHeader: false, title: null, placement: 'Bottom', showArrow: false } }

export const CustomHeader: Story = {
  args: { showHeader: false, title: null },
  render: args => ({
    components: { Ui5Bar, Ui5Button, Ui5Popover, Ui5Text, Ui5Title },
    setup() {
      const open = ref(true)
      return { args, open }
    },
    template: '<div style="padding: 8rem"><button id="popover-trigger" type="button" style="width:80px;height:40px">Customer</button><ui5-popover v-bind="args" v-model:open="open" open-by="popover-trigger"><ui5-text text="Northwind Traders"/><template #customHeader><ui5-bar design="Header" title-alignment="Auto"><template #middle><ui5-title text="Customer details"/></template><template #right><ui5-button text="Open profile"/></template></ui5-bar></template></ui5-popover></div>',
  }),
}
