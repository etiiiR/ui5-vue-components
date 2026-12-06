import type { Meta, StoryObj } from '@storybook/vue3-vite'
import type { Component } from 'vue'
import type { Router, RouteRecordRaw } from 'vue-router'
import { defineComponent, getCurrentInstance, h, ref } from 'vue'
import { createMemoryHistory, createRouter, RouterView, useRouter } from 'vue-router'
import SideLayoutOverlay from './SideLayoutOverlay.vue'
import SideLayoutOverlayRouter from './SideLayoutOverlayRouter.vue'
import SideLayoutScrollingSection from './SideLayoutScrollingSection.vue'
import Ui5IconTabHeader from './Ui5IconTabHeader.vue'
import Ui5Text from './Ui5Text.vue'
import { SIDE_LAYOUT_OVERLAY_LABEL_META, SIDE_LAYOUT_OVERLAY_META, SIDE_LAYOUT_OVERLAY_TAB_META } from './useSideLayoutOverlayRouter'

const meta = {
  title: 'Vui5/Layouts/Side Layout Overlay',
  id: 'custom-layouts-side-layout-overlay',
  component: SideLayoutOverlay,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component: [
          'A panel that floats over the right side of the running app. The app (here a placeholder calendar) does not move or resize;',
          'the panel overlays it. Its header holds tabs, the body scrolls, and a footer is optional.',
          '`SideLayoutOverlayRouter` gives it its own child router: the overlay is open while a child route of the page is active,',
          'the tabs come from the child routes, and its content is rendered by its own `RouterView`,',
          'so opening, tab changes, deep links, reload and the back button all work while the page underneath keeps running.',
          'The panel can mirror the height of any container (`anchor`, `anchorStart`, `anchorEnd`):',
          'the whole page, the page without the navbar, or from where a grid starts to the end of the page.',
          'Customise it with the `variant`, `width`, `resizable`, `backdrop` props, the slots and the `--slo-*` CSS custom properties.',
        ].join(' '),
      },
    },
  },
} satisfies Meta<typeof SideLayoutOverlay>
export default meta
type Story = StoryObj<typeof meta>

const placeholderCss = `
.ph { background: linear-gradient(90deg, var(--ph-low, rgb(0 0 0 / 6%)) 25%, var(--ph-high, rgb(0 0 0 / 11%)) 37%, var(--ph-low, rgb(0 0 0 / 6%)) 63%); background-size: 400% 100%; border-radius: 0.375rem; animation: ph-shimmer 1.6s ease infinite; }
.ph-line { height: 0.75rem; margin: 0 0 0.625rem; }
.ph-field { display: flex; flex-direction: column; gap: 0.375rem; margin-bottom: 1.25rem; }
.ph-label { width: 35%; height: 0.625rem; }
.ph-input { height: 2rem; }
.ph-circle { width: 2rem; height: 2rem; border-radius: 50%; flex-shrink: 0; }
.ph-row { display: flex; align-items: center; gap: 0.75rem; padding: 0.75rem 0; border-bottom: 1px solid var(--sapList_BorderColor, #d9d9d9); }
.ph-chip { width: 4.5rem; height: 2rem; border-radius: 1rem; }
.app { position: relative; display: flex; flex-direction: column; height: 100%; overflow: hidden; background: var(--sls-background, var(--sapBaseColor, #fff)); }
.app__nav { display: flex; flex-shrink: 0; gap: 0.75rem; align-items: center; height: 3rem; padding: 0 1.5rem; background: var(--sls-header-background, var(--sapShellColor, #fff)); backdrop-filter: var(--ui5mh-blur, none); border-bottom: 1px solid var(--sapList_BorderColor, #d9d9d9); }
.app__toolbar { display: flex; flex-shrink: 0; gap: 0.75rem; align-items: center; padding: 0.75rem 1.5rem; border-bottom: 1px solid var(--sapList_BorderColor, #d9d9d9); }
.app__grid { display: grid; flex: 1; grid-template-columns: repeat(3, 1fr); min-height: 0; overflow: auto; }
.app__col { padding: 1rem; border-inline-end: 1px solid var(--sapList_BorderColor, #d9d9d9); }
.app__card { display: block; width: 100%; padding: 0.75rem; margin-bottom: 1rem; font: inherit; text-align: start; cursor: pointer; background: var(--sls-side-background, var(--sapBaseColor, #fff)); backdrop-filter: var(--ui5mh-blur, none); border: 1px solid var(--sapList_BorderColor, #d9d9d9); border-radius: 0.5rem; }
.app__card:hover, .app__card:focus-visible { border-color: var(--sapSelectedColor, #0070f2); outline: none; }
.app__footer { display: flex; flex-shrink: 0; align-items: center; height: 2.5rem; padding: 0 1.5rem; border-top: 1px solid var(--sapList_BorderColor, #d9d9d9); background: var(--sls-footer-background, var(--sapBackgroundColor, #f5f6f7)); backdrop-filter: var(--ui5mh-blur, none); }
@keyframes ph-shimmer { 0% { background-position: 100% 50%; } 100% { background-position: 0 50%; } }
@media (prefers-reduced-motion: reduce) { .ph { animation: none; } }
`

const line = (width: string) => h('div', { class: 'ph ph-line', style: { width } })
const field = () => h('div', { class: 'ph-field' }, [h('div', { class: 'ph ph-label' }), h('div', { class: 'ph ph-input' })])

/** Overlay content of the "Action" tab (a child route): placeholder sections, one with its own inner tabs. */
const ActionTab = defineComponent({
  name: 'ActionTab',
  setup() {
    const innerTab = ref('list')
    return () => [
      h(SideLayoutScrollingSection, { id: 'a-basic', title: 'Basic data' }, () => [field(), field(), field()]),
      h(SideLayoutScrollingSection, { id: 'a-dates', title: 'Dates' }, () => [field(), field()]),
      h(SideLayoutScrollingSection, { id: 'a-articles', title: 'Articles (8)' }, () => [
        h(Ui5IconTabHeader, {
          items: [{ key: 'list', text: 'List' }, { key: 'table', text: 'Table' }],
          selectedKey: innerTab.value,
          mode: 'Inline',
          backgroundDesign: 'Transparent',
          onSelect: (event: { parameters: { key: string } }) => { innerTab.value = event.parameters.key },
        }),
        h('div', { class: 'ph ph-input', style: { margin: '1rem 0' } }),
        ...[0, 1, 2, 3].map(() => h('div', { class: 'ph-row' }, [h('div', { class: 'ph ph-circle', style: { width: '1.25rem', height: '1.25rem', borderRadius: '0.25rem' } }), h('div', { style: { flex: '1' } }, [line('70%'), line('45%')]), h('div', { class: 'ph ph-chip', style: { width: '2rem' } })])),
      ]),
    ]
  },
})

/** Overlay content of the "Involved people" tab (another child route). */
const PeopleTab = defineComponent({
  name: 'PeopleTab',
  setup: () => () => h(SideLayoutScrollingSection, { id: 'p-people', title: 'Involved people' }, () => [
    ...[0, 1, 2, 3, 4, 5, 6].map(() => h('div', { class: 'ph-row' }, [h('div', { class: 'ph ph-circle' }), h('div', { style: { flex: '1' } }, [line('50%'), line('30%')]), h('div', { class: 'ph ph-chip' })])),
  ]),
})

/** The app behind the overlay: navbar, toolbar, a placeholder calendar grid and a footer. Cards open the overlay. It never moves. */
const AppPlaceholder = defineComponent({
  name: 'AppPlaceholder',
  emits: ['open'],
  setup(_, { emit }) {
    const columns = ['Week 1', 'Week 2', 'Week 3']
    return () => [
      h('div', { class: 'app__nav' }, [h('div', { class: 'ph ph-chip' }), h('div', { class: 'ph ph-chip' }), h('div', { style: { flex: '1' } }), h('div', { class: 'ph ph-circle' })]),
      h('div', { class: 'app__toolbar' }, [h('div', { class: 'ph ph-chip' }), h('div', { class: 'ph ph-chip' }), h('div', { style: { flex: '1' } }), h(Ui5Text, { text: 'Calendar placeholder: pick a card to open the panel' })]),
      h('div', { class: 'app__grid' }, columns.map((column, columnIndex) => h('div', { class: 'app__col' }, [
        h('div', { 'class': 'ph ph-line', 'style': { width: '40%', marginBottom: '1rem' }, 'aria-label': column }),
        ...[0, 1, 2, 3].map(row => h('button', { 'type': 'button', 'class': 'app__card', 'aria-label': `Open action ${columnIndex * 4 + row + 1}`, 'onClick': () => emit('open', columnIndex * 4 + row + 1) }, [line('60%'), h('div', { class: 'ph ph-input' })])),
      ]))),
      h('div', { class: 'app__footer' }, [h('div', { class: 'ph ph-line', style: { width: '10rem', margin: '0' } })]),
    ]
  },
})

/**
 * The route component of the page: the app plus the overlay. The overlay brings its own child router,
 * so nothing here wires routes to the panel: the child routes below decide what it shows.
 */
const PlanningPage = defineComponent({
  name: 'PlanningPage',
  props: { overlayProps: { type: Object, default: () => ({}) } },
  setup(props) {
    const router = useRouter()
    return () => {
      const { footer, ...overlayProps } = props.overlayProps as { footer?: boolean } & Record<string, unknown>
      return h('div', { class: 'app' }, [
        h('style', placeholderCss),
        h(AppPlaceholder, { onOpen: (id: number) => router.push(`/planning/${id}/action`) }),
        h(SideLayoutOverlayRouter, {
          title: 'Action details',
          openTo: () => '/planning/1/action',
          ...overlayProps,
        }, {
          footer: footer ? () => h('div', { style: { padding: '0.75rem 1rem' } }, [h('div', { class: 'ph ph-input' })]) : undefined,
        }),
      ])
    }
  },
})

function overlayRoute(path: string, name: string, tab: string, label: string, component: Component): RouteRecordRaw {
  return {
    path,
    name,
    component,
    meta: { [SIDE_LAYOUT_OVERLAY_META]: true, [SIDE_LAYOUT_OVERLAY_TAB_META]: tab, [SIDE_LAYOUT_OVERLAY_LABEL_META]: label },
  }
}

const routes: RouteRecordRaw[] = [
  { path: '/', redirect: '/planning' },
  {
    path: '/planning',
    component: PlanningPage,
    children: [
      overlayRoute(':id/action', 'action', 'action', 'Action', ActionTab),
      overlayRoute(':id/people', 'people', 'people', 'Involved people', PeopleTab),
    ],
  },
]

/**
 * Gives a story its own in-memory Vue Router (no browser history, so stories do not touch the
 * Storybook URL). The router is installed on the story's app the first time and reused after.
 */
const StoryRouter = defineComponent({
  name: 'StoryRouter',
  props: { initialPath: { type: String, required: true }, overlayProps: { type: Object, default: () => ({}) } },
  setup(props) {
    const app = getCurrentInstance()!.appContext.app
    const existing = app.config.globalProperties.$router as unknown as Router | undefined
    const router = existing ?? createRouter({ history: createMemoryHistory(), routes })
    if (!existing)
      app.use(router)
    void router.replace(props.initialPath)
    return () => h('div', { style: { height: '100vh' } }, [
      h(RouterView, null, {
        default: ({ Component }: { Component?: Parameters<typeof h>[0] }) => Component ? h(Component, { overlayProps: props.overlayProps }) : undefined,
      }),
    ])
  },
})

/** Storybook can pass keys with `undefined` values; they must not overwrite the story's own defaults. */
function definedArgs(args: object) {
  return Object.fromEntries(Object.entries(args).filter(([, value]) => value !== undefined))
}

function routedStory(initialPath: string, overlayProps: Record<string, unknown> = { anchor: '.app__grid' }): Story['render'] {
  return args => ({
    setup: () => () => h(StoryRouter, { initialPath, overlayProps: { ...overlayProps, ...definedArgs(args) } }),
  })
}

/** The panel floats over the right side and mirrors the height of the calendar grid; the app behind it does not move. Pick a card, switch tabs, collapse the panel with the arrow. */
export const Default: Story = { render: routedStory('/planning/1/action') }

/** The second tab. Every tab is a child route, so this URL can be shared or reloaded. */
export const InvolvedPeopleTab: Story = { render: routedStory('/planning/1/people') }

/** Anchored to the whole page: as tall as the app, navbar and footer included. */
export const AnchoredToPage: Story = { render: routedStory('/planning/1/action', { anchor: '.app' }) }

/** Anchored to the page without the navbar: starts below the navbar and ends at the page end. */
export const BelowNavbar: Story = { render: routedStory('/planning/1/action', { anchorStart: '.app__toolbar', anchorEnd: '.app' }) }

/** Starts exactly where the grid starts and ends at the page end (past the footer). The body stays scrollable. */
export const FromGridToPageEnd: Story = { render: routedStory('/planning/1/action', { anchorStart: '.app__grid', anchorEnd: '.app' }) }

/** Closed: only the edge handle remains. Opening it, or picking a card, navigates to an overlay route. */
export const Closed: Story = { render: routedStory('/planning') }

/** A floating, rounded card instead of a full-height panel (still anchored to the grid). */
export const Card: Story = { args: { variant: 'card' }, render: routedStory('/planning/1/action') }

/** Drag the left edge (or use the arrow keys on it) to resize. */
export const Resizable: Story = { args: { resizable: true }, render: routedStory('/planning/1/action') }

/** Modal: the app behind is dimmed and a click on it closes the panel. With a fixed footer area. */
export const ModalWithFooter: Story = { args: { backdrop: true, footer: true } as Story['args'], render: routedStory('/planning/1/action') }

/** Customised through CSS custom properties: tinted header, narrower body padding, no shadow. */
export const Customised: Story = {
  args: { width: '30rem', variant: 'card' },
  render: args => ({
    setup: () => () => h('div', {
      style: { '--slo-header-background': 'var(--sapShell_Background, #eef1f4)', '--slo-body-padding': '1rem', '--slo-shadow': 'none', '--slo-radius': '0.25rem', 'height': '100vh' },
    }, [h(StoryRouter, { initialPath: '/planning/1/action', overlayProps: { anchor: '.app__grid', ...definedArgs(args) } })]),
  }),
}
