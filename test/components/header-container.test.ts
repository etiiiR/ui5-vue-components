import type { Ui5HeaderContainerPublicApi } from '../../packages/ui5-vue/src/ui5HeaderContainer'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import Ui5HeaderContainer from '../../packages/ui5-vue/src/Ui5HeaderContainer.vue'
import { getUi5HeaderContainerMessages } from '../../packages/ui5-vue/src/ui5HeaderContainerMessages'
import { ui5HeaderContainerMetadata } from '../../packages/ui5-vue/src/ui5HeaderContainerMetadata'
import { sapIconRegistry } from '../../packages/ui5-vue/src/ui5IconRegistry'

describe('ui5HeaderContainer', () => {
  it('uses the pinned SAPUI5 labels for scroll buttons by locale', () => {
    expect(getUi5HeaderContainerMessages('en-US')).toEqual({ previous: 'Previous', next: 'Next' })
    expect(getUi5HeaderContainerMessages('de-DE')).toEqual({ previous: 'Zurück', next: 'Weiter' })
    expect(getUi5HeaderContainerMessages('unknown')).toEqual({ previous: 'Previous', next: 'Next' })
  })

  it('supports inherited Control visibility and SAP hidden placeholder rendering', async () => {
    const wrapper = mount(Ui5HeaderContainer, { props: { id: 'hidden-headers', visible: false } })
    const api = wrapper.vm as unknown as Ui5HeaderContainerPublicApi

    expect(api.getVisible()).toBe(false)
    expect(api.getProperty('visible')).toBe(false)
    expect(api.getDomRef()).toBeNull()
    expect(wrapper.get('.sapUiHiddenPlaceholder').attributes('data-sap-ui')).toBe('sap-ui-invisible-hidden-headers')
    expect(wrapper.find('.sapMHdrCntr').exists()).toBe(false)

    api.setVisible(true)
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()).toBe(wrapper.element)
    expect(wrapper.find('.sapMHdrCntr').exists()).toBe(true)
    expect(wrapper.emitted('update:visible')).toEqual([[true]])

    api.setProperty('visible', false)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapMHdrCntr').exists()).toBe(false)
    expect(wrapper.emitted('update:visible')).toEqual([[true], [false]])
  })

  it('renders the delayed busy layer and blocked layer with control state semantics', async () => {
    const wrapper = mount(Ui5HeaderContainer, { props: { id: 'busy-headers', busy: true, busyIndicatorDelay: 0 } })
    const api = wrapper.vm as unknown as Ui5HeaderContainerPublicApi
    const root = wrapper.get('#busy-headers')

    expect(root.attributes('aria-busy')).toBe('true')
    expect(wrapper.get('#busy-headers-scroll-area').attributes('inert')).toBeDefined()
    expect(wrapper.get('#busy-headers-busyIndicator').attributes()).toMatchObject({
      'role': 'progressbar',
      'tabindex': '0',
      'aria-label': 'Busy',
      'aria-valuetext': 'Please wait',
    })

    api.setBusy(false)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('#busy-headers-busyIndicator').exists()).toBe(false)
    expect(root.attributes('aria-busy')).toBeUndefined()

    api.setBlocked(true)
    await wrapper.vm.$nextTick()
    expect(wrapper.get('#busy-headers-blockedLayer').classes()).toContain('sapUiBlockLayerOnly')
    expect(wrapper.get('#busy-headers-scroll-area').attributes('inert')).toBeDefined()
    api.setBlocked(false)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('#busy-headers-blockedLayer').exists()).toBe(false)
    wrapper.unmount()
  })

  it('honors the busy indicator delay and cancels a pending indicator when busy clears', async () => {
    vi.useFakeTimers()
    const wrapper = mount(Ui5HeaderContainer, { props: { busy: true, busyIndicatorDelay: 500 } })
    const api = wrapper.vm as unknown as Ui5HeaderContainerPublicApi

    try {
      expect(wrapper.find('.sapUiLocalBusyIndicator').exists()).toBe(false)
      api.setBusy(false)
      await nextTick()
      await vi.advanceTimersByTimeAsync(500)
      expect(wrapper.find('.sapUiLocalBusyIndicator').exists()).toBe(false)

      api.setBusy(true)
      await nextTick()
      await vi.advanceTimersByTimeAsync(500)
      await nextTick()
      expect(wrapper.find('.sapUiLocalBusyIndicator').exists()).toBe(true)
    }
    finally {
      wrapper.unmount()
      vi.useRealTimers()
    }
  })

  it('exposes inherited model, style-class and tooltip APIs', async () => {
    const wrapper = mount(Ui5HeaderContainer, { props: { id: 'inherited-header-api' } })
    const api = wrapper.vm as unknown as Ui5HeaderContainerPublicApi
    const model = { name: 'header-model' }
    const tooltipControl = { getText: () => 'Header help' }

    expect(api.getAccessibilityInfo()).toBeNull()
    expect(api.setParent({ id: 'parent' }).getParent()).toEqual({ id: 'parent' })
    api.setParent(null)
    expect(api.setModel(model, 'header').getModel('header')).toBe(model)
    expect(api.hasModel('header')).toBe(true)
    expect(api.getOwnModels().get('header')).toBe(model)
    expect(api.setBindingContext({ getPath: () => '/headers' }, 'header').getBindingContextPath('header')).toBe('/headers')
    expect(api.addStyleClass('custom-header').hasStyleClass('custom-header')).toBe(true)
    expect(wrapper.classes()).toContain('custom-header')

    api.setBusy(true).setBusyIndicatorSize('Large').setFieldGroupIds(['header-form'])
    expect(api.isBusy()).toBe(true)
    expect(api.getBusyIndicatorSize()).toBe('Large')
    expect(api.checkFieldGroupIds('header-form')).toBe(true)
    expect(api.getProperty('fieldGroupIds')).toEqual(['header-form'])
    expect(() => api.setProperty('fieldGroupIds', ['valid', 1] as never)).toThrow(/array of strings/)

    api.setTooltip('Header tooltip')
    await wrapper.vm.$nextTick()
    expect(api.getTooltip_AsString()).toBe('Header tooltip')
    expect(wrapper.attributes('title')).toBe('Header tooltip')
    api.setTooltip(tooltipControl)
    expect(api.getTooltip_Text()).toBe('Header help')
    api.destroyTooltip()
    expect(api.getTooltip()).toBeNull()

    const layoutData = {
      parent: null as unknown,
      getParent() { return this.parent },
      setParent(parent: unknown) { this.parent = parent },
    }
    api.setLayoutData(layoutData)
    expect(api.getLayoutData()).toBe(layoutData)
    expect((layoutData.getParent() as Ui5HeaderContainerPublicApi).getId()).toBe(api.getId())
    expect(api.destroyLayoutData().getLayoutData()).toBeNull()
    expect(layoutData.getParent()).toBeNull()

    const dependent = {
      parent: null as unknown,
      getParent() { return this.parent },
      setParent(parent: unknown) { this.parent = parent },
    }
    expect(api.addDependent(dependent).getDependents()).toEqual([dependent])
    expect(api.insertDependent({ id: 'first' }, 0).getDependents()).toHaveLength(2)
    expect(api.removeDependent(dependent)).toBe(dependent)
    expect(dependent.getParent()).toBeNull()
    expect(api.removeAllDependents()).toHaveLength(1)

    const customData = { destroy: vi.fn() }
    const dragDropConfig = { destroy: vi.fn() }
    expect(api.addCustomData(customData).indexOfCustomData(customData)).toBe(0)
    api.addDragDropConfig(dragDropConfig)
    expect(api.getDragDropConfig()).toEqual([dragDropConfig])
    api.setFieldHelpDisplay({ id: 'help' })
    expect(api.getFieldHelpDisplay()).toEqual({ id: 'help' })
    api.destroyCustomData().destroyDragDropConfig()
    expect(customData.destroy).toHaveBeenCalledOnce()
    expect(dragDropConfig.destroy).toHaveBeenCalledOnce()
    expect(api.getCustomData()).toEqual([])
    expect(api.getDragDropConfig()).toEqual([])

    const content = h('span', 'Generic aggregation')
    expect(api.addAggregation('content', content).getAggregation('content')).toEqual([content])
    expect(api.indexOfAggregation('content', content)).toBe(0)
    expect(api.removeAllAggregation('content')).toEqual([content])
    api.setAggregation('tooltip', 'Generic tooltip')
    expect(api.getAggregation('tooltip')).toBe('Generic tooltip')
    api.destroyAggregation('tooltip')
    expect(api.getTooltip()).toBeNull()
  })

  it('reads and validates every declared property through generic ManagedObject APIs', async () => {
    const wrapper = mount(Ui5HeaderContainer, { props: { id: 'property-headers' } })
    const api = wrapper.vm as unknown as Ui5HeaderContainerPublicApi

    expect(api.getProperty('orientation')).toBe('Horizontal')
    expect(api.getProperty('scrollStep')).toBe(300)
    api.setProperty('orientation', 'Vertical').setProperty('scrollStep', 120).setProperty('gridLayout', true)
    await wrapper.vm.$nextTick()
    expect(api.getOrientation()).toBe('Vertical')
    expect(api.getProperty('scrollStep')).toBe(120)
    expect(api.getProperty('gridLayout')).toBe(true)
    expect(wrapper.emitted('update:orientation')).toEqual([['Vertical']])

    api.setProperty('orientation', null)
    expect(api.getOrientation()).toBe('Horizontal')
    expect(() => api.setProperty('scrollStep', 1.5)).toThrow(/must be an integer/)
    expect(() => api.setProperty('showDividers', 'false')).toThrow(/must be a boolean/)
    expect(() => api.setProperty('width', 'wide')).toThrow(/CSSSize/)
    expect(() => api.getProperty('missing' as never)).toThrow(/does not exist/)
    wrapper.unmount()
  })

  it('renders the SAP structure, orientation classes, default aggregation slot and dimensions', () => {
    const wrapper = mount(Ui5HeaderContainer, {
      props: { id: 'headers', orientation: 'Vertical', backgroundDesign: 'Solid', width: '20rem', height: '12rem' },
      slots: { default: '<article class="header-item">One</article><article class="header-item">Two</article>' },
    })

    expect(wrapper.classes()).toContain('sapMHdrCntr')
    expect(wrapper.classes()).toContain('Vertical')
    expect(wrapper.get('#headers-scroll-area').classes()).toContain('sapMHdrCntrBGSolid')
    expect(wrapper.findAll('.header-item')).toHaveLength(2)
    expect((wrapper.element as HTMLElement).style.width).toBe('20rem')
    expect((wrapper.element as HTMLElement).style.height).toBe('12rem')
  })

  it('assigns each ariaLabelledBy association to its matching content item', async () => {
    const wrapper = mount(Ui5HeaderContainer, {
      props: { id: 'labelled-headers', ariaLabelledBy: ['first-label', 'second-label'] },
      slots: { default: '<article>First</article><article>Second</article>' },
    })
    const api = wrapper.vm as unknown as Ui5HeaderContainerPublicApi
    const items = wrapper.findAll('.sapMHdrCntrItemCntr')

    expect(items.map(item => item.attributes('aria-labelledby'))).toEqual(['first-label', 'second-label'])
    expect(wrapper.attributes('aria-labelledby')).toBeUndefined()

    api.setAriaLabelledBy(['updated-first-label'])
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('.sapMHdrCntrItemCntr').map(item => item.attributes('aria-labelledby'))).toEqual(['updated-first-label', undefined])

    expect(api.removeAllAriaLabelledBy()).toEqual(['updated-first-label'])
    expect(api.removeAllAriaLabelledBy()).toEqual([])
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('.sapMHdrCntrItemCntr').map(item => item.attributes('aria-labelledby'))).toEqual([undefined, undefined])
    wrapper.unmount()
  })

  it('exposes SAP identity, metadata, defaults and fluent setters', async () => {
    const wrapper = mount(Ui5HeaderContainer, { props: { id: 'header-api' } })
    const api = wrapper.vm as unknown as Ui5HeaderContainerPublicApi

    expect(api.getMetadata()).toBe(ui5HeaderContainerMetadata)
    expect(api.isA(['sap.m.HeaderContainer', 'sap.ui.core.Control'])).toBe(true)
    const missingPublicMethods = ui5HeaderContainerMetadata.getPublicMethods().filter(method => typeof (api as unknown as Record<string, unknown>)[method] !== 'function')
    expect(missingPublicMethods).toEqual([])
    expect(api.getOrientation()).toBe('Horizontal')
    expect(api.getBackgroundDesign()).toBe('Transparent')
    expect(api.getScrollStep()).toBe(300)
    expect(ui5HeaderContainerMetadata.getDefaultAggregationName()).toBe('content')
    expect(api.toString()).toBe('Element sap.m.HeaderContainer#header-api')
    api.setOrientation('Vertical').setBackgroundDesign('Solid').setShowDividers(false).setSnapToRow(true).setGridLayout(true).setWidth('22rem').setHeight('12rem').addAriaLabelledBy('caption')
    expect(api.getOrientation()).toBe('Vertical')
    expect(api.getBackgroundDesign()).toBe('Solid')
    expect(api.getShowDividers()).toBe(false)
    expect(api.getSnapToRow()).toBe(true)
    expect(api.getGridLayout()).toBe(true)
    expect(api.getWidth()).toBe('22rem')
    expect(api.getHeight()).toBe('12rem')
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:orientation')).toEqual([['Vertical']])
    expect(wrapper.emitted('update:showDividers')).toEqual([[false]])
    expect(wrapper.emitted('update:width')).toEqual([['22rem']])
    expect(wrapper.get('.sapMHdrCntr').classes()).toContain('Vertical')
    expect(wrapper.get('.sapMHdrCntr').classes()).toContain('sapMHdrCntrSnapToRow')
    expect(wrapper.get('.sapMHdrCntr').classes()).not.toContain('sapMHrdrCntrDvdrs')
    expect(wrapper.get('#header-api-scroll-area').classes()).toContain('sapMHdrCntrBGSolid')
    expect((wrapper.element as HTMLElement).style.width).toBe('22rem')
    expect((wrapper.element as HTMLElement).style.height).toBe('12rem')
    expect(wrapper.find('.sapMHdrCntrGridLayout').exists()).toBe(true)
    expect(api.getAriaLabelledBy()).toEqual(['caption'])
  })

  it('implements content aggregation mutation and event methods from the SAP metadata', async () => {
    const wrapper = mount(Ui5HeaderContainer, { props: { id: 'content-api' } })
    const api = wrapper.vm as unknown as Ui5HeaderContainerPublicApi

    api.addContent('First').insertContent('Second', 0)
    await wrapper.vm.$nextTick()
    expect(api.getContent()).toEqual(['Second', 'First'])
    expect(api.indexOfContent('First')).toBe(1)
    expect(wrapper.findAll('.sapMHdrCntrItemCntr').map(item => item.text())).toEqual(['Second', 'First'])
    expect(wrapper.emitted('update:content')).toEqual([[['First']], [['Second', 'First']]])

    expect(api.removeContent('Second')).toBe('Second')
    expect(api.removeAllContent()).toEqual(['First'])
    await wrapper.vm.$nextTick()
    expect(api.getContent()).toEqual([])
    api.addContent('Last').destroyContent()
    expect(api.getContent()).toEqual([])
    wrapper.unmount()
  })

  it('provides attach, detach and fire methods for scroll events', () => {
    const wrapper = mount(Ui5HeaderContainer)
    const api = wrapper.vm as unknown as Ui5HeaderContainerPublicApi
    const listener = { name: 'consumer' }
    const data = { marker: 12 }
    // A function expression is needed to verify OpenUI5's listener `this` binding.
    // eslint-disable-next-line prefer-arrow-callback
    const handler = vi.fn(function (this: unknown, event: { getId: () => string, getSource: () => unknown, getParameters: () => object }, eventData?: unknown) {
      expect(event.getId()).toBe('scroll')
      expect((event.getSource() as Ui5HeaderContainerPublicApi).getId()).toBe(api.getId())
      expect(event.getParameters()).toEqual({})
      expect(eventData).toBe(data)
    })

    api.attachScroll(data, handler, listener).fireScroll()
    expect(handler).toHaveBeenCalledTimes(1)
    expect(handler.mock.contexts[0]).toBe(listener)
    api.detachScroll(handler, listener).fireScroll()
    expect(handler).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('matches SAP arrow scrolling and Home/End focus navigation', async () => {
    const wrapper = mount(Ui5HeaderContainer, {
      attachTo: document.body,
      props: { id: 'keyboard-headers', scrollStepByItem: 0, scrollStep: 90, scrollTime: 0 },
      slots: { default: '<button id="first-header">First</button><button id="last-header">Last</button>' },
    })
    const viewport = wrapper.get('.sapMScrollCont').element as HTMLElement
    const scrollBy = vi.fn()
    Object.defineProperties(viewport, {
      clientWidth: { configurable: true, value: 100 },
      scrollWidth: { configurable: true, value: 600 },
      scrollBy: { configurable: true, value: scrollBy },
    })
    viewport.dispatchEvent(new Event('scroll'))
    await wrapper.vm.$nextTick()

    const first = document.querySelector<HTMLButtonElement>('#first-header')!
    const last = document.querySelector<HTMLButtonElement>('#last-header')!
    first.focus()
    const arrow = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true })
    first.dispatchEvent(arrow)
    expect(arrow.defaultPrevented).toBe(true)
    expect(scrollBy).toHaveBeenCalledWith({ left: 90, behavior: 'auto' })

    last.focus()
    last.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true }))
    expect(document.activeElement).toBe(first)
    first.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }))
    expect(document.activeElement).toBe(last)
    wrapper.unmount()
  })

  it('provides listbox focus and arrow navigation across item wrappers', async () => {
    const wrapper = mount(Ui5HeaderContainer, {
      attachTo: document.body,
      slots: { default: '<button>First</button><button>Second</button><button>Third</button>' },
    })
    const listbox = wrapper.get('.sapMScrollContScroll')
    const items = wrapper.findAll('.sapMHdrCntrItemCntr')

    expect(listbox.attributes('role')).toBe('listbox')
    // ItemNavigation roving tabindex: only the first item is in the tab chain.
    expect(listbox.attributes('tabindex')).toBeUndefined()
    expect(items.map(item => item.attributes('tabindex'))).toEqual(['0', '-1', '-1'])
    ;(items[0]!.element as HTMLElement).focus()
    expect(document.activeElement).toBe(items[0]!.element)

    const moveForward = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true })
    items[0]!.element.dispatchEvent(moveForward)
    expect(moveForward.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(items[1]!.element)
    await wrapper.vm.$nextTick()
    expect(items.map(item => item.attributes('tabindex'))).toEqual(['-1', '0', '-1'])

    items[1]!.element.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }))
    expect(document.activeElement).toBe(items[2]!.element)
    items[2]!.element.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true }))
    expect(document.activeElement).toBe(items[0]!.element)
    wrapper.unmount()
  })

  it('follows RTL ItemNavigation order for horizontal items', async () => {
    const previousDirection = document.documentElement.getAttribute('dir')
    document.documentElement.setAttribute('dir', 'rtl')
    const wrapper = mount(Ui5HeaderContainer, {
      attachTo: document.body,
      slots: { default: '<button>First</button><button>Second</button><button>Third</button>' },
    })
    const items = wrapper.findAll('.sapMHdrCntrItemCntr')

    ;(items[0]!.element as HTMLElement).focus()
    const next = new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true, cancelable: true })
    items[0]!.element.dispatchEvent(next)
    expect(next.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(items[1]!.element)

    const previous = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true })
    items[1]!.element.dispatchEvent(previous)
    expect(previous.defaultPrevented).toBe(true)
    expect(document.activeElement).toBe(items[0]!.element)

    wrapper.unmount()
    if (previousDirection === null)
      document.documentElement.removeAttribute('dir')
    else
      document.documentElement.setAttribute('dir', previousDirection)
  })

  it('matches SAP next and previous keys in vertical RTL containers', () => {
    const wrapper = mount(Ui5HeaderContainer, {
      attachTo: document.body,
      props: { orientation: 'Vertical' },
      slots: { default: '<button>First</button><button>Second</button><button>Third</button>' },
    })
    const viewport = wrapper.get('.sapMScrollCont').element as HTMLElement
    viewport.setAttribute('dir', 'rtl')
    const items = wrapper.findAll('.sapMHdrCntrItemCntr')

    const press = (index: number, key: string) => {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
      items[index]!.element.dispatchEvent(event)
      expect(event.defaultPrevented).toBe(true)
    }

    press(0, 'ArrowLeft')
    expect(document.activeElement).toBe(items[1]!.element)
    press(1, 'ArrowDown')
    expect(document.activeElement).toBe(items[2]!.element)
    press(2, 'ArrowUp')
    expect(document.activeElement).toBe(items[1]!.element)
    press(1, 'ArrowRight')
    expect(document.activeElement).toBe(items[0]!.element)
    wrapper.unmount()
  })

  it('scrolls by configured item steps and emits a UI5-shaped scroll event', () => {
    const wrapper = mount(Ui5HeaderContainer, { props: { scrollStepByItem: 0, scrollStep: 125, scrollTime: 0 } })
    const api = wrapper.vm as unknown as Ui5HeaderContainerPublicApi
    const viewport = wrapper.get('.sapMScrollCont').element as HTMLElement
    const scrollBy = vi.fn()
    Object.defineProperty(viewport, 'scrollBy', { value: scrollBy })

    api.scroll('forward')
    expect(scrollBy).toHaveBeenCalledWith({ left: 125, behavior: 'auto' })
    const event = wrapper.emitted('scroll')?.[0]?.[0] as { getSource: () => { getId: () => string }, getId: () => string, getParameters: () => object }
    expect(event.getSource().getId()).toBe(api.getId())
    expect(event.getId()).toBe('scroll')
    expect(event.getParameters()).toEqual({})
  })

  it('uses scrollTime as the duration of its ease-in-out scroll animation', () => {
    const wrapper = mount(Ui5HeaderContainer, { props: { scrollStepByItem: 0, scrollStep: 125, scrollTime: 200 } })
    const api = wrapper.vm as unknown as Ui5HeaderContainerPublicApi
    const viewport = wrapper.get('.sapMScrollCont').element as HTMLElement
    const frames: FrameRequestCallback[] = []
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      frames.push(callback)
      return frames.length
    })
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {})
    Object.defineProperty(viewport, 'scrollLeft', { configurable: true, writable: true, value: 10 })

    api.scroll('forward')
    expect(viewport.scrollLeft).toBe(10)
    expect(frames).toHaveLength(1)

    frames.shift()!(0)
    frames.shift()!(100)
    expect(viewport.scrollLeft).toBe(72.5)
    frames.shift()!(200)
    expect(viewport.scrollLeft).toBe(135)
    expect(frames).toHaveLength(0)

    vi.restoreAllMocks()
    wrapper.unmount()
  })

  it.each([
    { direction: 'ltr', itemRects: [[0, 80], [80, 120], [120, 170]], expectedDelta: 130 },
    { direction: 'rtl', itemRects: [[20, 100], [-20, 20], [-70, -20]], expectedDelta: -130 },
  ])('scrolls by item boundaries in $direction', ({ direction, itemRects, expectedDelta }) => {
    const wrapper = mount(Ui5HeaderContainer, { props: { scrollStepByItem: 2, scrollTime: 0 }, slots: { default: '<button>One</button><button>Two</button><button>Three</button>' } })
    const api = wrapper.vm as unknown as Ui5HeaderContainerPublicApi
    const viewport = wrapper.get('.sapMScrollCont').element as HTMLElement
    const items = wrapper.findAll('.sapMHdrCntrItemCntr')
    const scrollBy = vi.fn()
    Object.defineProperties(viewport, {
      clientWidth: { configurable: true, value: 100 },
      scrollWidth: { configurable: true, value: 300 },
      scrollBy: { configurable: true, value: scrollBy },
    })
    const getComputedStyle = window.getComputedStyle.bind(window)
    if (direction === 'rtl') {
      vi.spyOn(window, 'getComputedStyle').mockImplementation(element => element === viewport
        ? { direction: 'rtl' } as CSSStyleDeclaration
        : getComputedStyle(element))
    }
    Object.defineProperty(viewport, 'getBoundingClientRect', { value: () => ({ left: 0, right: 100, top: 0, bottom: 40, width: 100, height: 40, x: 0, y: 0, toJSON: () => ({}) }) })
    items.forEach((item, index) => {
      const [left, right] = itemRects[index]!
      Object.defineProperty(item.element, 'getBoundingClientRect', { value: () => ({ left, right, top: 0, bottom: 40, width: right - left, height: 40, x: left, y: 0, toJSON: () => ({}) }) })
    })

    api.scroll('forward')

    expect(scrollBy).toHaveBeenCalledWith({ left: expectedDelta, behavior: 'auto' })
    vi.restoreAllMocks()
    wrapper.unmount()
  })

  it('hides the incomplete trailing item without disabling scroll buttons when showOverflowItem is false', async () => {
    const originalLanguage = document.documentElement.lang
    document.documentElement.lang = 'de'
    const wrapper = mount(Ui5HeaderContainer, {
      attachTo: document.body,
      props: { showOverflowItem: false },
      slots: { default: '<button>First</button><button>Partial</button><button>Next</button>' },
    })
    const api = wrapper.vm as unknown as Ui5HeaderContainerPublicApi
    const viewport = wrapper.get('.sapMScrollCont').element as HTMLElement
    const items = wrapper.findAll('.sapMHdrCntrItemCntr')
    Object.defineProperties(viewport, {
      clientWidth: { configurable: true, value: 100 },
      scrollWidth: { configurable: true, value: 200 },
    })
    Object.defineProperty(viewport, 'getBoundingClientRect', { value: () => ({ left: 0, right: 100, top: 0, bottom: 40, width: 100, height: 40, x: 0, y: 0, toJSON: () => ({}) }) })
    const rects = [
      { left: 0, right: 80, top: 0, bottom: 40 },
      { left: 80, right: 130, top: 0, bottom: 40 },
      { left: 130, right: 180, top: 0, bottom: 40 },
    ]
    items.forEach((item, index) => {
      const rect = rects[index]!
      Object.defineProperty(item.element, 'getBoundingClientRect', { value: () => ({ ...rect, width: rect.right - rect.left, height: rect.bottom - rect.top, x: rect.left, y: rect.top, toJSON: () => ({}) }) })
    })
    viewport.dispatchEvent(new Event('scroll'))
    await wrapper.vm.$nextTick()

    expect(items[0]!.classes()).not.toContain('sapMHdrCntrOverflowHidden')
    expect(items[1]!.classes()).toContain('sapMHdrCntrOverflowHidden')
    expect(items[2]!.classes()).toContain('sapMHdrCntrOverflowHidden')
    expect(wrapper.find('.sapMHdrCntrRight').exists()).toBe(true)
    expect(wrapper.find('.sapMHdrCntrRight').attributes('style')).toContain('display: block')
    expect(wrapper.get('.sapMHdrCntrRight button').attributes('title')).toBe('Weiter')
    api.setOrientation('Vertical')
    Object.defineProperties(viewport, {
      clientHeight: { configurable: true, value: 100 },
      scrollHeight: { configurable: true, value: 200 },
      scrollTop: { configurable: true, value: 10 },
    })
    viewport.dispatchEvent(new Event('scroll'))
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapMHdrCntrLeft .sapUiIcon').attributes('data-sap-ui-icon-content')).toBe(sapIconRegistry['slim-arrow-up'].content)
    expect(wrapper.find('.sapMHdrCntrRight .sapUiIcon').attributes('data-sap-ui-icon-content')).toBe(sapIconRegistry['slim-arrow-down'].content)
    api.setShowOverflowItem(true)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('.sapMHdrCntrOverflowHidden')).toHaveLength(0)
    wrapper.unmount()
    document.documentElement.lang = originalLanguage
  })
})

describe('ui5HeaderContainer renderer parity', () => {
  it('renders the ScrollContainer, button container ids and the -after element like HeaderContainerRenderer', () => {
    const wrapper = mount(Ui5HeaderContainer, { props: { id: 'hc' }, slots: { default: '<span>A</span>' } })
    expect(wrapper.get('#hc-scroll-area').classes()).toEqual(['sapMHdrCntrCntr', 'Horizontal', 'sapMHdrCntrBGTransparent'])
    expect(wrapper.get('#hc-scrl-cntnr').classes()).toEqual(['sapMScrollCont', 'sapMScrollContH'])
    expect(wrapper.get('#hc-scrl-cntnr-scroll').attributes('role')).toBe('listbox')
    expect(wrapper.get('#hc-prev-button-container').attributes('style')).toContain('display: none')
    expect(wrapper.find('#hc-scrl-prev-button').exists()).toBe(true)
    expect(wrapper.find('#hc-scrl-next-button').exists()).toBe(true)
    expect(wrapper.get('#hc-after').attributes()).toMatchObject({ tabindex: '0' })
    expect(wrapper.get('#hc-after').attributes('aria-hidden')).toBeUndefined()
  })
})
