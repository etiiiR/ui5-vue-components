import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5LinkTileContent from './Ui5LinkTileContent.vue'

const meta = {
  title: 'sap.m/LinkTileContent',
  component: Ui5LinkTileContent,
  args: { iconSrc: 'sap-icon://world', linkText: 'Explore products', linkHref: '#products' },
  render: args => ({ components: { Ui5LinkTileContent }, setup: () => ({ args }), template: '<div class="sapMGT sapMGTLinkTileContent" style="width:25rem;height:6rem;padding:1rem;border:1px solid var(--sapTile_BorderColor)"><Ui5LinkTileContent v-bind="args" /></div>' }),
} satisfies Meta<typeof Ui5LinkTileContent>

export default meta
type Story = StoryObj<typeof meta>

export const Basic: Story = {}
export const WithTooltip: Story = { args: { tooltip: 'Explore all products' } }
export const CustomIcon: Story = { args: { iconSrc: '/assets/logo.svg', linkText: 'Open the portal' } }
export const SmallPhone: Story = {
  render: args => ({
    components: { Ui5LinkTileContent },
    setup: () => ({ args }),
    template: '<div class="sapMGT sapMGTLinkTileContent sapMTileSmallPhone" style="width:20rem;height:6rem;padding:1rem"><Ui5LinkTileContent v-bind="args" /></div>',
  }),
}
