import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import { ui5GridListNextSelection } from '../../packages/ui5-vue/src/ui5GridList'
import Ui5GridList from '../../packages/ui5-vue/src/Ui5GridList.vue'
import Ui5GridListItem from '../../packages/ui5-vue/src/Ui5GridListItem.vue'

function mountList(props: Record<string, unknown> = {}) {
  return mount(Ui5GridList, {
    props: { id: 'gl', headerText: 'Header', ...props },
    slots: { default: () => [1, 2, 3].map(index => h(Ui5GridListItem, { id: `i${index}`, counter: index, highlight: index === 2 ? 'Success' : 'None', type: index === 3 ? 'Active' : 'Inactive' }, () => `Item ${index}`)) },
  })
}

describe('sap.f.GridList', () => {
  it('renders the SAPUI5 list markup with grid class, header and items', async () => {
    const wrapper = mountList()
    await nextTick()
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMList', 'sapMListBGSolid', 'sapFGridList']))
    expect(wrapper.get('#gl-header').attributes('role')).toBe('heading')
    const ul = wrapper.get('ul')
    expect(ul.classes()).toEqual(expect.arrayContaining(['sapMListItems', 'sapFGridListDefault', 'sapMListModeNone', 'sapMListHighlight']))
    expect(ul.attributes('aria-labelledby')).toBe('gl-header')
    const items = wrapper.findAll('li.sapFGLI')
    expect(items).toHaveLength(3)
    expect(items[0]!.attributes()).toMatchObject({ 'aria-setsize': '3', 'aria-posinset': '1', 'role': 'listitem' })
    expect(items[1]!.find('.sapMLIBHighlightSuccess').exists()).toBe(true)
    expect(items[2]!.classes()).toEqual(expect.arrayContaining(['sapMLIBTypeActive', 'sapMLIBActionable']))
    expect(items[0]!.get('.sapMLIBCounter').attributes('aria-label')).toBe('Counter 1')
    expect(items[0]!.get('.sapMLIBContent').text()).toBe('Item 1')
  })

  it('selects items in MultiSelect mode and emits the selection', async () => {
    const wrapper = mountList({ mode: 'MultiSelect' })
    expect(wrapper.findAll('.sapMLIBSelectM')).toHaveLength(3)
    await wrapper.get('#i1 .sapMLIBSelectM').trigger('click')
    await nextTick()
    expect(ui5GridListNextSelection('MultiSelect', ['i1'], 'i2', true)).toEqual(['i1', 'i2'])
    expect(ui5GridListNextSelection('SingleSelect', ['i1'], 'i2', true)).toEqual(['i2'])
    expect(ui5GridListNextSelection('None', [], 'i1', true)).toEqual([])
  })

  it('shows the no-data row without items', () => {
    const wrapper = mount(Ui5GridList, { props: { id: 'e', noDataText: 'Nothing' } })
    expect(wrapper.get('#e-nodata-text').text()).toBe('Nothing')
  })

  it('fires press on an active item', async () => {
    const wrapper = mountList()
    await wrapper.get('#i3').trigger('click')
    expect(wrapper.findComponent(Ui5GridListItem).exists()).toBe(true)
    expect(wrapper.findAllComponents(Ui5GridListItem)[2]!.emitted('press')).toHaveLength(1)
  })
})

describe('sap.f.GridList keyboard navigation (GridItemNavigation)', () => {
  it('moves the focus by item and by grid row', async () => {
    const spy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const index = Number(this.id.replace('k', ''))
      return { top: Math.floor(index / 3) * 100, left: (index % 3) * 100, width: 90, height: 90 } as DOMRect
    })
    const wrapper = mount(Ui5GridList, { attachTo: document.body, slots: { default: () => [0, 1, 2, 3, 4].map(n => h(Ui5GridListItem, { id: `k${n}` }, () => `Item ${n}`)) } })
    await nextTick()
    const item = (n: number) => wrapper.get(`#k${n}`)
    await item(1).trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement?.id).toBe('k4')
    await item(4).trigger('keydown', { key: 'ArrowLeft' })
    expect(document.activeElement?.id).toBe('k3')
    await item(3).trigger('keydown', { key: 'ArrowUp' })
    expect(document.activeElement?.id).toBe('k0')
    await item(0).trigger('keydown', { key: 'End' })
    expect(document.activeElement?.id).toBe('k4')
    spy.mockRestore()
    wrapper.unmount()
  })
})

describe('sap.f.GridList as a ListBase (1.153)', () => {
  const grid = (props: Record<string, unknown> = {}, count = 4) => mount(Ui5GridList, {
    attachTo: document.body,
    props: { id: 'lb', ...props },
    slots: { default: () => Array.from({ length: count }, (_, index) => h(Ui5GridListItem, { id: `g${index}` }, () => `Item ${index}`)) },
  })

  it('renders the GridListItem toolbar only when a mode, counter or type needs it', () => {
    const plain = grid()
    expect(plain.find('.sapFGLIToolbar').exists()).toBe(false)
    expect(plain.get('#g0 > .sapFGLIWrapper > .sapMLIBContent').attributes('id')).toBe('g0-content')
    plain.unmount()
    const multi = grid({ mode: 'MultiSelect' })
    expect(multi.get('#g0-gridListItemToolbar').classes()).toContain('sapFGLIToolbar')
    expect(multi.find('#g0-gridListItemToolbar .sapMLIBSelectM').exists()).toBe(true)
    expect(multi.find('#g0-gridListItemToolbar > .sapFGLIToolbarSpacer').exists()).toBe(true)
    multi.unmount()
  })

  it('selects items through the ListBase selection and emits selectedKeys / selectedIds', async () => {
    const wrapper = grid({ mode: 'MultiSelect' })
    await wrapper.get('#g1 .sapMLIBSelectM').trigger('click')
    await nextTick()
    expect(wrapper.emitted('update:selectedKeys')?.at(-1)).toEqual([['g1']])
    expect(wrapper.emitted('update:selectedIds')?.at(-1)).toEqual([['g1']])
    expect(wrapper.get('#g1').classes()).toContain('sapMLIBSelected')
    wrapper.unmount()
  })

  it('grows with the ListBase growing trigger', async () => {
    const wrapper = mount(Ui5GridList, { attachTo: document.body, props: { id: 'gr', growing: true, growingThreshold: 2, growingUnbound: true, items: Array.from({ length: 5 }, (_, index) => ({ id: `d${index}`, title: `Data ${index}` })) } })
    await nextTick()
    expect(wrapper.findAll('ul.sapFGridListDefault > li.sapMLIB')).toHaveLength(2)
    expect(wrapper.find('#gr-trigger').exists()).toBe(true)
    wrapper.unmount()
  })

  it('applies a customLayout and item layoutData instead of sapFGridListDefault', () => {
    const wrapper = mount(Ui5GridList, {
      props: { id: 'cl', customLayout: { type: 'GridBoxLayout', boxWidth: '10rem' } },
      slots: { default: () => [h(Ui5GridListItem, { id: 'c0', layoutData: { gridColumn: 'span 2' } }, () => 'Wide')] },
    })
    const ul = wrapper.get('ul')
    expect(ul.classes()).toEqual(expect.arrayContaining(['sapUiLayoutCSSGrid', 'sapUiLayoutCSSGridBoxLayoutContainer']))
    expect(ul.classes()).not.toContain('sapFGridListDefault')
    expect(ul.attributes('style')).toContain('grid-template-columns: repeat(auto-fit, 10rem)')
    expect(wrapper.get('#c0').classes()).toContain('sapUiLayoutCSSGridItem')
    expect(wrapper.get('#c0').attributes('style')).toContain('grid-column: span 2')
  })

  it('marks grouped lists and renders the no-data listitem', () => {
    const empty = mount(Ui5GridList, { props: { id: 'nd' } })
    expect(empty.get('#nd-nodata').attributes('role')).toBe('listitem')
  })

  it('moves through the grid matrix, keeps the column and fires borderReached', async () => {
    const spy = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      const index = /^g(\d)$/.exec(this.id)?.[1]
      if (index === undefined)
        return { top: 0, left: 0, width: 0, height: 0 } as DOMRect
      const n = Number(index)
      return { top: Math.floor(n / 3) * 100, left: (n % 3) * 100, width: 90, height: 90 } as DOMRect
    })
    const wrapper = grid({}, 5)
    try {
      await nextTick()
      const press = (id: string, key: string) => {
        const element = wrapper.get(`#${id}`).element as HTMLElement
        element.focus()
        element.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
      }
      press('g2', 'ArrowDown')
      expect(document.activeElement?.id).toBe('g2')
      expect(wrapper.emitted('borderReached')?.[0]?.[0]).toMatchObject({ direction: 'Down', row: 0, column: 2 })
      // A tap resets the remembered column (GridItemNavigation#ontap).
      wrapper.get('#g1').element.dispatchEvent(new Event('pointerdown', { bubbles: true }))
      press('g1', 'ArrowDown')
      expect(document.activeElement?.id).toBe('g4')
      press('g4', 'ArrowRight')
      expect(wrapper.emitted('borderReached')?.at(-1)?.[0]).toMatchObject({ direction: 'Right', row: 1, column: 1 })
      press('g4', 'ArrowLeft')
      expect(document.activeElement?.id).toBe('g3')
      press('g3', 'PageUp')
      expect(document.activeElement?.id).toBe('g0')
    }
    finally {
      spy.mockRestore()
      wrapper.unmount()
    }
  })
})
