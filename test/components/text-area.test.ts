import type { Ui5TextAreaPublicApi } from '../../packages/ui5-vue/src/ui5TextArea'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5TextArea from '../../packages/ui5-vue/src/Ui5TextArea.vue'

describe('sap.m.TextArea', () => {
  it('renders the TextAreaRenderer structure on InputBase', () => {
    const wrapper = mount(Ui5TextArea, { props: { id: 'ta', value: 'Hello', rows: 4, cols: 32, wrapping: 'Soft', placeholder: 'Type' } })
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMInputBase', 'sapMInputBaseHeightMargin', 'sapMInputBaseNoWidth', 'sapMTextArea']))
    expect(wrapper.attributes('role')).toBeUndefined()
    const textarea = wrapper.get('textarea')
    expect(textarea.attributes('id')).toBe('ta-inner')
    expect(textarea.classes()).toEqual(['sapMInputBaseInner', 'sapMTextAreaInner'])
    expect(textarea.element.value).toBe('Hello')
    expect(textarea.attributes()).toMatchObject({ rows: '4', cols: '32', wrap: 'Soft', placeholder: 'Type' })
    expect(textarea.attributes('type')).toBeUndefined()
    expect(textarea.attributes('role')).toBeUndefined()
    expect(textarea.attributes('name')).toBeUndefined()
    expect(textarea.attributes('aria-expanded')).toBeUndefined()
    expect(wrapper.get('#sap-ui-invisible-ta-counter').classes()).toEqual(['sapUiHiddenPlaceholder'])
  })

  it('applies height, read-only, disabled and value state classes', () => {
    const wrapper = mount(Ui5TextArea, { props: { id: 'ta', height: '8rem', editable: false, valueState: 'Error', valueStateText: 'Wrong' } })
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMTextAreaWithHeight', 'sapMInputBaseReadonly']))
    expect(wrapper.attributes('style')).toContain('height: 8rem')
    expect(wrapper.get('.sapMInputBaseContentWrapper').classes()).toEqual(expect.arrayContaining(['sapMInputBaseReadonlyWrapper']))
    expect(wrapper.get('textarea').attributes('readonly')).toBe('')
    // Like InputBase, the value state is only shown while the field is editable.
    expect(wrapper.get('textarea').attributes('aria-invalid')).toBeUndefined()
    const error = mount(Ui5TextArea, { props: { id: 'err', valueState: 'Error', valueStateText: 'Wrong' } })
    expect(error.get('.sapMInputBaseContentWrapper').classes()).toContain('sapMInputBaseContentWrapperError')
    expect(error.get('textarea').attributes('aria-invalid')).toBe('true')
    expect(error.get('#err-message-sr').text()).toBe('Wrong')
  })

  it('shows the exceeded-text counter, labels the textarea by it and drops the native limit', async () => {
    const wrapper = mount(Ui5TextArea, { props: { id: 'ta', value: 'abcdef', maxLength: 4, showExceededText: true } })
    const textarea = wrapper.get('textarea')
    expect(wrapper.classes()).toContain('sapMTextAreaWithCounter')
    expect(textarea.attributes('maxlength')).toBeUndefined()
    expect(textarea.attributes('aria-labelledby')).toBe('ta-counter')
    expect(wrapper.get('#ta-counter').text()).toBe('2 characters over limit')
    await textarea.setValue('abc')
    expect(wrapper.get('#ta-counter').text()).toBe('1 character remaining')
    await wrapper.setProps({ showExceededText: false })
    expect(textarea.attributes('maxlength')).toBe('4')
  })

  it('fires liveChange on input and on Escape revert, commits on change but not on Enter', async () => {
    const wrapper = mount(Ui5TextArea, { props: { value: 'start' }, attachTo: document.body })
    const textarea = wrapper.get('textarea')
    textarea.element.focus()
    textarea.element.value = 'typed'
    await textarea.trigger('input')
    expect(wrapper.emitted('liveChange')?.[0]).toEqual([{ value: 'typed', newValue: 'typed' }])
    expect(wrapper.emitted('update:value')).toBeUndefined()
    await textarea.trigger('keydown', { key: 'Enter' })
    expect(wrapper.emitted('change')).toBeUndefined()
    await textarea.trigger('keydown', { key: 'Escape' })
    expect(textarea.element.value).toBe('start')
    expect(wrapper.emitted('liveChange')?.at(-1)).toEqual([{ value: 'start', newValue: 'start' }])
    await textarea.setValue('final')
    await textarea.trigger('change')
    expect(wrapper.emitted('change')?.[0]?.[0]).toBe('final')
    expect(wrapper.emitted('update:value')?.at(-1)).toEqual(['final'])
    wrapper.unmount()
  })

  it('updates the value on each input with valueLiveUpdate', async () => {
    const wrapper = mount(Ui5TextArea, { props: { valueLiveUpdate: true } })
    const textarea = wrapper.get('textarea')
    textarea.element.value = 'live'
    await textarea.trigger('input')
    expect(wrapper.emitted('update:value')?.[0]).toEqual(['live'])
  })

  it('renders the growing mirror with the value and a trailing non-breaking space', async () => {
    const wrapper = mount(Ui5TextArea, { props: { id: 'ta', growing: true, cols: 30, value: 'a\nb' }, attachTo: document.body })
    await flushPromises()
    const mirror = wrapper.get('#ta-hidden')
    expect(mirror.classes()).toEqual(['sapMTextAreaMirror'])
    expect(mirror.element.textContent).toBe('a\nb ')
    expect(mirror.attributes('style')).toContain('width: 15rem')
    expect(wrapper.get('textarea').classes()).toContain('sapMTextAreaGrow')
    wrapper.unmount()
  })

  it('exposes the SAP TextArea API', async () => {
    const wrapper = mount(Ui5TextArea, { props: { value: 'abcdef', maxLength: 3, showExceededText: true } })
    const api = wrapper.vm as unknown as Ui5TextAreaPublicApi
    expect(api.isA('sap.m.TextArea')).toBe(true)
    expect(api.isA('sap.m.InputBase')).toBe(true)
    expect(api.getRows()).toBe(2)
    api.setRows(5)
    await wrapper.vm.$nextTick()
    expect(wrapper.get('textarea').attributes('rows')).toBe('5')
    api.setShowExceededText(false)
    await wrapper.vm.$nextTick()
    expect(api.getValue()).toBe('abc')
    expect(api.getShowExceededText()).toBe(false)
  })
})
