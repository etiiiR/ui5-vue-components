import { flushPromises, mount } from '@vue/test-utils'
import { expect, it } from 'vitest'
import ODataConflictSample from '../../src/samples/ODataConflictSample.vue'

it('preserves an unsaved note and a concurrent priority when retrying an OData 412 response', async () => {
  const wrapper = mount(ODataConflictSample)
  const button = (text: string) => wrapper.findAll('button').find(button => button.text() === text)!
  try {
    await flushPromises()
    await wrapper.get('input').setValue('Leave at loading dock')
    await button('Save in second editor').trigger('click')
    await flushPromises()
    await button('Save my note').trigger('click')
    await flushPromises()
    expect(wrapper.get('[role="status"]').text()).toContain('412 Precondition Failed')
    expect(wrapper.get('input').element.value).toBe('Leave at loading dock')
    expect(button('Save my note').attributes('disabled')).toBeDefined()

    await button('Refresh server version').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Server priority: Expedited. Version: W/"2".')
    expect(wrapper.get('input').element.value).toBe('Leave at loading dock')
    await button('Save my note').trigger('click')
    await flushPromises()
    expect(wrapper.text()).toContain('Server priority: Expedited. Version: W/"3".')
    expect(wrapper.get('[role="status"]').text()).toContain('Your note was saved.')
  }
  finally {
    wrapper.unmount()
  }
})
