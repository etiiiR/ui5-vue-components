import type { Ui5PopoverLifecycleEvent, Ui5PopoverPublicApi, Ui5PopoverValidateFieldGroupEvent } from '../../packages/ui5-vue/src/ui5Popover'
import { createJsonModel } from '@ui5-vue/core/models/jsonModel'
import { provideUi5Models, useUi5ModelContext } from '@ui5-vue/core/ui5ModelContext'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { mountUi5Popover } from '../../packages/ui5-vue/src/mountUi5Popover'
import { sapIconRegistry } from '../../packages/ui5-vue/src/ui5IconRegistry'
import Ui5Popover from '../../packages/ui5-vue/src/Ui5Popover.vue'

describe('popover', () => {
  it('retains an explicit base context when binding a relative object path', async () => {
    const wrapper = mount(Ui5Popover)
    const api = wrapper.vm as unknown as Ui5PopoverPublicApi
    const model = createJsonModel({ orders: [{ customer: { name: 'First' } }, { customer: { name: 'Second' } }] })
    api.setModel(model).setBindingContext(model.getContext('/orders/0')).bindObject('customer').bindProperty('title', 'name')
    await flushPromises()
    expect(api.getBindingContext()?.getPath()).toBe('/orders/0/customer')
    expect(api.getTitle()).toBe('First')
    api.setBindingContext(model.getContext('/orders/1'))
    await flushPromises()
    expect(api.getTitle()).toBe('Second')
    api.unbindObject()
    expect(api.getBindingContext()?.getPath()).toBe('/orders/1')
    wrapper.unmount()
  })
  it('honors explicitly cancellable generic events without cancelling noncancellable events', () => {
    const wrapper = mount(Ui5Popover)
    const api = wrapper.vm as unknown as Ui5PopoverPublicApi
    api.attachEvent('cancel', (event: { preventDefault: () => void }) => event.preventDefault())
    expect(api.fireEvent('cancel', {}, true)).toBe(false)
    expect(api.fireEvent('cancel').getId()).toBe(api.getId())
    api.attachBeforeOpen(event => event.preventDefault())
    expect(api.fireEvent('beforeOpen', {}, true)).toBe(false)
    wrapper.unmount()
  })
  it('clones owned models and binding subscriptions independently through a Vue VNode', async () => {
    const wrapper = mount(Ui5Popover)
    const api = wrapper.vm as unknown as Ui5PopoverPublicApi
    const model = createJsonModel({ title: 'Shared model' })
    api.setModel(model).bindProperty('title', '/title')
    api.data('tag', 'original')
    const clone = api.clone('copy')
    api.unbindProperty('title', true)
    const clonedWrapper = mount(defineComponent({ render: () => clone }))
    const clonedApi = clonedWrapper.findComponent(Ui5Popover).vm as unknown as Ui5PopoverPublicApi
    await flushPromises()
    expect(clonedApi.getTitle()).toBe('Shared model')
    expect(clonedApi.data('tag')).toBe('original')
    model.setProperty('/title', 'Updated clone')
    await flushPromises()
    expect(clonedApi.getTitle()).toBe('Updated clone')
    expect(api.getTitle()).toBe('Shared model')
    clonedApi.data('tag', 'clone')
    expect(api.data('tag')).toBe('original')
    clonedWrapper.unmount()
    wrapper.unmount()
  })
  it('hosts a programmatic Popover through Vue mounting and releases its Teleport on unmount', async () => {
    const host = document.createElement('div')
    document.body.append(host)
    const mounted = mountUi5Popover(host, { title: 'Mounted' })
    mounted.control.openBy(host)
    await flushPromises()
    expect(mounted.control.getDomRef()?.textContent).toContain('Mounted')
    const id = mounted.control.getId()
    mounted.unmount()
    expect(document.getElementById(id)).toBeNull()
    host.remove()
  })
  it('stores custom data separately and renders only explicitly requested DOM data attributes', async () => {
    const wrapper = mount(Ui5Popover, { props: { open: true } })
    const api = wrapper.vm as unknown as Ui5PopoverPublicApi
    api.data({ internal: 42 }).data('tag', 'customer', true)
    await wrapper.vm.$nextTick()
    expect(api.data()).toEqual({ internal: 42, tag: 'customer' })
    expect(api.getDomRef()?.getAttribute('data-tag')).toBe('customer')
    expect(api.getDomRef()?.hasAttribute('data-internal')).toBe(false)
    api.data('tag', null)
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()?.hasAttribute('data-tag')).toBe(false)
    api.data(null)
    expect(api.getCustomData()).toEqual([])
    expect(api.data('missing')).toBeNull()
    expect(api.isA('sap.ui.core.PopupInterface')).toBe(true)
    wrapper.unmount()
  })

  it('routes native event delegates and render hooks and finds descendant field groups', async () => {
    const wrapper = mount(Ui5Popover, { props: { open: true }, slots: { default: '<input id="group-field" data-ui5-field-group-ids="customer,address">' } })
    const api = wrapper.vm as unknown as Ui5PopoverPublicApi
    await wrapper.vm.$nextTick()
    const keydown = vi.fn()
    const rendered = vi.fn()
    const delegate = { onkeydown: keydown, onAfterRendering: rendered }
    api.addEventDelegate(delegate)
    api.getDomRef()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'F2', bubbles: true }))
    expect(keydown).toHaveBeenCalledTimes(1)
    api.rerender()
    await wrapper.vm.$nextTick()
    expect(rendered).toHaveBeenCalled()
    expect(api.getControlsByFieldGroupId('customer').map(control => control.getId())).toEqual(['group-field'])
    api.removeEventDelegate(delegate)
    api.getDomRef()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'F2', bubbles: true }))
    expect(keydown).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('reports asynchronous formatter failures through inherited error events and emits model-context changes', async () => {
    const wrapper = mount(Ui5Popover)
    const api = wrapper.vm as unknown as Ui5PopoverPublicApi
    const errors = vi.fn()
    const changes = vi.fn()
    api.attachFormatError({ source: 'format' }, errors)
    api.attachModelContextChange(changes)
    api.setModel(createJsonModel({ title: 'Customer' }))
    api.bindProperty('title', { path: '/title', formatter: async () => {
      throw new Error('Invalid title')
    } })
    await flushPromises()
    expect(changes).toHaveBeenCalledTimes(1)
    expect(errors.mock.calls[0]?.[0].getParameter('message')).toBe('Invalid title')
    expect(errors.mock.calls[0]?.[1]).toEqual({ source: 'format' })
    api.detachFormatError(errors)
    wrapper.unmount()
  })
  it('applies reflected settings, tracks resets, clones Vue state and supports inherited focus', async () => {
    const wrapper = mount(Ui5Popover)
    const api = wrapper.vm as unknown as Ui5PopoverPublicApi
    expect(api.isPropertyInitial('title')).toBe(true)
    api.applySettings({ title: 'Customer', ariaLabelledBy: ['label'] })
    expect(api.isPropertyInitial('title')).toBe(false)
    const clone = api.clone('copy')
    expect(clone.props?.title).toBe('Customer')
    expect(clone.props?.id).toBe(`${api.getId()}-copy`)
    api.setAssociation('fieldHelpDisplay', { getId: () => 'help' })
    expect(api.getFieldHelpDisplay()).toBe('help')
    api.open()
    await wrapper.vm.$nextTick()
    api.focus({ preventScroll: true })
    expect(document.activeElement).toBe(api.getFocusDomRef())
    expect(api.getFocusInfo()).toEqual({ id: api.getId() })
    api.resetProperty('title')
    expect(api.isPropertyInitial('title')).toBe(true)
    expect(api.getTitle()).toBe('')
    wrapper.unmount()
  })

  it('destroys bindings and cancels pending popup callbacks without resurrecting the control', async () => {
    const wrapper = mount(Ui5Popover)
    const api = wrapper.vm as unknown as Ui5PopoverPublicApi
    const opened = vi.fn()
    const model = createJsonModel({ title: 'Original' })
    api.setModel(model).bindProperty('title', '/title')
    api.attachAfterOpen(opened).open()
    api.destroy()
    await wrapper.vm.$nextTick()
    expect(api.isDestroyed()).toBe(true)
    expect(api.isOpen()).toBe(false)
    expect(opened).not.toHaveBeenCalled()
    model.setProperty('/title', 'Detached')
    api.open()
    await wrapper.vm.$nextTick()
    expect(api.getTitle()).toBe('Original')
    expect(api.getDomRef()).toBeNull()
    wrapper.unmount()
  })
  it('keeps inherited collection aggregations separate from content and manages their child lifecycle', () => {
    const wrapper = mount(Ui5Popover)
    const api = wrapper.vm as unknown as Ui5PopoverPublicApi
    const parent = vi.fn()
    const destroy = vi.fn()
    const child = { getId: () => 'dependent', setParent: parent, destroy }
    api.addContent(h('p', 'Body'))
    api.addDependent(child).insertDependent(child, 0)
    expect(api.getDependents()).toEqual([child])
    expect(api.indexOfDependent(child)).toBe(0)
    expect(parent.mock.calls[0]?.[0].getId()).toBe(api.getId())
    api.addCustomData({ id: 'custom' }).addDragDropConfig({ id: 'drag' })
    expect(api.getContent()).toHaveLength(1)
    expect(api.getCustomData()).toEqual([{ id: 'custom' }])
    expect(api.removeDragDropConfig('drag')).toEqual({ id: 'drag' })
    expect(api.removeAllCustomData()).toEqual([{ id: 'custom' }])
    api.destroyDependents()
    expect(api.getDependents()).toEqual([])
    expect(parent).toHaveBeenLastCalledWith(null)
    expect(destroy).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })
  it('provides row binding contexts to cloned VNode templates and honors OneTime bindings', async () => {
    const ContextLabel = defineComponent({
      setup() {
        const models = useUi5ModelContext()
        return () => h('p', String(models.getBindingContext()?.getProperty?.('text')))
      },
    })
    const wrapper = mount(Ui5Popover, { props: { open: true } })
    const api = wrapper.vm as unknown as Ui5PopoverPublicApi
    const model = createJsonModel({ title: 'Original', rows: [{ text: 'First' }, { text: 'Second' }] })
    api.setModel(model).bindProperty('title', { path: '/title', mode: 'OneTime' })
    api.bindAggregation('content', { path: '/rows', template: h(ContextLabel) })
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()?.querySelector('.sapMPopoverScroll')?.textContent).toBe('FirstSecond')
    model.setProperty('/title', 'Changed')
    await wrapper.vm.$nextTick()
    expect(api.getTitle()).toBe('Original')
    wrapper.unmount()
  })
  it('resolves relative property bindings through object binding and restores inherited context on unbind', async () => {
    const model = createJsonModel({ customer: { title: 'Northwind' } })
    const wrapper = mount(Ui5Popover)
    const api = wrapper.vm as unknown as Ui5PopoverPublicApi
    api.setModel(model).bindObject('/customer').bindProperty('title', 'title')
    await wrapper.vm.$nextTick()
    expect(api.getTitle()).toBe('Northwind')
    expect(api.getBindingContextPath()).toBe('/customer')
    expect(api.getObjectBinding()?.getPath?.()).toBe('/customer')
    api.unbindProperty('title', true).unbindObject()
    expect(api.getBindingContext()).toBeUndefined()
    expect(api.getObjectBinding()).toBeUndefined()
    wrapper.unmount()
  })

  it('supports generic event data, context, once handlers and lifecycle dispatch', () => {
    const wrapper = mount(Ui5Popover)
    const api = wrapper.vm as unknown as Ui5PopoverPublicApi
    const listener = { calls: 0 }
    const handler = vi.fn(function (this: typeof listener, event, data) {
      this.calls++
      expect(event.getParameter('value')).toBe(42)
      expect(data).toEqual({ source: 'test' })
    })
    api.attachEventOnce('custom', { source: 'test' }, handler, listener)
    expect(api.hasListeners('custom')).toBe(true)
    api.fireEvent('custom', { value: 42 }).fireEvent('custom', { value: 42 })
    expect(listener.calls).toBe(1)
    expect(api.hasListeners('custom')).toBe(false)
    const lifecycle = vi.fn()
    api.attachEvent('beforeOpen', lifecycle).fireBeforeOpen()
    expect(lifecycle).toHaveBeenCalledTimes(1)
    api.detachEvent('beforeOpen', lifecycle).fireBeforeOpen()
    expect(lifecycle).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })
  it('binds properties and content to native model bindings and releases subscriptions', async () => {
    const model = createJsonModel({ title: 'Customer', rows: [{ text: 'Northwind' }] })
    const wrapper = mount(Ui5Popover)
    const api = wrapper.vm as unknown as Ui5PopoverPublicApi
    api.setModel(model)
    api.bindProperty('title', '/title')
    api.bindAggregation('content', { path: '/rows', factory: (id, context) => h('p', { id }, String(context.getProperty?.('text'))) })
    await wrapper.vm.$nextTick()
    expect(api.getTitle()).toBe('Customer')
    expect(api.getContent()).toHaveLength(1)
    model.setProperty('/title', 'Updated')
    await wrapper.vm.$nextTick()
    expect(api.getTitle()).toBe('Updated')
    api.setTitle('Edited')
    await wrapper.vm.$nextTick()
    expect(model.getProperty('/title')).toBe('Edited')
    expect(api.getBindingPath('title')).toBe('/title')
    api.unbindProperty('title', true)
    model.setProperty('/title', 'Detached')
    await wrapper.vm.$nextTick()
    expect(api.getTitle()).toBe('Edited')
    api.unbindAggregation('content')
    expect(api.isBound('content')).toBe(false)
    expect(api.getContent()).toEqual([])
    wrapper.unmount()
  })

  it('renders inherited busy and blocked layers and routes generic properties and associations', async () => {
    const wrapper = mount(Ui5Popover, { props: { open: true } })
    const api = wrapper.vm as unknown as Ui5PopoverPublicApi
    api.setProperty('busyIndicatorDelay', 0).setProperty('busy', true)
    await wrapper.vm.$nextTick()
    expect(api.getBusy()).toBe(true)
    expect(document.querySelector('.sapMPopover .sapUiLocalBusyIndicator')).not.toBeNull()
    api.setBusy(false).setBlocked(true)
    await wrapper.vm.$nextTick()
    expect(document.querySelector('.sapMPopover .sapUiBlockLayerOnly')).not.toBeNull()
    api.addAssociation('ariaLabelledBy', 'label')
    expect(api.getAssociation('ariaLabelledBy')).toEqual(['label'])
    expect(api.removeAllAssociation('ariaLabelledBy')).toEqual(['label'])
    expect(() => api.setProperty('offsetX', 'bad')).toThrow()
    api.resetProperty('busy')
    expect(api.getProperty('busy')).toBe(false)
    wrapper.unmount()
  })
  it('exposes every locally declared public metadata method', () => {
    const wrapper = mount(Ui5Popover)
    const api = wrapper.vm as unknown as Ui5PopoverPublicApi
    const methods = api as unknown as Record<string, unknown>
    expect(api.getMetadata().getPublicMethods().filter(name => typeof methods[name] !== 'function')).toEqual([])
    wrapper.unmount()
  })
  it('clears all ARIA associations and destroys initial focus', async () => {
    const wrapper = mount(Ui5Popover, { props: { open: true, ariaLabelledBy: ['label-a', 'label-b'], ariaDescribedBy: ['help'], initialFocus: 'field' } })
    const api = wrapper.vm as unknown as Ui5PopoverPublicApi
    await wrapper.vm.$nextTick()
    expect(api.removeAllAriaLabelledBy()).toEqual(['label-a', 'label-b'])
    expect(api.removeAllAriaDescribedBy()).toEqual(['help'])
    expect(api.destroyInitialFocus().getId()).toBe(api.getId())
    await wrapper.vm.$nextTick()
    expect(api.getAriaLabelledBy()).toEqual([])
    expect(api.getAriaDescribedBy()).toEqual([])
    expect(api.getInitialFocus()).toBeNull()
    expect(api.getDomRef()?.hasAttribute('aria-describedby')).toBe(false)
    expect(api.removeAllAriaLabelledBy()).toEqual([])
    wrapper.unmount()
  })

  it('fires lifecycle APIs without changing popup state', () => {
    const wrapper = mount(Ui5Popover)
    const api = wrapper.vm as unknown as Ui5PopoverPublicApi
    const opener = document.createElement('button')
    for (const [attach, fire, eventName] of [
      ['attachBeforeOpen', 'fireBeforeOpen', 'beforeOpen'],
      ['attachAfterOpen', 'fireAfterOpen', 'afterOpen'],
      ['attachBeforeClose', 'fireBeforeClose', 'beforeClose'],
      ['attachAfterClose', 'fireAfterClose', 'afterClose'],
    ] as const) {
      const handler = vi.fn()
      api[attach](handler)
      expect(api[fire]({ openBy: opener }).getId()).toBe(api.getId())
      expect(handler.mock.calls[0]?.[0].getSource().getId()).toBe(api.getId())
      expect(handler.mock.calls[0]?.[0].getParameter('openBy')).toBe(opener)
      expect(wrapper.emitted(eventName)).toHaveLength(1)
    }
    expect(api.isOpen()).toBe(false)
    wrapper.unmount()
  })
  it('inherits named model and binding context APIs and allows local overrides', () => {
    const parentModel = { protocol: 'OData V4' }
    const ownModel = { protocol: 'OData V2' }
    const parentContext = { getPath: () => '/Notifications' }
    const ownContext = { getPath: () => '/Notifications/3' }
    const wrapper = mount(defineComponent({
      setup() {
        provideUi5Models({ alerts: parentModel }).setBindingContext(parentContext, 'alerts')
        return () => h(Ui5Popover, { id: 'popover-model-api' })
      },
    }))
    const api = wrapper.findComponent(Ui5Popover).vm as unknown as Ui5PopoverPublicApi

    expect(api.getModel('alerts')).toBe(parentModel)
    expect(api.hasModel()).toBe(true)
    expect(api.hasModel('alerts')).toBe(true)
    expect(api.getOwnModels().has('alerts')).toBe(false)
    expect(api.getBindingContext('alerts')).toBe(parentContext)
    expect(api.getBindingContextPath('alerts')).toBe('/Notifications')

    api.setModel(ownModel, 'alerts').setBindingContext(ownContext, 'alerts')
    expect(api.getModel('alerts')).toBe(ownModel)
    expect(api.getOwnModels().get('alerts')).toBe(ownModel)
    expect(api.getBindingContextPath('alerts')).toBe('/Notifications/3')
    api.setModel(null, 'alerts').setBindingContext(null, 'alerts')
    expect(api.getModel('alerts')).toBe(parentModel)
    expect(api.getBindingContext('alerts')).toBeNull()
    api.setBindingContext(undefined, 'alerts')
    expect(api.getBindingContext('alerts')).toBe(parentContext)
    expect(api.getBindingContextPath('alerts')).toBe('/Notifications')
    wrapper.unmount()
  })

  afterEach(() => {
    document.body.querySelectorAll('.sapMPopoverBlockLayer').forEach(element => element.remove())
    document.body.querySelectorAll('.sapMPopover.sapMPopup-CTX').forEach(element => element.remove())
    document.body.querySelectorAll('[data-popover-test-trigger]').forEach(element => element.remove())
  })

  it('implements inherited Control field groups and validation events', async () => {
    const wrapper = mount(Ui5Popover, { props: { id: 'field-group-popover', open: true, fieldGroupIds: ['general', 'address'] } })
    const api = wrapper.vm as unknown as Ui5PopoverPublicApi
    await wrapper.vm.$nextTick()
    const root = document.getElementById('field-group-popover')!

    expect(api.getFieldGroupIds()).toEqual(['general', 'address'])
    expect(api.checkFieldGroupIds('general,address')).toBe(true)
    expect(root.dataset.ui5FieldGroupIds).toBe('general,address')
    api.setFieldGroupIds(['profile'])
    expect(api.getFieldGroupIds()).toEqual(['profile'])
    expect(wrapper.emitted('update:fieldGroupIds')).toEqual([[['profile']]])

    api.fireValidateFieldGroup({ fieldGroupIds: ['profile'] })
    const event = wrapper.emitted('validateFieldGroup')?.[0]?.[0] as Ui5PopoverValidateFieldGroupEvent
    expect(event.getSource().getId()).toBe('field-group-popover')
    expect(event.parameters.fieldGroupIds).toEqual(['profile'])

    const listenerContext = { name: 'popover listener' }
    const listener = vi.fn(function (this: typeof listenerContext, receivedEvent: Ui5PopoverValidateFieldGroupEvent, data?: unknown) {
      expect(this).toBe(listenerContext)
      expect(receivedEvent.getParameter('fieldGroupIds')).toEqual(['profile'])
      expect(data).toBe('validation data')
    })
    api.attachValidateFieldGroup('validation data', listener, listenerContext).triggerValidateFieldGroup(['profile'])
    expect(listener).toHaveBeenCalledOnce()
    api.detachValidateFieldGroup(listener, listenerContext).triggerValidateFieldGroup(['profile'])
    expect(listener).toHaveBeenCalledOnce()

    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    expect(wrapper.emitted('validateFieldGroup')?.[3]?.[0]).toMatchObject({ parameters: { fieldGroupIds: ['profile'] } })
    const outsideGroup = document.createElement('button')
    outsideGroup.dataset.ui5FieldGroupIds = 'other'
    document.body.append(outsideGroup)
    root.dispatchEvent(new FocusEvent('focusout', { relatedTarget: outsideGroup, bubbles: true }))
    expect(wrapper.emitted('validateFieldGroup')?.[4]?.[0]).toMatchObject({ parameters: { fieldGroupIds: ['profile'] } })
    outsideGroup.remove()
    wrapper.unmount()
  })

  it('implements inherited Control visibility and ignores openBy while hidden', async () => {
    const wrapper = mount(Ui5Popover, { attachTo: document.body, props: { id: 'hidden-popover', visible: false } })
    const api = wrapper.vm as unknown as Ui5PopoverPublicApi
    const opener = document.createElement('button')
    opener.dataset.popoverTestTrigger = 'true'
    opener.id = 'hidden-popover-opener'
    document.body.append(opener)

    expect(api.getVisible()).toBe(false)
    expect(api.getMetadata().getProperty('visible')).toMatchObject({ type: 'boolean', defaultValue: true })
    expect(api.openBy(opener).isOpen()).toBe(false)
    expect(wrapper.emitted('beforeOpen')).toBeUndefined()
    expect(document.querySelector('#hidden-popover')).toBeNull()

    api.setVisible(true)
    expect(api.getVisible()).toBe(true)
    expect(wrapper.emitted('update:visible')).toEqual([[true]])
    await wrapper.setProps({ visible: true })
    api.openBy(opener)
    await wrapper.vm.$nextTick()
    expect(api.isOpen()).toBe(true)
    expect(document.querySelector('#hidden-popover')).not.toBeNull()

    await wrapper.setProps({ visible: false })
    expect(api.getVisible()).toBe(false)
    expect(wrapper.emitted('update:visible')).toEqual([[true]])
    api.close()
    opener.remove()
    wrapper.unmount()
  })

  it('defaults inherited Control visibility to true without coupling it to open state', async () => {
    const wrapper = mount(Ui5Popover, { attachTo: document.body, props: { id: 'visible-popover' } })
    const api = wrapper.vm as unknown as Ui5PopoverPublicApi
    const opener = document.createElement('button')
    opener.dataset.popoverTestTrigger = 'true'
    document.body.append(opener)

    expect(api.getVisible()).toBe(true)
    expect(api.isOpen()).toBe(false)
    api.openBy(opener)
    await wrapper.vm.$nextTick()
    expect(api.getVisible()).toBe(true)
    expect(api.isOpen()).toBe(true)
    expect(document.querySelector('#visible-popover')).not.toBeNull()

    api.close()
    expect(api.getVisible()).toBe(true)
    expect(api.isOpen()).toBe(false)
    opener.remove()
    wrapper.unmount()
  })

  it('supports inherited tooltip getters, rendering, and cleanup', async () => {
    const wrapper = mount(Ui5Popover, { attachTo: document.body, props: { open: true, tooltip: 'Popover hint' } })
    const api = wrapper.vm as unknown as Ui5PopoverPublicApi
    await wrapper.vm.$nextTick()

    expect(api.getTooltip()).toBe('Popover hint')
    expect(api.getTooltip_AsString()).toBe('Popover hint')
    expect(api.getTooltip_Text()).toBe('Popover hint')
    expect(document.querySelector('.sapMPopover')?.getAttribute('title')).toBe('Popover hint')

    const tooltipBase = { getText: () => 'Tooltip object text', destroy: vi.fn() }
    api.setTooltip(tooltipBase)
    await wrapper.vm.$nextTick()
    expect(api.getTooltip()).toBe(tooltipBase)
    expect(api.getTooltip_AsString()).toBeUndefined()
    expect(api.getTooltip_Text()).toBe('Tooltip object text')
    expect(document.querySelector('.sapMPopover')?.hasAttribute('title')).toBe(false)

    api.destroyTooltip()
    expect(tooltipBase.destroy).toHaveBeenCalledOnce()
    expect(api.getTooltip()).toBeNull()
    expect(wrapper.emitted('update:tooltip')).toEqual([[tooltipBase], [null]])
    wrapper.unmount()
  })

  it('resolves an HTMLElement supplied through the openBy prop', async () => {
    const opener = document.createElement('button')
    document.body.append(opener)
    const wrapper = mount(Ui5Popover, { attachTo: document.body, props: { open: true, openBy: opener } })
    await flushPromises()
    expect(wrapper.emitted('beforeOpen')?.[0]?.[0]).toMatchObject({ openBy: opener })
    wrapper.unmount()
    opener.remove()
  })

  it('opens beside its trigger, emits lifecycle events and returns focus after Escape', async () => {
    const trigger = document.createElement('button')
    trigger.dataset.popoverTestTrigger = 'true'
    trigger.getBoundingClientRect = () => ({ x: 100, y: 100, left: 100, top: 100, right: 140, bottom: 130, width: 40, height: 30, toJSON: () => ({}) })
    document.body.append(trigger)
    const wrapper = mount(Ui5Popover, { attachTo: document.body, props: { id: 'test-popover', title: 'Details' } })

    ;(wrapper.vm as unknown as { openBy: (target: HTMLElement) => void }).openBy(trigger)
    await wrapper.vm.$nextTick()
    const popup = document.body.querySelector<HTMLElement>('#test-popover')!
    expect(popup).not.toBeNull()
    expect(popup.classList.contains('sapMPopoverRight')).toBe(true)
    expect(popup.classList.contains('sapUiPopupWithPadding')).toBe(false)
    expect(popup.querySelector('.sapMPopoverWrapper .sapMPopoverScroll')).not.toBeNull()
    expect(popup.querySelector('.sapMPopoverArr.sapMPopoverArrLeft')).not.toBeNull()
    expect(document.activeElement).toBe(popup)
    expect(wrapper.emitted('update:open')?.[0]).toEqual([true])
    expect(wrapper.emitted('afterOpen')).toHaveLength(1)

    popup.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await wrapper.vm.$nextTick()
    expect(document.body.querySelector('#test-popover')).toBeNull()
    expect(wrapper.emitted('afterClose')).toHaveLength(1)
    expect(document.activeElement).toBe(trigger)

    ;(wrapper.vm as unknown as { openBy: (target: HTMLElement) => void }).openBy(trigger)
    await wrapper.vm.$nextTick()
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    await wrapper.vm.$nextTick()
    expect(document.body.querySelector('#test-popover')).toBeNull()
    expect(wrapper.emitted('afterClose')).toHaveLength(2)
    wrapper.unmount()
  })

  it('treats Popup integration content as inside the open Popover', async () => {
    const trigger = document.createElement('button')
    document.body.append(trigger)
    const integratedContent = document.createElement('button')
    integratedContent.setAttribute('data-sap-ui-integration-popup-content', 'false')
    document.body.append(integratedContent)
    const wrapper = mount(Ui5Popover, { attachTo: document.body, props: { id: 'integration-content-popover' } })
    const api = wrapper.vm as unknown as Ui5PopoverPublicApi

    api.openBy(trigger)
    await wrapper.vm.$nextTick()
    integratedContent.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    await wrapper.vm.$nextTick()
    expect(api.isOpen()).toBe(true)

    integratedContent.removeAttribute('data-sap-ui-integration-popup-content')
    integratedContent.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    await wrapper.vm.$nextTick()
    expect(api.isOpen()).toBe(false)

    wrapper.unmount()
    trigger.remove()
    integratedContent.remove()
  })

  it('supports inherited attach and detach methods for lifecycle events', async () => {
    const trigger = document.createElement('button')
    trigger.dataset.popoverTestTrigger = 'true'
    document.body.append(trigger)
    const wrapper = mount(Ui5Popover, { attachTo: document.body, props: { id: 'popover-lifecycle-api' } })
    const api = wrapper.vm as unknown as Ui5PopoverPublicApi
    const context = { name: 'lifecycle listener' }
    const beforeOpen = vi.fn(function (this: typeof context, event: Ui5PopoverLifecycleEvent, data?: unknown) {
      expect(this).toBe(context)
      expect(data).toBe('open data')
      expect(event.getId()).toBe('beforeOpen')
      expect(event.getSource().getId()).toBe(api.getId())
      expect(event.getParameter('openBy')).toBe(trigger)
      event.preventDefault?.()
    })

    expect(api.attachBeforeOpen('open data', beforeOpen, context).getId()).toBe(api.getId())
    api.openBy(trigger)
    expect(beforeOpen).toHaveBeenCalledOnce()
    expect(api.isOpen()).toBe(true)
    expect(wrapper.emitted('beforeOpen')).toHaveLength(1)
    await wrapper.vm.$nextTick()

    api.detachBeforeOpen(beforeOpen, context)
    const afterOpen = vi.fn()
    const afterClose = vi.fn(function (this: typeof context, _event: Ui5PopoverLifecycleEvent, data?: unknown) {
      expect(this).toBe(context)
      expect(data).toBe('close data')
    })
    api.attachAfterOpen(afterOpen)
    // The first open completed before registration, so reopen to exercise afterOpen.
    api.close()
    await wrapper.vm.$nextTick()
    api.openBy(trigger)
    await wrapper.vm.$nextTick()
    expect(afterOpen).toHaveBeenCalledOnce()
    expect((afterOpen.mock.calls[0]?.[0] as Ui5PopoverLifecycleEvent).getParameters().openBy).toBe(trigger)

    api.attachAfterClose('close data', afterClose, context)
    api.close()
    await wrapper.vm.$nextTick()
    expect(afterClose).toHaveBeenCalledOnce()
    expect(afterClose.mock.contexts[0]).toBe(context)
    expect(afterClose.mock.calls[0]?.[1]).toBe('close data')
    api.detachAfterOpen(afterOpen).detachAfterClose(afterClose, context)
    api.openBy(trigger)
    await wrapper.vm.$nextTick()
    expect(afterOpen).toHaveBeenCalledOnce()
    api.close()
    await wrapper.vm.$nextTick()
    expect(afterClose).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('allows the suggestion picker to keep initial focus on its external input', async () => {
    const input = document.createElement('input')
    document.body.append(input)
    const wrapper = mount(Ui5Popover, { attachTo: document.body, props: { open: true, initialFocus: input }, slots: { default: '<button>Suggestion</button>' } })
    await flushPromises()
    expect(document.activeElement).toBe(input)
    wrapper.unmount()
    input.remove()
  })

  it('honors initialFocus and cycles Tab and Shift+Tab within the popover', async () => {
    const wrapper = mount(Ui5Popover, {
      attachTo: document.body,
      props: { open: true, title: 'Actions', initialFocus: 'popover-last-action' },
      slots: {
        beginButton: '<button id="popover-first-action" type="button">Back</button>',
        endButton: '<button id="popover-last-action" type="button">Open</button>',
      },
    })
    await wrapper.vm.$nextTick()
    const popup = document.body.querySelector<HTMLElement>('.sapMPopover')!
    const first = document.getElementById('popover-first-action')!
    const last = document.getElementById('popover-last-action')!

    expect(document.activeElement).toBe(last)
    last.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }))
    expect(document.activeElement).toBe(first)
    first.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }))
    expect(document.activeElement).toBe(last)
    expect(popup.contains(document.activeElement)).toBe(true)
    wrapper.unmount()
  })

  it('closes and reopens on a different opener while preserving the new focus target', async () => {
    const first = document.createElement('button')
    const second = document.createElement('button')
    first.dataset.popoverTestTrigger = 'true'
    second.dataset.popoverTestTrigger = 'true'
    first.id = 'popover-first-trigger'
    second.id = 'popover-second-trigger'
    first.getBoundingClientRect = () => ({ x: 100, y: 100, left: 100, top: 100, right: 140, bottom: 130, width: 40, height: 30, toJSON: () => ({}) })
    second.getBoundingClientRect = () => ({ x: 400, y: 100, left: 400, top: 100, right: 440, bottom: 130, width: 40, height: 30, toJSON: () => ({}) })
    document.body.append(first, second)
    const wrapper = mount(Ui5Popover, { attachTo: document.body, props: { id: 'reopened-popover', title: 'Actions' } })
    const api = wrapper.vm as unknown as { openBy: (target: HTMLElement) => unknown }

    api.openBy(first)
    await wrapper.vm.$nextTick()
    const firstLeft = document.querySelector<HTMLElement>('#reopened-popover')?.style.left
    api.openBy(second)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()

    expect(document.querySelector('#reopened-popover')).not.toBeNull()
    expect(document.querySelector<HTMLElement>('#reopened-popover')?.style.left).not.toBe(firstLeft)
    expect(wrapper.emitted('beforeOpen')).toHaveLength(2)
    expect(wrapper.emitted('afterOpen')).toHaveLength(2)
    expect(wrapper.emitted('beforeClose')).toHaveLength(1)
    expect(wrapper.emitted('afterClose')).toHaveLength(1)
    expect((wrapper.emitted('afterClose')?.[0][0] as { openBy: HTMLElement }).openBy).toBe(first)
    expect((wrapper.emitted('afterOpen')?.[1][0] as { openBy: HTMLElement }).openBy).toBe(second)
    expect(document.activeElement).not.toBe(first)
    expect(document.activeElement).toBe(document.querySelector('#reopened-popover'))
    wrapper.unmount()
  })

  it('keeps a bottom popover inside the SAPUI5 viewport edge inset', async () => {
    const trigger = document.createElement('button')
    trigger.dataset.popoverTestTrigger = 'true'
    trigger.getBoundingClientRect = () => ({ x: 0, y: 100, left: 0, top: 100, right: 40, bottom: 130, width: 40, height: 30, toJSON: () => ({}) })
    document.body.append(trigger)
    const wrapper = mount(Ui5Popover, { attachTo: document.body, props: { id: 'edge-popover', contentWidth: '400px', placement: 'Bottom' } })

    ;(wrapper.vm as unknown as { openBy: (target: HTMLElement) => void }).openBy(trigger)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(document.body.querySelector<HTMLElement>('#edge-popover')?.style.left).toBe('11px')
    wrapper.unmount()
  })

  it('caps vertical popovers to the SAPUI5 horizontal viewport margins', async () => {
    const originalWidth = Object.getOwnPropertyDescriptor(window, 'innerWidth')
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 375 })
    const trigger = document.createElement('button')
    trigger.dataset.popoverTestTrigger = 'true'
    trigger.getBoundingClientRect = () => ({ x: 100, y: 100, left: 100, top: 100, right: 140, bottom: 130, width: 40, height: 30, toJSON: () => ({}) })
    document.body.append(trigger)
    const wrapper = mount(Ui5Popover, { attachTo: document.body, props: { id: 'narrow-popover', contentWidth: '400px', placement: 'Bottom' } })

    try {
      ;(wrapper.vm as unknown as { openBy: (target: HTMLElement) => void }).openBy(trigger)
      await wrapper.vm.$nextTick()
      await wrapper.vm.$nextTick()
      const popup = document.body.querySelector<HTMLElement>('#narrow-popover')!

      expect(popup.style.left).toBe('11px')
      expect(popup.style.width).toBe('353px')
    }
    finally {
      wrapper.unmount()
      if (originalWidth)
        Object.defineProperty(window, 'innerWidth', originalWidth)
    }
  })

  it('supports controlled open, modal blocking and cancellable beforeClose', async () => {
    const wrapper = mount(Ui5Popover, {
      attachTo: document.body,
      props: { open: true, modal: true, title: 'Warning', onBeforeClose: (event: { preventDefault: () => void }) => event.preventDefault() },
    })
    await wrapper.vm.$nextTick()
    expect(document.body.querySelector('.sapMPopoverBlockLayer')).not.toBeNull()
    expect(document.body.querySelector<HTMLElement>('[role="dialog"]')?.getAttribute('aria-modal')).toBe('true')

    ;(wrapper.vm as unknown as { close: () => void }).close()
    await wrapper.vm.$nextTick()
    expect(document.body.querySelector('[role="dialog"]')).not.toBeNull()
    wrapper.unmount()
  })

  it('uses the native Popover wrapper, scroll container, header/footer classes, and placement arrow', async () => {
    const wrapper = mount(Ui5Popover, {
      attachTo: document.body,
      props: { open: true, placement: 'Right', title: 'Details' },
      slots: { footer: '<button type="button">Open</button>' },
    })
    await wrapper.vm.$nextTick()
    const popup = document.body.querySelector<HTMLElement>('.sapMPopover')!

    expect(popup.classList).toContain('sapMPopoverWithBar')
    expect(popup.classList).toContain('sapMPopoverWithoutSubHeader')
    expect(popup.classList).toContain('sapMPopoverWithFooter')
    expect(popup.querySelector('.sapMPopoverWrapper')).not.toBeNull()
    expect(popup.querySelector('.sapMPopoverScroll')).not.toBeNull()
    expect(popup.querySelector('.sapMPopoverArr.sapMPopoverArrLeft')).not.toBeNull()
    expect(popup.querySelector('.sapMPopoverHeader .sapMTitle')?.textContent).toBe('Details')
    wrapper.unmount()
  })

  it('renders customHeader aggregation as the sole header even when showHeader is false', async () => {
    const wrapper = mount(Ui5Popover, {
      attachTo: document.body,
      props: { open: true, showHeader: false, title: 'Ignored title' },
      slots: {
        customHeader: '<div class="sapMBar" data-testid="custom-popover-header"><h1>Custom content</h1></div>',
        header: '<div data-testid="fallback-header">Fallback</div>',
      },
    })
    await wrapper.vm.$nextTick()
    const popup = document.body.querySelector<HTMLElement>('.sapMPopover')!

    expect(popup.querySelector('.sapMPopoverHeader [data-testid="custom-popover-header"]')?.textContent).toContain('Custom content')
    expect(popup.querySelector('[data-testid="fallback-header"]')).toBeNull()
    expect(popup.querySelector('.sapMPopoverHeader .sapMPopoverHeaderTitle')).toBeNull()
    expect(popup.classList).toContain('sapMPopoverWithBar')
    wrapper.unmount()
  })

  it('supports SAP titleAlignment through the prop and public setter', async () => {
    const wrapper = mount(Ui5Popover, { attachTo: document.body, props: { open: true, title: 'Details', titleAlignment: 'Center' } })
    await wrapper.vm.$nextTick()
    const api = wrapper.vm as unknown as { getTitleAlignment: () => string, setTitleAlignment: (value: string) => unknown }
    expect(api.getTitleAlignment()).toBe('Center')
    expect(document.querySelector('.sapMPopoverHeader .sapMBarTitleAlignCenter')).not.toBeNull()

    api.setTitleAlignment('Start')
    await wrapper.vm.$nextTick()
    expect(api.getTitleAlignment()).toBe('Start')
    expect(wrapper.emitted('update:titleAlignment')).toEqual([['Start']])
    expect(document.querySelector('.sapMPopoverHeader .sapMBarTitleAlignStart')).not.toBeNull()
    wrapper.unmount()
  })

  it('supports every SAP PlacementType preference and flip rule', async () => {
    const cases = [
      { placement: 'Vertical', rect: { left: 400, top: 300, right: 440, bottom: 330, width: 40, height: 30 }, side: 'Bottom' },
      { placement: 'VerticalPreferredTop', rect: { left: 400, top: 650, right: 440, bottom: 680, width: 40, height: 30 }, side: 'Top' },
      { placement: 'VerticalPreferredBottom', rect: { left: 400, top: 300, right: 440, bottom: 330, width: 40, height: 30 }, side: 'Bottom' },
      { placement: 'VerticalPreferedTop', rect: { left: 400, top: 650, right: 440, bottom: 680, width: 40, height: 30 }, side: 'Top' },
      { placement: 'VerticalPreferedBottom', rect: { left: 400, top: 300, right: 440, bottom: 330, width: 40, height: 30 }, side: 'Bottom' },
      { placement: 'Horizontal', rect: { left: 800, top: 300, right: 840, bottom: 330, width: 40, height: 30 }, side: 'Left' },
      { placement: 'HorizontalPreferredLeft', rect: { left: 800, top: 300, right: 840, bottom: 330, width: 40, height: 30 }, side: 'Left' },
      { placement: 'HorizontalPreferredRight', rect: { left: 100, top: 300, right: 140, bottom: 330, width: 40, height: 30 }, side: 'Right' },
      { placement: 'PreferredLeftOrFlip', rect: { left: 100, top: 300, right: 140, bottom: 330, width: 40, height: 30 }, side: 'Right' },
      { placement: 'PreferredRightOrFlip', rect: { left: 900, top: 300, right: 940, bottom: 330, width: 40, height: 30 }, side: 'Left' },
      { placement: 'PreferredTopOrFlip', rect: { left: 400, top: 100, right: 440, bottom: 130, width: 40, height: 30 }, side: 'Bottom' },
      { placement: 'PreferredBottomOrFlip', rect: { left: 400, top: 650, right: 440, bottom: 680, width: 40, height: 30 }, side: 'Top' },
      { placement: 'Auto', rect: { left: 800, top: 300, right: 840, bottom: 330, width: 40, height: 30 }, side: 'Left' },
    ] as const

    for (const [index, item] of cases.entries()) {
      const trigger = document.createElement('button')
      trigger.dataset.popoverTestTrigger = 'true'
      trigger.getBoundingClientRect = () => ({ x: item.rect.left, y: item.rect.top, ...item.rect, toJSON: () => ({}) })
      document.body.append(trigger)
      const wrapper = mount(Ui5Popover, { attachTo: document.body, props: { id: `placement-${index}`, placement: item.placement, contentWidth: '200px' } })
      ;(wrapper.vm as unknown as { openBy: (target: HTMLElement) => void }).openBy(trigger)
      await wrapper.vm.$nextTick()
      await wrapper.vm.$nextTick()
      expect(document.getElementById(`placement-${index}`)?.classList.contains(`sapMPopover${item.side}`), item.placement).toBe(true)
      wrapper.unmount()
      trigger.remove()
    }
  })

  it('exposes the SAP placement getter/setter and keeps the open position until reopened', async () => {
    const trigger = document.createElement('button')
    trigger.dataset.popoverTestTrigger = 'true'
    trigger.getBoundingClientRect = () => ({ x: 800, y: 300, left: 800, top: 300, right: 840, bottom: 330, width: 40, height: 30, toJSON: () => ({}) })
    document.body.append(trigger)
    const wrapper = mount(Ui5Popover, { attachTo: document.body, props: { id: 'placement-api', placement: 'Right', contentWidth: '200px' } })
    const api = wrapper.vm as unknown as { getPlacement: () => string, setPlacement: (value: string) => unknown, openBy: (target: HTMLElement) => unknown, close: () => unknown, getMetadata: () => { getPublicMethods: () => string[] } }
    api.openBy(trigger)
    await wrapper.vm.$nextTick()
    expect(document.getElementById('placement-api')?.classList.contains('sapMPopoverRight')).toBe(true)

    api.setPlacement('HorizontalPreferredLeft')
    await wrapper.vm.$nextTick()
    expect(api.getPlacement()).toBe('HorizontalPreferredLeft')
    expect(document.getElementById('placement-api')?.classList.contains('sapMPopoverRight')).toBe(true)
    expect(api.getMetadata().getPublicMethods()).toContain('setPlacement')
    expect(wrapper.emitted('update:placement')).toEqual([['HorizontalPreferredLeft']])

    api.close()
    api.openBy(trigger)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(document.getElementById('placement-api')?.classList.contains('sapMPopoverLeft')).toBe(true)
    wrapper.unmount()
    trigger.remove()
  })

  it('uses the best visible popover area for Auto when no side can fit', async () => {
    const originalHeight = window.innerHeight
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 450 })
    const trigger = document.createElement('button')
    trigger.dataset.popoverTestTrigger = 'true'
    trigger.getBoundingClientRect = () => ({ x: 492, y: 210, left: 492, top: 210, right: 532, bottom: 240, width: 40, height: 30, toJSON: () => ({}) })
    document.body.append(trigger)
    const wrapper = mount(Ui5Popover, { attachTo: document.body, props: { id: 'auto-best-area', placement: 'Auto', contentWidth: '700px' } })
    try {
      ;(wrapper.vm as unknown as { openBy: (target: HTMLElement) => void }).openBy(trigger)
      await wrapper.vm.$nextTick()
      await wrapper.vm.$nextTick()
      const popup = document.getElementById('auto-best-area')!
      popup.getBoundingClientRect = () => ({ x: 0, y: 0, left: 0, top: 0, right: 700, bottom: 600, width: 700, height: 600, toJSON: () => ({}) })
      window.dispatchEvent(new Event('resize'))
      await wrapper.vm.$nextTick()
      expect(popup.classList.contains('sapMPopoverLeft'), popup.className).toBe(true)
    }
    finally {
      wrapper.unmount()
      trigger.remove()
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: originalHeight })
    }
  })

  it('supports SAP ariaLabelledBy and ariaDescribedBy associations in metadata, props and the public API', async () => {
    const wrapper = mount(Ui5Popover, {
      attachTo: document.body,
      props: { id: 'actions', open: true, title: 'Actions', ariaLabelledBy: ['custom-label'], ariaDescribedBy: ['help-text'] },
    })
    await wrapper.vm.$nextTick()
    const popup = document.body.querySelector<HTMLElement>('.sapMPopover')!
    const api = wrapper.vm as unknown as {
      addAriaLabelledBy: (id: string) => unknown
      addAriaDescribedBy: (id: string) => unknown
      getAriaLabelledBy: () => string[]
      getAriaDescribedBy: () => string[]
      indexOfAriaLabelledBy: (id: string) => number
      removeAriaDescribedBy: (id: string) => string | null
      getMetadata: () => { getAssociation: (name: string) => unknown, getAggregation: (name: string) => unknown, getAllPrivateAggregations: () => Record<string, unknown>, getDefaultAggregationName: () => string | undefined, getPublicMethods: () => string[] }
    }

    expect(popup.getAttribute('aria-labelledby')).toBe('actions-title custom-label')
    expect(popup.getAttribute('aria-describedby')).toBe('help-text')
    expect(api.getAriaLabelledBy()).toEqual(['custom-label'])
    expect(api.getAriaDescribedBy()).toEqual(['help-text'])
    expect(api.indexOfAriaLabelledBy('custom-label')).toBe(0)
    expect(api.getMetadata().getAssociation('ariaLabelledBy')).toMatchObject({ multiple: true })
    expect(api.getMetadata().getAggregation('beginButton')).toMatchObject({ multiple: false })
    expect(api.getMetadata().getAggregation('endButton')).toMatchObject({ multiple: false })
    expect(api.getMetadata().getAllPrivateAggregations()._internalHeader).toMatchObject({ visibility: 'hidden' })
    expect(api.getMetadata().getDefaultAggregationName()).toBe('content')
    expect(api.getMetadata().getPublicMethods()).toContain('addAriaLabelledBy')

    api.addAriaLabelledBy('more-label')
    api.addAriaDescribedBy('extra-help')
    await wrapper.vm.$nextTick()
    expect(popup.getAttribute('aria-labelledby')).toBe('actions-title custom-label more-label')
    expect(popup.getAttribute('aria-describedby')).toBe('help-text extra-help')
    expect(api.removeAriaDescribedBy('help-text')).toBe('help-text')
    await wrapper.vm.$nextTick()
    expect(popup.getAttribute('aria-describedby')).toBe('extra-help')
    expect(wrapper.emitted('update:ariaLabelledBy')).toEqual([[['custom-label', 'more-label']]])
    wrapper.unmount()
  })

  it('renders begin and end buttons in the internal header bar without creating a footer', async () => {
    const wrapper = mount(Ui5Popover, {
      attachTo: document.body,
      props: { open: true, title: 'Customer details' },
      slots: {
        beginButton: '<button type="button">Back</button>',
        endButton: '<button type="button">Open profile</button>',
      },
    })
    await wrapper.vm.$nextTick()
    const popup = document.body.querySelector<HTMLElement>('.sapMPopover')!

    expect(popup.querySelector('.sapMPopoverHeader .sapMBarLeft')?.textContent).toBe('Back')
    expect(popup.querySelector('.sapMPopoverHeader .sapMBarRight')?.textContent).toBe('Open profile')
    expect(popup.classList).toContain('sapMPopoverWithoutFooter')
    expect(popup.querySelector('.sapMPopoverFooter')).toBeNull()
    wrapper.unmount()
  })

  it('keeps the title at the SAP header inset when only an end button is present', async () => {
    const wrapper = mount(Ui5Popover, {
      attachTo: document.body,
      props: { open: true, title: 'Customer details' },
      slots: { endButton: '<button type="button">Open profile</button>' },
    })
    await wrapper.vm.$nextTick()
    const popup = document.body.querySelector<HTMLElement>('.sapMPopover')!
    const left = popup.querySelector<HTMLElement>('.sapMPopoverHeader .sapMBarLeft')!

    expect(left.classList).toContain('sapMBarEmpty')
    wrapper.unmount()
  })

  it('applies contentHeight to the content area while the header and footer size the Popover around it', async () => {
    const wrapper = mount(Ui5Popover, {
      attachTo: document.body,
      props: { open: true, title: 'Views', contentHeight: '300px' },
      slots: { footer: '<button type="button">Manage</button>' },
    })
    await wrapper.vm.$nextTick()
    const popup = document.body.querySelector<HTMLElement>('.sapMPopover')!

    expect(popup.style.height).toBe('')
    expect(popup.querySelector<HTMLElement>('.sapMPopoverCont')?.style.height).toBe('300px')
    wrapper.unmount()
  })

  it('renders SAPUI5 resize handle and placement classes when resizable', async () => {
    const wrapper = mount(Ui5Popover, {
      attachTo: document.body,
      props: { open: true, placement: 'Bottom', resizable: true },
    })
    await wrapper.vm.$nextTick()

    expect(document.body.querySelector('.sapMPopoverResizeHandleBottomRight .sapMPopoverResizeHandleIcon')?.getAttribute('data-sap-ui-icon-content')).toBe(sapIconRegistry['resize-corner'].content)
    wrapper.unmount()
  })

  it('applies SAP scrolling flags and omits arrow and header when disabled', async () => {
    const wrapper = mount(Ui5Popover, {
      attachTo: document.body,
      props: { open: true, showHeader: false, title: 'Hidden', showArrow: false, verticalScrolling: false, horizontalScrolling: false },
    })
    await wrapper.vm.$nextTick()
    const popup = document.body.querySelector<HTMLElement>('.sapMPopover')!

    expect(popup.classList).toContain('sapMPopoverWithoutBar')
    expect(popup.classList).toContain('sapMPopoverVerScrollDisabled')
    expect(popup.classList).toContain('sapMPopoverHorScrollDisabled')
    expect(popup.classList).not.toContain('sapMPopoverWithArrow')
    expect(popup.querySelector('.sapMPopoverHeader')).toBeNull()
    expect(popup.querySelector('.sapMPopoverArr')).toBeNull()
    wrapper.unmount()
  })

  it('supports the deprecated SAP enableScrolling API by updating both scroll directions', async () => {
    const wrapper = mount(Ui5Popover, { attachTo: document.body, props: { open: true } })
    await wrapper.vm.$nextTick()
    const api = wrapper.vm as unknown as {
      getEnableScrolling: () => boolean
      setEnableScrolling: (enabled: boolean) => unknown
      getMetadata: () => { getProperty: (name: string) => { deprecated?: boolean } | undefined, getPublicMethods: () => string[] }
    }
    const popup = document.body.querySelector<HTMLElement>('.sapMPopover')!

    expect(api.getEnableScrolling()).toBe(true)
    expect(api.getMetadata().getProperty('enableScrolling')?.deprecated).toBe(true)
    expect(api.getMetadata().getPublicMethods()).toContain('setEnableScrolling')

    api.setEnableScrolling(false)
    await wrapper.vm.$nextTick()
    expect(api.getEnableScrolling()).toBe(false)
    expect(popup.classList).toContain('sapMPopoverVerScrollDisabled')
    expect(popup.classList).toContain('sapMPopoverHorScrollDisabled')
    expect(wrapper.emitted('update:enableScrolling')).toEqual([[false]])
    expect(wrapper.emitted('update:verticalScrolling')).toEqual([[false]])
    expect(wrapper.emitted('update:horizontalScrolling')).toEqual([[false]])
    wrapper.unmount()
  })

  it('exposes initialFocus as a single SAP aggregation with Vue getter and setter mapping', async () => {
    const wrapper = mount(Ui5Popover, { attachTo: document.body, props: { open: true, initialFocus: 'popover-action' } })
    await wrapper.vm.$nextTick()
    const api = wrapper.vm as unknown as {
      getInitialFocus: () => string | HTMLElement | null
      setInitialFocus: (target: string | HTMLElement | null) => unknown
      getMetadata: () => { getAggregation: (name: string) => { multiple?: boolean } | undefined, getAssociation: (name: string) => unknown, getPublicMethods: () => string[] }
    }
    const metadata = api.getMetadata()
    expect(metadata.getAggregation('initialFocus')?.multiple).toBe(false)
    expect(metadata.getAssociation('initialFocus')).toBeUndefined()
    expect(metadata.getPublicMethods()).toContain('setInitialFocus')
    expect(api.getInitialFocus()).toBe('popover-action')

    const target = document.createElement('button')
    api.setInitialFocus(target)
    expect(api.getInitialFocus()).toBe(target)
    expect(wrapper.emitted('update:initialFocus')).toEqual([[target]])
    wrapper.unmount()
  })

  it('updates the visible title immediately through the SAP setTitle API', async () => {
    const wrapper = mount(Ui5Popover, { attachTo: document.body, props: { open: true, title: 'Before' } })
    await wrapper.vm.$nextTick()
    const api = wrapper.vm as unknown as { getTitle: () => string | null, setTitle: (title: string | null) => unknown }
    const title = document.querySelector<HTMLElement>('.sapMPopoverHeaderTitle')!

    expect(api.getTitle()).toBe('Before')
    expect(title.querySelector('.sapUiSelectable')).not.toBeNull()
    api.setTitle('After')
    await wrapper.vm.$nextTick()
    expect(api.getTitle()).toBe('After')
    expect(title.textContent).toBe('After')
    expect(wrapper.emitted('update:title')).toEqual([['After']])
    wrapper.unmount()
  })

  it('implements inherited Element.prop getter and chainable setter semantics', async () => {
    const wrapper = mount(Ui5Popover, { attachTo: document.body, props: { open: true, title: 'Before' } })
    await wrapper.vm.$nextTick()
    const api = wrapper.vm as unknown as Ui5PopoverPublicApi

    expect(api.getMetadata().getAllPublicMethods()).toContain('prop')
    expect(api.prop('title')).toBe('Before')
    expect(api.prop('title', 'After')?.getId()).toBe(api.getId())
    expect(api.getTitle()).toBe('After')
    expect(wrapper.emitted('update:title')).toEqual([['After']])
    expect(api.prop('unknown')).toBeUndefined()
    expect(api.prop('unknown', 'ignored')).toBeUndefined()
    expect(api.getTitle()).toBe('After')
    wrapper.unmount()
  })

  it('maps SAP Popover property setters to visible state and update events', async () => {
    const wrapper = mount(Ui5Popover, { attachTo: document.body, props: { open: true, title: 'Properties' } })
    await wrapper.vm.$nextTick()
    const api = wrapper.vm as unknown as {
      getShowHeader: () => boolean
      setShowHeader: (value: boolean) => unknown
      getModal: () => boolean
      setModal: (value: boolean, blockLayerClass?: string) => unknown
      getShowArrow: () => boolean
      setShowArrow: (value: boolean) => unknown
      getResizable: () => boolean
      setResizable: (value: boolean) => unknown
      getContentWidth: () => string | null
      setContentWidth: (value: string | null) => unknown
      getContentMinWidth: () => string
      setContentMinWidth: (value: string) => unknown
      getContentHeight: () => string | null
      setContentHeight: (value: string | null) => unknown
      getVerticalScrolling: () => boolean
      setVerticalScrolling: (value: boolean) => unknown
      getHorizontalScrolling: () => boolean
      setHorizontalScrolling: (value: boolean) => unknown
    }
    const popup = document.querySelector<HTMLElement>('.sapMPopover')!

    api.setShowHeader(false)
    api.setShowArrow(false)
    api.setResizable(true)
    api.setContentWidth('360px')
    api.setContentMinWidth('280px')
    api.setContentHeight('240px')
    api.setVerticalScrolling(false)
    api.setHorizontalScrolling(false)
    api.setModal(true, 'custom-block-layer')
    await wrapper.vm.$nextTick()

    expect(api.getShowHeader()).toBe(false)
    expect(api.getShowArrow()).toBe(false)
    expect(api.getResizable()).toBe(true)
    expect(api.getContentWidth()).toBe('360px')
    expect(api.getContentMinWidth()).toBe('280px')
    expect(api.getContentHeight()).toBe('240px')
    expect(api.getVerticalScrolling()).toBe(false)
    expect(api.getHorizontalScrolling()).toBe(false)
    expect(api.getModal()).toBe(true)
    expect(popup.querySelector('.sapMPopoverHeader')).toBeNull()
    expect(popup.querySelector('.sapMPopoverArr')).toBeNull()
    expect(popup.querySelector('.sapMPopoverResizeHandle')).not.toBeNull()
    expect(popup.style.width).toBe('')
    expect(popup.querySelector<HTMLElement>('.sapMPopoverCont')?.style.width).toBe('360px')
    expect(popup.querySelector<HTMLElement>('.sapMPopoverCont')?.style.minWidth).toBe('280px')
    expect(popup.querySelector<HTMLElement>('.sapMPopoverCont')?.style.height).toBe('240px')
    expect(document.querySelector('.sapMPopoverBlockLayer.custom-block-layer')).not.toBeNull()
    expect(wrapper.emitted('update:modal')).toEqual([[true]])
    expect(wrapper.emitted('update:showHeader')).toEqual([[false]])
    expect(wrapper.emitted('update:verticalScrolling')).toEqual([[false]])
    wrapper.unmount()
  })

  it('keeps SAP ariaModal independent from the visual modal block layer', async () => {
    const wrapper = mount(Ui5Popover, { attachTo: document.body, props: { open: true, modal: false } })
    await wrapper.vm.$nextTick()
    const popup = document.querySelector<HTMLElement>('.sapMPopover')!
    expect(popup.getAttribute('aria-modal')).toBe('true')
    expect(document.querySelector('.sapMPopoverBlockLayer')).toBeNull()
    expect(wrapper.vm.getMetadata().getAllPrivateProperties().ariaModal).toMatchObject({ defaultValue: true, visibility: 'hidden' })
    expect(wrapper.vm.getMetadata().getAllPrivateProperties().ariaRoleApplication).toMatchObject({ defaultValue: false, visibility: 'hidden' })
    expect(wrapper.vm.getMetadata().getAssociation('leftButton')).toMatchObject({ multiple: false, deprecated: true })
    expect(wrapper.vm.getMetadata().getAssociation('rightButton')).toMatchObject({ multiple: false, deprecated: true })
    wrapper.unmount()
  })

  it('maps deprecated left/right button associations to their header aggregations', async () => {
    const left = h('button', { id: 'legacy-left-button' }, 'Back')
    const right = h('button', { id: 'legacy-right-button' }, 'Next')
    const wrapper = mount(Ui5Popover, { attachTo: document.body, props: { open: true } })
    const api = wrapper.vm as unknown as {
      getLeftButton: () => string | null
      setLeftButton: (button: unknown) => unknown
      getRightButton: () => string | null
      setRightButton: (button: unknown) => unknown
      getBeginButton: () => unknown
      getEndButton: () => unknown
    }

    api.setLeftButton(left)
    api.setRightButton(right)
    await wrapper.vm.$nextTick()

    expect(api.getLeftButton()).toBe('legacy-left-button')
    expect(api.getRightButton()).toBe('legacy-right-button')
    expect(api.getBeginButton()).toBe(left)
    expect(api.getEndButton()).toBe(right)
    expect(document.querySelector('.sapMPopoverHeader .sapMBarLeft #legacy-left-button')?.textContent).toBe('Back')
    expect(document.querySelector('.sapMPopoverHeader .sapMBarRight #legacy-right-button')?.textContent).toBe('Next')
    expect(wrapper.emitted('update:leftButton')).toEqual([['legacy-left-button']])
    expect(wrapper.emitted('update:rightButton')).toEqual([['legacy-right-button']])

    api.setLeftButton(null)
    api.setRightButton(null)
    await wrapper.vm.$nextTick()

    expect(api.getLeftButton()).toBeNull()
    expect(api.getRightButton()).toBeNull()
    expect(api.getBeginButton()).toBeNull()
    expect(api.getEndButton()).toBeNull()
    expect(document.querySelector('#legacy-left-button')).toBeNull()
    expect(document.querySelector('#legacy-right-button')).toBeNull()
    expect(wrapper.emitted('update:leftButton')).toEqual([['legacy-left-button'], [null]])
    expect(wrapper.emitted('update:rightButton')).toEqual([['legacy-right-button'], [null]])

    api.setLeftButton(left)
    api.setLeftButton('external-left-button')
    await wrapper.vm.$nextTick()
    expect(api.getLeftButton()).toBe('external-left-button')
    expect(api.getBeginButton()).toBeNull()
    expect(document.querySelector('#legacy-left-button')).toBeNull()
    wrapper.unmount()
  })

  it('resolves deprecated button association IDs from HTMLElement targets', () => {
    const button = document.createElement('button')
    button.id = 'external-popover-button'
    const wrapper = mount(Ui5Popover)
    const api = wrapper.vm as unknown as { getLeftButton: () => string | null, setLeftButton: (button: unknown) => unknown }

    api.setLeftButton(button)

    expect(api.getLeftButton()).toBe('external-popover-button')
    expect(wrapper.emitted('update:leftButton')).toEqual([['external-popover-button']])
    wrapper.unmount()
  })

  it('attaches inherited browser events to the live popover root with listener context', async () => {
    const wrapper = mount(Ui5Popover, { attachTo: document.body, props: { open: true } })
    const api = wrapper.vm as unknown as Ui5PopoverPublicApi
    const context = { id: 'popover browser listener' }
    const handler = vi.fn(function (this: typeof context, event: Event) {
      expect(this).toBe(context)
      expect(['click', 'keyup']).toContain(event.type)
    })
    await wrapper.vm.$nextTick()
    const root = api.getDomRef()!

    expect(api.attachBrowserEvent('click keyup', handler, context).getId()).toBe(api.getId())
    root.dispatchEvent(new Event('click'))
    root.dispatchEvent(new Event('keyup'))
    expect(handler).toHaveBeenCalledTimes(2)

    api.close()
    await wrapper.vm.$nextTick()
    api.open()
    await wrapper.vm.$nextTick()
    const reopenedRoot = api.getDomRef()!
    reopenedRoot.dispatchEvent(new Event('click'))
    reopenedRoot.dispatchEvent(new Event('keyup'))
    expect(handler).toHaveBeenCalledTimes(4)

    api.detachBrowserEvent('click keyup', handler, context)
    reopenedRoot.dispatchEvent(new Event('click'))
    expect(handler).toHaveBeenCalledTimes(4)
    api.close()
    wrapper.unmount()
  })

  it('manages inherited style classes on the popover root across close and reopen', async () => {
    const wrapper = mount(Ui5Popover, { attachTo: document.body, props: { open: true } })
    const api = wrapper.vm as unknown as Ui5PopoverPublicApi
    await wrapper.vm.$nextTick()

    expect(api.addStyleClass('app-popover custom-surface').getId()).toBe(api.getId())
    expect(api.hasStyleClass('app-popover custom-surface')).toBe(true)
    expect(api.getDomRef()?.classList.contains('app-popover')).toBe(true)
    expect(api.getDomRef()?.classList.contains('custom-surface')).toBe(true)

    api.close()
    await wrapper.vm.$nextTick()
    api.open()
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()?.classList.contains('app-popover')).toBe(true)
    api.toggleStyleClass('custom-surface', false)
    expect(api.hasStyleClass('custom-surface')).toBe(false)
    api.removeStyleClass('app-popover')
    expect(api.hasStyleClass('app-popover')).toBe(false)
    wrapper.unmount()
  })

  it('uses the control ID as the inherited label target', () => {
    const wrapper = mount(Ui5Popover, { props: { id: 'popover-label-target' } })
    const api = wrapper.vm as unknown as Ui5PopoverPublicApi

    expect(api.getIdForLabel()).toBe(api.getId())
    expect(api.getIdForLabel()).toBe('popover-label-target')
    expect(api.toString()).toBe('Element sap.m.Popover#popover-label-target')
    wrapper.unmount()
  })

  it('cancels native text selection only when disabled through the inherited Control API', async () => {
    const wrapper = mount(Ui5Popover, { attachTo: document.body, props: { open: true } })
    const api = wrapper.vm as unknown as Ui5PopoverPublicApi
    await wrapper.vm.$nextTick()
    const root = api.getDomRef()!
    const parentSelectStart = vi.fn()
    document.body.addEventListener('selectstart', parentSelectStart)

    const allowed = new Event('selectstart', { bubbles: true, cancelable: true })
    root.dispatchEvent(allowed)
    expect(allowed.defaultPrevented).toBe(false)
    parentSelectStart.mockClear()

    expect(api.allowTextSelection(false).getId()).toBe(api.getId())
    const blocked = new Event('selectstart', { bubbles: true, cancelable: true })
    root.dispatchEvent(blocked)
    expect(blocked.defaultPrevented).toBe(true)
    expect(parentSelectStart).not.toHaveBeenCalled()

    api.allowTextSelection(true)
    const reenabled = new Event('selectstart', { bubbles: true, cancelable: true })
    root.dispatchEvent(reenabled)
    expect(reenabled.defaultPrevented).toBe(false)
    document.body.removeEventListener('selectstart', parentSelectStart)
    wrapper.unmount()
  })

  it('implements the default content aggregation methods with Vue VNodes', async () => {
    const first = h('p', { id: 'popover-content-first' }, 'First')
    const second = h('p', { id: 'popover-content-second' }, 'Second')
    const wrapper = mount(Ui5Popover, { attachTo: document.body, props: { open: true, content: [first] } })
    await wrapper.vm.$nextTick()
    const api = wrapper.vm as unknown as {
      getContent: () => unknown[]
      addContent: (content: unknown) => unknown
      insertContent: (content: unknown, index: number) => unknown
      indexOfContent: (content: unknown) => number
      removeContent: (contentOrIndex: unknown) => unknown
      removeAllContent: () => unknown[]
      destroyContent: () => unknown
      getMetadata: () => { getAggregation: (name: string) => { multiple?: boolean } | undefined }
    }
    const scroll = document.querySelector<HTMLElement>('.sapMPopoverScroll')!

    expect(api.getContent()).toEqual([first])
    expect(api.getMetadata().getAggregation('content')?.multiple).toBe(true)
    expect(scroll.textContent).toBe('First')
    api.addContent(second)
    await wrapper.vm.$nextTick()
    expect(api.indexOfContent(second)).toBe(1)
    expect(scroll.textContent).toBe('FirstSecond')
    expect(wrapper.emitted('update:content')?.at(-1)).toEqual([[first, second]])
    api.addContent(first)
    await wrapper.vm.$nextTick()
    expect(api.getContent()).toEqual([second, first])
    expect(scroll.textContent).toBe('SecondFirst')
    api.addContent(second)
    await wrapper.vm.$nextTick()
    expect(api.getContent()).toEqual([first, second])
    expect(scroll.textContent).toBe('FirstSecond')
    api.insertContent(h('p', { id: 'popover-content-inserted' }, 'Inserted'), 1)
    await wrapper.vm.$nextTick()
    expect(scroll.textContent).toBe('FirstInsertedSecond')
    expect(api.removeContent(1)).toMatchObject({ type: 'p', props: { id: 'popover-content-inserted' } })
    expect(api.removeAllContent()).toHaveLength(2)
    await wrapper.vm.$nextTick()
    expect(scroll.textContent).toBe('')
    const updatesAfterClear = wrapper.emitted('update:content')?.length ?? 0
    expect(api.removeAllContent()).toEqual([])
    expect(wrapper.emitted('update:content')).toHaveLength(updatesAfterClear)
    api.addContent(first)
    api.destroyContent()
    expect(api.getContent()).toEqual([])
    wrapper.unmount()
  })

  it('supports the inherited generic aggregation lifecycle methods', async () => {
    const wrapper = mount(Ui5Popover, { attachTo: document.body, props: { id: 'popover-generic-aggregation', open: true } })
    await wrapper.vm.$nextTick()
    const api = wrapper.vm as unknown as Ui5PopoverPublicApi
    const first = h('p', { id: 'generic-content-first' }, 'First')
    const second = h('p', { id: 'generic-content-second' }, 'Second')
    const customHeader = h('h2', { id: 'generic-custom-header' }, 'Generic header')
    const layoutData = { id: 'popover-layout-data' }

    expect(api.getMetadata().getPublicMethods()).toEqual(expect.arrayContaining(['getAggregation', 'setAggregation', 'indexOfAggregation', 'insertAggregation', 'addAggregation', 'removeAggregation', 'removeAllAggregation', 'destroyAggregation']))
    expect(api.getAggregation('customHeader', 'fallback')).toBe('fallback')
    expect(api.setAggregation('content', [first, second]).getId()).toBe(api.getId())
    await wrapper.vm.$nextTick()
    expect(api.getAggregation('content')).toEqual([first, second])
    expect(document.querySelector('.sapMPopoverScroll')?.textContent).toBe('FirstSecond')
    expect(wrapper.emitted('update:content')?.at(-1)).toEqual([[first, second]])

    api.setAggregation('customHeader', customHeader)
    await wrapper.vm.$nextTick()
    expect(api.getAggregation('customHeader')).toBe(customHeader)
    expect(document.querySelector('#generic-custom-header')?.textContent).toBe('Generic header')
    expect(api.destroyAggregation('customHeader').getId()).toBe(api.getId())
    await wrapper.vm.$nextTick()
    expect(api.getAggregation('customHeader')).toBeNull()
    expect(document.querySelector('#generic-custom-header')).toBeNull()
    expect(api.destroyAggregation('content').getId()).toBe(api.getId())
    expect(api.getContent()).toEqual([])
    const third = h('p', { id: 'generic-content-third' }, 'Third')
    const fourth = h('p', { id: 'generic-content-fourth' }, 'Fourth')
    expect(api.addAggregation('content', third).getId()).toBe(api.getId())
    expect(api.insertAggregation('content', fourth, -1).getId()).toBe(api.getId())
    expect(api.getContent()).toEqual([fourth, third])
    expect(api.indexOfAggregation('content', third)).toBe(1)
    api.addAggregation('content', fourth)
    expect(api.getContent()).toEqual([third, fourth])
    expect(api.removeAggregation('content', 'generic-content-third')).toBe(third)
    expect(api.removeAggregation('content', 8)).toBeNull()
    expect(api.removeAllAggregation('content')).toEqual([fourth])
    expect(api.getContent()).toEqual([])
    expect(() => api.addAggregation('customHeader', third)).toThrow('Aggregation \'customHeader\' of Element sap.m.Popover#popover-generic-aggregation used with wrong cardinality (declared as 0..1)')
    expect(api.setLayoutData(layoutData).getLayoutData()).toBe(layoutData)
    expect(api.getAggregation('layoutData')).toBe(layoutData)
    expect(wrapper.emitted('update:layoutData')).toEqual([[layoutData]])
    expect(api.destroyAggregation('layoutData').getLayoutData()).toBeNull()
    wrapper.unmount()
  })

  it('maps named SAP aggregations to Vue VNodes and header/footer regions', async () => {
    const wrapper = mount(Ui5Popover, { attachTo: document.body, props: { open: true, showHeader: true } })
    await wrapper.vm.$nextTick()
    const api = wrapper.vm as unknown as {
      getCustomHeader: () => unknown
      setCustomHeader: (node: unknown) => unknown
      destroyCustomHeader: () => unknown
      getSubHeader: () => unknown
      setSubHeader: (node: unknown) => unknown
      getFooter: () => unknown
      setFooter: (node: unknown) => unknown
      getBeginButton: () => unknown
      setBeginButton: (node: unknown) => unknown
      getEndButton: () => unknown
      setEndButton: (node: unknown) => unknown
      getMetadata: () => { getPublicMethods: () => string[] }
    }
    const customHeader = h('h2', { id: 'custom-vnode-header' }, 'Custom header')
    const subHeader = h('div', { id: 'vnode-subheader' }, 'Subheader')
    const footer = h('div', { id: 'vnode-footer' }, 'Footer')
    const beginButton = h('button', { id: 'vnode-begin' }, 'Back')
    const endButton = h('button', { id: 'vnode-end' }, 'Done')

    api.setCustomHeader(customHeader)
    api.setSubHeader(subHeader)
    api.setFooter(footer)
    api.setBeginButton(beginButton)
    api.setEndButton(endButton)
    await wrapper.vm.$nextTick()
    const popup = document.querySelector<HTMLElement>('.sapMPopover')!

    expect(api.getCustomHeader()).toBe(customHeader)
    expect(api.getSubHeader()).toBe(subHeader)
    expect(api.getFooter()).toBe(footer)
    expect(api.getBeginButton()).toBe(beginButton)
    expect(api.getEndButton()).toBe(endButton)
    expect(popup.querySelector('#custom-vnode-header')?.textContent).toBe('Custom header')
    expect(popup.querySelector('#vnode-subheader')?.textContent).toBe('Subheader')
    expect(popup.querySelector('#vnode-footer')?.textContent).toBe('Footer')
    expect(api.getMetadata().getPublicMethods()).toContain('destroyCustomHeader')
    expect(wrapper.emitted('update:beginButton')).toEqual([[beginButton]])
    api.destroyCustomHeader()
    await wrapper.vm.$nextTick()
    expect(api.getCustomHeader()).toBeNull()
    expect(popup.querySelector('.sapMPopoverHeader #vnode-begin')?.textContent).toBe('Back')
    expect(popup.querySelector('.sapMPopoverHeader #vnode-end')?.textContent).toBe('Done')
    wrapper.unmount()
  })

  it('aligns the end edge with the opener for Top/Bottom placements when _alignEnd is set (OverflowToolbar#_getPopover)', async () => {
    const trigger = document.createElement('button')
    trigger.getBoundingClientRect = () => ({ x: 600, y: 100, left: 600, top: 100, right: 640, bottom: 130, width: 40, height: 30, toJSON: () => ({}) })
    document.body.append(trigger)
    const widthSpy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const width = this.classList.contains('sapMPopover') ? 200 : 0
      return { x: 0, y: 0, left: 0, top: 0, right: width, bottom: 100, width, height: 100, toJSON: () => ({}) } as DOMRect
    })
    for (const alignEnd of [false, true]) {
      const wrapper = mount(Ui5Popover, { attachTo: document.body, props: { id: `align-${alignEnd}`, placement: 'Bottom', showArrow: false, showHeader: false, _alignEnd: alignEnd } })
      ;(wrapper.vm as unknown as { openBy: (target: HTMLElement) => void }).openBy(trigger)
      await flushPromises()
      const left = Number.parseFloat(document.getElementById(`align-${alignEnd}`)!.style.left)
      // without an arrow SAPUI5 1.153 begin-aligns (Positioning.computeAnchor); _alignEnd docks the end edge
      expect(left).toBe(alignEnd ? 640 - 200 : 600)
      wrapper.unmount()
    }
    // with an arrow the popover is centered on the opener
    const arrowed = mount(Ui5Popover, { attachTo: document.body, props: { id: 'align-arrow', placement: 'Bottom', showArrow: true, showHeader: false } })
    ;(arrowed.vm as unknown as { openBy: (target: HTMLElement) => void }).openBy(trigger)
    await flushPromises()
    expect(Number.parseFloat(document.getElementById('align-arrow')!.style.left)).toBe(620 - 100)
    arrowed.unmount()
    // RTL mirrors the begin edge to the right
    document.documentElement.dir = 'rtl'
    const rtl = mount(Ui5Popover, { attachTo: document.body, props: { id: 'align-rtl', placement: 'Bottom', showArrow: false, showHeader: false } })
    ;(rtl.vm as unknown as { openBy: (target: HTMLElement) => void }).openBy(trigger)
    await flushPromises()
    expect(Number.parseFloat(document.getElementById('align-rtl')!.style.left)).toBe(640 - 200)
    rtl.unmount()
    document.documentElement.dir = ''
    widthSpy.mockRestore()
    trigger.remove()
  })

  it('docks below the opening Button\'s inner element with a rounded opener rect (Button#getPopupAnchorDomRef, Positioning getOpenerRect)', async () => {
    const button = document.createElement('div')
    button.className = 'sapMBtnBase sapMBtn'
    const inner = button.appendChild(document.createElement('span'))
    inner.className = 'sapMBtnInner'
    document.body.append(button)
    const spy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (this === button)
        return { x: 100, y: 15.5, left: 100, top: 15.5, right: 136, bottom: 59.5, width: 36, height: 44, toJSON: () => ({}) } as DOMRect
      if (this === inner)
        return { x: 100, y: 19.5, left: 100, top: 19.5, right: 136, bottom: 55.5, width: 36, height: 36, toJSON: () => ({}) } as DOMRect
      return { x: 0, y: 0, left: 0, top: 0, right: 0, bottom: 100, width: 0, height: 100, toJSON: () => ({}) } as DOMRect
    })
    const wrapper = mount(Ui5Popover, { attachTo: document.body, props: { id: 'btn-anchor', placement: 'Bottom', showArrow: false, showHeader: false } })
    ;(wrapper.vm as unknown as { openBy: (target: HTMLElement) => void }).openBy(button)
    await flushPromises()
    // round(19.5) + 36 + 1px shadow, like the SAPUI5 OverflowToolbar popover (top 57 for a button at 15.5..59.5)
    expect(Number.parseFloat(document.getElementById('btn-anchor')!.style.top)).toBe(57)
    wrapper.unmount()
    spy.mockRestore()
    button.remove()
  })
})
