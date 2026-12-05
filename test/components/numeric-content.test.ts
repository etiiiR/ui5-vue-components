import type { Ui5NumericContentManagedEvent, Ui5NumericContentPressEvent, Ui5NumericContentPublicApi } from '../../packages/ui5-vue/src/ui5NumericContent'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { isVNode, nextTick, reactive } from 'vue'
import Ui5NumericContent from '../../packages/ui5-vue/src/Ui5NumericContent.vue'
import { ui5NumericContentMetadata } from '../../packages/ui5-vue/src/ui5NumericContentMetadata'

describe('sap.m.NumericContent', () => {
  it('renders SAP numeric hierarchy, truncation, scale and semantic color', () => {
    const wrapper = mount(Ui5NumericContent, { props: { id: 'numeric', value: '12345.6', scale: 'K', truncateValueTo: 5, valueColor: 'Good', animateTextChange: false } })

    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMNC']))
    expect(wrapper.get('#numeric-value-inner').text()).toBe('12345')
    expect(wrapper.get('#numeric-scale').text()).toBe('K')
    expect(wrapper.get('.sapMNCValue').classes()).toContain('Good')
    expect(wrapper.attributes('role')).toBe('img')
    expect(wrapper.attributes('aria-label')).toBe('12345.6K\nGood')
  })

  it('restarts the value-change animation when the managed value changes', async () => {
    const wrapper = mount(Ui5NumericContent, { props: { id: 'numeric-animation', value: '41' } })
    const api = wrapper.vm as unknown as Ui5NumericContentPublicApi
    const root = wrapper.element
    const classChanges: Array<string | null> = []
    const observer = new MutationObserver(records => records.forEach(record => classChanges.push(record.oldValue)))
    observer.observe(root, { attributes: true, attributeFilter: ['class'], attributeOldValue: true })

    api.setValue('42')
    await nextTick()
    await new Promise(resolve => setTimeout(resolve, 0))
    observer.disconnect()

    expect(classChanges).toContain('sapMNC sapMNCAnimation')
    expect(classChanges).toContain('sapMNC')
    expect(root.classList.contains('sapMNCAnimation')).toBe(true)
    wrapper.unmount()
  })

  it('formats value and scale, omits an empty value when nullifyValue is false', () => {
    const formatted = mount(Ui5NumericContent, { props: { formatterValue: true, value: '1.2M' } })
    expect(formatted.get('[id$="-value-inner"]').text()).toBe('1.2')
    expect(formatted.get('[id$="-scale"]').text()).toBe('M')
    const formattedWithoutScale = mount(Ui5NumericContent, { props: { formatterValue: true, value: '1.2', scale: 'K' } })
    expect(formattedWithoutScale.find('[id$="-scale"]').exists()).toBe(false)
    const empty = mount(Ui5NumericContent, { props: { value: null, nullifyValue: false } })
    expect(empty.get('[id$="-value-inner"]').text()).toBe('')

    const emptyWithScaleAndIndicator = mount(Ui5NumericContent, { props: { value: null, scale: 'K', indicator: 'Up' } })
    expect(emptyWithScaleAndIndicator.get('[id$="-value-inner"]').text()).toBe('0')
    expect(emptyWithScaleAndIndicator.find('.sapMNCIndScale').exists()).toBe(false)

    const scaleOnlyFormatted = mount(Ui5NumericContent, { props: { formatterValue: true, value: 'M', indicator: 'Down' } })
    expect(scaleOnlyFormatted.get('[id$="-value-inner"]').text()).toBe('0')
    expect(scaleOnlyFormatted.find('.sapMNCIndScale').exists()).toBe(false)
  })

  it('uses the pinned locale-specific adaptive digit map', () => {
    try {
      vi.stubGlobal('navigator', { language: 'es-AR' })
      const argentineSpanish = mount(Ui5NumericContent, { props: { value: '1234567' } })
      expect(argentineSpanish.get('[id$="-value-inner"]').text()).toBe('1234')
      expect(argentineSpanish.get('[id$="-value-inner"]').classes()).toContain('sapMNCLargeFontSize')
      argentineSpanish.unmount()

      vi.stubGlobal('navigator', { language: 'es-MX' })
      const mexicanSpanish = mount(Ui5NumericContent, { props: { value: '1234567' } })
      expect(mexicanSpanish.get('[id$="-value-inner"]').text()).toBe('123456')
      expect(mexicanSpanish.get('[id$="-value-inner"]').classes()).toContain('sapMNCMediumFontSize')
      mexicanSpanish.unmount()

      vi.stubGlobal('navigator', { language: 'de-DE' })
      const german = mount(Ui5NumericContent, { props: { value: '123456789' } })
      expect(german.get('[id$="-value-inner"]').text()).toBe('12345678')
      expect(german.get('[id$="-value-inner"]').classes()).toContain('sapMNCSmallFontSize')
      german.unmount()
    }
    finally {
      vi.unstubAllGlobals()
    }
  })

  it('localizes NumericContent accessible text from the pinned sap.m bundle', () => {
    vi.stubGlobal('navigator', { language: 'de-DE' })
    try {
      const wrapper = mount(Ui5NumericContent, { props: { value: '17', scale: 'kg', indicator: 'Down', valueColor: 'Critical' } })
      const api = wrapper.vm as unknown as Ui5NumericContentPublicApi

      expect(api.getAltText()).toBe('17kg\nAbsteigend\nWarnung')
      expect(wrapper.attributes('aria-label')).toBe('17kg\nAbsteigend\nWarnung')
      expect(wrapper.attributes('aria-roledescription')).toBe('Numerischer Inhalt')
      wrapper.unmount()
    }
    finally {
      vi.unstubAllGlobals()
    }
  })

  it('uses the raw value and scale properties for accessible text when formatter parsing is enabled', () => {
    const wrapper = mount(Ui5NumericContent, { props: {
      formatterValue: true,
      value: '1.2M',
      scale: 'K',
    } })
    const api = wrapper.vm as unknown as Ui5NumericContentPublicApi

    expect(wrapper.get('[id$="-value-inner"]').text()).toBe('1.2')
    expect(wrapper.get('[id$="-scale"]').text()).toBe('M')
    expect(api.getAltText()).toBe('1.2MK\nNeutral')
    wrapper.unmount()
  })

  it('renders icons, state, loading placeholder, width and margin mode', () => {
    const icon = mount(Ui5NumericContent, { props: { icon: 'sap-icon://world', iconDescription: 'World', indicator: 'Up', value: '42', state: 'Failed', withMargin: false, width: '10rem' } })

    expect(icon.find('.sapMNCIconImage.sapUiIcon').exists()).toBe(true)
    expect(icon.find('.sapMNCIndIcon.sapUiIcon').exists()).toBe(true)
    expect(icon.classes()).toContain('WithoutMargin')
    expect((icon.element as HTMLElement).style.width).toBe('10rem')
    expect(icon.attributes('aria-disabled')).toBe('true')

    const loading = mount(Ui5NumericContent, { props: { state: 'Loading' } })
    expect(loading.find('.sapMNCContentShimmerPlaceholderItem').exists()).toBe(true)
    expect(loading.attributes('aria-disabled')).toBe('true')
  })

  it('hides the icon when the value, indicator and icon do not fit, then restores it after resize', async () => {
    let wrapperWidth = 100
    const dimensions = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      let width = 0
      if (this.classList.contains('sapMNCValue'))
        width = wrapperWidth
      else if (this.classList.contains('sapMNCIconImage'))
        width = 30
      else if (this.classList.contains('sapMNCIndScale'))
        width = 20
      else if (this.id.endsWith('-value-inner'))
        width = 40
      return { x: 0, y: 0, top: 0, left: 0, right: width, bottom: 0, width, height: 0, toJSON: () => ({}) } as DOMRect
    })
    const wrapper = mount(Ui5NumericContent, { props: { id: 'numeric-icon-fit', icon: 'sap-icon://world', value: '42', scale: 'K', indicator: 'Up' } })

    await wrapper.vm.$nextTick()
    const icon = wrapper.get('.sapMNCIconImage').element as HTMLElement
    expect(icon.style.display).toBe('')

    wrapperWidth = 80
    window.dispatchEvent(new Event('resize'))
    await wrapper.vm.$nextTick()
    expect(icon.style.display).toBe('none')

    wrapperWidth = 100
    window.dispatchEvent(new Event('resize'))
    await wrapper.vm.$nextTick()
    expect(icon.style.display).toBe('')

    wrapper.unmount()
    dimensions.mockRestore()
  })

  it('rechecks icon fit when ResizeObserver reports a layout change', async () => {
    let wrapperWidth = 100
    let notifyResize: (() => void) | undefined
    class MockResizeObserver implements ResizeObserver {
      constructor(callback: ResizeObserverCallback) {
        notifyResize = () => callback([], this)
      }

      observe() {}
      unobserve() {}
      disconnect() {}
      takeRecords() { return [] }
    }
    vi.stubGlobal('ResizeObserver', MockResizeObserver)

    const dimensions = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      let width = 0
      if (this.classList.contains('sapMNCValue'))
        width = wrapperWidth
      else if (this.classList.contains('sapMNCIconImage'))
        width = 30
      else if (this.id.endsWith('-value-inner'))
        width = 40
      return { x: 0, y: 0, top: 0, left: 0, right: width, bottom: 0, width, height: 0, toJSON: () => ({}) } as DOMRect
    })

    const wrapper = mount(Ui5NumericContent, { props: { icon: 'sap-icon://world', value: '42' } })
    await wrapper.vm.$nextTick()
    const icon = wrapper.get('.sapMNCIconImage').element as HTMLElement
    expect(icon.style.display).toBe('')

    wrapperWidth = 60
    notifyResize?.()
    await wrapper.vm.$nextTick()
    expect(icon.style.display).toBe('none')

    wrapperWidth = 100
    notifyResize?.()
    await wrapper.vm.$nextTick()
    expect(icon.style.display).toBe('')

    wrapper.unmount()
    dimensions.mockRestore()
    vi.unstubAllGlobals()
  })

  it('focuses the control when pressed, like the UI5 tap handler', async () => {
    const wrapper = mount(Ui5NumericContent, { props: { id: 'numeric-press-target' } })
    const api = wrapper.vm as unknown as Ui5NumericContentPublicApi
    api.attachPress(() => undefined)
    await wrapper.vm.$nextTick()
    document.body.append(wrapper.element)

    await wrapper.trigger('click')

    expect(document.activeElement).toBe(wrapper.element)
    wrapper.unmount()
  })

  it('validates width as sap.ui.core.CSSSize before applying managed changes', async () => {
    expect(() => mount(Ui5NumericContent, {
      props: { id: 'invalid-numeric-width', width: 'wide' },
    })).toThrow('"wide" is of type string, expected sap.ui.core.CSSSize for property "width" of Element sap.m.NumericContent#invalid-numeric-width')

    let reportedError: unknown
    const wrapper = mount(Ui5NumericContent, {
      props: { id: 'numeric-width', width: '10rem' },
      global: { config: { errorHandler: error => reportedError = error } },
    })
    const api = wrapper.vm as unknown as Ui5NumericContentPublicApi
    expect(() => api.setWidth('wide' as never)).toThrow(/expected sap\.ui\.core\.CSSSize for property "width"/)
    expect(() => api.setProperty('width', 10 as never)).toThrow('"10" is of type number, expected sap.ui.core.CSSSize for property "width" of Element sap.m.NumericContent#numeric-width')
    expect(api.getWidth()).toBe('10rem')

    await wrapper.setProps({ width: 'wide' as never })
    expect(reportedError).toEqual(new Error('"wide" is of type string, expected sap.ui.core.CSSSize for property "width" of Element sap.m.NumericContent#numeric-width'))
    expect(api.getWidth()).toBe('10rem')
    wrapper.unmount()
  })

  it('uses the managed int default and validation for truncateValueTo', async () => {
    const wrapper = mount(Ui5NumericContent, { props: { id: 'numeric-truncation' } })
    const api = wrapper.vm as unknown as Ui5NumericContentPublicApi
    const nanProp = mount(Ui5NumericContent, { props: { truncateValueTo: Number.NaN } })

    expect(api.getTruncateValueTo()).toBe(0)
    expect((nanProp.vm as unknown as Ui5NumericContentPublicApi).getTruncateValueTo()).toBeNaN()
    expect(api.setTruncateValueTo(null).getTruncateValueTo()).toBe(0)
    expect(api.setTruncateValueTo(Number.NaN).getTruncateValueTo()).toBeNaN()
    expect(() => api.setTruncateValueTo(2.5)).toThrow('"2.5" is of type number, expected int for property "truncateValueTo" of Element sap.m.NumericContent#numeric-truncation')
    expect(api.getTruncateValueTo()).toBeNaN()

    await wrapper.setProps({ truncateValueTo: 3 })
    expect(api.getTruncateValueTo()).toBe(3)
    wrapper.unmount()
    nanProp.unmount()
  })

  it('validates sap.m enum properties on initial props and generic managed setters', () => {
    expect(() => mount(Ui5NumericContent, { props: { id: 'invalid-indicator', indicator: 'Sideways' as never } })).toThrow(
      '"Sideways" is of type string, expected sap.m.DeviationIndicator for property "indicator" of Element sap.m.NumericContent#invalid-indicator',
    )

    const wrapper = mount(Ui5NumericContent, { props: { id: 'numeric-enum', indicator: 'Up' } })
    const api = wrapper.vm as unknown as Ui5NumericContentPublicApi
    expect(() => api.setProperty('indicator', 'Sideways' as never)).toThrow(/expected sap\.m\.DeviationIndicator for property "indicator"/)
    expect(api.getIndicator()).toBe('Up')
    api.setProperty('indicator', null as never)
    expect(api.getIndicator()).toBe('None')
    expect(api.setSize('Responsive').getSize()).toBe('Responsive')
    wrapper.unmount()
  })

  it('suppresses duplicate managed property updates', () => {
    const wrapper = mount(Ui5NumericContent, { props: { value: '12', width: '10rem' } })
    const api = wrapper.vm as unknown as Ui5NumericContentPublicApi

    api.setValue('12').setWidth('10rem')
    expect(wrapper.emitted('update:value')).toBeUndefined()
    expect(wrapper.emitted('update:width')).toBeUndefined()

    api.setValue('13').setWidth('12rem')
    expect(wrapper.emitted('update:value')).toEqual([['13']])
    expect(wrapper.emitted('update:width')).toEqual([['12rem']])
    wrapper.unmount()
  })

  it('exposes metadata, state properties, tooltip text and chained setters', async () => {
    const wrapper = mount(Ui5NumericContent, { props: { id: 'api-numeric', value: '17', scale: 'kg', indicator: 'Down', valueColor: 'Critical' } })
    document.body.append(wrapper.element)
    const api = wrapper.vm as unknown as Ui5NumericContentPublicApi
    expect(api.getMetadata()).toBe(ui5NumericContentMetadata)
    expect(api.isA(['sap.m.NumericContent', 'sap.ui.core.Control'])).toBe(true)
    expect(api.getDomRef()).toBe(wrapper.element)
    expect(api.getDomRef('value')).toBe(wrapper.get('#api-numeric-value').element)
    expect(api.getDomRef('indicator')).toBe(wrapper.get('#api-numeric-indicator').element)
    expect(api.getDomRef('missing')).toBeNull()
    expect(api.addStyleClass('numeric-custom emphasized').getId()).toBe('api-numeric')
    expect(api.hasStyleClass('numeric-custom emphasized')).toBe(true)
    expect(wrapper.classes()).toContain('numeric-custom')
    expect(api.toggleStyleClass('emphasized', false).hasStyleClass('emphasized')).toBe(false)
    expect(api.removeStyleClass('numeric-custom').hasStyleClass('numeric-custom')).toBe(false)
    const defaultModel = { name: 'default' }
    const namedModel = { name: 'named' }
    const bindingContext = { getPath: () => '/Products(17)' }
    expect(api.setModel(defaultModel).setModel(namedModel, 'catalog').getId()).toBe('api-numeric')
    expect(api.getModel()).toBe(defaultModel)
    expect(api.getModel('catalog')).toBe(namedModel)
    expect(api.getModel('default')).toBe(defaultModel)
    expect(api.hasModel()).toBe(true)
    expect(api.getOwnModels().get('catalog')).toBe(namedModel)
    expect(api.setBindingContext(bindingContext, 'catalog').getBindingContextPath('catalog')).toBe('/Products(17)')
    expect(api.getAltText()).toBe('17kg\nDescending\nWarning')
    expect(api.getTooltip_AsString()).toBe('17kg\nDescending\nWarning')
    expect(api.setTooltip('Value: {AltText}').getTooltip()).toBe('Value: {AltText}')
    expect(api.getTooltip_Text()).toBe('Value: {AltText}')
    expect(api.getTooltip_AsString()).toBe('Value: 17kg\nDescending\nWarning')
    const destroyTooltip = vi.fn()
    const tooltip = { getText: () => 'Numeric value help', destroy: destroyTooltip }
    expect(api.setTooltip(tooltip).getTooltip_Text()).toBe('Numeric value help')
    expect(api.getTooltip()).toBe(tooltip)
    expect(api.getTooltip_AsString()).toBe(tooltip)
    await wrapper.vm.$nextTick()
    expect(wrapper.attributes('aria-label')).toBe('')
    expect(api.destroyTooltip().getTooltip()).toBeNull()
    expect(destroyTooltip).toHaveBeenCalledOnce()
    expect(api.setValue('22').getId()).toBe('api-numeric')
    api.setScale('M').setValueColor('Good')
    await wrapper.vm.$nextTick()
    expect(api.getProperty('value')).toBe('22')
    expect(wrapper.get('#api-numeric-value-inner').text()).toBe('22')
    expect(wrapper.emitted('update:value')).toEqual([['22']])
    wrapper.unmount()
  })

  it('binds managed properties to model paths and exposes binding metadata', async () => {
    const wrapper = mount(Ui5NumericContent, { props: { value: 'initial' } })
    const api = wrapper.vm as unknown as Ui5NumericContentPublicApi
    const model = reactive({ metric: { value: '18' as string | null } })

    api.setModel(model).bindProperty('value', { path: '/metric/value', mode: 'TwoWay' })
    expect(api.getValue()).toBe('18')
    expect(api.isBound()).toBe(true)
    expect(api.isBound('value')).toBe(true)
    expect(api.getBindingInfo('value')).toMatchObject({ path: '/metric/value', mode: 'TwoWay' })
    expect(api.getBinding('value')?.getPath?.()).toBe('/metric/value')

    model.metric.value = '27'
    await nextTick()
    expect(api.getValue()).toBe('27')
    model.metric.value = null
    await nextTick()
    expect(api.getValue()).toBeNull()

    api.setValue('35')
    expect(model.metric.value).toBe('35')
    expect(api.unbindProperty('value').isBound()).toBe(false)
    expect(api.getValue()).toBe('')
    wrapper.unmount()
  })

  it('respects a model default OneTime binding mode', async () => {
    const wrapper = mount(Ui5NumericContent)
    const api = wrapper.vm as unknown as Ui5NumericContentPublicApi
    const model = reactive({ value: '41', getDefaultBindingMode: () => 'OneTime' })

    api.setModel(model).bindProperty('value', '/value')
    expect(api.getValue()).toBe('41')
    model.value = '42'
    await nextTick()
    expect(api.getValue()).toBe('41')
    wrapper.unmount()
  })

  it('binds object contexts through the inherited object, context and element aliases', () => {
    const wrapper = mount(Ui5NumericContent)
    const api = wrapper.vm as unknown as Ui5NumericContentPublicApi
    const model = reactive({ products: { 42: { name: 'Widget' } } })

    api.setModel(model).bindElement('products/42')
    expect(api.getBindingContextPath()).toBe('/products/42')
    expect(api.getBindingContext()?.getProperty?.('name')).toBe('Widget')
    expect(api.getObjectBinding()).toBe(api.getElementBinding())
    expect(api.getObjectBinding()?.getPath?.()).toBe('/products/42')
    expect(api.isBound()).toBe(true)

    expect(api.unbindContext().getBindingContext()).toBeUndefined()
    expect(api.getObjectBinding()).toBeUndefined()
    expect(api.isBound()).toBe(false)
    wrapper.unmount()
  })

  it('exposes inherited interface, focusability and destroy lifecycle methods', async () => {
    const wrapper = mount(Ui5NumericContent, { props: { id: 'numeric-lifecycle', value: '5' } })
    document.body.append(wrapper.element)
    const api = wrapper.vm as unknown as Ui5NumericContentPublicApi
    const handler = vi.fn()

    expect(api.getInterface().getId()).toBe(api.getId())
    expect(api.getIdForLabel()).toBe('numeric-lifecycle')
    expect(api.getOriginInfo('value')).toBeNull()
    expect(api.isFocusable()).toBe(false)
    api.attachPress(handler)
    await nextTick()
    expect(api.isFocusable()).toBe(true)
    api.destroy()
    expect(api.isDestroyed()).toBe(true)
    expect(api.getDomRef()).toBeNull()
    await nextTick()
    expect(wrapper.find('.sapMNC').exists()).toBe(false)
    api.destroy()
    wrapper.unmount()
  })

  it('supports inherited managed-object events, once listeners and default prevention', () => {
    const wrapper = mount(Ui5NumericContent, { props: { id: 'numeric-event-source' } })
    const api = wrapper.vm as unknown as Ui5NumericContentPublicApi
    const validation = vi.fn((event: Ui5NumericContentManagedEvent) => event.preventDefault())
    const parse = vi.fn()

    api.attachValidationError(validation)
    expect(api.hasListeners('validationError')).toBe(true)
    expect(api.fireEvent('validationError', { property: 'value' }, true)).toBe(false)
    expect(validation.mock.calls[0]?.[0].getParameter('property')).toBe('value')
    expect(validation.mock.calls[0]?.[0].getId()).toBe('validationError')
    expect(validation.mock.calls[0]?.[0].getSource()).toBe(api.getInterface())
    expect(validation.mock.calls[0]?.[0].getParameter('id')).toBeUndefined()
    expect(validation.mock.calls[0]?.[0].getParameters()).toEqual({ property: 'value' })
    api.detachValidationError(validation)
    expect(api.hasListeners('validationError')).toBe(false)

    api.attachEventOnce('parseError', parse)
    api.fireParseError({ message: 'bad value' }).fireParseError({ message: 'again' })
    expect(parse).toHaveBeenCalledOnce()
    expect(api.hasListeners('parseError')).toBe(false)
    wrapper.unmount()
  })

  it('bubbles inherited events through managed parents and honors cancelBubble', () => {
    const parentWrapper = mount(Ui5NumericContent)
    const childWrapper = mount(Ui5NumericContent)
    const parent = parentWrapper.vm as unknown as Ui5NumericContentPublicApi
    const child = childWrapper.vm as unknown as Ui5NumericContentPublicApi
    const bubbled = vi.fn()
    const cancel = vi.fn((event: Ui5NumericContentManagedEvent) => event.cancelBubble())

    parent.attachValidationError(bubbled)
    child.setParent(parent)
    child.fireEvent('validationError', { property: 'value' }, false, true)
    expect(bubbled).toHaveBeenCalledOnce()
    expect((bubbled.mock.calls[0]?.[0] as Ui5NumericContentManagedEvent).getSource()).toBe(child.getInterface())

    const preventDefault = vi.fn((event: Ui5NumericContentManagedEvent) => event.preventDefault())
    parent.attachParseError(preventDefault)
    expect(child.fireEvent('parseError', {}, true, true)).toBe(false)
    expect(preventDefault).toHaveBeenCalledOnce()

    child.attachValidationError(cancel)
    child.fireEvent('validationError', { property: 'value' }, false, true)
    expect(cancel).toHaveBeenCalledOnce()
    expect(bubbled).toHaveBeenCalledOnce()

    child.setParent(null)
    childWrapper.unmount()
    parentWrapper.unmount()
  })

  it('moves from its previous aggregation when reassigned to a new parent', () => {
    const wrapper = mount(Ui5NumericContent)
    const child = wrapper.vm as unknown as Ui5NumericContentPublicApi
    const removeAggregation = vi.fn((_name: string, value: Ui5NumericContentPublicApi) => value.setParent(null))
    const oldParent = { removeAggregation }
    const newParent = {}

    child.setParent(oldParent, 'content')
    expect(child.getParent()).toBe(oldParent)
    expect(child.setParent(newParent, 'content').getParent()).toBe(newParent)
    expect(removeAggregation).toHaveBeenCalledWith('content', child.getInterface(), undefined)

    const sameParentRemoveAggregation = vi.fn((_name: string, value: Ui5NumericContentPublicApi) => value.setParent(null))
    const sameParent = { removeAggregation: sameParentRemoveAggregation }
    child.setParent(sameParent, 'content').setParent(sameParent, 'header')
    expect(sameParentRemoveAggregation).toHaveBeenCalledWith('content', child.getInterface(), undefined)
    expect(child.getParent()).toBe(sameParent)

    expect(() => child.setParent({ getParent: () => child.getInterface() }, 'content')).toThrow('Cycle detected')
    wrapper.unmount()
  })

  it('removes itself from its parent aggregation when destroyed', () => {
    const wrapper = mount(Ui5NumericContent)
    const child = wrapper.vm as unknown as Ui5NumericContentPublicApi
    const removeAggregation = vi.fn((_name: string, value: Ui5NumericContentPublicApi) => value.setParent(null))
    const parent = { removeAggregation }

    child.setParent(parent, 'content').destroy()
    expect(removeAggregation).toHaveBeenCalledWith('content', child.getInterface(), undefined)
    expect(child.getParent()).toBeNull()
    expect(child.isDestroyed()).toBe(true)
    wrapper.unmount()
  })

  it('supports inherited element aggregation and custom data APIs', async () => {
    const wrapper = mount(Ui5NumericContent)
    const api = wrapper.vm as unknown as Ui5NumericContentPublicApi
    const dependent = { destroy: vi.fn() }
    const config = { destroy: vi.fn() }
    const layoutData = { destroy: vi.fn() }

    expect(api.data()).toEqual({})
    expect(api.data('missing')).toBeNull()
    api.data('category', 'sales', true)
    await nextTick()
    expect(api.data('category')).toBe('sales')
    expect(wrapper.attributes('data-category')).toBe('sales')

    api.insertCustomData({ key: 'priority', value: 'high' }, 0)
    expect(api.getCustomData().map(item => item.getKey())).toEqual(['priority', 'category'])
    const category = api.getCustomData()[1]!
    expect(api.indexOfCustomData(category)).toBe(1)
    expect(api.removeCustomData(category)?.getValue()).toBe('sales')
    await nextTick()
    expect(wrapper.attributes('data-category')).toBeUndefined()

    api.addDependent(dependent).addDragDropConfig(config).setLayoutData(layoutData)
    expect(api.getDependents()).toEqual([dependent])
    expect(api.getDragDropConfig()).toEqual([config])
    expect(api.getLayoutData()).toBe(layoutData)
    api.destroyDependents().destroyDragDropConfig().destroyLayoutData()
    expect(dependent.destroy).toHaveBeenCalledOnce()
    expect(config.destroy).toHaveBeenCalledOnce()
    expect(layoutData.destroy).toHaveBeenCalledOnce()
    expect(api.getLayoutData()).toBeNull()
    wrapper.unmount()
  })

  it('supports the inherited field help association as an Element or ID', () => {
    const element = { getId: () => 'field-help' }
    const wrapper = mount(Ui5NumericContent, { props: { fieldHelpDisplay: element } })
    const api = wrapper.vm as unknown as Ui5NumericContentPublicApi

    expect(api.getFieldHelpDisplay()).toBe('field-help')
    expect(api.findAggregatedObjects()).not.toContain(element)
    api.setFieldHelpDisplay('field-help')
    expect(wrapper.emitted('update:fieldHelpDisplay')).toBeUndefined()

    api.setFieldHelpDisplay({ getId: () => 'other-help' })
    expect(api.getFieldHelpDisplay()).toBe('other-help')
    expect(wrapper.emitted('update:fieldHelpDisplay')).toEqual([[{ getId: expect.any(Function) }]])
    api.setFieldHelpDisplay(null)
    expect(api.getFieldHelpDisplay()).toBeNull()
    expect(wrapper.emitted('update:fieldHelpDisplay')).toHaveLength(2)
    expect(() => api.setFieldHelpDisplay({} as never)).toThrow('must be an element, ID, or null')
    wrapper.unmount()
  })

  it('supports inherited browser and rendering event delegates', async () => {
    const wrapper = mount(Ui5NumericContent)
    const api = wrapper.vm as unknown as Ui5NumericContentPublicApi
    const listener = { name: 'delegate-context' }
    const keydown = vi.fn(function (this: unknown, _event: Event) {
      expect(this).toBe(listener)
    })
    const beforeRendering = vi.fn()
    const afterRendering = vi.fn()
    const delegate = { onkeydown: keydown, onBeforeRendering: beforeRendering, onAfterRendering: afterRendering }

    api.addEventDelegate(delegate, listener)
    await wrapper.get('.sapMNC').trigger('keydown', { key: 'x' })
    expect(keydown).toHaveBeenCalledOnce()
    await wrapper.setProps({ value: '42' })
    expect(beforeRendering).toHaveBeenCalledOnce()
    expect(afterRendering).toHaveBeenCalledOnce()

    api.removeEventDelegate(delegate)
    await wrapper.get('.sapMNC').trigger('keydown', { key: 'x' })
    expect(keydown).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('supports Control busy and blocked state with delayed local blocking', async () => {
    const wrapper = mount(Ui5NumericContent, { props: { busy: true, busyIndicatorDelay: 0, busyIndicatorSize: 'Small' } })
    const api = wrapper.vm as unknown as Ui5NumericContentPublicApi

    expect(api.getBusy()).toBe(true)
    expect(api.isBusy()).toBe(true)
    expect(api.getBusyIndicatorDelay()).toBe(0)
    expect(api.getBusyIndicatorSize()).toBe('Small')
    expect(wrapper.classes()).toContain('sapUiLocalBusy')
    expect(wrapper.attributes('aria-busy')).toBe('true')
    expect(wrapper.find('.sapUiLocalBusyIndicator').exists()).toBe(true)
    expect(wrapper.get('.sapMNCInner').attributes('inert')).toBe('true')

    api.setBusy(false)
    await nextTick()
    expect(api.isBusy()).toBe(false)
    expect(wrapper.find('.sapUiLocalBusyIndicator').exists()).toBe(false)

    const press = vi.fn()
    api.attachPress(press)
    api.setBlocked(true)
    await nextTick()
    expect(api.getBlocked()).toBe(true)
    expect(wrapper.find('.sapUiBlockLayerOnly').exists()).toBe(true)
    await wrapper.get('.sapMNC').trigger('click')
    expect(press).not.toHaveBeenCalled()

    api.setBlocked(false)
    await nextTick()
    expect(wrapper.find('.sapUiBlockLayerOnly').exists()).toBe(false)
    expect(() => api.setBusyIndicatorDelay(1.5)).toThrow('must be an integer')
    expect(() => api.setBusyIndicatorSize('Giant' as never)).toThrow('BusyIndicatorSize')
    wrapper.unmount()
  })

  it('waits for busyIndicatorDelay and cancels the indicator when busy clears', async () => {
    vi.useFakeTimers()
    try {
      const wrapper = mount(Ui5NumericContent, { props: { busy: true, busyIndicatorDelay: 1000 } })
      const api = wrapper.vm as unknown as Ui5NumericContentPublicApi

      await nextTick()
      expect(wrapper.find('.sapUiLocalBusyIndicator').exists()).toBe(false)
      vi.advanceTimersByTime(999)
      await nextTick()
      expect(wrapper.find('.sapUiLocalBusyIndicator').exists()).toBe(false)
      vi.advanceTimersByTime(1)
      await nextTick()
      expect(wrapper.find('.sapUiLocalBusyIndicator').exists()).toBe(true)
      api.setBusy(false)
      await nextTick()
      expect(wrapper.find('.sapUiLocalBusyIndicator').exists()).toBe(false)
      wrapper.unmount()

      const cancelled = mount(Ui5NumericContent, { props: { busy: true, busyIndicatorDelay: 1000 } })
      const cancelledApi = cancelled.vm as unknown as Ui5NumericContentPublicApi
      await nextTick()
      cancelledApi.setBusy(false)
      vi.advanceTimersByTime(1000)
      await nextTick()
      expect(cancelled.find('.sapUiLocalBusyIndicator').exists()).toBe(false)
      cancelled.unmount()
    }
    finally {
      vi.useRealTimers()
    }
  })

  it('reattaches native Control browser events after root replacement', async () => {
    const wrapper = mount(Ui5NumericContent)
    const api = wrapper.vm as unknown as Ui5NumericContentPublicApi
    const target = api.getInterface()
    const contexts: unknown[] = []
    const handler = vi.fn(function (this: unknown) {
      contexts.push(this)
    })

    api.attachBrowserEvent('click keydown', handler)
    await wrapper.get('.sapMNC').trigger('click')
    expect(handler).toHaveBeenCalledOnce()
    expect(contexts).toEqual([target])

    await wrapper.setProps({ visible: false })
    await wrapper.setProps({ visible: true })
    await wrapper.get('.sapMNC').trigger('keydown', { key: 'x' })
    expect(handler).toHaveBeenCalledTimes(2)
    expect(contexts[1]).toBe(target)

    api.detachBrowserEvent('click keydown', handler)
    await wrapper.get('.sapMNC').trigger('click')
    expect(handler).toHaveBeenCalledTimes(2)
    wrapper.unmount()
  })

  it('toggles inherited Control text selection', async () => {
    const wrapper = mount(Ui5NumericContent)
    const api = wrapper.vm as unknown as Ui5NumericContentPublicApi

    expect(wrapper.classes()).not.toContain('sapUiSelectable')
    expect(api.allowTextSelection(true)).toBe(api.getInterface())
    await nextTick()
    expect(wrapper.classes()).toContain('sapUiSelectable')
    api.allowTextSelection(false)
    await nextTick()
    expect(wrapper.classes()).not.toContain('sapUiSelectable')
    expect(() => api.allowTextSelection('yes' as never)).toThrow('expects a boolean')
    wrapper.unmount()
  })

  it('applies inherited ManagedObject settings by metadata kind', () => {
    const wrapper = mount(Ui5NumericContent)
    const api = wrapper.vm as unknown as Ui5NumericContentPublicApi
    const press = vi.fn()
    const element = { getId: () => 'settings-field-help' }

    expect(api.applySettings({
      value: '81',
      valueColor: 'Good',
      customData: [{ key: 'source', value: 'settings' }],
      fieldHelpDisplay: element,
      press,
    })).toBe(api.getInterface())
    expect(api.getValue()).toBe('81')
    expect(api.getValueColor()).toBe('Good')
    expect(api.getCustomData().map(item => item.getKey())).toEqual(['source'])
    expect(api.getFieldHelpDisplay()).toBe('settings-field-help')
    api.firePress()
    expect(press).toHaveBeenCalledOnce()
    api.applySettings({ value: '\\{literal\\}' })
    expect(api.getValue()).toBe('{literal}')
    expect(() => api.applySettings({ unknownSetting: true })).toThrow('unknown setting')
    wrapper.unmount()
  })

  it('binds multiple inherited aggregations to model list contexts', () => {
    const wrapper = mount(Ui5NumericContent)
    const api = wrapper.vm as unknown as Ui5NumericContentPublicApi
    const template = { id: 'dependent-template' }
    api.bindAggregation('dependents', { path: '/rows' }, template)
    expect(api.findAggregatedObjects(false, child => child === template, true)).toEqual([template])
    expect(api.findAggregatedObjects(false, child => child === template, false)).toEqual([])
    api.unbindAggregation('dependents')

    let contexts = [
      { getPath: () => '/rows/0', getObject: () => ({ key: 'first', value: 'one' }) },
      { getPath: () => '/rows/1', getObject: () => ({ key: 'second', value: 'two' }) },
    ]
    let notifyChange: (() => void) | undefined
    const listBinding = {
      getLength: () => contexts.length,
      getContexts: () => contexts,
      attachChange: (handler: () => void) => { notifyChange = handler },
      detachChange: vi.fn(),
      destroy: vi.fn(),
    }
    const model = { bindList: vi.fn(() => listBinding) }
    api.setModel(model)
    api.bindAggregation('customData', {
      path: '/rows',
      factory: (_id, context) => context.getObject?.(),
    })

    expect(model.bindList).toHaveBeenCalledWith('/rows', undefined, undefined, undefined, undefined)
    expect(api.isBound('customData')).toBe(true)
    expect(api.getBinding('customData')).toBe(listBinding)
    expect(api.getBindingInfo('customData')?.path).toBe('/rows')
    expect(api.getCustomData().map(item => [item.getKey(), item.getValue()])).toEqual([['first', 'one'], ['second', 'two']])

    contexts = [{ getPath: () => '/rows/0', getObject: () => ({ key: 'updated', value: 'three' }) }]
    notifyChange?.()
    expect(api.getCustomData().map(item => [item.getKey(), item.getValue()])).toEqual([['updated', 'three']])

    api.unbindAggregation('customData')
    expect(api.isBound('customData')).toBe(false)
    expect(api.getCustomData()).toEqual([])
    expect(listBinding.destroy).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('supports inherited Control field-group APIs', () => {
    const wrapper = mount(Ui5NumericContent)
    const api = wrapper.vm as unknown as Ui5NumericContentPublicApi
    const child = {
      isA: (name: string) => name === 'sap.ui.core.Control' || name === 'sap.ui.core.Element',
      checkFieldGroupIds: (ids?: string | string[]) => ids === 'review',
    }
    const validate = vi.fn()

    api.setFieldGroupIds(['billing', 'review'])
    expect(api.getFieldGroupIds()).toEqual(['billing', 'review'])
    expect(api.checkFieldGroupIds()).toBe(true)
    expect(api.checkFieldGroupIds('billing,review')).toBe(true)
    expect(api.checkFieldGroupIds(['billing', 'missing'])).toBe(false)
    api.addDependent(child)
    expect(api.getControlsByFieldGroupId('review')).toEqual([child])
    api.attachValidateFieldGroup(validate)
    api.triggerValidateFieldGroup(['review'])
    expect(validate.mock.calls[0]?.[0].getParameter('fieldGroupIds')).toEqual(['review'])
    wrapper.unmount()
  })

  it('preserves the empty value line in accessible text when nullification is disabled', () => {
    const wrapper = mount(Ui5NumericContent, { props: {
      id: 'numeric-empty-alt',
      iconDescription: 'Icon description',
      value: null,
      nullifyValue: false,
      indicator: 'Up',
      valueColor: 'Good',
    } })
    const api = wrapper.vm as unknown as Ui5NumericContentPublicApi

    expect(api.getAltText()).toBe('Icon description\n\nAscending\nGood')
    expect(wrapper.attributes('aria-label')).toBe('Icon description\n\nAscending\nGood')
  })

  it('fires press on pointer and keyboard activation only when listened to', async () => {
    const wrapper = mount(Ui5NumericContent, { props: { value: '9', icon: 'sap-icon://world', onPress: vi.fn() } })
    const api = wrapper.vm as unknown as Ui5NumericContentPublicApi
    expect(wrapper.get('.sapMNCIconImage').classes()).toContain('sapMPointer')
    await wrapper.trigger('click')
    await wrapper.trigger('keydown', { key: 'Enter' })
    await wrapper.trigger('keydown', { key: ' ' })
    const enterKeyup = new KeyboardEvent('keyup', { key: 'Enter', bubbles: true, cancelable: true })
    const spaceKeyup = new KeyboardEvent('keyup', { key: ' ', bubbles: true, cancelable: true })
    wrapper.element.dispatchEvent(enterKeyup)
    wrapper.element.dispatchEvent(spaceKeyup)
    expect(wrapper.emitted('press')).toHaveLength(3)
    expect(wrapper.attributes('tabindex')).toBe('0')
    expect(enterKeyup.defaultPrevented).toBe(true)
    expect(spaceKeyup.defaultPrevented).toBe(true)

    const plain = mount(Ui5NumericContent, { props: { value: '9' } })
    await plain.trigger('click')
    expect(plain.emitted('press')).toBeUndefined()
    expect(api.setVisible(false).getVisible()).toBe(false)
  })

  it('adds pointer styling to the icon while an attached press listener exists', async () => {
    const wrapper = mount(Ui5NumericContent, { props: { icon: 'sap-icon://world' } })
    const api = wrapper.vm as unknown as Ui5NumericContentPublicApi
    const handler = vi.fn()
    const icon = wrapper.get('.sapMNCIconImage')

    expect(icon.classes()).not.toContain('sapMPointer')
    api.attachPress(handler)
    await wrapper.vm.$nextTick()
    expect(icon.classes()).toContain('sapMPointer')
    api.detachPress(handler)
    await wrapper.vm.$nextTick()
    expect(icon.classes()).not.toContain('sapMPointer')
    wrapper.unmount()
  })

  it('supports attach/detach with listener data and controlled updates', async () => {
    const wrapper = mount(Ui5NumericContent)
    const api = wrapper.vm as unknown as Ui5NumericContentPublicApi
    const listener = { calls: 0 }
    const eventParameters: unknown[] = []
    const handler = vi.fn(function (this: typeof listener, _event: Ui5NumericContentPressEvent, data?: unknown) {
      this.calls += Number(data)
      eventParameters.push(_event.getParameters())
    })
    api.attachPress(2, handler, listener)
    api.firePress()
    expect(listener.calls).toBe(2)
    expect(handler).toHaveBeenCalledOnce()
    expect(eventParameters).toEqual([{}])
    api.detachPress(handler, listener)
    expect(api.firePress().getId()).toBe(api.getId())

    await wrapper.setProps({ value: '20' })
    expect(api.getValue()).toBe('20')
  })

  it('uses the NumericContent instance as the default press listener context', () => {
    const wrapper = mount(Ui5NumericContent)
    const api = wrapper.vm as unknown as Ui5NumericContentPublicApi
    const handler = vi.fn(function (this: Ui5NumericContentPublicApi, event: Ui5NumericContentPressEvent) {
      expect(this).toBe(event.getSource())
    })

    api.attachPress(handler).firePress().detachPress(handler).firePress()
    expect(handler).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('clones managed properties, associations, and aggregations into a new component vnode', () => {
    const wrapper = mount(Ui5NumericContent, { props: { id: 'source', value: '42', fieldHelpDisplay: 'source' } })
    const api = wrapper.vm as unknown as Ui5NumericContentPublicApi
    const managedChild = { clone: vi.fn((suffix?: string) => ({ clonedWith: suffix })) }
    api.addCustomData({ key: 'source', value: 'value', writeToDom: true })
      .addDependent(managedChild)
      .setLayoutData(managedChild)

    const vnode = api.clone('copy')
    expect(isVNode(vnode)).toBe(true)
    expect(vnode.props).toMatchObject({
      id: 'source-copy',
      value: '42',
      fieldHelpDisplay: 'source-copy',
      customData: [{ key: 'source', value: 'value', writeToDom: true }],
      dependents: [{ clonedWith: 'copy' }],
      layoutData: { clonedWith: 'copy' },
    })
    expect(vnode.props?.customData).not.toBe(api.getCustomData())
    expect(managedChild.clone).toHaveBeenCalledTimes(2)
    expect(api.clone('external', []).props?.fieldHelpDisplay).toBe('source')

    const withoutChildren = api.clone('bare', undefined, { cloneChildren: false })
    expect(withoutChildren.props).toMatchObject({ customData: [], dependents: [], dragDropConfig: [], layoutData: null, fieldHelpDisplay: null, tooltip: null })
    expect(withoutChildren.props?.value).toBe('42')
    expect(api.clone('options-default', undefined, {}).props).toMatchObject({ customData: [], dependents: [], layoutData: null })
    wrapper.unmount()
  })

  it('copies managed property binding definitions unless cloneBindings is disabled', () => {
    const wrapper = mount(Ui5NumericContent, { props: { id: 'bound', value: 'start' } })
    const api = wrapper.vm as unknown as Ui5NumericContentPublicApi
    api.bindProperty('value', { path: '/amount', model: 'finance' })

    const clone = api.clone('copy')
    expect(clone.props?.ui5CloneBindings).toMatchObject({ value: { path: '/amount', model: 'finance' } })
    expect(clone.props).not.toHaveProperty('value')
    expect(api.clone('children-only', undefined, { cloneChildren: true }).props?.ui5CloneBindings).toBeUndefined()
    expect(api.clone('static', undefined, { cloneBindings: false }).props?.ui5CloneBindings).toBeUndefined()
    wrapper.unmount()
  })

  it('clones inherited models, binding contexts, object bindings, and event registrations', async () => {
    const wrapper = mount(Ui5NumericContent, { props: { id: 'clone-source' } })
    const api = wrapper.vm as unknown as Ui5NumericContentPublicApi
    const model = reactive({ products: { 42: { name: 'Widget' } } })
    const context = { getPath: () => '/catalog' }
    const listener = { name: 'clone-listener' }
    const data = { source: 'clone' }
    const copiedEvent = vi.fn()
    const copiedOnceEvent = vi.fn()

    api.setModel(model, 'catalog')
      .setBindingContext(context, 'catalog')
      .bindObject({ path: 'products/42', model: 'catalog' })
      .attachEvent('parseError', data, copiedEvent, listener)
      .attachEventOnce('validationSuccess', copiedOnceEvent)

    const vnode = api.clone('copy', undefined, { cloneChildren: false, cloneBindings: true })
    const cloned = mount(vnode.type as typeof Ui5NumericContent, { props: vnode.props as Record<string, unknown> })
    const cloneApi = cloned.vm as unknown as Ui5NumericContentPublicApi
    await nextTick()

    expect(cloneApi.getModel('catalog')).toBe(model)
    expect(cloneApi.getBindingContextPath('catalog')).toBe('/catalog/products/42')
    expect(cloneApi.getObjectBinding('catalog')).toBeDefined()
    cloneApi.fireEvent('parseError', { message: 'copied' })
    expect(copiedEvent).toHaveBeenCalledWith(expect.objectContaining({ type: 'parseError' }), data)
    expect(copiedEvent.mock.contexts[0]).toBe(listener)
    cloneApi.fireEvent('validationSuccess')
    cloneApi.fireEvent('validationSuccess')
    expect(copiedOnceEvent).toHaveBeenCalledOnce()

    cloned.unmount()
    wrapper.unmount()
  })

  it('supports deprecated prop getter/setter semantics for managed settings', () => {
    const wrapper = mount(Ui5NumericContent, { props: { value: '10' } })
    const api = wrapper.vm as unknown as Ui5NumericContentPublicApi

    expect(api.getMetadata().getAllPublicMethods().filter(name => typeof (api as unknown as Record<string, unknown>)[name] !== 'function')).toEqual([])
    expect(api.prop('value')).toBe('10')
    expect((api.prop('value', '25') as Ui5NumericContentPublicApi).getValue()).toBe('25')
    expect(api.getValue()).toBe('25')
    api.prop('customData', { key: 'source', value: 1 })
    expect(api.prop('customData')).toHaveLength(1)
    expect(api.prop('notASetting')).toBeUndefined()
    expect(api.prop('notASetting', true)).toBeUndefined()
    wrapper.unmount()
  })

  it('places the mounted root at a DOM target with UI5 positions', async () => {
    const target = document.createElement('div')
    target.id = 'numeric-place-target'
    target.append(document.createElement('span'), document.createElement('span'))
    document.body.append(target)
    const wrapper = mount(Ui5NumericContent, { props: { id: 'placed' }, attachTo: document.body })
    const api = wrapper.vm as unknown as Ui5NumericContentPublicApi
    const root = wrapper.element

    expect(api.placeAt(target, 'first').getId()).toBe('placed')
    await nextTick()
    expect(target.firstElementChild).toBe(root)

    api.placeAt('numeric-place-target', 'only')
    await nextTick()
    expect([...target.children]).toEqual([root])
    wrapper.unmount()
    target.remove()
  })
})
