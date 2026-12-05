import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Ui5Tokenizer from '../../packages/ui5-vue/src/Ui5Tokenizer.vue'

const tokens = [
  { key: 'network', text: 'Network' },
  { key: 'hardware', text: 'Hardware' },
  { key: 'software', text: 'Software' },
]

describe('sap.m.Tokenizer', () => {
  it('renders SAP tokenizer structure, accessibility, density classes, and width properties', () => {
    const wrapper = mount(Ui5Tokenizer, {
      props: {
        id: 'categories',
        tokens,
        width: '24rem',
        maxWidth: '32rem',
        multiLine: true,
        ariaLabelledBy: 'categories-label',
        ariaDescribedBy: ['categories-help'],
      },
    })

    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMTokenizer', 'sapMTokenizerMultiLine', 'sapMTokenizerHeightMargin']))
    expect(wrapper.attributes('style')).toContain('width: 24rem')
    expect(wrapper.attributes('style')).toContain('max-width: 32rem')
    expect(wrapper.get('.sapMTokenizerMultiLineContainer').attributes()).toMatchObject({
      'role': 'listbox',
      'aria-labelledby': 'categories-tokensInfo categories-label',
      'aria-describedby': 'categories-help',
    })
    expect(wrapper.findAll('.sapMToken')).toHaveLength(3)
    expect(wrapper.get('.sapMToken').attributes('tabindex')).toBe('0')
  })

  it('exposes token aggregation and form value methods with chainable property setters', () => {
    const wrapper = mount(Ui5Tokenizer, { props: { tokens } })
    const api = wrapper.vm as any

    expect(api.getTokens()).toHaveLength(3)
    expect(api.getSelectedTokens()).toEqual([])
    expect(api.getFormFormattedValue()).toBe('Network, Hardware, Software')
    expect(api.setEditable(false)).toHaveProperty('getEditable')
    expect(api.setWidth('30rem')).toHaveProperty('getWidth')
    expect(wrapper.emitted('update:editable')).toEqual([[false]])
    expect(wrapper.emitted('update:width')).toEqual([['30rem']])
  })

  it('exposes aggregation methods with SAP-compatible return values', () => {
    const wrapper = mount(Ui5Tokenizer, { props: { tokens } })
    const api = wrapper.vm as any
    const extra = { key: 'extra', text: 'Extra' }

    expect(api.addToken(extra)).toHaveProperty('getTokens')
    expect(wrapper.emitted('update:tokens')?.at(-1)?.[0]).toEqual([...tokens, extra])
    expect(api.insertToken(extra, 1)).toHaveProperty('getTokens')
    expect(wrapper.emitted('update:tokens')?.at(-1)?.[0]).toEqual([tokens[0], extra, ...tokens.slice(1)])
    expect(api.removeToken(tokens[0])).toHaveProperty('getTokens')
    expect(wrapper.emitted('update:tokens')?.at(-1)?.[0]).toEqual(tokens.slice(1))
    expect(api.removeAllTokens()).toEqual(tokens)
    expect(wrapper.emitted('update:tokens')?.at(-1)?.[0]).toEqual([])
  })

  it('selects and clears tokens with Ctrl+A, Escape, and Tab like OpenUI5', async () => {
    const wrapper = mount(Ui5Tokenizer, { props: { tokens } })
    const root = wrapper.get('.sapMTokenizerScrollContainer')

    await root.trigger('keydown', { key: 'a', ctrlKey: true })
    expect(wrapper.emitted('update:tokens')?.at(-1)?.[0]).toEqual(tokens.map(token => ({ ...token, selected: true })))
    expect(wrapper.emitted('tokenChange')).toBeUndefined()
    await wrapper.setProps({ tokens: tokens.map(token => ({ ...token, selected: true })) })

    await root.trigger('keydown', { key: 'Escape' })
    expect(wrapper.emitted('update:tokens')?.at(-1)?.[0]).toEqual(tokens.map(token => ({ ...token, selected: false })))
    await wrapper.setProps({ tokens: tokens.map(token => ({ ...token, selected: false })) })

    await wrapper.setProps({ tokens: tokens.map(token => ({ ...token, selected: true })) })
    await root.trigger('keydown', { key: 'Tab' })
    expect(wrapper.emitted('update:tokens')?.at(-1)?.[0]).toEqual(tokens.map(token => ({ ...token, selected: false })))
  })

  it('moves focus between tokens with arrows and emits delete without mutating the aggregation', async () => {
    const wrapper = mount(Ui5Tokenizer, { attachTo: document.body, props: { tokens } })
    const renderedTokens = wrapper.findAll('.sapMToken')
    ;(renderedTokens[0].element as HTMLElement).focus()
    await renderedTokens[0].trigger('keydown', { key: 'ArrowRight' })
    expect(document.activeElement).toBe(renderedTokens[1].element)

    await renderedTokens[1].trigger('keydown', { key: 'Delete' })
    expect(wrapper.emitted('tokenDelete')?.[0]?.[0]).toMatchObject({
      tokens: [tokens[1]],
      keyCode: 46,
    })
    expect(wrapper.findAll('.sapMToken')).toHaveLength(3)
    wrapper.unmount()
  })

  it('follows SAP sapnext/sapprevious and range-selection modifiers', async () => {
    const wrapper = mount(Ui5Tokenizer, { attachTo: document.body, props: { tokens } })
    const rendered = () => wrapper.findAll('.sapMToken')
    ;(rendered()[1].element as HTMLElement).focus()
    await rendered()[1].trigger('keydown', { key: 'ArrowUp' })
    expect(document.activeElement).toBe(rendered()[0].element)
    // At the first token the focus is forwarded to the parent instead of wrapping.
    await rendered()[0].trigger('keydown', { key: 'ArrowLeft' })
    expect(document.activeElement).toBe(rendered()[0].element)
    await rendered()[0].trigger('keydown', { key: 'ArrowDown', shiftKey: true })
    expect(document.activeElement).toBe(rendered()[1].element)
    expect((wrapper.emitted('update:tokens')?.at(-1)?.[0] as { selected?: boolean }[] | undefined)?.map((token: { selected?: boolean }) => Boolean(token.selected))).toEqual([true, true, false])
    // Plain End does nothing; Shift+End selects from the focused token to the end without moving the focus.
    const updates = wrapper.emitted('update:tokens')?.length
    await rendered()[1].trigger('keydown', { key: 'End' })
    expect(wrapper.emitted('update:tokens')?.length).toBe(updates)
    await rendered()[1].trigger('keydown', { key: 'End', shiftKey: true })
    expect(document.activeElement).toBe(rendered()[1].element)
    expect((wrapper.emitted('update:tokens')?.at(-1)?.[0] as { selected?: boolean }[] | undefined)?.map((token: { selected?: boolean }) => Boolean(token.selected))).toEqual([false, true, true])
    await rendered()[1].trigger('keydown', { key: 'PageUp', ctrlKey: true })
    expect((wrapper.emitted('update:tokens')?.at(-1)?.[0] as { selected?: boolean }[] | undefined)?.map((token: { selected?: boolean }) => Boolean(token.selected))).toEqual([true, true, false])
    wrapper.unmount()
  })

  it('forwards token icon deletes and offers Clear All only in editable multiline mode', async () => {
    const wrapper = mount(Ui5Tokenizer, { props: { tokens, multiLine: true, showClearAll: true } })
    await wrapper.get('.sapMTokenIcon').trigger('click')
    expect(wrapper.emitted('tokenDelete')?.[0]?.[0]).toMatchObject({ tokens: [tokens[0]] })
    expect(wrapper.emitted('tokenChange')?.[0]?.[0]).toMatchObject({ type: 'removed', token: tokens[0] })
    expect(wrapper.emitted('tokenUpdate')?.[0]?.[0]).toMatchObject({ type: 'removed', removedTokens: [tokens[0]] })

    await wrapper.get('.sapMTokenizerClearAll').trigger('click')
    expect(wrapper.emitted('tokenDelete')?.[1]?.[0]).toMatchObject({ tokens })

    const readonly = mount(Ui5Tokenizer, { props: { tokens, multiLine: true, showClearAll: true, editable: false } })
    expect(readonly.find('.sapMTokenizerClearAll').exists()).toBe(false)
    expect(readonly.get('.sapMTokenizer').classes()).toContain('sapMTokenizerReadonly')
  })

  it('does not handle selection or deletion while disabled', async () => {
    const wrapper = mount(Ui5Tokenizer, { props: { tokens, enabled: false } })
    await wrapper.get('.sapMToken').trigger('click')
    await wrapper.get('.sapMToken').trigger('keydown', { key: 'Delete' })

    expect(wrapper.get('.sapMTokenizer').classes()).toContain('sapMTokenizerDisabled')
    expect(wrapper.emitted('update:tokens')).toBeUndefined()
    expect(wrapper.emitted('tokenDelete')).toBeUndefined()
  })

  describe('narrow-mode collapse (`_adjustTokensVisibility`)', () => {
    afterEach(() => vi.restoreAllMocks())

    function mockLayout(tokenizerWidth: number, tokenWidth: number, indicatorWidth = 40) {
      vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) {
        return this.classList.contains('sapMTokenizer') ? tokenizerWidth : 0
      })
      vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(function (this: HTMLElement) {
        return this.classList.contains('sapMToken') ? tokenWidth : 0
      })
      vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
        const width = this.classList.contains('sapMTokenizerIndicator') ? indicatorWidth : 0
        return { width, height: 0, x: 0, y: 0, top: 0, left: 0, right: width, bottom: 0, toJSON: () => ({}) } as DOMRect
      })
    }

    it('hides overflowing tokens behind the n-more indicator and shows all of them in Loose mode', async () => {
      mockLayout(200, 90)
      const wrapper = mount(Ui5Tokenizer, { props: { tokens }, attachTo: document.body })
      await flushPromises()
      const api = wrapper.vm as any
      // 200 - 90 = 110 left after the first token; the second overflows only with the indicator: 110 - 90 = 20 < 40.
      expect(api.getHiddenTokensCount()).toBe(2)
      expect(wrapper.findAll('.sapMToken').map(token => token.classes().includes('sapMHiddenToken'))).toEqual([false, true, true])
      expect(wrapper.get('.sapMTokenizerIndicator').text()).toBe('2 more')
      expect(wrapper.get('.sapMTokenizerIndicator').classes()).not.toContain('sapUiHidden')

      await wrapper.get('.sapMToken').trigger('focusin')
      await flushPromises()
      expect(api.getRenderMode()).toBe('Loose')
      expect(wrapper.emitted('renderModeChange')?.at(-1)).toEqual([{ renderMode: 'Loose' }])
      expect(api.getHiddenTokensCount()).toBe(0)
      expect(wrapper.findAll('.sapMHiddenToken')).toHaveLength(0)

      await wrapper.get('.sapMToken').trigger('focusout', { relatedTarget: document.body })
      await flushPromises()
      expect(api.getRenderMode()).toBe('Narrow')
      expect(api.getHiddenTokensCount()).toBe(2)
      wrapper.unmount()
    })

    it('uses the "n Items" text when no token fits and truncates a single long token', async () => {
      mockLayout(60, 90)
      const wrapper = mount(Ui5Tokenizer, { props: { tokens }, attachTo: document.body })
      await flushPromises()
      expect(wrapper.get('.sapMTokenizerIndicator').text()).toBe('3 Items')
      expect(wrapper.get('.sapMTokenizerScrollContainer').classes()).toContain('sapMTokenizerScrollContainerNoVisibleTokens')
      await wrapper.setProps({ tokens: [tokens[0]] })
      await flushPromises()
      const api = wrapper.vm as any
      expect(api.hasOneTruncatedToken()).toBe(true)
      expect(wrapper.classes()).toContain('sapMTokenizerOneLongToken')
      expect(wrapper.get('.sapMToken').classes()).toContain('sapMTokenTruncated')
      expect(api.getHiddenTokensCount()).toBe(0)
      wrapper.unmount()
    })

    it('opens the tokens popup from the indicator and deletes tokens from its list', async () => {
      mockLayout(200, 90)
      const wrapper = mount(Ui5Tokenizer, { props: { id: 'tz', tokens }, attachTo: document.body })
      await flushPromises()
      await wrapper.get('.sapMTokenizerIndicator').trigger('click')
      await flushPromises()
      const api = wrapper.vm as any
      expect(api.getTokensPopup().isOpen()).toBe(true)
      expect(wrapper.get('.sapMTokenizerIndicator').attributes()).toMatchObject({ 'aria-expanded': 'true', 'aria-controls': 'tz-tokensPopup' })
      const popup = document.getElementById('tz-tokensPopup-popover')!
      expect(popup.classList).toContain('sapMTokenizerTokensPopup')
      expect([...popup.querySelectorAll('.sapMSLITitleOnly')].map(title => title.textContent?.trim())).toEqual(['Network', 'Hardware', 'Software'])
      expect(popup.querySelectorAll('.sapMLIBSelected')).toHaveLength(0)
      popup.querySelectorAll<HTMLElement>('.sapMLIBIconDel')[1]!.click()
      await flushPromises()
      expect(wrapper.emitted('tokenUpdate')?.at(-1)).toEqual([{ type: 'removed', addedTokens: [], removedTokens: [tokens[1]] }])
      expect(wrapper.emitted('tokenDelete')?.at(-1)).toEqual([{ tokens: [tokens[1]] }])
      wrapper.unmount()
    })
  })

  it('announces the SAP token count text', async () => {
    const wrapper = mount(Ui5Tokenizer, { props: { id: 'aria', tokens } })
    expect(wrapper.get('#aria-tokensInfo').text()).toBe('Contains 3 tokens')
    await wrapper.setProps({ tokens: [tokens[0]] })
    expect(wrapper.get('#aria-tokensInfo').text()).toBe('Contains 1 token')
    await wrapper.setProps({ tokens: [] })
    expect(wrapper.get('#aria-tokensInfo').text()).toBe('No tokens selected')
  })

  it('copies, cuts and toggles the popup with the SAP keyboard shortcuts', async () => {
    const writeText = vi.fn(async () => {})
    vi.stubGlobal('isSecureContext', true)
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } })
    const selectedTokens = [{ ...tokens[0], selected: true }, { ...tokens[1], selected: true }, tokens[2]]
    const wrapper = mount(Ui5Tokenizer, { props: { tokens: selectedTokens }, attachTo: document.body })
    await wrapper.trigger('keydown', { key: 'c', ctrlKey: true })
    expect(writeText).toHaveBeenLastCalledWith('Network\r\nHardware')
    await wrapper.trigger('keydown', { key: 'x', ctrlKey: true })
    expect(wrapper.emitted('tokenDelete')?.at(-1)).toEqual([{ tokens: selectedTokens.slice(0, 2) }])
    expect(wrapper.emitted('tokenUpdate')?.at(-1)).toEqual([{ type: 'removed', addedTokens: [], removedTokens: selectedTokens.slice(0, 2) }])
    await wrapper.setProps({ editable: false })
    await wrapper.trigger('keydown', { key: 'Delete', shiftKey: true })
    expect(wrapper.emitted('tokenDelete')).toHaveLength(1)
    expect(writeText).toHaveBeenCalledTimes(3)
    const api = wrapper.vm as any
    await wrapper.trigger('keydown', { key: 'i', ctrlKey: true })
    expect(api.getTokensPopup().isOpen()).toBe(true)
    await wrapper.trigger('keydown', { key: 'i', ctrlKey: true })
    expect(api.getTokensPopup().isOpen()).toBe(false)
    wrapper.unmount()
    vi.unstubAllGlobals()
  })

  it('exposes the SAP scroll helpers and deprecated validator stubs', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    const wrapper = mount(Ui5Tokenizer, { props: { tokens } })
    const api = wrapper.vm as any
    api.setPixelWidth(150)
    expect(wrapper.emitted('update:width')?.at(-1)).toEqual(['150px'])
    api.setPixelWidth('150px')
    expect(wrapper.emitted('update:width')).toHaveLength(1)
    expect(api.getScrollWidth()).toBe(0)
    wrapper.element.scrollLeft = 20
    api.scrollToStart()
    expect(wrapper.element.scrollLeft).toBe(0)
    api.addValidator(() => undefined)
    expect(warn).toHaveBeenLastCalledWith('[Warning]:', expect.stringContaining('MultiInput.prototype.addValidator'), api.getScrollDelegate() ?? expect.anything())
    warn.mockRestore()
  })
})
