import type { Ui5SmartTableRebindEvent } from '../../packages/ui5-vue/src/ui5SmartTable'
import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { defineComponent, h, shallowRef } from 'vue'
import Ui5SmartFilterBar from '../../packages/ui5-vue/src/Ui5SmartFilterBar.vue'
import { createUi5SmartTableLocalVariantStore } from '../../packages/ui5-vue/src/ui5SmartTable'
import Ui5SmartTable from '../../packages/ui5-vue/src/Ui5SmartTable.vue'
import { createODataV2InventoryFixture } from '../../src/samples/odataV2InventoryFixture'

it('builds annotated columns, rebinds from SmartFilterBar and honors a cancellable beforeRebindTable', async () => {
  const requests: URL[] = []
  const model = createODataV2InventoryFixture(url => requests.push(url))
  const bar = shallowRef<InstanceType<typeof Ui5SmartFilterBar>>()
  const table = shallowRef<InstanceType<typeof Ui5SmartTable>>()
  const received = vi.fn()
  const requestEvent = vi.fn()
  let cancelled = false
  const before = vi.fn(({ bindingParams, preventDefault }: Ui5SmartTableRebindEvent) => {
    bindingParams.events.dataRequested = requestEvent
    bindingParams.sorter = [{ path: 'Quantity', descending: true }]
    if (cancelled)
      preventDefault()
  })
  const Harness = defineComponent({
    setup: () => () => [
      h(Ui5SmartFilterBar, { ref: bar, model, entitySet: 'Products' }),
      h(Ui5SmartTable, {
        ref: table,
        model,
        entitySet: 'Products',
        tableType: 'ResponsiveTable',
        smartFilterBar: bar.value,
        enableAutoBinding: true,
        requestAtLeastFields: 'ID',
        onBeforeRebindTable: before,
        onDataReceived: received,
      }),
    ],
  })
  const wrapper = mount(Harness)
  try {
    await vi.waitFor(() => expect(wrapper.text()).toContain('Wooden pallet'))
    expect(table.value?.getSettings().columns.value.filter(column => column.visible).map(column => column.field.label))
      .toEqual(['Product', 'Category', 'Quantity'])
    expect(table.value?.getTable()).toBeTruthy()
    expect(requestEvent).toHaveBeenCalled()
    expect(received).toHaveBeenCalled()
    const tableRequests = () => requests.filter(url => url.pathname.endsWith('/Products'))
    expect(tableRequests()[0]?.searchParams.get('$select')).toBe('ID,Name,Category,Quantity,Unit')
    expect(tableRequests()[0]?.searchParams.get('$orderby')).toBe('Quantity desc')
    await vi.waitFor(() => expect(bar.value?.isInitialised()).toBe(true))
    bar.value!.setFilterData({ Category: { value: 'Equipment' } }, true)
    expect(bar.value!.search(true)).toBe(true)
    await vi.waitFor(() => expect(tableRequests().at(-1)?.searchParams.get('$filter')).toContain('Category eq \'Equipment\''))
    await vi.waitFor(() => expect(wrapper.text()).toContain('Pallet jack'))
    expect(wrapper.text()).not.toContain('Wooden pallet')
    const beforeCancel = tableRequests().length
    const binding = table.value!.getTableBinding()
    cancelled = true
    await table.value!.rebindTable()
    expect(tableRequests()).toHaveLength(beforeCancel)
    expect(table.value!.getTableBinding()).toBe(binding)
    expect(before).toHaveBeenCalledTimes(3)
  }
  finally {
    wrapper.unmount()
  }
})

it('persists and restores a named table variant and defers service reads until manual binding', async () => {
  const requests: URL[] = []
  const model = createODataV2InventoryFixture(url => requests.push(url))
  const storage = new Map<string, string>()
  const variantStore = createUi5SmartTableLocalVariantStore({
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => { storage.set(key, value) },
  })
  const props = { model, entitySet: 'Products', persistencyKey: 'products', variantStore, ignoredFields: 'StockDate' }
  const first = mount(Ui5SmartTable, { props })
  try {
    await vi.waitFor(() => expect(first.emitted('initialise')).toHaveLength(1))
    expect(requests.filter(url => url.pathname.endsWith('/Products'))).toHaveLength(0)
    const settings = first.vm.getSettings()
    settings.setPreferences([{ key: 'Quantity', visible: true }, { key: 'Name', visible: false }])
    const quantity = settings.columns.value.find(item => item.field.path === 'Quantity')!.field
    settings.sort(quantity, true)
    expect(first.vm.saveVariant('quantities', 'Quantities', true)).toBe(true)
    await vi.waitFor(async () => expect((await variantStore.load('products'))?.currentVariantId).toBe('quantities'))
  }
  finally {
    first.unmount()
  }
  const second = mount(Ui5SmartTable, { props })
  try {
    await vi.waitFor(() => expect(second.emitted('initialise')).toHaveLength(1))
    expect(second.vm.getCurrentVariantId()).toBe('quantities')
    expect(second.vm.getSettings().columns.value[0]?.field.path).toBe('Quantity')
    expect(second.vm.getSettings().columns.value.find(item => item.field.path === 'Name')?.visible).toBe(false)
    await second.vm.rebindTable()
    expect(requests.filter(url => url.pathname.endsWith('/Products')).at(-1)?.searchParams.get('$orderby')).toBe('Quantity desc')
  }
  finally {
    second.unmount()
  }
})
