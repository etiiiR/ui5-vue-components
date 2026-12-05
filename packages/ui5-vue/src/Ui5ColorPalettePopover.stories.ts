import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5ColorPalettePopover from './Ui5ColorPalettePopover.vue'

const meta = {
  title: 'sap.m/ColorPalettePopover',
  component: Ui5ColorPalettePopover,
  args: { id: 'color-palette-popover', selectedColor: '#5899DA' },
  render: args => ({
    components: { Ui5Button, Ui5ColorPalettePopover },
    setup() {
      const palettePopover = ref<{ openBy: (element: HTMLElement) => unknown } | null>(null)
      const button = ref<HTMLElement | null>(null)
      return { args, palettePopover, button }
    },
    template: '<div><Ui5Button ref="button" text="Select color" @press="button && palettePopover?.openBy(button.$el || button)" /><Ui5ColorPalettePopover ref="palettePopover" v-bind="args" /></div>',
  }),
} satisfies Meta<typeof Ui5ColorPalettePopover>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const WithoutMoreColors: Story = { args: { showMoreColorsButton: false, showRecentColorsSection: false } }
export const WithDefaultColor: Story = { args: { defaultColor: 'transparent', showDefaultColorButton: true } }
