import type { Ui5ListBasePublicApi } from '../../packages/ui5-vue/src/ui5ListBase'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { loadLegacyUi5ODataListAdapter } from '../../packages/ui5-vue/src/internal/loadLegacyUi5ODataListAdapter'
import Ui5GridTable from '../../packages/ui5-vue/src/Ui5GridTable.vue'
import Ui5ListBase from '../../packages/ui5-vue/src/Ui5ListBase.vue'

const adapterLoaded = vi.hoisted(() => vi.fn())
vi.mock(import('../../packages/ui5-vue/src/internal/legacyUi5ODataListAdapter'), async (importOriginal) => {
  adapterLoaded()
  return importOriginal()
})

function nativeModel(name: string) {
  const row = { Name: 'First product' }
  const context = { getPath: () => '/Products(1)', getObject: () => row }
  let ready = false
  let readStarted = false
  const handlers = new Set<() => void>()
  const refreshHandlers = new Set<() => void>()
  const binding = {
    initialize: vi.fn(() => queueMicrotask(() => refreshHandlers.forEach(handler => handler()))),
    getLength: () => ready ? 1 : 0,
    isLengthFinal: () => ready,
    getContexts: vi.fn((_start?: number, length?: number, _prefetch?: number) => {
      if (length === 0)
        return []
      expect(binding.initialize).toHaveBeenCalledOnce()
      expect(length).toBeGreaterThan(0)
      if (ready)
        return [context]
      if (!readStarted) {
        readStarted = true
        queueMicrotask(() => {
          ready = true
          handlers.forEach(handler => handler())
        })
      }
      return []
    }),
    attachChange: (handler: () => void) => handlers.add(handler),
    detachChange: (handler: () => void) => handlers.delete(handler),
    attachRefresh: (handler: () => void) => refreshHandlers.add(handler),
    detachRefresh: vi.fn((handler: () => void) => refreshHandlers.delete(handler)),
    attachEvent: vi.fn(() => { throw new Error('Unsupported event') }),
    destroy: vi.fn(),
  }
  return {
    row,
    binding,
    model: {
      getMetadata: () => ({ getName: () => name }),
      getSizeLimit: () => 5,
      isA: (type: string) => type === name,
      bindList: vi.fn(() => binding),
    },
  }
}

describe('native UI5 OData compatibility', () => {
  afterEach(() => vi.unstubAllGlobals())

  it.each([undefined, '1.53.0', '1.153.0', '2.0.0'])('skips the adapter for host version %s', (version) => {
    vi.stubGlobal('sap', { ui: { version } })
    const { model } = nativeModel('sap.ui.model.odata.v4.ODataModel')
    expect(loadLegacyUi5ODataListAdapter(model)).toBeUndefined()
    expect(adapterLoaded).not.toHaveBeenCalled()
  })

  it('skips unrelated models on an older runtime', () => {
    vi.stubGlobal('sap', { ui: { version: '1.52.9' } })
    const { model } = nativeModel('sap.ui.model.json.JSONModel')
    expect(loadLegacyUi5ODataListAdapter(model)).toBeUndefined()
    expect(adapterLoaded).not.toHaveBeenCalled()
  })

  it.each(['1.53.0', '1.153.0'])('loads native V2 items on UI5 %s without the legacy adapter', async (version) => {
    vi.stubGlobal('sap', { ui: { version } })
    const { model, binding } = nativeModel('sap.ui.model.odata.v2.ODataModel')
    const wrapper = mount(Ui5ListBase)
    try {
      const api = wrapper.vm as unknown as Ui5ListBasePublicApi
      api.setModel(model).bindItems({ path: '/Products', template: {} })
      expect(api.getBinding('items')).toBe(binding)
      await vi.waitFor(() => expect(api.getItems()).toHaveLength(1))
      expect(binding.getContexts).toHaveBeenCalledWith(0, 5)
      expect(adapterLoaded).not.toHaveBeenCalled()
    }
    finally {
      wrapper.unmount()
    }
    expect(binding.detachRefresh).toHaveBeenCalledOnce()
  })

  it.each(['1.53.0', '1.153.0'])('loads native V2 grid rows on UI5 %s without the legacy adapter', async (version) => {
    vi.stubGlobal('sap', { ui: { version } })
    const { model, binding, row } = nativeModel('sap.ui.model.odata.v2.ODataModel')
    if (version === '1.153.0')
      Object.assign(binding, { getAllCurrentContexts: () => binding.getLength() ? binding.getContexts(0, 1) : [] })
    const wrapper = mount(Ui5GridTable)
    try {
      const api = wrapper.vm as unknown as {
        setModel: (model: object) => void
        bindAggregation: (name: string, path: string) => void
        getBinding: () => unknown
        getDataRows: () => unknown[]
      }
      api.setModel(model)
      api.bindAggregation('rows', '/Products')
      expect(api.getBinding()).toBe(binding)
      await vi.waitFor(() => expect(api.getDataRows()).toEqual([row]))
      expect(binding.getContexts).toHaveBeenCalledWith(0, 5)
      expect(adapterLoaded).not.toHaveBeenCalled()
    }
    finally {
      wrapper.unmount()
    }
    expect(binding.detachRefresh).toHaveBeenCalledOnce()
  })

  it('loads on first native V4 list bind and renders the contexts from its change event', async () => {
    vi.stubGlobal('sap', { ui: { version: '1.38.66' } })
    const { model, binding } = nativeModel('sap.ui.model.odata.v4.ODataModel')
    const wrapper = mount(Ui5ListBase)
    try {
      const api = wrapper.vm as unknown as Ui5ListBasePublicApi
      api.setModel(model, 'products').bindItems({ model: 'products', path: '/Products', template: {} })
      expect(model.bindList).not.toHaveBeenCalled()
      await vi.waitFor(() => expect(api.getItems()).toHaveLength(1))
      expect(adapterLoaded).toHaveBeenCalledOnce()
      expect(binding.getContexts).toHaveBeenCalledWith(0, 5)
      expect(binding.attachEvent).not.toHaveBeenCalled()
    }
    finally {
      wrapper.unmount()
    }
    expect(binding.destroy).toHaveBeenCalledOnce()
  })

  it.each([
    ['sap.ui.model.odata.v2.ODataModel', '1.52.9'],
    ['sap.ui.model.odata.ODataModel', '1.52.9'],
    ['sap.ui.model.odata.v4.ODataModel', '1.38.66'],
  ])('loads grid rows through %s on UI5 %s', async (name, version) => {
    vi.stubGlobal('sap', { ui: { version } })
    const { model, binding, row } = nativeModel(name)
    const wrapper = mount(Ui5GridTable)
    try {
      const api = wrapper.vm as unknown as {
        setModel: (model: object) => void
        bindAggregation: (name: string, path: string) => void
        getDataRows: () => unknown[]
      }
      api.setModel(model)
      api.bindAggregation('rows', '/Products')
      expect(model.bindList).not.toHaveBeenCalled()
      await vi.waitFor(() => expect(api.getDataRows()).toEqual([row]))
      expect(binding.getContexts.mock.calls[0]?.slice(0, 2)).toEqual([0, 5])
      if (version === '1.38.66')
        expect(binding.getContexts.mock.calls[0]).toEqual([0, 5])
    }
    finally {
      wrapper.unmount()
    }
    expect(binding.destroy).toHaveBeenCalledOnce()
  })

  it('discards an older model replaced while the adapter is loading', async () => {
    vi.stubGlobal('sap', { ui: { version: '1.52.9' } })
    const previous = nativeModel('sap.ui.model.odata.v4.ODataModel').model
    const latest = nativeModel('sap.ui.model.odata.v4.ODataModel').model
    const wrapper = mount(Ui5ListBase)
    try {
      const api = wrapper.vm as unknown as Ui5ListBasePublicApi
      api.setModel(previous, 'products').bindItems({ model: 'products', path: '/Products', template: {} })
      api.setModel(latest, 'products')
      await vi.waitFor(() => expect(api.getItems()).toHaveLength(1))
      expect(previous.bindList).not.toHaveBeenCalled()
      expect(latest.bindList).toHaveBeenCalledOnce()
    }
    finally {
      wrapper.unmount()
    }
  })
})
