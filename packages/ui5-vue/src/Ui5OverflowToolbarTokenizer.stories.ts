import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5Button from './Ui5Button.vue'
import Ui5OverflowToolbar from './Ui5OverflowToolbar.vue'
import Ui5OverflowToolbarTokenizer from './Ui5OverflowToolbarTokenizer.vue'

const meta = {
  title: 'sap.m/OverflowToolbarTokenizer',
  component: Ui5OverflowToolbarTokenizer,
} satisfies Meta<typeof Ui5OverflowToolbarTokenizer>
export default meta
type Story = StoryObj<typeof meta>

const tokens = ['Alpha', 'Beta', 'Gamma', 'Delta'].map(text => ({ key: text, text }))
function toolbar(width: string) {
  return () => () => h('div', { style: `width: ${width}` }, [h(Ui5OverflowToolbar, { id: 'ott-bar' }, () => [
    h(Ui5Button, { id: 'ott-first', text: 'First' }),
    h(Ui5OverflowToolbarTokenizer, { id: 'ott', tokens }),
    h(Ui5Button, { id: 'ott-last', text: 'Last' }),
  ])])
}

/** Enough room: the tokens in the toolbar. */
export const Default: Story = { render: toolbar('600px') }
/** Narrow: the tokenizer moves into the overflow popup as a collapsed "n Items" button. */
export const Narrow: Story = { render: toolbar('260px') }
