import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import Ui5FioriFlexibleLayout from '../../packages/ui5-vue/src/Ui5FioriFlexibleLayout.vue'
import { getFlexibleColumnCapacity, getFlexibleColumnWidths } from '../../packages/ui5-vue/src/ui5FlexibleColumnLayout'
import Ui5FlexibleColumnLayout from '../../packages/ui5-vue/src/Ui5FlexibleColumnLayout.vue'

afterEach(() => vi.unstubAllGlobals())

describe('flexible column layout', () => {
  it('uses the pinned breakpoints and the corresponding phone, tablet, and desktop distributions', () => {
    expect([959, 960, 1279, 1280].map(width => getFlexibleColumnCapacity(width))).toEqual([1, 2, 2, 3])
    const layouts = [
      ['OneColumn', [100, 0, 0], [100, 0, 0], [100, 0, 0]],
      ['TwoColumnsBeginExpanded', [0, 100, 0], [67, 33, 0], [67, 33, 0]],
      ['TwoColumnsMidExpanded', [0, 100, 0], [33, 67, 0], [33, 67, 0]],
      ['ThreeColumnsMidExpanded', [0, 0, 100], [0, 67, 33], [25, 50, 25]],
      ['ThreeColumnsEndExpanded', [0, 0, 100], [0, 33, 67], [25, 25, 50]],
      ['ThreeColumnsMidExpandedEndHidden', [0, 0, 100], [33, 67, 0], [33, 67, 0]],
      ['ThreeColumnsBeginExpandedEndHidden', [0, 0, 100], [67, 33, 0], [67, 33, 0]],
      ['MidColumnFullScreen', [0, 100, 0], [0, 100, 0], [0, 100, 0]],
      ['EndColumnFullScreen', [0, 0, 100], [0, 0, 100], [0, 0, 100]],
    ] as const
    for (const [layout, phone, tablet, desktop] of layouts) {
      expect(getFlexibleColumnWidths(layout, 1)).toEqual(phone)
      expect(getFlexibleColumnWidths(layout, 2)).toEqual(tablet)
      expect(getFlexibleColumnWidths(layout, 3)).toEqual(desktop)
    }
    expect(getFlexibleColumnWidths('TwoColumnsMidExpanded', 1, undefined, 'begin')).toEqual([100, 0, 0])
    expect(getFlexibleColumnWidths('TwoColumnsMidExpanded', 1, undefined, 'end')).toEqual([0, 100, 0])
  })

  it('uses separate layout data for tablet and desktop and rejects malformed distributions', () => {
    const data = {
      desktopLayoutData: { threeColumnsMidExpanded: '26/47/27', twoColumnsBeginExpanded: '55/-5/50' },
      tabletLayoutData: { threeColumnsMidExpanded: '0/60/40' },
    }
    expect(getFlexibleColumnWidths('ThreeColumnsMidExpanded', 3, data)).toEqual([26, 47, 27])
    expect(getFlexibleColumnWidths('ThreeColumnsMidExpanded', 2, data)).toEqual([0, 60, 40])
    expect(getFlexibleColumnWidths('ThreeColumnsMidExpanded', 2, data, undefined, 700)).toEqual([0, 67, 33])
    expect(getFlexibleColumnWidths('TwoColumnsBeginExpanded', 3, data)).toEqual([67, 33, 0])
  })

  it('reports responsive state and preserves slot state as columns and layout arrows change', async () => {
    let resize: ResizeObserverCallback | undefined
    vi.stubGlobal('ResizeObserver', class {
      constructor(callback: ResizeObserverCallback) { resize = callback }
      observe() {}
      disconnect() {}
    })
    const wrapper = mount(Ui5FlexibleColumnLayout, {
      props: { layout: 'ThreeColumnsMidExpanded', landmarkInfo: { middleColumnLabel: 'Order', lastColumnLabel: 'Line', middleColumnBackArrowLabel: 'Expand line' } },
      slots: { mid: () => h('input', { id: 'order' }) },
    })
    await wrapper.get('#order').setValue('Desktop')
    expect(wrapper.vm.getVisibleColumns()).toEqual(['begin', 'mid', 'end'])
    expect(wrapper.get('[aria-label="Order"]').attributes('role')).toBe('region')
    expect(wrapper.find('[aria-label="Expand line"]').exists()).toBe(true)
    const applyWidth = async (width: number) => {
      resize?.([{ target: wrapper.element, contentRect: { width, height: 500 } }] as unknown as ResizeObserverEntry[], {} as ResizeObserver)
      await nextTick()
    }
    await applyWidth(1100)
    expect(wrapper.vm.getVisibleColumns()).toEqual(['mid', 'end'])
    expect(wrapper.emitted('stateChange')?.at(-1)?.[0]).toMatchObject({ maxColumnsCount: 2, isResize: true })
    await applyWidth(800)
    expect(wrapper.vm.getVisibleColumns()).toEqual(['end'])
    expect(wrapper.find('[role="separator"]').exists()).toBe(false)
    await applyWidth(1400)
    expect((wrapper.get<HTMLInputElement>('#order').element).value).toBe('Desktop')
    await wrapper.get('[aria-label="Expand line"]').trigger('click')
    expect(wrapper.vm.getLayout()).toBe('ThreeColumnsEndExpanded')
    expect(wrapper.emitted('stateChange')?.at(-1)?.[0]).toMatchObject({ layout: 'ThreeColumnsEndExpanded', isNavigationArrow: true })
    wrapper.unmount()
  })

  it('uses each column’s own navigation history and honors cancellable events', async () => {
    const wrapper = mount(Ui5FlexibleColumnLayout, {
      props: {
        beginColumnPages: [{ id: 'first' }, { id: 'second' }, { id: 'blocked' }],
        initialBeginColumnPage: 'second',
        midColumnPages: [{ id: 'detail' }, { id: 'changed' }],
        onBeginColumnNavigate: (event) => {
          if (event.parameters.toId === 'blocked')
            event.preventDefault()
        },
      },
    })
    expect(wrapper.vm.getCurrentBeginColumnPage()?.id).toBe('second')
    wrapper.vm.to('first')
    wrapper.vm.to('blocked')
    wrapper.vm.toMidColumnPage('changed')
    wrapper.vm.backBeginColumn()
    await nextTick()
    expect(wrapper.vm.getCurrentBeginColumnPage()?.id).toBe('second')
    expect(wrapper.vm.getCurrentMidColumnPage()?.id).toBe('changed')
    expect(wrapper.emitted('beginColumnNavigate')).toHaveLength(3)
    expect(wrapper.emitted('afterBeginColumnNavigate')).toHaveLength(2)
    wrapper.vm.addEndColumnPage({ id: 'first-end' })
    expect(wrapper.vm.getEndColumnPages()).toEqual([{ id: 'first-end' }])
    wrapper.unmount()
  })

  it('resizes by keyboard and remembers the resulting split by layout', async () => {
    const wrapper = mount(Ui5FlexibleColumnLayout, { props: { layout: 'TwoColumnsBeginExpanded' } })
    await wrapper.get('[role="separator"]').trigger('keydown', { key: 'ArrowLeft' })
    expect(wrapper.vm.getColumnWidths()).toEqual([65.42, 34.58, 0])
    expect(wrapper.emitted('columnsDistributionChange')?.at(-1)?.[0]).toMatchObject({ media: 'desktop', columnsSizes: '65.42/34.58/0' })
    await wrapper.setProps({ layout: 'OneColumn' })
    expect(wrapper.vm.getColumnWidths()).toEqual([100, 0, 0])
    await wrapper.setProps({ layout: 'TwoColumnsBeginExpanded' })
    expect(wrapper.vm.getColumnWidths()).toEqual([65.42, 34.58, 0])
    wrapper.unmount()
  })

  it('snaps the end column closed and reopens it with the corresponding separator', async () => {
    const wrapper = mount(Ui5FlexibleColumnLayout, { props: { id: 'planning', layout: 'ThreeColumnsMidExpanded' } })
    await wrapper.get('#planning-separator-begin').trigger('keydown', { key: 'End' })
    expect(wrapper.vm.getLayout()).toBe('ThreeColumnsMidExpandedEndHidden')
    expect(wrapper.vm.getVisibleColumns()).toEqual(['begin', 'mid'])
    await wrapper.get('#planning-separator-end').trigger('keydown', { key: 'Home' })
    expect(wrapper.vm.getLayout()).toBe('ThreeColumnsMidExpanded')
    expect(wrapper.vm.getVisibleColumns()).toEqual(['begin', 'mid', 'end'])
    wrapper.unmount()
  })

  it('preserves the floorplan’s custom navigation and column slot API', () => {
    const wrapper = mount(Ui5FioriFlexibleLayout, {
      props: { layout: 'ThreeColumnsMidExpandedEndHidden' },
      slots: {
        navigation: scope => h('p', { id: 'navigation' }, scope.visible.join('/')),
        begin: scope => h('p', { 'id': 'list', 'data-active': scope.active }, 'List'),
        mid: scope => h('p', { 'id': 'detail', 'data-active': scope.active }, 'Details'),
      },
    })
    expect(wrapper.get('#navigation').text()).toBe('begin/mid')
    expect(wrapper.get('#list').text()).toBe('List')
    expect(wrapper.get('#list').attributes('data-active')).toBe('false')
    expect(wrapper.get('#detail').attributes('data-active')).toBe('true')
    wrapper.unmount()
  })
})
