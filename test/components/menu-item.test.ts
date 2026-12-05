import type { Ui5MenuItemPressEvent, Ui5MenuItemPublicApi } from '../../packages/ui5-vue/src/ui5MenuItem'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { ui5MenuItemSelectionModeKey } from '../../packages/ui5-vue/src/ui5MenuItem'
import Ui5MenuItem from '../../packages/ui5-vue/src/Ui5MenuItem.vue'
import { ui5MenuItemMetadata } from '../../packages/ui5-vue/src/ui5MenuItemMetadata'

describe('sap.m.MenuItem', () => {
  it('renders the OpenUI5 MenuItem renderer structure and default metadata', () => {
    const wrapper = mount(Ui5MenuItem, { props: { id: 'save', text: 'Save', icon: 'sap-icon://save', shortcutText: 'Ctrl+S' }, attachTo: document.body })

    expect(wrapper.element.tagName).toBe('LI')
    expect(wrapper.classes()).toContain('sapMMenuItem')
    expect(wrapper.get('.sapMMenuItemText').attributes('id')).toBe('save-txt')
    expect(wrapper.get('.sapMMenuItemShortcut').text()).toBe('Ctrl+S')
    expect(wrapper.get('.sapMMenuItemIcon .sapUiIcon').attributes('data-sap-ui-icon-content')).toBe('\uE09A')
    expect(wrapper.attributes()).toMatchObject({ 'role': 'menuitem', 'tabindex': '0', 'aria-labelledby': 'save-txt', 'aria-keyshortcuts': 'Ctrl+S' })
    wrapper.unmount()
  })

  it('matches MenuItem defaults and exposes the SAP control identity', () => {
    const wrapper = mount(Ui5MenuItem, { props: { id: 'default-item' } })
    const api = wrapper.vm as unknown as Ui5MenuItemPublicApi

    expect(api.getMetadata()).toBe(ui5MenuItemMetadata)
    expect(api.isA(['sap.m.MenuItem', 'sap.m.IMenuItem', 'sap.ui.core.Control'])).toBe(true)
    expect(api.getText()).toBe('')
    expect(api.getEnabled()).toBe(true)
    expect(api.getVisible()).toBe(true)
    expect(api.getSelected()).toBe(false)
    expect(api.getTextDirection()).toBe('Inherit')
    expect(ui5MenuItemMetadata.getDefaultAggregationName()).toBe('items')
    expect(api.toString()).toBe('Element sap.m.MenuItem#default-item')
  })

  it('supports fluent property setters and Vue update events', async () => {
    const wrapper = mount(Ui5MenuItem)
    const api = wrapper.vm as unknown as Ui5MenuItemPublicApi

    api.setText('Archive').setKey('archive').setShortcutText('Ctrl+A').setStartsSection(true).setTextDirection('RTL')
    await wrapper.vm.$nextTick()
    expect(api.getProperty('text')).toBe('Archive')
    expect(api.getKey()).toBe('archive')
    expect(wrapper.attributes('dir')).toBe('rtl')
    expect(wrapper.emitted('update:text')).toEqual([['Archive']])
    expect(wrapper.emitted('update:key')).toEqual([['archive']])
    expect(wrapper.emitted('update:startsSection')).toEqual([[true]])
  })

  it('fires press by click, keyboard, and the exposed UI5 event API', async () => {
    const wrapper = mount(Ui5MenuItem)
    const api = wrapper.vm as unknown as Ui5MenuItemPublicApi
    const handler = vi.fn(function (this: unknown, event: Ui5MenuItemPressEvent) {
      expect(this).toBe(api)
      expect(event.getSource()).toBe(event.target)
      expect(event.getParameters()).toEqual({})
    })
    api.attachPress(handler, api)
    await wrapper.trigger('click')
    await wrapper.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('press')).toHaveLength(2)
    expect(handler).toHaveBeenCalledTimes(2)
    api.detachPress(handler, api)
    api.firePress()
    expect(wrapper.emitted('press')).toHaveLength(3)
    expect(handler).toHaveBeenCalledTimes(2)
  })

  it('does not fire press when disabled and renders the disabled state', async () => {
    const wrapper = mount(Ui5MenuItem, { props: { enabled: false } })
    const api = wrapper.vm as unknown as Ui5MenuItemPublicApi

    expect(wrapper.classes()).toContain('sapMMenuItemDisabled')
    expect(wrapper.attributes('aria-disabled')).toBe('true')
    await wrapper.trigger('click')
    expect(api.firePress().getId()).toBe(api.getId())
    expect(wrapper.emitted('press')).toBeUndefined()
  })

  it('uses radio or checkbox semantics only when a MenuItemGroup selection mode is provided', () => {
    const radio = mount(Ui5MenuItem, { props: { selected: true }, global: { provide: { [ui5MenuItemSelectionModeKey as symbol]: 'SingleSelect' } } })
    const checkbox = mount(Ui5MenuItem, { props: { selected: true }, global: { provide: { [ui5MenuItemSelectionModeKey as symbol]: 'MultiSelect' } } })
    const standalone = mount(Ui5MenuItem, { props: { selected: true } })

    expect(radio.attributes()).toMatchObject({ 'role': 'menuitemradio', 'aria-checked': 'true' })
    expect(radio.find('.sapMMenuItemSelected').exists()).toBe(true)
    expect(checkbox.attributes()).toMatchObject({ 'role': 'menuitemcheckbox', 'aria-checked': 'true' })
    expect(standalone.attributes('role')).toBe('menuitem')
    expect(standalone.find('.sapMMenuItemSelected').exists()).toBe(false)
  })

  it('supports submenu settings and nested aggregation APIs', async () => {
    const wrapper = mount(Ui5MenuItem)
    const api = wrapper.vm as unknown as Ui5MenuItemPublicApi
    const first = { text: 'First' }
    const second = { text: 'Second' }

    api.addItem(first).insertItem(second, 0)
    await wrapper.vm.$nextTick()
    expect(api.getItems()).toEqual([second, first])
    expect(api.indexOfItem(first)).toBe(1)
    expect(wrapper.attributes('aria-haspopup')).toBe('menu')
    expect(wrapper.find('.sapMMenuItemSubMenu').exists()).toBe(true)
    expect(api.removeItem(first)).toBe(first)
    expect(api.removeAllItems()).toEqual([second])
    expect(api.isFocusable()).toBe(true)
    expect(api.isCountable()).toBe(true)
  })

  it('renders hidden placeholders and supports described-by associations', async () => {
    const wrapper = mount(Ui5MenuItem, { props: { id: 'hidden-item', visible: false } })
    const api = wrapper.vm as unknown as Ui5MenuItemPublicApi

    expect(wrapper.element.tagName).toBe('SPAN')
    expect(wrapper.attributes('id')).toBe('sap-ui-invisible-hidden-item')
    api.addAriaDescribedBy('menu-help')
    await wrapper.setProps({ visible: true, ariaDescribedBy: ['menu-help'] })
    expect(wrapper.attributes('aria-describedby')).toBe('menu-help')
    expect(api.getAriaDescribedBy().map(item => typeof item === 'string' ? item : item.getId())).toEqual(['menu-help'])
  })
})
