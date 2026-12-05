import type { Ui5OverflowToolbarMenuButtonPublicApi } from '../../packages/ui5-vue/src/ui5OverflowToolbarMenuButton'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { getUi5IconInfo } from '../../packages/ui5-vue/src/ui5IconTexts'
import Ui5OverflowToolbarMenuButton from '../../packages/ui5-vue/src/Ui5OverflowToolbarMenuButton.vue'
import { ui5OverflowToolbarMenuButtonMetadata } from '../../packages/ui5-vue/src/ui5OverflowToolbarMenuButtonMetadata'
import { visibleText } from '../helpers/visibleText'

describe('sap.m.OverflowToolbarMenuButton', () => {
  it('hides its text in the toolbar and supplies an icon tooltip', () => {
    const wrapper = mount(Ui5OverflowToolbarMenuButton, { props: { id: 'settings-menu', text: 'Settings', icon: 'sap-icon://action-settings' } })
    const button = wrapper.get('#settings-menu .sapMBtn')
    const api = wrapper.vm as unknown as Ui5OverflowToolbarMenuButtonPublicApi

    expect(visibleText(button)).not.toContain('Settings')
    expect(button.attributes('title')).toBe('Settings')
    expect(api.getText()).toBe('')
    expect(api.getTooltip()).toBe('Settings')
  })

  it('uses IconPool icon info text, then the icon name, as the icon-only tooltip', () => {
    const named = mount(Ui5OverflowToolbarMenuButton, { props: { icon: 'sap-icon://accept' } })
    expect((named.vm as unknown as Ui5OverflowToolbarMenuButtonPublicApi).getTooltip()).toBe(getUi5IconInfo('sap-icon://accept')?.text || 'accept')
    expect(getUi5IconInfo('sap-icon://action-settings', 'de-DE')?.text).toBe('Einstellungen')
    expect(getUi5IconInfo('sap-icon://does-not-exist')).toBeUndefined()
    const unknown = mount(Ui5OverflowToolbarMenuButton, { props: { icon: 'sap-icon://does-not-exist' } })
    expect((unknown.vm as unknown as Ui5OverflowToolbarMenuButtonPublicApi).getTooltip()).toBeNull()
  })

  it('shows text in overflow and suppresses a duplicate tooltip', async () => {
    const wrapper = mount(Ui5OverflowToolbarMenuButton, { props: { text: 'Settings', icon: 'sap-icon://action-settings', tooltip: 'Settings' } })
    const api = wrapper.vm as unknown as Ui5OverflowToolbarMenuButtonPublicApi

    api.getOverflowToolbarConfig().onBeforeEnterOverflow()
    await wrapper.vm.$nextTick()
    expect(wrapper.get('.sapMBtn').text()).toContain('Settings')
    expect(wrapper.get('.sapMBtn').attributes('title')).toBeUndefined()
    expect(api.getText()).toBe('Settings')
    expect(api.getTooltip()).toBeNull()
    api.getOverflowToolbarConfig().onAfterExitOverflow()
    await wrapper.vm.$nextTick()
    expect(visibleText(wrapper.get('.sapMBtn'))).not.toContain('Settings')
  })

  it('preserves custom tooltips and inherits MenuButton behavior/API', async () => {
    const wrapper = mount(Ui5OverflowToolbarMenuButton, {
      props: { id: 'overflow-menu', text: 'Actions', icon: 'sap-icon://action-settings', tooltip: 'Open actions', menu: { items: [{ text: 'Open' }] } },
      attachTo: document.body,
    })
    const api = wrapper.vm as unknown as Ui5OverflowToolbarMenuButtonPublicApi

    expect(wrapper.get('.sapMBtn').attributes('title')).toBe('Open actions')
    expect(api.getMetadata()).toBe(ui5OverflowToolbarMenuButtonMetadata)
    expect(api.isA(['sap.m.OverflowToolbarMenuButton', 'sap.m.MenuButton', 'sap.ui.core.Control'])).toBe(true)
    expect(api.getOverflowToolbarConfig().canOverflow).toBe(true)
    api.setText('More actions').setIcon('sap-icon://settings')
    expect(api.getText()).toBe('')
    expect(api.getTooltip()).toBe('Open actions')
    await wrapper.get('.sapMBtn').trigger('click')
    expect(document.body.querySelector('#overflow-menu-menu-rp[role="menu"]')?.textContent).toContain('Open')
    wrapper.unmount()
  })
})
