import type { Component } from 'vue'
import type { Ui5ManagedObjectMetadata } from '../../packages/ui5-vue/src/ui5InputBaseMetadata'
import { provideUi5Models } from '@ui5-vue/core/ui5ModelContext'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, reactive } from 'vue'
import Ui5FlexBox from '../../packages/ui5-vue/src/Ui5FlexBox.vue'
import { ui5FlexBoxMetadata } from '../../packages/ui5-vue/src/ui5FlexBoxMetadata'
import Ui5HBox from '../../packages/ui5-vue/src/Ui5HBox.vue'
import { ui5HBoxMetadata } from '../../packages/ui5-vue/src/ui5HBoxMetadata'
import Ui5VBox from '../../packages/ui5-vue/src/Ui5VBox.vue'
import { ui5VBoxMetadata } from '../../packages/ui5-vue/src/ui5VBoxMetadata'

type Api = Record<string, (...args: any[]) => any>

const controls: Array<[string, Component, Ui5ManagedObjectMetadata]> = [
  ['sap.m.FlexBox', Ui5FlexBox, ui5FlexBoxMetadata],
  ['sap.m.HBox', Ui5HBox, ui5HBoxMetadata],
  ['sap.m.VBox', Ui5VBox, ui5VBoxMetadata],
]

describe.each(controls)('%s API contract', (name, component, metadata) => {
  it('exposes every public and inherited method of the pinned metadata', () => {
    const wrapper = mount(component)
    const api = wrapper.vm as unknown as Record<string, unknown>
    expect(metadata.getName()).toBe(name)
    expect(metadata.getAllPublicMethods().filter(method => typeof api[method] !== 'function')).toEqual([])
    wrapper.unmount()
  })

  it('reports every metadata property default through its getter', () => {
    const wrapper = mount(component)
    const api = wrapper.vm as unknown as Api
    const mismatches = Object.entries(metadata.getPropertyDefaults() as Record<string, unknown>).flatMap(([property, value]) => {
      const getter = api[`get${property[0]!.toUpperCase()}${property.slice(1)}`]
      if (typeof getter !== 'function')
        return []
      const actual = getter.call(api)
      return JSON.stringify(actual ?? null) === JSON.stringify(value ?? null) ? [] : [`${property}: ${JSON.stringify(actual)} !== ${JSON.stringify(value)}`]
    })
    expect(mismatches).toEqual([])
    wrapper.unmount()
  })

  it('merges consumer classes and styles onto the control root', () => {
    const wrapper = mount(component, { attrs: { class: 'tw-ml-2 custom-box', style: { marginTop: '3px' } } })
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMFlexBox', 'tw-ml-2', 'custom-box']))
    expect((wrapper.element as HTMLElement).style.marginTop).toBe('3px')
    wrapper.unmount()
  })
})

describe('shared Control base layer', () => {
  it('refreshes plain model bindings through checkUpdate and refresh', () => {
    let width = '10rem'
    const wrapper = mount(Ui5FlexBox)
    const api = wrapper.vm as unknown as Api
    api.setModel({ getProperty: () => width })
    api.bindProperty('width', '/width')
    const binding = api.getBinding('width')
    expect(api.getWidth()).toBe('10rem')
    width = '20rem'
    binding.checkUpdate()
    expect(api.getWidth()).toBe('20rem')
    width = '30rem'
    binding.refresh()
    expect(api.getWidth()).toBe('30rem')
    wrapper.unmount()
  })

  it('stores generated properties reactively and emits updates', () => {
    const updates: unknown[] = []
    const wrapper = mount(Ui5FlexBox, { attrs: { 'onUpdate:busy': (value: unknown) => updates.push(value) } })
    const api = wrapper.vm as unknown as Api
    expect(api.getBusy()).toBe(false)
    expect(api.isBusy()).toBe(false)
    api.setBusy(true)
    expect(api.isBusy()).toBe(true)
    expect(api.getProperty('busyIndicatorDelay')).toBe(1000)
    expect(api.prop('busyIndicatorDelay', 10).prop('busyIndicatorDelay')).toBe(10)
    expect(api.isPropertyInitial('busy')).toBe(false)
    api.resetProperty('busy')
    expect(api.getBusy()).toBe(false)
    expect(updates).toEqual([true, false])
    expect(() => api.setProperty('unknown', 1)).toThrow('Property "unknown" does not exist')
  })

  it('updates generated properties from the parent without discarding unrelated overrides', async () => {
    const wrapper = mount(Ui5FlexBox, { attrs: { 'busy': false, 'busy-indicator-delay': 100 } })
    const api = wrapper.vm as unknown as Api
    try {
      expect(api.getProperty('busyIndicatorDelay')).toBe(100)
      api.setBusy(true)
      await wrapper.setProps({ 'busy-indicator-delay': 250 } as Record<string, unknown>)
      expect(api.isBusy()).toBe(true)
      expect(api.getProperty('busyIndicatorDelay')).toBe(250)
      await wrapper.setProps({ busy: true } as Record<string, unknown>)
      await wrapper.setProps({ busy: false } as Record<string, unknown>)
      expect(api.isBusy()).toBe(false)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('manages generated aggregations, parents and associations', () => {
    const api = mount(Ui5FlexBox).vm as unknown as Api
    const child = { getId: () => 'data-1', setParent: vi.fn(), getKey: () => 'k', getValue: () => 'v', isA: () => false }
    api.addCustomData(child)
    expect(child.setParent.mock.calls[0]![1]).toBe('customData')
    expect(api.getAggregation('customData')).toEqual([child])
    expect(api.indexOfCustomData(child)).toBe(0)
    expect(api.data('k')).toBe('v')
    expect(api.data('extra', 1).data()).toEqual({ k: 'v', extra: 1 })
    expect(api.removeCustomData(child)).toBe(child)
    expect(child.setParent).toHaveBeenLastCalledWith(null)
    const layoutData = { getId: () => 'layout' }
    expect(api.setLayoutData(layoutData).getLayoutData()).toBe(layoutData)
    expect(api.destroyLayoutData().getLayoutData()).toBeNull()
    api.setFieldHelpDisplay({ getId: () => 'help' })
    expect(api.getAssociation('fieldHelpDisplay')).toBe('help')
  })

  it('runs the generic and named event registry, including once and preventDefault', () => {
    const wrapper = mount(Ui5FlexBox)
    const api = wrapper.vm as unknown as Api
    const handler = vi.fn()
    const once = vi.fn()
    api.attachEvent('parseError', { tag: 1 }, handler)
    api.attachEventOnce('parseError', once)
    expect(api.hasListeners('parseError')).toBe(true)
    api.fireParseError({ property: 'x' })
    api.fireEvent('parseError', {})
    expect(handler).toHaveBeenCalledTimes(2)
    expect(handler.mock.calls[0]![0].getParameter('property')).toBe('x')
    expect(handler.mock.calls[0]![1]).toEqual({ tag: 1 })
    expect(once).toHaveBeenCalledTimes(1)
    api.detachParseError(handler)
    expect(api.hasListeners('parseError')).toBe(false)
    api.attachEvent('custom', (event: { preventDefault: () => void }) => event.preventDefault())
    expect(api.fireEvent('custom', {}, true)).toBe(false)
    const validate = vi.fn()
    api.attachEvent('validateFieldGroup', validate)
    api.setFieldGroupIds(['g'])
    api.triggerValidateFieldGroup(['g'])
    expect(validate).toHaveBeenCalledTimes(1)
    expect(api.hasListeners('validateFieldGroup')).toBe(true)
  })

  it('dispatches event delegates, browser events and rendering hooks on the root', async () => {
    const wrapper = mount(Ui5FlexBox, { attachTo: document.body })
    const api = wrapper.vm as unknown as Api
    const delegate = { onclick: vi.fn(), onsapenter: vi.fn(), onAfterRendering: vi.fn() }
    const browser = vi.fn()
    api.addEventDelegate(delegate).attachBrowserEvent('mouseover click', browser)
    wrapper.element.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    wrapper.element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    wrapper.element.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }))
    expect(delegate.onclick).toHaveBeenCalledTimes(1)
    expect(delegate.onsapenter).toHaveBeenCalledTimes(1)
    expect(browser).toHaveBeenCalledTimes(2)
    api.setGap('1rem')
    await nextTick()
    expect(delegate.onAfterRendering).toHaveBeenCalled()
    api.removeEventDelegate(delegate).detachBrowserEvent('click mouseover', browser)
    wrapper.element.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(delegate.onclick).toHaveBeenCalledTimes(1)
    expect(browser).toHaveBeenCalledTimes(2)
    const selection = new Event('selectstart', { cancelable: true })
    api.allowTextSelection(false)
    wrapper.element.dispatchEvent(selection)
    expect(selection.defaultPrevented).toBe(true)
    wrapper.unmount()
  })

  it('binds properties, aggregations and objects through the model context (two-way)', async () => {
    const data = reactive({ box: { width: '10rem', busy: true }, rows: [{ id: 'a' }, { id: 'b' }] })
    const model = {
      getProperty: (path: string) => path.split('/').filter(Boolean).reduce<any>((value, key) => value?.[key], data),
      setProperty: (path: string, value: unknown) => {
        const keys = path.split('/').filter(Boolean)
        const last = keys.pop()!
        keys.reduce<any>((target, key) => target[key], data)[last] = value
      },
    }
    let api!: Api
    const Host = defineComponent({
      setup() {
        provideUi5Models({ '': model })
        return () => h(Ui5FlexBox, { ref: (value: unknown) => api = value as Api })
      },
    })
    const wrapper = mount(Host)
    api.bindObject('/box')
    expect(api.getElementBinding().getPath()).toBe('/box')
    api.bindProperty('width', 'width')
    api.bindProperty('busy', { path: 'busy', mode: 'OneWay' })
    expect(api.getWidth()).toBe('10rem')
    expect(api.isBound('width')).toBe(true)
    expect(api.getBindingPath('width')).toBe('width')
    data.box.width = '20rem'
    expect(api.getWidth()).toBe('20rem')
    api.setWidth('30rem')
    expect(data.box.width).toBe('30rem')
    api.setBusy(false)
    expect(data.box.busy).toBe(true)
    api.unbindProperty('width')
    expect(api.getWidth()).toBe('')
    api.unbindObject()
    api.bindAggregation('customData', { path: '/rows', factory: (id: string, context: { getProperty: (path: string) => unknown }) => ({ getId: () => id, getKey: () => context.getProperty('id'), getValue: () => true }) })
    expect(api.getCustomData().map((entry: Api) => entry.getKey())).toEqual(['a', 'b'])
    data.rows.push({ id: 'c' })
    await nextTick()
    expect(api.getCustomData()).toHaveLength(3)
    api.unbindAggregation('customData')
    expect(api.getCustomData()).toEqual([])
    wrapper.unmount()
  })

  it('applies settings, finds aggregated objects, focuses, places, clones and destroys', async () => {
    const wrapper = mount(Ui5FlexBox, { attachTo: document.body, props: { id: 'base-box' } })
    const api = wrapper.vm as unknown as Api
    const press = vi.fn()
    const control = { getId: () => 'c1', isA: (type: string) => type === 'sap.ui.core.Control' || type === 'sap.ui.core.Element', checkFieldGroupIds: () => true, setParent: vi.fn() }
    api.applySettings({ width: '5rem', busyIndicatorSize: 'Large', dependents: [control], validationError: press })
    expect(api.getWidth()).toBe('5rem')
    expect(api.getBusyIndicatorSize()).toBe('Large')
    expect(api.findAggregatedObjects()).toEqual([control])
    expect(api.findElements(true)).toEqual([control])
    expect(api.getControlsByFieldGroupId('any')).toEqual([control])
    api.fireValidationError({})
    expect(press).toHaveBeenCalled()
    expect(api.getIdForLabel()).toBe('base-box')
    expect(api.getInterface().getId()).toBe('base-box')
    api.setTooltip('Tip')
    expect(api.getTooltip_AsString()).toBe('Tip')
    expect(api.getTooltip_Text()).toBe('Tip')
    expect(api.isFocusable()).toBe(false)
    const clone = api.clone('copy')
    expect(clone.props.id).toBe('base-box-copy')
    const target = document.createElement('section')
    document.body.appendChild(target)
    api.placeAt(target)
    await nextTick()
    expect(target.firstElementChild).toBe(wrapper.element)
    api.destroy()
    expect(api.isDestroyed()).toBe(true)
    expect(control.setParent.mock.calls[0]![1]).toBe('dependents')
    expect(target.children).toHaveLength(0)
    target.remove()
  })
})
