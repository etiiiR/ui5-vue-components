import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h, nextTick } from 'vue'
import Ui5CustomTile from '../../packages/ui5-vue/src/Ui5CustomTile.vue'
import Ui5StandardTile from '../../packages/ui5-vue/src/Ui5StandardTile.vue'
import { ui5TileContainerIndexAt, ui5TileContainerLayout, ui5TileContainerNavigate, ui5TileContainerPosition } from '../../packages/ui5-vue/src/ui5Tile'
import Ui5TileContainer from '../../packages/ui5-vue/src/Ui5TileContainer.vue'

describe('sap.m.StandardTile', () => {
  it('renders the SAPUI5 DOM with icon, number, title and info', async () => {
    const wrapper = mount(Ui5StandardTile, { props: { id: 't', title: 'Tile 1', info: 'Info', infoState: 'Success', number: '12', numberUnit: 'EUR', icon: 'sap-icon://home', type: 'Create' } })
    expect(wrapper.classes()).toEqual(['sapMTile', 'sapMPointer'])
    expect(wrapper.get('.sapMStdTileIconDiv').classes()).toContain('sapMStdIconCreate')
    expect(wrapper.get('#t-number').text()).toBe('12')
    expect(wrapper.get('#t-numberUnit').text()).toBe('EUR')
    expect(wrapper.get('#t-title').text()).toBe('Tile 1')
    expect(wrapper.get('#t-info').classes()).toContain('sapMStdTileInfoSuccess')
    expect(wrapper.get('#t-sapSRH').text()).toBe('Entry successfully validated')
    await wrapper.trigger('click')
    expect(wrapper.emitted('press')).toHaveLength(1)
    await wrapper.get('#t-remove').trigger('click')
    expect(wrapper.emitted('remove')).toHaveLength(1)
    expect(wrapper.emitted('press')).toHaveLength(1)
  })

  it('omits the icon, number and info rows when they are empty', () => {
    const wrapper = mount(Ui5StandardTile, { props: { id: 't', title: 'Only title' } })
    expect(wrapper.find('.sapMStdTileIconDiv').exists()).toBe(false)
    expect(wrapper.find('.sapMStdTileNumDiv').exists()).toBe(false)
    expect(wrapper.find('.sapMStdTileInfo').exists()).toBe(false)
  })
})

describe('sap.m.CustomTile', () => {
  it('wraps its content', () => {
    const wrapper = mount(Ui5CustomTile, { props: { id: 'c' }, slots: { default: () => 'custom' } })
    expect(wrapper.classes()).toContain('sapMCustomTile')
    expect(wrapper.get('.sapMCustomTileContent').text()).toBe('custom')
  })
})

describe('sap.m.TileContainer layout', () => {
  it('matches the SAPUI5 1.153 positions of a 700x400 container', () => {
    // Real 1.153: two tiles on the first page at x 140 / 350, y 64, and a second page for the third tile.
    const layout = ui5TileContainerLayout(700, 400, 3)
    expect(layout).toMatchObject({ columns: 2, rows: 1, perPage: 2, pageCount: 2, left: 140, top: 64 })
    expect(ui5TileContainerPosition(layout, 700, 0)).toEqual({ x: 140, y: 64 })
    expect(ui5TileContainerPosition(layout, 700, 1)).toEqual({ x: 350, y: 64 })
    expect(ui5TileContainerPosition(layout, 700, 2)).toEqual({ x: 840, y: 64 })
  })

  it('renders the tiles, the pager and the container classes', () => {
    const wrapper = mount(Ui5TileContainer, { props: { id: 'tc', width: '700px', height: '400px' }, slots: { default: () => [h(Ui5StandardTile, { id: 'a', title: 'A' }), h(Ui5StandardTile, { id: 'b', title: 'B' })] } })
    expect(wrapper.classes()).toContain('sapMTC')
    expect(wrapper.get('#tc-scrl').classes()).toContain('sapMTCScrl')
    expect(wrapper.findAll('[role="option"]')).toHaveLength(2)
    expect(wrapper.get('#a').attributes('aria-posinset')).toBe('1')
    expect(wrapper.get('#b').attributes('aria-setsize')).toBe('2')
  })

  it('fires tileDelete from a tile remove button only in edit mode', async () => {
    const wrapper = mount(Ui5TileContainer, { props: { id: 'tc', editable: true }, slots: { default: () => [h(Ui5StandardTile, { id: 'a', title: 'A' })] } })
    await wrapper.get('#a-remove').trigger('click')
    expect(wrapper.emitted('tileDelete')).toHaveLength(1)
    await wrapper.setProps({ editable: false })
    await wrapper.get('#a-remove').trigger('click')
    expect(wrapper.emitted('tileDelete')).toHaveLength(1)
  })
})

describe('sap.m.TileContainer keyboard navigation and scroll API', () => {
  it('maps navigation keys onto grid cells and pages', () => {
    const layout = ui5TileContainerLayout(1000, 600, 12) // 3 columns x 2 rows
    expect(layout).toMatchObject({ columns: 3, rows: 2, perPage: 6 })
    expect(ui5TileContainerNavigate(layout, 12, 0, 'ArrowRight')).toBe(1)
    expect(ui5TileContainerNavigate(layout, 12, 0, 'ArrowLeft')).toBe(0)
    expect(ui5TileContainerNavigate(layout, 12, 1, 'ArrowDown')).toBe(4)
    expect(ui5TileContainerNavigate(layout, 12, 4, 'ArrowUp')).toBe(1)
    expect(ui5TileContainerNavigate(layout, 12, 2, 'PageDown')).toBe(8)
    expect(ui5TileContainerNavigate(layout, 12, 8, 'PageUp')).toBe(2)
    expect(ui5TileContainerNavigate(layout, 12, 5, 'Home')).toBe(3)
    expect(ui5TileContainerNavigate(layout, 12, 4, 'End')).toBe(5)
    expect(ui5TileContainerNavigate(layout, 12, 4, 'Home', true)).toBe(0)
    expect(ui5TileContainerNavigate(layout, 12, 0, 'End', true)).toBe(5)
    expect(ui5TileContainerNavigate(layout, 12, 5, 'End', true)).toBe(11)
    // Up / Down never leave the page of the current tile.
    expect(ui5TileContainerNavigate(layout, 12, 4, 'ArrowDown')).toBeUndefined()
    expect(ui5TileContainerNavigate(layout, 12, 1, 'ArrowUp')).toBeUndefined()
    expect(ui5TileContainerNavigate(layout, 12, 5, 'a')).toBeUndefined()
  })

  it('exposes the page count and scrolls to the page of a tile', async () => {
    const wrapper = mount(Ui5TileContainer, { props: { id: 'tc', width: '700px', height: '400px' }, slots: { default: () => [1, 2, 3].map(n => h(Ui5StandardTile, { id: `t${n}`, title: `T${n}` })) } })
    // jsdom has no layout: the container measures 0x0, so a page holds one tile (1 column, 1 row).
    expect(wrapper.vm.getPageCount()).toBe(3)
    wrapper.vm.scrollIntoView(2)
    await nextTick()
    expect(wrapper.vm.getCurrentPage()).toBe(2)
    await wrapper.get('#t3').trigger('keydown', { key: 'Home', ctrlKey: true })
    await nextTick()
    expect(wrapper.vm.getCurrentPage()).toBe(0)
  })
})

describe('sap.m.TileContainer edit mode', () => {
  const tilesSlot = () => [1, 2, 3].map(n => h(Ui5StandardTile, { id: `t${n}`, title: `T${n}` }))

  it('maps a dragged position to the slot index', () => {
    const layout = ui5TileContainerLayout(700, 400, 3)
    expect(ui5TileContainerIndexAt(layout, 3, 0, 140, 64)).toBe(0)
    expect(ui5TileContainerIndexAt(layout, 3, 0, 350, 64)).toBe(1)
    expect(ui5TileContainerIndexAt(layout, 3, 1, 140, 64)).toBe(2)
    expect(ui5TileContainerIndexAt(layout, 3, 0, 9999, 9999)).toBe(1)
  })

  it('renders the edges, aria-activedescendant and the editable class like SAPUI5 1.153', () => {
    const wrapper = mount(Ui5TileContainer, { props: { id: 'tc', editable: true }, slots: { default: tilesSlot } })
    expect(wrapper.classes()).toContain('sapMTCEditable')
    expect(wrapper.attributes('aria-activedescendant')).toBe('t1')
    expect(wrapper.find('#tc-leftedge').classes()).toContain('sapMTCEdgeLeft')
    expect(wrapper.find('#tc-rightedge').classes()).toContain('sapMTCEdgeRight')
  })

  it('moves a tile with Ctrl+arrow and removes it with Delete only in edit mode', async () => {
    const wrapper = mount(Ui5TileContainer, { props: { id: 'tc', editable: true, width: '700px', height: '400px' }, slots: { default: tilesSlot } })
    await wrapper.get('#t1').trigger('keydown', { key: 'ArrowRight', ctrlKey: true })
    expect(wrapper.emitted('tileMove')?.[0]?.[0]).toMatchObject({ newIndex: 1 })
    await wrapper.get('#t2').trigger('keydown', { key: 'Delete' })
    expect(wrapper.emitted('tileDelete')).toHaveLength(1)
    await wrapper.setProps({ editable: false })
    await wrapper.get('#t2').trigger('keydown', { key: 'Delete' })
    await wrapper.get('#t1').trigger('keydown', { key: 'ArrowRight', ctrlKey: true })
    expect(wrapper.emitted('tileDelete')).toHaveLength(1)
    expect(wrapper.emitted('tileMove')).toHaveLength(1)
  })

  it('swipes the page with a pointer drag on a non-editable container', async () => {
    const wrapper = mount(Ui5TileContainer, { props: { id: 'tc' }, slots: { default: tilesSlot } })
    wrapper.get('#tc').element.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, clientX: 300, button: 0 }))
    document.dispatchEvent(new MouseEvent('pointermove', { clientX: 100 }))
    document.dispatchEvent(new Event('pointerup'))
    await nextTick()
    expect(wrapper.vm.getCurrentPage()).toBe(1)
  })
})

describe('sap.m.StandardTile 1.153 renderer details', () => {
  it('applies the type classes, the number length classes and the Create default icon', () => {
    const monitor = mount(Ui5StandardTile, { props: { id: 'm', type: 'Monitor', icon: 'sap-icon://home', number: '123456', title: 'M' } })
    expect(monitor.get('.sapMStdTileIconDiv').classes()).toContain('sapMStdIconMonitor')
    expect(monitor.get('.sapMStdTileBottomRow').classes()).toContain('sapMStdTileMonitorType')
    expect(monitor.get('#m-number').classes()).toEqual(['sapMStdTileNumM'])
    const create = mount(Ui5StandardTile, { props: { id: 'c', type: 'Create', number: '12345678' } })
    expect(create.get('.sapMStdTileIconDiv').classes()).toContain('sapMStdIconCreate')
    expect(create.get('#c-number').classes()).toEqual(['sapMStdTileNumS'])
    const plain = mount(Ui5StandardTile, { props: { id: 'p', icon: 'sap-icon://home', numberUnit: 'x' } })
    expect(plain.get('.sapMStdTileIconDiv').classes()).toEqual(['sapMStdTileIconDiv'])
    expect(plain.find('.sapMStdTileNumDiv').exists()).toBe(false)
  })
})
