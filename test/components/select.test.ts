import type { Ui5ModelContext } from '@ui5-vue/core/ui5ModelContext'
import type { VueWrapper } from '@vue/test-utils'
import type { Ui5SelectEvent, Ui5SelectPropertyValues, Ui5SelectPublicApi } from '../../packages/ui5-vue/src/ui5Select'
import { JsonModel } from '@ui5-vue/core/models/jsonModel'
import { provideUi5Models } from '@ui5-vue/core/ui5ModelContext'
import { createODataV2Model, createODataV2PropertyType, createODataV4Model, createODataV4PropertyType, ODataContext } from '@ui5-vue/odata'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import Ui5Select from '../../packages/ui5-vue/src/Ui5Select.vue'

describe('ui5Select', () => {
  let wrapper: VueWrapper | undefined
  const originalScrollIntoView = Element.prototype.scrollIntoView
  const originalDocumentLanguage = document.documentElement.lang

  afterEach(() => {
    wrapper?.unmount()
    wrapper = undefined
    document.body.querySelectorAll('.ui5-vue-select-picker').forEach(element => element.remove())
    document.body.querySelectorAll('.ui5-select-wheel-target').forEach(element => element.remove())
    document.body.querySelectorAll('.ui5-select-test-label').forEach(element => element.remove())
    document.documentElement.lang = originalDocumentLanguage
    document.body.classList.remove('sapUiRtl')
    document.body.style.removeProperty('direction')
    if (originalScrollIntoView)
      Element.prototype.scrollIntoView = originalScrollIntoView
    else
      Reflect.deleteProperty(Element.prototype, 'scrollIntoView')
  })

  it('keeps consumer class and style overrides on the SAP Select root', () => {
    wrapper = mount(Ui5Select, {
      attrs: {
        class: 'consumer-select tw-shadow-none',
        style: { color: 'rgb(12, 34, 56)', marginInlineStart: '3px' },
      },
      props: { width: '12rem' },
    })

    const root = wrapper.get('.sapMSlt').element as HTMLElement
    expect(root.classList.contains('consumer-select')).toBe(true)
    expect(root.classList.contains('tw-shadow-none')).toBe(true)
    expect(root.style.width).toBe('12rem')
    expect(root.style.color).toBe('rgb(12, 34, 56)')
    expect(root.style.marginInlineStart).toBe('3px')
  })

  it('exposes Select metadata and inherited Control type reflection', () => {
    wrapper = mount(Ui5Select)
    const api = wrapper.vm as unknown as Ui5SelectPublicApi
    const metadata = api.getMetadata()

    expect(metadata.getName()).toBe('sap.m.Select')
    expect(metadata.getLibraryName()).toBe('sap.m')
    expect(metadata.getParent()?.getName()).toBe('sap.ui.core.Control')
    expect(metadata.getDefaultAggregationName()).toBe('items')
    expect(metadata.getAggregation('items')).toMatchObject({ type: 'sap.ui.core.Item', multiple: true, bindable: true })
    expect(metadata.getAllPublicMethods()).toContain('hasContent')
    expect(metadata.getAllPublicMethods()).toContain('indexOfItem')
    expect(metadata.getAllPublicMethods()).toContain('getTooltip_AsString')
    expect(metadata.getAllPublicMethods()).toContain('destroyTooltip')
    expect(metadata.getAllPublicMethods()).toContain('bindItems')
    expect(metadata.getAllPublicMethods()).toContain('unbindItems')
    expect(metadata.getAllPublicMethods()).toContain('setBusy')
    expect(metadata.getAllPublicMethods()).toContain('getBusyIndicatorDelay')
    expect(metadata.getAllPublicMethods()).toContain('setBlocked')
    expect(metadata.getAssociation('selectedItem')).toMatchObject({ type: 'sap.ui.core.Item', multiple: false })
    expect(metadata.getEvent('change')?.parameters).toMatchObject({
      selectedItem: { type: 'sap.ui.core.Item' },
      previousSelectedItem: { type: 'sap.ui.core.Item' },
    })
    expect(metadata.getProperty('selectedKey')).toMatchObject({ type: 'string', defaultValue: '', group: 'Data' })
    expect(metadata.getProperty('visible')).toMatchObject({ type: 'boolean', defaultValue: true })
    expect(metadata.getProperty('busy')).toMatchObject({ type: 'boolean', defaultValue: false })
    expect(metadata.getProperty('busyIndicatorDelay')).toMatchObject({ type: 'int', defaultValue: 1000 })
    expect(metadata.getProperty('busyIndicatorSize')).toMatchObject({ type: 'sap.ui.core.BusyIndicatorSize', defaultValue: 'Medium' })
    expect(metadata.getProperty('blocked')).toMatchObject({ type: 'boolean', defaultValue: false, deprecatedSince: '1.69' })
    const missingMethods = metadata.getAllPublicMethods()
      .filter(name => typeof (api as unknown as Record<string, unknown>)[name] !== 'function')
    expect(missingMethods).toEqual([])
    expect(api.isA('sap.m.Select')).toBe(true)
    expect(api.isA('sap.ui.core.Control')).toBe(true)
    expect(api.isA(['sap.ui.core.IFormContent', 'sap.m.Select'])).toBe(true)
    expect(api.isA('sap.m.Input')).toBe(false)
  })

  it('supports inherited managed object error events and one-time listeners', () => {
    wrapper = mount(Ui5Select)
    const api = wrapper.vm as unknown as Ui5SelectPublicApi
    const handler = vi.fn()
    const data = { source: 'binding' }

    api.attachFormatError(data, handler)
    api.fireFormatError({ message: 'invalid' })
    expect(handler).toHaveBeenCalledTimes(1)
    expect(handler.mock.calls[0]?.[0]).toMatchObject({
      type: 'formatError',
      parameters: { message: 'invalid' },
    })
    expect(handler.mock.calls[0]?.[1]).toBe(data)
    expect(api.detachFormatError(handler).getId()).toBe(api.getId())

    api.attachValidationSuccess(handler)
    api.attachEventOnce('validationSuccess', handler)
    api.fireValidationSuccess({ value: 'ok' })
    api.fireValidationSuccess({ value: 'still ok' })
    expect(handler).toHaveBeenCalledTimes(4)
  })

  it('exposes inherited Control busy APIs and renders an immediate busy indicator', async () => {
    wrapper = mount(Ui5Select, {
      attachTo: document.body,
      props: { busy: true, busyIndicatorDelay: 0, busyIndicatorSize: 'Large', blocked: true },
    })
    const api = wrapper.vm as unknown as Ui5SelectPublicApi
    const root = wrapper.get('.sapMSlt')
    const indicator = wrapper.get('.sapUiLocalBusyIndicator')

    expect(api.getBlocked()).toBe(true)
    expect(api.getBusy()).toBe(true)
    expect(api.isBusy()).toBe(true)
    expect(api.getBusyIndicatorDelay()).toBe(0)
    expect(api.getBusyIndicatorSize()).toBe('Large')
    expect(root.classes()).toContain('sapUiLocalBusy')
    expect(root.attributes('aria-busy')).toBe('true')
    expect(indicator.classes()).toContain('sapUiLocalBusyIndicatorSizeBig')
    expect(root.element.querySelector('.sapUiBlockLayer.sapUiBlockLayerOnly')).not.toBeNull()

    api.focus()
    expect(document.activeElement).toBe(indicator.element)
    expect(api.getFocusDomRef()).toBe(indicator.element)

    api.setBusy(false)
    api.setBlocked(false)
    await nextTick()
    expect(api.getBusy()).toBe(false)
    expect(api.getBlocked()).toBe(false)
    expect(root.find('.sapUiLocalBusyIndicator').exists()).toBe(false)
    expect(root.find('.sapUiBlockLayer').exists()).toBe(false)
  })

  it('delays the inherited busy indicator and cancels it when busy ends early', async () => {
    vi.useFakeTimers()
    try {
      wrapper = mount(Ui5Select, { props: { busy: true, busyIndicatorDelay: 100 } })
      const api = wrapper.vm as unknown as Ui5SelectPublicApi
      expect(wrapper.find('.sapUiLocalBusyIndicator').exists()).toBe(false)

      vi.advanceTimersByTime(50)
      await nextTick()
      expect(wrapper.find('.sapUiLocalBusyIndicator').exists()).toBe(false)
      api.setBusyIndicatorDelay(500)
      vi.advanceTimersByTime(50)
      await nextTick()
      expect(wrapper.find('.sapUiLocalBusyIndicator').exists()).toBe(true)

      api.setBusy(false)
      await nextTick()
      expect(wrapper.find('.sapUiLocalBusyIndicator').exists()).toBe(false)

      api.setBusy(true).setBusyIndicatorSize('Small')
      await nextTick()
      vi.advanceTimersByTime(499)
      await nextTick()
      expect(wrapper.find('.sapUiLocalBusyIndicator').exists()).toBe(false)
      api.setBusy(false)
      await nextTick()
      vi.advanceTimersByTime(1)
      await nextTick()
      expect(wrapper.find('.sapUiLocalBusyIndicator').exists()).toBe(false)

      api.setBusy(true)
      await nextTick()
      vi.advanceTimersByTime(500)
      await nextTick()
      expect(wrapper.find('.sapUiLocalBusyIndicatorAnimation').classes()).toContain('sapUiLocalBusyIndicatorAnimSmall')
      expect(api.isBusy()).toBe(true)
    }
    finally {
      vi.useRealTimers()
    }
  })

  it('implements inherited Element.data() and customData aggregation APIs', () => {
    wrapper = mount(Ui5Select)
    const api = wrapper.vm as unknown as Ui5SelectPublicApi
    const first = { key: 'first', value: 1 }
    const second = { key: 'second', value: 'visible', writeToDom: true }

    expect(api.data()).toEqual({})
    expect(api.data('missing')).toBeNull()
    api.data('tracking-id', 'row-42', true)
    expect(api.data('tracking-id')).toBe('row-42')
    expect(api.data()).toMatchObject({ 'tracking-id': 'row-42' })
    expect(wrapper.get('.sapMSlt').attributes('data-tracking-id')).toBe('row-42')
    api.data(Object.fromEntries([['active', true], ['note', 'sample']]))
    const data = api.data()
    expect(data['tracking-id']).toBe('row-42')
    expect(data.active).toBe(true)
    expect(data.note).toBe('sample')

    api.data('tracking-id', null)
    expect(api.data('tracking-id')).toBeNull()
    expect(wrapper.get('.sapMSlt').attributes('data-tracking-id')).toBeUndefined()
    api.data(null)

    api.addCustomData(first).insertCustomData(second, 0)
    expect(api.getCustomData()).toEqual([second, first])
    expect(api.indexOfCustomData(first)).toBe(1)
    expect(api.removeCustomData(second)).toBe(second)
    expect(api.removeAllCustomData()).toEqual([first])
    expect(api.getCustomData()).toEqual([])
  })

  it('only writes valid string custom data to the Select DOM', () => {
    wrapper = mount(Ui5Select)
    const api = wrapper.vm as unknown as Ui5SelectPublicApi

    api.data('record-id', 'R-1', true)
    api.data('sap-ui-hidden', 'x', true)
    api.data('unsafe key', 'x', true)
    api.data('object-value', { id: 1 }, true)

    expect(wrapper.get('.sapMSlt').attributes('data-record-id')).toBe('R-1')
    expect(wrapper.get('.sapMSlt').attributes('data-sap-ui-hidden')).toBeUndefined()
    expect(api.getDomRef()?.hasAttribute('data-unsafe key')).toBe(false)
    expect(wrapper.get('.sapMSlt').attributes('data-object-value')).toBeUndefined()

    api.data(null)
    expect(api.getCustomData()).toEqual([])
    expect(wrapper.get('.sapMSlt').attributes('data-record-id')).toBeUndefined()
  })

  it('returns the aggregation index for the same item instance', () => {
    const item = { id: 'item-a', key: 'A', text: 'Alpha' }
    wrapper = mount(Ui5Select, { props: { items: [item] } })
    const api = wrapper.vm as unknown as Ui5SelectPublicApi

    expect(api.indexOfItem(item)).toBe(0)
    expect(api.indexOfItem({ ...item })).toBe(-1)
  })

  it('supports inherited layoutData aggregation accessors', () => {
    wrapper = mount(Ui5Select)
    const api = wrapper.vm as unknown as Ui5SelectPublicApi
    const layoutData = { destroy: vi.fn() }

    expect(api.getLayoutData()).toBeNull()
    api.setLayoutData(layoutData)
    expect(api.getLayoutData()).toBe(layoutData)
    expect(api.destroyLayoutData()).toBeDefined()
    expect(layoutData.destroy).toHaveBeenCalledOnce()
    expect(api.getLayoutData()).toBeNull()
  })

  it('supports inherited tooltip helpers and renders the native title', async () => {
    wrapper = mount(Ui5Select)
    const api = wrapper.vm as unknown as Ui5SelectPublicApi

    expect(api.getTooltip_AsString()).toBe('')
    expect(api.getTooltip_Text()).toBeNull()
    api.setTooltip('Choose a product')
    await nextTick()
    expect(api.getTooltip_AsString()).toBe('Choose a product')
    expect(api.getTooltip_Text()).toBe('Choose a product')
    expect(api.getDomRef()?.getAttribute('title')).toBe('Choose a product')

    api.destroyTooltip()
    await nextTick()
    expect(api.getTooltip_AsString()).toBe('')
    expect(api.getTooltip_Text()).toBeNull()
    expect(api.getDomRef()?.hasAttribute('title')).toBe(false)
  })

  it('binds Select items to a named JSON model and reacts to model changes', async () => {
    wrapper = mount(Ui5Select, { props: { modelValue: 'P-1' } })
    const api = wrapper.vm as unknown as Ui5SelectPublicApi
    const model = new JsonModel({
      Products: [
        { ID: 'P-1', Name: 'Phone', Unit: 'Each', Disabled: false },
        { ID: 'P-2', Name: 'Tablet', Unit: 'Box', Disabled: true },
      ],
    })

    api.bindAggregation('items', {
      model: 'catalog',
      path: '/Products',
      template: { key: '{ID}', text: '{Name}', additionalText: '{Unit}', disabled: '{Disabled}' },
    })
    expect(api.isBound('items')).toBe(true)
    expect(api.getBinding('items')).toBeUndefined()
    expect(api.getBindingInfo('items')).toMatchObject({ model: 'catalog', path: '/Products' })

    api.setModel(model, 'catalog')
    await nextTick()
    expect(api.getBinding('items')).toBeDefined()
    expect(api.getItems()).toEqual([
      { key: 'P-1', text: 'Phone', additionalText: 'Each', disabled: false },
      { key: 'P-2', text: 'Tablet', additionalText: 'Box', disabled: true },
    ])
    expect(wrapper.get('.sapMSltLabel').text()).toBe('Phone')

    model.setProperty('/Products/0/Name', 'Updated Phone')
    await nextTick()
    expect(api.getItems()[0]).toMatchObject({ key: 'P-1', text: 'Updated Phone' })
    expect(wrapper.get('.sapMSltLabel').text()).toBe('Updated Phone')

    expect(api.unbindItems().isBound('items')).toBe(false)
    expect(api.getItems()).toEqual([])

    api.setModel(model)
      .bindItems('/Products', { key: '{ID}', text: '{Name}' }, [{ path: 'Name' }])
    expect(api.getBindingInfo('items')?.sorter).toEqual([{ path: 'Name' }])
    expect(api.getItems().map(item => typeof item === 'string' ? item : item.key)).toEqual(['P-2', 'P-1'])
    api.unbindItems()

    api.bindItems({
      path: '/Products',
      startIndex: 1,
      length: 1,
      template: { key: '{ID}', text: '{Name}' },
    })
    expect(api.getBindingInfo('items')).toMatchObject({ startIndex: 1, length: 1 })
    expect(api.getItems()).toEqual([{ key: 'P-2', text: 'Tablet' }])
    api.unbindItems()

    api.bindItems({
      path: '/Products',
      filters: [{ path: 'Name', operator: 'EQ', value1: 'Tablet' }],
      boundFilters: [{ path: 'ID', operator: 'EQ', value1: 'P-2' }],
      template: { key: '{ID}', text: '{Name}' },
    })
    expect(api.getItems()).toEqual([{ key: 'P-2', text: 'Tablet' }])
    const jsonBinding = api.getBinding('items') as unknown as { filter: (filters: unknown, filterType: string) => unknown }
    jsonBinding.filter([{ path: 'Name', operator: 'EQ', value1: 'Phone' }], 'Application')
    expect(api.getItems()).toEqual([])
    api.unbindItems()

    api.bindItems({
      path: '/Products',
      sorter: [{ path: 'Name' }],
      template: { key: '{ID}', text: '{Name}' },
    })
    expect(api.getBindingInfo('items')?.sorter).toEqual([{ path: 'Name' }])
    expect(api.getItems().map(item => typeof item === 'string' ? item : item.key)).toEqual(['P-2', 'P-1'])
    api.unbindItems()
  })

  it('retargets relative JSON item bindings when the binding context changes', () => {
    wrapper = mount(Ui5Select)
    const api = wrapper.vm as unknown as Ui5SelectPublicApi
    const model = new JsonModel({
      Groups: [
        { Categories: [{ ID: 'C-1', Name: 'Accessories' }] },
        { Categories: [{ ID: 'C-2', Name: 'Audio' }] },
      ],
    })

    api.setModel(model)
      .setBindingContext(model.getContext('/Groups/0'))
      .bindItems('Categories', { key: '{ID}', text: '{Name}' })

    expect(api.getItems()).toEqual([{ key: 'C-1', text: 'Accessories' }])

    api.setBindingContext(model.getContext('/Groups/1'))

    expect(api.getItems()).toEqual([{ key: 'C-2', text: 'Audio' }])
    api.unbindItems()
  })

  it('binds the selectedKey property two-way to a named JSON model', async () => {
    wrapper = mount(Ui5Select, { props: { items: [{ key: 'a', text: 'Alpha' }, { key: 'b', text: 'Beta' }] } })
    const api = wrapper.vm as unknown as Ui5SelectPublicApi
    const model = new JsonModel({ Selection: { Key: 'a' } })

    api.bindProperty('selectedKey', { model: 'state', path: '/Selection/Key' })
    api.setModel(model, 'state')
    await nextTick()
    expect(api.getSelectedKey()).toBe('a')
    expect(api.getBinding('selectedKey')).toBeDefined()

    model.setProperty('/Selection/Key', 'b')
    await nextTick()
    expect(api.getSelectedKey()).toBe('b')
    expect(wrapper.get('.sapMSltLabel').text()).toBe('Beta')

    api.setSelectedKey('a')
    await nextTick()
    expect(model.getProperty('/Selection/Key')).toBe('a')

    api.unbindProperty('selectedKey')
    expect(api.isBound('selectedKey')).toBe(false)
  })

  it('subscribes to external property binding changes and forwards binding options', async () => {
    wrapper = mount(Ui5Select, { props: { items: [{ key: 'a', text: 'Alpha' }, { key: 'b', text: 'Beta' }] } })
    const api = wrapper.vm as unknown as Ui5SelectPublicApi
    let value = 'a'
    let changeHandler: (() => void) | undefined
    const bindingType = { name: 'string-type' }
    const binding = {
      getValue: () => value,
      setValue: vi.fn((nextValue: unknown) => { value = String(nextValue) }),
      attachChange: vi.fn((handler: () => void) => { changeHandler = handler }),
      detachChange: vi.fn((handler: () => void) => {
        if (changeHandler === handler)
          changeHandler = undefined
      }),
      destroy: vi.fn(),
    }
    const model = { bindProperty: vi.fn(() => binding) }
    api.bindProperty('selectedKey', {
      model: 'external',
      path: '/SelectedKey',
      mode: 'TwoWay',
      type: bindingType as never,
      internalType: 'string',
      parameters: { groupId: 'updates' },
    })
    api.setModel(model as never, 'external')
    await nextTick()

    expect(api.getSelectedKey()).toBe('a')
    expect(model.bindProperty).toHaveBeenCalledWith('/SelectedKey', undefined, {
      groupId: 'updates',
      mode: 'TwoWay',
      type: bindingType,
      internalType: 'string',
    })
    expect(binding.attachChange).toHaveBeenCalledOnce()

    value = 'b'
    changeHandler?.()
    await nextTick()
    expect(api.getSelectedKey()).toBe('b')
    expect(wrapper.get('.sapMSltLabel').text()).toBe('Beta')

    api.setSelectedKey('a')
    expect(binding.setValue).toHaveBeenCalledWith('a')
    const attachedHandler = binding.attachChange.mock.calls[0]?.[0]
    api.unbindProperty('selectedKey')
    expect(binding.detachChange).toHaveBeenCalledWith(attachedHandler)
    expect(binding.destroy).toHaveBeenCalledOnce()
  })

  it.each([
    {
      name: 'OData V2',
      protocol: '2.0' as const,
      path: '/Products(\'V2-1\')',
      entity: { ID: 'V2-1', SelectedKey: 'before' },
    },
    {
      name: 'OData V4 active',
      protocol: '4.0' as const,
      path: '/Products(ID=1,IsActiveEntity=true)',
      entity: { ID: 1, IsActiveEntity: true, SelectedKey: 'before' },
    },
    {
      name: 'OData V4 draft',
      protocol: '4.0' as const,
      path: '/Products(ID=1,IsActiveEntity=false)',
      entity: { ID: 1, IsActiveEntity: false, SelectedKey: 'before' },
    },
  ])('binds selectedKey two-way to $name entity properties', async ({ protocol, path, entity }) => {
    const requests: Array<{ url: URL, method: string, body?: string }> = []
    const fetcher = async (input: RequestInfo | URL, init: RequestInit = {}) => {
      requests.push({
        url: new URL(input.toString()),
        method: init.method ?? 'GET',
        ...(typeof init.body === 'string' ? { body: init.body } : {}),
      })
      return new Response(null, { status: 204 })
    }
    const model = protocol === '2.0'
      ? createODataV2Model({ serviceUrl: 'https://example.test/odata', csrfToken: 'test-token', useBatch: false, fetch: fetcher })
      : createODataV4Model({ serviceUrl: 'https://example.test/odata', csrfToken: 'test-token', updateGroupId: '$direct', fetch: fetcher })
    const context = model.createContext(path, entity)
    wrapper = mount(Ui5Select, { props: { items: [{ key: 'before', text: 'Before' }, { key: 'after', text: 'After' }] } })
    const api = wrapper.vm as unknown as Ui5SelectPublicApi
    const type = protocol === '2.0' ? createODataV2PropertyType('Edm.String') : createODataV4PropertyType('Edm.String')

    api.setModel(model, 'service')
      .setBindingContext(context, 'service')
      .bindProperty('selectedKey', { model: 'service', path: 'SelectedKey', mode: 'TwoWay', type })
    await nextTick()
    expect(api.getSelectedKey()).toBe('before')

    api.setSelectedKey('after')
    await vi.waitFor(() => expect(requests).toHaveLength(1))
    expect(context.getProperty('SelectedKey')).toBe('after')
    expect(requests[0]?.url.pathname).toBe(`/odata${path}`)
    expect(requests[0]?.method).toBe(protocol === '2.0' ? 'MERGE' : 'PATCH')
    expect(JSON.parse(requests[0]?.body ?? '{}')).toEqual({ SelectedKey: 'after' })

    api.unbindProperty('selectedKey')
    wrapper.unmount()
    wrapper = undefined
  })

  it('binds and unbinds a JSON object context through the inherited ManagedObject API', () => {
    wrapper = mount(Ui5Select)
    const api = wrapper.vm as unknown as Ui5SelectPublicApi
    const model = new JsonModel({ Groups: [{ Name: 'Hardware' }] })

    api.setModel(model, 'catalog').bindObject({ model: 'catalog', path: '/Groups/0' })
    expect(api.isBound('items')).toBe(false)
    expect(api.getBindingContextPath('catalog')).toBe('/Groups/0')
    expect(api.getBindingContext('catalog')?.getObject?.()).toEqual({ Name: 'Hardware' })
    expect(api.getObjectBinding('catalog')?.getBoundContext?.()).toBe(api.getBindingContext('catalog'))

    api.unbindElement('catalog')
    expect(api.getBindingContext('catalog')).toBeUndefined()
    expect(api.getObjectBinding('catalog')).toBeUndefined()
  })

  it('activates a JSON object binding when its model is assigned after bindObject', () => {
    wrapper = mount(Ui5Select)
    const api = wrapper.vm as unknown as Ui5SelectPublicApi

    api.bindObject({ model: 'catalog', path: '/Groups/0' })
    expect(api.getBindingContext('catalog')?.getObject?.()).toBeUndefined()

    api.setModel(new JsonModel({ Groups: [{ Name: 'Hardware' }] }), 'catalog')

    expect(api.getBindingContextPath('catalog')).toBe('/Groups/0')
    expect(api.getBindingContext('catalog')?.getObject?.()).toEqual({ Name: 'Hardware' })
  })

  it.each([
    { protocol: '2.0' as const, createModel: createODataV2Model, response: (id: string) => ({ d: { ID: id, Name: `Product ${id}` } }) },
    { protocol: '4.0' as const, createModel: createODataV4Model, response: (id: string) => ({ ID: id, Name: `Product ${id}` }) },
  ])('rebinds a relative OData $protocol object binding when its context changes', async ({ createModel, response }) => {
    const requestedUrls: string[] = []
    const model = createModel({
      serviceUrl: 'https://example.test/odata/',
      fetch: vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input)
        requestedUrls.push(url)
        const id = url.includes('Products(\'P-2\')') ? 'P-2' : 'P-1'
        return new Response(JSON.stringify(response(id)), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      }),
    })
    const makeContext = (id: string) => new ODataContext(`/Products('${id}')`, { ID: id })
    let inheritedContext: Ui5ModelContext | undefined
    const Parent = defineComponent({
      setup(_, { slots }) {
        inheritedContext = provideUi5Models({ catalog: model })
        inheritedContext.setBindingContext(makeContext('P-1'), 'catalog')
        return () => h('div', slots.default?.())
      },
    })
    wrapper = mount(Parent, { slots: { default: () => h(Ui5Select) } })
    const api = wrapper.findComponent(Ui5Select).vm as unknown as Ui5SelectPublicApi

    api.bindObject({ model: 'catalog', path: 'Details' })

    await vi.waitFor(() => expect(api.getBindingContext('catalog')?.getObject?.()).toMatchObject({ ID: 'P-1' }))
    expect(requestedUrls.some(url => url.includes('Products(\'P-1\')/Details'))).toBe(true)

    inheritedContext?.setBindingContext(makeContext('P-2'), 'catalog')

    await vi.waitFor(() => expect(api.getBindingContext('catalog')?.getObject?.()).toMatchObject({ ID: 'P-2' }))
    expect(requestedUrls.some(url => url.includes('Products(\'P-2\')/Details'))).toBe(true)
    expect((api.getObjectBinding('catalog')?.getBoundContext?.() as ODataContext | undefined)?.getPath()).toBe('Products(\'P-2\')/Details')
  })

  it('loads bound Select items from OData V2 and V4 models', async () => {
    const cases = [
      {
        createModel: createODataV2Model,
        payload: { d: { results: [{ ID: 'V2-1', Name: 'V2 Phone' }], __count: '1' } },
      },
      {
        createModel: createODataV4Model,
        payload: { 'value': [{ ID: 'V4-1', Name: 'V4 Tablet' }], '@odata.count': 1 },
      },
    ]

    for (const { createModel, payload } of cases) {
      let requestedUrl = ''
      const model = createModel({
        serviceUrl: 'https://example.test/odata/',
        fetch: vi.fn(async (input: RequestInfo | URL) => {
          requestedUrl = String(input)
          return new Response(JSON.stringify(payload), {
            status: 200,
            headers: { 'Content-Type': 'application/json' },
          })
        }),
      })
      wrapper = mount(Ui5Select)
      const api = wrapper.vm as unknown as Ui5SelectPublicApi

      api.bindItems({
        model: 'service',
        path: '/Products',
        startIndex: 3,
        length: 4,
        parameters: { pageSize: 10 },
        template: { key: '{ID}', text: '{Name}' },
      })
      api.setModel(model, 'service')

      await vi.waitFor(() => expect(api.getItems()).toHaveLength(1))
      expect(api.getItems()[0]).toMatchObject({
        key: payload.d?.results?.[0]?.ID ?? payload.value?.[0]?.ID,
        text: payload.d?.results?.[0]?.Name ?? payload.value?.[0]?.Name,
      })
      expect(new URL(requestedUrl).searchParams.get('$skip')).toBe('3')
      expect(new URL(requestedUrl).searchParams.get('$top')).toBe('4')
      wrapper.unmount()
      wrapper = undefined
    }
  })

  it('resolves and retargets a relative OData item binding from its context', async () => {
    const cases = [
      { createModel: createODataV2Model, version: '2.0' },
      { createModel: createODataV4Model, version: '4.0' },
    ] as const

    for (const { createModel, version } of cases) {
      let requestedUrl = ''
      const categoryRequests: string[] = []
      const fetch = vi.fn(async (input: RequestInfo | URL) => {
        requestedUrl = String(input)
        if (requestedUrl.includes('Categories'))
          categoryRequests.push(requestedUrl)
        const id = requestedUrl.includes('P-2') ? 'C-2' : 'C-1'
        const name = id === 'C-2' ? 'Audio' : 'Accessories'
        const product = { ID: id, Name: name }
        const payload = version === '2.0'
          ? { d: { results: [product], __count: '1' } }
          : { 'value': [product], '@odata.count': 1 }
        return new Response(JSON.stringify(payload), {
          status: 200,
          headers: { 'Content-Type': 'application/json' },
        })
      })
      const model = createModel({ serviceUrl: 'https://example.test/odata/', fetch })
      wrapper = mount(Ui5Select)
      const api = wrapper.vm as unknown as Ui5SelectPublicApi
      const makeContext = (id: string) => new ODataContext(`/Products('${id}')`, { ID: id })

      api.setModel(model, 'catalog')
        .bindItems({
          model: 'catalog',
          path: 'Categories',
          sorter: [{ path: 'Name', descending: true }],
          filters: [{ path: 'Name', operator: 'EQ', value1: 'Accessories' }],
          boundFilters: [{ path: 'ID', operator: 'EQ', value1: 'C-1' }],
          template: { key: '{ID}', text: '{Name}' },
        })
      expect(api.isBound('items')).toBe(true)
      expect(api.getBinding('items')).toBeUndefined()

      api.setBindingContext(makeContext('P-1'), 'catalog')

      await vi.waitFor(() => expect(api.getItems()).toEqual([{ key: 'C-1', text: 'Accessories' }]))
      expect(requestedUrl).toContain('Products(\'P-1\')/Categories')
      expect(new URL(requestedUrl).searchParams.get('$orderby')).toBe('Name desc')
      expect(new URL(requestedUrl).searchParams.get('$filter')).toContain('Name eq \'Accessories\'')
      expect(new URL(requestedUrl).searchParams.get('$filter')).toContain('ID eq \'C-1\'')

      api.setBindingContext(makeContext('P-2'), 'catalog')

      await vi.waitFor(() => expect(api.getItems()).toEqual([{ key: 'C-2', text: 'Audio' }]))
      expect(requestedUrl).toContain('Products(\'P-2\')/Categories')
      expect(new URL(requestedUrl).searchParams.get('$orderby')).toBe('Name desc')
      expect(new URL(requestedUrl).searchParams.get('$filter')).toContain('Name eq \'Accessories\'')
      expect(new URL(requestedUrl).searchParams.get('$filter')).toContain('ID eq \'C-1\'')
      expect(categoryRequests.some(url => url.includes('Products(\'P-1\')/Categories'))).toBe(true)
      expect(categoryRequests.some(url => url.includes('Products(\'P-2\')/Categories'))).toBe(true)

      const listBinding = api.getBinding('items') as unknown as { filter: (filters: unknown, filterType: string) => Promise<unknown> }
      await listBinding.filter([{ path: 'Name', operator: 'EQ', value1: 'Filtered' }], 'Application')
      const combinedFilter = new URL(requestedUrl).searchParams.get('$filter') ?? ''
      expect(combinedFilter).toContain('Name eq \'Filtered\'')
      expect(combinedFilter).toContain('ID eq \'C-1\'')
      wrapper.unmount()
      wrapper = undefined
    }
  })

  it('exposes inherited ManagedObject property access for Select metadata properties', async () => {
    wrapper = mount(Ui5Select, {
      props: {
        items: [{ key: 'a', text: 'Option A' }, { key: 'b', text: 'Option B' }],
        modelValue: 'a',
      },
    })
    const api = wrapper.vm as unknown as Ui5SelectPublicApi

    expect(api.getProperty('selectedKey')).toBe('a')
    expect(api.getProperty('selectedItemId')).toBe('')
    expect(api.getProperty('enabled')).toBe(true)
    expect(api.getProperty('width')).toBe('auto')

    expect(api.setProperty('selectedKey', 'b').getId()).toBe(api.getId())
    await nextTick()
    expect(api.getSelectedKey()).toBe('b')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['b'])

    expect(api.setProperty('required', true).getId()).toBe(api.getId())
    await nextTick()
    expect(api.getProperty('required')).toBe(true)
    expect(wrapper.get('.sapMSlt').attributes('aria-required')).toBe('true')
    expect(wrapper.emitted('update:required')?.at(-1)).toEqual([true])
  })

  it('adds and removes inherited Control style classes without changing SAP classes', async () => {
    wrapper = mount(Ui5Select)
    const api = wrapper.vm as unknown as Ui5SelectPublicApi
    const root = wrapper.get('.sapMSlt')

    expect(api.addStyleClass('sample-select compact-look').getId()).toBe(api.getId())
    await nextTick()
    expect(api.hasStyleClass('sample-select compact-look')).toBe(true)
    expect(root.classes()).toContain('sample-select')
    expect(root.classes()).toContain('compact-look')

    api.toggleStyleClass('sample-select')
    api.toggleStyleClass('wide-look', true)
    await nextTick()
    expect(api.hasStyleClass('sample-select')).toBe(false)
    expect(api.hasStyleClass('wide-look')).toBe(true)

    api.removeStyleClass('compact-look wide-look')
    api.removeStyleClass('sapMSlt')
    await nextTick()
    expect(api.hasStyleClass('compact-look wide-look')).toBe(false)
    expect(root.classes()).not.toContain('wide-look')
    expect(root.classes()).toContain('sapMSlt')

    api.addStyleClass('quote" rejected')
    await nextTick()
    expect(api.hasStyleClass('rejected')).toBe(false)
  })

  it('preserves consumer class and inline style overrides alongside SAP width styles', () => {
    wrapper = mount(Ui5Select, {
      props: { width: '18rem', maxWidth: '24rem' },
      attrs: {
        class: 'tw-rounded-md consumer-select',
        style: 'outline: 2px solid rgb(255, 0, 0); color: rgb(1, 2, 3)',
      },
    })
    const root = wrapper.get('.sapMSlt')
    const style = (root.element as HTMLElement).style

    expect(root.classes()).toContain('tw-rounded-md')
    expect(root.classes()).toContain('consumer-select')
    expect(style.width).toBe('18rem')
    expect(style.maxWidth).toBe('24rem')
    expect(style.outline).toBe('2px solid rgb(255, 0, 0)')
    expect(style.color).toBe('rgb(1, 2, 3)')
  })

  it('exposes SAP property getters and chainable setters with Vue update events', async () => {
    wrapper = mount(Ui5Select, { props: { modelValue: 'a', items: [{ key: 'a', text: 'Option A' }] } })
    const api = wrapper.vm as unknown as Ui5SelectPublicApi

    expect(api.getWidth()).toBe('auto')
    expect(api.getMaxWidth()).toBe('100%')

    function setAndAssert<Property extends keyof Ui5SelectPropertyValues>(
      property: Property,
      getter: () => Ui5SelectPropertyValues[Property],
      setter: (value: Ui5SelectPropertyValues[Property]) => Ui5SelectPublicApi,
      value: Ui5SelectPropertyValues[Property],
    ) {
      expect(setter(value).getId()).toBe(api.getId())
      expect(getter()).toBe(value)
      expect(wrapper?.emitted(`update:${property}`)?.at(-1)).toEqual([value])
    }

    setAndAssert('name', api.getName, api.setName, 'selection')
    setAndAssert('enabled', api.getEnabled, api.setEnabled, false)
    setAndAssert('editable', api.getEditable, api.setEditable, false)
    setAndAssert('width', api.getWidth, api.setWidth, '18rem')
    setAndAssert('maxWidth', api.getMaxWidth, api.setMaxWidth, '24rem')
    setAndAssert('icon', api.getIcon, api.setIcon, 'sap-icon://search')
    setAndAssert('tooltip', api.getTooltip, api.setTooltip, 'Search')
    setAndAssert('type', api.getType, api.setType, 'IconOnly')
    setAndAssert('autoAdjustWidth', api.getAutoAdjustWidth, api.setAutoAdjustWidth, true)
    setAndAssert('textAlign', api.getTextAlign, api.setTextAlign, 'End')
    setAndAssert('textDirection', api.getTextDirection, api.setTextDirection, 'RTL')
    setAndAssert('valueState', api.getValueState, api.setValueState, 'Error')
    setAndAssert('valueStateText', api.getValueStateText, api.setValueStateText, 'Invalid value')
    setAndAssert('showSecondaryValues', api.getShowSecondaryValues, api.setShowSecondaryValues, true)
    setAndAssert('resetOnMissingKey', api.getResetOnMissingKey, api.setResetOnMissingKey, true)
    setAndAssert('forceSelection', api.getForceSelection, api.setForceSelection, false)
    setAndAssert('wrapItemsText', api.getWrapItemsText, api.setWrapItemsText, true)
    setAndAssert('columnRatio', api.getColumnRatio, api.setColumnRatio, '1:1')
    setAndAssert('required', api.getRequired, api.setRequired, true)
    setAndAssert('twoColumnSeparator', api.getTwoColumnSeparator, api.setTwoColumnSeparator, 'VerticalLine')

    api.setAutoAdjustWidth(false)
    api.setType('Default')
    await nextTick()
    expect(wrapper.get('.sapMSlt').attributes('tabindex')).toBe('-1')
    expect(wrapper.get('.sapMSlt').attributes('aria-required')).toBe('true')
    expect(wrapper.get('.sapMSlt').attributes('style')).toContain('width: 18rem')
    expect(wrapper.get('.sapMSltLabel').attributes('dir')).toBe('rtl')
  })

  it('exposes overflow toolbar configuration and restores the Select type after overflow', async () => {
    wrapper = mount(Ui5Select)
    const api = wrapper.vm as unknown as Ui5SelectPublicApi

    api.setType('IconOnly')
    api.setAutoAdjustWidth(true)
    const autoWidthConfig = api.getOverflowToolbarConfig()
    expect(autoWidthConfig).toMatchObject({
      canOverflow: true,
      autoCloseEvents: ['change'],
      invalidationEvents: ['_itemTextChange'],
      propsUnrelatedToSize: ['enabled', 'selectedKey'],
    })

    autoWidthConfig.onBeforeEnterOverflow(api)
    await nextTick()
    expect(api.getType()).toBe('Default')
    expect(wrapper.get('.sapMSlt').classes()).toContain('sapMSltDefault')
    expect(wrapper.get('.sapMSlt').attributes('role')).toBe('combobox')
    expect(api.getOverflowToolbarConfig().propsUnrelatedToSize).toEqual(['enabled', 'selectedKey', 'selectedItemId'])
    autoWidthConfig.onAfterExitOverflow(api)
    await nextTick()
    expect(api.getType()).toBe('IconOnly')
    expect(wrapper.get('.sapMSlt').classes()).toContain('sapMSltIconOnly')
    expect(wrapper.get('.sapMSlt').attributes('role')).toBe('button')
    expect(api.getOverflowToolbarConfig().propsUnrelatedToSize).toEqual(['enabled', 'selectedKey'])

    api.setAutoAdjustWidth(false)
    expect(api.getOverflowToolbarConfig().propsUnrelatedToSize).toEqual(['enabled', 'selectedKey', 'selectedItemId'])
  })

  it('selects the first enabled item when forceSelection is enabled and no key is provided', async () => {
    Element.prototype.scrollIntoView = vi.fn()
    wrapper = mount(Ui5Select, {
      props: {
        items: [
          { key: 'disabled', text: 'Disabled', disabled: true },
          { key: 'first', text: 'First enabled' },
          { key: 'second', text: 'Second' },
        ],
      },
    })

    expect(wrapper.get('.sapMSltLabel').text()).toBe('First enabled')
    await wrapper.get('[role="combobox"]').trigger('click')
    await nextTick()
    expect(document.body.querySelector('[role="option"][aria-selected="true"]')?.textContent).toContain('First enabled')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  })

  it('allows an empty selection when forceSelection is disabled', async () => {
    Element.prototype.scrollIntoView = vi.fn()
    wrapper = mount(Ui5Select, {
      props: {
        forceSelection: false,
        items: [{ key: 'first', text: 'First' }],
      },
    })

    expect(wrapper.get('.sapMSltLabel').text()).toBe('')
    await wrapper.get('[role="combobox"]').trigger('click')
    await nextTick()
    expect(document.body.querySelector('[role="option"][aria-selected="true"]')).toBeNull()
    expect(wrapper.get('[role="combobox"]').attributes('aria-activedescendant')).toMatch(/option-0$/)
  })

  it('selects by selectedItemId and restores the item id when Escape cancels navigation', async () => {
    Element.prototype.scrollIntoView = vi.fn()
    wrapper = mount(Ui5Select, {
      attachTo: document.body,
      props: {
        modelValue: 'a',
        selectedItemId: 'item-a',
        items: [
          { id: 'item-a', key: 'a', text: 'Option A' },
          { id: 'item-b', key: 'b', text: 'Option B' },
        ],
      },
    })

    const combobox = wrapper.get('[role="combobox"]')
    expect(combobox.get('.sapMSltLabel').text()).toBe('Option A')
    ;(combobox.element as HTMLElement).focus()
    await combobox.trigger('keydown', { key: 'ArrowDown' })
    expect(combobox.get('.sapMSltLabel').text()).toBe('Option B')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['b'])
    expect(wrapper.emitted('update:selectedItemId')?.at(-1)).toEqual(['item-b'])

    await combobox.trigger('keydown', { key: 'Escape' })
    expect(combobox.get('.sapMSltLabel').text()).toBe('Option A')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['a'])
    expect(wrapper.emitted('update:selectedItemId')?.at(-1)).toEqual(['item-a'])
  })

  it('updates the selection when the selectedItemId prop changes', async () => {
    wrapper = mount(Ui5Select, {
      props: {
        selectedItemId: 'item-a',
        items: [
          { id: 'item-a', key: 'a', text: 'Option A' },
          { id: 'item-b', key: 'b', text: 'Option B' },
        ],
      },
    })

    await wrapper.setProps({ selectedItemId: 'item-b' })
    expect(wrapper.get('.sapMSltLabel').text()).toBe('Option B')
  })

  it('exposes SAP selection, item lookup, and picker methods through the Vue ref', async () => {
    Element.prototype.scrollIntoView = vi.fn()
    const items = [
      { id: 'item-a', key: 'a', text: 'Option A' },
      { id: 'item-b', key: 'b', text: 'Option B' },
      { id: 'item-disabled', key: 'disabled', text: 'Disabled', disabled: true },
    ]
    wrapper = mount(Ui5Select, { attachTo: document.body, props: { modelValue: 'a', items } })
    const api = wrapper.vm as unknown as Ui5SelectPublicApi

    expect(api.getItems()).toEqual(items)
    expect(api.hasContent()).toBe(true)
    expect(api.getItemAt(1)).toEqual(items[1])
    expect(api.getItemByKey('b')).toEqual(items[1])
    expect(api.findItem('text', 'Option B')).toEqual(items[1])
    expect(api.findItem('id', 'item-a')).toEqual(items[0])
    expect(api.findItem('key', 'missing')).toBeNull()
    expect(api.getFirstItem()).toEqual(items[0])
    expect(api.getLastItem()).toEqual(items[2])
    expect(api.getEnabledItems()).toEqual(items.slice(0, 2))
    expect(api.searchNextItemByText('O')).toEqual(items[1])
    expect(api.searchNextItemByText('Dis')).toBeNull()
    expect(api.searchNextItemByText('option b')).toEqual(items[1])
    expect(api.searchNextItemByText('missing')).toBeNull()
    expect(api.searchNextItemByText('')).toBeNull()
    expect(api.getSelectedItem()).toEqual(items[0])
    expect(api.getSelectedKey()).toBe('a')
    expect(api.getSelectedItemId()).toBe('item-a')
    expect(api.getSelectedIndex()).toBe(0)

    api.setSelectedKey('b')
    await nextTick()
    expect(wrapper.get('.sapMSltLabel').text()).toBe('Option B')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['b'])
    expect(wrapper.emitted('update:selectedItemId')?.at(-1)).toEqual(['item-b'])

    api.setSelectedItemId('item-a')
    await nextTick()
    expect(api.getSelectedItem()).toEqual(items[0])
    api.setSelectedItem('item-b')
    await nextTick()
    expect(api.getSelectedIndex()).toBe(1)
    expect(api.isOpen()).toBe(false)
    api.setSelectedItem(null)
    await nextTick()
    expect(api.getSelectedIndex()).toBe(0)
    api.focus()
    expect(document.activeElement).toBe(wrapper.get('.sapMSlt').element)

    api.open()
    await nextTick()
    expect(api.isOpen()).toBe(true)
    expect(api.toggleOpenState().isOpen()).toBe(false)
    api.toggleOpenState()
    await nextTick()
    expect(api.isOpen()).toBe(true)
    api.close()
    expect(api.isOpen()).toBe(false)
  })

  it('supports inherited Control visibility through props and the ref API', async () => {
    wrapper = mount(Ui5Select, { props: { items: ['Visible', 'Hidden'] } })
    const api = wrapper.vm as unknown as Ui5SelectPublicApi
    const root = wrapper.get('.sapMSlt')

    expect(api.getVisible()).toBe(true)
    expect((root.element as HTMLElement).style.display).not.toBe('none')

    await wrapper.setProps({ visible: false })
    expect((root.element as HTMLElement).style.display).toBe('none')
    expect(api.getProperty('visible')).toBe(false)

    const chainedApi = api.setVisible(true)
    expect(chainedApi.getVisible()).toBe(true)
    await nextTick()
    expect((root.element as HTMLElement).style.display).not.toBe('none')
    expect(wrapper.emitted('update:visible')).toEqual([[true]])

    api.open()
    expect(api.isOpen()).toBe(true)
    api.setVisible(false)
    await nextTick()
    expect(api.isOpen()).toBe(false)
    expect(wrapper.find('.ui5-vue-select-picker').exists()).toBe(false)
    wrapper.unmount()
  })

  it('clears selection through the SAP Select helper without force-selection fallback', async () => {
    wrapper = mount(Ui5Select, {
      props: {
        modelValue: 'a',
        selectedItemId: 'item-a',
        items: [{ id: 'item-a', key: 'a', text: 'Option A' }, { id: 'item-b', key: 'b', text: 'Option B' }],
      },
    })
    const api = wrapper.vm as unknown as Ui5SelectPublicApi

    expect(api.clearSelection().getSelectedKey()).toBe('')
    await nextTick()

    expect(api.getSelectedKey()).toBe('')
    expect(api.getSelectedItemId()).toBe('')
    expect(api.getSelectedItem()).toBeNull()
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual([''])
    expect(wrapper.emitted('update:selectedItemId')?.at(-1)).toEqual([''])
  })

  it('mutates the items aggregation through the Vue ref and emits v-model updates', async () => {
    const initialItems = [
      { id: 'item-a', key: 'a', text: 'Option A' },
      { id: 'item-b', key: 'b', text: 'Option B' },
    ]
    wrapper = mount(Ui5Select, { props: { modelValue: 'a', items: initialItems } })
    const api = wrapper.vm as unknown as Ui5SelectPublicApi
    const itemC = { id: 'item-c', key: 'c', text: 'Option C' }
    const itemD = { id: 'item-d', key: 'd', text: 'Option D' }
    const itemE = { id: 'item-e', key: 'e', text: 'Option E' }

    api.addItem(itemC)
    api.insertItem(itemD, -1)
    api.insertItem(itemE, 100)
    expect(api.getItems()).toEqual([itemD, ...initialItems, itemC, itemE])
    expect(wrapper.emitted('update:items')?.at(-1)).toEqual([[itemD, ...initialItems, itemC, itemE]])

    expect(api.removeItem('item-d')).toEqual(itemD)
    expect(api.removeItem('item-a')).toEqual(initialItems[0])
    await nextTick()
    expect(api.getSelectedItem()).toEqual(initialItems[1])
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['b'])

    const removed = api.removeAllItems()
    expect(removed).toEqual([initialItems[1], itemC, itemE])
    expect(api.getItems()).toEqual([])
    expect(api.hasContent()).toBe(false)
    expect(api.getSelectedIndex()).toBe(-1)
    api.addItem('last')
    expect(api.hasContent()).toBe(true)
    expect(api.destroyItems().getItems()).toEqual([])

    const externallyUpdatedItems = [{ id: 'external', key: 'external', text: 'External option' }]
    await wrapper.setProps({ items: externallyUpdatedItems })
    expect(api.getItems()).toEqual(externallyUpdatedItems)
    expect(wrapper.get('.sapMSltLabel').text()).toBe('External option')
  })

  it('selects the first enabled item when external aggregation updates remove the selection', async () => {
    const items = [
      { id: 'item-a', key: 'a', text: 'Option A' },
      { id: 'item-b', key: 'b', text: 'Option B' },
    ]
    wrapper = mount(Ui5Select, { props: { modelValue: 'a', items } })

    await wrapper.setProps({ items: [
      { id: 'item-disabled', key: 'disabled', text: 'Disabled', disabled: true },
      items[1],
    ] })
    await nextTick()

    expect(wrapper.get('.sapMSltLabel').text()).toBe('Option B')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['b'])
    expect(wrapper.emitted('update:selectedItemId')?.at(-1)).toEqual(['item-b'])
  })

  it('adds non-selectable item group headers to the items aggregation', async () => {
    Element.prototype.scrollIntoView = vi.fn()
    wrapper = mount(Ui5Select, { attachTo: document.body, props: { items: [{ id: 'a', key: 'a', text: 'Option A' }] } })
    const api = wrapper.vm as unknown as Ui5SelectPublicApi

    const group = api.addItemGroup({ text: 'First group' })
    api.addItem({ id: 'b', key: 'b', text: 'Option B' })
    expect(group).toEqual({ id: expect.stringContaining('-group-1'), type: 'Separator', text: 'First group' })
    expect(api.getItems()).toEqual([{ id: 'a', key: 'a', text: 'Option A' }, group, { id: 'b', key: 'b', text: 'Option B' }])
    expect(api.getEnabledItems()).toEqual([{ id: 'a', key: 'a', text: 'Option A' }, group, { id: 'b', key: 'b', text: 'Option B' }])
    expect(api.getSelectableItems()).toEqual([{ id: 'a', key: 'a', text: 'Option A' }, { id: 'b', key: 'b', text: 'Option B' }])

    api.open()
    await nextTick()
    const groupElement = document.body.querySelector<HTMLElement>('[role="group"]')
    expect(groupElement?.textContent).toContain('First group')
    expect(groupElement?.classList.contains('sapMSelectListGroupItem')).toBe(true)
    expect(groupElement?.getAttribute('aria-roledescription')).toBe('Group Header')
    expect(groupElement?.getAttribute('aria-owns')).toContain('option-2')
    expect(document.body.querySelectorAll('[role="option"]')).toHaveLength(2)
    expect(document.body.querySelector('[role="option"][aria-posinset="2"]')?.getAttribute('aria-setsize')).toBe('2')
    expect(wrapper.get('[id$="-groupDesc"]').text()).toBe('2 results are available in 1 groups')
    expect(wrapper.get('.sapMSlt').attributes('aria-describedby')).toContain('-groupDesc')
    await wrapper.get('.sapMSlt').trigger('keydown', { key: 'ArrowDown' })
    expect(wrapper.get('.sapMSlt').attributes('aria-activedescendant')).toContain('option-2')
  })

  it('accepts a pre-created separator header and falls back to the group key', () => {
    wrapper = mount(Ui5Select)
    const api = wrapper.vm as unknown as Ui5SelectPublicApi

    const fallbackHeader = api.addItemGroup({ key: 'ASIA' })
    const suppliedHeader = { id: 'custom-header', type: 'Separator' as const, text: 'Americas' }
    expect(fallbackHeader.text).toBe('ASIA')
    expect(api.addItemGroup({ text: 'ignored' }, suppliedHeader)).toBe(suppliedHeader)
    expect(api.getItems()).toEqual([fallbackHeader, suppliedHeader])
  })

  it('exposes visible/default item and open area helpers', () => {
    const items = [
      { id: 'first', key: 'first', text: 'First' },
      { id: 'disabled', key: 'disabled', text: 'Disabled', disabled: true },
      { id: 'group', type: 'Separator' as const, text: 'More' },
      { id: 'selected', key: 'selected', text: 'Selected' },
    ]
    wrapper = mount(Ui5Select, { props: { modelValue: 'selected', items } })
    const api = wrapper.vm as unknown as Ui5SelectPublicApi
    const openArea = wrapper.get('.sapMSlt').element as HTMLElement

    expect(api.getVisibleItems()).toEqual(items)
    expect(api.getDefaultSelectedItem()).toEqual(items[0])
    expect(api.isItemSelected(items[3]!)).toBe(true)
    expect(api.isItemSelected(items[0]!)).toBe(false)
    expect(api.isItemSelected(items[2]!)).toBe(false)
    expect(api.getOpenArea()).toBe(openArea)
    expect(api.isOpenArea(wrapper.get('.sapMSltLabel').element as HTMLElement)).toBe(true)
    expect(api.isOpenArea(document.body)).toBe(false)
    expect(api.getFormFormattedValue()).toBe('Selected')
    expect(api.getFormValueProperty()).toBe('selectedKey')
    expect(api.getFormObservingProperties()).toEqual(['selectedKey'])
    expect(api.getFormRenderAsControl()).toBe(false)
    expect(api.hasLabelableHTMLElement()).toBe(true)
  })

  it('exposes its DOM refs and associated labels through the Vue ref', () => {
    const ariaLabel = document.createElement('span')
    ariaLabel.className = 'ui5-select-test-label'
    ariaLabel.id = 'select-aria-label'
    const htmlLabel = document.createElement('label')
    htmlLabel.className = 'ui5-select-test-label'
    htmlLabel.htmlFor = 'select-with-label'
    document.body.append(ariaLabel, htmlLabel)
    wrapper = mount(Ui5Select, {
      attachTo: document.body,
      props: { id: 'select-with-label', ariaLabelledBy: ['select-aria-label'] },
    })
    const api = wrapper.vm as unknown as Ui5SelectPublicApi
    const root = wrapper.get('.sapMSlt').element

    expect(api.getId()).toBe('select-with-label')
    expect(api.getIdForLabel()).toBe('select-with-label')
    expect(api.getDomRef()).toBe(root)
    expect(api.getFocusDomRef()).toBe(root)
    expect(api.getPopupAnchorDomRef()).toBe(root)
    expect(api.getDomRefForValueStateMessage()).toBe(root)
    expect(api.getLabels()).toEqual([ariaLabel, htmlLabel])
  })

  it('manages the inherited ariaLabelledBy association through the Vue ref', async () => {
    wrapper = mount(Ui5Select, { props: { ariaLabelledBy: ['first-label'] } })
    const api = wrapper.vm as unknown as Ui5SelectPublicApi
    const associatedControl = { getId: () => 'second-label' }

    expect(api.getAriaLabelledBy()).toEqual(['first-label'])
    expect(api.addAriaLabelledBy(associatedControl).getId()).toBe(api.getId())
    api.addAriaLabelledBy('second-label')
    await nextTick()
    expect(api.getAriaLabelledBy()).toEqual(['first-label', 'second-label'])
    expect(wrapper.get('.sapMSlt').attributes('aria-labelledby')).toBe('first-label second-label')

    expect(api.removeAriaLabelledBy(associatedControl)).toBe('second-label')
    expect(api.removeAriaLabelledBy('missing-label')).toBeNull()
    api.addAriaLabelledBy('third-label')
    expect(api.removeAriaLabelledBy(1)).toBe('third-label')
    expect(api.removeAllAriaLabelledBy()).toEqual(['first-label'])
    await nextTick()
    expect(api.getAriaLabelledBy()).toEqual([])
    expect(wrapper.get('.sapMSlt').attributes('aria-labelledby')).toBeUndefined()
  })

  it('supports inherited field groups and validates groups left on focusout', async () => {
    wrapper = mount(Ui5Select, { props: { fieldGroupIds: ['customer', 'address'] } })
    const api = wrapper.vm as unknown as Ui5SelectPublicApi
    const validateHandler = vi.fn()
    api.attachValidateFieldGroup(validateHandler)

    expect(api.getFieldGroupIds()).toEqual(['customer', 'address'])
    expect(api.checkFieldGroupIds()).toBe(true)
    expect(api.checkFieldGroupIds('customer,address')).toBe(true)
    expect(api.checkFieldGroupIds('')).toBe(true)
    expect(api.checkFieldGroupIds([])).toBe(true)
    expect(api.checkFieldGroupIds('customer, address')).toBe(false)
    expect(api.checkFieldGroupIds(['customer', 'missing'])).toBe(false)
    expect(api.getControlsByFieldGroupId(['customer'])).toEqual([])
    expect(api.setFieldGroupIds(['customer', 'contact']).getId()).toBe(api.getId())
    await nextTick()
    expect(api.getFieldGroupIds()).toEqual(['customer', 'contact'])
    expect(wrapper.get('.sapMSlt').attributes('data-ui5-field-group-ids')).toBe('customer,contact')

    api.triggerValidateFieldGroup(['manual'])
    expect(validateHandler.mock.calls[0]?.[0].getParameter('fieldGroupIds')).toEqual(['manual'])

    const nextControl = document.createElement('button')
    nextControl.dataset.ui5FieldGroupIds = 'contact,other'
    document.body.append(nextControl)
    wrapper.get('.sapMSlt').element.dispatchEvent(new FocusEvent('blur', { relatedTarget: nextControl }))
    expect(validateHandler.mock.calls[1]?.[0].getParameter('fieldGroupIds')).toEqual(['customer'])
    await wrapper.get('.sapMSlt').trigger('keydown', { key: 'Enter' })
    expect(validateHandler.mock.calls[2]?.[0].getParameter('fieldGroupIds')).toEqual(['customer', 'contact'])
    expect(wrapper.emitted('validateFieldGroup')).toEqual([[['manual']], [['customer']], [['customer', 'contact']]])
    nextControl.remove()
  })

  it('finds descendant controls in dependent aggregations by field group', () => {
    wrapper = mount(Ui5Select)
    const api = wrapper.vm as unknown as Ui5SelectPublicApi
    const createControl = (id: string, groups: string[], children: unknown[] = []) => ({
      getId: () => id,
      isA: (typeName: string) => typeName === 'sap.ui.core.Control',
      checkFieldGroupIds: (value?: string | string[]) => {
        if (value == null)
          return groups.length > 0
        const requested = Array.isArray(value) ? value : value ? value.split(',') : []
        return requested.every(group => groups.includes(group))
      },
      getMetadata: () => ({ getAllAggregations: () => ({ content: { multiple: true } }) }),
      getAggregation: (name: string) => name === 'content' ? children : null,
    })
    const nestedControl = createControl('nested-control', ['sales', 'regional'])
    const dependentControl = createControl('dependent-control', ['sales'], [nestedControl])

    api.addDependent(dependentControl)

    expect(api.getControlsByFieldGroupId()).toEqual([dependentControl, nestedControl])
    expect(api.getControlsByFieldGroupId('sales')).toEqual([dependentControl, nestedControl])
    expect(api.getControlsByFieldGroupId(['regional'])).toEqual([nestedControl])
    expect(api.getControlsByFieldGroupId('missing')).toEqual([])
  })

  it('reports SAP accessibility info for default and IconOnly Select states', async () => {
    Element.prototype.scrollIntoView = vi.fn()
    document.documentElement.lang = 'en'
    wrapper = mount(Ui5Select, {
      props: {
        modelValue: 'a',
        items: [{ key: 'a', text: 'Option A' }],
        required: true,
      },
    })
    const api = wrapper.vm as unknown as Ui5SelectPublicApi

    expect(api.getAccessibilityInfo()).toEqual({
      role: 'combobox',
      focusable: true,
      enabled: true,
      readonly: false,
      type: 'Listbox',
      description: 'Option A Required',
    })

    await wrapper.setProps({ type: 'IconOnly', icon: 'sap-icon://search', tooltip: 'Search' })
    expect(api.getAccessibilityInfo()).toEqual({
      role: 'button',
      focusable: true,
      enabled: true,
      readonly: undefined,
      type: 'Button',
      description: 'Search Required',
    })
    api.open()
    expect(api.getAccessibilityInfo().role).toBe('combobox')
  })

  it('inherits required accessibility state from its associated label and observes label changes', async () => {
    Element.prototype.scrollIntoView = vi.fn()
    const label = document.createElement('label')
    label.htmlFor = 'label-required-select'
    label.classList.add('sapMLabelRequired')
    label.textContent = 'Category'
    document.body.append(label)
    wrapper = mount(Ui5Select, {
      attachTo: document.body,
      props: {
        id: 'label-required-select',
        modelValue: 'a',
        items: [{ key: 'a', text: 'Option A' }],
      },
    })
    const api = wrapper.vm as unknown as Ui5SelectPublicApi
    await nextTick()

    expect(wrapper.get('.sapMSlt').attributes('aria-required')).toBe('true')
    expect(api.getAccessibilityInfo().description).toBe('Option A Required')

    label.classList.remove('sapMLabelRequired')
    await new Promise(resolve => setTimeout(resolve, 0))
    await nextTick()
    expect(wrapper.get('.sapMSlt').attributes('aria-required')).toBeUndefined()
    expect(api.getAccessibilityInfo().description).toBe('Option A')

    label.setAttribute('aria-required', 'true')
    await new Promise(resolve => setTimeout(resolve, 0))
    await nextTick()
    expect(wrapper.get('.sapMSlt').attributes('aria-required')).toBe('true')
    expect(api.getAccessibilityInfo().description).toBe('Option A Required')

    wrapper.unmount()
    label.remove()
  })

  it('selects and returns the next selectable item, skipping disabled items and separators', () => {
    const items = [
      { id: 'first', key: 'first', text: 'First' },
      { id: 'disabled', key: 'disabled', text: 'Disabled', disabled: true },
      { id: 'group', type: 'Separator' as const, text: 'More' },
      { id: 'next', key: 'next', text: 'Next' },
    ]
    wrapper = mount(Ui5Select, { props: { modelValue: 'first', items } })
    const api = wrapper.vm as unknown as Ui5SelectPublicApi

    expect(api.selectNextSelectableItem()).toEqual(items[3])
    expect(api.getSelectedItem()).toEqual(items[3])
    expect(wrapper.emitted('liveChange')).toEqual([[{ id: 'next', key: 'next', text: 'Next' }]])
    expect(api.selectNextSelectableItem()).toBeUndefined()
  })

  it('starts at the first selectable item when the current item is disabled', () => {
    const items = [
      { id: 'first', key: 'first', text: 'First' },
      { id: 'disabled', key: 'disabled', text: 'Disabled', disabled: true },
      { id: 'last', key: 'last', text: 'Last' },
    ]
    wrapper = mount(Ui5Select, { props: { modelValue: 'disabled', items } })
    const api = wrapper.vm as unknown as Ui5SelectPublicApi

    expect(api.selectNextSelectableItem()).toEqual(items[0])
    expect(api.getSelectedItem()).toEqual(items[0])
  })

  it('does not navigate a closed IconOnly Select until its picker is open', () => {
    Element.prototype.scrollIntoView = vi.fn()
    const items = [
      { id: 'first', key: 'first', text: 'First' },
      { id: 'next', key: 'next', text: 'Next' },
    ]
    wrapper = mount(Ui5Select, { props: { type: 'IconOnly', modelValue: 'first', items } })
    const api = wrapper.vm as unknown as Ui5SelectPublicApi

    expect(api.selectNextSelectableItem()).toEqual(items[1])
    expect(api.getSelectedItem()).toEqual(items[0])
    expect(wrapper.emitted('liveChange')).toBeUndefined()

    api.open()
    expect(api.selectNextSelectableItem()).toEqual(items[1])
    expect(api.getSelectedItem()).toEqual(items[1])
    expect(wrapper.emitted('liveChange')).toEqual([[{ id: 'next', key: 'next', text: 'Next' }]])
  })

  it('emits liveChange when Home and End move the keyboard selection', async () => {
    Element.prototype.scrollIntoView = vi.fn()
    wrapper = mount(Ui5Select, {
      props: {
        modelValue: 'middle',
        items: [
          { key: 'first', text: 'First' },
          { key: 'middle', text: 'Middle' },
          { key: 'last', text: 'Last' },
        ],
      },
    })
    const combobox = wrapper.get('[role="combobox"]')
    ;(combobox.element as HTMLElement).focus()

    await combobox.trigger('keydown', { key: 'Home' })
    await combobox.trigger('keydown', { key: 'End' })

    expect(wrapper.emitted('liveChange')).toEqual([
      [{ key: 'first', text: 'First' }],
      [{ key: 'last', text: 'Last' }],
    ])
  })

  it('emits beforeOpen immediately before opening its picker', async () => {
    Element.prototype.scrollIntoView = vi.fn()
    wrapper = mount(Ui5Select, { props: { items: ['Cedar', 'Midtown'] } })
    const api = wrapper.vm as unknown as Ui5SelectPublicApi
    const handler = vi.fn((event: Ui5SelectEvent) => event.getSource())
    api.attachBeforeOpen(handler)

    await wrapper.get('[role="combobox"]').trigger('click')

    expect(wrapper.emitted('beforeOpen')).toEqual([[]])
    expect(handler).toHaveBeenCalledOnce()
    expect(handler.mock.calls[0]?.[0].getSource().getId()).toBe(api.getId())
    expect(wrapper.get('[role="combobox"]').attributes('aria-expanded')).toBe('true')
  })

  it('dispatches SAP change events with parameters, data and listener context', async () => {
    Element.prototype.scrollIntoView = vi.fn()
    wrapper = mount(Ui5Select, {
      props: {
        modelValue: 'a',
        items: [{ id: 'a-id', key: 'a', text: 'Option A' }, { id: 'b-id', key: 'b', text: 'Option B' }],
      },
    })
    const api = wrapper.vm as unknown as Ui5SelectPublicApi
    const listener = { name: 'listener' }
    const handler = vi.fn(function (this: unknown, event: Ui5SelectEvent, data?: unknown) {
      expect(this).toBe(listener)
      expect(data).toBe('extra data')
      expect(event.getSource().getId()).toBe(api.getId())
      expect(event.getParameter('selectedItem')).toEqual({ id: 'b-id', key: 'b', text: 'Option B' })
      expect(event.getParameter('previousSelectedItem')).toEqual({ id: 'a-id', key: 'a', text: 'Option A' })
      expect(event.isDefaultPrevented()).toBe(false)
      event.preventDefault()
      expect(event.isDefaultPrevented()).toBe(false)
    })
    expect(api.attachChange('extra data', handler, listener).getId()).toBe(api.getId())

    await wrapper.get('[role="combobox"]').trigger('click')
    document.body.querySelector<HTMLElement>('[data-ui5-select-index="1"]')?.click()

    expect(handler).toHaveBeenCalledOnce()
    expect(wrapper.emitted('change')).toEqual([[
      'b',
      { id: 'b-id', key: 'b', text: 'Option B' },
      { id: 'a-id', key: 'a', text: 'Option A' },
    ]])
    api.detachChange(handler, listener)
    api.fireChange({ selectedItem: { id: 'a-id', key: 'a', text: 'Option A' } })
    expect(handler).toHaveBeenCalledOnce()
  })

  it('dispatches liveChange and exposes chainable fire methods', () => {
    wrapper = mount(Ui5Select, { props: { items: ['Cedar', 'Midtown'] } })
    const api = wrapper.vm as unknown as Ui5SelectPublicApi
    const handler = vi.fn()
    api.attachLiveChange(handler)

    expect(api.fireLiveChange({ selectedItem: 'Midtown' }).getId()).toBe(api.getId())
    expect(handler).toHaveBeenCalledOnce()
    expect(handler.mock.calls[0]?.[0].getParameter('selectedItem')).toEqual({ key: 'Midtown', text: 'Midtown' })
    expect(wrapper.emitted('liveChange')).toEqual([[{ key: 'Midtown', text: 'Midtown' }]])
    api.detachLiveChange(handler)
    api.fireLiveChange({ selectedItem: 'Cedar' })
    expect(handler).toHaveBeenCalledOnce()
    expect(api.fireBeforeOpen().getId()).toBe(api.getId())
  })

  it('renders required state and the configured text direction and alignment', () => {
    wrapper = mount(Ui5Select, {
      props: {
        required: true,
        textAlign: 'End',
        textDirection: 'RTL',
        items: [{ key: 'first', text: 'First' }],
      },
    })

    expect(wrapper.get('[role="combobox"]').attributes('aria-required')).toBe('true')
    expect(wrapper.get('.sapMSltLabel').attributes('dir')).toBe('rtl')
    expect((wrapper.get('.sapMSltLabel').element as HTMLElement).style.textAlign).toBe('end')
  })

  it('uses associated labels as the accessible name for the Select and its listbox', async () => {
    Element.prototype.scrollIntoView = vi.fn()
    const label = document.createElement('span')
    label.id = 'supplier-label'
    label.textContent = 'Supplier'
    document.body.append(label)
    wrapper = mount(Ui5Select, {
      attachTo: document.body,
      props: {
        ariaLabelledBy: ['supplier-label', 'supplier-context'],
        items: ['Cedar', 'Midtown'],
      },
    })

    const combobox = wrapper.get('[role="combobox"]')
    expect(combobox.attributes('aria-labelledby')).toBe('supplier-label supplier-context')
    expect(combobox.attributes('aria-label')).toBeUndefined()
    await combobox.trigger('click')
    const listbox = document.body.querySelector<HTMLElement>('[role="listbox"]')!
    expect(listbox.getAttribute('aria-labelledby')).toBe('supplier-label supplier-context')
    expect(listbox.getAttribute('aria-label')).toBeNull()
    label.remove()
  })

  it.each([
    ['Initial', ''],
    ['Begin', 'start'],
    ['Center', 'center'],
    ['End', 'end'],
    ['Left', 'left'],
    ['Right', 'right'],
  ] as const)('maps TextAlign.%s to CSS alignment', (textAlign, expected) => {
    wrapper = mount(Ui5Select, { props: { textAlign } })
    expect((wrapper.get('.sapMSltLabel').element as HTMLElement).style.textAlign).toBe(expected)
  })

  it.each([
    ['Inherit', undefined],
    ['LTR', 'ltr'],
    ['RTL', 'rtl'],
  ] as const)('maps TextDirection.%s to the selected label', (textDirection, expected) => {
    wrapper = mount(Ui5Select, { props: { textDirection } })
    expect(wrapper.get('.sapMSltLabel').attributes('dir')).toBe(expected)
  })

  it('renders secondary item values using SAP SelectList columns and the configured ratio', async () => {
    Element.prototype.scrollIntoView = vi.fn()
    wrapper = mount(Ui5Select, {
      props: {
        items: [
          { key: 'cedar', text: 'Cedar', additionalText: 'C100' },
          { key: 'migros', text: 'Midtown', additionalText: 'M200' },
        ],
        modelValue: 'cedar',
        showSecondaryValues: true,
        columnRatio: '1:3',
      },
    })

    await wrapper.get('[role="combobox"]').trigger('click')

    const list = document.body.querySelector<HTMLElement>('.ui5-vue-select-list')!
    const row = list.querySelector<HTMLElement>('.sapMSelectListRow')!
    const cells = row.querySelectorAll<HTMLElement>('.sapMSelectListCell')
    expect(list.classList.contains('sapMSelectListTableLayout')).toBe(true)
    expect(cells).toHaveLength(2)
    expect(cells[0].textContent).toContain('Cedar')
    expect(cells[0].style.width).toBe('25%')
    expect(cells[1].textContent).toContain('C100')
    expect(cells[1].style.width).toBe('75%')
  })

  it.each([
    ['Dash', '–'],
    ['Bullet', '•'],
    ['VerticalLine', '|'],
  ] as const)('uses the SAP %s separator for a read-only selected secondary value', (twoColumnSeparator, separator) => {
    wrapper = mount(Ui5Select, {
      props: {
        editable: false,
        modelValue: 'cedar',
        showSecondaryValues: true,
        twoColumnSeparator,
        items: [{ key: 'cedar', text: 'Market Hall', additionalText: '1000' }],
      },
    })

    expect(wrapper.get('.sapMSltLabel').text()).toBe(`Market Hall ${separator} 1000`)
  })

  it('uses the dash separator by default and only displays additional text when read-only secondary values are enabled', async () => {
    wrapper = mount(Ui5Select, {
      props: {
        editable: false,
        modelValue: 'cedar',
        showSecondaryValues: true,
        items: [{ key: 'cedar', text: 'Market Hall', additionalText: '1000' }],
      },
    })

    expect(wrapper.get('.sapMSltLabel').text()).toBe('Market Hall – 1000')

    await wrapper.setProps({ editable: true })
    expect(wrapper.get('.sapMSltLabel').text()).toBe('Market Hall')

    await wrapper.setProps({ editable: false, showSecondaryValues: false })
    expect(wrapper.get('.sapMSltLabel').text()).toBe('Market Hall')
  })

  it('ignores width, retains maxWidth, and applies SAP autoAdjustWidth behavior', () => {
    wrapper = mount(Ui5Select, {
      props: {
        autoAdjustWidth: true,
        width: '80%',
        maxWidth: '200px',
      },
    })

    const root = wrapper.get('.sapMSlt')
    expect(root.classes()).toContain('sapMSltAutoAdjustedWidth')
    expect(root.classes()).toContain('sapMSltMinWidth')
    expect((root.element as HTMLElement).style.width).toBe('')
    expect((root.element as HTMLElement).style.maxWidth).toBe('200px')
    expect(root.find('.sapMSelectList').exists()).toBe(false)
  })

  it('renders IconOnly as an auto-sized SAP icon button and exposes its selection accessibly', async () => {
    Element.prototype.scrollIntoView = vi.fn()
    wrapper = mount(Ui5Select, {
      props: {
        type: 'IconOnly',
        icon: 'sap-icon://search',
        tooltip: 'Search suppliers',
        width: '12rem',
        maxWidth: '3rem',
        modelValue: '1000',
        items: [{ key: '1000', text: 'Market Hall Bern' }],
      },
    })

    const root = wrapper.get('.sapMSlt')
    const selectedText = wrapper.get(`#${root.attributes('id')}-selected-text`)
    expect(root.classes()).toContain('sapMSltIconOnly')
    expect(root.classes()).toContain('sapMSltAutoAdjustedWidth')
    expect(root.classes()).not.toContain('sapMSltMinWidth')
    expect(root.attributes('role')).toBe('button')
    expect(root.attributes('aria-label')).toBe('Search suppliers')
    expect(root.attributes('aria-describedby')).toContain(selectedText.attributes('id'))
    expect(selectedText.text()).toBe('Market Hall Bern')
    expect(root.find('.sapMSltIcon').attributes('data-sap-ui-icon-content')).toBe('\uE00D')
    expect(root.find('.sapMSltIcon').attributes('title')).toBe('Search suppliers')
    expect(root.find('.sapMSltArrow').exists()).toBe(false)
    expect(root.get('.sapMSltLabel').text()).toBe('')
    expect((root.element as HTMLElement).style.width).toBe('')
    expect((root.element as HTMLElement).style.maxWidth).toBe('3rem')

    await root.trigger('click')
    expect(root.attributes('role')).toBe('combobox')
    expect(root.attributes('aria-activedescendant')).toMatch(/option-0$/)
  })

  it('only applies the SAP minimum width for flexible widths', () => {
    wrapper = mount(Ui5Select, { props: { width: '4rem' } })
    const root = wrapper.get('.sapMSlt')

    expect(root.classes()).not.toContain('sapMSltMinWidth')
    expect((root.element as HTMLElement).getAttribute('style')).toBe('width: 4rem; max-width: 100%;')
  })

  it('uses SAP wrapped-item classes and preserves long item text in the picker', async () => {
    Element.prototype.scrollIntoView = vi.fn()
    wrapper = mount(Ui5Select, {
      props: {
        modelValue: 'long',
        wrapItemsText: true,
        items: [
          { key: 'long', text: 'A long product description that wraps within the Select picker width.' },
          { key: 'short', text: 'Short item' },
        ],
      },
    })
    await wrapper.get('[role="combobox"]').trigger('click')

    const picker = document.body.querySelector<HTMLElement>('.ui5-vue-select-picker')!
    const list = picker.querySelector<HTMLElement>('.ui5-vue-select-list')!
    expect(picker.classList.contains('sapMPickerWrappedItems')).toBe(true)
    expect(list.classList.contains('sapMSelectListWrappedItems')).toBe(true)
    expect(list.querySelector('.sapMSelectListItem')?.textContent).toContain('A long product description')
  })

  it('resets a missing selected key to the first enabled item when configured', () => {
    wrapper = mount(Ui5Select, {
      props: {
        modelValue: 'missing',
        resetOnMissingKey: true,
        items: [
          { key: 'disabled', text: 'Disabled', disabled: true },
          { key: 'first', text: 'First enabled' },
        ],
      },
    })

    expect(wrapper.get('.sapMSltLabel').text()).toBe('First enabled')
  })

  it('clears a missing selected key when resetOnMissingKey and forceSelection are both disabled', () => {
    wrapper = mount(Ui5Select, {
      props: {
        modelValue: 'missing',
        resetOnMissingKey: true,
        forceSelection: false,
        items: [{ key: 'first', text: 'First' }],
      },
    })

    expect(wrapper.get('.sapMSltLabel').text()).toBe('')
  })

  it.each(['Error', 'Warning', 'Success', 'Information'] as const)('renders SAP %s value state and its accessible description', (valueState) => {
    wrapper = mount(Ui5Select, {
      props: {
        valueState,
        valueStateText: 'Check the selected value.',
        items: ['First'],
      },
    })

    const select = wrapper.get('[role="combobox"]')
    expect(select.classes()).toContain('sapMSltState')
    expect(select.classes()).toContain(`sapMSlt${valueState}`)
    expect(select.attributes('aria-describedby')).toBe(`${select.attributes('id')}-message-sr`)
    expect(wrapper.get('.sapMSltLabel').classes()).toContain(`sapMSltLabel${valueState}`)
    expect(wrapper.get('.sapMSltArrow').classes()).toContain('sapMSltArrowState')
    expect(wrapper.get(`#${select.attributes('id')}-message-sr`).text()).toBe(`${valueState} Check the selected value.`)
    expect(select.attributes('aria-invalid')).toBe(valueState === 'Error' ? 'true' : undefined)
  })

  it('does not expose an active value state while disabled or read-only', () => {
    for (const props of [{ enabled: false }, { editable: false }]) {
      wrapper = mount(Ui5Select, { props: { ...props, valueState: 'Error', valueStateText: 'Invalid' } })
      const select = wrapper.get('[role="combobox"]')
      expect(select.classes()).not.toContain('sapMSltState')
      expect(select.attributes('aria-invalid')).toBeUndefined()
      expect(select.attributes('aria-describedby')).toBeUndefined()
      wrapper.unmount()
    }
    wrapper = undefined
  })

  it('opens the value-state message on focus and closes it on blur', async () => {
    wrapper = mount(Ui5Select, {
      attachTo: document.body,
      props: {
        valueState: 'Error',
        valueStateText: 'Choose a valid option.',
        items: ['First'],
      },
    })

    const select = wrapper.get('[role="combobox"]')
    ;(select.element as HTMLElement).focus()
    await new Promise(resolve => setTimeout(resolve, 120))
    await nextTick()

    const message = document.body.querySelector<HTMLElement>('.sapMValueStateMessageError')
    expect(message?.textContent).toBe('Choose a valid option.')
    expect(message?.style.position).toBe('fixed')
    expect(message?.classList.contains('sapMValueStateMessageBottom')).toBe(true)

    ;(select.element as HTMLElement).blur()
    await nextTick()
    expect(document.body.querySelector('.sapMValueStateMessageError')).toBeNull()
  })

  it('stays open while its option list scrolls and closes on an outside scroll', async () => {
    Element.prototype.scrollIntoView = vi.fn()
    wrapper = mount(Ui5Select, {
      props: {
        items: Array.from({ length: 12 }, (_, index) => ({ key: `${index}`, text: `Option ${index}` })),
        ariaLabel: 'Supplier',
      },
    })

    await wrapper.get('[role="combobox"]').trigger('click')
    await nextTick()

    const list = document.body.querySelector<HTMLElement>('.ui5-vue-select-list')
    expect(list).not.toBeNull()
    list!.scrollTop = 40
    list!.dispatchEvent(new Event('scroll'))
    await nextTick()
    expect(document.body.querySelector('.ui5-vue-select-picker')).not.toBeNull()

    const outside = document.createElement('div')
    document.body.append(outside)
    outside.dispatchEvent(new Event('scroll'))
    await nextTick()
    expect(document.body.querySelector('.ui5-vue-select-picker')).toBeNull()
    outside.remove()
  })

  it('matches UI5 keyboard selection, commits with Enter, and restores focus', async () => {
    Element.prototype.scrollIntoView = vi.fn()
    const bubbledKeydown = vi.fn()
    document.addEventListener('keydown', bubbledKeydown)
    wrapper = mount(Ui5Select, {
      attachTo: document.body,
      props: {
        modelValue: 'a',
        items: [
          { key: 'a', text: 'Option A' },
          { key: 'b', text: 'Option B' },
        ],
      },
    })

    const combobox = wrapper.get('[role="combobox"]')
    const comboboxElement = combobox.element as HTMLElement
    comboboxElement.focus()
    await combobox.trigger('keydown', { key: 'ArrowDown' })
    expect(combobox.attributes('aria-expanded')).toBe('false')
    expect(combobox.get('.sapMSltLabel').text()).toBe('Option B')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['b'])
    expect(wrapper.emitted('liveChange')).toEqual([[{ key: 'b', text: 'Option B' }]])
    expect(document.activeElement).toBe(combobox.element)

    await combobox.trigger('keydown', { key: 'Escape' })
    expect(combobox.get('.sapMSltLabel').text()).toBe('Option A')
    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['a'])
    expect(wrapper.emitted('liveChange')?.at(-1)).toEqual([{ key: 'a', text: 'Option A' }])

    await combobox.trigger('click')
    expect(combobox.attributes('aria-expanded')).toBe('true')
    await combobox.trigger('keydown', { key: 'ArrowDown' })
    expect(combobox.attributes('aria-activedescendant')).toMatch(/option-1$/)
    expect(combobox.get('.sapMSltLabel').text()).toBe('Option B')
    await combobox.trigger('keydown', { key: 'Enter' })

    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['b'])
    expect(wrapper.emitted('change')?.at(-1)).toEqual([
      'b',
      { key: 'b', text: 'Option B' },
      { key: 'a', text: 'Option A' },
    ])
    expect(combobox.attributes('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(combobox.element)
    expect(bubbledKeydown).toHaveBeenCalledOnce()

    document.removeEventListener('keydown', bubbledKeydown)
  })

  it.each(['Enter', ' '])('opens the picker on %s while focused and keeps the Select as the focus target', async (key) => {
    Element.prototype.scrollIntoView = vi.fn()
    wrapper = mount(Ui5Select, {
      attachTo: document.body,
      props: { items: ['Option A', 'Option B'] },
    })

    const combobox = wrapper.get('[role="combobox"]')
    ;(combobox.element as HTMLElement).focus()
    await combobox.trigger('keydown', { key })

    expect(combobox.attributes('aria-expanded')).toBe('true')
    expect(document.activeElement).toBe(combobox.element)
  })

  it.each([
    { openKey: 'F4', closeKey: 'F4', openOptions: {}, closeOptions: {} },
    { openKey: 'ArrowDown', closeKey: 'ArrowUp', openOptions: { altKey: true }, closeOptions: { altKey: true } },
  ])('toggles the picker with $openKey and keeps focus on the Select', async ({ openKey, closeKey, openOptions, closeOptions }) => {
    Element.prototype.scrollIntoView = vi.fn()
    wrapper = mount(Ui5Select, {
      attachTo: document.body,
      props: { items: ['Option A', 'Option B'] },
    })

    const combobox = wrapper.get('[role="combobox"]')
    ;(combobox.element as HTMLElement).focus()

    const openEvent = new KeyboardEvent('keydown', { key: openKey, ...openOptions, bubbles: true, cancelable: true })
    combobox.element.dispatchEvent(openEvent)
    await nextTick()
    expect(openEvent.defaultPrevented).toBe(true)
    expect(combobox.attributes('aria-expanded')).toBe('true')
    expect(document.activeElement).toBe(combobox.element)

    const closeEvent = new KeyboardEvent('keydown', { key: closeKey, ...closeOptions, bubbles: true, cancelable: true })
    combobox.element.dispatchEvent(closeEvent)
    await nextTick()
    expect(closeEvent.defaultPrevented).toBe(true)
    expect(combobox.attributes('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(combobox.element)
  })

  it('takes focus when the picker is opened with a pointer', async () => {
    Element.prototype.scrollIntoView = vi.fn()
    wrapper = mount(Ui5Select, {
      attachTo: document.body,
      props: {
        items: ['Option A', 'Option B'],
      },
    })

    const combobox = wrapper.get('[role="combobox"]')
    await combobox.trigger('click')

    expect(combobox.attributes('aria-expanded')).toBe('true')
    expect(document.activeElement).toBe(combobox.element)
  })

  it('lets Escape bubble when the picker is already closed', async () => {
    const bubbledKeydown = vi.fn()
    document.addEventListener('keydown', bubbledKeydown)
    wrapper = mount(Ui5Select, {
      attachTo: document.body,
      props: { items: ['Option A'] },
    })

    const escape = new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true })
    wrapper.get('[role="combobox"]').element.dispatchEvent(escape)

    expect(escape.defaultPrevented).toBe(false)
    expect(bubbledKeydown).toHaveBeenCalledOnce()
    document.removeEventListener('keydown', bubbledKeydown)
  })

  it('closes on Escape, restores the selected option, and keeps focus on the select', async () => {
    Element.prototype.scrollIntoView = vi.fn()
    wrapper = mount(Ui5Select, {
      attachTo: document.body,
      props: {
        modelValue: 'a',
        items: [
          { key: 'a', text: 'Option A' },
          { key: 'b', text: 'Option B' },
        ],
      },
    })

    const combobox = wrapper.get('[role="combobox"]')
    const comboboxElement = combobox.element as HTMLElement
    comboboxElement.focus()
    await combobox.trigger('click')
    await combobox.trigger('keydown', { key: 'ArrowDown' })
    await combobox.trigger('keydown', { key: 'ArrowDown' })
    expect(combobox.attributes('aria-activedescendant')).toMatch(/option-1$/)

    await combobox.trigger('keydown', { key: 'Escape' })

    expect(combobox.attributes('aria-expanded')).toBe('false')
    expect(combobox.attributes('aria-activedescendant')).toBeUndefined()
    expect(document.activeElement).toBe(combobox.element)
    expect(wrapper.emitted('update:modelValue')).toEqual([['b'], ['a']])
    expect(wrapper.emitted('change')).toBeUndefined()
  })

  it('selects the next matching item when typing a character', async () => {
    wrapper = mount(Ui5Select, {
      attachTo: document.body,
      props: {
        modelValue: 'a',
        items: [
          { key: 'a', text: 'Alpha' },
          { key: 'b', text: 'Beta' },
          { key: 'c', text: 'Bravo' },
        ],
      },
    })
    const select = wrapper.get('.sapMSlt')
    ;(select.element as HTMLElement).focus()
    await select.trigger('keypress', { key: 'B', charCode: 66 })

    expect(wrapper.emitted('update:modelValue')?.at(-1)).toEqual(['b'])
    expect(wrapper.emitted('liveChange')?.at(-1)?.[0]).toMatchObject({ key: 'b', text: 'Beta' })
    expect(document.activeElement).toBe(select.element)
  })

  it('reverts an open-picker selection when clicking outside and emits liveChange', async () => {
    Element.prototype.scrollIntoView = vi.fn()
    wrapper = mount(Ui5Select, {
      attachTo: document.body,
      props: {
        modelValue: 'a',
        items: [
          { key: 'a', text: 'Option A' },
          { key: 'b', text: 'Option B' },
        ],
      },
    })

    const combobox = wrapper.get('[role="combobox"]')
    await combobox.trigger('click')
    await combobox.trigger('keydown', { key: 'ArrowDown' })
    expect(combobox.get('.sapMSltLabel').text()).toBe('Option B')

    const outside = document.createElement('button')
    document.body.append(outside)
    outside.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await nextTick()
    outside.remove()

    expect(combobox.attributes('aria-expanded')).toBe('false')
    expect(combobox.get('.sapMSltLabel').text()).toBe('Option A')
    expect(wrapper.emitted('liveChange')?.at(-1)).toEqual([{ key: 'a', text: 'Option A' }])
    expect(wrapper.emitted('change')).toBeUndefined()
  })

  it('scrolls the option list on wheel without bubbling into the table or closing the popup', async () => {
    Element.prototype.scrollIntoView = vi.fn()
    wrapper = mount(Ui5Select, {
      props: {
        items: Array.from({ length: 12 }, (_, index) => ({ key: `${index}`, text: `Option ${index}` })),
        ariaLabel: 'Supplier',
      },
    })

    await wrapper.get('[role="combobox"]').trigger('click')
    await nextTick()

    const list = document.body.querySelector<HTMLElement>('.ui5-vue-select-list')
    expect(list).not.toBeNull()
    Object.defineProperties(list!, {
      clientHeight: { configurable: true, value: 120 },
      scrollHeight: { configurable: true, value: 480 },
    })
    const documentWheel = vi.fn()
    document.addEventListener('wheel', documentWheel)
    const wheel = new WheelEvent('wheel', { deltaY: 40, bubbles: true, cancelable: true })
    list!.dispatchEvent(wheel)
    document.removeEventListener('wheel', documentWheel)

    expect(wheel.defaultPrevented).toBe(true)
    expect(list!.scrollTop).toBe(40)
    expect(documentWheel).not.toHaveBeenCalled()
    expect(document.body.querySelector('.ui5-vue-select-picker')).not.toBeNull()
  })

  it('keeps the popup open and prevents the table from scrolling when the list reaches an edge', async () => {
    Element.prototype.scrollIntoView = vi.fn()
    wrapper = mount(Ui5Select, {
      props: {
        items: Array.from({ length: 12 }, (_, index) => ({ key: `${index}`, text: `Option ${index}` })),
        ariaLabel: 'Supplier',
      },
    })

    await wrapper.get('[role="combobox"]').trigger('click')
    await nextTick()

    const list = document.body.querySelector<HTMLElement>('.ui5-vue-select-list')!
    Object.defineProperties(list, {
      clientHeight: { configurable: true, value: 120 },
      scrollHeight: { configurable: true, value: 480 },
    })
    list.scrollTop = 360
    const wheel = new WheelEvent('wheel', { deltaY: 60, bubbles: true, cancelable: true })
    list.dispatchEvent(wheel)

    expect(wheel.defaultPrevented).toBe(true)
    expect(list.scrollTop).toBe(360)
    expect(document.body.querySelector('.ui5-vue-select-picker')).not.toBeNull()
  })

  it('captures wheel input over the popup before it reaches the table underneath', async () => {
    Element.prototype.scrollIntoView = vi.fn()
    wrapper = mount(Ui5Select, {
      props: {
        items: ['Very Best Screens', 'Smartcards', 'Technocom'],
        ariaLabel: 'Supplier',
      },
    })

    await wrapper.get('[role="combobox"]').trigger('click')
    await nextTick()

    const picker = document.body.querySelector<HTMLElement>('.ui5-vue-select-picker')!
    const list = picker.querySelector<HTMLElement>('.ui5-vue-select-list')!
    Object.defineProperty(picker, 'getBoundingClientRect', {
      configurable: true,
      value: () => ({ left: 20, top: 40, right: 220, bottom: 160, width: 200, height: 120 }),
    })
    Object.defineProperties(list, {
      clientHeight: { configurable: true, value: 120 },
      scrollHeight: { configurable: true, value: 120 },
    })

    const tableUnderPicker = document.createElement('div')
    tableUnderPicker.className = 'ui5-select-wheel-target'
    const tableWheel = vi.fn()
    tableUnderPicker.addEventListener('wheel', tableWheel)
    document.body.append(tableUnderPicker)

    const wheel = new WheelEvent('wheel', {
      deltaY: 40,
      clientX: 100,
      clientY: 100,
      bubbles: true,
      cancelable: true,
    })
    tableUnderPicker.dispatchEvent(wheel)

    expect(wheel.defaultPrevented).toBe(true)
    expect(tableWheel).not.toHaveBeenCalled()
    expect(list.scrollTop).toBe(0)
    expect(document.body.querySelector('.ui5-vue-select-picker')).not.toBeNull()
  })

  it('aligns a wide RTL picker to the Select trailing edge and caps it at the SAP 600px maximum', async () => {
    Element.prototype.scrollIntoView = vi.fn()
    wrapper = mount(Ui5Select, {
      attachTo: document.body,
      props: { items: ['Option A', 'Option B'], width: '100%' },
    })
    document.body.classList.add('sapUiRtl')
    const root = wrapper.get('.sapMSlt').element as HTMLElement
    Object.defineProperty(root, 'getBoundingClientRect', {
      configurable: true,
      value: () => ({ left: 16, top: 20, right: 740, bottom: 56, width: 724, height: 36, x: 16, y: 20, toJSON: () => ({}) }),
    })

    await wrapper.get('[role="combobox"]').trigger('click')
    await nextTick()

    const picker = document.body.querySelector<HTMLElement>('.ui5-vue-select-picker')!
    expect(picker.style.width).toBe('600px')
    expect(picker.style.left).toBe('140px')
  })
})
