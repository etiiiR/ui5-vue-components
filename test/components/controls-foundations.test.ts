import type { Ui5ActionTilePublicApi } from '../../packages/ui5-vue/src/ui5ActionTile'
import type { Ui5AppPublicApi } from '../../packages/ui5-vue/src/ui5App'
import type { Ui5CustomTreeItemPublicApi } from '../../packages/ui5-vue/src/ui5CustomTreeItem'
import type { Ui5FacetFilterItemPublicApi } from '../../packages/ui5-vue/src/ui5FacetFilterItem'
import type { Ui5NavContainerPublicApi } from '../../packages/ui5-vue/src/ui5NavContainer'
import type { Ui5QuickViewPublicApi } from '../../packages/ui5-vue/src/ui5QuickView'
import type { Ui5QuickViewBasePublicApi } from '../../packages/ui5-vue/src/ui5QuickViewBase'
import type { Ui5QuickViewCardPublicApi } from '../../packages/ui5-vue/src/ui5QuickViewCard'
import type { Ui5QuickViewPagePublicApi } from '../../packages/ui5-vue/src/ui5QuickViewPage'
import type { Ui5SliderTooltipBasePublicApi } from '../../packages/ui5-vue/src/ui5SliderTooltipBase'
import type { Ui5SlideTilePublicApi } from '../../packages/ui5-vue/src/ui5SlideTile'
import type { Ui5StandardTreeItemPublicApi } from '../../packages/ui5-vue/src/ui5StandardTreeItem'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import Ui5ActionTile from '../../packages/ui5-vue/src/Ui5ActionTile.vue'
import Ui5App from '../../packages/ui5-vue/src/Ui5App.vue'
import Ui5CustomTreeItem from '../../packages/ui5-vue/src/Ui5CustomTreeItem.vue'
import Ui5FacetFilterItem from '../../packages/ui5-vue/src/Ui5FacetFilterItem.vue'
import Ui5QuickView from '../../packages/ui5-vue/src/Ui5QuickView.vue'
import Ui5QuickViewBase from '../../packages/ui5-vue/src/Ui5QuickViewBase.vue'
import Ui5QuickViewCard from '../../packages/ui5-vue/src/Ui5QuickViewCard.vue'
import Ui5QuickViewPage from '../../packages/ui5-vue/src/Ui5QuickViewPage.vue'
import Ui5SliderTooltipBase from '../../packages/ui5-vue/src/Ui5SliderTooltipBase.vue'
import Ui5SlideTile from '../../packages/ui5-vue/src/Ui5SlideTile.vue'
import Ui5StandardTreeItem from '../../packages/ui5-vue/src/Ui5StandardTreeItem.vue'

afterEach(() => {
  vi.useRealTimers()
})

describe('sap.m.QuickViewBase foundation', () => {
  it('delegates pages and navigation events through its public API', async () => {
    const wrapper = mount(Ui5QuickViewBase, {
      props: {
        pages: [{ id: 'main', title: 'Main' }, { id: 'details', title: 'Details' }],
        initialPage: 'main',
      },
      slots: { page: '<h2>Page content</h2>' },
    })
    const api = wrapper.vm as unknown as Ui5QuickViewBasePublicApi
    const nav = api.getNavContainer() as Ui5NavContainerPublicApi

    expect(wrapper.text()).toContain('Page content')
    expect(nav.getCurrentPage()?.id).toBe('main')
    nav.to('details')
    await wrapper.vm.$nextTick()

    const navigate = wrapper.emitted('navigate')?.[0]?.[0] as { parameters: { fromId: string, toId: string } }
    const afterNavigate = wrapper.emitted('afterNavigate')?.[0]?.[0] as { parameters: { fromId: string, toId: string, isTopPage: boolean } }
    expect(navigate.parameters).toMatchObject({ fromId: 'main', toId: 'details' })
    expect(afterNavigate.parameters).toMatchObject({ fromId: 'main', toId: 'details', isTopPage: false })

    api.navigateBack()
    await wrapper.vm.$nextTick()
    expect(nav.getCurrentPage()?.id).toBe('main')
  })

  it('forwards navigation cancellation to the internal NavContainer', () => {
    const wrapper = mount(Ui5QuickViewBase, {
      props: { pages: [{ id: 'main' }, { id: 'details' }], initialPage: 'main' },
      attrs: { onNavigate: (event: { preventDefault: () => void }) => event.preventDefault() },
    })
    const api = wrapper.vm as unknown as Ui5QuickViewBasePublicApi
    const nav = api.getNavContainer() as Ui5NavContainerPublicApi

    nav.to('details')

    expect(nav.getCurrentPage()?.id).toBe('main')
    expect(wrapper.emitted('afterNavigate')).toBeUndefined()
  })
})

describe('sap.m.QuickViewBase rendering and focus', () => {
  it('renders only its NavContainer, navigates back on Shift+Enter and restores the stored focus', async () => {
    vi.useFakeTimers()
    const wrapper = mount(Ui5QuickViewBase, {
      props: { id: 'qvb', pages: [{ id: 'main' }, { id: 'details' }], initialPage: 'main' },
      slots: { page: '<div><header>Head</header><div><a href="#x" class="lnk">Link</a></div></div>' },
      attachTo: document.body,
    })
    const api = wrapper.vm as unknown as Ui5QuickViewBasePublicApi
    expect(wrapper.find('.sapMQuickViewBase').exists()).toBe(false)
    expect(wrapper.get('#qvb-navContainer').classes()).toContain('sapMNav')
    expect(api.getDomRef()).toBeNull()
    const mainLink = wrapper.get('.sapMNavItemActive .lnk').element as HTMLElement
    mainLink.focus()
    ;(api.getNavContainer() as Ui5NavContainerPublicApi).to('details')
    await wrapper.vm.$nextTick()
    vi.runAllTimers()
    expect(document.activeElement).toBe(wrapper.get('.sapMNavItemActive .lnk').element)
    const event = new KeyboardEvent('keydown', { key: 'Enter', shiftKey: true, cancelable: true })
    api.processKeyboard(event)
    expect(event.defaultPrevented).toBe(true)
    await wrapper.vm.$nextTick()
    vi.runAllTimers()
    expect((api.getNavContainer() as Ui5NavContainerPublicApi).getCurrentPage()?.id).toBe('main')
    expect(document.activeElement).toBe(mainLink)
    vi.useRealTimers()
    wrapper.unmount()
  })
})

describe('sap.m.QuickViewPage foundation', () => {
  it('renders page information, links and page navigation requests', async () => {
    const wrapper = mount(Ui5QuickViewPage, {
      props: {
        header: 'Supplier',
        title: 'ACME',
        description: 'Industrial materials',
        groups: [{ heading: 'Contact', elements: [
          { label: 'Email', value: 'info@example.com', type: 'email' },
          { label: 'Address', value: 'Walldorf', type: 'pageLink', pageLinkId: 'address' },
        ] }],
      },
    })

    // SAPUI5 1.153: the header is the QuickView bar title, not page content; the page renders a SimpleForm ResponsiveGridLayout.
    expect(wrapper.text()).not.toContain('Supplier')
    expect(wrapper.get('.sapUiVlt .sapMTitle').text()).toBe('ACME')
    expect(wrapper.get('.sapUiVlt .sapMText').text()).toBe('Industrial materials')
    expect(wrapper.find('.sapUiSimpleForm .sapUiFormResGrid.sapUiFormBackgrTranslucent').exists()).toBe(true)
    expect(wrapper.get('.sapUiRGLContainer.sapUiFormContainerTitle .sapUiFormTitle').text()).toBe('Contact')
    expect(wrapper.findAll('.sapUiFormElementLbl .sapMLabel').map(label => label.text())).toEqual(['Email', 'Address'])
    expect(wrapper.get('a[href="mailto:info@example.com"]').text()).toBe('info@example.com')
    await wrapper.get('a[href="#"]').trigger('click')
    expect(wrapper.emitted('navigate')?.[0]?.[0]).toMatchObject({ pageLinkId: 'address' })
  })

  it('provides chainable property and group aggregation APIs', async () => {
    const first = { heading: 'First', elements: [] }
    const second = { heading: 'Second', elements: [] }
    const wrapper = mount(Ui5QuickViewPage, { props: { groups: [first] } })
    const api = wrapper.vm as unknown as Ui5QuickViewPagePublicApi

    api.setTitle('Company')
    expect(api.getTitle()).toBe('Company')
    api.addGroup(second)
    expect(api.indexOfGroup(second)).toBe(1)
    expect(api.removeGroup(first)).toBe(first)
    expect(api.getGroups()).toEqual([second])
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain('Second')
  })
})

describe('sap.m.QuickViewCard foundation', () => {
  it('inherits page navigation and applies its scrollbar property', async () => {
    const wrapper = mount(Ui5QuickViewCard, { props: { showVerticalScrollBar: false, pages: [{ id: 'supplier' }], initialPage: 'supplier' }, slots: { page: '<p>Supplier page</p>' } })
    const api = wrapper.vm as unknown as Ui5QuickViewCardPublicApi

    expect(wrapper.attributes('aria-label')).toBe('Card')
    expect(wrapper.classes()).toContain('sapMQuickViewCardNoScroll')
    expect(wrapper.text()).toContain('Supplier page')
    expect(api.isA(['sap.m.QuickViewCard', 'sap.m.QuickViewBase'])).toBe(true)
    expect(api.getShowVerticalScrollBar()).toBe(false)
    api.setShowVerticalScrollBar(true)
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:showVerticalScrollBar')).toEqual([[true]])
    expect(api.getShowVerticalScrollBar()).toBe(true)
    expect(wrapper.classes()).not.toContain('sapMQuickViewCardNoScroll')
  })
})

describe('sap.m.QuickView foundation', () => {
  it('opens by an anchor, forwards pages and closes on Escape with focus restoration', async () => {
    const wrapper = mount(Ui5QuickView, { props: { pages: [{ id: 'supplier' }], initialPage: 'supplier' }, slots: { page: '<p>Supplier details</p>' } })
    const api = wrapper.vm as unknown as Ui5QuickViewPublicApi
    const anchor = document.createElement('button')
    document.body.append(anchor)
    const focus = vi.spyOn(anchor, 'focus')

    api.openBy(anchor)
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(api.isOpen()).toBe(true)
    expect(document.body.textContent).toContain('Supplier details')
    // SAPUI5 1.153 QuickView: each page is a transparent sap.m.Page inside the popover scroll container, with a Bar header title.
    const popover = document.body.querySelector(`#${api.getId()}`)
    expect(popover?.querySelector('.sapMPopoverWrapper > .sapMPopoverCont > .sapMPopoverScroll .sapMPage.sapMQuickViewPage')).not.toBeNull()
    expect(popover?.querySelector('.sapMQuickViewPage .sapMBar .sapMQuickViewTitle')).not.toBeNull()
    expect(document.body.querySelector(`#${api.getId()}`)?.getAttribute('aria-modal')).toBeNull()
    expect(wrapper.emitted('beforeOpen')).toHaveLength(1)
    expect(wrapper.emitted('afterOpen')).toHaveLength(1)

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    expect(api.isOpen()).toBe(false)
    expect(wrapper.emitted('beforeClose')).toHaveLength(1)
    expect(wrapper.emitted('afterClose')).toHaveLength(1)
    expect(focus).toHaveBeenCalledOnce()
    anchor.remove()
  })

  it('exposes placement and width with chainable setter events', () => {
    const wrapper = mount(Ui5QuickView)
    const api = wrapper.vm as unknown as Ui5QuickViewPublicApi

    api.setPlacement('Left').setWidth('400px')
    expect(api.getPlacement()).toBe('Left')
    expect(api.getWidth()).toBe('400px')
    expect(wrapper.emitted('update:placement')).toEqual([['Left']])
    expect(wrapper.emitted('update:width')).toEqual([['400px']])
  })
})

describe('sap.m.ActionTile foundation', () => {
  it('inherits GenericTile behavior with ActionTile defaults and metadata', async () => {
    const wrapper = mount(Ui5ActionTile, { props: { id: 'action-tile', header: 'Review invoice' } })
    const api = wrapper.vm as unknown as Ui5ActionTilePublicApi

    // ActionTileRenderer (SAPUI5 1.153): the root carries sapMAT and the GenericTile state classes, but no sapMGT.
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMAT', 'sapMGTStateLoaded', 'sapMGTScopeDisplay']))
    expect(wrapper.classes()).not.toContain('sapMGT')
    expect(wrapper.get('.sapMGTHdrTxt').text()).toBe('Review invoice')
    expect(api.getMode()).toBe('ActionMode')
    expect(api.getFrameType()).toBe('TwoByOne')
    expect(api.getMetadata().isA('sap.m.GenericTile')).toBe(true)
    api.setPriority('High').setPriorityText('High priority')
    expect(api.getPriority()).toBe('High')
    await wrapper.vm.$nextTick()
    // ActionTileRenderer (SAPUI5 1.153): priority value element and a presentation-role root.
    expect(wrapper.get('.sapMTilePriorityValue').classes()).toContain('High')
    expect(wrapper.attributes('role')).toBe('presentation')
  })
})

describe('sap.m.App foundation', () => {
  it('inherits navigation, applies its background and validates opacity setters', async () => {
    const wrapper = mount(Ui5App, {
      props: { pages: [{ id: 'home' }, { id: 'details' }], initialPage: 'home', backgroundColor: '#fafafa', backgroundOpacity: 0.6 },
      slots: { page: '<p>Application page</p>' },
    })
    const api = wrapper.vm as unknown as Ui5AppPublicApi

    expect(wrapper.classes()).toContain('sapMApp')
    expect(wrapper.text()).toContain('Application page')
    expect(wrapper.attributes('style')).toContain('background-color: rgb(250, 250, 250)')
    expect(api.isA(['sap.m.App', 'sap.m.NavContainer'])).toBe(true)
    expect(api.getCurrentPage()?.id).toBe('home')
    api.setBackgroundOpacity(0.4)
    expect(api.getBackgroundOpacity()).toBe(0.4)
    expect(api.setBackgroundOpacity(1.2).getBackgroundOpacity()).toBe(0.4)
    await wrapper.vm.$nextTick()
    expect(wrapper.emitted('update:backgroundOpacity')).toEqual([[0.4]])
  })
})

describe('sap.m.App rendering', () => {
  it('renders as the NavContainer root with BackgroundHelper classes, styles and the -BG image tag', async () => {
    const wrapper = mount(Ui5App, {
      props: { id: 'app', pages: [{ id: 'home' }], backgroundImage: 'bg.png', backgroundRepeat: true, backgroundOpacity: 0.5 },
      attrs: { class: 'custom' },
    })
    const root = wrapper.get('#app')
    expect(root.classes()).toEqual(expect.arrayContaining(['sapMNav', 'sapMApp', 'sapUiGlobalBackgroundColor', 'custom']))
    expect(root.attributes('style')).toContain('background-image: none')
    const bg = root.element.firstElementChild as HTMLElement
    expect(bg.id).toBe('app-BG')
    expect(bg.className).toBe('sapMAppBG sapUiGlobalBackgroundImage')
    expect(bg.style.backgroundRepeat).toBe('repeat')
    expect(bg.style.backgroundPosition).toBe('left top')
    expect(bg.style.opacity).toBe('0.5')
    ;(wrapper.vm as unknown as Ui5AppPublicApi).setBackgroundOpacity(1)
    await wrapper.vm.$nextTick()
    expect(bg.style.opacity).toBe('')
    const plain = mount(Ui5App, { props: { id: 'plain' } })
    expect(plain.get('#plain-BG').attributes('style')).toBeUndefined()
    expect(plain.get('#plain').attributes('style')).not.toContain('background-image')
  })
})

describe('sap.m.FacetFilterItem foundation', () => {
  it('renders text, exposes ListItemBase metadata and synchronizes count/counter setters', () => {
    const wrapper = mount(Ui5FacetFilterItem, { props: { id: 'facet-city', itemKey: 'walldorf', text: 'Walldorf', type: 'Active' } })
    const api = wrapper.vm as unknown as Ui5FacetFilterItemPublicApi

    expect(wrapper.get('.sapMFFLITitle').text()).toBe('Walldorf')
    expect(wrapper.attributes('role')).toBe('listitem')
    expect(api.isA(['sap.m.FacetFilterItem', 'sap.m.ListItemBase'])).toBe(true)
    api.setCount(7)
    expect(api.getCount()).toBe(7)
    expect(api.getCounter()).toBe(7)
    expect(api.getContentAnnouncement()).toBe('Walldorf . ')
    expect(wrapper.emitted('update:counter')?.at(-1)).toEqual([7])
  })

  it('renders an inaccessible placeholder when invisible', () => {
    const wrapper = mount(Ui5FacetFilterItem, { props: { id: 'hidden-facet', visible: false, text: 'Hidden' } })

    expect(wrapper.find('.sapUiHiddenPlaceholder').exists()).toBe(true)
    expect(wrapper.find('.sapMFFLI').exists()).toBe(false)
  })
})

describe('sap.m.StandardTreeItem foundation', () => {
  it('renders tree hierarchy, icon, accessible state and inherited list item APIs', async () => {
    const tree = { id: 'tree' }
    const wrapper = mount(Ui5StandardTreeItem, {
      props: { id: 'monitor', title: 'Monitor', icon: 'sap-icon://product', type: 'Navigation', treeContext: { tree, level: 2, deepestLevel: 2, leaf: false, expanded: false, context: { path: '/products/monitor' }, parentContext: { path: '/products' } } },
    })
    const api = wrapper.vm as unknown as Ui5StandardTreeItemPublicApi

    expect(wrapper.attributes('role')).toBe('treeitem')
    expect(wrapper.attributes('aria-level')).toBe('3')
    expect(wrapper.attributes('aria-expanded')).toBe('false')
    expect(wrapper.classes()).toContain('sapMTreeItemBaseChildren')
    expect(wrapper.get('.sapMSTI .sapMLIBContent').text()).toBe('Monitor')
    expect(wrapper.get('.sapMSTIIcon').attributes('data-sap-ui-icon-content')).toBeTruthy()
    expect(api.isA(['sap.m.StandardTreeItem', 'sap.m.TreeItemBase', 'sap.m.ListItemBase'])).toBe(true)
    expect(api.getTree()).toEqual(tree)
    expect(api.getItemNodeContext()).toEqual({ path: '/products/monitor' })
    expect(api.getLevel()).toBe(2)
    expect(api.getPadding()).toBe(2)
    expect(api.getContentAnnouncement()).toBe('Monitor')

    api.setTitle('Display')
    api.setIcon(null)
    expect(api.getTitle()).toBe('Display')
    expect(wrapper.emitted('update:title')).toEqual([['Display']])
    expect(wrapper.emitted('update:icon')).toEqual([[null]])
  })

  it('fires tree expansion requests from the expander and keyboard', async () => {
    const wrapper = mount(Ui5StandardTreeItem, { props: { title: 'Products', treeContext: { level: 0, leaf: false, expanded: false } } })

    const expander = wrapper.get('.sapMTreeItemBaseExpander')
    expect(expander.classes()).toEqual(expect.arrayContaining(['sapUiIcon', 'sapUiIconPointer', 'sapMTreeItemBaseExpander']))
    expect(expander.attributes()).toMatchObject({ 'role': 'presentation', 'aria-hidden': 'true', 'aria-label': 'Expand Node' })
    expect(expander.get('.sapUiIconTitle').attributes('title')).toBe('Expand Node')
    expect(wrapper.find('.sapMSTITitle').exists()).toBe(false)
    await wrapper.get('.sapMTreeItemBaseExpander').trigger('click')
    expect(wrapper.emitted('expanderPress')).toEqual([[true]])
    await wrapper.trigger('keydown', { key: 'ArrowRight' })
    expect(wrapper.emitted('expanderPress')).toEqual([[true], [true]])
    await wrapper.setProps({ treeContext: { level: 0, leaf: false, expanded: true } })
    await wrapper.trigger('keydown', { key: 'ArrowLeft' })
    expect(wrapper.emitted('expanderPress')?.at(-1)).toEqual([false])
  })
})

describe('sap.m.CustomTreeItem expander', () => {
  it('renders the TreeItemBase Icon expander with the localized tooltip and sapMCTI class', () => {
    const wrapper = mount(Ui5CustomTreeItem, { props: { id: 'cti', treeContext: { level: 0, leaf: false, expanded: true } } })
    expect(wrapper.classes()).toEqual(expect.arrayContaining(['sapMCTI', 'sapMTreeItemBase']))
    const expander = wrapper.get('#cti-expander')
    expect(expander.attributes('aria-label')).toBe('Collapse Node')
    expect(expander.get('.sapUiIconTitle').attributes('title')).toBe('Collapse Node')
  })
})

describe('sap.m.CustomTreeItem foundation', () => {
  it('renders custom slot content and supports content aggregation APIs', async () => {
    const one = 'First node'
    const two = 'Second node'
    const wrapper = mount(Ui5CustomTreeItem, {
      props: { id: 'custom-node', treeContext: { level: 1, deepestLevel: 2, leaf: true }, content: [one] },
    })
    const api = wrapper.vm as unknown as Ui5CustomTreeItemPublicApi

    expect(wrapper.classes()).toContain('sapMCTI')
    expect(wrapper.attributes('role')).toBe('treeitem')
    expect(wrapper.attributes('aria-level')).toBe('2')
    expect(wrapper.text()).toContain(one)
    expect(api.isA(['sap.m.CustomTreeItem', 'sap.m.TreeItemBase', 'sap.m.ListItemBase'])).toBe(true)
    expect(api.getMetadata().getDefaultAggregationName()).toBe('content')
    expect(api.getContent()).toEqual([one])
    api.addContent(two)
    expect(api.indexOfContent(two)).toBe(1)
    expect(api.removeContent(one)).toBe(one)
    expect(api.getContent()).toEqual([two])
    expect(api.getContentAnnouncement()).toBe(two)
    await wrapper.vm.$nextTick()
    expect(wrapper.text()).toContain(two)
    expect(wrapper.emitted('update:content')).toHaveLength(2)
  })

  it('renders the default slot and emits expansion requests for custom tree content', async () => {
    const wrapper = mount(Ui5CustomTreeItem, {
      props: { leaf: false, expanded: false, level: 0 },
      slots: { default: '<span>Folder with custom content</span>' },
    })

    expect(wrapper.text()).toContain('Folder with custom content')
    await wrapper.trigger('keydown', { key: 'ArrowRight' })
    expect(wrapper.emitted('expanderPress')).toEqual([[true]])
  })
})

describe('sap.m.SlideTile foundation', () => {
  it('renders SlideTileRenderer markup with wrappers, indicators, pause icon and ARIA', async () => {
    vi.useFakeTimers()
    const wrapper = mount(Ui5SlideTile, { props: { id: 'st', tiles: [{ id: 'tile-a', header: 'A' }, { id: 'tile-b', header: 'B' }] } })
    await wrapper.vm.$nextTick()
    await wrapper.vm.$nextTick()
    const root = wrapper.get('#st')
    expect(root.classes()).toEqual(expect.arrayContaining(['sapMST', 'sapMSTScopeDisplay', 'sapMSTPauseIcon', 'sapMSTIndicatorVisible', 'OneByOne']))
    expect(root.attributes()).toMatchObject({ 'tabindex': '0', 'role': 'application', 'aria-roledescription': 'Slide Tile', 'aria-describedby': 'st-ariaText' })
    expect(wrapper.findAll('.sapMSTOverflowHidden > .sapMSTWrapper').map(item => item.attributes('id'))).toEqual(['st-wrapper-0', 'st-wrapper-1'])
    expect(wrapper.get('#st-wrapper-0').attributes('style')).toContain('left: 0rem')
    expect(wrapper.get('#st-tileIndicator-0').classes()).toContain('sapMSTActive')
    expect(wrapper.get('#st-tileIndicator-0').attributes('title')).toBe('Go to slide')
    expect(wrapper.get('.sapMSTIconClickTapArea').attributes('title')).toBe('Pause')
    expect(wrapper.get('#st-ariaText').text()).toContain('1 of 2 scrolling.')
    expect(wrapper.get('#st-wrapper-0 .sapMGT').attributes('role')).toBeUndefined()
    wrapper.unmount()
    vi.useRealTimers()
  })

  it('advances after displayTime, toggles sliding with space and scrolls with B/F while paused', async () => {
    vi.useFakeTimers()
    const wrapper = mount(Ui5SlideTile, { props: { id: 'st2', displayTime: 1000, transitionTime: 100, tiles: [{ id: 'one', header: 'One' }, { id: 'two', header: 'Two' }, { id: 'three', header: 'Three' }] } })
    const api = wrapper.vm as unknown as Ui5SlideTilePublicApi
    await wrapper.vm.$nextTick()
    await vi.advanceTimersByTimeAsync(1000)
    expect(api.getCurrentTileIndex()).toBe(1)
    await vi.advanceTimersByTimeAsync(100)
    await wrapper.trigger('keyup', { key: ' ' })
    expect(wrapper.classes()).not.toContain('sapMSTPauseIcon')
    expect(wrapper.get('.sapMSTIconClickTapArea').attributes('title')).toBe('Play')
    await wrapper.trigger('keyup', { key: 'f' })
    expect(api.getCurrentTileIndex()).toBe(2)
    await vi.advanceTimersByTimeAsync(5000)
    expect(api.getCurrentTileIndex()).toBe(2)
    await wrapper.trigger('keyup', { key: 'b' })
    expect(api.getCurrentTileIndex()).toBe(1)
    expect(api.addTile({ id: 'four', header: 'Four' }).getTiles()).toHaveLength(4)
    expect(api.removeTile(3)?.id).toBe('four')
    wrapper.unmount()
    vi.useRealTimers()
  })

  it('starts no slide cycle when unmounted before the first render tick (SlideTile#exit)', async () => {
    vi.useFakeTimers()
    try {
      const wrapper = mount(Ui5SlideTile, { props: { id: 'st-exit', displayTime: 1000, transitionTime: 100, tiles: [{ id: 'one', header: 'One' }, { id: 'two', header: 'Two' }] } })
      wrapper.unmount()
      await vi.advanceTimersByTimeAsync(0)
      expect(vi.getTimerCount()).toBe(0)
      await vi.advanceTimersByTimeAsync(5000)
      expect(vi.getTimerCount()).toBe(0)
    }
    finally {
      vi.useRealTimers()
    }
  })

  it('renders the actions scope remove and more buttons and fires press with the Remove action', async () => {
    const wrapper = mount(Ui5SlideTile, { props: { id: 'st3', scope: 'Actions', tiles: [{ id: 'x', header: 'X' }] } })
    await wrapper.vm.$nextTick()
    expect(wrapper.find('#st3-action-remove').exists()).toBe(true)
    expect(wrapper.find('#st3-action-more').exists()).toBe(true)
    expect(wrapper.find('.sapMSTBulleted').exists()).toBe(false)
    expect(wrapper.get('#st3-wrapper-0 .sapMGT').classes()).toContain('sapMGTScopeActions')
    await wrapper.trigger('keyup', { key: 'Delete' })
    const event = wrapper.emitted('press')?.at(-1)?.[0] as { parameters: { scope: string, action: string } }
    expect(event.parameters).toMatchObject({ scope: 'Actions', action: 'Remove' })
  })
})

describe('sap.m.SliderTooltipBase foundation', () => {
  it('updates its value model and calls the slider value hook', () => {
    const wrapper = mount(Ui5SliderTooltipBase, { props: { modelValue: 12 } })
    const api = wrapper.vm as unknown as Ui5SliderTooltipBasePublicApi

    expect(api.getValue()).toBe(12)
    api.setValue(25)
    expect(api.getValue()).toBe(25)
    expect(wrapper.emitted('update:modelValue')).toEqual([[25]])
    expect(wrapper.emitted('sliderValueChanged')).toEqual([[25]])
    expect(wrapper.attributes('class')).toBeUndefined()
  })
})
