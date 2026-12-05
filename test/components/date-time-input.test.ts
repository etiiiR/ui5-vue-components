import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5DatePicker from '../../packages/ui5-vue/src/Ui5DatePicker.vue'
import Ui5DateTimeInput from '../../packages/ui5-vue/src/Ui5DateTimeInput.vue'
import Ui5DateTimePicker from '../../packages/ui5-vue/src/Ui5DateTimePicker.vue'
import Ui5TimePicker from '../../packages/ui5-vue/src/Ui5TimePicker.vue'

describe('sap.m.DateTimeInput', () => {
  it('wraps the picker of its type in div.sapMDTI with width 100%', () => {
    for (const [type, picker] of [['Date', Ui5DatePicker], ['Time', Ui5TimePicker], ['DateTime', Ui5DateTimePicker]] as const) {
      const wrapper = mount(Ui5DateTimeInput, { props: { type, dateValue: new Date(2026, 10, 25, 14, 30) } })
      expect(wrapper.classes()).toContain('sapMDTI')
      expect(wrapper.attributes('style')).toContain('width: 100%')
      expect(wrapper.findComponent(picker).exists()).toBe(true)
    }
  })

  it('passes the date value to the picker input and relays updates', async () => {
    const wrapper = mount(Ui5DateTimeInput, { props: { type: 'Date', dateValue: new Date(2026, 10, 25) } })
    expect(wrapper.get('input').element.value).toContain('2026')
    await wrapper.getComponent(Ui5DatePicker).vm.$emit('update:modelValue', 'x')
    expect(wrapper.emitted('update:value')?.[0]).toEqual(['x'])
  })
})
