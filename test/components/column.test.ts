import type { Ui5ColumnEvent, Ui5ColumnPublicApi } from '../../packages/ui5-vue/src/ui5Column'
import { provideUi5Models } from '@ui5-vue/core/ui5ModelContext'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, reactive } from 'vue'
import Ui5Column from '../../packages/ui5-vue/src/Ui5Column.vue'
import { ui5ColumnMetadata } from '../../packages/ui5-vue/src/ui5ColumnMetadata'
import { Ui5CustomData } from '../../packages/ui5-vue/src/ui5CustomData'
import Ui5Menu from '../../packages/ui5-vue/src/Ui5Menu.vue'
import { registerUi5TableHeaderMenuInstance } from '../../packages/ui5-vue/src/ui5Table'

describe('sap.m.Column', () => {
  it('exposes inherited identity and destruction state', () => {
    const wrapper = mount(Ui5Column)
    const api = wrapper.vm as unknown as Ui5ColumnPublicApi

    expect(api.getInterface().getId()).toBe(api.getId())
    expect(api.isDestroyed()).toBe(false)
    wrapper.unmount()
    expect(api.isDestroyed()).toBe(true)
  })

  it('matches OpenUI5 focusability for programmatic targets and blocking layers', () => {
    const wrapper = mount(Ui5Column)
    const api = wrapper.vm as unknown as Ui5ColumnPublicApi
    const header = document.createElement('th')
    header.id = api.getId()
    header.tabIndex = -1
    document.body.append(header)
    vi.spyOn(header, 'getBoundingClientRect').mockReturnValue({
      x: 12,
      y: 12,
      left: 12,
      top: 12,
      right: 112,
      bottom: 52,
      width: 100,
      height: 40,
      toJSON: () => ({}),
    } as DOMRect)
    const originalElementsFromPoint = Object.getOwnPropertyDescriptor(document, 'elementsFromPoint')
    Object.defineProperty(document, 'elementsFromPoint', {
      configurable: true,
      value: () => [header],
    })

    expect(api.isFocusable()).toBe(true)

    const blockLayer = document.createElement('div')
    blockLayer.className = 'sapUiBLy'
    Object.defineProperty(document, 'elementsFromPoint', {
      configurable: true,
      value: () => [blockLayer, header],
    })
    expect(api.isFocusable()).toBe(false)

    if (originalElementsFromPoint)
      Object.defineProperty(document, 'elementsFromPoint', originalElementsFromPoint)
    else
      delete (document as Partial<Document>).elementsFromPoint
    header.remove()
    wrapper.unmount()
  })

  it('destroys its aggregated children and releases resources idempotently', () => {
    const wrapper = mount(Ui5Column)
    const api = wrapper.vm as unknown as Ui5ColumnPublicApi
    const header = {
      destroyed: false,
      destroy() {
        this.destroyed = true
      },
    }

    api.setHeader(header)
    api.destroy()
    expect(header.destroyed).toBe(true)
    expect(api.getHeader()).toBeNull()
    expect(api.isDestroyed()).toBe(true)
    api.destroy()
    wrapper.unmount()
    expect(api.isDestroyed()).toBe(true)
  })

  it('inherits named models and binding contexts with local overrides', () => {
    const inheritedModel = { source: 'parent' }
    const inheritedContext = { getPath: () => '/Orders/7' }
    const wrapper = mount(defineComponent({
      setup() {
        provideUi5Models({ orders: inheritedModel }).setBindingContext(inheritedContext, 'orders')
        return () => h(Ui5Column)
      },
    }))
    const api = wrapper.findComponent(Ui5Column).vm as unknown as Ui5ColumnPublicApi
    const localModel = { source: 'column' }
    const localContext = { getPath: () => '/Orders/9' }

    expect(api.getModel('orders')).toBe(inheritedModel)
    expect(api.hasModel('orders')).toBe(true)
    expect(api.getOwnModels().has('orders')).toBe(false)
    expect(api.getBindingContext('orders')).toBe(inheritedContext)
    expect(api.getBindingContextPath('orders')).toBe('/Orders/7')
    expect(api.setModel(localModel, 'orders').getModel('orders')).toBe(localModel)
    expect(api.getOwnModels().get('orders')).toBe(localModel)
    expect(api.setBindingContext(localContext, 'orders').getBindingContextPath('orders')).toBe('/Orders/9')
    expect(api.setModel(undefined, 'orders').getModel('orders')).toBe(inheritedModel)
    expect(api.setBindingContext(undefined, 'orders').getBindingContext('orders')).toBe(inheritedContext)
    expect(api.setBindingContext(null, 'orders').getBindingContext('orders')).toBeNull()
    wrapper.unmount()
  })

  it('supports EventProvider listeners, once handlers, cancellation, and model changes', () => {
    const api = mount(Ui5Column).vm as unknown as Ui5ColumnPublicApi
    const listenerContext = { name: 'listener' }
    const handler = vi.fn(function (this: unknown, event: Ui5ColumnEvent, data?: unknown) {
      expect(this).toBe(listenerContext)
      expect(event.getParameter('value')).toBe(7)
      expect(data).toEqual({ token: 1 })
    })

    api.attachEvent('change', { token: 1 }, handler, listenerContext)
    expect(api.hasListeners('change')).toBe(true)
    expect(api.fireEvent('change', { value: 7 })).toBe(api.getInterface())
    expect(handler).toHaveBeenCalledTimes(1)
    api.detachEvent('change', handler, listenerContext)
    expect(api.hasListeners('change')).toBe(false)

    const once = vi.fn()
    api.attachEventOnce('once', once)
    api.fireEvent('once')
    api.fireEvent('once')
    expect(once).toHaveBeenCalledTimes(1)

    api.attachEvent('cancel', event => event.preventDefault())
    expect(api.fireEvent('cancel', {}, true)).toBe(false)
    const contextChange = vi.fn()
    api.attachEvent('modelContextChange', contextChange)
    api.setModel({})
    expect(contextChange).toHaveBeenCalledTimes(1)
    const validation = vi.fn()
    api.attachValidationError(validation)
    api.fireValidationError({ message: 'invalid' })
    expect(validation).toHaveBeenCalledTimes(1)
  })

  it('registers and removes Element event delegates', () => {
    const api = mount(Ui5Column).vm as unknown as Ui5ColumnPublicApi
    const listener = { name: 'delegate context' }
    const delegate = {
      ontap: vi.fn(function (this: unknown) {
        expect(this).toBe(listener)
      }),
    }
    api.addEventDelegate(delegate, listener)
    api.ontap({})
    expect(delegate.ontap).toHaveBeenCalledTimes(1)
    api.removeEventDelegate(delegate)
    api.ontap({})
    expect(delegate.ontap).toHaveBeenCalledTimes(1)
  })

  it('binds properties reactively and writes two-way changes to the model', () => {
    const values = reactive({ visible: false })
    const listeners = new Set<() => void>()
    const model = {
      getProperty: (path: string) => values[path.replace(/^\//, '') as keyof typeof values],
      setProperty(path: string, value: unknown) {
        values[path.replace(/^\//, '') as keyof typeof values] = value as never
        for (const listener of listeners)
          listener()
      },
      bindProperty(path: string) {
        const property = path.replace(/^\//, '') as keyof typeof values
        return {
          getPath: () => path,
          getValue: () => values[property],
          setValue: (value: unknown) => model.setProperty(path, value),
          getBindingMode: () => 'TwoWay' as const,
          attachChange: (listener: () => void) => listeners.add(listener),
          detachChange: (listener: () => void) => listeners.delete(listener),
        }
      },
    }
    const wrapper = mount(defineComponent({
      setup() {
        provideUi5Models({ settings: model })
        return () => h(Ui5Column)
      },
    }))
    const api = wrapper.findComponent(Ui5Column).vm as unknown as Ui5ColumnPublicApi

    api.bindProperty('visible', { path: 'settings>visible' })
    expect(api.getVisible()).toBe(false)
    expect(api.getBinding('visible')?.getPath?.()).toBe('visible')
    expect(api.getBindingInfo('visible')?.model).toBe('settings')
    expect(api.isBound('visible')).toBe(true)
    expect(api.isBound()).toBe(false)
    api.setVisible(true)
    expect(values.visible).toBe(true)
    api.unbindProperty('visible')
    expect(api.getVisible()).toBe(true)
    expect(api.getBinding('visible')).toBeUndefined()
    expect(api.isBound()).toBe(false)
    expect(() => api.bindProperty('missing', '/value')).toThrow(/does not exist/)
    wrapper.unmount()
  })

  it('binds a multiple aggregation from a model list and unbinds it', () => {
    const entries = [{ key: 'first', value: 'One' }, { key: 'second', value: 'Two' }]
    const contexts = entries.map((entry, index) => ({
      getPath: () => `/items/${index}`,
      getObject: (path = '') => path ? entry[path as keyof typeof entry] : entry,
      getProperty: (path: string) => entry[path as keyof typeof entry],
    }))
    let onChange: (() => void) | undefined
    const model = {
      bindList: vi.fn(() => ({
        getLength: () => contexts.length,
        getContexts: () => contexts,
        attachChange: (handler: () => void) => { onChange = handler },
        detachChange: (handler: () => void) => {
          if (onChange === handler)
            onChange = undefined
        },
      })),
    }
    const wrapper = mount(defineComponent({
      setup() {
        provideUi5Models({ items: model })
        return () => h(Ui5Column)
      },
    }))
    const api = wrapper.findComponent(Ui5Column).vm as unknown as Ui5ColumnPublicApi

    api.bindAggregation('customData', { path: 'items>/items', template: { key: { path: 'key' }, value: { path: 'value' } } })
    expect(model.bindList).toHaveBeenCalledTimes(1)
    expect(api.getCustomData().map(item => [item.getKey(), item.getValue()])).toEqual([['first', 'One'], ['second', 'Two']])
    expect(api.isBound('customData')).toBe(true)
    expect(api.isBound()).toBe(false)
    onChange?.()
    api.unbindAggregation('customData')
    expect(api.getCustomData()).toEqual([])
    expect(api.isBound('customData')).toBe(false)
    wrapper.unmount()
  })

  it('binds and unbinds an element context through the model', () => {
    const parentContext = { getPath: () => '/Orders' }
    const boundContext = { getPath: () => '/Orders/7', getObject: () => ({ id: 7 }) }
    const model = {
      bindContext: vi.fn(() => ({
        getPath: () => '/Orders/7',
        getBoundContext: () => boundContext,
        getObject: () => boundContext.getObject(),
        destroy: vi.fn(),
      })),
    }
    const wrapper = mount(defineComponent({
      setup() {
        provideUi5Models({ orders: model }).setBindingContext(parentContext, 'orders')
        return () => h(Ui5Column)
      },
    }))
    const api = wrapper.findComponent(Ui5Column).vm as unknown as Ui5ColumnPublicApi

    api.bindElement('orders>selected')
    expect(model.bindContext).toHaveBeenCalledWith('selected', parentContext, undefined)
    expect(api.getElementBinding('orders')?.getBoundContext?.()).toBe(boundContext)
    expect(api.getBindingContextPath('orders')).toBe('/Orders/7')
    expect(api.getBindingContext('orders')?.getObject?.()).toEqual({ id: 7 })
    api.unbindElement('orders')
    expect(api.getBindingContext('orders')).toBe(parentContext)
    expect(api.getElementBinding('orders')).toBeUndefined()
    wrapper.unmount()
  })

  it('supports the inherited Element tooltip aggregation and text accessors', () => {
    const wrapper = mount(Ui5Column, { props: { tooltip: 'Revenue column' } })
    const api = wrapper.vm as unknown as Ui5ColumnPublicApi
    const tooltip = { getText: () => 'Tooltip control text' }

    expect(api.getTooltip()).toBe('Revenue column')
    expect(api.getTooltip_AsString()).toBe('Revenue column')
    expect(api.getTooltip_Text()).toBe('Revenue column')
    api.setTooltip(tooltip)
    expect(api.getAggregation('tooltip')).toBe(tooltip)
    expect(api.getTooltip_AsString()).toBeUndefined()
    expect(api.getTooltip_Text()).toBe('Tooltip control text')
    expect(wrapper.emitted('update:tooltip')).toEqual([[tooltip]])
    api.destroyAggregation('tooltip')
    expect(api.getTooltip()).toBeNull()
    wrapper.unmount()
  })

  it('matches pinned element metadata and default property values', () => {
    const wrapper = mount(Ui5Column)
    const api = wrapper.vm as unknown as Ui5ColumnPublicApi

    expect(api.getMetadata()).toBe(ui5ColumnMetadata)
    expect(api.isA(['sap.m.Column', 'sap.ui.core.Element', 'sap.ui.base.ManagedObject'])).toBe(true)
    expect(ui5ColumnMetadata.getDefaultAggregationName()).toBe('header')
    expect(ui5ColumnMetadata.getPropertyDefaults()).toMatchObject({
      width: '',
      hAlign: 'Begin',
      vAlign: 'Inherit',
      visible: true,
      demandPopin: false,
      popinDisplay: 'Block',
      mergeFunctionName: 'getText',
      sortIndicator: 'None',
      autoPopinWidth: 8,
    })
    expect(api.getWidth()).toBe('')
    expect(api.getStyleClass()).toBe('')
    expect(api.getMinScreenWidth()).toBe('')
    expect(api.getProperty('width')).toBe('')
    expect(api.getProperty('styleClass')).toBe('')
    expect(api.getProperty('minScreenWidth')).toBe('')
    api.setWidth(null).setStyleClass(null).setMinScreenWidth(null)
    expect(wrapper.emitted('update:width')).toBeUndefined()
    expect(wrapper.emitted('update:styleClass')).toBeUndefined()
    expect(wrapper.emitted('update:minScreenWidth')).toBeUndefined()
  })

  it('exposes every method in the pinned Column metadata inventory', () => {
    const api = mount(Ui5Column).vm as unknown as Ui5ColumnPublicApi
    const missing = ui5ColumnMetadata.getAllPublicMethods().filter(name => typeof (api as unknown as Record<string, unknown>)[name] !== 'function')

    expect(missing).toEqual([])
  })

  it('validates CSSSize width supplied through Vue props', () => {
    expect(() => mount(Ui5Column, { props: { id: 'invalid-width-column', width: 'invalid-width' } })).toThrow('"invalid-width" is of type string, expected sap.ui.core.CSSSize for property "width" of Element sap.m.Column#invalid-width-column')
  })

  it('validates every property at initialization, controlled updates, and setters', async () => {
    const hAlignError = '"invalid" is of type string, expected sap.ui.core.TextAlign for property "hAlign" of Element sap.m.Column#column-property-validation'
    const autoPopinWidthError = '"8" is of type string, expected float for property "autoPopinWidth" of Element sap.m.Column#column-property-validation'
    expect(() => mount(Ui5Column, {
      props: { id: 'column-property-validation', hAlign: 'invalid' as never },
    })).toThrow(hAlignError)
    expect(() => mount(Ui5Column, {
      props: { id: 'column-property-validation', autoPopinWidth: '8' as never },
    })).toThrow(autoPopinWidthError)

    let reportedError: unknown
    const wrapper = mount(Ui5Column, {
      props: { id: 'column-property-validation', hAlign: 'End' },
      global: { config: { errorHandler: (error) => { reportedError = error } } },
    })
    const api = wrapper.vm as unknown as Ui5ColumnPublicApi
    try {
      expect(() => api.setProperty('hAlign', 'invalid')).toThrow(hAlignError)
      expect(() => api.setProperty('autoPopinWidth', '8')).toThrow(autoPopinWidthError)
      expect(api.getHAlign()).toBe('End')
      expect(api.getAutoPopinWidth()).toBe(8)

      await wrapper.setProps({ hAlign: 'Left' })
      await wrapper.setProps({ hAlign: 'invalid' as never })
      expect(reportedError).toEqual(new Error(hAlignError))
      expect(api.getHAlign()).toBe('Left')
    }
    finally {
      wrapper.unmount()
    }

    let booleanReportedError: unknown
    const booleanWrapper = mount(Ui5Column, {
      props: { id: 'column-property-validation' },
      global: { config: { errorHandler: (error) => { booleanReportedError = error } } },
    })
    try {
      const booleanApi = booleanWrapper.vm as unknown as Ui5ColumnPublicApi
      await booleanWrapper.setProps({ mergeDuplicates: 'true' as never })
      expect(booleanReportedError).toEqual(new Error('"true" is of type string, expected boolean for property "mergeDuplicates" of Element sap.m.Column#column-property-validation'))
      expect(booleanApi.getMergeDuplicates()).toBe(false)
    }
    finally {
      booleanWrapper.unmount()
    }
  })

  it('supports Element settings shorthand and layout-data aggregation APIs', () => {
    const api = mount(Ui5Column).vm as unknown as Ui5ColumnPublicApi
    const layoutData = { getMetadata: () => ({ getName: () => 'sap.ui.core.LayoutData' }) }

    expect(api.prop('width')).toBe('')
    expect(api.prop('width', '14rem')).toBe(api.getInterface())
    expect(api.getWidth()).toBe('14rem')
    expect(api.prop('layoutData', layoutData)).toBe(api.getInterface())
    expect(api.getLayoutData()).toBe(layoutData)
    api.destroyLayoutData()
    expect(api.getLayoutData()).toBeNull()
    expect(api.prop('unknownSetting')).toBeUndefined()
  })

  it('applies supported ManagedObject settings through their public APIs', () => {
    const api = mount(Ui5Column, { props: { id: 'configured-column' } }).vm as unknown as Ui5ColumnPublicApi
    const header = { getText: () => 'Configured' }

    expect(api.applySettings({ width: '18rem', header, headerMenu: 'column-menu' })).toBe(api.getInterface())
    expect(api.getWidth()).toBe('18rem')
    expect(api.getHeader()).toBe(header)
    expect(api.getHeaderMenu()).toBe('column-menu')
    expect(() => api.applySettings({ invalidSetting: true })).toThrow(/Unknown setting/)
  })

  it('clones Column settings and honors cloneChildren', () => {
    const wrapper = mount(Ui5Column, { props: { id: 'source-column', width: '12rem' } })
    const api = wrapper.vm as unknown as Ui5ColumnPublicApi
    const header = { getText: () => 'Source' }
    api.setHeader(header).addCustomData({ key: 'source', value: 1 })

    const cloned = api.clone('copy') as { props: Record<string, unknown> }
    expect(cloned.props.id).toBe('source-column-copy')
    expect(cloned.props.width).toBe('12rem')
    expect(cloned.props.header).toBe(header)
    expect(cloned.props.customData).not.toBe(api.getCustomData())
    const withoutChildren = api.clone('empty', undefined, { cloneChildren: false }) as { props: Record<string, unknown> }
    expect(withoutChildren.props.header).toBeNull()
    expect(withoutChildren.props.customData).toEqual([])
    wrapper.unmount()
  })

  it('supports inherited custom-data and dependent aggregations', () => {
    const api = mount(Ui5Column).vm as unknown as Ui5ColumnPublicApi
    const customData = new Ui5CustomData({ key: 'region', value: 'EMEA' })
    const dependent = {
      parent: null as unknown,
      destroyed: false,
      setParent(value: unknown) { this.parent = value },
      destroy() { this.destroyed = true },
    }

    api.addCustomData(customData)
    expect(api.getAggregation('customData')).toEqual([customData])
    expect(api.indexOfCustomData('region')).toBe(-1)
    expect(api.indexOfCustomData(customData)).toBe(0)
    expect(customData.getParent()).toBe(api.getInterface())
    expect(api.data('region')).toBe('EMEA')
    expect(api.data()).toEqual({ region: 'EMEA' })
    api.data('region', 'APJ', true)
    expect(customData.getValue()).toBe('APJ')
    expect(customData.getWriteToDom()).toBe(true)
    expect(api.removeCustomData(customData)).toBe(customData)
    expect(customData.getParent()).toBeNull()

    api.addDependent(dependent)
    expect(api.getAggregation('dependents')).toEqual([dependent])
    expect(api.getDependents()).toEqual([dependent])
    expect(dependent.parent).toBe(api.getInterface())
    expect(api.destroyDependents()).toBe(api.getInterface())
    expect(dependent.destroyed).toBe(true)
    expect(api.getDependents()).toEqual([])

    const dragDropConfig = { id: 'drop-target' }
    api.insertAggregation('dragDropConfig', dragDropConfig, 0)
    expect(api.getDragDropConfig()).toEqual([dragDropConfig])
    expect(api.indexOfAggregation('dragDropConfig', dragDropConfig)).toBe(0)
    expect(api.removeAggregation('dragDropConfig', dragDropConfig)).toBe(dragDropConfig)
    expect(api.removeAllDragDropConfig()).toEqual([])

    api.data({ department: 'Sales' })
    expect(api.data('department')).toBe('Sales')
    api.data('department', null)
    expect(api.data('department')).toBeNull()
    api.data(null)
    expect(api.getCustomData()).toEqual([])
  })

  it('keeps UI5 property setters reactive and emits Vue update events', () => {
    const wrapper = mount(Ui5Column, { props: { id: 'orders-column' } })
    const api = wrapper.vm as unknown as Ui5ColumnPublicApi

    expect(api.getId()).toBe('orders-column')
    expect(api.getWidth()).toBe('')
    expect(api.getDomRef()).toBeNull()
    const root = document.createElement('div')
    root.id = 'orders-column'
    const footer = document.createElement('div')
    footer.id = 'orders-column-footer'
    document.body.append(root, footer)
    expect(api.getDomRef()).toBe(root)
    expect(api.getDomRef('footer')).toBe(footer)
    root.remove()
    footer.remove()
    expect(api.toString()).toBe('Element sap.m.Column#orders-column')
    api.setProperty('minScreenWidth', '40em').setProperty('demandPopin', true).setProperty('visible', false)
    expect(api.getProperty('minScreenWidth')).toBe('40em')
    expect(api.getProperty('demandPopin')).toBe(true)
    expect(wrapper.emitted('update:minScreenWidth')).toEqual([['40em']])
    expect(wrapper.emitted('update:demandPopin')).toEqual([[true]])
    expect(wrapper.emitted('update:visible')).toEqual([[false]])
    api.setWidth('12rem').setWidth('12rem').setSortIndicator('Ascending')
    expect(api.getWidth()).toBe('12rem')
    expect(api.getSortIndicator()).toBe('Ascending')
    expect(wrapper.emitted('update:width')).toEqual([['12rem']])
    expect(() => api.setWidth('invalid-width' as never)).toThrow('"invalid-width" is of type string, expected sap.ui.core.CSSSize for property "width" of Element sap.m.Column#orders-column')
    expect(api.getWidth()).toBe('12rem')
    expect(wrapper.emitted('update:width')).toEqual([['12rem']])
    api.setWidth(null)
    expect(api.getWidth()).toBe('')
    expect(wrapper.emitted('update:width')).toEqual([['12rem'], ['']])
    expect(() => api.setVisible('false' as never)).toThrow(/expected boolean for property "visible"/)
    expect(() => api.setSortIndicator('Invalid' as never)).toThrow(/expected sap\.ui\.core\.SortOrder for property "sortIndicator"/)
    expect(api.getVisible()).toBe(false)
    expect(api.getSortIndicator()).toBe('Ascending')
  })

  it('supports header and footer aggregations, header-menu association, and table ordering', () => {
    const wrapper = mount(Ui5Column)
    const api = wrapper.vm as unknown as Ui5ColumnPublicApi
    const header = { getText: () => 'Product' }
    const footer = { getText: () => 'Total' }
    api.setHeader(header).setFooter(footer).setHeaderMenu({ getId: () => 'sort-menu', openBy: vi.fn() }).setFieldHelpDisplay({ getId: () => 'field-help' })
    api.setIndex(2)
    api.setOrder(7)

    expect(api.getHeader()).toBe(header)
    expect(api.getAggregation('footer')).toBe(footer)
    expect(api.getHeaderMenu()).toBe('sort-menu')
    expect(api.getFieldHelpDisplay()).toBe('field-help')
    expect(api.getAssociation('fieldHelpDisplay')).toBe('field-help')
    expect(api.getOriginInfo('width')).toBeNull()
    expect(api.findAggregatedObjects(false, child => child === header)).toEqual([header])
    expect(api.getTable()).toBeUndefined()
    expect(api.getIndex()).toBe(2)
    expect(api.getOrder()).toBe(7)
    expect(wrapper.emitted('update:header')).toEqual([[header]])
    expect(wrapper.emitted('update:footer')).toEqual([[footer]])
    expect(wrapper.emitted('update:headerMenu')).toEqual([['sort-menu']])
    api.destroyHeader().destroyFooter()
    expect(api.getHeader()).toBeNull()
    expect(api.getFooter()).toBeNull()
  })

  it('does not emit association updates when an association ID is unchanged', () => {
    const wrapper = mount(Ui5Column)
    const api = wrapper.vm as unknown as Ui5ColumnPublicApi
    const menu = { getId: () => 'sort-menu', openBy: vi.fn() }
    const display = { getId: () => 'field-help' }

    api.setHeaderMenu('sort-menu').setHeaderMenu(menu)
    api.setFieldHelpDisplay('field-help').setFieldHelpDisplay(display)

    expect(wrapper.emitted('update:headerMenu')).toEqual([['sort-menu']])
    expect(wrapper.emitted('update:fieldHelpDisplay')).toEqual([['field-help']])
    wrapper.unmount()
  })

  it('matches responsive width validation, CSS alignment, and calculated thresholds', () => {
    const api = mount(Ui5Column).vm as unknown as Ui5ColumnPublicApi

    expect(api.getCalculatedMinScreenWidth()).toBe(0)
    api.setMinScreenWidth('Tablet')
    expect(api.getMinScreenWidth()).toBe('Tablet')
    expect(api.getCalculatedMinScreenWidth()).toBe(600)
    api.setMinScreenWidth('42.5rem')
    expect(api.getCalculatedMinScreenWidth()).toBe(680)
    api.setMinScreenWidth('12.9px')
    expect(api.getCalculatedMinScreenWidth()).toBe(12)
    api.setParent({ _getMediaContainerWidth: () => 12.5 })
    expect(api.isHidden()).toBe(true)
    const originalFontSize = document.documentElement.style.fontSize
    try {
      const delayedApi = mount(Ui5Column).vm as unknown as Ui5ColumnPublicApi
      document.documentElement.style.fontSize = '20px'
      delayedApi.setMinScreenWidth('2em')
      expect(delayedApi.getCalculatedMinScreenWidth()).toBe(32)

      const scaledApi = mount(Ui5Column).vm as unknown as Ui5ColumnPublicApi
      scaledApi.setMinScreenWidth('2.25em')
      expect(scaledApi.getCalculatedMinScreenWidth()).toBe(36)
      scaledApi.setMinScreenWidth('2.23em')
      expect(scaledApi.getCalculatedMinScreenWidth()).toBe(35)
    }
    finally {
      document.documentElement.style.fontSize = originalFontSize
    }
    expect(() => api.setMinScreenWidth('42pt')).toThrow(/invalid CSS size/)
    try {
      api.setMinScreenWidth(42 as never)
      throw new Error('Expected minScreenWidth validation to throw')
    }
    catch (error) {
      expect(error).toBeInstanceOf(Error)
      expect(error).not.toBeInstanceOf(TypeError)
      expect((error as Error).message).toMatch(/expected string/)
    }
    expect(api.getCssAlign('Begin')).toBe('left')
    expect(api.getCssAlign('End')).toBe('right')
    expect(api.getCssAlign('Left')).toBe('left')
    expect(api.getCssAlign('Right')).toBe('right')
    expect(api.getCssAlign('Initial')).toBe('')
    const originalDirection = document.documentElement.dir
    try {
      document.documentElement.dir = 'rtl'
      expect(api.getCssAlign('Begin')).toBe('right')
      expect(api.getCssAlign('End')).toBe('left')
      expect(api.getCssAlign('Left')).toBe('left')
      expect(api.getCssAlign('Right')).toBe('right')
      expect(api.getCssAlign('')).toBe('right')
    }
    finally {
      document.documentElement.dir = originalDirection
    }
  })

  it('normalizes falsey minScreenWidth setter values like OpenUI5', () => {
    const wrapper = mount(Ui5Column)
    const api = wrapper.vm as unknown as Ui5ColumnPublicApi

    api.setMinScreenWidth('Tablet')
    api.setMinScreenWidth(0 as never)
    expect(api.getMinScreenWidth()).toBe('')
    expect(wrapper.emitted('update:minScreenWidth')).toEqual([['Tablet'], ['']])

    api.setMinScreenWidth(false as never)
    api.setMinScreenWidth(null)
    expect(api.getMinScreenWidth()).toBe('')
    expect(wrapper.emitted('update:minScreenWidth')).toEqual([['Tablet'], ['']])
    wrapper.unmount()
  })

  it('temporarily removes its responsive threshold when forced by a table', () => {
    const originalMatchMedia = Object.getOwnPropertyDescriptor(window, 'matchMedia')
    Object.defineProperty(window, 'matchMedia', { configurable: true, value: vi.fn(() => ({
      matches: false,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })) })
    const api = mount(Ui5Column).vm as unknown as Ui5ColumnPublicApi
    try {
      api.setMinScreenWidth('XXLarge')
      expect(api.getCalculatedMinScreenWidth()).toBe(1120)

      api.setForcedColumn(true)
      expect(api.getCalculatedMinScreenWidth()).toBe(0)
      expect(api.isHidden()).toBe(false)

      api.setForcedColumn(false)
      expect(api.getCalculatedMinScreenWidth()).toBe(1120)
    }
    finally {
      if (originalMatchMedia)
        Object.defineProperty(window, 'matchMedia', originalMatchMedia)
      else
        Reflect.deleteProperty(window, 'matchMedia')
    }
  })

  it('notifies its table when responsive visibility changes', () => {
    const originalMatchMedia = Object.getOwnPropertyDescriptor(window, 'matchMedia')
    let onChange: ((event: MediaQueryListEvent) => void) | undefined
    Object.defineProperty(window, 'matchMedia', { configurable: true, value: vi.fn(() => ({
      matches: false,
      addEventListener: (_type: string, listener: (event: MediaQueryListEvent) => void) => { onChange = listener },
      removeEventListener: vi.fn(),
    })) })
    const api = mount(Ui5Column).vm as unknown as Ui5ColumnPublicApi
    const onColumnResize = vi.fn()
    api.setParent({ isA: name => name === 'sap.m.Table', onColumnResize })
    try {
      api.setMinScreenWidth('Tablet')
      onChange?.({ matches: true } as MediaQueryListEvent)
      expect(onColumnResize).toHaveBeenCalledOnce()
      expect(onColumnResize.mock.calls[0]?.[0]).toMatchObject({ getId: api.getId })
      expect(api.isHidden()).toBe(false)

      api.setVisible(false)
      onChange?.({ matches: false } as MediaQueryListEvent)
      expect(onColumnResize).toHaveBeenCalledOnce()
    }
    finally {
      if (originalMatchMedia)
        Object.defineProperty(window, 'matchMedia', originalMatchMedia)
      else
        Reflect.deleteProperty(window, 'matchMedia')
    }
  })

  it('uses the parent table contextual width for minScreenWidth visibility', () => {
    const api = mount(Ui5Column).vm as unknown as Ui5ColumnPublicApi
    let contextualWidth = 500
    api.setParent({
      isA: name => name === 'sap.m.Table',
      _getMediaContainerWidth: () => contextualWidth,
    })
    api.setMinScreenWidth('Tablet')

    expect(api.isHidden()).toBe(true)
    contextualWidth = 600
    expect(api.isHidden()).toBe(false)
    contextualWidth = 599
    expect(api.isHidden()).toBe(true)
  })

  it('uses its table parent for table lookup and initial order', () => {
    const api = mount(Ui5Column).vm as unknown as Ui5ColumnPublicApi
    const table = {
      isA: (name: string) => name === 'sap.m.Table',
      indexOfColumn: (_column: unknown) => 3,
    }

    api.setParent(table)
    expect(api.getTable()).toBe(table)
    expect(api.getInitialOrder()).toBe(3)
    expect(api.getOrder()).toBe(3)
    api.setInitialOrder(5)
    expect(api.getOrder()).toBe(5)
    api.setOrder(7)
    expect(api.getOrder()).toBe(7)
    api.setParent(null)
    expect(api.getTable()).toBeUndefined()
    expect(api.getInitialOrder()).toBe(-1)
  })

  it('clears duplicate tracking when the table removes items or rerenders', () => {
    const api = mount(Ui5Column).vm as unknown as Ui5ColumnPublicApi

    api.setLastValue('same')
    expect(api.getLastValue()).toBe('same')
    api.onItemsRemoved()
    expect(Number.isNaN(api.getLastValue())).toBe(true)
    api.setLastValue('again')
    api.onTableRendering()
    expect(Number.isNaN(api.getLastValue())).toBe(true)
  })

  it('forwards header press gestures to the parent table', () => {
    const wrapper = mount(Ui5Column)
    const api = wrapper.vm as unknown as Ui5ColumnPublicApi
    let pressedColumn: unknown
    let prevented = 0
    api.setParent({
      isA: name => name === 'sap.m.Table',
      onColumnPress: (column: unknown) => { pressedColumn = column },
    })

    api.onsapenter({ srcControl: api, preventDefault: () => prevented++ })
    expect((pressedColumn as Ui5ColumnPublicApi).getId()).toBe(api.getId())
    expect(prevented).toBe(1)
  })

  it('opens the associated header menu on context menu', () => {
    const api = mount(Ui5Column).vm as unknown as Ui5ColumnPublicApi
    let anchor: unknown
    let prevented = 0
    api.setHeaderMenu({
      getId: () => 'column-menu',
      openBy: (value) => { anchor = value },
    })

    api.oncontextmenu({ preventDefault: () => prevented++ })
    expect((anchor as Ui5ColumnPublicApi).getId()).toBe(api.getId())
    expect(prevented).toBe(1)
  })

  it('invalidates a rendered parent only when Column has output', () => {
    const api = mount(Ui5Column).vm as unknown as Ui5ColumnPublicApi
    const invalidate = vi.fn()
    api.setParent({ bOutput: false, invalidate })

    expect(api.invalidate()).toBeUndefined()
    expect(invalidate).not.toHaveBeenCalled()

    api.setParent({ bOutput: true, invalidate })
    api.invalidate()
    expect(invalidate).toHaveBeenCalledOnce()
    expect((invalidate.mock.calls[0]?.[0] as { getId: () => string }).getId()).toBe(api.getId())

    invalidate.mockClear()
    const origin = { id: 'origin' }
    expect(api.invalidate(origin)).toBeUndefined()
    expect(invalidate).toHaveBeenCalledOnce()
    expect(invalidate).not.toHaveBeenCalledWith(origin)
    expect((invalidate.mock.calls[0]?.[0] as { getId: () => string }).getId()).toBe(api.getId())
  })

  it('resolves an ID-based header-menu association from its Table dependents', () => {
    const api = mount(Ui5Column).vm as unknown as Ui5ColumnPublicApi
    let anchor: unknown
    const menu = {
      getId: () => 'column-menu',
      openBy: (value: unknown) => { anchor = value },
    }
    let prevented = 0
    api.setParent({
      isA: name => name === 'sap.m.Table',
      getDependents: () => [menu],
    })
    api.setHeaderMenu('column-menu')

    expect(api.getHeaderMenuInstance()).toBe(menu)
    api.oncontextmenu({ preventDefault: () => prevented++ })
    expect((anchor as Ui5ColumnPublicApi).getId()).toBe(api.getId())
    expect(prevented).toBe(1)
  })

  it('resolves a globally registered column-header menu by association ID', () => {
    const api = mount(Ui5Column).vm as unknown as Ui5ColumnPublicApi
    const menu = { getId: () => 'global-column-menu', openBy: vi.fn() }
    const unregister = registerUi5TableHeaderMenuInstance(menu)
    api.setHeaderMenu('global-column-menu')

    expect(api.getHeaderMenuInstance()).toBe(menu)
    api.oncontextmenu({ preventDefault: vi.fn() })
    expect(menu.openBy).toHaveBeenCalledOnce()
    expect(menu.openBy.mock.calls[0]?.[0]?.getId()).toBe(api.getId())

    unregister()
  })

  it('resolves the currently registered instance for a direct header-menu association', async () => {
    const column = mount(Ui5Column)
    const api = column.vm as unknown as Ui5ColumnPublicApi
    const directMenu = { getId: () => 'column-menu', openBy: vi.fn() }
    api.setHeaderMenu(directMenu)

    const activeMenu = mount(Ui5Menu, { props: { id: 'column-menu' } })
    await nextTick()

    const resolvedMenu = api.getHeaderMenuInstance() as { getId: () => string, getDomRef?: unknown } | null
    expect(resolvedMenu).not.toBe(directMenu)
    expect(resolvedMenu?.getId()).toBe('column-menu')
    expect(resolvedMenu?.getDomRef).toBeTypeOf('function')
    activeMenu.unmount()
    expect(api.getHeaderMenuInstance()).toBeNull()
    column.unmount()
  })

  it('toggles the UI5 label header context when the header aggregation changes', () => {
    const wrapper = mount(Ui5Column)
    const api = wrapper.vm as unknown as Ui5ColumnPublicApi
    const contexts: boolean[] = []
    const label = { setIsInColumnHeaderContext: (value: boolean) => contexts.push(value) }
    const replacement = { setIsInColumnHeaderContext: (value: boolean) => contexts.push(value) }

    api.setHeader(label).setHeader(replacement)
    expect(contexts).toEqual([true, false, true])
    wrapper.unmount()
    expect(contexts).toEqual([true, false, true, false])
  })

  it('does not reassign the same header aggregation', () => {
    const wrapper = mount(Ui5Column)
    const api = wrapper.vm as unknown as Ui5ColumnPublicApi
    const contexts: boolean[] = []
    const label = { setIsInColumnHeaderContext: (value: boolean) => contexts.push(value) }

    api.setHeader(label).setHeader(label)

    expect(contexts).toEqual([true])
    expect(wrapper.emitted('update:header')).toEqual([[label]])
    wrapper.unmount()
  })

  it('provides table header-menu and accessibility hooks', () => {
    const api = mount(Ui5Column).vm as unknown as Ui5ColumnPublicApi
    const menu = { getId: () => 'table-header-menu', openBy: vi.fn() }
    let actionEnabled = true
    const columnAIAction = {
      isA: (name: string) => name === 'sap.m.plugins.ColumnAIAction',
      getEnabled: () => actionEnabled,
      getActionTooltip: () => 'Generated by AI',
    }
    const header = {
      getVisible: () => true,
      getAccessibilityInfo: () => ({ description: 'Net sales', required: true, enabled: false, editable: false }),
    }
    const table = {
      isA: (name: string) => name === 'sap.m.Table',
      getDependents: () => [columnAIAction],
      updateInvisibleText: vi.fn(),
      removeInvisibleTextAssociation: vi.fn(),
    }
    const root = document.createElement('div')
    root.id = api.getId()
    document.body.append(root)

    api.setParent(table).setHeader(header).setHeaderMenu(menu)
    expect(api.getHeaderMenuInstance()).toBe(menu)
    expect(api.getAccessibilityDescription(true)).toBe('Net sales')
    expect(api.getAccessibilityDescription()).toBe('Net sales Required Disabled Read Only Generated by AI')
    actionEnabled = false
    expect(api.getAccessibilityDescription()).toBe('Net sales Required Disabled Read Only')
    actionEnabled = true

    api.onfocusin()
    expect(table.updateInvisibleText).toHaveBeenCalledWith('Net sales Required Disabled Read Only Generated by AI')
    api.onfocusout()
    expect(table.removeInvisibleTextAssociation).toHaveBeenCalledWith(root)
    root.remove()
  })

  it('matches UI5 header accessibility fallback and visibility requirements', () => {
    const api = mount(Ui5Column).vm as unknown as Ui5ColumnPublicApi
    const renderedHeader = document.createElement('div')
    renderedHeader.innerHTML = '<span>Net</span><span> sales</span>'
    api.setHeader({
      getVisible: () => true,
      getText: () => 'Stale label text',
      getDomRef: () => renderedHeader,
    })

    expect(api.getAccessibilityDescription()).toBe('Net sales')

    api.setHeader({ getAccessibilityInfo: () => ({ description: 'No visibility API' }) })
    expect(api.getAccessibilityDescription()).toBe('')
  })
})
