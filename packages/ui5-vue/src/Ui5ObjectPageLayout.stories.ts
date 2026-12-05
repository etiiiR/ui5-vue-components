import type { Meta, StoryObj } from '@storybook/vue3-vite'
import { h } from 'vue'
import Ui5BlockBase from './Ui5BlockBase.vue'
import Ui5Button from './Ui5Button.vue'
import Ui5ObjectPageDynamicHeaderTitle from './Ui5ObjectPageDynamicHeaderTitle.vue'
import Ui5ObjectPageHeader from './Ui5ObjectPageHeader.vue'
import Ui5ObjectPageHeaderActionButton from './Ui5ObjectPageHeaderActionButton.vue'
import Ui5ObjectPageLayout from './Ui5ObjectPageLayout.vue'
import Ui5ObjectPageLazyLoader from './Ui5ObjectPageLazyLoader.vue'
import Ui5ObjectPageSection from './Ui5ObjectPageSection.vue'
import Ui5ObjectPageSubSection from './Ui5ObjectPageSubSection.vue'
import Ui5OverflowToolbar from './Ui5OverflowToolbar.vue'
import Ui5Text from './Ui5Text.vue'
import Ui5Title from './Ui5Title.vue'
import Ui5ToolbarSpacer from './Ui5ToolbarSpacer.vue'

const meta = {
  title: 'sap.uxap/ObjectPageLayout',
  component: Ui5ObjectPageLayout,
} satisfies Meta<typeof Ui5ObjectPageLayout>

export default meta
type Story = StoryObj<typeof meta>

function title() {
  return h(Ui5ObjectPageDynamicHeaderTitle, { id: 'op-title' }, { heading: () => h(Ui5Title, { id: 'op-heading', text: 'Order 4711' }) })
}

/** Like the SAPUI5 1.153 reference: three sections with one titled subsection each (promoted into the anchor bar). */
export const Default: Story = {
  render: () => ({
    setup: () => () => h('div', { style: 'width: 1000px; height: 600px' }, [h(Ui5ObjectPageLayout, { id: 'op', height: '600px' }, {
      headerTitle: title,
      headerContent: () => h(Ui5Text, { id: 'op-hc', text: 'Header content' }),
      default: () => [0, 1, 2].map(index => h(Ui5ObjectPageSection, { id: `s${index}`, title: `Section ${index}` }, () =>
        h(Ui5ObjectPageSubSection, { id: `s${index}ss0`, title: `Sub ${index}` }, () => h(Ui5Text, { id: `t${index}`, text: `Content ${index}` })))),
    })]),
  }),
}

/** A section with two subsections (section title, anchor with sub items) and a section with an untitled subsection. */
export const SubSections: Story = {
  render: () => ({
    setup: () => () => h('div', { style: 'width: 1000px; height: 600px' }, [h(Ui5ObjectPageLayout, { id: 'op', height: '600px' }, {
      headerTitle: title,
      default: () => [
        h(Ui5ObjectPageSection, { id: 's0', title: 'General' }, () => [
          h(Ui5ObjectPageSubSection, { id: 's0ss0', title: 'Info' }, () => h(Ui5Text, { id: 't0', text: 'A' })),
          h(Ui5ObjectPageSubSection, { id: 's0ss1', title: 'More info' }, () => h(Ui5Text, { id: 't1', text: 'B' })),
        ]),
        h(Ui5ObjectPageSection, { id: 's1', title: 'Notes' }, () =>
          h(Ui5ObjectPageSubSection, { id: 's1ss0' }, () => h(Ui5Text, { id: 't2', text: 'C' }))),
      ],
    })]),
  }),
}

/** Long sections: scrolling snaps the title, moves the anchor bar into the title area and follows the section in view. */
export const Scrolling: Story = {
  render: () => ({
    setup: () => () => h('div', { style: 'width: 1000px; height: 600px' }, [h(Ui5ObjectPageLayout, { id: 'op', height: '600px' }, {
      headerTitle: title,
      headerContent: () => h(Ui5Text, { id: 'op-hc', text: 'Header content' }),
      default: () => [0, 1, 2, 3, 4].map(index => h(Ui5ObjectPageSection, { id: `s${index}`, title: `Section ${index}` }, () =>
        h(Ui5ObjectPageSubSection, { id: `s${index}ss0`, title: `Sub ${index}` }, () => h('div', { id: `t${index}`, style: 'height: 400px' }, `Content ${index}`)))),
    })]),
  }),
}

/** Landmark info (custom root, no header landmark, content region, custom navigation) and a visible floating footer. */
export const LandmarksAndFooter: Story = {
  render: () => ({
    setup: () => () => h('div', { style: 'width: 1000px; height: 600px' }, [h(Ui5ObjectPageLayout, {
      id: 'op',
      height: '600px',
      showFooter: true,
      landmarkInfo: { rootRole: 'Region', rootLabel: 'Order page', headerRole: 'None', contentRole: 'Region', contentLabel: 'Order sections', navigationLabel: 'Order navigation', footerLabel: 'Order actions' },
    }, {
      headerTitle: title,
      headerContent: () => h(Ui5Text, { id: 'op-hc', text: 'Header content' }),
      default: () => [0, 1].map(index => h(Ui5ObjectPageSection, { id: `s${index}`, title: `Section ${index}` }, () =>
        h(Ui5ObjectPageSubSection, { id: `s${index}ss0`, title: `Sub ${index}` }, () => h(Ui5Text, { id: `t${index}`, text: `Content ${index}` })))),
      footer: () => h(Ui5OverflowToolbar, { id: 'op-footer' }, () => [h(Ui5ToolbarSpacer), h(Ui5Button, { id: 'op-save', text: 'Save', type: 'Emphasized' })]),
    })]),
  }),
}

/** useIconTabBar: the anchor bar selects the section to show (titles move to the tabs). */
export const IconTabBar: Story = {
  render: () => ({
    setup: () => () => h('div', { style: 'width: 1000px; height: 600px' }, [h(Ui5ObjectPageLayout, { id: 'op', height: '600px', useIconTabBar: true }, {
      headerTitle: title,
      headerContent: () => h(Ui5Text, { id: 'op-hc', text: 'Header content' }),
      default: () => [
        h(Ui5ObjectPageSection, { id: 's0', title: 'General' }, () => [
          h(Ui5ObjectPageSubSection, { id: 's0ss0', title: 'Info' }, () => h(Ui5Text, { id: 't0', text: 'A' })),
          h(Ui5ObjectPageSubSection, { id: 's0ss1', title: 'More info' }, () => h(Ui5Text, { id: 't1', text: 'B' })),
        ]),
        h(Ui5ObjectPageSection, { id: 's1', title: 'Notes' }, () => h(Ui5ObjectPageSubSection, { id: 's1ss0', title: 'Sub' }, () => h(Ui5Text, { id: 't2', text: 'C' }))),
        h(Ui5ObjectPageSection, { id: 's2', title: 'Other' }, () => h(Ui5ObjectPageSubSection, { id: 's2ss0' }, () => h(Ui5Text, { id: 't3', text: 'D' }))),
      ],
    })]),
  }),
}

/** Blocks (sap.uxap.BlockBase) with a Collapsed and an Expanded view, a fixed column layout, more blocks and See More. */
function block(id: string, props: Record<string, unknown> = {}) {
  return h(Ui5BlockBase, { id, ...props }, {
    collapsed: () => h(Ui5Text, { id: `${id}-Collapsed--txtC`, text: 'Collapsed view' }),
    expanded: () => h(Ui5Text, { id: `${id}-Expanded--txtE`, text: 'Expanded view' }),
  })
}
export const Blocks: Story = {
  render: () => ({
    setup: () => () => h('div', { style: 'width: 1000px; height: 600px' }, [h(Ui5ObjectPageLayout, { id: 'op', height: '600px' }, {
      default: () => [
        h(Ui5ObjectPageSection, { id: 's0', title: 'General' }, () => h(Ui5ObjectPageSubSection, { id: 's0ss0', title: 'Info' }, {
          default: () => [block('b0'), block('b1', { columnLayout: '2' })],
          moreBlocks: () => block('b2'),
        })),
        h(Ui5ObjectPageSection, { id: 's1', title: 'Notes' }, () => h(Ui5ObjectPageSubSection, { id: 's1ss0', title: 'Sub' }, () => block('b3', { showSubSectionMore: true }))),
      ],
    })]),
  }),
}

/** The classic header (sap.uxap.ObjectPageHeader) with a text action, and the classic header content. */
export const ClassicHeader: Story = {
  render: () => ({
    setup: () => () => h('div', { style: 'width: 1000px; height: 600px' }, [h(Ui5ObjectPageLayout, { id: 'op', height: '600px' }, {
      headerTitle: () => h(Ui5ObjectPageHeader, { id: 'op-title', objectTitle: 'Order 4711', objectSubtitle: 'Customer A' }, {
        actions: () => h(Ui5ObjectPageHeaderActionButton, { id: 'op-edit', text: 'Edit', hideIcon: true, hideText: false }),
      }),
      headerContent: () => h(Ui5Text, { id: 'op-hc', text: 'Header content' }),
      default: () => [0, 1].map(index => h(Ui5ObjectPageSection, { id: `s${index}`, title: `Section ${index}` }, () =>
        h(Ui5ObjectPageSubSection, { id: `s${index}ss0`, title: `Sub ${index}` }, () => h(Ui5Text, { id: `t${index}`, text: `Content ${index}` })))),
    })]),
  }),
}

/** The classic header with an icon image, markers, the lock mark and the title selector. */
export const ClassicHeaderMarkers: Story = {
  render: () => ({
    setup: () => () => h('div', { style: 'width: 1000px; height: 600px' }, [h(Ui5ObjectPageLayout, { id: 'op', height: '600px' }, {
      headerTitle: () => h(Ui5ObjectPageHeader, { id: 'op-title', objectTitle: 'Order 4711', objectSubtitle: 'Customer A', objectImageURI: 'sap-icon://product', showMarkers: true, markFavorite: true, markFlagged: true, markLocked: true, showTitleSelector: true }, {
        actions: () => h(Ui5ObjectPageHeaderActionButton, { id: 'op-edit', icon: 'sap-icon://edit', text: 'Edit' }),
      }),
      headerContent: () => h(Ui5Text, { id: 'op-hc', text: 'Header content' }),
      default: () => [0, 1].map(index => h(Ui5ObjectPageSection, { id: `s${index}`, title: `Section ${index}` }, () =>
        h(Ui5ObjectPageSubSection, { id: `s${index}ss0`, title: `Sub ${index}` }, () => h(Ui5Text, { id: `t${index}`, text: `Content ${index}` })))),
    })]),
  }),
}

/** Without a header title: the classic header content only. */
export const NoTitle: Story = {
  render: () => ({
    setup: () => () => h('div', { style: 'width: 1000px; height: 600px' }, [h(Ui5ObjectPageLayout, { id: 'op', height: '600px' }, {
      headerContent: () => h(Ui5Text, { id: 'op-hc', text: 'Header content' }),
      default: () => [0, 1].map(index => h(Ui5ObjectPageSection, { id: `s${index}`, title: `Section ${index}` }, () =>
        h(Ui5ObjectPageSubSection, { id: `s${index}ss0`, title: `Sub ${index}` }, () => h(Ui5Text, { id: `t${index}`, text: `Content ${index}` })))),
    })]),
  }),
}

/** Classic header actions that do not fit move into the overflow (by importance); header content with layout data. */
export const ClassicHeaderOverflow: Story = {
  render: () => ({
    setup: () => () => h('div', { style: 'width: 1000px; height: 600px' }, [h(Ui5ObjectPageLayout, { id: 'op', height: '600px' }, {
      headerTitle: () => h(Ui5ObjectPageHeader, { id: 'op-title', objectTitle: 'Order 4711', objectSubtitle: 'Customer A' }, {
        actions: () => (['High', 'Low', 'Medium', 'High', 'Low', 'Medium'] as const).map((importance, index) =>
          h(Ui5ObjectPageHeaderActionButton, { id: `op-a${index}`, text: `Action ${index}`, hideText: false, hideIcon: true, importance })),
      }),
      headerContent: () => [
        h(Ui5Text, { id: 'op-hc0', text: 'Separated', layoutData: { width: '200px', showSeparatorAfter: true, visibleS: false } }),
        h(Ui5Text, { id: 'op-hc1', text: 'Plain' }),
      ],
      default: () => [0, 1].map(index => h(Ui5ObjectPageSection, { id: `s${index}`, title: `Section ${index}` }, () =>
        h(Ui5ObjectPageSubSection, { id: `s${index}ss0`, title: `Sub ${index}` }, () => h(Ui5Text, { id: `t${index}`, text: `Content ${index}` })))),
    })]),
  }),
}

/** Importance: content below the importance shown at the window size is hidden behind Expand / Show All. */
function importancePage(showOnlyHighImportance: boolean) {
  return () => h('div', { style: 'width: 1000px; height: 600px' }, [h(Ui5ObjectPageLayout, { id: 'op', height: '600px', showOnlyHighImportance }, {
    headerTitle: title,
    default: () => [
      h(Ui5ObjectPageSection, { id: 's0', title: 'Mixed' }, () => [
        h(Ui5ObjectPageSubSection, { id: 's0ss0', title: 'Important' }, () => h(Ui5Text, { id: 't0', text: 'A' })),
        h(Ui5ObjectPageSubSection, { id: 's0ss1', title: 'Minor', importance: 'Low' }, () => h(Ui5Text, { id: 't1', text: 'B' })),
      ]),
      h(Ui5ObjectPageSection, { id: 's1', title: 'Low section', importance: 'Low' }, () => [
        h(Ui5ObjectPageSubSection, { id: 's1ss0', title: 'One' }, () => h(Ui5Text, { id: 't2', text: 'C' })),
        h(Ui5ObjectPageSubSection, { id: 's1ss1', title: 'Two' }, () => h(Ui5Text, { id: 't3', text: 'D' })),
      ]),
      h(Ui5ObjectPageSection, { id: 's2', title: 'Medium section', importance: 'Medium' }, () => h(Ui5ObjectPageSubSection, { id: 's2ss0', title: 'Sub' }, () => h(Ui5Text, { id: 't4', text: 'E' }))),
    ],
  })])
}
export const Importance: Story = { render: () => ({ setup: () => importancePage(false) }) }
export const ImportanceHighOnly: Story = { render: () => ({ setup: () => importancePage(true) }) }

/** Keyboard navigation: arrows, Home / End and Page Up / Down between sections and between the subsections of a section. */
export const Keyboard: Story = {
  render: () => ({
    setup: () => () => h('div', { style: 'width: 1000px; height: 600px' }, [h(Ui5ObjectPageLayout, { id: 'op', height: '600px' }, {
      headerTitle: title,
      default: () => [
        h(Ui5ObjectPageSection, { id: 's0', title: 'General' }, () => [
          h(Ui5ObjectPageSubSection, { id: 's0ss0', title: 'Info' }, () => h(Ui5Text, { id: 't0', text: 'A' })),
          h(Ui5ObjectPageSubSection, { id: 's0ss1', title: 'More info' }, () => h(Ui5Text, { id: 't1', text: 'B' })),
        ]),
        h(Ui5ObjectPageSection, { id: 's1', title: 'Notes' }, () => h(Ui5ObjectPageSubSection, { id: 's1ss0' }, () => h(Ui5Text, { id: 't2', text: 'C' }))),
        h(Ui5ObjectPageSection, { id: 's2', title: 'Other' }, () => h(Ui5ObjectPageSubSection, { id: 's2ss0', title: 'X' }, () => h(Ui5Text, { id: 't3', text: 'D' }))),
      ],
    })]),
  }),
}

/** enableLazyLoading: blocks get their views (and lazy loaders their content) once their subsection comes near the viewport. */
export const LazyLoading: Story = {
  render: () => ({
    setup: () => () => h('div', { style: 'width: 1000px; height: 600px' }, [h(Ui5ObjectPageLayout, { id: 'op', height: '600px', enableLazyLoading: true }, {
      headerTitle: title,
      default: () => [0, 1, 2, 3, 4, 5].map(index => h(Ui5ObjectPageSection, { id: `s${index}`, title: `Section ${index}` }, () =>
        h(Ui5ObjectPageSubSection, { id: `s${index}ss0`, title: `Sub ${index}` }, () => index === 5
          ? h(Ui5ObjectPageLazyLoader, null, () => h(Ui5Text, { id: 'lazy-text', text: 'Lazy content' }))
          : block(`b${index}`)))),
    })]),
  }),
}
