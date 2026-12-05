import { flushPromises, mount } from '@vue/test-utils'
import { expect, it } from 'vitest'
import ODataBatchGroupSample from '../../src/samples/ODataBatchGroupSample.vue'

it('rolls back the rejected quantity change set and commits the other group independently', async () => {
  const wrapper = mount(ODataBatchGroupSample)
  const group = (index: number) => wrapper.findAll('fieldset')[index]!
  function button(index: number, text: string) {
    return group(index).findAll('button').find(button => button.text() === text)!
  }
  try {
    await flushPromises()
    expect(wrapper.text()).toContain('Line 1: quantity 3')
    await button(0, 'Queue quantities').trigger('click')
    await button(1, 'Queue note').trigger('click')
    expect(button(0, 'Submit changes').attributes('disabled')).toBeUndefined()
    expect(button(1, 'Submit changes').attributes('disabled')).toBeUndefined()

    await button(0, 'Submit changes').trigger('click')
    await flushPromises()
    expect(group(0).get('[role="status"]').text()).toContain('Quantity must be at least 1.')
    expect(group(0).get('[role="status"]').text()).toContain('Neither quantity was saved.')
    expect(wrapper.text()).toContain('Line 1: quantity 3, Loading dock')

    await button(1, 'Submit changes').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Line 1: quantity 3, Ring the bell')

    await group(0).findAll('input')[1]!.setValue('4')
    await button(0, 'Queue quantities').trigger('click')
    await button(0, 'Submit changes').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Line 1: quantity 8, Ring the bell')
    expect(wrapper.text()).toContain('Line 2: quantity 4')
  }
  finally {
    wrapper.unmount()
  }
})
