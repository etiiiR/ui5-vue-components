import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5Illustration from './Ui5Illustration.vue'

const meta = {
  title: 'sap.m/Illustration',
  component: Ui5Illustration,
  args: { id: 'illustration', set: 'sapIllus', media: 'Spot', type: 'NoData', style: { width: '128px', height: '128px' } },
} satisfies Meta<typeof Ui5Illustration>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const Decorative: Story = { args: { decorative: true } }
export const Scene: Story = { args: { media: 'Scene', type: 'NoData', style: { width: '256px', height: '256px' } } }
export const ClassStyle: Story = { args: { class: 'illustration-caller-class', style: { width: '128px', height: '128px', borderRadius: '8px', outline: '2px solid rgb(170, 8, 8)' } } }
export const LegacyClassColors: Story = { args: { media: 'Spot', type: 'SuccessBalloon', style: { width: '128px', height: '128px' } } }
export const MaskedShape: Story = { args: { media: 'Dialog', type: 'AddColumn', style: { width: '256px', height: '256px' } } }
export const MultiplyBlend: Story = { args: { media: 'Scene', type: 'BalloonSky', style: { width: '256px', height: '256px' } } }
export const HighlightPattern: Story = { args: { media: 'Scene', type: 'SuccessBalloon', style: { width: '256px', height: '256px' } } }
