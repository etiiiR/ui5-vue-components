import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { h, nextTick } from 'vue'
import { ui5ColumnMenuNextSort, ui5ColumnMenuQuickActionGroups, ui5ColumnMenuSortIcon } from '../../packages/ui5-vue/src/ui5ColumnMenu'
import Ui5ColumnMenu from '../../packages/ui5-vue/src/Ui5ColumnMenu.vue'

describe('column menu helpers', () => {
  it('sorts one item at a time and keeps others when clearing', () => {
    const items = [{ key: 'a', label: 'A', sortOrder: 'Ascending' as const }, { key: 'b', label: 'B', sortOrder: 'None' as const }]
    expect(ui5ColumnMenuNextSort(items, 'b', 'Descending').map(item => item.sortOrder)).toEqual(['None', 'Descending'])
    expect(ui5ColumnMenuNextSort(items, 'b', 'None').map(item => item.sortOrder)).toEqual(['Ascending', 'None'])
    expect(ui5ColumnMenuSortIcon('Ascending')).toBe('sap-icon://sort-ascending')
  })
})

describe('sap.m.table.columnmenu.Menu', () => {
  async function openMenu() {
    const wrapper = mount(Ui5ColumnMenu, {
      attachTo: document.body,
      props: { id: 'm', quickSortItems: [{ key: 'name', label: 'Name', sortOrder: 'None' }], quickGroupItems: [{ key: 'name', label: 'Name' }], items: [{ key: 'filter', label: 'Filter' }] },
    })
    const anchor = document.createElement('button')
    document.body.appendChild(anchor)
    const api = wrapper.vm as unknown as { openBy: (element: HTMLElement) => boolean }
    expect(api.openBy(anchor)).toBe(true)
    await nextTick()
    await nextTick()
    return { wrapper, anchor }
  }

  it('opens as a "Column Settings" popover with the quick sections and the item list', async () => {
    const { wrapper, anchor } = await openMenu()
    const menu = document.querySelector('.sapMTCMenu')
    expect(menu).not.toBeNull()
    expect(document.querySelector('.sapMTCMenuPopup')).not.toBeNull()
    expect([...document.querySelectorAll('.sapMTCMenu h2')].map(title => title.textContent?.trim())).toEqual(['Sort By', 'Group By', 'More Actions'])
    expect(document.querySelectorAll('.sapMTCMenu .sapMSegBBtn')).toHaveLength(3)
    expect(document.querySelector('.sapMTCMenu .sapMSwt')).not.toBeNull()
    expect(document.querySelector('.sapMTCMenu .sapMSLITitleOnly')?.textContent?.trim()).toBe('Filter')
    wrapper.unmount()
    anchor.remove()
  })

  it('fires sort and group events from the quick actions', async () => {
    const { wrapper, anchor } = await openMenu()
    const ascending = document.querySelectorAll<HTMLElement>('.sapMTCMenu .sapMSegBBtn')[1]!
    ascending.click()
    await nextTick()
    expect(wrapper.emitted('sort')?.[0]).toEqual([{ key: 'name', sortOrder: 'Ascending' }])
    const toggle = document.querySelector<HTMLElement>('.sapMTCMenu .sapMSwtCont')!
    toggle.click()
    await nextTick()
    expect(wrapper.emitted('group')?.[0]).toEqual([{ key: 'name', grouped: true }])
    wrapper.unmount()
    anchor.remove()
  })
})

describe('ui5ColumnMenu quick resize, item panel and table hookup', () => {
  async function openWith(props: Record<string, unknown>, slots: Record<string, () => unknown> = {}) {
    const wrapper = mount(Ui5ColumnMenu, { attachTo: document.body, props: { id: 'm2', ...props }, slots: slots as never })
    const anchor = document.createElement('button')
    document.body.appendChild(anchor)
    ;(wrapper.vm as unknown as { openBy: (element: HTMLElement) => boolean }).openBy(anchor)
    await nextTick()
    await nextTick()
    return { wrapper, anchor }
  }

  it('shows the resize step input under Options when it is the only quick action', async () => {
    const { wrapper, anchor } = await openWith({ resizeWidth: 120 })
    expect(document.querySelector('.sapMTCMenu .sapMILILabel')?.textContent).toBe('Resize Column Width (Pixel)')
    expect([...document.querySelectorAll('.sapMTCMenu h2')].map(title => title.textContent?.trim())).toEqual(['Options'])
    const input = document.querySelector<HTMLInputElement>('.sapMTCMenu .sapMStepInput input')!
    expect(input.value).toBe('120')
    expect(input.getAttribute('aria-valuemin')).toBe('48')
    expect(input.getAttribute('aria-valuemax')).toBe('2560')
    wrapper.unmount()
    anchor.remove()
  })

  it('has no resize section without resizeWidth', async () => {
    const { wrapper, anchor } = await openWith({ quickGroupItems: [{ key: 'n', label: 'N' }] })
    expect(document.querySelector('.sapMTCMenu .sapMStepInput')).toBeNull()
    wrapper.unmount()
    anchor.remove()
  })

  it('opens the item panel with Reset, OK and Cancel and goes back', async () => {
    const { wrapper, anchor } = await openWith({ items: [{ key: 'filter', label: 'Filter' }] }, { 'item-filter': () => 'filter content' })
    document.querySelector<HTMLElement>('.sapMTCMenu li.sapMSLI')!.click()
    await nextTick()
    await nextTick()
    expect(wrapper.emitted('itemSelect')?.[0]).toEqual([{ key: 'filter' }])
    expect(document.querySelectorAll('.sapMTCMenuQAListHidden').length).toBeGreaterThan(0)
    const page = document.querySelector('.sapMTCMenu .sapMPage')
    expect(page?.textContent).toContain('filter content')
    expect(page?.querySelector('h1, .sapMTitle')?.textContent).toContain('Filter')
    ;(document.querySelector('#m2-itemReset') as HTMLElement).click()
    expect(wrapper.emitted('itemReset')?.[0]).toEqual([{ key: 'filter' }])
    ;(document.querySelector('#m2-itemOk') as HTMLElement).click()
    await nextTick()
    await nextTick()
    expect(wrapper.emitted('itemConfirm')?.[0]).toEqual([{ key: 'filter' }])
    expect(document.querySelector('.sapMTCMenu .sapMPage')).toBeNull()
    wrapper.unmount()
    anchor.remove()
  })

  it('registers itself for a table column headerMenu id', async () => {
    const { wrapper, anchor } = await openWith({})
    const { resolveUi5TableHeaderMenu } = await import('../../packages/ui5-vue/src/ui5Table')
    const menu = resolveUi5TableHeaderMenu('m2') as { getId?: () => string, openBy?: unknown } | null
    expect(menu?.getId?.()).toBe('m2')
    expect(typeof menu?.openBy).toBe('function')
    wrapper.unmount()
    anchor.remove()
    expect(typeof resolveUi5TableHeaderMenu('m2')).toBe('string')
  })
})

describe('ui5ColumnMenu titles, header and table settings button (SAPUI5 1.153 Menu.js)', () => {
  async function open(props: Record<string, unknown>) {
    const wrapper = mount(Ui5ColumnMenu, { attachTo: document.body, props: { id: 'm3', ...props } })
    const anchor = document.createElement('button')
    document.body.appendChild(anchor)
    ;(wrapper.vm as unknown as { openBy: (element: HTMLElement) => boolean }).openBy(anchor)
    await nextTick()
    await nextTick()
    return { wrapper, anchor }
  }

  it('titles the generic section More Column Settings and the items More Actions next to sort and group', async () => {
    const { wrapper, anchor } = await open({ quickSortItems: [{ key: 'name', label: 'Name' }], quickGroupItems: [{ key: 'name', label: 'Name' }], resizeWidth: 140, items: [{ key: 'filter', label: 'Filter' }] })
    try {
      expect([...document.querySelectorAll('.sapMTCMenu h2')].map(title => title.textContent?.trim())).toEqual(['Sort By', 'Group By', 'More Column Settings', 'More Actions'])
    }
    finally {
      wrapper.unmount()
      anchor.remove()
    }
  })

  it('titles a lone item list Actions', async () => {
    const { wrapper, anchor } = await open({ items: [{ key: 'filter', label: 'Filter' }] })
    try {
      expect([...document.querySelectorAll('.sapMTCMenu h2')].map(title => title.textContent?.trim())).toEqual(['Actions'])
    }
    finally {
      wrapper.unmount()
      anchor.remove()
    }
  })

  it('shows the title with a close button and, on request, the Go to Table Settings button', async () => {
    const { wrapper, anchor } = await open({ quickSortItems: [{ key: 'name', label: 'Name' }], showTableSettingsButton: true })
    try {
      expect(document.getElementById('m3-title')?.textContent?.trim()).toBe('Column Settings')
      expect(document.getElementById('m3-close')?.getAttribute('title')).toBe('Close')
      const settings = document.getElementById('m3-tableSettings')!
      expect(settings.getAttribute('title')).toBe('Go to Table Settings')
      settings.click()
      await nextTick()
      expect(wrapper.emitted('tableSettingsPressed')).toHaveLength(1)
    }
    finally {
      wrapper.unmount()
      anchor.remove()
    }
  })

  it('shows a Filter By row whose control is the filter slot', async () => {
    const wrapper = mount(Ui5ColumnMenu, {
      attachTo: document.body,
      props: { id: 'm4', quickSortItems: [{ key: 'name', label: 'Name' }], quickFilterItems: [{ key: 'name', label: 'Name' }] },
      slots: { 'filter-name': () => h('input', { id: 'filter-ctl' }) },
    })
    const anchor = document.createElement('button')
    document.body.appendChild(anchor)
    ;(wrapper.vm as unknown as { openBy: (element: HTMLElement) => boolean }).openBy(anchor)
    await nextTick()
    await nextTick()
    try {
      expect([...document.querySelectorAll('.sapMTCMenu h2')].map(title => title.textContent?.trim())).toEqual(['Sort By', 'Filter By'])
      expect(document.querySelector('.sapMTCMenu #filter-ctl')).not.toBeNull()
    }
    finally {
      wrapper.unmount()
      anchor.remove()
    }
  })

  it('takes over new quick action states when the parent passes them again', async () => {
    const { wrapper, anchor } = await open({ quickSortItems: [{ key: 'a', label: 'A' }] })
    try {
      await wrapper.setProps({ quickSortItems: [{ key: 'b', label: 'B' }] })
      expect([...document.querySelectorAll('.sapMTCMenu .sapMILILabel')].map(label => label.textContent)).toEqual(['B'])
    }
    finally {
      wrapper.unmount()
      anchor.remove()
    }
  })
})

describe('ui5ColumnMenu generic quick actions and open / close events', () => {
  it('groups quick actions by category in first-seen order and skips hidden ones', () => {
    const groups = ui5ColumnMenuQuickActionGroups([
      { key: 'a', label: 'A' },
      { key: 'b', label: 'B', category: 'Filters' },
      { key: 'c', label: 'C' },
      { key: 'd', label: 'D', visible: false },
    ])
    expect(groups.map(group => [group.category, group.actions.map(action => action.key)])).toEqual([['Options', ['a', 'c']], ['Filters', ['b']]])
  })

  it('renders each quick action as a labelled row with the control of its slot', async () => {
    const wrapper = mount(Ui5ColumnMenu, {
      attachTo: document.body,
      props: { id: 'qa', quickActions: [{ key: 'wrap', label: 'Wrap text' }, { key: 'pin', label: 'Pin', category: 'Layout' }] },
      slots: { 'quick-wrap': () => h('input', { id: 'wrap-ctl', type: 'checkbox' }), 'quick-pin': () => h('span', { id: 'pin-ctl' }, 'pin') },
    })
    const anchor = document.createElement('button')
    document.body.appendChild(anchor)
    ;(wrapper.vm as unknown as { openBy: (element: HTMLElement) => boolean }).openBy(anchor)
    await nextTick()
    await nextTick()
    expect([...document.querySelectorAll('.sapMTCMenu h2')].map(title => title.textContent?.trim())).toEqual(['Options', 'Layout'])
    expect([...document.querySelectorAll('.sapMTCMenu .sapMILILabel')].map(label => label.textContent)).toEqual(['Wrap text', 'Pin'])
    expect(document.querySelector('.sapMTCMenu #wrap-ctl')).not.toBeNull()
    expect(document.querySelector('.sapMTCMenu #pin-ctl')?.textContent).toBe('pin')
    expect(wrapper.emitted('beforeOpen')).toHaveLength(1)
    wrapper.unmount()
    anchor.remove()
  })
})
