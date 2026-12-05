import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { computed, h, shallowRef } from 'vue'
import { createODataV2InventoryFixture } from '../../../src/samples/odataV2InventoryFixture'
import { Ui5Button, Ui5SmartList } from './index'

const meta = { title: 'sap.ui.comp/SmartList', component: Ui5SmartList } satisfies Meta<typeof Ui5SmartList>
export default meta
type Story = StoryObj<typeof meta>

export const FilteredInventory: Story = {
  args: { model: createODataV2InventoryFixture(), entitySet: 'Products' },
  render: ({ model, entitySet }) => ({
    setup() {
      const filtered = shallowRef(false)
      const navigation = shallowRef('')
      const filters = computed(() => filtered.value ? [{ path: 'Category', operator: 'EQ', value1: 'Packaging' }] : undefined)
      return () => [
        h(Ui5Button, { text: filtered.value ? 'Show all products' : 'Filter to packaging', onPress: () => filtered.value = !filtered.value }),
        h(Ui5SmartList, {
          model,
          entitySet,
          header: 'Warehouse inventory',
          titlePath: 'Name',
          descriptionPath: 'Category',
          filters: filters.value,
          enableAutoBinding: true,
          pageSize: 2,
          onBeforeRebindList: ({ bindingParams }) => {
            bindingParams.parameters.countMode = 'Inline'
            bindingParams.sorters = [{ path: 'Quantity', descending: true }]
          },
          onNavigate: ({ path }) => navigation.value = `Open ${path}`,
        }),
        h('p', { role: 'status' }, navigation.value),
      ]
    },
  }),
}
