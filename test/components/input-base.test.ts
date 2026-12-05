import type { Ui5ModelContext, Ui5ModelInstance } from '@ui5-vue/core/ui5ModelContext'
import type { ODataPropertyBinding } from '@ui5-vue/odata'
import type { VueWrapper } from '@vue/test-utils'
import type { ComputedRef } from 'vue'
import type { Ui5FocusFailEvent, Ui5InputBasePublicApi, Ui5ManagedObjectEventHandler } from '../../packages/ui5-vue/src/ui5InputBase'
import { provideUi5Models, useUi5Model } from '@ui5-vue/core/ui5ModelContext'
import { createODataV4Model, ODataContext } from '@ui5-vue/odata'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, reactive, ref, shallowRef } from 'vue'
import { isUi5Macintosh, isUi5SafariBrowser } from '../../packages/ui5-vue/src/ui5Device'
import Ui5Input from '../../packages/ui5-vue/src/Ui5Input.vue'
import Ui5InputBase from '../../packages/ui5-vue/src/Ui5InputBase.vue'
import { createMetadata } from '../../packages/ui5-vue/src/ui5InputBaseMetadata'

describe('ui5InputBase', () => {
  let wrappers: VueWrapper[] = []

  afterEach(() => {
    document.getElementById('sapUiInvisibleMessage-polite')?.remove()
    wrappers.forEach(wrapper => wrapper.unmount())
    wrappers = []
    document.body.querySelectorAll('.sapMValueStateMessage').forEach(element => element.remove())
    document.body.querySelectorAll('[data-input-base-label-test]').forEach(element => element.remove())
    document.body.querySelectorAll('[data-input-base-form-test]').forEach(element => element.remove())
    vi.useRealTimers()
  })

  it('uses the SAP invisible placeholder when initially hidden and restores the control when shown', async () => {
    const wrapper = mount(Ui5InputBase, { attachTo: document.body, props: { id: 'initially-hidden-control', visible: false } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi
    const placeholder = wrapper.get('#sap-ui-invisible-initially-hidden-control')

    expect(placeholder.element.tagName).toBe('SPAN')
    expect(placeholder.classes()).toContain('sapUiHiddenPlaceholder')
    expect(document.getElementById('initially-hidden-control')).toBeNull()
    expect(api.getDomRef()).toBeNull()
    expect(api.getFocusDomRef()).toBeNull()

    await wrapper.setProps({ visible: true })
    expect(wrapper.find('#sap-ui-invisible-initially-hidden-control').exists()).toBe(false)
    expect(api.getDomRef()).toBe(wrapper.get('#initially-hidden-control').element)
  })

  it('synchronously removes the SAP invisible placeholder when destroying a hidden control', async () => {
    const wrapper = mount(Ui5InputBase, { attachTo: document.body, props: { id: 'destroy-hidden-control', visible: false } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi
    const placeholder = wrapper.get('#sap-ui-invisible-destroy-hidden-control').element

    expect(placeholder.isConnected).toBe(true)
    expect(api.destroy()).toBeUndefined()
    expect(placeholder.isConnected).toBe(false)
    expect(api.getDomRef()).toBeNull()
    expect(api.getFocusDomRef()).toBeNull()
    await nextTick()
    expect(wrapper.find('.sapUiHiddenPlaceholder').exists()).toBe(false)
  })

  it('stretches the content wrapper to the SAP InputBase width', () => {
    const wrapper = mount(Ui5InputBase, { props: { id: 'input-base-width', width: '12rem' } })
    wrappers.push(wrapper)
    const contentWrapper = wrapper.get('.sapMInputBaseContentWrapper')

    expect(wrapper.classes()).not.toContain('sapMInputBaseNoWidth')
    expect((wrapper.element as HTMLElement).style.width).toBe('12rem')
    expect((contentWrapper.element as HTMLElement).style.width).toBe('100%')
  })

  it('applies SAP width values to the outer control on initial render and setWidth', async () => {
    const wrapper = mount(Ui5InputBase, { props: { id: 'input-base-width-api', width: '200px' } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi

    expect((wrapper.element as HTMLElement).style.width).toBe('200px')
    for (const width of ['100%', 'auto']) {
      api.setWidth(width)
      await nextTick()
      expect((wrapper.element as HTMLElement).style.width).toBe(width)
    }

    api.setWidth(null)
    await nextTick()
    expect((wrapper.element as HTMLElement).style.width).toBe('')
  })

  it('fires the SAP rendering-pending focusfail before disabling or hiding a focused control', async () => {
    const wrapper = mount(Ui5InputBase, { attachTo: document.body, props: { id: 'focusfail-visible-control' } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi
    const nativeFocusFail = vi.fn()
    wrapper.element.addEventListener('focusfail', nativeFocusFail)

    api.getFocusDomRef()?.focus()
    await nextTick()
    api.setVisible(false)
    await nextTick()

    expect(wrapper.emitted('focusfail')).toHaveLength(1)
    expect(wrapper.emitted('focusfail')?.[0]?.[0]).toMatchObject({ srcControl: api, mode: 'rendering_pending' })
    expect(nativeFocusFail).toHaveBeenCalledTimes(1)
    expect(wrapper.find('.sapUiHiddenPlaceholder').exists()).toBe(true)
    expect(api.getDomRef()).toBeNull()
    wrapper.element.removeEventListener('focusfail', nativeFocusFail)

    const disabledWrapper = mount(Ui5InputBase, { attachTo: document.body, props: { id: 'focusfail-disabled-control' } })
    wrappers.push(disabledWrapper)
    const disabledApi = disabledWrapper.vm as unknown as Ui5InputBasePublicApi
    disabledApi.getFocusDomRef()?.focus()
    await nextTick()
    disabledApi.setEnabled(false)
    await nextTick()
    expect(disabledWrapper.emitted('focusfail')).toHaveLength(1)
    expect(disabledWrapper.emitted('focusfail')?.[0]?.[0]).toMatchObject({ srcControl: disabledApi, mode: 'rendering_pending' })
  })

  it('inherits enabled from its managed parent and exposes the EnabledPropagator opt-out', async () => {
    const parentEnabled = ref(true)
    const host = defineComponent({
      setup(_, { expose }) {
        expose({ getEnabled: () => parentEnabled.value, getParent: () => null })
        return () => h(Ui5InputBase, { id: 'inherited-enabled-input' })
      },
    })
    const wrapper = mount(host, { attachTo: document.body })
    wrappers.push(wrapper)
    const nestedInput = wrapper.getComponent(Ui5InputBase)
    const api = nestedInput.vm as unknown as Ui5InputBasePublicApi

    expect(api.getEnabled()).toBe(true)
    expect(nestedInput.get('input').attributes('disabled')).toBeUndefined()
    api.getFocusDomRef()?.focus()
    await nextTick()

    parentEnabled.value = false
    await nextTick()
    expect(api.getProperty('enabled')).toBe(true)
    expect(api.getEnabled()).toBe(false)
    expect(api.getAccessibilityInfo().enabled).toBe(false)
    expect(api.isFocusable()).toBe(false)
    expect(nestedInput.get('input').attributes('disabled')).toBeDefined()
    const focusFail = nestedInput.emitted('focusfail')?.[0]?.[0] as Ui5FocusFailEvent
    expect(focusFail.mode).toBe('rendering_pending')
    expect(focusFail.srcControl.getId()).toBe(api.getId())

    api.useEnabledPropagator(false)
    await nextTick()
    expect(api.getEnabled()).toBe(true)
    expect(nestedInput.get('input').attributes('disabled')).toBeUndefined()

    api.useEnabledPropagator(true)
    await nextTick()
    expect(api.getEnabled()).toBe(false)
  })

  it('forwards useEnabledPropagator and the resolved parent state through sap.m.Input', async () => {
    const parentEnabled = ref(false)
    const host = defineComponent({
      setup(_, { expose }) {
        expose({ getEnabled: () => parentEnabled.value, getParent: () => null })
        return () => h(Ui5Input, { id: 'wrapped-inherited-enabled-input' })
      },
    })
    const wrapper = mount(host)
    wrappers.push(wrapper)
    const inputWrapper = wrapper.getComponent(Ui5Input)
    const api = inputWrapper.vm as unknown as Ui5InputBasePublicApi

    expect(api.getEnabled()).toBe(false)
    expect(inputWrapper.get('input').attributes('disabled')).toBeDefined()
    expect(typeof api.useEnabledPropagator).toBe('function')

    api.useEnabledPropagator(false)
    await nextTick()
    expect(api.getEnabled()).toBe(true)
    expect(inputWrapper.get('input').attributes('disabled')).toBeUndefined()
  })

  it('forwards focusfail through the sap.m.Input wrapper with the public input as source control', async () => {
    const onFocusfail = vi.fn<(event: Ui5FocusFailEvent) => void>()
    const hostApi = { marker: 'focusfail-host' }
    const host = defineComponent({
      setup(_, { expose }) {
        expose(hostApi)
        return () => h(Ui5Input, { id: 'focusfail-input-wrapper', onFocusfail })
      },
    })
    const wrapper = mount(host, { attachTo: document.body })
    wrappers.push(wrapper)

    const inputWrapper = wrapper.getComponent(Ui5Input)
    const api = inputWrapper.vm as unknown as Ui5InputBasePublicApi
    api.getFocusDomRef()?.focus()
    await nextTick()
    api.setVisible(false)
    await nextTick()

    expect(onFocusfail).toHaveBeenCalledTimes(1)
    const event = onFocusfail.mock.calls[0][0]
    expect(event.mode).toBe('rendering_pending')
    expect(event.srcControl.getId()).toBe('focusfail-input-wrapper')
    expect(event.srcControl.getParent()).toBe(hostApi)
    expect(inputWrapper.emitted('focusfail')).toHaveLength(1)
  })

  it('maps the SAP value property to controlled Vue v-model and fires change only on commit', async () => {
    const wrapper = mount(Ui5Input, {
      props: { id: 'product-id', modelValue: 'HT-1000', ariaLabel: 'Product ID', valueLiveUpdate: true },
      attrs: { 'class': 'w-full', 'data-test': 'input' },
    })
    wrappers.push(wrapper)
    const input = wrapper.get('input')

    expect(wrapper.classes()).toContain('sapMInputBase')
    expect(wrapper.classes()).toContain('sapMInput')
    // Input#onBeforeRendering sets an empty width to 100%, so SAP renders no sapMInputBaseNoWidth.
    expect(wrapper.classes()).not.toContain('sapMInputBaseNoWidth')
    expect(wrapper.attributes('style')).toContain('width: 100%')
    expect(wrapper.classes()).toContain('w-full')
    expect(input.attributes('id')).toBe('product-id-inner')
    expect(input.attributes('aria-label')).toBe('Product ID')
    expect((input.element as HTMLInputElement).value).toBe('HT-1000')

    const inputElement = input.element as HTMLInputElement
    inputElement.value = 'HT-2000'
    await input.trigger('input')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['HT-2000'])
    expect(wrapper.emitted('update:value')?.[0]).toEqual(['HT-2000'])
    expect(wrapper.emitted('input')?.[0]?.[0]).toBe('HT-2000')
    expect(wrapper.emitted('change')).toBeUndefined()

    await input.trigger('change')
    expect(wrapper.emitted('change')?.[0]?.[0]).toBe('HT-2000')
    await input.trigger('change')
    expect(wrapper.emitted('change')).toHaveLength(1)
  })

  it('exposes fireChangeEvent with SAP-compatible aliases and additional parameters', () => {
    const wrapper = mount(Ui5Input, { props: { id: 'fire-change-hook', modelValue: 'initial' } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi
    const change = vi.fn()
    api.attachEvent('change', change)

    api.fireChangeEvent('manual value', { source: 'protected hook' })

    expect(change).toHaveBeenCalledOnce()
    expect(change.mock.calls[0]?.[0].getParameters()).toEqual({
      value: 'manual value',
      newValue: 'manual value',
      source: 'protected hook',
    })
    expect(wrapper.emitted('change')).toBeUndefined()
  })

  it('uses getChangeEventParams to add SAP hook parameters to a committed value', async () => {
    const wrapper = mount(Ui5InputBase, { props: { id: 'change-params-hook', modelValue: 'initial' } })
    wrappers.push(wrapper)
    const api = (wrapper.vm as any).$.exposed as Ui5InputBasePublicApi
    const getChangeEventParams = vi.spyOn(api, 'getChangeEventParams').mockReturnValue({ source: 'subclass hook' })
    const change = vi.fn()
    api.attachEvent('change', change)
    const input = wrapper.get('input')

    ;(input.element as HTMLInputElement).value = 'committed'
    await input.trigger('input')
    await input.trigger('change')

    expect(getChangeEventParams).toHaveBeenCalledOnce()
    expect(change.mock.calls[0]?.[0].getParameters()).toEqual({
      value: 'committed',
      newValue: 'committed',
      source: 'subclass hook',
    })
  })

  it('exposes SAP onChange with explicit parameters and value overrides', () => {
    const wrapper = mount(Ui5InputBase, { props: { id: 'direct-change-hook', modelValue: 'initial' } })
    wrappers.push(wrapper)
    const api = (wrapper.vm as any).$.exposed as Ui5InputBasePublicApi
    const change = vi.fn()
    api.attachEvent('change', change)

    expect(api.onChange(undefined, { source: 'subclass hook' }, 'committed directly')).toBe(true)
    expect(api.getValue()).toBe('committed directly')
    expect(api.getLastValue()).toBe('committed directly')
    expect(change.mock.calls[0]?.[0].getParameters()).toEqual({
      value: 'committed directly',
      newValue: 'committed directly',
      source: 'subclass hook',
    })
    expect(api.onChange(undefined, undefined, 'committed directly')).toBeUndefined()
    expect(change).toHaveBeenCalledOnce()
  })

  it('removes one exact duplicate EventProvider registration and keeps once listeners independent', () => {
    const wrapper = mount(Ui5InputBase, { props: { id: 'event-provider-duplicates' } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi
    const listener = {}
    const repeated = vi.fn()
    api.attachEvent('duplicate', repeated, listener)
    api.attachEvent('duplicate', repeated, listener)

    expect(api.detachEvent('duplicate', repeated, listener).getId()).toBe('event-provider-duplicates')
    api.fireEvent('duplicate')
    expect(repeated).toHaveBeenCalledOnce()
    api.fireEvent('duplicate')
    expect(repeated).toHaveBeenCalledTimes(2)

    const shared = vi.fn()
    api.attachEventOnce('mixed', shared, listener)
    api.attachEvent('mixed', shared, listener)
    api.fireEvent('mixed')
    expect(shared).toHaveBeenCalledTimes(2)
    api.fireEvent('mixed')
    expect(shared).toHaveBeenCalledTimes(3)

    const reentrant = vi.fn(() => api.fireEvent('reentrant'))
    api.attachEventOnce('reentrant', reentrant)
    api.fireEvent('reentrant')
    expect(reentrant).toHaveBeenCalledOnce()
  })

  it('matches EventProvider argument assertions without throwing and defaults listener context to the provider', () => {
    const wrapper = mount(Ui5InputBase, { props: { id: 'event-provider-assertions' } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi
    const assertion = vi.spyOn(console, 'assert').mockImplementation(() => {})
    const handler = vi.fn(function (this: unknown, event: { getSource: () => unknown }) {
      expect(this).toBe(event.getSource())
    })

    try {
      api.attachEvent('provider-context', handler)
      api.fireEvent('provider-context')
      expect(handler).toHaveBeenCalledOnce()

      expect(() => api.attachEvent('', handler)).not.toThrow()
      expect(() => api.attachEvent('missing-handler', undefined as unknown as Ui5ManagedObjectEventHandler)).not.toThrow()
      expect(() => api.attachEvent('invalid-listener', handler, 'not-an-object' as unknown as object)).not.toThrow()
      expect(() => api.detachEvent('', handler)).not.toThrow()
      expect(() => api.detachEvent('invalid-handler', undefined as unknown as Ui5ManagedObjectEventHandler)).not.toThrow()
      expect(() => api.detachEvent('invalid-listener', handler, 'not-an-object' as unknown as object)).not.toThrow()

      expect(assertion).toHaveBeenCalledWith(false, 'EventProvider.attachEvent: sEventId must be a non-empty string')
      expect(assertion).toHaveBeenCalledWith(false, 'EventProvider.attachEvent: fnFunction must be a function')
      expect(assertion).toHaveBeenCalledWith(false, 'EventProvider.attachEvent: oListener must be empty or an object')
      expect(assertion).toHaveBeenCalledWith(false, 'EventProvider.detachEvent: sEventId must be a non-empty string')
      expect(assertion).toHaveBeenCalledWith(false, 'EventProvider.detachEvent: fnFunction must be a function')
      expect(assertion).toHaveBeenCalledWith(false, 'EventProvider.detachEvent: oListener must be empty or an object')
    }
    finally {
      assertion.mockRestore()
    }
  })

  it('fires EventHandlerChange for direct and once listener registration changes', () => {
    const wrapper = mount(Ui5InputBase, { props: { id: 'event-provider-handler-change' } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi
    const changes: Array<Record<string, unknown>> = []
    api.attachEvent('EventHandlerChange', event => changes.push(event.getParameters() as Record<string, unknown>))
    changes.length = 0

    const listener = {}
    const data = { source: 'registration data' }
    const directHandler = vi.fn()
    api.attachEvent('observed', data, directHandler, listener)
    expect(changes.shift()).toEqual({
      EventId: 'observed',
      type: 'listenerAttached',
      listener,
      func: directHandler,
      data,
    })
    api.detachEvent('observed', directHandler, listener)
    expect(changes.shift()).toEqual({
      EventId: 'observed',
      type: 'listenerDetached',
      listener,
      func: directHandler,
      data,
    })

    const onceHandler = vi.fn(function (this: unknown, _event: unknown, receivedData: unknown) {
      expect(this).toBe(listener)
      expect(receivedData).toBe(data)
    })
    api.attachEventOnce('once-observed', data, onceHandler, listener)
    const attachedOnce = changes.shift()!
    expect(attachedOnce).toMatchObject({ EventId: 'once-observed', type: 'listenerAttached', listener: undefined, data })
    const onceWrapper = attachedOnce.func as { oOriginal?: Record<string, unknown> }
    expect(onceWrapper.oOriginal).toEqual({ fFunction: onceHandler, oListener: listener, oData: data })

    api.fireEvent('once-observed')
    expect(onceHandler).toHaveBeenCalledOnce()
    expect(changes.shift()).toEqual({
      EventId: 'once-observed',
      type: 'listenerDetached',
      listener: undefined,
      func: onceWrapper,
      data,
    })
  })

  it('matches EventProvider fireEvent return values, boolean overload, and Event accessors', () => {
    const wrapper = mount(Ui5InputBase, { props: { id: 'event-provider-fire' } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi
    const eventListener = vi.fn((event) => {
      expect(event.getId()).toBe('custom')
      expect(event.getSource().getId()).toBe(api.getId())
      expect(event.getParameter('value')).toBe('typed')
      expect(event.getParameters()).toEqual({ value: 'typed' })
    })
    api.attachEvent('custom', eventListener)

    const chainResult = api.fireEvent('custom', { value: 'typed' })
    expect(typeof chainResult).toBe('object')
    expect((chainResult as Ui5InputBasePublicApi).getId()).toBe('event-provider-fire')
    expect(eventListener).toHaveBeenCalledOnce()

    const preventDefault = vi.fn(event => event.preventDefault())
    api.attachEvent('preventable', preventDefault)
    expect(api.fireEvent('preventable', {}, true)).toBe(false)
    expect(api.fireEvent('preventable', true)).toBe(false)
    expect(api.fireEvent('preventable')).not.toBe(false)
    expect(api.fireEvent('without-listeners', true)).toBe(true)
  })

  it('logs and consumes rejected promises returned by EventProvider listeners', async () => {
    const wrapper = mount(Ui5InputBase, { props: { id: 'event-provider-async' } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi
    const errorLog = vi.spyOn(console, 'error').mockImplementation(() => {})
    const promiseError = new Error('Promise listener failed')
    const asyncError = new Error('Async listener failed')
    const promiseResult = Promise.reject(promiseError)
    const asyncResult = (async () => {
      await Promise.resolve()
      throw asyncError
    })()
    api.attachEvent('promise-listener', () => promiseResult)
    api.attachEvent('async-listener', () => asyncResult)

    try {
      api.fireEvent('promise-listener')
      api.fireEvent('async-listener')
      await Promise.allSettled([promiseResult, asyncResult])

      expect(errorLog).toHaveBeenCalledTimes(2)
      expect(errorLog).toHaveBeenNthCalledWith(1, 'EventProvider.fireEvent: Event Listener for event \'promise-listener\' failed during execution.', promiseError)
      expect(errorLog).toHaveBeenNthCalledWith(2, 'EventProvider.fireEvent: Event Listener for event \'async-listener\' failed during execution.', asyncError)
    }
    finally {
      errorLog.mockRestore()
    }
  })

  it('bubbles EventProvider events through ManagedObject parents and honors cancelBubble', () => {
    const calls: string[] = []
    const parentApi = {
      getId: () => 'event-provider-parent',
      getParent: () => null,
      fireEvent: vi.fn((eventId: string, _parameters: unknown, allowPreventDefault: boolean, _bubbling: boolean, source: Ui5InputBasePublicApi, state: { defaultPrevented: boolean }) => {
        calls.push(`parent:${eventId}:${source.getId()}`)
        if (eventId === 'preventable-bubble' && allowPreventDefault)
          state.defaultPrevented = true
        return parentApi
      }),
    }
    const EventParent = defineComponent({
      setup: (_props, { expose }) => {
        expose(parentApi)
        return () => h(Ui5InputBase, { id: 'event-provider-child' })
      },
    })
    const wrapper = mount(EventParent)
    wrappers.push(wrapper)
    const childApi = wrapper.getComponent(Ui5InputBase).vm as unknown as Ui5InputBasePublicApi
    childApi.attachEvent('bubbled', event => calls.push(`child:${event.getSource().getId()}`))

    const chainResult = childApi.fireEvent('bubbled', false, true)
    expect((chainResult as Ui5InputBasePublicApi).getId()).toBe('event-provider-child')
    expect(calls).toEqual(['child:event-provider-child', 'parent:bubbled:event-provider-child'])

    parentApi.fireEvent.mockClear()
    childApi.attachEvent('stopped', event => event.cancelBubble())
    childApi.fireEvent('stopped', false, true)
    expect(parentApi.fireEvent).not.toHaveBeenCalled()

    expect(childApi.fireEvent('preventable-bubble', true, true)).toBe(false)

    const wrapperParent = defineComponent({
      setup: (_props, { expose }) => {
        expose({ getId: () => 'wrapped-input-parent' })
        return () => h(Ui5Input, { id: 'wrapped-input' })
      },
    })
    const wrappedInput = mount(wrapperParent)
    wrappers.push(wrappedInput)
    const inputApi = wrappedInput.getComponent(Ui5Input).vm as unknown as Ui5InputBasePublicApi
    expect((inputApi.getParent() as { getId: () => string }).getId()).toBe('wrapped-input-parent')
  })

  it('matches SAP Device.system.phone detection rather than viewport width', () => {
    const wrapper = mount(Ui5InputBase)
    wrappers.push(wrapper)
    const api = (wrapper.vm as any).$.exposed as Ui5InputBasePublicApi
    const properties = ['userAgent', 'platform', 'maxTouchPoints'] as const
    const descriptors = new Map(properties.map(property => [property, Object.getOwnPropertyDescriptor(navigator, property)]))

    try {
      Object.defineProperty(navigator, 'userAgent', { configurable: true, value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148 Safari/604.1' })
      Object.defineProperty(navigator, 'platform', { configurable: true, value: 'iPhone' })
      Object.defineProperty(navigator, 'maxTouchPoints', { configurable: true, value: 5 })
      expect(api.isMobileDevice()).toBe(true)

      Object.defineProperty(navigator, 'userAgent', { configurable: true, value: 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) Mobile/15E148 Safari/604.1' })
      Object.defineProperty(navigator, 'platform', { configurable: true, value: 'iPad' })
      expect(api.isMobileDevice()).toBe(false)

      Object.defineProperty(navigator, 'userAgent', { configurable: true, value: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36' })
      Object.defineProperty(navigator, 'platform', { configurable: true, value: 'Win32' })
      expect(api.isMobileDevice()).toBe(false)

      Object.defineProperty(navigator, 'userAgent', { configurable: true, value: 'Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 Chrome/131.0.0.0 Mobile Safari/537.36' })
      Object.defineProperty(navigator, 'platform', { configurable: true, value: 'Linux armv8l' })
      expect(api.isMobileDevice()).toBe(true)

      Object.defineProperty(navigator, 'userAgent', { configurable: true, value: 'Mozilla/5.0 (Linux; Android 14; SM-X900) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36' })
      expect(api.isMobileDevice()).toBe(false)
    }
    finally {
      for (const [property, descriptor] of descriptors) {
        if (descriptor)
          Object.defineProperty(navigator, property, descriptor)
        else
          Reflect.deleteProperty(navigator, property)
      }
    }
  })

  it('matches OpenUI5 Device.browser.safari user-agent classification', () => {
    expect(isUi5SafariBrowser('Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15')).toBe(true)
    expect(isUi5SafariBrowser('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36 Edg/130.0.0.0')).toBe(false)
    expect(isUi5SafariBrowser('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/130.0 Mobile/15E148 Safari/605.1.15')).toBe(false)
    expect(isUi5SafariBrowser('Mozilla/5.0 (Linux; U; Android 4.0.3; en-us) AppleWebKit/534.30 (KHTML, like Gecko) Version/4.0 Mobile Safari/534.30')).toBe(false)
  })

  it('matches OpenUI5 Device.os.macintosh including desktop-mode iPad Safari', () => {
    expect(isUi5Macintosh('Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15', 'MacIntel')).toBe(true)
    expect(isUi5Macintosh('Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) Mobile/15E148 Safari/604.1', 'iPad')).toBe(false)
    expect(isUi5Macintosh('Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15', 'MacIntel')).toBe(true)
    expect(isUi5Macintosh('Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36', 'Win32')).toBe(false)
  })

  it('creates, inserts, renders, updates, and destroys SAP InputBase icon aggregations', async () => {
    const wrapper = mount(Ui5Input, { props: { id: 'input-base-icons', modelValue: 'quantity' } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi

    expect(api._calculateIconsSpace()).toBe(0)
    const begin = api.addBeginIcon({ id: 'decrement-icon', src: 'sap-icon://less', decorative: false, alt: 'Decrease' })
    const appended = api.addEndIcon({ id: 'appended-icon', src: 'sap-icon://add' })
    const inserted = api.addEndIcon({ id: 'arrow-icon', src: 'sap-icon://slim-arrow-down', noTabStop: true }, 0)
    expect(begin).not.toBeNull()
    expect(appended).not.toBeNull()
    expect(inserted).not.toBeNull()
    await nextTick()

    expect(wrapper.classes()).toContain('sapMInputBaseHasBeginIcons')
    expect(wrapper.classes()).toContain('sapMInputBaseHasEndIcons')
    expect(wrapper.find('.sapMInputBaseIconContainer #decrement-icon').attributes('data-sap-ui-icon-content')).toBe('\uE069')
    expect(wrapper.find('#decrement-icon').attributes('aria-label')).toBe('Decrease')
    expect(wrapper.findAll('.sapMInputBaseIconContainer').map(container => container.findAll('.sapMInputBaseIcon').map(icon => icon.attributes('id')))).toEqual([
      ['decrement-icon'],
      ['arrow-icon', 'appended-icon'],
    ])
    for (const [icon, width, marginRight] of [[begin, 11, 2], [inserted, 17, 4], [appended, 13, 3]] as const) {
      const element = icon!.getDomRef()!
      Object.defineProperty(element, 'offsetWidth', { configurable: true, value: width })
      element.style.marginRight = `${marginRight}px`
    }
    expect(api._calculateIconsSpace()).toBe(50)

    inserted!.addStyleClass('custom-arrow emphasized')
    inserted!.setSrc('sap-icon://accept')
    await nextTick()
    expect(inserted!.hasStyleClass('custom-arrow')).toBe(true)
    expect(wrapper.find('#arrow-icon').attributes('data-sap-ui-icon-content')).toBe('\uE05B')

    inserted!.setVisible(false)
    appended!.setVisible(false)
    await nextTick()
    expect(api._calculateIconsSpace()).toBe(13)
    expect(wrapper.classes()).not.toContain('sapMInputBaseHasEndIcons')
    expect(wrapper.find('.sapMInputBaseIconContainer #arrow-icon').exists()).toBe(false)

    begin!.destroy()
    await nextTick()
    expect(api.getAggregation('_beginIcon')).toEqual([])
    expect(wrapper.classes()).not.toContain('sapMInputBaseHasBeginIcons')
  })

  it('forwards SAP icon press events, keyboard behavior, and render delegates through Input refs', async () => {
    const wrapper = mount(Ui5Input, { props: { id: 'input-icon-events', modelValue: '' } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi
    const press = vi.fn()
    const delegateContexts: unknown[] = []
    const delegate = {
      onmousedown: vi.fn(function (this: unknown) { delegateContexts.push(this) }),
      onAfterRendering: vi.fn(function (this: unknown) { delegateContexts.push(this) }),
    }
    const icon = api.addEndIcon({
      id: 'pressable-icon',
      src: 'sap-icon://accept',
      decorative: false,
      alt: 'Accept',
      noTabStop: true,
      press,
    })!
    icon.addEventDelegate(delegate)
    await nextTick()

    expect(icon.getParent().getId()).toBe('input-icon-events')
    expect(icon.isFocusable()).toBe(false)
    expect(icon.getDomRef()).not.toBeNull()
    icon.getDomRef()!.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    icon.getDomRef()!.click()
    expect(delegate.onmousedown).toHaveBeenCalledOnce()
    expect(delegateContexts[0]).toBe(delegate)
    expect(press).toHaveBeenCalledOnce()
    expect(press.mock.calls[0]?.[0]).toMatchObject({ type: 'press' })
    expect(press.mock.calls[0]?.[0].getSource()).toBe(icon)

    let falseyListenerContext = ''
    const falseyListenerPress = vi.fn(function (this: { getId: () => string }) {
      falseyListenerContext = this.getId()
    })
    icon.attachPress(falseyListenerPress, false)
    icon.firePress()
    expect(falseyListenerContext).toBe('pressable-icon')
    icon.detachPress(falseyListenerPress, false)
    icon.firePress()
    expect(falseyListenerPress).toHaveBeenCalledOnce()

    icon.setNoTabStop(false)
    await nextTick()
    icon.getDomRef()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    expect(press).toHaveBeenCalledTimes(4)
    expect(delegate.onAfterRendering).toHaveBeenCalled()
    expect(delegateContexts.every(context => context === delegate)).toBe(true)

    icon.detachPress(press)
    expect(icon.hasListeners('press')).toBe(false)
  })

  it('commits the SAP change event on Enter and focus leave with a live v-model', async () => {
    const model = reactive({ value: 'before' })
    const host = defineComponent({
      setup: () => () => h(Ui5Input, {
        'modelValue': model.value,
        'valueLiveUpdate': true,
        'onUpdate:modelValue': (value: string) => model.value = value,
      }),
    })
    const wrapper = mount(host)
    wrappers.push(wrapper)
    const input = wrapper.get('input')
    const inputControl = wrapper.getComponent(Ui5Input)
    const api = inputControl.vm as unknown as Ui5InputBasePublicApi
    const sapChange = vi.fn()
    api.attachEvent('change', sapChange)

    const inputElement = input.element as HTMLInputElement
    await input.trigger('focus')
    inputElement.value = 'after-enter'
    await input.trigger('input')
    await nextTick()
    expect(model.value).toBe('after-enter')
    expect(inputControl.emitted('change')).toBeUndefined()

    await input.trigger('keydown', { key: 'Enter', keyCode: 13 })
    expect(inputControl.emitted('change')?.map(([value]) => value)).toEqual(['after-enter'])
    await input.trigger('change')
    expect(inputControl.emitted('change')).toHaveLength(1)

    inputElement.value = 'after-blur'
    await input.trigger('input')
    await nextTick()
    await input.trigger('blur')
    expect(inputControl.emitted('change')?.map(([value]) => value)).toEqual(['after-enter', 'after-blur'])
    expect(sapChange.mock.calls.map(([event]) => event.getParameters())).toEqual([
      { value: 'after-enter', newValue: 'after-enter' },
      { value: 'after-blur', newValue: 'after-blur' },
    ])
  })

  it('defers Enter commits while an IME composition is active', async () => {
    const wrapper = mount(Ui5Input, { props: { id: 'ime-input', modelValue: 'initial' } })
    wrappers.push(wrapper)
    const input = wrapper.get('input')
    const api = wrapper.getComponent(Ui5Input).vm as unknown as Ui5InputBasePublicApi
    const change = vi.fn()
    api.attachEvent('change', change)

    expect(api.isComposingCharacter()).toBe(false)
    await input.trigger('focus')
    await input.trigger('compositionstart')
    expect(api.isComposingCharacter()).toBe(true)
    ;(input.element as HTMLInputElement).value = 'かな'
    await input.trigger('input')

    const composingEnter = new KeyboardEvent('keydown', { key: 'Enter', cancelable: true })
    input.element.dispatchEvent(composingEnter)
    expect(composingEnter.isComposing).toBe(false)
    expect(change).not.toHaveBeenCalled()

    await input.trigger('compositionend')
    expect(api.isComposingCharacter()).toBe(false)
    input.element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', cancelable: true }))

    expect(change).toHaveBeenCalledTimes(1)
    expect(change.mock.calls[0]?.[0].getParameters()).toEqual({ value: 'かな', newValue: 'かな' })
  })

  it('marks Safari IME candidate Enter invalid without committing a change', async () => {
    const originalUserAgent = Object.getOwnPropertyDescriptor(navigator, 'userAgent')
    Object.defineProperty(navigator, 'userAgent', {
      configurable: true,
      value: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15',
    })

    try {
      expect(isUi5SafariBrowser(navigator.userAgent)).toBe(true)
      const wrapper = mount(Ui5Input, { props: { id: 'safari-ime-input', modelValue: 'Initial value' } })
      wrappers.push(wrapper)
      const input = wrapper.get('input')
      const api = wrapper.getComponent(Ui5Input).vm as unknown as Ui5InputBasePublicApi
      const change = vi.fn()
      api.attachEvent('change', change)

      await input.trigger('focus')
      await input.trigger('compositionstart')
      ;(input.element as HTMLInputElement).value = 'Initial value候補'
      await input.trigger('input')
      const enter = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
      input.element.dispatchEvent(enter)

      expect((enter as KeyboardEvent & { _sapui_invalid?: boolean })._sapui_invalid).toBe(true)
      expect(enter.defaultPrevented).toBe(false)
      expect(change).not.toHaveBeenCalled()
      expect(wrapper.emitted('change')).toBeUndefined()
    }
    finally {
      if (originalUserAgent)
        Object.defineProperty(navigator, 'userAgent', originalUserAgent)
      else
        Reflect.deleteProperty(navigator, 'userAgent')
    }
  })

  it('prevents Backspace navigation from a read-only input as SAP InputBase does', async () => {
    const wrapper = mount(Ui5Input, {
      attachTo: document.body,
      props: { id: 'readonly-backspace', editable: false, value: 'Locked' },
    })
    wrappers.push(wrapper)
    const input = wrapper.get('input').element as HTMLInputElement
    const backspace = new KeyboardEvent('keydown', { key: 'Backspace', bubbles: true, cancelable: true })

    input.dispatchEvent(backspace)

    expect(backspace.defaultPrevented).toBe(true)
    expect(input.value).toBe('Locked')
    expect(wrapper.emitted('change')).toBeUndefined()
  })

  it('waits until focus leaves the whole control before committing', async () => {
    const host = defineComponent({
      setup: () => () => h('div', [
        h(Ui5InputBase, {
          id: 'focus-boundary',
          value: 'before',
          valueState: 'Error',
          valueStateText: 'Check this value.',
        }, {
          endIcon: () => h('button', { id: 'inside-action', type: 'button' }, 'Help'),
        }),
        h('button', { id: 'outside-action', type: 'button' }, 'Outside'),
      ]),
    })
    const wrapper = mount(host, { attachTo: document.body })
    wrappers.push(wrapper)
    const inputBase = wrapper.getComponent(Ui5InputBase)
    const api = inputBase.vm as unknown as Ui5InputBasePublicApi
    const change = vi.fn()
    api.attachEvent('change', change)
    expect(api.preventChangeOnFocusLeave()).toBe(false)
    expect(api.preventChangeOnFocusLeave(new FocusEvent('focusout'))).toBe(false)
    const input = wrapper.get('input')
    const insideAction = wrapper.get('#inside-action')
    const outsideAction = wrapper.get('#outside-action')

    ;(input.element as HTMLInputElement).focus()
    ;(input.element as HTMLInputElement).value = 'after'
    await input.trigger('input')
    ;(insideAction.element as HTMLButtonElement).focus()
    await nextTick()

    expect(change).not.toHaveBeenCalled()
    expect(inputBase.classes()).toContain('sapMFocus')
    expect(document.body.querySelector('.sapMValueStateMessageError')?.textContent).toBe('Check this value.')

    ;(outsideAction.element as HTMLButtonElement).focus()
    await nextTick()

    expect(change).toHaveBeenCalledTimes(1)
    expect(change.mock.calls[0]?.[0].getParameters()).toEqual({ value: 'after', newValue: 'after' })
    expect(inputBase.classes()).not.toContain('sapMFocus')
    expect(document.body.querySelector('.sapMValueStateMessage')).toBeNull()
  })

  it('lets subclasses suppress change when focus leaves because of rendering', async () => {
    const wrapper = mount(Ui5InputBase, {
      attachTo: document.body,
      props: { id: 'render-focusout', value: 'before' },
    })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi
    const input = wrapper.get('input')

    expect(api.preventChangeOnFocusLeave()).toBe(false)
    api.bFocusoutDueRendering = true
    expect(api.preventChangeOnFocusLeave()).toBe(true)
    await input.trigger('focus')
    ;(input.element as HTMLInputElement).value = 'during render'
    await input.trigger('input')
    await nextTick()
    await input.trigger('blur')

    expect(wrapper.emitted('change')).toBeUndefined()
    expect(api.getValue()).toBe('during render')

    api.bFocusoutDueRendering = false
    await input.trigger('focus')
    await input.trigger('blur')
    expect(wrapper.emitted('change')).toHaveLength(1)
  })

  it('reverts uncommitted text on Escape and fires SAP liveChange metadata once', async () => {
    const wrapper = mount(Ui5Input, { props: { id: 'escape-input', modelValue: 'Committed', valueLiveUpdate: true } })
    wrappers.push(wrapper)
    const input = wrapper.get('input')
    const api = wrapper.getComponent(Ui5Input).vm as unknown as Ui5InputBasePublicApi
    const liveChange = vi.fn()
    api.attachEvent('liveChange', liveChange)
    expect(api.onValueRevertedByEscape).toBeTypeOf('function')

    await input.trigger('focus')
    ;(input.element as HTMLInputElement).value = 'Uncommitted'
    await input.trigger('input')
    expect(api.getValue()).toBe('Uncommitted')

    const escape = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true })
    input.element.dispatchEvent(escape)
    await nextTick()

    expect(escape.defaultPrevented).toBe(true)
    expect((input.element as HTMLInputElement).value).toBe('Committed')
    expect(api.getValue()).toBe('Committed')
    expect(wrapper.emitted('update:modelValue')?.map(([value]) => value)).toEqual(['Uncommitted', 'Committed'])
    expect(liveChange).toHaveBeenCalledTimes(2)
    expect(liveChange.mock.calls[0]?.[0].getParameters()).toMatchObject({
      value: 'Uncommitted',
      previousValue: 'Committed',
    })
    expect(liveChange.mock.calls[1]?.[0].getParameters()).toEqual({
      value: 'Committed',
      escPressed: true,
      previousValue: 'Uncommitted',
      newValue: 'Committed',
    })
    expect(wrapper.emitted('change')).toBeUndefined()

    const unchangedEscape = new KeyboardEvent('keydown', { key: 'Escape', cancelable: true })
    input.element.dispatchEvent(unchangedEscape)
    expect(unchangedEscape.defaultPrevented).toBe(false)
    expect(liveChange).toHaveBeenCalledTimes(2)
  })

  it('uses SAP data-type defaults for nullable string metadata while rendering empty strings', async () => {
    const wrapper = mount(Ui5InputBase)
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi

    expect((wrapper.get('input').element as HTMLInputElement).value).toBe('')
    expect(api.getValue()).toBe('')
    expect(api.getProperty('value')).toBe('')
    expect(api.getFormFormattedValue()).toBe('')
    expect(api.getWidth()).toBe('')
    expect(api.getName()).toBe('')
    expect(api.getPlaceholder()).toBe('')
    expect(api.getValueStateText()).toBe('')

    api.setValue('')
    await nextTick()

    expect(api.getValue()).toBe('')
    expect(api.getProperty('value')).toBe('')
  })

  it('synchronizes a stale DOM value even when setValue receives the current property value', () => {
    const wrapper = mount(Ui5InputBase, { attachTo: document.body, props: { id: 'same-value-dom-sync', value: 'test' } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi
    const input = wrapper.get('input').element as HTMLInputElement
    input.value = 'testtest'

    expect(api.setValue('test').getId()).toBe('same-value-dom-sync')
    expect(input.value).toBe('test')
    expect(api.getValue()).toBe('test')
    expect(api.getLastValue()).toBe('test')
  })

  it('updates an active input DOM synchronously when setValue changes the property value', () => {
    const wrapper = mount(Ui5InputBase, { attachTo: document.body, props: { id: 'changed-value-dom-sync', value: 'initial' } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi
    const input = wrapper.get('input').element as HTMLInputElement
    input.focus()
    input.value = 'stale DOM'

    expect(api.setValue('next').getId()).toBe('changed-value-dom-sync')
    expect(input.value).toBe('next')
    expect(api.getValue()).toBe('next')
  })

  it('keeps the committed value baseline and suppresses updates when setValue repeats its property value', async () => {
    const wrapper = mount(Ui5InputBase, { attachTo: document.body, props: { id: 'property-update-baseline', modelValue: 'init' } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi
    const input = wrapper.get('input')

    api.setPreferUserInteraction(true)
    await input.trigger('focus')
    await input.setValue('draft')
    await wrapper.setProps({ modelValue: 'test' })
    await nextTick()

    expect(api.getValue()).toBe('test')
    expect((input.element as HTMLInputElement).value).toBe('draft')
    const lastValueBefore = api.getLastValue()

    const modelUpdateCount = wrapper.emitted('update:modelValue')?.length ?? 0
    const valueUpdateCount = wrapper.emitted('update:value')?.length ?? 0
    const propertyChangeCount = wrapper.emitted('propertyChange')?.length ?? 0

    api.setValue('test')
    expect((input.element as HTMLInputElement).value).toBe('test')
    expect(api.getLastValue()).toBe(lastValueBefore)
    expect(wrapper.emitted('update:modelValue')).toHaveLength(modelUpdateCount)
    expect(wrapper.emitted('update:value')).toHaveLength(valueUpdateCount)
    expect(wrapper.emitted('propertyChange')?.length ?? 0).toBe(propertyChangeCount)
  })

  it('restores the active DOM value and cursor after an invalidating render', () => {
    const wrapper = mount(Ui5InputBase, { attachTo: document.body, props: { id: 'render-dom-restore', value: 'Initial' } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi
    const input = wrapper.get('input').element as HTMLInputElement
    input.focus()

    api.updateDomValue('Test')
    input.setSelectionRange(2, 2)
    api.onBeforeRendering()
    input.value = api.getValue()
    api.onAfterRendering()

    expect(input.value).toBe('Test')
    expect(input.selectionStart).toBe(2)
    expect(input.selectionEnd).toBe(2)
  })

  it('keeps a ManagedObject value update authoritative over a pending DOM snapshot and restores its cursor', () => {
    const wrapper = mount(Ui5InputBase, { attachTo: document.body, props: { id: 'render-property-wins', value: 'Initial' } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi
    const input = wrapper.get('input').element as HTMLInputElement
    input.focus()

    api.updateDomValue('DomValue')
    api.setProperty('value', 'Test')
    input.setSelectionRange(2, 2)
    api.onBeforeRendering()
    input.value = api.getValue()
    api.onAfterRendering()

    expect(input.value).toBe('Test')
    expect(input.selectionStart).toBe(2)
    expect(input.selectionEnd).toBe(2)
  })

  it('resolves nullable enum and inherited properties to SAP defaults on initial props', async () => {
    const wrapper = mount(Ui5InputBase, {
      props: {
        id: 'nullable-managed-defaults',
        enabled: null as never,
        valueState: null as never,
        editable: null as never,
        textAlign: null as never,
        textDirection: null as never,
        busyIndicatorSize: null as never,
      },
    })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi

    expect(api.getEnabled()).toBe(true)
    expect(api.getValueState()).toBe('None')
    expect(api.getEditable()).toBe(true)
    expect(api.getTextAlign()).toBe('Initial')
    expect(api.getTextDirection()).toBe('Inherit')
    expect(api.getBusyIndicatorSize()).toBe('Medium')
    expect(wrapper.classes()).not.toContain('sapMInputBaseState')
    expect(wrapper.get('input').attributes('disabled')).toBeUndefined()
    expect(wrapper.get('input').attributes('readonly')).toBeUndefined()

    api.setValueState(undefined as never)
    await nextTick()
    expect(api.getValueState()).toBe('None')
    expect(wrapper.classes()).not.toContain('sapMInputBaseState')
  })

  it('validates enum properties like ManagedObject.validateProperty before mutating state', async () => {
    const wrapper = mount(Ui5InputBase, {
      props: {
        id: 'enum-validation',
        valueState: 'Warning',
        textAlign: 'End',
        textDirection: 'RTL',
        busyIndicatorSize: 'Small',
      },
    })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi
    const emittedBefore = wrapper.emitted('propertyChange')?.length ?? 0

    expect(() => api.setValueState('Critical' as never)).toThrow('"Critical" is of type string, expected sap.ui.core.ValueState for property "valueState" of Element sap.m.InputBase#enum-validation')
    expect(() => api.setTextAlign('Middle' as never)).toThrow('"Middle" is of type string, expected sap.ui.core.TextAlign for property "textAlign" of Element sap.m.InputBase#enum-validation')
    expect(() => api.setTextDirection('AUTO' as never)).toThrow('"AUTO" is of type string, expected sap.ui.core.TextDirection for property "textDirection" of Element sap.m.InputBase#enum-validation')
    expect(() => api.setBusyIndicatorSize('Huge' as never)).toThrow('"Huge" is of type string, expected sap.ui.core.BusyIndicatorSize for property "busyIndicatorSize" of Element sap.m.InputBase#enum-validation')
    expect(() => api.setProperty('valueState', 'Critical')).toThrow('"Critical" is of type string, expected sap.ui.core.ValueState for property "valueState" of Element sap.m.InputBase#enum-validation')
    expect(wrapper.emitted('propertyChange')?.length ?? 0).toBe(emittedBefore)
    expect(api.getValueState()).toBe('Warning')
    expect(api.getTextAlign()).toBe('End')
    expect(api.getTextDirection()).toBe('RTL')
    expect(api.getBusyIndicatorSize()).toBe('Small')

    api.setValueState(null as never)
    await nextTick()
    expect(api.getValueState()).toBe('None')
  })

  it('rejects invalid enum values in initial ManagedObject settings', () => {
    expect(() => mount(Ui5InputBase, {
      props: { id: 'invalid-initial-enum', valueState: 'Critical' as never },
    })).toThrow('"Critical" is of type string, expected sap.ui.core.ValueState for property "valueState" of Element sap.m.InputBase#invalid-initial-enum')
  })

  it('normalizes and validates primitive ManagedObject property types', () => {
    const wrapper = mount(Ui5InputBase, { props: { id: 'primitive-property-types' } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi

    api.setProperty('name', 42)
    expect(api.getName()).toBe('42')
    api.setFieldGroupIds('inventory' as never)
    expect(api.getFieldGroupIds()).toEqual(['inventory'])
    const ids = ['sales', 7] as never as string[]
    api.setFieldGroupIds(ids)
    ids.push('later')
    expect(api.getFieldGroupIds()).toEqual(['sales', '7'])
    api.setWidth('calc(100% - 2rem)')
    expect(api.getWidth()).toBe('calc(100% - 2rem)')

    expect(() => api.setEnabled('false' as never)).toThrow('"false" is of type string, expected boolean for property "enabled" of Element sap.m.InputBase#primitive-property-types')
    expect(() => api.setBusyIndicatorDelay(1.5 as never)).toThrow('"1.5" is of type number, expected int for property "busyIndicatorDelay" of Element sap.m.InputBase#primitive-property-types')
    expect(() => api.setWidth('largest' as never)).toThrow('"largest" is of type string, expected sap.ui.core.CSSSize for property "width" of Element sap.m.InputBase#primitive-property-types')
    expect(api.getEnabled()).toBe(true)
    expect(api.getBusyIndicatorDelay()).toBe(1000)
    expect(api.getWidth()).toBe('calc(100% - 2rem)')
  })

  it('applies value-state CSS and ARIA, and opens the Horizon value-state message on focus', async () => {
    const wrapper = mount(Ui5InputBase, {
      props: {
        id: 'quantity',
        value: '12',
        valueState: 'Error',
        valueStateText: 'Enter a whole number.',
        ariaLabelledBy: ['quantity-label', 'required-marker'],
        ariaDescribedBy: 'quantity-help',
        required: true,
      },
    })
    wrappers.push(wrapper)
    const input = wrapper.get('input')

    expect(wrapper.classes()).toContain('sapMInputBaseState')
    expect(wrapper.get('.sapMInputBaseContentWrapper').classes()).toContain('sapMInputBaseContentWrapperError')
    expect(input.attributes('aria-labelledby')).toBe('quantity-label required-marker')
    expect(input.attributes('aria-describedby')).toBe('quantity-help')
    expect(input.attributes('aria-invalid')).toBe('true')
    expect(input.attributes('aria-errormessage')).toBe('quantity-message-sr')
    expect(input.attributes('aria-required')).toBe('true')
    expect(input.attributes('required')).toBeUndefined()

    await input.trigger('focus')
    await nextTick()
    expect(document.body.querySelector('.sapMValueStateMessageError')?.textContent).toBe('Enter a whole number.')
    expect(wrapper.find('#quantity-message-sr').text()).toBe('Enter a whole number.')

    await input.trigger('blur')
    expect(document.body.querySelector('.sapMValueStateMessage')).toBeNull()

    const api = wrapper.vm as unknown as Ui5InputBasePublicApi
    const properties = ['userAgent', 'platform', 'maxTouchPoints'] as const
    const descriptors = new Map(properties.map(property => [property, Object.getOwnPropertyDescriptor(navigator, property)]))
    try {
      Object.defineProperty(navigator, 'userAgent', { configurable: true, value: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36' })
      Object.defineProperty(navigator, 'platform', { configurable: true, value: 'Win32' })
      Object.defineProperty(navigator, 'maxTouchPoints', { configurable: true, value: 0 })
      expect(api.isMobileDevice()).toBe(false)
      await input.trigger('click')
      await nextTick()
      expect(document.body.querySelector('.sapMValueStateMessageError')?.textContent).toBe('Enter a whole number.')

      api.closeValueStateMessage()
      Object.defineProperty(navigator, 'userAgent', { configurable: true, value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile/15E148 Safari/604.1' })
      Object.defineProperty(navigator, 'platform', { configurable: true, value: 'iPhone' })
      Object.defineProperty(navigator, 'maxTouchPoints', { configurable: true, value: 5 })
      expect(api.isMobileDevice()).toBe(true)
      await input.trigger('click')
      expect(document.body.querySelector('.sapMValueStateMessage')).toBeNull()
    }
    finally {
      for (const [property, descriptor] of descriptors) {
        if (descriptor)
          Object.defineProperty(navigator, property, descriptor)
        else
          Reflect.deleteProperty(navigator, property)
      }
    }
  })

  it('layers the value-state message above its highest z-index ancestor like SAP', async () => {
    const host = defineComponent({
      setup: () => () => h('div', { style: { position: 'relative', zIndex: 240 } }, [
        h('div', { style: { position: 'relative', zIndex: 520 } }, [
          h(Ui5InputBase, { id: 'stacked-value-state', valueState: 'Error', valueStateText: 'Invalid value.' }),
        ]),
      ]),
    })
    const wrapper = mount(host, { attachTo: document.body })
    wrappers.push(wrapper)
    await wrapper.get('input').trigger('focus')
    await nextTick()

    expect((document.body.querySelector('.sapMValueStateMessageError') as HTMLElement).style.zIndex).toBe('521')
  })

  it('uses z-index 1 for the value-state message when no ancestor has a z-index', async () => {
    const wrapper = mount(Ui5InputBase, {
      attachTo: document.body,
      props: { id: 'unstacked-value-state', valueState: 'Error', valueStateText: 'Invalid value.' },
    })
    wrappers.push(wrapper)
    await wrapper.get('input').trigger('focus')
    await nextTick()

    expect((document.body.querySelector('.sapMValueStateMessageError') as HTMLElement).style.zIndex).toBe('1')
  })

  it('renders the SAP bottom-placement popup class without generic popup padding', async () => {
    const wrapper = mount(Ui5InputBase, {
      attachTo: document.body,
      props: { id: 'bottom-value-state', valueState: 'Error', valueStateText: 'Invalid value.' },
    })
    wrappers.push(wrapper)

    await wrapper.get('input').trigger('focus')
    await nextTick()
    await nextTick()

    const message = document.getElementById('bottom-value-state-message')!
    expect(message.classList.contains('sapMValueStateMessageBottom')).toBe(true)
    expect(message.classList.contains('sapUiPopupWithPadding')).toBe(false)
    expect(message.style.position).toBe('absolute')
  })

  it('uses the SAP top-placement popup class when the message cannot fit below', async () => {
    const wrapper = mount(Ui5InputBase, {
      attachTo: document.body,
      props: { id: 'top-value-state', valueState: 'Error', valueStateText: 'Invalid value.' },
    })
    wrappers.push(wrapper)
    const content = wrapper.get('.sapMInputBaseContentWrapper').element
    const originalHeight = window.innerHeight
    vi.spyOn(content, 'getBoundingClientRect').mockReturnValue({
      x: 24,
      y: 100,
      left: 24,
      top: 100,
      right: 216,
      bottom: 136,
      width: 192,
      height: 36,
      toJSON: () => ({}),
    } as DOMRect)
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 150 })

    try {
      await wrapper.get('input').trigger('focus')
      await nextTick()
      await nextTick()

      const message = document.getElementById('top-value-state-message')!
      expect(message.classList.contains('sapMValueStateMessageTop')).toBe(true)
      expect(message.style.top).toBe('44px')
    }
    finally {
      Object.defineProperty(window, 'innerHeight', { configurable: true, value: originalHeight })
    }
  })

  it('keeps the value-state message open while focusing a formatted-text link', async () => {
    const host = defineComponent({
      setup: () => () => h(Ui5InputBase, {
        id: 'linked-value-state',
        value: 'invalid',
        valueState: 'Error',
        valueStateText: 'Review the field.',
      }, {
        formattedValueStateText: () => h('a', {
          id: 'value-state-help-link',
          href: '#help',
          onClick: (event: Event) => event.preventDefault(),
        }, 'Help'),
      }),
    })
    const wrapper = mount(host, { attachTo: document.body })
    wrappers.push(wrapper)
    const inputBase = wrapper.getComponent(Ui5InputBase)
    const input = wrapper.get('input')
    const message = () => document.body.querySelector('.sapMValueStateMessageError')

    ;(input.element as HTMLInputElement).focus()
    await nextTick()
    expect(message()).not.toBeNull()

    const helpLink = document.body.querySelector<HTMLAnchorElement>('#value-state-help-link')
    expect(helpLink).not.toBeNull()
    helpLink!.focus()
    await nextTick()

    expect(inputBase.classes()).not.toContain('sapMFocus')
    expect(message()).not.toBeNull()

    helpLink!.click()
    await nextTick()
    expect(document.body.querySelector('.sapMValueStateMessage')).toBeNull()
  })

  it('matches SAP keyboard navigation for formatted value-state links', async () => {
    const wrapper = mount(Ui5Input, {
      attachTo: document.body,
      props: { id: 'keyboard-value-state-links', valueState: 'Error', valueStateText: 'Review this value.' },
      slots: {
        formattedValueStateText: () => h('span', [
          h('a', { id: 'keyboard-value-state-first', href: '#first' }, 'First help'),
          ' ',
          h('a', { id: 'keyboard-value-state-last', href: '#last' }, 'Last help'),
        ]),
      },
    })
    wrappers.push(wrapper)
    const input = wrapper.get('input').element as HTMLInputElement
    input.focus()
    await nextTick()

    const shortcut = new KeyboardEvent('keydown', { key: 'F8', ctrlKey: true, altKey: true, bubbles: true, cancelable: true })
    input.dispatchEvent(shortcut)
    const firstLink = document.querySelector<HTMLAnchorElement>('#keyboard-value-state-first')!
    expect(document.activeElement).toBe(firstLink)

    for (const key of ['ArrowUp', 'ArrowDown']) {
      const arrow = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
      const stopArrowPropagation = vi.spyOn(arrow, 'stopImmediatePropagation')
      firstLink.dispatchEvent(arrow)
      expect(arrow.defaultPrevented).toBe(true)
      expect(stopArrowPropagation).toHaveBeenCalledOnce()
    }
    expect(document.activeElement).toBe(firstLink)

    const shiftTab = new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true })
    const stopTabPropagation = vi.spyOn(shiftTab, 'stopImmediatePropagation')
    firstLink.dispatchEvent(shiftTab)
    await nextTick()

    expect(shiftTab.defaultPrevented).toBe(true)
    expect(stopTabPropagation).toHaveBeenCalledOnce()
    expect(document.activeElement).toBe(input)
    expect(document.body.querySelector('#keyboard-value-state-links-message')).not.toBeNull()
  })

  it('returns focus to the input and closes the value-state popup when tabbing past the last link', async () => {
    const wrapper = mount(Ui5Input, {
      attachTo: document.body,
      props: { id: 'keyboard-value-state-last-link', valueState: 'Error', valueStateText: 'Review this value.' },
      slots: {
        formattedValueStateText: () => h('span', [
          h('a', { id: 'keyboard-last-link-first', href: '#first' }, 'First help'),
          ' ',
          h('a', { id: 'keyboard-last-link-last', href: '#last' }, 'Last help'),
        ]),
      },
    })
    wrappers.push(wrapper)
    const input = wrapper.get('input').element as HTMLInputElement
    input.focus()
    await nextTick()

    const lastLink = document.querySelector<HTMLAnchorElement>('#keyboard-last-link-last')!
    lastLink.focus()
    const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
    lastLink.dispatchEvent(tab)
    await nextTick()

    expect(tab.defaultPrevented).toBe(false)
    expect(document.activeElement).toBe(input)
    expect(document.body.querySelector('#keyboard-value-state-last-link-message')).not.toBeNull()

    await new Promise(resolve => setTimeout(resolve, 0))
    await nextTick()
    expect(document.body.querySelector('#keyboard-value-state-last-link-message')).toBeNull()
  })

  it('exposes InputBase value, label, focus, and form methods', async () => {
    const wrapper = mount(Ui5Input, { attachTo: document.body, props: { id: 'email', modelValue: 'a@example.com', description: 'Business address' } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi

    expect(api.getId()).toBe('email')
    expect(api.getDomRef()).toBe(wrapper.element)
    expect(api.getDomRef('inner')).toBe(wrapper.get('input').element)
    expect(api.getValue()).toBe('a@example.com')
    expect(api.getLastValue()).toBe('a@example.com')
    expect(api.getIdForLabel()).toBe('email-inner')
    expect(api.hasLabelableHTMLElement()).toBe(true)
    expect(api.getFormFormattedValue()).toBe('a@example.com Business address')
    expect(api.getFormValueProperty()).toBe('value')
    expect(api.getFormObservingProperties()).toEqual(['value', 'description'])
    expect(api.getFormRenderAsControl()).toBe(false)
    expect(api.getFocusDomRef()).toBe(wrapper.get('input').element)
    expect(api.getAccessibilityInfo()).toMatchObject({ role: '', enabled: true, editable: true })
    expect(api.setLastValue('saved@example.com').getLastValue()).toBe('saved@example.com')

    const chain = api.setValue('next@example.com')
    await nextTick()
    expect(api.getValue()).toBe('next@example.com')
    expect(api.getLastValue()).toBe('next@example.com')
    expect(chain.getValue()).toBe('next@example.com')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['next@example.com'])

    api.setValue('abcdef')
    await nextTick()
    Reflect.apply(api.selectText, api, [])
    expect(api.getFocusDomRef()?.selectionStart).toBe(0)
    expect(api.getFocusDomRef()?.selectionEnd).toBe(0)
    api.selectText(1, 4)
    expect(api.getSelectedText()).toBe('bcd')
    expect(api.getFocusInfo()).toMatchObject({ id: 'email', cursorPos: 1, selectionStart: 1, selectionEnd: 4 })
    api.applyFocusInfo({ selectionStart: 2, selectionEnd: 5, preventScroll: true })
    expect(api.getSelectedText()).toBe('cde')
  })

  it('submits enabled and read-only values as native successful form controls', async () => {
    const form = document.createElement('form')
    form.dataset.inputBaseFormTest = ''
    document.body.append(form)
    const wrapper = mount(Ui5InputBase, {
      attachTo: form,
      props: { id: 'form-product-id', name: 'productId', value: 'HT-1000' },
    })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi
    const submittedValue = () => new FormData(form).get('productId')

    expect(submittedValue()).toBe('HT-1000')

    api.setEditable(false)
    await nextTick()
    expect(wrapper.get('input').attributes('readonly')).toBeDefined()
    expect(submittedValue()).toBe('HT-1000')

    api.setEnabled(false)
    await nextTick()
    expect(wrapper.get('input').attributes('disabled')).toBeDefined()
    expect(submittedValue()).toBeNull()

    api.setEnabled(true)
    await nextTick()
    expect(wrapper.get('input').attributes('disabled')).toBeUndefined()
    expect(submittedValue()).toBe('HT-1000')
  })

  it('matches SAP focus serialization for input types without text selection', async () => {
    const wrapper = mount(Ui5InputBase, { attachTo: document.body, props: { id: 'focus-number', type: 'number' } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi

    expect(api.getFocusInfo()).toEqual({ id: 'focus-number', cursorPos: -1, selectionStart: 0, selectionEnd: 0 })
    expect(api.applyFocusInfo({ id: 'focus-number', cursorPos: 2, selectionStart: 1, selectionEnd: 3 }).getId()).toBe('focus-number')
    await nextTick()
    expect(document.activeElement).toBe(api.getFocusDomRef())
  })

  it('matches SAP InputBase accessibility descriptions for empty, required, and value-state inputs', () => {
    const emptyWrapper = mount(Ui5InputBase, {
      props: { id: 'accessibility-description-empty', required: true, valueState: 'Error', valueStateText: 'Invalid value' },
    })
    const filledWrapper = mount(Ui5Input, { props: { id: 'accessibility-description-filled', modelValue: 'Ready' } })
    wrappers.push(emptyWrapper, filledWrapper)

    const emptyApi = emptyWrapper.vm as unknown as Ui5InputBasePublicApi
    const filledApi = filledWrapper.vm as unknown as Ui5InputBasePublicApi

    expect(emptyApi.getValueDescriptionInfo()).toBe('Empty')
    expect(emptyApi.getAccessibilityInfo().description).toBe('Empty   Required')
    expect(emptyApi.getAccessibilityInfo().description).not.toContain('Invalid value')
    expect(filledApi.getValueDescriptionInfo()).toBe('Ready')
    expect(filledApi.getAccessibilityInfo().description).toBe('Ready')
  })

  it('uses the active SAP message-bundle locale for InputBase accessibility info', () => {
    const previousLanguage = document.documentElement.getAttribute('lang')
    const wrapper = mount(Ui5InputBase, { props: { id: 'localized-accessibility-info', required: true } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi

    try {
      document.documentElement.lang = 'de-DE'
      expect(api.getValueDescriptionInfo()).toBe('Leer')
      expect(api.getAccessibilityInfo()).toEqual({
        role: 'textbox',
        type: 'Eingabe',
        description: 'Leer   Erforderlich',
        focusable: true,
        enabled: true,
        editable: true,
      })

      document.documentElement.lang = 'es-MX'
      expect(api.getAccessibilityInfo().type).toBe('Entrada')
      expect(api.getAccessibilityInfo().description).toBe('Vacío   Requerido')

      document.documentElement.lang = 'unknown'
      expect(api.getAccessibilityInfo().type).toBe('Input')
      expect(api.getAccessibilityInfo().description).toBe('Empty   Required')
    }
    finally {
      if (previousLanguage == null)
        document.documentElement.removeAttribute('lang')
      else
        document.documentElement.setAttribute('lang', previousLanguage)
    }
  })

  it('exposes SAP updateDomValue as a DOM-only chainable hook', () => {
    const wrapper = mount(Ui5Input, { attachTo: document.body, props: { id: 'dom-value-hook', modelValue: 'bound value' } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi
    const input = wrapper.get('input').element as HTMLInputElement

    expect(api.updateDomValue('temporary DOM value').getId()).toBe('dom-value-hook')
    expect(input.value).toBe('temporary DOM value')
    expect(api.getValue()).toBe('temporary DOM value')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('update:value')).toBeUndefined()
    expect(wrapper.emitted('propertyChange')).toBeUndefined()
  })

  it('does not mutate input DOM while the control is outside the active document', () => {
    const wrapper = mount(Ui5InputBase, { props: { id: 'inactive-dom-value-hook', value: 'bound value' } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi
    const input = wrapper.get('input').element as HTMLInputElement

    expect(input.isConnected).toBe(false)
    expect(api.updateDomValue('temporary DOM value').getId()).toBe('inactive-dom-value-hook')
    expect(input.value).toBe('bound value')
    expect(api.getValue()).toBe('bound value')
  })

  it('returns ariaLabelledBy targets and labels associated with the inner input once', () => {
    const description = document.createElement('span')
    description.id = 'labels-api-description'
    description.dataset.inputBaseLabelTest = ''
    const label = document.createElement('label')
    label.id = 'labels-api-label'
    label.htmlFor = 'labels-api-inner'
    label.dataset.inputBaseLabelTest = ''
    document.body.append(description, label)

    const wrapper = mount(Ui5InputBase, {
      attachTo: document.body,
      props: { id: 'labels-api', ariaLabelledBy: [description.id, label.id] },
    })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi

    expect(api.getLabels()).toEqual([description, label])
  })

  it('implements SAP ILabelable against the inner input element', () => {
    const wrapper = mount(Ui5InputBase, { props: { id: 'labelable-input' } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi

    expect(api.hasLabelableHTMLElement()).toBe(true)
    expect(api.getIdForLabel()).toBe('labelable-input-inner')
    expect(wrapper.get('input').attributes('id')).toBe(api.getIdForLabel())
  })

  it('derives aria-required from an associated SAP label and reacts when the label is made optional', async () => {
    const label = document.createElement('label')
    label.id = 'required-label-association'
    label.htmlFor = 'required-label-input-inner'
    label.className = 'sapMLabel sapMLabelRequired'
    label.dataset.inputBaseLabelTest = ''
    document.body.append(label)

    const wrapper = mount(Ui5InputBase, {
      attachTo: document.body,
      props: { id: 'required-label-input', ariaLabelledBy: [label.id] },
    })
    wrappers.push(wrapper)
    const input = wrapper.get('input')

    expect(input.attributes('aria-required')).toBe('true')

    label.classList.remove('sapMLabelRequired')
    await new Promise(resolve => setTimeout(resolve, 0))

    expect(input.attributes('aria-required')).toBeUndefined()
  })

  it('exposes the SAP value-state message hooks and popup references', async () => {
    const wrapper = mount(Ui5InputBase, {
      attachTo: document.body,
      props: { id: 'value-state-hooks', valueState: 'Error', valueStateText: 'Invalid value' },
    })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi

    expect(api.getDomRefForValueStateMessage()).toBe(api.getDomRef('content'))
    expect(api.getPopupAnchorDomRef()).toBe(api.getDomRef())
    expect(api.getValueStateMessageId()).toBe('value-state-hooks-message')
    expect(api.getValueStateLinksForAcc()).toEqual([])
    expect(api.getValueStateLinksShortcutsId()).toBe('value-state-hooks-message-shortcuts')
    expect(api.getValueStateLinksShortcutsTextAcc()).toBe('')
    expect(api.areHotKeysPressed(new KeyboardEvent('keydown', { key: 'F8', ctrlKey: true, altKey: true }))).toBe(true)
    expect(api.areHotKeysPressed(new KeyboardEvent('keydown', { key: 'F8', metaKey: true, altKey: true }))).toBe(true)
    expect(api.areHotKeysPressed(new KeyboardEvent('keydown', { key: 'F8', ctrlKey: true }))).toBe(false)
    expect(api.areHotKeysPressed(new KeyboardEvent('keydown', { key: 'F7', ctrlKey: true, altKey: true }))).toBe(false)
    // Initial Error rendering schedules the announcement state in OpenUI5,
    // but it is not announced unless the field is focused after rendering.
    expect(api.getErrorMessageAnnouncementState()).toBe(true)
    api.setErrorMessageAnnouncementState(true)
    expect(api.getErrorMessageAnnouncementState()).toBe(true)
    expect(api.getLastValueStateText()).toBe('Invalid value')
    api.setLastValueStateText('previous error')
    expect(api.getLastValueStateText()).toBe('previous error')
    expect(api.shouldValueStateMessageBeOpened()).toBe(true)

    api.openValueStateMessage()
    await nextTick()
    expect(document.body.querySelector('#value-state-hooks-message')).not.toBeNull()
    api.closeValueStateMessage()
    await nextTick()
    expect(document.body.querySelector('#value-state-hooks-message')).toBeNull()
  })

  it('announces formatted-text value-state links like sap.m.Input', async () => {
    const wrapper = mount(Ui5Input, {
      props: { id: 'input-value-state-links', valueState: 'Error' },
      slots: {
        formattedValueStateText: () => h('span', [
          h('a', { href: '#first' }, 'First help'),
          ' ',
          h('a', { href: '#second' }, 'Second help'),
        ]),
      },
    })
    wrappers.push(wrapper)
    await nextTick()
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi
    const input = wrapper.get('input')
    const shortcutsId = 'input-value-state-links-message-shortcuts'
    const shortcuts = wrapper.element.querySelector(`#${shortcutsId}`)

    expect(api.getValueStateLinksForAcc()).toHaveLength(2)
    expect(input.attributes('aria-invalid')).toBe('true')
    expect(input.attributes('aria-errormessage')).toBe('input-value-state-links-message-sr')
    expect(input.attributes('aria-describedby')?.split(' ')).toContain(shortcutsId)
    expect(shortcuts?.textContent).toBe('To go to the first link, press Ctrl+Alt+F8. To move to the next link, use Tab')

    const singleLinkWrapper = mount(Ui5Input, {
      props: { id: 'input-value-state-single-link', valueState: 'Warning' },
      slots: { formattedValueStateText: () => h('a', { href: '#help' }, 'Help') },
    })
    wrappers.push(singleLinkWrapper)
    await nextTick()
    const singleLinkApi = singleLinkWrapper.vm as unknown as Ui5InputBasePublicApi
    expect(singleLinkApi.getValueStateLinksForAcc()).toHaveLength(1)
    expect(singleLinkApi.getValueStateLinksShortcutsTextAcc()).toBe('To move the focus to the link, press Ctrl+Alt+F8')
    expect(singleLinkApi.areHotKeysPressed(new KeyboardEvent('keydown', { key: 'F8', ctrlKey: true, altKey: true }))).toBe(true)
  })

  it('localizes value-state link shortcuts and selects the SAP Macintosh resource keys', async () => {
    const previousLanguage = document.documentElement.getAttribute('lang')
    const properties = ['userAgent', 'platform'] as const
    const descriptors = new Map(properties.map(property => [property, Object.getOwnPropertyDescriptor(navigator, property)]))
    const makeLinkInput = (id: string, count: number) => mount(Ui5Input, {
      props: { id, valueState: 'Error' },
      slots: {
        formattedValueStateText: () => Array.from({ length: count }, (_, index) => h('a', { href: `#${id}-${index}` }, `Help ${index + 1}`)),
      },
    })
    const singleLinkWrapper = makeLinkInput('localized-single-link', 1)
    const multipleLinksWrapper = makeLinkInput('localized-multiple-links', 2)
    wrappers.push(singleLinkWrapper, multipleLinksWrapper)
    const singleLinkApi = singleLinkWrapper.vm as unknown as Ui5InputBasePublicApi
    const multipleLinksApi = multipleLinksWrapper.vm as unknown as Ui5InputBasePublicApi

    try {
      document.documentElement.lang = 'de-DE'
      Object.defineProperty(navigator, 'userAgent', { configurable: true, value: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15' })
      Object.defineProperty(navigator, 'platform', { configurable: true, value: 'MacIntel' })
      expect(singleLinkApi.getValueStateLinksShortcutsTextAcc()).toBe('Um den Fokus auf den Link zu legen, drücken Sie Cmd + Option + F8.')
      expect(multipleLinksApi.getValueStateLinksShortcutsTextAcc()).toBe('Um zum ersten Link zu gelangen, drücken Sie Cmd + Option + F8; um zum nächsten Link zu springen, verwenden Sie die Tabulatortaste.')

      Object.defineProperty(navigator, 'userAgent', { configurable: true, value: 'Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) Mobile/15E148 Safari/604.1' })
      Object.defineProperty(navigator, 'platform', { configurable: true, value: 'iPad' })
      expect(singleLinkApi.getValueStateLinksShortcutsTextAcc()).toBe('Um den Fokus auf den Link zu legen, drücken Sie Strg + Alt + F8.')

      document.documentElement.lang = 'en-US'
      Object.defineProperty(navigator, 'userAgent', { configurable: true, value: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/131.0.0.0 Safari/537.36' })
      Object.defineProperty(navigator, 'platform', { configurable: true, value: 'Win32' })
      expect(multipleLinksApi.getValueStateLinksShortcutsTextAcc()).toBe('To go to the first link, press Ctrl+Alt+F8. To move to the next link, use Tab')
    }
    finally {
      if (previousLanguage == null)
        document.documentElement.removeAttribute('lang')
      else
        document.documentElement.setAttribute('lang', previousLanguage)
      for (const [property, descriptor] of descriptors) {
        if (descriptor)
          Object.defineProperty(navigator, property, descriptor)
        else
          Reflect.deleteProperty(navigator, property)
      }
    }
  })

  it('keeps links in the invisible formatted value-state announcement out of the tab order', async () => {
    const wrapper = mount(Ui5InputBase, {
      attachTo: document.body,
      props: { id: 'invisible-formatted-links', valueState: 'Error' },
      slots: {
        formattedValueStateText: () => h('a', { id: 'formatted-value-state-link', href: '#help' }, 'Help'),
      },
    })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi

    const announcement = wrapper.get('#invisible-formatted-links-message-sr')
    expect(announcement.text()).toBe('Help')
    expect(announcement.get('a').attributes('tabindex')).toBe('-1')
    expect(announcement.get('a').attributes('id')).toBeUndefined()

    api.openValueStateMessage()
    await nextTick()
    expect(document.body.querySelector('#formatted-value-state-link')).not.toBeNull()

    const warningWrapper = mount(Ui5InputBase, {
      attachTo: document.body,
      props: { id: 'invisible-formatted-warning-links', valueState: 'Warning' },
      slots: {
        formattedValueStateText: () => h('a', { id: 'formatted-warning-link', href: '#warning-help' }, 'Help'),
      },
    })
    wrappers.push(warningWrapper)
    const warningAnnouncement = warningWrapper.get('#invisible-formatted-warning-links-message-sr')
    expect(warningAnnouncement.text()).toBe('Warning Help')
    expect(warningAnnouncement.get('a').attributes('tabindex')).toBe('-1')
    expect(warningAnnouncement.get('a').attributes('id')).toBeUndefined()
    expect(document.body.querySelector('#formatted-warning-link')).toBeNull()
  })

  it('announces error changes only for a focused input and only when the error text changes', async () => {
    const wrapper = mount(Ui5InputBase, {
      attachTo: document.body,
      props: { id: 'error-announcement', valueState: 'Error', valueStateText: 'First error' },
    })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi
    const liveRegion = () => document.getElementById('sapUiInvisibleMessage-polite')

    // SAP sets the pending state on the initial Error render; an unfocused
    // control keeps it pending without writing to the live region.
    expect(api.getErrorMessageAnnouncementState()).toBe(true)
    expect(liveRegion()?.textContent ?? '').toBe('')

    api.focus({ preventScroll: true, targetInfo: { selectionStart: 0 } })
    await nextTick()
    expect(document.activeElement).toBe(api.getFocusDomRef())
    expect(api.getDomRef()?.classList.contains('sapMFocus')).toBe(true)
    expect(liveRegion()?.textContent ?? '').toBe('')
    expect(api.getErrorMessageAnnouncementState()).toBe(false)

    api.setValueStateText('Updated error')
    expect(api.getValueStateText()).toBe('Updated error')
    await nextTick()
    await nextTick()
    expect(document.activeElement).toBe(api.getFocusDomRef())
    expect(liveRegion()?.textContent).toBe('Updated error')
    expect(api.getErrorMessageAnnouncementState()).toBe(false)

    api.setValueState('None')
    await nextTick()
    api.setValueState('Error')
    await nextTick()
    await nextTick()
    expect(liveRegion()?.textContent).toBe('Updated error')
  })

  it('updates and announces formatted value-state text when its slot content changes', async () => {
    const vueWarning = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const formattedErrorText = ref('Initial help')
    const host = defineComponent({
      setup: () => () => h(Ui5InputBase, {
        id: 'formatted-error-announcement',
        valueState: 'Error',
        valueStateText: 'Fallback error',
      }, {
        formattedValueStateText: () => h('span', ['Review ', formattedErrorText.value]),
      }),
    })
    try {
      const wrapper = mount(host, { attachTo: document.body })
      wrappers.push(wrapper)
      const inputBase = wrapper.getComponent(Ui5InputBase)
      const api = inputBase.vm as unknown as Ui5InputBasePublicApi
      const liveRegion = () => document.getElementById('sapUiInvisibleMessage-polite')

      expect(api.getDomRef('message-sr')?.textContent).toBe('Review Initial help')
      api.focus()
      await nextTick()
      expect(liveRegion()?.textContent ?? '').toBe('')

      formattedErrorText.value = 'Updated help'
      await nextTick()
      await nextTick()

      expect(api.getDomRef('message-sr')?.textContent).toBe('Review Updated help')
      expect(liveRegion()?.textContent).toBe('Review Updated help')
      expect(api.getErrorMessageAnnouncementState()).toBe(false)
      expect(vueWarning).not.toHaveBeenCalledWith(expect.stringContaining('Slot "formattedValueStateText" invoked outside of the render function'))
    }
    finally {
      vueWarning.mockRestore()
    }
  })

  it('implements inherited property reflection, layout data, and browser event methods', async () => {
    const wrapper = mount(Ui5InputBase, { props: { id: 'reflection-api', value: 'Initial' } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi

    expect(api.getProperty('value')).toBe('Initial')
    expect(api.prop('required')).toBe(false)
    expect((api.prop('required', true) as Ui5InputBasePublicApi).getProperty('required')).toBe(true)
    expect(api.getProperty('required')).toBe(true)
    expect((api.prop('formattedValueStateText', 'Accessible hint') as Ui5InputBasePublicApi).getFormattedValueStateText()).toBe('Accessible hint')
    expect(api.prop('formattedValueStateText')).toBe('Accessible hint')
    expect((api.prop('tooltip', 'Product name') as Ui5InputBasePublicApi).getTooltip_Text()).toBe('Product name')
    expect(() => api.getProperty('unknown')).toThrow('Property "unknown" does not exist in Element sap.m.InputBase#reflection-api')
    expect(() => api.setProperty('unknown', true)).toThrow('Property "unknown" does not exist in Element sap.m.InputBase#reflection-api')
    expect(api.prop('unknown')).toBeUndefined()

    const layoutData = { span: 'XL4 L6 M12' }
    expect(api.setLayoutData(layoutData).getLayoutData()).toBe(layoutData)
    api.destroyLayoutData()
    expect(api.getLayoutData()).toBeUndefined()

    const listener = { calls: 0 }
    const handler = vi.fn(function (this: typeof listener) {
      this.calls++
    })
    expect(api.attachBrowserEvent('click keyup', handler, listener).getId()).toBe('reflection-api')
    await wrapper.trigger('click')
    await wrapper.trigger('keyup')
    expect(listener.calls).toBe(2)
    expect(handler).toHaveBeenCalledTimes(2)
    expect(api.detachBrowserEvent('click keyup', handler, listener).getId()).toBe('reflection-api')
    await wrapper.trigger('click')
    expect(listener.calls).toBe(2)

    let falseyListenerContext = ''
    const controlContextHandler = vi.fn(function (this: Ui5InputBasePublicApi) {
      falseyListenerContext = this.getId()
    })
    api.attachBrowserEvent('click', controlContextHandler, false)
    await wrapper.trigger('click')
    expect(falseyListenerContext).toBe('reflection-api')
    api.detachBrowserEvent('click', controlContextHandler, false)
    await wrapper.trigger('click')
    expect(controlContextHandler).toHaveBeenCalledOnce()
  })

  it('exposes InputBase metadata with inherited settings, methods, and type information', () => {
    const wrapper = mount(Ui5InputBase, { props: { id: 'metadata-api' } })
    wrappers.push(wrapper)
    const metadata = (wrapper.vm as unknown as Ui5InputBasePublicApi).getMetadata()

    expect(metadata.getName()).toBe('sap.m.InputBase')
    expect(metadata.getStereotype()).toBe('control')
    expect(metadata.getLibraryName()).toBe('sap.m')
    expect(metadata.isAbstract()).toBe(false)
    expect(metadata.isA(['sap.m.InputBase', 'sap.ui.core.ILabelable'])).toBe(true)
    expect(metadata.isInstanceOf('sap.ui.core.ILabelable')).toBe(true)
    expect(metadata.getParent()?.getName()).toBe('sap.ui.core.Control')
    expect(metadata.getParent()?.getParent()?.getName()).toBe('sap.ui.core.Element')
    expect(metadata.getProperties()).toEqual({
      value: { name: 'value', type: 'string', defaultValue: null, group: 'Data', bindable: true },
      width: { name: 'width', type: 'sap.ui.core.CSSSize', defaultValue: null, group: 'Dimension' },
      enabled: { name: 'enabled', type: 'boolean', defaultValue: true, group: 'Behavior' },
      valueState: { name: 'valueState', type: 'sap.ui.core.ValueState', defaultValue: 'None', group: 'Appearance' },
      name: { name: 'name', type: 'string', defaultValue: null, group: 'Misc' },
      placeholder: { name: 'placeholder', type: 'string', defaultValue: null, group: 'Misc' },
      editable: { name: 'editable', type: 'boolean', defaultValue: true, group: 'Behavior', since: '1.12.0' },
      valueStateText: { name: 'valueStateText', type: 'string', defaultValue: null, group: 'Misc', since: '1.26.0' },
      showValueStateMessage: { name: 'showValueStateMessage', type: 'boolean', defaultValue: true, group: 'Misc', since: '1.26.0' },
      textAlign: { name: 'textAlign', type: 'sap.ui.core.TextAlign', defaultValue: 'Initial', group: 'Appearance', since: '1.26.0' },
      textDirection: { name: 'textDirection', type: 'sap.ui.core.TextDirection', defaultValue: 'Inherit', group: 'Appearance', since: '1.28.0' },
      required: { name: 'required', type: 'boolean', defaultValue: false, group: 'Misc', since: '1.38.4' },
    })
    expect(metadata.getAggregations()).toEqual({
      formattedValueStateText: { name: 'formattedValueStateText', type: 'sap.m.FormattedText', multiple: false, since: '1.78' },
    })
    expect(metadata.getAssociations()).toEqual({
      ariaLabelledBy: { name: 'ariaLabelledBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaLabelledBy', since: '1.27.0' },
      ariaDescribedBy: { name: 'ariaDescribedBy', type: 'sap.ui.core.Control', multiple: true, singularName: 'ariaDescribedBy', since: '1.90' },
    })
    expect(metadata.getEvents()).toEqual({
      change: {
        name: 'change',
        type: 'sap.m.InputBase.ChangeEvent',
        parameters: { value: { name: 'value', type: 'string' } },
      },
    })
    expect(metadata.getAllPrivateAggregations()).toMatchObject({
      _invisibleFormattedValueStateText: { name: '_invisibleFormattedValueStateText', type: 'sap.m.FormattedText', multiple: false, visibility: 'hidden', since: '1.84' },
      _endIcon: { name: '_endIcon', type: 'sap.ui.core.Icon', multiple: true, visibility: 'hidden', since: '1.58' },
      _beginIcon: { name: '_beginIcon', type: 'sap.ui.core.Icon', multiple: true, visibility: 'hidden', since: '1.58' },
    })
    expect(metadata.getPropertyDefaults()).toMatchObject({
      value: '',
      width: '',
      name: '',
      placeholder: '',
      valueStateText: '',
      visible: true,
      required: false,
    })
    expect(metadata.getAllProperties()).toMatchObject({
      blocked: { type: 'boolean', defaultValue: false, deprecatedSince: '1.69' },
      busyIndicatorDelay: { type: 'int', defaultValue: 1000 },
      busyIndicatorSize: { type: 'sap.ui.core.BusyIndicatorSize', defaultValue: 'Medium', since: '1.54' },
      fieldGroupIds: { type: 'string[]', defaultValue: [], since: '1.31' },
    })
    expect(metadata.getPropertyDefaults()).toMatchObject({
      blocked: false,
      busyIndicatorDelay: 1000,
      busyIndicatorSize: 'Medium',
      fieldGroupIds: [],
    })
    expect(metadata.getManagedProperty('visible')).toBe(metadata.getProperty('visible'))
    expect(metadata.getAggregation('formattedValueStateText')?.since).toBe('1.78')
    expect(metadata.getAggregation('_endIcon')).toBeUndefined()
    expect(metadata.getAllPrivateAggregations()).toHaveProperty('_endIcon')
    expect(metadata.getManagedAggregation('_endIcon')).toBe(metadata.getAllPrivateAggregations()._endIcon)
    expect(metadata.getPropertyLikeSetting('tooltip')?.altTypes).toEqual(['string'])
    expect(metadata.getAssociation('ariaLabelledBy')?.multiple).toBe(true)
    expect(metadata.getAssociation('ariaDescribedBy')).toMatchObject({
      type: 'sap.ui.core.Control',
      multiple: true,
      singularName: 'ariaDescribedBy',
      since: '1.90',
    })
    expect(metadata.getEvent('change')?.parameters?.value?.type).toBe('string')
    expect(metadata.hasSpecialSetting('id')).toBe(true)
    expect(metadata.hasSpecialSetting('designtime')).toBe(true)
    expect(metadata.getAllSettings().required).toBe(metadata.getProperty('required'))
    expect(metadata.removeUnknownSettings({ id: 'metadata-api', value: 'v', unsupported: true })).toEqual({ id: 'metadata-api', value: 'v' })
    expect(metadata.getPublicMethods()).toContain('bindValue')
    expect(metadata.getAllPublicMethods()).toContain('getControlsByFieldGroup')
    expect(metadata.getAllPublicMethods()).toEqual(expect.arrayContaining(['getOriginInfo', 'isDestroyed', 'bindContext', 'unbindContext']))
  })

  it('exposes every public and protected InputBase source method on the Vue ref', () => {
    const wrapper = mount(Ui5InputBase, { props: { id: 'source-method-api' } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi
    const sourceMethods = [
      'onBeforeRendering',
      'onAfterRendering',
      'exit',
      'isComposingCharacter',
      'preventChangeOnFocusLeave',
      'onChange',
      'setProperty',
      'fireChangeEvent',
      'onValueRevertedByEscape',
      'isMobileDevice',
      'selectText',
      'getSelectedText',
      'getFocusInfo',
      'applyFocusInfo',
      'updateDomValue',
      'setPreferUserInteraction',
      'closeValueStateMessage',
      'getDomRefForValueStateMessage',
      'getValueStateLinksShortcutsId',
      'getValueStateLinksShortcutsTextAcc',
      'getLabels',
      'openValueStateMessage',
      'setValue',
      'getFocusDomRef',
      'getIdForLabel',
      'hasLabelableHTMLElement',
      'getAccessibilityInfo',
      'getValueDescriptionInfo',
      'addBeginIcon',
      'addEndIcon',
      'setLastValue',
      'getLastValue',
      'getValueStateLinksForAcc',
      'getPopupAnchorDomRef',
      'getValueStateMessageId',
      'getErrorMessageAnnouncementState',
      'setErrorMessageAnnouncementState',
      'getLastValueStateText',
      'setLastValueStateText',
      'shouldValueStateMessageBeOpened',
      'areHotKeysPressed',
      'getFormFormattedValue',
      'getFormValueProperty',
      'getFormObservingProperties',
      'getFormRenderAsControl',
    ] as const satisfies readonly (keyof Ui5InputBasePublicApi)[]

    for (const method of sourceMethods)
      expect(api[method], `${method} should be exposed from SAPUI5 1.153.0 InputBase`).toEqual(expect.any(Function))
  })

  it('round-trips every public InputBase and inherited Control property through its SAP accessor', () => {
    const wrapper = mount(Ui5InputBase, { props: { id: 'property-api-surface' } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi
    const values: Record<string, unknown> = {
      value: 'round trip',
      width: '18rem',
      enabled: false,
      valueState: 'Error',
      name: 'field-name',
      placeholder: 'Enter a value',
      editable: false,
      valueStateText: 'Invalid value',
      showValueStateMessage: false,
      textAlign: 'Center',
      textDirection: 'RTL',
      required: true,
      blocked: true,
      busy: true,
      busyIndicatorDelay: 0,
      busyIndicatorSize: 'Small',
      visible: false,
      fieldGroupIds: ['property-api'],
    }

    for (const propertyName of Object.keys(api.getMetadata().getAllProperties())) {
      const suffix = propertyName[0]!.toUpperCase() + propertyName.slice(1)
      const getter = `get${suffix}`
      const setter = `set${suffix}`
      expect(typeof (api as unknown as Record<string, unknown>)[getter], `${getter} exists`).toBe('function')
      expect(typeof (api as unknown as Record<string, unknown>)[setter], `${setter} exists`).toBe('function')

      if (Object.hasOwn(values, propertyName)) {
        const setValue = (api as unknown as Record<string, (value: unknown) => unknown>)[setter]!
        const getValue = (api as unknown as Record<string, () => unknown>)[getter]!
        setValue(values[propertyName])
        expect(getValue(), `${propertyName} round-trips`).toEqual(values[propertyName])
      }
    }
  })

  it('renders textDirection and logical textAlign on the inner input like SAP InputBase', async () => {
    const wrapper = mount(Ui5InputBase, { props: { id: 'text-direction-parity' } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi
    const input = wrapper.get('input')
    const previousLocaleDirection = document.documentElement.getAttribute('dir')

    try {
      document.documentElement.dir = 'ltr'
      api.setTextAlign('Initial')
      await nextTick()
      expect(input.attributes('dir')).toBeUndefined()
      expect((input.element as HTMLInputElement).style.textAlign).toBe('')

      api.setTextDirection('RTL').setTextAlign('Begin')
      await nextTick()
      expect(input.attributes('dir')).toBe('rtl')
      expect((input.element as HTMLInputElement).style.textAlign).toBe('right')

      api.setTextDirection('LTR').setTextAlign('End')
      await nextTick()
      expect(input.attributes('dir')).toBe('ltr')
      expect((input.element as HTMLInputElement).style.textAlign).toBe('right')

      api.setTextDirection('RTL').setTextAlign('End')
      await nextTick()
      expect((input.element as HTMLInputElement).style.textAlign).toBe('left')

      api.setTextDirection('LTR').setTextAlign('Begin')
      await nextTick()
      expect((input.element as HTMLInputElement).style.textAlign).toBe('left')

      document.documentElement.dir = 'rtl'
      api.setTextDirection('Inherit').setTextAlign('Begin')
      await nextTick()
      expect(input.attributes('dir')).toBeUndefined()
      expect((input.element as HTMLInputElement).style.textAlign).toBe('right')

      api.setTextAlign('End')
      await nextTick()
      expect((input.element as HTMLInputElement).style.textAlign).toBe('left')
    }
    finally {
      if (previousLocaleDirection == null)
        document.documentElement.removeAttribute('dir')
      else
        document.documentElement.setAttribute('dir', previousLocaleDirection)
    }
  })

  it('updates inherited text alignment when UI5 changes the document locale direction', async () => {
    const previousLocaleDirection = document.documentElement.getAttribute('dir')
    document.documentElement.dir = 'ltr'
    const wrapper = mount(Ui5InputBase, {
      props: { id: 'dynamic-locale-direction', textAlign: 'Begin', textDirection: 'Inherit' },
    })
    wrappers.push(wrapper)

    try {
      expect((wrapper.get('input').element as HTMLInputElement).style.textAlign).toBe('left')

      document.documentElement.dir = 'rtl'
      await new Promise(resolve => setTimeout(resolve, 0))
      await nextTick()
      expect((wrapper.get('input').element as HTMLInputElement).style.textAlign).toBe('right')
    }
    finally {
      if (previousLocaleDirection == null)
        document.documentElement.removeAttribute('dir')
      else
        document.documentElement.setAttribute('dir', previousLocaleDirection)
      await new Promise(resolve => setTimeout(resolve, 0))
      await nextTick()
    }
  })

  it('exposes every method declared by the inherited SAP public metadata', () => {
    const wrapper = mount(Ui5InputBase, { props: { id: 'public-api-surface' } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi
    const missingMethods = api.getMetadata().getAllPublicMethods().filter((name) => {
      return typeof (api as unknown as Record<string, unknown>)[name] !== 'function'
    })

    expect(missingMethods).toEqual([])
  })

  it('forwards the complete inherited public API through sap.m.Input', () => {
    const wrapper = mount(Ui5Input, { props: { id: 'input-public-api-surface' } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi
    const missingMethods = api.getMetadata().getAllPublicMethods().filter((name) => {
      return typeof (api as unknown as Record<string, unknown>)[name] !== 'function'
    })

    expect(missingMethods).toEqual([])
  })

  it('includes inherited private property defaults in managed metadata', () => {
    const parent = createMetadata('sap.test.Parent', 'sap.test', undefined, {
      inherited: { name: 'inherited', type: 'string', defaultValue: 'parent' },
      nullableString: { name: 'nullableString', type: 'string', defaultValue: null },
      _parentPrivate: { name: '_parentPrivate', type: 'boolean', defaultValue: false, visibility: 'hidden' },
    })
    const child = createMetadata('sap.test.Child', 'sap.test', parent, {
      local: { name: 'local', type: 'int', defaultValue: 3 },
      nullableCssSize: { name: 'nullableCssSize', type: 'sap.ui.core.CSSSize', defaultValue: null },
      _childPrivate: { name: '_childPrivate', type: 'string', defaultValue: 'internal', visibility: 'hidden' },
    })

    expect(child.getPropertyDefaults()).toEqual({
      inherited: 'parent',
      nullableString: '',
      _parentPrivate: false,
      local: 3,
      nullableCssSize: '',
      _childPrivate: 'internal',
    })
    expect(child.getPropertyDefaults()).toBe(child.getPropertyDefaults())
  })

  it('exposes inherited aggregation, association, and managed event accessors', () => {
    const wrapper = mount(Ui5InputBase, { props: { id: 'managed-object-api' } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi
    const firstData = { getId: () => 'first', destroy: vi.fn() }
    const secondData = { getId: () => 'second', destroy: vi.fn() }

    expect(api.getCustomData()).toEqual([])
    expect(api.addCustomData(firstData).addCustomData(secondData).addCustomData(firstData).getCustomData()).toEqual([secondData, firstData])
    expect(api.removeAllCustomData()).toEqual([secondData, firstData])
    expect(api.addCustomData(firstData).getCustomData()).toEqual([firstData])
    api.insertCustomData(secondData, 0)
    expect(api.getCustomData()).toEqual([secondData, firstData])
    expect(api.indexOfCustomData(firstData)).toBe(1)
    const thirdData = { getId: () => 'third', destroy: vi.fn() }
    api.insertCustomData(thirdData, -1)
    expect(api.getCustomData()).toEqual([thirdData, secondData, firstData])
    expect(api.removeCustomData(thirdData)).toBe(thirdData)
    expect(api.removeCustomData('second')).toBe(secondData)
    expect(api.removeAllCustomData()).toEqual([firstData])
    api.addCustomData(firstData)
    expect(api.destroyCustomData().getCustomData()).toEqual([])
    expect(firstData.destroy).toHaveBeenCalledOnce()
    expect(() => api.setAggregation('customData', [])).toThrow(/wrong cardinality/)
    expect(() => api.setAggregation('customData', null)).toThrow(/wrong cardinality/)

    const configuredData = { getId: () => 'configured', destroy: vi.fn() }
    expect(api.applySettings({ customData: [configuredData] }).getCustomData()).toEqual([configuredData])
    expect(api.removeAllCustomData()).toEqual([configuredData])

    const firstDependent = { getId: () => 'dependent-first' }
    const secondDependent = { getId: () => 'dependent-second' }
    expect(api.addDependent(firstDependent).insertDependent(secondDependent, 0).getDependents()).toEqual([secondDependent, firstDependent])
    expect(api.removeAllDependents()).toEqual([secondDependent, firstDependent])

    const firstConfig = { getId: () => 'config-first' }
    const secondConfig = { getId: () => 'config-second' }
    expect(api.addDragDropConfig(firstConfig).insertDragDropConfig(secondConfig, 0).getDragDropConfig()).toEqual([secondConfig, firstConfig])
    expect(api.removeAllDragDropConfig()).toEqual([secondConfig, firstConfig])

    const associated = { getId: () => 'help-control' }
    expect(api.setFieldHelpDisplay(associated).getFieldHelpDisplay()).toBe('help-control')
    expect(api.setAssociation('ariaLabelledBy', ['label-a', 'label-b']).getAssociation('ariaLabelledBy')).toEqual(['label-a', 'label-b'])
    expect(api.removeAssociation('ariaLabelledBy', 'label-a')).toBe('label-a')
    expect(api.removeAssociation('ariaLabelledBy', 'missing-label')).toBeNull()
    expect(api.getAriaLabelledBy()).toEqual(['label-b'])
    expect(api.removeAriaLabelledBy('missing-label')).toBeNull()
    expect(api.removeAriaDescribedBy('missing-description')).toBeNull()
    expect(api.addAriaLabelledBy('label-c').removeAllAriaLabelledBy()).toEqual(['label-b', 'label-c'])
    expect(api.getAssociation('ariaLabelledBy')).toBeNull()
    expect(api.addAriaDescribedBy('description-a').addAriaDescribedBy('description-b').removeAllAriaDescribedBy()).toEqual(['description-a', 'description-b'])
    expect(api.getAssociation('ariaDescribedBy')).toBeNull()

    const eventHandler = vi.fn((event: { getParameter: (name: string) => unknown }) => event.getParameter('value'))
    api.attachEventOnce('customEvent', eventHandler)
    expect((api.fireEvent('customEvent', { value: 'delivered' }) as Ui5InputBasePublicApi).getId()).toBe('managed-object-api')
    api.fireEvent('customEvent', { value: 'ignored' })
    expect(eventHandler).toHaveBeenCalledOnce()
    expect(eventHandler.mock.results[0]?.value).toBe('delivered')

    const metadata = api.getMetadata()
    expect(metadata.getAllPublicMethods().filter(name => typeof (api as unknown as Record<string, unknown>)[name] !== 'function')).toEqual([])
  })

  it('covers generic aggregation lifecycle, lookup, and update APIs', () => {
    const wrapper = mount(Ui5InputBase, { props: { id: 'generic-aggregation-api' } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi
    const first = { getId: () => 'generic-first', destroy: vi.fn() }
    const second = { getId: () => 'generic-second', destroy: vi.fn() }

    expect(api.addAggregation('customData', first).getAggregation('customData')).toEqual([first])
    expect(api.insertAggregation('customData', second, 0).indexOfAggregation('customData', first)).toBe(1)
    expect(api.indexOfAggregation('customData', second)).toBe(0)
    expect(api.removeAggregation('customData', second)).toBe(second)
    expect(api.removeAggregation('customData', 'generic-first')).toBe(first)
    expect(api.indexOfAggregation('customData', first)).toBe(-1)

    api.addAggregation('customData', first).addAggregation('customData', second)
    expect(api.removeAllAggregation('customData')).toEqual([first, second])
    expect(api.getAggregation('customData')).toEqual([])

    api.addAggregation('customData', first).addAggregation('customData', second)
    expect(api.destroyAggregation('customData').getAggregation('customData')).toBeNull()
    expect(api.getCustomData()).toEqual([])
    expect(first.destroy).toHaveBeenCalledOnce()
    expect(second.destroy).toHaveBeenCalledOnce()
    expect(api.updateAggregation('customData').refreshAggregation('customData').getId()).toBe(api.getId())
    expect(() => api.refreshAggregation('unknownAggregation')).toThrow(/Unknown aggregation/)
  })

  it('covers generated dependent and drag-drop aggregation removal and destruction APIs', () => {
    const wrapper = mount(Ui5InputBase, { props: { id: 'generated-aggregation-api' } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi
    const firstDependent = { getId: () => 'dependent-first', destroy: vi.fn() }
    const secondDependent = { getId: () => 'dependent-second', destroy: vi.fn() }

    api.addDependent(firstDependent).insertDependent(secondDependent, 0)
    expect(api.indexOfDependent(secondDependent)).toBe(0)
    expect(api.indexOfDependent(firstDependent)).toBe(1)
    expect(api.removeDependent(secondDependent)).toBe(secondDependent)
    expect(api.destroyDependents().getDependents()).toEqual([])
    expect(firstDependent.destroy).toHaveBeenCalledOnce()
    expect(secondDependent.destroy).not.toHaveBeenCalled()

    const firstConfig = { getId: () => 'config-first', destroy: vi.fn() }
    const secondConfig = { getId: () => 'config-second', destroy: vi.fn() }
    api.addDragDropConfig(firstConfig).insertDragDropConfig(secondConfig, 0)
    expect(api.indexOfDragDropConfig(secondConfig)).toBe(0)
    expect(api.indexOfDragDropConfig(firstConfig)).toBe(1)
    expect(api.removeDragDropConfig(secondConfig)).toBe(secondConfig)
    expect(api.destroyDragDropConfig().getDragDropConfig()).toEqual([])
    expect(firstConfig.destroy).toHaveBeenCalledOnce()
    expect(secondConfig.destroy).not.toHaveBeenCalled()

    api.setTooltip('Temporary tooltip')
    expect(api.destroyTooltip().getTooltip_Text()).toBeNull()
  })

  it('covers generic association clearing and Control placement/render refresh APIs', () => {
    const wrapper = mount(Ui5InputBase, { attachTo: document.body, props: { id: 'placement-api' } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi

    expect(api.addAssociation('ariaLabelledBy', 'first-label').addAssociation('ariaLabelledBy', 'second-label').getAriaLabelledBy())
      .toEqual(['first-label', 'second-label'])
    expect(api.removeAllAssociation('ariaLabelledBy')).toEqual(['first-label', 'second-label'])
    expect(api.getAssociation('ariaLabelledBy')).toBeNull()

    const host = document.createElement('div')
    host.id = 'placement-api-host'
    const before = document.createElement('span')
    const after = document.createElement('span')
    host.append(before, after)
    document.body.append(host)
    const root = api.getDomRef()
    expect(root).not.toBeNull()

    expect(api.placeAt(host.id, 'first').getId()).toBe(api.getId())
    expect(host.firstElementChild).toBe(root)
    expect(api.placeAt(host, 'last').getId()).toBe(api.getId())
    expect(host.lastElementChild).toBe(root)
    expect(api.placeAt(host, 1).getId()).toBe(api.getId())
    expect(host.children[1]).toBe(root)
    expect(api.placeAt(host, 'only').getId()).toBe(api.getId())
    expect([...host.children]).toEqual([root])
    expect(api.refreshAggregation('customData').rerender().getId()).toBe(api.getId())
    host.remove()
  })

  it('supports Control style classes, focusability, and text-selection preference', async () => {
    const wrapper = mount(Ui5InputBase, { attachTo: document.body, props: { id: 'control-api' } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi

    expect(api.isFocusable()).toBe(true)
    expect(api.addStyleClass('custom-a custom-b').hasStyleClass('custom-a custom-b')).toBe(true)
    await nextTick()
    expect(wrapper.classes()).toContain('custom-a')
    expect(wrapper.classes()).toContain('custom-b')
    api.toggleStyleClass('custom-a', false).removeStyleClass('custom-b')
    await nextTick()
    expect(api.hasStyleClass('custom-a custom-b')).toBe(false)
    expect(wrapper.classes()).not.toContain('custom-a')
    expect(wrapper.classes()).not.toContain('custom-b')

    api.allowTextSelection(false)
    const blockedSelection = new Event('selectstart', { bubbles: true, cancelable: true })
    wrapper.element.dispatchEvent(blockedSelection)
    expect(blockedSelection.defaultPrevented).toBe(true)
    api.allowTextSelection(true)
    const allowedSelection = new Event('selectstart', { bubbles: true, cancelable: true })
    wrapper.element.dispatchEvent(allowedSelection)
    expect(allowedSelection.defaultPrevented).toBe(false)

    api.setEnabled(false)
    await nextTick()
    expect(api.isFocusable()).toBe(false)
  })

  it('matches Element.isFocusable viewport and block-layer checks', () => {
    const wrapper = mount(Ui5InputBase, { attachTo: document.body, props: { id: 'focus-hit-test' } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi
    const input = api.getFocusDomRef()!
    const originalElementsFromPointDescriptor = Object.getOwnPropertyDescriptor(document, 'elementsFromPoint')

    Object.defineProperty(document, 'elementsFromPoint', { configurable: true, value: () => [input] })
    expect(api.isFocusable()).toBe(true)

    const blockLayer = document.createElement('div')
    blockLayer.className = 'sapUiBlockLayer'
    document.body.append(blockLayer)
    try {
      Object.defineProperty(document, 'elementsFromPoint', { configurable: true, value: () => [blockLayer, input] })
      expect(api.isFocusable()).toBe(false)
    }
    finally {
      blockLayer.remove()
      if (originalElementsFromPointDescriptor)
        Object.defineProperty(document, 'elementsFromPoint', originalElementsFromPointDescriptor)
      else
        Reflect.deleteProperty(document, 'elementsFromPoint')
    }
  })

  it('maps Element.data() to customData aggregation and optional data attributes', () => {
    const wrapper = mount(Ui5InputBase, { props: { id: 'custom-data-api' } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi

    expect(api.data()).toEqual({})
    expect(api.data('trackingId', 'row-42', true).data('trackingId')).toBe('row-42')
    expect(wrapper.element.getAttribute('data-trackingid')).toBe('row-42')
    expect(api.data()).toMatchObject({ trackingId: 'row-42' })
    expect(api.data({ active: true, note: 'sample' }).data()).toEqual({ trackingId: 'row-42', active: true, note: 'sample' })
    expect(api.data('trackingId', null).data('trackingId')).toBeNull()
    expect(wrapper.element.hasAttribute('data-trackingid')).toBe(false)
    expect(api.data(null).getCustomData()).toEqual([])
  })

  it('forwards native and render lifecycle callbacks to Element event delegates', async () => {
    const wrapper = mount(Ui5InputBase, { props: { id: 'event-delegate-api' } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi
    const delegateContexts: unknown[] = []
    const delegate = {
      onkeydown: vi.fn(function (this: unknown) { delegateContexts.push(this) }),
      onBeforeRendering: vi.fn(function (this: unknown) { delegateContexts.push(this) }),
      onAfterRendering: vi.fn(function (this: unknown) { delegateContexts.push(this) }),
    }
    api.addEventDelegate(delegate)
    await wrapper.get('input').trigger('keydown')
    expect(delegate.onkeydown).toHaveBeenCalledOnce()

    api.setValue('updated')
    await nextTick()
    expect(delegate.onBeforeRendering).toHaveBeenCalledOnce()
    expect(delegate.onAfterRendering).toHaveBeenCalledOnce()

    api.removeEventDelegate(delegate)
    await wrapper.get('input').trigger('keydown')
    expect(delegate.onkeydown).toHaveBeenCalledOnce()
    expect(delegateContexts[0]).toBe(delegate)
  })

  it('exposes SAP render and exit hooks and invokes render overrides during Vue updates', async () => {
    const wrapper = mount(Ui5InputBase, { props: { id: 'lifecycle-hooks-api' } })
    wrappers.push(wrapper)
    const api = (wrapper.vm as unknown as { $: { exposed: Ui5InputBasePublicApi } }).$.exposed
    const originalBeforeRender = api.onBeforeRendering
    const originalAfterRender = api.onAfterRendering
    const beforeRender = vi.fn(() => originalBeforeRender())
    const afterRender = vi.fn(() => originalAfterRender())
    const exit = vi.fn()
    const observedPhases: boolean[] = []
    const renderingDelegateContexts: unknown[] = []
    const delegate = {
      onBeforeRendering: vi.fn(function (this: unknown) {
        renderingDelegateContexts.push(this)
        observedPhases.push(api.bRenderingPhase)
      }),
      onAfterRendering: vi.fn(function (this: unknown) {
        renderingDelegateContexts.push(this)
        observedPhases.push(api.bRenderingPhase)
      }),
    }

    expect(api.onBeforeRendering).toBeTypeOf('function')
    expect(api.onAfterRendering).toBeTypeOf('function')
    expect(api.exit).toBeTypeOf('function')

    api.onBeforeRendering = beforeRender
    api.onAfterRendering = afterRender
    api.exit = exit
    api.addEventDelegate(delegate)
    api.setValue('render lifecycle')
    await nextTick()

    expect(beforeRender).toHaveBeenCalledOnce()
    expect(afterRender).toHaveBeenCalledOnce()
    expect(delegate.onBeforeRendering).toHaveBeenCalledOnce()
    expect(delegate.onAfterRendering).toHaveBeenCalledOnce()
    expect(renderingDelegateContexts).toEqual([delegate, delegate])
    expect(observedPhases).toEqual([true, false])

    wrapper.unmount()
    expect(exit).toHaveBeenCalledOnce()
  })

  it('matches SAP placeholder capability state and lets subclasses disable the native placeholder attribute', async () => {
    const wrapper = mount(Ui5InputBase, { props: { id: 'placeholder-capability', placeholder: 'Enter a value' } })
    wrappers.push(wrapper)
    const api = (wrapper.vm as unknown as { $: { exposed: Ui5InputBasePublicApi } }).$.exposed
    const input = wrapper.get('input')

    expect(api.bShowLabelAsPlaceholder).toBe(!('placeholder' in document.createElement('input')))
    expect(input.attributes('placeholder')).toBe('Enter a value')

    api.bShowLabelAsPlaceholder = true
    await nextTick()
    expect(input.attributes('placeholder')).toBeUndefined()

    api.bShowLabelAsPlaceholder = false
    await nextTick()
    expect(input.attributes('placeholder')).toBe('Enter a value')

    api.setPlaceholder('')
    await nextTick()
    expect(input.attributes('placeholder')).toBeUndefined()
  })

  it('maps Element and ManagedObject interface, settings, clone, search, and destroy methods', async () => {
    const wrapper = mount(Ui5InputBase, { attachTo: document.body, props: { id: 'element-api', value: 'source' } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi

    expect(api.isDestroyed()).toBe(false)
    expect(api.getOriginInfo('value')).toBeNull()
    expect(api.getInterface().getId()).toBe('element-api')
    expect(api.toString()).toBe('Element sap.m.InputBase#element-api')
    expect(api.applySettings({ value: 'changed', busy: true, tooltip: 'A tooltip' }).getId()).toBe('element-api')
    expect(api.getValue()).toBe('changed')
    expect(api.getBusy()).toBe(true)
    expect(api.getTooltip()).toBe('A tooltip')

    const child = { getId: () => 'nested-control' }
    api.addCustomData(child)
    expect(api.findElements()).toContain(child)
    expect(api.findAggregatedObjects()).toContain(child)

    const nestedChild = { getId: () => 'nested-value' }
    const nestedControl = {
      getId: () => 'nested-control-with-aggregation',
      getMetadata: () => ({ getAllAggregations: () => ({ dependents: { multiple: true } }) }),
      getAggregation: (name: string) => name === 'dependents' ? [nestedChild] : [],
    }
    api.addDependent(nestedControl)
    expect(api.findAggregatedObjects(true)).toEqual([child, nestedControl, nestedChild])
    expect(api.findAggregatedObjects(true, object => object === nestedChild)).toEqual([nestedChild])

    const bindingTemplateChild = { getId: () => 'binding-template-child' }
    const bindingTemplate = {
      getId: () => 'binding-template',
      getMetadata: () => ({ getAllAggregations: () => ({ dependents: { multiple: true } }) }),
      getAggregation: (name: string) => name === 'dependents' ? [bindingTemplateChild] : [],
    }
    api.bindAggregation('tooltip', { value: 'Bound tooltip' }, bindingTemplate)
    expect(api.getBindingInfo('tooltip')).toMatchObject({ template: bindingTemplate })
    expect(api.findAggregatedObjects()).not.toContain(bindingTemplate)
    expect(api.findAggregatedObjects(true, object => object === bindingTemplate || object === bindingTemplateChild, true))
      .toEqual([bindingTemplate, bindingTemplateChild])
    expect(api.findElements(true, object => object === bindingTemplate || object === bindingTemplateChild, true))
      .toEqual([bindingTemplate, bindingTemplateChild])
    api.unbindAggregation('tooltip')
    expect(api.getBindingInfo('tooltip')).toBeUndefined()

    const clone = api.clone('copy')
    expect(clone.props).toMatchObject({ id: 'element-api-copy', modelValue: 'changed' })

    const root = wrapper.element
    expect(api.destroy()).toBeUndefined()
    expect(root.isConnected).toBe(false)
    expect(api.getDomRef()).toBeNull()
    await nextTick()
    expect(api.isDestroyed()).toBe(true)
    expect(root.isConnected).toBe(false)
    expect(wrapper.find('.sapMInputBase').exists()).toBe(false)
    expect(api.destroy()).toBeUndefined()
  })

  it('matches SAP destroy timing for managed-parent and suppress-invalidate cases', async () => {
    const Host = defineComponent({
      setup(_, { expose }) {
        expose({ getId: () => 'destroy-parent', getParent: () => null })
        return () => h(Ui5InputBase, { id: 'managed-destroy-child' })
      },
    })
    const wrapper = mount(Host, { attachTo: document.body })
    wrappers.push(wrapper)
    const child = wrapper.getComponent(Ui5InputBase)
    const api = child.vm as unknown as Ui5InputBasePublicApi
    const root = child.element

    expect(api.getParent()).toMatchObject({ getId: expect.any(Function) })
    api.destroy()
    expect(root.isConnected).toBe(true)
    expect(root.id).toBe('sap-ui-destroyed-managed-destroy-child')
    expect(child.get('input').attributes('id')).toBe('sap-ui-destroyed-managed-destroy-child-inner')
    expect(api.getDomRef()).toBeNull()
    await nextTick()
    expect(root.isConnected).toBe(false)

    const suppressHost = defineComponent({
      setup(_, { expose }) {
        expose({ getId: () => 'destroy-suppress-parent', getParent: () => null })
        return () => h(Ui5InputBase, { id: 'suppressed-destroy-child' })
      },
    })
    const suppressWrapper = mount(suppressHost, { attachTo: document.body })
    wrappers.push(suppressWrapper)
    const suppressChild = suppressWrapper.getComponent(Ui5InputBase)
    const suppressApi = suppressChild.vm as unknown as Ui5InputBasePublicApi
    const suppressRoot = suppressChild.element

    expect(suppressApi.destroy(true)).toBeUndefined()
    expect(suppressRoot.isConnected).toBe(false)
  })

  it('binds values both ways to named reactive JSON models and relative object contexts', async () => {
    const model = reactive({ Products: [{ Name: 'Keyboard' }] })
    const apiRef = shallowRef<Ui5InputBasePublicApi>()
    const Host = defineComponent({
      setup() {
        provideUi5Models({ sales: model })
        return () => h(Ui5InputBase, { id: 'bound-name', ref: apiRef, modelValue: 'Initial' })
      },
    })
    const wrapper = mount(Host)
    wrappers.push(wrapper)
    const api = apiRef.value!

    api.bindObject({ model: 'sales', path: '/Products/0' })
    expect(api.getObjectBinding('sales')?.getPath?.()).toBe('/Products/0')
    expect(api.getBindingContextPath('sales')).toBe('/Products/0')
    expect(api.getObjectBinding('sales')?.getObject?.()).toEqual({ Name: 'Keyboard' })
    api.bindProperty('value', { model: 'sales', path: 'Name' })
    expect(api.getValue()).toBe('Keyboard')
    expect(api.getBindingInfo('value')).toMatchObject({ model: 'sales', path: 'Name' })
    expect(api.getBinding('value')?.getPath?.()).toBe('Name')
    expect(api.getBinding('value')?.getValue?.()).toBe('Keyboard')
    expect(api.isBound('value')).toBe(true)
    expect(api.isBound()).toBe(false)

    const input = wrapper.get('input')
    ;(input.element as HTMLInputElement).value = 'Mouse'
    await input.trigger('input')
    expect(model.Products[0]?.Name).toBe('Mouse')

    model.Products[0]!.Name = 'Monitor'
    await nextTick()
    expect(api.getValue()).toBe('Monitor')

    expect(api.unbindProperty('value')).toBeTruthy()
    expect(api.isBound('value')).toBe(false)
    expect(api.getValue()).toBe('')
    api.unbindElement('sales')
    expect(api.getObjectBinding('sales')).toBeUndefined()
    api.bindContext({ model: 'sales', path: '/Products/0' })
    expect(api.getObjectBinding('sales')?.getPath?.()).toBe('/Products/0')
    api.unbindContext('sales')
    expect(api.getObjectBinding('sales')).toBeUndefined()
  })

  it('supports static and formatted one-way bindings and alt-type aggregation bindings', async () => {
    const model = reactive({ Help: 'Choose a product' })
    const apiRef = shallowRef<Ui5InputBasePublicApi>()
    const Host = defineComponent({
      setup() {
        provideUi5Models({ default: model })
        return () => h(Ui5InputBase, { id: 'formatted-binding', ref: apiRef })
      },
    })
    const wrapper = mount(Host)
    wrappers.push(wrapper)
    const api = apiRef.value!

    api.bindProperty('value', { value: 'Static value' })
    expect(api.getValue()).toBe('Static value')
    api.bindAggregation('tooltip', { path: '/Help', formatter: value => `Hint: ${value}` })
    api.bindProperty('placeholder', { path: '/Help', mode: 'OneTime' })
    await nextTick()
    expect(api.getTooltip_Text()).toBe('Hint: Choose a product')
    expect(wrapper.get('input').attributes('placeholder')).toBe('Choose a product')
    model.Help = 'Select an item'
    await nextTick()
    expect(api.getTooltip_Text()).toBe('Hint: Select an item')
    expect(wrapper.get('input').attributes('placeholder')).toBe('Choose a product')
    expect(api.unbindAggregation('tooltip')).toBeTruthy()
    expect(api.getTooltip_Text()).toBeNull()
  })

  it('adapts native SAP-style property and context bindings with cleanup', async () => {
    let boundValue: unknown = 'Initial'
    const changeHandlers = new Set<() => void>()
    const propertyBinding = {
      getValue: () => boundValue,
      setValue: vi.fn((value: unknown) => {
        boundValue = value
        changeHandlers.forEach(handler => handler())
      }),
      attachChange: vi.fn((handler: () => void) => changeHandlers.add(handler)),
      detachChange: vi.fn((handler: () => void) => changeHandlers.delete(handler)),
      destroy: vi.fn(),
    }
    const boundObject = {
      getPath: () => '/Products/0',
      getObject: (path = '') => path ? ({ Name: 'Keyboard' } as Record<string, unknown>)[path] : { Name: 'Keyboard' },
    }
    const model = {
      bindProperty: vi.fn(() => propertyBinding),
      bindContext: vi.fn(() => ({
        getBoundContext: () => boundObject,
        attachChange: vi.fn(),
        destroy: vi.fn(),
      })),
    }
    const apiRef = shallowRef<Ui5InputBasePublicApi>()
    const Host = defineComponent({
      setup() {
        provideUi5Models({ sales: model })
        return () => h(Ui5InputBase, { id: 'native-binding', ref: apiRef })
      },
    })
    const wrapper = mount(Host)
    wrappers.push(wrapper)
    const api = apiRef.value!

    api.bindObject({ model: 'sales', path: '/Products/0' })
    api.bindProperty('value', { model: 'sales', path: 'Name', parameters: { $$groupId: '$auto' } })
    expect(api.getValue()).toBe('Initial')
    expect(model.bindProperty).toHaveBeenCalledWith('Name', boundObject, { $$groupId: '$auto' })

    api.setValue('Mouse')
    expect(propertyBinding.setValue).toHaveBeenCalledWith('Mouse')
    boundValue = 'Monitor'
    changeHandlers.forEach(handler => handler())
    expect(api.getValue()).toBe('Monitor')

    const objectBinding = api.getObjectBinding('sales')
    expect(objectBinding?.getObject?.()).toEqual({ Name: 'Keyboard' })
    expect(api.getElementBinding('sales')).toBe(objectBinding)
    api.unbindProperty('value')
    expect(propertyBinding.detachChange).toHaveBeenCalled()
    expect(propertyBinding.destroy).toHaveBeenCalledOnce()
    api.unbindObject('sales')
  })

  it('maps target-specific OData messages to value state on a bound input', async () => {
    const model = createODataV4Model({
      serviceUrl: 'https://example.test/odata',
      csrfToken: 'test-token',
      updateGroupId: '$direct',
      fetch: async () => new Response(null, {
        status: 204,
        headers: {
          'sap-messages': JSON.stringify([
            { code: 'DUPLICATE_NAME', message: 'A product with this name already exists', target: 'Name', numericSeverity: 4 },
          ]),
        },
      }),
    })
    const context = new ODataContext('/Products(1)', { ID: 1, Name: 'Keyboard' })
    const apiRef = shallowRef<Ui5InputBasePublicApi>()
    const Host = defineComponent({
      setup() {
        provideUi5Models({ sales: model }).setBindingContext(context, 'sales')
        return () => h(Ui5InputBase, { id: 'odata-name', ref: apiRef })
      },
    })
    const wrapper = mount(Host)
    wrappers.push(wrapper)
    const api = apiRef.value!

    api.bindProperty('value', { model: 'sales', path: 'Name' })
    expect(api.getValue()).toBe('Keyboard')
    const binding = api.getBinding('value') as ODataPropertyBinding<string>

    await binding.setValue('Mouse')
    await nextTick()

    expect(api.getValue()).toBe('Mouse')
    expect(api.getValueState()).toBe('Error')
    expect(api.getValueStateText()).toBe('A product with this name already exists')
    expect(wrapper.get('input').attributes('aria-invalid')).toBe('true')
    expect(wrapper.get('.sapMInputBaseContentWrapper').classes()).toContain('sapMInputBaseContentWrapperError')
    await wrapper.get('input').trigger('focus')
    await nextTick()
    expect(document.body.querySelector('.sapMValueStateMessageError')?.textContent).toContain('A product with this name already exists')

    model.clearMessages('/Products(1)/Name')
    await nextTick()
    expect(api.getValueState()).toBe('None')
    expect(api.getValueStateText()).toBe('')
    expect(wrapper.get('input').attributes('aria-invalid')).toBeUndefined()
    expect(wrapper.get('.sapMInputBaseContentWrapper').classes()).not.toContain('sapMInputBaseContentWrapperError')
    expect(document.body.querySelector('.sapMValueStateMessageError')).toBeNull()
    api.unbindProperty('value')
  })

  it('uses OData property types to render and parse input values', async () => {
    const requests: Array<{ method?: string, body?: BodyInit | null }> = []
    const model = createODataV4Model({
      serviceUrl: 'https://example.test/odata',
      updateGroupId: '$direct',
      csrfToken: 'test-token',
      fetch: async (_input, init = {}) => {
        requests.push({ method: init.method, body: init.body })
        return new Response(null, { status: 204 })
      },
    })
    const context = new ODataContext('/Products(1)', { ID: 1, Count: 3 })
    const apiRef = shallowRef<Ui5InputBasePublicApi>()
    const Host = defineComponent({
      setup() {
        provideUi5Models({ sales: model }).setBindingContext(context, 'sales')
        return () => h(Ui5InputBase, { id: 'typed-odata-count', ref: apiRef })
      },
    })
    const wrapper = mount(Host)
    wrappers.push(wrapper)
    const api = apiRef.value!

    api.bindProperty('value', {
      model: 'sales',
      path: 'Count',
      mode: 'TwoWay',
      type: {
        formatValue: value => `${value} items`,
        parseValue: value => Number(String(value).replace(/ items$/, '')),
        validateValue: (value) => {
          if (!Number.isInteger(Number(value)))
            throw new Error('Enter a whole item count')
        },
      },
    })
    expect(api.getValue()).toBe('3 items')

    const input = wrapper.get('input')
    ;(input.element as HTMLInputElement).value = '6 items'
    await input.trigger('input')
    await vi.waitFor(() => expect(context.getProperty('Count')).toBe(6))
    await vi.waitFor(() => expect(requests).toHaveLength(1))
    expect(requests).toEqual([{ method: 'PATCH', body: JSON.stringify({ Count: 6 }) }])
    expect(api.getBinding('value')?.getValue?.()).toBe(6)

    api.unbindProperty('value')
  })

  it('maps the full property and association API to Vue state with chainable setters', async () => {
    const wrapper = mount(Ui5InputBase, { props: { id: 'api-field' } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi

    expect(api.getWidth()).toBe('')
    expect(api.getEnabled()).toBe(true)
    expect(api.getValueState()).toBe('None')
    expect(api.getName()).toBe('')
    expect(api.getPlaceholder()).toBe('')
    expect(api.getEditable()).toBe(true)
    expect(api.getValueStateText()).toBe('')
    expect(api.getFormattedValueStateText()).toBeNull()
    expect(api.getShowValueStateMessage()).toBe(true)
    expect(api.getTextAlign()).toBe('Initial')
    expect(api.getTextDirection()).toBe('Inherit')
    expect(api.getRequired()).toBe(false)
    expect(api.getAriaLabelledBy()).toEqual([])
    expect(api.getAriaDescribedBy()).toEqual([])

    const chain = api.setWidth('18rem')
    expect(chain.getWidth()).toBe('18rem')
    chain.setName('product-name')
    expect(chain.getName()).toBe('product-name')
    api.setPlaceholder('Enter a product')
    api.setTextAlign('End')
    api.setTextDirection('RTL')
    api.setRequired(true)
    api.setValueState('Warning')
    api.setValueStateText('Review this value')
    api.setFormattedValueStateText('Formatted help')
    api.setShowValueStateMessage(false)
    api.setEnabled(false)
    api.setEditable(false)
    api.addAriaLabelledBy('field-label')
    api.addAriaDescribedBy('field-help')
    await nextTick()

    expect(api.getWidth()).toBe('18rem')
    expect(api.getName()).toBe('product-name')
    expect(api.getPlaceholder()).toBe('Enter a product')
    expect(api.getTextAlign()).toBe('End')
    expect(api.getTextDirection()).toBe('RTL')
    expect(api.getRequired()).toBe(true)
    expect(api.getValueState()).toBe('Warning')
    expect(api.getValueStateText()).toBe('Review this value')
    expect(api.getFormattedValueStateText()).toBe('Formatted help')
    expect(api.getShowValueStateMessage()).toBe(false)
    expect(api.getEnabled()).toBe(false)
    expect(api.getEditable()).toBe(false)
    expect(api.getAriaLabelledBy()).toEqual(['field-label'])
    expect(api.getAriaDescribedBy()).toEqual(['field-help'])

    expect(wrapper.get('input').attributes('name')).toBe('product-name')
    expect(wrapper.get('input').attributes('placeholder')).toBe('Enter a product')
    expect(wrapper.get('input').attributes('dir')).toBe('rtl')
    expect(wrapper.get('input').attributes('aria-required')).toBe('true')
    expect(wrapper.get('input').attributes('disabled')).toBeDefined()
    expect(wrapper.get('input').attributes('readonly')).toBeDefined()
    expect(wrapper.get('.sapMInputBaseContentWrapper').classes()).not.toContain('sapMInputBaseContentWrapperWarning')
    api.setEnabled(true)
    api.setEditable(true)
    await nextTick()
    expect(wrapper.get('.sapMInputBaseContentWrapper').classes()).toContain('sapMInputBaseContentWrapperWarning')

    expect(api.removeAriaLabelledBy('field-label')).toBe('field-label')
    expect(api.removeAriaDescribedBy('field-help')).toBe('field-help')
    api.addAriaLabelledBy('one')
    api.addAriaLabelledBy('two')
    api.addAriaDescribedBy('one-help')
    api.removeAllAriaLabelledBy()
    api.removeAllAriaDescribedBy()
    api.destroyFormattedValueStateText()
    await nextTick()
    expect(api.getAriaLabelledBy()).toEqual([])
    expect(api.getAriaDescribedBy()).toEqual([])
    expect(api.getFormattedValueStateText()).toBeNull()
    expect(wrapper.emitted('propertyChange')?.length).toBeGreaterThanOrEqual(18)

    api.setValue(null as unknown as string)
    api.setWidth(null)
    api.setName(null)
    api.setPlaceholder(null)
    api.setValueStateText(null)
    expect(api.getValue()).toBe('')
    expect(api.getProperty('value')).toBe('')
    expect(api.getWidth()).toBe('')
    expect(api.getName()).toBe('')
    expect(api.getPlaceholder()).toBe('')
    expect(api.getValueStateText()).toBe('')
  })

  it('implements inherited Control properties, delayed busy state, tooltip, and field groups', async () => {
    const wrapper = mount(Ui5InputBase, {
      attachTo: document.body,
      props: { id: 'control-api' },
      slots: { beginIcon: () => h(Ui5InputBase, { id: 'nested-control', fieldGroupIds: ['product', 'inventory'] }) },
    })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi

    expect(api.getVisible()).toBe(true)
    expect(api.getBusy()).toBe(false)
    expect(api.isBusy()).toBe(false)
    expect(api.getBusyIndicatorDelay()).toBe(1000)
    expect(api.getBusyIndicatorSize()).toBe('Medium')
    expect(api.getBlocked()).toBe(false)
    expect(api.getFieldGroupIds()).toEqual([])
    expect(api.getTooltip_AsString()).toBe('')
    expect(api.getTooltip_Text()).toBeNull()

    api.setVisible(false)
    await nextTick()
    const invisiblePlaceholder = wrapper.get('#sap-ui-invisible-control-api')
    expect(invisiblePlaceholder.element.tagName).toBe('SPAN')
    expect(invisiblePlaceholder.classes()).toContain('sapUiHiddenPlaceholder')
    expect(invisiblePlaceholder.attributes()).toMatchObject({
      'data-sap-ui': 'sap-ui-invisible-control-api',
      'aria-hidden': 'true',
    })
    expect(document.getElementById('control-api')).toBeNull()
    expect(api.getDomRef()).toBeNull()
    expect(api.getDomRef('inner')).toBeNull()
    expect(api.getFocusDomRef()).toBeNull()
    expect(wrapper.find('#control-api').exists()).toBe(false)
    api.setVisible(true)
    await nextTick()
    expect(api.getDomRef()).toBe(wrapper.get('#control-api').element)
    api.setBusyIndicatorSize('Large')
    api.setBusyIndicatorDelay(0)
    api.setBusy(true)
    vi.useFakeTimers()
    await nextTick()
    await vi.advanceTimersByTimeAsync(0)
    expect(api.getBusy()).toBe(true)
    expect(api.isBusy()).toBe(true)
    expect(wrapper.get('[role="progressbar"]').classes()).toContain('sapUiLocalBusyIndicatorSizeBig')
    expect(wrapper.get('.sapUiLocalBusyIndicatorAnimation').classes()).toContain('sapUiLocalBusyIndicatorAnimStandard')
    expect(wrapper.attributes('aria-busy')).toBe('true')

    api.setBusy(false)
    api.setTooltip('Product identifier')
    api.setBlocked(true)
    api.setFieldGroupIds(['product', 'inventory'])
    await nextTick()
    expect(wrapper.find('[role="progressbar"]').exists()).toBe(false)
    expect(wrapper.attributes('title')).toBe('Product identifier')
    expect(wrapper.find('.ui5-input-base-blocker').exists()).toBe(true)
    expect(api.getTooltip_Text()).toBe('Product identifier')
    expect(api.getTooltip_AsString()).toBe('Product identifier')
    expect(api.getFieldGroupIds()).toEqual(['product', 'inventory'])
    expect(api.checkFieldGroupIds()).toBe(true)
    expect(api.checkFieldGroupIds('product,inventory')).toBe(true)
    expect(api.checkFieldGroupIds(['product', 'missing'])).toBe(false)
    expect(api.getControlsByFieldGroupId().map(control => control.getId())).toEqual(['nested-control'])
    expect(api.getControlsByFieldGroupId('inventory')[0]?.getDomRef().id).toBe('nested-control')
    expect(api.getControlsByFieldGroup(['missing'])).toEqual([])

    api.triggerValidateFieldGroup(['product'])
    expect(wrapper.emitted('validateFieldGroup')?.[0]).toEqual([['product']])

    const enterValidation = vi.fn()
    api.attachValidateFieldGroup(enterValidation)
    const input = wrapper.get('input')
    await input.trigger('keydown', { key: 'Enter' })
    expect(enterValidation).not.toHaveBeenCalled()
    await input.trigger('keyup', { key: 'Enter', ctrlKey: true })
    expect(enterValidation).not.toHaveBeenCalled()
    await input.trigger('keyup', { key: 'Enter' })
    expect(enterValidation).toHaveBeenCalledOnce()
    expect(enterValidation.mock.calls[0]?.[0].getParameter('fieldGroupIds')).toEqual(['product', 'inventory'])
    await input.trigger('keyup', { key: 'Enter', metaKey: true })
    expect(enterValidation).toHaveBeenCalledTimes(2)
    expect(wrapper.emitted('propertyChange')?.length).toBeGreaterThanOrEqual(8)
  })

  it('omits an empty tooltip from the DOM without removing described-by associations', async () => {
    const wrapper = mount(Ui5InputBase, {
      attachTo: document.body,
      props: { id: 'empty-tooltip', ariaDescribedBy: ['external-help'] },
    })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi

    api.setTooltip('Product identifier')
    await nextTick()
    expect(wrapper.attributes('title')).toBe('Product identifier')

    api.setTooltip('')
    await nextTick()
    expect(wrapper.attributes('title')).toBeUndefined()
    expect(wrapper.get('input').attributes('aria-describedby')).toBe('external-help')
  })

  it('inherits named and default JSON or OData model objects through Vue setup context', async () => {
    const defaultModel = { kind: 'json', data: { quantity: 12 } }
    const salesModel = { kind: 'odata-v4', serviceUrl: '/odata/v4/sales/' }
    const localModel = { kind: 'odata-v2', serviceUrl: '/odata/v2/legacy/' }
    const inputRef = shallowRef<Ui5InputBasePublicApi>()
    const contextRef = shallowRef<Ui5ModelContext>()
    const salesModelRef = shallowRef<ComputedRef<Ui5ModelInstance | undefined>>()
    const Consumer = defineComponent({
      setup() {
        salesModelRef.value = useUi5Model('sales')
        return () => h(Ui5InputBase, { id: 'model-field', ref: inputRef })
      },
    })
    const Host = defineComponent({
      setup() {
        contextRef.value = provideUi5Models({ default: defaultModel, sales: salesModel })
        return () => h(Consumer)
      },
    })
    const wrapper = mount(Host)
    wrappers.push(wrapper)
    await nextTick()
    const api = inputRef.value!

    expect(api.getModel()).toBe(defaultModel)
    expect(api.getModel('default')).toBe(defaultModel)
    expect(api.getModel('sales')).toBe(salesModel)
    expect(salesModelRef.value?.value).toBe(salesModel)
    expect(api.hasModel()).toBe(true)
    expect(api.hasModel('sales')).toBe(true)
    expect(api.hasModel('missing')).toBe(false)
    expect(api.getOwnModels().size).toBe(0)

    const productContext = { getPath: () => '/Products/0', getObject: () => ({ Name: 'Keyboard' }) }
    contextRef.value!.setBindingContext(productContext, 'sales')
    expect(api.getBindingContext('sales')).toBe(productContext)
    expect(api.getBindingContextPath('sales')).toBe('/Products/0')
    expect(api.getObjectBinding('sales')).toBeUndefined()

    const replacedParentModel = { kind: 'odata-v4', serviceUrl: '/odata/v4/replaced/' }
    contextRef.value!.setModel(replacedParentModel, 'sales')
    await nextTick()
    expect(salesModelRef.value?.value).toBe(replacedParentModel)
    contextRef.value!.setModel(salesModel, 'sales')

    api.setModel(localModel, 'sales')
    api.setModel({ kind: 'component-json' }, 'component')
    expect(api.getModel('sales')).toBe(localModel)
    expect(api.getOwnModels().size).toBe(2)
    api.setModel(null, 'sales')
    expect(api.getModel('sales')).toBe(salesModel)
    expect(api.getOwnModels().size).toBe(1)
    contextRef.value!.setBindingContext(null, 'sales')
    expect(api.getBindingContext('sales')).toBeNull()
  })

  it('keeps focused user text when preferUserInteraction is enabled', async () => {
    const wrapper = mount(Ui5InputBase, { props: { modelValue: 'Initial' } })
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi
    api.setPreferUserInteraction(true)

    await wrapper.get('input').trigger('focus')
    await wrapper.get('input').setValue('Typed by user')
    await wrapper.setProps({ modelValue: 'Updated remotely' })
    await nextTick()

    expect((wrapper.get('input').element as HTMLInputElement).value).toBe('Typed by user')
  })

  it('preserves non-empty focused text against a bound JSON model update when preferred', async () => {
    const model = reactive({ Name: 'Initial' })
    const apiRef = shallowRef<Ui5InputBasePublicApi>()
    const Host = defineComponent({
      setup() {
        provideUi5Models({ sales: model })
        return () => h(Ui5InputBase, { id: 'prefer-bound-value', ref: apiRef })
      },
    })
    const wrapper = mount(Host, { attachTo: document.body })
    wrappers.push(wrapper)
    const api = apiRef.value!
    api.bindProperty('value', { model: 'sales', path: '/Name' })
    api.setPreferUserInteraction(true)
    const input = wrapper.get('input')
    ;(input.element as HTMLInputElement).focus()
    await input.setValue('Typed by user')

    expect(model.Name).toBe('Typed by user')
    model.Name = 'Updated remotely'
    await nextTick()

    expect((input.element as HTMLInputElement).value).toBe('Typed by user')
    await input.trigger('blur')
    await nextTick()
    expect(model.Name).toBe('Typed by user')
    expect(api.getValue()).toBe('Typed by user')
  })

  it('selects a bound value arriving into an empty focused field when preferred', async () => {
    const model = reactive({ Name: '' })
    const apiRef = shallowRef<Ui5InputBasePublicApi>()
    const Host = defineComponent({
      setup() {
        provideUi5Models({ sales: model })
        return () => h(Ui5InputBase, { id: 'prefer-empty-bound-value', ref: apiRef })
      },
    })
    const wrapper = mount(Host, { attachTo: document.body })
    wrappers.push(wrapper)
    const api = apiRef.value!
    api.bindProperty('value', { model: 'sales', path: '/Name' })
    api.setPreferUserInteraction(true)
    const input = wrapper.get('input').element as HTMLInputElement
    input.focus()

    model.Name = 'Updated remotely'
    await nextTick()
    await nextTick()

    expect(input.value).toBe('Updated remotely')
    expect(input.selectionStart).toBe(0)
    expect(input.selectionEnd).toBe('Updated remotely'.length)
  })

  it('honors read-only, disabled, information, and hidden-message states', async () => {
    const wrapper = mount(Ui5InputBase, {
      props: { id: 'note', enabled: false, editable: false, valueState: 'Information', valueStateText: 'Hint', showValueStateMessage: false },
    })
    wrappers.push(wrapper)

    expect(wrapper.classes()).toContain('sapMInputBaseDisabled')
    expect(wrapper.classes()).toContain('sapMInputBaseReadonly')
    expect(wrapper.get('input').attributes('disabled')).toBeDefined()
    expect(wrapper.get('input').attributes('readonly')).toBeDefined()
    expect(wrapper.get('input').attributes('aria-describedby')).toBeUndefined()
    expect(wrapper.find('.sapMValueStateMessage').exists()).toBe(false)

    await wrapper.setProps({ enabled: true, editable: true, showValueStateMessage: true })
    await wrapper.get('input').trigger('focus')
    await nextTick()
    expect(wrapper.get('input').attributes('aria-describedby')).toBe('note-message-sr')
    expect(document.body.querySelector('.sapMValueStateMessageInformation')?.textContent).toBe('Hint')
  })

  it('maps success to its SAP classes without a popup and warning to its message popup', async () => {
    const wrapper = mount(Ui5InputBase, { props: { valueState: 'Success', valueStateText: 'Valid' } })
    wrappers.push(wrapper)

    expect(wrapper.classes()).toContain('sapMInputBaseState')
    expect(wrapper.get('.sapMInputBaseContentWrapper').classes()).toContain('sapMInputBaseContentWrapperSuccess')
    await wrapper.get('input').trigger('focus')
    await nextTick()
    expect(document.body.querySelector('.sapMValueStateMessage')).toBeNull()

    await wrapper.setProps({ valueState: 'Warning', valueStateText: 'Check this value.' })
    await nextTick()
    expect(wrapper.get('.sapMInputBaseContentWrapper').classes()).toContain('sapMInputBaseContentWrapperWarning')
    expect(document.body.querySelector('.sapMValueStateMessageWarning')?.textContent).toBe('Check this value.')
  })

  it('returns SAP accessibility info for empty, required, disabled, and read-only fields', async () => {
    const wrapper = mount(Ui5InputBase)
    wrappers.push(wrapper)
    const api = wrapper.vm as unknown as Ui5InputBasePublicApi

    expect(api.getAccessibilityInfo()).toEqual({
      role: 'textbox',
      type: 'Input',
      description: 'Empty',
      focusable: true,
      enabled: true,
      editable: true,
    })

    await wrapper.setProps({ modelValue: 'Account 42', required: true })
    expect(api.getAccessibilityInfo().description).toBe('Account 42   Required')

    await wrapper.setProps({ enabled: false })
    expect(api.getAccessibilityInfo()).toMatchObject({ focusable: false, enabled: false, editable: false })

    await wrapper.setProps({ enabled: true, editable: false })
    expect(api.getAccessibilityInfo()).toMatchObject({ focusable: true, enabled: true, editable: false })
  })

  it('uses the SAP F8 value-state shortcut to focus the first formatted message link', async () => {
    const wrapper = mount(Ui5Input, {
      attachTo: document.body,
      props: { id: 'value-state-link-shortcut', valueState: 'Error', valueStateText: 'Review this value' },
      slots: {
        formattedValueStateText: () => h('span', [
          h('a', { href: '#help' }, 'Open help'),
          h('a', { href: '#details' }, 'Open details'),
        ]),
      },
    })
    wrappers.push(wrapper)
    const input = wrapper.get('input')
    await input.trigger('focus')
    await nextTick()

    const links = document.querySelectorAll<HTMLAnchorElement>('#value-state-link-shortcut-message a')
    expect(links).toHaveLength(2)
    input.element.dispatchEvent(new KeyboardEvent('keydown', {
      key: 'F8',
      ctrlKey: true,
      altKey: true,
      bubbles: true,
      cancelable: true,
    }))
    await nextTick()

    expect(document.activeElement).toBe(links[0])
    expect(document.getElementById('value-state-link-shortcut-message')).not.toBeNull()
  })
})
