import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { ui5RadioButtonGroupMetadata } from '../../packages/ui5-vue/src/ui5RadioButtonGroup'
import Ui5RadioButtonGroup from '../../packages/ui5-vue/src/Ui5RadioButtonGroup.vue'

const buttons = [
  { id: 'delivery', text: 'Delivery' },
  { id: 'pickup', text: 'Pickup' },
  { id: 'courier', text: 'Courier' },
]

describe('ui5RadioButtonGroup', () => {
  it('renders a radiogroup and selects the default index', () => {
    const wrapper = mount(Ui5RadioButtonGroup, { props: { id: 'shipping', buttons } })
    expect(wrapper.attributes()).toMatchObject({ id: 'shipping', role: 'radiogroup' })
    expect(wrapper.findAll('.sapMRb')).toHaveLength(3)
    expect(wrapper.findAll('.sapMRb')[0]!.attributes('aria-checked')).toBe('true')
    expect(wrapper.findAll('.sapMRb')[0]!.attributes('tabindex')).toBe('0')
    expect(wrapper.findAll('.sapMRb')[1]!.attributes('tabindex')).toBe('-1')
  })

  it('updates selectedIndex and fires the SAP select event on user selection', async () => {
    const wrapper = mount(Ui5RadioButtonGroup, { props: { selectedIndex: 0, buttons } })
    await wrapper.findAll('.sapMRb')[2]!.trigger('click')
    expect(wrapper.emitted('update:selectedIndex')?.at(-1)).toEqual([2])
    expect(wrapper.emitted('select')?.at(-1)?.[0]).toMatchObject({ type: 'select', parameters: { selectedIndex: 2 } })
    expect(wrapper.findAll('.sapMRb')[2]!.attributes('aria-checked')).toBe('true')
  })

  it('renders UI5 column-major layout and preserves logical keyboard order', async () => {
    const wrapper = mount(Ui5RadioButtonGroup, { attachTo: document.body, props: { columns: 2, selectedIndex: 0, buttons } })
    const columns = wrapper.findAll('.sapMRbGCol')
    expect(columns).toHaveLength(2)
    expect(columns[0]!.findAll('.sapMRb').map(item => item.text())).toEqual(['Delivery', 'Courier'])
    expect(columns[1]!.findAll('.sapMRb').map(item => item.text())).toEqual(['Pickup'])
    const radios = () => wrapper.findAll('.sapMRb')
    await radios()[0]!.trigger('keydown', { key: 'ArrowRight' })
    expect(wrapper.emitted('update:selectedIndex')?.at(-1)).toEqual([1])
    expect(document.activeElement?.textContent).toBe('Pickup')
    wrapper.unmount()
  })

  it('navigates like ItemNavigation: cycling, column steps, skipping disabled buttons', async () => {
    const five = ['A', 'B', 'C', 'D', 'E'].map(text => ({ id: text, text, enabled: text !== 'B' }))
    const wrapper = mount(Ui5RadioButtonGroup, { attachTo: document.body, props: { columns: 2, buttons: five } })
    expect(wrapper.attributes('tabindex')).toBe('-1')
    expect(wrapper.get('#B').attributes('tabindex')).toBeUndefined()
    const press = async (key: string, init: KeyboardEventInit = {}) => {
      document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, ...init }))
      await wrapper.vm.$nextTick()
      return document.activeElement!.id
    }
    ;(wrapper.get('#A').element as HTMLElement).focus()
    expect([await press('ArrowDown'), await press('ArrowDown'), await press('ArrowRight'), await press('ArrowUp'), await press('ArrowUp'), await press('ArrowLeft')])
      .toEqual(['C', 'E', 'A', 'D', 'E', 'D'])
    expect(wrapper.emitted('select')?.map(([event]) => (event as { parameters: { selectedIndex: number } }).parameters.selectedIndex)).toEqual([2, 4, 0, 3, 4, 3])
    expect(await press('End', { ctrlKey: true })).toBe('E')
    expect(wrapper.emitted('select')).toHaveLength(6)
    wrapper.unmount()
  })

  it('moves focus without selecting when read-only, and renders the root accessibility state', async () => {
    const wrapper = mount(Ui5RadioButtonGroup, { attachTo: document.body, props: { buttons, editable: false, valueState: 'Error' } })
    expect(wrapper.attributes()).toMatchObject({ 'aria-readonly': 'true', 'tabindex': '-1' })
    expect(wrapper.findAll('.sapMRb').map(radio => radio.attributes('tabindex'))).toEqual(['0', '-1', '-1'])
    expect(wrapper.findAll('.sapMRb')[0]!.attributes('title')).toBe('Invalid entry')
    ;(wrapper.findAll('.sapMRb')[0]!.element as HTMLElement).focus()
    document.activeElement!.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }))
    await wrapper.vm.$nextTick()
    expect(document.activeElement?.textContent).toContain('Pickup')
    expect(wrapper.emitted('select')).toBeUndefined()
    expect(wrapper.findAll('.sapMRb').map(radio => radio.attributes('tabindex'))).toEqual(['-1', '0', '-1'])
    const disabled = mount(Ui5RadioButtonGroup, { props: { buttons, enabled: false } })
    expect(disabled.attributes('aria-disabled')).toBe('true')
    expect(disabled.attributes('tabindex')).toBeUndefined()
    wrapper.unmount()
  })

  it('propagates enabled, editable, value state and required accessibility', () => {
    const wrapper = mount(Ui5RadioButtonGroup, { props: { buttons, enabled: false, editable: false, valueState: 'Error', required: true } })
    expect(wrapper.attributes('aria-required')).toBe('true')
    for (const radio of wrapper.findAll('.sapMRb')) {
      expect(radio.classes()).toContain('sapMRbDis')
      expect(radio.attributes('aria-disabled')).toBe('true')
    }
  })

  it('implements selected-button and button aggregation helpers', () => {
    const wrapper = mount(Ui5RadioButtonGroup, { props: { buttons } })
    const api = wrapper.vm as any
    expect(api.getMetadata()).toBe(ui5RadioButtonGroupMetadata)
    expect(api.getMetadata().getName()).toBe('sap.m.RadioButtonGroup')
    expect(api.getSelectedButton()).toEqual(buttons[0])
    expect(api.getFormFormattedValue()).toBe('Delivery')
    api.insertButton({ id: 'walk', text: 'Walk' }, 1)
    expect(api.getSelectedIndex()).toBe(0)
    expect(api.indexOfButton('walk')).toBe(1)
    expect(api.removeButton('walk')).toEqual({ id: 'walk', text: 'Walk' })
    api.setSelectedButton('courier')
    expect(api.getSelectedIndex()).toBe(2)
    expect(api.getSelectedButton()).toEqual(buttons[2])
    expect(api.removeAllButtons()).toEqual(buttons)
    expect(api.getSelectedIndex()).toBe(-1)
  })
})
