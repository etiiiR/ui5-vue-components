import type { Ui5MenuPublicApi } from '../../packages/ui5-vue/src/ui5Menu'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import Ui5Menu from '../../packages/ui5-vue/src/Ui5Menu.vue'
import { ui5MenuMetadata } from '../../packages/ui5-vue/src/ui5MenuMetadata'

describe('sap.m.Menu', () => {
  it('exposes SAP metadata, title, default items aggregation, and menu identity', () => {
    const wrapper = mount(Ui5Menu, { props: { id: 'actions', title: 'Actions', items: [{ text: 'Open' }] } })
    const api = wrapper.vm as unknown as Ui5MenuPublicApi

    expect(api.getMetadata()).toBe(ui5MenuMetadata)
    expect(api.isA(['sap.m.Menu', 'sap.ui.core.Control'])).toBe(true)
    expect(api.toString()).toBe('Element sap.m.Menu#actions')
    expect(api.getTitle()).toBe('Actions')
    expect(api.getAggregation('items')).toEqual([{ text: 'Open' }])
    expect(ui5MenuMetadata.getDefaultAggregationName()).toBe('items')
  })

  it('opens by a DOM anchor, renders MenuItems, and restores opener focus on Escape', async () => {
    const wrapper = mount({
      components: { Ui5Menu },
      template: '<div><button id="opener">Open</button><Ui5Menu ref="menu" :items="items" /></div>',
      setup: () => ({ items: [{ text: 'First' }, { text: 'Second' }] }),
    }, { attachTo: document.body })
    const opener = wrapper.get('#opener').element as HTMLButtonElement
    const menu = wrapper.getComponent(Ui5Menu).vm as unknown as Ui5MenuPublicApi
    opener.focus()
    menu.openBy(opener)
    await nextTick()
    await nextTick()

    expect(menu.isOpen()).toBe(true)
    expect(document.body.querySelector('[role="menu"] .sapMMenuItemText')?.textContent).toBe('First')
    expect(document.activeElement?.textContent).toContain('First')
    expect(wrapper.getComponent(Ui5Menu).emitted('open')).toHaveLength(1)

    document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }))
    await nextTick()
    expect(menu.isOpen()).toBe(false)
    expect(document.activeElement).toBe(opener)
    expect(wrapper.getComponent(Ui5Menu).emitted('closed')).toHaveLength(1)
    wrapper.unmount()
  })

  it('moves focus with arrows, skips disabled entries, and fires itemSelected on activation', async () => {
    const wrapper = mount(Ui5Menu, {
      attachTo: document.body,
      props: { items: [{ text: 'First' }, { text: 'Unavailable', enabled: false }, { text: 'Last' }] },
    })
    const menu = wrapper.vm as unknown as Ui5MenuPublicApi
    menu.openBy(document.body)
    await nextTick()
    await nextTick()
    document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
    await nextTick()
    await nextTick()
    expect(document.activeElement?.textContent).toContain('Last')

    document.activeElement?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
    await nextTick()
    const selected = wrapper.emitted('itemSelected')?.[0]?.[0] as { getParameter: (name: 'item') => { getText: () => string } }
    expect(selected.getParameter('item').getText()).toBe('Last')
    expect(menu.isOpen()).toBe(false)
    wrapper.unmount()
  })

  it('supports context-menu pointer coordinates and honors beforeClose cancellation', async () => {
    Object.defineProperty(window, 'innerWidth', { configurable: true, value: 1024 })
    Object.defineProperty(window, 'innerHeight', { configurable: true, value: 768 })
    const beforeClose = vi.fn((event: { preventDefault: () => void }) => event.preventDefault())
    const wrapper = mount(Ui5Menu, {
      attachTo: document.body,
      props: { onBeforeClose: beforeClose, items: [{ text: 'One' }] },
    })
    const menu = wrapper.vm as unknown as Ui5MenuPublicApi
    menu.openAsContextMenu({ clientX: 120, clientY: 90 })
    await nextTick()
    await nextTick()
    const popup = document.getElementById(`${menu.getId()}-rp`)
    expect(popup?.style.left).toBe('120px')
    expect(popup?.style.top).toBe('90px')

    menu.close()
    await nextTick()
    expect(beforeClose).toHaveBeenCalledOnce()
    expect(menu.isOpen()).toBe(true)
    wrapper.unmount()
  })

  it('supports the items aggregation API and emits controlled updates', async () => {
    const wrapper = mount(Ui5Menu)
    const api = wrapper.vm as unknown as Ui5MenuPublicApi
    const first = { text: 'First', selected: true }
    const second = { text: 'Second' }

    api.addItem(first).insertItem(second, 0)
    await nextTick()
    expect(api.getItems()).toEqual([second, first])
    expect(api.getSelectedItems()).toEqual([first])
    expect(wrapper.emitted('update:items')).toHaveLength(2)
    expect(api.removeItem(0)).toEqual(second)
    expect(api.removeAllItems()).toEqual([first])
    expect(api.setTitle('Updated').getProperty('title')).toBe('Updated')
    expect(wrapper.emitted('update:title')).toEqual([['Updated']])
  })
})
