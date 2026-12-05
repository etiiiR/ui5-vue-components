import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import Ui5ColorPickerPopover from './Ui5ColorPickerPopover.vue'

const meta = { title: 'sap.ui.unified/ColorPickerPopover', component: Ui5ColorPickerPopover } satisfies Meta<typeof Ui5ColorPickerPopover>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {
  args: { colorString: '#0070f2' },
  render: args => ({
    components: { Ui5ColorPickerPopover },
    setup: () => ({ args, open: ref(false), opener: ref<HTMLElement | null>(null), picked: ref('') }),
    template: '<div style="padding:2rem"><button ref="opener" @click="open = !open">Pick color</button> <span>{{ picked }}</span><Ui5ColorPickerPopover v-bind="args" v-model:open="open" :open-by="opener" @change="picked = $event.hex" /></div>',
  }),
}
