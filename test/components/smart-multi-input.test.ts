import { mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import Ui5SmartMultiInput from '../../packages/ui5-vue/src/Ui5SmartMultiInput.vue'
import Ui5Token from '../../packages/ui5-vue/src/Ui5Token.vue'
import { createODataV2InventoryFixture } from '../../src/samples/odataV2InventoryFixture'

function lookupItem(text: string) {
  return vi.waitFor(() => {
    const item = [...document.querySelectorAll<HTMLElement>('li.sapMLIB')].find(row => row.textContent?.includes(text))
    expect(item).toBeDefined()
    return item!
  })
}

it('hydrates tokens from an OData V2 navigation, adds multiple values and deletes by canonical context', async () => {
  const requests: { url: URL, method?: string, body: string }[] = []
  const model = createODataV2InventoryFixture((url, request) => requests.push({ url, method: request?.method, body: String(request?.body ?? '') }))
  const binding = model.bindContext('/Products(1)')
  await binding.ready
  const context = binding.getBoundContext()!
  let preventRemove = true
  const wrapper = mount(Ui5SmartMultiInput, { attachTo: document.body, props: {
    property: 'Tags/Code',
    context,
    pageSize: 1,
    onBeforeRemove: (event) => {
      expect(event.context?.getPath()).toBe('/TagAssignments(1)')
      if (preventRemove)
        event.preventDefault()
    },
  } })
  try {
    await vi.waitFor(() => expect(wrapper.vm.getValue()).toEqual(['PK']))
    expect(wrapper.emitted('update:tokens')?.[0]?.[0]).toMatchObject([{ key: 'PK' }])
    expect(wrapper.text()).toContain('Packaging')
    await vi.waitFor(() => expect(wrapper.attributes('aria-busy')).toBeUndefined())
    await wrapper.get('[aria-label="Show Value Help"]').trigger('click')
    const equipment = await lookupItem('Equipment')
    const spare = await lookupItem('Spare parts')
    equipment.querySelector<HTMLElement>('[role="checkbox"]')!.click()
    await nextTick()
    spare.querySelector<HTMLElement>('[role="checkbox"]')!.click()
    await nextTick()
    const confirm = document.querySelector<HTMLElement>('.sapMSelectDialog button[id$="-ok"]')
    expect(confirm).toBeDefined()
    confirm!.click()
    await vi.waitFor(() => expect(wrapper.vm.getValue()).toEqual(['PK', 'EQ', 'SP']))
    const posted = requests.filter(request => request.method === 'POST')
    expect(posted.map(request => request.url.pathname)).toEqual(['/inventory/Products(1)/Tags', '/inventory/Products(1)/Tags'])
    expect(posted.map(request => JSON.parse(request.body))).toEqual([{ Code: 'EQ' }, { Code: 'SP' }])
    expect(wrapper.emitted('tokenUpdate')?.[0]?.[0]).toMatchObject({ addedTokens: [{ key: 'EQ' }, { key: 'SP' }], removedTokens: [] })

    const packaging = () => wrapper.findAllComponents(Ui5Token).find(token => token.text().includes('Packaging'))!
    const remove = () => packaging().get('.sapMTokenIcon').trigger('click')
    await remove()
    expect(wrapper.vm.getValue()).toEqual(['PK', 'EQ', 'SP'])
    expect(requests.filter(request => request.method === 'DELETE')).toHaveLength(0)
    preventRemove = false
    await remove()
    await vi.waitFor(() => expect(wrapper.vm.getValue()).toEqual(['EQ', 'SP']))
    expect(requests.filter(request => request.method === 'DELETE').map(request => request.url.pathname)).toEqual(['/inventory/TagAssignments(1)'])
    expect(wrapper.emitted('tokenUpdate')?.at(-1)?.[0]).toMatchObject({ addedTokens: [], removedTokens: [{ key: 'PK' }] })
  }
  finally {
    wrapper.unmount()
    binding.destroy()
  }
})

it('retains separately supplied initial tokens for an unbound V2 entity-set field', async () => {
  const requests: URL[] = []
  const model = createODataV2InventoryFixture(url => requests.push(url))
  const wrapper = mount(Ui5SmartMultiInput, { props: {
    model,
    entitySet: 'Categories',
    property: 'Code',
    initialTokens: [{ key: 'PK', text: 'Packaging', value: 'PK' }],
  } })
  try {
    await vi.waitFor(() => expect(wrapper.attributes('aria-busy')).toBeUndefined())
    expect(wrapper.vm.getValue()).toEqual(['PK'])
    expect(wrapper.text()).toContain('Packaging')
    expect(requests.map(url => url.pathname)).toEqual(['/inventory/$metadata'])
  }
  finally {
    wrapper.unmount()
  }
})
