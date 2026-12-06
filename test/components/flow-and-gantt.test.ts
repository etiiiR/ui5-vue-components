import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5GanttChartWithTable from '../../packages/ui5-vue/src/Ui5GanttChartWithTable.vue'
import Ui5NetworkGraph from '../../packages/ui5-vue/src/Ui5NetworkGraph.vue'
import Ui5ProcessFlow from '../../packages/ui5-vue/src/Ui5ProcessFlow.vue'

describe('flow and planning controls', () => {
  it('connects visible network nodes and emits the selected nodes', async () => {
    const nodes = [{ key: 'source', title: 'Source' }, { key: 'target', title: 'Target' }]
    const wrapper = mount(Ui5NetworkGraph, { props: { nodes, lines: [{ from: 'source', to: 'target', labelName: 'Feeds' }] } })
    expect(wrapper.findAll('.ui5-flow-diagram__edges > path')).toHaveLength(1)
    const buttons = wrapper.findAll('.ui5-flow-diagram__node')
    await buttons[0]!.trigger('click')
    await buttons[1]!.trigger('click', { ctrlKey: true })
    expect(wrapper.emitted('selectionChange')?.at(-1)).toEqual([{ items: nodes }])
    wrapper.vm.zoom(1.5)
    expect(wrapper.vm.getZoom()).toBe(1.5)
    await wrapper.setProps({ orientation: 'TopBottom' })
    expect(Number.parseFloat((buttons[1]!.element as HTMLElement).style.top)).toBeGreaterThan(Number.parseFloat((buttons[0]!.element as HTMLElement).style.top))
  })

  it('uses ordered process lanes and fires node, lane, and connection interactions', async () => {
    const lanes = [{ laneId: 'end', text: 'End', position: 2 }, { laneId: 'start', text: 'Start', position: 1 }]
    const first = { nodeId: 'a', laneId: 'start', title: 'Receive', children: [{ nodeId: 'b', label: 'Accepted' }] }
    const second = { nodeId: 'b', laneId: 'end', title: 'Send', isTitleClickable: true }
    const wrapper = mount(Ui5ProcessFlow, { props: { lanes, nodes: [first, second], showLabels: true } })
    expect(wrapper.findAll('.ui5-flow-diagram__header').map(node => node.text())).toEqual(['Start', 'End'])
    await wrapper.get('.ui5-flow-diagram__header').trigger('click')
    await wrapper.findAll('.ui5-flow-diagram__node')[1]!.trigger('click')
    await wrapper.get('.ui5-flow-diagram__label').trigger('click')
    expect(wrapper.emitted('headerPress')).toEqual([[lanes[1]]])
    expect(wrapper.emitted('nodeTitlePress')).toEqual([[second]])
    expect(wrapper.emitted('labelPress')).toEqual([[{ from: 'a', to: 'b', label: 'Accepted' }]])
  })

  it('keeps the Gantt rows, shapes, and relationships in sync when a parent collapses', async () => {
    const shape = { id: 'a', title: 'Intake', startTime: '2026-12-07', endTime: '2026-12-09' }
    const wrapper = mount(Ui5GanttChartWithTable, {
      props: {
        rows: [
          { id: 'a-row', title: 'Receive', shapes: [shape] },
          { id: 'parent', title: 'Fulfil', children: [{ id: 'b-row', title: 'Ship', shapes: [{ id: 'b', title: 'Delivery', startTime: '2026-12-09', endTime: '2026-12-12' }] }] },
        ],
        relationships: [{ predecessor: 'a', successor: 'b' }],
      },
    })
    const shapes = () => wrapper.findAll('.ui5-gantt__shape')
    expect(shapes().map(item => item.text())).toEqual(['Intake', 'Delivery'])
    expect(wrapper.findAll('.ui5-gantt__lines path')).toHaveLength(1)
    await shapes()[0]!.trigger('click')
    expect(wrapper.vm.getSelectedShapeIds()).toEqual(['a'])
    await wrapper.get('[aria-label="Collapse Fulfil"]').trigger('click')
    expect(shapes().map(item => item.text())).toEqual(['Intake'])
    expect(wrapper.find('.ui5-gantt__lines path').exists()).toBe(false)
  })
})
