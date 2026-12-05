import type { Ui5ListItemActionPublicApi } from '../../packages/ui5-vue/src/ui5ListItemAction'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5ListItemAction from '../../packages/ui5-vue/src/Ui5ListItemAction.vue'
import { ui5ListItemActionBaseMetadata } from '../../packages/ui5-vue/src/ui5ListItemActionBaseMetadata'
import { ui5ListItemActionMetadata } from '../../packages/ui5-vue/src/ui5ListItemActionMetadata'

describe('sap.m.ListItemAction', () => {
  it('exposes the inherited Element metadata and SAP defaults', () => {
    const wrapper = mount(Ui5ListItemAction)
    const api = wrapper.vm as unknown as Ui5ListItemActionPublicApi

    expect(api.getId()).toMatch(/^ui5-list-item-action-/)
    expect(api.getMetadata()).toBe(ui5ListItemActionMetadata)
    expect(api.isA(['sap.m.ListItemAction', 'sap.m.ListItemActionBase', 'sap.ui.core.Element'])).toBe(true)
    expect(ui5ListItemActionMetadata.getParent()).toBe(ui5ListItemActionBaseMetadata)
    expect(api.getIcon()).toBe('')
    expect(api.getText()).toBe('')
    expect(api.getVisible()).toBe(true)
    expect(api.getType()).toBe('Custom')
    expect(api.getActionInfo()).toEqual({ icon: '', text: '' })
    expect(api.isEffective()).toBe(true)
  })

  it('renders custom action icons as transparent SAP buttons and forwards activation', async () => {
    const wrapper = mount(Ui5ListItemAction, { props: { id: 'add-item', icon: 'sap-icon://add', text: 'Add item' } })
    const api = wrapper.vm as unknown as Ui5ListItemActionPublicApi
    const button = wrapper.get('button')

    expect(button.attributes()).toMatchObject({ 'id': 'add-item-custom', 'title': 'Add item', 'aria-label': 'Add item' })
    expect(button.classes()).toEqual(expect.arrayContaining(['sapMBtn', 'sapMLIAction']))
    expect(wrapper.get('.sapMBtnInner').classes()).toContain('sapMBtnTransparent')
    await button.trigger('click')
    expect(wrapper.emitted('actionPress')?.[0]?.[0]).toMatchObject({ type: 'press', getId: expect.any(Function) })
    expect(api.toString()).toBe('Element sap.m.ListItemAction#add-item')
  })

  it.each([
    ['Edit', 'sap-icon://edit', 'Edit', 'Ctrl+E'],
    ['Delete', 'sap-icon://decline', 'Delete', 'Delete'],
  ] as const)('uses SAP default icon, accessible text, and shortcut for %s actions', (type, icon, text, shortcut) => {
    const wrapper = mount(Ui5ListItemAction, { props: { type, icon: 'sap-icon://add', text: 'Ignored custom label' } })
    const api = wrapper.vm as unknown as Ui5ListItemActionPublicApi

    expect(api.getActionInfo()).toEqual({ icon, text, shortcut })
    expect(wrapper.get('button').attributes('title')).toBe(text)
    expect(wrapper.get('button').attributes('aria-label')).toBe(text)
  })

  it('uses the active locale for Edit and Delete action labels', () => {
    const originalLanguage = navigator.language
    Object.defineProperty(navigator, 'language', { configurable: true, value: 'de-DE' })
    try {
      const edit = mount(Ui5ListItemAction, { props: { type: 'Edit' } })
      const remove = mount(Ui5ListItemAction, { props: { type: 'Delete' } })

      expect(edit.get('button').attributes('aria-label')).toBe('Bearbeiten')
      expect(remove.get('button').attributes('aria-label')).toBe('Löschen')
      edit.unmount()
      remove.unmount()
    }
    finally {
      Object.defineProperty(navigator, 'language', { configurable: true, value: originalLanguage })
    }
  })

  it('keeps Navigation actions effective for the item but does not render an action button', () => {
    const wrapper = mount(Ui5ListItemAction, { props: { type: 'Navigation' } })
    const api = wrapper.vm as unknown as Ui5ListItemActionPublicApi

    expect(api.isEffective()).toBe(false)
    expect(wrapper.find('button').exists()).toBe(false)
  })

  it('updates properties through fluent setters and Vue model events', async () => {
    const wrapper = mount(Ui5ListItemAction)
    const api = wrapper.vm as unknown as Ui5ListItemActionPublicApi

    api.setIcon('sap-icon://add').setText('Create').setType('Edit').setVisible(false)
    await wrapper.vm.$nextTick()
    expect(api.getProperty('icon')).toBe('sap-icon://add')
    expect(api.getProperty('text')).toBe('Create')
    expect(api.getProperty('type')).toBe('Edit')
    expect(api.getProperty('visible')).toBe(false)
    expect(wrapper.emitted('update:icon')).toEqual([['sap-icon://add']])
    expect(wrapper.emitted('update:text')).toEqual([['Create']])
    expect(wrapper.emitted('update:type')).toEqual([['Edit']])
    expect(wrapper.emitted('update:visible')).toEqual([[false]])
  })
})
