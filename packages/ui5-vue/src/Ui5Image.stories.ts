import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { ref } from 'vue'
import Ui5Image from './Ui5Image.vue'

const meta = {
  title: 'sap.m/Image',
  component: Ui5Image,
  args: { src: '/pwa-192x192.png', width: '96px', height: '64px', decorative: false, alt: 'World map' },
} satisfies Meta<typeof Ui5Image>
export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Interactive: Story = {
  render: () => ({
    components: { Ui5Image },
    setup() {
      const count = ref(0)
      return { count }
    },
    template: '<div><Ui5Image src="/pwa-192x192.png" width="96px" height="64px" alt="Open map" :decorative="false" @press="count++" /><span data-testid="press-count">{{ count }}</span></div>',
  }),
}
export const LightBox: Story = {
  args: { detailBox: { open: () => undefined } },
}
export const LazyMap: Story = { args: { lazyLoading: true, useMap: 'stores' } }
export const BackgroundMode: Story = { args: { mode: 'Background', src: '/pwa-192x192.png', width: '96px', height: '64px' } }
export const InlineSvg: Story = { args: { mode: 'InlineSvg', src: '/favicon.svg', width: '96px', height: '64px' } }
export const StyleOverrides: Story = {
  render: () => ({
    components: { Ui5Image },
    template: '<div dir="rtl"><Ui5Image src="/pwa-192x192.png" width="96px" height="64px" :decorative="false" alt="World map" class="image-style-override" style="border-radius: 12px; opacity: 0.72" /></div>',
  }),
}
export const VisualParityMatrix: Story = {
  render: () => ({
    components: { Ui5Image },
    template: `<main style="display:flex;gap:3rem;padding:2rem;background:var(--sapBackgroundColor)">
      <section><h2>Cozy</h2><Ui5Image src="/pwa-192x192.png" width="96px" height="64px" :decorative="false" alt="World map" /></section>
      <section class="sapUiSizeCompact"><h2>Compact</h2><Ui5Image src="/pwa-192x192.png" width="96px" height="64px" :decorative="false" alt="World map" /></section>
      <section><h2>Background</h2><Ui5Image mode="Background" src="/pwa-192x192.png" width="96px" height="64px" /></section>
    </main>`,
  }),
}
