import type { Ui5ModelBindingContext } from '@ui5-vue/core/ui5ModelContext'
import type { Ui5IllustratedMessagePublicApi } from '../../packages/ui5-vue/src/ui5IllustratedMessage'
import { provideUi5Models } from '@ui5-vue/core/ui5ModelContext'
import { flushPromises, mount } from '@vue/test-utils'
import { afterAll, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, isVNode, nextTick } from 'vue'
import { Ui5CustomData } from '../../packages/ui5-vue/src/ui5CustomData'
import Ui5IllustratedMessage from '../../packages/ui5-vue/src/Ui5IllustratedMessage.vue'
import { ui5IllustratedMessageMetadata } from '../../packages/ui5-vue/src/ui5IllustratedMessageMetadata'

describe('ui5 illustrated message', () => {
  afterAll(() => {
    document.getElementById('sap-ui-illustration-pool')?.remove()
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('supports inherited Control visibility and SAP hidden placeholder rendering', async () => {
    const wrapper = mount(Ui5IllustratedMessage, { props: { id: 'hidden-message', visible: false, title: 'No rows' } })
    const api = wrapper.vm as unknown as Ui5IllustratedMessagePublicApi

    expect(api.getVisible()).toBe(false)
    expect(api.getProperty('visible')).toBe(false)
    expect(api.getDomRef()).toBeNull()
    expect(wrapper.get('.sapUiHiddenPlaceholder').attributes('data-sap-ui')).toBe('sap-ui-invisible-hidden-message')
    expect(wrapper.find('.sapMIllustratedMessage').exists()).toBe(false)

    api.setVisible(true)
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()).toBe(wrapper.element)
    expect(wrapper.get('.sapMTitle').text().replace(/\u00A0/g, ' ')).toBe('No rows')
    expect(wrapper.emitted('update:visible')).toEqual([[true]])

    api.setProperty('visible', false)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapMIllustratedMessage').exists()).toBe(false)
    expect(wrapper.emitted('update:visible')).toEqual([[true], [false]])
  })

  it('attaches inherited browser events to the current rendered root', async () => {
    const wrapper = mount(Ui5IllustratedMessage, { props: { id: 'browser-event-message', illustrationSize: 'Spot' } })
    const api = wrapper.vm as unknown as Ui5IllustratedMessagePublicApi
    const listener = { name: 'listener' }
    const calls: Array<{ context: unknown, type: string }> = []
    const handler = function (this: unknown, event: Event) {
      calls.push({ context: this, type: event.type })
    }

    expect(api.attachBrowserEvent('click.metrics keydown.metrics', handler, listener).getId()).toBe('browser-event-message')
    wrapper.element.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    wrapper.element.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true }))
    expect(calls).toEqual([{ context: listener, type: 'click' }, { context: listener, type: 'keydown' }])

    api.setVisible(false)
    await wrapper.vm.$nextTick()
    api.setVisible(true)
    await wrapper.vm.$nextTick()
    wrapper.element.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(calls).toHaveLength(3)

    expect(api.detachBrowserEvent('click.metrics keydown.metrics', handler, listener).getId()).toBe('browser-event-message')
    wrapper.element.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    wrapper.element.dispatchEvent(new KeyboardEvent('keydown', { bubbles: true }))
    expect(calls).toHaveLength(3)
    wrapper.unmount()
  })

  it('places the rendered root at UI5 insertion positions', async () => {
    const target = document.createElement('div')
    target.id = 'illustrated-message-target'
    target.innerHTML = '<span id="before"></span><span id="after"></span>'
    document.body.append(target)
    const wrapper = mount(Ui5IllustratedMessage, { props: { id: 'placed-message', illustrationSize: 'Spot' } })
    const api = wrapper.vm as unknown as Ui5IllustratedMessagePublicApi

    expect(api.placeAt(target, 1).getId()).toBe('placed-message')
    await wrapper.vm.$nextTick()
    expect([...target.children].map(child => child.id)).toEqual(['before', 'placed-message', 'after'])

    target.insertAdjacentHTML('beforeend', '<span id="remove-me"></span>')
    api.placeAt(target.id, 'only')
    await wrapper.vm.$nextTick()
    expect([...target.children].map(child => child.id)).toEqual(['placed-message'])

    wrapper.unmount()
    target.remove()
  })

  it('places into a UI5 control content aggregation when the target is a control', () => {
    const wrapper = mount(Ui5IllustratedMessage, { props: { id: 'placed-in-control' } })
    const api = wrapper.vm as unknown as Ui5IllustratedMessagePublicApi
    const container = {
      getMetadata: () => ({ getAggregation: () => ({ multiple: true, type: 'sap.ui.core.Control' }) }),
      addContent: vi.fn(),
      insertContent: vi.fn(),
      removeAllContent: vi.fn(),
    }

    expect(api.placeAt(container, 'first').getId()).toBe(api.getId())
    expect(container.insertContent.mock.calls[0]?.[0]?.getId()).toBe(api.getId())
    expect(container.insertContent.mock.calls[0]?.[1]).toBe(0)
    api.placeAt(container, 3)
    expect(container.insertContent.mock.calls[1]?.[0]?.getId()).toBe(api.getId())
    expect(container.insertContent.mock.calls[1]?.[1]).toBe(3)
    api.placeAt(container, 'only')
    expect(container.removeAllContent).toHaveBeenCalledOnce()
    expect(container.addContent.mock.calls[0]?.[0]?.getId()).toBe(api.getId())
    api.placeAt(container)
    expect(container.addContent).toHaveBeenCalledTimes(2)

    wrapper.unmount()
  })

  it('applies inherited and control settings through metadata mutators', async () => {
    const wrapper = mount(Ui5IllustratedMessage, { props: { id: 'settings-message', illustrationSize: 'Spot' } })
    const api = wrapper.vm as unknown as Ui5IllustratedMessagePublicApi
    const content = h('button', 'Action')
    const formatError = vi.fn()

    expect(api.applySettings({
      title: 'Configured title',
      description: 'Configured description',
      illustrationAriaLabelledBy: ['external-label'],
      additionalContent: [content],
      formatError,
    }).getId()).toBe('settings-message')
    api.fireFormatError()
    await wrapper.vm.$nextTick()

    expect(api.getTitle()).toBe('Configured title')
    expect(api.getDescription()).toBe('Configured description')
    expect(api.getIllustrationAriaLabelledBy()).toEqual(['external-label'])
    expect(api.getAdditionalContent()).toEqual([content])
    expect(formatError).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('resolves simple binding expressions and scoped formatters in settings', () => {
    const model = {
      bindProperty: vi.fn((path: string) => ({
        getValue: () => path === '/title' ? 'Model title' : 'Model description',
        attachChange: vi.fn(),
        detachChange: vi.fn(),
        destroy: vi.fn(),
      })),
      bindList: vi.fn(() => ({
        getLength: () => 0,
        getContexts: () => [],
        attachChange: vi.fn(),
        detachChange: vi.fn(),
        destroy: vi.fn(),
      })),
      getProperty: (path: string) => path === '/title' ? 'Model title' : 'Model description',
    }
    const scope = {
      formatDescription(this: unknown, value: unknown) {
        expect(this).toBe(scope)
        return `Formatted ${String(value)}`
      },
    }
    const wrapper = mount(Ui5IllustratedMessage)
    const api = wrapper.vm as unknown as Ui5IllustratedMessagePublicApi

    api.setModel(model).applySettings({
      title: '{/title}',
      description: { path: '/description', formatter: '.formatDescription' },
      additionalContent: { path: '/tasks', factory: () => h('button', 'Task') },
      objectBindings: '/record',
    }, scope)

    expect(api.getBindingInfo('title')).toMatchObject({ path: '/title' })
    expect(api.getBindingInfo('description')).toMatchObject({ path: '/description' })
    expect(api.getBindingInfo('additionalContent')).toMatchObject({ path: '/tasks' })
    expect(api.getTitle()).toBe('Model title')
    expect(api.getDescription()).toBe('Formatted Model description')
    expect(api.getBindingContextPath()).toBe('/record')
    expect(api.getObjectBinding()).toBeDefined()
    wrapper.unmount()
  })

  it('renders inherited busy and blocked states with delay, focus, and accessibility semantics', async () => {
    vi.useFakeTimers()
    const wrapper = mount(Ui5IllustratedMessage, { props: { id: 'busy-message', illustrationSize: 'Base', busy: true, busyIndicatorDelay: 100 } })
    const api = wrapper.vm as unknown as Ui5IllustratedMessagePublicApi

    expect(api.getBusy()).toBe(true)
    expect(api.isBusy()).toBe(true)
    expect(api.getBusyIndicatorDelay()).toBe(100)
    expect(wrapper.attributes('aria-busy')).toBeUndefined()
    await vi.advanceTimersByTimeAsync(99)
    expect(wrapper.find('.sapUiLocalBusyIndicator').exists()).toBe(false)
    await vi.advanceTimersByTimeAsync(1)
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('aria-busy')).toBe('true')
    expect(wrapper.get('[role="progressbar"]').attributes('aria-valuetext')).toBe('Please wait')
    expect(api.getFocusDomRef()).toBe(wrapper.get('.sapUiLocalBusyIndicator').element)

    api.setBusy(false).setBlocked(true)
    await wrapper.vm.$nextTick()
    expect(api.getBusy()).toBe(false)
    expect(api.getBlocked()).toBe(true)
    expect(api.getFocusDomRef()).toBe(wrapper.get('.sapUiBlockLayerOnly').element)
    expect(wrapper.find('.sapMIllustratedMessageMainContent').attributes('inert')).toBe('true')

    wrapper.unmount()
    vi.useRealTimers()
  })

  it('renders the SAP figure structure, default message and illustration', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: true, text: async () => '<svg viewBox="0 0 128 128"><path d="M0 0" /></svg>' } as Response)
    const wrapper = mount(Ui5IllustratedMessage, { props: { id: 'empty-state', illustrationSize: 'Spot' } })
    await wrapper.vm.$nextTick()
    expect(wrapper.element.tagName).toBe('FIGURE')
    expect(wrapper.classes()).toContain('sapMIllustratedMessage-Spot')
    expect(wrapper.find('.sapMIllustratedMessageMainContent').exists()).toBe(true)
    expect(wrapper.find('.sapMTitle').text().replace(/\u00A0/g, ' ')).toBe('No results found')
    expect(wrapper.find('.sapMIllustratedMessageDescription').text().replace(/\u00A0/g, ' ')).toBe('Try changing your search criteria.')
    expect(wrapper.find('.sapMIllustration').attributes('aria-label')).toBe('NoSearchResults')
  })

  it('falls back to the next larger illustration media when an asset is missing', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input)
      if (url.includes('sapIllus-Base-FallbackAsset.svg'))
        return new Response('Not found', { status: 404 })
      return new Response('<svg viewBox="0 0 128 128"><path d="M0 0" /></svg>')
    })
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mount(Ui5IllustratedMessage, {
      props: { illustrationSize: 'Base', illustrationType: 'sapIllus-FallbackAsset', assetPath: '/illustrations' },
    })
    await flushPromises()

    expect(fetchMock).toHaveBeenCalledWith('/illustrations/sapIllus-Base-FallbackAsset.svg')
    expect(fetchMock).toHaveBeenCalledWith('/illustrations/sapIllus-Dot-FallbackAsset.svg')
    expect(wrapper.classes()).toContain('sapMIllustratedMessage-Base')
    expect(wrapper.get('use').attributes('href')).toBe('#sapIllus-Dot-FallbackAsset')
    wrapper.unmount()
  })

  it('keeps the final two title and description words together', async () => {
    const wrapper = mount(Ui5IllustratedMessage, {
      props: { illustrationSize: 'Base', title: 'An empty state', description: 'Nothing to show' },
    })
    await wrapper.vm.$nextTick()

    expect(wrapper.get('.sapMTitle').text().replace(/\u00A0/g, ' ')).toBe('An empty state')
    expect(wrapper.get('.sapMTitle').text()).toMatch(/empty\u00A0state$/)
    expect(wrapper.get('.sapMIllustratedMessageDescription').text()).toMatch(/to\u00A0show$/)
  })

  it('keeps the final formatted description words together without changing markup', async () => {
    const wrapper = mount(Ui5IllustratedMessage, {
      props: { illustrationSize: 'Base', description: 'Review <strong>important changes</strong> now.', enableFormattedText: true },
    })
    await wrapper.vm.$nextTick()

    expect(wrapper.get('.sapMIllustratedMessageDescription').text()).toMatch(/now\.$/)
    expect(wrapper.get('.sapMIllustratedMessageDescription').text()).toMatch(/\u00A0now\.$/)
    expect(wrapper.get('.sapMIllustratedMessageDescription strong').text().replace(/\u00A0/g, ' ')).toBe('important changes')
  })

  it('uses pinned locale bundle text for each illustration type', () => {
    const previousLanguage = document.documentElement.lang
    document.documentElement.lang = 'de-DE'
    const wrapper = mount(Ui5IllustratedMessage, { props: { illustrationType: 'sapIllus-NoData' } })

    expect(wrapper.get('.sapMTitle').text().replace(/\u00A0/g, ' ')).toBe('Es gibt noch keine Daten')
    expect(wrapper.get('.sapMIllustratedMessageDescription').text().replace(/\u00A0/g, ' ')).toBe('Wenn es welche gibt, sehen Sie sie hier.')

    wrapper.unmount()
    document.documentElement.lang = previousLanguage
  })

  it('uses OpenUI5 fallback text for legacy and versioned illustration types', () => {
    const legacy = mount(Ui5IllustratedMessage, { props: { illustrationType: 'sapIllus-SearchEarth' } })
    expect(legacy.get('.sapMTitle').text().replace(/\u00A0/g, ' ')).toBe('Let’s get some results')
    expect(legacy.get('.sapMIllustratedMessageDescription').text().replace(/\u00A0/g, ' ')).toBe('Start by providing your search criteria.')

    const versioned = mount(Ui5IllustratedMessage, { props: { illustrationType: 'sapIllus-NoMail_v1' } })
    expect(versioned.get('.sapMTitle').text().replace(/\u00A0/g, ' ')).toBe('No mail')
    expect(versioned.get('.sapMIllustratedMessageDescription').text().replace(/\u00A0/g, ' ')).toBe('Check back again later.')
  })

  it('keeps the illustration render tree in Base size while preserving additional content', async () => {
    const wrapper = mount(Ui5IllustratedMessage, {
      props: { illustrationSize: 'Base', title: 'Empty', description: 'Nothing to show' },
      slots: { additionalContent: '<button>Action</button>' },
    })
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapMIllustration').exists()).toBe(true)
    expect(wrapper.find('.sapMIllustratedMessageAdditionalContent button').exists()).toBe(true)
    expect(wrapper.classes()).toContain('sapMIllustratedMessage-Base')
  })

  it('uses the resize handler border-box dimensions for vertical Auto breakpoints', async () => {
    let onResize: ResizeObserverCallback | undefined
    class ResizeObserverStub {
      constructor(callback: ResizeObserverCallback) {
        onResize = callback
      }

      observe() {}
      unobserve() {}
      disconnect() {}
    }
    const originalResizeObserver = Object.getOwnPropertyDescriptor(globalThis, 'ResizeObserver')
    Object.defineProperty(globalThis, 'ResizeObserver', { configurable: true, writable: true, value: ResizeObserverStub })
    const wrapper = mount(Ui5IllustratedMessage, {
      props: { illustrationSize: 'Auto', enableVerticalResponsiveness: true, title: 'No data' },
    })

    try {
      Object.defineProperties(wrapper.element, {
        offsetWidth: { configurable: true, value: 480 },
        offsetHeight: { configurable: true, value: 100 },
      })
      onResize?.([{ target: wrapper.element, contentRect: { width: 480, height: 500 } as DOMRectReadOnly } as ResizeObserverEntry], {} as ResizeObserver)
      await wrapper.vm.$nextTick()

      expect(wrapper.classes()).toContain('sapMIllustratedMessage-Dot')
    }
    finally {
      wrapper.unmount()
      if (originalResizeObserver)
        Object.defineProperty(globalThis, 'ResizeObserver', originalResizeObserver)
      else
        Reflect.deleteProperty(globalThis, 'ResizeObserver')
    }
  })

  it('restores parent scrollbar width for horizontal Auto breakpoints', async () => {
    let onResize: ResizeObserverCallback | undefined
    class ResizeObserverStub {
      constructor(callback: ResizeObserverCallback) {
        onResize = callback
      }

      observe() {}
      unobserve() {}
      disconnect() {}
    }
    const originalResizeObserver = Object.getOwnPropertyDescriptor(globalThis, 'ResizeObserver')
    Object.defineProperty(globalThis, 'ResizeObserver', { configurable: true, writable: true, value: ResizeObserverStub })
    const container = document.createElement('div')
    document.body.append(container)
    const wrapper = mount(Ui5IllustratedMessage, {
      attachTo: container,
      props: { illustrationSize: 'Auto', title: 'No data' },
    })

    try {
      const parent = wrapper.element.parentElement!
      Object.defineProperties(parent, {
        offsetWidth: { configurable: true, value: 330 },
        clientWidth: { configurable: true, value: 315 },
        scrollHeight: { configurable: true, value: 500 },
        clientHeight: { configurable: true, value: 400 },
      })
      Object.defineProperties(wrapper.element, {
        offsetWidth: { configurable: true, value: 310 },
        offsetHeight: { configurable: true, value: 400 },
      })
      vi.spyOn(wrapper.element, 'getBoundingClientRect').mockReturnValue({ x: 0, y: 0, left: 0, top: 0, right: 310, bottom: 400, width: 310, height: 400, toJSON: () => ({}) })
      onResize?.([], {} as ResizeObserver)
      await wrapper.vm.$nextTick()
      expect(wrapper.classes()).toContain('sapMIllustratedMessage-Dialog')

      Object.defineProperty(parent, 'scrollHeight', { configurable: true, value: 400 })
      onResize?.([], {} as ResizeObserver)
      await wrapper.vm.$nextTick()
      expect(wrapper.classes()).toContain('sapMIllustratedMessage-Spot')
    }
    finally {
      wrapper.unmount()
      container.remove()
      if (originalResizeObserver)
        Object.defineProperty(globalThis, 'ResizeObserver', originalResizeObserver)
      else
        Reflect.deleteProperty(globalThis, 'ResizeObserver')
    }
  })

  it('supports formatted description, custom source and accessible title level', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: true, text: async () => '<svg viewBox="0 0 128 128"><path d="M0 0" /></svg>' } as Response)
    const wrapper = mount(Ui5IllustratedMessage, {
      props: { illustrationSize: 'Dialog', title: 'Saved', description: 'Your <strong>changes</strong> were saved.', enableFormattedText: true, src: 'sap-illustration://sapIllus/SuccessCheckMark', ariaTitleLevel: 'H2' },
    })
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapMFT strong').text()).toBe('changes')
    expect(wrapper.find('.sapMIllustration use').attributes('href')).toBe('#sapIllus-Dialog-SuccessCheckMark')
    expect(wrapper.find('.sapMTitle').element.tagName).toBe('H2')
  })

  it('exposes SAP setters, accessibility and metadata methods', async () => {
    const wrapper = mount(Ui5IllustratedMessage, { props: { id: 'api-message', title: 'No data', description: 'No rows' } })
    const api = wrapper.vm as unknown as Ui5IllustratedMessagePublicApi
    const metadata = api.getMetadata()
    expect(metadata).toBe(ui5IllustratedMessageMetadata)
    const missingMethods = metadata.getAllPublicMethods().filter(name => typeof (api as unknown as Record<string, unknown>)[name] !== 'function')
    expect(missingMethods).toEqual([])
    expect(api.getAccessibilityInfo()).toMatchObject({ type: 'Illustrated Message', description: 'No data. No rows', focusable: false, children: [] })
    expect(api.getAccessibilityReferences()).toEqual({ title: 'api-message-title', description: 'api-message-description' })
    api.setTitle('Empty')
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:title')).toEqual([['Empty']])
    expect(api.getDomRef()).toBe(wrapper.element)
    expect(api.isA('sap.m.IllustratedMessage')).toBe(true)
  })

  it('returns additional content values in accessibility info at Base size', () => {
    const content = h('button', { type: 'button' }, 'Retry')
    const wrapper = mount(Ui5IllustratedMessage, { props: { illustrationSize: 'Base', additionalContent: [content] } })
    const api = wrapper.vm as unknown as Ui5IllustratedMessagePublicApi

    expect(api.getAccessibilityInfo()).toMatchObject({ focusable: true, children: [content] })
  })

  it('implements inherited Element parent, origin, prop and field-help APIs', () => {
    const wrapper = mount(Ui5IllustratedMessage, { props: { fieldHelpDisplay: 'help-target' } })
    const api = wrapper.vm as unknown as Ui5IllustratedMessagePublicApi
    const title = Reflect.construct(String, ['Translated title']) as unknown as string & { originInfo: { source: string, locale: string } }
    title.originInfo = { source: 'bundle', locale: 'de' }

    expect(api.getParent()).toBeNull()
    expect(api.getFieldHelpDisplay()).toBe('help-target')
    expect(api.prop('title')).toBe('')
    expect(api.prop('title', title)?.getTitle()).toBe('Translated title')
    expect(api.getOriginInfo('title')).toEqual({ source: 'bundle', locale: 'de' })
    expect(api.getOriginInfo('description')).toBeNull()
    expect(api.setFieldHelpDisplay('new-help-target').getFieldHelpDisplay()).toBe('new-help-target')
    expect(wrapper.emitted('update:fieldHelpDisplay')).toEqual([['new-help-target']])
    api.prop('title', 'Plain title')
    expect(api.getOriginInfo('title')).toBeNull()
    wrapper.unmount()
  })

  it('clones managed properties, local associations, and children into a new component vnode', () => {
    const wrapper = mount(Ui5IllustratedMessage, {
      props: {
        id: 'source-message',
        title: 'No results',
        illustrationAriaLabelledBy: ['source-child', 'external-label'],
        additionalContent: [h('button', { id: 'source-child' }, 'Retry')],
      },
    })
    const api = wrapper.vm as unknown as Ui5IllustratedMessagePublicApi
    api.addCustomData({ key: 'state', value: 'empty', writeToDom: true })
    const dependent = { clone: vi.fn((suffix?: string) => ({ clonedWith: suffix })) }
    const layoutData = { clone: vi.fn((suffix?: string) => ({ clonedWith: suffix })) }
    api.addDependent(dependent).setLayoutData(layoutData)

    const clone = api.clone('copy')
    expect(isVNode(clone)).toBe(true)
    expect(clone.props).toMatchObject({
      id: 'source-message-copy',
      title: 'No results',
      illustrationAriaLabelledBy: ['source-child-copy', 'external-label'],
      customData: [{ key: 'state', value: 'empty', writeToDom: true }],
      dependents: [{ clonedWith: 'copy' }],
      layoutData: { clonedWith: 'copy' },
    })
    expect(clone.props?.additionalContent[0].props.id).toBe('source-child-copy')
    expect(dependent.clone).toHaveBeenCalledWith('copy')
    expect(layoutData.clone).toHaveBeenCalledWith('copy')

    const bareClone = api.clone('bare', undefined, { cloneChildren: false })
    expect(bareClone.props).toMatchObject({
      id: 'source-message-bare',
      customData: [],
      dependents: [],
      layoutData: null,
      additionalContent: [],
      illustrationAriaLabelledBy: [],
    })
    expect(dependent.clone).toHaveBeenCalledTimes(1)
    expect(layoutData.clone).toHaveBeenCalledTimes(1)
  })

  it('clones owned models, managed events, and bindings by default', async () => {
    const values: Record<string, unknown> = { title: 'Bound title' }
    const model = {
      bindProperty: vi.fn(() => ({
        getValue: () => values.title,
        attachChange: vi.fn(),
        detachChange: vi.fn(),
        destroy: vi.fn(),
      })),
      bindContext: vi.fn(() => ({
        getBoundContext: () => ({ getPath: () => '/products/42', getObject: () => ({ title: values.title }) }),
        attachChange: vi.fn(),
        detachChange: vi.fn(),
        destroy: vi.fn(),
      })),
      bindList: vi.fn(() => ({
        getLength: () => 0,
        getContexts: () => [],
        attachChange: vi.fn(),
        detachChange: vi.fn(),
        destroy: vi.fn(),
      })),
      getProperty: (path: string) => values[path.replace(/^\//, '')],
    }
    const source = mount(Ui5IllustratedMessage, { props: { id: 'bound-source', title: 'Initial' } })
    const api = source.vm as unknown as Ui5IllustratedMessagePublicApi
    const eventHandler = vi.fn()
    const browserHandler = vi.fn()
    api.setModel(model)
      .bindObject('/products/42')
      .bindProperty('title', '/title')
      .bindAggregation('additionalContent', { path: '/tasks', factory: () => h('button', 'Task') })
      .attachEvent('copied-event', eventHandler)
      .addStyleClass('source-style')
      .attachBrowserEvent('click', browserHandler)

    const clone = api.clone('bound-clone')
    const cloneHost = mount(defineComponent({ setup: () => () => clone }))
    await flushPromises()
    await nextTick()
    const cloneApi = cloneHost.findComponent(Ui5IllustratedMessage).vm as unknown as Ui5IllustratedMessagePublicApi

    expect(cloneApi.getModel()).toBe(model)
    expect(cloneApi.getObjectBinding()).toBeDefined()
    expect(cloneApi.getBindingInfo('title')).toMatchObject({ path: '/title' })
    expect(cloneApi.getBindingInfo('additionalContent')).toMatchObject({ path: '/tasks' })
    expect(cloneApi.getTitle()).toBe('Bound title')
    expect(cloneApi.hasStyleClass('source-style')).toBe(true)
    expect(model.bindProperty).toHaveBeenCalledTimes(2)
    expect(model.bindContext).toHaveBeenCalledTimes(2)
    expect(model.bindList).toHaveBeenCalledTimes(2)
    cloneApi.fireEvent('copied-event')
    expect(eventHandler).toHaveBeenCalledOnce()
    cloneApi.getDomRef()?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(browserHandler).toHaveBeenCalledOnce()

    const snapshot = api.clone('bound-snapshot', undefined, { cloneChildren: true, cloneBindings: false })
    const snapshotHost = mount(defineComponent({ setup: () => () => snapshot }))
    await nextTick()
    const snapshotApi = snapshotHost.findComponent(Ui5IllustratedMessage).vm as unknown as Ui5IllustratedMessagePublicApi
    expect(snapshotApi.isBound('title')).toBe(false)
    expect(snapshotApi.getTitle()).toBe('Bound title')

    cloneHost.unmount()
    snapshotHost.unmount()
    source.unmount()
  })

  it('binds and unbinds object contexts through the named UI5 model', () => {
    const wrapper = mount(Ui5IllustratedMessage)
    const api = wrapper.vm as unknown as Ui5IllustratedMessagePublicApi
    const context = {
      getPath: () => '/products/42',
      getObject: (path = '') => path ? ({ name: 'Widget' } as Record<string, unknown>)[path] : { name: 'Widget' },
    }
    const binding = {
      getBoundContext: () => context,
      attachChange: vi.fn(),
      detachChange: vi.fn(),
      destroy: vi.fn(),
    }
    const model = { bindContext: vi.fn(() => binding) }
    const modelContextChange = vi.fn()
    api.attachModelContextChange(modelContextChange)
      .bindObject({ path: 'catalog>/products/42', parameters: { $$groupId: 'read' } })

    expect(api.getObjectBinding('catalog')).toBeUndefined()
    expect(api.getBindingContextPath('catalog')).toBeUndefined()
    api.setModel(model, 'catalog')

    expect(model.bindContext).toHaveBeenCalledWith('/products/42', undefined, { $$groupId: 'read' })
    expect(api.getObjectBinding('catalog')).toBe(binding)
    expect(api.getBindingContextPath('catalog')).toBe('/products/42')
    expect(api.getBindingContext('catalog')?.getObject?.('name')).toBe('Widget')
    expect(modelContextChange).toHaveBeenCalledTimes(1)

    api.unbindObject('catalog')
    expect(binding.detachChange).toHaveBeenCalledTimes(1)
    expect(binding.destroy).toHaveBeenCalledTimes(1)
    expect(api.getObjectBinding('catalog')).toBeUndefined()
    expect(api.getBindingContext('catalog')).toBeUndefined()
    expect(modelContextChange).toHaveBeenCalledTimes(2)
  })

  it('binds additionalContent from list contexts and disposes it on unbind', async () => {
    const wrapper = mount(Ui5IllustratedMessage)
    const api = wrapper.vm as unknown as Ui5IllustratedMessagePublicApi
    const contexts = [
      { getPath: () => '/tasks/1', getObject: () => ({ label: 'Retry' }) },
      { getPath: () => '/tasks/2', getObject: () => ({ label: 'Contact support' }) },
    ]
    const binding = {
      getLength: () => contexts.length,
      getContexts: vi.fn(() => contexts),
      attachChange: vi.fn(),
      detachChange: vi.fn(),
      destroy: vi.fn(),
    }
    const model = { bindList: vi.fn(() => binding) }
    const factory = vi.fn((id: string, context: Ui5ModelBindingContext) => h('button', { id }, (context.getObject?.() as { label: string }).label))
    api.bindAggregation('additionalContent', { path: 'catalog>/tasks', factory })
    expect(api.getBinding('additionalContent')).toBeUndefined()
    api.setModel(model, 'catalog')

    expect(model.bindList).toHaveBeenCalledWith('/tasks', undefined, undefined, undefined, undefined)
    expect(api.getBinding('additionalContent')).toBe(binding)
    expect(api.getBindingInfo('additionalContent')).toMatchObject({ path: '/tasks', model: 'catalog' })
    expect(factory).toHaveBeenCalledTimes(2)
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('button').map(button => button.text())).toEqual(['Retry', 'Contact support'])

    api.unbindAggregation('additionalContent')
    await wrapper.vm.$nextTick()
    expect(binding.detachChange).toHaveBeenCalledTimes(1)
    expect(binding.destroy).toHaveBeenCalledTimes(1)
    expect(api.getBinding('additionalContent')).toBeUndefined()
    expect(api.getAdditionalContent()).toEqual([])
    expect(wrapper.findAll('button')).toHaveLength(0)
  })

  it('inherits and overrides ManagedObject model and binding contexts', () => {
    const inheritedModel = { source: 'parent' }
    const inheritedContext = { getPath: () => '/inherited' }
    const wrapper = mount(defineComponent({
      setup() {
        provideUi5Models({ catalog: inheritedModel })
        const context = provideUi5Models()
        context.setBindingContext(inheritedContext, 'catalog')
        return () => h(Ui5IllustratedMessage)
      },
    }))
    const child = wrapper.findComponent(Ui5IllustratedMessage)
    const api = child.vm as unknown as Ui5IllustratedMessagePublicApi
    const ownModel = { source: 'child' }
    const ownContext = { getPath: () => '/child' }
    let contextChanges = 0
    const onContextChange = () => {
      contextChanges++
    }

    expect(api.getModel('catalog')).toBe(inheritedModel)
    expect(api.getBindingContextPath('catalog')).toBe('/inherited')
    api.attachModelContextChange(onContextChange)
    api.setModel(ownModel, 'catalog').setBindingContext(ownContext, 'catalog')
    expect(contextChanges).toBe(2)
    expect(api.getModel('catalog')).toBe(ownModel)
    expect(api.getOwnModels().get('catalog')).toBe(ownModel)
    expect(api.getBindingContext('catalog')).toBe(ownContext)
    expect(api.getBindingContextPath('catalog')).toBe('/child')
    api.setModel(null, 'catalog').setBindingContext(undefined, 'catalog')
    api.detachModelContextChange(onContextChange)
    expect(contextChanges).toBe(4)
    expect(api.getModel('catalog')).toBe(inheritedModel)
    expect(api.getBindingContext('catalog')).toBe(inheritedContext)
    wrapper.unmount()
  })

  it('implements inherited property binding and binding introspection', () => {
    const values: Record<string, unknown> = { title: 'From model' }
    const binding = {
      getValue: () => values.title,
      setExternalValue: vi.fn((value: unknown) => values.title = value),
      attachChange: vi.fn(),
      detachChange: vi.fn(),
      destroy: vi.fn(),
    }
    const model = {
      bindProperty: vi.fn(() => binding),
      getProperty: (path: string) => values[path.replace(/^\//, '')],
      setProperty: (path: string, value: unknown) => values[path.replace(/^\//, '')] = value,
    }
    const wrapper = mount(Ui5IllustratedMessage)
    const api = wrapper.vm as unknown as Ui5IllustratedMessagePublicApi

    api.setModel(model).bindProperty('title', '/title')
    expect(model.bindProperty).toHaveBeenCalledWith('/title', undefined, undefined)
    expect(api.getTitle()).toBe('From model')
    expect(api.getBindingInfo('title')).toMatchObject({ path: '/title' })
    expect(api.getBinding('title')).toBe(binding)
    expect(api.isBound('title')).toBe(true)

    api.setTitle('Updated')
    expect(binding.setExternalValue).toHaveBeenCalledWith('Updated')
    expect(values.title).toBe('Updated')
    api.unbindProperty('title')
    expect(api.getTitle()).toBe('')
    expect(api.isBound('title')).toBe(false)
    expect(binding.detachChange).toHaveBeenCalledOnce()
    expect(binding.destroy).toHaveBeenCalledOnce()

    api.setTitle('Preserved').bindProperty('title', { value: 'Static' })
    expect(api.getTitle()).toBe('Static')
    api.unbindProperty('title', true)
    expect(api.getTitle()).toBe('Static')
    wrapper.unmount()
  })

  it('preserves inherited managed parent relationships', () => {
    const wrapper = mount(Ui5IllustratedMessage)
    const api = wrapper.vm as unknown as Ui5IllustratedMessagePublicApi
    const parent = { id: 'parent' }

    expect(api.setParent(parent, 'additionalContent').getId()).toBe(api.getId())
    expect(api.getParent()).toBe(parent)
    api.setParent(null)
    expect(api.getParent()).toBeNull()
    wrapper.unmount()
  })

  it('implements ManagedObject EventProvider attach, once, detach, and preventDefault', () => {
    const wrapper = mount(Ui5IllustratedMessage)
    const api = wrapper.vm as unknown as Ui5IllustratedMessagePublicApi
    const calls: Array<[unknown, unknown]> = []
    const listener = {}
    const handler = function (this: unknown, event: { getId: () => string, getParameter: (name: string) => unknown }, data?: unknown) {
      calls.push([this, [event.getId(), event.getParameter('value'), data]])
    }

    api.attachEventOnce('consumerEvent', { source: 'test' }, handler, listener)
    expect(api.hasListeners('consumerEvent')).toBe(true)
    api.fireEvent('consumerEvent', { value: 7 })
    api.fireEvent('consumerEvent', { value: 8 })
    expect(calls).toEqual([[listener, ['consumerEvent', 7, { source: 'test' }]]])
    expect(api.hasListeners('consumerEvent')).toBe(false)

    api.attachEvent('preventable', event => event.preventDefault())
    expect(api.fireEvent('preventable', {}, true)).toBe(false)
    wrapper.unmount()
  })

  it('implements Element event delegates for rendering and native root events', async () => {
    const wrapper = mount(Ui5IllustratedMessage)
    const api = wrapper.vm as unknown as Ui5IllustratedMessagePublicApi
    const listener = { name: 'delegate listener' }
    const beforeRendering = vi.fn()
    const afterRendering = vi.fn(function (this: unknown) {
      return this
    })
    const click = vi.fn(function (this: unknown) {
      return this
    })
    const delegate = { onBeforeRendering: beforeRendering, onAfterRendering: afterRendering, onclick: click }

    api.addEventDelegate(delegate, listener)
    wrapper.element.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(click).toHaveBeenCalledTimes(1)
    expect(click.mock.instances[0]).toBe(listener)
    expect(afterRendering).not.toHaveBeenCalled()

    api.setTitle('Updated')
    await nextTick()
    expect(beforeRendering).toHaveBeenCalledTimes(1)
    expect(afterRendering).toHaveBeenCalledTimes(1)
    expect(afterRendering.mock.instances[0]).toBe(listener)

    api.removeEventDelegate(delegate)
    wrapper.element.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(click).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('implements inherited CustomData ownership, data overloads, and DOM serialization', async () => {
    const item = new Ui5CustomData({ key: 'source', value: 'manual', writeToDom: true })
    const wrapper = mount(Ui5IllustratedMessage, { props: { customData: [item], title: 'Consumer empty state' } })
    const api = wrapper.vm as unknown as Ui5IllustratedMessagePublicApi

    expect(api.getCustomData()).toEqual([item])
    expect(item.getParent()).toBe(api.getInterface())
    expect(api.data()).toEqual({ source: 'manual' })
    expect(api.data('source')).toBe('manual')
    expect(wrapper.attributes('data-source')).toBe('manual')
    api.data('created', 'from-api', true)
    await wrapper.vm.$nextTick()
    expect(api.data('created')).toBe('from-api')
    expect(wrapper.attributes('data-created')).toBe('from-api')
    expect(wrapper.get('.sapMTitle').text()).toBe('Consumer empty\u00A0state')
    expect(api.indexOfCustomData(item.getId())).toBe(0)
    expect(api.removeCustomData(item)?.getParent()).toBeNull()
    expect(api.getCustomData()).toHaveLength(1)
    api.destroyCustomData()
    expect(api.getCustomData()).toEqual([])
    wrapper.unmount()
  })

  it('implements inherited layoutData, dependents, and dragDropConfig ownership', () => {
    function makeChild(id: string) {
      let parent: unknown = null
      let parentAggregation: string | undefined
      return {
        getId: () => id,
        getParent: () => parent,
        getParentAggregationName: () => parentAggregation,
        setParent(value: unknown, aggregation?: string) {
          parent = value
          parentAggregation = aggregation
          return this
        },
        destroy: vi.fn(),
      }
    }
    const layoutData = makeChild('message-layout')
    const dependent = makeChild('message-dependent')
    const dragDropConfig = makeChild('message-drag-drop')
    const wrapper = mount(Ui5IllustratedMessage)
    const api = wrapper.vm as unknown as Ui5IllustratedMessagePublicApi

    api.setLayoutData(layoutData)
    api.addDependent(dependent)
    api.addDragDropConfig(dragDropConfig)
    expect(api.getLayoutData()).toBe(layoutData)
    expect(api.getDependents()).toEqual([dependent])
    expect(api.indexOfDependent(dependent)).toBe(0)
    expect(api.getDragDropConfig()).toEqual([dragDropConfig])
    expect(layoutData.getParent()).toBe(api.getInterface())
    expect(dependent.getParentAggregationName()).toBe('dependents')
    expect(dragDropConfig.getParentAggregationName()).toBe('dragDropConfig')

    expect(api.removeDependent(dependent)).toBe(dependent)
    expect(api.removeAllDragDropConfig()).toEqual([dragDropConfig])
    api.destroyLayoutData()
    expect(layoutData.destroy).toHaveBeenCalledOnce()
    api.setLayoutData(null)
    api.addDependent(dependent).destroyDependents()
    api.addDragDropConfig(dragDropConfig).destroyDragDropConfig()
    expect(dependent.destroy).toHaveBeenCalledOnce()
    expect(dragDropConfig.destroy).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('implements the additionalContent aggregation methods and renders mutations', async () => {
    const first = h('button', { id: 'message-retry' }, 'Retry')
    const second = h('button', { id: 'message-help' }, 'Help')
    const third = h('button', { id: 'message-contact' }, 'Contact')
    const wrapper = mount(Ui5IllustratedMessage, { props: { additionalContent: [first] } })
    const api = wrapper.vm as unknown as Ui5IllustratedMessagePublicApi
    const missingPublicMethods = ui5IllustratedMessageMetadata.getPublicMethods().filter(name => typeof (api as unknown as Record<string, unknown>)[name] !== 'function')

    expect(missingPublicMethods).toEqual([])
    expect(api.getAdditionalContent()).toEqual([first])
    expect(api.addAdditionalContent(second).indexOfAdditionalContent(second)).toBe(1)
    expect(api.insertAdditionalContent(third, 1).getAdditionalContent()).toEqual([first, third, second])
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('.sapMIllustratedMessageAdditionalContent button').map(button => button.text())).toEqual(['Retry', 'Contact', 'Help'])
    expect(wrapper.emitted('update:additionalContent')).toEqual([[[first, second]], [[first, third, second]]])
    expect(api.removeAdditionalContent(second)).toBe(second)
    expect(api.removeAllAdditionalContent()).toEqual([first, third])
    expect(api.getAdditionalContent()).toEqual([])
    expect(api.destroyAdditionalContent().getId()).toBe(api.getId())
    wrapper.unmount()
  })

  it('supports generic ManagedObject aggregation methods for additionalContent', () => {
    const first = h('button', 'First')
    const second = h('button', 'Second')
    const third = h('button', 'Third')
    const wrapper = mount(Ui5IllustratedMessage)
    const api = wrapper.vm as unknown as Ui5IllustratedMessagePublicApi

    expect(api.setAggregation('additionalContent', [first]).getAggregation('additionalContent')).toEqual([first])
    api.addAggregation('additionalContent', second).insertAggregation('additionalContent', third, 1)
    expect(api.indexOfAggregation('additionalContent', third)).toBe(1)
    expect(api.removeAggregation('additionalContent', 0)).toBe(first)
    expect(api.removeAllAggregation('additionalContent')).toEqual([third, second])
    expect(api.destroyAggregation('additionalContent').getAggregation('additionalContent')).toEqual([])
    expect(() => api.getAggregation('missing')).toThrow(/Unknown aggregation/)
  })

  it('implements inherited field group and focus APIs', async () => {
    const wrapper = mount(Ui5IllustratedMessage, {
      props: { id: 'field-group-message', illustrationSize: 'Base', fieldGroupIds: ['search', 'empty-state'] },
      slots: { additionalContent: '<button>Retry</button>' },
      attachTo: document.body,
    })
    const api = wrapper.vm as unknown as Ui5IllustratedMessagePublicApi
    expect(api.getFieldGroupIds()).toEqual(['search', 'empty-state'])
    expect(api.getProperty('fieldGroupIds')).toEqual(['search', 'empty-state'])
    expect(api.checkFieldGroupIds('search,empty-state')).toBe(true)
    expect(api.checkFieldGroupIds(['search', 'missing'])).toBe(false)
    expect(api.getIdForLabel()).toBe('field-group-message')
    expect(api.getFocusDomRef()).toBe(wrapper.element)
    expect(api.isFocusable()).toBe(false)
    wrapper.element.setAttribute('tabindex', '0')
    Object.defineProperties(wrapper.element, {
      offsetWidth: { configurable: true, value: 100 },
      offsetHeight: { configurable: true, value: 50 },
    })
    vi.spyOn(wrapper.element, 'getBoundingClientRect').mockReturnValue({ x: 10, y: 10, width: 100, height: 50 } as DOMRect)
    vi.spyOn(wrapper.element, 'getClientRects').mockReturnValue([{ } as DOMRect])
    const originalElementsFromPoint = Object.getOwnPropertyDescriptor(document, 'elementsFromPoint')
    Object.defineProperty(document, 'elementsFromPoint', { configurable: true, value: () => [wrapper.element] })
    const focus = vi.spyOn(wrapper.element, 'focus')
    expect(api.isFocusable()).toBe(true)
    expect(api.focus().getId()).toBe('field-group-message')
    expect(focus).toHaveBeenCalledOnce()
    if (originalElementsFromPoint)
      Object.defineProperty(document, 'elementsFromPoint', originalElementsFromPoint)
    else
      Reflect.deleteProperty(document, 'elementsFromPoint')
    expect(api.getAccessibilityInfo()).toMatchObject({ focusable: true })
    expect(api.getAccessibilityInfo().children).toHaveLength(1)

    api.setFieldGroupIds(['retry'])
    api.triggerValidateFieldGroup(['retry'])
    await wrapper.vm.$nextTick()
    expect(api.getFieldGroupIds()).toEqual(['retry'])
    expect(wrapper.emitted('update:fieldGroupIds')).toEqual([[['retry']]])
    expect(wrapper.emitted('validateFieldGroup')).toEqual([[{ fieldGroupIds: ['retry'] }]])
    wrapper.unmount()
  })

  it('finds aggregated elements recursively for field-group queries', () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: true, text: async () => '<svg viewBox="0 0 128 128"><path d="M0 0" /></svg>' } as Response)
    const grandchild = {
      isA: (name: string) => name === 'sap.ui.core.Control' || name === 'sap.ui.core.Element',
      checkFieldGroupIds: (ids?: string | string[]) => ids === 'retry',
      findAggregatedObjects: () => [],
    }
    const nested = {
      isA: (name: string) => name === 'sap.ui.core.Element',
      findAggregatedObjects: () => [grandchild],
    }
    const child = {
      isA: (name: string) => name === 'sap.ui.core.Control' || name === 'sap.ui.core.Element',
      checkFieldGroupIds: () => false,
      findAggregatedObjects: () => [nested],
    }
    const wrapper = mount(Ui5IllustratedMessage)
    const api = wrapper.vm as unknown as Ui5IllustratedMessagePublicApi

    api.addDependent(child)
    expect(api.findAggregatedObjects()).toEqual([child])
    expect(api.findElements(true, element => element === grandchild)).toEqual([grandchild])
    expect(api.getControlsByFieldGroupId('retry')).toEqual([grandchild])
    expect(api.getControlsByFieldGroup('retry')).toEqual([grandchild])
    wrapper.unmount()
  })

  it('forwards illustration ARIA associations and respects decorative mode', async () => {
    vi.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: true, text: async () => '<svg viewBox="0 0 128 128"><path d="M0 0" /></svg>' } as Response)
    const wrapper = mount(Ui5IllustratedMessage, { props: { id: 'associated-message', illustrationSize: 'Spot' } })
    const api = wrapper.vm as unknown as Ui5IllustratedMessagePublicApi
    await wrapper.vm.$nextTick()

    api.addIllustrationAriaLabelledBy('external-label').addIllustrationAriaDescribedBy('external-description')
    await wrapper.vm.$nextTick()
    expect(api.getIllustrationAriaLabelledBy()).toEqual(['external-label'])
    expect(api.getIllustrationAriaDescribedBy()).toEqual(['external-description'])
    expect(wrapper.get('.sapMIllustration').attributes('aria-labelledby')).toBe('external-label')
    expect(wrapper.get('.sapMIllustration').attributes('aria-describedby')).toBe('external-description')

    api.setDecorative(true).addIllustrationAriaLabelledBy('ignored-label').addIllustrationAriaDescribedBy('ignored-description')
    expect(api.getIllustrationAriaLabelledBy()).toEqual(['external-label'])
    expect(api.getIllustrationAriaDescribedBy()).toEqual(['external-description'])
    api.removeIllustrationAriaLabelledBy('external-label').removeAllAriaDescribedBy()
    expect(api.getIllustrationAriaLabelledBy()).toEqual([])
    expect(api.getIllustrationAriaDescribedBy()).toEqual([])
  })

  it('applies property setters to the rendered control and resets null values to metadata defaults', async () => {
    const wrapper = mount(Ui5IllustratedMessage)
    const api = wrapper.vm as unknown as Ui5IllustratedMessagePublicApi

    api.setTitle('Saved').setDescription('Your <strong>changes</strong> were saved.').setEnableFormattedText(true).setAriaTitleLevel('H2').setDecorative(true).setIllustrationType('sapIllus-NoData').setIllustrationSize('Spot')
    await wrapper.vm.$nextTick()

    expect(api.getTitle()).toBe('Saved')
    expect(api.getProperty('description')).toBe('Your <strong>changes</strong> were saved.')
    expect(wrapper.get('.sapMTitle').element.tagName).toBe('H2')
    expect(wrapper.find('.sapMFT strong').text()).toBe('changes')
    expect(wrapper.get('.sapMIllustration').attributes('aria-hidden')).toBe('true')
    expect(wrapper.emitted('update:title')).toEqual([['Saved']])

    api.setProperty('description', null).setProperty('enableFormattedText', null)
    await wrapper.vm.$nextTick()
    expect(api.getDescription()).toBe('')
    expect(api.getEnableFormattedText()).toBe(false)
    expect(wrapper.find('.sapMFT').exists()).toBe(false)
    expect(() => api.setProperty('illustrationSize', 'Huge')).toThrow(/expected sap\.m\.IllustratedMessageSize/)
    expect(() => api.setProperty('decorative', 'true')).toThrow(/expected boolean/)
  })

  it('renders additional content through the Vue slot', () => {
    const wrapper = mount(Ui5IllustratedMessage, {
      props: { illustrationSize: 'Spot', title: 'Empty' },
      slots: { additionalContent: '<button class="sapMBtn">Create</button>' },
    })
    expect(wrapper.find('.sapMIllustratedMessageAdditionalContent').text()).toContain('Create')
  })

  it('implements inherited interface identity, text selection, and destroyed state', async () => {
    const wrapper = mount(Ui5IllustratedMessage, { props: { id: 'element-lifecycle-message' } })
    const api = wrapper.vm as unknown as Ui5IllustratedMessagePublicApi

    expect(api.getInterface().getId()).toBe(api.getId())
    expect(api.isDestroyed()).toBe(false)
    expect(api.allowTextSelection(true).getId()).toBe(api.getId())
    await wrapper.vm.$nextTick()
    expect(wrapper.classes()).toContain('sapUiSelectable')
    api.allowTextSelection(false)
    await wrapper.vm.$nextTick()
    expect(wrapper.classes()).not.toContain('sapUiSelectable')
    wrapper.unmount()
    expect(api.isDestroyed()).toBe(true)
  })

  it('supports explicit ManagedObject destruction and removes the rendered root', async () => {
    const wrapper = mount(Ui5IllustratedMessage, { props: { id: 'explicit-destroy-message' } })
    const api = wrapper.vm as unknown as Ui5IllustratedMessagePublicApi

    expect(api.destroy()).toBeUndefined()
    expect(api.isDestroyed()).toBe(true)
    expect(api.getDomRef()).toBeNull()
    expect(wrapper.element.isConnected).toBe(false)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapMIllustratedMessage').exists()).toBe(false)
    wrapper.unmount()
  })

  it('implements inherited tooltip API and native string tooltip rendering', async () => {
    const wrapper = mount(Ui5IllustratedMessage, { props: { id: 'tooltip-message' } })
    const api = wrapper.vm as unknown as Ui5IllustratedMessagePublicApi
    const destroy = vi.fn()
    const tooltip = { getText: () => 'More information', destroy }

    expect(api.getTooltip()).toBeNull()
    api.setTooltip('More information').setTooltip('More information')
    await wrapper.vm.$nextTick()
    expect(api.getTooltip_Text()).toBe('More information')
    expect(api.getTooltip_AsString()).toBe('More information')
    expect(wrapper.attributes('title')).toBe('More information')
    expect(wrapper.emitted('update:tooltip')).toEqual([['More information']])
    api.setTooltip(tooltip)
    expect(api.getTooltip_Text()).toBe('More information')
    expect(api.getTooltip_AsString()).toBe('')
    api.destroyTooltip()
    expect(destroy).toHaveBeenCalledOnce()
    expect(api.getTooltip()).toBeNull()
    wrapper.unmount()
  })
})
