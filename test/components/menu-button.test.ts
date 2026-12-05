import type { Ui5MenuButtonPublicApi } from '../../packages/ui5-vue/src/ui5MenuButton'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5MenuButton from '../../packages/ui5-vue/src/Ui5MenuButton.vue'

describe('sap.m.MenuButton', () => {
  it('renders the Regular MenuButton structure and opens its menu from the button', async () => {
    const wrapper = mount(Ui5MenuButton, {
      attachTo: document.body,
      props: { id: 'regular-menu-button', text: 'Actions', menu: { items: [{ text: 'Open' }] } },
    })

    const root = wrapper.get('#regular-menu-button')
    expect(root.classes()).toContain('sapMMenuBtnRegular')
    expect(root.get('button.sapMBtn').text()).toContain('Actions')
    await root.get('button.sapMBtn').trigger('click')
    expect(document.body.querySelector('#regular-menu-button-menu-rp[role="menu"]')?.textContent).toContain('Open')
    expect(root.get('button.sapMBtn').attributes('aria-expanded')).toBe('true')
    expect(root.get('button.sapMBtn').attributes('aria-controls')).toBe('regular-menu-button-menu-rp')
    expect(wrapper.emitted('beforeMenuOpen')).toHaveLength(1)
    await root.get('button.sapMBtn').trigger('click')
    expect(document.body.querySelector('#regular-menu-button-menu-rp')).toBeNull()
    expect(root.get('button.sapMBtn').attributes('aria-expanded')).toBe('false')
    expect(root.get('button.sapMBtn').attributes('aria-controls')).toBeUndefined()
    wrapper.unmount()
  })

  it('supports split action and arrow-menu events separately', async () => {
    const wrapper = mount(Ui5MenuButton, {
      attachTo: document.body,
      props: { id: 'split-menu-button', text: 'Save', buttonMode: 'Split', menu: { items: [{ text: 'Open' }] } },
    })

    await wrapper.get('.sapMSBInner > .sapMBtn:first-child').trigger('click')
    expect(wrapper.emitted('defaultAction')).toHaveLength(1)
    expect(wrapper.get('.sapMSBInner > .sapMBtn:first-child').attributes('aria-haspopup')).toBeUndefined()
    expect(document.body.querySelector('#split-menu-button-menu-rp')).toBeNull()

    await wrapper.get('.sapMSBInner > .sapMBtn:last-child').trigger('click')
    expect(document.body.querySelector('#split-menu-button-menu-rp[role="menu"]')?.textContent).toContain('Open')
    expect(wrapper.get('.sapMSBInner > .sapMBtn:last-child').attributes('aria-expanded')).toBe('true')
    expect(wrapper.emitted('beforeMenuOpen')).toHaveLength(1)
    wrapper.unmount()
  })

  it('exposes MenuButton properties and chained setters through the control API', () => {
    const wrapper = mount(Ui5MenuButton, { props: { text: 'Actions' } })
    const api = wrapper.vm as unknown as Ui5MenuButtonPublicApi

    expect(api.getMetadata().getName()).toBe('sap.m.MenuButton')
    expect(api.getText()).toBe('Actions')
    expect(api.setText('More').getId()).toBe(api.getId())
    expect(api.getText()).toBe('More')
    api.setButtonMode('Split')
    expect(api.getButtonMode()).toBe('Split')
    wrapper.unmount()
  })

  it('respects disabled state and the visible property', async () => {
    const wrapper = mount(Ui5MenuButton, { props: { enabled: false, visible: false, menu: { items: [{ text: 'Open' }] } } })
    expect(wrapper.get('.sapMMenuBtn').isVisible()).toBe(false)
    await wrapper.get('.sapMMenuBtn').trigger('keydown', { key: 'F4' })
    expect(wrapper.emitted('beforeMenuOpen')).toBeUndefined()
    wrapper.unmount()
  })
})
