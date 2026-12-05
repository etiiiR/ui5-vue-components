import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import Ui5ColumnMenu from '../../packages/ui5-vue/src/Ui5ColumnMenu.vue'

describe('column menu QuickTotal', () => {
  it('toggles eligible measures independently by keyboard and refreshes totals when reopened for another column', async () => {
    const anchor = document.createElement('button')
    document.body.append(anchor)

    const wrapper = mount(Ui5ColumnMenu, {
      attachTo: document.body,
      props: {
        id: 'totals-menu',
        quickTotalItems: [
          { key: 'net', label: 'Net amount', totaled: true },
          { key: 'tax', label: 'Tax amount' },
        ],
      },
      global: { stubs: { teleport: true } },
    })
    try {
      wrapper.vm.openBy(anchor)
      await flushPromises()
      const net = wrapper.get('#totals-menu-total-net')
      const tax = wrapper.get('#totals-menu-total-tax')
      expect(net.attributes('aria-checked')).toBe('true')
      expect(tax.attributes('aria-labelledby')).toContain('totals-menu-total-tax-label')
      await tax.trigger('keydown', { key: 'Enter' })
      await flushPromises()
      expect(wrapper.get('#totals-menu-total-tax').attributes('aria-checked')).toBe('true')
      expect(net.attributes('aria-checked')).toBe('true')
      expect(wrapper.emitted('total')).toEqual([[{ key: 'tax', totaled: true }]])

      wrapper.vm.close()
      await vi.waitFor(() => expect(wrapper.emitted('afterClose')).toHaveLength(1))
      await wrapper.setProps({ quickTotalItems: [{ key: 'units', label: 'Units' }] })
      wrapper.vm.openBy(anchor)
      await flushPromises()
      expect(wrapper.find('#totals-menu-total-tax').exists()).toBe(false)
      expect(wrapper.get('#totals-menu-total-units').attributes('aria-checked')).toBe('false')
    }
    finally {
      wrapper.unmount()
      anchor.remove()
    }
  })
})
