import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5ActionTileContent from './Ui5ActionTileContent.vue'
import Ui5Link from './Ui5Link.vue'
import Ui5TileAttribute from './Ui5TileAttribute.vue'

const meta = { title: 'sap.m/ActionTileContent', component: Ui5ActionTileContent, args: { id: 'action-tile-content' } } satisfies Meta<typeof Ui5ActionTileContent>
export default meta
type Story = StoryObj<typeof meta>
const attributes = () => [h(Ui5TileAttribute, { label: 'Status', contentConfig: { type: 'Text', text: 'In progress' } }), h(Ui5TileAttribute, { label: 'Owner', contentConfig: { type: 'Text', text: 'Jane Doe' } })]
const inWidth = (content: ReturnType<typeof h>) => h('div', { style: { width: '43rem' } }, [content])
export const Default: Story = { render: args => ({ setup: () => () => inWidth(h(Ui5ActionTileContent, args, { default: attributes })) }) }
export const Priority: Story = { args: { priority: 'High', priorityText: 'High priority' }, render: args => ({ setup: () => () => inWidth(h(Ui5ActionTileContent, args, { default: attributes })) }) }
export const WithHeaderLink: Story = { render: args => ({ setup: () => () => inWidth(h(Ui5ActionTileContent, args, { headerLink: () => h(Ui5Link, { text: 'Open item', href: '#item' }), default: () => [h(Ui5TileAttribute, { label: 'Status', contentConfig: { type: 'Text', text: 'In progress' } })] })) }) }
export const WithButtonLinkAttribute: Story = { render: args => ({ setup: () => () => inWidth(h(Ui5ActionTileContent, args, { default: () => [h(Ui5TileAttribute, { label: 'Status', contentConfig: { type: 'Link', text: 'Open item', accessibleRole: 'Button' } })] })) }) }
