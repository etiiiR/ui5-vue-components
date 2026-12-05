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

// Scenarios of the OpenUI5 HeroBanner sample gallery, with this library's own content.
function banner(props: Record<string, unknown>, endContent = true) {
  return () => () => h('div', { style: 'width: 900px' }, [h(Ui5HeroBanner, {
    headerText: 'Plan your quarter',
    overlineText: 'Getting started',
    text: 'Review open orders, check stock levels and assign tasks to your team.',
    ...props,
  }, {
    actions: () => [h(Ui5Button, { text: 'Open planner', type: 'Emphasized' }), h(Ui5Button, { text: 'Learn more', type: 'Transparent' })],
    ...(endContent ? { endContent: () => h('div', { style: 'padding: 1rem; border: 1px dashed var(--sapList_BorderColor); border-radius: 0.5rem' }, '3 tasks due this week') } : {}),
  })])
}
export const EqualColumns: Story = { render: banner({ columnsRatio: 'Equal' }) }
export const ActionsBottomStart: Story = { render: banner({ actionsPlacement: 'BottomStart' }) }
export const HeaderBlockAtBottom: Story = { render: banner({ headerBlockPlacement: 'Bottom', text: '' }) }
export const WithoutEndContent: Story = { render: banner({}, false) }
