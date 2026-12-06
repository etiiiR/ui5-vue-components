import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { Router, RouteRecordRaw } from 'vue-router'
import type { SideLayoutSectionLevel } from './sideLayoutScrolling'
import { computed, defineComponent, getCurrentInstance, h, ref } from 'vue'
import { createMemoryHistory, createRouter, RouterView, useRoute, useRouter } from 'vue-router'
import SideLayoutScrolling from './SideLayoutScrolling.vue'
import SideLayoutScrollingSection from './SideLayoutScrollingSection.vue'
import Ui5Button from './Ui5Button.vue'
import Ui5ObjectStatus from './Ui5ObjectStatus.vue'
import Ui5Panel from './Ui5Panel.vue'
import Ui5Text from './Ui5Text.vue'
import Ui5ToolbarSpacer from './Ui5ToolbarSpacer.vue'
import { useSideLayoutRouterSync } from './useSideLayoutRouterSync'

const meta = {
  title: 'Vui5/Layouts/Side Layout Scrolling',
  id: 'custom-layouts-side-layout-scrolling',
  component: SideLayoutScrolling,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: [
          'A detail page shell: back row and title row with a collapsible header, a tab row, a section navigation on the left',
          'that follows the scroll position (scroll spy), the scrolling page in the middle and an optional side panel and footer.',
          'Sections register themselves, so the navigation is generated from the page.',
          'The route hash is kept in sync with the active section through `useSideLayoutRouterSync`;',
          'the tabs in these stories are Vue Router routes. The page content in the stories is placeholder content.',
        ].join(' '),
      },
    },
  },
} satisfies Meta<typeof SideLayoutScrolling>
export default meta
type Story = StoryObj<typeof meta>

interface PlaceholderSection {
  id: string
  title: string
  level?: SideLayoutSectionLevel
  /** Number of placeholder rows; every section also gets expandable placeholder groups. */
  rows: number
  groups?: number
}

interface PlaceholderTab {
  key: string
  label: string
  navTitle: string
  sections: PlaceholderSection[]
}

const tabs: PlaceholderTab[] = [
  {
    key: 'general',
    label: 'General',
    navTitle: 'General',
    sections: [
      { id: 'basic', title: 'Basic data', rows: 4 },
      { id: 'dates', title: 'Dates', rows: 3, groups: 2 },
      { id: 'tactics', title: 'Tactics', rows: 6, groups: 2 },
      { id: 'further', title: 'Further data', rows: 4, groups: 3 },
      { id: 'figures', title: 'Key figures', rows: 3 },
      { id: 'progress', title: 'Progress', rows: 3 },
    ],
  },
  {
    key: 'items',
    label: 'Items',
    navTitle: 'Items',
    sections: [
      { id: 'overview', title: 'Overview', rows: 5 },
      { id: 'item-list', title: 'Item list', level: 'subsection', rows: 10 },
    ],
  },
  {
    key: 'communication',
    label: 'Communication',
    navTitle: 'Communication',
    sections: [
      { id: 'inform', title: 'Inform people', rows: 5 },
      { id: 'confirm', title: 'Supplier confirmation', level: 'subsection', rows: 4 },
    ],
  },
  {
    key: 'systems',
    label: 'Systems',
    navTitle: 'Systems',
    sections: [{ id: 'connections', title: 'Connections', rows: 6 }],
  },
]

const placeholderCss = `
.ph { background: linear-gradient(90deg, var(--ph-low, rgb(0 0 0 / 6%)) 25%, var(--ph-high, rgb(0 0 0 / 11%)) 37%, var(--ph-low, rgb(0 0 0 / 6%)) 63%); background-size: 400% 100%; border-radius: 0.375rem; animation: ph-shimmer 1.6s ease infinite; }
.ph-line { height: 0.75rem; margin: 0 0 0.625rem; }
.ph-field { display: flex; flex-direction: column; gap: 0.375rem; }
.ph-label { width: 35%; height: 0.625rem; }
.ph-input { height: 2rem; }
.ph-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(16rem, 1fr)); gap: 1.25rem 1.5rem; }
.ph-pill { width: 4.5rem; height: 1.5rem; border-radius: 0.75rem; }
.ph-circle { width: 2rem; height: 2rem; border-radius: 50%; }
.ph-textarea { height: 6rem; }
.ph-row { display: flex; align-items: center; gap: 0.75rem; }
@keyframes ph-shimmer { 0% { background-position: 100% 50%; } 100% { background-position: 0 50%; } }
@media (prefers-reduced-motion: reduce) { .ph { animation: none; } }
`

const line = (width: string) => h('div', { class: 'ph ph-line', style: { width } })
const field = () => h('div', { class: 'ph-field' }, [h('div', { class: 'ph ph-label' }), h('div', { class: 'ph ph-input' })])
const fields = (count: number) => h('div', { class: 'ph-grid' }, Array.from({ length: Math.max(2, count) }, field))

/** Placeholder body of a section: expandable groups (sap.m.Panel) holding fields, then text lines. */
function sectionBody(section: PlaceholderSection) {
  const widths = ['92%', '78%', '85%', '60%']
  const groups = Array.from({ length: section.groups ?? 0 }, (_, index) => h(Ui5Panel, {
    headerText: `Group ${index + 1}`,
    expandable: true,
    expanded: index === 0,
    width: 'auto',
    style: { marginBottom: '0.75rem' },
  }, () => h('div', { style: { padding: '0.5rem 1rem' } }, [fields(2)])))
  return [
    fields(Math.ceil(section.rows / 2)),
    ...(groups.length ? [h('div', { style: { marginTop: '1.5rem' } }, groups)] : []),
    h('div', { style: { marginTop: '1.5rem' } }, Array.from({ length: Math.ceil(section.rows / 2) }, (_, index) => line(widths[index % widths.length]!))),
  ]
}

/** The tab of the current route. The app's typed file-based routes do not know the story's routes, hence the loose read. */
function useCurrentTab() {
  const route = useRoute() as { params: Record<string, string | string[] | undefined> }
  return computed(() => tabs.find(item => item.key === route.params.tab) ?? tabs[0]!)
}

/** The routed content: one tab's sections, resolved from the current route. */
const TabSections = defineComponent({
  name: 'TabSections',
  setup() {
    const tab = useCurrentTab()
    return () => tab.value.sections.map(section => h(SideLayoutScrollingSection, {
      key: `${tab.value.key}-${section.id}`,
      id: section.id,
      title: section.title,
      level: section.level,
    }, () => sectionBody(section)))
  },
})

function headerActions() {
  return [
    h(Ui5Button, { type: 'Transparent', icon: 'sap-icon://navigation-left-arrow', text: 'Previous' }),
    h(Ui5Button, { type: 'Transparent', icon: 'sap-icon://navigation-right-arrow', text: 'Next' }),
    h(Ui5Button, { type: 'Transparent', icon: 'sap-icon://save', text: 'Saved' }),
    h(Ui5Button, { type: 'Transparent', icon: 'sap-icon://share-2', text: 'Share' }),
    h(Ui5Button, { type: 'Transparent', icon: 'sap-icon://slim-arrow-down', iconFirst: false, text: 'More' }),
    h(Ui5Button, { type: 'Transparent', icon: 'sap-icon://undo', tooltip: 'Undo' }),
    h(Ui5Button, { type: 'Transparent', icon: 'sap-icon://redo', tooltip: 'Redo' }),
  ]
}

/** Hosts the layout in a route: tabs are child routes, the layout stays mounted while they change. */
const DetailsHost = defineComponent({
  name: 'DetailsHost',
  props: { layoutProps: { type: Object, default: () => ({}) }, withSide: { type: Boolean, default: true } },
  setup(props) {
    const router = useRouter()
    const tab = useCurrentTab()
    const activeSection = ref<string | undefined>()
    useSideLayoutRouterSync(activeSection, { defaultSection: () => tab.value.sections[0]?.id })
    const tabItems = tabs.map(item => ({ key: item.key, text: item.label }))

    return () => [
      h('style', placeholderCss),
      h(SideLayoutScrolling, {
        'title': 'Page title',
        'subtitle': '00 0000',
        'navTitle': tab.value.navTitle,
        'showBack': true,
        'sideTitle': 'Details',
        'tabs': tabItems,
        ...props.layoutProps,
        'activeTab': tab.value.key,
        'onUpdate:activeTab': (key: string | undefined) => {
          if (key && key !== tab.value.key)
            void router.push(`/details/${key}`)
        },
        'activeSection': activeSection.value,
        'onUpdate:activeSection': (id: string | undefined) => {
          activeSection.value = id
        },
      }, {
        topBar: () => [h('div', { class: 'ph ph-pill', style: { width: '5rem' } }), h('div', { class: 'ph ph-pill', style: { width: '8rem' } }), h('div', { class: 'ph ph-circle' }), h('div', { class: 'ph ph-circle' }), h('div', { class: 'ph ph-circle' })],
        badges: () => h(Ui5ObjectStatus, { text: 'Status', state: 'Information', inverted: true }),
        actions: headerActions,
        navTop: () => h('div', { style: { padding: '0.75rem 1rem' } }, [h('div', { class: 'ph ph-line', style: { width: '4rem', margin: '0' } })]),
        default: () => h(RouterView),
        side: props.withSide
          ? () => [
              h('div', { class: 'ph ph-textarea' }),
              h('div', { class: 'ph ph-label', style: { width: '30%', marginTop: '0.5rem' } }),
              ...[0, 1, 2].map(() => h('div', { class: 'ph-row' }, [h('div', { class: 'ph ph-circle', style: { width: '1.25rem', height: '1.25rem' } }), h('div', { class: 'ph ph-line', style: { flex: '1', margin: '0' } })])),
            ]
          : undefined,
        footer: () => [
          h(Ui5Text, { text: 'Footer information' }),
          h(Ui5ToolbarSpacer),
          h(Ui5Text, { text: 'Footer status' }),
        ],
      }),
    ]
  },
})

const routes: RouteRecordRaw[] = [
  { path: '/', redirect: `/details/${tabs[0]!.key}` },
  { path: '/details', component: DetailsHost, children: [{ path: ':tab', component: TabSections }] },
]

/**
 * Gives a story its own in-memory Vue Router (no browser history, so stories do not touch the
 * Storybook URL). The router is installed on the story's app the first time and reused after.
 */
const StoryRouter = defineComponent({
  name: 'StoryRouter',
  props: { initialPath: { type: String, required: true }, layoutProps: { type: Object, default: () => ({}) }, withSide: { type: Boolean, default: true }, width: { type: String, default: '100%' } },
  setup(props) {
    const app = getCurrentInstance()!.appContext.app
    const existing = app.config.globalProperties.$router as unknown as Router | undefined
    const router = existing ?? createRouter({ history: createMemoryHistory(), routes })
    if (!existing)
      app.use(router)
    void router.replace(props.initialPath)
    return () => h('div', { style: { height: '100vh', width: props.width, margin: '0 auto', boxShadow: props.width === '100%' ? undefined : '0 0 0 1px var(--sapList_BorderColor, #d9d9d9)' } }, [
      // DetailsHost is the route component of `/details`; its own RouterView renders the tab.
      h(RouterView, null, {
        default: ({ Component }: { Component?: Parameters<typeof h>[0] }) => Component ? h(Component, { layoutProps: props.layoutProps, withSide: props.withSide }) : undefined,
      }),
    ])
  },
})

function routedStory(initialPath: string, options: { withSide?: boolean, width?: string } = {}): Story['render'] {
  return args => ({
    setup: () => () => h(StoryRouter, { initialPath, layoutProps: { ...args }, withSide: options.withSide ?? true, width: options.width }),
  })
}

/** Back row, collapsible title row, tabs, scroll-spy navigation, side panel and footer. Scroll the page or use the navigation; the URL hash follows the active section. */
export const Default: Story = { render: routedStory('/details/general') }

/** Opens with a hash: the page scrolls to that section and the navigation highlights it. */
export const DeepLink: Story = { render: routedStory('/details/general#tactics') }

/** The navigation hidden: a slim rail with an expand button remains. */
export const HiddenNavigation: Story = {
  args: { navCollapsed: true },
  render: routedStory('/details/general'),
}

/** The title row folded away with the chevron on the header border. */
export const CollapsedHeader: Story = {
  args: { headerCollapsed: true },
  render: routedStory('/details/general'),
}

/** Without a side panel. */
export const WithoutSidePanel: Story = { render: routedStory('/details/general', { withSide: false }) }

/** Narrow container: the sections become a tab header and the side panel a drawer behind the header button. */
export const Compact: Story = { render: routedStory('/details/general', { width: '640px' }) }

/** Another route: switching tabs replaces the sections while the layout (and its scroll area) stays mounted. */
export const OtherTab: Story = { render: routedStory('/details/items') }
