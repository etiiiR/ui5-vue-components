import type { Ui5PullToRefreshEvent, Ui5PullToRefreshEventBase, Ui5PullToRefreshPublicApi, Ui5PullToRefreshValidateFieldGroupEvent } from '../../packages/ui5-vue/src/ui5PullToRefresh'
import { provideUi5Models } from '@ui5-vue/core/ui5ModelContext'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { Ui5CustomData } from '../../packages/ui5-vue/src/ui5CustomData'
import Ui5Page from '../../packages/ui5-vue/src/Ui5Page.vue'
import Ui5PullToRefresh from '../../packages/ui5-vue/src/Ui5PullToRefresh.vue'
import { ui5PullToRefreshMetadata } from '../../packages/ui5-vue/src/ui5PullToRefreshMetadata'
import Ui5ScrollContainer from '../../packages/ui5-vue/src/Ui5ScrollContainer.vue'

function mountTouchPullToRefresh() {
  const scroller = document.createElement('div')
  scroller.className = 'sapMScrollCont'
  scroller.style.overflowY = 'auto'
  Object.defineProperty(scroller, 'scrollTop', { configurable: true, writable: true, value: 0 })
  document.body.append(scroller)
  const wrapper = mount(Ui5PullToRefresh, { attachTo: scroller, props: { touchMode: true } })
  Object.defineProperty(wrapper.element, 'offsetHeight', { configurable: true, value: 60 })
  wrapper.element.style.marginTop = '-60px'
  return { wrapper, scroller }
}

describe('sap.m.PullToRefresh', () => {
  it('implements inherited Control busy properties and delayed busy rendering', async () => {
    vi.useFakeTimers()
    const wrapper = mount(Ui5PullToRefresh, { props: { busy: true, busyIndicatorDelay: 300, busyIndicatorSize: 'Small' } })
    const api = wrapper.vm as unknown as Ui5PullToRefreshPublicApi

    try {
      expect(api.getBusy()).toBe(true)
      expect(api.isBusy()).toBe(true)
      expect(api.getBusyIndicatorDelay()).toBe(300)
      expect(api.getBusyIndicatorSize()).toBe('Small')
      expect(api.getMetadata().getProperty('busy')?.defaultValue).toBe(false)
      expect(api.getMetadata().getProperty('busyIndicatorDelay')?.defaultValue).toBe(1000)
      expect(api.getMetadata().getProperty('busyIndicatorSize')?.since).toBe('1.54')
      expect(wrapper.find(':scope > .sapUiLocalBusyIndicator').exists()).toBe(false)

      await vi.advanceTimersByTimeAsync(299)
      await wrapper.vm.$nextTick()
      expect(wrapper.find(':scope > .sapUiLocalBusyIndicator').exists()).toBe(false)

      await vi.advanceTimersByTimeAsync(1)
      await wrapper.vm.$nextTick()
      expect(wrapper.classes()).toContain('sapUiLocalBusy')
      expect(wrapper.attributes('aria-busy')).toBe('true')
      expect(wrapper.get(':scope > .sapUiLocalBusyIndicator').attributes('aria-label')).toBe('Busy')
      expect(wrapper.get(':scope > .sapUiLocalBusyIndicator').classes()).not.toContain('sapUiBlockLayer')

      api.setBusy(false).setBusyIndicatorSize('Medium')
      await wrapper.vm.$nextTick()
      expect(wrapper.classes()).not.toContain('sapUiLocalBusy')
      expect(wrapper.attributes('aria-busy')).toBeUndefined()
      expect(wrapper.find(':scope > .sapUiLocalBusyIndicator').exists()).toBe(false)
      expect(wrapper.emitted('update:busy')).toEqual([[false]])
      expect(wrapper.emitted('update:busyIndicatorSize')).toEqual([['Medium']])
    }
    finally {
      wrapper.unmount()
      vi.useRealTimers()
    }
  })

  it('preserves null defaults in generated string property getters', () => {
    const wrapper = mount(Ui5PullToRefresh)
    const api = wrapper.vm as unknown as Ui5PullToRefreshPublicApi

    expect(api.getProperty('description')).toBe('')
    expect(api.getDescription()).toBe('')
    expect(api.getProperty('customIcon')).toBe('')
    expect(api.getCustomIcon()).toBe('')

    api.setDescription('Updated')
    api.setCustomIcon('/refresh.svg')
    expect(api.getDescription()).toBe('Updated')
    expect(api.getCustomIcon()).toBe('/refresh.svg')
    wrapper.unmount()
  })

  it('renders the non-touch SAP structure and description', () => {
    const wrapper = mount(Ui5PullToRefresh, { props: { id: 'refresh', touchMode: false, description: 'Updated at 13:00' } })

    expect(wrapper.classes()).toContain('sapMPullDownNontouch')
    expect(wrapper.attributes('role')).toBe('button')
    expect(wrapper.attributes('aria-keyshortcuts')).toBe('F5')
    expect(wrapper.get('.sapMPullDownInfo').text()).toBe('Updated at 13:00')
    expect(wrapper.get('.sapMPullDownText').text()).toBe('Refresh')
  })

  it('uses localized UI5 messages for touch instructions, release, and loading', async () => {
    const documentElement = document.documentElement
    const previousLanguage = documentElement.lang
    documentElement.lang = 'de'
    const wrapper = mount(Ui5PullToRefresh, { props: { touchMode: true, description: 'Aktualisiert' } })

    try {
      expect(wrapper.get('.sapMPullDownText').text()).toBe('Zum Aktualisieren ziehen')
      await wrapper.trigger('keydown', { key: ' ' })
      expect(wrapper.get('.sapMPullDownText').text()).toBe('Zum Aktualisieren loslassen')
      await wrapper.trigger('keyup', { key: ' ' })
      expect(wrapper.get('.sapMPullDownText').text()).toBe('Ladevorgang läuft...')
      expect(wrapper.get('.sapMPullDownInfo').text()).toBe('Daten werden geladen')
    }
    finally {
      wrapper.unmount()
      documentElement.lang = previousLanguage
    }
  })

  it('fires refresh from mouse and keyboard and enters the loading state', async () => {
    const wrapper = mount(Ui5PullToRefresh, { props: { touchMode: false } })
    const api = wrapper.vm as unknown as Ui5PullToRefreshPublicApi

    await wrapper.trigger('click')
    expect(wrapper.emitted('refresh')).toHaveLength(1)
    expect(wrapper.classes()).toContain('sapMLoading')
    expect(wrapper.find('.sapMBusyIndicator .sapUiLocalBusyIndicator').exists()).toBe(true)
    expect(wrapper.get('.sapMPullDownInfo').text()).toBe('')
    api.hide()
    await wrapper.vm.$nextTick()
    await wrapper.trigger('keydown', { key: 'F5' })
    expect(wrapper.emitted('refresh')).toHaveLength(2)
  })

  it('fires the Space refresh on keyup and suppresses F5 refresh in touch mode', async () => {
    const desktop = mount(Ui5PullToRefresh, { props: { touchMode: false } })
    await desktop.trigger('keydown', { key: ' ' })
    expect(desktop.emitted('refresh')).toBeUndefined()
    expect(desktop.classes()).toContain('sapMFlip')
    await desktop.trigger('keydown', { key: 'Enter' })
    expect(desktop.emitted('refresh')).toBeUndefined()
    await desktop.trigger('keydown', { key: 'Shift' })
    expect(desktop.classes()).not.toContain('sapMFlip')
    await desktop.trigger('keydown', { key: 'Enter' })
    expect(desktop.emitted('refresh')).toHaveLength(1)
    expect(desktop.classes()).toContain('sapMLoading')
    await desktop.trigger('keyup', { key: ' ' })
    expect(desktop.emitted('refresh')).toHaveLength(1)
    await desktop.trigger('keydown', { key: ' ' })
    expect(desktop.classes()).not.toContain('sapMFlip')
    expect(desktop.emitted('refresh')).toHaveLength(1)

    const touch = mount(Ui5PullToRefresh, { props: { touchMode: true } })
    const event = new KeyboardEvent('keydown', { key: 'F5', bubbles: true, cancelable: true })
    touch.element.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(true)
    expect(touch.emitted('refresh')).toBeUndefined()
    expect(touch.classes()).not.toContain('sapMLoading')
    desktop.unmount()
    touch.unmount()
  })

  it('supports the release and loading touch states', async () => {
    const { wrapper, scroller } = mountTouchPullToRefresh()
    await wrapper.trigger('touchstart', { touches: [{ pageX: 0, pageY: 20 }] })
    await wrapper.trigger('touchmove', { touches: [{ pageX: 0, pageY: 90 }] })
    expect(wrapper.classes()).toContain('sapMFlip')
    await wrapper.trigger('touchend')
    expect(wrapper.emitted('refresh')).toHaveLength(1)
    expect(wrapper.classes()).toContain('sapMLoading')
    expect(wrapper.element.style.marginTop).toBe('')
    wrapper.unmount()
    scroller.remove()
  })

  it('cancels an interrupted pull and ignores pulls while loading', async () => {
    const { wrapper, scroller } = mountTouchPullToRefresh()

    await wrapper.trigger('touchstart', { touches: [{ pageX: 0, pageY: 20 }] })
    await wrapper.trigger('touchmove', { touches: [{ pageX: 0, pageY: 40 }] })
    await wrapper.trigger('touchcancel')
    expect(wrapper.classes()).not.toContain('sapMFlip')
    expect(wrapper.classes()).not.toContain('sapMLoading')
    expect(wrapper.emitted('refresh')).toBeUndefined()

    await wrapper.trigger('touchstart', { touches: [{ pageX: 0, pageY: 20 }] })
    await wrapper.trigger('touchmove', { touches: [{ pageX: 0, pageY: 100 }] })
    await wrapper.trigger('touchcancel')
    expect(wrapper.emitted('refresh')).toHaveLength(1)
    expect(wrapper.classes()).toContain('sapMLoading')

    const api = wrapper.vm as unknown as Ui5PullToRefreshPublicApi
    api.hide()
    scroller.scrollTop = 12
    await wrapper.trigger('touchstart', { touches: [{ pageX: 0, pageY: 20 }] })
    await wrapper.trigger('touchmove', { touches: [{ pageX: 0, pageY: 100 }] })
    await wrapper.trigger('touchend')
    expect(wrapper.classes()).not.toContain('sapMFlip')
    expect(wrapper.emitted('refresh')).toHaveLength(1)

    scroller.scrollTop = 0
    await wrapper.trigger('touchstart', { touches: [{ pageX: 0, pageY: 20 }] })
    await wrapper.trigger('touchmove', { touches: [{ pageX: 0, pageY: 100 }] })
    await wrapper.trigger('touchend')
    expect(wrapper.classes()).toContain('sapMLoading')
    expect(wrapper.emitted('refresh')).toHaveLength(2)

    await wrapper.trigger('touchstart', { touches: [{ pageX: 0, pageY: 20 }] })
    await wrapper.trigger('touchmove', { touches: [{ pageX: 0, pageY: 100 }] })
    await wrapper.trigger('touchend')
    expect(wrapper.classes()).toContain('sapMLoading')
    expect(wrapper.emitted('refresh')).toHaveLength(2)
    wrapper.unmount()
    scroller.remove()
  })

  it('integrates with the native scrolling element in Ui5ScrollContainer', async () => {
    const wrapper = mount(Ui5ScrollContainer, {
      attachTo: document.body,
      props: { height: '12rem', horizontal: false, vertical: true },
      slots: { default: () => h(Ui5PullToRefresh, { id: 'scroll-refresh', touchMode: true }) },
    })
    const scrollElement = wrapper.get('.sapMScrollCont')
    const pullToRefresh = wrapper.getComponent(Ui5PullToRefresh)
    const root = pullToRefresh.element as HTMLElement
    Object.defineProperty(root, 'offsetHeight', { configurable: true, value: 60 })
    root.style.marginTop = '-60px'

    expect(scrollElement.element.contains(root)).toBe(true)
    expect(root.style.marginTop).toBe('-60px')
    await scrollElement.trigger('touchstart', { touches: [{ pageX: 0, pageY: 0 }] })
    await scrollElement.trigger('touchmove', { touches: [{ pageX: 0, pageY: 61 }] })
    expect(root.style.marginTop).toBe('1px')
    await scrollElement.trigger('touchend')
    expect(root.classList).toContain('sapMLoading')
    expect(root.style.marginTop).toBe('')
    wrapper.unmount()
  })

  it('integrates with the native scrolling section in Ui5Page', async () => {
    const wrapper = mount(Ui5Page, {
      attachTo: document.body,
      props: { enableScrolling: true, showHeader: false, showFooter: false },
      slots: { default: () => h(Ui5PullToRefresh, { id: 'page-refresh', touchMode: true }) },
    })
    const scrollElement = wrapper.get('.sapMPageEnableScrolling')
    const pullToRefresh = wrapper.getComponent(Ui5PullToRefresh)
    const root = pullToRefresh.element as HTMLElement
    Object.defineProperty(root, 'offsetHeight', { configurable: true, value: 60 })
    root.style.marginTop = '-60px'

    await scrollElement.trigger('touchstart', { touches: [{ pageX: 0, pageY: 0 }] })
    await scrollElement.trigger('touchmove', { touches: [{ pageX: 0, pageY: 61 }] })
    expect(root.classList).toContain('sapMFlip')
    await scrollElement.trigger('touchend')
    expect(pullToRefresh.emitted('refresh')).toHaveLength(1)
    expect(root.classList).toContain('sapMLoading')
    wrapper.unmount()
  })

  it('exposes property setters, hide, visibility and metadata', async () => {
    const wrapper = mount(Ui5PullToRefresh, { props: { id: 'api-refresh' } })
    const api = wrapper.vm as unknown as Ui5PullToRefreshPublicApi

    api.setDescription('Changed').setShowIcon(true).setCustomIcon('/custom.svg')
    await wrapper.vm.$nextTick()
    expect(api.getDescription()).toBe('Changed')
    expect(wrapper.get('.sapMPullDownCIImg').attributes('src')).toBe('/custom.svg')
    expect(api.hide()).toBeUndefined()
    api.setVisible(false)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('#api-refresh').exists()).toBe(false)
    expect(api.getMetadata()).toBe(ui5PullToRefreshMetadata)
    expect(ui5PullToRefreshMetadata.getEvent('refresh')).toBeDefined()
  })

  it('applies inherited style classes to the SAP root and preserves control state classes', async () => {
    const wrapper = mount(Ui5PullToRefresh, { props: { touchMode: true } })
    const api = wrapper.vm as unknown as Ui5PullToRefreshPublicApi

    api.addStyleClass('custom-one custom-two')
    expect(api.hasStyleClass('custom-one custom-two')).toBe(true)
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMPullDown', 'sapMPullDownTouch', 'custom-one', 'custom-two']))
    expect(api.toggleStyleClass('custom-one', false).hasStyleClass('custom-one')).toBe(false)
    api.removeStyleClass('custom-two')
    expect(wrapper.classes()).not.toContain('custom-two')
    expect(wrapper.classes()).toContain('sapMPullDownTouch')
    wrapper.unmount()
  })

  it('attaches inherited browser events to the current root and detaches the exact listener', async () => {
    const wrapper = mount(Ui5PullToRefresh, { props: { id: 'browser-event-refresh' } })
    const api = wrapper.vm as unknown as Ui5PullToRefreshPublicApi
    const listener = { name: 'listener' }
    const handler = vi.fn(function (this: typeof listener, _event: Event) {
      expect(this).toBe(listener)
    })
    expect(api.attachBrowserEvent('click focus', handler, listener).getId()).toBe(api.getId())

    const visibleRoot = wrapper.get('#browser-event-refresh').element
    visibleRoot.dispatchEvent(new Event('click'))
    expect(handler).toHaveBeenCalledTimes(1)

    api.setVisible(false)
    await wrapper.vm.$nextTick()
    wrapper.get('#sap-ui-invisible-browser-event-refresh').element.dispatchEvent(new Event('focus'))
    expect(handler).toHaveBeenCalledTimes(2)

    api.setVisible(true)
    await wrapper.vm.$nextTick()
    wrapper.get('#browser-event-refresh').element.dispatchEvent(new Event('click'))
    expect(handler).toHaveBeenCalledTimes(3)

    api.detachBrowserEvent('click focus', handler, {})
    wrapper.get('#browser-event-refresh').element.dispatchEvent(new Event('click'))
    expect(handler).toHaveBeenCalledTimes(4)
    api.detachBrowserEvent('click focus', handler, listener)
    wrapper.get('#browser-event-refresh').element.dispatchEvent(new Event('click'))
    expect(handler).toHaveBeenCalledTimes(4)
    wrapper.unmount()
  })

  it('runs inherited event delegates for DOM events and render lifecycle', async () => {
    const wrapper = mount(Ui5PullToRefresh, { props: { id: 'event-delegate-refresh' } })
    const api = wrapper.vm as unknown as Ui5PullToRefreshPublicApi
    const listener = { name: 'delegate-listener' }
    const calls: string[] = []
    const delegate = {
      onkeydown(this: typeof listener) { calls.push(`${this.name}:keydown`) },
      onBeforeRendering(this: typeof listener) { calls.push(`${this.name}:before`) },
      onAfterRendering(this: typeof listener) { calls.push(`${this.name}:after`) },
    }
    expect(api.addEventDelegate(delegate, listener).getId()).toBe(api.getId())
    wrapper.get('#event-delegate-refresh').element.dispatchEvent(new KeyboardEvent('keydown', { key: 'x' }))
    expect(calls).toEqual(['delegate-listener:keydown'])

    api.setVisible(false)
    await wrapper.vm.$nextTick()
    expect(calls).toEqual(['delegate-listener:keydown', 'delegate-listener:before', 'delegate-listener:after'])
    wrapper.get('#sap-ui-invisible-event-delegate-refresh').element.dispatchEvent(new KeyboardEvent('keydown', { key: 'x' }))
    expect(calls.at(-1)).toBe('delegate-listener:keydown')

    api.setVisible(true)
    await wrapper.vm.$nextTick()
    wrapper.get('#event-delegate-refresh').element.dispatchEvent(new KeyboardEvent('keydown', { key: 'x' }))
    expect(calls.at(-1)).toBe('delegate-listener:keydown')

    api.removeEventDelegate(delegate)
    const callsAfterRemoval = calls.length
    api.setVisible(false)
    await wrapper.vm.$nextTick()
    wrapper.get('#sap-ui-invisible-event-delegate-refresh').element.dispatchEvent(new KeyboardEvent('keydown', { key: 'x' }))
    expect(calls).toHaveLength(callsAfterRemoval)
    wrapper.unmount()
  })

  it('exposes the Control label target and nearest managed parent', () => {
    const standalone = mount(Ui5PullToRefresh, { props: { id: 'standalone-refresh' } })
    const standaloneApi = standalone.vm as unknown as Ui5PullToRefreshPublicApi
    expect(standaloneApi.getIdForLabel()).toBe('standalone-refresh')
    expect(standaloneApi.getParent()).toBeNull()
    standalone.unmount()

    const parent = mount(Ui5ScrollContainer, {
      slots: { default: () => h(Ui5PullToRefresh, { id: 'nested-refresh', touchMode: true }) },
    })
    const nested = parent.getComponent(Ui5PullToRefresh).vm as unknown as Ui5PullToRefreshPublicApi
    expect((nested.getParent() as { getMetadata: () => { getName: () => string } }).getMetadata().getName()).toBe('sap.m.ScrollContainer')
    parent.unmount()
  })

  it('matches Control field-group membership, validation events and focus-leave behavior', async () => {
    const wrapper = mount(Ui5PullToRefresh, { attachTo: document.body, props: { touchMode: false, fieldGroupIds: ['contact', 'address'] } })
    const api = wrapper.vm as unknown as Ui5PullToRefreshPublicApi
    const data = { source: 'test' }
    const listener = { name: 'listener' }
    const received: unknown[] = []
    const handler = function (this: unknown, event: Ui5PullToRefreshValidateFieldGroupEvent, eventData?: unknown) {
      received.push([this, event.getParameter('fieldGroupIds'), eventData])
    }

    expect(api.getFieldGroupIds()).toEqual(['contact', 'address'])
    expect(api.checkFieldGroupIds()).toBe(true)
    expect(api.checkFieldGroupIds('contact,address')).toBe(true)
    expect(api.checkFieldGroupIds('contact, address')).toBe(false)
    expect(api.checkFieldGroupIds([])).toBe(true)
    expect(api.getControlsByFieldGroupId()).toEqual([])
    api.attachValidateFieldGroup(data, handler, listener)
    api.triggerValidateFieldGroup(['address'])
    expect(received).toEqual([[listener, ['address'], data]])
    api.detachValidateFieldGroup(handler, listener)
    api.triggerValidateFieldGroup(['contact'])
    expect(received).toHaveLength(1)

    api.setFieldGroupIds(['contact', 'address'])
    expect(wrapper.emitted('update:fieldGroupIds')).toBeUndefined()
    api.setFieldGroupIds(['contact'])
    expect(api.getFieldGroupIds()).toEqual(['contact'])
    expect(wrapper.emitted('update:fieldGroupIds')).toEqual([[['contact']]])

    const nextControl = document.createElement('button')
    nextControl.dataset.ui5FieldGroupIds = 'contact'
    document.body.append(nextControl)
    wrapper.element.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: nextControl }))
    expect(wrapper.emitted('validateFieldGroup')?.at(-1)).toEqual([['contact']])
    await wrapper.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('validateFieldGroup')?.at(-1)).toEqual([['contact']])
    expect(wrapper.emitted('refresh')).toHaveLength(1)
    nextControl.remove()
    wrapper.unmount()
  })

  it('manages inherited CustomData and serializes only eligible writeToDom values', async () => {
    const custom = new Ui5CustomData({ id: 'custom-refresh-data', key: 'team-name', value: 'Aster', writeToDom: true })
    const wrapper = mount(Ui5PullToRefresh, { props: { customData: [custom] } })
    const api = wrapper.vm as unknown as Ui5PullToRefreshPublicApi

    expect(api.getMetadata().getAggregation('customData')?.multiple).toBe(true)
    for (const method of ['getCustomData', 'addCustomData', 'insertCustomData', 'indexOfCustomData', 'removeCustomData', 'removeAllCustomData', 'destroyCustomData'])
      expect(typeof (api as unknown as Record<string, unknown>)[method]).toBe('function')
    expect(api.getCustomData()).toEqual([custom])
    expect(api.indexOfCustomData(custom)).toBe(0)
    expect(api.indexOfCustomData('custom-refresh-data')).toBe(0)
    expect(custom.getParent()).toBeDefined()
    expect(wrapper.attributes('data-team-name')).toBe('Aster')
    expect(api.data('team-name')).toBe('Aster')

    api.data('order-id', '4711', true).data('sap-ui-private', 'hidden', true)
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('data-order-id')).toBe('4711')
    expect(wrapper.attributes('data-sap-ui-private')).toBeUndefined()
    expect(api.data()).toMatchObject({ 'team-name': 'Aster', 'order-id': '4711', 'sap-ui-private': 'hidden' })

    const inserted = new Ui5CustomData({ id: 'inserted-refresh-data', key: 'region', value: 'eu' })
    api.insertCustomData(inserted, 0)
    expect(api.getCustomData()).toHaveLength(4)
    expect(api.getCustomData().map(item => item.getId())).toContain('inserted-refresh-data')
    expect(api.removeCustomData('inserted-refresh-data')).toBe(inserted)
    expect(inserted.getParent()).toBeNull()
    api.data('team-name', null)
    expect(api.getCustomData().some(item => item.getKey() === 'team-name')).toBe(false)
    wrapper.unmount()
  })

  it('inherits and overrides named model and binding-context APIs', () => {
    const model = { kind: 'OData V4 model' }
    const context = { getPath: () => '/Products/7' }
    const wrapper = mount(defineComponent({
      setup() {
        provideUi5Models({ sales: model }).setBindingContext(context, 'sales')
        return () => h(Ui5PullToRefresh)
      },
    }))
    const api = wrapper.findComponent(Ui5PullToRefresh).vm as unknown as Ui5PullToRefreshPublicApi

    expect(api.getModel('sales')).toBe(model)
    expect(api.hasModel('sales')).toBe(true)
    expect(api.getOwnModels().has('sales')).toBe(false)
    expect(api.getBindingContext('sales')).toBe(context)
    expect(api.getBindingContextPath('sales')).toBe('/Products/7')
    api.setModel({ local: true }, 'sales')
    expect(api.getOwnModels().get('sales')).toEqual({ local: true })
    expect(api.setBindingContext(null, 'sales').getBindingContext('sales')).toBeNull()
    expect(api.setBindingContext(undefined, 'sales').getBindingContext('sales')).toBe(context)
    wrapper.unmount()
  })

  it('suppresses unchanged managed-property updates', async () => {
    const wrapper = mount(Ui5PullToRefresh)
    const api = wrapper.vm as unknown as Ui5PullToRefreshPublicApi
    const properties = ['description', 'showIcon', 'customIcon', 'iconDensityAware', 'visible'] as const

    for (const property of properties)
      api.setProperty(property, api.getProperty(property))

    for (const property of properties)
      expect(wrapper.emitted(`update:${property}`)).toBeUndefined()

    api.setShowIcon(true)
    api.setShowIcon(true)
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:showIcon')).toEqual([[true]])
    wrapper.unmount()
  })

  it('loads density-aware custom icons with SAP Image fallback behavior', async () => {
    const original = Object.getOwnPropertyDescriptor(window, 'devicePixelRatio')
    Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: 1.5 })
    try {
      const wrapper = mount(Ui5PullToRefresh, { props: { showIcon: true, customIcon: '/icons/refresh.png', iconDensityAware: true } })
      const image = wrapper.get('img.sapMPullDownCIImg')

      expect(image.attributes('src')).toBe('/icons/refresh@1.5.png')
      await image.trigger('error')
      expect(wrapper.get('img.sapMPullDownCIImg').attributes('src')).toBe('/icons/refresh@2.png')
      await wrapper.get('img.sapMPullDownCIImg').trigger('error')
      expect(wrapper.get('img.sapMPullDownCIImg').attributes('src')).toBe('/icons/refresh.png')

      wrapper.unmount()
    }
    finally {
      if (original)
        Object.defineProperty(window, 'devicePixelRatio', original)
      else
        Reflect.deleteProperty(window, 'devicePixelRatio')
    }
  })

  it('exposes the inherited focus DOM ref and accessibility information', async () => {
    const wrapper = mount(Ui5PullToRefresh, { attachTo: document.body, props: { id: 'refresh-accessibility', touchMode: false, description: 'Updated at 13:00', tooltip: 'Refresh list' } })
    const api = wrapper.vm as unknown as Ui5PullToRefreshPublicApi

    expect(api.getFocusDomRef()).toBe(wrapper.element)
    expect(api.getAccessibilityInfo()).toEqual({
      role: 'button',
      description: 'Refresh. Updated at 13:00. Refresh list',
      focusable: true,
      enabled: true,
      type: 'Pull To Refresh',
    })
    const originalElementsFromPoint = Object.getOwnPropertyDescriptor(document, 'elementsFromPoint')
    const elementsFromPoint = vi.fn(() => [wrapper.element])
    Object.defineProperty(document, 'elementsFromPoint', { configurable: true, value: elementsFromPoint })
    vi.spyOn(wrapper.element, 'getBoundingClientRect').mockReturnValue({ x: 10, y: 10, left: 10, top: 10, right: 100, bottom: 50, width: 90, height: 40, toJSON: () => ({}) } as DOMRect)
    Object.defineProperty(wrapper.element, 'offsetWidth', { configurable: true, value: 90 })
    Object.defineProperty(wrapper.element, 'offsetHeight', { configurable: true, value: 40 })
    expect(api.isFocusable()).toBe(true)
    const blockLayer = document.createElement('div')
    blockLayer.className = 'sapUiBlockLayer'
    elementsFromPoint.mockReturnValue([blockLayer, wrapper.element])
    expect(api.isFocusable()).toBe(false)
    elementsFromPoint.mockReturnValue([wrapper.element])
    expect(api.focus()).toBeUndefined()
    expect(document.activeElement).toBe(wrapper.element)

    expect(api.allowTextSelection(false).getId()).toBe(api.getId())
    const parentSelectStart = vi.fn()
    document.body.addEventListener('selectstart', parentSelectStart)
    const blockedSelection = new Event('selectstart', { bubbles: true, cancelable: true })
    wrapper.element.dispatchEvent(blockedSelection)
    expect(blockedSelection.defaultPrevented).toBe(true)
    expect(parentSelectStart).not.toHaveBeenCalled()
    api.allowTextSelection(true)
    const allowedSelection = new Event('selectstart', { bubbles: true, cancelable: true })
    wrapper.element.dispatchEvent(allowedSelection)
    expect(allowedSelection.defaultPrevented).toBe(false)
    expect(parentSelectStart).toHaveBeenCalledTimes(1)
    document.body.removeEventListener('selectstart', parentSelectStart)

    api.setVisible(false)
    await wrapper.vm.$nextTick()
    expect(api.getFocusDomRef()).toBeNull()
    expect(api.isFocusable()).toBe(false)
    expect(api.getAccessibilityInfo().focusable).toBe(false)
    expect(api.getAccessibilityInfo().enabled).toBe(false)
    const placeholder = wrapper.get('#sap-ui-invisible-refresh-accessibility')
    expect(placeholder.attributes('data-sap-ui')).toBe('sap-ui-invisible-refresh-accessibility')
    expect(placeholder.attributes('aria-hidden')).toBe('true')
    expect(placeholder.classes()).toContain('sapUiHiddenPlaceholder')
    expect(api.getDomRef()).toBe(placeholder.element)

    api.setVisible(true)
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()).toBe(wrapper.element)
    if (originalElementsFromPoint)
      Object.defineProperty(document, 'elementsFromPoint', originalElementsFromPoint)
    else
      Reflect.deleteProperty(document, 'elementsFromPoint')
    wrapper.unmount()
  })

  it('exposes interface identity and the Vue destruction lifecycle', () => {
    const wrapper = mount(Ui5PullToRefresh)
    const api = wrapper.vm as unknown as Ui5PullToRefreshPublicApi

    expect(api.getInterface().getId()).toBe(api.getId())
    expect(api.isDestroyed()).toBe(false)
    wrapper.unmount()
    expect(api.isDestroyed()).toBe(true)
  })

  it('implements the inherited tooltip aggregation and convenience APIs', async () => {
    const wrapper = mount(Ui5PullToRefresh, { props: { id: 'tooltip-refresh', tooltip: 'Refresh the list' } })
    const api = wrapper.vm as unknown as Ui5PullToRefreshPublicApi

    expect(api.getTooltip()).toBe('Refresh the list')
    expect(api.getTooltip_AsString()).toBe('Refresh the list')
    expect(api.getTooltip_Text()).toBe('Refresh the list')
    expect(api.getAggregation('tooltip')).toBe('Refresh the list')
    expect(wrapper.attributes('title')).toBe('Refresh the list')

    api.setAggregation('tooltip', 'Reload data')
    await wrapper.vm.$nextTick()
    expect(api.getTooltip()).toBe('Reload data')
    expect(wrapper.attributes('title')).toBe('Reload data')
    expect(wrapper.emitted('update:tooltip')).toEqual([['Reload data']])

    const tooltipControl = { getText: () => 'Rich tooltip', destroy: vi.fn() }
    api.setTooltip(tooltipControl)
    await wrapper.vm.$nextTick()
    expect(api.getTooltip()).toBe(tooltipControl)
    expect(api.getTooltip_AsString()).toBeUndefined()
    expect(api.getTooltip_Text()).toBe('Rich tooltip')
    expect(api.getAggregation('tooltip')).toBe(tooltipControl)
    expect(wrapper.attributes('title')).toBeUndefined()
    expect(wrapper.emitted('update:tooltip')).toEqual([['Reload data'], [tooltipControl]])

    api.destroyTooltip()
    expect(tooltipControl.destroy).toHaveBeenCalledOnce()
    expect(api.getTooltip()).toBeNull()
    expect(api.getTooltip_AsString()).toBeUndefined()
    expect(api.getTooltip_Text()).toBeNull()
    wrapper.unmount()
  })

  it('implements the UI5 refresh event API with data, listener context, parameters and detaching', () => {
    const wrapper = mount(Ui5PullToRefresh)
    const api = wrapper.vm as unknown as Ui5PullToRefreshPublicApi
    const listener = { id: 'refresh-listener' }
    const data = { origin: 'test' }
    const received: unknown[] = []
    const handler = function (this: unknown, event: Ui5PullToRefreshEvent, eventData?: unknown) {
      received.push(this, event, eventData)
    }

    const result = api.attachRefresh(data, handler, listener).fireRefresh()
    expect(result.getId()).toBe(api.getId())
    expect(wrapper.classes()).not.toContain('sapMLoading')
    expect(received[0]).toBe(listener)
    expect(received[1]).toMatchObject({
      type: 'refresh',
      parameters: {},
      getId: expect.any(Function),
      getSource: expect.any(Function),
      getParameter: expect.any(Function),
      getParameters: expect.any(Function),
    })
    const event = received[1] as Ui5PullToRefreshEvent
    expect(event.getId()).toBe('refresh')
    expect(event.target.getId()).toBe(api.getId())
    expect(event.getSource().getId()).toBe(api.getId())
    expect(event.getParameter('anything')).toBeUndefined()
    expect(event.getParameters()).toBe(event.parameters)
    expect(Object.isFrozen(event.parameters)).toBe(true)
    expect(received[2]).toBe(data)
    expect(wrapper.emitted('refresh')).toHaveLength(1)

    expect(api.detachRefresh(handler, listener).getId()).toBe(api.getId())
    api.fireRefresh()
    expect(received).toHaveLength(3)
    expect(wrapper.emitted('refresh')).toHaveLength(2)
  })

  it('implements inherited EventProvider registration, once, cancellation and preventDefault APIs', () => {
    const wrapper = mount(Ui5PullToRefresh)
    const api = wrapper.vm as unknown as Ui5PullToRefreshPublicApi
    const listener = { id: 'generic-listener' }
    const data = { origin: 'generic' }
    const received: unknown[] = []
    const handler = function (this: unknown, event: Ui5PullToRefreshEventBase, eventData?: unknown) {
      received.push([this, event.getId(), event.getParameter('value'), eventData])
      event.preventDefault()
    }

    expect(api.getMetadata().getAllPublicMethods()).toEqual(expect.arrayContaining(['attachEvent', 'attachEventOnce', 'detachEvent', 'fireEvent']))
    expect(api.attachEvent('generic', data, handler, listener).getId()).toBe(api.getId())
    expect(api.hasListeners('generic')).toBe(true)
    expect(api.fireEvent('generic', { value: 7 }, true)).toBe(false)
    expect(received).toEqual([[listener, 'generic', 7, data]])
    expect(api.detachEvent('generic', handler, listener).hasListeners('generic')).toBe(false)

    const onceHandler = vi.fn()
    api.attachEventOnce('one-shot', onceHandler)
    expect(api.hasListeners('one-shot')).toBe(true)
    api.fireEvent('one-shot')
    api.fireEvent('one-shot')
    expect(onceHandler).toHaveBeenCalledOnce()
    expect(api.hasListeners('one-shot')).toBe(false)

    const removableOnce = vi.fn()
    api.attachEventOnce('removed-once', removableOnce)
    api.detachEvent('removed-once', removableOnce)
    api.fireEvent('removed-once')
    expect(removableOnce).not.toHaveBeenCalled()

    api.fireEvent('refresh')
    expect(wrapper.emitted('refresh')).toHaveLength(1)
    expect(wrapper.classes()).not.toContain('sapMLoading')
    wrapper.unmount()
  })

  it('implements inherited ManagedObject validation and model-context events', () => {
    const wrapper = mount(Ui5PullToRefresh)
    const api = wrapper.vm as unknown as Ui5PullToRefreshPublicApi
    const listener = { id: 'managed-event-listener' }
    const data = { origin: 'managed-object' }
    const received: unknown[] = []
    const validationHandler = function (this: unknown, event: Ui5PullToRefreshEventBase, eventData?: unknown) {
      received.push([this, event.getId(), event.getParameter('message'), eventData])
    }

    expect(api.getMetadata().getAllPublicMethods()).toEqual(expect.arrayContaining([
      'attachFormatError',
      'attachParseError',
      'attachValidationError',
      'attachValidationSuccess',
      'attachModelContextChange',
      'fireFormatError',
      'fireParseError',
      'fireValidationError',
      'fireValidationSuccess',
      'fireModelContextChange',
    ]))
    expect(api.attachValidationError(data, validationHandler, listener).getId()).toBe(api.getId())
    api.fireValidationError({ message: 'Invalid value' })
    expect(received).toEqual([[listener, 'validationError', 'Invalid value', data]])
    expect(wrapper.emitted('validationError')?.[0]?.[0]).toMatchObject({ type: 'validationError' })
    api.detachValidationError(validationHandler, listener)
    api.fireValidationError({ message: 'Ignored' })
    expect(received).toHaveLength(1)

    const contextChanges = vi.fn()
    api.attachModelContextChange(contextChanges)
    const model = {}
    api.setModel(model)
    api.setModel(model)
    const context = { getPath: () => '/refresh' }
    api.setBindingContext(context)
    api.setBindingContext(context)
    api.setModel(null)
    expect(contextChanges).toHaveBeenCalledTimes(3)
    expect(wrapper.emitted('modelContextChange')).toHaveLength(3)
    api.detachModelContextChange(contextChanges)
    wrapper.unmount()
  })
})

describe('sap.m.PullToRefresh renderer parity', () => {
  it('renders the -T/-I ids, F5 described-by invisible text and the always-present busy indicator', () => {
    const wrapper = mount(Ui5PullToRefresh, { props: { id: 'ptr', tooltip: 'Reload list', description: 'Last updated' } })
    expect(wrapper.find('#ptr-T').classes()).toContain('sapMPullDownText')
    expect(wrapper.get('#ptr-I').text()).toBe('Last updated')
    expect(wrapper.attributes('aria-describedby')).toBe('ptr-F5 ptr-tooltip')
    expect(wrapper.get('#ptr-F5').text()).toBe('Press F5 to Refresh')
    expect(wrapper.get('#ptr-tooltip').text()).toBe('Reload list')
    expect(wrapper.attributes('aria-label')).toBeUndefined()
    expect(wrapper.find('.sapMPullDownBusy .sapMBusyIndicator').exists()).toBe(true)
  })
})
