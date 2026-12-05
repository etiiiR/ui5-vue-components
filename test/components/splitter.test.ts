import type { Ui5ResponsiveSplitterContainer, Ui5ResponsiveSplitterPane } from '../../packages/ui5-vue/src/ui5ResponsiveSplitter'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import Ui5PaneContainer from '../../packages/ui5-vue/src/Ui5PaneContainer.vue'
import { arrangeResponsiveSplitter, responsiveSplitterIntervals } from '../../packages/ui5-vue/src/ui5ResponsiveSplitter'
import Ui5ResponsiveSplitter from '../../packages/ui5-vue/src/Ui5ResponsiveSplitter.vue'
import Ui5SplitPane from '../../packages/ui5-vue/src/Ui5SplitPane.vue'
import { splitterCalculateSizes, splitterResizeLayouts, toSplitterAreaLayout } from '../../packages/ui5-vue/src/ui5Splitter'
import Ui5Splitter from '../../packages/ui5-vue/src/Ui5Splitter.vue'

const layouts = (...data: Array<Parameters<typeof toSplitterAreaLayout>[0]>) => data.map(toSplitterAreaLayout)
const wait = () => new Promise(resolve => setTimeout(resolve, 0))

describe('sap.ui.layout.Splitter (SAPUI5 1.153)', () => {
  it('calculates the area sizes like Splitter#_recalculateSizes', () => {
    // 690px available: 30% = 207, 150px fixed, the auto area gets the rest.
    expect(splitterCalculateSizes(layouts({ size: '30%' }, undefined, { size: '150px', minSize: 100 }), 690)).toEqual([207, 333, 150])
    expect(splitterCalculateSizes(layouts({ size: '5rem' }, { minSize: 60 }, undefined), 268)).toEqual([80, 94, 94])
    expect(splitterCalculateSizes(layouts({ minSize: 400 }, undefined, undefined), 690)).toEqual([400, 145, 145])
    // AssociativeSplitter: a single percentage area fills the splitter.
    expect(splitterCalculateSizes(layouts({ size: '30%' }), 500, true)).toEqual([500])
    expect(splitterCalculateSizes(layouts({ size: '30%' }), 500)).toEqual([150])
  })

  it('resizes the areas around a bar like Splitter#_resizeContents', () => {
    const start = layouts({ size: '30%' }, undefined, { size: '150px', minSize: 100, resizable: false })
    const moved = splitterResizeLayouts(start, 0, 20, [207, 333, 150], 690)
    expect(moved.layouts.map(layout => layout.size)).toEqual([`${227 * 100 / 690}%`, 'auto', '150px'])
    expect(moved.layouts[0]!.modified).toBe(true)
    // Moving past the minimum size of the second area stops there.
    expect(splitterResizeLayouts(layouts({ size: '100px' }, { size: '200px', minSize: 150 }), 0, 120, [100, 200], 300).layouts.map(layout => layout.size)).toEqual(['150px', '150px'])
  })

  it('renders sections, bars and the overlay and resizes by keyboard', async () => {
    const rect = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (this: HTMLElement) {
      return { width: this.classList.contains('sapUiLoSplitterBar') ? 16 : 0, height: 0 } as DOMRect
    })
    const client = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return this.classList.contains('sapUiLoSplitter') ? 722 : 0
    })
    const clientHeight = vi.spyOn(HTMLElement.prototype, 'clientHeight', 'get').mockImplementation(function (this: HTMLElement) {
      return this.classList.contains('sapUiLoSplitter') ? 300 : 0
    })
    const scroll = vi.spyOn(HTMLElement.prototype, 'scrollWidth', 'get').mockReturnValue(722)
    const scrollHeight = vi.spyOn(HTMLElement.prototype, 'scrollHeight', 'get').mockReturnValue(300)
    const wrapper = mount(Ui5Splitter, {
      attachTo: document.body,
      props: { id: 'sp' },
      slots: { default: () => [h('i', { layoutData: { size: '30%' } }, 'A'), h('i', 'B'), h('i', { layoutData: { size: '150px', resizable: false } }, 'C')] },
    })
    await flushPromises()
    await wait()
    expect(wrapper.classes()).toEqual(['sapUiLoSplitter', 'sapUiLoSplitterH'])
    expect(wrapper.findAll('section').map(section => section.attributes('style'))).toEqual(['width: 207px;', 'width: 333px;', 'width: 150px;'])
    const bars = wrapper.findAll('.sapUiLoSplitterBar')
    expect(bars[0]!.attributes()).toMatchObject({ 'role': 'separator', 'aria-orientation': 'vertical', 'tabindex': '0', 'title': 'Press ARROW keys to move', 'style': 'height: 300px;' })
    expect(bars[1]!.classes()).toContain('sapUiLoSplitterNoResize')
    expect(bars[1]!.attributes('tabindex')).toBe('-1')
    expect(wrapper.get('#sp-overlay #sp-overlayBar').classes()).toEqual(['sapUiLoSplitterOverlayBar'])
    expect(wrapper.find('#sp-splitbar-0 .sapUiLoSplitterBarGripIcon').attributes('aria-label')).toBe('vertical-grip')
    expect(wrapper.emitted('resize')?.[0]?.[0]).toMatchObject({ parameters: { oldSizes: [], newSizes: [207, 333, 150] } })
    await bars[0]!.trigger('keydown', { key: 'ArrowRight' })
    await wait()
    await flushPromises()
    expect(wrapper.findAll('section').map(section => section.attributes('style'))).toEqual(['width: 227px;', 'width: 313px;', 'width: 150px;'])
    for (const spy of [rect, client, clientHeight, scroll, scrollHeight])
      spy.mockRestore()
    wrapper.unmount()
  })
})

const pane = (requiredParentWidth: number, id?: string): Ui5ResponsiveSplitterPane => ({ kind: 'pane', id, demandPane: true, requiredParentWidth, content: null, layoutData: undefined })
function tree(): Ui5ResponsiveSplitterContainer {
  return {
    kind: 'container',
    id: 'root',
    orientation: 'Horizontal',
    layoutData: undefined,
    panes: [pane(400, 'p1'), { kind: 'container', id: 'nested', orientation: 'Vertical', layoutData: undefined, panes: [pane(600, 'p2'), pane(800, 'p3')] }, pane(1200, 'p4')],
  }
}

describe('sap.ui.layout.ResponsiveSplitter (SAPUI5 1.153)', () => {
  it('derives the width intervals and pages like _createWidthIntervals and _fillPageContent', () => {
    const intervals = responsiveSplitterIntervals(tree())
    expect(intervals.map(interval => [interval.from, interval.to, interval.pagesCount])).toEqual([[-Infinity, 400, 4], [400, 600, 4], [600, 800, 3], [800, 1200, 2], [1200, Infinity, 1]])
    const arrangement = arrangeResponsiveSplitter(tree(), 600, 4)
    expect(arrangement.hiddenPanes.map(hidden => hidden.id)).toEqual(['p3', 'p4'])
    const home = arrangement.pages[0]
    expect(home?.kind).toBe('splitter')
    expect(home?.kind === 'splitter' && home.areas.map(area => 'pane' in area ? area.pane.id : area.splitter.container.id)).toEqual(['p1', 'nested'])
    expect(arrangement.pages.slice(1).map(page => page?.kind === 'pane' ? page.pane.id : null)).toEqual(['p3', 'p4', null])
    expect(arrangeResponsiveSplitter(tree(), 600, 4, 'p4').defaultPageIndex).toBe(2)
  })

  it('renders the pages, invisible placeholders and the paginator', async () => {
    const client = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return this.classList.contains('sapUiResponsiveSplitter') ? 722 : 0
    })
    const wrapper = mount(Ui5ResponsiveSplitter, {
      attachTo: document.body,
      props: { id: 'rs' },
      slots: {
        default: () => h(Ui5PaneContainer, null, () => [
          h(Ui5SplitPane, { requiredParentWidth: 400 }, () => h('i', { id: 't1' }, 'Pane 1')),
          h(Ui5PaneContainer, { orientation: 'Vertical' }, () => [h(Ui5SplitPane, { requiredParentWidth: 600 }, () => h('i', { id: 't2' }, 'Pane 2')), h(Ui5SplitPane, { requiredParentWidth: 800 }, () => h('i', { id: 't3' }, 'Pane 3'))]),
          h(Ui5SplitPane, { requiredParentWidth: 1200 }, () => h('i', { id: 't4' }, 'Pane 4')),
        ]),
      },
    })
    await flushPromises()
    expect(wrapper.classes()).toEqual(['sapUiResponsiveSplitter', 'sapUiRSVisiblePaginator'])
    expect(wrapper.find('#rs-page0.sapUiResponsiveSplitterPage #t1').exists()).toBe(true)
    expect(wrapper.find('#t3').exists()).toBe(false)
    expect(wrapper.findAll('.sapUiHiddenPlaceholder').map(placeholder => placeholder.attributes('id'))).toEqual(['sap-ui-invisible-rs-page1', 'sap-ui-invisible-rs-page2', 'sap-ui-invisible-rs-page3'])
    expect(wrapper.get('#rs-pc-splitter-splitbar-0').attributes('title')).toBe('Resize between pane 1 and pane 2')
    const buttons = wrapper.findAll('[page-index]')
    expect(buttons.map(button => [button.attributes('title'), button.attributes('tabindex'), button.attributes('aria-selected'), button.classes('sapUiResponsiveSplitterHiddenElement')])).toEqual([
      ['Go to split screen 1 and 2', '0', 'true', false],
      ['Go to screen 3', '-1', 'false', false],
      ['Go to screen 4', '-1', 'false', false],
      [undefined, '0', 'false', true],
    ])
    await buttons[1]!.trigger('click')
    expect(wrapper.find('#rs-page1 #t3').exists()).toBe(true)
    expect(wrapper.find('#sap-ui-invisible-rs-page0').exists()).toBe(true)
    expect(wrapper.findAll('[page-index]')[1]!.classes()).toContain('sapUiResponsiveSplitterPaginatorSelectedButton')
    client.mockRestore()
    wrapper.unmount()
  })
})
