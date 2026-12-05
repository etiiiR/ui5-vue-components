import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5RadioButton from '../../packages/ui5-vue/src/Ui5RadioButton.vue'

describe('ui5RadioButton', () => {
  it('renders named group, checked state, label and radio semantics', () => {
    const wrapper = mount(Ui5RadioButton, { props: { id: 'delivery', text: 'Delivery', groupName: 'shipping', selected: true } })
    expect((wrapper.find('input[type="radio"]').element as HTMLInputElement).checked).toBe(true)
    expect(wrapper.find('input').attributes('name')).toBe('shipping')
    expect(wrapper.find('.sapMRbBLabel').attributes('id')).toBe('delivery-label')
    expect(wrapper.attributes('role')).toBe('radio')
    expect(wrapper.attributes('aria-checked')).toBe('true')
  })

  it('updates v-model and emits SAP select parameters on native selection', async () => {
    const wrapper = mount(Ui5RadioButton, { props: { selected: false, text: 'Yes' } })
    await wrapper.trigger('click')
    expect(wrapper.emitted('update:selected')?.[0]).toEqual([true])
    expect(wrapper.emitted('select')?.[0]?.[0]).toMatchObject({ type: 'select', parameters: { selected: true } })
  })

  it('deselects group members and emits select(false) for the previous selection', async () => {
    const first = mount(Ui5RadioButton, { attachTo: document.body, props: { id: 'group-first', groupName: 'group', selected: true, text: 'First' } })
    const second = mount(Ui5RadioButton, { attachTo: document.body, props: { id: 'group-second', groupName: 'group', text: 'Second' } })
    await second.trigger('click')
    expect(first.find('input').element).toHaveProperty('checked', false)
    expect(first.emitted('update:selected')?.at(-1)).toEqual([false])
    expect(first.emitted('select')?.at(-1)?.[0]).toMatchObject({ parameters: { selected: false } })
    expect(second.emitted('update:selected')?.[0]).toEqual([true])
    first.unmount()
    second.unmount()
  })

  it('moves to and selects the adjacent enabled group member by arrow key', async () => {
    const first = mount(Ui5RadioButton, { attachTo: document.body, props: { id: 'keyboard-first', groupName: 'keyboard', selected: true } })
    const second = mount(Ui5RadioButton, { attachTo: document.body, props: { id: 'keyboard-second', groupName: 'keyboard' } })
    await first.find('input').trigger('keydown', { key: 'ArrowRight' })
    expect(document.activeElement).toBe(second.element)
    expect(second.emitted('update:selected')?.[0]).toEqual([true])
    first.unmount()
    second.unmount()
  })

  it('reflects disabled, read-only and value-state presentation', () => {
    const wrapper = mount(Ui5RadioButton, { props: { enabled: false, editable: false } })
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMRbDis']))
    expect(wrapper.find('input').element.disabled).toBe(true)
    const errorWrapper = mount(Ui5RadioButton, { props: { valueState: 'Error' } })
    expect(errorWrapper.classes()).toContain('sapMRbErr')
  })

  it('renders the RadioButtonRenderer markup with the label control and value-state tooltip', () => {
    const wrapper = mount(Ui5RadioButton, { props: { id: 'rb', text: 'Yes', valueState: 'Warning', tooltip: 'Hint' } })
    expect(wrapper.classes()).toEqual(['sapMRb', 'sapMRbWarn', 'sapMRbHasLabel'])
    expect(wrapper.attributes()).toMatchObject({ 'title': 'Hint - Warning issued', 'aria-labelledby': 'rb-label', 'aria-describedby': 'rb-Descr', 'tabindex': '0' })
    expect(wrapper.get('.sapMRbB').classes()).toEqual(['sapMRbB', 'sapMRbHoverable'])
    expect(wrapper.get('svg').attributes()).toMatchObject({ role: 'presentation', class: 'sapMRbSvg' })
    expect(wrapper.get('#rb-Button').classes()).toEqual(['sapMRbBOut'])
    expect(wrapper.get('#rb-label').classes()).toEqual(expect.arrayContaining(['sapMLabel', 'sapMRbBLabel']))
    expect(wrapper.get('#rb-Descr').text()).toBe('Hint - Warning issued')
    const readOnly = mount(Ui5RadioButton, { props: { id: 'ro', editable: false, valueState: 'Error' } })
    expect(readOnly.classes()).toEqual(['sapMRb', 'sapMRbRo'])
    expect(readOnly.get('input').attributes('readonly')).toBe('')
    expect(readOnly.get('.sapMRbB').classes()).toEqual(['sapMRbB'])
    expect(readOnly.attributes('aria-labelledby')).toBe('ro-label')
  })

  it('supports focus through its public API', () => {
    const wrapper = mount(Ui5RadioButton, { attachTo: document.body })
    const api = wrapper.vm as unknown as { focus: () => void }
    api.focus()
    expect(document.activeElement).toBe(wrapper.element)
  })
})
