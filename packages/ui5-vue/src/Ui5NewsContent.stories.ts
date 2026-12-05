import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { Ui5NewsContentPressEvent } from './ui5NewsContent'
import { h } from 'vue'
import Ui5NewsContent from './Ui5NewsContent.vue'

const meta = {
  title: 'sap.m/NewsContent',
  component: Ui5NewsContent,
  args: { contentText: 'New product launch', subheader: 'Read the latest news' },
} satisfies Meta<typeof Ui5NewsContent>

export default meta
type Story = StoryObj<typeof meta>

export const Default: Story = { args: { visible: true } }
export const ContentOnly: Story = { args: { contentText: 'A headline that fills the tile content area', subheader: null } }
export const LongContentOnly: Story = { args: { contentText: 'SAP unveils a new digital platform to connect customers, partners, and developers with the latest product updates and important company announcements', subheader: null } }
export const LongContentWithSubheader: Story = { args: { contentText: 'SAP unveils a new digital platform to connect customers, partners, and developers with the latest product updates', subheader: 'Read the complete announcement and learn what this change means for your business' } }
export const FormattedText: Story = { args: { contentText: '<strong>Quarterly update</strong><br>Revenue increased', subheader: '<em>Published today</em>' } }
export const Interactive: Story = {
  args: { contentText: 'Open the article', subheader: 'Press or use Enter' },
  render: args => ({
    setup() {
      return () => h(Ui5NewsContent, {
        ...args,
        'data-press-count': '0',
        'onPress': (event: Ui5NewsContentPressEvent) => {
          const root = event.getSource().getDomRef()
          const count = Number(root?.getAttribute('data-press-count') ?? 0) + 1
          root?.setAttribute('data-press-count', String(count))
        },
      })
    },
  }),
}
export const Invisible: Story = { args: { id: 'news-content-invisible', visible: false } }
