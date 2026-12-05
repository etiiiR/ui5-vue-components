import type { Meta, StoryObj } from '@storybook/vue3-vite'
import workbenchLogo from '../../../src/assets/logo.svg?url'
import Ui5LightBox from './Ui5LightBox.vue'

const meta = {
  parameters: { docs: { story: { inline: false, height: '420px' } } },
  title: 'sap.m/LightBox',
  component: Ui5LightBox,
  render: args => ({
    components: { Ui5LightBox },
    setup: () => ({ args }),
    template: '<Ui5LightBox v-bind="args" />',
  }),
  args: { open: true, imageContent: [{ imageSrc: workbenchLogo, alt: 'Vue UI5 project mark', title: 'Project logo', subtitle: 'Image preview' }] },
} satisfies Meta<typeof Ui5LightBox>
export default meta
type Story = StoryObj<typeof meta>
export const Basic: Story = {}
export const MissingImage: Story = { args: { imageContent: [{ imageSrc: 'invalid-image.png', title: 'Unavailable image' }] } }
export const VisualParity: Story = {
  args: { open: true, imageContent: [{ imageSrc: '/pwa-192x192.png', alt: 'World map', title: 'World map', subtitle: 'Image preview' }] },
}
