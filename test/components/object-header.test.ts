import type { Ui5ObjectHeaderEvent, Ui5ObjectHeaderPublicApi } from '../../packages/ui5-vue/src/ui5ObjectHeader'
import { provideUi5Models } from '@ui5-vue/core/ui5ModelContext'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, reactive } from 'vue'
import { Ui5CustomData } from '../../packages/ui5-vue/src/ui5CustomData'
import Ui5ObjectHeader from '../../packages/ui5-vue/src/Ui5ObjectHeader.vue'
import { ui5ObjectHeaderMetadata } from '../../packages/ui5-vue/src/ui5ObjectHeaderMetadata'

describe('sap.m.ObjectHeader', () => {
  it('reports destruction start before dependent cleanup and completion after it', () => {
    const wrapper = mount(Ui5ObjectHeader)
    const api = wrapper.vm as unknown as Ui5ObjectHeaderPublicApi
    const statesDuringDependentCleanup: boolean[][] = []
    api.addDependent({
      destroy: () => statesDuringDependentCleanup.push([api.isDestroyStarted(), api.isDestroyed()]),
    })

    expect(api.isDestroyStarted()).toBe(false)
    expect(api.isDestroyed()).toBe(false)
    api.destroy()

    expect(statesDuringDependentCleanup).toEqual([[true, false]])
    expect(api.isDestroyStarted()).toBe(true)
    expect(api.isDestroyed()).toBe(true)
    wrapper.unmount()
  })

  it('exposes every public method declared by its complete SAP metadata chain', () => {
    const wrapper = mount(Ui5ObjectHeader)
    const api = wrapper.vm as unknown as Record<string, unknown>
    const missing = ui5ObjectHeaderMetadata.getAllPublicMethods().filter(name => typeof api[name] !== 'function')
    expect(missing).toEqual([])
    wrapper.unmount()
  })

  it('renders the classic region with title, intro and default transparent background', () => {
    const wrapper = mount(Ui5ObjectHeader, { props: { id: 'order-header', title: 'Order 42', intro: 'Open' } })
    expect(wrapper.get('[role="region"]').attributes('aria-labelledby')).toBe('order-header-titleText-inner')
    expect(wrapper.find('.sapMOHBgTransparent').exists()).toBe(true)
    expect(wrapper.get('.sapMOHTitle').text()).toBe('Order 42')
    expect(wrapper.get('.sapMOHIntro').text()).toBe('Open')
    const classicIntro = wrapper.get('.sapMOHIntro')
    const classicTopRow = wrapper.get('.sapMOHTopRow')
    expect(classicTopRow.element.contains(classicIntro.element)).toBe(false)
    expect(classicIntro.element.compareDocumentPosition(classicTopRow.element) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(wrapper.find('.sapMOHRBottomRow').exists()).toBe(false)
  })

  it('renders the classic and condensed structure like ObjectHeaderRenderer#_renderFullOH / _renderCondensedOH', () => {
    const attributes = [{ text: 'Customer' }, { text: 'Created' }]
    const statuses = [{ text: 'In Process', state: 'Information' as const }]
    const classic = mount(Ui5ObjectHeader, { props: { title: 'Order', number: '1', attributes, statuses } })
    const main = classic.get('.sapMOH')
    // the top row ends with the float-clearing divider; the main container ends with sapMOHLastDivider
    expect(main.get('.sapMOHTopRow').element.lastElementChild?.className).toBe('sapMOHDivider')
    expect(main.element.querySelector(':scope > .sapMOHLastDivider')).not.toBeNull()
    expect(main.element.querySelector(':scope > .sapMOHBottomRow')).not.toBeNull()
    classic.unmount()

    const condensed = mount(Ui5ObjectHeader, { props: { title: 'Order', number: '1', condensed: true, attributes, statuses } })
    const condensedMain = condensed.get('.sapMOHC')
    // title, number and only the first attribute are direct children (theme rules use `.sapMOHC>`); no statuses
    expect([...condensedMain.element.children].map(child => child.className.split(' ')[0])).toEqual(['sapMOHTitleDiv', 'sapMOHNumberDiv', 'sapMOHAttr', 'sapMOHLastDivider'])
    expect(condensedMain.text()).not.toContain('Created')
    expect(condensedMain.find('.sapMObjStatus').exists()).toBe(false)
    condensed.unmount()
  })

  it('end-aligns the responsive number and keeps state items as direct column children like ObjectHeader#onAfterRendering', () => {
    const wrapper = mount(Ui5ObjectHeader, { props: { responsive: true, title: 'Order', number: '1', attributes: [{ text: 'A' }, { text: 'B' }], statuses: [{ text: 'S' }] } })
    expect(wrapper.get('.sapMOHR .sapMObjectNumber').attributes('style')).toContain('text-align: right')
    const column = wrapper.get('.sapMOHRStatesCont1')
    expect([...column.element.children].every(child => child.matches('.sapMOHRAttr, .sapMOHRStatus'))).toBe(true)
    wrapper.unmount()
  })

  it('derives SAP background defaults for responsive and condensed modes', () => {
    expect(mount(Ui5ObjectHeader, { props: { responsive: true } }).find('.sapMOHRBgTranslucent').exists()).toBe(true)
    expect(mount(Ui5ObjectHeader, { props: { condensed: true } }).find('.sapMOHBgSolid').exists()).toBe(true)
    expect(mount(Ui5ObjectHeader, { props: { backgroundDesign: 'Transparent', responsive: true } }).find('.sapMOHRBgTransparent').exists()).toBe(true)
    const responsiveCondensed = mount(Ui5ObjectHeader, { props: { responsive: true, condensed: true } })
    expect(responsiveCondensed.find('.sapMOHRBgSolid').exists()).toBe(true)
    expect(responsiveCondensed.classes()).not.toContain('sapMOHC')
    expect(mount(Ui5ObjectHeader, { props: { condensed: true, intro: 'Hidden in condensed mode' } }).find('.sapMOHIntro').exists()).toBe(false)
  })

  it('renders number semantic state, object attributes, statuses and markers', () => {
    const wrapper = mount(Ui5ObjectHeader, { props: {
      number: '7',
      numberUnit: 'items',
      numberState: 'Warning',
      attributes: [{ text: 'Open', href: '/open' }, { text: 'Created today' }],
      statuses: [{ text: 'Delayed', state: 'Error' }],
      markers: [{ type: 'Favorite', text: 'Favorite' }],
    } })
    expect(wrapper.get('.sapMOHNumberDiv .sapMObjectNumberStatusWarning .sapMObjectNumberText').text()).toBe('7')
    expect(wrapper.get('.sapMOHNumberDiv .sapMObjectNumberUnit').text()).toBe('items')
    expect(wrapper.get('.sapMOHAttr .sapMObjectAttributeDiv').text()).toContain('Open')
    expect(wrapper.get('.sapMOHStatus .sapMObjStatusError').text()).toContain('Delayed')
    expect(wrapper.find('.sapMOHStatusFixedWidth.sapMObjStatusMarker .sapMObjectMarker').exists()).toBe(true)
    const rows = wrapper.findAll('.sapMOHBottomRow .sapMOHAttrRow')
    expect(rows).toHaveLength(2)
    expect(rows[0].get('.sapMOHAttr').text()).toContain('Open')
    expect(rows[0].element.querySelector('.sapMObjStatusMarker')?.closest('.sapMOHBottomRow')).toBe(wrapper.get('.sapMOHBottomRow').element)
    expect(rows[1].get('.sapMOHAttr').text()).toContain('Created today')
    expect(rows[1].get('.sapMObjStatusError').text()).toContain('Delayed')
  })

  it('fires title, intro, icon and selector actions with their DOM reference', async () => {
    const wrapper = mount(Ui5ObjectHeader, { props: {
      title: 'Active title',
      titleActive: true,
      intro: 'Active intro',
      introActive: true,
      icon: '/icon.png',
      iconActive: true,
      showTitleSelector: true,
    } })
    await wrapper.get('.sapMOHTitle').trigger('click')
    await wrapper.get('.sapMOHIntro .sapMLnk').trigger('click')
    await wrapper.get('.sapMImg').trigger('click')
    await wrapper.get('.sapMOHTitleArrow .sapUiIcon').trigger('click')
    for (const name of ['titlePress', 'introPress', 'iconPress', 'titleSelectorPress'])
      expect(wrapper.emitted(name)?.[0]?.[0]).toMatchObject({ type: name, parameters: { domRef: expect.any(HTMLElement) } })
  })

  it('renders title, intro and title arrow through Text, Link and Icon like ObjectHeaderRenderer', async () => {
    const classic = mount(Ui5ObjectHeader, { props: { id: 'oh-title', title: 'Order 42', intro: 'Open', showTitleSelector: true, titleLevel: 'H3' } })
    const titleAndArrow = classic.get('.sapMOHTitleAndArrow')
    expect(titleAndArrow.get('div#oh-title-title.sapMOHTitle.sapMOHTitleFollowArrow > h3 > #oh-title-titleText > #oh-title-titleText-inner').text()).toBe('Order 42')
    expect(classic.get('.sapMOHIntro > #oh-title-intro').classes()).toContain('sapMText')
    const arrow = titleAndArrow.get('.sapMOHTitleArrow > #oh-title-titleArrow')
    expect(arrow.attributes()).toMatchObject({ 'role': 'button', 'tabindex': '0', 'aria-label': 'Related Options' })
    expect(arrow.classes()).toEqual(expect.arrayContaining(['sapUiIcon', 'sapUiIconPointer']))
    expect(arrow.get('.sapUiIconTitle').attributes('title')).toBe('Related Options')
    await arrow.trigger('keydown', { key: ' ' })
    expect(classic.emitted('titleSelectorPress')).toBeUndefined()
    await arrow.trigger('keyup', { key: ' ' })
    await arrow.trigger('keydown', { key: 'Enter' })
    expect(classic.emitted('titleSelectorPress')).toHaveLength(2)

    const longTitle = `${'a'.repeat(70)} final words here`
    const responsive = mount(Ui5ObjectHeader, { props: { id: 'oh-r', responsive: true, title: longTitle, markFavorite: true, showMarkers: true } })
    expect(responsive.get('#oh-r-title > #oh-r-title-arrow > h1 > .sapMOHRTitleTextContainer > span#oh-r-txt.sapMOHRTitleText').text()).toBe(`${'a'.repeat(70)} final wor...`)
    expect(responsive.get('#oh-r-titletxtwrap').text()).toBe(`${'a'.repeat(70)} final`)
    expect(responsive.find('.sapMOHRTitleTextContainer > #oh-r-markers .sapMObjectMarker').exists()).toBe(true)
  })

  it('supports the generated titlePress attach, detach and fire APIs', async () => {
    const wrapper = mount(Ui5ObjectHeader, { props: { title: 'Order', titleActive: true } })
    const api = wrapper.vm as unknown as Ui5ObjectHeaderPublicApi
    const listener = { calls: 0 }
    const handler = vi.fn(function (this: typeof listener, event: Ui5ObjectHeaderEvent, data?: unknown) {
      this.calls += Number(data)
      expect(event.getId()).toBe('titlePress')
      expect(event.getParameter('domRef')).toBe(wrapper.get('.sapMOHTitle').element)
    })

    expect(api.attachTitlePress(2, handler, listener).getId()).toBe(api.getId())
    await wrapper.get('.sapMOHTitle').trigger('click')
    expect(listener.calls).toBe(2)
    expect(handler).toHaveBeenCalledOnce()

    api.detachTitlePress(handler, listener).fireTitlePress({ domRef: wrapper.get<HTMLElement>('.sapMOHTitle').element })
    expect(handler).toHaveBeenCalledOnce()
  })

  it('keeps active title and intro keyboard accessible and exposes the title focus target', async () => {
    const wrapper = mount(Ui5ObjectHeader, { props: {
      id: 'keyboard-header',
      title: 'Keyboard title',
      titleActive: true,
      intro: 'Keyboard intro',
      introActive: true,
      responsive: true,
    } })
    const api = wrapper.vm as unknown as Ui5ObjectHeaderPublicApi
    const titleLink = wrapper.get('#keyboard-header-txt')
    const introLink = wrapper.get('.sapMOHRIntro .sapMLnk')

    expect(titleLink.attributes('tabindex')).toBe('0')
    expect(titleLink.attributes('role')).toBe('link')
    expect(api.getFocusDomRef()).toBe(titleLink.element)
    expect(wrapper.get('[aria-labelledby]').attributes('aria-labelledby')).toContain('keyboard-header-txt')

    await titleLink.trigger('keydown', { key: 'Enter' })
    await introLink.trigger('keydown', { key: ' ' })
    expect(wrapper.emitted('titlePress')).toHaveLength(1)
    expect(wrapper.emitted('introPress')).toBeUndefined()
    await introLink.trigger('keyup', { key: ' ' })
    expect(wrapper.emitted('introPress')).toHaveLength(1)

    const inactive = mount(Ui5ObjectHeader, { props: { id: 'inactive-responsive-title', responsive: true, title: 'Inactive title' } })
    const inactiveApi = inactive.vm as unknown as Ui5ObjectHeaderPublicApi
    expect(inactive.attributes('aria-labelledby')).toBe('inactive-responsive-title-txt')
    expect(inactiveApi.getFocusDomRef()).toBe(inactive.get('#inactive-responsive-title-txt').element)
  })

  it.each([false, true])('activates an active title URL with Space in %s layout', async (responsive) => {
    const wrapper = mount(Ui5ObjectHeader, { props: {
      id: `space-title-${responsive}`,
      title: 'Open order',
      titleActive: true,
      titleHref: '/orders/42',
      titleTarget: '_blank',
      responsive,
    } })
    const titleLink = wrapper.get(responsive ? '#space-title-true-txt' : '#space-title-false-title')
    let clickEvent: MouseEvent | undefined
    titleLink.element.addEventListener('click', event => clickEvent = event as MouseEvent)

    const keyup = new KeyboardEvent('keyup', { key: ' ', bubbles: true, cancelable: true })
    titleLink.element.dispatchEvent(keyup)

    expect(keyup.defaultPrevented).toBe(true)
    expect(clickEvent).toBeInstanceOf(MouseEvent)
    expect(clickEvent?.target).toBe(titleLink.element)
    expect(clickEvent?.bubbles).toBe(false)
    expect(titleLink.attributes('href')).toBe('/orders/42')
    expect(titleLink.attributes('target')).toBe('_blank')
  })

  it('activates a keyboard-operable icon on Space keyup, not keydown', async () => {
    const wrapper = mount(Ui5ObjectHeader, { props: { icon: 'sap-icon://accept', iconActive: true } })
    const icon = wrapper.get('.sapUiIcon')

    await icon.trigger('keydown', { key: ' ' })
    expect(wrapper.emitted('iconPress')).toBeUndefined()
    await icon.trigger('keyup', { key: ' ' })
    expect(wrapper.emitted('iconPress')).toHaveLength(1)
  })

  it('applies title and intro links only when their active flags are enabled', () => {
    const wrapper = mount(Ui5ObjectHeader, { props: {
      title: 'Plain title',
      titleHref: '/title',
      intro: 'Plain intro',
      introHref: '/intro',
    } })
    expect(wrapper.find('.sapMOHTitle a').exists()).toBe(false)
    expect(wrapper.get('.sapMOHTitle').text()).toBe('Plain title')
    expect(wrapper.get('.sapMOHIntro > span').element.tagName).toBe('SPAN')
  })

  it('exposes reactive UI5-style property accessors for the remaining properties', async () => {
    const wrapper = mount(Ui5ObjectHeader, { props: { title: 'Order', number: '4', icon: '/order.png' } })
    const api = wrapper.vm as unknown as Ui5ObjectHeaderPublicApi

    expect(api.setNumberState('Warning').getNumberState()).toBe('Warning')
    api.setShowTitleSelector(true)
      .setTitleSelectorTooltip('Choose an order')
      .setMarkFavorite(true)
      .setShowMarkers(true)
      .setIconAlt('Order icon')
    await nextTick()

    expect(api.getNumberState()).toBe('Warning')
    expect(api.getTitleSelectorTooltip()).toBe('Choose an order')
    expect(api.getMarkFavorite()).toBe(true)
    expect(api.getShowMarkers()).toBe(true)
    expect(api.getIconAlt()).toBe('Order icon')
    expect(wrapper.find('.sapMObjectNumberStatusWarning').exists()).toBe(true)
    expect(wrapper.get('.sapMOHTitleArrow .sapUiIcon').attributes('aria-label')).toBe('Choose an order')
    expect(wrapper.get('.sapMOHTitleArrow .sapUiIcon').attributes('data-sap-ui-icon-content')).toBeTruthy()
    expect(wrapper.find('.sapMObjStatusMarker .sapMObjectMarker').exists()).toBe(true)
    expect(wrapper.get('.sapMImg').attributes('aria-label')).toBe('Order icon')

    await wrapper.setProps({ numberState: 'Error' })
    expect(api.getNumberState()).toBe('Error')
  })

  it('supports the deprecated single-status aggregation API', () => {
    const wrapper = mount(Ui5ObjectHeader)
    const api = wrapper.vm as unknown as Ui5ObjectHeaderPublicApi
    const first = { text: 'Primary', state: 'Success' as const }
    const second = { text: 'Secondary', state: 'Warning' as const }

    api.setFirstStatus(first).setSecondStatus(second)
    expect(api.getFirstStatus()).toMatchObject(first)
    expect(api.getSecondStatus()).toMatchObject(second)
    expect(api.getAggregation('firstStatus')).toMatchObject(first)
    expect(api.destroySecondStatus().getSecondStatus()).toBeNull()
    expect(api.getFirstStatus()).toMatchObject(first)
  })

  it('exposes the single headerContainer aggregation and preserves its slot mapping', async () => {
    const HeaderContainer = defineComponent({ setup: () => () => h('div', { class: 'test-header-container' }, 'Tabs') })
    const wrapper = mount(Ui5ObjectHeader, { props: { headerContainer: HeaderContainer } })
    const api = wrapper.vm as unknown as Ui5ObjectHeaderPublicApi

    expect(api.getHeaderContainer()).toBe(HeaderContainer)
    expect(api.getAggregation('headerContainer')).toBe(HeaderContainer)
    expect(wrapper.find('.test-header-container').exists()).toBe(false)
    await wrapper.setProps({ responsive: true })
    expect(wrapper.get('.test-header-container').text()).toBe('Tabs')
    expect(wrapper.get('.sapMOHRTabs').element.parentElement).toBe(wrapper.get('.sapMOHR').element.parentElement)
    api.destroyHeaderContainer()
    await nextTick()
    expect(api.getHeaderContainer()).toBeNull()
    expect(wrapper.find('.test-header-container').exists()).toBe(false)
    api.setHeaderContainer(HeaderContainer)
    await nextTick()
    expect(wrapper.find('.test-header-container').exists()).toBe(true)

    const slotted = mount(Ui5ObjectHeader, { props: { responsive: true }, slots: { headerContainer: '<div class="slotted-header-container">Slot</div>' } })
    expect(slotted.get('.slotted-header-container').text()).toBe('Slot')
  })

  it('renders SAP icon URIs with icon-font semantics instead of image URLs', async () => {
    const wrapper = mount(Ui5ObjectHeader, { props: { icon: 'sap-icon://accept' } })
    const icon = wrapper.get('.sapUiIcon')
    expect(icon.attributes('data-sap-ui-icon-content')).toBeTruthy()
    expect(icon.attributes('role')).toBe('img')
    expect(icon.attributes('aria-label')).toBe('Icon')

    await wrapper.setProps({ iconAlt: '', iconActive: true })
    expect(wrapper.get('.sapUiIcon').attributes('role')).toBe('button')
    expect(wrapper.get('.sapUiIcon').attributes('tabindex')).toBe('0')
  })

  it('places classic and responsive icons in their SAP renderer positions', () => {
    const classic = mount(Ui5ObjectHeader, { props: { icon: '/product.png', title: 'Product' } })
    expect(classic.get('.sapMOHTitleDiv').element.contains(classic.get('.sapMOHIcon').element)).toBe(true)

    const responsive = mount(Ui5ObjectHeader, { props: { responsive: true, icon: '/product.png', title: 'Product', intro: 'Details', number: '12' } })
    const titleBlock = responsive.get('.sapMOHRTitleDiv').element
    const icon = responsive.get('.sapMOHRIcon').element
    const number = responsive.get('.sapMObjectNumber').element
    expect(titleBlock.contains(responsive.get('.sapMOHRIntro').element)).toBe(true)
    expect(titleBlock.compareDocumentPosition(icon) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
    expect(icon.compareDocumentPosition(number) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy()
  })

  it('truncates responsive titles at the SAP phone portrait and landscape limits', async () => {
    const listeners = new Set<(event: MediaQueryListEvent) => void>()
    const mediaQuery = {
      matches: true,
      addEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => listeners.add(listener),
      removeEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => listeners.delete(listener),
    } as unknown as MediaQueryList
    const originalMatchMedia = Object.getOwnPropertyDescriptor(window, 'matchMedia')
    const matchMedia = vi.fn(() => mediaQuery)
    Object.defineProperty(window, 'matchMedia', { configurable: true, value: matchMedia })

    const title = 'A'.repeat(90)
    const wrapper = mount(Ui5ObjectHeader, { props: { title, responsive: true, icon: '/icon.png' } })
    try {
      expect(matchMedia).toHaveBeenCalledWith('(max-width: 599px) and (orientation: portrait)')
      await nextTick()
      expect(wrapper.get('.sapMOHRTitle').text()).toBe(`${title.slice(0, 50)}...`)
      expect(wrapper.get('.sapMOHRIcon').classes()).toContain('sapMOHRHideIcon')

      listeners.forEach(listener => listener({ matches: false } as MediaQueryListEvent))
      await nextTick()
      expect(wrapper.get('.sapMOHRTitle').text()).toBe(`${title.slice(0, 80)}...`)
      expect(wrapper.get('.sapMOHRIcon').classes()).not.toContain('sapMOHRHideIcon')
    }
    finally {
      wrapper.unmount()
      if (originalMatchMedia)
        Object.defineProperty(window, 'matchMedia', originalMatchMedia)
      else
        Reflect.deleteProperty(window, 'matchMedia')
    }
  })

  it('exposes metadata, property setters, style classes and attribute/status aggregation methods', () => {
    const wrapper = mount(Ui5ObjectHeader, { props: { title: 'Initial' } })
    const api = wrapper.vm as unknown as Ui5ObjectHeaderPublicApi
    const attribute = { text: 'Account' }
    const status = { text: 'Ready' }
    const marker = { type: 'Favorite', text: 'Favorite' }
    const additionalNumber = { number: '42', unit: 'EUR', state: 'Success' as const }
    expect(api.getMetadata()).toBe(ui5ObjectHeaderMetadata)
    expect(api.setTitle('Updated').getTitle()).toBe('Updated')
    expect(wrapper.emitted('update:title')).toEqual([['Updated']])
    expect(api.addAttribute(attribute).getAttributes()).toEqual([attribute])
    expect(api.insertAttribute({ text: 'First' }, 0).getAttributes()[0]?.text).toBe('First')
    expect(api.removeAttribute(1)).toEqual(attribute)
    expect(api.destroyAttributes().getAttributes()).toEqual([])
    expect(api.addStatus(status).getStatuses()).toEqual([status])
    expect(api.removeAllStatuses()).toEqual([status])
    expect(api.addMarker(marker).getMarkers()).toEqual([marker])
    expect(api.insertMarker({ type: 'Flagged' }, 0).getAggregation('markers')).toEqual([{ type: 'Flagged' }, marker])
    expect(api.removeMarker(marker)).toEqual(marker)
    expect(api.destroyMarkers().getMarkers()).toEqual([])
    expect(api.addAdditionalNumber(additionalNumber).getAdditionalNumbers()).toEqual([additionalNumber])
    expect(api.removeAllAdditionalNumbers()).toEqual([additionalNumber])
    expect(api.destroyAdditionalNumbers().getAggregation('additionalNumbers')).toEqual([])
    expect(api.addStyleClass('example').hasStyleClass('example')).toBe(true)
    expect(wrapper.classes()).toContain('example')
  })

  it('suppresses duplicate managed property update events', () => {
    const wrapper = mount(Ui5ObjectHeader, { props: { title: 'Current', condensed: false } })
    const api = wrapper.vm as unknown as Ui5ObjectHeaderPublicApi

    api.setTitle('Current')
    expect(wrapper.emitted('update:title')).toBeUndefined()

    api.setTitle('Updated')
    api.setCondensed(true)
    expect(wrapper.emitted('update:title')).toEqual([['Updated']])
    expect(api.getCondensed()).toBe(true)
    wrapper.unmount()
  })

  it('renders additional numbers and reflects marker aggregation mutations', async () => {
    const wrapper = mount(Ui5ObjectHeader, { props: { number: '7', additionalNumbers: [{ number: '42', unit: 'EUR' }] } })
    const api = wrapper.vm as unknown as Ui5ObjectHeaderPublicApi
    expect(wrapper.get('.additionalOHNumberDiv .sapMObjectNumberText').text()).toContain('42')
    expect(wrapper.get('.additionalOHNumberDiv .sapMObjectNumberUnit').text()).toBe('EUR')
    api.addMarker({ type: 'Flagged', text: 'Flagged' })
    await nextTick()
    expect(wrapper.find('.sapMObjStatusMarker .sapMObjectMarker').exists()).toBe(true)
    expect(wrapper.emitted('update:markers')).toEqual([[[{ type: 'Flagged', text: 'Flagged' }]]])
  })

  it('preserves TooltipBase aggregation identity and exposes inherited tooltip methods', async () => {
    const wrapper = mount(Ui5ObjectHeader, { props: { tooltip: 'Initial tooltip' } })
    const api = wrapper.vm as unknown as Ui5ObjectHeaderPublicApi
    expect(api.getTooltip()).toBe('Initial tooltip')
    expect(api.getTooltip_AsString()).toBe('Initial tooltip')
    expect(wrapper.get('.sapMOH').attributes('title')).toBe('Initial tooltip')

    const tooltipBase = { getText: () => 'Control tooltip' }
    expect(api.setAggregation('tooltip', tooltipBase).getTooltip()).toBe(tooltipBase)
    expect(api.getTooltip_Text()).toBe('Control tooltip')
    expect(api.getTooltip_AsString()).toBe('')
    expect(api.getAggregation('tooltip')).toBe(tooltipBase)
    await nextTick()
    expect(wrapper.get('.sapMOH').attributes('title')).toBeUndefined()

    expect(api.destroyTooltip().getTooltip()).toBeNull()
    expect(wrapper.emitted('update:tooltip')).toEqual([[tooltipBase], [null]])
  })

  it('maintains labelled-by and described-by associations and ARIA references', async () => {
    const wrapper = mount(Ui5ObjectHeader, { props: { id: 'accessible-order', title: 'Order' } })
    const api = wrapper.vm as unknown as Ui5ObjectHeaderPublicApi
    const label = { getId: () => 'external-label' }
    api.addAriaLabelledBy(label).addAriaLabelledBy('external-label')
    api.addAriaDescribedBy('external-description')
    await nextTick()

    expect(api.getAriaLabelledBy()).toEqual([label])
    expect(api.getAriaDescribedBy()).toEqual(['external-description'])
    expect(wrapper.attributes('aria-labelledby')).toBe('accessible-order-titleText-inner external-label')
    expect(wrapper.attributes('aria-describedby')).toBe('external-description')
    expect(wrapper.emitted('update:ariaLabelledBy')).toHaveLength(1)

    api.removeAriaLabelledBy('external-label').removeAllAriaDescribedBy()
    await nextTick()
    expect(api.getAriaLabelledBy()).toEqual([])
    expect(wrapper.attributes('aria-labelledby')).toBe('accessible-order-titleText-inner')
    expect(wrapper.attributes('aria-describedby')).toBeUndefined()
  })

  it('applies responsive header padding classes at UI5 container breakpoints', async () => {
    let resizeCallback: ResizeObserverCallback | undefined
    class ResizeObserverMock {
      observe = vi.fn()
      disconnect = vi.fn()

      constructor(callback: ResizeObserverCallback) {
        resizeCallback = callback
      }
    }
    vi.stubGlobal('ResizeObserver', ResizeObserverMock)
    const wrapper = mount(Ui5ObjectHeader)
    const root = wrapper.element as HTMLElement
    vi.spyOn(root, 'getBoundingClientRect').mockReturnValue({ width: 700 } as DOMRect)
    const api = wrapper.vm as unknown as Ui5ObjectHeaderPublicApi

    try {
      api.addStyleClass('sapUiResponsivePadding--header')
      await nextTick()
      expect(wrapper.get('.sapMOH').classes()).toContain('sapUi-Std-PaddingM')

      vi.spyOn(root, 'getBoundingClientRect').mockReturnValue({ width: 500 } as DOMRect)
      resizeCallback?.([], {} as ResizeObserver)
      expect(wrapper.get('.sapMOH').classes()).toContain('sapUi-Std-PaddingS')

      api.removeStyleClass('sapUiResponsivePadding--header')
      await nextTick()
      expect(wrapper.get('.sapMOH').classes()).not.toContain('sapUi-Std-PaddingS')
    }
    finally {
      wrapper.unmount()
      vi.unstubAllGlobals()
    }
  })

  it('matches SAP responsive attribute and status column counts', async () => {
    let resizeCallback: ResizeObserverCallback | undefined
    class ResizeObserverMock {
      observe = vi.fn()
      disconnect = vi.fn()

      constructor(callback: ResizeObserverCallback) {
        resizeCallback = callback
      }
    }
    vi.stubGlobal('ResizeObserver', ResizeObserverMock)
    const attributes = [{ text: 'A' }, { text: 'B' }, { text: 'C' }]
    const wrapper = mount(Ui5ObjectHeader, { props: {
      responsive: true,
      fullScreenOptimized: true,
      attributes,
      additionalNumbers: [{ number: 'ignored' }],
    } })
    const root = wrapper.element as HTMLElement
    const getRootRect = vi.spyOn(root, 'getBoundingClientRect').mockReturnValue({ width: 1280 } as DOMRect)
    // ObjectHeaderResponsive follows sap.ui.Device.media ranges, which use the viewport width.
    const originalInnerWidth = window.innerWidth
    const setWidth = (width: number) => {
      getRootRect.mockReturnValue({ width } as DOMRect)
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: width })
    }
    setWidth(1280)

    try {
      resizeCallback?.([], {} as ResizeObserver)
      await nextTick()
      expect(wrapper.get('.sapMOHRMaxWidth').classes()).toContain('sapMOHRStatesOneOrThree')
      expect(wrapper.get('.sapMOHRStatesCont1').classes()).toContain('sapMOHROneCols')
      expect(wrapper.findAll('.sapMOHRAttr')).toHaveLength(3)
      expect(wrapper.find('.additionalOHNumberDiv').exists()).toBe(false)

      await wrapper.setProps({ attributes: [...attributes, { text: 'D' }] })
      expect(wrapper.findAll('.sapMOHRStatesCont4')).toHaveLength(1)
      expect(wrapper.get('.sapMOHRStatesCont1').classes()).toContain('sapMOHRFourCols')
      expect(wrapper.get('.sapMOHRMaxWidth').classes()).not.toContain('sapMOHRStatesOneOrThree')

      await wrapper.setProps({ fullScreenOptimized: false, statuses: [{ text: 'Ready' }] })
      expect(wrapper.get('.sapMOHRStatesCont3').classes()).toContain('sapMOHRThreeCols')

      setWidth(900)
      resizeCallback?.([], {} as ResizeObserver)
      await nextTick()
      expect(wrapper.get('.sapMOHRStatesCont2').classes()).toContain('sapMOHRTwoCols')

      setWidth(500)
      resizeCallback?.([], {} as ResizeObserver)
      await nextTick()
      expect(wrapper.get('.sapMOHRStatesCont1').classes()).toContain('sapMOHROneCols')
      expect(wrapper.findAll('.sapMOHRStatesCont2')).toHaveLength(0)
    }
    finally {
      wrapper.unmount()
      vi.unstubAllGlobals()
      Object.defineProperty(window, 'innerWidth', { configurable: true, value: originalInnerWidth })
    }
  })

  it('supports Vue attribute/status slots and visibility', async () => {
    const wrapper = mount(Ui5ObjectHeader, {
      props: { title: 'Order', visible: true },
      slots: { attributeContent: '<span class="custom-attribute">Custom attribute</span>' },
    })
    expect(wrapper.get('.custom-attribute').text()).toBe('Custom attribute')
    await wrapper.setProps({ visible: false })
    expect(wrapper.find('.sapMOHROuter').exists()).toBe(false)
  })

  it('exposes inherited Control busy and field-group APIs', async () => {
    const wrapper = mount(Ui5ObjectHeader, { props: { id: 'inherited-control', busyIndicatorDelay: 0, fieldGroupIds: ['orders', 'details'] } })
    const api = wrapper.vm as unknown as Ui5ObjectHeaderPublicApi
    const validate = vi.fn()
    api.attachValidateFieldGroup(validate)

    expect(api.getBlocked()).toBe(false)
    expect(api.getBusy()).toBe(false)
    expect(api.isBusy()).toBe(false)
    expect(api.getBusyIndicatorDelay()).toBe(0)
    expect(api.getBusyIndicatorSize()).toBe('Medium')
    expect(api.getFieldGroupIds()).toEqual(['orders', 'details'])
    expect(api.checkFieldGroupIds()).toBe(true)
    expect(api.checkFieldGroupIds('orders,details')).toBe(true)
    expect(api.checkFieldGroupIds(['orders', 'missing'])).toBe(false)

    api.triggerValidateFieldGroup(['orders'])
    const event = validate.mock.calls[0]?.[0] as Ui5ObjectHeaderEvent
    expect(event.type).toBe('validateFieldGroup')
    expect(event.getParameter('fieldGroupIds')).toEqual(['orders'])
    expect(wrapper.emitted('validateFieldGroup')).toHaveLength(1)

    api.setBusy(true)
    await nextTick()
    expect(api.isBusy()).toBe(true)
    expect(wrapper.attributes('aria-busy')).toBe('true')
    expect(wrapper.get('.sapUiLocalBusyIndicator').attributes('role')).toBe('progressbar')

    api.setBusy(false).setBlocked(true)
    await nextTick()
    expect(wrapper.attributes('aria-busy')).toBeUndefined()
    expect(wrapper.get('#inherited-control-blockedLayer').classes()).toContain('sapUiBlockLayerOnly')
  })

  it('preserves inherited Element aggregations and field-help association semantics', async () => {
    const customData = new Ui5CustomData({ id: 'data-source', key: 'source', value: 'initial', writeToDom: true })
    const makeChild = () => {
      let parent: unknown = null
      return {
        getParent: () => parent,
        setParent: (next: unknown) => { parent = next },
        destroy: vi.fn(),
      }
    }
    const layoutData = makeChild()
    const dependent = makeChild()
    const dragDropConfig = makeChild()
    const wrapper = mount(Ui5ObjectHeader, { props: {
      customData: [customData],
      layoutData,
      dependents: [dependent],
      dragDropConfig: [dragDropConfig],
      fieldHelpDisplay: { getId: () => 'help-text' },
    } })
    const api = wrapper.vm as unknown as Ui5ObjectHeaderPublicApi

    expect(api.getCustomData()).toEqual([customData])
    expect(api.getAggregation('customData')).toEqual([customData])
    expect(wrapper.attributes('data-source')).toBe('initial')
    customData.setValue('updated')
    await nextTick()
    expect(wrapper.attributes('data-source')).toBe('updated')
    expect(api.getLayoutData()).toBe(layoutData)
    expect((layoutData.getParent() as Ui5ObjectHeaderPublicApi).getId()).toBe(api.getId())
    expect(api.getDependents()).toEqual([dependent])
    expect((dependent.getParent() as Ui5ObjectHeaderPublicApi).getId()).toBe(api.getId())
    expect(api.getDragDropConfig()).toEqual([dragDropConfig])
    expect((dragDropConfig.getParent() as Ui5ObjectHeaderPublicApi).getId()).toBe(api.getId())
    expect(api.getFieldHelpDisplay()).toBe('help-text')

    const extra = makeChild()
    api.addDependent(extra).removeDependent(extra)
    expect(extra.getParent()).toBeNull()
    expect(api.setFieldHelpDisplay('other-help').getFieldHelpDisplay()).toBe('other-help')
    api.setLayoutData(null)
    expect(layoutData.getParent()).toBeNull()
    api.destroyCustomData()
    await nextTick()
    expect(customData.getParent()).toBeNull()
    expect(wrapper.attributes('data-source')).toBeUndefined()
  })

  it('supports inherited data and deprecated prop convenience APIs', async () => {
    const wrapper = mount(Ui5ObjectHeader)
    const api = (wrapper.vm as unknown as Ui5ObjectHeaderPublicApi).getInterface()

    expect(api.data()).toEqual({})
    expect(api.data('priority')).toBeNull()
    expect(api.data('priority', 'high', true)).toBe(api)
    expect(api.data({ owner: 'sales', count: 4 })).toBe(api)
    await nextTick()
    expect(api.data()).toEqual({ priority: 'high', owner: 'sales', count: 4 })
    expect(wrapper.attributes('data-priority')).toBe('high')
    expect(wrapper.attributes('data-owner')).toBeUndefined()
    expect(api.prop('title')).toBeNull()
    expect(api.prop('title', 'From prop')).toBe(api)
    expect(api.prop('title')).toBe('From prop')
    const attributes = [{ text: 'Via prop' }]
    expect(api.prop('attributes', attributes)).toBe(api)
    expect(api.prop('attributes')).toEqual(attributes)
    expect(api.prop('unknown')).toBeUndefined()

    api.data('priority', null)
    expect(api.data('priority')).toBeNull()
    await nextTick()
    expect(wrapper.attributes('data-priority')).toBeUndefined()
    expect(api.data(null)).toBe(api)
    expect(api.data()).toEqual({})
  })

  it('applies ManagedObject settings through the public property, aggregation and event APIs', async () => {
    const wrapper = mount(Ui5ObjectHeader, { props: { id: 'settings-header' } })
    const api = (wrapper.vm as unknown as Ui5ObjectHeaderPublicApi).getInterface()
    const titlePress = vi.fn()

    expect(api.applySettings({
      title: 'Configured title',
      attributes: [{ text: 'Configured attribute' }],
      ariaLabelledBy: ['external-label'],
      fieldGroupIds: ['orders'],
      titlePress,
    })).toBe(api)
    await nextTick()
    expect(api.getTitle()).toBe('Configured title')
    expect(api.getAttributes()).toEqual([{ text: 'Configured attribute' }])
    expect(api.getAriaLabelledBy()).toEqual(['external-label'])
    expect(api.getFieldGroupIds()).toEqual(['orders'])
    api.fireTitlePress()
    expect(titlePress).toHaveBeenCalledOnce()
    expect(wrapper.get('.sapMOHTitle').text()).toBe('Configured title')
  })

  it('returns origin metadata only for translated string properties', () => {
    const originInfo = { source: 'translation', locale: 'de' }
    const title = Object.assign(Reflect.construct(String, ['Translated title']), { originInfo })
    const wrapper = mount(Ui5ObjectHeader, { props: { title: title as unknown as string } })
    const api = wrapper.vm as unknown as Ui5ObjectHeaderPublicApi

    expect(api.getOriginInfo('title')).toBe(originInfo)
    expect(api.getOriginInfo('intro')).toBeNull()
    wrapper.unmount()
  })

  it('attaches and detaches native browser events with the supplied listener', () => {
    const wrapper = mount(Ui5ObjectHeader)
    const api = (wrapper.vm as unknown as Ui5ObjectHeaderPublicApi).getInterface()
    const listener = { name: 'listener' }
    const handler = vi.fn((_event: Event) => {})
    const event = new MouseEvent('click', { bubbles: true })

    api.attachBrowserEvent('click', handler, listener)
    wrapper.element.dispatchEvent(event)
    expect(handler.mock.contexts[0]).toBe(listener)
    expect(handler.mock.calls[0]?.[0]).toBe(event)
    api.detachBrowserEvent('click', handler, listener)
    wrapper.element.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(handler).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('notifies event delegates for DOM and rendering lifecycle events', async () => {
    const wrapper = mount(Ui5ObjectHeader)
    const api = (wrapper.vm as unknown as Ui5ObjectHeaderPublicApi).getInterface()
    const listener = { name: 'delegate listener' }
    const click = vi.fn()
    const beforeRendering = vi.fn()
    const afterRendering = vi.fn()
    const delegate = { onclick: click, onBeforeRendering: beforeRendering, onAfterRendering: afterRendering }

    api.addEventDelegate(delegate, listener)
    wrapper.element.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    expect(click).toHaveBeenCalledOnce()
    expect(click.mock.contexts[0]).toBe(listener)

    await wrapper.setProps({ title: 'Updated' })
    expect(beforeRendering).toHaveBeenCalledOnce()
    expect(afterRendering).toHaveBeenCalledOnce()
    expect(beforeRendering.mock.contexts[0]).toBe(listener)
    expect(afterRendering.mock.contexts[0]).toBe(listener)

    api.removeEventDelegate(delegate)
    wrapper.element.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await wrapper.setProps({ title: 'Updated again' })
    expect(click).toHaveBeenCalledOnce()
    expect(beforeRendering).toHaveBeenCalledOnce()
    expect(afterRendering).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('supports generic EventProvider events, one-shot handlers and cancellation', () => {
    const wrapper = mount(Ui5ObjectHeader)
    const api = (wrapper.vm as unknown as Ui5ObjectHeaderPublicApi).getInterface()
    const listener = { name: 'event listener' }
    let receivedEvent: Ui5ObjectHeaderEvent | undefined
    const handler = vi.fn((event: Ui5ObjectHeaderEvent, data?: unknown) => {
      receivedEvent = event
      expect(data).toEqual({ source: 'test' })
      event.preventDefault()
    })

    api.attachEventOnce('customEvent', { source: 'test' }, handler, listener)
    expect(api.fireEvent('customEvent', { value: 7 }, true)).toBe(false)
    expect(handler).toHaveBeenCalledOnce()
    expect(handler.mock.contexts[0]).toBe(listener)
    expect(receivedEvent?.getId()).toBe('customEvent')
    expect(receivedEvent?.getParameter('value')).toBe(7)
    expect(receivedEvent?.isDefaultPrevented()).toBe(true)
    expect(api.fireEvent('customEvent', { value: 8 })).toBe(api)
    expect(handler).toHaveBeenCalledOnce()

    const detached = vi.fn()
    api.attachEvent('detached', detached).detachEvent('detached', detached)
    api.fireEvent('detached')
    expect(detached).not.toHaveBeenCalled()
    wrapper.unmount()
  })

  it('exposes the inherited validation, parsing and formatting event methods', () => {
    const wrapper = mount(Ui5ObjectHeader)
    const api = wrapper.vm as unknown as Ui5ObjectHeaderPublicApi
    const handler = vi.fn()

    api.attachValidationSuccess(handler).fireValidationSuccess({ element: 'title' })
    api.attachValidationError(handler).fireValidationError({ message: 'invalid' })
    api.attachParseError(handler).fireParseError({ newValue: 'bad' })
    api.attachFormatError(handler).fireFormatError({ value: 'bad' })

    expect(handler).toHaveBeenCalledTimes(4)
    expect(handler.mock.calls.map(([event]) => event.getId())).toEqual(['validationSuccess', 'validationError', 'parseError', 'formatError'])
    expect(wrapper.emitted('validationSuccess')).toHaveLength(1)
    expect(wrapper.emitted('validationError')).toHaveLength(1)
    expect(wrapper.emitted('parseError')).toHaveLength(1)
    expect(wrapper.emitted('formatError')).toHaveLength(1)
    wrapper.unmount()
  })

  it('supports inherited clone, aggregation traversal, field groups and text selection APIs', () => {
    const wrapper = mount(Ui5ObjectHeader, { props: { id: 'source-header', title: 'Current title', attributes: [{ text: 'Location' }] } })
    const api = wrapper.vm as unknown as Ui5ObjectHeaderPublicApi
    const clone = api.clone('copy')

    expect(clone.type).toBe(wrapper.vm.$.type)
    expect(clone.props).toMatchObject({ id: 'source-header-copy', title: 'Current title' })
    expect(api.findAggregatedObjects()).toEqual([{ text: 'Location' }])
    expect(api.findElements()).toEqual([{ text: 'Location' }])

    const child = document.createElement('button')
    child.id = 'field-group-child'
    child.dataset.ui5FieldGroupIds = 'billing,review'
    wrapper.element.append(child)
    expect(api.getControlsByFieldGroupId('billing')).toHaveLength(1)
    expect(api.getControlsByFieldGroup(['billing', 'review'])[0]?.getId()).toBe('field-group-child')

    api.allowTextSelection(false)
    const selectionStart = new Event('selectstart', { bubbles: true, cancelable: true })
    wrapper.element.dispatchEvent(selectionStart)
    expect(selectionStart.defaultPrevented).toBe(true)
    api.allowTextSelection(true)
    const allowedSelection = new Event('selectstart', { bubbles: true, cancelable: true })
    wrapper.element.dispatchEvent(allowedSelection)
    expect(allowedSelection.defaultPrevented).toBe(false)
    wrapper.unmount()
    expect(api.isDestroyed()).toBe(true)
  })

  it('binds multiple aggregations from list contexts and resets them on unbind', () => {
    let contexts: Array<{ getPath: () => string, getProperty: (path: string) => string | undefined }> = [
      { getPath: () => '/Attributes/0', getProperty: (path: string) => path === 'text' ? 'First' : undefined },
      { getPath: () => '/Attributes/1', getProperty: (path: string) => path === 'text' ? 'Second' : undefined },
    ]
    let onChange: (() => void) | undefined
    const binding = {
      getLength: () => contexts.length,
      getContexts: () => contexts,
      attachChange: vi.fn((handler: () => void) => { onChange = handler }),
      detachChange: vi.fn(),
      destroy: vi.fn(),
    }
    const model = { bindList: vi.fn(() => binding) }
    const Host = defineComponent({
      setup() {
        provideUi5Models({ default: model })
        return () => h(Ui5ObjectHeader)
      },
    })
    const wrapper = mount(Host)
    const api = wrapper.getComponent(Ui5ObjectHeader).vm as unknown as Ui5ObjectHeaderPublicApi

    api.bindAggregation('attributes', { path: '/items', template: { text: { path: 'text' }, active: true } })
    expect(model.bindList).toHaveBeenCalledWith('/items', undefined, undefined, undefined, undefined)
    expect(api.getAttributes()).toEqual([{ text: 'First', active: true }, { text: 'Second', active: true }])
    expect(api.getBinding('attributes')).toBe(binding)
    expect(api.isBound('attributes')).toBe(true)

    contexts = [{ getPath: () => '/Attributes/2', getProperty: (path: string) => path === 'text' ? 'Third' : undefined }]
    onChange?.()
    expect(api.getAttributes()).toEqual([{ text: 'Third', active: true }])

    api.unbindAggregation('attributes')
    expect(api.getAttributes()).toEqual([])
    expect(api.isBound('attributes')).toBe(false)
    expect(binding.detachChange).toHaveBeenCalledOnce()
    expect(binding.destroy).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('inherits and overrides named models through the ManagedObject API', () => {
    const inheritedModel = { source: 'parent' }
    const defaultModel = { source: 'default' }
    const localModel = { source: 'local' }
    const inheritedContext = { getPath: () => '/Orders/42' }
    const Host = defineComponent({
      setup() {
        provideUi5Models({ orders: inheritedModel, default: defaultModel }).setBindingContext(inheritedContext, 'orders')
        return () => h(Ui5ObjectHeader)
      },
    })
    const wrapper = mount(Host)
    const child = wrapper.getComponent(Ui5ObjectHeader)
    const api = child.vm as unknown as Ui5ObjectHeaderPublicApi
    const changed = vi.fn()
    api.attachModelContextChange(changed)

    expect(api.getModel()).toBe(defaultModel)
    expect(api.getModel('orders')).toBe(inheritedModel)
    expect(api.getBindingContext('orders')).toBe(inheritedContext)
    expect(api.getBindingContextPath('orders')).toBe('/Orders/42')
    expect(api.hasModel()).toBe(true)
    expect(api.hasModel('orders')).toBe(true)
    expect(api.getOwnModels().size).toBe(0)

    api.setModel(localModel, 'orders').setModel(localModel, 'orders')
    expect(api.getModel('orders')).toBe(localModel)
    expect(api.getOwnModels().get('orders')).toBe(localModel)
    expect(changed).toHaveBeenCalledOnce()
    expect(child.emitted('modelContextChange')).toHaveLength(1)
    api.setModel(null, 'orders').setModel(null, 'orders')
    expect(api.getModel('orders')).toBe(inheritedModel)
    expect(changed).toHaveBeenCalledTimes(2)

    api.setBindingContext(null, 'orders')
    expect(api.getBindingContext('orders')).toBeNull()
    expect(api.getOwnBindingContexts().get('orders')).toBeNull()
    expect(changed).toHaveBeenCalledTimes(3)
    api.setBindingContext(undefined, 'orders')
    expect(api.getBindingContext('orders')).toBe(inheritedContext)
    expect(api.getOwnBindingContexts().has('orders')).toBe(false)
    expect(changed).toHaveBeenCalledTimes(4)
    wrapper.unmount()
  })

  it('binds ObjectHeader properties to inherited Vue models with TwoWay updates', async () => {
    const model = reactive({ title: 'Initial title' })
    const Host = defineComponent({
      setup() {
        provideUi5Models({ default: model })
        return () => h(Ui5ObjectHeader)
      },
    })
    const wrapper = mount(Host)
    const api = wrapper.getComponent(Ui5ObjectHeader).vm as unknown as Ui5ObjectHeaderPublicApi

    expect(api.getProperty('title')).toBe('')
    api.bindProperty('title', '/title')
    expect(api.getTitle()).toBe('Initial title')
    expect(api.isBound('title')).toBe(true)
    expect(api.getBinding('title')?.getPath?.()).toBe('/title')

    api.setTitle('Updated by control')
    expect(model.title).toBe('Updated by control')
    model.title = 'Updated by model'
    await nextTick()
    expect(api.getTitle()).toBe('Updated by model')

    api.unbindProperty('title')
    expect(api.isBound('title')).toBe(false)
    expect(api.getTitle()).toBe('')

    api.bindProperty('title', { path: '/title', mode: 'OneWay', formatter: value => String(value).toUpperCase() })
    expect(api.getTitle()).toBe('UPDATED BY MODEL')
    api.setTitle('Control value')
    expect(model.title).toBe('Updated by model')
    model.title = 'One time value'
    await nextTick()
    expect(api.getTitle()).toBe('ONE TIME VALUE')
    api.unbindProperty('title')

    api.bindProperty('title', { path: '/title', mode: 'OneTime' })
    expect(api.getTitle()).toBe('One time value')
    model.title = 'Must not update one time binding'
    await nextTick()
    expect(api.getTitle()).toBe('One time value')
    api.unbindProperty('title')
    wrapper.unmount()
  })

  it('binds and releases object contexts through ManagedObject aliases', () => {
    const parentContext = { getPath: () => '/Customers/1' }
    const nextParentContext = { getPath: () => '/Customers/2' }
    const firstBinding = {
      getBoundContext: () => ({ getPath: () => '/Customers/1/SalesOrders/7', getObject: () => ({ id: 7 }) }),
      attachChange: vi.fn(),
      detachChange: vi.fn(),
      destroy: vi.fn(),
    }
    const secondBinding = {
      getBoundContext: () => ({ getPath: () => '/Customers/2/SalesOrders/8', getObject: () => ({ id: 8 }) }),
      attachChange: vi.fn(),
      detachChange: vi.fn(),
      destroy: vi.fn(),
    }
    const bindings = [firstBinding, secondBinding]
    const model = { bindObject: vi.fn(() => bindings.shift()) }
    let providedContext!: ReturnType<typeof provideUi5Models>
    const Host = defineComponent({
      setup() {
        providedContext = provideUi5Models({ sales: model }).setBindingContext(parentContext, 'sales')
        return () => h(Ui5ObjectHeader)
      },
    })
    const wrapper = mount(Host)
    const api = wrapper.getComponent(Ui5ObjectHeader).vm as unknown as Ui5ObjectHeaderPublicApi
    const changed = vi.fn()
    api.attachModelContextChange(changed)

    api.bindObject({ path: 'SalesOrders', model: 'sales' })
    expect(model.bindObject).toHaveBeenCalledWith('SalesOrders', parentContext, undefined)
    expect(api.getObjectBinding('sales')).toBe(firstBinding)
    expect(api.getBindingContextPath('sales')).toBe('/Customers/1/SalesOrders/7')
    expect(api.getBindingContext('sales')?.getObject?.()).toEqual({ id: 7 })
    expect(changed).toHaveBeenCalledOnce()

    providedContext.setBindingContext(nextParentContext, 'sales')
    expect(model.bindObject).toHaveBeenCalledTimes(2)
    expect(model.bindObject).toHaveBeenLastCalledWith('SalesOrders', nextParentContext, undefined)
    expect(api.getBindingContextPath('sales')).toBe('/Customers/2/SalesOrders/8')

    api.unbindElement('sales')
    expect(api.getElementBinding('sales')).toBeUndefined()
    expect(api.getBindingContext('sales')).toBe(nextParentContext)
    expect(firstBinding.detachChange).toHaveBeenCalledOnce()
    expect(firstBinding.destroy).toHaveBeenCalledOnce()
    expect(secondBinding.detachChange).toHaveBeenCalledOnce()
    expect(secondBinding.destroy).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('matches inherited Control identity, parent and focus methods', () => {
    const wrapper = mount(Ui5ObjectHeader, { attachTo: document.body, props: { id: 'object-header-methods', title: 'Focusable', titleActive: true } })
    const api = wrapper.vm as unknown as Ui5ObjectHeaderPublicApi

    expect(api.getIdForLabel()).toBe('object-header-methods')
    expect(api.getInterface().getId()).toBe(api.getId())
    expect(api.toString()).toBe('Element sap.m.ObjectHeader#object-header-methods')
    expect(api.getParent()).toBeNull()
    const focusTarget = wrapper.get('#object-header-methods-title').element as HTMLElement
    expect(api.getFocusDomRef()).toBe(focusTarget)
    expect(focusTarget.isConnected).toBe(true)
    expect(focusTarget.ownerDocument.defaultView).toBeTruthy()
    const ownerDocument = focusTarget.ownerDocument
    const elementsFromPoint = ownerDocument.elementsFromPoint
    Object.defineProperty(ownerDocument, 'elementsFromPoint', { configurable: true, value: vi.fn(() => [focusTarget]) })
    vi.spyOn(focusTarget, 'getBoundingClientRect').mockReturnValue({ left: 10, right: 100, top: 10, bottom: 40 } as DOMRect)
    try {
      expect(api.isFocusable()).toBe(true)
      api.focus()
      expect(focusTarget.ownerDocument.activeElement).toBe(focusTarget)
    }
    finally {
      if (elementsFromPoint)
        Object.defineProperty(ownerDocument, 'elementsFromPoint', { configurable: true, value: elementsFromPoint })
      else
        Reflect.deleteProperty(ownerDocument, 'elementsFromPoint')
      wrapper.unmount()
    }

    const parent = { getId: () => 'container' }
    api.setParent(parent, 'dependents')
    expect(api.getParent()).toBe(parent)
    api.setParent(null)
    expect(api.getParent()).toBeNull()
  })
})

describe('sap.m.ObjectHeader child controls', () => {
  it('renders the -numberdiv ObjectNumber, the single additional number separator and responsive -markers like the renderer', () => {
    const classic = mount(Ui5ObjectHeader, { props: { id: 'oh', number: '7', additionalNumbers: [{ number: '42', unit: 'EUR' }] } })
    expect(classic.get('#oh-numberdiv #oh-number').classes()).toContain('sapMObjectNumber')
    expect(classic.find('.additionalOHNumberSeparatorDiv').exists()).toBe(true)
    expect(classic.get('#oh-additionalNumber0').classes()).toEqual(expect.arrayContaining(['sapMOHNumberDiv', 'additionalOHNumberDiv', 'sapMOHOnlyANumber']))
    const responsive = mount(Ui5ObjectHeader, { props: { id: 'ohr', responsive: true, title: 'T', markers: [{ type: 'Flagged' }] } })
    expect(responsive.get('#ohr-markers').classes()).toContain('sapMObjStatusMarker')
    expect(responsive.find('#ohr-markers .sapMObjectMarker').exists()).toBe(true)
  })
})
