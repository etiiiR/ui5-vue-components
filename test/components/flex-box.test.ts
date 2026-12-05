import type { Ui5FlexBoxPublicApi } from '../../packages/ui5-vue/src/ui5FlexBox'
import { provideUi5Models } from '@ui5-vue/core/ui5ModelContext'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'
import Ui5FlexBox from '../../packages/ui5-vue/src/Ui5FlexBox.vue'
import { ui5FlexBoxMetadata } from '../../packages/ui5-vue/src/ui5FlexBoxMetadata'

describe('sap.m.FlexBox', () => {
  it('inherits named model and binding-context APIs', () => {
    const model = { kind: 'OData V4 model' }
    const context = { getPath: () => '/Customers/7' }
    const wrapper = mount(defineComponent({
      setup() {
        provideUi5Models({ customer: model }).setBindingContext(context, 'customer')
        return () => h(Ui5FlexBox, { id: 'flex-model-api' })
      },
    }))
    const api = wrapper.findComponent(Ui5FlexBox).vm as unknown as Ui5FlexBoxPublicApi

    expect(api.getModel('customer')).toBe(model)
    expect(api.hasModel('customer')).toBe(true)
    expect(api.getOwnModels().has('customer')).toBe(false)
    expect(api.getBindingContext('customer')).toBe(context)
    expect(api.getBindingContextPath('customer')).toBe('/Customers/7')
    api.setModel({ local: true }, 'customer')
    expect(api.getOwnModels().get('customer')).toEqual({ local: true })
    expect(api.setBindingContext(null, 'customer').getBindingContext('customer')).toBeNull()
    expect(api.setBindingContext(undefined, 'customer').getBindingContext('customer')).toBe(context)
    wrapper.unmount()
  })

  it('supports inherited Control visibility and SAP hidden placeholder rendering', async () => {
    const wrapper = mount(Ui5FlexBox, { props: { id: 'hidden-flex', visible: false }, slots: { default: 'content' } })
    const api = wrapper.vm as unknown as Ui5FlexBoxPublicApi

    expect(api.getVisible()).toBe(false)
    expect(api.getProperty('visible')).toBe(false)
    expect(api.getDomRef()).toBeNull()
    expect(wrapper.get('.sapUiHiddenPlaceholder').attributes('data-sap-ui')).toBe('sap-ui-invisible-hidden-flex')
    expect(wrapper.find('.sapMFlexBox').exists()).toBe(false)

    api.setVisible(true)
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()).toBe(wrapper.element)
    expect(wrapper.get('.sapMFlexBox').text()).toBe('content')
    expect(wrapper.emitted('update:visible')).toEqual([[true]])

    api.setProperty('visible', false)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapMFlexBox').exists()).toBe(false)
    expect(wrapper.emitted('update:visible')).toEqual([[true], [false]])
  })

  it('supports inherited Control style-class methods and retains classes through hide/show', async () => {
    const wrapper = mount(Ui5FlexBox, { props: { id: 'styled-flex', class: 'caller-class' } })
    const api = wrapper.vm as unknown as Ui5FlexBoxPublicApi

    expect(api.addStyleClass('custom-one custom-two').hasStyleClass('custom-one custom-two')).toBe(true)
    await wrapper.vm.$nextTick()
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['caller-class', 'custom-one', 'custom-two', 'sapMFlexBox']))

    api.toggleStyleClass('custom-one custom-three')
    await wrapper.vm.$nextTick()
    expect(api.hasStyleClass('custom-one')).toBe(false)
    expect(api.hasStyleClass('custom-three')).toBe(true)

    api.removeStyleClass('custom-two')
    api.setVisible(false)
    await wrapper.vm.$nextTick()
    api.setVisible(true)
    await wrapper.vm.$nextTick()

    expect(wrapper.classes()).toEqual(expect.arrayContaining(['caller-class', 'custom-three', 'sapMFlexBox']))
    expect(api.hasStyleClass('custom-three')).toBe(true)
  })

  it('applies SAP default properties and renderer classes', () => {
    const wrapper = mount(Ui5FlexBox, { slots: { default: '<span>One</span><span>Two</span>' } })
    expect(wrapper.element.tagName).toBe('DIV')
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMFlexBox', 'sapMHBox', 'sapMFlexBoxJustifyStart', 'sapMFlexBoxAlignItemsStretch', 'sapMFlexBoxWrapNoWrap', 'sapMFlexBoxBGTransparent']))
    expect(wrapper.findAll(':scope > .sapMFlexItem')).toHaveLength(2)
  })

  it('maps direction, alignment, wrapping, dimensions, gaps, and tooltip to UI5 rendering', () => {
    const wrapper = mount(Ui5FlexBox, { props: { id: 'layout', direction: 'ColumnReverse', justifyContent: 'SpaceBetween', alignItems: 'Center', wrap: 'Wrap', alignContent: 'Center', fitContainer: true, displayInline: true, height: '12rem', width: '20rem', gap: '1rem', rowGap: '2rem', columnGap: '3rem', tooltip: 'Layout' }, slots: { default: '<span>One</span>' } })
    expect(wrapper.element.tagName).toBe('DIV')
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMFlexBoxInline', 'sapMFlexBoxFit', 'sapMVBox', 'sapMFlexBoxReverse', 'sapMFlexBoxJustifySpaceBetween', 'sapMFlexBoxAlignItemsCenter', 'sapMFlexBoxWrapWrap', 'sapMFlexBoxAlignContentCenter']))
    expect(wrapper.attributes('title')).toBe('Layout')
    expect(wrapper.attributes('style')).toContain('row-gap: 2rem')
    expect(wrapper.attributes('style')).toContain('column-gap: 3rem')
    expect(wrapper.classes()).toContain('sapMFlexBoxReverse')
  })

  it('renders the SAP 1.134 shorthand gap property', () => {
    const wrapper = mount(Ui5FlexBox, { props: { gap: '0.5rem' } })

    expect((wrapper.element as HTMLElement).style.gap).toBe('0.5rem')
  })

  it('updates gap styles when changed through the ManagedObject API', async () => {
    const wrapper = mount(Ui5FlexBox, { props: { gap: '0.5rem' } })
    const api = wrapper.vm as unknown as Ui5FlexBoxPublicApi

    api.setGap('1.25rem')
    await wrapper.vm.$nextTick()
    expect((wrapper.element as HTMLElement).style.gap).toBe('1.25rem')

    api.setRowGap('2rem').setColumnGap('3rem')
    await wrapper.vm.$nextTick()
    expect((wrapper.element as HTMLElement).style.rowGap).toBe('2rem')
    expect((wrapper.element as HTMLElement).style.columnGap).toBe('3rem')
  })

  it('supports List and Bare render types while preserving item semantics', () => {
    const list = mount(Ui5FlexBox, { props: { renderType: 'List' }, slots: { default: '<button>Action</button>' } })
    expect(list.element.tagName).toBe('UL')
    expect(list.get('li.sapMFlexItem').get('button').text()).toBe('Action')
    const bare = mount(Ui5FlexBox, { props: { renderType: 'Bare' }, slots: { default: '<button>Action</button>' } })
    expect(bare.get('button').classes()).toContain('sapMFlexItem')
    expect(bare.find('.sapMFlexItem > .sapMFlexItem').exists()).toBe(false)
  })

  it('returns the current aggregation children in the SAP accessibility contract', () => {
    const wrapper = mount(Ui5FlexBox, { slots: { default: '<span>First</span><span>Second</span>' } })
    const api = wrapper.vm as unknown as Ui5FlexBoxPublicApi

    expect(api.getAccessibilityInfo().children).toEqual(api.getItems())
    expect(api.getAccessibilityInfo().children).toHaveLength(2)
    expect(api.getMetadata().getPublicMethods()).toContain('getAccessibilityInfo')
    wrapper.unmount()
  })

  it('implements inherited Control field groups and validation event listeners', () => {
    const wrapper = mount(Ui5FlexBox, { props: { id: 'field-group-flex', fieldGroupIds: ['general', 'address'] } })
    const api = wrapper.vm as unknown as Ui5FlexBoxPublicApi
    const context = { name: 'listener context' }
    const handler = function (this: typeof context, event: { getSource: () => Ui5FlexBoxPublicApi, getParameter: (name: 'fieldGroupIds') => readonly string[], preventDefault: () => void, isDefaultPrevented: () => boolean }, data?: unknown) {
      expect(this).toBe(context)
      expect(event.getSource().getId()).toBe(api.getId())
      expect(event.getParameter('fieldGroupIds')).toEqual(['general'])
      expect(event.isDefaultPrevented()).toBe(false)
      event.preventDefault()
      expect(event.isDefaultPrevented()).toBe(true)
      expect(data).toBe('event data')
    }

    expect(api.getFieldGroupIds()).toEqual(['general', 'address'])
    expect(api.getProperty('fieldGroupIds')).toEqual(['general', 'address'])
    expect(api.checkFieldGroupIds()).toBe(true)
    expect(api.checkFieldGroupIds('general,address')).toBe(true)
    expect(wrapper.attributes('data-ui5-field-group-ids')).toBe('general,address')
    api.setFieldGroupIds(['profile'])
    expect(api.getFieldGroupIds()).toEqual(['profile'])
    expect(wrapper.emitted('update:fieldGroupIds')).toEqual([[['profile']]])

    api.attachValidateFieldGroup('event data', handler, context).fireValidateFieldGroup({ fieldGroupIds: ['general'] })
    expect(wrapper.emitted('validateFieldGroup')?.[0]?.[0]).toMatchObject({ parameters: { fieldGroupIds: ['general'] } })
    api.detachValidateFieldGroup(handler, context).fireValidateFieldGroup({ fieldGroupIds: ['address'] })
    expect(wrapper.emitted('validateFieldGroup')).toHaveLength(2)
    wrapper.unmount()
  })

  it('validates field groups on Enter and when focus leaves a group', () => {
    const wrapper = mount(Ui5FlexBox, { props: { fieldGroupIds: ['general', 'address'] } })
    const root = wrapper.element as HTMLElement
    const outsideControl = document.createElement('button')
    outsideControl.dataset.ui5FieldGroupIds = 'address'
    document.body.append(outsideControl)

    root.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    expect(wrapper.emitted('validateFieldGroup')?.[0]?.[0]).toMatchObject({ parameters: { fieldGroupIds: ['general', 'address'] } })
    root.dispatchEvent(new FocusEvent('focusout', { relatedTarget: outsideControl, bubbles: true }))
    expect(wrapper.emitted('validateFieldGroup')?.[1]?.[0]).toMatchObject({ parameters: { fieldGroupIds: ['general'] } })
    outsideControl.remove()
    wrapper.unmount()
  })

  it('routes API setters through Vue update events and exposes UI5 metadata', () => {
    const wrapper = mount(Ui5FlexBox, { props: { id: 'api-flex' } })
    const api = wrapper.vm as unknown as { setDirection: (value: 'Column') => unknown, getDirection: () => string, setGap: (value: string) => unknown, getGap: () => string, getId: () => string, getMetadata: () => typeof ui5FlexBoxMetadata }
    expect(api.getId()).toBe('api-flex')
    expect(api.getMetadata().getName()).toBe('sap.m.FlexBox')
    api.setDirection('Column')
    expect(api.getDirection()).toBe('Column')
    expect(wrapper.emitted('update:direction')).toEqual([['Column']])
    api.setGap('0.5rem')
    expect(api.getGap()).toBe('0.5rem')
    expect(wrapper.emitted('update:gap')).toEqual([['0.5rem']])
    expect(ui5FlexBoxMetadata.getDefaultAggregationName()).toBe('items')
    expect(ui5FlexBoxMetadata.getPropertyDefaults()).toMatchObject({ direction: 'Row', renderType: 'Div', gap: '' })
  })

  it('validates imperative enum setters and resets null values to SAP defaults', () => {
    const wrapper = mount(Ui5FlexBox, { props: { id: 'validated-flex', direction: 'Column', gap: '1rem' } })
    const api = wrapper.vm as unknown as Ui5FlexBoxPublicApi
    const invalidEnums = [
      ['direction', 'sap.m.FlexDirection', 'setDirection'],
      ['renderType', 'sap.m.FlexRendertype', 'setRenderType'],
      ['justifyContent', 'sap.m.FlexJustifyContent', 'setJustifyContent'],
      ['alignItems', 'sap.m.FlexAlignItems', 'setAlignItems'],
      ['wrap', 'sap.m.FlexWrap', 'setWrap'],
      ['alignContent', 'sap.m.FlexAlignContent', 'setAlignContent'],
      ['backgroundDesign', 'sap.m.BackgroundDesign', 'setBackgroundDesign'],
    ] as const

    for (const [property, type, setter] of invalidEnums) {
      expect(() => (api[setter] as (value: never) => Ui5FlexBoxPublicApi)('Invalid' as never)).toThrow(
        `"Invalid" is of type string, expected ${type} for property "${property}" of Element sap.m.FlexBox#validated-flex`,
      )
    }

    api.setDirection(null as never).setGap(null as never).setTooltip('Layout').setTooltip(null)
    expect(api.getDirection()).toBe('Row')
    expect(api.getGap()).toBe('')
    expect(api.getTooltip()).toBeNull()
  })

  it('implements the UI5 items aggregation methods over slot and runtime children', async () => {
    const wrapper = mount(Ui5FlexBox, { slots: { default: '<span>One</span><span>Two</span>' } })
    const api = wrapper.vm as unknown as Ui5FlexBoxPublicApi
    const [one, two] = api.getItems()
    const three = h('span', { id: 'three' }, 'Three')

    expect(api.indexOfItem(one!)).toBe(0)
    expect(api.addItem(three).getId()).toBe(api.getId())
    expect(api.getItems()).toHaveLength(3)
    expect(api.indexOfItem(three)).toBe(2)
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toBe('OneTwoThree')

    const four = h('span', { id: 'four' }, 'Four')
    expect(api.insertItem(four, 1).getId()).toBe(api.getId())
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toBe('OneFourTwoThree')
    expect(api.removeItem(two!)).toBe(two)
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toBe('OneFourThree')
    expect(api.removeItem(0)).toBe(one)
    expect(api.removeAllItems()).toHaveLength(2)
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('.sapMFlexItem')).toHaveLength(0)
    expect(api.destroyItems().getId()).toBe(api.getId())
    wrapper.unmount()
  })
})
