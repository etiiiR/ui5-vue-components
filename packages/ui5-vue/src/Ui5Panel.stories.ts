import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5Panel from './Ui5Panel.vue'
import Ui5Text from './Ui5Text.vue'
import Ui5Title from './Ui5Title.vue'
import Ui5Toolbar from './Ui5Toolbar.vue'
import Ui5ToolbarSpacer from './Ui5ToolbarSpacer.vue'

interface PanelStoryArgs { headerToolbar?: boolean, infoToolbar?: boolean }

const meta = {
  title: 'sap.m/Panel',
  component: Ui5Panel,
  args: { id: 'panel', width: '24rem', headerText: 'Panel title' },
  render: args => ({
    setup: () => () => {
      const { headerToolbar, infoToolbar, ...panelArgs } = args as unknown as PanelStoryArgs & Record<string, unknown>
      return h(Ui5Panel, panelArgs, {
        default: () => h(Ui5Text, { text: 'Panel content goes here.' }),
        ...(headerToolbar
          ? { headerToolbar: () => h(Ui5Toolbar, { id: 'panel-tb' }, () => [h(Ui5Title, { id: 'panel-tb-title', text: 'Toolbar title' }), h(Ui5ToolbarSpacer), h(Ui5Button, { text: 'Edit' })]) }
          : {}),
        ...(infoToolbar ? { infoToolbar: () => h(Ui5Toolbar, { id: 'panel-info' }, () => [h(Ui5Text, { text: 'Additional information' })]) } : {}),
      })
    },
  }),
} satisfies Meta<typeof Ui5Panel>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = {}
export const NoHeader: Story = { args: { headerText: '' } }
export const Expandable: Story = { args: { expandable: true, expanded: true } }
export const Collapsed: Story = { args: { expandable: true, expanded: false } }
export const InfoToolbar: Story = { args: { infoToolbar: true } as Story['args'] }
export const ExpandableInfoToolbar: Story = { args: { expandable: true, expanded: true, infoToolbar: true } as Story['args'] }
export const HeaderToolbar: Story = { args: { headerToolbar: true } as Story['args'] }
export const ExpandableHeaderToolbar: Story = { args: { expandable: true, headerToolbar: true } as Story['args'] }
export const ExpandedHeaderToolbar: Story = { args: { expandable: true, expanded: true, headerToolbar: true } as Story['args'] }
export const Solid: Story = { args: { backgroundDesign: 'Solid' } }
export const Transparent: Story = { args: { backgroundDesign: 'Transparent' } }
export const FixedHeight: Story = { args: { height: '8rem', stickyHeader: true } }
