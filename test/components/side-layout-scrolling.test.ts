import type { SideLayoutScrollingExposed } from '../../packages/ui5-vue/src/sideLayoutScrolling'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, ref } from 'vue'
import { createMemoryHistory, createRouter, RouterView } from 'vue-router'
import { resolveActiveSection } from '../../packages/ui5-vue/src/sideLayoutScrolling'
import SideLayoutScrolling from '../../packages/ui5-vue/src/SideLayoutScrolling.vue'
import SideLayoutScrollingSection from '../../packages/ui5-vue/src/SideLayoutScrollingSection.vue'
import { useSideLayoutRouterSync } from '../../packages/ui5-vue/src/useSideLayoutRouterSync'

const nextFrame = () => new Promise<void>(resolve => requestAnimationFrame(() => resolve()))

describe('resolveActiveSection', () => {
  const positions = [{ id: 'a', top: -300 }, { id: 'b', top: -10 }, { id: 'c', top: 200 }]

  it('returns null without sections', () => {
    expect(resolveActiveSection([], { offset: 24, atTop: true, atBottom: false })).toBeNull()
  })

  it('picks the last section that passed the tracking line', () => {
    expect(resolveActiveSection(positions, { offset: 24, atTop: false, atBottom: false })).toBe('b')
    expect(resolveActiveSection([{ id: 'a', top: -300 }, { id: 'b', top: 24 }, { id: 'c', top: 200 }], { offset: 24, atTop: false, atBottom: false })).toBe('b')
  })

  it('falls back to the first section while all of them are still below the line', () => {
    expect(resolveActiveSection([{ id: 'a', top: 80 }, { id: 'b', top: 400 }], { offset: 24, atTop: false, atBottom: false })).toBe('a')
  })

  it('prefers the first section at the top and the last one at the bottom', () => {
    expect(resolveActiveSection(positions, { offset: 24, atTop: true, atBottom: false })).toBe('a')
    expect(resolveActiveSection(positions, { offset: 24, atTop: false, atBottom: true })).toBe('c')
  })
})

describe('sideLayoutScrolling', () => {
  const scrollTo = vi.fn()
  let originalScrollTo: typeof HTMLElement.prototype.scrollTo | undefined

  beforeEach(() => {
    originalScrollTo = HTMLElement.prototype.scrollTo
    HTMLElement.prototype.scrollTo = scrollTo as unknown as typeof HTMLElement.prototype.scrollTo
    scrollTo.mockClear()
  })

  afterEach(() => {
    if (originalScrollTo)
      HTMLElement.prototype.scrollTo = originalScrollTo
    else
      Reflect.deleteProperty(HTMLElement.prototype, 'scrollTo')
    document.body.innerHTML = ''
  })

  function mountLayout(options: { sections?: Array<Record<string, unknown>>, props?: Record<string, unknown>, slots?: Record<string, () => unknown> } = {}) {
    const sections = options.sections ?? [
      { id: 'one', title: 'One' },
      { id: 'two', title: 'Two', level: 'subsection' },
      { id: 'three', title: 'Three' },
    ]
    return mount(SideLayoutScrolling, {
      attachTo: document.body,
      props: { title: 'Page', compactBreakpoint: 0, ...options.props },
      slots: {
        default: () => sections.map(section => h(SideLayoutScrollingSection, section as { id: string, title: string }, () => 'body')),
        ...options.slots,
      },
    })
  }

  /** Gives the scroll area and the sections a fake geometry so the spy has something to measure. */
  function fakeGeometry(wrapper: ReturnType<typeof mountLayout>, tops: Record<string, number>, scroll = { top: 100, height: 1000, client: 400 }) {
    const scroller = wrapper.get('.sls__main').element as HTMLElement
    Object.defineProperty(scroller, 'scrollTop', { configurable: true, writable: true, value: scroll.top })
    Object.defineProperty(scroller, 'scrollHeight', { configurable: true, value: scroll.height })
    Object.defineProperty(scroller, 'clientHeight', { configurable: true, value: scroll.client })
    scroller.getBoundingClientRect = () => ({ top: 0, bottom: scroll.client, left: 0, right: 0, width: 0, height: scroll.client, x: 0, y: 0, toJSON: () => ({}) })
    for (const [id, top] of Object.entries(tops)) {
      const element = document.getElementById(id)!
      element.getBoundingClientRect = () => ({ top, bottom: top + 200, left: 0, right: 0, width: 0, height: 200, x: 0, y: top, toJSON: () => ({}) })
    }
    return scroller
  }

  const navItems = (wrapper: ReturnType<typeof mountLayout>) => wrapper.findAll('.sls-nav__item')
  const activeLink = (wrapper: ReturnType<typeof mountLayout>) => wrapper.find('.sls-nav__item.is-active').text()

  it('builds the navigation from the registered sections in document order', async () => {
    const wrapper = mountLayout()
    await flushPromises()

    const items = navItems(wrapper)
    expect(items.map(item => item.text())).toEqual(['One', 'Two', 'Three'])
    expect(items[1]!.classes()).toContain('sls-nav__item--subsection')
    expect(items[0]!.classes()).not.toContain('sls-nav__item--subsection')
    expect(wrapper.find('nav').attributes('aria-label')).toBe('Sections')
    wrapper.unmount()
  })

  it('keeps document order when a section appears later and drops hidden sections', async () => {
    const visible = ref(false)
    const wrapper = mount(SideLayoutScrolling, {
      attachTo: document.body,
      props: { compactBreakpoint: 0 },
      slots: {
        default: () => [
          h(SideLayoutScrollingSection, { id: 'first', title: 'First' }),
          h(SideLayoutScrollingSection, { id: 'middle', title: 'Middle', visible: visible.value }),
          h(SideLayoutScrollingSection, { id: 'last', title: 'Last' }),
        ],
      },
    })
    await flushPromises()
    expect(navItems(wrapper).map(item => item.text())).toEqual(['First', 'Last'])

    visible.value = true
    await wrapper.setProps({ title: 'Rerender' })
    await flushPromises()
    expect(navItems(wrapper).map(item => item.text())).toEqual(['First', 'Middle', 'Last'])
    wrapper.unmount()
  })

  it('highlights the section that passed the tracking line while scrolling', async () => {
    const wrapper = mountLayout()
    await flushPromises()
    const scroller = fakeGeometry(wrapper, { one: -400, two: 10, three: 300 })

    scroller.dispatchEvent(new Event('scroll'))
    await nextFrame()
    await flushPromises()
    expect(activeLink(wrapper)).toBe('Two')
    expect(wrapper.emitted('update:activeSection')?.at(-1)).toEqual(['two'])

    fakeGeometry(wrapper, { one: -800, two: -400, three: 20 })
    scroller.dispatchEvent(new Event('scroll'))
    await nextFrame()
    await flushPromises()
    expect(activeLink(wrapper)).toBe('Three')
    wrapper.unmount()
  })

  it('selects the first section at the top and the last one at the bottom of the page', async () => {
    const wrapper = mountLayout()
    await flushPromises()

    const scroller = fakeGeometry(wrapper, { one: 300, two: 500, three: 700 }, { top: 0, height: 1000, client: 400 })
    scroller.dispatchEvent(new Event('scroll'))
    await nextFrame()
    await flushPromises()
    expect(activeLink(wrapper)).toBe('One')

    fakeGeometry(wrapper, { one: -900, two: -500, three: 200 }, { top: 600, height: 1000, client: 400 })
    scroller.dispatchEvent(new Event('scroll'))
    await nextFrame()
    await flushPromises()
    expect(activeLink(wrapper)).toBe('Three')
    wrapper.unmount()
  })

  it('scrolls to a section, emits navigate and keeps the clicked entry active', async () => {
    const wrapper = mountLayout()
    await flushPromises()
    fakeGeometry(wrapper, { one: -200, two: 500, three: 900 })

    await navItems(wrapper)[1]!.trigger('click')
    await flushPromises()

    expect(wrapper.emitted('navigate')).toEqual([['two']])
    expect(wrapper.emitted('update:activeSection')?.at(-1)).toEqual(['two'])
    // 500 (section) + 100 (scrollTop) - 24 (offset) + 1 (lands on the line)
    expect(scrollTo).toHaveBeenCalledWith({ top: 577, behavior: expect.stringMatching(/smooth|auto/) })
    expect(activeLink(wrapper)).toBe('Two')
    wrapper.unmount()
  })

  it('scrolls when the activeSection model is set from outside', async () => {
    const wrapper = mountLayout()
    await flushPromises()
    fakeGeometry(wrapper, { one: -200, two: 500, three: 900 })

    await wrapper.setProps({ activeSection: 'three' })
    await flushPromises()

    expect(scrollTo).toHaveBeenCalledWith(expect.objectContaining({ top: 977 }))
    expect(activeLink(wrapper)).toBe('Three')
    wrapper.unmount()
  })

  it('exposes scrollToSection and reports unknown sections', async () => {
    const wrapper = mountLayout()
    await flushPromises()
    fakeGeometry(wrapper, { one: 0, two: 500, three: 900 })
    const api = wrapper.vm as unknown as SideLayoutScrollingExposed

    expect(api.scrollToSection('two', { smooth: false })).toBe(true)
    expect(api.scrollToSection('missing')).toBe(false)
    expect(api.getActiveSection()).toBe('two')
    wrapper.unmount()
  })

  it('hides the navigation behind a slim rail when navCollapsed is set', async () => {
    const wrapper = mountLayout({ props: { navCollapsed: true } })
    await flushPromises()

    expect(wrapper.find('.sls__nav--hidden').exists()).toBe(true)
    expect(wrapper.get('.sls__nav-content').isVisible()).toBe(false)
    expect(wrapper.find('.sls__nav-toggle button').exists()).toBe(true)
    wrapper.unmount()
  })

  it('toggles the navigation through the toggle button', async () => {
    const wrapper = mountLayout()
    await flushPromises()

    await wrapper.get('.sls__nav-toggle button').trigger('click')
    expect(wrapper.emitted('update:navCollapsed')?.at(-1)).toEqual([true])
    wrapper.unmount()
  })

  it('folds the title row away with the chevron on the header border', async () => {
    const wrapper = mountLayout({ props: { title: 'Detail' } })
    await flushPromises()

    expect(wrapper.get('.sls__titlerow').isVisible()).toBe(true)
    await wrapper.get('.sls__collapse').trigger('click')
    expect(wrapper.emitted('update:headerCollapsed')?.at(-1)).toEqual([true])

    await wrapper.setProps({ headerCollapsed: true })
    expect(wrapper.get('.sls__titlerow').isVisible()).toBe(false)
    expect(wrapper.classes()).toContain('sls--header-collapsed')
    wrapper.unmount()
  })

  it('omits the header chevron when the header is not collapsible', async () => {
    const wrapper = mountLayout({ props: { headerCollapsible: false } })
    await flushPromises()

    expect(wrapper.find('.sls__collapse').exists()).toBe(false)
    wrapper.unmount()
  })

  it('renders the tab row and reports the selected tab', async () => {
    const wrapper = mountLayout({ props: { tabs: [{ key: 'a', text: 'Alpha' }, { key: 'b', text: 'Beta' }], activeTab: 'a' } })
    await flushPromises()

    const tabs = wrapper.findAll('.sls__tabs .sapMITBFilter')
    expect(tabs.map(tab => tab.text())).toEqual(expect.arrayContaining(['Alpha', 'Beta']))
    await tabs.find(tab => tab.text().includes('Beta'))!.trigger('click')
    expect(wrapper.emitted('update:activeTab')?.at(-1)).toEqual(['b'])
    wrapper.unmount()
  })

  it('has no tab row without tabs', async () => {
    const wrapper = mountLayout()
    await flushPromises()

    expect(wrapper.find('.sls__tabs').exists()).toBe(false)
    wrapper.unmount()
  })

  it('shows the side panel and toggles it', async () => {
    const wrapper = mountLayout({ slots: { side: () => h('p', { class: 'side-content' }, 'side') } })
    await flushPromises()

    const side = wrapper.get('.sls__side')
    expect(side.isVisible()).toBe(true)
    await wrapper.get('.sls__actions button').trigger('click')
    expect(wrapper.emitted('update:sideOpen')?.at(-1)).toEqual([false])
    wrapper.unmount()
  })

  it('renders header, subheader, footer and the back button', async () => {
    const wrapper = mountLayout({
      props: { title: 'Detail', subtitle: 'Sub', showBack: true },
      slots: { subheader: () => h('div', { class: 'tabs' }, 'tabs'), footer: () => h('div', { class: 'foot' }, 'foot'), badges: () => h('span', { class: 'badge' }, 'b'), topBar: () => h('span', { class: 'shell' }, 'shell') },
    })
    await flushPromises()

    expect(wrapper.get('.sls__title').text()).toBe('Detail')
    expect(wrapper.get('.sls__subtitle').text()).toBe('Sub')
    expect(wrapper.find('.shell').exists()).toBe(true)
    expect(wrapper.find('.tabs').exists()).toBe(true)
    expect(wrapper.find('.foot').exists()).toBe(true)
    expect(wrapper.find('.badge').exists()).toBe(true)
    await wrapper.get('.sls__back').trigger('click')
    expect(wrapper.emitted('back')).toHaveLength(1)
    wrapper.unmount()
  })

  it('renders a section outside of a layout as a plain titled block', () => {
    const wrapper = mount(SideLayoutScrollingSection, { props: { id: 'solo', title: 'Solo' }, slots: { default: () => 'content' } })

    expect(wrapper.get('.sls-section__title').text()).toBe('Solo')
    expect(wrapper.attributes('id')).toBe('solo')
    expect(wrapper.text()).toContain('content')
  })
})

describe('useSideLayoutRouterSync', () => {
  function mountRouted() {
    const router = createRouter({
      history: createMemoryHistory(),
      routes: [{ path: '/page', component: { render: () => null } }],
    })
    const activeSection = ref<string | undefined>()
    const Host = defineComponent({
      setup() {
        useSideLayoutRouterSync(activeSection, { defaultSection: () => 'one' })
        return () => h(RouterView)
      },
    })
    return { router, activeSection, Host }
  }

  it('follows the route hash', async () => {
    const { router, activeSection, Host } = mountRouted()
    await router.push('/page#two')
    const wrapper = mount(Host, { global: { plugins: [router] } })
    await flushPromises()

    expect(activeSection.value).toBe('two')
    await router.push('/page#three')
    await flushPromises()
    expect(activeSection.value).toBe('three')
    wrapper.unmount()
  })

  it('writes the active section to the hash without adding history entries, except the default one', async () => {
    const { router, activeSection, Host } = mountRouted()
    await router.push('/page')
    const wrapper = mount(Host, { global: { plugins: [router] } })
    await flushPromises()

    activeSection.value = 'one'
    await flushPromises()
    expect(router.currentRoute.value.hash).toBe('')

    activeSection.value = 'two'
    await flushPromises()
    expect(router.currentRoute.value.hash).toBe('#two')
    expect(router.currentRoute.value.path).toBe('/page')
    wrapper.unmount()
  })

  it('does nothing without a router', async () => {
    const activeSection = ref<string | undefined>('x')
    const Host = defineComponent({
      setup() {
        useSideLayoutRouterSync(activeSection)
        return () => h('div')
      },
    })
    const wrapper = mount(Host)
    activeSection.value = 'y'
    await flushPromises()

    expect(activeSection.value).toBe('y')
    wrapper.unmount()
  })
})
