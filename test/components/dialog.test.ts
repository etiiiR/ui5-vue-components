import type { Ui5DialogEvent, Ui5DialogPublicApi, Ui5DialogValidateFieldGroupEvent, Ui5DialogValueState } from '../../packages/ui5-vue/src/ui5Dialog'
import { useUi5Model } from '@ui5-vue/core/ui5ModelContext'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick } from 'vue'
import { createMemoryHistory, createRouter } from 'vue-router'
import Ui5Bar from '../../packages/ui5-vue/src/Ui5Bar.vue'
import Ui5Button from '../../packages/ui5-vue/src/Ui5Button.vue'
import Ui5Dialog from '../../packages/ui5-vue/src/Ui5Dialog.vue'
import { sapIconRegistry } from '../../packages/ui5-vue/src/ui5IconRegistry'

describe('sap.m.Dialog', () => {
  it('does not add popup content padding unless requested', async () => {
    const wrapper = mount(Ui5Dialog, { attachTo: document.body, props: { id: 'popup-padding-dialog', open: true, title: 'Dialog title' } })
    await flushPromises()

    expect(document.querySelector('#popup-padding-dialog')?.classList.contains('sapUiPopupWithPadding')).toBe(false)

    wrapper.unmount()
  })

  it('only observes the mounted dialog element when opened on initial render', async () => {
    const observe = vi.fn((target: Element) => {
      if (!(target instanceof HTMLElement))
        throw new TypeError('ResizeObserver can only observe an Element')
    })
    vi.stubGlobal('ResizeObserver', class {
      observe = observe
      disconnect = vi.fn()
    })
    const wrapper = mount(Ui5Dialog, { attachTo: document.body, props: { id: 'resize-observer-dialog', open: true, title: 'Dialog title' } })
    try {
      await flushPromises()

      const dialog = document.querySelector<HTMLElement>('#resize-observer-dialog')
      expect(dialog).not.toBeNull()
      expect(observe).toHaveBeenCalledWith(dialog)
    }
    finally {
      wrapper.unmount()
      vi.unstubAllGlobals()
    }
  })

  it('renders the SAP value-state icon and lets an explicit icon override it', async () => {
    const wrapper = mount(Ui5Dialog, { attachTo: document.body, props: { id: 'state-icon-dialog', open: true, title: 'Warning', state: 'Warning' } })
    await wrapper.vm.$nextTick()
    const icon = document.querySelector<HTMLElement>('#state-icon-dialog-icon')

    expect(icon?.classList.contains('sapMDialogIcon')).toBe(true)
    expect(icon?.getAttribute('data-sap-ui-icon-content')).toBe(sapIconRegistry.alert.content)
    expect(document.querySelector('#state-icon-dialog')?.classList.contains('sapMDialogWarning')).toBe(true)

    await wrapper.setProps({ icon: '' })
    expect(document.querySelector('#state-icon-dialog-icon')).toBeNull()
    await wrapper.setProps({ icon: 'sap-icon://add' })
    expect(document.querySelector<HTMLElement>('#state-icon-dialog-icon')?.getAttribute('data-sap-ui-icon-content')).toBe(sapIconRegistry.add.content)
    await wrapper.setProps({ state: 'None', icon: null })
    expect(document.querySelector('#state-icon-dialog-icon')).toBeNull()
    wrapper.unmount()
  })

  it('keeps SAP state-icon setter semantics when an explicit null icon is set', async () => {
    const wrapper = mount(Ui5Dialog, { attachTo: document.body, props: { id: 'state-icon-api-dialog', open: true, title: 'State', state: 'Warning' } })
    const api = wrapper.vm as unknown as Ui5DialogPublicApi
    await wrapper.vm.$nextTick()

    expect(api.getIcon()).toBe('sap-icon://alert')
    expect(document.querySelector('#state-icon-api-dialog-icon')?.getAttribute('data-sap-ui-icon-content')).toBe(sapIconRegistry.alert.content)

    api.setState('Error')
    await wrapper.vm.$nextTick()
    expect(api.getIcon()).toBe('sap-icon://error')
    expect(document.querySelector('#state-icon-api-dialog-icon')?.getAttribute('data-sap-ui-icon-content')).toBe(sapIconRegistry.error.content)

    api.setIcon(null)
    await wrapper.vm.$nextTick()
    expect(api.getIcon()).toBe('')
    expect(document.querySelector('#state-icon-api-dialog-icon')).toBeNull()

    api.setState('Error')
    await wrapper.vm.$nextTick()
    expect(api.getState()).toBe('Error')
    expect(api.getIcon()).toBe('')
    expect(document.querySelector('#state-icon-api-dialog-icon')).toBeNull()

    api.setIcon('sap-icon://add').setState('Success')
    await wrapper.vm.$nextTick()
    expect(api.getIcon()).toBe('sap-icon://add')
    expect(document.querySelector('#state-icon-api-dialog-icon')?.getAttribute('data-sap-ui-icon-content')).toBe(sapIconRegistry.add.content)
    wrapper.unmount()

    const controlledWrapper = mount(Ui5Dialog, { attachTo: document.body, props: { id: 'controlled-state-icon-api-dialog', open: true, state: 'Warning', icon: 'sap-icon://add' } })
    const controlledApi = controlledWrapper.vm as unknown as Ui5DialogPublicApi
    controlledApi.setIcon(null)
    await controlledWrapper.setProps({ icon: null })
    expect(controlledApi.getIcon()).toBe('')
    expect(document.querySelector('#controlled-state-icon-api-dialog-icon')).toBeNull()
    controlledApi.setState('Error')
    await controlledWrapper.vm.$nextTick()
    expect(document.querySelector('#controlled-state-icon-api-dialog-icon')).toBeNull()
    controlledWrapper.unmount()
  })

  it('exposes the hidden role property and keeps value states authoritative for alert semantics', async () => {
    const wrapper = mount(Ui5Dialog, { attachTo: document.body, props: { id: 'role-api-dialog', open: true, role: 'AlertDialog' } })
    const api = wrapper.vm as unknown as Ui5DialogPublicApi
    await flushPromises()
    const dialog = document.querySelector<HTMLElement>('#role-api-dialog')!

    expect(api.getRole()).toBe('AlertDialog')
    expect(api.getMetadata().getManagedProperty('role')?.defaultValue).toBe('Dialog')
    expect(dialog.getAttribute('role')).toBe('alertdialog')

    api.setRole('Dialog')
    await wrapper.vm.$nextTick()
    expect(api.getRole()).toBe('Dialog')
    expect(dialog.getAttribute('role')).toBe('dialog')
    expect(wrapper.emitted('update:role')).toEqual([['Dialog']])

    await wrapper.setProps({ role: 'Dialog', state: 'Warning' })
    expect(dialog.getAttribute('role')).toBe('alertdialog')
    wrapper.unmount()
  })

  it('applies imperative title changes and then follows controlled prop updates', async () => {
    const wrapper = mount(Ui5Dialog, { attachTo: document.body, props: { id: 'title-api-dialog', open: true, title: 'Initial title' } })
    const api = wrapper.vm as unknown as Ui5DialogPublicApi

    expect(api.setTitle('Updated title').getTitle()).toBe('Updated title')
    await wrapper.vm.$nextTick()
    expect(document.querySelector('#title-api-dialog-title')?.textContent).toBe('Updated title')
    expect(wrapper.emitted('update:title')).toEqual([['Updated title']])

    await wrapper.setProps({ title: 'Parent title' })
    expect(api.getTitle()).toBe('Parent title')
    expect(document.querySelector('#title-api-dialog-title')?.textContent).toBe('Parent title')
    wrapper.unmount()
  })

  it('supports inherited visible and tooltip APIs', async () => {
    const wrapper = mount(Ui5Dialog, {
      attachTo: document.body,
      props: { id: 'inherited-api-dialog', open: true, visible: false, tooltip: 'Initial help' },
    })
    const api = wrapper.vm as unknown as Ui5DialogPublicApi

    expect(api.getVisible()).toBe(false)
    expect(api.getTooltip()).toBe('Initial help')
    expect(api.getTooltip_AsString()).toBe('Initial help')
    expect(api.getTooltip_Text()).toBe('Initial help')
    expect(api.getProperty('visible')).toBe(false)
    expect(document.querySelector('#inherited-api-dialog')).toBeNull()

    api.setVisible(true).setTooltip('Dialog help')
    await wrapper.vm.$nextTick()

    expect(api.getVisible()).toBe(true)
    expect(api.getTooltip()).toBe('Dialog help')
    expect(api.getTooltip_AsString()).toBe('Dialog help')
    expect(document.querySelector('#inherited-api-dialog')?.getAttribute('title')).toBe('Dialog help')
    expect(wrapper.emitted('update:visible')).toEqual([[true]])
    expect(wrapper.emitted('update:tooltip')).toEqual([['Dialog help']])

    const tooltipObject = { getText: () => 'Tooltip object text' }
    api.setTooltip(tooltipObject)
    expect(api.getTooltip_AsString()).toBeUndefined()
    expect(api.getTooltip_Text()).toBe('Tooltip object text')
    api.destroyTooltip()
    expect(api.getTooltip()).toBeNull()

    await wrapper.setProps({ visible: true, tooltip: 'Parent help' })
    await wrapper.setProps({ visible: false })
    await wrapper.vm.$nextTick()
    expect(api.getVisible()).toBe(false)
    expect(api.getTooltip()).toBe('Parent help')
    expect(document.querySelector('#inherited-api-dialog')).toBeNull()
    wrapper.unmount()
  })

  it('implements inherited Control field groups and validation events', async () => {
    const wrapper = mount(Ui5Dialog, { attachTo: document.body, props: { id: 'field-group-dialog', open: true, fieldGroupIds: ['general', 'address'] } })
    const api = wrapper.vm as unknown as Ui5DialogPublicApi
    await flushPromises()
    const root = document.querySelector<HTMLElement>('#field-group-dialog')!

    expect(api.getFieldGroupIds()).toEqual(['general', 'address'])
    expect(api.getProperty('fieldGroupIds')).toEqual(['general', 'address'])
    expect(api.checkFieldGroupIds()).toBe(true)
    expect(api.checkFieldGroupIds('general,address')).toBe(true)
    expect(root.dataset.ui5FieldGroupIds).toBe('general,address')
    api.setProperty('fieldGroupIds', ['profile'])
    expect(api.getFieldGroupIds()).toEqual(['profile'])
    expect(wrapper.emitted('update:fieldGroupIds')).toEqual([[['profile']]])

    api.setFieldGroupIds(['general', 'address'])
    const listener = { source: 'application' }
    const data = { reason: 'programmatic' }
    // A function expression is required here to assert OpenUI5's listener `this` binding.
    // eslint-disable-next-line prefer-arrow-callback
    const validateHandler = vi.fn(function (this: unknown, validateEvent: Ui5DialogValidateFieldGroupEvent, eventData?: unknown) {
      expect(validateEvent.getId()).toBe('validateFieldGroup')
      expect(validateEvent.getParameter('fieldGroupIds')).toEqual(['general'])
      expect(validateEvent.isDefaultPrevented()).toBe(false)
      expect(eventData).toBe(data)
    })
    api.attachValidateFieldGroup(data, validateHandler, listener)
    api.fireValidateFieldGroup({ fieldGroupIds: ['general'] })
    const event = wrapper.emitted('validateFieldGroup')?.[0]?.[0] as Ui5DialogValidateFieldGroupEvent
    expect(event.type).toBe('validateFieldGroup')
    expect(event.getSource().getId()).toBe('field-group-dialog')
    expect(event.parameters.fieldGroupIds).toEqual(['general'])
    expect(validateHandler).toHaveBeenCalledTimes(1)
    expect(validateHandler.mock.contexts[0]).toBe(listener)
    expect(api.detachValidateFieldGroup(validateHandler, listener)).toHaveProperty('fireValidateFieldGroup')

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

  it('implements inherited Control busy properties, delay, focus and blocked overlay', async () => {
    vi.useFakeTimers()
    const wrapper = mount(Ui5Dialog, {
      attachTo: document.body,
      props: { id: 'busy-control-dialog', open: true, busy: true },
      slots: { default: '<button id="busy-dialog-action">Action</button>' },
    })
    const api = wrapper.vm as unknown as Ui5DialogPublicApi
    try {
      await wrapper.vm.$nextTick()
      const dialog = document.querySelector<HTMLElement>('#busy-control-dialog')!
      expect(api.getBusy()).toBe(true)
      expect(api.isBusy()).toBe(true)
      expect(api.getBusyIndicatorDelay()).toBe(1000)
      expect(api.getBusyIndicatorSize()).toBe('Medium')
      expect(api.getMetadata().getProperty('busy')?.defaultValue).toBe(false)
      expect(api.getMetadata().getProperty('busyIndicatorDelay')?.defaultValue).toBe(1000)
      expect(document.querySelector('#busy-control-dialog-busyIndicator')).toBeNull()

      await vi.advanceTimersByTimeAsync(999)
      expect(document.querySelector('#busy-control-dialog-busyIndicator')).toBeNull()
      await vi.advanceTimersByTimeAsync(1)
      await wrapper.vm.$nextTick()
      const indicator = document.querySelector<HTMLElement>('#busy-control-dialog-busyIndicator')
      expect(indicator).not.toBeNull()
      expect(indicator?.getAttribute('role')).toBe('progressbar')
      expect(indicator?.getAttribute('aria-label')).toBe('Busy')
      expect(indicator?.getAttribute('aria-valuemin')).toBe('0')
      expect(indicator?.getAttribute('aria-valuetext')).toBe('Please wait')
      expect(dialog.getAttribute('aria-busy')).toBe('true')
      expect(dialog.classList.contains('sapUiLocalBusy')).toBe(true)
      expect(dialog.querySelector('#busy-dialog-action')?.parentElement?.closest('[inert]')).not.toBeNull()
      expect(api.getFocusDomRef()).toBe(indicator)

      api.setBusyIndicatorSize('Large')
      await wrapper.vm.$nextTick()
      expect(document.querySelector('#busy-control-dialog-busyIndicator')?.classList.contains('sapUiLocalBusyIndicatorSizeBig')).toBe(true)
      api.setBusy(false)
      await wrapper.vm.$nextTick()
      expect(api.isBusy()).toBe(false)
      expect(document.querySelector('#busy-control-dialog-busyIndicator')).toBeNull()
      expect(dialog.hasAttribute('aria-busy')).toBe(false)
      expect(api.getFocusDomRef()).toBe(dialog)

      api.setBlocked(true)
      await wrapper.vm.$nextTick()
      expect(api.getBlocked()).toBe(true)
      expect(document.querySelector('#busy-control-dialog-blockedLayer')?.classList.contains('sapUiBlockLayerOnly')).toBe(true)
      expect(document.querySelector('#busy-control-dialog-blockedLayer')?.getAttribute('tabindex')).toBe('0')
      api.setBlocked(false)
      await wrapper.vm.$nextTick()
      expect(document.querySelector('#busy-control-dialog-blockedLayer')).toBeNull()
      expect(wrapper.emitted('update:busy')).toEqual([[false]])
      expect(wrapper.emitted('update:busyIndicatorSize')).toEqual([['Large']])
    }
    finally {
      wrapper.unmount()
      vi.useRealTimers()
    }
  })

  it('supports inherited layoutData aggregation binding and lifecycle methods', async () => {
    const initialLayoutData = { id: 'initial-layout-data' }
    const imperativeLayoutData = { id: 'imperative-layout-data' }
    const parentLayoutData = { id: 'parent-layout-data' }
    const wrapper = mount(Ui5Dialog, { props: { id: 'layout-data-dialog', layoutData: initialLayoutData } })
    const api = wrapper.vm as unknown as Ui5DialogPublicApi

    expect(api.getLayoutData()).toBe(initialLayoutData)
    expect(api.getAggregation('layoutData')).toBe(initialLayoutData)
    expect(api.setAggregation('layoutData', imperativeLayoutData).getLayoutData()).toBe(imperativeLayoutData)
    expect(wrapper.emitted('update:layoutData')).toEqual([[imperativeLayoutData]])

    await wrapper.setProps({ layoutData: parentLayoutData })
    expect(api.getLayoutData()).toBe(parentLayoutData)

    api.setLayoutData(initialLayoutData)
    expect(api.getAggregation('layoutData')).toBe(initialLayoutData)
    expect(api.destroyLayoutData().getLayoutData()).toBeNull()
    api.setLayoutData(initialLayoutData)
    expect(api.destroyAggregation('layoutData').getLayoutData()).toBeNull()
    expect(wrapper.emitted('update:layoutData')?.at(-1)).toEqual([null])
    wrapper.unmount()
  })

  it('routes generic aggregation accessors to each public Dialog aggregation', () => {
    const wrapper = mount(Ui5Dialog)
    const api = wrapper.vm as unknown as Ui5DialogPublicApi
    const content = h('p', 'Content')
    const customHeader = h('header', 'Custom header')
    const subHeader = h('div', 'Subheader')
    const footer = h('footer', 'Footer')
    const button = h(Ui5Button, { text: 'Done' })

    api.setAggregation('content', [content])
      .setAggregation('customHeader', customHeader)
      .setAggregation('subHeader', subHeader)
      .setAggregation('footer', footer)
      .setAggregation('beginButton', button)
      .setAggregation('tooltip', 'Dialog help')
    api.setInitialFocus('dialog-input')

    expect(api.getAggregation('content')).toEqual([content])
    expect(api.getAggregation('customHeader')).toBe(customHeader)
    expect(api.getAggregation('subHeader')).toBe(subHeader)
    expect(api.getAggregation('footer')).toBe(footer)
    expect(api.getAggregation('beginButton')).toBe(button)
    expect(api.getAggregation('buttons')).toEqual([button])
    expect(api.getInitialFocus()).toBe('dialog-input')
    expect(api.getAggregation('tooltip')).toBe('Dialog help')

    api.destroyAggregation('content')
      .destroyAggregation('customHeader')
      .destroyAggregation('subHeader')
      .destroyAggregation('footer')
      .destroyAggregation('buttons')
      .destroyAggregation('beginButton')
      .destroyAggregation('tooltip')
    api.setInitialFocus(null)

    expect(api.getAggregation('content')).toEqual([])
    expect(api.getAggregation('customHeader')).toBeNull()
    expect(api.getAggregation('subHeader')).toBeNull()
    expect(api.getAggregation('footer')).toBeNull()
    expect(api.getAggregation('buttons')).toEqual([])
    expect(api.getInitialFocus()).toBeNull()
    expect(api.getAggregation('tooltip')).toBeNull()
    wrapper.unmount()
  })

  it('caps a fixed content width at SAP dialog responsive width', async () => {
    const wrapper = mount(Ui5Dialog, { attachTo: document.body, props: { id: 'responsive-width-dialog', open: true, contentWidth: '30rem' } })
    await wrapper.vm.$nextTick()
    const dialog = document.querySelector<HTMLElement>('#responsive-width-dialog')!

    expect(dialog.style.width).toBe('30rem')
    expect(dialog.style.boxSizing).toBe('border-box')
    expect(dialog.style.minWidth).toBe('20rem')
    expect(dialog.style.maxWidth).toBe(`${Math.round(window.innerWidth * 0.9)}px`)
    expect(dialog.style.maxHeight).toBe(`${Math.floor(window.innerHeight * 0.94)}px`)
    wrapper.unmount()
  })

  it('includes the header and footer when sizing fixed content height', async () => {
    const wrapper = mount(Ui5Dialog, { attachTo: document.body, props: { id: 'content-height-dialog', open: true, title: 'Dialog title', contentHeight: '300px', endButton: h(Ui5Button, { text: 'Save' }) } })
    await flushPromises()
    const dialog = document.querySelector<HTMLElement>('#content-height-dialog')!
    const header = dialog.querySelector<HTMLElement>('.sapMDialogTitleGroup .sapMIBar')!
    const footer = dialog.querySelector<HTMLElement>('.sapMDialogFooter')!
    vi.spyOn(header, 'getBoundingClientRect').mockReturnValue({ height: 44 } as DOMRect)
    vi.spyOn(footer, 'getBoundingClientRect').mockReturnValue({ height: 44 } as DOMRect)

    window.dispatchEvent(new Event('resize'))
    await flushPromises()

    expect(dialog.style.paddingTop).toBe('44px')
    expect(dialog.style.height).toBe('calc(388px)')
    wrapper.unmount()
  })

  it('exposes generated SAP property accessors and applies imperative values to the rendered dialog', async () => {
    const wrapper = mount(Ui5Dialog, { attachTo: document.body, props: { id: 'property-api-dialog', open: true, title: 'Properties', showHeader: false } })
    const api = wrapper.vm as unknown as Ui5DialogPublicApi
    const dialog = () => document.querySelector<HTMLElement>('#property-api-dialog')!

    expect(api.getType()).toBe('Standard')
    expect(api.getState()).toBe('None')
    expect(api.getContentWidth()).toBe('')
    expect(api.getMetadata().getPublicMethods()).toContain('setShowHeader')
    expect(api.getMetadata().getPublicMethods()).toContain('addAriaLabelledBy')
    const missingPublicMethods = api.getMetadata().getPublicMethods().filter(name => typeof (api as unknown as Record<string, unknown>)[name] !== 'function')
    expect(missingPublicMethods).toEqual([])
    api.setShowHeader(true)
    api.setState('Error').setIcon('sap-icon://add').setContentWidth('30rem').setTitleAlignment('Center')
    await wrapper.vm.$nextTick()
    expect(dialog().getAttribute('role')).toBe('alertdialog')
    expect(dialog().classList.contains('sapMDialogError')).toBe(true)
    expect(dialog().style.width).toBe('30rem')
    expect(document.querySelector<HTMLElement>('#property-api-dialog-icon')?.getAttribute('data-sap-ui-icon-content')).toBe(sapIconRegistry.add.content)
    expect(document.querySelector('#property-api-dialog-title')?.classList.contains('sapMDialogTitleAlignCenter')).toBe(true)
    expect(api.getProperty('state')).toBe('Error')
    expect(wrapper.emitted('update:state')).toEqual([['Error']])

    api.setShowHeader(true)
    await wrapper.vm.$nextTick()
    expect(dialog().querySelector('.sapMDialogHeader')).not.toBeNull()
    expect(api.getShowHeader()).toBe(true)
    await wrapper.setProps({ showHeader: true })
    await wrapper.vm.$nextTick()
    expect(dialog().querySelector('.sapMDialogHeader')).not.toBeNull()
    expect(api.getShowHeader()).toBe(true)

    api.setProperty('state', 'invalid' as Ui5DialogValueState)
    expect(api.getState()).toBe('Error')
    wrapper.unmount()
  })

  it('captures and reapplies focus info for controls inside the Dialog', async () => {
    const outside = document.createElement('button')
    document.body.append(outside)
    const wrapper = mount(Ui5Dialog, {
      attachTo: document.body,
      props: { id: 'focus-info-dialog', open: true },
      slots: { default: () => h('button', { id: 'focus-info-content-button' }, 'Content') },
    })
    await wrapper.vm.$nextTick()
    const api = wrapper.vm as unknown as Ui5DialogPublicApi
    const contentButton = document.querySelector<HTMLButtonElement>('#focus-info-content-button')!
    contentButton.focus()

    const focusInfo = api.getFocusInfo()
    expect(focusInfo).toEqual({ id: 'focus-info-dialog', dialogActiveElement: contentButton })
    outside.focus()
    expect(api.getFocusInfo().dialogActiveElement).toBeNull()

    expect(api.applyFocusInfo(focusInfo).getId()).toBe('focus-info-dialog')
    expect(document.activeElement).toBe(contentButton)
    api.applyFocusInfo({ id: 'focus-info-dialog', dialogActiveElement: null })
    expect(document.activeElement).toBe(api.getDomRef())
    outside.remove()
    wrapper.unmount()
  })

  it('provides inherited named model and binding context APIs to Dialog content', async () => {
    const nativeContext = {
      getPath: () => '/Orders(42)',
      getObject: (path = '') => path === 'Customer' ? 'Cedar' : { Customer: 'Cedar' },
    }
    const nativeBinding = {
      getBoundContext: () => nativeContext,
      attachChange: vi.fn(),
      detachChange: vi.fn(),
      destroy: vi.fn(),
    }
    const model = { marker: 'orders-model', bindContext: vi.fn(() => nativeBinding) }
    const ModelConsumer = defineComponent({
      setup() {
        const ordersModel = useUi5Model('orders')
        return () => h('span', { 'id': 'dialog-model-consumer', 'data-model-marker': (ordersModel.value as { marker?: string } | undefined)?.marker })
      },
    })
    const wrapper = mount(Ui5Dialog, {
      attachTo: document.body,
      props: { id: 'dialog-model-api', open: true },
      slots: { default: () => h(ModelConsumer) },
    })
    const api = wrapper.vm as unknown as Ui5DialogPublicApi
    api.setModel(model, 'orders').bindObject({ path: 'orders>/Orders(42)' })
    await wrapper.vm.$nextTick()

    expect(api.getModel('orders')).toBe(model)
    expect(api.getOwnModels().get('orders')).toBe(model)
    expect(api.hasModel('orders')).toBe(true)
    expect(model.bindContext).toHaveBeenCalledWith('/Orders(42)', undefined, undefined)
    expect(api.getBindingContextPath('orders')).toBe('/Orders(42)')
    expect(api.getBindingContext('orders')?.getObject?.('Customer')).toBe('Cedar')
    expect(api.getObjectBinding('orders')).toBe(nativeBinding)
    const modelConsumer = document.querySelector('#dialog-model-consumer')
    expect(modelConsumer).not.toBeNull()
    expect(modelConsumer?.getAttribute('data-model-marker')).toBe('orders-model')
    api.unbindObject('orders')
    expect(api.getBindingContext('orders')).toBeUndefined()
    expect(nativeBinding.destroy).toHaveBeenCalledOnce()

    const v2Context = { getPath: () => '/Products/7', getObject: () => ({ Name: 'Widget' }) }
    const v2Binding = { getBoundContext: () => v2Context, destroy: vi.fn() }
    const v2Model = { bindObject: vi.fn(() => v2Binding) }
    api.setModel(v2Model, 'legacy').bindElement({ path: '/Products/7', model: 'legacy' })
    expect(v2Model.bindObject).toHaveBeenCalledWith('/Products/7', undefined, undefined)
    expect(api.getBindingContext('legacy')?.getObject?.()).toEqual({ Name: 'Widget' })
    expect(api.getElementBinding('legacy')).toBe(v2Binding)
    wrapper.unmount()
  })

  it('renders SAP dialog structure, accessibility roles, and focuses/restores focus', async () => {
    const opener = document.createElement('button')
    document.body.append(opener)
    opener.focus()
    const wrapper = mount(Ui5Dialog, {
      attachTo: document.body,
      props: { id: 'confirm', title: 'Confirm', state: 'Warning', open: false },
      slots: { default: '<p>Continue?</p>', endButton: '<button>Continue</button>' },
    })
    const api = wrapper.vm as unknown as Ui5DialogPublicApi

    api.open()
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()?.classList.contains('sapMDialog')).toBe(true)
    expect(api.getDomRef()?.classList.contains('sapUiPopupWithPadding')).toBe(false)
    const dialog = api.getDomRef()!
    expect(dialog.style.left).toBe(`${Math.round((window.innerWidth - Math.round(dialog.getBoundingClientRect().width)) / 2)}px`)
    expect(dialog.style.top).toBe(`${Math.round((window.innerHeight - Math.round(dialog.getBoundingClientRect().height)) / 2)}px`)
    expect(dialog.style.transform).toBe('scale(1) translateZ(0)')
    expect(document.querySelector('#confirm')?.getAttribute('role')).toBe('alertdialog')
    expect(document.querySelector('#confirm')?.getAttribute('aria-modal')).toBe('true')
    expect(document.querySelector('#confirm')?.getAttribute('aria-labelledby')).toBe('confirm-title')
    expect(document.querySelector('#confirm-cont')?.textContent).toContain('Continue?')
    expect(document.querySelector('#confirm .sapMDialogTitleGroup .sapMBar.sapMHeader-CTX')).not.toBeNull()
    const footerBar = document.querySelector('#confirm .sapMDialogFooter .sapMTB.sapMIBar-CTX.sapMFooter-CTX')
    expect(footerBar).not.toBeNull()
    expect(document.querySelector('#confirm .sapMDialogFooter .sapMTB.sapMFooter-CTX button')?.textContent).toBe('Continue')
    expect(document.activeElement?.textContent).toBe('Continue')

    document.querySelector('#confirm')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(api.getOpen()).toBe(false)
    expect(wrapper.emitted('afterClose')).toHaveLength(1)
    expect(document.activeElement).toBe(opener)
    wrapper.unmount()
    opener.remove()
  })

  it('keeps its centered geometry after Vue content rerenders', async () => {
    const wrapper = mount(Ui5Dialog, {
      attachTo: document.body,
      props: { id: 'centered-rerender-dialog', title: 'Initial title', open: true },
      slots: { default: '<p>Dialog content</p>' },
    })
    const api = wrapper.vm as unknown as Ui5DialogPublicApi
    await flushPromises()
    const dialog = document.querySelector<HTMLElement>('#centered-rerender-dialog')!
    const position = { left: dialog.style.left, top: dialog.style.top, transform: dialog.style.transform }

    api.setTitle('Updated title')
    await flushPromises()

    expect(dialog.style.left).toBe(position.left)
    expect(dialog.style.top).toBe(position.top)
    expect(dialog.style.transform).toBe(position.transform)
    expect(position.transform).toBe('scale(1) translateZ(0)')
    wrapper.unmount()
  })

  it('centers RTL dialogs from the right edge like OpenUI5', async () => {
    const previousDirection = document.documentElement.dir
    document.documentElement.dir = 'rtl'
    document.documentElement.classList.add('sapUiRtl')
    const wrapper = mount(Ui5Dialog, { attachTo: document.body, props: { id: 'rtl-centered-dialog', title: 'RTL dialog', open: true } })

    try {
      await flushPromises()
      const dialog = document.querySelector<HTMLElement>('#rtl-centered-dialog')!
      const width = Math.round(dialog.getBoundingClientRect().width)

      expect(dialog.style.left).toBe('auto')
      expect(dialog.style.right).toBe(`${Math.round((window.innerWidth - width) / 2)}px`)
    }
    finally {
      wrapper.unmount()
      document.documentElement.dir = previousDirection
      document.documentElement.classList.remove('sapUiRtl')
    }
  })

  it('uses the buttons aggregation slot instead of the begin/end button slots', async () => {
    const wrapper = mount(Ui5Dialog, {
      attachTo: document.body,
      props: { id: 'buttons-aggregation-dialog', title: 'Actions', open: true },
      slots: {
        beginButton: '<button>Ignored begin button</button>',
        endButton: '<button>Ignored end button</button>',
        buttons: '<button id="aggregation-action">Apply</button><button>Cancel</button>',
      },
    })
    await wrapper.vm.$nextTick()
    const footerButtons = [...document.querySelectorAll<HTMLButtonElement>('#buttons-aggregation-dialog .sapMDialogFooter button')]
    expect(footerButtons.map(button => button.textContent)).toEqual(['Apply', 'Cancel'])
    expect(footerButtons[0]?.classList.contains('sapMDialogBeginButton')).toBe(false)
    expect(footerButtons[1]?.classList.contains('sapMDialogEndButton')).toBe(false)
    wrapper.unmount()
  })

  it('supports SAP content aggregation methods and renders collection mutations', async () => {
    const first = h('span', { id: 'dialog-content-first' }, 'First')
    const second = h('span', { id: 'dialog-content-second' }, 'Second')
    const inserted = h('span', { id: 'dialog-content-inserted' }, 'Inserted')
    const wrapper = mount(Ui5Dialog, {
      attachTo: document.body,
      props: { id: 'content-aggregation-dialog', title: 'Content', open: true, content: [first, second] },
    })
    const api = wrapper.vm as unknown as Ui5DialogPublicApi

    expect(api.getContent()).toEqual([first, second])
    expect(api.indexOfContent(second)).toBe(1)
    expect(api.insertContent(inserted, 1).getContent()).toEqual([first, inserted, second])
    await wrapper.vm.$nextTick()
    const content = document.querySelector('#content-aggregation-dialog-scrollCont')!
    expect(content.textContent).toBe('FirstInsertedSecond')
    expect(content.querySelector('#dialog-content-inserted')).not.toBeNull()
    expect(wrapper.emitted('update:content')?.at(-1)?.[0]).toEqual([first, inserted, second])

    expect(api.removeContent(second)).toBe(second)
    expect(api.removeContent(99)).toBeNull()
    expect(api.removeAllContent()).toEqual([first, inserted])
    await wrapper.vm.$nextTick()
    expect(content.textContent).toBe('')
    expect(api.addContent(first).indexOfContent(first)).toBe(0)
    expect(api.destroyContent().getContent()).toEqual([])
    wrapper.unmount()
  })

  it('uses customHeader as the SAP header aggregation and ignores generated title properties', async () => {
    const wrapper = mount(Ui5Dialog, {
      attachTo: document.body,
      props: { id: 'custom-header-dialog', title: 'Ignored title', open: true },
      slots: { customHeader: '<div id="custom-dialog-header" class="sapMIBar">Custom header</div>' },
    })
    await wrapper.vm.$nextTick()

    const root = document.querySelector<HTMLElement>('#custom-header-dialog')!
    expect(root.querySelector('.sapMDialogHeader .sapMDialogTitleGroup #custom-dialog-header')?.textContent).toBe('Custom header')
    expect(root.querySelector('#custom-header-dialog-title')).toBeNull()
    expect(root.getAttribute('aria-labelledby')).toBeNull()
    wrapper.unmount()
  })

  it('keeps the fullscreen action in the header when showHeader is false', async () => {
    const wrapper = mount(Ui5Dialog, {
      attachTo: document.body,
      props: { id: 'fullscreen-without-title-dialog', title: 'Ignored title', showHeader: false, showFullScreenButton: true, open: true },
    })
    await wrapper.vm.$nextTick()

    const root = document.querySelector<HTMLElement>('#fullscreen-without-title-dialog')!
    expect(root.querySelector('#fullscreen-without-title-dialog-fullscreen')?.getAttribute('aria-label')).toBe('Maximize')
    expect(root.querySelector('#fullscreen-without-title-dialog-title')).toBeNull()
    expect(root.querySelector('.sapMDialogHeader')).not.toBeNull()
    wrapper.unmount()
  })

  it('renders a subHeader even when the generated title header is hidden', async () => {
    const wrapper = mount(Ui5Dialog, {
      attachTo: document.body,
      props: { id: 'subheader-only-dialog', title: 'Ignored title', showHeader: false, open: true },
      slots: { subHeader: '<div class="sapMIBar">Subheader content</div>' },
    })
    await wrapper.vm.$nextTick()

    const root = document.querySelector<HTMLElement>('#subheader-only-dialog')!
    expect(root.classList.contains('sapMDialogWithSubHeader')).toBe(true)
    const subHeader = root.querySelector<HTMLElement>('.sapMDialogHeader .sapMDialogSubHeader')
    expect(subHeader?.textContent).toBe('Subheader content')
    expect(subHeader?.style.top).toBe('0px')
    expect(root.querySelector('#subheader-only-dialog-title')).toBeNull()
    wrapper.unmount()
  })

  it('supports the customHeader and subHeader aggregation APIs', async () => {
    const initialHeader = h('div', { id: 'dialog-api-custom-header', class: 'sapMIBar' }, 'Custom header')
    const nextHeader = h('div', { id: 'dialog-api-next-header', class: 'sapMIBar' }, 'Updated header')
    const subHeader = h('div', { id: 'dialog-api-subheader', class: 'sapMIBar' }, 'Subheader')
    const nextSubHeader = h('div', { id: 'dialog-api-next-subheader', class: 'sapMIBar' }, 'Updated subheader')
    const wrapper = mount(Ui5Dialog, {
      attachTo: document.body,
      props: { id: 'dialog-header-aggregations', title: 'Ignored', open: true, customHeader: initialHeader, subHeader },
    })
    const api = wrapper.vm as unknown as Ui5DialogPublicApi
    await wrapper.vm.$nextTick()

    expect(api.getCustomHeader()).toBe(initialHeader)
    expect(api.getSubHeader()).toBe(subHeader)
    expect(api.getMetadata().getPublicMethods()).toEqual(expect.arrayContaining(['setCustomHeader', 'setSubHeader']))
    expect(document.querySelector('#dialog-api-custom-header')?.textContent).toBe('Custom header')
    expect(document.querySelector('#dialog-api-subheader')?.textContent).toBe('Subheader')
    expect(document.querySelector('#dialog-header-aggregations-title')).toBeNull()

    api.setCustomHeader(nextHeader).setSubHeader(nextSubHeader)
    await wrapper.vm.$nextTick()
    expect(api.getCustomHeader()).toBe(nextHeader)
    expect(api.getSubHeader()).toBe(nextSubHeader)
    expect(document.querySelector('#dialog-api-next-header')?.textContent).toBe('Updated header')
    expect(document.querySelector('#dialog-api-next-subheader')?.textContent).toBe('Updated subheader')
    expect(wrapper.emitted('update:customHeader')).toEqual([[nextHeader]])
    expect(wrapper.emitted('update:subHeader')).toEqual([[nextSubHeader]])

    api.destroyCustomHeader().destroySubHeader()
    await wrapper.vm.$nextTick()
    expect(api.getCustomHeader()).toBeNull()
    expect(api.getSubHeader()).toBeNull()
    expect(document.querySelector('#dialog-api-next-header')).toBeNull()
    expect(document.querySelector('#dialog-api-next-subheader')).toBeNull()
    wrapper.unmount()
  })

  it('passes Dialog title alignment to a Bar used as customHeader', async () => {
    const customHeader = h(Ui5Bar, { titleAlignment: 'Center' })
    const wrapper = mount(Ui5Dialog, { attachTo: document.body, props: { id: 'dialog-custom-header-alignment', open: true, titleAlignment: 'Auto', customHeader } })
    const api = wrapper.vm as unknown as Ui5DialogPublicApi
    await flushPromises()

    expect(wrapper.findComponent(Ui5Bar).props('titleAlignment')).toBe('Auto')
    api.setTitleAlignment('Start')
    await wrapper.vm.$nextTick()
    expect(wrapper.findComponent(Ui5Bar).props('titleAlignment')).toBe('Start')
    wrapper.unmount()
  })

  it('keeps keyboard focus inside the open dialog and applies ARIA associations', async () => {
    const opener = document.createElement('button')
    opener.id = 'dialog-focus-opener'
    const label = document.createElement('span')
    label.id = 'dialog-external-label'
    const description = document.createElement('span')
    description.id = 'dialog-external-description'
    document.body.append(opener, label, description)
    opener.focus()
    const wrapper = mount(Ui5Dialog, {
      attachTo: document.body,
      props: { id: 'focus-cycle-dialog', title: 'Focus cycle', open: true, ariaLabelledBy: ['dialog-external-label'], ariaDescribedBy: ['dialog-external-description'] },
      slots: { default: '<button id="dialog-first-action">First</button>', endButton: '<button id="dialog-last-action">Last</button>' },
    })
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    const first = document.querySelector<HTMLButtonElement>('#dialog-first-action')!
    const last = document.querySelector<HTMLButtonElement>('#dialog-last-action')!
    const dialog = document.querySelector<HTMLElement>('#focus-cycle-dialog')!
    const api = wrapper.vm as unknown as Ui5DialogPublicApi
    expect(dialog.getAttribute('aria-labelledby')).toBe('focus-cycle-dialog-title dialog-external-label')
    expect(dialog.getAttribute('aria-describedby')).toBe('dialog-external-description')
    api.addAriaLabelledBy('additional-label').addAriaDescribedBy('additional-description')
    await wrapper.vm.$nextTick()
    expect(dialog.getAttribute('aria-labelledby')).toBe('focus-cycle-dialog-title dialog-external-label additional-label')
    expect(dialog.getAttribute('aria-describedby')).toBe('dialog-external-description additional-description')
    expect(api.removeAriaLabelledBy('additional-label')).toBe('additional-label')
    expect(api.removeAllAriaDescribedBy()).toEqual(['dialog-external-description', 'additional-description'])

    first.focus()
    first.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true, cancelable: true }))
    expect(document.activeElement).toBe(last)
    last.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }))
    expect(document.activeElement).toBe(first)

    wrapper.unmount()
    opener.remove()
    label.remove()
    description.remove()
  })

  it('exposes the initialFocus association and applies API and prop updates on each open', async () => {
    const wrapper = mount(Ui5Dialog, {
      attachTo: document.body,
      props: { id: 'initial-focus-association', title: 'Focus target', open: false },
      slots: {
        default: '<button id="first-focus-target">First</button><button id="second-focus-target">Second</button>',
      },
    })
    const api = wrapper.vm as unknown as Ui5DialogPublicApi

    expect(api.getMetadata().getPublicMethods()).toContain('setInitialFocus')
    expect(api.getInitialFocus()).toBeNull()
    api.setInitialFocus('first-focus-target')
    expect(api.getInitialFocus()).toBe('first-focus-target')
    expect(wrapper.emitted('update:initialFocus')).toEqual([['first-focus-target']])
    api.open()
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(document.activeElement?.id).toBe('first-focus-target')
    api.close()
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()

    await wrapper.setProps({ initialFocus: { getId: () => 'second-focus-target' } })
    expect(api.getInitialFocus()).toBe('second-focus-target')
    api.open()
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(document.activeElement?.id).toBe('second-focus-target')
    wrapper.unmount()
  })

  it('renders the buttons aggregation prop and exposes SAP aggregation methods', async () => {
    const firstButton = h(Ui5Button, { id: 'dialog-aggregation-first', text: 'First' })
    const secondButton = h(Ui5Button, { id: 'dialog-aggregation-second', text: 'Second' })
    const insertedButton = h(Ui5Button, { id: 'dialog-aggregation-inserted', text: 'Inserted' })
    const wrapper = mount(Ui5Dialog, {
      attachTo: document.body,
      props: { id: 'buttons-aggregation-dialog', open: true, buttons: [firstButton, secondButton] },
    })
    const api = wrapper.vm as unknown as Ui5DialogPublicApi
    await wrapper.vm.$nextTick()

    expect(api.getMetadata().getPublicMethods()).toContain('addButton')
    expect(api.getButtons()).toEqual([firstButton, secondButton])
    expect(api.indexOfButton(secondButton)).toBe(1)
    expect(document.querySelector('#buttons-aggregation-dialog .sapMDialogFooter')?.textContent).toContain('First')
    expect(document.querySelector('#buttons-aggregation-dialog .sapMDialogFooter')?.textContent).toContain('Second')

    api.insertButton(insertedButton, 1)
    await wrapper.vm.$nextTick()
    expect(api.getButtons()).toEqual([firstButton, insertedButton, secondButton])
    expect(document.querySelector('#dialog-aggregation-inserted')).not.toBeNull()
    expect(api.removeButton(insertedButton)).toBe(insertedButton)
    expect(api.removeButton(0)).toBe(firstButton)
    expect(api.removeButton(99)).toBeNull()
    expect(api.removeAllButtons()).toEqual([secondButton])
    expect(api.getButtons()).toEqual([])
    api.addButton(firstButton)
    api.destroyButtons()
    expect(api.getButtons()).toEqual([])
    expect(wrapper.emitted('update:buttons')).toHaveLength(6)
    wrapper.unmount()
  })

  it('supports beginButton and endButton aggregations through props and imperative SAP APIs', async () => {
    const beginButton = h(Ui5Button, { text: 'Back' })
    const endButton = h(Ui5Button, { text: 'Continue', type: 'Emphasized' })
    const wrapper = mount(Ui5Dialog, {
      attachTo: document.body,
      props: { id: 'begin-end-button-dialog', open: true, title: 'Actions', beginButton },
    })
    const api = wrapper.vm as unknown as Ui5DialogPublicApi
    await wrapper.vm.$nextTick()

    expect(api.getBeginButton()).toBe(beginButton)
    expect(api.getEndButton()).toBeNull()
    expect(api.getMetadata().getPublicMethods()).toContain('setBeginButton')
    expect(document.querySelector('#begin-end-button-dialog .sapMDialogBeginButton')?.textContent).toContain('Back')

    expect(api.setEndButton(endButton).getEndButton()).toBe(endButton)
    await wrapper.vm.$nextTick()
    expect(api.getEndButton()).toBe(endButton)
    expect(api.getButtons()).toEqual([beginButton, endButton])
    expect(api.getAggregation('buttons')).toEqual([beginButton, endButton])
    expect(document.querySelector('#begin-end-button-dialog .sapMDialogEndButton')?.textContent).toContain('Continue')
    expect(wrapper.emitted('update:endButton')).toEqual([[endButton]])

    const parentBeginButton = h(Ui5Button, { text: 'Parent Back' })
    await wrapper.setProps({ beginButton: parentBeginButton })
    expect(api.getBeginButton()).toBe(parentBeginButton)
    expect(document.querySelector('#begin-end-button-dialog .sapMDialogBeginButton')?.textContent).toContain('Parent Back')

    api.setBeginButton(null).setEndButton(null)
    await wrapper.vm.$nextTick()
    expect(api.getBeginButton()).toBeNull()
    expect(api.getEndButton()).toBeNull()
    expect(api.getButtons()).toEqual([])
    expect(api.setAggregation('buttons', [beginButton]).getAggregation('buttons')).toEqual([beginButton])
    api.destroyAggregation('buttons')
    expect(api.getButtons()).toEqual([])
    expect(wrapper.emitted('update:beginButton')).toEqual([[null]])

    const legacyLeftButton = h(Ui5Button, { id: 'legacy-left-button', text: 'Legacy left' })
    const legacyRightButton = h(Ui5Button, { id: 'legacy-right-button', text: 'Legacy right' })
    expect(api.setLeftButton(legacyLeftButton).getBeginButton()).toBe(legacyLeftButton)
    expect(api.getLeftButton()).toBe('legacy-left-button')
    expect(api.setRightButton(legacyRightButton).getEndButton()).toBe(legacyRightButton)
    expect(api.getRightButton()).toBe('legacy-right-button')
    expect(api.getMetadata().hasAggregation('leftButton')).toBe(false)
    expect(api.getMetadata().hasAggregation('rightButton')).toBe(false)
    expect(api.getMetadata().hasAssociation('leftButton')).toBe(true)
    expect(api.getMetadata().hasAssociation('rightButton')).toBe(true)
    expect(api.getMetadata().hasAssociation('initialFocus')).toBe(true)
    expect(api.getMetadata().hasAggregation('initialFocus')).toBe(false)
    await wrapper.vm.$nextTick()
    expect(document.querySelector('#begin-end-button-dialog .sapMDialogBeginButton')?.textContent).toContain('Legacy left')
    expect(document.querySelector('#begin-end-button-dialog .sapMDialogEndButton')?.textContent).toContain('Legacy right')
    expect(wrapper.emitted('update:leftButton')).toEqual([['legacy-left-button']])
    expect(wrapper.emitted('update:rightButton')).toEqual([['legacy-right-button']])
    expect(api.getMetadata().getPublicMethods()).toEqual(expect.arrayContaining(['destroyBeginButton', 'destroyEndButton']))
    api.destroyBeginButton()
    api.destroyEndButton()
    await wrapper.vm.$nextTick()
    expect(api.getBeginButton()).toBeNull()
    expect(api.getEndButton()).toBeNull()
    expect(document.querySelector('#begin-end-button-dialog .sapMDialogBeginButton')).toBeNull()
    expect(document.querySelector('#begin-end-button-dialog .sapMDialogEndButton')).toBeNull()
    expect(wrapper.emitted('update:beginButton')?.at(-1)).toEqual([null])
    expect(wrapper.emitted('update:endButton')?.at(-1)).toEqual([null])
    wrapper.unmount()
  })

  it('supports the footer aggregation and replaces the generated button toolbar', async () => {
    const initialFooter = h('div', { id: 'dialog-footer-initial', class: 'sapMTB' }, 'Custom footer')
    const updatedFooter = h('div', { id: 'dialog-footer-updated', class: 'sapMTB' }, 'Updated footer')
    const wrapper = mount(Ui5Dialog, {
      attachTo: document.body,
      props: { id: 'footer-aggregation-dialog', open: true, footer: initialFooter, buttons: [h('button', null, 'Ignored action')] },
    })
    const api = wrapper.vm as unknown as Ui5DialogPublicApi

    expect(api.getFooter()).toBe(initialFooter)
    expect(api.getMetadata().getPublicMethods()).toEqual(expect.arrayContaining(['getFooter', 'setFooter', 'destroyFooter']))
    await wrapper.vm.$nextTick()
    expect(document.querySelector('#footer-aggregation-dialog .sapMDialogFooter')?.textContent).toBe('Custom footer')
    expect(document.querySelector('#footer-aggregation-dialog .sapMDialogFooter button')).toBeNull()

    expect(api.setFooter(updatedFooter).getFooter()).toBe(updatedFooter)
    await wrapper.vm.$nextTick()
    expect(api.getFooter()).toBe(updatedFooter)
    expect(document.querySelector('#dialog-footer-initial')).toBeNull()
    expect(document.querySelector('#dialog-footer-updated')?.textContent).toBe('Updated footer')
    expect(wrapper.emitted('update:footer')).toEqual([[updatedFooter]])

    api.destroyFooter()
    await wrapper.vm.$nextTick()
    expect(api.getFooter()).toBeNull()
    expect(document.querySelector('#dialog-footer-updated')).toBeNull()
    expect(wrapper.emitted('update:footer')?.at(-1)).toEqual([null])

    wrapper.unmount()
  })

  it('allows beforeClose to cancel closing and exposes the pinned metadata', () => {
    const wrapper = mount(Ui5Dialog, {
      props: { id: 'prevent-close', title: 'Still open', open: true },
      attrs: { onBeforeClose: (event: { preventDefault: () => void }) => event.preventDefault() },
    })
    const api = wrapper.vm as unknown as Ui5DialogPublicApi
    api.close()
    expect(api.getOpen()).toBe(true)
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([true])
    expect(api.getMetadata().getName()).toBe('sap.m.Dialog')
    expect(api.isA(['sap.m.Dialog', 'sap.ui.core.Control'])).toBe(true)
    expect(api.isA('sap.ui.core.PopupInterface')).toBe(true)
    expect(api.getMetadata().getInterfaces()).toContain('sap.ui.core.PopupInterface')
    const missingPublicMethods = api.getMetadata().getPublicMethods().filter(method => typeof (api as unknown as Record<string, unknown>)[method] !== 'function')
    expect(missingPublicMethods).toEqual([])
  })

  it('supports the generated attach, detach and fire lifecycle event API', () => {
    const wrapper = mount(Ui5Dialog, { props: { id: 'dialog-event-api' } })
    const api = wrapper.vm as unknown as Ui5DialogPublicApi
    const listener = { name: 'listener' }
    const data = { marker: 42 }
    const handler = vi.fn((_event: Ui5DialogEvent, _eventData?: unknown) => {})

    api.attachBeforeClose(data, handler, listener)
    api.fireBeforeClose({ origin: 'keyboard' })
    expect(handler).toHaveBeenCalledTimes(1)
    expect(handler.mock.contexts[0]).toBe(listener)
    expect(handler.mock.calls[0]?.[0]?.getSource().getId()).toBe('dialog-event-api')
    expect(handler.mock.calls[0]?.[0]?.getParameter('origin')).toBe('keyboard')
    expect(handler.mock.calls[0]?.[1]).toBe(data)
    api.detachBeforeClose(handler, listener)
    api.fireBeforeClose({ origin: 'keyboard' })
    expect(handler).toHaveBeenCalledTimes(1)

    wrapper.unmount()
  })

  it('reports the begin/end button instance as close origin and null for programmatic close', async () => {
    let api!: Ui5DialogPublicApi
    const beginButton = h(Ui5Button, {
      text: 'Save',
      onPress: () => api.close(),
    })
    const wrapper = mount(Ui5Dialog, {
      attachTo: document.body,
      props: { id: 'close-origin-dialog', title: 'Origin', open: true, beginButton },
    })
    api = wrapper.vm as unknown as Ui5DialogPublicApi
    await flushPromises()
    ;(document.querySelector('#close-origin-dialog .sapMDialogBeginButton') as HTMLButtonElement).click()
    await flushPromises()

    const buttonClose = wrapper.emitted('beforeClose')?.[0]?.[0] as Ui5DialogEvent | undefined
    const buttonOrigin = buttonClose?.getParameter('origin') as { getText: () => string, getMetadata: () => { getName: () => string } } | null
    expect(buttonOrigin?.getText()).toBe('Save')
    expect(buttonOrigin?.getMetadata().getName()).toBe('sap.m.Button')
    const afterButtonClose = wrapper.emitted('afterClose')?.[0]?.[0] as Ui5DialogEvent | undefined
    expect(afterButtonClose?.getParameter('origin')).toBe(buttonOrigin)

    api.open()
    await flushPromises()
    api.close()
    await flushPromises()
    const programmaticClose = wrapper.emitted('beforeClose')?.[1]?.[0] as Ui5DialogEvent | undefined
    expect(programmaticClose?.getParameter('origin')).toBeNull()

    api.open()
    await flushPromises()
    const beginButtonElement = document.querySelector<HTMLElement>('#close-origin-dialog .sapMDialogBeginButton')!
    beginButtonElement.focus()
    beginButtonElement.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    await flushPromises()
    const escapeClose = wrapper.emitted('beforeClose')?.[2]?.[0] as Ui5DialogEvent | undefined
    expect(escapeClose?.getParameter('origin')).toBeNull()
    wrapper.unmount()
  })

  it('supports an initially open controlled dialog and cancellable beforeOpen', async () => {
    const wrapper = mount(Ui5Dialog, {
      attachTo: document.body,
      props: { id: 'initial-dialog', title: 'Initial', open: true },
      attrs: { onBeforeOpen: (event: { preventDefault: () => void }) => event.preventDefault() },
    })
    await wrapper.vm.$nextTick()
    expect(document.querySelector('#initial-dialog')).toBeNull()
    expect(wrapper.emitted('update:open')).toContainEqual([false])
    wrapper.unmount()
  })

  it('uses the escape handler promise to allow or prevent closing', async () => {
    // Vue drops a DOM event stamped no later than the moment its listener was attached (runtime-dom
    // createInvoker: `e._vts <= invoker.attached`). The dialog root has a capture and a bubble keydown
    // listener, so an Escape dispatched within the millisecond of mounting would skip onKeydown.
    const afterAttach = () => new Promise(resolve => setTimeout(resolve, 2))
    let rejectClose!: () => void
    const rejected = mount(Ui5Dialog, {
      attachTo: document.body,
      props: {
        id: 'escape-rejected',
        open: true,
        escapeHandler: ({ reject }) => { rejectClose = reject },
      },
    })
    const rejectedApi = rejected.vm as unknown as Ui5DialogPublicApi
    await rejected.vm.$nextTick()
    await afterAttach()
    document.querySelector('#escape-rejected')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    expect(rejectedApi.getOpen()).toBe(true)
    rejectClose()
    await flushPromises()
    expect(rejectedApi.getOpen()).toBe(true)
    expect(rejected.emitted('afterClose')).toBeUndefined()
    rejected.unmount()

    let allowClose!: () => void
    const resolved = mount(Ui5Dialog, {
      attachTo: document.body,
      props: {
        id: 'escape-resolved',
        open: true,
        escapeHandler: ({ resolve }) => { allowClose = resolve },
      },
    })
    const resolvedApi = resolved.vm as unknown as Ui5DialogPublicApi
    await resolved.vm.$nextTick()
    await afterAttach()
    document.querySelector('#escape-resolved')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    expect(resolvedApi.getOpen()).toBe(true)
    allowClose()
    await flushPromises()
    await resolved.vm.$nextTick()
    expect(resolvedApi.getOpen()).toBe(false)
    expect(resolved.emitted('afterClose')).toHaveLength(1)
    resolved.unmount()
  })

  it('exposes escapeHandler property accessors and update events', () => {
    const wrapper = mount(Ui5Dialog)
    const api = wrapper.vm as unknown as Ui5DialogPublicApi
    const escapeHandler = () => {}
    expect(api.getEscapeHandler()).toBeNull()
    expect(api.getMetadata().getProperty('escapeHandler')?.defaultValue).toBeNull()
    expect(api.getMetadata().getPublicMethods()).toContain('setEscapeHandler')
    expect(api.setEscapeHandler(escapeHandler).getId()).toBe(api.getId())
    expect(api.getEscapeHandler()).toBe(escapeHandler)
    expect(wrapper.emitted('update:escapeHandler')).toEqual([[escapeHandler]])
    wrapper.unmount()
  })

  it('closes after successful Vue Router navigation unless closeOnNavigation is disabled', async () => {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        { path: '/', component: { template: '<div />' } },
        { path: '/next', component: { template: '<div />' } },
        { path: '/blocked', component: { template: '<div />' } },
      ],
    })
    await router.push('/')
    await router.isReady()
    router.beforeEach(to => to.path !== '/blocked')
    const closeOnNavigation = mount(Ui5Dialog, {
      attachTo: document.body,
      global: { plugins: [router] },
      props: { id: 'navigation-dialog', open: true },
    })
    const keepOpen = mount(Ui5Dialog, {
      attachTo: document.body,
      global: { plugins: [router] },
      props: { id: 'persistent-navigation-dialog', open: true, closeOnNavigation: false },
    })
    const dialogApi = closeOnNavigation.vm as unknown as Ui5DialogPublicApi
    const persistentApi = keepOpen.vm as unknown as Ui5DialogPublicApi

    expect(dialogApi.getCloseOnNavigation()).toBe(true)
    expect(persistentApi.getCloseOnNavigation()).toBe(false)
    await router.push('/next')
    await flushPromises()
    await closeOnNavigation.vm.$nextTick()
    await keepOpen.vm.$nextTick()
    expect(dialogApi.isOpen()).toBe(false)
    expect(persistentApi.isOpen()).toBe(true)
    expect(closeOnNavigation.emitted('afterClose')).toHaveLength(1)
    expect(dialogApi.getMetadata().getProperty('closeOnNavigation')?.defaultValue).toBe(true)

    dialogApi.open()
    await closeOnNavigation.vm.$nextTick()
    await router.push('/blocked')
    await flushPromises()
    expect(dialogApi.isOpen()).toBe(true)
    dialogApi.setCloseOnNavigation(false)
    expect(dialogApi.getCloseOnNavigation()).toBe(false)
    expect(closeOnNavigation.emitted('update:closeOnNavigation')).toEqual([[false]])
    await router.push('/')
    await flushPromises()
    expect(dialogApi.isOpen()).toBe(true)
    closeOnNavigation.unmount()
    keepOpen.unmount()
  })

  it('toggles fullscreen from the SAP button and keyboard shortcut', async () => {
    const wrapper = mount(Ui5Dialog, {
      attachTo: document.body,
      props: { id: 'fullscreen-dialog', title: 'Fullscreen', open: true, showFullScreenButton: true },
      slots: { beginButton: '<button>Cancel</button>' },
    })
    const api = wrapper.vm as unknown as Ui5DialogPublicApi
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    const dialog = document.querySelector<HTMLElement>('#fullscreen-dialog')!
    const button = document.querySelector<HTMLButtonElement>('#fullscreen-dialog-fullscreen')!

    expect(button.getAttribute('aria-label')).toBe('Maximize')
    expect(button.getAttribute('aria-keyshortcuts')).toBe('Shift+Ctrl+F')
    expect(document.activeElement).toBe(dialog.querySelector('.sapMDialogFooter button'))
    button.click()
    await wrapper.vm.$nextTick()
    expect(api.getStretch()).toBe(true)
    expect(dialog.classList.contains('sapMDialogStretched')).toBe(true)
    expect(dialog.style.left).toBe(`${Math.round(window.innerWidth * 0.05)}px`)
    expect(dialog.style.top).toBe(`${Math.round(window.innerHeight * 0.03)}px`)
    expect(dialog.style.maxWidth).toBe(`${Math.floor(window.innerWidth * 0.9)}px`)
    expect(dialog.style.maxHeight).toBe(`${Math.round(window.innerHeight * 0.94) - Number.parseFloat(dialog.style.paddingTop)}px`)
    expect(dialog.style.transform).toBe('none')
    expect(wrapper.emitted('update:stretch')).toEqual([[true]])
    expect(document.querySelector<HTMLButtonElement>('#fullscreen-dialog-fullscreen')?.getAttribute('aria-label')).toBe('Restore')

    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'f', ctrlKey: true, shiftKey: true, bubbles: true, cancelable: true }))
    await wrapper.vm.$nextTick()
    expect(api.getStretch()).toBe(false)
    expect(wrapper.emitted('update:stretch')).toEqual([[true], [false]])
    document.querySelector<HTMLElement>('#fullscreen-dialog .sapMDialogHeader')!.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))
    await wrapper.vm.$nextTick()
    expect(api.getStretch()).toBe(true)
    expect(wrapper.emitted('update:stretch')).toEqual([[true], [false], [true]])
    expect(api.getMetadata().getPublicMethods()).toContain('setStretch')
    wrapper.unmount()
  })

  it('supports pointer and keyboard move/resize interactions', async () => {
    const wrapper = mount(Ui5Dialog, {
      attachTo: document.body,
      props: { id: 'move-resize-dialog', title: 'Move and resize', open: true, draggable: true, resizable: true, contentWidth: '400px', contentHeight: '300px' },
    })
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    const dialog = document.querySelector<HTMLElement>('#move-resize-dialog')!
    vi.spyOn(dialog, 'getBoundingClientRect').mockReturnValue({
      x: 100,
      y: 100,
      width: 400,
      height: 300,
      top: 100,
      right: 500,
      bottom: 400,
      left: 100,
      toJSON: () => ({}),
    } as DOMRect)
    const pointerEvent = (type: string, clientX: number, clientY: number) => {
      const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX, clientY })
      Object.defineProperty(event, 'pointerId', { value: 1 })
      return event
    }
    const header = dialog.querySelector<HTMLElement>('.sapMDialogHeader')!
    header.dispatchEvent(pointerEvent('pointerdown', 120, 120))
    expect(dialog.classList.contains('sapMDialogDisableSelection')).toBe(true)
    header.dispatchEvent(pointerEvent('pointermove', 145, 130))
    await wrapper.vm.$nextTick()
    expect(dialog.classList.contains('sapMDialogDraggable')).toBe(true)
    expect(dialog.style.left).toBe('125px')
    expect(dialog.style.top).toBe('110px')
    window.dispatchEvent(pointerEvent('pointerup', 145, 130))
    expect(dialog.classList.contains('sapMDialogDisableSelection')).toBe(false)

    const resizeHandle = dialog.querySelector<HTMLElement>('.sapMDialogResizeHandle')!
    resizeHandle.dispatchEvent(pointerEvent('pointerdown', 200, 200))
    window.dispatchEvent(pointerEvent('pointermove', 230, 240))
    await wrapper.vm.$nextTick()
    expect(dialog.style.width).toBe('430px')
    expect(dialog.style.height).toBe('340px')
    expect(dialog.style.boxSizing).toBe('border-box')
    window.dispatchEvent(pointerEvent('pointerup', 230, 240))

    const keyboardHandle = dialog.querySelector<HTMLElement>('.sapMDialogDragAndResizeHandler')!
    keyboardHandle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }))
    await wrapper.vm.$nextTick()
    expect(dialog.style.left).toBe('141px')
    keyboardHandle.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', shiftKey: true, bubbles: true, cancelable: true }))
    await wrapper.vm.$nextTick()
    expect(dialog.style.height).toBe('356px')
    wrapper.unmount()
  })

  it('resizes from the left edge in RTL while preserving the right edge', async () => {
    document.documentElement.classList.add('sapUiRtl')
    const wrapper = mount(Ui5Dialog, {
      attachTo: document.body,
      props: { id: 'rtl-resize-dialog', title: 'RTL resize', open: true, resizable: true, contentWidth: '400px', contentHeight: '300px' },
    })
    try {
      await wrapper.vm.$nextTick()
      await wrapper.vm.$nextTick()
      const dialog = document.querySelector<HTMLElement>('#rtl-resize-dialog')!
      vi.spyOn(dialog, 'getBoundingClientRect').mockReturnValue({
        x: 100,
        y: 100,
        width: 400,
        height: 300,
        top: 100,
        right: 500,
        bottom: 400,
        left: 100,
        toJSON: () => ({}),
      } as DOMRect)
      const handle = dialog.querySelector<HTMLElement>('.sapMDialogResizeHandle')!
      const pointerEvent = (type: string, clientX: number, clientY: number) => {
        const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX, clientY })
        Object.defineProperty(event, 'pointerId', { value: 1 })
        return event
      }

      handle.dispatchEvent(pointerEvent('pointerdown', 104, 390))
      window.dispatchEvent(pointerEvent('pointermove', 124, 410))
      await wrapper.vm.$nextTick()

      expect(dialog.style.left).toBe('120px')
      expect(dialog.style.width).toBe('380px')
      expect(dialog.style.height).toBe('320px')
      expect(Number.parseFloat(dialog.style.left) + Number.parseFloat(dialog.style.width)).toBe(500)
      window.dispatchEvent(pointerEvent('pointerup', 124, 410))
    }
    finally {
      wrapper.unmount()
      document.documentElement.classList.remove('sapUiRtl')
    }
  })

  it('stretches on phone widths when the deprecated stretchOnPhone property is enabled', async () => {
    vi.stubGlobal('matchMedia', vi.fn(() => ({
      matches: true,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    })))
    const wrapper = mount(Ui5Dialog, {
      props: { id: 'phone-dialog', open: true, stretchOnPhone: true, showFullScreenButton: true, contentWidth: '40rem' },
    })
    await wrapper.vm.$nextTick()
    const dialog = document.querySelector<HTMLElement>('#phone-dialog')!
    expect(dialog.classList.contains('sapMDialogStretched')).toBe(true)
    expect(dialog.style.width).toBe('auto')
    expect(dialog.style.left).toBe('0px')
    expect(dialog.style.top).toBe('0px')
    expect(dialog.style.maxWidth).toBe(`${window.innerWidth}px`)
    expect(dialog.style.maxHeight).toBe(`${window.innerHeight - Number.parseFloat(dialog.style.paddingTop)}px`)
    expect(document.querySelector('#phone-dialog-fullscreen')).toBeNull()
    wrapper.unmount()
    vi.unstubAllGlobals()
  })

  it('renders the resize handle for fine-pointer desktops at narrow widths and hides it for coarse pointers', async () => {
    for (const [pointerFine, expectedHandle] of [[true, true], [false, false]] as const) {
      vi.stubGlobal('matchMedia', vi.fn((query: string) => ({
        matches: query === '(max-width: 600px)' || (query === '(pointer: fine)' && pointerFine),
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      })))
      const wrapper = mount(Ui5Dialog, {
        attachTo: document.body,
        props: { id: `pointer-dialog-${pointerFine}`, open: true, resizable: true },
      })
      await wrapper.vm.$nextTick()
      expect(Boolean(document.querySelector(`#pointer-dialog-${pointerFine} .sapMDialogResizeHandle`))).toBe(expectedHandle)
      wrapper.unmount()
    }
    vi.unstubAllGlobals()
  })
  it('focuses the dialog instead of opening the mobile keyboard for an initial input', async () => {
    const ua = vi.spyOn(navigator, 'userAgent', 'get').mockReturnValue('Mozilla/5.0 (Linux; Android 15; Pixel 9) Mobile')
    const wrapper = mount(Ui5Dialog, { attachTo: document.body, props: { id: 'mobile-input-dialog', open: true, initialFocus: 'mobile-initial-input' }, slots: { default: '<input id="mobile-initial-input">' } })
    await flushPromises()
    expect(document.activeElement?.id).toBe('mobile-input-dialog')
    document.getElementById('mobile-initial-input')!.focus()
    expect(document.activeElement?.id).toBe('mobile-initial-input')
    wrapper.unmount()
    ua.mockRestore()
  })
})

describe('sap.m.Dialog drag and resize DOM like SAPUI5 1.153', () => {
  it('renders the handle, its texts and the resize grip in renderer order', async () => {
    const wrapper = mount(Ui5Dialog, { props: { id: 'rd', title: 'Resize me', resizable: true, draggable: true, open: true }, attachTo: document.body })
    await nextTick()
    const root = document.getElementById('rd')!
    expect(root.getAttribute('aria-describedby')).toBe('rd-ariaDescribedbyText')
    expect(document.getElementById('rd-ariaDescribedbyText')?.textContent).toBe('Tab to the end of dialog to reach drag and resize handle.')
    const handler = document.getElementById('rd-dragAndResizeHandler')!
    expect(handler.className).toBe('sapMDialogDragAndResizeHandler')
    expect(handler.getAttribute('aria-label')).toBe('Drag and Resize Dialog')
    expect(handler.getAttribute('aria-roledescription')).toBe('Handle')
    expect(document.getElementById('rd-describedbyDragAndResizeHandleText')?.textContent).toBe('Use arrow keys to move, Shift+arrow keys to resize')
    expect(root.querySelector('.sapMDialogResizeHandleIcon')?.getAttribute('title')).toBe('Drag handle to resize (shift+arrow)')
    expect(root.querySelector('.sapMDialogHeader')?.getAttribute('aria-label')).toBe('Header')
    expect(root.querySelector('#rd-cont')?.classList.contains('sapUiScrollDelegate')).toBe(true)
    // Order: hint text, resize grip, handle, handle text, header.
    expect(Array.from(root.children).slice(0, 5).map(child => child.id || child.className.split(' ')[0])).toEqual(['rd-ariaDescribedbyText', 'sapMDialogResizeHandle', 'rd-dragAndResizeHandler', 'rd-describedbyDragAndResizeHandleText', 'sapMDialogHeader'])
    wrapper.unmount()
  })

  it('uses the drag-only and resize-only texts', async () => {
    const drag = mount(Ui5Dialog, { props: { id: 'dd', title: 'T', draggable: true, open: true }, attachTo: document.body })
    await nextTick()
    expect(document.getElementById('dd-dragAndResizeHandler')?.getAttribute('aria-label')).toBe('Drag Dialog')
    expect(document.getElementById('dd-describedbyDragAndResizeHandleText')?.textContent).toBe('Use arrow keys to move')
    expect(document.querySelector('#dd .sapMDialogResizeHandle')).toBeNull()
    drag.unmount()
  })
})
