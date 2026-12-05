import { flushPromises, mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import MdcFieldRecipesSample from '../../src/samples/MdcFieldRecipesSample.vue'

it('validates quantity with the OData type and commits an accepted edit', async () => {
  const wrapper = mount(MdcFieldRecipesSample, { props: { example: 'validation' } })
  try {
    await flushPromises()
    const input = wrapper.get('input')
    expect(input.element.value).toBe('12')
    await input.setValue('abc')
    await input.trigger('keydown', { key: 'Enter' })
    await flushPromises()
    expect(wrapper.get('input').attributes('aria-invalid')).toBe('true')
    expect(wrapper.get('[role="status"]').text()).toContain('Saved quantity: 12')
    await wrapper.get('input').setValue('24')
    await wrapper.get('input').trigger('keydown', { key: 'Enter' })
    await flushPromises()
    expect(wrapper.get('[role="status"]').text()).toContain('Saved quantity: 24')
  }
  finally {
    wrapper.unmount()
  }
})

it('emits the configured filter operator with the entered value', async () => {
  const wrapper = mount(MdcFieldRecipesSample, { props: { example: 'filter' } })
  try {
    const input = wrapper.get('input')
    await input.setValue('West')
    await input.trigger('keydown', { key: 'Enter' })
    expect(JSON.parse(wrapper.get('output').text())).toEqual({ operator: 'Contains', values: ['West'] })
  }
  finally {
    wrapper.unmount()
  }
})

it('reports delegate errors, restores focus and removes a region token', async () => {
  const wrapper = mount(MdcFieldRecipesSample, {
    props: { example: 'valueHelp' },
    attachTo: document.body,
    global: { stubs: { teleport: true } },
  })
  try {
    const field = wrapper.get('input')
    field.element.focus()
    await field.trigger('keydown', { key: 'F4' })
    await flushPromises()
    const search = wrapper.get('input[role="searchbox"]')
    await search.setValue('error')
    await vi.waitFor(() => expect(wrapper.text()).toContain('temporarily unavailable'))
    await wrapper.get('input[role="searchbox"]').setValue('Germany')
    await vi.waitFor(() => expect(wrapper.text()).toContain('Germany'))
    const cancel = wrapper.findAll('button').find(button => button.text() === 'Cancel')!
    await cancel.trigger('click')
    await vi.waitFor(() => expect(document.activeElement).toBe(field.element))
    expect(wrapper.text()).toContain('Switzerland')
    const token = wrapper.get('.sapMTokenIcon')
    await token.trigger('click')
    await flushPromises()
    expect(wrapper.find('.sapMToken').exists()).toBe(false)
  }
  finally {
    wrapper.unmount()
  }
})
