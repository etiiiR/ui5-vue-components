import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5Token from '../../packages/ui5-vue/src/Ui5Token.vue'

describe('sap.m.Token', () => {
  it('renders the SAP token role, text, delete icon, and default properties', () => {
    const wrapper = mount(Ui5Token, { props: { tokenKey: 'HW', text: 'Hardware' } })
    const token = wrapper.get('[role="option"]')

    expect(token.classes()).toContain('sapMToken')
    expect(token.attributes()).toMatchObject({
      'tabindex': '-1',
      'aria-selected': 'false',
    })
    expect(token.get('.sapMTokenText').text()).toBe('Hardware')
    expect(token.get('.sapMTokenIcon').attributes('data-sap-ui-icon-content')?.codePointAt(0)).toBe(0xE03E)
    expect((wrapper.vm as any).getKey()).toBe('HW')
    expect((wrapper.vm as any).getEditable()).toBe(true)
  })

  it('toggles selection on press and emits press/select/deselect in SAP order', async () => {
    const wrapper = mount(Ui5Token, { props: { text: 'Hardware' } })

    await wrapper.get('.sapMToken').trigger('click')
    expect(wrapper.emitted('update:selected')).toEqual([[true]])
    expect(wrapper.emitted('press')).toHaveLength(1)
    expect(wrapper.emitted('select')).toHaveLength(1)

    await wrapper.setProps({ selected: true })
    await wrapper.get('.sapMToken').trigger('keydown', { key: ' ' })
    expect(wrapper.emitted('update:selected')?.at(-1)).toEqual([false])
    expect(wrapper.emitted('press')).toHaveLength(2)
    expect(wrapper.emitted('deselect')).toHaveLength(1)
  })

  it('fires token delete from the icon press without selecting the token', async () => {
    const wrapper = mount(Ui5Token, { props: { tokenKey: 'HW', text: 'Hardware' } })
    const api = wrapper.vm as any

    await wrapper.get('.sapMTokenIcon').trigger('click')
    expect(wrapper.emitted('delete')?.[0]?.[0]).toMatchObject({ token: api, byKeyboard: false, backspace: false })
    expect(wrapper.emitted('select')).toBeUndefined()
    // SAP's delete icon is not focusable; keyboard deletion is owned by the Tokenizer.
    expect(wrapper.get('.sapMTokenIcon').attributes('tabindex')).toBeUndefined()
  })

  it('matches read-only parent state, truncation, direction, set position, and associations', () => {
    const wrapper = mount(Ui5Token, {
      props: {
        text: 'Hardware',
        editableParent: false,
        truncated: true,
        textDirection: 'RTL',
        posinset: 2,
        setsize: 4,
        ariaDescribedBy: ['token-help'],
        ariaLabelledBy: 'category-label',
      },
    })
    const token = wrapper.get('.sapMToken')

    expect(token.classes()).toEqual(expect.arrayContaining(['sapMTokenReadOnly', 'sapMTokenTruncated']))
    expect(token.attributes()).toMatchObject({
      'aria-posinset': '2',
      'aria-setsize': '4',
      'aria-labelledby': 'category-label',
    })
    expect(token.attributes('aria-describedby')).toContain('token-help')
    expect(token.find('.sapMTokenIcon').exists()).toBe(true)
    expect(token.get('.sapMTokenText').attributes('dir')).toBe('rtl')
  })

  it('exposes chainable SAP property accessors and the focus DOM reference', () => {
    const wrapper = mount(Ui5Token, { props: { id: 'category-token', text: 'Hardware' } })
    const api = wrapper.vm as any

    expect(api.getId()).toBe('category-token')
    expect(api.getFocusDomRef()).toBe(wrapper.element)
    expect(api.setText('Software')).toHaveProperty('getText')
    expect(api.setKey('SW')).toHaveProperty('getKey')
    expect(api.setSelected(true)).toHaveProperty('getSelected')
    expect(wrapper.emitted('update:text')).toEqual([['Software']])
    expect(wrapper.emitted('update:key')).toEqual([['SW']])
    expect(wrapper.emitted('update:selected')).toEqual([[true]])
  })

  it('renders the delete icon from token editability and gates deletion by parent state', async () => {
    const readOnly = mount(Ui5Token, { props: { editable: false } })
    expect(readOnly.find('.sapMTokenIcon').exists()).toBe(false)

    const parentReadOnly = mount(Ui5Token, { props: { editableParent: false } })
    expect(parentReadOnly.find('.sapMTokenIcon').exists()).toBe(true)
    await parentReadOnly.get('.sapMTokenIcon').trigger('click')
    expect(parentReadOnly.emitted('delete')).toBeUndefined()
  })
})
