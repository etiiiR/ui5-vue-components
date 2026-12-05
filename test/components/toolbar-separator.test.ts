import type { Ui5ToolbarSeparatorPublicApi } from '../../packages/ui5-vue/src/ui5ToolbarSeparator'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import Ui5ToolbarSeparator from '../../packages/ui5-vue/src/Ui5ToolbarSeparator.vue'
import { ui5ToolbarSeparatorMetadata } from '../../packages/ui5-vue/src/ui5ToolbarSeparatorMetadata'

describe('sap.m.ToolbarSeparator', () => {
  it('renders the separator role and SAP class by default', () => {
    const wrapper = mount(Ui5ToolbarSeparator)

    expect(wrapper.attributes('id')).toMatch(/^ui5-toolbar-separator-/)
    expect(wrapper.classes()).toContain('sapMTBSeparator')
    expect(wrapper.attributes('role')).toBe('separator')
    expect(wrapper.classes()).not.toContain('sapMTBSeparatorOverflowToolbar')
  })

  it('keeps native vertical and overflow states available for SAP styling', async () => {
    const wrapper = mount(Ui5ToolbarSeparator)
    const api = wrapper.vm as unknown as Ui5ToolbarSeparatorPublicApi
    const config = api.getOverflowToolbarConfig()

    expect(wrapper.element.tagName).toBe('DIV')
    expect(wrapper.classes()).toContain('sapMTBSeparator')
    config.onBeforeEnterOverflow(api)
    await nextTick()
    expect(wrapper.classes()).toContain('sapMTBSeparatorOverflowToolbar')
    config.onAfterExitOverflow(api)
    await nextTick()
    expect(wrapper.classes()).not.toContain('sapMTBSeparatorOverflowToolbar')
  })

  it('provides overflow configuration and restores the normal class on exit', async () => {
    const wrapper = mount(Ui5ToolbarSeparator)
    const api = wrapper.vm as unknown as Ui5ToolbarSeparatorPublicApi
    const config = api.getOverflowToolbarConfig()

    expect(config.canOverflow).toBe(true)
    config.onBeforeEnterOverflow(api)
    await wrapper.vm.$nextTick()
    expect(wrapper.classes()).toContain('sapMTBSeparatorOverflowToolbar')
    config.onAfterExitOverflow(api)
    await wrapper.vm.$nextTick()
    expect(wrapper.classes()).not.toContain('sapMTBSeparatorOverflowToolbar')
  })

  it('applies overflow class processing to the control argument supplied by SAP', () => {
    const wrapper = mount(Ui5ToolbarSeparator)
    const config = (wrapper.vm as unknown as Ui5ToolbarSeparatorPublicApi).getOverflowToolbarConfig()
    const domRef = document.createElement('div')
    const target = { getId: () => 'overflow-target', getIdForLabel: () => 'overflow-target', getDomRef: () => domRef }

    config.onBeforeEnterOverflow(target)
    expect(domRef.classList).toContain('sapMTBSeparatorOverflowToolbar')
    config.onAfterExitOverflow(target)
    expect(domRef.classList).not.toContain('sapMTBSeparatorOverflowToolbar')
  })

  it('does not expose the internal overflow class state as a public property', () => {
    expect(Ui5ToolbarSeparator.props).not.toHaveProperty('overflowToolbar')
  })

  it('preserves caller classes and styles on the separator element', () => {
    const wrapper = mount(Ui5ToolbarSeparator, {
      attrs: { class: 'custom-separator', style: { width: '2px', opacity: '0.5' } },
    })

    expect(wrapper.classes()).toEqual(expect.arrayContaining(['custom-separator', 'sapMTBSeparator']))
    expect((wrapper.element as HTMLElement).style.width).toBe('2px')
    expect((wrapper.element as HTMLElement).style.opacity).toBe('0.5')
    expect(wrapper.attributes('role')).toBe('separator')
  })

  it('supports inherited Control visibility and placeholder rendering', async () => {
    const wrapper = mount(Ui5ToolbarSeparator, { props: { id: 'visibility-separator' } })
    const api = wrapper.vm as unknown as Ui5ToolbarSeparatorPublicApi

    expect(api.getVisible()).toBe(true)
    api.setVisible(false)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('#sap-ui-invisible-visibility-separator').classes()).toContain('sapUiHiddenPlaceholder')
    expect(wrapper.find('#visibility-separator').exists()).toBe(false)
    expect(api.getVisible()).toBe(false)
    expect(api.getDomRef()).toBeNull()
    expect(wrapper.emitted('update:visible')).toEqual([[false]])
  })

  it('supports generic ManagedObject property access for inherited visibility', async () => {
    const wrapper = mount(Ui5ToolbarSeparator, { props: { id: 'generic-property' } })
    const api = wrapper.vm as unknown as Ui5ToolbarSeparatorPublicApi

    expect(api.getProperty('visible')).toBe(true)
    const returnedApi = api.setProperty('visible', false)
    expect(returnedApi.getVisible()).toBe(false)
    await wrapper.vm.$nextTick()
    expect(api.getProperty('visible')).toBe(false)
    expect(wrapper.find('#sap-ui-invisible-generic-property').exists()).toBe(true)
    expect(wrapper.emitted('update:visible')).toEqual([[false]])
  })

  it('supports inherited string and TooltipBase tooltips through the Element API', async () => {
    const wrapper = mount(Ui5ToolbarSeparator)
    const api = wrapper.vm as unknown as Ui5ToolbarSeparatorPublicApi
    const tooltipBase = { getText: () => 'Separator help' }

    api.setTooltip('Section boundary')
    await wrapper.vm.$nextTick()
    expect(api.getTooltip()).toBe('Section boundary')
    expect(api.getTooltip_AsString()).toBe('Section boundary')
    expect(api.getTooltip_Text()).toBe('Section boundary')
    expect(api.getAggregation('tooltip')).toBe('Section boundary')
    expect(wrapper.attributes('title')).toBe('Section boundary')

    api.setTooltip(tooltipBase)
    await wrapper.vm.$nextTick()
    expect(api.getTooltip()).toBe(tooltipBase)
    expect(api.getTooltip_AsString()).toBeUndefined()
    expect(api.getTooltip_Text()).toBe('Separator help')
    expect(wrapper.attributes('title')).toBeUndefined()
    expect(wrapper.emitted('update:tooltip')).toEqual([['Section boundary'], [tooltipBase]])
  })

  it('supports inherited layoutData aggregation binding, mutation and destruction', async () => {
    const initialLayoutData = { id: 'initial-layout-data' }
    const wrapper = mount(Ui5ToolbarSeparator, { props: { layoutData: initialLayoutData } })
    const api = wrapper.vm as unknown as Ui5ToolbarSeparatorPublicApi
    const nextLayoutData = { id: 'next-layout-data' }

    expect(api.getLayoutData()).toBe(initialLayoutData)
    expect(api.getAggregation('layoutData')).toBe(initialLayoutData)
    expect(api.setAggregation('layoutData', nextLayoutData).getId()).toBe(api.getId())
    expect(api.getLayoutData()).toBe(nextLayoutData)
    expect(api.destroyLayoutData().getId()).toBe(api.getId())
    expect(api.getLayoutData()).toBeNull()
    expect(wrapper.emitted('update:layoutData')).toEqual([[nextLayoutData], [null]])
    expect(api.getAggregation('missing')).toBeNull()

    const boundLayoutData = { id: 'bound-layout-data' }
    await wrapper.setProps({ layoutData: boundLayoutData })
    expect(api.getLayoutData()).toBe(boundLayoutData)
    expect(wrapper.emitted('update:layoutData')).toEqual([[nextLayoutData], [null]])
  })

  it('supports inherited aggregation removal and destruction', () => {
    const destroyed: string[] = []
    const layoutData = { destroy: () => destroyed.push('layoutData') }
    const tooltip = { getText: () => 'Tooltip', destroy: () => destroyed.push('tooltip') }
    const wrapper = mount(Ui5ToolbarSeparator, { props: { layoutData, tooltip } })
    const api = wrapper.vm as unknown as Ui5ToolbarSeparatorPublicApi

    expect(api.removeAggregation('layoutData', { destroy: () => undefined })).toBeNull()
    expect(api.removeAggregation('layoutData')).toBe(layoutData)
    expect(api.getLayoutData()).toBeNull()
    expect(api.destroyAggregation('tooltip').getId()).toBe(api.getId())
    expect(api.getTooltip()).toBeNull()
    expect(destroyed).toEqual(['tooltip'])
    expect(wrapper.emitted('update:layoutData')).toEqual([[null]])
    expect(wrapper.emitted('update:tooltip')).toEqual([[null]])
    wrapper.unmount()
  })

  it('supports inherited custom style class methods without removing SAP classes', async () => {
    const wrapper = mount(Ui5ToolbarSeparator, { attrs: { class: 'caller-class' } })
    const api = wrapper.vm as unknown as Ui5ToolbarSeparatorPublicApi

    api.addStyleClass('custom-one custom-two')
    await wrapper.vm.$nextTick()
    expect(api.hasStyleClass('custom-one custom-two')).toBe(true)
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMTBSeparator', 'caller-class', 'custom-one', 'custom-two']))
    api.toggleStyleClass('custom-one custom-three')
    await wrapper.vm.$nextTick()
    expect(api.hasStyleClass('custom-one')).toBe(false)
    expect(api.hasStyleClass('custom-three')).toBe(true)
    api.removeStyleClass('custom-two custom-three')
    await wrapper.vm.$nextTick()
    expect(api.hasStyleClass('custom-two custom-three')).toBe(false)
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMTBSeparator', 'caller-class']))
    expect(api.addStyleClass('invalid"class').getId()).toBe(api.getId())
    expect(api.hasStyleClass('invalid"class')).toBe(false)
  })

  it('honors the inherited visible property when supplied at creation', () => {
    const wrapper = mount(Ui5ToolbarSeparator, { props: { id: 'initially-hidden', visible: false } })

    expect(wrapper.find('#initially-hidden').exists()).toBe(false)
    expect(wrapper.find('#sap-ui-invisible-initially-hidden').attributes('aria-hidden')).toBe('true')
    expect((wrapper.vm as unknown as Ui5ToolbarSeparatorPublicApi).getVisible()).toBe(false)
  })

  it('exposes its inherited UI5 control identity and interface metadata', () => {
    const wrapper = mount(Ui5ToolbarSeparator, { props: { id: 'separator-api' } })
    const api = wrapper.vm as unknown as Ui5ToolbarSeparatorPublicApi

    expect(api.getId()).toBe('separator-api')
    expect(api.getIdForLabel()).toBe('separator-api')
    expect(api.getDomRef()).toBe(wrapper.element)
    expect(api.getMetadata()).toBe(ui5ToolbarSeparatorMetadata)
    expect(api.isA(['sap.m.ToolbarSeparator', 'sap.m.IOverflowToolbarContent', 'sap.ui.core.Control'])).toBe(true)
    expect(api.toString()).toBe('Element sap.m.ToolbarSeparator#separator-api')
    expect(api.getOverflowToolbarConfig().canOverflow).toBe(true)
  })
})
