import type { Meta, StoryObj } from '@storybook/vue3-vite'
import Ui5FormattedText from './Ui5FormattedText.vue'

const meta = {
  title: 'sap.m/FormattedText',
  component: Ui5FormattedText,
  args: {
    htmlText: '<p>Some <strong>formatted</strong> text and <a href="https://example.com">a link</a>.</p>',
  },
  argTypes: {
    convertLinksToAnchorTags: { control: 'select', options: ['None', 'ProtocolOnly', 'All'] },
    textDirection: { control: 'select', options: ['Inherit', 'LTR', 'RTL'] },
    textAlign: { control: 'select', options: ['Begin', 'Center', 'End', 'Left', 'Right', 'Initial'] },
  },
} satisfies Meta<typeof Ui5FormattedText>

export default meta
type Story = StoryObj<typeof meta>

export const Basic: Story = {}
export const FormattedBlocks: Story = { args: { htmlText: '<h3>FormattedText</h3><p>Supports <strong>formatted</strong> text, <em>links</em>, and lists:</p><ul><li>Safe markup</li><li>Responsive dimensions</li></ul>' } }
export const AutoLinks: Story = { args: { htmlText: 'Visit https://ui5.sap.com or www.sap.com', convertLinksToAnchorTags: 'All' } }
export const Sized: Story = { args: { width: '20rem', height: '10rem', htmlText: '<p>Formatted text within a scrollable area.</p>'.repeat(4) } }
export const RightToLeft: Story = { args: { textDirection: 'RTL', textAlign: 'Begin', htmlText: '<p>مرحبا بالعالم</p><p>العربية</p>' } }
