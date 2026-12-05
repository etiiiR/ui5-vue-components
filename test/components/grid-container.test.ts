import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import { ui5ActiveGridSettings, ui5ActualRows, ui5ComputedColumnsCount, ui5GridContainerLayoutFor, ui5GridContainerStyles, ui5HasAutoHeight, ui5RowsForItem } from '../../packages/ui5-vue/src/ui5GridContainer'
import Ui5GridContainer from '../../packages/ui5-vue/src/Ui5GridContainer.vue'

describe('sap.f.GridContainer', () => {
  it('uses the GridContainerRangeSet breakpoints', () => {
    expect([300, 375, 599, 600, 1023, 1024, 1439, 1440].map(ui5GridContainerLayoutFor)).toEqual(['layoutXS', 'layoutS', 'layoutS', 'layoutM', 'layoutM', 'layoutL', 'layoutL', 'layoutXL'])
  })
  it('builds the grid styles like _getActiveGridStyles', () => {
    expect(ui5GridContainerStyles({ columns: 3, columnSize: '11.25rem', rowSize: '7rem', gap: '0.5rem' }, false)).toEqual({ 'gap': '0.5rem', 'grid-template-columns': 'repeat(3, 11.25rem)', 'grid-auto-rows': '7rem' })
    expect(ui5GridContainerStyles({}, false)).toMatchObject({ 'gap': '16px', 'grid-template-columns': 'repeat(auto-fill, 80px)', 'grid-auto-rows': '80px' })
    expect(ui5GridContainerStyles({ minColumnSize: '5rem', maxColumnSize: '1fr' }, true)).toMatchObject({ 'grid-template-columns': 'repeat(auto-fill, minmax(5rem, 1fr))', 'grid-auto-rows': 'min-content' })
  })
  it('falls back XS to S, then layout', () => {
    expect(ui5ActiveGridSettings({ layoutS: { columns: 2 }, layout: { columns: 5 } }, 'layoutXS').columns).toBe(2)
    expect(ui5ActiveGridSettings({ layout: { columns: 5 } }, 'layoutM').columns).toBe(5)
  })
  it('computes columns and rows', () => {
    expect(ui5ComputedColumnsCount({ columnSize: '80px', gap: '16px' }, 400)).toBe(4)
    expect(ui5ComputedColumnsCount({ columns: 7 }, 400)).toBe(7)
    expect(ui5RowsForItem({ rowSize: '80px', gap: '16px' }, 200)).toBe(3)
    expect(ui5ActualRows({ rows: 2, minRows: 4 })).toBe(4)
    expect(ui5HasAutoHeight({ columns: 2 })).toBe(true)
    expect(ui5HasAutoHeight({ rows: 1 })).toBe(false)
  })
  it('renders the SAPUI5 markup with wrappers and layout data', () => {
    const w = mount(Ui5GridContainer, { props: { layout: { columns: 4, columnSize: '5rem', rowSize: '5rem' } }, slots: { default: () => [h('div', { id: 'a', layoutData: { columns: 2, rows: 2 } }, 'A'), h('div', { id: 'b', visible: false }, 'B')] } })
    expect(w.classes()).toContain('sapFGridContainer')
    expect(w.attributes('tabindex')).toBe('0')
    const list = w.get('.sapFGridContainerListUl')
    expect(list.attributes()).toMatchObject({ 'role': 'list', 'aria-roledescription': 'Item List' })
    const wrappers = w.findAll('.sapFGridContainerItemWrapper')
    expect(wrappers).toHaveLength(2)
    expect(wrappers[0]!.attributes()).toMatchObject({ role: 'listitem', tabindex: '-1' })
    expect(wrappers[0]!.classes()).toEqual(expect.arrayContaining(['sapFGCFocusable', 'sapFGridContainerItemFixedRows']))
    expect(wrappers[0]!.attributes('style')).toContain('grid-column: span 2')
    expect(wrappers[0]!.attributes('style')).toContain('grid-row: span 2')
    expect(wrappers[1]!.classes()).toContain('sapFGridContainerInvisiblePlaceholder')
    expect(w.findAll('.sapFGridContainerDummyArea')).toHaveLength(2)
  })
  it('moves the focus with the arrow keys', async () => {
    const w = mount(Ui5GridContainer, { attachTo: document.body, props: { layout: { columns: 2 } }, slots: { default: () => [h('div', 'A'), h('div', 'B'), h('div', 'C')] } })
    const wrappers = w.findAll('.sapFGridContainerItemWrapper')
    ;(wrappers[0]!.element as HTMLElement).focus()
    await wrappers[0]!.trigger('keydown', { key: 'ArrowRight' })
    expect(document.activeElement).toBe(wrappers[1]!.element)
    await wrappers[1]!.trigger('keydown', { key: 'ArrowLeft' })
    expect(document.activeElement).toBe(wrappers[0]!.element)
    w.unmount()
  })
})

describe('sap.f.GridContainer reordering (GridDropInfo / GridKeyboardDragAndDrop)', () => {
  const three = () => ['a', 'b', 'c'].map(text => h('div', { key: text }, text))

  it('moves the focused item with Ctrl+arrow only when dragAndDrop is enabled', async () => {
    const wrapper = mount(Ui5GridContainer, { props: { id: 'gd', dragAndDrop: true }, slots: { default: three } })
    const items = wrapper.findAll('.sapFGridContainerItemWrapper')
    expect(items[0]!.attributes('draggable')).toBe('true')
    await items[1]!.trigger('keydown', { key: 'ArrowRight', ctrlKey: true })
    await items[1]!.trigger('keydown', { key: 'ArrowLeft', metaKey: true })
    expect(wrapper.emitted('drop')).toEqual([[{ draggedIndex: 1, droppedIndex: 2, dropPosition: 'After' }], [{ draggedIndex: 1, droppedIndex: 0, dropPosition: 'Before' }]])
    const plain = mount(Ui5GridContainer, { props: { id: 'gp' }, slots: { default: three } })
    await plain.findAll('.sapFGridContainerItemWrapper')[1]!.trigger('keydown', { key: 'ArrowRight', ctrlKey: true })
    expect(plain.emitted('drop')).toBeUndefined()
    expect(plain.findAll('.sapFGridContainerItemWrapper')[0]!.attributes('draggable')).toBeUndefined()
  })

  it('reports a mouse drop on another item', async () => {
    const wrapper = mount(Ui5GridContainer, { props: { id: 'gm', dragAndDrop: true }, slots: { default: three } })
    const items = wrapper.findAll('.sapFGridContainerItemWrapper')
    await items[0]!.trigger('dragstart')
    await items[2]!.trigger('drop')
    expect(wrapper.emitted('drop')).toEqual([[{ draggedIndex: 0, droppedIndex: 2, dropPosition: 'After' }]])
  })
})

describe('sap.f.dnd GridDropInfo / GridDragOver (1.153)', () => {
  const items = () => [h('div', { id: 'x0' }, 'A'), h('div', { id: 'x1' }, 'B'), h('div', { id: 'x2' }, 'C')]
  function dragEvent(type: string, x = 0, y = 0) {
    return new MouseEvent(type, { clientX: x, clientY: y, bubbles: true, cancelable: true })
  }

  it('moves the drop indicator after the pointer rests 200ms, hides the dragged item and drops at the indicator', async () => {
    const wrapper = mount(Ui5GridContainer, { attachTo: document.body, props: { id: 'gi', dragAndDrop: true }, slots: { default: items } })
    const wrappers = wrapper.findAll('.sapFGridContainerItemWrapper').map(item => item.element as HTMLElement)
    wrappers.forEach((element, index) => {
      element.getBoundingClientRect = () => ({ left: index * 100, top: 0, right: index * 100 + 90, bottom: 90, width: 90, height: 90, x: index * 100, y: 0, toJSON: () => ({}) })
    })
    const original = document.elementFromPoint
    document.elementFromPoint = (x: number) => wrappers[Math.min(2, Math.floor(x / 100))] ?? null
    let now = 1000
    const spy = vi.spyOn(Date, 'now').mockImplementation(() => now)
    try {
      wrappers[0]!.dispatchEvent(dragEvent('dragstart', 10, 10))
      const list = wrapper.get('.sapFGridContainerListUl').element
      list.dispatchEvent(dragEvent('dragover', 250, 40))
      await wrapper.vm.$nextTick()
      expect(wrapper.find('.sapUiDnDGridIndicator').exists()).toBe(false)
      now += 250
      list.dispatchEvent(dragEvent('dragover', 250, 40))
      await wrapper.vm.$nextTick()
      const children = [...list.children].map(child => child.className.includes('sapUiDnDGridIndicator') ? 'indicator' : child.id.replace('gi-item-', ''))
      expect(children.indexOf('indicator')).toBe(3)
      expect(wrappers[0]!.style.display).toBe('none')
      expect((wrapper.get('.sapUiDnDGridIndicator').element as HTMLElement).style.gridColumnStart).toBe(getComputedStyle(wrappers[1]!).gridColumnStart)
      list.dispatchEvent(dragEvent('drop', 250, 40))
      await wrapper.vm.$nextTick()
      expect(wrapper.emitted('drop')).toEqual([[{ draggedIndex: 0, droppedIndex: 2, dropPosition: 'After' }]])
      expect(wrapper.find('.sapUiDnDGridIndicator').exists()).toBe(false)
      expect(wrappers[0]!.style.display).toBe('')
    }
    finally {
      spy.mockRestore()
      document.elementFromPoint = original
      wrapper.unmount()
    }
  })

  it('sizes the indicator with dropIndicatorSize and reports drags from another container', async () => {
    const source = mount(Ui5GridContainer, { attachTo: document.body, props: { id: 'gs', dragAndDrop: true }, slots: { default: items } })
    const target = mount(Ui5GridContainer, { attachTo: document.body, props: { id: 'gt', dragAndDrop: true, dropIndicatorSize: () => ({ rows: 2, columns: 3 }) }, slots: { default: items } })
    const targetItems = target.findAll('.sapFGridContainerItemWrapper').map(item => item.element as HTMLElement)
    const original = document.elementFromPoint
    document.elementFromPoint = () => targetItems[1]!
    let now = 1000
    const spy = vi.spyOn(Date, 'now').mockImplementation(() => now)
    try {
      source.findAll('.sapFGridContainerItemWrapper')[2]!.element.dispatchEvent(dragEvent('dragstart'))
      const list = target.get('.sapFGridContainerListUl').element
      list.dispatchEvent(dragEvent('dragover', 5, 5))
      now += 250
      list.dispatchEvent(dragEvent('dragover', 5, 5))
      await target.vm.$nextTick()
      const indicator = target.get('.sapUiDnDGridIndicator').element as HTMLElement
      expect(indicator.style.gridRowStart).toBe('span 2')
      expect(indicator.style.gridColumnStart).toBe('span 3')
      expect(targetItems.every(item => item.style.display === '')).toBe(true)
      list.dispatchEvent(dragEvent('drop', 5, 5))
      expect(target.emitted('drop')).toEqual([[{ draggedIndex: 2, droppedIndex: 1, dropPosition: 'Before', sourceContainerId: 'gs' }]])
      expect(source.emitted('drop')).toBeUndefined()
    }
    finally {
      spy.mockRestore()
      document.elementFromPoint = original
      source.unmount()
      target.unmount()
    }
  })

  it('drops On the item under the pointer with dropPosition On', async () => {
    const wrapper = mount(Ui5GridContainer, { attachTo: document.body, props: { id: 'go', dragAndDrop: true, dropPosition: 'On' }, slots: { default: items } })
    const wrappers = wrapper.findAll('.sapFGridContainerItemWrapper').map(item => item.element as HTMLElement)
    wrappers[0]!.dispatchEvent(dragEvent('dragstart'))
    wrappers[1]!.dispatchEvent(dragEvent('dragover'))
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapUiDnDGridIndicator').exists()).toBe(false)
    wrappers[1]!.dispatchEvent(dragEvent('drop'))
    expect(wrapper.emitted('drop')).toEqual([[{ draggedIndex: 0, droppedIndex: 1, dropPosition: 'On' }]])
    wrapper.unmount()
  })
})
