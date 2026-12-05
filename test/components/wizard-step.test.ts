import type { Ui5WizardStepEvent, Ui5WizardStepPublicApi } from '../../packages/ui5-vue/src/ui5WizardStep'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h, nextTick, reactive } from 'vue'
import { Ui5CustomData } from '../../packages/ui5-vue/src/ui5CustomData'
import Ui5Text from '../../packages/ui5-vue/src/Ui5Text.vue'
import Ui5Wizard from '../../packages/ui5-vue/src/Ui5Wizard.vue'
import Ui5WizardStep from '../../packages/ui5-vue/src/Ui5WizardStep.vue'

describe('sap.m.WizardStep', () => {
  it('implements every public method declared by its metadata', () => {
    const wrapper = mount(Ui5WizardStep)
    const api = wrapper.vm as unknown as Ui5WizardStepPublicApi
    const missing = api.getMetadata().getAllPublicMethods().filter(name => typeof (api as unknown as Record<string, unknown>)[name] !== 'function')

    expect(missing).toEqual([])
    wrapper.unmount()
  })

  it('applies managed settings and clones properties and children', async () => {
    const wrapper = mount(Ui5WizardStep, {
      props: { id: 'wizard-step-copy-source', title: 'Address' },
      slots: { default: () => [h(Ui5Text, { id: 'wizard-step-copy-child', text: 'Street' })] },
    })
    const api = wrapper.vm as unknown as Ui5WizardStepPublicApi

    expect(api.applySettings({ title: 'Delivery', optional: true, nextStep: 'review' }).getTitle()).toBe('Delivery')
    expect(api.getTitle()).toBe('Delivery')
    expect(api.getOptional()).toBe(true)
    expect(api.getNextStep()).toBe('review')
    expect(() => api.applySettings({ unexpectedWizardSetting: true })).toThrow(/unknown setting 'unexpectedWizardSetting'/)

    const cloned = api.clone('copy')
    expect(cloned.props).toMatchObject({ id: 'wizard-step-copy-source-copy', title: 'Delivery', optional: true, nextStep: 'review' })
    expect(cloned.props?.content).toHaveLength(1)
    expect((cloned.props?.content as Array<{ props?: Record<string, unknown> }>)[0]?.props?.id).toBe('wizard-step-copy-child-copy')
    const bare = api.clone('bare', undefined, { cloneChildren: false })
    expect(bare.props).toMatchObject({ content: [], customData: [], dependents: [], dragDropConfig: [] })
    wrapper.unmount()
    await nextTick()
  })

  it('exposes the pinned step lifecycle helpers and next-button display helper', async () => {
    const wrapper = mount(Ui5WizardStep, { props: { id: 'wizard-step-lifecycle' } })
    const api = wrapper.vm as unknown as Ui5WizardStepPublicApi
    const activate = vi.fn()
    const complete = vi.fn()
    api.attachActivate(activate)
    api.attachComplete(complete)

    api._activate()
    await nextTick()
    expect(wrapper.get('#wizard-step-lifecycle').classes()).toContain('sapMWizardStepActivated')
    expect(activate).toHaveBeenCalledTimes(1)

    api._deactivate()
    await nextTick()
    expect(wrapper.get('#wizard-step-lifecycle').classes()).not.toContain('sapMWizardStepActivated')
    api.displayButton(false)
    await nextTick()
    expect(wrapper.get('#wizard-step-lifecycle-nextButton').classes()).toContain('sapMWizardNextButtonHidden')

    api._complete()
    expect(complete).toHaveBeenCalledTimes(1)
    wrapper.unmount()
  })

  it('exposes the stable numbered-title helper used by Wizard', async () => {
    const wrapper = mount(Ui5WizardStep, { props: { id: 'wizard-step-number-text', title: 'Delivery' }, attachTo: document.body })
    const api = wrapper.vm as unknown as Ui5WizardStepPublicApi
    const numberText = api._getNumberInvisibleText()

    expect(numberText.getId()).toBe('wizard-step-number-text-NumberedTitle')
    expect(numberText.getDomRef()).toBe(wrapper.get('#wizard-step-number-text-NumberedTitle').element)
    expect(api._setNumberInvisibleText(4)).toBe(numberText)
    await nextTick()
    expect(numberText.getText()).toBe('Step4 Delivery')
    expect(numberText.getDomRef()?.textContent).toBe('Step4 Delivery')
    wrapper.unmount()
  })

  it('exposes inherited ManagedObject validation and formatting events', () => {
    const wrapper = mount(Ui5WizardStep)
    const api = wrapper.vm as unknown as Ui5WizardStepPublicApi
    const listener = { name: 'managed-object-listener' }
    const handler = vi.fn(function (this: unknown, event: Ui5WizardStepEvent, data?: unknown) {
      expect(this).toBe(listener)
      expect(data).toEqual({ source: 'test' })
      expect(event.getParameter('propertyName')).toBe('title')
    })

    api.attachFormatError({ source: 'test' }, handler, listener)
    api.fireFormatError({ propertyName: 'title' })
    expect(handler).toHaveBeenCalledTimes(1)
    expect(wrapper.emitted('formatError')).toHaveLength(1)
    api.detachFormatError(handler, listener)
    api.fireFormatError({ propertyName: 'title' })
    expect(handler).toHaveBeenCalledTimes(1)

    wrapper.unmount()
  })

  it('supports metadata-driven prop access and translation origin metadata', () => {
    // UI5 adds translation metadata to boxed strings; use one here to exercise that contract.
    // eslint-disable-next-line no-new-wrappers, unicorn/new-for-builtins
    const translatedTitle = Object.assign(new String('Address'), { originInfo: { source: 'resource', locale: 'en' } }) as unknown as string
    const wrapper = mount(Ui5WizardStep, { props: { id: 'wizard-step-prop', title: translatedTitle } })
    const api = wrapper.vm as unknown as Ui5WizardStepPublicApi

    expect(api.prop('title')).toBe(translatedTitle)
    expect(api.getOriginInfo('title')).toEqual({ source: 'resource', locale: 'en' })
    expect(api.getOriginInfo('icon')).toBeNull()
    expect(api.prop('unknown')).toBeUndefined()
    expect((api.prop('title', 'Delivery') as Ui5WizardStepPublicApi).toString()).toBe('Element sap.m.WizardStep#wizard-step-prop')
    expect(api.prop('title')).toBe('Delivery')
    expect((api.prop('nextStep', 'next-step') as Ui5WizardStepPublicApi).toString()).toBe('Element sap.m.WizardStep#wizard-step-prop')
    expect(api.prop('nextStep')).toBe('next-step')
    wrapper.unmount()
  })

  it('traverses managed content and places the rendered root in DOM targets', () => {
    const wrapper = mount(Ui5WizardStep, {
      props: { id: 'wizard-step-dom-api' },
      attachTo: document.body,
      slots: { default: () => [h(Ui5Text, { id: 'wizard-step-dom-api-text', text: 'Content' })] },
    })
    const api = wrapper.vm as unknown as Ui5WizardStepPublicApi
    const children = api.findAggregatedObjects()

    expect(children).toHaveLength(1)
    expect(children[0]).toMatchObject({ type: Ui5Text })
    expect(api.findElements()).toEqual(children)
    expect(api.isFocusable()).toBe(false)

    const target = document.createElement('div')
    target.id = 'wizard-step-placement-target'
    document.body.append(target)
    api.placeAt(target, 'first')
    expect(target.firstElementChild).toBe(wrapper.get('#wizard-step-dom-api').element)

    target.remove()
    wrapper.unmount()
  })

  it('moves focus into its first focusable content control', () => {
    const wrapper = mount(Ui5WizardStep, {
      props: { id: 'wizard-step-focus' },
      attachTo: document.body,
      slots: { default: '<button id="wizard-step-focus-target">Continue</button>' },
    })
    const api = wrapper.vm as unknown as Ui5WizardStepPublicApi

    api.focus({ preventScroll: true })
    expect(document.activeElement).toBe(wrapper.get('#wizard-step-focus-target').element)
    wrapper.unmount()
  })

  it('destroys the step through the exposed ManagedObject lifecycle', async () => {
    const wrapper = mount(Ui5WizardStep, { props: { id: 'wizard-step-destroy' } })
    const api = wrapper.vm as unknown as Ui5WizardStepPublicApi

    expect(api.isDestroyed()).toBe(false)
    expect(api.isDestroyStarted()).toBe(false)
    expect((api.destroy() as Ui5WizardStepPublicApi).toString()).toBe('Element sap.m.WizardStep#wizard-step-destroy')
    expect(api.isDestroyStarted()).toBe(true)
    await nextTick()
    expect(api.isDestroyed()).toBe(true)
    expect(api.getDomRef()).toBeNull()
    expect(wrapper.find('.sapUiHiddenPlaceholder').exists()).toBe(true)
    expect((api.destroy() as Ui5WizardStepPublicApi).toString()).toBe('Element sap.m.WizardStep#wizard-step-destroy')
    wrapper.unmount()
  })

  it('distinguishes destruction start from completion while destroying dependents', () => {
    const wrapper = mount(Ui5WizardStep, { props: { id: 'wizard-step-destroy-state' } })
    const api = wrapper.vm as unknown as Ui5WizardStepPublicApi
    let stateDuringDependentDestroy: [boolean, boolean] | undefined

    api.addDependent({
      destroy() {
        stateDuringDependentDestroy = [api.isDestroyStarted(), api.isDestroyed()]
      },
    })
    api.destroy()

    expect(stateDuringDependentDestroy).toEqual([true, false])
    expect(api.isDestroyed()).toBe(true)
    wrapper.unmount()
  })

  it('binds managed properties through inherited model contexts in both directions', async () => {
    const wrapper = mount(Ui5WizardStep)
    const api = wrapper.vm as unknown as Ui5WizardStepPublicApi
    const model = reactive({ title: 'First step' })
    api.setModel(model).bindProperty('title', '/title')

    expect(api.isBound('title')).toBe(true)
    expect(api.getBinding('title')?.getPath?.()).toBe('/title')
    expect(api.getTitle()).toBe('First step')
    model.title = 'Updated from model'
    await nextTick()
    expect(api.getTitle()).toBe('Updated from model')

    api.setTitle('Updated from control')
    expect(model.title).toBe('Updated from control')
    api.unbindProperty('title')
    expect(api.isBound('title')).toBe(false)
    expect(api.getTitle()).toBe('')
    wrapper.unmount()
  })

  it('binds, reads, and clears inherited object binding contexts', () => {
    const wrapper = mount(Ui5WizardStep)
    const api = wrapper.vm as unknown as Ui5WizardStepPublicApi
    const model = reactive({ record: { name: 'Delivery' } })
    api.setModel(model).bindObject('/record')

    expect(api.getBindingContextPath()).toBe('/record')
    expect(api.getBindingContext()?.getObject?.('name')).toBe('Delivery')
    expect(api.getObjectBinding()?.getPath?.()).toBe('/record')
    expect(api.getElementBinding()).toBe(api.getObjectBinding())
    api.unbindObject()
    expect(api.getBindingContext()).toBeUndefined()
    expect(api.getBindingContextPath()).toBeUndefined()
    wrapper.unmount()
  })

  it('binds the content aggregation to model list contexts and unbinds it', async () => {
    const wrapper = mount(Ui5WizardStep)
    const api = wrapper.vm as unknown as Ui5WizardStepPublicApi
    const model = reactive({ items: [{ title: 'First' }, { title: 'Second' }] })
    api.setModel(model).bindAggregation('content', {
      path: '/items',
      factory: (id, context) => h(Ui5Text, { id, text: String(context.getObject?.('title')) }),
    })
    await nextTick()

    expect(api.isBound('content')).toBe(true)
    expect(api.getBinding('content')?.getPath?.()).toBe('/items')
    expect(api.getContent()).toHaveLength(2)
    expect(wrapper.text()).toContain('First')
    expect(wrapper.text()).toContain('Second')
    api.unbindAggregation('content')
    await nextTick()
    expect(api.isBound('content')).toBe(false)
    expect(api.getContent()).toEqual([])
    wrapper.unmount()
  })

  it('resolves inherited DOM refs by UI5 ID suffix', () => {
    const wrapper = mount(Ui5WizardStep, { attachTo: document.body, props: { id: 'wizard-step-dom-ref' } })
    const api = wrapper.vm as unknown as Ui5WizardStepPublicApi

    expect(api.getDomRef()).toBe(wrapper.get('#wizard-step-dom-ref').element)
    expect(api.getDomRef('Title')).toBe(wrapper.get('#wizard-step-dom-ref-Title').element)
    expect(api.getDomRef('missing')).toBeNull()
    wrapper.unmount()
  })

  it('matches inherited Control busy properties, delay, and indicator rendering', async () => {
    const wrapper = mount(Ui5WizardStep, { props: { id: 'busy-step', busyIndicatorDelay: 0 } })
    const api = wrapper.vm as unknown as Ui5WizardStepPublicApi

    expect(api.getBusy()).toBe(false)
    expect(api.isBusy()).toBe(false)
    expect(api.getBusyIndicatorDelay()).toBe(0)
    expect(api.getBusyIndicatorSize()).toBe('Medium')

    api.setBusy(true)
    await wrapper.vm.$nextTick()
    expect(api.isBusy()).toBe(true)
    expect(wrapper.get('#busy-step').attributes('aria-busy')).toBe('true')
    expect(wrapper.get('#busy-step').classes()).toContain('sapUiLocalBusy')
    expect(wrapper.get('#busy-step-busyIndicator').classes()).toContain('sapUiLocalBusyIndicatorSizeMedium')

    api.setBusyIndicatorSize('Small')
    await wrapper.vm.$nextTick()
    expect(wrapper.get('#busy-step-busyIndicator .sapUiLocalBusyIndicatorAnimation').classes()).toContain('sapUiLocalBusyIndicatorAnimSmall')
    api.setProperty('busyIndicatorDelay', null as never)
    expect(api.getBusyIndicatorDelay()).toBe(1000)
    expect(() => api.setBusyIndicatorDelay(1.5)).toThrow('expected int for property "busyIndicatorDelay"')

    api.setBusy(false)
    await wrapper.vm.$nextTick()
    expect(api.isBusy()).toBe(false)
    expect(wrapper.get('#busy-step').attributes('aria-busy')).toBeUndefined()
    expect(wrapper.find('#busy-step-busyIndicator').exists()).toBe(false)

    api.setBlocked(true)
    await wrapper.vm.$nextTick()
    expect(api.getBlocked()).toBe(true)
    expect(wrapper.get('#busy-step-blockedLayer').classes()).toContain('sapUiBlockLayer')
    expect(wrapper.find('#busy-step-busyIndicator').exists()).toBe(false)
    api.setBlocked(false)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('#busy-step-blockedLayer').exists()).toBe(false)
    wrapper.unmount()
  })

  it('dispatches inherited event delegates across root rendering and removes duplicate registrations', async () => {
    const wrapper = mount(Ui5WizardStep, { props: { id: 'wizard-step-delegates', visible: false } })
    const api = wrapper.vm as unknown as Ui5WizardStepPublicApi
    const listener = { id: 'event-delegate-listener' }
    const delegate = {
      onfocusin: vi.fn(function (this: unknown) {
        expect(this).toBe(listener)
      }),
    }

    api.addEventDelegate(delegate, listener)
    api.addEventDelegate(delegate, listener)
    await wrapper.setProps({ visible: true })
    await wrapper.vm.$nextTick()
    const root = wrapper.get('#wizard-step-delegates').element
    root.dispatchEvent(new FocusEvent('focusin'))
    expect(delegate.onfocusin).toHaveBeenCalledOnce()

    api.removeEventDelegate(delegate)
    root.dispatchEvent(new FocusEvent('focusin'))
    expect(delegate.onfocusin).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('matches inherited Element tooltip access, aggregation, and cleanup', async () => {
    const wrapper = mount(Ui5WizardStep, { props: { id: 'tooltip-step' } })
    const api = wrapper.vm as unknown as Ui5WizardStepPublicApi
    let tooltipParent: unknown = null
    const destroy = vi.fn()
    const tooltip = {
      isA: (name: string) => name === 'sap.ui.core.TooltipBase',
      getText: () => 'Tooltip object text',
      getParent: () => tooltipParent,
      setParent: (parent: unknown) => { tooltipParent = parent },
      onfocusin: vi.fn(),
      destroy,
    }

    api.setTooltip('Plain tooltip')
    await wrapper.vm.$nextTick()
    expect(api.getTooltip()).toBe('Plain tooltip')
    expect(api.getTooltip_AsString()).toBe('Plain tooltip')
    expect(api.getTooltip_Text()).toBe('Plain tooltip')
    expect(wrapper.get('#tooltip-step').attributes('title')).toBe('Plain tooltip')
    expect(api.getAggregation('tooltip')).toBe('Plain tooltip')

    api.setAggregation('tooltip', tooltip)
    expect(api.getTooltip_AsString()).toBeUndefined()
    expect(api.getTooltip_Text()).toBe('Tooltip object text')
    expect((tooltipParent as Ui5WizardStepPublicApi).getId()).toBe(api.getId())
    wrapper.get('#tooltip-step').element.dispatchEvent(new FocusEvent('focusin'))
    expect(tooltip.onfocusin).toHaveBeenCalledOnce()
    api.setTooltip(null)
    expect(tooltipParent).toBeNull()
    wrapper.get('#tooltip-step').element.dispatchEvent(new FocusEvent('focusin'))
    expect(tooltip.onfocusin).toHaveBeenCalledOnce()

    api.setTooltip(tooltip)
    api.destroyAggregation('tooltip')
    expect(api.getTooltip()).toBeNull()
    expect(tooltipParent).toBeNull()
    expect(destroy).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('matches inherited Control field-group properties and validation events', () => {
    const wrapper = mount(Ui5WizardStep, {
      props: { fieldGroupIds: ['address', 'contact'] },
      slots: { default: () => h('input', { 'id': 'field-group-control', 'data-ui5-field-group-ids': 'address,contact' }) },
    })
    const api = wrapper.vm as unknown as Ui5WizardStepPublicApi
    const received: string[][] = []
    const handler = vi.fn((event: Ui5WizardStepEvent) => {
      received.push(event.getParameter('fieldGroupIds') as string[])
    })

    expect(api.getFieldGroupIds()).toEqual(['address', 'contact'])
    expect(api.checkFieldGroupIds()).toBe(true)
    expect(api.checkFieldGroupIds('address,contact')).toBe(true)
    expect(api.checkFieldGroupIds(['address', 'missing'])).toBe(false)
    expect(api.checkFieldGroupIds([])).toBe(true)
    expect(api.getControlsByFieldGroupId('address,contact').map(control => control.getId())).toEqual(['field-group-control'])
    expect(api.getControlsByFieldGroup('address').map(control => control.getId())).toEqual(['field-group-control'])

    api.setFieldGroupIds(['billing'])
    expect(api.getProperty('fieldGroupIds')).toEqual(['billing'])
    expect(wrapper.emitted('update:fieldGroupIds')).toEqual([[['billing']]])
    api.attachValidateFieldGroup(handler)
    api.triggerValidateFieldGroup(['billing'])
    expect(handler).toHaveBeenCalledOnce()
    expect(received).toEqual([['billing']])
    expect(wrapper.emitted('validateFieldGroup')).toHaveLength(1)

    api.detachValidateFieldGroup(handler)
    api.fireValidateFieldGroup({ fieldGroupIds: ['address'] })
    expect(handler).toHaveBeenCalledOnce()
    expect(received).toEqual([['billing']])
    expect(wrapper.emitted('validateFieldGroup')).toHaveLength(2)
    api.setProperty('fieldGroupIds', null as never)
    expect(api.getFieldGroupIds()).toEqual([])
    wrapper.unmount()
  })

  it('binds inherited browser events across root replacement and removes exact listeners', async () => {
    const wrapper = mount(Ui5WizardStep, { props: { id: 'wizard-step-browser-events', visible: false } })
    const api = wrapper.vm as unknown as Ui5WizardStepPublicApi
    const listener = { id: 'browser-event-listener' }
    const handler = vi.fn(function (this: unknown) {
      expect(this).toBe(listener)
    })

    api.attachBrowserEvent('test-event other-event', handler, listener)
    api.attachBrowserEvent('test-event other-event', handler, listener)
    api.setProperty('visible', true)
    await wrapper.vm.$nextTick()
    const firstRoot = wrapper.get('#wizard-step-browser-events').element
    firstRoot.dispatchEvent(new Event('test-event'))
    expect(handler).toHaveBeenCalledTimes(2)

    api.setProperty('visible', false)
    await wrapper.vm.$nextTick()
    firstRoot.dispatchEvent(new Event('test-event'))
    expect(handler).toHaveBeenCalledTimes(2)

    api.setProperty('visible', true)
    await wrapper.vm.$nextTick()
    const secondRoot = wrapper.get('#wizard-step-browser-events').element
    expect(secondRoot).not.toBe(firstRoot)
    secondRoot.dispatchEvent(new Event('other-event'))
    expect(handler).toHaveBeenCalledTimes(4)

    api.detachBrowserEvent('test-event other-event', handler, listener)
    secondRoot.dispatchEvent(new Event('test-event'))
    expect(handler).toHaveBeenCalledTimes(4)
    wrapper.unmount()
    secondRoot.dispatchEvent(new Event('test-event'))
    expect(handler).toHaveBeenCalledTimes(4)
  })

  it('renders the labelled region, ordered title, content, and next button', () => {
    const slotContent = h(Ui5Text, { text: 'Customer information' })
    const wrapper = mount(Ui5WizardStep, {
      props: { id: 'step-one', title: 'Enter details', stepIndex: 1, _stepNumber: 1 },
      slots: { default: () => slotContent },
    })
    expect(wrapper.classes()).toContain('sapMWizardStep')
    expect(wrapper.attributes('role')).toBe('region')
    expect(wrapper.attributes('aria-labelledby')).toBe('step-one-NumberedTitle')
    expect(wrapper.get('#step-one-Title').text()).toBe('1. Enter details')
    expect(wrapper.get('#step-one-NumberedTitle').text()).toBe('Step1 Enter details')
    expect(wrapper.get('.sapMText').text()).toBe('Customer information')
    expect(wrapper.find('.sapMWizardNextButton').exists()).toBe(true)
    expect(wrapper.vm.getMetadata().getName()).toBe('sap.m.WizardStep')
    expect(wrapper.vm.getMetadata().getDefaultAggregationName()).toBe('content')
    const renderedSlotContent = wrapper.vm.getContent()[0]
    expect(wrapper.vm.indexOfContent(renderedSlotContent)).toBe(0)
  })

  it('localizes the numbered accessibility title from the pinned sap.m bundle', () => {
    const previousLanguage = document.documentElement.lang
    document.documentElement.lang = 'de'
    try {
      const wrapper = mount(Ui5WizardStep, { props: { id: 'localized-step', title: 'Details', _stepNumber: 1 } })
      expect(wrapper.get('#localized-step-NumberedTitle').text()).toBe('Schritt1 Details')
      wrapper.unmount()
    }
    finally {
      document.documentElement.lang = previousLanguage
    }
  })

  it('updates UI5 properties and subsequent-step associations', async () => {
    const wrapper = mount(Ui5WizardStep)
    wrapper.vm.setTitle('Review')
    wrapper.vm.setOptional(true)
    wrapper.vm.setValidated(false)
    wrapper.vm.setNextStep('step-two')
    wrapper.vm.setNextStep({ getId: () => 'step-two' })
    wrapper.vm.addSubsequentStep('step-two')
    wrapper.vm.insertSubsequentStep({ getId: () => 'step-three' }, 0)
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.getProperty('title')).toBe('Review')
    expect(wrapper.vm.getOptional()).toBe(true)
    expect(wrapper.vm.getValidated()).toBe(false)
    expect(wrapper.vm.getAssociation('nextStep')).toBe('step-two')
    expect(wrapper.emitted('update:nextStep')).toEqual([['step-two']])
    expect(wrapper.vm.getSubsequentSteps()).toEqual(['step-three', 'step-two'])
    const fieldHelpDisplay = { getId: () => 'wizard-field-help' }
    wrapper.vm.setFieldHelpDisplay(fieldHelpDisplay)
    expect(wrapper.vm.getFieldHelpDisplay()).toBe('wizard-field-help')
    expect(wrapper.vm.getAssociation('fieldHelpDisplay')).toBe('wizard-field-help')
    expect(wrapper.emitted('update:fieldHelpDisplay')).toEqual([['wizard-field-help']])
    expect(() => wrapper.vm.getAssociation('invalid' as never)).toThrow('Association "invalid" does not exist')
    expect(wrapper.vm.removeSubsequentStep('step-three')).toBe('step-three')
    expect(wrapper.emitted('update:subsequentSteps')?.at(-1)).toEqual([['step-two']])
    await wrapper.setProps({ fieldHelpDisplay: 'controlled-field-help' })
    expect(wrapper.vm.getFieldHelpDisplay()).toBe('controlled-field-help')
  })

  it('supports the content aggregation lifecycle and title-level API', async () => {
    const first = h(Ui5Text, { text: 'First control' })
    const second = h(Ui5Text, { text: 'Second control' })
    const wrapper = mount(Ui5WizardStep, { props: { titleLevel: 'H2' } })

    wrapper.vm.addContent(first)
    wrapper.vm.insertContent(second, 0)
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.getTitleLevel()).toBe('H2')
    expect(wrapper.vm.getProperty('_titleLevel')).toBe('H2')
    expect(wrapper.vm.getContent()).toEqual([second, first])
    expect(wrapper.vm.indexOfContent(second)).toBe(0)
    expect(wrapper.vm.indexOfContent(first)).toBe(1)
    expect(wrapper.vm.indexOfContent(h(Ui5Text, { text: 'Missing control' }))).toBe(-1)
    expect(wrapper.findAll('.sapMText').map(node => node.text())).toEqual(['Second control', 'First control'])

    expect(wrapper.vm.removeContent(0)).toBe(second)
    expect(wrapper.vm.removeAllContent()).toEqual([first])
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('.sapMText')).toHaveLength(0)
    wrapper.vm.destroyContent()
    expect(wrapper.emitted('update:content')).toHaveLength(5)
  })

  it('preserves the hidden _titleLevel property name in generic property access', async () => {
    const wrapper = mount(Ui5WizardStep)
    const api = wrapper.vm

    expect(api.getMetadata().getManagedProperty('_titleLevel')?.visibility).toBe('hidden')
    expect(api.getProperty('_titleLevel')).toBe('H3')
    api.setProperty('_titleLevel', 'H2')
    await wrapper.vm.$nextTick()

    expect(api.getTitleLevel()).toBe('H2')
    expect(wrapper.get('.sapMWizardStepTitle').element.tagName).toBe('H2')
    api.setTitleLevel('Auto')
    await wrapper.vm.$nextTick()
    expect(api.getTitleLevel()).toBe('Auto')
    expect(wrapper.get('.sapMWizardStepTitle').element.tagName).toBe('AUTO')
    wrapper.unmount()
  })

  it('matches ManagedObject property name and value validation', () => {
    const wrapper = mount(Ui5WizardStep, { props: { id: 'property-validation-step' } })
    const api = wrapper.vm
    const unknownPropertyError = 'Property "missing" does not exist in Element sap.m.WizardStep#property-validation-step'

    expect(() => api.getProperty('missing' as never)).toThrow(unknownPropertyError)
    expect(() => api.setProperty('missing' as never, true)).toThrow(unknownPropertyError)
    expect(() => api.setValidated('yes' as never)).toThrow('"yes" is of type string, expected boolean for property "validated" of Element sap.m.WizardStep#property-validation-step')
    expect(() => api.setVisible('false' as never)).toThrow('"false" is of type string, expected boolean for property "visible" of Element sap.m.WizardStep#property-validation-step')

    api.setValidated(null as never).setOptional(null as never).setTitle(null as never)
    expect(api.getValidated()).toBe(true)
    expect(api.getOptional()).toBe(false)
    expect(api.getTitle()).toBe('')
    wrapper.unmount()
  })

  it('exposes inherited model and binding-context APIs through the shared Vue provider', () => {
    const wrapper = mount(Ui5WizardStep)
    const api = wrapper.vm as unknown as Ui5WizardStepPublicApi
    const defaultModel = { getProperty: vi.fn() }
    const namedModel = { getProperty: vi.fn() }
    const defaultContext = { getPath: () => '/wizard' }
    const namedContext = { getPath: () => '/step' }

    expect(api.hasModel()).toBe(false)
    expect(api.getModel()).toBeUndefined()
    expect(api.setModel(defaultModel).getModel()).toBe(defaultModel)
    expect(api.setModel(namedModel, 'named').getModel('named')).toBe(namedModel)
    expect(api.hasModel()).toBe(true)
    expect(api.hasModel('named')).toBe(true)
    expect(api.getModel()).toBe(defaultModel)
    expect(api.getModel('named')).toBe(namedModel)
    expect(api.getOwnModels()).toEqual(new Map([['', defaultModel], ['named', namedModel]]))

    expect(api.setBindingContext(defaultContext).getBindingContextPath()).toBe('/wizard')
    expect(api.setBindingContext(namedContext, 'named').getBindingContextPath('named')).toBe('/step')
    expect(api.getBindingContext()).toBe(defaultContext)
    expect(api.getBindingContext('named')).toBe(namedContext)
    const modelContextChange = vi.fn()
    api.attachEvent('modelContextChange', modelContextChange)
    api.setBindingContext(defaultContext)
    api.setBindingContext(null)
    expect(modelContextChange).toHaveBeenCalledOnce()
    expect(() => api.setModel('invalid' as never)).toThrow('ManagedObject model must be an object')
    expect(() => api.setBindingContext({} as never)).toThrow('ManagedObject binding context must provide getPath()')
    expect(() => api.getModel('' as never)).toThrow('ManagedObject model name must be omitted')
    api.setBindingContext(null)
    expect(api.getBindingContext()).toBeNull()
    wrapper.unmount()
  })

  it('supports inherited CustomData aggregation, data access, and DOM serialization', async () => {
    const wrapper = mount(Ui5WizardStep, { props: { id: 'custom-data-step' } })
    const api = wrapper.vm as unknown as Ui5WizardStepPublicApi
    const first = new Ui5CustomData({ key: 'first', value: 'one', writeToDom: true })
    const second = new Ui5CustomData({ key: 'second', value: 'two', writeToDom: true })

    api.addCustomData(first).insertCustomData(second, 0)
    await nextTick()
    expect(api.getAggregation('customData')).toEqual([second, first])
    expect(api.indexOfCustomData(second)).toBe(0)
    expect((first.getParent() as Ui5WizardStepPublicApi).getId()).toBe(api.getId())
    expect(wrapper.attributes('data-first')).toBe('one')
    expect(wrapper.attributes('data-second')).toBe('two')
    expect(() => api.getAggregation('missing' as never)).toThrow('Aggregation "missing" does not exist in Element sap.m.WizardStep#custom-data-step.')

    api.data('state', 'ready', true)
    await nextTick()
    expect(api.data('state')).toBe('ready')
    expect(api.data()).toMatchObject({ first: 'one', second: 'two', state: 'ready' })
    expect(wrapper.attributes('data-state')).toBe('ready')

    api.setAggregation('customData', [first, second])
    await nextTick()
    expect(api.getCustomData()).toEqual([first, second])
    expect(api.removeCustomData(first)).toBe(first)
    expect(first.getParent()).toBeNull()
    expect(api.removeAllCustomData()).toEqual([second])
    expect(api.getCustomData()).toEqual([])
    api.data('final', 'discard', true)
    await nextTick()
    api.destroyAggregation('customData')
    await nextTick()
    expect(api.getCustomData()).toEqual([])
    expect(wrapper.attributes('data-second')).toBeUndefined()
    expect(wrapper.attributes('data-state')).toBeUndefined()
    expect(wrapper.attributes('data-final')).toBeUndefined()
    wrapper.unmount()
  })

  it('supports inherited dependents ownership and aggregation lifecycle', () => {
    const wrapper = mount(Ui5WizardStep, { props: { id: 'dependents-step' } })
    const api = wrapper.vm as unknown as Ui5WizardStepPublicApi
    const makeDependent = (id: string) => ({
      parent: null as unknown,
      aggregationName: undefined as string | undefined,
      destroyed: false,
      getId: () => id,
      getParent() { return this.parent },
      setParent(parent: unknown, aggregationName?: string) {
        this.parent = parent
        this.aggregationName = aggregationName
        return this
      },
      destroy() { this.destroyed = true },
    })
    const first = makeDependent('dependent-one')
    const second = makeDependent('dependent-two')

    api.addDependent(first).insertDependent(second, 0)
    expect(api.getDependents()).toEqual([second, first])
    expect(api.getAggregation('dependents')).toEqual([second, first])
    expect(api.indexOfDependent('dependent-one')).toBe(1)
    expect(first.aggregationName).toBe('dependents')
    expect((first.parent as Ui5WizardStepPublicApi).getId()).toBe(api.getId())

    expect(api.removeDependent('dependent-one')).toBe(first)
    expect(first.parent).toBeNull()
    expect(api.removeAllDependents()).toEqual([second])
    expect(second.parent).toBeNull()

    api.setAggregation('dependents', [first])
    api.destroyAggregation('dependents')
    expect(first.parent).toBeNull()
    expect(first.destroyed).toBe(true)
    expect(api.getDependents()).toEqual([])

    const dragConfig = makeDependent('drag-config-one')
    api.addDragDropConfig(dragConfig)
    expect(api.getAggregation('dragDropConfig')).toEqual([dragConfig])
    expect(dragConfig.aggregationName).toBe('dragDropConfig')
    expect(api.removeDragDropConfig(dragConfig)).toBe(dragConfig)
    expect(dragConfig.parent).toBeNull()
    api.setAggregation('dragDropConfig', [dragConfig])
    api.destroyAggregation('dragDropConfig')
    expect(dragConfig.destroyed).toBe(true)
    expect(api.getDragDropConfig()).toEqual([])
    wrapper.unmount()
  })

  it('routes inherited generic aggregation APIs and enforces cardinality', () => {
    const wrapper = mount(Ui5WizardStep)
    const api = wrapper.vm as unknown as Ui5WizardStepPublicApi
    const first = new Ui5CustomData({ id: 'generic-one', key: 'one', value: '1' })
    const second = new Ui5CustomData({ id: 'generic-two', key: 'two', value: '2' })

    expect(api.addAggregation('customData', first)).toBeTruthy()
    expect(api.insertAggregation('customData', second, 0)).toBeTruthy()
    expect(api.indexOfAggregation('customData', first)).toBe(1)
    expect(api.getAggregation('customData')).toEqual([second, first])
    expect(api.removeAggregation('customData', 'generic-one')).toBe(first)
    expect(api.removeAllAggregation('customData')).toEqual([second])
    expect(api.indexOfAggregation('content', first)).toBe(-1)
    expect(api.indexOfAggregation('tooltip', null)).toBe(-2)
    expect(() => api.addAggregation('tooltip', first)).toThrow('not a multiple aggregation')
    expect(() => api.removeAggregation('missing', first)).toThrow('Aggregation "missing" does not exist')
    expect(api.updateAggregation('customData')).toBeUndefined()
    expect(api.refreshAggregation('customData')).toBeUndefined()
    wrapper.unmount()
  })

  it('fires activate and complete events and supports UI5 event listeners', async () => {
    const wrapper = mount(Ui5WizardStep)
    const calls: string[] = []
    wrapper.vm.attachActivate(() => calls.push('activate'))
    wrapper.vm.attachComplete('complete', (_event, data) => calls.push(String(data)))
    wrapper.vm.activate()
    await wrapper.vm.$nextTick()
    expect(wrapper.classes()).toContain('sapMWizardLastActivatedStep')
    expect(wrapper.classes()).toContain('sapMWizardStepActivated')
    wrapper.vm.complete()
    await wrapper.vm.$nextTick()
    expect(wrapper.classes()).not.toContain('sapMWizardLastActivatedStep')
    expect(calls).toEqual(['activate', 'complete'])
    expect(wrapper.emitted('activate')).toHaveLength(1)
    expect(wrapper.emitted('complete')).toHaveLength(1)
  })

  it('preserves UI5 event listener context, data and detach behavior', () => {
    const wrapper = mount(Ui5WizardStep)
    const calls: string[] = []
    const listener = { name: 'listener' }
    const handler = function (this: typeof listener, _event: unknown, data?: unknown) {
      calls.push(`${this.name}:${String(data)}`)
    }

    wrapper.vm.attachActivate('payload', handler, listener)
    wrapper.vm.activate()
    wrapper.vm.detachActivate(handler, listener)
    wrapper.vm.activate()

    expect(calls).toEqual(['listener:payload'])
    expect(wrapper.emitted('activate')).toHaveLength(2)
  })

  it('supports inherited EventProvider once registration and preventDefault', () => {
    const wrapper = mount(Ui5WizardStep)
    const api = wrapper.vm as unknown as Ui5WizardStepPublicApi
    const listener = { name: 'event listener' }
    const handler = vi.fn(function (this: typeof listener, event: Ui5WizardStepEvent, data?: unknown) {
      expect(this).toBe(listener)
      expect(event.getParameter('source')).toBe('api')
      expect(data).toEqual({ origin: 'test' })
      event.preventDefault()
    })

    api.attachEventOnce('activate', { origin: 'test' }, handler, listener)
    expect(api.fireEvent('activate', { source: 'api' }, true)).toBe(false)
    expect(api.fireEvent('activate', { source: 'api' }, true)).toBe(true)
    expect(handler).toHaveBeenCalledOnce()
    expect(wrapper.emitted('activate')).toHaveLength(2)
    wrapper.unmount()
  })

  it('reports UI5, Vue, and one-shot event listeners', () => {
    const vueHandler = vi.fn()
    const wrapper = mount(Ui5WizardStep, { props: { onComplete: vueHandler } })
    const api = wrapper.vm as unknown as Ui5WizardStepPublicApi
    const handler = vi.fn()

    expect(api.getMetadata().getAllPublicMethods()).toContain('hasListeners')
    expect(api.hasListeners('complete')).toBe(true)
    expect(api.hasListeners('activate')).toBe(false)
    expect(api.hasListeners('')).toBe(false)

    api.attachEventOnce('activate', handler)
    expect(api.hasListeners('activate')).toBe(true)
    api.fireEvent('activate')
    expect(api.hasListeners('activate')).toBe(false)
    expect(handler).toHaveBeenCalledOnce()

    wrapper.unmount()
    expect(api.hasListeners('complete')).toBe(false)
  })

  it('applies Wizard visibility context to the next button', async () => {
    const wrapper = mount(Ui5WizardStep, { props: { validated: false } })
    wrapper.vm.setWizardContext({ bLast: true, bParentAllowsButtonShow: true, sButtonText: 'Continue' })
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.sapMWizardNextButton .sapMBtnContent').text()).toBe('Continue')
    expect(wrapper.get('.sapMWizardNextButton').classes()).toContain('sapMWizardNextButtonHidden')
    wrapper.vm.setValidated(true)
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.sapMWizardNextButton').classes()).not.toContain('sapMWizardNextButtonHidden')
  })

  it('animates the next button on the frame after it becomes visible', async () => {
    const frames: FrameRequestCallback[] = []
    vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
      frames.push(callback)
      return frames.length
    })
    vi.stubGlobal('cancelAnimationFrame', vi.fn())
    const wrapper = mount(Ui5WizardStep, { props: { validated: false } })
    try {
      const api = wrapper.vm as unknown as Ui5WizardStepPublicApi
      api.setWizardContext({ bLast: true, bParentAllowsButtonShow: true })
      api.setValidated(true)
      await nextTick()
      const button = wrapper.get('.sapMWizardNextButton')
      expect(button.classes()).not.toContain('sapMWizardNextButtonHidden')
      expect(button.classes()).not.toContain('sapMWizardNextButtonAnimated')

      frames.shift()?.(0)
      await nextTick()
      expect(button.classes()).toContain('sapMWizardNextButtonAnimated')

      api.setWizardContext({ bLast: false })
      await nextTick()
      expect(button.classes()).toContain('sapMWizardNextButtonHidden')
      expect(button.classes()).not.toContain('sapMWizardNextButtonAnimated')
    }
    finally {
      wrapper.unmount()
      vi.unstubAllGlobals()
    }
  })

  it('preserves omitted Wizard context fields when updating a partial context', async () => {
    const wrapper = mount(Ui5WizardStep)
    const api = wrapper.vm

    api.setWizardContext({ bLast: true, bParentAllowsButtonShow: true, sButtonText: 'Next' })
    api.setWizardContext({ sButtonText: 'Continue' })
    await wrapper.vm.$nextTick()

    expect(wrapper.classes()).toContain('sapMWizardLastActivatedStep')
    expect(wrapper.get('.sapMWizardNextButton').classes()).not.toContain('sapMWizardNextButtonHidden')
    expect(wrapper.get('.sapMWizardNextButton .sapMBtnContent').text()).toBe('Continue')
    wrapper.unmount()
  })

  it('uses the pinned locale message for the default next-button text', async () => {
    const previousLanguage = document.documentElement.lang
    document.documentElement.lang = 'de-DE'
    const wrapper = mount(Ui5WizardStep)

    expect(wrapper.get('.sapMWizardNextButton .sapMBtnContent').text()).toBe('Schritt2')
    wrapper.vm.setWizardContext({ sButtonText: 'Weiter' })
    document.documentElement.lang = 'en'
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.sapMWizardNextButton .sapMBtnContent').text()).toBe('Weiter')

    wrapper.unmount()
    document.documentElement.lang = previousLanguage
  })

  it('resolves the managed parent when composed inside Wizard', () => {
    const wrapper = mount(Ui5Wizard, { props: { id: 'parent-wizard', steps: [{ id: 'nested-step', title: 'Details' }] } })
    const step = wrapper.findComponent(Ui5WizardStep).vm as Ui5WizardStepPublicApi
    const parent = step.getParent() as { getId: () => string, getMetadata: () => { getName: () => string } }

    expect(parent.getId()).toBe('parent-wizard')
    expect(parent.getMetadata().getName()).toBe('sap.m.Wizard')
    wrapper.unmount()
  })

  it('updates the parent Wizard progress title when setTitle is called', async () => {
    const wrapper = mount(Ui5Wizard, { props: { id: 'title-wizard', steps: [{ id: 'title-step', title: 'Details' }] } })
    const step = wrapper.findComponent(Ui5WizardStep).vm as Ui5WizardStepPublicApi

    step.setTitle('Review')
    await wrapper.vm.$nextTick()

    expect(wrapper.get('.sapMWizardProgressNavStepTitle').text()).toBe('Review')
    expect(wrapper.emitted('update:steps')?.at(-1)?.[0]).toMatchObject([{ id: 'title-step', title: 'Review' }])
    wrapper.unmount()
  })

  it('rejects next-step associations that point back to a visited Wizard step', () => {
    const wrapper = mount(Ui5Wizard, {
      props: {
        enableBranching: true,
        steps: [
          { id: 'branch-first', title: 'First', subsequentSteps: ['branch-second'] },
          { id: 'branch-second', title: 'Second', subsequentSteps: ['branch-first'] },
        ],
      },
    })
    const step = wrapper.findComponent(Ui5WizardStep).vm as Ui5WizardStepPublicApi

    expect(() => step.setNextStep('branch-first')).toThrow('You are creating a loop inside the wizard.')
    expect(step.getNextStep()).toBe('branch-first')
    wrapper.unmount()

    const linearWrapper = mount(Ui5Wizard, {
      props: { steps: [{ id: 'linear-first', title: 'First' }, { id: 'linear-second', title: 'Second' }] },
    })
    linearWrapper.vm.nextStep()
    const linearStep = linearWrapper.findAllComponents(Ui5WizardStep)[1]!.vm as Ui5WizardStepPublicApi

    expect(() => linearStep.setNextStep('linear-first')).toThrow('You are creating a loop inside the wizard.')
    linearWrapper.unmount()
  })

  it('matches the WizardStep visibility warning and generic setter behavior', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mount(Ui5WizardStep, { props: { id: 'hidden-step', visible: false } })
    const api = wrapper.vm

    expect(api.getVisible()).toBe(false)
    expect(api.getDomRef()).toBeNull()
    expect(wrapper.find('#sap-ui-invisible-hidden-step').classes()).toContain('sapUiHiddenPlaceholder')

    await wrapper.setProps({ visible: true })
    expect(api.getVisible()).toBe(true)
    expect(wrapper.find('#hidden-step').exists()).toBe(true)

    api.setProperty('visible', false)
    await wrapper.vm.$nextTick()
    expect(warn).not.toHaveBeenCalled()
    expect(api.getDomRef()).toBeNull()
    api.setProperty('visible', true)
    await wrapper.vm.$nextTick()
    const renderedRoot = wrapper.get('#hidden-step').element
    api.setVisible(false)
    expect(api.getProperty('visible')).toBe(false)
    expect(api.getDomRef()).toBe(renderedRoot)
    expect(wrapper.emitted('update:visible')).toEqual([[false], [true]])
    expect(warn).toHaveBeenCalledOnce()
    expect(warn.mock.calls[0]?.[0]).toContain('use the branching property of the Wizard')
    warn.mockRestore()
  })

  it('suppresses updates from unchanged managed properties', () => {
    const wrapper = mount(Ui5WizardStep)
    const api = wrapper.vm

    api.setTitle('').setIcon('').setValidated(true).setOptional(false).setTitleLevel('H3').setProperty('visible', true)
    expect(wrapper.emitted('update:title')).toBeUndefined()
    expect(wrapper.emitted('update:icon')).toBeUndefined()
    expect(wrapper.emitted('update:validated')).toBeUndefined()
    expect(wrapper.emitted('update:optional')).toBeUndefined()
    expect(wrapper.emitted('update:visible')).toBeUndefined()
    wrapper.unmount()
  })

  it('exposes inherited Element identity, text selection, and unmount lifecycle', async () => {
    const wrapper = mount(Ui5WizardStep, { props: { id: 'element-api-step' } })
    const api = wrapper.vm as unknown as Ui5WizardStepPublicApi

    expect(api.getInterface().getId()).toBe('element-api-step')
    expect(api.getIdForLabel()).toBe('element-api-step')
    expect(api.isDestroyed()).toBe(false)
    expect(api.toString()).toBe('Element sap.m.WizardStep#element-api-step')
    expect(api.allowTextSelection(true).getId()).toBe('element-api-step')
    expect(api.addStyleClass('custom-one custom-two').hasStyleClass('custom-one custom-two')).toBe(true)
    expect(api.getDomRef()?.classList.contains('custom-one')).toBe(true)
    api.toggleStyleClass('custom-two', false)
    expect(api.hasStyleClass('custom-two')).toBe(false)
    api.removeStyleClass('custom-one')
    expect(api.getDomRef()?.classList.contains('custom-one')).toBe(false)
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()?.classList.contains('sapUiSelectable')).toBe(true)
    api.allowTextSelection(false)
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()?.classList.contains('sapUiSelectable')).toBe(false)

    wrapper.unmount()
    expect(api.isDestroyed()).toBe(true)
  })
})
