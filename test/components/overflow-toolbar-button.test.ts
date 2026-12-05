import type { Ui5OverflowToolbarButtonPublicApi } from '../../packages/ui5-vue/src/ui5OverflowToolbarButton'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5OverflowToolbarButton from '../../packages/ui5-vue/src/Ui5OverflowToolbarButton.vue'
import { ui5OverflowToolbarButtonMetadata } from '../../packages/ui5-vue/src/ui5OverflowToolbarButtonMetadata'

describe('sap.m.OverflowToolbarButton', () => {
  it('renders icon only outside overflow and restores text when entering overflow', async () => {
    const wrapper = mount(Ui5OverflowToolbarButton, { props: { id: 'overflow-button', text: 'Save', icon: 'sap-icon://save' } })
    const config = (wrapper.vm as unknown as Ui5OverflowToolbarButtonPublicApi).getOverflowToolbarConfig()

    // Like SAPUI5 1.153, no own root class (the sap.m.Button classes only).
    expect(wrapper.classes()).not.toContain('sapMOverflowToolbarButton')
    expect(wrapper.find('.sapMBtnContent').exists()).toBe(false)
    config.onBeforeEnterOverflow()
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.sapMBtnContent').text()).toBe('Save')
    config.onAfterExitOverflow()
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapMBtnContent').exists()).toBe(false)
  })

  it('implements the overflow configuration contract', () => {
    const api = mount(Ui5OverflowToolbarButton).vm as unknown as Ui5OverflowToolbarButtonPublicApi
    const config = api.getOverflowToolbarConfig()

    expect(config.canOverflow).toBe(true)
    expect(config.propsUnrelatedToSize).toEqual(['enabled', 'type', 'accesskey'])
    expect(config.autoCloseEvents).toEqual(['press'])
  })

  it('emits the inherited Button press event sourced from this control', async () => {
    const wrapper = mount(Ui5OverflowToolbarButton, { props: { id: 'pressed-overflow-button', text: 'Save' } })
    const api = wrapper.vm as unknown as Ui5OverflowToolbarButtonPublicApi

    await wrapper.trigger('click')
    const event = wrapper.emitted('press')?.[0]?.[0] as { getSource: () => { getId: () => string } }
    expect(event.getSource().getId()).toBe(api.getId())
  })

  it('preserves the public tooltip while suppressing a duplicate overflow tooltip', async () => {
    const wrapper = mount(Ui5OverflowToolbarButton, { props: { text: 'Save', tooltip: 'Save' } })
    const api = wrapper.vm as unknown as Ui5OverflowToolbarButtonPublicApi

    expect(api.getTooltip_AsString()).toBe('Save')
    expect(wrapper.attributes('title')).toBe('Save')
    await wrapper.setProps({ inOverflow: true })
    expect(api.getTooltip_AsString()).toBe('Save')
    expect(wrapper.attributes('title')).toBeUndefined()
  })

  it('retains custom overflow tooltips and supports the inherited Button API', () => {
    const wrapper = mount(Ui5OverflowToolbarButton, { props: { id: 'overflow-api', text: 'Save', tooltip: 'More information', inOverflow: true } })
    const api = wrapper.vm as unknown as Ui5OverflowToolbarButtonPublicApi

    expect(wrapper.attributes('title')).toBe('More information')
    expect(api.getMetadata()).toBe(ui5OverflowToolbarButtonMetadata)
    expect(api.isA(['sap.m.OverflowToolbarButton', 'sap.m.Button'])).toBe(true)
    expect(api.toString()).toBe('Element sap.m.OverflowToolbarButton#overflow-api')
    expect(api.getMetadata().getAllPublicMethods()).toContain('getOverflowToolbarConfig')
    expect(api.setEnabled(false).getEnabled()).toBe(false)
    expect(api.getOverflowToolbarConfig().canOverflow).toBe(true)
  })
})
