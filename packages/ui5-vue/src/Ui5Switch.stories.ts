import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { defineComponent, ref } from 'vue'
import Ui5SwitchTailwindOverride from '../../../.storybook/Ui5SwitchTailwindOverride.vue'
import Ui5Button from './Ui5Button.vue'
import Ui5OverflowToolbar from './Ui5OverflowToolbar.vue'
import Ui5Switch from './Ui5Switch.vue'
import Ui5Text from './Ui5Text.vue'
import Ui5Toolbar from './Ui5Toolbar.vue'

const meta = {
  title: 'sap.m/Switch',
  component: Ui5Switch,
  args: { state: false },
  decorators: [() => ({ template: '<div style="padding:1rem"><story /></div>' })],
} satisfies Meta<typeof Ui5Switch>
export default meta
type Story = StoryObj<typeof meta>
export const Default: Story = {}
export const On: Story = { args: { state: true } }
export const AcceptReject: Story = { args: { type: 'AcceptReject' } }
export const AcceptRejectOn: Story = { args: { type: 'AcceptReject', state: true } }
export const CustomText: Story = { args: { customTextOn: 'Yes', customTextOff: 'No', state: true } }
export const DisabledOn: Story = { args: { enabled: false, state: true } }
export const Disabled: Story = { args: { enabled: false } }
export const ReadOnly: Story = { args: { editable: false, state: true } }
export const NoLabel: Story = { args: { customTextOn: ' ', customTextOff: ' ' } }
export const TailwindOverride: Story = {
  render: () => ({ components: { Ui5SwitchTailwindOverride }, template: '<Ui5SwitchTailwindOverride />' }),
}
export const Controlled: Story = {
  render: () => defineComponent({
    components: { Ui5Switch },
    setup() {
      const state = ref(false)
      return { state }
    },
    template: '<main><Ui5Switch v-model:state="state" /><output data-cy="switch-state">{{ state ? "On" : "Off" }}</output><button data-cy="set-on" @click="state = true">Set On</button></main>',
  }),
}
export const VisualParityMatrix: Story = {
  render: () => ({ components: { Ui5Switch }, template: `<main style="display:flex;gap:3rem;padding:2rem"><section><h2>Cozy</h2><div style="display:flex;gap:1rem"><Ui5Switch /><Ui5Switch state /><Ui5Switch type="AcceptReject" /><Ui5Switch :enabled="false" /></div></section><section class="sapUiSizeCompact"><h2>Compact</h2><div style="display:flex;gap:1rem"><Ui5Switch /><Ui5Switch state /><Ui5Switch type="AcceptReject" /><Ui5Switch :enabled="false" /></div></section></main>` }),
}
export const ToolbarComposition: Story = {
  render: () => ({
    components: { Ui5Switch, Ui5Text, Ui5Toolbar },
    template: `<main style="display:grid;gap:1rem;padding:1rem"><section data-cy="toolbar-cozy"><Ui5Toolbar width="100%"><Ui5Text text="Settings"/><Ui5Switch id="toolbar-switch"/><Ui5Text text="Notifications"/></Ui5Toolbar></section><div class="sapUiSizeCompact"><section data-cy="toolbar-compact"><Ui5Toolbar width="100%"><Ui5Text text="Compact"/><Ui5Switch id="compact-toolbar-switch"/></Ui5Toolbar></section></div></main>`,
  }),
}
export const OverflowToolbarComposition: Story = {
  render: () => ({
    components: { Ui5Button, Ui5OverflowToolbar, Ui5Switch },
    template: `<main style="padding:1rem"><Ui5OverflowToolbar id="switch-overflow-toolbar" width="100px"><Ui5Button id="switch-overflow-save" text="Save" overflowPriority="Low" /><Ui5Switch id="switch-overflow-toggle" /><Ui5Button id="switch-overflow-share" text="Share" overflowPriority="Low" /></Ui5OverflowToolbar></main>`,
  }),
}
