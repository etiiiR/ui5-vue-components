import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Ui5PagingButton from '../../packages/ui5-vue/src/Ui5PagingButton.vue'
import { ui5PagingButtonMetadata } from '../../packages/ui5-vue/src/ui5PagingButtonMetadata'

describe('ui5PagingButton', () => {
  it('supports inherited Control visibility and SAP hidden placeholder rendering', async () => {
    const wrapper = mount(Ui5PagingButton, { props: { id: 'hidden-paging', visible: false } })
    const api = wrapper.vm as unknown as import('../../packages/ui5-vue/src/ui5PagingButton').Ui5PagingButtonPublicApi

    expect(api.getVisible()).toBe(false)
    expect(api.getProperty('visible')).toBe(false)
    expect(api.getDomRef()).toBeNull()
    expect(wrapper.get('.sapUiHiddenPlaceholder').attributes('data-sap-ui')).toBe('sap-ui-invisible-hidden-paging')
    expect(wrapper.find('.sapMPagingButton').exists()).toBe(false)

    api.setVisible(true)
    await wrapper.vm.$nextTick()
    expect(api.getDomRef()).toBe(wrapper.element)
    expect(wrapper.find('.sapMPagingButton').exists()).toBe(true)
    expect(wrapper.emitted('update:visible')).toEqual([[true]])

    api.setProperty('visible', false)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapMPagingButton').exists()).toBe(false)
    expect(wrapper.emitted('update:visible')).toEqual([[true], [false]])
  })

  afterEach(() => {
    document.documentElement.lang = ''
  })

  it('renders SAP control metadata, default boundary state, and button tooltips', () => {
    const wrapper = mount(Ui5PagingButton, { props: { id: 'pages', count: 4, position: 1 } })
    expect(wrapper.classes()).toContain('sapMPagingButton')
    expect(wrapper.findAll('.sapMBtn')).toHaveLength(2)
    expect(wrapper.findAll('button').map(button => button.attributes('title'))).toEqual(['Previous Page', 'Next Page'])
    // sap.m.ButtonRenderer: disabled="disabled", no aria-disabled.
    expect(wrapper.findAll('button').map(button => button.attributes('disabled'))).toEqual(['disabled', undefined])
    expect((wrapper.vm as unknown as { getMetadata: () => unknown }).getMetadata()).toBe(ui5PagingButtonMetadata)
  })

  it('uses reactive sap.m bundle tooltips unless the caller supplied custom text', async () => {
    document.documentElement.lang = 'de-DE'
    const wrapper = mount(Ui5PagingButton, { props: { count: 4, position: 2 } })
    expect(wrapper.findAll('button').map(button => button.attributes('title'))).toEqual(['Vorherige Seite', 'Nächste Seite'])

    document.documentElement.lang = 'fr-CA'
    await new Promise(resolve => setTimeout(resolve, 0))
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('button').map(button => button.attributes('title'))).toEqual(['Page précédente', 'Page suivante'])

    await wrapper.setProps({ previousButtonTooltip: 'Back', nextButtonTooltip: 'Forward' })
    document.documentElement.lang = 'en'
    await new Promise(resolve => setTimeout(resolve, 0))
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('button').map(button => button.attributes('title'))).toEqual(['Back', 'Forward'])
  })

  it('moves one position and emits the old/new UI5 event data', async () => {
    const wrapper = mount(Ui5PagingButton, { props: { id: 'pages', count: 4, position: 2 } })
    await wrapper.findAll('button')[1]!.trigger('click')
    expect(wrapper.emitted('update:position')?.[0]).toEqual([3])
    expect(wrapper.emitted('positionChange')?.[0]?.[0]).toMatchObject({ type: 'positionChange', parameters: { newPosition: 3, oldPosition: 2 } })
    await wrapper.setProps({ position: 3 })
    await wrapper.findAll('button')[0]!.trigger('click')
    expect(wrapper.emitted('update:position')?.[1]).toEqual([2])
  })

  it('supports SAP event handler data, listener context, detaching, and explicit firing', async () => {
    const wrapper = mount(Ui5PagingButton, { props: { id: 'pages', count: 4, position: 2 } })
    const listener = { id: 'listener' }
    const data = { source: 'ui5-api' }
    const handler = vi.fn(function (this: typeof listener) {
      expect(this).toBe(listener)
    })
    wrapper.vm.attachPositionChange(data, handler, listener)
    await wrapper.findAll('button')[1]!.trigger('click')
    const event = wrapper.emitted('positionChange')?.[0]?.[0]
    expect(handler).toHaveBeenCalledWith(event, data)
    expect(wrapper.vm.toString()).toBe('sap.m.PagingButton#pages')
    wrapper.vm.detachPositionChange(handler, listener)
    wrapper.vm.firePositionChange({ newPosition: 4, oldPosition: 3 })
    expect(handler).toHaveBeenCalledTimes(1)
    expect(wrapper.emitted('positionChange')).toHaveLength(2)
  })

  it('keeps both buttons disabled when there is only one item', () => {
    const wrapper = mount(Ui5PagingButton)
    expect(wrapper.findAll('button').map(button => button.attributes('disabled'))).toEqual(['disabled', 'disabled'])
  })

  it('clamps position to the count and rejects invalid values below one', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mount(Ui5PagingButton, { props: { count: 5, position: 4 } })
    const api = wrapper.vm as unknown as { setCount: (value: number) => unknown, getPosition: () => number, setPosition: (value: number) => unknown, getMetadata: () => { getAllPrivateAggregations: () => Record<string, { visibility?: string }> } }
    api.setCount(2)
    expect(api.getPosition()).toBe(2)
    api.setPosition(0)
    expect(api.getPosition()).toBe(2)
    expect(warn).toHaveBeenCalled()
    expect(api.getMetadata().getAllPrivateAggregations().previousButton?.visibility).toBe('hidden')
    warn.mockRestore()
    await wrapper.vm.$nextTick()
  })

  it('supports inherited layoutData aggregation lifecycle and style classes', () => {
    const destroyed: string[] = []
    const layoutData = { destroy: () => destroyed.push('layoutData') }
    const wrapper = mount(Ui5PagingButton, { props: { layoutData } })
    const api = wrapper.vm as unknown as import('../../packages/ui5-vue/src/ui5PagingButton').Ui5PagingButtonPublicApi

    expect(api.getLayoutData()).toBe(layoutData)
    expect(api.getAggregation('layoutData')).toBe(layoutData)
    api.addStyleClass('custom one')
    expect(api.hasStyleClass('custom one')).toBe(true)
    expect(wrapper.classes()).toContain('custom')
    expect(wrapper.classes()).toContain('one')
    api.removeStyleClass('custom')
    expect(api.hasStyleClass('custom')).toBe(false)

    api.setAggregation('layoutData', layoutData)
    expect(api.removeAggregation('layoutData', {})).toBeNull()
    api.destroyLayoutData()
    expect(api.getLayoutData()).toBeNull()
    expect(destroyed).toEqual(['layoutData'])
    expect(wrapper.emitted('update:layoutData')).toEqual([[layoutData], [null]])
  })
})
