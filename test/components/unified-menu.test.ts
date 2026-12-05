import type { Ui5UnifiedMenuEntry } from '../../packages/ui5-vue/src/ui5UnifiedMenu'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import { ui5UnifiedMenuPosition, ui5UnifiedMenuRows, ui5UnifiedToggleSelection } from '../../packages/ui5-vue/src/ui5UnifiedMenu'
import Ui5UnifiedMenu from '../../packages/ui5-vue/src/Ui5UnifiedMenu.vue'

const items: Ui5UnifiedMenuEntry[] = [
  { text: 'Open', shortcutText: 'Ctrl+O', id: 'open' },
  { text: 'Disabled', enabled: false, id: 'dis' },
  { kind: 'group', itemSelectionMode: 'SingleSelect', items: [{ text: 'Small', id: 's', selected: true }, { text: 'Large', id: 'l' }] },
  { kind: 'group', itemSelectionMode: 'MultiSelect', items: [{ text: 'Bold', id: 'b' }] },
  { text: 'More', id: 'more', startsSection: true, submenu: [{ text: 'Sub A', id: 'sa' }] },
  { kind: 'textField', label: 'Name', id: 'tf', value: 'x' },
]
const q = (selector: string) => document.body.querySelector<HTMLElement>(selector)
const qa = (selector: string) => [...document.body.querySelectorAll<HTMLElement>(selector)]
const mounted: Array<{ unmount: () => void }> = []
function open(props: Record<string, unknown> = {}) {
  const w = mount(Ui5UnifiedMenu, { attachTo: document.body, props: { open: true, items, ...props } })
  mounted.push(w)
  return w
}
afterEach(() => {
  mounted.splice(0).forEach(w => w.unmount())
  document.body.innerHTML = ''
})

describe('sap.ui.unified.Menu', () => {
  it('computes rows, groups and separators like MenuRenderer', () => {
    const rows = ui5UnifiedMenuRows(items)
    expect(rows.map(r => r.key)).toEqual(['open', 'dis', 's', 'l', 'b', 'more', 'tf'])
    expect(rows[2]).toMatchObject({ groupStart: true, separatorBefore: true })
    expect(rows[3]).toMatchObject({ groupEnd: true, separatorBefore: false })
    expect(rows[5]!.separatorBefore).toBe(true)
  })
  it('single select clears the group, multi select toggles', () => {
    const rows = ui5UnifiedMenuRows(items)
    const single = ui5UnifiedToggleSelection(new Set(['s']), rows[3]!, rows)
    expect([...single]).toEqual(['l'])
    const multi = ui5UnifiedToggleSelection(new Set(['b']), rows[4]!, rows)
    expect(multi.size).toBe(0)
  })
  it('positions inside the viewport', () => {
    const position = ui5UnifiedMenuPosition({ size: { width: 100, height: 100 }, anchor: { left: 950, top: 700, width: 40, height: 20 }, my: 'BeginTop', at: 'BeginBottom', viewport: { width: 1000, height: 768 } })
    expect(position).toEqual({ left: 900, top: 668 })
  })
  it('renders the SAPUI5 menu markup', () => {
    open()
    const menu = q('.sapUiMnu')!
    expect(menu.getAttribute('tabindex')).toBe('-1')
    const list = menu.querySelector('ul.sapUiMnuLst')!
    expect(list.getAttribute('role')).toBe('menu')
    expect(list.classList.contains('sapUiMnuNoIco')).toBe(true)
    expect(list.classList.contains('sapUiMnuNoSbMnu')).toBe(false)
    const lis = qa('li.sapUiMnuItm')
    expect(lis[0]!.classList.contains('sapUiMnuItmFirst')).toBe(true)
    expect(lis.at(-1)!.classList.contains('sapUiMnuItmLast')).toBe(true)
    expect(lis[0]!.getAttribute('aria-keyshortcuts')).toBe('Ctrl+O')
    expect(lis[1]!.classList.contains('sapUiMnuItmDsbl')).toBe(true)
    expect(lis[2]!.getAttribute('role')).toBe('menuitemradio')
    expect(lis[2]!.getAttribute('aria-checked')).toBe('true')
    expect(lis[2]!.querySelector('.sapUiMnuItmSel')).not.toBeNull()
    expect(lis[4]!.getAttribute('role')).toBe('menuitemcheckbox')
    expect(lis[5]!.getAttribute('aria-haspopup')).toBe('menu')
    expect(lis[5]!.querySelector('.sapUiMnuItmSbMnu')).not.toBeNull()
    expect(qa('[role=group]')).toHaveLength(2)
    expect(qa('li.sapUiMnuDiv')).toHaveLength(3)
    expect(q('.sapUiMnuTfItemTf')!.getAttribute('role')).toBe('textbox')
  })
  it('selects an item, emits itemSelect and closes', async () => {
    const w = open()
    qa('li.sapUiMnuItm')[0]!.click()
    await nextTick()
    expect(w.emitted('itemSelect')?.[0]?.[0]).toMatchObject({ id: 'open' })
    expect(w.emitted('update:open')?.[0]).toEqual([false])
  })
  it('ignores disabled items and a disabled menu', async () => {
    const w = open()
    qa('li.sapUiMnuItm')[1]!.click()
    expect(w.emitted('itemSelect')).toBeUndefined()
    const disabled = open({ enabled: false })
    qa('li.sapUiMnuItm')[0]!.click()
    expect(disabled.emitted('itemSelect')).toBeUndefined()
  })
  it('changes a single-select selection by click', async () => {
    const wrapper = open()
    qa('li.sapUiMnuItm')[3]!.click()
    await nextTick()
    // Selecting closes the menu (Menu#close); reopen it to read the selection state.
    expect(q('.sapUiMnu')).toBeNull()
    ;(wrapper.vm as unknown as { open: () => void }).open()
    await nextTick()
    const lis = qa('li.sapUiMnuItm')
    expect(lis[3]!.getAttribute('aria-checked')).toBe('true')
    expect(lis[2]!.getAttribute('aria-checked')).toBe('false')
  })
  it('moves with the arrow keys, skipping disabled items and wrapping', async () => {
    open()
    await nextTick()
    await nextTick()
    const menu = q('.sapUiMnu')!
    // Menu#open marks and focuses the first selectable item of the root menu.
    expect(document.activeElement?.getAttribute('data-key')).toBe('open')
    expect(q('li[data-key="open"]')!.classList.contains('sapUiMnuItmHov')).toBe(true)
    menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    await nextTick()
    expect(document.activeElement?.getAttribute('data-key')).toBe('s')
    menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }))
    await nextTick()
    expect(document.activeElement?.closest('li')?.getAttribute('data-key')).toBe('tf')
    menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    await nextTick()
    expect(document.activeElement?.getAttribute('data-key')).toBe('open')
  })
  it('opens a submenu with ArrowRight and closes it with ArrowLeft', async () => {
    open()
    await nextTick()
    await nextTick()
    const menu = q('.sapUiMnu')!
    qa('li.sapUiMnuItm')[5]!.dispatchEvent(new MouseEvent('mouseenter'))
    await nextTick()
    menu.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }))
    await nextTick()
    await nextTick()
    const sub = q('.sapUiSubmenu')!
    expect(sub).not.toBeNull()
    expect(qa('li.sapUiMnuItm').some(li => li.textContent?.includes('Sub A'))).toBe(true)
    sub.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }))
    await nextTick()
    expect(q('.sapUiSubmenu')).toBeNull()
  })
  it('closes on Escape and on an outside mousedown, honouring beforeClose', async () => {
    const trigger = document.createElement('button')
    document.body.appendChild(trigger)
    trigger.focus()
    const w = open({ onBeforeClose: (e: { preventDefault: () => void }) => e.preventDefault() })
    await nextTick()
    q('.sapUiMnu')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    expect(w.emitted('update:open')).toBeUndefined()
    const w2 = open()
    await nextTick()
    await nextTick()
    document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    expect(w2.emitted('update:open')?.[0]).toEqual([false])
  })
  it('emits the text field value on Enter', async () => {
    const w = open()
    const input = q('.sapUiMnuTfItemTf') as HTMLInputElement
    input.value = 'Ada'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    qa('li.sapUiMnuTfItm')[0]!.dispatchEvent(new MouseEvent('mouseenter'))
    q('.sapUiMnu')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await nextTick()
    expect(w.emitted('textChange')?.[0]?.[0]).toMatchObject({ value: 'Ada' })
  })
})

describe('sap.ui.unified.Menu maxVisibleItems (checkAndLimitHeight)', () => {
  it('limits a taller menu to the first item height times maxVisibleItems and adds sapUiMnuScroll', async () => {
    const many: Ui5UnifiedMenuEntry[] = Array.from({ length: 8 }, (_, index) => ({ text: `Item ${index}`, id: `m${index}` }))
    const spy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return { height: this.classList.contains('sapUiMnuItm') ? 32 : this.classList.contains('sapUiMnu') ? 8 * 32 : 0 } as DOMRect
    })
    const wrapper = mount(Ui5UnifiedMenu, { attachTo: document.body, props: { open: false, items: many, maxVisibleItems: 3 } })
    await wrapper.setProps({ open: true })
    await nextTick()
    await nextTick()
    const menu = document.querySelector<HTMLElement>('.sapUiMnu')!
    expect(menu.classList.contains('sapUiMnuScroll')).toBe(true)
    expect(menu.style.maxHeight).toBe('96px')
    spy.mockRestore()
    wrapper.unmount()
  })
})

describe('sap.ui.unified.Menu 1.153 item DOM, endContent and text field description', () => {
  it('renders the item ids, aria-labelledby, sapUiShd and the text field description', async () => {
    open()
    await nextTick()
    await nextTick()
    const menu = q('.sapUiMnu')!
    expect(menu.classList.contains('sapUiShd')).toBe(true)
    const item = q('li[data-key="open"]')!
    expect(item.getAttribute('aria-labelledby')).toBe(`${item.id}-txt`)
    expect(q(`#${item.id}-scuttxt`)!.textContent?.trim()).toBe('Ctrl+O')
    expect(q('li[data-key="s"] .sapUiMnuItmSel')!.id).toMatch(/-s-sel$/)
    const input = q('li[data-key="tf"] input')!
    const textField = q('li[data-key="tf"]')!
    expect(input.getAttribute('aria-labelledby')).toBe(`${textField.id}-lbl`)
    expect(q(`#${textField.id}-lbl`)!.textContent).toBe('Name')
    expect(document.getElementById(input.getAttribute('aria-describedby')!)?.textContent).toBe('Type in text 7 of 7')
  })

  it('moves the focus through endContent with Left / Right, clamped at the ends', async () => {
    const withEnd: Ui5UnifiedMenuEntry[] = [{ text: 'Edit', id: 'e', endContent: () => [h('button', { id: 'ec1' }, 'A'), h('button', { id: 'ec2' }, 'B')] }]
    open({ items: withEnd })
    await nextTick()
    await nextTick()
    expect(q('.sapUiMnuEndContent')!.id).toMatch(/-e-endContent$/)
    const press = async (key: string) => {
      document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }))
      await nextTick()
    }
    await press('ArrowRight')
    expect(document.activeElement?.id).toBe('ec1')
    await press('ArrowRight')
    expect(document.activeElement?.id).toBe('ec2')
    await press('ArrowRight')
    expect(document.activeElement?.id).toBe('ec2')
    await press('ArrowLeft')
    expect(document.activeElement?.id).toBe('ec1')
  })
})

describe('sap.ui.unified.Menu imperative open and context menu (Menu#open / #openAsContextMenu)', () => {
  it('opens imperatively without v-model, and closes again', async () => {
    const opener = document.body.appendChild(document.createElement('button'))
    const wrapper = mount(Ui5UnifiedMenu, { attachTo: document.body, props: { items } })
    mounted.push(wrapper)
    const api = wrapper.vm as unknown as { open: (keyboard?: boolean, opener?: HTMLElement) => void, close: () => void, isOpen: () => boolean }
    expect(q('.sapUiMnu')).toBeNull()
    api.open(true, opener)
    await nextTick()
    await nextTick()
    expect(api.isOpen()).toBe(true)
    expect(q('.sapUiMnu')).not.toBeNull()
    expect(wrapper.emitted('update:open')?.[0]).toEqual([true])
    api.close()
    await nextTick()
    expect(q('.sapUiMnu')).toBeNull()
  })

  it('opens as a context menu at the pointer and flips when it would overflow the window', async () => {
    const spy = vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(200)
    const spyH = vi.spyOn(HTMLElement.prototype, 'offsetHeight', 'get').mockReturnValue(300)
    const wrapper = mount(Ui5UnifiedMenu, { attachTo: document.body, props: { items } })
    mounted.push(wrapper)
    const api = wrapper.vm as unknown as { openAsContextMenu: (event: MouseEvent | { left: number, top: number }) => void, close: () => void }
    api.openAsContextMenu(new MouseEvent('contextmenu', { clientX: 40, clientY: 50 }))
    await nextTick()
    await nextTick()
    await nextTick()
    const menu = q('.sapUiMnu')!
    expect([menu.style.left, menu.style.top]).toEqual(['40px', '50px'])
    api.close()
    await nextTick()
    // window.innerWidth / innerHeight are 1024 x 768 in jsdom: near the bottom-right corner the menu flips up and left.
    api.openAsContextMenu({ left: 1000, top: 700 })
    await nextTick()
    await nextTick()
    await nextTick()
    const flipped = q('.sapUiMnu')!
    expect([flipped.style.left, flipped.style.top]).toEqual(['800px', '400px'])
    spy.mockRestore()
    spyH.mockRestore()
  })
})
