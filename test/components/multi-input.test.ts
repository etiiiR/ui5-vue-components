import type { Ui5MultiInputPublicApi } from '../../packages/ui5-vue/src/ui5MultiInput'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import Ui5Input from '../../packages/ui5-vue/src/Ui5Input.vue'
import Ui5MultiInput from '../../packages/ui5-vue/src/Ui5MultiInput.vue'
import Ui5Tokenizer from '../../packages/ui5-vue/src/Ui5Tokenizer.vue'

describe('ui5MultiInput', () => {
  it('renders the tokenizer inside the input content wrapper before the text field', () => {
    const wrapper = mount(Ui5MultiInput, { props: { id: 'categories', tokens: [{ key: 'fruit', text: 'Fruit' }] } })
    const content = wrapper.get('.sapMInputBaseContentWrapper')

    expect(wrapper.classes()).toContain('sapMMultiInput')
    expect(wrapper.classes()).toContain('sapMMultiInputHasTokens')
    expect(content.find('.sapMTokenizer').exists()).toBe(true)
    expect(content.element.firstElementChild?.classList.contains('sapMTokenizer')).toBe(true)
    expect(content.find('input.sapMInputBaseInner').exists()).toBe(true)
    expect(wrapper.attributes('aria-describedby')).toContain('categories-tokens-tokensInfo')
  })

  it('defaults value help on and allows the sample to hide it', async () => {
    const withValueHelp = mount(Ui5MultiInput)
    await nextTick()
    expect(withValueHelp.find('.ui5-input-base-icon').exists()).toBe(true)

    const withoutValueHelp = mount(Ui5MultiInput, { props: { showValueHelp: false } })
    await nextTick()
    expect(withoutValueHelp.find('.ui5-input-base-icon').exists()).toBe(false)
  })

  it('defaults showSuggestion to true and allows the MultiInput popup to be disabled', async () => {
    const defaults = mount(Ui5MultiInput, { props: { suggestionItems: [{ key: 'F', text: 'Fruit' }] } })
    expect(defaults.findComponent(Ui5Input).props('showSuggestion')).toBe(true)
    expect(defaults.get('input.sapMInputBaseInner').attributes('aria-haspopup')).toBe('dialog')

    const disabled = mount(Ui5MultiInput, {
      props: { showSuggestion: false, suggestionItems: [{ key: 'F', text: 'Fruit' }] },
    })
    expect(disabled.findComponent(Ui5Input).props('showSuggestion')).toBe(false)
    const input = disabled.get('input.sapMInputBaseInner')
    expect(input.attributes('aria-haspopup')).toBeUndefined()
    await input.setValue('F')
    await nextTick()
    expect(input.attributes('aria-expanded')).toBeUndefined()
    await input.trigger('keydown', { key: 'ArrowDown' })
    expect(input.attributes('aria-expanded')).toBeUndefined()
  })

  it('creates tokens from free text only through validators, like SAPUI5 1.153', async () => {
    const wrapper = mount(Ui5MultiInput)
    const input = wrapper.get('input.sapMInputBaseInner')
    await input.setValue('Fruit')
    await input.trigger('keydown', { key: 'Enter' })
    // Without a validator free text never becomes a token.
    expect(wrapper.emitted('update:tokens')).toBeUndefined()

    const api = wrapper.vm as unknown as Ui5MultiInputPublicApi
    const validator = vi.fn(({ text }: { text: string }) => ({ key: text, text }))
    api.addValidator(validator)
    expect(api.getValidators()).toEqual([validator])
    await input.trigger('keydown', { key: 'Enter' })
    await nextTick()
    expect(validator).toHaveBeenCalledWith(expect.objectContaining({ text: 'Fruit', suggestedToken: null }))
    expect(wrapper.emitted('update:tokens')?.at(-1)?.[0]).toEqual([{ key: 'Fruit', text: 'Fruit' }])
    expect(wrapper.emitted('tokenUpdate')?.at(-1)).toEqual([{ type: 'added', addedTokens: [{ key: 'Fruit', text: 'Fruit' }], removedTokens: [] }])
    expect(wrapper.emitted('tokenChange')?.at(-1)).toEqual([{ type: 'tokensChanged', addedTokens: [{ key: 'Fruit', text: 'Fruit' }], removedTokens: [] }])
    expect(input.element).toHaveProperty('value', '')

    // Tokens are unique by key.
    await input.setValue('Fruit')
    await input.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('update:tokens')).toHaveLength(1)
    api.removeAllValidators()
    expect(api.getValidators()).toEqual([])
  })

  it('supports asynchronous validators with WaitForAsyncValidation', async () => {
    const wrapper = mount(Ui5MultiInput)
    const api = wrapper.vm as unknown as Ui5MultiInputPublicApi
    let resolve!: (token: { key: string, text: string } | null) => void
    api.addValidator(({ text, asyncCallback }) => {
      resolve = token => asyncCallback(token)
      void text
      return api.getWaitForAsyncValidation()
    })
    const input = wrapper.get('input.sapMInputBaseInner')
    await input.setValue('Later')
    await input.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('update:tokens')).toBeUndefined()
    resolve({ key: 'L', text: 'Later' })
    await nextTick()
    expect(wrapper.emitted('update:tokens')?.at(-1)?.[0]).toEqual([{ key: 'L', text: 'Later' }])
  })

  it('creates a keyed token from a selected suggestion', async () => {
    const wrapper = mount(Ui5MultiInput, {
      props: { suggestionItems: [{ key: 'C01', text: 'Fruit' }] },
    })
    const input = wrapper.get('input.sapMInputBaseInner')
    await input.setValue('Fru')
    wrapper.findComponent(Ui5Input).vm.$emit('suggestionItemSelected', { selectedItem: { key: 'C01', text: 'Fruit' } })
    await nextTick()

    expect(wrapper.emitted('update:tokens')?.at(-1)?.[0]).toMatchObject([{ key: 'C01', text: 'Fruit' }])
    expect(input.element).toHaveProperty('value', '')
  })

  it('preserves an empty suggestion key instead of substituting the display text', async () => {
    const wrapper = mount(Ui5MultiInput, {
      props: { suggestionItems: [{ key: '', text: 'Accessories' }] },
    })
    wrapper.findComponent(Ui5Input).vm.$emit('suggestionItemSelected', { selectedItem: { key: '', text: 'Accessories' } })
    await nextTick()

    expect(wrapper.emitted('update:tokens')?.at(-1)?.[0]).toMatchObject([{ key: '', text: 'Accessories' }])
  })

  it('validates an exact suggestion match when the focus leaves the control', async () => {
    const wrapper = mount(Ui5MultiInput, { props: { suggestionItems: [{ key: 'C01', text: 'Fruit' }] }, attachTo: document.body })
    const input = wrapper.get('input.sapMInputBaseInner')
    await input.setValue('fru')
    await input.trigger('focusout', { relatedTarget: document.body })
    expect(wrapper.emitted('update:tokens')).toBeUndefined()
    await input.setValue('fruit')
    await input.trigger('focusout', { relatedTarget: document.body })
    expect(wrapper.emitted('update:tokens')?.at(-1)?.[0]).toEqual([{ key: 'C01', text: 'Fruit' }])
    wrapper.unmount()
  })

  it('moves from an empty input to the tokens with Backspace and ArrowLeft', async () => {
    const tokens = [{ key: 'a', text: 'A' }, { key: 'b', text: 'B' }]
    const wrapper = mount(Ui5MultiInput, { props: { tokens }, attachTo: document.body })
    const input = wrapper.get('input.sapMInputBaseInner')
    ;(input.element as HTMLInputElement).focus()
    await input.trigger('keydown', { key: 'Backspace' })
    const rendered = wrapper.findAll('.sapMToken')
    expect(document.activeElement).toBe(rendered[1]!.element)
    ;(input.element as HTMLInputElement).focus()
    await input.trigger('keydown', { key: 'ArrowLeft' })
    expect(document.activeElement).toBe(rendered[1]!.element)
    // From the last token, the next key returns to the input.
    await rendered[1]!.trigger('keydown', { key: 'ArrowRight' })
    expect(document.activeElement).toBe(input.element)
    await wrapper.setProps({ tokens: tokens.map(token => ({ ...token, selected: true })) })
    await input.trigger('keydown', { key: 'Backspace' })
    expect(wrapper.emitted('tokenUpdate')?.at(-1)?.[0]).toMatchObject({ type: 'removed', removedTokens: [{ key: 'a' }, { key: 'b' }] })
    wrapper.unmount()
  })

  it('turns multi-line paste into tokens through the validators', async () => {
    vi.useFakeTimers()
    const wrapper = mount(Ui5MultiInput, { props: { maxTokens: 2 } })
    const api = wrapper.vm as unknown as Ui5MultiInputPublicApi
    api.addValidator(({ text }) => text === 'bad' ? null : { key: text, text })
    const input = wrapper.get('input.sapMInputBaseInner')
    const event = new Event('paste', { bubbles: true }) as ClipboardEvent
    Object.defineProperty(event, 'clipboardData', { value: { getData: () => 'one\r\nbad\r\nthree\r\n' } })
    input.element.dispatchEvent(event)
    vi.runAllTimers()
    await nextTick()
    // maxTokens limits the pasted lines; the invalid text stays in the input.
    expect(wrapper.emitted('update:tokens')?.at(-1)?.[0]).toEqual([{ key: 'one', text: 'one' }])
    expect(wrapper.emitted('tokenUpdate')?.at(-1)?.[0]).toMatchObject({ type: 'added', addedTokens: [{ key: 'one' }] })
    expect(input.element).toHaveProperty('value', 'bad')
    vi.useRealTimers()
  })

  it('hides tokens beyond maxTokens and exposes the SAP token API', async () => {
    const tokens = [{ key: 'a', text: 'A' }, { key: 'b', text: 'B' }, { key: 'c', text: 'C' }]
    const wrapper = mount(Ui5MultiInput, { props: { tokens, maxTokens: 2 } })
    expect(wrapper.findAll('.sapMToken')).toHaveLength(2)
    const api = wrapper.vm as unknown as Ui5MultiInputPublicApi
    expect(api.getTokens()).toHaveLength(3)
    expect(api.getMaxTokens()).toBe(2)
    expect(api.getFormFormattedValue()).toBe('A, B, C')
    expect(api.indexOfToken(tokens[1]!)).toBe(1)
    expect(api.removeToken(0)).toEqual(tokens[0])
    expect(wrapper.emitted('update:tokens')?.at(-1)?.[0]).toEqual(tokens.slice(1))
    api.setTokens([{ key: 'x', text: 'X' }])
    expect(wrapper.emitted('tokenChange')?.at(-1)?.[0]).toMatchObject({ type: 'tokensChanged', addedTokens: [{ key: 'x' }] })
    // Inherited sap.m.Input API is forwarded and stays chainable.
    expect(api.setValue('typed').getId()).toBe(api.getId())
    expect(api.getValue()).toBe('typed')
  })

  it('removes tokenizer deletions and enforces duplicates and maxTokens', async () => {
    const initial = [{ key: 'fruit', text: 'Fruit' }]
    const wrapper = mount(Ui5MultiInput, { props: { tokens: initial, maxTokens: 1 } })
    const input = wrapper.get('input.sapMInputBaseInner')
    await input.setValue('Fruit')
    await input.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('update:tokens')).toBeUndefined()

    await input.setValue('Vegetable')
    await input.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('update:tokens')).toBeUndefined()

    wrapper.getComponent(Ui5Tokenizer).vm.$emit('tokenDelete', { tokens: initial })
    await nextTick()
    expect(wrapper.emitted('update:tokens')?.at(-1)?.[0]).toEqual([])
    expect(wrapper.emitted('tokenUpdate')?.at(-1)?.[0]).toMatchObject({ type: 'removed', removedTokens: initial })
  })

  it('does not forward Tokenizer legacy removal events as MultiInput tokenChange', async () => {
    const initial = [{ key: 'fruit', text: 'Fruit' }]
    const wrapper = mount(Ui5MultiInput, { props: { tokens: initial } })
    const tokenizer = wrapper.findComponent(Ui5Tokenizer)
    tokenizer.vm.$emit('tokenChange', { type: 'removed', tokens: initial, removedTokens: initial })
    tokenizer.vm.$emit('tokenDelete', { tokens: initial })
    await nextTick()

    expect(wrapper.emitted('tokenChange')).toBeUndefined()
    expect(wrapper.emitted('tokenUpdate')?.at(-1)?.[0]).toMatchObject({ type: 'removed', removedTokens: initial })
  })
})
