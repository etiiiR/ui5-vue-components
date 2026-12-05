import { createODataV4Model } from '@ui5-vue/odata/v4'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import Ui5ODataDraftCreate from '../../packages/ui5-vue/src/Ui5ODataDraftCreate.vue'

describe('oData draft creation control', () => {
  it('loads the declared NewAction defaults and hands the returned draft context to the caller', async () => {
    const model = createODataV4Model({ serviceUrl: '/demo' })
    vi.spyOn(model, 'getDraftActions').mockResolvedValue({ newAction: 'Products/Example.NewProduct' })
    vi.spyOn(model, 'getDraftNewActionMetadata').mockResolvedValue({
      actionName: 'Example.NewProduct',
      actionPath: 'Products/Example.NewProduct',
      importName: 'NewProduct',
      parameters: [{ name: 'Name', label: 'Product name', type: 'Edm.String', mandatory: true, optional: false, nullable: false, hidden: false, collection: false }],
    })
    vi.spyOn(model, 'getDraftNewActionParameterDefaults').mockResolvedValue({ Name: 'Default' })
    const context = model.createContext('Products(ID=7,IsActiveEntity=false)', { ID: 7, IsActiveEntity: false })
    const invoke = vi.spyOn(model, 'createDraftWithNewAction').mockResolvedValue(context)
    const wrapper = mount(Ui5ODataDraftCreate, { attachTo: document.body, props: { model, config: { entitySet: 'Products' } } })
    try {
      await wrapper.vm.start()
      await flushPromises()
      const input = document.querySelector<HTMLInputElement>('input[aria-label="Product name"]')!
      expect(input.value).toBe('Default')
      input.value = 'Chosen'
      input.dispatchEvent(new Event('input', { bubbles: true }))
      const button = [...document.querySelectorAll<HTMLButtonElement>('.sapMDialog button')].find(button => button.textContent?.trim() === 'Create')!
      button.click()
      button.click()
      await flushPromises()
      expect(invoke).toHaveBeenCalledExactlyOnceWith('Products', { Name: 'Chosen' }, { loadServiceDefaults: false })
      expect(wrapper.emitted('created')?.[0]?.[0]).toBe(context)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('creates a draft by POST without querying NewAction metadata when explicitly configured', async () => {
    const model = createODataV4Model({ serviceUrl: '/demo' })
    const metadata = vi.spyOn(model, 'getDraftActions')
    const context = model.createContext('Products(ID=7,IsActiveEntity=false)', { ID: 7, IsActiveEntity: false })
    const post = vi.spyOn(model, 'createDraft').mockResolvedValue(context)
    const wrapper = mount(Ui5ODataDraftCreate, { props: { model, config: { entitySet: 'Products', mode: 'post', values: { Name: 'New' } } } })
    try {
      await wrapper.vm.start()
      expect(metadata).not.toHaveBeenCalled()
      expect(post).toHaveBeenCalledExactlyOnceWith('Products', { Name: 'New' }, undefined)
      expect(wrapper.emitted('created')?.[0]?.[0]).toBe(context)
    }
    finally {
      wrapper.unmount()
    }
  })
})
