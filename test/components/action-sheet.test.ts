import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import { ui5ActionSheetButtonType, ui5ActionSheetNavigationIndex } from '../../packages/ui5-vue/src/ui5ActionSheet'
import Ui5ActionSheet from '../../packages/ui5-vue/src/Ui5ActionSheet.vue'
import Ui5Button from '../../packages/ui5-vue/src/Ui5Button.vue'

async function openSheet(props: Record<string, unknown> = {}, onEditPress?: () => void) {
  const opener = document.createElement('button')
  opener.id = 'opener'
  document.body.appendChild(opener)
  const wrapper = mount(Ui5ActionSheet, {
    attachTo: document.body,
    props: { id: 'as', open: true, openBy: opener, ...props },
    slots: {
      default: () => [
        h(Ui5Button, { id: 'as-b1', text: 'Accept', type: 'Accept', icon: 'sap-icon://accept' }),
        h(Ui5Button, { id: 'as-b2', text: 'Edit', type: 'Emphasized', onPress: onEditPress }),
        h(Ui5Button, { id: 'as-b3', text: 'Disabled', enabled: false }),
        h(Ui5Button, { id: 'as-b4', text: 'Hidden', visible: false }),
      ],
    },
  })
  await nextTick()
  await nextTick()
  return wrapper
}

afterEach(() => {
  document.body.innerHTML = ''
})

describe('sap.m.ActionSheet', () => {
  it('renders the SAPUI5 1.153 sheet in a Popover labelled "Available Actions"', async () => {
    const wrapper = await openSheet()
    const popover = document.querySelector('.sapMActionSheetPopover')!
    expect(popover.getAttribute('aria-labelledby')).toBe('as-popupHiddenLabel')
    expect(document.getElementById('as-popupHiddenLabel')?.textContent).toBe('Available Actions')
    expect(popover.querySelector('.sapMPopoverCont')?.getAttribute('role')).toBe('application')
    const sheet = document.getElementById('as')!
    expect([...sheet.classList]).toEqual(['sapMActionSheet', 'sapMActionSheetMixedButtons'])
    expect(sheet.getAttribute('role')).toBe('presentation')
    expect([...sheet.children].map(child => child.id)).toEqual(['as-b1', 'as-b1-actionSheetHiddenText', 'as-b2', 'as-b2-actionSheetHiddenText', 'as-b3', 'as-b3-actionSheetHiddenText', 'sap-ui-invisible-as-b4'])
    expect(document.getElementById('as-b2-actionSheetHiddenText')?.textContent).toBe('Item 2 of 3')
    expect(document.getElementById('as-b1-inner')?.classList).toContain('sapMBtnAccept')
    // Everything but Accept / Reject becomes Transparent.
    expect(document.getElementById('as-b2-inner')?.classList).toContain('sapMBtnTransparent')
    expect([...document.getElementById('as-b2')!.classList]).toEqual(expect.arrayContaining(['sapMBtnInverted', 'sapMActionSheetButtonNoIcon', 'sapMActionSheetButton']))
    expect(document.getElementById('as-b1')?.classList).not.toContain('sapMActionSheetButtonNoIcon')
    expect(document.getElementById('as-b2')?.getAttribute('aria-describedby')).toContain('as-b2-actionSheetHiddenText')
    wrapper.unmount()
  })

  it('maps the button types and the ItemNavigation keys', () => {
    expect(['Accept', 'Reject', 'Emphasized', 'Default'].map(ui5ActionSheetButtonType)).toEqual(['Accept', 'Reject', 'Transparent', 'Transparent'])
    const key = (k: string, altKey = false) => ({ key: k, altKey, metaKey: false })
    expect(ui5ActionSheetNavigationIndex(key('ArrowDown'), 0, 3)).toBe(1)
    expect(ui5ActionSheetNavigationIndex(key('ArrowDown'), 2, 3)).toBe(2)
    expect(ui5ActionSheetNavigationIndex(key('ArrowDown', true), 0, 3)).toBeUndefined()
    expect(ui5ActionSheetNavigationIndex(key('ArrowLeft'), 1, 3, true)).toBe(2)
    expect(ui5ActionSheetNavigationIndex(key('PageDown'), 0, 12)).toBe(5)
    expect(ui5ActionSheetNavigationIndex(key('PageUp'), 3, 12)).toBe(0)
    expect(ui5ActionSheetNavigationIndex(key('End'), 0, 3)).toBe(2)
  })

  it('focuses the first action, skips disabled ones and keeps Tab inside', async () => {
    const wrapper = await openSheet()
    await new Promise(resolve => setTimeout(resolve, 0))
    const b1 = document.getElementById('as-b1')!
    b1.focus()
    b1.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    expect(document.activeElement?.id).toBe('as-b2')
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    expect(document.activeElement?.id).toBe('as-b2')
    const tab = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true })
    document.activeElement!.dispatchEvent(tab)
    expect(tab.defaultPrevented).toBe(true)
    wrapper.unmount()
  })

  it('closes on a button press and reports the cancel like the desktop Popover', async () => {
    const onEditPress = vi.fn()
    const wrapper = await openSheet({}, onEditPress)
    document.getElementById('as-b2')!.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }))
    document.getElementById('as-b2')!.click()
    await nextTick()
    expect(onEditPress).toHaveBeenCalledTimes(1)
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false])
    await wrapper.setProps({ open: false })
    await new Promise(resolve => setTimeout(resolve, 0))
    await nextTick()
    expect(wrapper.emitted('afterClose')?.at(-1)).toEqual([{ origin: 'as-b2' }])
    expect(wrapper.emitted('cancelButtonPress')).toHaveLength(1)
    wrapper.unmount()
  })
})
