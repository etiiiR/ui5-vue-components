import { mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import { ui5ShellBarAdaptSearch, ui5ShellBarSearchCancel, ui5ShellBarSearchEscape, ui5ShellBarSearchOnRange, ui5ShellBarSearchPressButton, ui5ShellBarSearchPriority } from '../../packages/ui5-vue/src/ui5SearchManager'
import Ui5SearchManager from '../../packages/ui5-vue/src/Ui5SearchManager.vue'
import Ui5ShellBar from '../../packages/ui5-vue/src/Ui5ShellBar.vue'

const closed = { isOpen: false, userOpened: false, placeholder: false }

describe('shellBar search state', () => {
  it('maps the open state to an overflow priority', () => {
    expect(ui5ShellBarSearchPriority({ isOpen: true, inOverflow: false, phoneMode: false })).toBe('NeverOverflow')
    expect(ui5ShellBarSearchPriority({ isOpen: false, inOverflow: false, phoneMode: true })).toBe('AlwaysOverflow')
    expect(ui5ShellBarSearchPriority({ isOpen: false, inOverflow: false, phoneMode: false })).toBe('Low')
  })

  it('opens on the button, cancels back and closes on Escape', () => {
    const pressed = ui5ShellBarSearchPressButton(closed, '', 'Desktop')
    expect(pressed.state.isOpen).toBe(true)
    expect(pressed.fireSearch).toBe(false)
    expect(ui5ShellBarSearchCancel(pressed.state).isOpen).toBe(false)
    const reset = ui5ShellBarSearchEscape(pressed.state, { suggestionsOpen: false, shouldCloseOnNextEscape: true })
    expect(reset.state.isOpen).toBe(true)
    expect(reset.shouldCloseOnNextEscape).toBe(false)
    expect(ui5ShellBarSearchEscape(pressed.state, { suggestionsOpen: true, shouldCloseOnNextEscape: false }).state.isOpen).toBe(true)
    expect(ui5ShellBarSearchEscape(pressed.state, { suggestionsOpen: false, shouldCloseOnNextEscape: false }).state.isOpen).toBe(false)
  })

  it('keeps the search open at ExtraLargeDesktop', () => {
    expect(ui5ShellBarSearchOnRange(closed, 'ExtraLargeDesktop').state.isOpen).toBe(true)
  })

  it('switches to the full-width placeholder under 12rem', () => {
    const result = ui5ShellBarAdaptSearch({ placeholder: false, width: 100, minWidth: 192, hasOpenTick: false })
    expect(result.placeholder).toBe(true)
  })
})

describe('shellBar with a SearchManager', () => {
  beforeEach(() => {
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(() => 900)
  })
  afterEach(() => vi.restoreAllMocks())

  it('adds sapFShellBarWithSearch and renders the Search button', async () => {
    const wrapper = mount(Ui5ShellBar, {
      attachTo: document.body,
      props: { id: 'sb', title: 'App' },
      slots: { searchManager: () => h(Ui5SearchManager, { id: 'sm' }) },
    })
    await nextTick()
    await nextTick()
    expect(wrapper.classes()).toContain('sapFShellBarWithSearch')
    expect(wrapper.find('.sapFShellBarSearchWrap').exists()).toBe(true)
    wrapper.unmount()
  })

  it('renders no search without a SearchManager', async () => {
    const wrapper = mount(Ui5ShellBar, { attachTo: document.body, props: { id: 'sb', title: 'App' } })
    await nextTick()
    expect(wrapper.classes()).not.toContain('sapFShellBarWithSearch')
    wrapper.unmount()
  })
})
