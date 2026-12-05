import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5HeroBanner from './Ui5HeroBanner.vue'

const meta = {
  title: 'sap.f/HeroBanner',
  component: Ui5HeroBanner,
} satisfies Meta<typeof Ui5HeroBanner>
export default meta
type Story = StoryObj<typeof meta>

/** Overline, heading and an action on top; text and end content below (2:1 columns). */
export const Default: Story = {
  render: () => () => h('div', { style: 'width: 900px' }, [h(Ui5HeroBanner, { id: 'hb', headerText: 'Welcome', overlineText: 'Overline', text: 'Some text here' }, {
    actions: () => h(Ui5Button, { id: 'hb-act', text: 'Act' }),
    endContent: () => 'end',
  })]),
}
