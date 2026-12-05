import type { Ui5MessagePopoverPublicApi } from '../../packages/ui5-vue/src/ui5MessagePopover'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Ui5MessagePopover from '../../packages/ui5-vue/src/Ui5MessagePopover.vue'
import { ui5MessagePopoverMetadata } from '../../packages/ui5-vue/src/ui5MessagePopoverMetadata'
import { visibleText } from '../helpers/visibleText'

describe('sap.m.MessagePopover', () => {
  afterEach(() => {
    vi.restoreAllMocks()
    vi.unstubAllGlobals()
  })
  it('exposes the MessagePopover metadata and starts closed', () => {
    const wrapper = mount(Ui5MessagePopover, { props: { items: [] } })
    const api = wrapper.vm as unknown as Ui5MessagePopoverPublicApi

    expect(api.getId()).toMatch(/^ui5-message-popover-/)
    expect(api.getMetadata()).toBe(ui5MessagePopoverMetadata)
    expect(api.isA(['sap.m.MessagePopover', 'sap.ui.core.Control'])).toBe(true)
    expect(api.isOpen()).toBe(false)
    expect(api.getItems()).toEqual([])
    expect(ui5MessagePopoverMetadata.getDefaultAggregationName()).toBe('items')
  })

  it('forwards item mutations and filter selection through the MessageView API', async () => {
    const wrapper = mount(Ui5MessagePopover, { props: { items: [] } })
    const api = wrapper.vm as unknown as Ui5MessagePopoverPublicApi
    const first = { id: 'first', type: 'Error' as const, title: 'First' }
    const second = { id: 'second', type: 'Warning' as const, title: 'Second' }

    api.addItem(first).insertItem(second, 0)
    await wrapper.vm.$nextTick()
    expect(api.getItems()).toEqual([second, first])
    expect(wrapper.emitted('update:items')?.at(-1)).toEqual([[second, first]])

    api.setMessageTypeFilter('warning')
    await wrapper.vm.$nextTick()
    expect(api.getMessageTypeFilter()).toBe('warning')
    expect(api.removeItem('second')).toEqual(second)
    expect(api.removeAllItems()).toEqual([first])
    expect(api.getItems()).toEqual([])
  })

  it('matches MessagePopover#init: heading-labelled popover, custom header, desktop without Close footer, segmented button kept while collapsed', async () => {
    const opener = document.createElement('button')
    document.body.append(opener)
    const wrapper = mount(Ui5MessagePopover, { attachTo: document.body, props: { id: 'mp', initiallyExpanded: false, items: [{ id: 'e', type: 'Error', title: 'Broken' }, { id: 'w', type: 'Warning', title: 'Review' }] } })
    const api = wrapper.vm as unknown as Ui5MessagePopoverPublicApi
    api.openBy(opener)
    await new Promise(resolve => setTimeout(resolve, 0))
    await wrapper.vm.$nextTick()
    const popover = document.getElementById('mp-messagePopover-popover')!
    expect(popover.getAttribute('aria-labelledby')).toContain('mp-messageView-HeadingDescr')
    expect(document.getElementById('mp-messageView-HeadingDescr')?.textContent).toBe('Messages')
    expect(popover.querySelector('.sapMMsgViewCustomHeader .sapMMsgPopoverCloseBtn')).not.toBeNull()
    expect([...popover.querySelectorAll('button')].some(button => visibleText(button) === 'Close')).toBe(false)
    expect(document.querySelector('#mp-messageView-segmented')).not.toBeNull()
    // MessagePopover#init: _setAriaModal(false) and Popup#setAutoClose(false).
    expect(popover.hasAttribute('aria-modal')).toBe(false)
    document.body.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true }))
    await wrapper.vm.$nextTick()
    expect(api.isOpen()).toBe(true)
    wrapper.unmount()
    opener.remove()
  })

  it('opens from a control and restores the closed state through the forwarded popover API', async () => {
    const opener = document.createElement('button')
    opener.id = 'message-popover-test-opener'
    document.body.append(opener)
    const wrapper = mount(Ui5MessagePopover, { attachTo: document.body, props: { items: [] } })
    const api = wrapper.vm as unknown as Ui5MessagePopoverPublicApi

    api.openBy(opener)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(api.isOpen()).toBe(true)
    expect(document.querySelector('.sapMMsgPopover')).not.toBeNull()

    api.close()
    await wrapper.vm.$nextTick()
    expect(api.isOpen()).toBe(false)

    wrapper.unmount()
    opener.remove()
  })
  it('renders supplied messages, filters and a desktop close header with accessible popup labelling', async () => {
    const wrapper = mount(Ui5MessagePopover, { attachTo: document.body, props: { id: 'messages', open: true, items: [{ id: 'error', type: 'Error', title: 'Missing value', description: 'Enter a value' }, { id: 'warning', type: 'Warning', title: 'Review value' }] } })
    await flushPromises()
    const popup = document.querySelector<HTMLElement>('.sapMMsgPopover')!
    expect(popup.querySelectorAll('.sapMMsgViewItem')).toHaveLength(2)
    expect(popup.querySelector('h2')?.textContent).toBe('Messages')
    expect(popup.querySelectorAll('.sapMSegBBtn')).toHaveLength(3)
    expect(popup.querySelector('.sapMPopoverFooter')).toBeNull()
    expect(popup.hasAttribute('aria-modal')).toBe(false)
    expect(document.getElementById(popup.getAttribute('aria-labelledby')!)?.textContent).toBe('Messages')
    wrapper.unmount()
  })

  it('keeps messages after Escape and reopening, and forwards lifecycle events from MessagePopover', async () => {
    const opener = document.createElement('button')
    document.body.append(opener)
    const item = { id: 'error', type: 'Error' as const, title: 'Missing value', description: 'Enter a value' }
    const wrapper = mount(Ui5MessagePopover, { attachTo: document.body, props: { items: [item] } })
    const api = wrapper.vm as unknown as Ui5MessagePopoverPublicApi
    api.openBy(opener)
    await flushPromises()
    document.querySelector('.sapMMsgPopover')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await flushPromises()
    expect(api.isOpen()).toBe(false)
    expect(api.getItems()).toEqual([item])
    const afterClose = wrapper.emitted('afterClose')?.[0]?.[0] as import('../../packages/ui5-vue/src/ui5MessagePopover').Ui5MessagePopoverEvent
    expect(afterClose.getSource().getId()).toBe(api.getId())
    expect(afterClose.getParameter('openBy')).toBe(opener)
    expect(document.activeElement).toBe(opener)
    api.openBy(opener)
    await flushPromises()
    expect(api.isOpen()).toBe(true)
    expect(document.querySelector('.sapMMsgViewDetails')?.textContent).toContain('Enter a value')
    wrapper.unmount()
    opener.remove()
  })

  it('stays open on an outside pointer and closes through its header button', async () => {
    const wrapper = mount(Ui5MessagePopover, { attachTo: document.body, props: { open: true, items: [{ id: 'a', title: 'Message' }] } })
    const api = wrapper.vm as unknown as Ui5MessagePopoverPublicApi
    await flushPromises()
    document.body.dispatchEvent(new Event('pointerdown', { bubbles: true }))
    await flushPromises()
    expect(api.isOpen()).toBe(true)
    document.querySelector<HTMLButtonElement>('.sapMMsgPopoverCloseBtn')!.click()
    await flushPromises()
    expect(api.isOpen()).toBe(false)
    wrapper.unmount()
  })

  it('starts collapsed without selecting a severity and expands when the user chooses a filter', async () => {
    const wrapper = mount(Ui5MessagePopover, { attachTo: document.body, props: { open: true, initiallyExpanded: false, items: [{ id: 'a', type: 'Error', title: 'Error' }, { id: 'b', type: 'Warning', title: 'Warning' }] } })
    await flushPromises()
    const popup = document.querySelector<HTMLElement>('.sapMMsgPopover')!
    expect(popup.classList.contains('sapMMsgPopover-init')).toBe(true)
    expect(popup.querySelector('.sapMPopoverCont')?.getAttribute('style')).toContain('height: auto')
    expect(popup.querySelectorAll('[role="option"][aria-selected="true"]')).toHaveLength(0)
    popup.querySelector<HTMLElement>('.sapMMsgViewBtnError')!.click()
    await flushPromises()
    expect(popup.classList.contains('sapMMsgPopover-init')).toBe(false)
    expect(popup.querySelectorAll('.sapMMsgViewItem')).toHaveLength(1)
    expect((wrapper.vm as unknown as Ui5MessagePopoverPublicApi).getMessageTypeFilter()).toBe('error')
    wrapper.unmount()
  })

  it('navigates by keyboard and restores the selected row on going back', async () => {
    const wrapper = mount(Ui5MessagePopover, { attachTo: document.body, props: { open: true, items: [{ id: 'a', title: 'First', description: 'First details' }, { id: 'b', title: 'Second', description: 'Second details' }] } })
    await flushPromises()
    const first = document.querySelector<HTMLElement>('.sapMMsgViewItem')!
    first.focus()
    first.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    const second = document.activeElement!
    second.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    second.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', bubbles: true }))
    await new Promise(resolve => setTimeout(resolve, 10))
    await flushPromises()
    expect(document.querySelector('.sapMMsgViewDetails')?.textContent).toContain('Second details')
    expect(document.activeElement?.classList.contains('sapMMsgViewBackBtn')).toBe(true)
    document.querySelector<HTMLButtonElement>('.sapMMsgViewBackBtn')!.click()
    await flushPromises()
    expect(document.activeElement?.id).toContain('-b-row')
    wrapper.unmount()
  })
  it('does not destroy caller-owned MessageItems when the popover closes', async () => {
    const destroy = vi.fn()
    let parent: unknown = null
    const item = { getParent: () => parent, setParent: (value: unknown) => {
      parent = value
    }, id: 'owned', getId: () => 'owned', getMetadata: () => ({ getName: () => 'sap.m.MessageItem' }), getTitle: () => 'Owned message', getType: () => 'Error', destroy }
    const wrapper = mount(Ui5MessagePopover, { attachTo: document.body, props: { items: [item] } })
    const api = wrapper.vm as unknown as Ui5MessagePopoverPublicApi
    api.openBy(document.body)
    await flushPromises()
    api.close()
    await flushPromises()
    expect(destroy).not.toHaveBeenCalled()
    expect(parent).toBeNull()
    expect(api.getItems()[0]?.getTitle?.()).toBe('Owned message')
    api.openBy(document.body)
    await flushPromises()
    expect(document.querySelector('.sapMMsgViewItem')?.textContent).toContain('Owned message')
    wrapper.unmount()
  })

  it('closes before forwarding active-title navigation on a phone', async () => {
    vi.stubGlobal('navigator', { userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 9) Mobile', platform: 'Linux armv8l', maxTouchPoints: 1, language: 'en-US' })
    const wrapper = mount(Ui5MessagePopover, { attachTo: document.body, props: { open: true, items: [{ id: 'active', title: 'Open product', activeTitle: true, description: 'Product details' }, { id: 'other', title: 'Another message' }] } })
    const api = wrapper.vm as unknown as Ui5MessagePopoverPublicApi
    await flushPromises()
    document.querySelector<HTMLAnchorElement>('.sapMMsgViewItemTitle.sapMLnk')!.click()
    await flushPromises()
    expect(api.isOpen()).toBe(false)
    const event = wrapper.emitted('activeTitlePress')?.[0]?.[0] as import('../../packages/ui5-vue/src/ui5MessagePopover').Ui5MessagePopoverEvent
    expect(event.getSource().getId()).toBe(api.getId())
    expect(event.getParameter('item')).toMatchObject({ id: 'active' })
    wrapper.unmount()
  })

  it('uses reactive setters and forwards caller styling to the popup', async () => {
    const wrapper = mount(Ui5MessagePopover, { attachTo: document.body, attrs: { class: 'custom-message-popup', style: { borderWidth: '2px' } }, props: { items: [{ id: 'a', type: 'Error', title: 'Error' }, { id: 'b', type: 'Warning', title: 'Warning' }] } })
    const api = wrapper.vm as unknown as Ui5MessagePopoverPublicApi
    api.setInitiallyExpanded(false).setGroupItems(true).setPlacement('Bottom').openBy(document.body)
    await flushPromises()
    expect(api.getInitiallyExpanded()).toBe(false)
    expect(api.getGroupItems()).toBe(true)
    expect(api.getPlacement()).toBe('Bottom')
    const popup = document.querySelector<HTMLElement>('.sapMMsgPopover')!
    expect(popup.classList.contains('sapMMsgPopover-init')).toBe(true)
    expect(popup.classList.contains('custom-message-popup')).toBe(true)
    expect(popup.style.borderWidth).toBe('2px')
    wrapper.unmount()
  })
  it('retains native long-title expansion instead of losing text', async () => {
    const title = 'A message with a detailed explanation. '.repeat(6)
    const wrapper = mount(Ui5MessagePopover, { attachTo: document.body, props: { open: true, items: [{ id: 'long', title }] } })
    await flushPromises()
    const expand = document.querySelector<HTMLElement>('.sapMSLIExpandCollapse')!
    Object.defineProperty(expand, 'scrollIntoView', { value: vi.fn() })
    expect(expand.textContent).toBe('Show More')
    expand.click()
    await flushPromises()
    expect(document.querySelector('.sapMSLITitleOnly')?.textContent).toContain(title.trim())
    expect(document.querySelector('.sapMSLIExpandCollapse')?.textContent).toBe('Show Less')
    wrapper.unmount()
  })
  it('preserves the default long-text loader through the embedded MessageView', async () => {
    const fetcher = vi.spyOn(globalThis, 'fetch').mockResolvedValue(new Response('<p>Popover details</p>'))
    const wrapper = mount(Ui5MessagePopover, { props: { open: true, items: [{ id: 'remote', title: 'Remote', longtextUrl: '/popover-longtext' }] } })
    await flushPromises()
    expect(fetcher).toHaveBeenCalledWith('/popover-longtext')
    expect(document.querySelector('.sapMMsgViewMarkupDescription')?.textContent).toContain('Popover details')
    wrapper.unmount()
    fetcher.mockRestore()
  })
})
