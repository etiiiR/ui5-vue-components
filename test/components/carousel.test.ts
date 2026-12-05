import type { Ui5CarouselPage, Ui5CarouselPageChangedEvent, Ui5CarouselPublicApi } from '../../packages/ui5-vue/src/ui5Carousel'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import Ui5Carousel from '../../packages/ui5-vue/src/Ui5Carousel.vue'
import Ui5IllustratedMessage from '../../packages/ui5-vue/src/Ui5IllustratedMessage.vue'

describe('ui5Carousel activePage association', () => {
  const pages: Ui5CarouselPage[] = [
    { id: 'first' },
    { id: 'second' },
    { id: 'third' },
  ]

  it('uses the first page association by default and resolves an ID', async () => {
    const wrapper = mount(Ui5Carousel, { props: { pages } })
    const api = wrapper.vm as unknown as Ui5CarouselPublicApi

    expect(api.getActivePage()).toBe('first')
    expect(api.getFocusDomRef()?.id).toBe(`${wrapper.attributes('id')}-first-slide`)
    api.setActivePage('second')
    await wrapper.vm.$nextTick()

    expect(api.getActivePage()).toBe('second')
    expect(wrapper.findAll('.sapMCrslItem').map(item => item.classes().includes('sapMCrslActive'))).toEqual([false, true, false])
    expect(wrapper.emitted('update:activePage')?.at(-1)).toEqual(['second'])
  })

  it('renders and returns the empty-page focus target when there are no pages', () => {
    const wrapper = mount(Ui5Carousel)
    const api = wrapper.vm as unknown as Ui5CarouselPublicApi

    expect(api.getFocusDomRef()?.id).toBe(`${wrapper.attributes('id')}-noData`)
    expect(wrapper.find('.sapMCrslNoDataItem').exists()).toBe(true)
    expect(wrapper.find('.sapMIllustratedMessage').exists()).toBe(true)
  })

  it('resizes the empty IllustratedMessage and reconnects it after the carousel is shown', async () => {
    const observers = new Map<Element, { notify: () => void, disconnect: ReturnType<typeof vi.fn<() => void>> }>()
    class ResizeObserverStub {
      private target: Element | null = null

      constructor(private readonly callback: ResizeObserverCallback) {}

      observe(target: Element) {
        this.target = target
        observers.set(target, {
          notify: () => this.callback([], this as unknown as ResizeObserver),
          disconnect: vi.fn(),
        })
      }

      unobserve() {}

      disconnect() {
        if (this.target)
          observers.get(this.target)?.disconnect()
      }
    }
    const originalResizeObserver = Object.getOwnPropertyDescriptor(globalThis, 'ResizeObserver')
    Object.defineProperty(globalThis, 'ResizeObserver', { configurable: true, writable: true, value: ResizeObserverStub })
    const fetch = vi.spyOn(globalThis, 'fetch').mockResolvedValue({ ok: true, text: async () => '<svg viewBox="0 0 128 128"><path d="M0 0" /></svg>' } as Response)
    const wrapper = mount(Ui5Carousel, { props: { id: 'responsive-empty-carousel' } })

    function sizeMessage(width: number, height: number) {
      const message = wrapper.findComponent(Ui5IllustratedMessage)
      const root = message.element
      Object.defineProperties(root, {
        offsetWidth: { configurable: true, value: width },
        offsetHeight: { configurable: true, value: height },
      })
      observers.get(root)?.notify()
      return message
    }

    try {
      await nextTick()
      const firstRoot = wrapper.findComponent(Ui5IllustratedMessage).element
      sizeMessage(800, 500)
      await nextTick()
      expect(wrapper.findComponent(Ui5IllustratedMessage).classes()).toContain('sapMIllustratedMessage-Scene')
      expect(wrapper.find('.sapMIllustration use').attributes('href')).toBe('#sapIllus-Scene-NoData')

      await wrapper.setProps({ visible: false })
      expect(observers.get(firstRoot)?.disconnect).toHaveBeenCalledOnce()
      expect(wrapper.findComponent(Ui5IllustratedMessage).exists()).toBe(false)

      await wrapper.setProps({ visible: true })
      const restored = sizeMessage(800, 400)
      await nextTick()
      expect(restored.classes()).toContain('sapMIllustratedMessage-Dialog')
      expect(wrapper.find('.sapMIllustration use').attributes('href')).toBe('#sapIllus-Dialog-NoData')
    }
    finally {
      wrapper.unmount()
      fetch.mockRestore()
      if (originalResizeObserver)
        Object.defineProperty(globalThis, 'ResizeObserver', originalResizeObserver)
      else
        Reflect.deleteProperty(globalThis, 'ResizeObserver')
    }
  })

  it('does not handle carousel arrow keys from interactive page content', async () => {
    const wrapper = mount(Ui5Carousel, {
      props: { id: 'nested-key-carousel', pages },
      slots: { page: '<button type="button">Page action</button>' },
    })
    const api = wrapper.vm as unknown as Ui5CarouselPublicApi
    const event = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true })

    wrapper.get('button').element.dispatchEvent(event)
    await nextTick()

    expect(api.getActivePage()).toBe('first')
    expect(event.defaultPrevented).toBe(false)
    wrapper.unmount()
  })

  it('moves focus ten pages on PageUp when focus is on a slide', async () => {
    const longPages = Array.from({ length: 12 }, (_, index) => ({ id: `page-${index}` }))
    const wrapper = mount(Ui5Carousel, { attachTo: document.body, props: { id: 'page-up-carousel', pages: longPages } })
    const api = wrapper.vm as unknown as Ui5CarouselPublicApi
    const event = new KeyboardEvent('keydown', { key: 'PageUp', bubbles: true, cancelable: true })

    wrapper.get('.sapMCrslItem').element.dispatchEvent(event)
    await nextTick()

    expect(api.getActivePage()).toBe('page-10')
    expect(document.activeElement?.id).toBe('page-up-carousel-page-10-slide')
    expect(event.defaultPrevented).toBe(true)
    wrapper.unmount()
  })

  it('accepts the page control object and keeps page-change event ordering', async () => {
    const wrapper = mount(Ui5Carousel, { props: { pages } })
    const api = wrapper.vm as unknown as Ui5CarouselPublicApi

    api.setActivePage(pages[2]!)
    await wrapper.vm.$nextTick()

    expect(wrapper.emitted<[Ui5CarouselPageChangedEvent]>('beforePageChanged')).toHaveLength(1)
    expect(wrapper.emitted<[Ui5CarouselPageChangedEvent]>('pageChanged')).toHaveLength(1)
    expect(wrapper.emitted<[Ui5CarouselPageChangedEvent]>('beforePageChanged')?.[0]?.[0].parameters).toMatchObject({
      oldActivePageId: 'first',
      newActivePageId: 'third',
      activePages: [2],
    })
    expect(api.getActivePage()).toBe('third')
  })

  it('preserves an unknown page ID association while showing the first page', async () => {
    const wrapper = mount(Ui5Carousel, { props: { pages } })
    const api = wrapper.vm as unknown as Ui5CarouselPublicApi

    api.setActivePage('third')
    api.setActivePage('missing')
    await wrapper.vm.$nextTick()

    expect(api.getActivePage()).toBe('missing')
    expect(wrapper.findAll('.sapMCrslItem').map(item => item.classes().includes('sapMCrslActive'))).toEqual([true, false, false])
    expect(wrapper.emitted('update:activePage')?.at(-1)).toEqual(['missing'])
    expect(wrapper.emitted<[Ui5CarouselPageChangedEvent]>('pageChanged')?.at(-1)?.[0].parameters).toMatchObject({
      oldActivePageId: 'third',
      newActivePageId: 'first',
      activePages: [0],
    })
  })

  it('clears the association for non-control values instead of treating numbers as indexes', async () => {
    const wrapper = mount(Ui5Carousel, { props: { pages } })
    const api = wrapper.vm as unknown as Ui5CarouselPublicApi

    ;(api.setActivePage as (page: unknown) => Ui5CarouselPublicApi)(1)
    await wrapper.vm.$nextTick()

    expect(api.getActivePage()).toBeNull()
    expect(wrapper.emitted('update:activePage')).toBeUndefined()
    expect(wrapper.emitted<[Ui5CarouselPageChangedEvent]>('pageChanged')).toBeUndefined()
  })

  it('renders the configured visible page count and scrolls by one page by default', async () => {
    const wrapper = mount(Ui5Carousel, { props: { pages } })
    const api = wrapper.vm as unknown as Ui5CarouselPublicApi
    const layout = { visiblePagesCount: 2 }

    api.setCustomLayout(layout)
    await wrapper.vm.$nextTick()

    expect(api.getCustomLayout()).toBe(layout)
    expect(wrapper.findAll('.sapMCrslItem').filter(page => page.classes().includes('sapMCrslActive'))).toHaveLength(2)
    api.next()
    await wrapper.vm.$nextTick()

    expect(api.getActivePage()).toBe('second')
    expect(wrapper.findAll('.sapMCrslItem').filter(page => page.classes().includes('sapMCrslActive'))).toHaveLength(2)
    expect(wrapper.emitted<[Ui5CarouselPageChangedEvent]>('pageChanged')?.[0]?.[0].parameters.activePages).toEqual([1, 2])
  })

  it('advances by all visible pages in VisiblePages scroll mode and clamps at the end', async () => {
    const wrapper = mount(Ui5Carousel, { props: { pages } })
    const api = wrapper.vm as unknown as Ui5CarouselPublicApi

    api.setCustomLayout({ visiblePagesCount: 2, scrollMode: 'VisiblePages' })
    api.next()
    await wrapper.vm.$nextTick()

    expect(api.getActivePage()).toBe('second')
    expect(wrapper.emitted<[Ui5CarouselPageChangedEvent]>('pageChanged')?.[0]?.[0].parameters.activePages).toEqual([1, 2])
    expect(wrapper.get('.sapMCrslNext').classes().includes('sapMCrslRightmost')).toBe(true)
  })

  it('recalculates responsive page count on resize and disables looping', async () => {
    let resizeCallback: ResizeObserverCallback | undefined
    let width = 500
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return this.classList.contains('sapMCrsl') ? width : 0
    })
    vi.stubGlobal('ResizeObserver', class {
      constructor(callback: ResizeObserverCallback) {
        resizeCallback = callback
      }

      observe() {
        resizeCallback?.([], this as unknown as ResizeObserver)
      }

      disconnect() {}
    })
    const wrapper = mount(Ui5Carousel, { props: { pages: [...pages, { id: 'fourth' }], loop: true } })
    const api = wrapper.vm as unknown as Ui5CarouselPublicApi
    api.setCustomLayout({ responsive: true, minPageWidth: 148 })
    await wrapper.vm.$nextTick()

    expect(wrapper.findAll('.sapMCrslItem').filter(page => page.classes().includes('sapMCrslActive'))).toHaveLength(3)
    api.next()
    await wrapper.vm.$nextTick()
    expect(api.getActivePage()).toBe('second')
    expect(wrapper.get('.sapMCrslNext').classes().includes('sapMCrslRightmost')).toBe(true)

    width = 300
    resizeCallback?.([], {} as ResizeObserver)
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('.sapMCrslItem').filter(page => page.classes().includes('sapMCrslActive'))).toHaveLength(1)
    expect(wrapper.get('.sapMCrslNext').classes().includes('sapMCrslRightmost')).toBe(false)

    wrapper.unmount()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })
})

describe('ui5Carousel deprecated busy indicator API', () => {
  it('keeps the deprecated setter as a no-op and the getter always returns false', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mount(Ui5Carousel)
    const api = wrapper.vm as unknown as Ui5CarouselPublicApi

    expect(api.getShowBusyIndicator()).toBe(false)
    const chainable = api.setShowBusyIndicator()
    expect(chainable.getId()).toBe(api.getId())
    expect(api.getShowBusyIndicator()).toBe(false)
    expect(warn).toHaveBeenCalledTimes(3)
    expect(warn).toHaveBeenNthCalledWith(1, 'sap.m.Carousel: Deprecated function \'getShowBusyIndicator\' called. Does nothing.')
    expect(warn).toHaveBeenNthCalledWith(2, 'sap.m.Carousel: Deprecated function \'setShowBusyIndicator\' called. Does nothing.')
    expect(wrapper.props('showBusyIndicator')).toBe(true)

    warn.mockRestore()
  })
})

describe('ui5Carousel managed properties', () => {
  it('exposes SAP getters, setters, generic property access, defaults, and validation', async () => {
    const wrapper = mount(Ui5Carousel, { props: { pages: [{ id: 'first' }, { id: 'second' }] } })
    const api = wrapper.vm as unknown as Ui5CarouselPublicApi

    expect(api.getHeight()).toBe('100%')
    expect(api.getWidth()).toBe('100%')
    expect(api.getLoop()).toBe(false)
    expect(api.getShowPageIndicator()).toBe(true)
    expect(api.getPageIndicatorPlacement()).toBe('Bottom')
    expect(api.getArrowsPlacement()).toBe('Content')
    expect(api.getBackgroundDesign()).toBe('Translucent')
    expect(api.getPageIndicatorBackgroundDesign()).toBe('Solid')
    expect(api.getPageIndicatorBorderDesign()).toBe('Solid')
    expect(api.getProperty('showBusyIndicator')).toBe(true)

    api.setHeight('50vh').setWidth('calc(100% - 1rem)').setLoop(true).setShowPageIndicator(false).setPageIndicatorPlacement('OverContentTop').setArrowsPlacement('PageIndicator').setBackgroundDesign('Solid').setPageIndicatorBackgroundDesign('Translucent').setPageIndicatorBorderDesign('None')
    await wrapper.vm.$nextTick()

    expect(wrapper.attributes('style')).toContain('height: 50vh')
    expect(wrapper.attributes('style')).toContain('width: calc(100% - 1rem)')
    expect(wrapper.classes()).toContain('sapMCrslBackground-Solid')
    expect(wrapper.find('.sapMCrslControlsNoArrows').exists()).toBe(false)
    expect(api.getProperty('loop')).toBe(true)
    expect(wrapper.emitted('update:height')?.[0]).toEqual(['50vh'])
    expect(wrapper.emitted('update:pageIndicatorBorderDesign')?.[0]).toEqual(['None'])

    api.setProperty('height', null)
    expect(api.getHeight()).toBe('100%')
    expect(() => api.setProperty('height', 'invalid-size')).toThrow(/expected sap\.ui\.core\.CSSSize/)
    expect(() => api.setProperty('loop', 'true')).toThrow(/expected boolean/)
    expect(() => api.setProperty('backgroundDesign', 'Invalid')).toThrow(/expected sap\.m\.BackgroundDesign/)
    expect(() => api.setProperty('backgroundDesign', { toString: () => 'Solid' })).toThrow(/expected sap\.m\.BackgroundDesign/)
    expect(api.getHeight()).toBe('100%')
  })
})

describe('ui5Carousel pages aggregation API', () => {
  it('looks up and removes pages by control or ID and destroys all pages chainably', async () => {
    const first = { id: 'first' }
    const second = { id: 'second' }
    const wrapper = mount(Ui5Carousel, { props: { pages: [first, second] } })
    const api = wrapper.vm as unknown as Ui5CarouselPublicApi

    expect(api.indexOfPage(first)).toBe(0)
    expect(api.indexOfPage('second')).toBe(1)
    expect(api.indexOfPage('missing')).toBe(-1)
    expect(api.removePage('first')).toBe(first)
    expect(api.getPages()).toEqual([second])
    expect(api.removePage({ id: 'second' })).toBe(second)
    expect(api.getPages()).toEqual([])
    expect(api.removePage(0 as unknown as string)).toBeNull()
    api.addPage(first)
    api.addPage(second)
    expect(api.destroyPages().getId()).toBe(api.getId())
    expect(api.getPages()).toEqual([])
    expect(wrapper.emitted('update:pages')?.at(-1)).toEqual([[]])
    await wrapper.vm.$nextTick()
  })
})

describe('ui5Carousel interaction parity', () => {
  const pages = Array.from({ length: 5 }, (_, index) => ({ id: `page-${index}` }))

  it('keeps offscreen slides in the track and exposes decorative indicators without extra tab stops', async () => {
    const wrapper = mount(Ui5Carousel, { props: { pages } })
    expect(wrapper.attributes('tabindex')).toBeUndefined()
    expect(wrapper.findAll('.sapMCrslBulleted > span')).toHaveLength(5)
    expect(wrapper.findAll('.sapMCrslBulleted [tabindex], .sapMCrslBulleted button')).toHaveLength(0)
    expect(wrapper.findAll('.sapMCrslItem').every(page => !page.attributes('style')?.includes('display: none'))).toBe(true)
    await wrapper.get('.sapMCrslBulleted > span[data-slide="3"]').trigger('click')
    expect((wrapper.vm as unknown as Ui5CarouselPublicApi).getActivePage()).toBe('page-0')
    await wrapper.get('.sapMCrslNext').trigger('click')
    expect(wrapper.get('.sapMCrslInner').attributes('style')).toContain('translateX(calc(-100% + -16px))')
    expect(wrapper.findAll('[role="listitem"]').map(page => page.attributes('aria-hidden'))).toEqual(['true', 'false', 'true', 'true', 'true'])
    wrapper.unmount()
  })

  it('combines indicator arrows and bullets in one bar, retaining arrows when the indicator is hidden', async () => {
    const wrapper = mount(Ui5Carousel, { props: { pages, arrowsPlacement: 'PageIndicator' } })
    expect(wrapper.findAll('.sapMCrslControls')).toHaveLength(1)
    expect(wrapper.get('.sapMCrslControlsContainer').findAll('.sapMCrslArrow')).toHaveLength(2)
    expect(wrapper.find('.sapMCrslControlsNoArrows').exists()).toBe(false)
    expect(wrapper.get('.sapMCrslInner').classes()).toContain('sapMCrslBottomArrowsOffset')
    await wrapper.setProps({ showPageIndicator: false })
    expect(wrapper.get('.sapMCrslBulleted').classes()).toContain('sapMCrslPageIndicatorHidden')
    expect(wrapper.findAll('.sapMCrslArrow')).toHaveLength(2)
    wrapper.unmount()
  })

  it.each([
    ['ArrowUp', 1],
    ['ArrowDown', 3],
    ['+', 3],
    ['-', 1],
    ['Home', 0],
    ['End', 4],
  ])('handles %s from a focused slide', async (key, expectedIndex) => {
    const wrapper = mount(Ui5Carousel, { attachTo: document.body, props: { pages, activePage: 'page-2' } })
    const slide = wrapper.get('[role="listitem"][aria-posinset="3"]')
    ;(slide.element as HTMLElement).focus()
    await slide.trigger('keydown', { key })
    expect((wrapper.vm as unknown as Ui5CarouselPublicApi).getActivePage()).toBe(`page-${expectedIndex}`)
    expect(document.activeElement?.getAttribute('aria-posinset')).toBe(String(Number(expectedIndex) + 1))
    wrapper.unmount()
  })

  it('moves focus across visible pages before scrolling, independently of VisiblePages scroll mode', async () => {
    const wrapper = mount(Ui5Carousel, { attachTo: document.body, props: { pages, customLayout: { visiblePagesCount: 2, scrollMode: 'VisiblePages' } } })
    const api = wrapper.vm as unknown as Ui5CarouselPublicApi
    ;(wrapper.get('.sapMCrslItem').element as HTMLElement).focus()
    await wrapper.get('.sapMCrslItem').trigger('keydown', { key: 'ArrowRight' })
    expect(api.getActivePage()).toBe('page-0')
    expect(document.activeElement?.getAttribute('aria-posinset')).toBe('2')
    await wrapper.get('[aria-posinset="2"]').trigger('keydown', { key: 'ArrowRight' })
    expect(api.getActivePage()).toBe('page-1')
    expect(document.activeElement?.getAttribute('aria-posinset')).toBe('3')
    wrapper.unmount()
  })

  it('restores page focus at tab boundaries and toggles the remembered content focus with F7', async () => {
    const wrapper = mount(Ui5Carousel, { attachTo: document.body, props: { pages }, slots: { page: '<button>First</button><button>Last</button>' } })
    const before = wrapper.get('[id$="-before"]').element as HTMLElement
    before.focus()
    expect(document.activeElement).toBe(wrapper.get('.sapMCrslItem').element)
    await wrapper.get('.sapMCrslItem').trigger('keydown', { key: 'Tab' })
    const button = wrapper.get('.sapMCrslItem button').element as HTMLElement
    button.focus()
    await wrapper.get('.sapMCrslItem button').trigger('keydown', { key: 'F7' })
    expect(document.activeElement).toBe(wrapper.get('.sapMCrslItem').element)
    await wrapper.get('.sapMCrslItem').trigger('keydown', { key: 'F7' })
    expect(document.activeElement).toBe(button)
    wrapper.unmount()
  })

  it('ignores form input swipes and vertical gestures, and advances after a horizontal drag over 20px', async () => {
    const wrapper = mount(Ui5Carousel, { props: { pages }, slots: { page: '<input aria-label="Page input">' } })
    const api = wrapper.vm as unknown as Ui5CarouselPublicApi
    async function pointer(target: Element, type: string, clientX: number, clientY: number, pointerId: number) {
      const event = new MouseEvent(type, { bubbles: true, clientX, clientY })
      Object.defineProperty(event, 'pointerId', { value: pointerId })
      target.dispatchEvent(event)
      await nextTick()
    }
    await pointer(wrapper.get('input').element, 'pointerdown', 100, 50, 1)
    await pointer(wrapper.element, 'pointermove', 60, 50, 1)
    await pointer(wrapper.element, 'pointerup', 60, 50, 1)
    expect(api.getActivePage()).toBe('page-0')
    await pointer(wrapper.element, 'pointerdown', 100, 50, 2)
    await pointer(wrapper.element, 'pointermove', 60, 150, 2)
    await pointer(wrapper.element, 'pointerup', 60, 150, 2)
    expect(api.getActivePage()).toBe('page-0')
    await pointer(wrapper.element, 'pointerdown', 100, 50, 3)
    await pointer(wrapper.element, 'pointermove', 75, 50, 3)
    await pointer(wrapper.element, 'pointerup', 75, 50, 3)
    expect(api.getActivePage()).toBe('page-1')
    wrapper.unmount()
  })

  it('reacts to document direction changes for keyboard navigation and page positioning', async () => {
    const originalDirection = document.documentElement.dir
    const wrapper = mount(Ui5Carousel, { attachTo: document.body, props: { pages, activePage: 'page-2' } })
    try {
      document.documentElement.dir = 'rtl'
      await new Promise<void>(resolve => setTimeout(resolve, 0))
      ;(wrapper.get('[aria-posinset="3"]').element as HTMLElement).focus()
      await wrapper.get('[aria-posinset="3"]').trigger('keydown', { key: 'ArrowRight' })
      expect((wrapper.vm as unknown as Ui5CarouselPublicApi).getActivePage()).toBe('page-1')
      expect(wrapper.get('.sapMCrslInner').attributes('style')).toContain('translateX(calc(100% + 16px))')
    }
    finally {
      wrapper.unmount()
      document.documentElement.dir = originalDirection
    }
  })

  it('focuses a page after a pointer arrow press while keeping programmatic clicks from moving external focus', async () => {
    const outside = document.createElement('button')
    document.body.append(outside)
    outside.focus()
    const wrapper = mount(Ui5Carousel, { attachTo: document.body, props: { pages } })
    await wrapper.get('.sapMCrslNext').trigger('click')
    expect(document.activeElement).toBe(outside)
    await wrapper.get('.sapMCrslNext').trigger('pointerdown')
    await wrapper.get('.sapMCrslNext').trigger('click')
    expect(document.activeElement?.getAttribute('aria-posinset')).toBe('3')
    wrapper.unmount()
    outside.remove()
  })

  it('preserves consumer classes and styles on the root', () => {
    const wrapper = mount(Ui5Carousel, { props: { pages }, attrs: { class: 'sapUiContentPadding custom-carousel', style: 'border: 2px solid red' } })
    expect(wrapper.classes()).toContain('custom-carousel')
    expect(wrapper.classes()).toContain('sapUiContentPadding')
    expect(wrapper.attributes('style')).toContain('border: 2px solid red')
    wrapper.unmount()
  })
})
