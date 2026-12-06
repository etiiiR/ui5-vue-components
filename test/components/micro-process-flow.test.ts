import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import Ui5MicroProcessFlow from '../../packages/ui5-vue/src/Ui5MicroProcessFlow.vue'
import Ui5MicroProcessFlowItem from '../../packages/ui5-vue/src/Ui5MicroProcessFlowItem.vue'

describe('sap.suite.ui.commons.MicroProcessFlow', () => {
  it('preserves document order and exposes each step action', async () => {
    const press = vi.fn()
    const wrapper = mount(Ui5MicroProcessFlow, {
      props: { ariaLabel: 'Delivery status', renderType: 'Scrolling' },
      slots: {
        default: () => [
          h(Ui5MicroProcessFlowItem, { itemKey: 'received', title: 'Received', state: 'Success', onPress: press }),
          h(Ui5MicroProcessFlowItem, { title: 'Checking', state: 'Warning', showIntermediary: true }),
          h(Ui5MicroProcessFlowItem, { title: 'Sent', showSeparator: false }),
        ],
      },
    })

    expect(wrapper.attributes('aria-label')).toBe('Delivery status')
    expect(wrapper.classes()).toContain('ui5-micro-process-flow--Scrolling')
    expect(wrapper.findAll('li').map(item => item.text())).toEqual(['Received', 'Checking', 'Sent'])
    expect(wrapper.findAll('.ui5-micro-process-flow-item__separator')).toHaveLength(2)
    expect(wrapper.findAll('.ui5-micro-process-flow-item__intermediary')).toHaveLength(1)
    await wrapper.get('button').trigger('click')
    expect(press.mock.calls[0]?.[0].getParameter('item')).toMatchObject({ itemKey: 'received', state: 'Success' })
  })
})
