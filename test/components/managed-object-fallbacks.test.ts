import { describe, expect, it, vi } from 'vitest'
import { createMetadata, ui5ControlMetadata } from '../../packages/ui5-vue/src/ui5InputBaseMetadata'
import { withUi5ManagedObjectFallbacks } from '../../packages/ui5-vue/src/ui5ManagedObjectFallbacks'

const metadata = createMetadata(
  'test.FallbackControl',
  'test',
  ui5ControlMetadata,
  { text: { name: 'text', type: 'string', defaultValue: '' } },
  { items: { name: 'items', type: 'sap.ui.core.Control', multiple: true, singularName: 'item' } },
  { ariaLabelledBy: { name: 'ariaLabelledBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaLabelledBy' } },
  { press: { name: 'press' } },
)

function createApi() {
  const state = { text: '', items: [] as string[], labels: [] as string[], parent: null as unknown }
  const api: Record<string, unknown> = {
    getDomRef: () => 'root',
    getProperty: (name: 'text') => state[name],
    setProperty: (name: 'text', value: string) => {
      state[name] = value
      return api
    },
    getItems: () => [...state.items],
    addItem: (item: string) => {
      state.items.push(item)
      return api
    },
    insertItem: (item: string, index: number) => {
      state.items.splice(index, 0, item)
      return api
    },
    indexOfItem: (item: string) => state.items.indexOf(item),
    removeAllItems: () => state.items.splice(0),
    addAriaLabelledBy: (id: string) => {
      state.labels.push(id)
      return api
    },
    getAriaLabelledBy: () => [...state.labels],
    getParent: () => state.parent,
    attachEvent: vi.fn(() => api),
    detachEvent: vi.fn(() => api),
  }
  return { api: withUi5ManagedObjectFallbacks(api, metadata), state }
}

describe('managedObject fallbacks', () => {
  it('maps the generic aggregation and association API onto the named methods', () => {
    const { api } = createApi()
    const call = (name: string, ...args: unknown[]) => (api[name] as (...values: unknown[]) => unknown)(...args)
    call('addAggregation', 'items', 'b')
    call('insertAggregation', 'items', 'a', 0)
    expect(call('getAggregation', 'items')).toEqual(['a', 'b'])
    expect(call('indexOfAggregation', 'items', 'b')).toBe(1)
    expect(call('removeAllAggregation', 'items')).toEqual(['a', 'b'])
    call('addAssociation', 'ariaLabelledBy', 'label-1')
    expect(call('getAssociation', 'ariaLabelledBy')).toEqual(['label-1'])
    expect(() => call('getAggregation', 'unknown')).toThrow('Aggregation "unknown" does not exist')
  })

  it('tracks initial properties against metadata defaults and resets them', () => {
    const { api, state } = createApi()
    const call = (name: string, ...args: unknown[]) => (api[name] as (...values: unknown[]) => unknown)(...args)
    expect(call('isPropertyInitial', 'text')).toBe(true)
    state.text = 'changed'
    expect(call('isPropertyInitial', 'text')).toBe(false)
    expect(call('resetProperty', 'text')).toBe(api)
    expect(state.text).toBe('')
  })

  it('provides Element defaults and keeps a fallback setParent visible through getParent', () => {
    const { api } = createApi()
    const call = (name: string, ...args: unknown[]) => (api[name] as (...values: unknown[]) => unknown)(...args)
    expect(call('getFocusDomRef')).toBe('root')
    expect(call('getUIArea')).toBeNull()
    expect(call('getAccessibilityInfo')).toBeNull()
    expect(call('refreshDataState')).toBeUndefined()
    const parent = { id: 'parent' }
    call('setParent', parent, 'content')
    expect(call('getParent')).toBe(parent)
    expect(call('getEventingParent')).toBe(parent)
  })

  it('reports listeners attached through the control event API', () => {
    const { api } = createApi()
    const call = (name: string, ...args: unknown[]) => (api[name] as (...values: unknown[]) => unknown)(...args)
    const handler = () => {}
    expect(call('hasListeners', 'press')).toBe(false)
    call('attachEvent', 'press', handler)
    expect(call('hasListeners', 'press')).toBe(true)
    call('detachEvent', 'press', handler)
    expect(call('hasListeners', 'press')).toBe(false)
  })
})
