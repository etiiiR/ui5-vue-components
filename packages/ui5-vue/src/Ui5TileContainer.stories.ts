import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5CustomTile from './Ui5CustomTile.vue'
import Ui5StandardTile from './Ui5StandardTile.vue'
import Ui5TileContainer from './Ui5TileContainer.vue'

const meta = {
  title: 'sap.m/TileContainer',
  component: Ui5TileContainer,
} satisfies Meta<typeof Ui5TileContainer>
export default meta
type Story = StoryObj<typeof meta>

/** Deprecated in SAPUI5 (use GridContainer): tiles page by page with a pager and scrollers. */
export const Default: Story = {
  render: () => () => h(Ui5TileContainer, { id: 'tc', width: '700px', height: '400px' }, () => [
    h(Ui5StandardTile, { id: 'tc-1', title: 'Tile 1', number: '1' }),
    h(Ui5StandardTile, { id: 'tc-2', title: 'Tile 2', number: '2', info: 'Info', infoState: 'Success', icon: 'sap-icon://home', type: 'Create' }),
    h(Ui5CustomTile, { id: 'tc-3' }, () => 'Custom'),
  ]),
}
