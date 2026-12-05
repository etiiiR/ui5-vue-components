import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import Ui5SmartList from '../../packages/ui5-vue/src/Ui5SmartList.vue'
import { createODataV2InventoryFixture } from '../../src/samples/odataV2InventoryFixture'

it('rebinds a V2 entity set when filters change, allows cancellation and navigates with a binding context', async () => {
  const requests: URL[] = []
  const model = createODataV2InventoryFixture(url => requests.push(url))
  let canceled = false
  let rebinds = 0
  const wrapper = mount(Ui5SmartList, { props: {
    model,
    entitySet: 'Products',
    titlePath: 'Name',
    enableAutoBinding: true,
    pageSize: 2,
    onBeforeRebindList: (event) => {
      rebinds++
      if (canceled)
        event.preventDefault()
      event.bindingParams.parameters.countMode = 'Inline'
      event.bindingParams.sorters.push({ path: 'Quantity', descending: true })
    },
  } })
  try {
    await vi.waitFor(() => expect(wrapper.text()).toContain('Wooden pallet'))
    expect(wrapper.text()).toContain('Products (3)')
    expect(wrapper.text()).not.toContain('Pallet jack')
    expect(requests.at(-1)?.searchParams.get('$orderby')).toBe('Quantity desc')
    await wrapper.setProps({ filters: [{ path: 'Category', operator: 'EQ', value1: 'Equipment' }] })
    await vi.waitFor(() => expect(wrapper.text()).toContain('Pallet jack'))
    expect(wrapper.text()).not.toContain('Wooden pallet')
    expect(requests.at(-1)?.searchParams.get('$filter')).toContain(`Category eq 'Equipment'`)
    await wrapper.get('li.sapMLIB').trigger('click')
    await vi.waitFor(() => expect(wrapper.emitted('navigate')?.[0]?.[0]).toMatchObject({ path: '/Products(3)' }))
    canceled = true
    await wrapper.vm.rebindList()
    expect(rebinds).toBe(3)
    expect(requests.filter(url => url.pathname.endsWith('/Products'))).toHaveLength(2)
  }
  finally {
    wrapper.unmount()
  }
})
