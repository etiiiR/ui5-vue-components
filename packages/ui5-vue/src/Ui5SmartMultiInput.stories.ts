import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h, shallowRef } from 'vue'
import { createODataV2InventoryFixture } from '../../../src/samples/odataV2InventoryFixture'
import { Ui5SmartMultiInput, useODataContext } from './index'

const meta = { title: 'sap.ui.comp/SmartMultiInput', component: Ui5SmartMultiInput } satisfies Meta<typeof Ui5SmartMultiInput>
export default meta
type Story = StoryObj<typeof meta>

export const ProductTags: Story = {
  args: { property: 'Tags/Code', textLabel: 'Product tags' },
  render: args => ({
    setup() {
      const model = createODataV2InventoryFixture()
      const { context } = useODataContext(model, '/Products(1)')
      const status = shallowRef('')
      return () => [
        h('p', 'Add tags from value help or remove a token. Each change is saved on the product’s tag collection.'),
        context.value && h(Ui5SmartMultiInput, {
          ...args,
          context: context.value,
          onTokenUpdate: ({ addedTokens, removedTokens }) => {
            status.value = [...addedTokens.map(token => `Added ${token.text}.`), ...removedTokens.map(token => `Removed ${token.text}.`)].join(' ')
          },
        }),
        h('p', { role: 'status' }, status.value),
      ]
    },
  }),
}

export const IndependentSelection: Story = {
  args: {
    entitySet: 'Categories',
    property: 'Code',
    textLabel: 'Categories',
    initialTokens: [{ key: 'PK', value: 'PK', text: 'Packaging' }],
  },
  render: args => ({
    setup() {
      const model = createODataV2InventoryFixture()
      return () => h(Ui5SmartMultiInput, { ...args, model })
    },
  }),
}
