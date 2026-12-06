import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import workbenchLogo from '../../../src/assets/logo.svg?url'
import Ui5Image from './Ui5Image.vue'

const meta = {
  title: 'sap.m/Image',
  component: Ui5Image,
  args: { src: workbenchLogo, width: '96px', height: '64px', decorative: false, alt: 'Workbench logo' },
} satisfies Meta<typeof Ui5Image>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Interactive: Story = {
  render: () => ({
    components: { Ui5Image },
    setup() {
      const count = ref(0)
      return { count, workbenchLogo }
    },
    template: '<div><Ui5Image :src="workbenchLogo" width="96px" height="64px" alt="Open logo" :decorative="false" @press="count++" /><span data-testid="press-count">{{ count }}</span></div>',
  }),
}
export const LightBox: Story = {
  args: { detailBox: { open: () => undefined } },
}
export const LazyMap: Story = { args: { lazyLoading: true, useMap: 'stores' } }
export const BackgroundMode: Story = { args: { mode: 'Background' } }
export const InlineSvg: Story = { args: { mode: 'InlineSvg' } }
export const StyleOverrides: Story = {
  render: () => ({
    components: { Ui5Image },
    setup: () => ({ workbenchLogo }),
    template: '<div dir="rtl"><Ui5Image :src="workbenchLogo" width="96px" height="64px" :decorative="false" alt="Workbench logo" class="image-style-override" style="border-radius: 12px; opacity: 0.72" /></div>',
  }),
}
export const VisualParityMatrix: Story = {
  render: () => ({
    components: { Ui5Image },
    setup: () => ({ workbenchLogo }),
    template: `<main style="display:flex;gap:3rem;padding:2rem;background:var(--sapBackgroundColor)">
      <section><h2>Cozy</h2><Ui5Image :src="workbenchLogo" width="96px" height="64px" :decorative="false" alt="Workbench logo" /></section>
      <section class="sapUiSizeCompact"><h2>Compact</h2><Ui5Image :src="workbenchLogo" width="96px" height="64px" :decorative="false" alt="Workbench logo" /></section>
      <section><h2>Background</h2><Ui5Image mode="Background" :src="workbenchLogo" width="96px" height="64px" /></section>
    </main>`,
  }),
}
