import type { Ui5IconTabSeparatorPublicApi } from '../../packages/ui5-vue/src/ui5IconTabSeparator'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5IconTabSeparator from '../../packages/ui5-vue/src/Ui5IconTabSeparator.vue'
import { ui5IconTabSeparatorMetadata } from '../../packages/ui5-vue/src/ui5IconTabSeparatorMetadata'

describe('sap.m.IconTabSeparator', () => {
  it('renders an accessible separator line by default', () => {
    const wrapper = mount(Ui5IconTabSeparator)

    expect(wrapper.attributes('id')).toMatch(/^ui5-icon-tab-separator-/)
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMITBItem', 'sapMITBSep']))
    expect(wrapper.attributes('role')).toBe('separator')
    expect(wrapper.find('.sapMITBSepLine').exists()).toBe(true)
  })

  it('renders an icon as a non-interactive next-step image', () => {
    const wrapper = mount(Ui5IconTabSeparator, { props: { icon: 'sap-icon://slim-arrow-right' } })

    expect(wrapper.attributes('role')).toBe('img')
    expect(wrapper.attributes('aria-label')).toBe('Next step')
    expect(wrapper.get('.sapMITBSepIcon').attributes('data-sap-ui-icon-content')).toBeTruthy()
    expect(wrapper.find('.sapMITBSepLine').exists()).toBe(false)
  })

  it('updates properties through the UI5-like public API and emits Vue updates', async () => {
    const wrapper = mount(Ui5IconTabSeparator, { props: { id: 'separator-api' } })
    const api = wrapper.vm as unknown as Ui5IconTabSeparatorPublicApi

    expect(api.getId()).toBe('separator-api')
    expect(api.getDomRef()).toBe(wrapper.element)
    expect(api.getMetadata()).toBe(ui5IconTabSeparatorMetadata)
    expect(api.isA(['sap.m.IconTabSeparator', 'sap.m.IconTab', 'sap.ui.core.Element'])).toBe(true)
    expect(api.toString()).toBe('Element sap.m.IconTabSeparator#separator-api')
    api.setIcon('sap-icon://slim-arrow-right').setIconDensityAware(false)
    expect(api.getIcon()).toBe('sap-icon://slim-arrow-right')
    expect(api.getProperty('iconDensityAware')).toBe(false)
    expect(wrapper.emitted('update:icon')).toEqual([['sap-icon://slim-arrow-right']])
    expect(wrapper.emitted('update:iconDensityAware')).toEqual([[false]])
    api.setVisible(false)
    await wrapper.vm.$nextTick()
    expect(wrapper.find('#sap-ui-invisible-separator-api').exists()).toBe(true)
    expect(api.getDomRef()).toBeNull()
    expect(wrapper.emitted('update:visible')).toEqual([[false]])
  })
})
