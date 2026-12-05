import type { Ui5ToolbarSpacerPublicApi } from '../../packages/ui5-vue/src/ui5ToolbarSpacer'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import Ui5ToolbarSpacer from '../../packages/ui5-vue/src/Ui5ToolbarSpacer.vue'
import { ui5ToolbarSpacerMetadata } from '../../packages/ui5-vue/src/ui5ToolbarSpacerMetadata'

describe('sap.m.ToolbarSpacer', () => {
  it('renders a flexible spacer when width is empty', () => {
    const wrapper = mount(Ui5ToolbarSpacer)

    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMTBSpacer', 'sapMTBSpacerFlex']))
  })

  it('sets the requested fixed width without the flex class', () => {
    const wrapper = mount(Ui5ToolbarSpacer, { props: { id: 'spacer', width: '4rem' } })

    expect(wrapper.attributes('id')).toBe('spacer')
    expect(wrapper.classes()).toContain('sapMTBSpacer')
    expect(wrapper.classes()).not.toContain('sapMTBSpacerFlex')
    expect((wrapper.element as HTMLElement).style.width).toBe('4rem')
  })

  it('preserves caller classes and styles while applying the SAP spacer classes and width', () => {
    const wrapper = mount(Ui5ToolbarSpacer, {
      attrs: { class: 'custom-spacer', style: { color: 'red', height: '2px' } },
      props: { width: '4rem' },
    })

    expect(wrapper.classes()).toEqual(expect.arrayContaining(['custom-spacer', 'sapMTBSpacer']))
    expect(wrapper.classes()).not.toContain('sapMTBSpacerFlex')
    expect((wrapper.element as HTMLElement).style.width).toBe('4rem')
    expect((wrapper.element as HTMLElement).style.color).toBe('red')
    expect((wrapper.element as HTMLElement).style.height).toBe('2px')
  })

  it('supports inherited Control visibility and placeholder rendering', async () => {
    const wrapper = mount(Ui5ToolbarSpacer, { props: { id: 'visibility-spacer' } })
    const api = wrapper.vm as unknown as Ui5ToolbarSpacerPublicApi

    expect(api.getVisible()).toBe(true)
    api.setVisible(false)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('#sap-ui-invisible-visibility-spacer').classes()).toContain('sapUiHiddenPlaceholder')
    expect(wrapper.find('#visibility-spacer').exists()).toBe(false)
    expect(api.getVisible()).toBe(false)
    expect(api.getDomRef()).toBeNull()
    expect(wrapper.emitted('update:visible')).toEqual([[false]])
  })

  it('supports generic ManagedObject access to width and inherited visibility', async () => {
    const wrapper = mount(Ui5ToolbarSpacer, { props: { id: 'generic-spacer' } })
    const api = wrapper.vm as unknown as Ui5ToolbarSpacerPublicApi

    expect(api.getProperty('width')).toBe('')
    expect(api.getProperty('visible')).toBe(true)
    api.setProperty('visible', false)
    await wrapper.vm.$nextTick()
    expect(api.getProperty('visible')).toBe(false)
    expect(wrapper.find('#sap-ui-invisible-generic-spacer').exists()).toBe(true)
    expect(wrapper.emitted('update:visible')).toEqual([[false]])
  })

  it('supports inherited string and TooltipBase tooltips through the Element API', async () => {
    const wrapper = mount(Ui5ToolbarSpacer)
    const api = wrapper.vm as unknown as Ui5ToolbarSpacerPublicApi
    const tooltipBase = { getText: () => 'Tooltip object text' }

    api.setTooltip('Fixed spacing')
    await wrapper.vm.$nextTick()
    expect(api.getTooltip()).toBe('Fixed spacing')
    expect(api.getTooltip_AsString()).toBe('Fixed spacing')
    expect(api.getTooltip_Text()).toBe('Fixed spacing')
    expect(api.getAggregation('tooltip')).toBe('Fixed spacing')
    expect(wrapper.attributes('title')).toBe('Fixed spacing')

    api.setTooltip(tooltipBase)
    await wrapper.vm.$nextTick()
    expect(api.getTooltip()).toBe(tooltipBase)
    expect(api.getTooltip_AsString()).toBeUndefined()
    expect(api.getTooltip_Text()).toBe('Tooltip object text')
    expect(wrapper.attributes('title')).toBeUndefined()
    expect(wrapper.emitted('update:tooltip')).toEqual([['Fixed spacing'], [tooltipBase]])
  })

  it('supports inherited custom style class methods without removing SAP classes', async () => {
    const wrapper = mount(Ui5ToolbarSpacer, { attrs: { class: 'caller-class' } })
    const api = wrapper.vm as unknown as Ui5ToolbarSpacerPublicApi

    api.addStyleClass('custom-one custom-two')
    await wrapper.vm.$nextTick()
    expect(api.hasStyleClass('custom-one custom-two')).toBe(true)
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMTBSpacer', 'caller-class', 'custom-one', 'custom-two']))
    api.toggleStyleClass('custom-one custom-three')
    await wrapper.vm.$nextTick()
    expect(api.hasStyleClass('custom-one')).toBe(false)
    expect(api.hasStyleClass('custom-three')).toBe(true)
    api.removeStyleClass('custom-two custom-three')
    await wrapper.vm.$nextTick()
    expect(api.hasStyleClass('custom-two custom-three')).toBe(false)
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMTBSpacer', 'caller-class']))
    expect(api.addStyleClass('invalid"class').getId()).toBe(api.getId())
    expect(api.hasStyleClass('invalid"class')).toBe(false)
  })

  it('exposes the inherited UI5 control identity and width property API', async () => {
    const wrapper = mount(Ui5ToolbarSpacer, { props: { id: 'api-spacer' } })
    const api = wrapper.vm as unknown as Ui5ToolbarSpacerPublicApi

    expect(api.getId()).toBe('api-spacer')
    expect(api.getIdForLabel()).toBe('api-spacer')
    expect(api.getDomRef()).toBe(wrapper.element)
    expect(api.getMetadata()).toBe(ui5ToolbarSpacerMetadata)
    expect(api.isA(['sap.m.ToolbarSpacer', 'sap.ui.core.Control'])).toBe(true)
    expect(api.toString()).toBe('Element sap.m.ToolbarSpacer#api-spacer')
    expect(api.getWidth()).toBe('')
    expect(api.getProperty('width')).toBe('')
    expect(api.setWidth('3rem').getWidth()).toBe('3rem')
    await wrapper.vm.$nextTick()
    expect((wrapper.element as HTMLElement).style.width).toBe('3rem')
  })

  it('synchronizes controlled width props and emits imperative width updates', async () => {
    const wrapper = mount(Ui5ToolbarSpacer, { props: { id: 'controlled-spacer', width: '2rem' } })
    const api = wrapper.vm as unknown as Ui5ToolbarSpacerPublicApi

    expect(api.getWidth()).toBe('2rem')
    await wrapper.setProps({ width: '5rem' })
    expect(api.getWidth()).toBe('5rem')
    expect((wrapper.element as HTMLElement).style.width).toBe('5rem')

    api.setWidth('3rem')
    await wrapper.vm.$nextTick()
    expect(api.getWidth()).toBe('3rem')
    expect((wrapper.element as HTMLElement).style.width).toBe('3rem')
    expect(wrapper.emitted('update:width')).toEqual([['3rem']])

    api.setProperty('width', null)
    await wrapper.vm.$nextTick()
    expect(api.getWidth()).toBe('')
    expect(wrapper.classes()).toContain('sapMTBSpacerFlex')
    expect(wrapper.emitted('update:width')).toEqual([['3rem'], ['']])
  })

  it('validates CSSSize values on mount and on the imperative width API', async () => {
    const wrapper = mount(Ui5ToolbarSpacer, { props: { id: 'css-size-spacer', width: 'calc(100% - 2rem)' } })
    const api = wrapper.vm as unknown as Ui5ToolbarSpacerPublicApi

    expect(api.getWidth()).toBe('calc(100% - 2rem)')
    await wrapper.setProps({ width: '50vw' })
    expect((wrapper.element as HTMLElement).style.width).toBe('50vw')

    expect(() => api.setWidth('largest')).toThrow('expected sap.ui.core.CSSSize for property "width"')
    expect(api.getWidth()).toBe('50vw')
    expect(() => mount(Ui5ToolbarSpacer, { props: { width: 'largest' } })).toThrow('expected sap.ui.core.CSSSize for property "width"')
  })

  it('rejects ToolbarLayoutData while retaining other layout data', () => {
    const wrapper = mount(Ui5ToolbarSpacer)
    const api = wrapper.vm as unknown as Ui5ToolbarSpacerPublicApi
    const layoutData = { isA: (name: string) => name === 'sap.m.ToolbarLayoutData' }
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    expect(api.setLayoutData(layoutData).getLayoutData()).toBeNull()
    expect(api.getLayoutData()).toBeNull()
    expect(warn).toHaveBeenCalledOnce()
    expect(api.setLayoutData({ custom: true }).getLayoutData()).toEqual({ custom: true })

    warn.mockRestore()
  })

  it('accepts generic and Vue-bound layoutData aggregation values', async () => {
    const initialLayoutData = { id: 'initial' }
    const wrapper = mount(Ui5ToolbarSpacer, { props: { layoutData: initialLayoutData } })
    const api = wrapper.vm as unknown as Ui5ToolbarSpacerPublicApi

    expect(api.getLayoutData()).toBe(initialLayoutData)
    expect(api.getAggregation('layoutData')).toBe(initialLayoutData)

    const nextLayoutData = { id: 'next' }
    api.setLayoutData(nextLayoutData)
    expect(api.getLayoutData()).toBe(nextLayoutData)
    expect(api.getAggregation('layoutData')).toBe(nextLayoutData)
    expect(wrapper.emitted('update:layoutData')).toEqual([[nextLayoutData]])

    await wrapper.setProps({ layoutData: nextLayoutData })
    await wrapper.setProps({ layoutData: initialLayoutData })
    expect(api.getLayoutData()).toBe(initialLayoutData)
    expect(wrapper.emitted('update:layoutData')).toEqual([[nextLayoutData]])
  })

  it('supports inherited aggregation setters and generated destroy methods', async () => {
    const wrapper = mount(Ui5ToolbarSpacer)
    const api = wrapper.vm as unknown as Ui5ToolbarSpacerPublicApi
    const layoutData = { id: 'layout-data' }

    expect(api.setAggregation('layoutData', layoutData).getId()).toBe(api.getId())
    expect(api.getAggregation('layoutData')).toBe(layoutData)
    expect(api.destroyLayoutData().getId()).toBe(api.getId())
    expect(api.getLayoutData()).toBeNull()
    expect(wrapper.emitted('update:layoutData')).toEqual([[layoutData], [null]])

    expect(api.setAggregation('tooltip', 'Toolbar help').getId()).toBe(api.getId())
    expect(api.getAggregation('tooltip')).toBe('Toolbar help')
    expect(api.destroyTooltip().getId()).toBe(api.getId())
    expect(api.getTooltip()).toBeNull()
    expect(wrapper.emitted('update:tooltip')).toEqual([['Toolbar help'], [null]])
    expect(api.getAggregation('missing')).toBeNull()
  })

  it('ignores unsupported ToolbarLayoutData passed through the Vue prop', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const unsupportedLayoutData = { isA: (name: string) => name === 'sap.m.ToolbarLayoutData' }
    const wrapper = mount(Ui5ToolbarSpacer, { props: { layoutData: unsupportedLayoutData } })
    const api = wrapper.vm as unknown as Ui5ToolbarSpacerPublicApi

    expect(api.getLayoutData()).toBeNull()
    expect(warn).toHaveBeenCalledOnce()
    warn.mockRestore()
  })
})
