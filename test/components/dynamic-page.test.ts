import type { Ui5DynamicPageBreakpointChangeEvent, Ui5DynamicPageEvent, Ui5DynamicPagePublicApi } from '../../packages/ui5-vue/src/ui5DynamicPage'
import { provideUi5Models } from '@ui5-vue/core/ui5ModelContext'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import Ui5DynamicPage from '../../packages/ui5-vue/src/Ui5DynamicPage.vue'
import { ui5DynamicPageMetadata } from '../../packages/ui5-vue/src/ui5DynamicPageMetadata'
import { visibleText } from '../helpers/visibleText'

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('sap.f.DynamicPage', () => {
  it('renders title actions separately and hides the pin while the header is collapsed', async () => {
    const wrapper = mount(Ui5DynamicPage, {
      slots: {
        title: '<h1>Orders</h1>',
        breadcrumbs: '<nav>Home / Orders</nav>',
        titleContent: 'Order details',
        titleActions: '<button>Edit</button>',
        header: '<div>Filters<input value="initial" /></div>',
      },
    })
    expect(wrapper.get('.sapFDynamicPageTitleTopLeft').text()).toBe('Home / Orders')
    expect(wrapper.get('.sapFDynamicPageTitleMainActions').text()).toBe('Edit')
    expect(wrapper.get('.sapFDynamicPageTitleMainHeading').text()).not.toContain('Edit')
    await wrapper.get('.sapFDynamicPageTitleMainActions button').trigger('click')
    const api = wrapper.vm as unknown as Ui5DynamicPagePublicApi
    expect(api.getHeaderExpanded()).toBe(true)
    api.setHeaderExpanded(false)
    await nextTick()
    expect(wrapper.get('.sapFDynamicPageHeaderPinButton').classes()).toContain('sapUiHidden')
    api.setHeaderExpanded(true)
    await nextTick()
    expect(wrapper.get('.sapFDynamicPageHeaderPinButton').classes()).not.toContain('sapUiHidden')
    const headerInput = wrapper.get('input').element
    headerInput.value = 'edited filter'
    api.setHeaderPinned(true)
    await nextTick()
    expect(wrapper.find('.sapFDynamicPageTitleWrapper .sapFDynamicPageHeader').exists()).toBe(true)
    expect(wrapper.find('.sapFDynamicPageContentWrapper .sapFDynamicPageHeader').exists()).toBe(false)
    expect(wrapper.get('input').element).toBe(headerInput)
    expect(headerInput.value).toBe('edited filter')
    wrapper.unmount()
  })

  it('returns null when the sticky subheader association is unset', () => {
    const wrapper = mount(Ui5DynamicPage)
    const api = wrapper.vm as unknown as Ui5DynamicPagePublicApi

    expect(api.getStickySubheaderProvider()).toBeNull()
    api.setStickySubheaderProvider('sticky-header')
    expect(api.getStickySubheaderProvider()).toBe('sticky-header')
    api.setStickySubheaderProvider(null)
    expect(api.getStickySubheaderProvider()).toBeNull()

    wrapper.unmount()
  })

  it('supports inherited ManagedObject association methods', () => {
    const wrapper = mount(Ui5DynamicPage)
    const api = wrapper.vm as unknown as Ui5DynamicPagePublicApi
    const target = { getId: () => 'sticky-content' }

    expect(api.getAssociation('stickySubheaderProvider')).toBeNull()
    api.setAssociation('stickySubheaderProvider', target)
    expect(api.getStickySubheaderProvider()).toBe('sticky-content')
    api.setAssociation('stickySubheaderProvider', null)
    expect(api.getStickySubheaderProvider()).toBeNull()

    api.addAssociation('customAssociation', target)
    api.addAssociation('customAssociation', 'another-target')
    expect(api.getAssociation('customAssociation')).toEqual(['sticky-content', 'another-target'])
    expect(api.removeAssociation('customAssociation', 0)).toBe('sticky-content')
    expect(api.removeAllAssociation('customAssociation')).toEqual(['another-target'])
    expect(api.getAssociation('customAssociation')).toBeNull()

    wrapper.unmount()
  })

  it('matches inherited Control focus reference and focus info behavior', () => {
    const wrapper = mount(Ui5DynamicPage, { attachTo: document.body })
    const api = wrapper.vm as unknown as Ui5DynamicPagePublicApi

    expect(api.getFocusDomRef()).toBe(wrapper.element)
    expect(api.getFocusInfo()).toEqual({ id: api.getId() })
    expect(api.focus({ preventScroll: true })).toBeUndefined()
    expect(document.activeElement).toBe(wrapper.element)
    expect(api.applyFocusInfo({ preventScroll: true }).getId()).toBe(api.getId())
    expect(document.activeElement).toBe(wrapper.element)

    wrapper.unmount()
  })

  it('attaches inherited browser events to the current root and detaches by handler context', async () => {
    const wrapper = mount(Ui5DynamicPage)
    const api = wrapper.vm as unknown as Ui5DynamicPagePublicApi
    const listener = { calls: 0 }
    const handler = function (this: unknown) {
      if (this === listener)
        listener.calls++
    }
    const originalRoot = api.getDomRef()!

    expect(api.attachBrowserEvent('custom.dynamicPage', handler, listener).getId()).toBe(api.getId())
    originalRoot.dispatchEvent(new Event('custom'))
    expect(listener.calls).toBe(1)

    api.detachBrowserEvent('custom.dynamicPage', handler, {})
    originalRoot.dispatchEvent(new Event('custom'))
    expect(listener.calls).toBe(2)

    api.detachBrowserEvent('custom.dynamicPage', handler, listener)
    originalRoot.dispatchEvent(new Event('custom'))
    expect(listener.calls).toBe(2)

    api.attachBrowserEvent('custom', handler, listener)
    await wrapper.setProps({ visible: false })
    await nextTick()
    expect(api.getDomRef()).toBeNull()
    originalRoot.dispatchEvent(new Event('custom'))
    expect(listener.calls).toBe(2)

    await wrapper.setProps({ visible: true })
    await nextTick()
    const replacementRoot = api.getDomRef()!
    expect(replacementRoot).not.toBe(originalRoot)
    replacementRoot.dispatchEvent(new Event('custom'))
    expect(listener.calls).toBe(3)

    wrapper.unmount()
    replacementRoot.dispatchEvent(new Event('custom'))
    expect(listener.calls).toBe(3)
  })

  it('inherits named model and binding-context APIs', () => {
    const model = { kind: 'OData V4 model' }
    const inheritedContext = { getPath: () => '/Orders' }
    const localContext = { getPath: () => '/Orders/42' }
    const wrapper = mount(defineComponent({
      setup() {
        provideUi5Models({ sales: model }).setBindingContext(inheritedContext, 'sales')
        return () => h(Ui5DynamicPage, { id: 'dynamic-page-model-api' })
      },
    }))
    const api = wrapper.findComponent(Ui5DynamicPage).vm as unknown as Ui5DynamicPagePublicApi

    expect(api.getModel('sales')).toBe(model)
    expect(api.hasModel('sales')).toBe(true)
    expect(api.getOwnModels().has('sales')).toBe(false)
    expect(api.getBindingContext('sales')).toBe(inheritedContext)
    expect(api.getBindingContextPath('sales')).toBe('/Orders')

    api.setModel({ local: true }, 'sales').setBindingContext(localContext, 'sales')
    expect(api.getOwnModels().get('sales')).toEqual({ local: true })
    expect(api.getBindingContextPath('sales')).toBe('/Orders/42')
    api.setBindingContext(null, 'sales')
    expect(api.getBindingContext('sales')).toBeNull()
    expect(api.getBindingContextPath('sales')).toBeUndefined()
    api.setBindingContext(undefined, 'sales')
    expect(api.getBindingContext('sales')).toBe(inheritedContext)
    wrapper.unmount()
  })

  it('renders title, collapsible header, content, footer, and SAP layout classes', () => {
    const wrapper = mount(Ui5DynamicPage, {
      props: { id: 'orders', showFooter: true },
      slots: {
        title: '<h1>Orders</h1>',
        header: '<div class="filters">Filters</div>',
        default: '<main>Order table</main>',
        footer: '<div class="sapMBar">Actions</div>',
      },
    })

    expect(wrapper.element.tagName).toBe('ARTICLE')
    expect(wrapper.classes()).toContain('sapFDynamicPage')
    expect(wrapper.classes()).toContain('sapFDynamicPageTitleClickEnabled')
    expect(wrapper.classes()).toContain('sapFDynamicPageFooterVisible')
    expect(wrapper.get('#orders-header h1').text()).toBe('Orders')
    expect(wrapper.get('#orders-header').element.tagName).toBe('HEADER')
    expect(visibleText(wrapper.get('#orders-headerWrapper'))).toBe('Filters')
    expect(wrapper.get('#orders-content').text()).toBe('Order table')
    expect(wrapper.get('#orders-content').attributes('role')).toBeUndefined()
    expect(wrapper.get('#orders-footerWrapper').text()).toBe('Actions')
    expect(wrapper.get('#orders-footerWrapper').element.tagName).toBe('FOOTER')
    expect(wrapper.get('#orders-footerWrapper > .sapMBar').classes()).toEqual(['sapMBar', 'sapFDynamicPageActualFooterControl'])
  })

  it('toggles the header from the title and blocks collapse while pinned', async () => {
    const wrapper = mount(Ui5DynamicPage, {
      slots: { title: '<h1>Orders</h1>', header: '<div>Filters<button class="sapFDynamicPageHeaderPinButton">Pin</button></div>' },
    })
    const api = wrapper.vm as unknown as Ui5DynamicPagePublicApi

    await wrapper.get('.sapFDynamicPageTitle').trigger('click')
    expect(api.getHeaderExpanded()).toBe(false)
    expect(wrapper.get('.sapFDynamicPageHeaderWrapper').attributes('aria-hidden')).toBe('true')

    api.setHeaderPinned(true).setHeaderExpanded(true)
    expect(api.getHeaderPinned()).toBe(true)
    expect(api.getHeaderExpanded()).toBe(true)
    await wrapper.get('.sapFDynamicPageTitle').trigger('click')
    expect(api.getHeaderPinned()).toBe(false)
    expect(api.getHeaderExpanded()).toBe(false)
    expect(wrapper.emitted('pinnedStateChange')?.[0]?.[0]).toMatchObject({ parameters: { pinned: false } })
    wrapper.unmount()
  })

  it('renders the snapped title state with its expand control', async () => {
    const wrapper = mount(Ui5DynamicPage, {
      props: { headerExpanded: false },
      slots: { title: '<h1>Orders</h1>', header: '<div>Filters</div>' },
    })

    expect(wrapper.get('.sapFDynamicPageTitleWrapper').classes()).toContain('sapFDynamicPageTitleSnapped')
    expect(wrapper.get('.sapFDynamicPageTitle .sapFDynamicPageToggleHeaderIndicator').attributes('aria-label')).toBe('Expand Header')
    wrapper.unmount()
  })

  it('renders expand and collapse indicators and focuses the next indicator after activation', async () => {
    const wrapper = mount(Ui5DynamicPage, {
      slots: { title: '<h1>Orders</h1>', header: '<div>Filters</div>' },
      attachTo: document.body,
    })
    const api = wrapper.vm as unknown as Ui5DynamicPagePublicApi

    const collapse = wrapper.get('.sapFDynamicPageHeader .sapFDynamicPageToggleHeaderIndicator')
    expect(collapse.attributes('aria-label')).toBe('Collapse Header')
    expect(collapse.find('.sapMBtnInner').classes()).toContain('sapMBtnDefault')
    await collapse.trigger('click')
    expect(api.getHeaderExpanded()).toBe(false)
    const expand = wrapper.get('.sapFDynamicPageTitle .sapFDynamicPageToggleHeaderIndicator')
    expect(expand.attributes('aria-label')).toBe('Expand Header')
    expect(expand.find('.sapMBtnInner').classes()).toContain('sapMBtnDefault')
    expect(document.activeElement).toBe(expand.element)

    await expand.trigger('click')
    expect(api.getHeaderExpanded()).toBe(true)
    expect(document.activeElement).toBe(wrapper.get('.sapFDynamicPageHeader .sapFDynamicPageToggleHeaderIndicator').element)
    wrapper.unmount()
  })

  it('localizes page landmark and header indicators from the active UI5 language', async () => {
    const previousLanguage = document.documentElement.lang
    document.documentElement.lang = 'de'
    const wrapper = mount(Ui5DynamicPage, {
      slots: { title: '<h1>Aufträge</h1>', header: '<div>Filter</div>' },
    })
    try {
      expect(wrapper.attributes('aria-roledescription')).toBe('Dynamische Seite')
      expect(wrapper.get('.sapFDynamicPageHeader .sapFDynamicPageToggleHeaderIndicator').attributes('aria-label')).toBe('Kopfbereich komprimieren')
      wrapper.vm.setHeaderExpanded(false)
      await nextTick()
      expect(wrapper.get('.sapFDynamicPageTitle .sapFDynamicPageToggleHeaderIndicator').attributes('aria-label')).toBe('Kopfbereich expandieren')
    }
    finally {
      wrapper.unmount()
      document.documentElement.lang = previousLanguage
    }
  })

  it('keeps draft content in flow across scrollbar changes and fits only when requested', async () => {
    let notifyResize = () => {}
    vi.stubGlobal('ResizeObserver', class implements ResizeObserver {
      constructor(callback: ResizeObserverCallback) {
        notifyResize = () => callback([], this)
      }

      observe = vi.fn()
      unobserve = vi.fn()
      disconnect = vi.fn()
    })
    const wrapper = mount(Ui5DynamicPage, { slots: { default: '<p>Draft form</p>', footer: '<button>Save</button>' }, props: { showFooter: true } })
    try {
      const scroller = wrapper.get('.sapFDynamicPageContentWrapper').element
      const content = wrapper.get('[id$="-contentFitContainer"]')
      const form = content.get('p').element
      Object.defineProperty(scroller, 'clientHeight', { value: 400 })
      for (const scrollHeight of [400, 600, 400]) {
        Object.defineProperty(scroller, 'scrollHeight', { configurable: true, value: scrollHeight })
        notifyResize()
        await nextTick()
        expect(wrapper.classes().includes('sapFDynamicPageWithScroll')).toBe(scrollHeight > 400)
        expect(content.classes()).toContain('sapFDynamicPageContentFitContainerFooterVisible')
        expect(content.classes()).not.toContain('sapFDynamicPageContentFitContainer')
        expect(content.get('p').element).toBe(form)
      }
      await wrapper.setProps({ fitContent: true })
      expect(content.classes()).toContain('sapFDynamicPageContentFitContainer')
      await wrapper.setProps({ fitContent: false })
      expect(content.classes()).not.toContain('sapFDynamicPageContentFitContainer')
    }
    finally {
      wrapper.unmount()
    }
  })

  it('does not fire property updates for unchanged ManagedObject values', () => {
    const wrapper = mount(Ui5DynamicPage, { props: { showFooter: false, fitContent: false, headerExpanded: true } })
    const api = wrapper.vm as unknown as Ui5DynamicPagePublicApi

    api.setShowFooter(false).setFitContent(false).setHeaderExpanded(true)
    expect(wrapper.emitted('update:showFooter')).toBeUndefined()
    expect(wrapper.emitted('update:fitContent')).toBeUndefined()
    expect(wrapper.emitted('update:headerExpanded')).toBeUndefined()

    api.setShowFooter(true).setShowFooter(true)
    api.setFitContent(true).setFitContent(true)
    api.setHeaderExpanded(false).setHeaderExpanded(false)
    expect(wrapper.emitted('update:showFooter')).toEqual([[true]])
    expect(wrapper.emitted('update:fitContent')).toEqual([[true]])
    expect(wrapper.emitted('update:headerExpanded')).toEqual([[false]])

    api.setShowFooter(null as unknown as boolean)
    api.setBackgroundDesign('Solid').setBackgroundDesign(null as unknown as 'Standard')
    expect(api.getShowFooter()).toBe(false)
    expect(api.getBackgroundDesign()).toBe('Standard')
    expect(() => api.setShowFooter('yes' as unknown as boolean)).toThrow(/must be a boolean/)
    wrapper.unmount()
  })

  it('supports UI5 event listener data, context, detach, and public fire methods', async () => {
    const wrapper = mount(Ui5DynamicPage, {
      slots: { title: '<h1>Orders</h1>', header: '<button class="sapFDynamicPageHeaderPinButton">Pin</button>' },
    })
    const api = wrapper.vm as unknown as Ui5DynamicPagePublicApi
    const data = { source: 'test' }
    const listener = { name: 'listener-context' }
    const calls: Array<{ context: unknown, pinned: boolean, data?: unknown }> = []
    const handler = function (this: unknown, event: Ui5DynamicPageEvent, eventData?: unknown) {
      calls.push({ context: this, pinned: event.getParameter('pinned'), data: eventData })
    }

    api.attachPinnedStateChange(data, handler, listener)
    await wrapper.get('.sapFDynamicPageHeaderPinButton').trigger('click')
    expect(calls).toEqual([{ context: listener, pinned: true, data }])
    api.detachPinnedStateChange(data, handler, listener)
    await wrapper.get('.sapFDynamicPageHeaderPinButton').trigger('click')
    expect(calls).toHaveLength(1)
    expect(api.firePinnedStateChange({ pinned: true }).getId()).toBe(api.getId())
    expect(wrapper.emitted('pinnedStateChange')).toHaveLength(3)
    wrapper.unmount()
  })

  it('keeps title actions out of the toggle gesture and hides collapsed preserved content from focus', async () => {
    const wrapper = mount(Ui5DynamicPage, {
      props: { preserveHeaderStateOnScroll: true },
      slots: { title: '<button class="titleAction">Refresh</button>', header: '<a href="#filters">Filters</a>' },
    })
    const api = wrapper.vm as unknown as Ui5DynamicPagePublicApi

    await wrapper.get('.titleAction').trigger('click')
    expect(api.getHeaderExpanded()).toBe(true)
    expect(visibleText(wrapper.get('[id$="-stickyPlaceholder"]'))).toBe('Filters')
    expect(wrapper.get('[id$="-stickyPlaceholder"]').attributes('aria-hidden')).toBe('false')

    api.setHeaderExpanded(false)
    await nextTick()
    expect(wrapper.get('[id$="-stickyPlaceholder"]').attributes('aria-hidden')).toBe('true')
    expect(wrapper.get('[id$="-stickyPlaceholder"]').attributes('inert')).toBeDefined()
    expect(wrapper.find(`#${api.getId()}-headerWrapper`).text()).toBe('')
    wrapper.unmount()
  })

  it('snaps the header by scrolling it out of view and expands before returning to the top', async () => {
    const wrapper = mount(Ui5DynamicPage, {
      slots: { title: '<h1>Orders</h1>', header: '<div>Filters</div>', default: '<div style="height:1000px">Content</div>' },
    })
    const api = wrapper.vm as unknown as Ui5DynamicPagePublicApi
    const scroller = wrapper.get('.sapFDynamicPageContentWrapper')
    const header = wrapper.get('.sapFDynamicPageHeaderWrapper')
    vi.spyOn(wrapper.get('.sapFDynamicPageHeader').element, 'getBoundingClientRect').mockReturnValue({ height: 96 } as DOMRect)
    Object.defineProperties(scroller.element, {
      clientHeight: { configurable: true, value: 500 },
      scrollHeight: { configurable: true, value: 1000 },
    })

    Object.assign(scroller.element, { scrollTop: 79 })
    await scroller.trigger('scroll')
    expect(api.getHeaderExpanded()).toBe(true)

    Object.assign(scroller.element, { scrollTop: 80 })
    await scroller.trigger('scroll')
    expect(api.getHeaderExpanded()).toBe(false)
    expect(header.classes()).not.toContain('sapFDynamicPageHeaderHidden')
    expect(header.attributes('style')).toBeUndefined()

    Object.assign(scroller.element, { scrollTop: 0 })
    await scroller.trigger('scroll')
    expect(api.getHeaderExpanded()).toBe(true)
    expect(header.classes()).not.toContain('sapFDynamicPageHeaderHidden')
    wrapper.unmount()
  })

  it('uses the SAP initial and interactive collapsed scroll positions', async () => {
    const wrapper = mount(Ui5DynamicPage, {
      props: { headerExpanded: false },
      slots: { title: '<h1>Orders</h1>', header: '<div>Filters</div>', default: '<div style="height:1000px">Content</div>' },
    })
    const api = wrapper.vm as unknown as Ui5DynamicPagePublicApi
    const scroller = wrapper.get('.sapFDynamicPageContentWrapper')
    const pageHeader = wrapper.get('.sapFDynamicPageHeader')
    Object.defineProperties(scroller.element, {
      clientHeight: { configurable: true, value: 500 },
      scrollHeight: { configurable: true, value: 1000 },
    })
    vi.spyOn(pageHeader.element, 'getBoundingClientRect').mockReturnValue({ height: 96 } as DOMRect)

    await nextTick()
    expect(scroller.element.scrollTop).toBe(80)

    api.setHeaderExpanded(true)
    await nextTick()
    expect(scroller.element.scrollTop).toBe(0)

    api.setHeaderExpanded(false)
    await nextTick()
    expect(scroller.element.scrollTop).toBe(96)
    wrapper.unmount()
  })

  it('exposes the SAP scroll delegate methods for the DynamicPage content scroller', () => {
    const wrapper = mount(Ui5DynamicPage, { slots: { default: '<div style="height:1000px">Content</div>' } })
    const api = wrapper.vm as unknown as Ui5DynamicPagePublicApi
    const delegate = api.getScrollDelegate()
    const scroller = wrapper.get('.sapFDynamicPageContentWrapper').element as HTMLElement
    const callback = vi.fn()

    Object.defineProperties(scroller, {
      clientHeight: { configurable: true, value: 300 },
      scrollHeight: { configurable: true, value: 900 },
    })
    expect(delegate.getContainerDomRef()).toBe(scroller)
    expect(delegate.getScrollTop()).toBe(0)
    expect(delegate.getScrollLeft()).toBe(0)
    expect(delegate.getScrollHeight()).toBe(900)
    expect(delegate.getMaxScrollTop()).toBe(600)
    expect(delegate.scrollTo(12, 120, 0, callback)).toBe(delegate)
    expect(delegate.getScrollLeft()).toBe(12)
    expect(delegate.getScrollTop()).toBe(120)
    expect(callback).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('animates scroll delegate movements for the requested duration', () => {
    let frame: FrameRequestCallback | undefined
    vi.stubGlobal('performance', { now: () => 0 })
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      frame = callback
      return 1
    })
    vi.stubGlobal('cancelAnimationFrame', vi.fn())
    const wrapper = mount(Ui5DynamicPage)
    const api = wrapper.vm as unknown as Ui5DynamicPagePublicApi
    const delegate = api.getScrollDelegate()
    const scroller = wrapper.get('.sapFDynamicPageContentWrapper').element as HTMLElement
    const callback = vi.fn()

    delegate.scrollTo(0, 100, 100, callback)
    frame?.(50)
    expect(delegate.getScrollTop()).toBeCloseTo(50)
    expect(callback).not.toHaveBeenCalled()
    frame?.(100)
    expect(delegate.getScrollTop()).toBe(100)
    expect(callback).toHaveBeenCalledOnce()
    wrapper.unmount()
    expect(scroller.isConnected).toBe(false)
  })

  it('handles a slotted DynamicPageHeader pin button as a user interaction', async () => {
    const wrapper = mount(Ui5DynamicPage, {
      slots: {
        title: '<h1>Orders</h1>',
        header: '<div><button class="sapFDynamicPageHeaderPinButton">Pin</button></div>',
      },
    })
    const button = wrapper.get('.sapFDynamicPageHeaderPinButton')

    await button.trigger('click')
    expect(wrapper.classes()).toContain('sapFDynamicPageHeaderPinned')
    expect(wrapper.emitted('pinnedStateChange')?.[0]?.[0]).toMatchObject({ parameters: { pinned: true } })

    await button.trigger('click')
    expect(wrapper.classes()).not.toContain('sapFDynamicPageHeaderPinned')
    expect(wrapper.emitted('pinnedStateChange')?.[1]?.[0]).toMatchObject({ parameters: { pinned: false } })
    wrapper.unmount()
  })

  it('applies DynamicPageAccessibleLandmarkInfo roles and labels to the corresponding containers', () => {
    const wrapper = mount(Ui5DynamicPage, {
      props: {
        id: 'landmarks',
        showFooter: true,
        landmarkInfo: {
          rootRole: 'Region',
          rootLabel: 'Sales page',
          headerRole: 'Banner',
          headerLabel: 'Orders heading',
          contentRole: 'Main',
          contentLabel: 'Order list',
          footerRole: 'ContentInfo',
          footerLabel: 'Page actions',
        },
      },
      slots: { title: '<h1>Orders</h1>', header: '<div>Filters</div>', default: '<div>Table</div>', footer: 'Actions' },
    })

    expect(wrapper.attributes('role')).toBe('region')
    expect(wrapper.attributes('aria-label')).toBe('Sales page')
    expect(wrapper.get('#landmarks-header').element.tagName).toBe('DIV')
    expect(wrapper.get('#landmarks-header').attributes('role')).toBe('banner')
    expect(wrapper.get('#landmarks-header').attributes('aria-label')).toBe('Orders heading')
    expect(wrapper.get('#landmarks-content').attributes('role')).toBe('main')
    expect(wrapper.get('#landmarks-content').attributes('aria-label')).toBe('Order list')
    expect(wrapper.get('#landmarks-footerWrapper').element.tagName).toBe('DIV')
    expect(wrapper.get('#landmarks-footerWrapper').attributes('role')).toBe('contentinfo')
    expect(wrapper.get('#landmarks-footerWrapper').attributes('aria-label')).toBe('Page actions')
    wrapper.unmount()
  })

  it('does not auto-snap pinned or preserved headers or when scrolling cannot pass the snap point', async () => {
    const wrapper = mount(Ui5DynamicPage, {
      slots: { title: '<h1>Orders</h1>', header: '<div>Filters<button class="sapFDynamicPageHeaderPinButton">Pin</button></div>' },
    })
    const api = wrapper.vm as unknown as Ui5DynamicPagePublicApi
    const scroller = wrapper.get('.sapFDynamicPageContentWrapper')
    const header = wrapper.get('.sapFDynamicPageHeaderWrapper')
    vi.spyOn(header.element, 'getBoundingClientRect').mockReturnValue({ height: 80 } as DOMRect)
    Object.defineProperties(scroller.element, {
      clientHeight: { configurable: true, value: 500 },
      scrollHeight: { configurable: true, value: 580 },
    })
    Object.assign(scroller.element, { scrollTop: 80 })
    await scroller.trigger('scroll')
    expect(api.getHeaderExpanded()).toBe(true)

    Object.defineProperty(scroller.element, 'scrollHeight', { configurable: true, value: 1000 })
    api.setHeaderPinned(true)
    await scroller.trigger('scroll')
    expect(api.getHeaderExpanded()).toBe(true)

    api.setHeaderPinned(false)
    api.setPreserveHeaderStateOnScroll(true)
    await scroller.trigger('scroll')
    expect(api.getHeaderExpanded()).toBe(true)
    wrapper.unmount()
  })

  it('applies preserveHeaderStateOnScroll only while title and header fit within 60% of the page', async () => {
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (this.classList.contains('sapFDynamicPage'))
        return { width: 1000, height: 300 } as DOMRect
      if (this.classList.contains('sapFDynamicPageTitleWrapper'))
        return { width: 1000, height: 40 } as DOMRect
      if (this.classList.contains('sapFDynamicPageHeader'))
        return { width: 1000, height: 140 } as DOMRect
      return { width: 1000, height: 0 } as DOMRect
    })
    const pinnable = mount(Ui5DynamicPage, {
      slots: { title: '<h1>Orders</h1>', header: '<button class="sapFDynamicPageHeaderPinButton">Pin</button>' },
    })
    await pinnable.get('.sapFDynamicPageHeaderPinButton').trigger('click')
    expect(pinnable.classes()).toContain('sapFDynamicPageHeaderPinned')
    expect(pinnable.emitted('pinnedStateChange')?.[0]?.[0]).toMatchObject({ parameters: { pinned: true } })
    pinnable.unmount()

    vi.restoreAllMocks()
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (this.classList.contains('sapFDynamicPage'))
        return { width: 1000, height: 300 } as DOMRect
      if (this.classList.contains('sapFDynamicPageTitleWrapper'))
        return { width: 1000, height: 40 } as DOMRect
      if (this.classList.contains('sapFDynamicPageHeader'))
        return { width: 1000, height: 140 } as DOMRect
      return { width: 1000, height: 0 } as DOMRect
    })
    const wrapper = mount(Ui5DynamicPage, {
      props: { preserveHeaderStateOnScroll: true },
      slots: { title: '<h1>Orders</h1>', header: '<div>Filters</div>' },
    })
    const scroller = wrapper.get('.sapFDynamicPageContentWrapper')
    Object.defineProperties(scroller.element, {
      clientHeight: { configurable: true, value: 500 },
      scrollHeight: { configurable: true, value: 1000 },
    })
    Object.assign(scroller.element, { scrollTop: 300 })
    await scroller.trigger('scroll')
    expect(visibleText(wrapper.get('[id$="-stickyPlaceholder"]'))).toBe('Filters')
    expect(wrapper.get('.sapFDynamicPageHeaderWrapper').text()).toBe('')
    expect(wrapper.get('.sapFDynamicPageTitleWrapper').classes()).not.toContain('sapFDynamicPageTitleSnapped')
    wrapper.unmount()

    vi.restoreAllMocks()
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      if (this.classList.contains('sapFDynamicPage'))
        return { width: 1000, height: 300 } as DOMRect
      if (this.classList.contains('sapFDynamicPageTitleWrapper'))
        return { width: 1000, height: 40 } as DOMRect
      if (this.classList.contains('sapFDynamicPageHeader'))
        return { width: 1000, height: 160 } as DOMRect
      if (this.classList.contains('sapFDynamicPageHeaderWrapper'))
        return { width: 1000, height: 160 } as DOMRect
      return { width: 1000, height: 0 } as DOMRect
    })
    const oversized = mount(Ui5DynamicPage, {
      props: { preserveHeaderStateOnScroll: true },
      slots: { title: '<h1>Orders</h1>', header: '<button class="sapFDynamicPageHeaderPinButton">Pin</button>' },
    })
    const oversizedApi = oversized.vm as unknown as Ui5DynamicPagePublicApi
    const oversizedScroller = oversized.get('.sapFDynamicPageContentWrapper')
    Object.defineProperties(oversizedScroller.element, {
      clientHeight: { configurable: true, value: 500 },
      scrollHeight: { configurable: true, value: 1000 },
    })
    await oversized.get('.sapFDynamicPageHeaderPinButton').trigger('click')
    expect(oversized.emitted('pinnedStateChange')).toBeUndefined()
    oversizedApi.setHeaderPinned(true)
    expect(oversized.classes()).not.toContain('sapFDynamicPageHeaderPinned')
    Object.assign(oversizedScroller.element, { scrollTop: 160 })
    await oversizedScroller.trigger('scroll')
    expect(oversizedApi.getHeaderExpanded()).toBe(false)
    expect(visibleText(oversized.get('.sapFDynamicPageHeaderWrapper'))).toBe('Pin')
    oversized.unmount()
  })

  it('exposes the OpenUI5 properties, aggregations, and pinned event contract', () => {
    const wrapper = mount(Ui5DynamicPage)
    const api = wrapper.vm as unknown as Ui5DynamicPagePublicApi

    expect(api.getMetadata()).toBe(ui5DynamicPageMetadata)
    expect(api.isA(['sap.f.DynamicPage', 'sap.ui.core.Control'])).toBe(true)
    expect(api.getHeaderExpanded()).toBe(true)
    expect(api.getShowFooter()).toBe(false)
    expect(api.getBackgroundDesign()).toBe('Standard')
    api.setHeaderPinned(true)
    expect(api.getHeaderPinned()).toBe(true)
    api.setHeaderPinned(false)
    expect(api.getHeaderPinned()).toBe(false)
    expect(wrapper.emitted('pinnedStateChange')).toBeUndefined()
    expect(ui5DynamicPageMetadata.getDefaultAggregationName()).toBe('content')
    expect(ui5DynamicPageMetadata.getProperty('fitContent')?.defaultValue).toBe(false)
    expect(ui5DynamicPageMetadata.getAggregation('title')?.type).toBe('sap.f.DynamicPageTitle')
    expect(ui5DynamicPageMetadata.getAssociation('stickySubheaderProvider')?.type).toBe('sap.f.IDynamicPageStickyContent')
    expect(ui5DynamicPageMetadata.getEvent('pinnedStateChange')?.parameters?.pinned?.type).toBe('boolean')
    wrapper.unmount()
  })

  it('sets and renders single aggregations through the public API', async () => {
    const wrapper = mount(Ui5DynamicPage, {
      slots: { title: '<h1>Original title</h1>', header: '<div>Original header</div>', default: '<main>Original content</main>', footer: '<div>Original footer</div>' },
    })
    const api = wrapper.vm as unknown as Ui5DynamicPagePublicApi
    const title = h('h1', { class: 'imperative-title' }, 'Updated title')
    const header = h('div', { class: 'imperative-header' }, 'Updated header')
    const content = h('main', { class: 'imperative-content' }, 'Updated content')
    const footer = h('div', { class: 'imperative-footer' }, 'Updated footer')

    expect((api.getTitle() as { children?: unknown }).children).toBe('Original title')
    expect(api.setTitle(title).setHeader(header).setContent(content).setFooter(footer).getId()).toBe(api.getId())
    await nextTick()

    expect(api.getTitle()).toBe(title)
    expect(api.getHeader()).toBe(header)
    expect(api.getContent()).toBe(content)
    expect(api.getFooter()).toBe(footer)
    expect(wrapper.get('.imperative-title').text()).toBe('Updated title')
    expect(wrapper.get('.imperative-header').text()).toBe('Updated header')
    expect(wrapper.get('.imperative-content').text()).toBe('Updated content')
    expect(wrapper.get('.imperative-footer').text()).toBe('Updated footer')
    expect(wrapper.classes()).toContain('sapFDynamicPageTitleClickEnabled')
    expect(wrapper.find('.sapFDynamicPageFooter').exists()).toBe(true)
    expect(wrapper.emitted('update:title')?.[0]).toEqual([title])
    expect(wrapper.emitted('update:header')?.[0]).toEqual([header])
    expect(wrapper.emitted('update:content')?.[0]).toEqual([content])
    expect(wrapper.emitted('update:footer')?.[0]).toEqual([footer])

    api.setHeader(null).setFooter(null).setTitle(null).setContent(null)
    await nextTick()
    expect(wrapper.classes()).not.toContain('sapFDynamicPageTitleClickEnabled')
    expect(wrapper.find('.sapFDynamicPageFooter').exists()).toBe(false)
    expect(wrapper.get('.sapFDynamicPageContent').text()).toBe('')
    wrapper.unmount()
  })

  it('sets landmarkInfo through the public API and updates rendered accessibility state', async () => {
    const wrapper = mount(Ui5DynamicPage)
    const api = wrapper.vm as unknown as Ui5DynamicPagePublicApi
    const landmarkInfo = { rootRole: 'Region' as const, rootLabel: 'Orders' }

    expect(api.setLandmarkInfo(landmarkInfo).getId()).toBe(api.getId())
    await nextTick()
    expect(api.getLandmarkInfo()).toMatchObject(landmarkInfo)
    expect(wrapper.attributes('role')).toBe('region')
    expect(wrapper.attributes('aria-label')).toBe('Orders')
    expect(wrapper.emitted('update:landmarkInfo')?.[0]).toEqual([landmarkInfo])
    wrapper.unmount()
  })

  it('inherits Control visibility and renders the SAP hidden placeholder', async () => {
    const wrapper = mount(Ui5DynamicPage, { props: { id: 'invisible-page', visible: false } })
    const api = wrapper.vm as unknown as Ui5DynamicPagePublicApi

    expect(api.getVisible()).toBe(false)
    expect(api.getProperty('visible')).toBe(false)
    expect(api.getMetadata().getProperty('visible')?.defaultValue).toBe(true)
    expect(wrapper.find('#invisible-page').exists()).toBe(false)
    expect(wrapper.get('#sap-ui-invisible-invisible-page').classes()).toContain('sapUiHiddenPlaceholder')
    api.setVisible(true)
    await nextTick()
    expect(api.getVisible()).toBe(true)
    expect(wrapper.get('#invisible-page').classes()).toContain('sapFDynamicPage')
    expect(wrapper.find('.sapUiHiddenPlaceholder').exists()).toBe(false)
    expect(wrapper.emitted('update:visible')?.[0]).toEqual([true])
    expect(api.getIdForLabel()).toBe('invisible-page')
    api.addStyleClass('custom-layout compact-mode').addStyleClass('custom-layout')
    await nextTick()
    expect(api.hasStyleClass('custom-layout compact-mode')).toBe(true)
    expect(wrapper.classes()).toContain('custom-layout')
    expect(wrapper.classes()).toContain('compact-mode')
    api.toggleStyleClass('compact-mode', false).toggleStyleClass('rtl-aware')
    await nextTick()
    expect(api.hasStyleClass('compact-mode')).toBe(false)
    expect(api.hasStyleClass('rtl-aware')).toBe(true)
    api.removeStyleClass('custom-layout')
    await nextTick()
    expect(wrapper.classes()).not.toContain('custom-layout')
    wrapper.unmount()
  })

  it('implements inherited generic and named aggregation lifecycle methods', async () => {
    const wrapper = mount(Ui5DynamicPage)
    const api = wrapper.vm as unknown as Ui5DynamicPagePublicApi
    const content = h('main', 'Managed content')
    const layoutData = { getParent: () => api }

    api.setAggregation('content', content)
    await nextTick()
    expect(api.getAggregation('content')).toBe(content)
    expect(wrapper.get('.sapFDynamicPageContent').text()).toBe('Managed content')
    expect(api.destroyContent()).toBeDefined()
    await nextTick()
    expect(api.getContent()).toBeNull()

    api.setTooltip('Dynamic page tooltip')
    await nextTick()
    expect(api.getAggregation('tooltip')).toBe('Dynamic page tooltip')
    expect(api.getTooltip()).toBe('Dynamic page tooltip')
    expect(api.getTooltip_AsString()).toBe('Dynamic page tooltip')
    expect(api.getTooltip_Text()).toBe('Dynamic page tooltip')
    expect(wrapper.attributes('title')).toBe('Dynamic page tooltip')
    const richTooltip = h('div', { class: 'dynamic-page-tooltip' }, 'Rich tooltip')
    api.setTooltip(richTooltip)
    await nextTick()
    expect(api.getTooltip()).toBe(richTooltip)
    expect(api.getTooltip_AsString()).toBeUndefined()
    expect(wrapper.attributes('title')).toBeUndefined()
    api.setLayoutData(layoutData)
    expect(api.getAggregation('layoutData')).toMatchObject(layoutData)
    expect(api.destroyLayoutData()).toBeDefined()
    expect(api.getLayoutData()).toBeNull()

    api.addCustomData('first').insertCustomData('second', 1)
    expect(api.getCustomData()).toEqual(['first', 'second'])
    expect(api.indexOfCustomData('second')).toBe(1)
    expect(api.indexOfAggregation('customData', 'second')).toBe(1)
    expect(api.indexOfAggregation('content', content)).toBe(-2)
    expect(() => api.setAggregation('customData', [])).toThrow(/Use addAggregation or insertAggregation/)
    expect(() => api.removeAggregation('content', content)).toThrow(/multiple aggregations/)
    expect(api.removeCustomData('first')).toBe('first')
    expect(api.removeAllCustomData()).toEqual(['second'])
    expect(api.getCustomData()).toEqual([])

    api.addDependent('one').insertDependent('zero', 0)
    expect(api.getDependents()).toEqual(['zero', 'one'])
    expect(api.removeDependent(0)).toBe('zero')
    expect(api.removeAllDependents()).toEqual(['one'])

    api.addDragDropConfig('drag').addDragDropConfig('drop')
    expect(api.indexOfDragDropConfig('drop')).toBe(1)
    expect(api.removeDragDropConfig('drag')).toBe('drag')
    expect(api.removeAllDragDropConfig()).toEqual(['drop'])
    wrapper.unmount()
  })

  it('emits breakpointChange when the observed control width enters a new media range', async () => {
    let resize: ResizeObserverCallback | undefined
    let observedWidth = 600
    class ResizeObserverMock {
      constructor(callback: ResizeObserverCallback) {
        resize = callback
      }

      observe(target: Element) {
        vi.spyOn(target, 'getBoundingClientRect').mockImplementation(() => ({ width: observedWidth, height: 500 } as DOMRect))
        resize?.([], this as unknown as ResizeObserver)
      }

      disconnect = vi.fn()
      unobserve = vi.fn()
    }
    vi.stubGlobal('ResizeObserver', ResizeObserverMock)
    const wrapper = mount(Ui5DynamicPage)
    const api = wrapper.vm as unknown as Ui5DynamicPagePublicApi
    const breakpointHandler = vi.fn()
    api.attachBreakpointChange(breakpointHandler)

    expect(wrapper.emitted('breakpointChange')?.[0]?.[0]).toMatchObject({
      type: 'breakpointChange',
      parameters: { currentRange: 'Phone', currentWidth: 600 },
    })
    await nextTick()
    expect(wrapper.classes()).toContain('sapFDynamicPage-Std-Phone')
    observedWidth = 601
    resize?.([], {} as ResizeObserver)
    await nextTick()
    expect(wrapper.classes()).toContain('sapFDynamicPage-Std-Tablet')
    observedWidth = 1024
    resize?.([], {} as ResizeObserver)
    await nextTick()
    observedWidth = 1025
    resize?.([], {} as ResizeObserver)
    await nextTick()
    expect(wrapper.classes()).toContain('sapFDynamicPage-Std-Desktop')
    observedWidth = 1440
    resize?.([], {} as ResizeObserver)
    await nextTick()
    expect(wrapper.classes()).toContain('sapFDynamicPage-Std-Desktop-XL')

    expect(wrapper.emitted<[Ui5DynamicPageBreakpointChangeEvent]>('breakpointChange')?.map(([event]) => event.parameters.currentRange)).toEqual([
      'Phone',
      'Tablet',
      'Desktop',
      'DesktopExtraLarge',
    ])
    expect(breakpointHandler).toHaveBeenCalledTimes(3)
    expect(breakpointHandler.mock.calls[0]?.[0].getParameter('currentRange')).toBe('Tablet')
    wrapper.unmount()
  })
})
