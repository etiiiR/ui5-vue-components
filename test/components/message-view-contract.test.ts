import type { Ui5MessageViewPublicApi } from '../../packages/ui5-vue/src/ui5MessageView'
import { createJsonModel } from '@ui5-vue/core/models/jsonModel'
import { createODataV2Model } from '@ui5-vue/odata/v2'
import { createODataV4Model } from '@ui5-vue/odata/v4'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import Ui5MessageView from '../../packages/ui5-vue/src/Ui5MessageView.vue'
import { ui5MessageViewMetadata as metadata } from '../../packages/ui5-vue/src/ui5MessageViewMetadata'
import native from '../fixtures/ui5-1.153-message-view-api.json'

/** Contract captured from sap.m.MessageView in the official UI5 1.153.0 runtime. */
describe('messageView pinned SAP API contract', () => {
  it('matches every public property, aggregation, association and event definition', () => {
    expect(native.version).toBe('1.153.0')
    expect(Object.fromEntries(Object.entries(metadata.getAllProperties()).map(([name, p]) => [name, { type: p.type, defaultValue: p.defaultValue }]))).toEqual(native.properties)
    for (const [actual, expected] of [[metadata.getAllAggregations(), native.aggregations], [metadata.getAllAssociations(), native.associations]] as const)
      expect(Object.fromEntries(Object.entries(actual).map(([name, p]) => [name, { type: p.type, multiple: p.multiple }]))).toEqual(expected)
    expect(Object.fromEntries(Object.entries(metadata.getAllEvents()).map(([name, e]) => [name, { deprecated: Boolean(e.deprecated), parameters: Object.fromEntries(Object.entries(e.parameters ?? {}).map(([key, p]) => [key, p.type])) }]))).toEqual(native.events)
  })
  it('exposes all pinned native methods and matches runtime defaults and initial state', () => {
    const wrapper = mount(Ui5MessageView)
    const api = wrapper.vm as unknown as Ui5MessageViewPublicApi
    expect(native.methods.filter(name => typeof Reflect.get(api, name) !== 'function')).toEqual([])
    for (const [name, expected] of Object.entries(native.runtime)) {
      const value = api.getProperty(name)
      expect(typeof value === 'function' ? '__function__' : value, name).toEqual(expected.value)
      expect(api.isPropertyInitial(name), name).toBe(expected.initial)
      const getter = Reflect.get(api, `get${name[0]!.toUpperCase()}${name.slice(1)}`) as () => unknown
      expect(getter(), name).toEqual(value)
    }
    wrapper.unmount()
  })
  it('sets and resets every own and inherited property through the managed API', () => {
    const wrapper = mount(Ui5MessageView)
    const api = wrapper.vm as unknown as Ui5MessageViewPublicApi
    const values = { blocked: true, busy: true, busyIndicatorDelay: -1, busyIndicatorSize: 'Small', visible: false, fieldGroupIds: ['form'], asyncDescriptionHandler: () => {}, asyncURLHandler: () => {}, groupItems: true, showDetailsPageHeader: false }
    for (const [name, value] of Object.entries(values)) {
      expect(api.setProperty(name, value)).toBe(api.getInterface())
      expect(api.getProperty(name), name).toEqual(value)
      expect(api.isPropertyInitial(name), name).toBe(false)
      api.resetProperty(name)
      expect(api.getProperty(name), name).toEqual(native.properties[name as keyof typeof native.properties].defaultValue)
      expect(api.isPropertyInitial(name), name).toBe(true)
    }
    api.setProperty('visible', null)
    expect(api.getVisible()).toBe(true)
    api.setProperty('fieldGroupIds', 'form')
    expect(api.getFieldGroupIds()).toEqual(['form'])
    api.setProperty('fieldGroupIds', [1, 'two'])
    expect(api.getFieldGroupIds()).toEqual(['1', 'two'])
    expect(() => api.setProperty('groupItems', 'invalid')).toThrow()
    expect(() => api.setProperty('asyncURLHandler', 'invalid')).toThrow()
    wrapper.unmount()
  })
  it('applies constructor properties, observes replacements, and preserves properties when cloning', async () => {
    const wrapper = mount(Ui5MessageView, { props: { visible: false, groupItems: true, fieldGroupIds: 'form', busyIndicatorDelay: 0 } })
    const api = wrapper.vm as unknown as Ui5MessageViewPublicApi
    expect(api.getVisible()).toBe(false)
    expect(api.isPropertyInitial('groupItems')).toBe(false)
    expect(api.getFieldGroupIds()).toEqual(['form'])
    expect(api.clone('-copy').props).toMatchObject({ visible: false, fieldGroupIds: ['form'], busyIndicatorDelay: 0, groupItems: true })
    await wrapper.setProps({ visible: true, groupItems: false, fieldGroupIds: ['updated'] })
    expect(api.getDomRef()).not.toBeNull()
    expect(api.getGroupItems()).toBe(false)
    expect(api.getFieldGroupIds()).toEqual(['updated'])
    wrapper.unmount()
  })
  it('resolves named JSON binding paths and reconnects when its model is replaced', async () => {
    const wrapper = mount(Ui5MessageView)
    const api = wrapper.vm as unknown as Ui5MessageViewPublicApi
    api.setModel(createJsonModel({ messages: [{ id: 'a', title: 'First' }] }), 'messages')
    api.bindItems('messages>/messages')
    expect(api.getItems()[0]?.title).toBe('First')
    api.setModel(createJsonModel({ messages: [{ id: 'b', title: 'Replacement' }] }), 'messages')
    expect(api.getItems()[0]?.title).toBe('Replacement')
    wrapper.unmount()
  })
  for (const [version, createModel] of [['2.0', createODataV2Model], ['4.0', createODataV4Model]] as const) {
    it(`loads relative OData ${version} messages with query options through its typed model`, async () => {
      const fetcher = vi.fn<typeof fetch>().mockImplementation(async (input) => {
        if (String(input).endsWith('/$count'))
          return new Response('1', { headers: { 'content-type': 'text/plain' } })
        return new Response(JSON.stringify(version === '4.0' ? { value: [{ id: 'remote', title: 'Remote message' }] } : { d: { results: [{ id: 'remote', title: 'Remote message' }] } }), { headers: { 'content-type': 'application/json' } })
      })
      const options = { serviceUrl: 'https://example.test/odata/', fetch: fetcher, groupId: '$direct' as const, useBatch: false }
      const model = createModel(options)
      const wrapper = mount(Ui5MessageView)
      const api = wrapper.vm as unknown as Ui5MessageViewPublicApi
      api.setModel(model, 'server')
      api.bindItems({ path: 'server>Messages', parameters: { $select: 'id,title', $top: 2 } })
      expect(fetcher).not.toHaveBeenCalled()
      api.setBindingContext(model.createContext('/Orders(1)', { ID: 1 }), 'server')
      await vi.waitFor(() => expect(api.getItems()[0]?.title).toBe('Remote message'))
      const request = fetcher.mock.calls.map(call => new URL(String(call[0]))).find(url => url.searchParams.has('$select'))!
      expect(request.pathname).toContain('Orders(1)/Messages')
      expect(request.searchParams.get('$select')).toBe('id,title')
      api.unbindItems()
      expect(api.getItems()).toEqual([])
      wrapper.unmount()
    })
  }
  it('loads an absolute OData property and supports an OData object context for relative messages', async () => {
    const fetcher = vi.fn<typeof fetch>().mockImplementation(async (input) => {
      const url = String(input)
      const body = url.includes('/Messages') ? { value: [{ id: 'bound', title: 'Bound message' }] } : { ID: 1, GroupMessages: true }
      return new Response(JSON.stringify(body), { headers: { 'content-type': 'application/json' } })
    })
    const model = createODataV4Model({ serviceUrl: 'https://example.test/odata/', fetch: fetcher, groupId: '$direct' })
    const wrapper = mount(Ui5MessageView)
    const api = wrapper.vm as unknown as Ui5MessageViewPublicApi
    api.setModel(model, 'server')
    api.bindProperty('groupItems', 'server>/Settings(1)/GroupMessages')
    await vi.waitFor(() => expect(api.getGroupItems()).toBe(true))
    api.bindItems('server>Messages')
    api.bindObject({ path: 'server>/Orders(1)', parameters: { $select: 'ID' } })
    await vi.waitFor(() => expect(api.getItems()[0]?.title).toBe('Bound message'))
    expect((api.getBindingContext('server') as { getPath(): string }).getPath().replace(/^\//, '')).toBe('Orders(1)')
    api.unbindProperty('groupItems')
    await flushPromises()
    wrapper.unmount()
  })
})
