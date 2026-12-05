import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h, ref } from 'vue'
import Ui5ImageContent from './Ui5ImageContent.vue'

const meta = {
  title: 'sap.m/ImageContent',
  component: Ui5ImageContent,
  args: { src: 'sap-icon://world', description: 'World map' },
} satisfies Meta<typeof Ui5ImageContent>

export default meta
type Story = StoryObj<typeof meta>

const parityImageSource = 'data:image/svg+xml,%3Csvg xmlns=%22http://www.w3.org/2000/svg%22 width=%2264%22 height=%2264%22%3E%3Crect width=%2264%22 height=%2264%22 fill=%22orange%22/%3E%3C/svg%3E'

export const Default: Story = {}
export const EmptySource: Story = { args: { src: null, description: null } }
export const CustomImage: Story = { args: { src: '/favicon.svg', description: 'Application logo' } }
export const DataImage: Story = { args: { src: parityImageSource, description: 'Orange square' } }
export const Interactive: Story = {
  args: { description: 'Open details' },
  render: () => ({
    components: { Ui5ImageContent },
    setup() {
      const pressCount = ref(0)
      return { pressCount }
    },
    template: '<div><Ui5ImageContent src="sap-icon://world" description="Open details" @press="pressCount++" /><span data-testid="press-count">{{ pressCount }}</span></div>',
  }),
}
export const DynamicPressListener: Story = {
  render: () => ({
    setup() {
      const attached = ref(false)
      const onPress = () => undefined
      return () => h('div', [
        h('button', { type: 'button', onClick: () => attached.value = !attached.value }, attached.value ? 'Remove press listener' : 'Attach press listener'),
        h(Ui5ImageContent, {
          src: 'sap-icon://world',
          description: 'World map',
          ...(attached.value ? { onPress } : {}),
        }),
      ])
    },
  }),
}
export const VisualParityMatrix: Story = {
  render: () => ({
    components: { Ui5ImageContent },
    template: `<main style="display:flex;gap:3rem;padding:2rem;background:var(--sapBackgroundColor)">
      <section><h2>Cozy</h2><Ui5ImageContent src="sap-icon://world" description="World map" /></section>
      <section class="sapUiSizeCompact"><h2>Compact</h2><Ui5ImageContent src="sap-icon://world" description="World map" /></section>
      <section><h2>Interactive</h2><Ui5ImageContent src="sap-icon://world" description="Open details" @press="() => undefined" /></section>
    </main>`,
  }),
}
