import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { nextTick } from 'vue'
import Ui5P13nSelectionPanel from '../../packages/ui5-vue/src/Ui5P13nSelectionPanel.vue'

const items = [{ name: 'a', label: 'Alpha', visible: true }, { name: 'b', label: 'Beta', visible: false }, { name: 'c', label: 'Gamma', visible: true }]

describe('sap.m.p13n.SelectionPanel', () => {
  it('renders the panel root and a multi-select table of the fields with draggable rows', async () => {
    const wrapper = mount(Ui5P13nSelectionPanel, { props: { id: 'p', items } })
    await nextTick()
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMSelectionPanel', 'SelectionPanelHover']))
    expect(wrapper.attributes('role')).toBe('tabpanel')
    expect(wrapper.findAll('tbody tr.sapMListTblRow')).toHaveLength(3)
    expect(wrapper.findAll('tbody tr.sapMListTblRow').every(row => row.attributes('draggable') === 'true')).toBe(true)
    expect(wrapper.findAll('tbody .sapMLIBSelectM')).toHaveLength(3)
    expect(wrapper.get('thead .sapMListTblHeaderCell').text()).toBe('Field')
    expect(wrapper.findAll('tbody tr').map(row => row.attributes('aria-selected'))).toEqual(['true', 'false', 'true'])
  })

  it('fires change Add when a row is selected and exposes the selected fields', async () => {
    const wrapper = mount(Ui5P13nSelectionPanel, { props: { id: 'p', items } })
    await nextTick()
    await wrapper.findAll('tbody .sapMLIBSelectM .sapMCbBg')[1]!.trigger('click')
    await nextTick()
    const event = wrapper.emitted('change')?.[0]?.[0] as { reason: string, item: { name: string } }
    expect(event.reason).toBe('Add')
    expect(event.item.name).toBe('b')
    const api = wrapper.vm as unknown as { getSelectedFields: () => string[] }
    expect(api.getSelectedFields()).toEqual(['a', 'b', 'c'])
  })

  it('has no draggable rows without enableReorder', async () => {
    const wrapper = mount(Ui5P13nSelectionPanel, { props: { id: 'p', items, enableReorder: false } })
    await nextTick()
    expect(wrapper.find('tbody tr.sapMListTblRow').attributes('draggable')).toBeUndefined()
  })
})

describe('sap.m.p13n.SelectionPanel header', () => {
  it('shows the count in the field column and the active column header', async () => {
    const wrapper = mount(Ui5P13nSelectionPanel, { props: { id: 'p', items, enableCount: true, activeColumn: 'Active', showHeader: true } })
    await nextTick()
    expect(wrapper.findAll('thead .sapMListTblHeaderCell').map(cell => cell.text())).toEqual(['Field (2/3)', 'Active'])
  })

  it('renders the toolbar with the search field and the unselected switch, and filters the rows', async () => {
    const wrapper = mount(Ui5P13nSelectionPanel, { props: { id: 'p', items, showHeader: true } })
    await nextTick()
    expect(wrapper.find('.sapMListHdrTBar').exists()).toBe(true)
    expect(wrapper.get('.sapMSelectionPanelFilters').text()).toContain('Hide (All) Unselected')
    expect(wrapper.find('.sapMListHdrTBar input[type="search"]').exists()).toBe(true)
    const input = wrapper.get('.sapMListHdrTBar input[type="search"]')
    await input.setValue('gam')
    await input.trigger('input')
    await nextTick()
    expect(wrapper.findAll('tbody tr.sapMListTblRow').map(row => row.text())).toEqual(['Gamma'])
  })

  it('hides unselected rows with the switch', async () => {
    const wrapper = mount(Ui5P13nSelectionPanel, { props: { id: 'p', items, showHeader: true } })
    await nextTick()
    await wrapper.get('.sapMSwtCont').trigger('click')
    await nextTick()
    expect(wrapper.findAll('tbody tr.sapMListTblRow').map(row => row.text())).toEqual(['Alpha', 'Gamma'])
  })

  it('has no toolbar without showHeader', async () => {
    const wrapper = mount(Ui5P13nSelectionPanel, { props: { id: 'p', items } })
    await nextTick()
    expect(wrapper.find('.sapMListHdrTBar').exists()).toBe(false)
  })
})

describe('sap.m.p13n.SelectionPanel drag reordering', () => {
  function dragEvent(type: string) {
    const event = new Event(type, { bubbles: true, cancelable: true }) as Event & { dataTransfer: unknown }
    event.dataTransfer = { effectAllowed: '', setData: () => {} }
    return event
  }

  it('moves a row to the row it is dropped on and fires Move', async () => {
    const wrapper = mount(Ui5P13nSelectionPanel, { props: { id: 'p', items } })
    await nextTick()
    const rows = wrapper.findAll('tbody tr.sapMListTblRow')
    rows[0]!.element.dispatchEvent(dragEvent('dragstart'))
    const over = dragEvent('dragover')
    rows[2]!.element.dispatchEvent(over)
    expect(over.defaultPrevented).toBe(true)
    rows[2]!.element.dispatchEvent(dragEvent('drop'))
    await nextTick()
    expect(wrapper.emitted('change')?.at(-1)?.[0]).toMatchObject({ reason: 'Move' })
    expect(wrapper.findAll('tbody tr.sapMListTblRow').map(row => row.text())).toEqual(['Beta', 'Gamma', 'Alpha'])
  })

  it('ignores drops without a drag start and when reordering is disabled', async () => {
    const wrapper = mount(Ui5P13nSelectionPanel, { props: { id: 'p', items, enableReorder: false } })
    await nextTick()
    const rows = wrapper.findAll('tbody tr.sapMListTblRow')
    rows[0]!.element.dispatchEvent(dragEvent('dragstart'))
    const over = dragEvent('dragover')
    rows[2]!.element.dispatchEvent(over)
    expect(over.defaultPrevented).toBe(false)
    rows[2]!.element.dispatchEvent(dragEvent('drop'))
    await nextTick()
    expect(wrapper.emitted('change')).toBeUndefined()
  })
})

describe('sap.m.p13n.SelectionPanel move buttons', () => {
  it('has no move buttons by default', async () => {
    const wrapper = mount(Ui5P13nSelectionPanel, { props: { id: 'p', items, showHeader: true } })
    await nextTick()
    expect(wrapper.find('#p-moveUp').exists()).toBe(false)
  })

  it('moves the clicked row up, down, to the top and to the bottom', async () => {
    const wrapper = mount(Ui5P13nSelectionPanel, { props: { id: 'p', items, showHeader: true, showMoveButtons: true } })
    await nextTick()
    const order = () => wrapper.findAll('tbody tr.sapMListTblRow').map(row => row.text())
    expect(wrapper.get('#p-moveUp').attributes('disabled')).toBeDefined()
    await wrapper.findAll('tbody tr.sapMListTblRow')[1]!.trigger('click')
    await nextTick()
    await wrapper.get('#p-moveUp').trigger('click')
    await nextTick()
    expect(order()).toEqual(['Beta', 'Alpha', 'Gamma'])
    await wrapper.get('#p-moveBottom').trigger('click')
    await nextTick()
    expect(order()).toEqual(['Alpha', 'Gamma', 'Beta'])
    await wrapper.get('#p-moveTop').trigger('click')
    await nextTick()
    expect(order()).toEqual(['Beta', 'Alpha', 'Gamma'])
    await wrapper.get('#p-moveDown').trigger('click')
    await nextTick()
    expect(order()).toEqual(['Alpha', 'Beta', 'Gamma'])
    expect(wrapper.emitted('change')?.every(event => (event[0] as { reason: string }).reason === 'Move')).toBe(true)
  })
})
