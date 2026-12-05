import { flushPromises, mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import Ui5CheckBox from '../../packages/ui5-vue/src/Ui5CheckBox.vue'
import LegacyPersonalizationSample from '../../src/samples/LegacyPersonalizationSample.vue'

it('applies, discards and restores legacy personalization settings', async () => {
  const wrapper = mount(LegacyPersonalizationSample, { attachTo: document.body, global: { stubs: { teleport: true } } })
  function button(text: string) {
    const all = wrapper.findAll('button')
    const match = all.find(button => button.text() === text || button.text() === `${text}Default Action`)
    if (!match)
      throw new Error(`Missing "${text}" in ${all.map(button => button.text()).join(', ')}`)
    return match
  }
  const columns = () => (JSON.parse(wrapper.get('pre').text()) as { columns: Array<{ columnKey: string, visible: boolean }> }).columns
  const statusColumn = () => columns().find(column => column.columnKey === 'status')
  async function edit() {
    await button('Personalize orders').trigger('click')
    await flushPromises()
    return wrapper.findAllComponents(Ui5CheckBox).find(checkbox => checkbox.props('text') === 'Status')!
  }
  try {
    const status = await edit()
    await status.trigger('click')
    await button('OK').trigger('click')
    await vi.waitFor(() => expect(statusColumn()?.visible).toBe(true))

    const draft = await edit()
    await draft.trigger('click')
    await button('Cancel').trigger('click')
    expect(wrapper.get('[role="status"]').text()).toContain('Changes discarded')
    expect(statusColumn()?.visible).toBe(true)

    await button('Use defaults').trigger('click')
    expect(statusColumn()?.visible).toBe(false)
    await button('Restore saved preferences').trigger('click')
    expect(statusColumn()?.visible).toBe(true)
    expect(wrapper.get('pre').text()).toContain('GroupAscending')
  }
  finally {
    wrapper.unmount()
  }
})
