import type { Ui5ModelBindingContext } from '@ui5-vue/core/ui5ModelContext'
import type { Ui5SwitchChangeEvent, Ui5SwitchEventDelegate, Ui5SwitchProps, Ui5SwitchPublicApi, Ui5SwitchValidateFieldGroupEvent } from '../../packages/ui5-vue/src/ui5Switch'
import { provideUi5Models } from '@ui5-vue/core/ui5ModelContext'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, reactive } from 'vue'
import { Ui5CustomData } from '../../packages/ui5-vue/src/ui5CustomData'
import Ui5OverflowToolbar from '../../packages/ui5-vue/src/Ui5OverflowToolbar.vue'
import Ui5Switch from '../../packages/ui5-vue/src/Ui5Switch.vue'
import { ui5SwitchMetadata } from '../../packages/ui5-vue/src/ui5SwitchMetadata'

describe('ui5Switch', () => {
  it('renders the SwitchRenderer text ids, form checkbox and hidden invisible text', () => {
    const wrapper = mount(Ui5Switch, { props: { id: 'sw', name: 'notify', state: true, type: 'AcceptReject' } })

    expect(wrapper.get('#sw-texton').classes()).toEqual(['sapMSwtText', 'sapMSwtTextOn'])
    expect(wrapper.get('#sw-textoff').classes()).toEqual(['sapMSwtText', 'sapMSwtTextOff'])
    expect(wrapper.get('#sw-input').attributes()).toEqual({ id: 'sw-input', type: 'checkbox', name: 'notify', value: 'On', checked: '' })
    expect(wrapper.get('#sw-invisible').attributes('aria-hidden')).toBe('true')
  })

  it('implements every public method declared by its metadata', () => {
    const wrapper = mount(Ui5Switch)
    const api = wrapper.vm as unknown as Ui5SwitchPublicApi
    const missing = api.getMetadata().getAllPublicMethods().filter(name => typeof (api as unknown as Record<string, unknown>)[name] !== 'function')

    expect(missing).toEqual([])
    wrapper.unmount()
  })

  it('manages layout data, dependents, and drag-drop configuration', () => {
    const makeChild = (childId: string) => {
      let parent: unknown = null
      return {
        getId: () => childId,
        getParent: () => parent,
        setParent: (value: unknown) => { parent = value },
        destroy: vi.fn(),
      }
    }
    const layoutData = makeChild('switch-layout-data')
    const dependent = makeChild('switch-dependent')
    const config = makeChild('switch-dnd-config')
    const wrapper = mount(Ui5Switch, { props: { layoutData, dependents: [dependent], dragDropConfig: [config] } })
    const api = wrapper.vm as unknown as Ui5SwitchPublicApi

    expect(api.getLayoutData()).toBe(layoutData)
    expect(api.getDependents()).toEqual([dependent])
    expect(api.getDragDropConfig()).toEqual([config])
    expect((dependent.getParent() as Ui5SwitchPublicApi).getId()).toBe(api.getId())
    expect(api.indexOfDependent('switch-dependent')).toBe(0)
    const secondDependent = makeChild('switch-dependent-2')
    api.insertDependent(secondDependent, 0)
    expect(api.getDependents()).toEqual([secondDependent, dependent])
    expect(api.removeDependent('switch-dependent-2')).toBe(secondDependent)
    expect(api.removeAllDragDropConfig()).toEqual([config])
    const managedLayoutData = makeChild('switch-managed-layout-data')
    api.setLayoutData(managedLayoutData)
    expect(api.getLayoutData()).toBe(managedLayoutData)

    api.destroyDependents()
    api.destroyAggregation('layoutData')
    expect(dependent.destroy).toHaveBeenCalledOnce()
    expect(managedLayoutData.destroy).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('exposes inherited ManagedObject error and validation events', () => {
    const wrapper = mount(Ui5Switch)
    const api = wrapper.vm as unknown as Ui5SwitchPublicApi
    const handler = vi.fn()
    api.attachFormatError(handler)
    api.fireFormatError({ propertyName: 'state' })

    expect(handler).toHaveBeenCalledOnce()
    expect(handler.mock.calls[0]?.[0]).toMatchObject({ parameters: { propertyName: 'state' } })
    expect(wrapper.emitted('formatError')).toHaveLength(1)
    api.detachFormatError(handler)
    api.fireFormatError({ propertyName: 'state' })
    expect(handler).toHaveBeenCalledOnce()
    expect(api.getControlsByFieldGroup).toBe(api.getControlsByFieldGroupId)
    wrapper.unmount()
  })

  it('binds inherited browser events across rendering and removes exact listeners', async () => {
    const wrapper = mount(Ui5Switch, { props: { id: 'switch-browser-events', visible: false } })
    const api = wrapper.vm as unknown as Ui5SwitchPublicApi
    const listener = { id: 'browser-event-listener' }
    const handler = vi.fn(function (this: unknown) {
      expect(this).toBe(listener)
    })

    api.attachBrowserEvent('test-event other-event', handler, listener)
    api.attachBrowserEvent('test-event other-event', handler, listener)
    api.setVisible(true)
    await nextTick()
    const firstRoot = wrapper.get('[role="switch"]').element
    firstRoot.dispatchEvent(new Event('test-event'))
    expect(handler).toHaveBeenCalledTimes(2)

    api.setVisible(false)
    await nextTick()
    firstRoot.dispatchEvent(new Event('test-event'))
    expect(handler).toHaveBeenCalledTimes(2)

    api.setVisible(true)
    await nextTick()
    const secondRoot = wrapper.get('[role="switch"]').element
    expect(secondRoot).not.toBe(firstRoot)
    secondRoot.dispatchEvent(new Event('other-event'))
    expect(handler).toHaveBeenCalledTimes(4)

    api.detachBrowserEvent('test-event other-event', handler, listener)
    secondRoot.dispatchEvent(new Event('test-event'))
    expect(handler).toHaveBeenCalledTimes(4)
    wrapper.unmount()
    secondRoot.dispatchEvent(new Event('test-event'))
    expect(handler).toHaveBeenCalledTimes(4)
  })

  it('supports inherited customData aggregation, data API, DOM writing, and ownership', async () => {
    const item = new Ui5CustomData({ key: 'qa-marker', value: 'ready', writeToDom: true })
    const wrapper = mount(Ui5Switch, { props: { id: 'switch-custom-data', customData: [item] } })
    const api = wrapper.vm as unknown as Ui5SwitchPublicApi

    expect(api.getCustomData()).toEqual([item])
    expect(api.getAggregation('customData')).toEqual([item])
    expect((item.getParent() as Ui5SwitchPublicApi).getId()).toBe(api.getId())
    expect(api.data('qa-marker')).toBe('ready')
    expect(api.data()).toMatchObject({ 'qa-marker': 'ready' })
    expect(wrapper.attributes('data-qa-marker')).toBe('ready')

    item.setValue('updated')
    await nextTick()
    expect(wrapper.attributes('data-qa-marker')).toBe('updated')

    api.data('theme', 'dark', true)
    await nextTick()
    expect(wrapper.attributes('data-theme')).toBe('dark')
    api.data('theme', null)
    await nextTick()
    expect(wrapper.attributes('data-theme')).toBeUndefined()

    const extra = api.addCustomData({ key: 'extra', value: 'value' }).getCustomData()[1]
    expect(api.indexOfCustomData(extra)).toBe(1)
    expect(api.removeCustomData(extra)).toBe(extra)
    expect(extra.getParent()).toBeNull()
    expect(wrapper.emitted('update:customData')).toHaveLength(4)
    api.destroyCustomData()
    expect(item.getParent()).toBeNull()
    expect(api.getCustomData()).toEqual([])
    wrapper.unmount()
  })

  it('reports focusability only when visible, enabled, in viewport, and above block layers', () => {
    const wrapper = mount(Ui5Switch, { attachTo: document.body, props: { id: 'switch-focusability' } })
    const api = wrapper.vm as unknown as Ui5SwitchPublicApi
    const root = api.getFocusDomRef()!
    const originalElementsFromPoint = document.elementsFromPoint
    root.getBoundingClientRect = () => ({ x: 10, y: 10, left: 10, top: 10, right: 110, bottom: 50, width: 100, height: 40, toJSON: () => ({}) })
    document.elementsFromPoint = () => [root]

    expect(api.isFocusable()).toBe(true)
    api.setEnabled(false)
    expect(api.isFocusable()).toBe(false)
    api.setEnabled(true)
    expect(api.isFocusable()).toBe(true)

    api.setBlocked(true)
    expect(api.isFocusable()).toBe(false)
    api.setBlocked(false)

    const blockLayer = document.createElement('div')
    blockLayer.classList.add('sapUiBlockLayer')
    document.elementsFromPoint = () => [blockLayer, root]
    expect(api.isFocusable()).toBe(false)

    document.elementsFromPoint = () => [root]
    root.style.display = 'none'
    expect(api.isFocusable()).toBe(false)

    document.elementsFromPoint = originalElementsFromPoint
    wrapper.unmount()
  })

  it('forwards inherited focus options to its focus DOM ref', () => {
    const wrapper = mount(Ui5Switch)
    const api = wrapper.vm as unknown as Ui5SwitchPublicApi
    const focusDomRef = api.getFocusDomRef()!
    const focus = vi.spyOn(focusDomRef, 'focus')
    const focusInfo = { preventScroll: true, targetInfo: { section: 'switch' } }

    api.focus(focusInfo)

    expect(focus).toHaveBeenCalledWith(focusInfo)
    wrapper.unmount()
  })

  function dispatchPointer(target: Element, type: string, pointerId: number, clientX: number) {
    const event = new Event(type, { bubbles: true, cancelable: true })
    Object.defineProperties(event, {
      button: { value: 0 },
      clientX: { value: clientX },
      pointerId: { value: pointerId },
    })
    target.dispatchEvent(event)
    return nextTick()
  }

  it('exposes the parent managed object when nested in a UI5-compatible Vue control', () => {
    const parentApi = { getId: () => 'switch-parent', getMetadata: () => ui5SwitchMetadata }
    const wrapper = mount(defineComponent({
      setup(_, { expose }) {
        expose(parentApi)
        return () => h(Ui5Switch, { id: 'nested-switch' })
      },
    }))
    const api = wrapper.findComponent(Ui5Switch).vm as unknown as Ui5SwitchPublicApi

    expect(api.getParent()).toBe(parentApi)
    wrapper.unmount()
  })

  it('finds its managed OverflowToolbar parent through internal Vue wrappers', async () => {
    const wrapper = mount(Ui5OverflowToolbar, {
      props: { id: 'switch-overflow-parent', visible: true },
      slots: { default: () => h(Ui5Switch, { id: 'switch-overflow-child' }) },
    })
    await nextTick()
    const api = wrapper.findComponent(Ui5Switch).vm as unknown as Ui5SwitchPublicApi
    const parent = api.getParent() as { getId?: () => string, getMetadata?: () => { getName: () => string } } | null

    expect(parent?.getId?.()).toBe('switch-overflow-parent')
    expect(parent?.getMetadata?.().getName()).toBe('sap.m.OverflowToolbar')
    wrapper.unmount()
  })

  it('inherits named model and binding context APIs with local override and parent fallback', () => {
    const inheritedModel = { version: 'v4' }
    const localModel = { version: 'v2' }
    const inheritedContext = { getPath: () => '/Products' }
    const localContext = { getPath: () => '/Products/5' }
    const wrapper = mount(defineComponent({
      setup() {
        provideUi5Models({ inventory: inheritedModel }).setBindingContext(inheritedContext, 'inventory')
        return () => h(Ui5Switch, { id: 'switch-model-api' })
      },
    }))
    const api = wrapper.findComponent(Ui5Switch).vm as unknown as Ui5SwitchPublicApi

    expect(api.getModel('inventory')).toBe(inheritedModel)
    expect(api.hasModel('inventory')).toBe(true)
    expect(api.getOwnModels().has('inventory')).toBe(false)
    expect(api.getBindingContextPath('inventory')).toBe('/Products')

    api.setModel(localModel, 'inventory').setBindingContext(localContext, 'inventory')
    expect(api.getModel('inventory')).toBe(localModel)
    expect(api.getOwnModels().get('inventory')).toBe(localModel)
    expect(api.getBindingContextPath('inventory')).toBe('/Products/5')

    api.setModel(null, 'inventory').setBindingContext(null, 'inventory')
    expect(api.getModel('inventory')).toBe(inheritedModel)
    expect(api.getBindingContext('inventory')).toBeNull()
    api.setBindingContext(undefined, 'inventory')
    expect(api.getBindingContext('inventory')).toBe(inheritedContext)
    expect(api.getBindingContextPath('inventory')).toBe('/Products')
    wrapper.unmount()
  })

  it('binds properties, object contexts, and multiple aggregations to its model', async () => {
    const model = reactive({ state: false, selected: { label: 'First' }, markers: [{ key: 'one', value: '1' }] })
    const wrapper = mount(Ui5Switch)
    const api = wrapper.vm as unknown as Ui5SwitchPublicApi
    api.setModel(model)

    expect(api.getBindingPath('state')).toBeUndefined()
    expect(api.getBindingPath('missing')).toBeUndefined()
    api.bindProperty('state', '/state')
    expect(api.getBinding('state')?.getPath?.()).toBe('/state')
    expect(api.getBindingInfo('state')).toMatchObject({ path: '/state' })
    expect(api.getBindingPath('state')).toBe('/state')
    expect(api.getState()).toBe(false)
    model.state = true
    await nextTick()
    expect(api.getState()).toBe(true)
    api.setState(false)
    expect(model.state).toBe(false)
    api.unbindProperty('state', true)
    expect(api.isBound('state')).toBe(false)
    expect(api.getBindingInfo('state')).toBeUndefined()
    expect(api.getBindingPath('state')).toBeUndefined()

    api.bindObject('/selected')
    expect(api.getObjectBinding()?.getPath?.()).toBe('/selected')
    expect(api.getBindingContext()?.getObject?.()).toEqual({ label: 'First' })
    api.unbindObject()
    expect(api.getBindingContext()).toBeUndefined()

    api.bindAggregation('customData', {
      path: '/markers',
      factory: (id: string, context: Ui5ModelBindingContext) => ({ id, key: context.getProperty?.('key'), value: context.getProperty?.('value') }),
    })
    expect(api.getBinding('customData')?.getPath?.()).toBe('/markers')
    expect(api.getBindingInfo('customData')).toMatchObject({ path: '/markers' })
    expect(api.getBindingPath('customData')).toBe('/markers')
    expect(api.getCustomData()[0]?.getKey?.()).toBe('one')
    expect(api.getCustomData()[0]?.getValue?.()).toBe('1')
    model.markers.push({ key: 'two', value: '2' })
    await nextTick()
    expect(api.getCustomData()).toHaveLength(2)
    api.unbindAggregation('customData')
    expect(api.getCustomData()).toEqual([])
    wrapper.unmount()
  })

  it('resets own and inherited properties to their metadata defaults', () => {
    const wrapper = mount(Ui5Switch)
    const api = (wrapper.vm as unknown as Ui5SwitchPublicApi).getInterface()

    api.setState(true).setName('quantity').setVisible(false)
    expect(api.getState()).toBe(true)
    expect(api.getName()).toBe('quantity')
    expect(api.getVisible()).toBe(false)

    expect(api.resetProperty('state')).toBe(api)
    expect(api.resetProperty('name')).toBe(api)
    expect(api.resetProperty('visible')).toBe(api)
    expect(api.getState()).toBe(false)
    expect(api.getName()).toBe('')
    expect(api.getVisible()).toBe(true)
    expect(() => api.resetProperty('missing')).toThrow('Property "missing" does not exist')
    wrapper.unmount()
  })

  it('accepts the inherited setProperty invalidation flag without changing its property semantics', () => {
    const wrapper = mount(Ui5Switch)
    const api = (wrapper.vm as unknown as Ui5SwitchPublicApi).getInterface()

    expect(api.setProperty('state', true, true)).toBe(api)
    expect(api.getState()).toBe(true)

    wrapper.unmount()
  })

  it('gets the configured binding path when the native binding has a different path', () => {
    const wrapper = mount(Ui5Switch)
    const api = wrapper.vm as unknown as Ui5SwitchPublicApi
    api.setModel({
      state: true,
      bindProperty: () => ({ getValue: () => true, getPath: () => '/native-path' }),
    } as never)

    api.bindProperty('state', '/configured-path')

    expect(api.getBindingPath('state')).toBe('/configured-path')
    expect(api.getBindingInfo('state')?.path).toBe('/configured-path')
    wrapper.unmount()
  })

  it('renders SAP switch semantics and state', () => {
    const wrapper = mount(Ui5Switch, { props: { id: 'enabled-switch', state: true, customTextOn: 'YES', customTextOff: 'NO' } })
    const api = wrapper.vm as unknown as Ui5SwitchPublicApi
    expect(wrapper.attributes()).toMatchObject({ 'role': 'switch', 'aria-checked': 'true', 'tabindex': '0' })
    expect(wrapper.find('.sapMSwt').classes()).toContain('sapMSwtOn')
    expect(wrapper.find('.sapMSwtLabelOn').text()).toBe('YES')
    expect(ui5SwitchMetadata.getAssociation('ariaLabelledBy')?.multiple).toBe(true)
    expect(ui5SwitchMetadata.getAggregation('ariaLabelledBy')).toBeUndefined()
    const missingPublicMethods = ui5SwitchMetadata.getPublicMethods().filter(method => typeof (api as unknown as Record<string, unknown>)[method] !== 'function')
    expect(missingPublicMethods).toEqual([])
  })

  it('supports inherited Element association APIs and fieldHelpDisplay', () => {
    const wrapper = mount(Ui5Switch, { props: { id: 'switch-associations' } })
    const api = wrapper.vm as unknown as Ui5SwitchPublicApi
    const label = { getId: () => 'switch-label' }
    const fieldHelp = { getId: () => 'switch-field-help' }

    expect(ui5SwitchMetadata.getAssociation('fieldHelpDisplay')?.multiple).toBeFalsy()
    expect(api.getAssociation('ariaLabelledBy')).toBeNull()
    expect(api.getAssociation('fieldHelpDisplay')).toBeNull()
    expect(api.getAssociation('ariaLabelledBy', [])).toEqual([])
    expect(wrapper.emitted('update:ariaLabelledBy')).toBeUndefined()
    expect(api.addAssociation('ariaLabelledBy', label).getId()).toBe(api.getId())
    expect(api.getAssociation('ariaLabelledBy')).toEqual(['switch-label'])
    expect(api.removeAssociation('ariaLabelledBy', label)).toBe('switch-label')
    expect(api.removeAllAssociation('ariaLabelledBy')).toEqual([])
    expect(api.setAssociation('fieldHelpDisplay', fieldHelp).getId()).toBe(api.getId())
    expect(api.getFieldHelpDisplay()).toBe('switch-field-help')
    expect(api.getAssociation('fieldHelpDisplay')).toBe('switch-field-help')
    expect(() => api.getProperty('fieldHelpDisplay' as never)).toThrow(/Property "fieldHelpDisplay" does not exist/)
    expect(() => api.setProperty('fieldHelpDisplay' as never, null)).toThrow(/Property "fieldHelpDisplay" does not exist/)
    expect(api.setAssociation('fieldHelpDisplay', null).getFieldHelpDisplay()).toBeNull()
    expect(wrapper.emitted('update:fieldHelpDisplay')).toEqual([[fieldHelp], [null]])
    expect(() => api.addAssociation('fieldHelpDisplay', fieldHelp)).toThrow(/wrong cardinality/)
    expect(() => api.getAssociation('unknown')).toThrow(/does not exist/)
    wrapper.unmount()
  })

  it('returns inherited ManagedObject property origin information', () => {
    const sourcedText = Object.assign(Reflect.construct(String, ['ON']), { originInfo: { source: 'resource bundle', locale: 'en' } })
    const wrapper = mount(Ui5Switch, { props: { customTextOn: sourcedText as unknown as string } })
    const api = wrapper.vm as unknown as Ui5SwitchPublicApi

    expect(api.getOriginInfo('customTextOn')).toBe(sourcedText.originInfo)
    expect(api.getOriginInfo('missing')).toBeNull()
    wrapper.unmount()
  })

  it('exposes inherited Control busy and blocked APIs and prevents interaction while blocked or busy', async () => {
    const wrapper = mount(Ui5Switch, {
      props: {
        id: 'switch-busy-api',
        blocked: true,
        busy: true,
        busyIndicatorDelay: 0,
        busyIndicatorSize: 'Large',
      },
    })
    const api = wrapper.vm as unknown as Ui5SwitchPublicApi
    const root = wrapper.get('[role="switch"]')

    expect(api.getBlocked()).toBe(true)
    expect(api.getBusy()).toBe(true)
    expect(api.isBusy()).toBe(true)
    expect(api.getBusyIndicatorDelay()).toBe(0)
    expect(api.getBusyIndicatorSize()).toBe('Large')
    expect(root.classes()).toContain('sapUiLocalBusy')
    expect(root.attributes('aria-busy')).toBe('true')
    expect(wrapper.find('.sapUiBlockLayer.sapUiBlockLayerOnly').exists()).toBe(true)
    expect(wrapper.get('.sapUiLocalBusyIndicator').classes()).toContain('sapUiLocalBusyIndicatorSizeBig')

    await root.trigger('click')
    await root.trigger('keydown', { key: 'Enter' })
    await root.trigger('keyup', { key: ' ' })
    expect(api.getState()).toBe(false)
    expect(wrapper.emitted('change')).toBeUndefined()

    api.setBlocked(false)
    await nextTick()
    expect(api.getBlocked()).toBe(false)
    await root.trigger('click')
    await root.trigger('keydown', { key: 'Enter' })
    expect(api.getState()).toBe(false)
    expect(wrapper.emitted('change')).toBeUndefined()

    api.setBusy(false).setBlocked(true)
    await nextTick()
    expect(api.getBusy()).toBe(false)
    expect(api.getBlocked()).toBe(true)
    await root.trigger('click')
    await root.trigger('keyup', { key: ' ' })
    expect(api.getState()).toBe(false)
    expect(wrapper.emitted('change')).toBeUndefined()

    expect(api.setBlocked(false).getBlocked()).toBe(false)
    expect(api.setBusyIndicatorDelay(20).getBusyIndicatorDelay()).toBe(20)
    expect(api.setBusyIndicatorSize('Small').getBusyIndicatorSize()).toBe('Small')
    await nextTick()
    expect(api.getBlocked()).toBe(false)
    expect(root.classes()).not.toContain('sapUiLocalBusy')
    expect(root.attributes('aria-busy')).toBeUndefined()
    expect(wrapper.find('.sapUiBlockLayer').exists()).toBe(false)
    expect(wrapper.find('.sapUiLocalBusyIndicator').exists()).toBe(false)
    expect(wrapper.emitted('update:blocked')).toEqual([[false], [true], [false]])
    expect(wrapper.emitted('update:busy')).toEqual([[false]])
    expect(wrapper.emitted('update:busyIndicatorDelay')).toEqual([[20]])
    expect(wrapper.emitted('update:busyIndicatorSize')).toEqual([['Small']])
    wrapper.unmount()
  })

  it('delays and cancels the inherited busy indicator using busyIndicatorDelay', async () => {
    vi.useFakeTimers()
    const wrapper = mount(Ui5Switch, { props: { busy: true, busyIndicatorDelay: 100 } })
    const api = wrapper.vm as unknown as Ui5SwitchPublicApi

    try {
      expect(wrapper.find('.sapUiLocalBusyIndicator').exists()).toBe(false)
      await vi.advanceTimersByTimeAsync(99)
      expect(wrapper.find('.sapUiLocalBusyIndicator').exists()).toBe(false)

      api.setBusy(false)
      await nextTick()
      await vi.advanceTimersByTimeAsync(1)
      expect(wrapper.find('.sapUiLocalBusyIndicator').exists()).toBe(false)

      api.setBusy(true)
      await nextTick()
      await vi.advanceTimersByTimeAsync(100)
      await nextTick()
      expect(wrapper.find('.sapUiLocalBusyIndicator').exists()).toBe(true)
    }
    finally {
      wrapper.unmount()
      vi.useRealTimers()
    }
  })

  it('renders AcceptReject and no-label variants with SAP classes', () => {
    const acceptReject = mount(Ui5Switch, { props: { type: 'AcceptReject', state: true } })
    expect(acceptReject.get('.sapMSwt').classes()).toEqual(expect.arrayContaining(['sapMSwtAcceptReject', 'sapMSwtOn', 'sapMSwtTrans']))
    expect(acceptReject.get('.sapMSwtLabelOn').text()).toBe('')

    const noLabel = mount(Ui5Switch, { props: { customTextOn: ' ', customTextOff: ' ' } })
    expect(noLabel.get('.sapMSwt').classes()).toContain('sapMSwtNoLabel')
    expect(noLabel.get('[role="switch"]').attributes('aria-checked')).toBe('false')
  })

  it('matches the UI5 animation mode when applying the slide transition class', async () => {
    const documentElement = document.documentElement
    const previousMode = documentElement.getAttribute('data-sap-ui-animation-mode')
    documentElement.setAttribute('data-sap-ui-animation-mode', 'none')
    const wrapper = mount(Ui5Switch)

    try {
      expect(wrapper.get('.sapMSwt').classes()).not.toContain('sapMSwtTrans')

      documentElement.setAttribute('data-sap-ui-animation-mode', 'minimal')
      await vi.waitFor(() => expect(wrapper.get('.sapMSwt').classes()).not.toContain('sapMSwtTrans'))
      documentElement.setAttribute('data-sap-ui-animation-mode', 'basic')
      await vi.waitFor(() => expect(wrapper.get('.sapMSwt').classes()).toContain('sapMSwtTrans'))
      documentElement.setAttribute('data-sap-ui-animation-mode', 'full')
      await vi.waitFor(() => expect(wrapper.get('.sapMSwt').classes()).toContain('sapMSwtTrans'))
    }
    finally {
      wrapper.unmount()
      if (previousMode === null)
        documentElement.removeAttribute('data-sap-ui-animation-mode')
      else
        documentElement.setAttribute('data-sap-ui-animation-mode', previousMode)
    }
  })

  it('matches Switch state announcements and the ariaLabelledBy association API', async () => {
    const wrapper = mount(Ui5Switch, {
      props: {
        id: 'switch-association',
        state: true,
        customTextOn: 'Ready',
        ariaLabelledBy: ['external-label'],
        editable: false,
      },
    })
    const api = wrapper.vm as unknown as Ui5SwitchPublicApi
    const root = wrapper.get('[role="switch"]')

    expect(api.getInvisibleElementId()).toBe('switch-association-invisible')
    expect(api.getInvisibleElementText(true)).toBe('Ready')
    expect(api.getInvisibleElementText(false)).toBe('')
    expect(root.attributes('aria-labelledby')).toBe('external-label switch-association-invisible')
    expect(root.attributes('aria-describedby')).toBe('switch-association-readonly')
    expect(wrapper.get('#switch-association-invisible').text()).toBe('Ready')
    expect(wrapper.get('#switch-association-readonly').text()).toBe('Read Only')
    expect(api.getAccessibilityInfo().description).toBe('On, Ready')
    expect(api.getAccessibilityInfo().focusable).toBe(true)
    expect(api.getAriaLabelledBy()).toEqual(['external-label'])

    const association = { getId: () => 'second-label' }
    api.addAriaLabelledBy(association)
    await wrapper.vm.$nextTick()
    expect(root.attributes('aria-labelledby')).toBe('external-label second-label switch-association-invisible')
    expect(api.removeAriaLabelledBy(association)).toBe('second-label')
    expect(api.removeAllAriaLabelledBy()).toEqual(['external-label'])
    await wrapper.vm.$nextTick()
    expect(root.attributes('aria-labelledby')).toBeUndefined()
    expect(wrapper.emitted('update:ariaLabelledBy')).toEqual([[['external-label', association]], [['external-label']], [[]]])
    wrapper.unmount()

    const acceptReject = mount(Ui5Switch, { props: { id: 'switch-accept-reject', type: 'AcceptReject' } })
    expect(acceptReject.get('#switch-accept-reject-invisible').text()).toBe('Reject')
    const acceptRejectApi = acceptReject.vm as unknown as Ui5SwitchPublicApi
    expect(acceptRejectApi.getInvisibleElementText(false)).toBe('Reject')
    expect(acceptRejectApi.getInvisibleElementText(true)).toBe('Accept')
    expect(acceptRejectApi.getAccessibilityInfo().description).toBe('Off, Reject')
    acceptReject.unmount()
  })

  it('exposes the SAP toolbar sizing and interaction contracts', () => {
    const wrapper = mount(Ui5Switch, { props: { id: 'toolbar-switch' } })
    const api = wrapper.vm as unknown as Ui5SwitchPublicApi

    expect(api.getOverflowToolbarConfig()).toEqual({ propsUnrelatedToSize: ['enabled', 'state'] })
    expect(api._getToolbarInteractive()).toBe(true)
    wrapper.unmount()
  })

  it('toggles with click, Space and Enter and emits v-model plus UI5 change', async () => {
    const wrapper = mount(Ui5Switch)
    await wrapper.trigger('click')
    expect(wrapper.emitted('update:state')?.[0]).toEqual([true])
    expect(wrapper.emitted('change')?.[0]?.[0]).toMatchObject({ type: 'change', parameters: { state: true } })
    await wrapper.trigger('keydown', { key: ' ' })
    await wrapper.trigger('keyup', { key: ' ' })
    expect(wrapper.emitted('update:state')?.[1]).toEqual([false])
    await wrapper.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('update:state')?.[2]).toEqual([true])
  })

  it('supports inherited EventProvider listeners, one-time handlers, defaults and change dispatch', () => {
    const wrapper = mount(Ui5Switch)
    const api = wrapper.vm as unknown as Ui5SwitchPublicApi
    const listener = { marker: 'listener' }
    const data = { marker: 'data' }
    const handler = vi.fn(function (this: unknown, event: { getParameter: (name: string) => unknown }, eventData?: unknown) {
      expect(this).toBe(listener)
      expect(event.getParameter('value')).toBe(5)
      expect(eventData).toBe(data)
    })
    const once = vi.fn()

    expect(api.hasListeners('custom')).toBe(false)
    api.attachEvent('custom', data, handler, listener).attachEventOnce('custom', once)
    expect(api.hasListeners('custom')).toBe(true)
    expect(api.fireEvent('custom', { value: 5 })).toMatchObject({ getId: expect.any(Function) })
    expect(handler).toHaveBeenCalledTimes(1)
    expect(once).toHaveBeenCalledTimes(1)
    expect(api.hasListeners('custom')).toBe(true)

    api.detachEvent('custom', handler, listener)
    expect(api.hasListeners('custom')).toBe(false)
    api.fireEvent('custom', { value: 5 })
    expect(handler).toHaveBeenCalledTimes(1)
    expect(once).toHaveBeenCalledTimes(1)

    const prevent = vi.fn((event: { preventDefault: () => void }) => event.preventDefault())
    api.attachEvent('change', prevent)
    expect(api.fireEvent('change', { state: true }, true)).toBe(false)
    expect(prevent).toHaveBeenCalledTimes(1)
    expect(wrapper.emitted('change')).toHaveLength(1)
    wrapper.unmount()
  })

  it('tracks pointer drags to the switch midpoint and commits the dragged state', async () => {
    const wrapper = mount(Ui5Switch, { props: { id: 'drag-switch' } })
    const root = wrapper.get('[role="switch"]')
    const switchElement = wrapper.get('.sapMSwt')

    await dispatchPointer(root.element, 'pointerdown', 7, 10)
    await dispatchPointer(root.element, 'pointermove', 7, 34)
    expect(switchElement.classes()).toContain('sapMSwtPressed')
    await dispatchPointer(root.element, 'pointerup', 7, 34)

    expect(wrapper.emitted('update:state')?.[0]).toEqual([true])
    expect(wrapper.emitted('change')?.[0]?.[0]).toMatchObject({ parameters: { state: true } })
    expect(switchElement.classes()).toContain('sapMSwtOn')
    expect(switchElement.classes()).not.toContain('sapMSwtPressed')
    wrapper.unmount()
  })

  it('reverses pointer drag direction in RTL while committing the visual thumb position', async () => {
    const wrapper = mount(Ui5Switch)
    const root = wrapper.get('[role="switch"]')
    root.element.setAttribute('dir', 'rtl')

    await dispatchPointer(root.element, 'pointerdown', 71, 34)
    await dispatchPointer(root.element, 'pointermove', 71, 10)
    await dispatchPointer(root.element, 'pointerup', 71, 10)

    expect(root.attributes('aria-checked')).toBe('true')
    expect(wrapper.emitted('update:state')).toEqual([[true]])
    expect(wrapper.emitted('change')?.[0]?.[0]).toMatchObject({ parameters: { state: true } })
    wrapper.unmount()
  })

  it('retains the dragged position until the rendered state transition can take over', async () => {
    const wrapper = mount(Ui5Switch)
    const root = wrapper.get('[role="switch"]')
    const switchElement = wrapper.get('.sapMSwt')
    const inner = wrapper.get('.sapMSwtInner').element as HTMLElement

    await dispatchPointer(root.element, 'pointerdown', 70, 10)
    await dispatchPointer(root.element, 'pointermove', 70, 34)
    expect(inner.style.left).not.toBe('')

    const pointerUp = new Event('pointerup', { bubbles: true, cancelable: true })
    Object.defineProperties(pointerUp, { pointerId: { value: 70 }, clientX: { value: 34 } })
    root.element.dispatchEvent(pointerUp)

    expect(inner.style.left).not.toBe('')
    expect(switchElement.classes()).toContain('sapMSwtOff')
    await nextTick()
    expect(switchElement.classes()).toContain('sapMSwtOn')
    expect(inner.style.left).toBe('')
    wrapper.unmount()
  })

  it('commits the interaction when a pointer is cancelled like UI5 touchcancel', async () => {
    const wrapper = mount(Ui5Switch)
    const root = wrapper.get('[role="switch"]')

    await dispatchPointer(root.element, 'pointerdown', 8, 10)
    await dispatchPointer(root.element, 'pointermove', 8, 34)
    await dispatchPointer(root.element, 'pointercancel', 8, 34)

    expect(root.attributes('aria-checked')).toBe('true')
    expect(wrapper.emitted('update:state')).toEqual([[true]])
    expect(wrapper.emitted('change')?.[0]?.[0]).toMatchObject({ parameters: { state: true } })
    wrapper.unmount()

    const tapWrapper = mount(Ui5Switch)
    const tapRoot = tapWrapper.get('[role="switch"]')
    await dispatchPointer(tapRoot.element, 'pointerdown', 9, 10)
    await dispatchPointer(tapRoot.element, 'pointercancel', 9, 10)
    expect(tapRoot.attributes('aria-checked')).toBe('true')
    expect(tapWrapper.emitted('change')?.[0]?.[0]).toMatchObject({ parameters: { state: true } })
    tapWrapper.unmount()
  })

  it('cancels a Space toggle when Shift is pressed during the interaction', async () => {
    const wrapper = mount(Ui5Switch)
    const api = wrapper.vm as unknown as { getState: () => boolean }

    await wrapper.trigger('keydown', { key: 'Shift' })
    await wrapper.trigger('keydown', { key: ' ' })
    await wrapper.trigger('keyup', { key: ' ' })
    await wrapper.trigger('keyup', { key: 'Shift' })

    expect(api.getState()).toBe(false)
    expect(wrapper.emitted('change')).toBeUndefined()

    await wrapper.trigger('keydown', { key: ' ' })
    await wrapper.trigger('keyup', { key: ' ' })
    expect(api.getState()).toBe(true)
  })

  it('cancels a Space toggle when Escape is pressed before Space is released', async () => {
    const wrapper = mount(Ui5Switch)
    const api = wrapper.vm as unknown as { getState: () => boolean }

    await wrapper.trigger('keydown', { key: ' ' })
    await wrapper.trigger('keydown', { key: 'Escape' })
    await wrapper.trigger('keyup', { key: 'Escape' })
    await wrapper.trigger('keyup', { key: ' ' })

    expect(api.getState()).toBe(false)
    expect(wrapper.emitted('change')).toBeUndefined()

    await wrapper.trigger('keydown', { key: ' ' })
    await wrapper.trigger('keyup', { key: ' ' })
    expect(api.getState()).toBe(true)
  })

  it('does not toggle while disabled or read-only', async () => {
    const readOnlyStates: Ui5SwitchProps[] = [{ enabled: false }, { editable: false }]
    for (const props of readOnlyStates) {
      const wrapper = mount(Ui5Switch, { props })
      await wrapper.trigger('click')
      await wrapper.trigger('keyup', { key: ' ' })
      expect(wrapper.emitted('change')).toBeUndefined()
    }
  })

  it('allows programmatic state changes while disabled or read-only without firing change', () => {
    const propsList: Ui5SwitchProps[] = [{ enabled: false }, { editable: false }]
    for (const props of propsList) {
      const wrapper = mount(Ui5Switch, { props })
      const api = wrapper.vm as unknown as Ui5SwitchPublicApi

      expect(api.setState(true).getState()).toBe(true)
      expect(wrapper.emitted('update:state')).toEqual([[true]])
      expect(wrapper.emitted('change')).toBeUndefined()
    }
  })

  it('validates state setters like ManagedObject and resets nullish values to the default', () => {
    const wrapper = mount(Ui5Switch, { props: { id: 'switch-state-validation', state: true } })
    const api = wrapper.vm as unknown as Ui5SwitchPublicApi

    expect(() => api.setState('false' as unknown as boolean)).toThrow('"false" is of type string, expected boolean for property "state" of Element sap.m.Switch#switch-state-validation')
    expect(api.getState()).toBe(true)
    expect(wrapper.emitted('update:state')).toBeUndefined()

    expect(api.setState(null as unknown as boolean).getState()).toBe(false)
    expect(api.setState(true).getState()).toBe(true)
    expect(api.setState(undefined as unknown as boolean).getState()).toBe(false)
    expect(wrapper.emitted('update:state')).toEqual([[false], [true], [false]])
  })

  it('validates initial and controlled state props like ManagedObject', async () => {
    expect(() => mount(Ui5Switch, {
      props: { id: 'invalid-switch-state', state: 'true' as never },
    })).toThrow('"true" is of type string, expected boolean for property "state" of Element sap.m.Switch#invalid-switch-state')

    let reportedError: unknown
    const wrapper = mount(Ui5Switch, {
      props: { id: 'controlled-switch-state' },
      global: { config: { errorHandler: (error) => { reportedError = error } } },
    })
    const api = wrapper.vm as unknown as Ui5SwitchPublicApi
    try {
      await wrapper.setProps({ state: true })
      expect(api.getState()).toBe(true)
      await wrapper.setProps({ state: 'invalid' as never })
      expect(reportedError).toEqual(new Error('"invalid" is of type string, expected boolean for property "state" of Element sap.m.Switch#controlled-switch-state'))
      expect(api.getState()).toBe(true)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('validates enabled and editable setters and resets null to their metadata defaults', () => {
    const wrapper = mount(Ui5Switch, { props: { id: 'switch-boolean-validation', enabled: false, editable: false } })
    const api = wrapper.vm as unknown as Ui5SwitchPublicApi

    expect(() => api.setEnabled('true' as never)).toThrow('"true" is of type string, expected boolean for property "enabled" of Element sap.m.Switch#switch-boolean-validation')
    expect(() => api.setEditable('true' as never)).toThrow('"true" is of type string, expected boolean for property "editable" of Element sap.m.Switch#switch-boolean-validation')
    expect(api.getEnabled()).toBe(false)
    expect(api.getEditable()).toBe(false)
    expect(wrapper.emitted('update:enabled')).toBeUndefined()
    expect(wrapper.emitted('update:editable')).toBeUndefined()

    api.setEnabled(null).setEditable(null)
    expect(api.getEnabled()).toBe(true)
    expect(api.getEditable()).toBe(true)
    expect(wrapper.emitted('update:enabled')).toEqual([[true]])
    expect(wrapper.emitted('update:editable')).toEqual([[true]])
    wrapper.unmount()
  })

  it('sets the SAP change event source and target on user interaction', async () => {
    const wrapper = mount(Ui5Switch, { props: { id: 'switch-change-api' } })
    const api = wrapper.vm as unknown as Ui5SwitchPublicApi
    await wrapper.trigger('click')
    const event = wrapper.emitted('change')?.[0]?.[0] as { target: Ui5SwitchPublicApi, getSource: () => Ui5SwitchPublicApi, getParameter: (name: string) => boolean | undefined }

    expect(event.target.getId()).toBe('switch-change-api')
    expect(event.getSource().getId()).toBe('switch-change-api')
    expect(event.getParameter('state')).toBe(true)
    expect(event.getParameter('unknown')).toBeUndefined()
    expect(api.getState()).toBe(true)
  })

  it('exposes the generated EventProvider change API with listener data and chaining', async () => {
    const wrapper = mount(Ui5Switch, { props: { id: 'switch-event-api' } })
    const api = wrapper.vm as unknown as Ui5SwitchPublicApi
    const handler = vi.fn()
    const listener = { id: 'listener' }

    api.attachChange('payload', handler, listener)
    expect(api.fireChange({ state: true }).getId()).toBe(api.getId())
    expect(handler).toHaveBeenCalledOnce()
    expect(handler.mock.calls[0]?.[1]).toBe('payload')
    expect(handler.mock.contexts[0]).toBe(listener)
    const event = handler.mock.calls[0]?.[0] as Ui5SwitchChangeEvent
    expect(event.getSource().getId()).toBe(api.getId())
    expect(event.getParameter('state')).toBe(true)
    expect(api.getState()).toBe(false)

    api.detachChange(handler, listener).fireChange({ state: false })
    expect(handler).toHaveBeenCalledOnce()
    expect(wrapper.emitted('change')).toHaveLength(2)
    wrapper.unmount()
  })

  it('preserves duplicate change registrations and detaches one at a time', () => {
    const wrapper = mount(Ui5Switch)
    const api = wrapper.vm as unknown as Ui5SwitchPublicApi
    const handler = vi.fn()
    const listener = {}

    api.attachChange(handler, listener).attachChange(handler, listener)
    api.fireChange({ state: true })
    expect(handler).toHaveBeenCalledTimes(2)

    api.detachChange(handler, listener).fireChange({ state: false })
    expect(handler).toHaveBeenCalledTimes(3)
    wrapper.unmount()
  })

  it('preserves duplicate field-group registrations and detaches one at a time', () => {
    const wrapper = mount(Ui5Switch)
    const api = wrapper.vm as unknown as Ui5SwitchPublicApi
    const handler = vi.fn()
    const listener = {}
    const parameters = { fieldGroupIds: ['details'] }

    api.attachValidateFieldGroup(handler, listener).attachValidateFieldGroup(handler, listener)
    api.fireValidateFieldGroup(parameters)
    expect(handler).toHaveBeenCalledTimes(2)

    api.detachValidateFieldGroup(handler, listener).fireValidateFieldGroup(parameters)
    expect(handler).toHaveBeenCalledTimes(3)
    wrapper.unmount()
  })

  it('exposes chainable state API and SAP metadata', () => {
    const wrapper = mount(Ui5Switch, { props: { id: 'switch-api' } })
    const api = wrapper.vm as unknown as Ui5SwitchPublicApi
    expect(api.getMetadata()).toBe(ui5SwitchMetadata)
    expect(api.isA(['sap.m.Switch', 'sap.ui.core.Control', 'sap.ui.core.Element'])).toBe(true)
    expect(api.toString()).toBe('Element sap.m.Switch#switch-api')
    const returned = api.setState(true)
    expect(returned.getState()).toBe(true)
    expect(api.getState()).toBe(true)
    expect(wrapper.emitted('change')).toBeUndefined()
  })

  it('suppresses update events when property setters repeat their current values', () => {
    const wrapper = mount(Ui5Switch)
    const api = wrapper.vm as unknown as Ui5SwitchPublicApi

    api.setState(false)
    api.setEnabled(true)
    api.setEditable(true)
    api.setCustomTextOn('')
    api.setCustomTextOff('')
    api.setType('Default')
    api.setName('')
    api.setVisible(true)

    for (const event of ['update:state', 'update:enabled', 'update:editable', 'update:customTextOn', 'update:customTextOff', 'update:type', 'update:name', 'update:visible'])
      expect(wrapper.emitted(event)).toBeUndefined()
    wrapper.unmount()
  })

  it('supports inherited visible binding and restores the SAP hidden placeholder', async () => {
    const wrapper = mount(Ui5Switch, { props: { id: 'controlled-switch', visible: false } })
    const api = wrapper.vm

    expect(api.getVisible()).toBe(false)
    expect(api.getProperty('visible')).toBe(false)
    expect(api.getDomRef()).toBeNull()
    expect(wrapper.get('.sapUiHiddenPlaceholder').attributes('id')).toBe('sap-ui-invisible-controlled-switch')

    await wrapper.setProps({ visible: true })
    expect(wrapper.get('#controlled-switch').attributes('role')).toBe('switch')
    expect(api.getDomRef()).not.toBeNull()

    expect(api.setProperty('visible', false).getVisible()).toBe(false)
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()).toBeNull()
    expect(wrapper.emitted('update:visible')).toEqual([[false]])
  })

  it('suppresses unchanged inherited Control property updates', () => {
    const wrapper = mount(Ui5Switch)
    const api = wrapper.vm as unknown as Ui5SwitchPublicApi

    api.setBlocked(false).setBusy(false).setBusyIndicatorDelay(1000).setBusyIndicatorSize('Medium')
    for (const property of ['blocked', 'busy', 'busyIndicatorDelay', 'busyIndicatorSize'] as const)
      expect(wrapper.emitted(`update:${property}`)).toBeUndefined()

    wrapper.unmount()
  })

  it('supports inherited tooltip getters, string rendering, text access, and destruction', async () => {
    const noTooltip = mount(Ui5Switch)
    expect((noTooltip.vm as unknown as Ui5SwitchPublicApi).getTooltip()).toBeNull()
    noTooltip.unmount()

    const wrapper = mount(Ui5Switch, { props: { id: 'tooltip-switch', tooltip: 'Toggle setting' } })
    const api = wrapper.vm as unknown as Ui5SwitchPublicApi

    expect(api.getTooltip()).toBe('Toggle setting')
    expect(api.getTooltip_AsString()).toBe('Toggle setting')
    expect(api.getTooltip_Text()).toBe('Toggle setting')
    expect(api.getAggregation('tooltip')).toBe('Toggle setting')
    expect(() => api.getProperty('tooltip' as never)).toThrow(/Property "tooltip" does not exist/)
    expect(() => api.setProperty('tooltip' as never, 'Updated tooltip')).toThrow(/Property "tooltip" does not exist/)
    expect(wrapper.attributes('title')).toBe('Toggle setting')

    const tooltipControl = { getText: () => 'Tooltip content', destroy: vi.fn() }
    api.setAggregation('tooltip', tooltipControl)
    await wrapper.vm.$nextTick()
    expect(api.getTooltip()).toBe(tooltipControl)
    expect(api.getAggregation('tooltip')).toBe(tooltipControl)
    expect(api.getTooltip_AsString()).toBeUndefined()
    expect(api.getTooltip_Text()).toBe('Tooltip content')
    expect(wrapper.attributes('title')).toBeUndefined()
    api.destroyAggregation('tooltip')
    expect(tooltipControl.destroy).toHaveBeenCalledOnce()
    expect(api.getTooltip()).toBeNull()
    expect(api.setTooltip('Updated tooltip').getTooltip_Text()).toBe('Updated tooltip')
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('title')).toBe('Updated tooltip')
    expect(wrapper.emitted('update:tooltip')).toEqual([[tooltipControl], [null], ['Updated tooltip']])
    wrapper.unmount()
  })

  it('reads TooltipBase text on each inherited getter call', () => {
    let text = 'First tooltip text'
    const tooltipControl = {
      isA: (name: string | string[]) => name === 'sap.ui.core.TooltipBase',
      getText: () => text,
    }
    const wrapper = mount(Ui5Switch, { props: { tooltip: tooltipControl } })
    const api = wrapper.vm as unknown as Ui5SwitchPublicApi

    expect(api.getTooltip_Text()).toBe('First tooltip text')
    text = 'Updated tooltip text'
    expect(api.getTooltip_Text()).toBe('Updated tooltip text')
    wrapper.unmount()
  })

  it('registers TooltipBase as a delegate and detaches it when replaced', async () => {
    const handled: string[] = []
    const tooltip = {
      _currentControl: undefined as Ui5SwitchPublicApi | undefined,
      isA: (name: string | string[]) => name === 'sap.ui.core.TooltipBase',
      getText: () => 'Rich tooltip',
      onmouseover() { handled.push('over') },
      onmouseout() { handled.push('out') },
    }
    const wrapper = mount(Ui5Switch, { props: { tooltip } })
    const api = wrapper.vm as unknown as Ui5SwitchPublicApi
    const root = wrapper.get('[role="switch"]')

    expect(tooltip._currentControl?.getId()).toBe(api.getId())
    await root.trigger('mouseover')
    await root.trigger('mouseout')
    expect(handled).toEqual(['over', 'out'])

    api.setTooltip('Plain tooltip')
    await root.trigger('mouseover')
    expect(handled).toEqual(['over', 'out'])
    expect(wrapper.attributes('title')).toBe('Plain tooltip')
    wrapper.unmount()
  })

  it('supports inherited addEventDelegate and removeEventDelegate APIs', async () => {
    const wrapper = mount(Ui5Switch)
    const api = wrapper.vm as unknown as Ui5SwitchPublicApi
    const calls: string[] = []
    const delegate: Ui5SwitchEventDelegate = {
      onmouseover(this: typeof delegate) { calls.push(this === delegate ? 'delegate-over' : 'wrong-context') },
      onmouseout(this: typeof delegate) { calls.push(this === delegate ? 'delegate-out' : 'wrong-context') },
    }
    const root = wrapper.get('[role="switch"]')

    expect(api.addEventDelegate(delegate)).toBe(api.getInterface())
    await root.trigger('mouseover')
    await root.trigger('mouseout')
    expect(calls).toEqual(['delegate-over', 'delegate-out'])

    expect(api.removeEventDelegate(delegate)).toBe(api.getInterface())
    await root.trigger('mouseover')
    expect(calls).toEqual(['delegate-over', 'delegate-out'])
    wrapper.unmount()
  })

  it('implements inherited Control field groups and validation events', async () => {
    const wrapper = mount(Ui5Switch, { props: { id: 'field-group-switch', fieldGroupIds: ['general', 'address'] } })
    const api = wrapper.vm as unknown as Ui5SwitchPublicApi
    const root = wrapper.get('[role="switch"]')

    expect(api.getFieldGroupIds()).toEqual(['general', 'address'])
    expect(api.checkFieldGroupIds()).toBe(true)
    expect(api.checkFieldGroupIds('general,address')).toBe(true)
    expect(root.attributes('data-ui5-field-group-ids')).toBe('general,address')
    expect(api.setProperty('fieldGroupIds', ['profile']).getFieldGroupIds()).toEqual(['profile'])
    expect(wrapper.emitted('update:fieldGroupIds')).toEqual([[['profile']]])
    expect(api.setFieldGroupIds(['profile'])).toBe(api.getInterface())
    expect(wrapper.emitted('update:fieldGroupIds')).toEqual([[['profile']]])

    const childControl = document.createElement('span')
    childControl.id = 'switch-field-group-child'
    childControl.dataset.ui5FieldGroupIds = 'address,profile'
    root.element.appendChild(childControl)
    const [fieldGroupControl] = api.getControlsByFieldGroupId('address')
    expect(fieldGroupControl?.getId()).toBe('switch-field-group-child')
    expect(fieldGroupControl?.getDomRef()).toBe(childControl)
    expect(fieldGroupControl?.checkFieldGroupIds('address,profile')).toBe(true)
    expect(api.getControlsByFieldGroupId(['missing'])).toEqual([])
    childControl.remove()

    const listener = { name: 'field-group-listener' }
    const handler = vi.fn()
    api.attachValidateFieldGroup('event-data', handler, listener)
    api.setFieldGroupIds(['general', 'address'])
    api.fireValidateFieldGroup({ fieldGroupIds: ['general'] })
    const event = wrapper.emitted('validateFieldGroup')?.[0]?.[0] as Ui5SwitchValidateFieldGroupEvent
    expect(handler).toHaveBeenCalledOnce()
    expect(handler.mock.calls[0]?.[1]).toBe('event-data')
    expect(handler.mock.contexts[0]).toBe(listener)
    expect(event.type).toBe('validateFieldGroup')
    expect(event.target.getId()).toBe('field-group-switch')
    expect(event.getSource().getId()).toBe('field-group-switch')
    expect(event.parameters.fieldGroupIds).toEqual(['general'])
    expect(event.getParameter('fieldGroupIds')).toEqual(['general'])
    expect(event.getParameter('unknown')).toBeUndefined()
    api.detachValidateFieldGroup(handler, listener)
    expect(api.checkFieldGroupIds(['unknown'])).toBe(false)

    await root.trigger('keydown', { key: 'Enter', ctrlKey: true })
    await root.trigger('keyup', { key: 'Enter', ctrlKey: true })
    expect(wrapper.emitted('validateFieldGroup')).toHaveLength(1)
    expect(wrapper.emitted('change')).toHaveLength(1)

    await root.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('validateFieldGroup')).toHaveLength(1)
    await root.trigger('keyup', { key: 'Enter' })
    expect(wrapper.emitted('validateFieldGroup')?.[1]?.[0]).toMatchObject({ parameters: { fieldGroupIds: ['general', 'address'] } })
    expect(wrapper.emitted('change')).toHaveLength(2)

    const target = document.createElement('div')
    target.dataset.ui5FieldGroupIds = 'address'
    document.body.append(target)
    await root.trigger('focusout', { relatedTarget: target })
    expect(wrapper.emitted('validateFieldGroup')?.[2]?.[0]).toMatchObject({ parameters: { fieldGroupIds: ['general'] } })
    target.remove()
    wrapper.unmount()
  })

  it('supports inherited Control style class methods on the rendered switch', async () => {
    const wrapper = mount(Ui5Switch)
    const api = wrapper.vm as unknown as Ui5SwitchPublicApi

    expect(api.addStyleClass('rounded-xl bg-amber-50').hasStyleClass('rounded-xl bg-amber-50')).toBe(true)
    expect(api.hasStyleClass('rounded-xl bg-amber-50')).toBe(true)
    await wrapper.vm.$nextTick()
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['rounded-xl', 'bg-amber-50']))
    expect(api.toggleStyleClass('bg-amber-50 ring-2', false).hasStyleClass('ring-2')).toBe(false)
    expect(api.hasStyleClass('rounded-xl ring-2')).toBe(false)
    expect(api.removeStyleClass('rounded-xl').hasStyleClass('rounded-xl')).toBe(false)
    await wrapper.vm.$nextTick()
    expect(wrapper.classes()).not.toContain('rounded-xl')
    expect(api.toggleStyleClass('ring-2').hasStyleClass('ring-2')).toBe(true)
    expect(api.hasStyleClass('ring-2')).toBe(true)
  })

  it('supports inherited Element interface, lifecycle and text-selection APIs', async () => {
    const wrapper = mount(Ui5Switch, { props: { id: 'switch-element-api' } })
    const api = wrapper.vm as unknown as Ui5SwitchPublicApi

    expect(api.getInterface().getId()).toBe('switch-element-api')
    expect(api.getIdForLabel()).toBe('switch-element-api')
    expect(api.isDestroyed()).toBe(false)
    expect(api.isDestroyStarted()).toBe(false)
    expect(api.allowTextSelection(true).getId()).toBe('switch-element-api')
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()?.classList.contains('sapUiSelectable')).toBe(true)
    expect(api.allowTextSelection(false).getId()).toBe('switch-element-api')
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()?.classList.contains('sapUiSelectable')).toBe(false)

    wrapper.unmount()
    expect(api.isDestroyed()).toBe(true)
    expect(api.isDestroyStarted()).toBe(true)
  })

  it('reports destruction start before dependent cleanup finishes', () => {
    const wrapper = mount(Ui5Switch, { props: { id: 'switch-destroy-state' } })
    const api = wrapper.vm as unknown as Ui5SwitchPublicApi
    let stateDuringDependentDestroy: [boolean, boolean] | undefined

    api.addDependent({
      destroy() {
        stateDuringDependentDestroy = [api.isDestroyStarted(), api.isDestroyed()]
      },
    })
    api.destroy()

    expect(stateDuringDependentDestroy).toEqual([true, false])
    expect(api.isDestroyed()).toBe(true)
    wrapper.unmount()
  })

  it('localizes the default labels from the active document language and keeps custom text', async () => {
    const originalLanguage = document.documentElement.lang
    document.documentElement.lang = 'de-DE'
    const wrapper = mount(Ui5Switch, { props: { id: 'localized-switch' } })
    const api = wrapper.vm as unknown as Ui5SwitchPublicApi
    try {
      expect(wrapper.get('.sapMSwtLabelOn').text()).toBe('An')
      expect(wrapper.get('.sapMSwtLabelOff').text()).toBe('Aus')
      expect(api.getAccessibilityInfo().type).toBe('Schalter')

      document.documentElement.lang = 'es-MX'
      await new Promise(resolve => setTimeout(resolve, 0))
      await wrapper.vm.$nextTick()
      expect(wrapper.get('.sapMSwtLabelOn').text()).toBe('Activar')
      expect(wrapper.get('.sapMSwtLabelOff').text()).toBe('Desactivar')
      expect(api.getAccessibilityInfo().type).toBe('Conmutador')

      await wrapper.setProps({ customTextOn: 'YES', customTextOff: 'NO' })
      expect(wrapper.get('.sapMSwtLabelOn').text()).toBe('YES')
      expect(wrapper.get('.sapMSwtLabelOff').text()).toBe('NO')
    }
    finally {
      document.documentElement.lang = originalLanguage
      wrapper.unmount()
    }
  })
})
