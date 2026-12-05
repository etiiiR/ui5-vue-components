import type { Ui5GridPublicApi } from '../../packages/ui5-vue/src/ui5Grid'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import { blockLayoutRowArrangement, blockLayoutRowClasses, blockLayoutSize } from '../../packages/ui5-vue/src/ui5BlockLayout'
import Ui5BlockLayout from '../../packages/ui5-vue/src/Ui5BlockLayout.vue'
import Ui5BlockLayoutCell from '../../packages/ui5-vue/src/Ui5BlockLayoutCell.vue'
import Ui5BlockLayoutRow from '../../packages/ui5-vue/src/Ui5BlockLayoutRow.vue'
import { gridItemClasses, gridMediaForContainer, gridMediaForWindow, gridRootRendering } from '../../packages/ui5-vue/src/ui5Grid'
import Ui5Grid from '../../packages/ui5-vue/src/Ui5Grid.vue'
import { createUi5GridData } from '../../packages/ui5-vue/src/ui5GridData'

const defaults = { defaultSpan: 'XL3 L3 M6 S12', defaultIndent: 'XL0 L0 M0 S0', spanXLChanged: false, indentXLChanged: false }
const classesOf = (settings: Parameters<typeof createUi5GridData>[0] | null, grid = defaults) => gridItemClasses(settings ? createUi5GridData(settings) : null, grid)

describe('sap.ui.layout.Grid (SAPUI5 1.153 GridRenderer)', () => {
  it('derives the wrapper classes from GridData exactly like the renderer', () => {
    expect(classesOf(null)).toEqual(['sapUiRespGridSpanXL3', 'sapUiRespGridSpanL3', 'sapUiRespGridSpanM6', 'sapUiRespGridSpanS12'])
    // Without an XL value anywhere the XL span follows the L span (sapUiRespGridSpanXL4 at the end).
    expect(classesOf({ span: 'L4 M6 S12', indent: 'L2 M0' })).toEqual(['sapUiRespGridSpanL4', 'sapUiRespGridSpanM6', 'sapUiRespGridSpanS12', 'sapUiRespGridSpanXL4', 'sapUiRespGridIndentL2', 'sapUiRespGridIndentXL2'])
    expect(classesOf({ span: 'XL2 L4 M6 S12' })).toEqual(['sapUiRespGridSpanXL2', 'sapUiRespGridSpanL4', 'sapUiRespGridSpanM6', 'sapUiRespGridSpanS12'])
    expect(classesOf({ spanL: 6, spanM: 12, linebreakL: true })).toEqual(['sapUiRespGridBreakXL', 'sapUiRespGridBreakL', 'sapUiRespGridSpanL6', 'sapUiRespGridSpanM12', 'sapUiRespGridSpanS12', 'sapUiRespGridSpanXL6'])
    expect(classesOf({ span: 'L3 M6', moveForward: 'L1', visibleS: false })).toEqual(['sapUiRespGridSpanL3', 'sapUiRespGridSpanM6', 'sapUiRespGridSpanS12', 'sapUiRespGridSpanXL3', 'sapUiRespGridHiddenS', 'sapUiRespGridFwdL1'])
    expect(classesOf({ linebreak: true, indentL: 3 })).toEqual(['sapUiRespGridBreak', 'sapUiRespGridSpanL3', 'sapUiRespGridSpanM6', 'sapUiRespGridSpanS12', 'sapUiRespGridSpanXL3', 'sapUiRespGridIndentL3', 'sapUiRespGridIndentXL3'])
    // An explicitly set linebreakXL suppresses the XL break that linebreakL would add.
    expect(classesOf({ linebreakXL: false, linebreakL: true })).not.toContain('sapUiRespGridBreakXL')
    expect(classesOf(null, { ...defaults, defaultSpan: 'L4 M6', defaultIndent: 'L1' })).toEqual(['sapUiRespGridSpanXL4', 'sapUiRespGridSpanL4', 'sapUiRespGridSpanM6', 'sapUiRespGridSpanS12', 'sapUiRespGridIndentXL1', 'sapUiRespGridIndentL1'])
    expect(gridItemClasses(null, defaults, false)[0]).toBe('sapUiRespGridSpanInvisible')
  })

  it('renders the root classes, spacing, width and media ranges', () => {
    expect(gridRootRendering({ width: '80%', vSpacing: 0.5, hSpacing: 2, position: 'Center' }, 'Tablet')).toEqual({ classes: ['sapUiRespGrid', 'sapUiRespGridMedia-Std-Tablet', 'sapUiRespGridHSpace2', 'sapUiRespGridVSpace05', 'sapUiRespGridPosCenter'], width: 'calc(80% - 2rem)' })
    expect(gridRootRendering({ width: '50rem', vSpacing: 3, hSpacing: 0, position: 'Right' }, 'Phone')).toEqual({ classes: ['sapUiRespGrid', 'sapUiRespGridMedia-Std-Phone', 'sapUiRespGridHSpace0', 'sapUiRespGridVSpace1', 'sapUiRespGridPosRight'], width: '50rem' })
    expect([599, 600, 1023, 1024, 1439, 1440].map(gridMediaForWindow)).toEqual(['Phone', 'Tablet', 'Tablet', 'Desktop', 'Desktop', 'LargeDesktop'])
    expect([600, 601, 1024, 1025, 1440, 1441].map(gridMediaForContainer)).toEqual(['Phone', 'Tablet', 'Tablet', 'Desktop', 'Desktop', 'LargeDesktop'])
  })

  it('wraps content in -wrapperfor- divs, strips layoutData and fires mediaChanged for containerQuery', async () => {
    let width = 500
    const client = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(() => width)
    const offset = vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(() => width)
    const wrapper = mount(Ui5Grid, {
      attachTo: document.body,
      props: { id: 'grid', containerQuery: true, ariaLabelledBy: ['label'] },
      slots: { default: () => [h('span', { id: 'a', layoutData: { span: 'L6 M6 S6' } }, 'A'), h('span', { id: 'b', visible: false }, 'B')] },
    })
    await flushPromises()
    expect(wrapper.classes()).toEqual(['sapUiRespGrid', 'sapUiRespGridMedia-Std-Phone', 'sapUiRespGridHSpace1', 'sapUiRespGridVSpace1'])
    expect(wrapper.attributes('aria-labelledby')).toBe('label')
    expect(wrapper.get('#grid-wrapperfor-a').classes()).toEqual(['sapUiRespGridSpanL6', 'sapUiRespGridSpanM6', 'sapUiRespGridSpanS6', 'sapUiRespGridSpanXL6'])
    expect(wrapper.get('#a').attributes('layoutdata')).toBeUndefined()
    expect(wrapper.get('#grid-wrapperfor-b').classes()).toContain('sapUiRespGridSpanInvisible')
    width = 1200
    window.dispatchEvent(new Event('resize'))
    ;(wrapper.vm as unknown as Ui5GridPublicApi).setContainerQuery(true)
    await wrapper.setProps({ containerQuery: false })
    await wrapper.setProps({ containerQuery: true })
    await flushPromises()
    expect(wrapper.emitted('mediaChanged')?.at(-1)?.[0]).toMatchObject({ parameters: { media: 'Desktop' } })
    expect(wrapper.classes()).toContain('sapUiRespGridMedia-Std-Desktop')
    client.mockRestore()
    offset.mockRestore()
    wrapper.unmount()
  })
})

describe('sap.ui.layout.BlockLayout (SAPUI5 1.153 BlockLayout, BlockLayoutRow and BlockLayoutCell renderers)', () => {
  it('computes breakpoints, row color sets and cell arrangements', () => {
    expect([0, 599, 600, 1023, 1024, 1439, 1440].map(blockLayoutSize)).toEqual([null, 'S', 'M', 'M', 'L', 'L', 'XL'])
    expect(blockLayoutRowClasses([undefined, undefined, 'ColorSet2', 'ColorSet2', 'ColorSet2'])).toEqual(['sapUiBlockLayoutBackgroundColorSet1', 'sapUiBlockLayoutBackgroundColorSet2', 'sapUiBlockLayoutBackgroundColorSet2Inverted', 'sapUiBlockLayoutBackgroundColorSet2', 'sapUiBlockLayoutBackgroundColorSet2Inverted'])
    const cells = [{ width: 2 }, {}, { layoutData: { lSize: 3 } }]
    expect(blockLayoutRowArrangement(cells, 'S')).toEqual([[1], [1], [1]])
    expect(blockLayoutRowArrangement(cells, 'M')).toEqual([[1, 1], [1]])
    expect(blockLayoutRowArrangement([{}, {}, {}], 'M')).toEqual([[1, 1, 1]])
    expect(blockLayoutRowArrangement([{}, {}, {}, {}], 'M')).toEqual([[1, 1], [1, 1]])
    expect(blockLayoutRowArrangement(cells, 'L')).toEqual([[2, 1, 3]])
    expect(blockLayoutRowArrangement(cells, 'XL')).toEqual([[2, 1, 1]])
  })

  it('renders rows and cells once the breakpoint is known, with titles, flex sizes and accent cells', async () => {
    const client = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(function (this: HTMLElement) {
      return this.classList.contains('sapUiBlockLayout') ? 1100 : 0
    })
    const wrapper = mount(Ui5BlockLayout, {
      attachTo: document.body,
      props: { id: 'bl', background: 'Accent' },
      slots: {
        default: () => [
          h(Ui5BlockLayoutRow, { id: 'r0', accentCells: ['c1'] }, () => [
            h(Ui5BlockLayoutCell, { id: 'c0', title: 'Wide', width: 2 }, () => h('p', 'Text')),
            h(Ui5BlockLayoutCell, { id: 'c1', title: 'Accent', titleLevel: 'H4', titleAlignment: 'Center' }),
          ]),
          h(Ui5BlockLayoutRow, { id: 'r1', scrollable: true }, () => [h(Ui5BlockLayoutCell, { id: 'c2', width: 40 })]),
        ],
      },
    })
    await flushPromises()
    expect(wrapper.classes()).toEqual(['sapUiBlockLayout', 'sapUiBlockLayoutBackgroundAccent', 'sapUiBlockLayoutSizeL'])
    expect(wrapper.get('#r0').classes()).toEqual(['sapUiBlockLayoutRow', 'sapUiBlockHorizontalCellsRow', 'sapUiBlockLayoutBackgroundColorSet1'])
    expect(wrapper.get('#r1').classes()).toEqual(['sapUiBlockLayoutRow', 'sapUiBlockScrollingRow', 'sapUiBlockLayoutBackgroundColorSet2'])
    expect(wrapper.get('#r0 > div').attributes('style')).toBe('display: flex;')
    expect(wrapper.get('#c0').classes()).toEqual(['sapUiBlockLayoutCell', 'sapUiBlockLayoutOddCell', 'sapUiBlockHorizontalCell'])
    expect(wrapper.get('#c0').attributes('style')).toContain('flex: 2')
    expect(wrapper.get('#c0-Title').element.tagName).toBe('H2')
    expect(wrapper.get('#c0-Title').classes()).toEqual(['sapUiBlockCellTitle', 'sapUiBlockCellBegin'])
    expect(wrapper.get('#c1').classes()).toContain('sapUiBlockLayoutBackgroundColorSetGray2')
    expect(wrapper.get('#c1-Title').element.tagName).toBe('H4')
    expect(wrapper.get('#c1-Title').classes()).toEqual(['sapUiBlockCellTitle', 'sapUiBlockCellCenter', 'sapUiBlockCellTitleNoContent'])
    expect(wrapper.get('#c1 > .sapUiBlockCellContent').classes()).toContain('sapUiBlockCellCenteredContent')
    expect(wrapper.get('#c2').classes()).toEqual(['sapUiBlockLayoutCell', 'sapUiBlockLayoutOddCell', 'sapUiBlockScrollableCell'])
    expect(wrapper.get('#c2').attributes('style')).toBe('width: 40%;')
    client.mockRestore()
    wrapper.unmount()
  })
})
