import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h } from 'vue'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'
import { clampOverlaySize, overlaySizeFromPointer, resolveAnchorInsets } from '../../packages/ui5-vue/src/sideLayoutOverlay'
import SideLayoutOverlay from '../../packages/ui5-vue/src/SideLayoutOverlay.vue'
import SideLayoutOverlayRouter from '../../packages/ui5-vue/src/SideLayoutOverlayRouter.vue'
import { fillRoutePattern, SIDE_LAYOUT_OVERLAY_LABEL_META, SIDE_LAYOUT_OVERLAY_META, SIDE_LAYOUT_OVERLAY_TAB_META, useSideLayoutOverlayRouter } from '../../packages/ui5-vue/src/useSideLayoutOverlayRouter'

describe('overlay size helpers', () => {
  it('clamps to the bounds and tolerates inverted bounds', () => {
    expect(clampOverlaySize(100, 320, 960)).toBe(320)
    expect(clampOverlaySize(5000, 320, 960)).toBe(960)
    expect(clampOverlaySize(500.4, 320, 960)).toBe(500)
    expect(clampOverlaySize(100, 400, 200)).toBe(400)
  })

  it('derives the width from the pointer relative to the anchored edge', () => {
    expect(overlaySizeFromPointer(900, 1500, 320, 960)).toBe(600)
    expect(overlaySizeFromPointer(100, 1500, 320, 960)).toBe(960)
    expect(overlaySizeFromPointer(1400, 1500, 320, 960)).toBe(320)
    // RTL: the panel hangs off the left edge, so it grows to the right.
    expect(overlaySizeFromPointer(700, 100, 320, 960, true)).toBe(600)
  })
})

describe('resolveAnchorInsets', () => {
  const frame = { top: 100, bottom: 900 }

  it('measures the insets of the anchored edges from the frame', () => {
    expect(resolveAnchorInsets(160, 860, frame)).toEqual({ top: 60, bottom: 40 })
    expect(resolveAnchorInsets(100, 900, frame)).toEqual({ top: 0, bottom: 0 })
  })

  it('keeps the frame edge for edges that are not anchored', () => {
    expect(resolveAnchorInsets(null, 860, frame)).toEqual({ top: 0, bottom: 40 })
    expect(resolveAnchorInsets(160, null, frame)).toEqual({ top: 60, bottom: 0 })
    expect(resolveAnchorInsets(null, null, frame)).toEqual({ top: 0, bottom: 0 })
  })

  it('allows an anchor outside of the frame', () => {
    expect(resolveAnchorInsets(40, 1000, frame)).toEqual({ top: -60, bottom: -100 })
  })
})

describe('fillRoutePattern', () => {
  it('fills params, drops missing ones and tidies the slashes', () => {
    expect(fillRoutePattern('/planning', {})).toBe('/planning')
    expect(fillRoutePattern('/planning/:week', { week: '38' })).toBe('/planning/38')
    expect(fillRoutePattern('/planning/:week(\\d+)', { week: '38' })).toBe('/planning/38')
    expect(fillRoutePattern('/planning/:week?', {})).toBe('/planning')
    expect(fillRoutePattern('/a/:id', { id: 'x y' })).toBe('/a/x%20y')
  })
})

describe('sideLayoutOverlay', () => {
  const tabs = [{ key: 'a', text: 'Alpha' }, { key: 'b', text: 'Beta' }]

  function mountOverlay(props: Record<string, unknown> = {}, slots: Record<string, () => unknown> = {}) {
    return mount(SideLayoutOverlay, {
      attachTo: document.body,
      props: { title: 'Details', tabs, open: true, ...props },
      slots: { default: () => h('p', { class: 'content' }, 'content'), ...slots },
    })
  }

  it('renders the tabs and the content, and reports the selected tab', async () => {
    const wrapper = mountOverlay({ activeTab: 'a' })
    await flushPromises()

    const filters = wrapper.findAll('.slo__header .sapMITBFilter')
    expect(filters.map(filter => filter.text())).toEqual(expect.arrayContaining(['Alpha', 'Beta']))
    expect(wrapper.find('.content').exists()).toBe(true)
    await filters.find(filter => filter.text().includes('Beta'))!.trigger('click')
    expect(wrapper.emitted('update:activeTab')?.at(-1)).toEqual(['b'])
    wrapper.unmount()
  })

  it('shows the title instead of tabs when there are none', async () => {
    const wrapper = mountOverlay({ tabs: undefined })
    await flushPromises()

    expect(wrapper.find('.slo__header .sapMITBFilter').exists()).toBe(false)
    expect(wrapper.get('.slo__title').text()).toBe('Details')
    wrapper.unmount()
  })

  it('is open, interactive and has no handle while open', async () => {
    const wrapper = mountOverlay()
    await flushPromises()

    expect(wrapper.get('.slo').classes()).toContain('slo--open')
    expect(wrapper.get('.slo').attributes('inert')).toBeUndefined()
    expect(wrapper.get('.slo').attributes('aria-label')).toBe('Details')
    expect(wrapper.find('.slo__handle').exists()).toBe(false)
    wrapper.unmount()
  })

  it('is inert while closed and offers an edge handle that reopens it', async () => {
    const wrapper = mountOverlay({ open: false })
    await flushPromises()

    expect(wrapper.get('.slo').classes()).not.toContain('slo--open')
    expect(wrapper.get('.slo').attributes('inert')).toBeDefined()
    await wrapper.get('.slo__handle button').trigger('click')
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([true])
    wrapper.unmount()
  })

  it('hides the handle when showHandle is off', async () => {
    const wrapper = mountOverlay({ open: false, showHandle: false })
    await flushPromises()

    expect(wrapper.find('.slo__handle').exists()).toBe(false)
    wrapper.unmount()
  })

  it('closes through the header button and fires close', async () => {
    const wrapper = mountOverlay()
    await flushPromises()

    await wrapper.get('.slo__actions button').trigger('click')
    expect(wrapper.emitted('close')).toHaveLength(1)
    expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false])
    wrapper.unmount()
  })

  it('omits the close button when it is not closable', async () => {
    const wrapper = mountOverlay({ closable: false })
    await flushPromises()

    expect(wrapper.find('.slo__actions button').exists()).toBe(false)
    wrapper.unmount()
  })

  it('closes on Escape unless that is switched off', async () => {
    const wrapper = mountOverlay()
    await flushPromises()
    await wrapper.get('.slo').trigger('keydown', { key: 'Escape' })
    expect(wrapper.emitted('close')).toHaveLength(1)
    wrapper.unmount()

    const sticky = mountOverlay({ closeOnEscape: false })
    await flushPromises()
    await sticky.get('.slo').trigger('keydown', { key: 'Escape' })
    expect(sticky.emitted('close')).toBeUndefined()
    sticky.unmount()
  })

  it('renders the backdrop only when requested and closes on a click on it', async () => {
    const plain = mountOverlay()
    await flushPromises()
    expect(plain.find('.slo__backdrop').exists()).toBe(false)
    plain.unmount()

    const modal = mountOverlay({ backdrop: true })
    await flushPromises()
    await modal.get('.slo__backdrop').trigger('click')
    expect(modal.emitted('close')).toHaveLength(1)
    modal.unmount()
  })

  it('applies the variant, width, offsets and stacking as custom properties', async () => {
    const wrapper = mountOverlay({ variant: 'card', width: '30rem', offsetTop: '4rem', stackOrder: 99 })
    await flushPromises()

    const container = wrapper.get('.slo-container')
    expect(container.classes()).toContain('slo-container--card')
    expect(wrapper.get('.slo').classes()).toContain('slo--card')
    expect(container.attributes('style')).toContain('--slo-width: 30rem')
    expect(container.attributes('style')).toContain('--slo-top: 4rem')
    expect(container.attributes('style')).toContain('z-index: 99')
    wrapper.unmount()
  })

  it('uses a committed size over the width prop', async () => {
    const wrapper = mountOverlay({ width: '30rem', size: 640 })
    await flushPromises()

    expect(wrapper.get('.slo-container').attributes('style')).toContain('--slo-width: 640px')
    wrapper.unmount()
  })

  it('renders the footer, actions, header and handle slots', async () => {
    const wrapper = mountOverlay({}, {
      footer: () => h('div', { class: 'foot' }, 'foot'),
      actions: () => h('span', { class: 'extra' }, 'x'),
    })
    await flushPromises()
    expect(wrapper.find('.foot').exists()).toBe(true)
    expect(wrapper.find('.extra').exists()).toBe(true)
    wrapper.unmount()

    const custom = mountOverlay({ open: false }, { header: () => h('b', { class: 'head' }, 'head'), handle: () => h('i', { class: 'edge' }, 'edge') })
    await flushPromises()
    expect(custom.find('.head').exists()).toBe(true)
    expect(custom.find('.edge').exists()).toBe(true)
    custom.unmount()
  })

  it('resizes with the keyboard within the bounds', async () => {
    const wrapper = mountOverlay({ resizable: true, minSize: 300, maxSize: 700 })
    await flushPromises()
    const panel = wrapper.get('.slo').element as HTMLElement
    panel.getBoundingClientRect = () => ({ width: 500, height: 0, top: 0, left: 0, right: 500, bottom: 0, x: 0, y: 0, toJSON: () => ({}) })
    const separator = wrapper.get('.slo__resizer')

    await separator.trigger('keydown', { key: 'ArrowLeft' })
    expect(wrapper.emitted('update:size')?.at(-1)).toEqual([524])
    await separator.trigger('keydown', { key: 'ArrowRight' })
    expect(wrapper.emitted('update:size')?.at(-1)).toEqual([476])
    await separator.trigger('keydown', { key: 'Home' })
    expect(wrapper.emitted('update:size')?.at(-1)).toEqual([300])
    await separator.trigger('keydown', { key: 'End' })
    expect(wrapper.emitted('update:size')?.at(-1)).toEqual([700])
    expect(separator.attributes('role')).toBe('separator')
    wrapper.unmount()
  })

  it('has no resizer unless resizable', async () => {
    const wrapper = mountOverlay()
    await flushPromises()

    expect(wrapper.find('.slo__resizer').exists()).toBe(false)
    wrapper.unmount()
  })

  /** Gives an element a fixed on-screen box (jsdom has no layout). */
  function placeAt(element: HTMLElement, top: number, bottom: number) {
    element.getBoundingClientRect = () => ({ top, bottom, left: 0, right: 100, width: 100, height: bottom - top, x: 0, y: top, toJSON: () => ({}) })
  }
  const nextFrame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()))

  it('mirrors the height of an anchor element', async () => {
    const page = document.createElement('div')
    placeAt(page, 0, 700)
    const wrapper = mountOverlay({ fixed: true, anchor: page })
    await nextFrame()
    await nextFrame()

    const container = wrapper.get('.slo-container').element as HTMLElement
    // jsdom's window is 768px high: the panel is inset by the space around the anchor.
    expect(container.style.getPropertyValue('--slo-anchor-top')).toBe('0px')
    expect(container.style.getPropertyValue('--slo-anchor-bottom')).toBe('68px')
    wrapper.unmount()
  })

  it('starts at one anchor and ends at another, resolving selectors', async () => {
    const grid = document.createElement('div')
    grid.className = 'anchor-grid'
    placeAt(grid, 120, 600)
    const page = document.createElement('div')
    page.className = 'anchor-page'
    placeAt(page, 0, 760)
    document.body.append(grid, page)
    const wrapper = mountOverlay({ fixed: true, anchorStart: '.anchor-grid', anchorEnd: '.anchor-page' })
    await nextFrame()
    await nextFrame()

    const container = wrapper.get('.slo-container').element as HTMLElement
    expect(container.style.getPropertyValue('--slo-anchor-top')).toBe('120px')
    expect(container.style.getPropertyValue('--slo-anchor-bottom')).toBe('8px')
    wrapper.unmount()
    grid.remove()
    page.remove()
  })

  it('ends at the viewport and follows an anchor that moves', async () => {
    const grid = document.createElement('div')
    placeAt(grid, 100, 500)
    const wrapper = mountOverlay({ fixed: true, anchorStart: grid, anchorEnd: 'viewport' })
    await nextFrame()
    await nextFrame()
    const container = wrapper.get('.slo-container').element as HTMLElement
    expect(container.style.getPropertyValue('--slo-anchor-top')).toBe('100px')
    expect(container.style.getPropertyValue('--slo-anchor-bottom')).toBe('0px')

    placeAt(grid, 140, 500)
    window.dispatchEvent(new Event('resize'))
    await nextFrame()
    await nextFrame()
    expect(container.style.getPropertyValue('--slo-anchor-top')).toBe('140px')
    wrapper.unmount()
  })

  it('has no anchor insets without anchors, and keeps the extra offsets', async () => {
    const wrapper = mountOverlay({ fixed: true, offsetTop: '2rem' })
    await nextFrame()
    await nextFrame()

    const container = wrapper.get('.slo-container').element as HTMLElement
    expect(container.style.getPropertyValue('--slo-anchor-top')).toBe('')
    expect(container.style.getPropertyValue('--slo-top')).toBe('2rem')
    wrapper.unmount()
  })

  it('renders inside the teleport target when one is given', async () => {
    const target = document.createElement('div')
    target.id = 'overlay-target'
    document.body.append(target)
    const wrapper = mountOverlay({ teleportTo: '#overlay-target' })
    await flushPromises()

    expect(target.querySelector('.slo')).not.toBeNull()
    wrapper.unmount()
    target.remove()
  })
})

describe('useSideLayoutOverlayRouter', () => {
  function setup(extraRoutes = false) {
    const Panel = defineComponent({ setup: () => () => h('div', { class: 'panel' }, 'panel') })
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: '/planning',
          component: { render: () => h(RouterView) },
          children: [
            { path: ':id/:tab(action|people)', name: 'action', component: Panel, meta: { [SIDE_LAYOUT_OVERLAY_META]: true } },
          ],
        },
        ...(extraRoutes
          ? [{
              path: '/metaplan',
              component: { render: () => h(RouterView) },
              children: [
                { path: ':id/action', name: 'meta-action', component: Panel, meta: { [SIDE_LAYOUT_OVERLAY_META]: true, [SIDE_LAYOUT_OVERLAY_TAB_META]: 'action' } },
                { path: ':id/people', name: 'meta-people', component: Panel, meta: { [SIDE_LAYOUT_OVERLAY_META]: true, [SIDE_LAYOUT_OVERLAY_TAB_META]: 'people' } },
              ],
            }]
          : []),
        { path: '/other', component: { render: () => h('div') } },
      ],
    })
    let overlay!: ReturnType<typeof useSideLayoutOverlayRouter>
    const Host = defineComponent({
      setup() {
        overlay = useSideLayoutOverlayRouter({ openTo: () => '/planning/9/action' })
        return () => h(RouterView)
      },
    })
    return { router, Host, overlay: () => overlay }
  }

  it('is closed outside an overlay route and open inside one, with the tab from the param', async () => {
    const { router, Host, overlay } = setup()
    await router.push('/other')
    const wrapper = mount(Host, { global: { plugins: [router] } })
    await flushPromises()
    expect(overlay().open.value).toBe(false)
    expect(overlay().activeTab.value).toBeUndefined()

    await router.push('/planning/1/people')
    expect(overlay().open.value).toBe(true)
    expect(overlay().activeTab.value).toBe('people')
    wrapper.unmount()
  })

  it('selects another tab by changing the tab param and keeping the rest', async () => {
    const { router, Host, overlay } = setup()
    await router.push('/planning/7/action?x=1#h')
    const wrapper = mount(Host, { global: { plugins: [router] } })
    await flushPromises()

    await overlay().selectTab('people')
    expect(router.currentRoute.value.fullPath).toBe('/planning/7/people?x=1#h')
    await overlay().selectTab('people')
    expect(router.currentRoute.value.fullPath).toBe('/planning/7/people?x=1#h')
    wrapper.unmount()
  })

  it('closes to the parent route even when it is unnamed, and follows openTo to reopen', async () => {
    const { router, Host, overlay } = setup()
    await router.push('/planning/7/action')
    const wrapper = mount(Host, { global: { plugins: [router] } })
    await flushPromises()

    overlay().open.value = false
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/planning')
    expect(overlay().open.value).toBe(false)

    overlay().open.value = true
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/planning/9/action')
    expect(overlay().open.value).toBe(true)
    wrapper.unmount()
  })

  it('finds the tab of routes that carry it in their meta', async () => {
    const { router, Host, overlay } = setup(true)
    await router.push('/metaplan/3/action')
    const wrapper = mount(Host, { global: { plugins: [router] } })
    await flushPromises()
    expect(overlay().activeTab.value).toBe('action')

    await overlay().selectTab('people')
    expect(router.currentRoute.value.path).toBe('/metaplan/3/people')
    expect(overlay().activeTab.value).toBe('people')
    wrapper.unmount()
  })

  it('does nothing without a router', async () => {
    let overlay!: ReturnType<typeof useSideLayoutOverlayRouter>
    const Host = defineComponent({
      setup() {
        overlay = useSideLayoutOverlayRouter()
        return () => h('div')
      },
    })
    const wrapper = mount(Host)
    expect(overlay.open.value).toBe(false)
    await expect(overlay.close()).resolves.toBeUndefined()
    await expect(overlay.selectTab('x')).resolves.toBeUndefined()
    wrapper.unmount()
  })
})

describe('sideLayoutOverlayRouter', () => {
  const overlayMeta = (tab: string, label: string) => ({ [SIDE_LAYOUT_OVERLAY_META]: true, [SIDE_LAYOUT_OVERLAY_TAB_META]: tab, [SIDE_LAYOUT_OVERLAY_LABEL_META]: label })
  const tabTexts = (wrapper: ReturnType<typeof mount>) => wrapper.findAll('.slo__header .sapMITBFilter').map(tab => tab.text()).filter(text => text !== '' && text !== 'More')

  function setup(overlayProps: Record<string, unknown> = {}, slots: Record<string, () => unknown> = {}) {
    const ActionPanel = defineComponent({ setup: () => () => h('p', { class: 'route-action' }, 'action panel') })
    const PeoplePanel = defineComponent({ setup: () => () => h('p', { class: 'route-people' }, 'people panel') })
    const Page = defineComponent({
      setup: () => () => h('div', { class: 'page' }, [
        h('div', { class: 'page__content' }, 'page content'),
        h(SideLayoutOverlayRouter, { title: 'Details', openTo: () => '/planning/9/action', ...overlayProps }, slots),
      ]),
    })
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [
        {
          path: '/planning',
          component: Page,
          children: [
            { path: ':id/action', name: 'action', component: ActionPanel, meta: overlayMeta('action', 'Action') },
            { path: ':id/people', name: 'people', component: PeoplePanel, meta: overlayMeta('people', 'Involved people') },
          ],
        },
        { path: '/other', component: { render: () => h('div') } },
      ],
    })
    return { router, Root: defineComponent({ setup: () => () => h(RouterView) }) }
  }

  async function mountAt(path: string, overlayProps: Record<string, unknown> = {}, slots: Record<string, () => unknown> = {}) {
    const { router, Root } = setup(overlayProps, slots)
    await router.push(path)
    const wrapper = mount(Root, { attachTo: document.body, global: { plugins: [router] } })
    await flushPromises()
    return { router, wrapper }
  }

  it('renders the child route inside the overlay, next to the running page', async () => {
    const { wrapper } = await mountAt('/planning/1/action')

    expect(wrapper.find('.page__content').exists()).toBe(true)
    expect(wrapper.get('.slo').classes()).toContain('slo--open')
    expect(wrapper.get('.slo__body .route-action').text()).toBe('action panel')
    expect(wrapper.find('.route-people').exists()).toBe(false)
    wrapper.unmount()
  })

  it('derives the tabs from the overlay routes', async () => {
    const { wrapper } = await mountAt('/planning/1/people')

    expect(tabTexts(wrapper)).toEqual(['Action', 'Involved people'])
    expect(wrapper.find('.slo__body .route-people').exists()).toBe(true)
    wrapper.unmount()
  })

  it('navigates when another tab is chosen and keeps the params', async () => {
    const { router, wrapper } = await mountAt('/planning/5/action')

    await wrapper.findAll('.slo__header .sapMITBFilter').find(tab => tab.text() === 'Involved people')!.trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/planning/5/people')
    expect(wrapper.find('.slo__body .route-people').exists()).toBe(true)
    wrapper.unmount()
  })

  it('closes to the parent route with the button, and reopens through the handle', async () => {
    const { router, wrapper } = await mountAt('/planning/5/action')

    await wrapper.get('.slo__actions button').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/planning')
    expect(wrapper.get('.slo').classes()).not.toContain('slo--open')
    expect(wrapper.find('.slo__body .route-action').exists()).toBe(false)
    expect(wrapper.find('.page__content').exists()).toBe(true)

    await wrapper.get('.slo__handle button').trigger('click')
    await flushPromises()
    expect(router.currentRoute.value.path).toBe('/planning/9/action')
    expect(wrapper.get('.slo').classes()).toContain('slo--open')
    wrapper.unmount()
  })

  it('follows the browser history between overlay routes', async () => {
    const { router, wrapper } = await mountAt('/planning/1/action')
    await router.push('/planning/1/people')
    await flushPromises()
    expect(wrapper.find('.slo__body .route-people').exists()).toBe(true)

    router.back()
    await flushPromises()
    expect(wrapper.find('.slo__body .route-action').exists()).toBe(true)
    wrapper.unmount()
  })

  it('passes the overlay props and slots on, and lets explicit tabs win', async () => {
    const { wrapper } = await mountAt(
      '/planning/1/action',
      { variant: 'card', tabs: [{ key: 'action', text: 'Only tab' }] },
      { footer: () => h('div', { class: 'foot' }, 'foot'), before: () => h('p', { class: 'before' }, 'before'), after: () => h('p', { class: 'after' }, 'after') },
    )

    expect(wrapper.get('.slo').classes()).toContain('slo--card')
    expect(wrapper.find('.foot').exists()).toBe(true)
    expect(wrapper.find('.before').exists()).toBe(true)
    expect(wrapper.find('.after').exists()).toBe(true)
    expect(tabTexts(wrapper)).toContain('Only tab')
    expect(tabTexts(wrapper)).not.toContain('Involved people')
    wrapper.unmount()
  })
})
