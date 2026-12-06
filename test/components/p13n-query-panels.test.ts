import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import Ui5P13nGroupPanel from '../../packages/ui5-vue/src/Ui5P13nGroupPanel.vue'
import Ui5P13nQueryPanel from '../../packages/ui5-vue/src/Ui5P13nQueryPanel.vue'
import Ui5P13nSortPanel from '../../packages/ui5-vue/src/Ui5P13nSortPanel.vue'

const sortItems = [{ name: 'a', label: 'Alpha', sorted: true, descending: false }, { name: 'b', label: 'Beta' }, { name: 'c', label: 'Gamma' }]
const groupItems = [{ name: 'a', label: 'Alpha', grouped: true, showIfGrouped: true }, { name: 'b', label: 'Beta' }]

it('reacts to query kind and limit changes while retaining active criteria', async () => {
  const wrapper = mount(Ui5P13nQueryPanel, {
    props: {
      kind: 'sort',
      items: [...sortItems, { name: 'd', label: 'Delta', grouped: true }],
    },
  })
  const rows = () => wrapper.findAll('li.sapMCLI').map(row => row.get('input').element.value)
  try {
    expect(rows()).toEqual(['Alpha', ''])
    await wrapper.setProps({ kind: 'group' })
    expect(rows()).toEqual(['Delta', ''])
    await wrapper.setProps({ queryLimit: 1 })
    expect(rows()).toEqual(['Delta'])
    await wrapper.setProps({ queryLimit: 2 })
    expect(rows()).toEqual(['Delta', ''])
  }
  finally {
    wrapper.unmount()
  }
})

describe('sap.m.p13n.SortPanel', () => {
  it('renders a row per sorted item plus the empty row with the segmented order control', async () => {
    const wrapper = mount(Ui5P13nSortPanel, { props: { id: 's', items: sortItems } })
    await nextTick()
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMP13nQueryPanel', 'sapMP13nSortPanel']))
    const rows = wrapper.findAll('li.sapMCLI')
    expect(rows).toHaveLength(2)
    expect(rows[0]!.attributes()).toMatchObject({ 'aria-setsize': '2', 'aria-posinset': '1', 'draggable': 'true' })
    expect(rows[0]!.find('input').element.value).toBe('Alpha')
    expect(rows[0]!.find('input').attributes('placeholder')).toBe('Sort By')
    expect(rows[0]!.findAll('.sapMSegBBtn').map(button => button.attributes('title'))).toEqual(['Sort Ascending', 'Sort Descending'])
    expect(rows[0]!.get('.sapMSegBBtnSel').attributes('title')).toBe('Sort Ascending')
    expect(rows[1]!.find('input').element.value).toBe('')
    expect(rows[1]!.find('.sapMSegBBtnDis').exists()).toBe(true)
    expect(rows[1]!.attributes('draggable')).toBeUndefined()
  })

  it('removes a criterion with the remove button and keeps one empty row', async () => {
    const wrapper = mount(Ui5P13nSortPanel, { props: { id: 's', items: sortItems } })
    await nextTick()
    await wrapper.get('li.sapMCLI button[title="Remove Sort Criterion"]').trigger('click')
    await nextTick()
    expect(wrapper.findAll('li.sapMCLI')).toHaveLength(1)
    expect(wrapper.emitted('change')?.[0]?.[0]).toMatchObject({ reason: 'Remove' })
    const items = wrapper.emitted('update:items')?.at(-1)?.[0] as Array<{ name: string, sorted?: boolean }>
    expect(items.find(item => item.name === 'a')?.sorted).toBe(false)
  })
})

describe('sap.m.p13n.GroupPanel', () => {
  it('renders the group rows with the Group By placeholder and no order control', async () => {
    const wrapper = mount(Ui5P13nGroupPanel, { props: { id: 'g', items: groupItems } })
    await nextTick()
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMP13nQueryPanel', 'sapMP13nGroupPanel']))
    const rows = wrapper.findAll('li.sapMCLI')
    expect(rows).toHaveLength(2)
    expect(rows[0]!.find('input').attributes('placeholder')).toBe('Group By')
    expect(rows[0]!.find('.sapMSegB').exists()).toBe(false)
    expect(rows[0]!.find('button[title="Remove Group Criterion"]').exists()).toBe(true)
    expect(rows[1]!.find('button').exists()).toBe(false)
  })
})

describe('query panel drag reordering', () => {
  function dragEvent(type: string) {
    const event = new Event(type, { bubbles: true, cancelable: true }) as Event & { dataTransfer: unknown }
    event.dataTransfer = { effectAllowed: '', setData: () => {} }
    return event
  }
  const items = [{ name: 'a', label: 'Alpha', sorted: true }, { name: 'b', label: 'Beta', sorted: true }, { name: 'c', label: 'Gamma' }]

  it('moves a sorted row onto another row and fires Move', async () => {
    const wrapper = mount(Ui5P13nSortPanel, { props: { id: 's', items } })
    await nextTick()
    const rows = wrapper.findAll('li.sapMCLI')
    expect(rows.map(row => row.find('input').element.value)).toEqual(['Alpha', 'Beta', ''])
    rows[0]!.element.dispatchEvent(dragEvent('dragstart'))
    const over = dragEvent('dragover')
    rows[1]!.element.dispatchEvent(over)
    expect(over.defaultPrevented).toBe(true)
    rows[1]!.element.dispatchEvent(dragEvent('drop'))
    await nextTick()
    expect(wrapper.emitted('change')?.at(-1)?.[0]).toMatchObject({ reason: 'Move' })
    expect(wrapper.findAll('li.sapMCLI').map(row => row.find('input').element.value)).toEqual(['Beta', 'Alpha', ''])
  })

  it('does not drag the empty template row', async () => {
    const wrapper = mount(Ui5P13nSortPanel, { props: { id: 's', items } })
    await nextTick()
    const rows = wrapper.findAll('li.sapMCLI')
    rows[2]!.element.dispatchEvent(dragEvent('dragstart'))
    const over = dragEvent('dragover')
    rows[0]!.element.dispatchEvent(over)
    expect(over.defaultPrevented).toBe(false)
  })
})
