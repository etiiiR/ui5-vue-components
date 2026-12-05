import type { Ui5DynamicSideContentSettings } from '../../packages/ui5-vue/src/ui5DynamicSideContent'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import { cssGridBoxLayout, cssGridItemStyle, cssGridRange, cssGridResponsiveColumnRange, cssGridResponsiveState, cssGridSettingsStyle } from '../../packages/ui5-vue/src/ui5CSSGrid'
import Ui5CSSGrid from '../../packages/ui5-vue/src/Ui5CSSGrid.vue'
import { Ui5DynamicSideContentModel } from '../../packages/ui5-vue/src/ui5DynamicSideContent'
import Ui5DynamicSideContent from '../../packages/ui5-vue/src/Ui5DynamicSideContent.vue'
import { getUi5SideContentLabel } from '../../packages/ui5-vue/src/ui5DynamicSideContentMessages'

describe('sap.ui.layout.cssgrid.CSSGrid (SAPUI5 1.153)', () => {
  it('maps grid settings, box layouts, responsive ranges and item layout data', () => {
    expect(cssGridSettingsStyle({ gridTemplateColumns: 'repeat(3, 1fr)', gridGap: '1rem', gridAutoFlow: 'ColumnDense' })).toEqual([['grid-template-columns', 'repeat(3, 1fr)'], ['grid-gap', '1rem'], ['grid-auto-flow', 'column dense']])
    expect(cssGridBoxLayout({ type: 'GridBoxLayout', boxMinWidth: '10rem' })).toEqual({ hasBoxWidth: true, settings: { gridTemplateColumns: 'repeat(auto-fit, minmax(10rem, 1fr))', gridGap: '0.5rem 0.5rem' }, spanClasses: [] })
    expect(cssGridBoxLayout({ type: 'GridBoxLayout', boxesPerRowConfig: 'L4 S1' }).spanClasses).toEqual(['sapUiLayoutCSSGridBoxLayoutSpanXL7', 'sapUiLayoutCSSGridBoxLayoutSpanL4', 'sapUiLayoutCSSGridBoxLayoutSpanM4', 'sapUiLayoutCSSGridBoxLayoutSpanS1'])
    expect([599, 600, 1023, 1024, 1440].map(cssGridRange)).toEqual(['Phone', 'Tablet', 'Tablet', 'Desktop', 'LargeDesktop'])
    expect(cssGridResponsiveState({ type: 'GridResponsiveLayout', layout: { gridGap: '1rem' }, layoutM: { gridGap: '2rem' } }, 'Desktop')).toEqual({ sizeClass: 'sapUiLayoutCSSGridL', activeLayout: 'layout', settings: { gridGap: '1rem' } })
    expect([599, 1000, 1279, 1439, 1679, 1919, 1920].map(cssGridResponsiveColumnRange)).toEqual(['S', 'M', 'ML', 'L', 'XL', 'XXL', 'XXXL'])
    expect(cssGridItemStyle({ gridColumn: 'span 2', gridRow: '0' })).toEqual([['grid-column', 'span 2'], ['grid-row', '0']])
    // The empty grid-column shorthand applied afterwards removes the start / end longhands (SAPUI5 quirk).
    expect(cssGridItemStyle({ gridColumnStart: '1', gridColumnEnd: '3' })).toEqual([])
    expect(cssGridItemStyle({ type: 'ResponsiveColumnItemLayoutData', columns: 3 })).toEqual([['grid-row', 'span 1'], ['grid-column', 'span 3']])
  })

  it('renders the grid styles and item styles', async () => {
    const wrapper = mount(Ui5CSSGrid, {
      props: { id: 'g', gridTemplateColumns: '1fr 1fr', gridRowGap: '1rem' },
      slots: { default: () => [h('span', { id: 'a', layoutData: { gridColumn: 'span 2' } }, 'A'), h('span', { id: 'b' }, 'B')] },
    })
    expect(wrapper.classes()).toEqual(['sapUiLayoutCSSGrid'])
    expect(wrapper.attributes('style')).toBe('width: 100%; display: grid; grid-template-columns: 1fr 1fr; grid-row-gap: 1rem; grid-auto-flow: row;')
    expect(wrapper.get('#a').attributes('style')).toBe('grid-column: span 2;')
    expect(wrapper.get('#b').attributes('style')).toBeUndefined()
    await wrapper.setProps({ customLayout: { type: 'GridBoxLayout', boxWidth: '8rem' } })
    expect(wrapper.classes()).toEqual(['sapUiLayoutCSSGrid', 'sapUiLayoutCSSGridBoxLayoutContainer'])
    expect(wrapper.attributes('style')!.replace(/;$/, '').split('; ').sort()).toEqual(['display: grid', 'grid-auto-flow: row', 'grid-gap: 0.5rem 0.5rem', 'grid-template-columns: repeat(auto-fit, 8rem)', 'width: 100%'])
    expect(wrapper.get('#b').classes()).toEqual(['sapUiLayoutCSSGridItem'])
  })

  it('switches responsive settings when the viewport crosses a breakpoint', async () => {
    const width = vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(599)
    const wrapper = mount(Ui5CSSGrid, {
      props: {
        customLayout: {
          type: 'GridResponsiveLayout',
          layoutS: { gridTemplateColumns: '1fr' },
          layoutM: { gridTemplateColumns: '1fr 1fr' },
        },
      },
    })
    try {
      expect(wrapper.classes()).toContain('sapUiLayoutCSSGridS')
      expect(wrapper.element.style.gridTemplateColumns).toBe('1fr')
      width.mockReturnValue(600)
      window.dispatchEvent(new Event('resize'))
      await flushPromises()
      expect(wrapper.classes()).toContain('sapUiLayoutCSSGridM')
      expect(wrapper.element.style.gridTemplateColumns).toBe('1fr 1fr')
      expect(wrapper.emitted('layoutChange')).toEqual([[expect.objectContaining({ parameters: { layout: 'layoutM' } })]])
    }
    finally {
      wrapper.unmount()
      width.mockRestore()
    }
  })
})

function settings(overrides: Partial<Ui5DynamicSideContentSettings> = {}): Ui5DynamicSideContentSettings {
  return {
    showSideContent: true,
    showMainContent: true,
    sideContentVisibility: 'ShowAboveS',
    sideContentFallDown: 'OnMinimumWidth',
    sideContentWidthM: null,
    sideContentWidthL: null,
    sideContentWidthXL: null,
    equalSplit: false,
    containerQuery: false,
    sideContentPosition: 'End',
    ...overrides,
  }
}
const cells = (model: Ui5DynamicSideContentModel) => [model.main, model.side].map(cell => `${cell.classes.join(' ')} | ${[...cell.style].map(([name, value]) => `${name}:${value}`).join(';')}`)

describe('sap.ui.layout.DynamicSideContent (SAPUI5 1.153)', () => {
  it('lays out the cells per breakpoint like _setResizeData / _changeGridState', () => {
    const l = new Ui5DynamicSideContentModel(settings())
    l.render(1100, 0)
    expect(l.breakpoint).toBe('L')
    expect(cells(l)).toEqual([
      'sapUiDSCSpan8 sapUiDSCM sapUiScrollDelegate | height:100%;float:left;overflow:hidden auto',
      'sapUiDSCSpan4 sapUiDSCS sapUiScrollDelegate | height:100%;float:left;overflow:hidden auto',
    ])
    // M with a side content wider than 320px: fixed side content (spans 4 + 8 on one line, so the cells float).
    const m = new Ui5DynamicSideContentModel(settings())
    m.render(1000, 0)
    expect(cells(m)[1]).toBe('sapUiDSCSCFixed sapUiDSCS sapUiScrollDelegate | height:100%;float:left;overflow:hidden auto')
    // S: only the main content, toggle switches to the side content.
    const s = new Ui5DynamicSideContentModel(settings())
    s.render(500, 0)
    expect([s.isMainContentVisible(), s.isSideContentVisible()]).toEqual([true, false])
    s.toggle()
    expect([s.isMainContentVisible(), s.isSideContentVisible()]).toEqual([false, true])
    expect(cells(s)[0]).toContain('sapUiHidden')
    // XL with a side content width: no span classes after the span change re-rendering, widths as calc().
    const xl = new Ui5DynamicSideContentModel(settings({ sideContentWidthXL: '20rem' }))
    xl.render(1500, 0)
    xl.render(1500, 0)
    expect(cells(xl)).toEqual([
      'sapUiDSCM sapUiScrollDelegate | height:100%;width:calc(100% - 20rem);float:left;overflow:hidden auto',
      'sapUiDSCS sapUiScrollDelegate | height:100%;width:20rem;float:left;overflow:hidden auto',
    ])
  })

  it('fires breakpointChanged on resize, renders the aside and localizes its label', async () => {
    const width = vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(1100)
    const wrapper = mount(Ui5DynamicSideContent, {
      attachTo: document.body,
      props: { id: 'dsc', sideContentPosition: 'Begin' },
      slots: { default: () => 'Main', sideContent: () => h('button', 'Side') },
    })
    await flushPromises()
    const [side, main] = wrapper.findAll('#dsc > *')
    expect(side!.element.tagName).toBe('ASIDE')
    expect(side!.attributes()).toMatchObject({ 'id': 'dsc-SCGridCell', 'role': 'complementary', 'aria-label': 'Side Content' })
    expect(main!.attributes('id')).toBe('dsc-MCGridCell')
    expect(main!.classes()).toEqual(['sapUiDSCSpan8', 'sapUiDSCM', 'sapUiScrollDelegate'])
    expect(wrapper.vm.getScrollDelegate(wrapper.get('button').element)).toBe(side!.element)
    width.mockReturnValue(1500)
    window.dispatchEvent(new Event('resize'))
    await flushPromises()
    expect(wrapper.emitted('breakpointChanged')?.[0]?.[0]).toMatchObject({ parameters: { currentBreakpoint: 'XL' } })
    expect(wrapper.get('#dsc-MCGridCell').classes()).toContain('sapUiDSCSpan9')
    expect(getUi5SideContentLabel('de-DE')).toBe('Nebeninhalt')
    expect(getUi5SideContentLabel('zh-CN')).toBe('侧面内容')
    await wrapper.setProps({ showSideContent: false })
    expect(wrapper.vm.getScrollDelegate(wrapper.get('button').element)).toBeUndefined()
    width.mockRestore()
    wrapper.unmount()
  })
})
