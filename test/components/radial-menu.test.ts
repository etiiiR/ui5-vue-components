import type { Ui5RadialMenuItem } from '../../packages/ui5-vue/src/ui5RadialMenu'
import { enableAutoUnmount, flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it } from 'vitest'
import Ui5RadialMenu from '../../packages/ui5-vue/src/Ui5RadialMenu.vue'

enableAutoUnmount(afterEach)

const items: Ui5RadialMenuItem[] = [
  { id: 'edit', label: 'Edit order' },
  {
    id: 'export',
    label: 'Export',
    children: [
      { id: 'pdf', label: 'PDF', disabled: true },
      { id: 'csv', label: 'CSV' },
    ],
  },
  { id: 'approve', label: 'Approve' },
]

function getMenu() {
  return document.querySelector<HTMLElement>('.ui5-radial-menu [role="menu"]')
}

function getItems() {
  return Array.from(getMenu()?.querySelectorAll<HTMLButtonElement>('[role="menuitem"]') ?? [])
}

function keydown(target: Element | null, key: string, extra?: KeyboardEventInit) {
  const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...extra })
  target?.dispatchEvent(event)
  return event
}

describe('radial menu', () => {
  it('opens at context coordinates, highlights sectors on hover, and emits the selected action', async () => {
    const wrapper = mount(Ui5RadialMenu, { attachTo: document.body, props: { items } })
    const trigger = wrapper.get('button').element
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, clientX: 444, clientY: 320, button: 2 })
    trigger.dispatchEvent(event)
    await flushPromises()

    expect(event.defaultPrevented).toBe(true)
    expect(trigger.getAttribute('aria-expanded')).toBe('true')
    expect(getMenu()?.parentElement?.style.left).toBe('444px')
    expect(getMenu()?.parentElement?.style.top).toBe('320px')

    const approve = getItems()[2]!
    approve.dispatchEvent(new Event('pointerenter'))
    await flushPromises()
    expect(approve.classList.contains('ui5-radial-menu__item--highlighted')).toBe(true)
    approve.click()
    await flushPromises()

    expect(wrapper.emitted('select')).toEqual([[{ item: items[2], path: ['approve'] }]])
    expect(getMenu()).toBeNull()
    expect(document.activeElement).toBe(trigger)
  })

  it('supports Shift+F10, roving focus, disabled actions, and submenu navigation', async () => {
    const wrapper = mount(Ui5RadialMenu, { attachTo: document.body, props: { items } })
    const trigger = wrapper.get('button').element
    trigger.focus()
    expect(keydown(trigger, 'F10', { shiftKey: true }).defaultPrevented).toBe(true)
    await flushPromises()

    const [edit, showExport] = getItems()
    expect(document.activeElement).toBe(edit)
    keydown(edit!, 'ArrowRight')
    expect(document.activeElement).toBe(showExport)
    showExport?.click()
    await flushPromises()

    expect(getMenu()?.getAttribute('aria-label')).toBe('Export')
    const [pdf] = getItems()
    expect(document.activeElement).toBe(pdf)
    expect(pdf?.getAttribute('aria-disabled')).toBe('true')
    pdf?.click()
    expect(wrapper.emitted('select')).toBeUndefined()

    keydown(pdf!, 'Escape')
    await flushPromises()
    expect(getMenu()?.getAttribute('aria-label')).toBe('Quick actions')
    expect(document.activeElement).toBe(getItems()[1])

    getItems()[1]?.click()
    await flushPromises()
    keydown(document.activeElement, 'End')
    expect(document.activeElement).toBe(getItems()[1])
    getItems()[1]?.click()
    await flushPromises()
    expect(wrapper.emitted('select')).toEqual([[{ item: items[1]?.children?.[1], path: ['export', 'csv'] }]])
    expect(document.activeElement).toBe(trigger)
  })

  it('keeps every action reachable in the list and dismisses on outside press', async () => {
    const more = Array.from({ length: 10 }, (_, index) => ({ id: String(index), label: `Action ${index + 1}` }))
    const wrapper = mount(Ui5RadialMenu, { attachTo: document.body, props: { items: more } })
    wrapper.vm.openAt({ x: 0, y: 0 })
    await flushPromises()
    expect(getMenu()?.parentElement?.classList.contains('ui5-radial-menu--list')).toBe(true)
    expect(getItems()).toHaveLength(10)
    keydown(document.activeElement, 'End')
    expect(document.activeElement).toBe(getItems()[9])

    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await flushPromises()
    expect(getMenu()).toBeNull()
    expect(wrapper.emitted('select')).toBeUndefined()
  })

  it('leaves the native context menu available when there are no actions', async () => {
    const wrapper = mount(Ui5RadialMenu, { attachTo: document.body, props: { items: [] } })
    const trigger = wrapper.get('button').element
    expect(trigger.disabled).toBe(true)
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true })
    trigger.dispatchEvent(event)
    await flushPromises()
    expect(event.defaultPrevented).toBe(false)
    expect(getMenu()).toBeNull()
  })

  it('inherits compact density and honors an explicit cozy override', async () => {
    const container = document.createElement('div')
    container.classList.add('sapUiSizeCompact')
    document.body.appendChild(container)
    try {
      const wrapper = mount(Ui5RadialMenu, { attachTo: container, props: { items } })
      await wrapper.get('button').trigger('click')
      await flushPromises()
      const popup = getMenu()?.parentElement
      expect(popup?.classList.contains('ui5-radial-menu--compact')).toBe(true)
      expect(popup?.style.width).toBe('288px')

      await wrapper.setProps({ density: 'Cozy' })
      expect(popup?.classList.contains('ui5-radial-menu--compact')).toBe(false)
      expect(popup?.style.width).toBe('360px')
    }
    finally {
      container.remove()
    }
  })
})
