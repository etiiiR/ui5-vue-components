import type { Ui5ScrollContainerManagedEvent, Ui5ScrollContainerPublicApi } from '../../packages/ui5-vue/src/ui5ScrollContainer'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import { Ui5CustomData } from '../../packages/ui5-vue/src/ui5CustomData'
import Ui5Page from '../../packages/ui5-vue/src/Ui5Page.vue'
import Ui5Popover from '../../packages/ui5-vue/src/Ui5Popover.vue'
import { isUi5IOSDevice } from '../../packages/ui5-vue/src/ui5ScrollContainer'
import Ui5ScrollContainer from '../../packages/ui5-vue/src/Ui5ScrollContainer.vue'
import { ui5ScrollContainerMetadata } from '../../packages/ui5-vue/src/ui5ScrollContainerMetadata'

describe('scroll container', () => {
  it('matches OpenUI5 iOS detection for native momentum scrolling', () => {
    expect(isUi5IOSDevice('Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile Safari/604.1', 'iPhone')).toBe(true)
    expect(isUi5IOSDevice('Mozilla/5.0 (iPad; CPU OS 17_0 like Mac OS X) Mobile Safari/604.1', 'iPad')).toBe(true)
    expect(isUi5IOSDevice('Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/605.1.15 Version/17.0 Safari/605.1.15', 'MacIntel')).toBe(false)
    expect(isUi5IOSDevice('Mozilla/5.0 (Linux; Android 14) AppleWebKit/537.36 Chrome/130.0.0.0 Mobile Safari/537.36', 'Linux armv8l')).toBe(false)
  })

  it('uses iOS native overflow modes and momentum scrolling only on iOS', () => {
    const userAgentDescriptor = Object.getOwnPropertyDescriptor(navigator, 'userAgent')
    const platformDescriptor = Object.getOwnPropertyDescriptor(navigator, 'platform')
    const restore = (name: 'userAgent' | 'platform', descriptor: PropertyDescriptor | undefined) => {
      if (descriptor)
        Object.defineProperty(navigator, name, descriptor)
      else
        Reflect.deleteProperty(navigator, name)
    }

    try {
      Object.defineProperty(navigator, 'userAgent', { configurable: true, value: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) Mobile Safari/604.1' })
      Object.defineProperty(navigator, 'platform', { configurable: true, value: 'iPhone' })
      const ios = mount(Ui5ScrollContainer, { props: { horizontal: true, vertical: true } })
      expect(ios.element.style.overflowX).toBe('scroll')
      expect(ios.element.style.overflowY).toBe('scroll')
      ios.unmount()

      Object.defineProperty(navigator, 'userAgent', { configurable: true, value: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 Chrome/130.0.0.0 Safari/537.36' })
      Object.defineProperty(navigator, 'platform', { configurable: true, value: 'Win32' })
      const desktop = mount(Ui5ScrollContainer, { props: { horizontal: true, vertical: true } })
      expect(desktop.element.style.overflowX).toBe('auto')
      expect(desktop.element.style.overflowY).toBe('auto')
      desktop.unmount()
    }
    finally {
      restore('userAgent', userAgentDescriptor)
      restore('platform', platformDescriptor)
    }
  })

  it('matches managed content aggregation order, identity, removal, and destruction', () => {
    const wrapper = mount(Ui5ScrollContainer)
    const api = wrapper.vm as unknown as Ui5ScrollContainerPublicApi
    const first = { getId: () => 'first', destroy: vi.fn() }
    const second = { getId: () => 'second', destroy: vi.fn() }
    const third = { getId: () => 'third', destroy: vi.fn() }

    api.setContent([first, third])
    api.insertContent(second, 1)
    expect(api.getContent()).toEqual([first, second, third])
    expect(api.indexOfContent(second)).toBe(1)
    expect(api.removeContent('second')).toBe(second)
    expect(api.removeContent(99)).toBeNull()
    expect(api.getContent()).toEqual([first, third])
    expect(api.addContent(first).getContent()).toEqual([third, first])
    expect(api.destroyAggregation('content').getContent()).toEqual([])
    expect(first.destroy).toHaveBeenCalledOnce()
    expect(third.destroy).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('applies inherited style classes to the rendered root and keeps them through rerenders', async () => {
    const wrapper = mount(Ui5ScrollContainer)
    const api = wrapper.vm as unknown as Ui5ScrollContainerPublicApi

    api.addStyleClass('custom-scroll compact')
    expect(api.hasStyleClass('custom-scroll compact')).toBe(true)
    expect(api.getDomRef()?.classList.contains('custom-scroll')).toBe(true)
    api.toggleStyleClass('custom-scroll', false)
    api.setVertical(true)
    await wrapper.vm.$nextTick()
    expect(api.hasStyleClass('custom-scroll')).toBe(false)
    expect(api.getDomRef()?.classList.contains('custom-scroll')).toBe(false)
    expect(api.getDomRef()?.classList.contains('compact')).toBe(true)
    api.removeStyleClass('compact')
    expect(api.hasStyleClass('compact')).toBe(false)
    wrapper.unmount()
  })

  it('inherits field groups and finds matching descendant controls', () => {
    const Parent = defineComponent({
      setup(_, { expose, slots }) {
        expose({ getMetadata: () => ({}), getFieldGroupIds: () => ['parent', 'shared'] })
        return () => h('section', slots.default?.())
      },
    })
    const wrapper = mount(Parent, { slots: { default: () => h(Ui5ScrollContainer, { id: 'group-child' }) } })
    const child = wrapper.findComponent(Ui5ScrollContainer).vm as unknown as Ui5ScrollContainerPublicApi

    expect(child.getFieldGroupIds()).toEqual([])
    expect(child.checkFieldGroupIds(['parent', 'shared'])).toBe(true)
    expect(child.getDomRef()?.dataset.ui5FieldGroupIds).toBe('parent,shared')
    wrapper.unmount()

    const container = mount(Ui5ScrollContainer, {
      slots: { default: () => h('div', { 'id': 'field-control', 'data-ui5-field-group-ids': 'parent,shared' }) },
    })
    const api = container.vm as unknown as Ui5ScrollContainerPublicApi
    expect(api.getControlsByFieldGroupId(['parent', 'shared']).map(control => control.getId())).toEqual(['field-control'])
    container.unmount()
  })

  it('supports fieldGroupIds through generic property access', () => {
    const wrapper = mount(Ui5ScrollContainer)
    const api = wrapper.vm as unknown as Ui5ScrollContainerPublicApi
    expect(api.getProperty('fieldGroupIds')).toEqual([])
    expect(api.setProperty('fieldGroupIds', ['first', 'second']).getFieldGroupIds()).toEqual(['first', 'second'])
    expect(api.setProperty('fieldGroupIds', null).getProperty('fieldGroupIds')).toEqual([])
    wrapper.unmount()
  })

  it('matches customData aggregation ownership, data() overloads, and DOM output', async () => {
    const first = new Ui5CustomData({ key: 'existing', value: 'visible', writeToDom: true })
    const wrapper = mount(Ui5ScrollContainer, { props: { customData: [first, { key: 'private', value: 42 }] } })
    const api = wrapper.vm as unknown as Ui5ScrollContainerPublicApi

    expect(api.getCustomData()).toEqual([first, expect.objectContaining({ getKey: expect.any(Function) })])
    expect((api.getAggregation('customData') as Ui5CustomData[])[0]?.getParent()).toMatchObject({ getId: expect.any(Function) })
    expect(api.getDomRef()?.getAttribute('data-existing')).toBe('visible')
    expect(api.data('existing')).toBe('visible')
    expect(api.data()).toEqual({ existing: 'visible', private: 42 })

    api.data('added', 'rendered', true)
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()?.getAttribute('data-added')).toBe('rendered')
    api.data({ existing: 'updated', removed: null })
    await wrapper.vm.$nextTick()
    expect(api.data('existing')).toBe('updated')
    expect(api.getDomRef()?.hasAttribute('data-existing')).toBe(false)
    expect(api.data('removed')).toBeNull()
    api.data('existing', null)
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()?.hasAttribute('data-existing')).toBe(false)

    const added = new Ui5CustomData({ key: 'ordered', value: true })
    api.addCustomData(added).insertCustomData(first, 0)
    expect(api.indexOfCustomData(first)).toBe(0)
    expect(api.removeCustomData(added)?.getKey()).toBe('ordered')
    expect(api.destroyAggregation('customData').getCustomData()).toEqual([])
    expect(added.getParent()).toBeNull()
    wrapper.unmount()
  })

  it('fires validateFieldGroup with UI5 event parameters and on field-group exit', () => {
    const wrapper = mount(Ui5ScrollContainer, { props: { fieldGroupIds: ['entry', 'shared'] } })
    const api = wrapper.vm as unknown as Ui5ScrollContainerPublicApi
    const listener = { name: 'listener' }
    const events: Ui5ScrollContainerManagedEvent[] = []
    const handler = vi.fn(function (this: typeof listener, event: Ui5ScrollContainerManagedEvent, data?: unknown) {
      expect(this).toBe(listener)
      expect(event.getSource().getId()).toBe(api.getId())
      expect(data).toEqual({ source: 'test' })
      events.push(event)
    })

    api.attachValidateFieldGroup({ source: 'test' }, handler, listener)
    api.triggerValidateFieldGroup(['entry'])
    expect(handler).toHaveBeenCalledOnce()
    expect(events[0]?.getParameter('fieldGroupIds')).toEqual(['entry'])
    wrapper.element.dispatchEvent(new FocusEvent('focusout', { bubbles: true, relatedTarget: document.body }))
    expect(handler).toHaveBeenCalledTimes(2)
    expect(events[1]?.getParameter('fieldGroupIds')).toEqual(['entry', 'shared'])
    expect(wrapper.emitted('validateFieldGroup')).toHaveLength(2)
    api.detachValidateFieldGroup(handler, listener)
    api.triggerValidateFieldGroup(['entry'])
    expect(handler).toHaveBeenCalledTimes(2)
    wrapper.unmount()
  })

  it('supports inherited EventProvider registration and generated ManagedObject events', () => {
    const wrapper = mount(Ui5ScrollContainer)
    const api = wrapper.vm as unknown as Ui5ScrollContainerPublicApi
    const listener = { name: 'event listener' }
    const once = vi.fn(function (this: typeof listener, event: Ui5ScrollContainerManagedEvent, data?: unknown) {
      expect(this).toBe(listener)
      expect(event.getParameter('message')).toBe('invalid')
      expect(data).toEqual({ origin: 'test' })
    })
    api.attachEventOnce('parseError', { origin: 'test' }, once, listener)
    api.fireParseError({ message: 'invalid' })
    api.fireParseError({ message: 'again' })
    expect(once).toHaveBeenCalledOnce()

    const prevent = vi.fn((event: Ui5ScrollContainerManagedEvent) => event.preventDefault())
    api.attachEvent('custom', prevent)
    expect(api.fireEvent('custom', { message: 'invalid' }, true)).toBe(false)
    expect(api.getMetadata().getAllPublicMethods()).toContain('attachModelContextChange')
    wrapper.unmount()
  })

  it('shares validateFieldGroup registrations with EventProvider and reports listeners', () => {
    const wrapper = mount(Ui5ScrollContainer, { props: { onValidateFieldGroup: vi.fn() } })
    const api = wrapper.vm as unknown as Ui5ScrollContainerPublicApi
    const handler = vi.fn()

    expect(api.getMetadata().getAllPublicMethods()).toContain('hasListeners')
    expect(api.hasListeners('')).toBe(false)
    expect(api.hasListeners('custom')).toBe(false)
    expect(api.hasListeners('validateFieldGroup')).toBe(true)

    api.attachEvent('validateFieldGroup', handler)
    expect(api.hasListeners('validateFieldGroup')).toBe(true)
    api.fireEvent('validateFieldGroup', { fieldGroupIds: ['entry'] })
    expect(handler).toHaveBeenCalledOnce()
    expect(wrapper.emitted('validateFieldGroup')).toHaveLength(1)
    api.detachValidateFieldGroup(handler)
    expect(api.hasListeners('validateFieldGroup')).toBe(true)
    api.fireValidateFieldGroup({ fieldGroupIds: [] })
    expect(handler).toHaveBeenCalledOnce()

    wrapper.unmount()
    expect(api.hasListeners('validateFieldGroup')).toBe(false)
  })

  it('rebinds browser events and event delegates across rendering updates', async () => {
    const wrapper = mount(Ui5ScrollContainer)
    const api = wrapper.vm as unknown as Ui5ScrollContainerPublicApi
    const listener = { name: 'delegate listener' }
    const browserHandler = vi.fn()
    const delegatedClick = vi.fn(function (this: typeof listener, event: Event) {
      expect(this).toBe(listener)
      expect(event.type).toBe('click')
    })
    const afterRender = vi.fn(function (this: typeof listener) {
      expect(this).toBe(listener)
    })
    const delegate = { onclick: delegatedClick, onAfterRendering: afterRender }

    api.attachBrowserEvent('click.scroll', browserHandler)
    api.addEventDelegate(delegate, listener)
    wrapper.element.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(browserHandler).toHaveBeenCalledOnce()
    expect(delegatedClick).toHaveBeenCalledOnce()

    api.setVertical(true)
    await wrapper.vm.$nextTick()
    expect(afterRender).toHaveBeenCalledOnce()
    api.setVisible(false)
    await wrapper.vm.$nextTick()
    api.setVisible(true)
    await wrapper.vm.$nextTick()
    api.getDomRef()?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(browserHandler).toHaveBeenCalledTimes(2)
    expect(delegatedClick).toHaveBeenCalledTimes(2)
    api.detachBrowserEvent('click.scroll', browserHandler)
    api.removeEventDelegate(delegate)
    api.getDomRef()?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(browserHandler).toHaveBeenCalledTimes(2)
    expect(delegatedClick).toHaveBeenCalledTimes(2)
    wrapper.unmount()
  })

  it('matches inherited identity, focusability, and text-selection APIs', () => {
    const wrapper = mount(Ui5ScrollContainer, { attachTo: document.body, props: { id: 'focusable-scroll', focusable: true } })
    const api = wrapper.vm as unknown as Ui5ScrollContainerPublicApi
    expect(api.getIdForLabel()).toBe('focusable-scroll')
    expect(api.getInterface().getId()).toBe('focusable-scroll')
    expect(api.isFocusable()).toBe(true)
    api.focus({ preventScroll: true })
    expect(document.activeElement).toBe(api.getDomRef())

    api.allowTextSelection(false)
    const blockedSelection = new Event('selectstart', { bubbles: true, cancelable: true })
    api.getDomRef()?.dispatchEvent(blockedSelection)
    expect(blockedSelection.defaultPrevented).toBe(true)
    api.allowTextSelection(true)
    const allowedSelection = new Event('selectstart', { bubbles: true, cancelable: true })
    api.getDomRef()?.dispatchEvent(allowedSelection)
    expect(allowedSelection.defaultPrevented).toBe(false)
    wrapper.unmount()
  })

  it.each([
    ['Page', Ui5Page, { id: 'scroll-parent-page', title: 'Results' }, 'sap.m.Page'],
    ['Popover', Ui5Popover, { id: 'scroll-parent-popover', open: true }, 'sap.m.Popover'],
  ])('reports its managed parent inside %s composition', async (_name, Parent, parentProps, expectedParentName) => {
    const wrapper = mount(Parent, {
      props: parentProps as Record<string, unknown>,
      slots: { default: () => h(Ui5ScrollContainer, { id: 'nested-scroll-container', horizontal: true, width: '12rem' }, { default: () => h('div', { style: { width: '30rem' } }, 'Scrollable child') }) },
    })
    await wrapper.vm.$nextTick()
    const api = wrapper.findComponent(Ui5ScrollContainer).vm as unknown as Ui5ScrollContainerPublicApi
    const parent = api.getParent() as { getId?: () => string, getMetadata?: () => { getName: () => string } } | null

    expect(parent?.getId?.()).toBe(parentProps.id)
    expect(parent?.getMetadata?.().getName()).toBe(expectedParentName)
    expect(api.getMetadata().getAllPublicMethods()).toContain('getParent')
    wrapper.unmount()
  })

  it('supports inherited Control visibility and SAP hidden placeholder rendering', async () => {
    const wrapper = mount(Ui5ScrollContainer, { props: { id: 'hidden-scroll', visible: false }, slots: { default: 'content' } })
    const api = wrapper.vm as unknown as Ui5ScrollContainerPublicApi

    expect(api.getVisible()).toBe(false)
    expect(api.getProperty('visible')).toBe(false)
    expect(api.getDomRef()).toBeNull()
    expect(wrapper.get('.sapUiHiddenPlaceholder').attributes('data-sap-ui')).toBe('sap-ui-invisible-hidden-scroll')
    expect(wrapper.find('.sapMScrollCont').exists()).toBe(false)

    api.setVisible(true)
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()).toBe(wrapper.element)
    expect(wrapper.get('.sapMScrollContScroll').text()).toBe('content')
    expect(wrapper.emitted('update:visible')).toEqual([[true]])

    api.setProperty('visible', false)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapMScrollCont').exists()).toBe(false)
    expect(wrapper.emitted('update:visible')).toEqual([[true], [false]])
  })

  it('matches inherited Control busy and blocked properties, delay, and rendering', async () => {
    const wrapper = mount(Ui5ScrollContainer, { props: { id: 'busy-scroll', busy: true, busyIndicatorDelay: 0, busyIndicatorSize: 'Large' } })
    const api = wrapper.vm as unknown as Ui5ScrollContainerPublicApi

    expect(api.getBusy()).toBe(true)
    expect(api.isBusy()).toBe(true)
    expect(api.getBusyIndicatorDelay()).toBe(0)
    expect(api.getBusyIndicatorSize()).toBe('Large')
    expect(wrapper.get('#busy-scroll').classes()).toContain('sapUiLocalBusy')
    expect(wrapper.get('#busy-scroll').attributes('aria-busy')).toBe('true')
    expect(wrapper.get('#busy-scroll-busyIndicator').classes()).toContain('sapUiLocalBusyIndicatorSizeBig')
    expect(wrapper.get('#busy-scroll-scroll').attributes('inert')).toBeDefined()

    api.setBusy(false)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('#busy-scroll-busyIndicator').exists()).toBe(false)
    expect(wrapper.get('#busy-scroll').attributes('aria-busy')).toBeUndefined()

    api.setBlocked(true)
    await wrapper.vm.$nextTick()
    expect(api.getBlocked()).toBe(true)
    expect(wrapper.get('#busy-scroll-blockedLayer').attributes('tabindex')).toBe('0')
    expect(wrapper.get('#busy-scroll-scroll').attributes('inert')).toBeDefined()

    api.setProperty('busy', true).setProperty('busyIndicatorDelay', null).setProperty('busyIndicatorSize', 'Small')
    expect(api.getBusyIndicatorDelay()).toBe(1000)
    expect(api.getBusyIndicatorSize()).toBe('Small')
    expect(wrapper.emitted('update:busy')).toEqual([[false], [true]])
    expect(() => api.setBusyIndicatorDelay(1.5)).toThrow('expected int for property "busyIndicatorDelay"')
    expect(() => api.setBusyIndicatorSize('ExtraLarge' as never)).toThrow('expected sap.ui.core.BusyIndicatorSize')
    wrapper.unmount()
  })

  it('renders SAP scroll classes, default content and behavior defaults', () => {
    const wrapper = mount(Ui5ScrollContainer, { slots: { default: '<div class="scroll-child">Content</div>' } })
    const api = wrapper.vm as unknown as Ui5ScrollContainerPublicApi

    expect(wrapper.classes()).toEqual(['sapUiScrollDelegate', 'sapMScrollCont', 'sapMScrollContH'])
    expect(wrapper.get('.sapMScrollContScroll').find('.scroll-child').exists()).toBe(true)
    expect(wrapper.attributes('tabindex')).toBeUndefined()
    expect((wrapper.element as HTMLElement).style.overscrollBehavior).toBe('')
    expect(api.getHorizontal()).toBe(true)
    expect(api.getVertical()).toBe(false)
    expect(ui5ScrollContainerMetadata.getDefaultAggregationName()).toBe('content')
  })

  it('supports dimensions, vertical/bidirectional modes and focusability', async () => {
    const wrapper = mount(Ui5ScrollContainer, { props: { vertical: true, horizontal: true, focusable: true, width: '18rem', height: '12rem' } })
    const api = wrapper.vm as unknown as Ui5ScrollContainerPublicApi

    expect(wrapper.classes()).toContain('sapMScrollContVH')
    expect(wrapper.attributes('tabindex')).toBe('0')
    expect((wrapper.element as HTMLElement).style.width).toBe('18rem')
    expect((wrapper.element as HTMLElement).style.height).toBe('12rem')
    expect(wrapper.classes()).toContain('sapUiScrollDelegate')
    api.setVertical(false).setFocusable(false).setWidth('20rem').setHeight('10rem')
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:vertical')).toEqual([[false]])
    expect(wrapper.emitted('update:focusable')).toEqual([[false]])
    expect(wrapper.emitted('update:width')).toEqual([['20rem']])
    expect(wrapper.emitted('update:height')).toEqual([['10rem']])
    expect(api.getWidth()).toBe('20rem')
    expect(api.getHeight()).toBe('10rem')
    expect((wrapper.element as HTMLElement).style.width).toBe('20rem')
    expect((wrapper.element as HTMLElement).style.height).toBe('10rem')
    expect(wrapper.classes()).toContain('sapMScrollContH')
    expect(wrapper.attributes('tabindex')).toBeUndefined()
    api.setVertical(true).setHorizontal(false)
    await wrapper.vm.$nextTick()
    expect(wrapper.classes()).toContain('sapMScrollContV')
    expect(wrapper.get('.sapMScrollContScroll').attributes('style')).toContain('display: block')
    expect((wrapper.element as HTMLElement).style.overflowY).toBe('auto')
    expect((wrapper.element as HTMLElement).style.overflowX).toBe('hidden')
    await wrapper.setProps({ width: '22rem', height: '14rem', vertical: false, horizontal: false, focusable: false })
    await wrapper.setProps({ horizontal: true, focusable: true })
    expect(api.getWidth()).toBe('22rem')
    expect(api.getHeight()).toBe('14rem')
    expect(api.getVertical()).toBe(false)
    expect(api.getHorizontal()).toBe(true)
    expect(api.getFocusable()).toBe(true)
    expect(wrapper.classes()).toContain('sapMScrollContH')
    expect(wrapper.attributes('tabindex')).toBe('0')
  })

  it('does not emit property updates when fluent setters keep their current values', () => {
    const wrapper = mount(Ui5ScrollContainer)
    const api = wrapper.vm as unknown as Ui5ScrollContainerPublicApi

    api.setWidth('auto').setHeight('auto').setHorizontal(true).setVertical(false).setFocusable(false).setVisible(true).setProperty('width', 'auto').setProperty('visible', true)
    expect(api.getWidth()).toBe('auto')
    expect(api.getVisible()).toBe(true)

    for (const property of ['width', 'height', 'horizontal', 'vertical', 'focusable', 'visible'] as const)
      expect(wrapper.emitted(`update:${property}`)).toBeUndefined()
  })

  it('supports generic property access for every ScrollContainer property', async () => {
    const wrapper = mount(Ui5ScrollContainer)
    const api = wrapper.vm as unknown as Ui5ScrollContainerPublicApi

    expect(api.getProperty('width')).toBe('auto')
    expect(api.getProperty('height')).toBe('auto')
    expect(api.getProperty('horizontal')).toBe(true)
    expect(api.getProperty('vertical')).toBe(false)
    expect(api.getProperty('focusable')).toBe(false)
    api.setProperty('width', '24rem').setProperty('height', '12rem').setProperty('horizontal', false).setProperty('vertical', true).setProperty('focusable', true)
    await wrapper.vm.$nextTick()
    expect(api.getProperty('width')).toBe('24rem')
    expect(api.getProperty('height')).toBe('12rem')
    expect(api.getProperty('horizontal')).toBe(false)
    expect(api.getProperty('vertical')).toBe(true)
    expect(api.getProperty('focusable')).toBe(true)
    expect(wrapper.attributes('tabindex')).toBe('0')
    expect(wrapper.emitted('update:width')).toEqual([['24rem']])
    expect(wrapper.emitted('update:height')).toEqual([['12rem']])
  })

  it('supports inherited TooltipBase and layoutData aggregation APIs', async () => {
    const tooltipControl = { getText: () => 'Scroll container help' }
    const layoutData = { getMetadata: () => ({ getName: () => 'sap.ui.core.LayoutData' }) }
    const wrapper = mount(Ui5ScrollContainer, { props: { tooltip: tooltipControl, layoutData } })
    const api = wrapper.vm as unknown as Ui5ScrollContainerPublicApi

    expect(wrapper.attributes('title')).toBe('Scroll container help')
    expect(api.getTooltip()).toBe(tooltipControl)
    expect(api.getTooltip_Text()).toBe('Scroll container help')
    expect(api.getAggregation('tooltip')).toBe(tooltipControl)
    expect(api.getLayoutData()).toBe(layoutData)
    expect(api.getAggregation('layoutData')).toBe(layoutData)

    api.setAggregation('tooltip', 'Updated help').setLayoutData(null)
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('title')).toBe('Updated help')
    expect(api.getTooltip_AsString()).toBe('Updated help')
    expect(wrapper.emitted('update:tooltip')).toEqual([['Updated help']])
    expect(wrapper.emitted('update:layoutData')).toEqual([[null]])
    api.destroyAggregation('tooltip')
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('title')).toBeUndefined()
    expect(api.getTooltip()).toBeNull()
  })

  it('destroys object aggregations when destroyAggregation is called', async () => {
    const tooltipDestroy = vi.fn()
    const layoutDataDestroy = vi.fn()
    const tooltip = { getText: () => 'Help', destroy: tooltipDestroy }
    const layoutData = { destroy: layoutDataDestroy }
    const wrapper = mount(Ui5ScrollContainer, { props: { tooltip, layoutData } })
    const api = wrapper.vm as unknown as Ui5ScrollContainerPublicApi

    api.destroyTooltip()
    api.destroyAggregation('layoutData')
    await wrapper.vm.$nextTick()

    expect(tooltipDestroy).toHaveBeenCalledOnce()
    expect(layoutDataDestroy).toHaveBeenCalledOnce()
    expect(api.getTooltip()).toBeNull()
    expect(api.getLayoutData()).toBeNull()
    expect(wrapper.emitted('update:tooltip')).toEqual([[null]])
    expect(wrapper.emitted('update:layoutData')).toEqual([[null]])
  })

  it('preserves managed ownership and destroys tooltip and layoutData children', () => {
    const managedChild = () => {
      let parent: unknown = null
      const child = {
        getText: () => 'Managed help',
        getParent: () => parent,
        setParent: vi.fn((value: unknown) => { parent = value }),
        destroy: vi.fn(),
      }
      return { child, getParent: () => parent }
    }
    const tooltip = managedChild()
    const replacementTooltip = managedChild()
    const layoutData = managedChild()
    const replacementLayoutData = managedChild()
    const externallyOwned = managedChild()
    const foreignParent = { getId: () => 'foreign-parent' }
    externallyOwned.child.setParent(foreignParent)
    const wrapper = mount(Ui5ScrollContainer, { props: { tooltip: tooltip.child, layoutData: layoutData.child } })
    const api = wrapper.vm as unknown as Ui5ScrollContainerPublicApi

    expect((tooltip.getParent() as Ui5ScrollContainerPublicApi).getId()).toBe(api.getId())
    expect((layoutData.getParent() as Ui5ScrollContainerPublicApi).getId()).toBe(api.getId())

    api.setTooltip(replacementTooltip.child).setLayoutData(replacementLayoutData.child)
    expect(tooltip.getParent()).toBeNull()
    expect(layoutData.getParent()).toBeNull()
    expect((replacementTooltip.getParent() as Ui5ScrollContainerPublicApi).getId()).toBe(api.getId())
    expect((replacementLayoutData.getParent() as Ui5ScrollContainerPublicApi).getId()).toBe(api.getId())
    expect(() => api.setLayoutData(externallyOwned.child)).toThrow('layoutData already belongs to another parent')
    expect(api.getLayoutData()).toBe(replacementLayoutData.child)
    expect(externallyOwned.getParent()).toBe(foreignParent)

    api.destroyLayoutData()
    expect(replacementLayoutData.getParent()).toBeNull()
    expect(replacementLayoutData.child.destroy).toHaveBeenCalledOnce()

    wrapper.unmount()
    expect(replacementTooltip.getParent()).toBeNull()
    expect(replacementTooltip.child.destroy).toHaveBeenCalledOnce()
  })

  it('supports the inherited destroy and isDestroyed lifecycle', async () => {
    let parent: unknown = null
    const tooltip = {
      getText: () => 'Managed help',
      getParent: () => parent,
      setParent: (value: unknown) => { parent = value },
      destroy: vi.fn(),
    }
    const layoutData = {
      getParent: () => parent,
      setParent: (value: unknown) => { parent = value },
      destroy: vi.fn(),
    }
    const wrapper = mount(Ui5ScrollContainer, { props: { tooltip, layoutData } })
    const api = wrapper.vm as unknown as Ui5ScrollContainerPublicApi
    expect(api.isDestroyed()).toBe(false)
    expect(api.destroy()).toBeUndefined()
    await wrapper.vm.$nextTick()

    expect(api.isDestroyed()).toBe(true)
    expect(api.getDomRef()).toBeNull()
    expect(parent).toBeNull()
    expect(tooltip.destroy).toHaveBeenCalledOnce()
    expect(layoutData.destroy).toHaveBeenCalledOnce()
    api.destroy()
    wrapper.unmount()
    expect(tooltip.destroy).toHaveBeenCalledOnce()
    expect(layoutData.destroy).toHaveBeenCalledOnce()
  })

  it('exposes UI5 identity and fluent scrolling methods', () => {
    const wrapper = mount(Ui5ScrollContainer, { props: { id: 'scroller' } })
    const api = wrapper.vm as unknown as Ui5ScrollContainerPublicApi
    const scrollTo = vi.fn()
    Object.defineProperty(wrapper.element, 'scrollTo', { value: scrollTo })

    expect(api.getMetadata()).toBe(ui5ScrollContainerMetadata)
    expect(api.isA(['sap.m.ScrollContainer', 'sap.ui.core.Control'])).toBe(true)
    expect(api.toString()).toBe('Element sap.m.ScrollContainer#scroller')
    const eventMethods = api.getMetadata().getAllPublicMethods().filter(method => /^(?:attach|detach|fire)(?:Event|FormatError|ParseError|ValidationError|ValidationSuccess|ModelContextChange|ValidateFieldGroup)/.test(method))
    expect(eventMethods.filter(method => typeof (api as unknown as Record<string, unknown>)[method] !== 'function')).toEqual([])
    api.scrollTo(12, 34, 0)
    expect(api.getId()).toBe('scroller')
    expect(scrollTo).toHaveBeenCalledWith({ left: 12, top: 34, behavior: 'auto' })
  })

  it('uses the requested duration for programmatic scrolling', () => {
    const frames: FrameRequestCallback[] = []
    const requestFrame = vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
      frames.push(callback)
      return frames.length
    })
    vi.spyOn(window.performance, 'now').mockReturnValue(0)
    const wrapper = mount(Ui5ScrollContainer)
    const api = wrapper.vm as unknown as Ui5ScrollContainerPublicApi
    const container = wrapper.element as HTMLElement

    api.scrollTo(100, 50, 100)
    expect(container.scrollLeft).toBe(0)
    expect(container.scrollTop).toBe(0)

    frames.shift()?.(50)
    expect(container.scrollLeft).toBeCloseTo(50)
    expect(container.scrollTop).toBeCloseTo(25)

    frames.shift()?.(100)
    expect(container.scrollLeft).toBe(100)
    expect(container.scrollTop).toBe(50)
    expect(requestFrame).toHaveBeenCalledTimes(2)
    wrapper.unmount()
  })

  it('scrolls an element within the ScrollEnablement content area only', () => {
    const wrapper = mount(Ui5ScrollContainer, { props: { horizontal: true, vertical: true }, slots: { default: '<div class="scroll-child">Target</div>' } })
    const api = wrapper.vm as unknown as Ui5ScrollContainerPublicApi
    const container = wrapper.element as HTMLElement
    const target = wrapper.get('.scroll-child').element as HTMLElement
    const scrollTo = vi.fn()
    Object.defineProperty(container, 'scrollTo', { value: scrollTo })
    Object.defineProperty(target, 'offsetParent', { configurable: true, value: container })
    vi.spyOn(container, 'getBoundingClientRect').mockReturnValue({ left: 10, top: 20 } as DOMRect)
    vi.spyOn(target, 'getBoundingClientRect').mockReturnValue({ left: 35, top: 60 } as DOMRect)
    const scrollIntoView = vi.fn()
    target.scrollIntoView = scrollIntoView
    container.scrollLeft = 5
    container.scrollTop = 7

    api.scrollToElement(target, 0)
    expect(scrollTo).toHaveBeenCalledWith({ left: 30, top: 47, behavior: 'auto' })
    expect(scrollIntoView).not.toHaveBeenCalled()

    api.scrollToElement({ getDomRef: () => target }, 0)
    expect(scrollTo).toHaveBeenCalledTimes(2)

    const outside = document.createElement('div')
    document.body.append(outside)
    Object.defineProperty(outside, 'offsetParent', { configurable: true, value: document.body })
    api.scrollToElement(outside, 0)
    expect(scrollTo).toHaveBeenCalledTimes(2)
    outside.remove()
    wrapper.unmount()
  })

  it('remembers scroll coordinates before rendering and across visibility changes', async () => {
    const wrapper = mount(Ui5ScrollContainer, { props: { id: 'remembered-scroll', visible: false } })
    const api = wrapper.vm as unknown as Ui5ScrollContainerPublicApi

    expect(api.getDomRef()).toBeNull()
    api.scrollTo(12, 34)
    api.setVisible(true)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()?.scrollLeft).toBe(12)
    expect(api.getDomRef()?.scrollTop).toBe(34)

    const firstRoot = api.getDomRef()!
    firstRoot.scrollLeft = 47
    firstRoot.scrollTop = 63
    firstRoot.dispatchEvent(new Event('scroll'))
    api.setVisible(false)
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()).toBeNull()

    api.setVisible(true)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()?.scrollLeft).toBe(47)
    expect(api.getDomRef()?.scrollTop).toBe(63)
    wrapper.unmount()
  })

  it('normalizes public scrollTo coordinates in RTL, including before render', async () => {
    const originalBodyDirection = document.body.dir
    document.body.dir = 'rtl'
    const wrapper = mount(Ui5ScrollContainer, { attachTo: document.body, props: { visible: false } })
    const api = wrapper.vm as unknown as Ui5ScrollContainerPublicApi

    api.scrollTo(12, 34)
    api.setVisible(true)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()?.scrollLeft).toBe(-12)
    expect(api.getDomRef()?.scrollTop).toBe(34)

    api.scrollTo(23, 45)
    expect(api.getDomRef()?.scrollLeft).toBe(-23)
    expect(api.getDomRef()?.scrollTop).toBe(45)
    wrapper.unmount()
    document.body.dir = originalBodyDirection
  })

  it('matches ScrollEnablement keyboard page, Home and End scrolling', async () => {
    const wrapper = mount(Ui5ScrollContainer, { props: { horizontal: true, vertical: true, focusable: true } })
    const root = wrapper.element as HTMLElement
    Object.defineProperties(root, {
      clientWidth: { value: 80 },
      clientHeight: { value: 100 },
      scrollWidth: { value: 400 },
      scrollHeight: { value: 500 },
    })
    root.scrollLeft = 10
    root.scrollTop = 20
    const dispatch = (key: string, modifiers: KeyboardEventInit = {}) => {
      const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...modifiers })
      root.dispatchEvent(event)
      return event
    }

    expect(dispatch('ArrowDown', { ctrlKey: true }).defaultPrevented).toBe(true)
    expect(root.scrollTop).toBe(110)
    dispatch('ArrowRight', { ctrlKey: true })
    expect(root.scrollLeft).toBe(90)
    dispatch('PageUp', { altKey: true })
    expect(root.scrollLeft).toBe(10)
    dispatch('Home', { ctrlKey: true })
    expect([root.scrollLeft, root.scrollTop]).toEqual([0, 0])
    dispatch('End', { ctrlKey: true })
    expect([root.scrollLeft, root.scrollTop]).toEqual([320, 400])

    wrapper.unmount()
  })

  it('matches ScrollEnablement RTL End scrolling when vertical scrolling is disabled', () => {
    const wrapper = mount(Ui5ScrollContainer, { props: { horizontal: true, vertical: false, focusable: true } })
    const root = wrapper.element as HTMLElement
    Object.defineProperties(root, { clientWidth: { value: 80 }, scrollWidth: { value: 400 } })
    root.dir = 'rtl'
    const scrollTo = vi.fn()
    Object.defineProperty(root, 'scrollTo', { value: scrollTo })

    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', ctrlKey: true, bubbles: true, cancelable: true }))
    expect(scrollTo).toHaveBeenCalledWith({ left: -320, top: 0, behavior: 'auto' })
    wrapper.unmount()
  })

  it('leaves disabled directions and native form controls to their own keyboard behavior', () => {
    const wrapper = mount(Ui5ScrollContainer, {
      props: { horizontal: true, vertical: false, focusable: true },
      slots: { default: '<input class="native-input"><div class="sapMSlt"><span class="select-content">Choose</span></div><div class="scroll-child">Content</div>' },
    })
    const root = wrapper.element as HTMLElement
    Object.defineProperties(root, { clientHeight: { value: 100 }, scrollHeight: { value: 500 } })

    const disabledDirection = new KeyboardEvent('keydown', { key: 'ArrowDown', ctrlKey: true, bubbles: true, cancelable: true })
    root.dispatchEvent(disabledDirection)
    expect(disabledDirection.defaultPrevented).toBe(false)

    const inputEvent = new KeyboardEvent('keydown', { key: 'ArrowDown', ctrlKey: true, bubbles: true, cancelable: true })
    wrapper.get('input').element.dispatchEvent(inputEvent)
    expect(inputEvent.defaultPrevented).toBe(false)

    const selectEvent = new KeyboardEvent('keydown', { key: 'ArrowDown', ctrlKey: true, bubbles: true, cancelable: true })
    wrapper.get('.select-content').element.dispatchEvent(selectEvent)
    expect(selectEvent.defaultPrevented).toBe(false)
    expect(root.scrollTop).toBe(0)
    wrapper.unmount()
  })
})
