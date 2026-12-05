import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5SidePanel from './Ui5SidePanel.vue'
import Ui5SidePanelItem from './Ui5SidePanelItem.vue'
import Ui5Text from './Ui5Text.vue'

const meta = {
  title: 'sap.f/SidePanel',
  component: Ui5SidePanel,
  parameters: { layout: 'fullscreen' },
} satisfies Meta<typeof Ui5SidePanel>
export default meta
type Story = StoryObj<typeof meta>

const icons = ['sap-icon://physical-activity', 'sap-icon://addresses', 'sap-icon://building', 'sap-icon://bell', 'sap-icon://calendar', 'sap-icon://cart', 'sap-icon://chain-link', 'sap-icon://cloud', 'sap-icon://database', 'sap-icon://email']
function sidePanel(props: Record<string, unknown> = {}, count = 3, height = '400px') {
  return () => () => h('div', { style: `width: 900px; height: ${height}` }, [h(Ui5SidePanel, { id: 'sp', ...props }, {
    mainContent: () => h(Ui5Text, { id: 'sp-main', text: 'Main content' }),
    default: () => Array.from({ length: count }, (_, i) => h(Ui5SidePanelItem, { id: `sp-i${i}`, icon: icons[i], text: `Item ${i + 1}`, enabled: i !== 2 || count < 5 }, () => h(Ui5Text, { id: `sp-c${i}`, text: `Content ${i + 1}` }))),
  })])
}

/** Like the SAPUI5 1.153 reference: three items in the collapsed action bar. */
export const Default: Story = { render: sidePanel() }
/** The expanded action bar shows the item texts. */
export const Expanded: Story = { render: sidePanel({ actionBarExpanded: true }) }
/** The side panel on the left. */
export const Left: Story = { render: sidePanel({ sidePanelPosition: 'Left' }) }
/** The first item is selected: its content opens in the side panel. */
export const Selected: Story = { render: sidePanel({ selectedItem: 'sp-i0' }) }
/** A single item: the expand button opens its content. */
export const SingleItem: Story = { render: sidePanel({}, 1) }
/** A single item, opened. */
export const SingleItemExpanded: Story = { render: sidePanel({ actionBarExpanded: true }, 1) }
/** A resizable side panel with an open item: the splitter (drag, double click, keyboard, context menu). */
export const Resizable: Story = { render: sidePanel({ sidePanelResizable: true, selectedItem: 'sp-i1' }) }
/** Ten items in a low panel: the items that do not fit go to the overflow menu. */
export const Overflow: Story = { render: sidePanel({}, 10, '300px') }
