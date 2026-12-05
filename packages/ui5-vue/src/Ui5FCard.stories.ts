import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5FCard from './Ui5FCard.vue'
import Ui5FCardHeader from './Ui5FCardHeader.vue'
import Ui5FCardNumericHeader from './Ui5FCardNumericHeader.vue'

const meta = {
  title: 'sap.f/Card',
  component: Ui5FCard,
} satisfies Meta<typeof Ui5FCard>
export default meta
type Story = StoryObj<typeof meta>

const content = () => h('span', { class: 'sapMText' }, 'Content')

/** A card with the standard header: title, subtitle, icon and status text. */
export const Default: Story = {
  render: () => () => h(Ui5FCard, { id: 'card', width: '360px' }, {
    header: () => h(Ui5FCardHeader, { id: 'card-header', title: 'Card title', subtitle: 'Subtitle', iconSrc: 'sap-icon://home', iconDisplayShape: 'Square', statusText: '3 of 10' }),
    default: content,
  }),
}
/** A card with the numeric header: main indicator with scale and trend, a side indicator and details. */
export const NumericHeader: Story = {
  render: () => () => h(Ui5FCard, { id: 'ncard', width: '360px' }, {
    header: () => h(Ui5FCardNumericHeader, { id: 'ncard-header', title: 'Sales', subtitle: 'Q4', number: '65.34', scale: 'M', trend: 'Up', state: 'Good', unitOfMeasurement: 'EUR', details: 'Details here', sideIndicators: [{ title: 'Target', number: '100', unit: 'K' }] }),
    default: content,
  }),
}
