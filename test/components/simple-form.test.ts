import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h, nextTick } from 'vue'
import Ui5Input from '../../packages/ui5-vue/src/Ui5Input.vue'
import Ui5Label from '../../packages/ui5-vue/src/Ui5Label.vue'
import Ui5SimpleForm from '../../packages/ui5-vue/src/Ui5SimpleForm.vue'
import Ui5Text from '../../packages/ui5-vue/src/Ui5Text.vue'
import Ui5Title from '../../packages/ui5-vue/src/Ui5Title.vue'

describe('sap.ui.layout.form.SimpleForm', () => {
  it('turns each title into a group and each label into a field row', () => {
    const wrapper = mount(Ui5SimpleForm, {
      props: { id: 'delivery', editable: true },
      slots: {
        default: () => [
          h(Ui5Title, { text: 'Contact' }),
          h(Ui5Label, { text: 'Name' }),
          h(Ui5Input, { id: 'name', value: 'Lina' }),
          h(Ui5Title, { text: 'Delivery' }),
          h(Ui5Label, { text: 'Address' }),
          h(Ui5Input, { id: 'street', value: 'Main St' }),
          h(Ui5Input, { id: 'house-number', value: '12' }),
        ],
      },
    })

    expect(wrapper.get('#delivery--group-0--Grid').findAll('input')).toHaveLength(1)
    expect(wrapper.get('#delivery--group-1--Grid').findAll('input')).toHaveLength(2)
    expect(wrapper.get('#delivery--group-1--Grid').text()).toContain('Address')
  })

  it('supports inserting and removing content through a ref', async () => {
    const wrapper = mount(Ui5SimpleForm)
    const field = h(Ui5Text, { id: 'city', text: 'Zurich' })
    wrapper.vm.addContent(h(Ui5Label, { text: 'City' })).addContent(field)
    await nextTick()
    expect(wrapper.get('#city').text()).toBe('Zurich')
    expect(wrapper.vm.removeContent('city')).toBe(field)
    await nextTick()
    expect(wrapper.find('#city').exists()).toBe(false)
    expect(wrapper.vm.removeAllContent()).toHaveLength(1)
  })
})
