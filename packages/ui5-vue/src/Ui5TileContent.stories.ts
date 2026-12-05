import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { defineComponent, provide } from 'vue'
import Ui5Text from './Ui5Text.vue'
import { ui5TileContentParentContextKey } from './ui5TileContent'
import Ui5TileContent from './Ui5TileContent.vue'

const meta = {
  title: 'sap.m/TileContent',
  component: Ui5TileContent,
  args: { footer: 'Sales', unit: 'EUR', footerColor: 'Good', frameType: 'OneByOne' },
  render: args => ({ components: { Ui5TileContent, Ui5Text }, setup: () => ({ args }), template: '<Ui5TileContent v-bind="args"><Ui5Text text="Revenue increased by 8.3%" /></Ui5TileContent>' }),
} satisfies Meta<typeof Ui5TileContent>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const FooterColors: Story = {
  render: args => ({ components: { Ui5TileContent, Ui5Text }, setup: () => ({ args }), template: '<div style="display:flex;gap:0.5rem"><Ui5TileContent v-bind="args" footer-color="Neutral"><Ui5Text text="Revenue" /></Ui5TileContent><Ui5TileContent v-bind="args" footer-color="Good"><Ui5Text text="Revenue" /></Ui5TileContent><Ui5TileContent v-bind="args" footer-color="Critical"><Ui5Text text="Revenue" /></Ui5TileContent><Ui5TileContent v-bind="args" footer-color="Error"><Ui5Text text="Revenue" /></Ui5TileContent></div>' }),
}
export const Loading: Story = { args: { state: 'Loading' } }
export const Disabled: Story = { args: { disabled: true, state: 'Disabled' } }
export const ActionModePriority: Story = {
  args: { footer: 'Sales', unit: 'EUR', footerColor: 'Neutral', priority: 'High', priorityText: 'Critical', frameType: 'Auto' },
  render: args => defineComponent({
    components: { Ui5TileContent, Ui5Text },
    setup() {
      provide(ui5TileContentParentContextKey, { mode: 'ActionMode', frameType: 'TwoByOne' })
      return { args }
    },
    template: '<div class="sapMGT TwoByOne sapMGTActionMode sapMGTStateLoaded"><div class="sapMGTContentWrapper"><div class="sapMGTContent TwoByOne" style="position:relative;top:28px"><Ui5TileContent v-bind="args"><Ui5Text text="Revenue increased by 8.3%" /></Ui5TileContent></div></div></div>',
  }),
}
