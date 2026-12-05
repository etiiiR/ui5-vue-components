import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5GenericTile from './Ui5GenericTile.vue'
import Ui5Text from './Ui5Text.vue'
import Ui5TileContent from './Ui5TileContent.vue'

const meta = {
  title: 'sap.m/GenericTile',
  component: Ui5GenericTile,
  args: { header: 'Revenue', subheader: 'Quarterly overview', frameType: 'OneByOne', tileIcon: null, backgroundColor: null },
} satisfies Meta<typeof Ui5GenericTile>

export default meta
type Story = StoryObj<typeof meta>

function renderWithContent(args: Parameters<NonNullable<Story['render']>>[0]) {
  return h(Ui5GenericTile, args, {
    default: () => h(Ui5TileContent, { footer: 'Updated today' }, { default: () => h(Ui5Text, { text: '$4.2M' }) }),
  })
}

export const Basic: Story = { render: renderWithContent }
export const LineMode: Story = {
  args: { mode: 'LineMode', appShortcut: 'Finance', systemInfo: 'EU West' },
  render: args => h(Ui5GenericTile, args),
}
const sampleTileImage = 'data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'32\' height=\'32\' viewBox=\'0 0 32 32\'%3E%3Crect width=\'32\' height=\'32\' fill=\'%230070f2\'/%3E%3C/svg%3E'
export const BackgroundImage: Story = {
  args: { backgroundImage: sampleTileImage },
  render: renderWithContent,
}
export const HeaderImage: Story = {
  args: { headerImage: sampleTileImage, imageDescription: 'Blue square' },
  render: renderWithContent,
}
export const SystemInfoShortcut: Story = {
  args: { systemInfo: 'EU West', appShortcut: 'Finance' },
  render: renderWithContent,
}

export const TwoByHalfSystemInfo: Story = {
  args: { frameType: 'TwoByHalf', systemInfo: 'EU West', appShortcut: 'Finance' },
  render: args => h(Ui5GenericTile, args),
}

export const Loading: Story = { args: { state: 'Loading' }, render: args => h(Ui5GenericTile, args) }
export const Failed: Story = { args: { state: 'Failed', failedText: 'Could not load revenue' }, render: renderWithContent }
export const Wide: Story = { args: { frameType: 'TwoByOne' }, render: args => h(Ui5GenericTile, args) }
export const ContentTwoByHalf: Story = { args: { frameType: 'TwoByHalf' }, render: renderWithContent }
export const IconOneByOne: Story = {
  args: { mode: 'IconMode', frameType: 'OneByOne', tileIcon: 'sap-icon://world', backgroundColor: '#0070f2' },
  render: args => h(Ui5GenericTile, args),
}
export const IconOneByOneDefault: Story = {
  args: { mode: 'IconMode', frameType: 'OneByOne', tileIcon: 'sap-icon://world' },
  render: args => h(Ui5GenericTile, args),
}
export const IconTwoByHalfBadge: Story = {
  args: { mode: 'IconMode', frameType: 'TwoByHalf', tileBadge: ' NEW ', backgroundColor: '#0070f2' },
  render: args => h(Ui5GenericTile, args),
}
export const TileInfoBadge: Story = {
  args: { badge: { text: 'NEW', src: 'sap-icon://world' } },
  render: renderWithContent,
}
