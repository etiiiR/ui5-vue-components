import type { Meta, StoryObj } from '@storybook/vue3-vite'
import MdcFieldRecipesSample from './MdcFieldRecipesSample.vue'

const meta = {
  title: 'Samples/MDC Field Recipes',
  id: 'sap-ui-mdc-field-recipes',
  component: MdcFieldRecipesSample,
} satisfies Meta<typeof MdcFieldRecipesSample>

export default meta
type Story = StoryObj<typeof meta>

export const ValidatedQuantity: Story = { args: { example: 'validation' } }
export const FilterCondition: Story = { args: { example: 'filter' } }
export const RegionTokensAndValueHelp: Story = { args: { example: 'valueHelp' } }
