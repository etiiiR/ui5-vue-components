import type { Ui5VariantManagementEvent, Ui5VariantManagementManagedObjectEvent, Ui5VariantManagementPublicApi, Ui5VariantManagementSaveParameters, Ui5VariantManagementValidateFieldGroupEvent } from '../../packages/ui5-vue/src/ui5VariantManagement'
import { JsonModel } from '@ui5-vue/core/models/jsonModel'
import { provideUi5Models } from '@ui5-vue/core/ui5ModelContext'
import { createODataV2Model, createODataV4Model } from '@ui5-vue/odata'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h } from 'vue'
import Ui5VariantManagement from '../../packages/ui5-vue/src/Ui5VariantManagement.vue'
import { ui5VariantManagementMetadata } from '../../packages/ui5-vue/src/ui5VariantManagementMetadata'
import { visibleText } from '../helpers/visibleText'

const items = [
  { key: 'standard', title: 'Standard', favorite: true },
  { key: 'personal', title: 'My View', favorite: true, changeable: true },
]

describe('sap.m.VariantManagement', () => {
  it('matches SAP metadata for the internal dynamic-variants callback property', () => {
    const wrapper = mount(Ui5VariantManagement)
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi
    const metadata = api.getMetadata()
    const callbackProperty = metadata.getManagedProperty('dynamicVariantsLoadedCallback')

    expect(api.getDynamicVariantsLoadedCallback()).toBeUndefined()
    expect(metadata.getPropertyDefaults().dynamicVariantsLoadedCallback).toBeUndefined()
    expect(metadata.getAllPrivateProperties().dynamicVariantsLoadedCallback).toMatchObject({
      type: 'function',
      bindable: false,
      since: '1.147',
    })
    expect(callbackProperty?.defaultValue).toBeUndefined()
    wrapper.unmount()
  })

  it('loads dynamic variants on Manage Views open and keeps the management table busy until they resolve', async () => {
    let resolveVariants!: () => void
    const callback = vi.fn(() => new Promise<void>((resolve) => {
      resolveVariants = resolve
    }))
    const wrapper = mount(Ui5VariantManagement, { props: { id: 'variant-dynamic-load', items, dynamicVariantsLoadedCallback: callback } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi

    expect(api.getDynamicVariantsLoadedCallback()).toBe(callback)
    expect(api.setDynamicVariantsLoadedCallback(callback).getId()).toBe(api.getId())
    api.openManagementDialog()
    await flushPromises()

    const table = document.body.querySelector<HTMLElement>('#variant-dynamic-load-manage-dialog .sapMVarMngmtManageList')
    expect(callback).toHaveBeenCalledOnce()
    expect(table?.getAttribute('aria-busy')).toBe('true')
    expect(table?.hasAttribute('inert')).toBe(true)
    expect(document.body.querySelector('#variant-dynamic-load-manage-busy-indicator[role="progressbar"]')).not.toBeNull()

    api.addItem({ key: 'loaded', title: 'Loaded View' })
    resolveVariants()
    await flushPromises()

    expect(table?.hasAttribute('aria-busy')).toBe(false)
    expect(table?.hasAttribute('inert')).toBe(false)
    expect(document.body.querySelector('#variant-dynamic-load-manage-busy-indicator')).toBeNull()
    const names = [...document.body.querySelectorAll<HTMLInputElement>('#variant-dynamic-load-manage-dialog .sapMVarMngmtManageNameCell input')]
    expect(names.map(input => input.value)).toContain('Loaded View')
    wrapper.unmount()
  })

  it('inherits named OData models and binding contexts and supports local ManagedObject overrides', () => {
    const inheritedModel = { kind: 'OData V4 model' }
    const localModel = { kind: 'OData V2 model' }
    const inheritedContext = { getPath: () => '/SalesOrders' }
    const localContext = { getPath: () => '/SalesOrders/42' }
    const wrapper = mount(defineComponent({
      setup() {
        provideUi5Models({ sales: inheritedModel }).setBindingContext(inheritedContext, 'sales')
        return () => h(Ui5VariantManagement, { id: 'variant-model-api', items })
      },
    }))
    const api = wrapper.findComponent(Ui5VariantManagement).vm as unknown as Ui5VariantManagementPublicApi

    expect(api.getModel('sales')).toBe(inheritedModel)
    expect(api.hasModel()).toBe(true)
    expect(api.hasModel('sales')).toBe(true)
    expect(api.getOwnModels().has('sales')).toBe(false)
    expect(api.getBindingContext('sales')).toBe(inheritedContext)
    expect(api.getBindingContextPath('sales')).toBe('/SalesOrders')

    const modelSetterResult = api.setModel(localModel, 'sales')
    const contextSetterResult = api.setBindingContext(localContext, 'sales')
    expect(modelSetterResult.getId()).toBe(api.getId())
    expect(contextSetterResult.getId()).toBe(api.getId())
    expect(api.getModel('sales')).toBe(localModel)
    expect(api.getOwnModels().get('sales')).toBe(localModel)
    expect(api.getBindingContextPath('sales')).toBe('/SalesOrders/42')

    api.setModel(null, 'sales').setBindingContext(null, 'sales')
    expect(api.getModel('sales')).toBe(inheritedModel)
    expect(api.getBindingContext('sales')).toBeNull()
    api.setBindingContext(undefined, 'sales')
    expect(api.getBindingContext('sales')).toBe(inheritedContext)
    wrapper.unmount()
  })

  it('supports V4 and V2 object binding aliases and disposes bindings on unbind', async () => {
    const v4Context = { getPath: () => '/Orders(42)', getObject: (path = '') => path === 'Customer' ? 'Cedar' : { Customer: 'Cedar' } }
    const v4Binding = { getBoundContext: () => v4Context, attachChange: vi.fn(), detachChange: vi.fn(), destroy: vi.fn() }
    const v4Model = { bindContext: vi.fn(() => v4Binding) }
    const v2Context = { getPath: () => '/Products/7', getObject: () => ({ Name: 'Widget' }) }
    const v2Binding = { getBoundContext: () => v2Context, destroy: vi.fn() }
    const v2Model = { bindObject: vi.fn(() => v2Binding) }
    const wrapper = mount(Ui5VariantManagement, { props: { items } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi

    api.setModel(v4Model, 'orders').bindContext({ path: 'orders>/Orders(42)' })
    expect(v4Model.bindContext).toHaveBeenCalledWith('/Orders(42)', undefined, undefined)
    expect(api.isBound('orders')).toBe(true)
    expect(api.getBindingContextPath('orders')).toBe('/Orders(42)')
    expect(api.getBindingContext('orders')?.getObject?.('Customer')).toBe('Cedar')
    expect(api.getObjectBinding('orders')).toBe(v4Binding)
    api.openManagementDialog()
    await wrapper.vm.$nextTick()
    expect(api.getManageDialog()?.getBindingContextPath('orders')).toBe('/Orders(42)')
    api.unbindContext('orders')
    expect(api.getBindingContext('orders')).toBeUndefined()
    expect(v4Binding.detachChange).toHaveBeenCalledOnce()
    expect(v4Binding.destroy).toHaveBeenCalledOnce()

    api.setModel(v2Model, 'legacy').bindElement({ path: '/Products/7', model: 'legacy' })
    expect(v2Model.bindObject).toHaveBeenCalledWith('/Products/7', undefined, undefined)
    expect(api.getElementBinding('legacy')).toBe(v2Binding)
    expect(api.getBindingContext('legacy')?.getObject?.()).toEqual({ Name: 'Widget' })
    wrapper.unmount()
    expect(v2Binding.destroy).toHaveBeenCalledOnce()
  })

  it('binds JSON model items through the SAP aggregation API and reacts to model changes', async () => {
    const model = new JsonModel({ Variants: [
      { ID: 'standard', Name: 'Standard', Favorite: true },
      { ID: 'personal', Name: 'My View', Favorite: false, Changeable: true },
    ] })
    const wrapper = mount(Ui5VariantManagement)
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi

    try {
      api.bindAggregation('items', {
        model: 'views',
        path: '/Variants',
        template: { key: 'ID', title: 'Name', favorite: 'Favorite', changeable: 'Changeable' },
      })
      expect(api.isBound('items')).toBe(true)
      expect(api.getBinding('items')).toBeUndefined()
      expect(api.getBindingInfo('items')).toMatchObject({ model: 'views', path: '/Variants' })

      api.setModel(model, 'views')
      await flushPromises()
      expect(api.getItems()).toEqual([
        { key: 'standard', title: 'Standard', text: 'Standard', favorite: true },
        { key: 'personal', title: 'My View', text: 'My View', favorite: false, changeable: true },
      ])

      model.setProperty('/Variants/1/Name', 'Updated view')
      await flushPromises()
      expect(api.getItems()[1]).toMatchObject({ key: 'personal', title: 'Updated view' })

      expect(api.unbindItems().isBound('items')).toBe(false)
      expect(api.getItems()).toEqual([])
    }
    finally {
      wrapper.unmount()
    }
  })

  it('loads VariantManagement items from live OData V2 and V4 list bindings', async () => {
    const cases = [
      {
        createModel: createODataV2Model,
        payload: { d: { results: [{ ID: 'v2-standard', Name: 'V2 Standard', Favorite: true }], __count: '1' } },
      },
      {
        createModel: createODataV4Model,
        payload: { 'value': [{ ID: 'v4-standard', Name: 'V4 Standard', Favorite: true }], '@odata.count': 1 },
      },
    ]

    for (const { createModel, payload } of cases) {
      const fetcher = vi.fn(async () => new Response(JSON.stringify(payload), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      }))
      const model = createModel({ serviceUrl: 'https://example.test/odata/', fetch: fetcher })
      const wrapper = mount(Ui5VariantManagement)
      const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi

      try {
        api.setModel(model, 'catalog')
        api.bindItems({
          path: 'catalog>/Products',
          parameters: { pageSize: 10 },
          template: { key: 'ID', title: 'Name', favorite: 'Favorite' },
        })

        await vi.waitFor(() => expect(api.getItems()).toHaveLength(1))
        expect(api.getItems()[0]).toMatchObject({
          key: payload.d?.results?.[0]?.ID ?? payload.value?.[0]?.ID,
          title: payload.d?.results?.[0]?.Name ?? payload.value?.[0]?.Name,
          favorite: true,
        })
        expect(fetcher).toHaveBeenCalled()
        expect(api.getBinding('items')).toBeDefined()
      }
      finally {
        wrapper.unmount()
      }
    }
  })

  it('renders the current variant and exposes control metadata', () => {
    const wrapper = mount(Ui5VariantManagement, { props: { items, selectedKey: 'personal', modified: true } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi

    expect(wrapper.text()).toContain('My View')
    expect(wrapper.classes()).toContain('sapMVarMngmt')
    expect(wrapper.find('.sapUiHLayout.sapMVarMngmtLayout').exists()).toBe(true)
    expect(wrapper.find('.sapMVarMngmtTitle.sapMTitle').text()).toBe('My View')
    expect(wrapper.find('.sapMVarMngmtModified').isVisible()).toBe(true)
    expect(visibleText(wrapper.find('button.sapMVarMngmtClickable'))).toBe('')
    expect(wrapper.find('button.sapMVarMngmtClickable').attributes('aria-haspopup')).toBe('dialog')
    expect(api.getMetadata()).toBe(ui5VariantManagementMetadata)
    expect(api.isA(['sap.m.VariantManagement', 'sap.ui.core.Control'])).toBe(true)
    expect(api.getCurrentVariantKey()).toBe('personal')
    expect(api.getSelectedVariantText('personal')).toBe('My View')
    expect(api.getSelectedVariantText(undefined as unknown as string)).toBe('')
  })

  it('supports inherited visible and tooltip properties through Vue and the SAP-shaped API', async () => {
    const wrapper = mount(Ui5VariantManagement, { props: { id: 'inherited-properties', visible: false } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi

    expect(api.getVisible()).toBe(false)
    expect(api.getDomRef()?.classList.contains('sapUiHiddenPlaceholder')).toBe(true)

    api.setVisible(true).setTooltip('Variant views')
    await flushPromises()

    expect(api.getVisible()).toBe(true)
    expect(api.getTooltip()).toBe('Variant views')
    expect(api.getDomRef()?.id).toBe('inherited-properties')
    expect(api.getDomRef()?.getAttribute('title')).toBe('Variant views')
    expect(wrapper.emitted('update:visible')).toEqual([[true]])
    expect(wrapper.emitted('update:tooltip')).toEqual([['Variant views']])
    wrapper.unmount()
  })

  it('implements inherited Control field groups and validation events', () => {
    const wrapper = mount(Ui5VariantManagement, { props: { id: 'field-group-variant', fieldGroupIds: ['general', 'address'] } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi
    const root = wrapper.get('#field-group-variant').element as HTMLElement

    expect(api.getFieldGroupIds()).toEqual(['general', 'address'])
    expect(api.getProperty('fieldGroupIds')).toEqual(['general', 'address'])
    expect(api.checkFieldGroupIds()).toBe(true)
    expect(api.checkFieldGroupIds('general,address')).toBe(true)
    expect(root.dataset.ui5FieldGroupIds).toBe('general,address')
    api.setProperty('fieldGroupIds', ['profile'])
    expect(api.getFieldGroupIds()).toEqual(['profile'])
    expect(wrapper.emitted('update:fieldGroupIds')).toEqual([[['profile']]])

    api.setFieldGroupIds(['general', 'address'])
    expect(api.getFieldGroupIds()).toEqual(['general', 'address'])
    const validateListener = { source: 'application' }
    const validateData = { reason: 'programmatic' }
    // A function expression is required here to assert OpenUI5's listener `this` binding.
    // eslint-disable-next-line prefer-arrow-callback
    const validateHandler = vi.fn(function (this: unknown, validateEvent: Ui5VariantManagementValidateFieldGroupEvent, eventData?: unknown) {
      expect(validateEvent.getId()).toBe('validateFieldGroup')
      expect(validateEvent.getParameter('fieldGroupIds')).toEqual(['general'])
      expect(validateEvent.isDefaultPrevented()).toBe(false)
      expect(eventData).toBe(validateData)
    })
    api.attachValidateFieldGroup(validateData, validateHandler, validateListener)
    api.fireValidateFieldGroup({ fieldGroupIds: ['general'] })
    const event = wrapper.emitted('validateFieldGroup')?.[0]?.[0] as Ui5VariantManagementValidateFieldGroupEvent
    expect(event.type).toBe('validateFieldGroup')
    expect(event.getSource().getId()).toBe('field-group-variant')
    expect(event.parameters.fieldGroupIds).toEqual(['general'])
    expect(validateHandler).toHaveBeenCalledTimes(1)
    expect(validateHandler.mock.contexts[0]).toBe(validateListener)
    expect(api.detachValidateFieldGroup(validateHandler, validateListener)).toHaveProperty('fireSelect')

    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    expect(wrapper.emitted('validateFieldGroup')?.[1]?.[0]).toMatchObject({ parameters: { fieldGroupIds: ['general', 'address'] } })

    const outsideGroup = document.createElement('button')
    outsideGroup.dataset.ui5FieldGroupIds = 'address'
    document.body.append(outsideGroup)
    root.dispatchEvent(new FocusEvent('focusout', { relatedTarget: outsideGroup, bubbles: true }))
    expect(wrapper.emitted('validateFieldGroup')?.[2]?.[0]).toMatchObject({ parameters: { fieldGroupIds: ['general'] } })
    outsideGroup.remove()
    wrapper.unmount()
  })

  it('supports inherited layoutData and generic aggregation lifecycle APIs', async () => {
    const initialLayoutData = { id: 'initial-layout-data' }
    const imperativeLayoutData = { id: 'imperative-layout-data' }
    const parentLayoutData = { id: 'parent-layout-data' }
    const tooltip = { getText: () => 'Tooltip object text' }
    const wrapper = mount(Ui5VariantManagement, {
      props: { items, selectedKey: 'personal', layoutData: initialLayoutData },
    })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi

    expect(api.getLayoutData()).toBe(initialLayoutData)
    expect(api.getAggregation('layoutData')).toBe(initialLayoutData)
    expect(api.setAggregation('layoutData', imperativeLayoutData).getLayoutData()).toBe(imperativeLayoutData)
    expect(wrapper.emitted('update:layoutData')).toEqual([[imperativeLayoutData]])
    await wrapper.setProps({ layoutData: parentLayoutData })
    expect(api.getAggregation('layoutData')).toBe(parentLayoutData)
    api.destroyLayoutData()
    expect(api.getLayoutData()).toBeNull()

    api.setAggregation('tooltip', tooltip)
    expect(api.getTooltip_AsString()).toBeUndefined()
    expect(api.getTooltip_Text()).toBe('Tooltip object text')
    expect(api.getAggregation('tooltip')).toBe(tooltip)
    api.destroyAggregation('tooltip')
    expect(api.getTooltip()).toBeNull()

    const replacementItems = [{ key: 'replacement', title: 'Replacement' }]
    api.setAggregation('items', replacementItems)
    expect(api.getAggregation('items')).toEqual(replacementItems)
    expect(api.getSelectedKey()).toBe('')
    expect(api.destroyAggregation('items').getItems()).toEqual([])
    expect(wrapper.emitted('update:items')?.at(-1)).toEqual([[]])
    wrapper.unmount()
  })

  it('implements inherited Control busy properties, delay, focus and blocked overlay', async () => {
    vi.useFakeTimers()
    const wrapper = mount(Ui5VariantManagement, {
      attachTo: document.body,
      props: { id: 'busy-variant-management', busy: true, busyIndicatorDelay: 100 },
    })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi
    try {
      await wrapper.vm.$nextTick()
      const root = document.querySelector<HTMLElement>('#busy-variant-management')!
      expect(api.isBusy()).toBe(true)
      expect(api.getBusy()).toBe(true)
      expect(api.getBusyIndicatorDelay()).toBe(100)
      expect(api.getBusyIndicatorSize()).toBe('Medium')
      expect(api.getMetadata().getProperty('busy')?.defaultValue).toBe(false)
      expect(api.getMetadata().getProperty('busyIndicatorDelay')?.defaultValue).toBe(1000)
      expect(document.querySelector('#busy-variant-management-busyIndicator')).toBeNull()

      await vi.advanceTimersByTimeAsync(99)
      expect(document.querySelector('#busy-variant-management-busyIndicator')).toBeNull()
      await vi.advanceTimersByTimeAsync(1)
      await wrapper.vm.$nextTick()
      const indicator = document.querySelector<HTMLElement>('#busy-variant-management-busyIndicator')
      expect(indicator).not.toBeNull()
      expect(indicator?.getAttribute('role')).toBe('progressbar')
      expect(root.getAttribute('aria-busy')).toBe('true')
      expect(root.classList.contains('sapUiLocalBusy')).toBe(true)
      expect(root.querySelector('.sapMVarMngmtLayout')?.hasAttribute('inert')).toBe(true)
      expect(api.getFocusDomRef()).toBe(root.querySelector('.sapMVarMngmt button'))

      api.setBusyIndicatorSize('Large')
      await wrapper.vm.$nextTick()
      expect(document.querySelector('#busy-variant-management-busyIndicator')?.classList.contains('sapUiLocalBusyIndicatorSizeBig')).toBe(true)
      api.setBusy(false)
      await wrapper.vm.$nextTick()
      expect(api.isBusy()).toBe(false)
      expect(document.querySelector('#busy-variant-management-busyIndicator')).toBeNull()
      expect(root.hasAttribute('aria-busy')).toBe(false)
      expect(api.getFocusDomRef()).toBe(root.querySelector('.sapMVarMngmt button'))

      api.setBlocked(true)
      await wrapper.vm.$nextTick()
      expect(api.getBlocked()).toBe(true)
      expect(root.querySelector('#busy-variant-management-blockedLayer')?.classList.contains('sapUiBlockLayerOnly')).toBe(true)
      api.setBlocked(false)
      await wrapper.vm.$nextTick()
      expect(root.querySelector('#busy-variant-management-blockedLayer')).toBeNull()
      expect(wrapper.emitted('update:busy')).toEqual([[false]])
      expect(wrapper.emitted('update:busyIndicatorSize')).toEqual([['Large']])
    }
    finally {
      wrapper.unmount()
      vi.useRealTimers()
    }
  })

  it('supports inherited Control style-class methods', async () => {
    const wrapper = mount(Ui5VariantManagement, { props: { id: 'style-class-variant', items, selectedKey: 'standard' } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi

    expect(api.addStyleClass('custom-variant').hasStyleClass('custom-variant')).toBe(true)
    await wrapper.vm.$nextTick()
    expect(api.hasStyleClass('custom-variant')).toBe(true)
    expect(api.getDomRef()?.classList.contains('custom-variant')).toBe(true)
    expect(api.toggleStyleClass('custom-variant').hasStyleClass('custom-variant')).toBe(false)
    expect(api.hasStyleClass('custom-variant')).toBe(false)
    expect(api.toggleStyleClass('forced-variant', true).hasStyleClass('forced-variant')).toBe(true)
    expect(api.removeStyleClass('forced-variant').hasStyleClass('forced-variant')).toBe(false)
    wrapper.unmount()
  })

  it('supports inherited Element interface, lifecycle, tracing and text-selection APIs', async () => {
    const wrapper = mount(Ui5VariantManagement, { props: { id: 'variant-element-api' } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi

    expect(api.getInterface().getId()).toBe('variant-element-api')
    expect(api.isDestroyed()).toBe(false)
    expect(api.toString()).toBe('Element sap.m.VariantManagement#variant-element-api')
    expect(api.allowTextSelection(true).getId()).toBe('variant-element-api')
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()?.classList.contains('sapUiSelectable')).toBe(true)
    expect(api.allowTextSelection(false).getId()).toBe('variant-element-api')
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()?.classList.contains('sapUiSelectable')).toBe(false)

    wrapper.unmount()
    expect(api.isDestroyed()).toBe(true)
  })

  it('exposes the inherited focus APIs through the variant trigger', async () => {
    const wrapper = mount(Ui5VariantManagement, { attachTo: document.body, props: { id: 'variant-focus-api', items } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi
    const focusDomRef = api.getFocusDomRef()

    expect(focusDomRef).not.toBeNull()
    expect(api.isFocusable()).toBe(true)
    expect(api.focus()).toBeUndefined()
    expect(document.activeElement).toBe(focusDomRef)

    const focus = vi.spyOn(focusDomRef!, 'focus')
    api.focus({ preventScroll: true })
    expect(focus).toHaveBeenCalledWith({ preventScroll: true })
    api.setBlocked(true)
    expect(api.isFocusable()).toBe(false)
    expect(api.focus()).toBeUndefined()
    expect(focus).toHaveBeenCalledTimes(2)
    wrapper.unmount()
  })

  it('matches inherited Element custom data getters, setters and DOM attributes', async () => {
    const wrapper = mount(Ui5VariantManagement, { attachTo: document.body, props: { id: 'variant-custom-data', items } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi

    expect(api.data('missing')).toBeNull()
    expect(api.data()).toEqual({})
    expect(api.data('appState', { active: true }).getId()).toBe('variant-custom-data')
    expect(api.data('appState')).toEqual({ active: true })
    expect(api.data({ owner: 'Vue', count: 2 }).getId()).toBe('variant-custom-data')
    expect(api.data()).toEqual({ appState: { active: true }, owner: 'Vue', count: 2 })

    api.data('trace-id', 'trace-42', true)
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()?.getAttribute('data-trace-id')).toBe('trace-42')
    expect(api.data('trace-id')).toBe('trace-42')

    api.data('trace-id', null)
    api.data('owner', null)
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()?.hasAttribute('data-trace-id')).toBe(false)
    expect(api.data()).toEqual({ appState: { active: true }, count: 2 })
    expect(() => api.data('bad:key', 'value', true)).toThrow(TypeError)
    expect(() => api.data('data-value', 42, true)).toThrow(TypeError)

    api.data(null)
    expect(api.data()).toEqual({})
    wrapper.unmount()
  })

  it('matches inherited Control label IDs and deprecated Element prop access', () => {
    const wrapper = mount(Ui5VariantManagement, { props: { id: 'variant-prop-api', items, selectedKey: 'standard' } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi
    const publicMethods = api.getMetadata().getAllPublicMethods()

    expect(api.getIdForLabel()).toBe('variant-prop-api')
    expect(publicMethods).toContain('prop')
    expect(publicMethods).toContain('getIdForLabel')
    expect(api.prop('selectedKey')).toBe('standard')
    expect(api.prop('popoverTitle', 'Saved views').getId()).toBe('variant-prop-api')
    expect(api.getPopoverTitle()).toBe('Saved views')
    wrapper.unmount()
  })

  it('matches inherited EventProvider listener overloads, once semantics, context, and default prevention', () => {
    const wrapper = mount(Ui5VariantManagement, { props: { id: 'variant-event-provider-api' } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi
    const listener = { name: 'listener context' }
    const data = { source: 'explicit data' }
    const calls: Array<{ context: unknown, event: Ui5VariantManagementManagedObjectEvent, data: unknown }> = []
    const handler = vi.fn(function (this: unknown, event: Ui5VariantManagementManagedObjectEvent, handlerData?: unknown) {
      calls.push({ context: this, event, data: handlerData })
      event.preventDefault()
    })

    expect(api.attachEventOnce('custom', data, handler, listener).getId()).toBe('variant-event-provider-api')
    expect(api.hasListeners('custom')).toBe(true)
    expect(api.fireEvent('custom', { value: 42 }, true)).toBe(false)
    expect(api.hasListeners('custom')).toBe(false)
    expect(calls).toHaveLength(1)
    expect(calls[0]).toMatchObject({ context: listener, data, event: { type: 'custom', parameters: { value: 42 } } })
    expect(calls[0]?.event.getSource().getId()).toBe(api.getId())
    expect(calls[0]?.event.getParameter('value')).toBe(42)
    expect(api.fireEvent('custom', true)).toBe(true)

    const removable = vi.fn()
    api.attachEvent('custom', removable, listener)
    expect(api.hasListeners('custom')).toBe(true)
    api.detachEvent('custom', removable, listener)
    expect(api.hasListeners('custom')).toBe(false)
    expect((api.fireEvent('custom') as Ui5VariantManagementPublicApi).getId()).toBe('variant-event-provider-api')
    expect(removable).not.toHaveBeenCalled()

    const removableOnce = vi.fn()
    api.attachEventOnce('custom', removableOnce, listener)
    api.detachEvent('custom', removableOnce, listener)
    expect(api.hasListeners('custom')).toBe(false)
    api.fireEvent('custom')
    expect(removableOnce).not.toHaveBeenCalled()

    const namedSaveHandler = vi.fn()
    const genericSaveHandler = vi.fn()
    api.attachSave(namedSaveHandler)
    api.attachEvent('save', genericSaveHandler)
    expect(api.hasListeners('save')).toBe(true)
    api.fireSave({ name: 'Current view', overwrite: false })
    expect(namedSaveHandler).toHaveBeenCalledOnce()
    expect(genericSaveHandler).toHaveBeenCalledOnce()
    api.detachEvent('save', namedSaveHandler)
    expect(api.hasListeners('save')).toBe(true)
    api.fireSave({ name: 'Current view', overwrite: false })
    expect(namedSaveHandler).toHaveBeenCalledOnce()
    expect(genericSaveHandler).toHaveBeenCalledTimes(2)
    wrapper.unmount()
  })

  it('bubbles inherited ManagedObject events to the Vue parent and stops when canceled', () => {
    const parentApi = {
      fireEvent: vi.fn((eventId: string) => eventId === 'prevent' ? false : undefined),
      getParent: () => null,
    }
    const wrapper = mount(defineComponent({
      setup(_, { expose }) {
        expose(parentApi)
        return () => h(Ui5VariantManagement, { id: 'variant-event-bubble' })
      },
    }))
    const api = wrapper.findComponent(Ui5VariantManagement).vm as unknown as Ui5VariantManagementPublicApi
    const stopPropagation = vi.fn((event: Ui5VariantManagementManagedObjectEvent) => event.cancelBubble())

    expect(typeof (api.getParent() as typeof parentApi).fireEvent).toBe('function')
    api.fireEvent('bubble', { value: 1 }, true, true)
    expect(parentApi.fireEvent).toHaveBeenCalledWith('bubble', { value: 1 }, true, true)

    api.attachEvent('stop', stopPropagation)
    api.fireEvent('stop', { value: 2 }, true, true)
    expect(stopPropagation).toHaveBeenCalledOnce()
    expect(parentApi.fireEvent).toHaveBeenCalledOnce()

    expect(api.fireEvent('prevent', { value: 3 }, true, true)).toBe(false)
    expect(parentApi.fireEvent).toHaveBeenCalledTimes(2)
    wrapper.unmount()
  })

  it('opens the view list and selects a variant with a UI5-shaped event', async () => {
    const wrapper = mount(Ui5VariantManagement, { props: { items, selectedKey: 'standard' } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi
    await wrapper.find('button').trigger('click')
    await flushPromises()

    expect(api.isOpen()).toBe(true)
    expect(document.body.querySelectorAll('[role="option"]')).toHaveLength(2)
    const option = [...document.body.querySelectorAll<HTMLElement>('[role="option"]')].find(button => button.textContent?.includes('My View'))!
    option.click()
    await flushPromises()

    expect(api.getSelectedKey()).toBe('personal')
    expect(api.isOpen()).toBe(false)
    expect(wrapper.emitted('update:selectedKey')).toEqual([['personal']])
    expect(wrapper.emitted('select')?.[0]?.[0]).toMatchObject({ parameters: { key: 'personal' } })
    api.open()
    await flushPromises()
    const currentOption = [...document.body.querySelectorAll<HTMLElement>('[role="option"]')].find(button => button.textContent?.includes('My View'))!
    currentOption.click()
    await flushPromises()
    expect(wrapper.emitted('select')).toHaveLength(2)
  })

  it('opens Manage Views from the variants popover action', async () => {
    const wrapper = mount(Ui5VariantManagement, { props: { items } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi
    api.open()
    await flushPromises()

    const manageButton = [...document.body.querySelectorAll<HTMLButtonElement>('.sapMVarMngmtFooter button')]
      .find(button => button.textContent?.trim() === 'Manage')
    expect(manageButton).toBeDefined()
    manageButton!.click()
    await flushPromises()

    expect(document.body.querySelector('.sapMVarMngmtManageDialog.sapMDialogOpen')).not.toBeNull()
    expect(document.body.querySelector('.sapMVarMngmtPopoverOpen')).toBeNull()
    wrapper.unmount()
  })

  it('focuses the selected view on open and restores focus to the trigger on close', async () => {
    const wrapper = mount(Ui5VariantManagement, { attachTo: document.body, props: { items, selectedKey: 'personal' } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi
    const trigger = wrapper.get('button.sapMBtn').element

    api.open()
    await flushPromises()
    expect(document.activeElement?.getAttribute('role')).toBe('option')
    expect(document.activeElement?.textContent).toContain('My View')

    api.close()
    await flushPromises()
    expect(document.activeElement).toBe(trigger)
    wrapper.unmount()
  })

  it('renders the OpenUI5 SelectList structure and supports arrow and Enter navigation', async () => {
    const wrapper = mount(Ui5VariantManagement, { attachTo: document.body, props: { items, selectedKey: 'standard' } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi
    api.open()
    await flushPromises()

    const list = document.body.querySelector<HTMLUListElement>('.sapMVarMngmtPopover .sapMSelectList')!
    const options = [...list.querySelectorAll<HTMLElement>('[role="option"]')]
    expect(list.tagName).toBe('UL')
    expect(list.getAttribute('role')).toBe('listbox')
    expect(options).toHaveLength(2)
    expect(options[0]?.classList.contains('sapMSelectListItemBaseSelected')).toBe(true)
    expect(options[0]?.getAttribute('aria-selected')).toBe('true')
    expect(options[1]?.getAttribute('aria-posinset')).toBe('2')

    options[0]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
    expect(document.activeElement).toBe(options[1])
    options[1]!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    await flushPromises()
    expect(api.getSelectedKey()).toBe('personal')
    expect(api.isOpen()).toBe(false)
    wrapper.unmount()
  })

  it('uses one tab stop and native Home/End/Page navigation without changing the selected view', async () => {
    const manyItems = Array.from({ length: 24 }, (_, index) => ({ key: `view-${index}`, title: `View ${index}`, favorite: true }))
    const wrapper = mount(Ui5VariantManagement, { attachTo: document.body, props: { items: manyItems, selectedKey: 'view-3' } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi
    api.open()
    await flushPromises()
    const list = document.body.querySelector<HTMLElement>('.sapMVarMngmtPopover [role="listbox"]')!
    const options = [...list.querySelectorAll<HTMLElement>('[role="option"]')]
    const navigate = async (key: string, index: number) => {
      document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
      await flushPromises()
      expect(document.activeElement).toBe(options[index])
      expect(options.filter(option => option.tabIndex === 0)).toEqual([options[index]])
      expect(api.getSelectedKey()).toBe('view-3')
    }
    expect(document.activeElement).toBe(options[3])
    await navigate('PageDown', 13)
    await navigate('PageUp', 3)
    await navigate('End', 23)
    await navigate('ArrowDown', 23)
    await navigate('Home', 0)
    await navigate('ArrowUp', 0)
    wrapper.unmount()
  })

  it('aligns initial selection styling, ARIA and focus when no selected key is supplied', async () => {
    const wrapper = mount(Ui5VariantManagement, { attachTo: document.body, props: { items } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi
    api.open()
    await flushPromises()
    const selected = document.body.querySelector<HTMLElement>('.sapMVarMngmtPopover [aria-selected="true"]')!
    expect(selected.textContent).toContain('Standard')
    expect(selected.classList.contains('sapMSelectListItemBaseSelected')).toBe(true)
    expect(document.activeElement).toBe(selected)
    wrapper.unmount()
  })

  it.each(['Win32', 'MacIntel'])('saves from the popover with the platform shortcut on %s and rejects extra modifiers', async (platform) => {
    const platformGetter = vi.spyOn(navigator, 'platform', 'get').mockReturnValue(platform)
    const wrapper = mount(Ui5VariantManagement, { attachTo: document.body, props: { items, selectedKey: 'personal', modified: true } })
    try {
      const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi
      api.open()
      await flushPromises()
      const option = document.body.querySelector<HTMLElement>('.sapMVarMngmtPopover [role="option"]')!
      const modifiers = platform === 'MacIntel' ? { metaKey: true } : { ctrlKey: true }
      const ignored = new KeyboardEvent('keydown', { key: 's', ...modifiers, shiftKey: true, bubbles: true, cancelable: true })
      option.dispatchEvent(ignored)
      expect(ignored.defaultPrevented).toBe(false)
      expect(wrapper.emitted('save')).toBeUndefined()
      const save = new KeyboardEvent('keydown', { key: 's', ...modifiers, bubbles: true, cancelable: true })
      option.dispatchEvent(save)
      expect(save.defaultPrevented).toBe(true)
      expect(wrapper.emitted('save')?.[0]?.[0]).toMatchObject({ parameters: { key: 'personal', overwrite: true } })
      expect(api.isOpen()).toBe(false)
    }
    finally {
      wrapper.unmount()
      platformGetter.mockRestore()
    }
  })

  it('keeps the browser Save shortcut when the control has no visible enabled Save button', async () => {
    const wrapper = mount(Ui5VariantManagement, { attachTo: document.body, props: { items, selectedKey: 'personal', modified: true, showFooter: false } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi
    api.open()
    await flushPromises()
    const event = new KeyboardEvent('keydown', { key: 's', ctrlKey: true, metaKey: true, bubbles: true, cancelable: true })
    document.body.querySelector('.sapMVarMngmtPopover [role="option"]')!.dispatchEvent(event)
    expect(event.defaultPrevented).toBe(false)
    expect(wrapper.emitted('save')).toBeUndefined()
    wrapper.unmount()
  })

  it('submits Save As from the name input and preserves validation on Enter', async () => {
    const wrapper = mount(Ui5VariantManagement, { attachTo: document.body, props: { id: 'variant-enter-save', items } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi
    api.openSaveAsDialog()
    await flushPromises()
    const input = document.getElementById('variant-enter-save-save-as-name-inner') as HTMLInputElement
    input.value = 'Standard'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    await flushPromises()
    expect(wrapper.emitted('save')).toBeUndefined()
    expect(document.activeElement).toBe(input)
    input.value = 'New view'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    await flushPromises()
    expect(wrapper.emitted('save')?.[0]?.[0]).toMatchObject({ parameters: { name: 'New view', overwrite: false } })
    wrapper.unmount()
  })

  it('focuses Manage search and saves with Ctrl/Command+Enter through the normal validation path', async () => {
    const wrapper = mount(Ui5VariantManagement, { attachTo: document.body, props: { id: 'variant-manage-keys', items } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi
    api.openManagementDialog()
    await flushPromises()
    const search = document.getElementById('variant-manage-keys-manage-search-I')!
    expect(document.activeElement).toBe(search)
    const event = new KeyboardEvent('keydown', { key: 'Enter', ctrlKey: true, metaKey: true, bubbles: true, cancelable: true })
    search.dispatchEvent(event)
    await flushPromises()
    expect(event.defaultPrevented).toBe(true)
    expect(wrapper.emitted('manage')).toHaveLength(1)
    expect(document.querySelector('.sapMVarMngmtManageDialog.sapMDialogOpen')).toBeNull()
    wrapper.unmount()
  })

  it('opens from the variant title as in sap.m.VariantManagement', async () => {
    const wrapper = mount(Ui5VariantManagement, { props: { items, selectedKey: 'standard' } })
    const title = wrapper.find('.sapMVarMngmtTitle')
    await title.trigger('click')
    await flushPromises()

    expect((wrapper.vm as unknown as Ui5VariantManagementPublicApi).isOpen()).toBe(true)
    await title.trigger('click')
    await flushPromises()
    expect((wrapper.vm as unknown as Ui5VariantManagementPublicApi).isOpen()).toBe(false)
    wrapper.unmount()
  })

  it('opens the empty variant list and renders its no-data state', async () => {
    const wrapper = mount(Ui5VariantManagement, { props: { items: [] } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi
    api.open()
    await flushPromises()

    expect(api.isOpen()).toBe(true)
    expect(document.body.querySelector('.sapMVarMngmtNoVariants')?.textContent).toContain('No views available')
    expect(document.body.querySelectorAll('[role="option"]')).toHaveLength(0)
    api.close()
    wrapper.unmount()
  })

  it('matches SAP favorite filtering and only offers overwrite for a changeable current variant', async () => {
    const wrapper = mount(Ui5VariantManagement, {
      attachTo: document.body,
      props: {
        items: [
          { key: 'standard', title: 'Standard', favorite: true },
          { key: 'personal', title: 'My View', favorite: true },
          { key: 'other', title: 'Other View', favorite: false },
          { key: 'hidden', title: 'Hidden View', favorite: true, visible: false },
        ],
        selectedKey: 'personal',
        modified: true,
      },
    })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi
    api.open()
    await flushPromises()

    const options = [...document.body.querySelectorAll<HTMLElement>('[role="option"]')]
    expect(options.map(option => option.textContent?.trim())).toEqual(['Standard', 'My View'])
    expect(document.body.querySelector('.sapMVarMngmtDefault')).toBeNull()
    expect(document.body.querySelector('.sapMVarMngmtFavorite')).toBeNull()
    const actionButtons = [...document.body.querySelectorAll<HTMLButtonElement>('.sapMVarMngmtFooter button')]
    expect(actionButtons.map(button => button.textContent?.trim())).toEqual(['Save As', 'Manage'])
    expect(actionButtons[0]?.querySelector('.sapMBtnEmphasized')).not.toBeNull()

    api.close()
    await wrapper.setProps({ supportFavorites: false })
    api.open()
    await flushPromises()
    expect([...document.body.querySelectorAll<HTMLElement>('[role="option"]')].map(option => option.textContent?.trim())).toEqual(['Standard', 'My View', 'Other View'])
    wrapper.unmount()
  })

  it('shows the variant search subheader only when more than nine variants are listed', async () => {
    const manyItems = Array.from({ length: 10 }, (_value, index) => ({ key: `view-${index}`, title: `View ${index}`, favorite: true }))
    const wrapper = mount(Ui5VariantManagement, { attachTo: document.body, props: { items: manyItems } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi
    api.open()
    await flushPromises()

    expect(document.body.querySelector('.sapMVarMngmtPopover .sapMSF')).not.toBeNull()
    expect(document.body.querySelectorAll('[role="option"]')).toHaveLength(10)
    wrapper.unmount()
  })

  it('reapplies the same variant by default and honors the same-item selection strategy', () => {
    const wrapper = mount(Ui5VariantManagement, { props: { items, selectedKey: 'standard' } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi

    api.setCurrentVariantKey('standard')
    expect(wrapper.emitted('select')).toHaveLength(1)
    expect(wrapper.emitted('select')?.[0]?.[0]).toMatchObject({ parameters: { key: 'standard' } })

    api.setProperty('_selectStategyForSameItem', false)
    api.setCurrentVariantKey('standard')
    expect(wrapper.emitted('select')).toHaveLength(1)
    api.setCurrentVariantKey('personal')
    expect(wrapper.emitted('select')).toHaveLength(2)
    wrapper.unmount()
  })

  it('matches SAP setter return values and logs attempts to select an unknown variant', () => {
    const wrapper = mount(Ui5VariantManagement, { props: { items, selectedKey: 'standard' } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})

    expect(api.setCurrentVariantKey('personal')).toBeUndefined()
    expect(api.setStandardVariantKey('personal')).toBeUndefined()
    api.setCurrentVariantKey('missing')

    expect(api.getSelectedKey()).toBe('personal')
    expect(wrapper.emitted('select')).toHaveLength(1)
    expect(error).toHaveBeenCalledWith('setCurrentVariantKey called with unknown key:\'missing\'')
    error.mockRestore()
    wrapper.unmount()
  })

  it('opens the view list with the SAP keyboard shortcuts', async () => {
    const wrapper = mount(Ui5VariantManagement, { props: { items, selectedKey: 'standard' } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi
    const title = wrapper.get('.sapMVarMngmtTitle').element
    const dispatchKeyup = (target: Element, key: string, altKey = false) => {
      const event = new KeyboardEvent('keyup', { key, altKey, bubbles: true, cancelable: true })
      target.dispatchEvent(event)
      return event
    }

    expect(dispatchKeyup(title, 'F4').defaultPrevented).toBe(false)
    await flushPromises()
    expect(api.isOpen()).toBe(true)
    api.close()
    await flushPromises()

    dispatchKeyup(title, ' ', true)
    await flushPromises()
    expect(api.isOpen()).toBe(true)
    api.close()
    await flushPromises()

    dispatchKeyup(wrapper.element, 'ArrowDown', true)
    await flushPromises()
    expect(api.isOpen()).toBe(true)
    api.close()
    await flushPromises()

    dispatchKeyup(wrapper.element, 'ArrowUp', true)
    await flushPromises()
    expect(api.isOpen()).toBe(true)
    wrapper.unmount()
  })

  it('opens SAP error content instead of the variants list when loading failed', async () => {
    const wrapper = mount(Ui5VariantManagement, {
      attachTo: document.body,
      props: { id: 'variant-load-error', items, inErrorState: true, popoverTitle: 'Views' },
    })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi
    api.open()
    await flushPromises()

    const popover = document.body.querySelector<HTMLElement>('#variant-load-error-popover')!
    expect(api.isOpen()).toBe(true)
    expect(popover.querySelector('.sapMVarMngmtErrorPopover')).not.toBeNull()
    expect(popover.querySelector('[role="listbox"]')).toBeNull()
    expect(popover.textContent).toContain('Unable to load the data.')
    expect(popover.textContent).toContain('not connected to the Internet')
    expect(popover.querySelector('.sapMVarMngmtFooter')).toBeNull()
    wrapper.unmount()
  })

  it('exposes the standard variant and toolbar overflow contract', () => {
    const wrapper = mount(Ui5VariantManagement, { props: { items, selectedKey: 'standard' } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi

    expect(api.getStandardVariantKey()).toBe('standard')
    expect(api.getOverflowToolbarConfig()).toEqual({ canOverflow: false, invalidationEvents: ['save', 'manage', 'select'] })
    api.setStandardVariantKey('personal')
    expect(api.getStandardVariantKey()).toBe('personal')
    expect(api.getProperty('_standardKey')).toBe('personal')
    wrapper.unmount()
  })

  it('implements generated attach, detach and fire methods for every public event', () => {
    const wrapper = mount(Ui5VariantManagement, { props: { items } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi
    const missingMetadataMethods = ui5VariantManagementMetadata.getPublicMethods().filter(method => typeof (api as unknown as Record<string, unknown>)[method] !== 'function')
    const listener = { source: 'application' }
    const data = { requestId: 42 }
    // A function expression is required here to assert OpenUI5's listener `this` binding.
    // eslint-disable-next-line prefer-arrow-callback
    const handler = vi.fn(function (this: unknown, event: Ui5VariantManagementEvent, eventData?: unknown) {
      expect(event.getId()).toBe('select')
      expect(event.getParameter('key')).toBe('personal')
      expect(event.getSource().getId()).toBe(api.getId())
      expect(event.isDefaultPrevented()).toBe(false)
      event.preventDefault()
      expect(event.isDefaultPrevented()).toBe(true)
      expect(eventData).toBe(data)
    })

    expect(api.attachSelect(data, handler, listener)).toHaveProperty('fireSelect')
    expect(api.setCurrentVariantKey('personal')).toBeUndefined()
    expect(handler).toHaveBeenCalledTimes(1)
    expect(handler.mock.contexts[0]).toBe(listener)
    expect(wrapper.emitted('select')?.[0]?.[0]).toMatchObject({ parameters: { key: 'personal' } })

    expect(api.detachSelect(handler, listener)).toHaveProperty('fireSelect')
    api.fireSelect({ key: 'standard' })
    expect(handler).toHaveBeenCalledTimes(1)

    const saveHandler = vi.fn()
    const manageHandler = vi.fn()
    const manageCancelHandler = vi.fn()
    api.attachSave(saveHandler)
    api.attachManage(manageHandler)
    api.attachManageCancel(manageCancelHandler)
    api.fireSave({ name: 'Saved view', overwrite: false })
    api.fireManage({ deleted: ['old'] })
    api.fireManageCancel()
    expect(saveHandler.mock.calls[0]?.[0]?.getParameters()).toMatchObject({ name: 'Saved view', overwrite: false })
    expect(manageHandler.mock.calls[0]?.[0]?.getParameter('deleted')).toEqual(['old'])
    expect(manageCancelHandler.mock.calls[0]?.[0]?.getId()).toBe('manageCancel')

    const defaultListenerHandler = vi.fn()
    api.attachCancel(defaultListenerHandler)
    expect(api.fireCancel()).toHaveProperty('fireSelect')
    expect(defaultListenerHandler).toHaveBeenCalledTimes(1)
    expect(api.detachCancel(defaultListenerHandler)).toHaveProperty('fireSelect')
    api.fireCancel()
    expect(defaultListenerHandler).toHaveBeenCalledTimes(1)

    for (const method of [
      'attachSave',
      'detachSave',
      'fireSave',
      'attachCancel',
      'detachCancel',
      'fireCancel',
      'attachManageCancel',
      'detachManageCancel',
      'fireManageCancel',
      'attachManage',
      'detachManage',
      'fireManage',
      'attachSelect',
      'detachSelect',
      'fireSelect',
    ]) {
      expect(typeof (api as unknown as Record<string, unknown>)[method]).toBe('function')
    }
    expect(missingMetadataMethods).toEqual([])

    wrapper.unmount()
  })

  it('disables variant interaction in design mode', async () => {
    const wrapper = mount(Ui5VariantManagement, { props: { items, selectedKey: 'standard' } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi
    const trigger = wrapper.get('.sapMVarMngmt .sapMBtn')

    expect(api.getDesignMode()).toBe(false)
    api.setDesignMode(true)
    await flushPromises()
    expect(api.getDesignMode()).toBe(true)
    expect(trigger.attributes('disabled')).toBeDefined()
    await trigger.trigger('keyup', { key: 'F4' })
    await wrapper.get('.sapMVarMngmtLayout').trigger('click')
    await flushPromises()
    expect(api.isOpen()).toBe(false)

    api.setHasNoData(true)
    api.setDesignMode(false)
    await flushPromises()
    expect(trigger.attributes('disabled')).toBeUndefined()
    expect(api.getDesignMode()).toBe(false)
    wrapper.unmount()
  })

  it('resets field groups when the SAP property setter receives undefined', () => {
    const wrapper = mount(Ui5VariantManagement, { props: { fieldGroupIds: ['group-a'], items } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi

    expect(api.setFieldGroupIds(undefined).getFieldGroupIds()).toEqual([])
    expect(api.checkFieldGroupIds()).toBe(false)
    wrapper.unmount()
  })

  it('applies generic property changes to the live control and validates values', async () => {
    const wrapper = mount(Ui5VariantManagement, { props: { items, selectedKey: 'personal' } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi

    api.setProperty('_showAsText', true)
    api.setProperty('supportDefault', false)
    api.setProperty('maxWidth', '40rem')
    await wrapper.vm.$nextTick()
    expect(api.getProperty('_showAsText')).toBe(true)
    expect(api.getProperty('supportDefault')).toBe(false)
    expect(wrapper.find('.sapMVarMngmtTitle.sapMText').text()).toBe('My View')
    expect(wrapper.find('.sapMVarMngmtTitle.sapMTitle').exists()).toBe(false)
    expect((wrapper.element as HTMLElement).style.maxWidth).toBe('40rem')
    expect(wrapper.emitted('update:_showAsText')).toEqual([[true]])
    expect(wrapper.emitted('update:supportDefault')).toEqual([[false]])

    api.open()
    await flushPromises()
    expect(document.body.querySelector('.sapMVarMngmtDefault')).toBeNull()
    api.close()
    await flushPromises()

    await wrapper.setProps({ maxWidth: '50rem' })
    expect((wrapper.element as HTMLElement).style.maxWidth).toBe('50rem')
    expect(() => api.setProperty('maxWidth', 'largest')).toThrow('valid sap.ui.core.CSSSize')
    expect(() => api.setProperty('supportDefault', 'false')).toThrow('must be a boolean')
    wrapper.unmount()
  })

  it('exposes generated property accessors and SAP title and helper methods', async () => {
    const wrapper = mount(Ui5VariantManagement, { props: { items, selectedKey: 'personal' } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi

    expect(api.getSupportDefault()).toBe(true)
    expect(api.getTitle()?.getText?.()).toBe('My View')
    expect(api.setSupportDefault(false).getSupportDefault()).toBe(false)
    expect(api.setPopoverTitle('Saved Views').getPopoverTitle()).toBe('Saved Views')
    api.setShowFooter(false)
    expect(api.getShowFooter()).toBe(false)
    api.setShowAsText(true)
    expect(api.getShowAsText()).toBe(true)
    expect(api.getTitle()?.getText?.()).toBe('My View')
    api.setDisplayTextForExecuteOnSelectionForStandardVariant('Apply on select')
    expect(api.getDisplayTextForExecuteOnSelectionForStandardVariant()).toBe('Apply on select')
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapMVarMngmtTitle.sapMText').exists()).toBe(true)
    api.refreshTitle()
    wrapper.unmount()
  })

  it('refreshes the selected title after an externally mutated item is invalidated', async () => {
    const externalItem = { key: 'personal', title: 'My View' }
    const wrapper = mount(Ui5VariantManagement, { props: { items: [externalItem], selectedKey: 'personal' } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi

    expect(wrapper.find('.sapMVarMngmtTitle').text()).toBe('My View')
    externalItem.title = 'Renamed outside the model'
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapMVarMngmtTitle').text()).toBe('My View')

    api.refreshTitle()
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapMVarMngmtTitle').text()).toBe('Renamed outside the model')
    expect(api.getTitle()?.getText?.()).toBe('Renamed outside the model')
    wrapper.unmount()
  })

  it('creates and destroys the managed dialog through the SAP API', () => {
    const wrapper = mount(Ui5VariantManagement, { props: { items, selectedKey: 'standard' } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi

    expect(api.getManageDialog()).toBeNull()
    expect(api.openManagementDialog()).toBeUndefined()
    expect(api.getManageDialog()?.getMetadata().getName()).toBe('sap.m.Dialog')
    expect(api.destroyManageDialog()).toBeUndefined()
    expect(api.getManageDialog()).toBeNull()
    expect(api.isOpen()).toBe(false)
    wrapper.unmount()
  })

  it('applies SAP style-class arguments to Save As and Manage Views and recreates management dialog on demand', async () => {
    const wrapper = mount(Ui5VariantManagement, { attachTo: document.body, props: { id: 'variant-style-api', items } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi

    expect(api.openSaveAsDialog('key-user-save-as')).toBeUndefined()
    await flushPromises()
    expect(document.querySelector('#variant-style-api-save-as-dialog')?.classList).toContain('key-user-save-as')
    expect(document.querySelector('#variant-style-api-save-as-dialog')?.textContent).not.toContain('Public')

    expect(api.openManagementDialog(false, 'key-user-manage')).toBeUndefined()
    await wrapper.vm.$nextTick()
    const firstManageDialog = api.getManageDialog()
    expect(document.querySelector('#variant-style-api-manage-dialog')?.classList).toContain('key-user-manage')

    api.openManagementDialog(true)
    await wrapper.vm.$nextTick()
    expect(api.getManageDialog()).not.toBe(firstManageDialog)
    expect(document.querySelector('#variant-style-api-manage-dialog')?.classList).toContain('key-user-manage')
    wrapper.unmount()
  })

  it('can render the selected variant as sap.m.Text when requested', () => {
    const wrapper = mount(Ui5VariantManagement, { props: { items, selectedKey: 'personal', _showAsText: true } })

    expect(wrapper.find('.sapMVarMngmtTitle.sapMText').text()).toBe('My View')
    expect(wrapper.find('.sapMVarMngmtTitle.sapMTitle').exists()).toBe(false)
  })

  it('renders the selected variant as a title with a separate dropdown button', () => {
    const wrapper = mount(Ui5VariantManagement, { props: { items, selectedKey: 'personal' } })
    const layout = wrapper.find('.sapMVarMngmtLayout')

    expect(layout.find('.sapMVarMngmtTitle').text()).toBe('My View')
    expect(layout.find('.sapMVarMngmtTitle').element.tagName).not.toBe('BUTTON')
    expect(layout.find('button.sapMBtn').exists()).toBe(true)
  })

  it('supports managed item operations and property setters', async () => {
    const wrapper = mount(Ui5VariantManagement, { props: { items } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi
    const added = { key: 'other', title: 'Other' }
    api.setDefaultKey('personal').setModified(true).addItem(added)

    expect(api.getDefaultKey()).toBe('personal')
    expect(api.getModified()).toBe(true)
    expect(api.getItemByKey('other')).toEqual(added)
    expect(wrapper.emitted('update:defaultKey')).toEqual([['personal']])
    expect(wrapper.emitted('update:modified')).toEqual([[true]])
    expect(api.removeItem(added)).toEqual(added)
    expect(api.removeAllItems()).toEqual(items)
  })

  it('synchronizes controlled selected, default, modified and item props back into the rendered control', async () => {
    const wrapper = mount(Ui5VariantManagement, {
      props: { items, selectedKey: 'standard', defaultKey: 'standard', modified: false },
    })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi

    await wrapper.setProps({ selectedKey: 'personal', defaultKey: 'personal', modified: true })
    await flushPromises()

    expect(api.getSelectedKey()).toBe('personal')
    expect(api.getDefaultKey()).toBe('personal')
    expect(api.getModified()).toBe(true)
    expect(wrapper.find('.sapMVarMngmtTitle').text()).toBe('My View')

    const replacementItems = [{ key: 'shared', title: 'Shared View' }]
    await wrapper.setProps({ items: replacementItems, selectedKey: 'shared' })
    await flushPromises()

    expect(api.getItems()).toEqual(replacementItems)
    expect(api.getSelectedKey()).toBe('shared')
    expect(wrapper.find('.sapMVarMngmtTitle').text()).toBe('Shared View')
    wrapper.unmount()
  })

  it('implements the complete public items aggregation mutation API', () => {
    const initial = [{ key: 'main', title: 'Main' }, { key: 'secondary', title: 'Secondary' }]
    const wrapper = mount(Ui5VariantManagement, { props: { items: initial, selectedKey: 'main' } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi

    expect(api.getMetadata().getPublicMethods()).toContain('destroyItems')
    expect(api.indexOfItem(initial[0]!)).toBe(0)
    expect(api.indexOfItem({ key: 'missing' })).toBe(-1)
    expect(api.destroyItems().getItems()).toEqual([])
    expect(api.getItems()).toEqual([])
    expect(api.getSelectedKey()).toBe('')
    expect(wrapper.emitted('update:items')?.at(-1)).toEqual([[]])
    wrapper.unmount()
  })

  it('saves the selected variant with overwrite data and clears modified state', async () => {
    const wrapper = mount(Ui5VariantManagement, { props: { items, selectedKey: 'personal', defaultKey: 'personal', modified: true } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi
    api.open()
    await flushPromises()
    const saveButton = [...document.body.querySelectorAll<HTMLButtonElement>('button')].find(button => button.textContent?.trim() === 'Save')!
    saveButton.click()
    await wrapper.vm.$nextTick()

    expect(wrapper.emitted('save')?.[0]?.[0]).toMatchObject({ type: 'save' })
    expect((wrapper.emitted('save')?.[0]?.[0] as Ui5VariantManagementEvent).parameters).toEqual({
      name: 'My View',
      overwrite: true,
      key: 'personal',
      def: true,
    })
    expect(api.getModified()).toBe(false)
  })

  it('opens Save As and emits the entered data or cancel event', async () => {
    const wrapper = mount(Ui5VariantManagement, { props: { id: 'save-as-flags', items, selectedKey: 'personal' } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi
    const saveDialog = () => document.body.querySelector<HTMLElement>('#save-as-flags-save-as-dialog')!
    await wrapper.find('button').trigger('click')
    await flushPromises()
    const saveAsButton = [...document.body.querySelectorAll<HTMLButtonElement>('button')].find(button => button.textContent?.trim() === 'Save As')!
    saveAsButton.click()
    await wrapper.vm.$nextTick()
    await flushPromises()

    expect(saveDialog().classList).toContain('sapMVarMngmtSaveDialogWithPublic')
    const nameInput = saveDialog().querySelector<HTMLInputElement>('.sapMDialog input')!
    const nameLabel = saveDialog().querySelector('label')!
    expect(nameLabel.textContent).toBe('View')
    expect(nameLabel.classList.contains('sapMLabelShowColon')).toBe(false)
    expect(nameLabel.htmlFor).toBe(nameInput.id)
    expect(nameLabel.querySelector('.sapMLabelTextWrapper > bdi.sapUiSelectable')?.textContent).toBe('View')
    expect(saveDialog().querySelector('.sapMDialogTitle')?.classList).toContain('sapMBarChild')
    const saveAsCheckboxLabel = saveDialog().querySelector<HTMLElement>('.sapMVarMngmtSaveAsGrid .sapMCbLabel')!
    expect(getComputedStyle(saveAsCheckboxLabel).maxWidth).toBe('none')
    expect(getComputedStyle(saveAsCheckboxLabel).textOverflow).toBe('clip')
    expect(nameInput.value).toBe('My View')
    expect(document.activeElement).toBe(nameInput)
    expect(nameInput.selectionStart).toBe(0)
    expect(nameInput.selectionEnd).toBe(nameInput.value.length)
    expect([...saveDialog().querySelectorAll('.sapMVarMngmtSaveAsGrid .sapMCbLabel')].map(label => label.textContent?.trim())).toEqual(['Set as Default', 'Public', 'Apply Automatically'])
    nameInput.value = 'Quarterly'
    nameInput.dispatchEvent(new Event('input', { bubbles: true }))
    await wrapper.vm.$nextTick()
    for (const labelText of ['Set as Default', 'Apply Automatically', 'Public']) {
      const checkbox = [...saveDialog().querySelectorAll<HTMLElement>('.sapMCb')].find(element => element.textContent?.includes(labelText))!
      checkbox.click()
    }
    await wrapper.vm.$nextTick()
    const dialogSave = [...saveDialog().querySelectorAll<HTMLButtonElement>('.sapMDialog button')].find(button => button.textContent?.trim() === 'Save')!
    dialogSave.click()
    await wrapper.vm.$nextTick()
    await flushPromises()

    expect((wrapper.emitted('save')?.[0]?.[0] as Ui5VariantManagementEvent).parameters).toEqual({
      key: null,
      name: 'Quarterly',
      overwrite: false,
      execute: true,
      def: true,
      public: true,
      contexts: undefined,
    })
    api.openSaveAsDialog()
    await wrapper.vm.$nextTick()
    await flushPromises()
    expect(saveDialog().classList).not.toContain('sapMVarMngmtSaveDialogWithPublic')
    const reopenedNameInput = saveDialog().querySelector<HTMLInputElement>('.sapMDialog input')!
    expect(reopenedNameInput.value).toBe('My View')
    expect(document.activeElement).toBe(reopenedNameInput)
    expect(reopenedNameInput.selectionStart).toBe(0)
    expect(reopenedNameInput.selectionEnd).toBe(0)
    expect(saveDialog().textContent).not.toContain('Public')
    const cancelButton = [...saveDialog().querySelectorAll<HTMLButtonElement>('.sapMDialog button')].find(button => button.textContent?.trim() === 'Cancel')!
    cancelButton.click()
    expect(wrapper.emitted('cancel')?.[0]?.[0]).toMatchObject({ type: 'cancel', parameters: {} })
  })

  it('keeps the Save As public parameter undefined when public views are unsupported', async () => {
    const wrapper = mount(Ui5VariantManagement, { props: { id: 'save-as-no-public', supportPublic: false } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi
    api.openSaveAsDialog()
    await flushPromises()

    const dialog = document.body.querySelector<HTMLElement>('#save-as-no-public-save-as-dialog')!
    const nameInput = dialog.querySelector<HTMLInputElement>('.sapMDialog input')!
    nameInput.value = 'Quarterly'
    nameInput.dispatchEvent(new Event('input', { bubbles: true }))
    await wrapper.vm.$nextTick()
    ;[...dialog.querySelectorAll<HTMLButtonElement>('.sapMDialog button')].find(button => button.textContent?.trim() === 'Save')!.click()

    const event = wrapper.emitted('save')?.[0]?.[0] as Ui5VariantManagementEvent
    expect(event.parameters).toEqual({
      key: null,
      name: 'Quarterly',
      overwrite: false,
      execute: false,
      def: false,
      public: undefined,
      contexts: undefined,
    })
    wrapper.unmount()
  })

  it('validates SAP Save As view-name constraints and lets the user correct them', async () => {
    const wrapper = mount(Ui5VariantManagement, {
      attachTo: document.body,
      props: { id: 'save-as-validation', items },
    })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi
    const dialog = () => document.body.querySelector<HTMLElement>('#save-as-validation-save-as-dialog')!
    const input = () => dialog().querySelector<HTMLInputElement>('#save-as-validation-save-as-name-inner')!
    const enterName = async (value: string) => {
      input().value = value
      input().dispatchEvent(new Event('input', { bubbles: true }))
      await wrapper.vm.$nextTick()
    }
    const save = async () => {
      ;[...dialog().querySelectorAll<HTMLButtonElement>('button')].find(button => button.textContent?.trim() === 'Save')!.click()
      await wrapper.vm.$nextTick()
      await flushPromises()
    }

    api.openSaveAsDialog()
    await flushPromises()

    await enterName('   ')
    expect(input().getAttribute('aria-invalid')).toBe('true')
    expect(dialog().textContent).toContain('Please enter a name.')
    await save()
    expect(dialog().classList).toContain('sapMDialogOpen')
    expect(wrapper.emitted('save')).toBeUndefined()

    await enterName('standard')
    expect(dialog().textContent).toContain('The view name already exists. Please enter a different name.')
    await save()
    expect(dialog().classList).toContain('sapMDialogOpen')

    await enterName('Invalid { name')
    expect(dialog().textContent).toContain('Character { not allowed for view names')
    await enterName('x'.repeat(101))
    expect(dialog().textContent).toContain('View names are restricted to 100 characters')
    await enterName('Quarterly')
    expect(input().getAttribute('aria-invalid')).not.toBe('true')
    await save()

    expect(document.body.querySelector('#save-as-validation-save-as-dialog')).toBeNull()
    expect((wrapper.emitted('save')?.[0]?.[0] as Ui5VariantManagementEvent).parameters).toMatchObject({ name: 'Quarterly', overwrite: false })
    wrapper.unmount()
  })

  it('blocks duplicate Manage Views names until corrected', async () => {
    const wrapper = mount(Ui5VariantManagement, {
      attachTo: document.body,
      props: { id: 'manage-name-validation', items },
    })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi
    api.openManagementDialog()
    await flushPromises()

    const dialog = document.body.querySelector<HTMLElement>('#manage-name-validation-manage-dialog')!
    const nameInputs = () => [...dialog.querySelectorAll<HTMLInputElement>('.sapMVarMngmtManageNameCell input')]
    const saveButton = () => [...dialog.querySelectorAll<HTMLButtonElement>('button')].find(button => button.textContent?.trim() === 'Save')!
    nameInputs()[1]!.value = 'standard'
    nameInputs()[1]!.dispatchEvent(new Event('input', { bubbles: true }))
    await wrapper.vm.$nextTick()

    expect(nameInputs()[1]!.getAttribute('aria-invalid')).toBe('true')
    saveButton().click()
    await wrapper.vm.$nextTick()
    expect(dialog.classList).toContain('sapMDialogOpen')
    expect(wrapper.emitted('manage')).toBeUndefined()

    nameInputs()[1]!.value = 'Personal View'
    nameInputs()[1]!.dispatchEvent(new Event('input', { bubbles: true }))
    await wrapper.vm.$nextTick()
    saveButton().click()
    await wrapper.vm.$nextTick()
    await flushPromises()

    expect(wrapper.emitted('manage')?.[0]?.[0]).toMatchObject({ parameters: { renamed: [{ key: 'personal', name: 'Personal View' }] } })
    wrapper.unmount()
  })

  it('collects rename, default and delete changes in Manage Views', async () => {
    const managementItems = [
      { key: 'standard', title: 'Standard', favorite: true },
      { key: 'old', title: 'Old view', remove: true, favorite: false },
      { key: 'keep', title: 'Keep view', favorite: true },
    ]
    const wrapper = mount(Ui5VariantManagement, { props: { items: managementItems, defaultKey: 'standard' } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi
    api.openManagementDialog()
    await flushPromises()

    const manageDialog = document.body.querySelector<HTMLElement>('.sapMDialog.sapMVarMngmtManageDialog')!
    expect(manageDialog.classList.contains('sapUiContentPadding')).toBe(true)
    expect(manageDialog.querySelector('.sapMVarMngmtManageList .sapMListTbl thead')).not.toBeNull()
    expect(document.body.querySelector('.sapMDialog .sapMDialogSubHeader .sapMSF')).not.toBeNull()
    const table = document.body.querySelector<HTMLTableElement>('.sapMDialog .sapMVarMngmtManageList .sapMListTbl')!
    expect([...table.querySelectorAll('thead th')].map(cell => cell.textContent?.replaceAll('\u00AD', '').trim())).toEqual([
      'Favorite',
      'View',
      'Sharing',
      'Default',
      'Apply Automatically',
      'Created By',
      'Action',
    ])
    expect(table.querySelector('.sapMVarMngmtManageExecuteHeader')?.textContent?.trim()).toBe('Apply Auto\u00ADmat\u00ADi\u00ADcally')
    const firstRowCells = table.querySelectorAll('tbody tr:first-child td')
    const standardFavorite = table.querySelector<HTMLElement>('tbody tr:first-child .sapUiIcon')!
    const personalFavorite = table.querySelector<HTMLElement>('tbody tr:nth-child(3) .sapUiIcon')!
    expect(firstRowCells[2]?.textContent?.trim()).toBe('Private')
    expect(firstRowCells[3]?.querySelector('input[type="radio"]')).not.toBeNull()
    expect(firstRowCells[4]?.querySelector('input[type="checkbox"]')).not.toBeNull()
    expect(standardFavorite.getAttribute('tabindex')).toBeNull()
    expect(personalFavorite.getAttribute('role')).toBe('button')
    expect(personalFavorite.getAttribute('aria-label')).toBe('Favorite icon checked')
    personalFavorite.click()
    await wrapper.vm.$nextTick()
    expect(personalFavorite.getAttribute('aria-label')).toBe('Favorite icon not checked')
    personalFavorite.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    await wrapper.vm.$nextTick()
    expect(personalFavorite.getAttribute('aria-label')).toBe('Favorite icon checked')

    const standardName = [...document.body.querySelectorAll<HTMLInputElement>('.sapMDialog input')].find(input => input.value === 'Standard')!
    standardName.value = 'Standard renamed'
    standardName.dispatchEvent(new Event('input', { bubbles: true }))
    const newDefault = document.body.querySelectorAll<HTMLElement>('.sapMDialog .sapMVarMngmtManageList tbody .sapMRb')[2]!
    newDefault.click()
    const removeButton = document.body.querySelector<HTMLButtonElement>('.sapMDialog button[aria-label="Remove Old view"]')!
    removeButton.click()
    await wrapper.vm.$nextTick()
    const saveButton = [...document.body.querySelectorAll<HTMLButtonElement>('.sapMDialog button')].find(button => button.textContent?.trim() === 'Save')!
    saveButton.click()
    await flushPromises()

    expect(wrapper.emitted('manage')?.[0]?.[0]).toMatchObject({
      type: 'manage',
      parameters: {
        renamed: [{ key: 'standard', name: 'Standard renamed' }],
        deleted: ['old'],
        def: 'keep',
      },
    })
    expect(api.getDefaultKey()).toBe('keep')
    expect(api.getItems().map(item => item.key)).toEqual(['standard', 'keep'])
  })

  it('moves the default to the next eligible variant when its current default is deleted', async () => {
    const wrapper = mount(Ui5VariantManagement, {
      attachTo: document.body,
      props: {
        id: 'delete-default-variant',
        defaultKey: 'first',
        items: [
          { key: 'first', title: 'First view', favorite: true, remove: true },
          { key: 'second', title: 'Second view', favorite: true },
        ],
      },
    })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi
    api.openManagementDialog()
    await flushPromises()

    document.body.querySelector<HTMLButtonElement>('#delete-default-variant-manage-dialog button[aria-label="Remove First view"]')!.click()
    await wrapper.vm.$nextTick()
    expect(api.getStandardVariantKey()).toBe('second')

    const saveButton = [...document.querySelectorAll<HTMLButtonElement>('#delete-default-variant-manage-dialog button')]
      .find(button => button.textContent?.trim() === 'Save')!
    saveButton.click()
    await flushPromises()

    expect(wrapper.emitted('manage')?.[0]?.[0]).toMatchObject({ parameters: { deleted: ['first'], def: 'second' } })
    expect(api.getDefaultKey()).toBe('second')
    wrapper.unmount()
  })

  it('favorites the designated standard variant when deletion moves the default to it', async () => {
    const wrapper = mount(Ui5VariantManagement, {
      attachTo: document.body,
      props: {
        id: 'delete-default-to-standard',
        defaultKey: 'personal',
        items: [
          { key: 'standard', title: 'Standard view', favorite: false },
          { key: 'personal', title: 'Personal view', favorite: true, remove: true },
        ],
      },
    })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi
    expect(api.setStandardVariantKey('standard')).toBeUndefined()
    api.openManagementDialog()
    await flushPromises()

    document.body.querySelector<HTMLButtonElement>('#delete-default-to-standard-manage-dialog button[aria-label="Remove Personal view"]')!.click()
    await wrapper.vm.$nextTick()
    const saveButton = [...document.querySelectorAll<HTMLButtonElement>('#delete-default-to-standard-manage-dialog button')]
      .find(button => button.textContent?.trim() === 'Save')!
    saveButton.click()
    await flushPromises()

    expect(wrapper.emitted('manage')?.[0]?.[0]).toMatchObject({
      parameters: { deleted: ['personal'], def: 'standard', fav: [{ key: 'standard', visible: true }] },
    })
    expect(api.getItems().find(item => item.key === 'standard')?.favorite).toBe(true)
    wrapper.unmount()
  })

  it('rolls back edits and emits manageCancel when Manage Views is canceled', async () => {
    const managementItems = [
      { key: 'standard', title: 'Standard', favorite: true },
      { key: 'old', title: 'Old view', remove: true, favorite: false },
      { key: 'keep', title: 'Keep view', favorite: true },
    ]
    const wrapper = mount(Ui5VariantManagement, { props: { items: managementItems, defaultKey: 'standard' } })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi
    api.openManagementDialog()
    await flushPromises()

    const oldName = document.body.querySelector<HTMLInputElement>('.sapMDialog tbody tr:nth-child(2) .sapMVarMngmtManageNameCell input')!
    oldName.value = 'Renamed before cancel'
    oldName.dispatchEvent(new Event('input', { bubbles: true }))
    const favorite = document.body.querySelector<HTMLElement>('.sapMDialog tbody tr:nth-child(2) .sapUiIconPointer')!
    favorite.click()
    const removeButton = document.body.querySelector<HTMLButtonElement>('.sapMDialog button[aria-label="Remove Old view"]')!
    removeButton.click()
    document.body.querySelectorAll<HTMLElement>('.sapMDialog .sapMVarMngmtManageList tbody .sapMRb')[2]!.click()

    const cancelButton = [...document.body.querySelectorAll<HTMLButtonElement>('.sapMDialog button')].find(button => button.textContent?.trim() === 'Cancel')!
    cancelButton.click()
    await flushPromises()

    expect(wrapper.emitted('manageCancel')?.[0]?.[0]).toMatchObject({ type: 'manageCancel', parameters: {} })
    expect(wrapper.emitted('manage')).toBeUndefined()
    expect(api.getItems().map(item => [item.key, item.title, item.favorite])).toEqual([
      ['standard', 'Standard', true],
      ['old', 'Old view', false],
      ['keep', 'Keep view', true],
    ])
    expect(api.getDefaultKey()).toBe('standard')
    wrapper.unmount()
  })

  it('filters Manage Views and shows the no-results state', async () => {
    const wrapper = mount(Ui5VariantManagement, {
      props: {
        id: 'variant-search-test',
        items: [
          { key: 'standard', title: 'Standard' },
          { key: 'quarterly', title: 'Quarterly Analysis' },
        ],
      },
    })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi
    api.openManagementDialog()
    await flushPromises()

    const dialog = () => document.body.querySelector<HTMLElement>('#variant-search-test-manage-dialog')!
    const search = dialog().querySelector<HTMLInputElement>('.sapMDialogSubHeader .sapMSF input')!
    search.value = 'Quarterly'
    search.dispatchEvent(new Event('input', { bubbles: true }))
    await flushPromises()

    let rows = dialog().querySelectorAll('.sapMVarMngmtManageList tbody tr')
    expect(rows).toHaveLength(1)
    expect(rows[0]?.querySelector<HTMLInputElement>('.sapMVarMngmtManageNameCell input')?.value).toBe('Quarterly Analysis')

    search.value = 'no matching view'
    search.dispatchEvent(new Event('input', { bubbles: true }))
    await flushPromises()
    rows = dialog().querySelectorAll('.sapMVarMngmtManageList tbody tr')
    expect(rows).toHaveLength(1)
    expect(rows[0]?.textContent).toContain('No views found. Try adjusting the search criteria.')

    wrapper.unmount()
  })

  it('matches SAP context visibility labels and disables restricted defaults', async () => {
    const wrapper = mount(Ui5VariantManagement, {
      props: {
        supportContexts: true,
        items: [
          { key: 'standard', title: 'Standard', favorite: true, contexts: { role: [] } },
          { key: 'restricted', title: 'Finance', favorite: false, sharing: 'Public', contexts: { role: ['finance'] } },
        ],
      },
    })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi
    api.openManagementDialog()
    await flushPromises()

    const table = document.body.querySelector<HTMLTableElement>('.sapMDialog .sapMVarMngmtManageList .sapMListTbl')!
    const rows = table.querySelectorAll<HTMLTableRowElement>('tbody tr')
    expect([...table.querySelectorAll('thead .sapMListTblHeaderCell')].some(cell => cell.textContent === 'Vis\u00ADi\u00ADbil\u00ADity')).toBe(true)
    expect(rows[0]?.cells[5]?.textContent?.trim()).toBe('')
    expect(rows[1]?.cells[5]?.textContent?.trim()).toBe('Restricted')
    expect(rows[1]?.querySelector<HTMLInputElement>('.sapMRb input[type="radio"]')?.disabled).toBe(true)

    wrapper.unmount()
  })

  it('edits role contexts from Manage Views and includes changed contexts in the manage event', async () => {
    const roleAdapter = {
      selected: { role: [] as string[] },
      getSelectedContexts() { return this.selected },
      setSelectedContexts(contexts: Record<string, unknown>) { this.selected = contexts as { role: string[] } },
      hasErrorsAndShowErrorMessage: vi.fn(() => false),
    }
    const wrapper = mount(Ui5VariantManagement, {
      attachTo: document.body,
      props: {
        id: 'manage-role-context',
        items: [
          { key: 'standard', title: 'Standard', favorite: true, contexts: { role: [] } },
          { key: 'restricted', title: 'Finance', favorite: false, contexts: { role: ['finance'] } },
        ],
      },
      slots: {
        roles: ({ updateContexts }: { updateContexts: (contexts: Record<string, unknown>) => void }) => h('button', {
          id: 'set-role-context',
          onClick: () => updateContexts({ role: ['finance', 'controller'] }),
        }, 'Set Finance roles'),
      },
    })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi
    api.openManagementDialog(false, 'key-user', roleAdapter)
    await flushPromises()

    const restrictedEdit = document.querySelector<HTMLSpanElement>('[aria-label="Edit visibility for Finance"]')
    expect(restrictedEdit).not.toBeNull()
    expect(document.querySelector('[aria-label="Edit visibility for Standard"]')).toBeNull()
    restrictedEdit!.click()
    await flushPromises()
    expect(document.querySelector('#manage-role-context-roledialog .sapMDialogTitle')?.textContent).toBe('Select Roles')
    document.querySelector<HTMLButtonElement>('#set-role-context')!.click()
    await flushPromises()
    ;[...document.querySelectorAll<HTMLButtonElement>('#manage-role-context-roledialog button')].find(button => button.textContent?.trim() === 'Save')!.click()
    await flushPromises()
    ;[...document.querySelectorAll<HTMLButtonElement>('#manage-role-context-manage-dialog button')].find(button => button.textContent?.trim() === 'Save')!.click()
    await flushPromises()

    const manageEvent = wrapper.emitted('manage')?.[0]?.[0] as Ui5VariantManagementEvent
    expect(manageEvent.parameters.contexts).toEqual([{ key: 'restricted', contexts: { role: ['finance', 'controller'] } }])
    expect(api.getItemByKey('restricted')?.contexts).toEqual({ role: ['finance', 'controller'] })
    expect(roleAdapter.hasErrorsAndShowErrorMessage).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('includes selected role contexts in Save As and blocks a restricted default variant', async () => {
    const roleAdapter = {
      selected: { role: [] as string[] },
      getSelectedContexts() { return this.selected },
      setSelectedContexts(contexts: Record<string, unknown>) { this.selected = contexts as { role: string[] } },
      hasErrorsAndShowErrorMessage: vi.fn(() => false),
    }
    const wrapper = mount(Ui5VariantManagement, {
      attachTo: document.body,
      props: { id: 'save-as-role-context' },
      slots: {
        roles: ({ updateContexts }: { updateContexts: (contexts: Record<string, unknown>) => void }) => h('button', {
          id: 'set-save-as-role-context',
          onClick: () => updateContexts({ role: ['finance'] }),
        }, 'Set Finance role'),
      },
    })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi
    api.openSaveAsDialog('key-user', roleAdapter)
    await flushPromises()
    const nameInput = document.querySelector<HTMLInputElement>('#save-as-role-context-save-as-name-inner')!
    nameInput.value = 'Finance view'
    nameInput.dispatchEvent(new Event('input', { bubbles: true }))
    await flushPromises()
    document.querySelector<HTMLButtonElement>('#set-save-as-role-context')!.click()
    const defaultCheckbox = [...document.querySelectorAll<HTMLElement>('#save-as-role-context-save-as-dialog .sapMCb')]
      .find(element => element.textContent?.includes('Set as Default'))!
    defaultCheckbox.click()
    await flushPromises()
    ;[...document.querySelectorAll<HTMLButtonElement>('#save-as-role-context-save-as-dialog button')].find(button => button.textContent?.trim() === 'Save')!.click()
    await flushPromises()
    expect(document.querySelector('#save-as-role-context-save-as-dialog')?.textContent).toContain('You can\'t select it as the default view.')
    expect(wrapper.emitted('save')).toBeUndefined()

    defaultCheckbox.click()
    ;[...document.querySelectorAll<HTMLButtonElement>('#save-as-role-context-save-as-dialog button')].find(button => button.textContent?.trim() === 'Save')!.click()
    await flushPromises()
    const saveEvent = wrapper.emitted('save')?.[0]?.[0] as Ui5VariantManagementEvent
    expect(saveEvent.parameters.contexts).toEqual({ role: ['finance'] })
    expect(saveEvent.parameters.def).toBe(false)
    expect(roleAdapter.hasErrorsAndShowErrorMessage).toHaveBeenCalledTimes(2)
    wrapper.unmount()
  })

  it('continues Save As with undefined contexts when the SAP roles adapter reports a context error', async () => {
    const roleAdapter = {
      getSelectedContexts: vi.fn(() => ({ role: ['finance'] })),
      setSelectedContexts: vi.fn(),
      hasErrorsAndShowErrorMessage: vi.fn(() => true),
    }
    const wrapper = mount(Ui5VariantManagement, {
      attachTo: document.body,
      props: { id: 'save-as-role-context-error' },
    })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi
    api.openSaveAsDialog('key-user', roleAdapter)
    await flushPromises()
    const nameInput = document.querySelector<HTMLInputElement>('#save-as-role-context-error-save-as-name-inner')!
    nameInput.value = 'Finance view'
    nameInput.dispatchEvent(new Event('input', { bubbles: true }))
    await flushPromises()
    const saveButton = [...document.querySelectorAll<HTMLButtonElement>('#save-as-role-context-error-save-as-dialog button')]
      .find(button => button.textContent?.trim() === 'Save')!
    saveButton.click()
    await flushPromises()

    const saveEvent = wrapper.emitted('save')?.[0]?.[0] as Ui5VariantManagementEvent<Ui5VariantManagementSaveParameters>
    expect(roleAdapter.hasErrorsAndShowErrorMessage).toHaveBeenCalledOnce()
    expect(roleAdapter.getSelectedContexts).not.toHaveBeenCalled()
    expect(saveEvent.parameters.contexts).toBeUndefined()
    expect(saveEvent.parameters.name).toBe('Finance view')
    wrapper.unmount()
  })

  it('continues Save As with undefined contexts when SAP role context lookup throws', async () => {
    const roleAdapter = {
      getSelectedContexts: vi.fn(() => { throw new Error('context lookup failed') }),
      setSelectedContexts: vi.fn(),
      hasErrorsAndShowErrorMessage: vi.fn(() => false),
    }
    const wrapper = mount(Ui5VariantManagement, {
      attachTo: document.body,
      props: { id: 'save-as-role-context-lookup-error' },
    })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi
    api.openSaveAsDialog('key-user', roleAdapter)
    await flushPromises()
    const nameInput = document.querySelector<HTMLInputElement>('#save-as-role-context-lookup-error-save-as-name-inner')!
    nameInput.value = 'Finance view'
    nameInput.dispatchEvent(new Event('input', { bubbles: true }))
    await flushPromises()
    const saveButton = [...document.querySelectorAll<HTMLButtonElement>('#save-as-role-context-lookup-error-save-as-dialog button')]
      .find(button => button.textContent?.trim() === 'Save')!
    saveButton.click()
    await flushPromises()

    const saveEvent = wrapper.emitted('save')?.[0]?.[0] as Ui5VariantManagementEvent<Ui5VariantManagementSaveParameters>
    expect(saveEvent.parameters.contexts).toBeUndefined()
    expect(saveEvent.parameters.name).toBe('Finance view')
    wrapper.unmount()
  })

  it('uses the inherited Item text when a VariantItem title is unset', async () => {
    const wrapper = mount(Ui5VariantManagement, {
      props: {
        selectedKey: 'legacy',
        items: [{ key: 'legacy', text: 'Text-backed view', title: null }],
      },
    })
    const api = wrapper.vm as unknown as Ui5VariantManagementPublicApi

    expect(api.getSelectedVariantText('legacy')).toBe('Text-backed view')
    expect(wrapper.find('.sapMVarMngmtTitle').text()).toBe('Text-backed view')

    api.openManagementDialog()
    await flushPromises()
    expect(document.body.querySelector<HTMLInputElement>('.sapMDialog .sapMVarMngmtManageNameCell input')?.value).toBe('Text-backed view')

    wrapper.unmount()
  })
})
