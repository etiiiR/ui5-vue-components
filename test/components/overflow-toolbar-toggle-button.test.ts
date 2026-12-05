import type { Ui5OverflowToolbarToggleButtonPublicApi } from '../../packages/ui5-vue/src/ui5OverflowToolbarToggleButton'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5OverflowToolbarToggleButton from '../../packages/ui5-vue/src/Ui5OverflowToolbarToggleButton.vue'
import { ui5OverflowToolbarToggleButtonMetadata } from '../../packages/ui5-vue/src/ui5OverflowToolbarToggleButtonMetadata'

describe('sap.m.OverflowToolbarToggleButton', () => {
  it('renders icon only in the toolbar and restores text in overflow', async () => {
    const wrapper = mount(Ui5OverflowToolbarToggleButton, { props: { id: 'overflow-action', text: 'Follow', icon: 'sap-icon://add' } })

    expect(wrapper.attributes('id')).toBe('overflow-action')
    expect(wrapper.classes()).toContain('sapMOverflowToolbarToggleButton')
    expect(wrapper.find('.sapMBtnContent').exists()).toBe(false)
    await wrapper.setProps({ inOverflow: true })
    expect(wrapper.get('.sapMBtnContent').text()).toBe('Follow')
  })

  it('retains its text in the public ToggleButton API while toolbar rendering hides it', async () => {
    const wrapper = mount(Ui5OverflowToolbarToggleButton, { props: { text: 'Favorite' } })
    const api = wrapper.vm as unknown as Ui5OverflowToolbarToggleButtonPublicApi

    expect(api.getText()).toBe('Favorite')
    expect(api.getProperty('text')).toBe('Favorite')
    api.setText('Save')
    await wrapper.vm.$nextTick()
    expect(api.getText()).toBe('Save')
    expect(wrapper.find('.sapMBtnContent').exists()).toBe(false)
  })

  it('forwards pressed state and emits a press event sourced from this control', async () => {
    const wrapper = mount(Ui5OverflowToolbarToggleButton, { props: { text: 'Pin', inOverflow: true } })
    const api = wrapper.vm as unknown as Ui5OverflowToolbarToggleButtonPublicApi

    await wrapper.trigger('click')
    const event = wrapper.emitted('press')?.[0]?.[0] as { getSource: () => { getId: () => string }, getParameter: (name: 'pressed') => boolean }
    expect(wrapper.emitted('update:pressed')).toEqual([[true]])
    expect(event.getSource().getId()).toBe(api.getId())
    expect(event.getParameter('pressed')).toBe(true)
  })

  it('inherits ToggleButton metadata and APIs', () => {
    const wrapper = mount(Ui5OverflowToolbarToggleButton, { props: { id: 'api-overflow-action' } })
    const api = wrapper.vm as unknown as Ui5OverflowToolbarToggleButtonPublicApi

    expect(api.getMetadata()).toBe(ui5OverflowToolbarToggleButtonMetadata)
    expect(api.isA(['sap.m.OverflowToolbarToggleButton', 'sap.m.ToggleButton', 'sap.m.Button'])).toBe(true)
    expect(api.toString()).toBe('Element sap.m.OverflowToolbarToggleButton#api-overflow-action')
    expect(api.getPressed()).toBe(false)
    expect(api.setEnabled(false).getEnabled()).toBe(false)
  })
})
