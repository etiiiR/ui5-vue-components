import type { Ui5BlockBaseFormAdjustment } from '../../packages/ui5-vue/src/ui5ObjectPage'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import Ui5BlockBase from '../../packages/ui5-vue/src/Ui5BlockBase.vue'
import Ui5Button from '../../packages/ui5-vue/src/Ui5Button.vue'
import Ui5Form from '../../packages/ui5-vue/src/Ui5Form.vue'
import { ui5ObjectPageBlockColumns, ui5ObjectPageFormatLandmarkInfo, ui5ObjectPageGridData, ui5ObjectPageHeaderTitleParts, ui5ObjectPageLazyLoadingPreload, ui5ObjectPageLowestImportanceToShow, ui5ObjectPageNavigationIndex, ui5ObjectPageShouldBeHidden, ui5ObjectPageSubSectionsToPreload, ui5ObjectPageUxRules } from '../../packages/ui5-vue/src/ui5ObjectPage'
import Ui5ObjectPageDynamicHeaderTitle from '../../packages/ui5-vue/src/Ui5ObjectPageDynamicHeaderTitle.vue'
import Ui5ObjectPageHeader from '../../packages/ui5-vue/src/Ui5ObjectPageHeader.vue'
import Ui5ObjectPageHeaderActionButton from '../../packages/ui5-vue/src/Ui5ObjectPageHeaderActionButton.vue'
import Ui5ObjectPageLayout from '../../packages/ui5-vue/src/Ui5ObjectPageLayout.vue'
import Ui5ObjectPageLazyLoader from '../../packages/ui5-vue/src/Ui5ObjectPageLazyLoader.vue'
import Ui5ObjectPageSection from '../../packages/ui5-vue/src/Ui5ObjectPageSection.vue'
import Ui5ObjectPageSubSection from '../../packages/ui5-vue/src/Ui5ObjectPageSubSection.vue'
import Ui5OverflowToolbar from '../../packages/ui5-vue/src/Ui5OverflowToolbar.vue'
import Ui5Text from '../../packages/ui5-vue/src/Ui5Text.vue'
import Ui5Title from '../../packages/ui5-vue/src/Ui5Title.vue'

async function settle() {
  for (let attempt = 0; attempt < 4; attempt++)
    await nextTick()
}

describe('sap.uxap.ObjectPageLayout UX rules (SAPUI5 1.153 _applyUxRules / _assignLayoutData)', () => {
  it('promotes a single titled subsection, hides empty ones and needs two sections for the anchor bar', () => {
    const state = ui5ObjectPageUxRules([
      { id: 's0', title: 'General', visible: true, subSections: [{ id: 's0a', title: 'Info', visible: true, blocks: 1 }, { id: 's0b', title: 'More', visible: true, blocks: 1 }] },
      { id: 's1', title: 'Notes', visible: true, subSections: [{ id: 's1a', title: 'Sub', visible: true, blocks: 1 }] },
      { id: 's2', title: 'Empty', visible: true, subSections: [{ id: 's2a', title: 'Nothing', visible: true, blocks: 0 }] },
      { id: 's3', title: 'Untitled', visible: true, subSections: [{ id: 's3a', title: '', visible: true, blocks: 1 }] },
    ])
    expect(state.visibleSections).toEqual(['s0', 's1', 's3'])
    expect([state.sections.s0!.hasPromotedSubSection, state.sections.s1!.hasPromotedSubSection, state.sections.s3!.hasPromotedSubSection]).toEqual([false, true, false])
    // The anchor shows the promoted subsection's title.
    expect([state.sections.s0!.anchorTitle, state.sections.s1!.anchorTitle]).toEqual(['General', 'Sub'])
    expect(state.sections.s2!.visible).toBe(false)
    expect(state.sections.s0!.firstVisible).toBe(true)
    expect(state.anchorBarVisible).toBe(true)
    expect(ui5ObjectPageUxRules([state.sections.s0 && { id: 's0', title: 'A', visible: true, subSections: [{ id: 'x', title: 'X', visible: true, blocks: 1 }] }].filter(Boolean) as never).anchorBarVisible).toBe(false)
    // TitleOnLeft never promotes.
    expect(ui5ObjectPageUxRules([{ id: 's', title: 'S', visible: true, subSections: [{ id: 'a', title: 'A', visible: true, blocks: 1 }] }], 'TitleOnLeft').sections.s!.hasPromotedSubSection).toBe(false)
  })

  it('spans subsections over all columns and shares the block columns', () => {
    // Subsections ("all" = 4 columns) each take a full line.
    expect(ui5ObjectPageGridData([{ min: 4, autoExtend: true }, { min: 4, autoExtend: true }], { M: 2, L: 3, XL: 4 })).toEqual([
      { spanS: 12, spanM: 12, spanL: 12, spanXL: 12, linebreakM: false, linebreakL: false, linebreakXL: false },
      { spanS: 12, spanM: 12, spanL: 12, spanXL: 12, linebreakM: true, linebreakL: true, linebreakXL: true },
    ])
    // Two 1-column blocks: halves on M; the first extends over the free columns on L (2 of 3) and XL (3 of 4).
    const blocks = ui5ObjectPageGridData([{ min: 1, autoExtend: true }, { min: 1, autoExtend: true }], ui5ObjectPageBlockColumns('TitleOnTop', false))
    expect(blocks.map(data => [data.spanM, data.spanL, data.spanXL])).toEqual([[6, 8, 9], [6, 4, 3]])
    expect(ui5ObjectPageBlockColumns('TitleOnLeft', true)).toEqual({ M: 2, L: 1, XL: 3 })
  })
})

function page(props: Record<string, unknown> = {}, sections = 3) {
  return mount(Ui5ObjectPageLayout, {
    attachTo: document.body,
    props: { id: 'op', height: '600px', ...props },
    slots: {
      headerTitle: () => h(Ui5ObjectPageDynamicHeaderTitle, { id: 'op-title' }, { heading: () => h(Ui5Title, { id: 'op-heading', text: 'Order 4711' }) }),
      headerContent: () => h(Ui5Text, { id: 'op-hc', text: 'Header content' }),
      default: () => Array.from({ length: sections }, (_, index) => h(Ui5ObjectPageSection, { id: `s${index}`, title: `Section ${index}` }, () =>
        h(Ui5ObjectPageSubSection, { id: `s${index}ss0`, title: `Sub ${index}` }, () => h(Ui5Text, { id: `t${index}`, text: `Content ${index}` })))),
    },
  })
}

describe('sap.uxap.ObjectPageLayout rendering', () => {
  it('renders the SAPUI5 title area, scroll wrapper, header content, anchor bar and sections', async () => {
    const wrapper = page()
    try {
      await settle()
      const root = wrapper.get('#op')
      expect(root.classes()).toEqual(expect.arrayContaining(['sapUxAPObjectPageLayout', 'sapUxAPObjectPageHasDynamicTitle', 'sapUxAPObjectPageLayoutTitleClickEnabled', 'sapUxAPObjectPageLayoutHeaderPinnable']))
      expect(root.attributes()).toMatchObject({ 'role': 'main', 'aria-label': 'Object details Object page', 'style': 'height: 600px;' })
      expect(wrapper.get('#op-headerTitle').attributes()).toMatchObject({ 'role': 'banner', 'aria-label': 'Order 4711 Header area Object page header' })
      expect(wrapper.get('#op-headerTitle > #op-title').classes()).toContain('sapFDynamicPageTitle')
      expect(wrapper.get('#op-stickyAnchorBar').attributes('aria-hidden')).toBe('true')
      const headerContent = wrapper.get('#op-opwrapper > #op-scroll > #op-headerContent > #op-OPHeaderContent')
      expect(headerContent.classes()).toEqual(['sapContrastPlus', 'sapFDynamicPageHeader', 'sapFDynamicPageHeaderWithContent', 'sapFDynamicPageHeaderPinnable'])
      expect(headerContent.find('#op-OPHeaderContent-collapseBtn').exists()).toBe(true)
      expect(headerContent.find('#op-OPHeaderContent-pinBtn').exists()).toBe(true)
      // The anchor bar: an Inline IconTabHeader with a tab per section, labelled by the promoted subsection title.
      const anchorBar = wrapper.get('#op-anchorBar > #op-anchBar')
      expect(anchorBar.classes()).toEqual(expect.arrayContaining(['sapMITH', 'sapMITBInLine', 'sapUxAPAnchorBarUpperCase']))
      expect(anchorBar.attributes('aria-label')).toBe('Sections')
      expect(anchorBar.findAll('[role="tab"]').map(tab => [tab.attributes('id'), tab.text()])).toEqual([['op-anchBar-s0-anchor', 'Sub 0'], ['op-anchBar-s1-anchor', 'Sub 1'], ['op-anchBar-s2-anchor', 'Sub 2']])
      expect(anchorBar.get('#op-anchBar-s0-anchor').attributes()).toMatchObject({ 'aria-selected': 'true', 'tabindex': '0' })
      // A section with a promoted subsection: no section title, labelled by the subsection title.
      const section = wrapper.get('#op-sectionsContainer > #s0')
      expect(section.classes()).toEqual(['sapUxAPObjectPageSection', 'sapUxAPObjectPageSectionNoTitle', 'sapUxAPObjectPageSectionFirstVisible'])
      expect(section.attributes()).toMatchObject({ 'role': 'region', 'aria-labelledby': 's0ss0-headerTitle', 'tabindex': '0' })
      expect(wrapper.get('#s1').attributes('tabindex')).toBe('-1')
      expect(wrapper.get('#s0-header').classes()).toEqual(['sapUxAPObjectPageSectionHeader', 'sapUxAPObjectPageSectionHeaderHidden'])
      const sub = wrapper.get('#s0-innerGrid > #s0-innerGrid-wrapperfor-s0ss0 > #s0ss0')
      expect(sub.classes()).toEqual(['sapUxAPObjectPageSubSection', 'ui-helper-clearfix', 'sapUxAPObjectPageSubSectionPromoted', 'sapUxAPObjectPageSubSectionFocusable'])
      expect(sub.attributes('role')).toBeUndefined()
      expect(wrapper.get('#s0ss0-headerTitle').element.tagName).toBe('H3')
      expect(wrapper.get('#s0ss0-headerTitle').classes()).toEqual(expect.arrayContaining(['sapMTitleStyleH4', 'sapMTitleNoWrap', 'sapUxAPObjectPageSubSectionTitle']))
      expect(wrapper.get('#s0ss0-innerGrid-wrapperfor-t0').classes()).toEqual(['sapUiRespGridSpanXL12', 'sapUiRespGridSpanL12', 'sapUiRespGridSpanM12', 'sapUiRespGridSpanS12'])
      expect(wrapper.get('#s0ss0--seeMore').text()).toBe('Show More')
      expect(wrapper.find('#op-spacer').exists()).toBe(true)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('shows the section title and sub tabs for several subsections and hides the anchor bar for one section', async () => {
    const wrapper = mount(Ui5ObjectPageLayout, {
      attachTo: document.body,
      props: { id: 'op' },
      slots: {
        default: () => [
          h(Ui5ObjectPageSection, { id: 's0', title: 'General' }, () => [
            h(Ui5ObjectPageSubSection, { id: 'a', title: 'Info' }, () => h(Ui5Text, { text: 'A' })),
            h(Ui5ObjectPageSubSection, { id: 'b', title: 'More info' }, () => h(Ui5Text, { text: 'B' })),
          ]),
          h(Ui5ObjectPageSection, { id: 's1', title: 'Notes' }, () => h(Ui5ObjectPageSubSection, { id: 'c' }, () => h(Ui5Text, { text: 'C' }))),
        ],
      },
    })
    try {
      await settle()
      expect(wrapper.get('#op').classes()).toContain('sapUxAPObjectPageLayoutNoHeaderContent')
      expect(wrapper.get('#op').classes()).not.toContain('sapUxAPObjectPageLayoutTitleClickEnabled')
      expect(wrapper.get('#s0').attributes('aria-labelledby')).toBe('s0-title')
      expect(wrapper.get('#s0-header').classes()).toEqual(['sapUxAPObjectPageSectionHeader', 'sapUxAPObjectPageSectionHeaderCompact'])
      expect(wrapper.get('#s0-title').classes()).toEqual(expect.arrayContaining(['sapUxAPObjectPageSectionTitle', 'sapUxAPObjectPageSectionTitleUppercase']))
      expect(wrapper.get('#a').attributes()).toMatchObject({ 'role': 'region', 'aria-labelledby': 'a-headerTitle', 'tabindex': '0' })
      expect(wrapper.get('#b').attributes('tabindex')).toBe('-1')
      expect(wrapper.get('#a-headerTitle').element.tagName).toBe('H4')
      expect(wrapper.get('#s0-innerGrid-wrapperfor-b').classes()).toEqual(expect.arrayContaining(['sapUiRespGridBreakXL', 'sapUiRespGridBreakL', 'sapUiRespGridBreakM']))
      const tab = wrapper.get('#op-anchBar-s0-anchor')
      expect(tab.classes()).toContain('sapMITBFilterWithItems')
      expect(tab.attributes('aria-haspopup')).toBe('menu')
      expect(tab.find('#op-anchBar-s0-anchor-expandButton.sapMITBFilterExpandBtn').exists()).toBe(true)
      // An untitled single subsection is neither promoted nor focusable.
      expect(wrapper.get('#c').attributes('tabindex')).toBeUndefined()
      expect(wrapper.get('#s1').attributes('aria-labelledby')).toBe('s1-title')
    }
    finally {
      wrapper.unmount()
    }
    const single = page({}, 1)
    try {
      await settle()
      expect(single.get('#op').classes()).toEqual(expect.arrayContaining(['sapUxAPObjectPageLayoutNoAnchorBar', 'sapUxAPObjectPageNoNavigation']))
      expect(single.find('#op-anchBar').exists()).toBe(false)
      expect(single.get('#op-sectionsContainer').classes()).toContain('sapUxAPObjectPageContainerNoBar')
    }
    finally {
      single.unmount()
    }
  })

  it('selects and navigates to a section from the anchor bar and pins the header into the title area', async () => {
    const wrapper = page()
    try {
      await settle()
      await wrapper.get('#op-anchBar-s2-anchor').trigger('click')
      expect(wrapper.emitted('update:selectedSection')?.at(-1)).toEqual(['s2'])
      expect(wrapper.emitted('navigate')?.at(-1)).toEqual([{ section: 's2', subSection: null }])
      expect(wrapper.get('#op-anchBar-s2-anchor').attributes('aria-selected')).toBe('true')

      await wrapper.get('#op-OPHeaderContent-pinBtn').trigger('click')
      await settle()
      expect(wrapper.emitted('update:headerContentPinned')?.at(-1)).toEqual([true])
      expect(wrapper.get('#op').classes()).toContain('sapUxAPObjectPageLayoutHeaderPinned')
      // Pinned: the header content and the anchor bar move into the title area, keeping their instances.
      expect(wrapper.find('#op-stickyHeaderContent > #op-OPHeaderContent').exists()).toBe(true)
      expect(wrapper.find('#op-stickyAnchorBar > #op-anchBar').exists()).toBe(true)
      expect(wrapper.get('#op-stickyAnchorBar').attributes('aria-hidden')).toBeUndefined()

      // Collapsing the header unpins it and snaps the title.
      await wrapper.get('#op-OPHeaderContent-collapseBtn').trigger('click')
      await settle()
      expect(wrapper.emitted('update:headerContentPinned')?.at(-1)).toEqual([false])
      expect(wrapper.get('#op-headerTitle').classes()).toContain('sapUxAPObjectPageHeaderStickied')
      expect(wrapper.find('#op-title-expandBtn').exists()).toBe(true)
      expect(wrapper.find('#op-headerContent > #op-OPHeaderContent').exists()).toBe(true)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('shows the more blocks with See More and hides them again with See Less', async () => {
    const wrapper = mount(Ui5ObjectPageSubSection, {
      props: { id: 'sub', title: 'Details' },
      slots: { default: () => h(Ui5Text, { id: 'b1', text: 'Block' }), moreBlocks: () => h(Ui5Text, { id: 'b2', text: 'More block' }) },
    })
    expect(wrapper.classes()).toContain('sapUxAPObjectPageSubSectionWithSeeMore')
    expect(wrapper.find('#b2').exists()).toBe(false)
    expect(wrapper.get('#sub--seeMore').classes()).toContain('sapUxAPSubSectionSeeMoreButtonVisible')
    await wrapper.get('#sub--seeMore').trigger('click')
    expect(wrapper.emitted('update:mode')?.at(-1)).toEqual(['Expanded'])
    expect(wrapper.find('#b2').exists()).toBe(true)
    expect(wrapper.find('#sub--seeLess').exists()).toBe(true)
    expect(wrapper.find('#sap-ui-invisible-sub--seeMore').exists()).toBe(true)
    await wrapper.get('#sub--seeLess').trigger('click')
    expect(wrapper.find('#b2').exists()).toBe(false)
  })
})

describe('sap.uxap.ObjectPageAccessibleLandmarkInfo and the footer', () => {
  it('formats the landmark roles and labels like _formatLandmarkInfo', () => {
    expect(ui5ObjectPageFormatLandmarkInfo(null, 'Root')).toEqual({})
    expect(ui5ObjectPageFormatLandmarkInfo({}, 'Header')).toEqual({ role: 'banner', label: '' })
    expect(ui5ObjectPageFormatLandmarkInfo({ rootRole: 'Region', rootLabel: 'Orders' }, 'Root')).toEqual({ role: 'region', label: 'Orders' })
    expect(ui5ObjectPageFormatLandmarkInfo({ footerRole: 'None', footerLabel: 'x' }, 'Footer')).toEqual({ role: '', label: '' })
    expect(ui5ObjectPageFormatLandmarkInfo({}, 'Content')).toEqual({ role: '', label: '' })
  })

  it('applies the landmark info to the parts and labels the floating footer toolbar', async () => {
    const wrapper = mount(Ui5ObjectPageLayout, {
      attachTo: document.body,
      props: { id: 'op', showFooter: true, landmarkInfo: { rootRole: 'Region', rootLabel: 'Order page', headerRole: 'None', contentRole: 'Region', contentLabel: 'Order sections', navigationLabel: 'Order navigation', footerLabel: 'Order actions' } },
      slots: {
        default: () => [0, 1].map(index => h(Ui5ObjectPageSection, { id: `s${index}`, title: `Section ${index}` }, () =>
          h(Ui5ObjectPageSubSection, { id: `s${index}a`, title: `Sub ${index}` }, () => h(Ui5Text, { text: 'x' })))),
        footer: () => h(Ui5OverflowToolbar, { id: 'op-footer' }, () => h(Ui5Button, { id: 'op-save', text: 'Save', type: 'Emphasized' })),
      },
    })
    try {
      await settle()
      expect(wrapper.get('#op').attributes()).toMatchObject({ 'role': 'region', 'aria-label': 'Order page' })
      // headerRole None: a <header> without role and label.
      const header = wrapper.get('#op-headerTitle')
      expect(header.element.tagName).toBe('HEADER')
      expect([header.attributes('role'), header.attributes('aria-label')]).toEqual([undefined, undefined])
      expect(wrapper.get('#op-sectionsContainer').attributes()).toMatchObject({ 'role': 'region', 'aria-label': 'Order sections' })
      expect(wrapper.get('#op-anchBar').attributes()).toMatchObject({ 'role': 'navigation', 'aria-label': 'Order navigation' })
      // A footer landmark role renders a <div>; the footer control floats and is labelled "Footer actions".
      const footer = wrapper.get('#op-footerWrapper')
      expect(footer.element.tagName).toBe('DIV')
      expect(footer.attributes()).toMatchObject({ 'role': 'region', 'aria-label': 'Order actions' })
      expect(wrapper.get('#op').classes()).toContain('sapUxAPObjectPageLayoutFooterVisible')
      expect(wrapper.get('#op-footer').classes()).toContain('sapUxAPObjectPageFloatingFooter')
      // The "Footer actions" label is an association: like SAPUI5, a toolbar without role does not write it.
      expect(wrapper.get('#op-footer').attributes('aria-labelledby')).toBeUndefined()
      expect(document.getElementById('op-footer-FooterActions-InvisibleText')?.textContent).toBe('Footer actions')
      // A text button in a toolbar references its own text; its semantic type describes it.
      expect(wrapper.get('#op-save').attributes()).toMatchObject({ 'aria-labelledby': 'op-save-content', 'aria-describedby': 'op-save-typeText' })
      expect(document.getElementById('op-save-typeText')?.textContent).toBe('Default Action')
    }
    finally {
      wrapper.unmount()
    }
    const plain = page()
    try {
      await settle()
      expect(plain.get('#op-headerTitle').attributes('role')).toBe('banner')
      expect(plain.get('#op-sectionsContainer').attributes('role')).toBeUndefined()
      expect(plain.get('#op-anchBar').attributes('role')).toBe('navigation')
    }
    finally {
      plain.unmount()
    }
  })
})

describe('sap.uxap.ObjectPageLayout useIconTabBar', () => {
  it('renders only the selected section, labelled by its tab, and switches sections from the anchor bar', async () => {
    const wrapper = mount(Ui5ObjectPageLayout, {
      attachTo: document.body,
      props: { id: 'op', useIconTabBar: true },
      slots: {
        default: () => [
          h(Ui5ObjectPageSection, { id: 's0', title: 'General' }, () => [
            h(Ui5ObjectPageSubSection, { id: 'a', title: 'Info' }, () => h(Ui5Text, { text: 'A' })),
            h(Ui5ObjectPageSubSection, { id: 'b', title: 'More info' }, () => h(Ui5Text, { text: 'B' })),
          ]),
          h(Ui5ObjectPageSection, { id: 's1', title: 'Notes' }, () => h(Ui5ObjectPageSubSection, { id: 'c', title: 'Sub' }, () => h(Ui5Text, { text: 'C' }))),
        ],
      },
    })
    try {
      await settle()
      expect(wrapper.get('#op').classes()).toContain('sapUxAPObjectPageLayoutIconTabBar')
      expect(wrapper.findAll('#op-sectionsContainer > section').map(section => section.attributes('id'))).toEqual(['s0'])
      const section = wrapper.get('#s0')
      expect(section.classes()).toEqual(['sapUxAPObjectPageSection', 'sapUxAPObjectPageSectionNoTitle', 'sapUxAPObjectPageSectionFirstVisible'])
      expect(section.attributes()).toMatchObject({ 'aria-labelledby': 'op-anchBar-s0-anchor', 'tabindex': '0' })
      expect(wrapper.find('#s0-title').exists()).toBe(false)
      // Not promoted subsections keep their titles; the sub tabs describe the tab list.
      expect(wrapper.get('#a-headerTitle').text()).toBe('Info')
      expect(wrapper.get('#op-anchBar-head').attributes('aria-describedby')).toBe('op-anchBar-splitTabDescription')

      await wrapper.get('#op-anchBar-s1-anchor').trigger('click')
      await settle()
      expect(wrapper.emitted('update:selectedSection')?.at(-1)).toEqual(['s1'])
      expect(wrapper.findAll('#op-sectionsContainer > section').map(item => item.attributes('id'))).toEqual(['s1'])
      // The promoted subsection hides its title: the tab names it.
      expect(wrapper.get('#c').classes()).toEqual(['sapUxAPObjectPageSubSection', 'ui-helper-clearfix', 'sapUxAPObjectPageSubSectionPromoted'])
      expect(wrapper.find('#c-header').exists()).toBe(false)
      expect(wrapper.get('#s1').attributes('aria-labelledby')).toBe('op-anchBar-s1-anchor')
    }
    finally {
      wrapper.unmount()
    }
  })
})

describe('sap.uxap.BlockBase', () => {
  it('shows the view of the subsection mode, spans by columnLayout and turns on See More', async () => {
    const block = (id: string, props: Record<string, unknown> = {}) => h(Ui5BlockBase, { id, ...props }, {
      collapsed: () => h(Ui5Text, { id: `${id}-c`, text: 'Collapsed' }),
      expanded: () => h(Ui5Text, { id: `${id}-e`, text: 'Expanded' }),
    })
    const wrapper = mount(Ui5ObjectPageSubSection, {
      props: { id: 'sub', title: 'Info' },
      slots: { default: () => [block('b0'), block('b1', { columnLayout: '2' })], moreBlocks: () => block('b2') },
    })
    const b0 = wrapper.get('#b0')
    expect(b0.classes()).toEqual(['sapUxAPBlockBase', 'sapUxAPBlockBaseCollapsed'])
    expect(b0.get('#b0-Collapsed.sapUiView.sapUiXMLView').attributes()).toMatchObject({ 'data-sap-ui-preserve': 'b0-Collapsed', 'style': 'width: 100%;' })
    expect(b0.find('#b0-c').exists()).toBe(true)
    // _getMinRequiredColspanForChild: the auto block extends over the free columns, the 2-column block does not.
    expect(wrapper.get('#sub-innerGrid-wrapperfor-b0').classes()).toEqual(['sapUiRespGridSpanXL6', 'sapUiRespGridSpanL4', 'sapUiRespGridSpanM12', 'sapUiRespGridSpanS12'])
    expect(wrapper.get('#sub-innerGrid-wrapperfor-b1').classes()).toEqual(['sapUiRespGridBreakM', 'sapUiRespGridSpanXL6', 'sapUiRespGridSpanL8', 'sapUiRespGridSpanM12', 'sapUiRespGridSpanS12'])
    await wrapper.get('#sub--seeMore').trigger('click')
    // _setBlockMode: the blocks follow the subsection mode; the more blocks join the grid.
    expect(wrapper.get('#b0').classes()).toContain('sapUxAPBlockBaseExpanded')
    expect(wrapper.find('#b0-e').exists()).toBe(true)
    expect(wrapper.get('#sub-innerGrid-wrapperfor-b0').classes()).toContain('sapUiRespGridSpanXL3')
    expect(wrapper.find('#b2-Expanded').exists()).toBe(true)

    const more = mount(Ui5ObjectPageSubSection, { props: { id: 'm', title: 'Sub' }, slots: { default: () => block('b3', { showSubSectionMore: true }) } })
    expect(more.classes()).toContain('sapUxAPObjectPageSubSectionWithSeeMore')
    expect(more.get('#m--seeMore').classes()).toContain('sapUxAPSubSectionSeeMoreButtonVisible')
  })

  it('adjusts a Form in the view to a ColumnLayout with the block columns (formAdjustment)', () => {
    const form = (adjustment: Ui5BlockBaseFormAdjustment) => mount(Ui5ObjectPageSubSection, {
      props: { id: 'sub', title: 'Info' },
      slots: { default: () => h(Ui5BlockBase, { id: 'b', formAdjustment: adjustment }, () => h(Ui5Form, { id: 'f', layout: { type: 'ResponsiveGridLayout' } })) },
    })
    const adjusted = form('BlockColumns')
    expect(adjusted.findComponent(Ui5Form).props('layout')).toMatchObject({ type: 'ColumnLayout', labelCellsLarge: 12, emptyCellsLarge: 0, columnsXL: 4, columnsL: 3, columnsM: 2, breakpointOffset: 16 })
    expect(adjusted.findComponent(Ui5Form).props('width')).toBe('100%')
    expect(form('OneColumn').findComponent(Ui5Form).props('layout')).toMatchObject({ columnsXL: 1, columnsL: 1, columnsM: 1 })
    expect(form('None').findComponent(Ui5Form).props('layout')).toEqual({ type: 'ResponsiveGridLayout' })
  })
})

describe('sap.uxap.ObjectPageHeader (classic header)', () => {
  it('splits the title for markers, renders the identifier line and the classic header content', async () => {
    expect(ui5ObjectPageHeaderTitleParts('Order 4711')).toEqual({ start: 'Order ', end: '4711' })
    expect(ui5ObjectPageHeaderTitleParts('Order A')).toEqual({ start: '', end: 'Order A' })
    const wrapper = mount(Ui5ObjectPageLayout, {
      attachTo: document.body,
      props: { id: 'op' },
      slots: {
        headerTitle: () => h(Ui5ObjectPageHeader, { id: 'op-title', objectTitle: 'Order 4711', objectSubtitle: 'Customer A', showMarkers: true, markFavorite: true, markLocked: true, showTitleSelector: true }, {
          actions: () => h(Ui5ObjectPageHeaderActionButton, { id: 'op-edit', icon: 'sap-icon://edit', text: 'Edit' }),
        }),
        headerContent: () => h(Ui5Text, { id: 'op-hc', text: 'Header content' }),
        default: () => [0, 1].map(index => h(Ui5ObjectPageSection, { id: `s${index}`, title: `S${index}` }, () => h(Ui5ObjectPageSubSection, { id: `ss${index}`, title: `Sub ${index}` }, () => h(Ui5Text, { text: 'x' })))),
      },
    })
    try {
      await settle()
      const root = wrapper.get('#op')
      expect(root.classes()).not.toContain('sapUxAPObjectPageHasDynamicTitle')
      expect(root.classes()).not.toContain('sapUxAPObjectPageLayoutHeaderPinnable')
      expect(wrapper.get('#op-headerTitle').attributes('aria-label')).toBe('Order 4711 Header area Object page header')
      expect(wrapper.get('#op-title').classes()).toEqual(['sapUxAPObjectPageHeader', 'sapUxAPObjectPageHeaderDesign-Light'])
      expect(wrapper.get('#op-title-identifierLine').classes()).toEqual(['sapUxAPObjectPageHeaderIdentifier', 'sapUxAPObjectPageHeaderIdentifierForce'])
      const title = wrapper.get('#op-title-title')
      expect(title.classes()).toEqual(['sapUxAPObjectPageHeaderIdentifierTitle', 'sapUxAPObjectPageHeaderIdentifierTitleForce', 'sapUxAPObjectPageHeaderTitleFollowArrow'])
      expect(wrapper.get('#op-title-innerTitle').text()).toBe('Order')
      expect(title.get('.sapUxAPObjectPageHeaderNowrapMarkers.sapUxAPObjectPageHeaderMarks > .sapUxAPObjectPageHeaderTitleText').text()).toBe('4711')
      expect(wrapper.get('#op-title-markers-aria').text()).toBe('Favorite')
      expect(wrapper.get('#op-title-favorite').attributes()).toMatchObject({ 'role': 'presentation', 'aria-label': 'Favorite' })
      expect(wrapper.find('#op-title-flag').exists()).toBe(false)
      expect(wrapper.get('#op-title-lock').attributes('title')).toBe('Locked')
      expect(wrapper.get('#op-title-titleArrow').attributes('title')).toBe('Related options')
      expect(wrapper.get('#op-title-subtitle').text()).toBe('Customer A')
      // Actions: the expand button (header content visible), the icon-only action with its icon tooltip, the hidden overflow.
      const actions = wrapper.get('#op-title-actions')
      expect(actions.findAll('button').map(button => button.attributes('id'))).toEqual(['op-title-expand', 'op-edit', 'op-title-overflow'])
      expect(wrapper.get('#op-title-expand').attributes('title')).toBe('Expand header content')
      expect(wrapper.get('#op-edit').attributes('title')).toBe('edit')
      expect(wrapper.get('#op-title-overflow').attributes('style')).toBe('display: none;')
      // The classic header content: a <div> with the image shape class; the items get sapUxAPObjectPageHeaderContentItem.
      const content = wrapper.get('#op-headerContent > #op-OPHeaderContent')
      expect(content.element.tagName).toBe('DIV')
      expect(content.classes()).toEqual(['sapUxAPObjectPageHeaderContentDesign-Light', 'sapUxAPObjectPageContentObjectImage-Square', 'sapContrastPlus', 'ui-helper-clearfix', 'sapUxAPObjectPageHeaderContent'])
      expect(wrapper.get('#op-hc').classes()).toContain('sapUxAPObjectPageHeaderContentItem')
      expect(wrapper.find('#op-OPHeaderContent-collapseBtn').exists()).toBe(false)
    }
    finally {
      wrapper.unmount()
    }
  })
})

describe('sap.uxap.ObjectPageHeader overflow and ObjectPageHeaderLayoutData', () => {
  it('wraps header content items with ObjectPageHeaderLayoutData in width containers with separators', async () => {
    const wrapper = mount(Ui5ObjectPageLayout, {
      attachTo: document.body,
      props: { id: 'op' },
      slots: {
        headerTitle: () => h(Ui5ObjectPageHeader, { id: 'op-title', objectTitle: 'Order' }),
        headerContent: () => [
          h(Ui5Text, { id: 'hc0', text: 'A', layoutData: { width: '200px', showSeparatorAfter: true, visibleS: false } }),
          h(Ui5Text, { id: 'hc1', text: 'B' }),
        ],
        default: () => h(Ui5ObjectPageSection, { id: 's0', title: 'S' }, () => h(Ui5ObjectPageSubSection, { id: 'a', title: 'A' }, () => h(Ui5Text, { text: 'x' }))),
      },
    })
    try {
      await settle()
      const container = wrapper.get('#op-OPHeaderContent > span')
      expect(container.classes()).toEqual(['sapUxAPObjectPageHeaderWidthContainer', 'sapUxAPObjectPageHeaderContentItem', 'sapUxAPObjectPageHeaderSeparatorContainer', 'sapUxAPObjectPageHeaderLayoutHiddenS'])
      expect(container.attributes('style')).toBe('width: 200px;')
      expect(container.element.children[0]!.id).toBe('hc0')
      expect(container.element.children[1]!.className).toBe('sapUxAPObjectPageHeaderSeparatorAfter')
      expect(wrapper.get('#hc1').classes()).toContain('sapUxAPObjectPageHeaderContentItem')
    }
    finally {
      wrapper.unmount()
    }
  })

  it('moves the actions that do not fit into the overflow, keeping the important ones', async () => {
    const offset = vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(100)
    const client = vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(1000)
    const rect = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({ width: 100, height: 20, top: 0, left: 0, right: 100, bottom: 20, x: 0, y: 0, toJSON: () => ({}) })
    const pressed = vi.fn()
    const wrapper = mount(Ui5ObjectPageHeader, {
      attachTo: document.body,
      props: { id: 'h', objectTitle: 'Order' },
      slots: {
        actions: () => (['Low', 'High', 'Medium', 'High'] as const).map((importance, index) =>
          h(Ui5ObjectPageHeaderActionButton, { id: `a${index}`, text: `Action ${index}`, hideText: false, importance, onPress: index === 0 ? pressed : undefined })),
      },
    })
    try {
      await settle()
      // 30% of 1000px (300px) with the overflow button (100px): only the first High action stays (available > used).
      const hidden = ['a0', 'a1', 'a2', 'a3'].filter(name => wrapper.get(`#${name}`).attributes('style')?.includes('display: none'))
      expect(hidden).toEqual(['a0', 'a2', 'a3'])
      expect(wrapper.get('#h-overflow').attributes('style') ?? '').not.toContain('display: none')
      await wrapper.get('#h-overflow').trigger('click')
      await settle()
      const entry = document.getElementById('a0-overflowButton')!
      expect(entry.textContent).toContain('Action 0')
      entry.click()
      expect(pressed).toHaveBeenCalledTimes(1)
    }
    finally {
      wrapper.unmount()
      offset.mockRestore()
      client.mockRestore()
      rect.mockRestore()
    }
  })
})

describe('sap.uxap ObjectPage importance', () => {
  it('determines the lowest importance to show and which content is hidden', () => {
    expect(['Phone', 'Tablet', 'Desktop'].map(media => ui5ObjectPageLowestImportanceToShow(media, false))).toEqual(['High', 'Medium', 'Low'])
    expect(ui5ObjectPageLowestImportanceToShow('Desktop', true)).toBe('High')
    expect(ui5ObjectPageShouldBeHidden('Low', 'Medium')).toBe(true)
    expect(ui5ObjectPageShouldBeHidden('Medium', 'Medium')).toBe(false)
  })

  it('hides Medium / Low content with showOnlyHighImportance behind Expand and Show All', async () => {
    const wrapper = mount(Ui5ObjectPageLayout, {
      attachTo: document.body,
      props: { id: 'op', showOnlyHighImportance: true },
      slots: {
        default: () => [
          h(Ui5ObjectPageSection, { id: 's0', title: 'Mixed' }, () => [
            h(Ui5ObjectPageSubSection, { id: 'a', title: 'Important' }, () => h(Ui5Text, { text: 'A' })),
            h(Ui5ObjectPageSubSection, { id: 'b', title: 'Minor', importance: 'Low' }, () => h(Ui5Text, { text: 'B' })),
          ]),
          h(Ui5ObjectPageSection, { id: 's1', title: 'Low section', importance: 'Low' }, () => [
            h(Ui5ObjectPageSubSection, { id: 'c', title: 'One' }, () => h(Ui5Text, { text: 'C' })),
            h(Ui5ObjectPageSubSection, { id: 'd', title: 'Two' }, () => h(Ui5Text, { text: 'D' })),
          ]),
        ],
      },
    })
    try {
      await settle()
      const blocks = (sub: string) => wrapper.get(`#${sub} .sapUxAPBlockContainer`).attributes('style') ?? ''
      // The hidden subsection keeps its title line with an Expand button; its section shows Show All (and no compact header).
      expect(blocks('b')).toContain('display: none')
      expect(wrapper.get('#b--showHide').text()).toBe('Expand')
      expect(wrapper.get('#s0--showHideAll').text()).toBe('Show All')
      expect(wrapper.get('#s0-header').classes()).not.toContain('sapUxAPObjectPageSectionHeaderCompact')
      // The hidden section hides its container behind Expand.
      expect(wrapper.get('#s1 .sapUxAPObjectPageSectionContainer').attributes('style')).toContain('display: none')
      expect(wrapper.get('#s1--showHide').text()).toBe('Expand')

      await wrapper.get('#s0--showHideAll').trigger('click')
      expect(blocks('b')).not.toContain('display: none')
      expect(wrapper.get('#s0--showHideAll').text()).toBe('Show Less')
      expect(wrapper.get('#b--showHide').text()).toBe('Collapse')
      await wrapper.get('#s0--showHideAll').trigger('click')
      expect(blocks('b')).toContain('display: none')

      await wrapper.get('#s1--showHide').trigger('click')
      expect(wrapper.get('#s1 .sapUxAPObjectPageSectionContainer').attributes('style') ?? '').not.toContain('display: none')
      expect(wrapper.get('#s1--showHide').text()).toBe('Collapse')
    }
    finally {
      wrapper.unmount()
    }
  })
})

describe('sap.uxap ObjectPage keyboard navigation', () => {
  it('computes the sibling for the navigation keys (ObjectPageSectionBase#onsap*)', () => {
    expect(ui5ObjectPageNavigationIndex('ArrowDown', 0, 3)).toBe(1)
    expect(ui5ObjectPageNavigationIndex('ArrowDown', 2, 3)).toBeNull()
    expect(ui5ObjectPageNavigationIndex('ArrowUp', 0, 3)).toBeNull()
    expect(ui5ObjectPageNavigationIndex('ArrowRight', 1, 3)).toBe(2)
    expect(ui5ObjectPageNavigationIndex('ArrowRight', 1, 3, true)).toBe(0)
    expect(ui5ObjectPageNavigationIndex('Home', 2, 3)).toBe(0)
    expect(ui5ObjectPageNavigationIndex('End', 0, 3)).toBe(2)
    expect(ui5ObjectPageNavigationIndex('PageDown', 0, 10)).toBe(6)
    expect(ui5ObjectPageNavigationIndex('PageDown', 5, 10)).toBe(9)
    expect(ui5ObjectPageNavigationIndex('PageUp', 8, 10)).toBe(2)
    expect(ui5ObjectPageNavigationIndex('PageUp', 3, 10)).toBe(0)
    expect(ui5ObjectPageNavigationIndex('Enter', 0, 3)).toBeNull()
  })

  it('moves the focus between sections and subsections and handles F7', async () => {
    const wrapper = mount(Ui5ObjectPageLayout, {
      attachTo: document.body,
      props: { id: 'op' },
      slots: {
        default: () => [
          h(Ui5ObjectPageSection, { id: 's0', title: 'General' }, () => [
            h(Ui5ObjectPageSubSection, { id: 'a', title: 'Info' }, () => h('input', { id: 'field' })),
            h(Ui5ObjectPageSubSection, { id: 'b', title: 'More' }, () => h(Ui5Text, { text: 'B' })),
          ]),
          h(Ui5ObjectPageSection, { id: 's1', title: 'Notes' }, () => h(Ui5ObjectPageSubSection, { id: 'c', title: 'Sub' }, () => h('input', { id: 'note' }))),
        ],
      },
    })
    try {
      await settle()
      const press = async (id: string, key: string) => {
        const element = document.getElementById(id)!
        element.focus()
        element.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
        await nextTick()
        return document.activeElement?.id
      }
      expect(await press('s0', 'ArrowDown')).toBe('s1')
      expect(await press('s1', 'Home')).toBe('s0')
      expect(await press('a', 'ArrowDown')).toBe('b')
      expect(await press('b', 'Home')).toBe('a')
      // F7: from the subsection into its content, from the content back to the subsection, then into the last control.
      expect(await press('a', 'F7')).toBe('field')
      expect(await press('field', 'F7')).toBe('a')
      expect(await press('a', 'F7')).toBe('field')
      // A single subsection: F7 inside returns to the section, F7 on the section enters its subsection.
      expect(await press('note', 'F7')).toBe('s1')
      expect(await press('s1', 'F7')).toBe('note')
      // Space on a section does not scroll the page.
      const space = new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true })
      document.getElementById('s0')!.dispatchEvent(space)
      expect(space.defaultPrevented).toBe(true)
    }
    finally {
      wrapper.unmount()
    }
  })
})

describe('sap.uxap ObjectPage lazy loading', () => {
  it('preloads subsections like LazyLoading#getSubsectionsToPreload', () => {
    expect([ui5ObjectPageLazyLoadingPreload('Phone'), ui5ObjectPageLazyLoadingPreload('Tablet'), ui5ObjectPageLazyLoadingPreload('Desktop')]).toEqual([
      { firstRendering: 1, scrollToSection: 1 },
      { firstRendering: 2, scrollToSection: 2 },
      { firstRendering: 3, scrollToSection: 3 },
    ])
    const sections = ui5ObjectPageUxRules([0, 1, 2].map(index => ({ id: `s${index}`, title: `S${index}`, visible: true, subSections: [{ id: `s${index}a`, title: 'A', visible: true, blocks: 1 }, { id: `s${index}b`, title: 'B', visible: true, blocks: 1 }] })))
    const list = sections.visibleSections.map(sectionId => sections.sections[sectionId]!)
    expect(ui5ObjectPageSubSectionsToPreload(list, 3)).toEqual(['s0a', 's0b', 's1a'])
    expect(ui5ObjectPageSubSectionsToPreload(list, 3, 's1b')).toEqual(['s1b', 's2a', 's2b'])
    expect(ui5ObjectPageSubSectionsToPreload(list, 2, 's2')).toEqual(['s2a', 's2b'])
  })

  it('creates the block views and unstashes lazy loaders only for loaded subsections', async () => {
    const block = (id: string) => h(Ui5BlockBase, { id }, { collapsed: () => h(Ui5Text, { id: `${id}-text`, text: id }) })
    const wrapper = mount(Ui5ObjectPageLayout, {
      attachTo: document.body,
      props: { id: 'op', enableLazyLoading: true },
      slots: {
        default: () => [0, 1, 2, 3, 4].map(index => h(Ui5ObjectPageSection, { id: `s${index}`, title: `S${index}` }, () =>
          h(Ui5ObjectPageSubSection, { id: `s${index}a`, title: `Sub ${index}` }, () => index === 4
            ? h(Ui5ObjectPageLazyLoader, null, () => h(Ui5Text, { id: 'lazy', text: 'Lazy' }))
            : block(`b${index}`)))),
      },
    })
    try {
      await settle()
      // FirstRendering (desktop): the first three subsections are loaded.
      expect(['b0', 'b1', 'b2'].map(id => wrapper.get(`#${id}`).classes())).toEqual([0, 1, 2].map(() => ['sapUxAPBlockBase', 'sapUxAPBlockBaseCollapsed']))
      expect(wrapper.get('#b3').classes()).toEqual(['BlockBaseCollapsed'])
      expect(wrapper.find('#b3-Collapsed').exists()).toBe(false)
      expect(wrapper.find('#lazy').exists()).toBe(false)
      // The stashed lazy loader keeps the subsection visible.
      expect(wrapper.find('#s4a').exists()).toBe(true)

      ;(wrapper.vm as unknown as { scrollToSection: (id: string, duration: number) => Promise<void> }).scrollToSection('s3', 0)
      await settle()
      expect(wrapper.get('#b3').classes()).toContain('sapUxAPBlockBase')
      expect(wrapper.get('#s4a-innerGrid-wrapperfor-lazy > #lazy').text()).toBe('Lazy')
    }
    finally {
      wrapper.unmount()
    }
  })
})
