import type { Ui5SplitContainerPublicApi } from '../../packages/ui5-vue/src/ui5SplitContainer'
import { mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { nextTick } from 'vue'
import Ui5Page from '../../packages/ui5-vue/src/Ui5Page.vue'
import Ui5SplitContainer from '../../packages/ui5-vue/src/Ui5SplitContainer.vue'
import { visibleText } from '../helpers/visibleText'

describe('ui5SplitContainer', () => {
  it('exposes SAP identity and independent master and detail page stacks', async () => {
    const wrapper = mount(Ui5SplitContainer, {
      props: {
        id: 'split-test',
        masterPages: [{ id: 'master-home', title: 'Master home' }],
        detailPages: [{ id: 'detail-home', title: 'Detail home' }],
      },
    })
    await nextTick()
    const api = wrapper.vm as unknown as Ui5SplitContainerPublicApi

    expect(api.getMetadata().getName()).toBe('sap.m.SplitContainer')
    expect(api.isA(['sap.m.SplitContainer', 'sap.ui.core.Control'])).toBe(true)
    expect(api.getMasterPages().map(page => page.id)).toEqual(['master-home'])
    expect(api.getDetailPages().map(page => page.id)).toEqual(['detail-home'])
    expect(api.getCurrentPage(true)?.id).toBe('master-home')
    expect(api.getCurrentPage()?.id).toBe('detail-home')
    expect(wrapper.find('.sapMSplitContainerMaster').exists()).toBe(true)
    expect(wrapper.find('.sapMSplitContainerDetail').exists()).toBe(true)
  })

  it('supports aggregation mutation and routes common navigation methods', async () => {
    const wrapper = mount(Ui5SplitContainer, {
      props: {
        masterPages: [{ id: 'master-home' }, { id: 'master-next' }],
        detailPages: [{ id: 'detail-home' }, { id: 'detail-next' }, { id: 'detail-inserted-previous' }],
      },
    })
    await nextTick()
    const api = wrapper.vm as unknown as Ui5SplitContainerPublicApi

    api.to('detail-next')
    expect(api.getCurrentDetailPage()?.id).toBe('detail-next')
    api.insertPreviousPage('detail-inserted-previous')
    api.backDetail()
    expect(api.getCurrentDetailPage()?.id).toBe('detail-inserted-previous')
    api.backDetail()
    expect(api.getCurrentDetailPage()?.id).toBe('detail-home')
    api.toMaster('master-next')
    expect(api.getCurrentMasterPage()?.id).toBe('master-next')
    api.backMasterToPage('master-home')
    expect(api.getCurrentMasterPage()?.id).toBe('master-home')

    api.addMasterPage({ id: 'master-added' })
    api.addPage({ id: 'detail-added' })
    api.insertDetailPage({ id: 'detail-inserted' }, 1)
    await nextTick()
    expect(api.indexOfMasterPage('master-added')).toBe(2)
    expect(api.indexOfDetailPage('detail-inserted')).toBe(1)
    expect(api.indexOfDetailPage('detail-added')).toBe(4)
    expect(api.removeDetailPage('detail-inserted')?.id).toBe('detail-inserted')
    expect(api.removeAllMasterPages().map(page => page.id)).toEqual(['master-home', 'master-next', 'master-added'])
  })

  it('updates mode and background opacity through its fluent API', async () => {
    const wrapper = mount(Ui5SplitContainer)
    const api = wrapper.vm as unknown as Ui5SplitContainerPublicApi

    expect(api.getDefaultTransitionNameDetail()).toBe('slide')
    api.setDefaultTransitionNameDetail('fade')
    api.setMasterButtonText('Browse')
    api.setMasterButtonTooltip('Open master')
    api.setBackgroundColor('#f5f5f5')
    api.setBackgroundImage('/background.png')
    api.setBackgroundRepeat(true)
    api.setWidth('40rem')
    api.setHeight('24rem')
    await nextTick()
    expect(api.getDefaultTransitionNameDetail()).toBe('fade')
    expect(api.getMasterButtonText()).toBe('Browse')
    expect(api.getMasterButtonTooltip()).toBe('Open master')
    expect(api.getBackgroundColor()).toBe('#f5f5f5')
    expect(api.getBackgroundImage()).toBe('/background.png')
    expect(api.getBackgroundRepeat()).toBe(true)
    expect(api.getWidth()).toBe('40rem')
    expect(api.getHeight()).toBe('24rem')
    expect(wrapper.emitted('update:masterButtonText')).toEqual([['Browse']])
    expect(wrapper.attributes('style')).toContain('width: 40rem')

    expect(api.setMode('HideMode').getMode()).toBe('HideMode')
    expect(api.getMode()).toBe('HideMode')
    expect(api.isMasterShown()).toBe(false)
    api.showMaster()
    expect(api.isMasterShown()).toBe(true)
    await nextTick()
    expect(wrapper.emitted('afterMasterOpen')).toHaveLength(1)
    api.hideMaster()
    expect(api.isMasterShown()).toBe(false)
    await nextTick()
    expect(wrapper.emitted('afterMasterClose')).toHaveLength(1)
    api.setBackgroundOpacity(0.4)
    expect(api.getBackgroundOpacity()).toBe(0.4)
    api.setBackgroundOpacity(2)
    expect(api.getBackgroundOpacity()).toBe(0.4)
    // SplitContainerRenderer has no background rendering; only SplitAppRenderer adds it.
    expect(wrapper.find('.sapMSplitContainerBG').exists()).toBe(false)
    await wrapper.setProps({ masterButtonText: 'Updated from binding' })
    expect(api.getMasterButtonText()).toBe('Updated from binding')
    expect(api.getProperty('backgroundOpacity')).toBe(0.4)
  })
})

describe('sap.m.SplitContainer SAPUI5 1.153 rendering', () => {
  function mockMedia(portrait: boolean, phone = false) {
    window.matchMedia = vi.fn().mockImplementation((query: string) => ({
      matches: query.includes('orientation: portrait') ? portrait : query.includes('max-width: 599px') ? phone : false,
      media: query,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
    }))
  }
  const pages = {
    masterPages: [{ id: 'master-home', title: 'Products' }],
    detailPages: [{ id: 'detail-home', title: 'Select a product' }, { id: 'detail-product', title: 'Product details' }],
    initialMaster: 'master-home',
    initialDetail: 'detail-home',
  }
  const slots = {
    masterPage: '<template #masterPage="{ page }"><Ui5Page :id="page.id" :title="page.title" /></template>',
    detailPage: '<template #detailPage="{ page }"><Ui5Page :id="page.id" :title="page.title" /></template>',
  }
  function mountSplit(props: Record<string, unknown> = {}) {
    return mount({
      components: { Ui5SplitContainer, Ui5Page },
      setup: () => ({ props: { id: 'sc', ...pages, ...props } }),
      template: `<Ui5SplitContainer v-bind="props">${slots.masterPage}${slots.detailPage}</Ui5SplitContainer>`,
    }, { attachTo: document.body })
  }
  afterEach(() => {
    document.body.innerHTML = ''
  })

  it('shows the master next to the detail in landscape ShowHide without a master button', async () => {
    mockMedia(false)
    const wrapper = mountSplit()
    await nextTick()
    expect(wrapper.get('#sc').classes()).toEqual(['sapMSplitContainer', 'sapMSplitContainerShowHide'])
    expect(wrapper.get('#sc-Master').classes()).toEqual(expect.arrayContaining(['sapMNav', 'sapMSplitContainerMaster', 'sapMSplitContainerMasterVisible']))
    expect(wrapper.get('#sc-Detail').classes()).toEqual(expect.arrayContaining(['sapMNav', 'sapMSplitContainerDetail']))
    expect(wrapper.find('#sc-MasterBtn').exists()).toBe(false)
  })

  it('hides the master in portrait and puts the Navigation button into the current detail page header', async () => {
    mockMedia(true)
    const wrapper = mountSplit()
    await nextTick()
    expect(wrapper.get('#sc').classes()).toEqual(['sapMSplitContainer', 'sapMSplitContainerPortrait', 'sapMSplitContainerShowHide'])
    expect(wrapper.get('#sc-Master').classes()).toEqual(expect.arrayContaining(['sapMSplitContainerMasterHidden', 'sapMSplitContainerNoTransition']))
    const button = wrapper.get('#detail-home .sapMPageHeader .sapMBarLeft #sc-MasterBtn.sapMSplitContainerMasterBtn')
    expect(visibleText(button)).toBe('Navigation')
    expect(button.attributes('title')).toBe('Show Products')
    expect(wrapper.find('#master-home #sc-MasterBtn').exists()).toBe(false)

    await button.trigger('click')
    expect(wrapper.get('#sc-Master').classes()).toContain('sapMSplitContainerMasterVisible')
    expect(wrapper.get('#sc-Master').classes()).not.toContain('sapMSplitContainerNoTransition')
    expect(wrapper.find('#sc-MasterBtn').exists()).toBe(false)
    // A press in the detail area closes the overlaid master again.
    await wrapper.get('#detail-home').trigger('click')
    expect(wrapper.get('#sc-Master').classes()).toContain('sapMSplitContainerMasterHidden')
    expect(wrapper.find('#sc-MasterBtn').exists()).toBe(true)
  })

  it('uses masterButtonText/Tooltip and skips pages that show a Back nav button', async () => {
    mockMedia(true)
    const wrapper = mount({
      components: { Ui5SplitContainer, Ui5Page },
      setup: () => ({ props: { id: 'sc', ...pages, masterButtonText: 'Menu', masterButtonTooltip: 'Open menu' } }),
      template: `<Ui5SplitContainer v-bind="props">${slots.masterPage}<template #detailPage="{ page }"><Ui5Page :id="page.id" :title="page.title" :show-nav-button="page.id === 'detail-product'" /></template></Ui5SplitContainer>`,
    }, { attachTo: document.body })
    await nextTick()
    expect(visibleText(wrapper.get('#sc-MasterBtn'))).toBe('Menu')
    expect(wrapper.get('#sc-MasterBtn').attributes('title')).toBe('Open menu')
    const api = wrapper.findComponent(Ui5SplitContainer).vm as unknown as Ui5SplitContainerPublicApi
    api.toDetail('detail-product', 'show')
    await nextTick()
    await nextTick()
    expect(wrapper.find('#detail-product #sc-MasterBtn').exists()).toBe(false)
  })

  it('keeps the master button for HideMode in landscape and mirrors the portrait StretchCompress classes', async () => {
    mockMedia(false)
    const hide = mountSplit({ mode: 'HideMode' })
    await nextTick()
    expect(hide.get('#sc').classes()).toContain('sapMSplitContainerHideMode')
    expect(hide.find('#detail-home #sc-MasterBtn').exists()).toBe(true)
    hide.unmount()

    mockMedia(true)
    const stretch = mountSplit({ mode: 'StretchCompressMode' })
    await nextTick()
    expect(stretch.get('#sc').classes()).toEqual(['sapMSplitContainer', 'sapMSplitContainerPortrait', 'sapMSplitContainerStretchCompress'])
    expect(stretch.get('#sc-Master').classes()).toContain('sapMSplitContainerMasterHidden')
    expect(stretch.find('#sc-MasterBtn').exists()).toBe(false)
  })

  it('renders a single master NavContainer holding the detail pages on a phone', async () => {
    mockMedia(true, true)
    const wrapper = mountSplit()
    await nextTick()
    expect(wrapper.get('#sc').classes()).toEqual(['sapMSplitContainer'])
    expect(wrapper.get('#sc-Master').classes()).toContain('sapMSplitContainerMobile')
    expect(wrapper.find('#sc-Detail').exists()).toBe(false)
    const api = wrapper.findComponent(Ui5SplitContainer).vm as unknown as Ui5SplitContainerPublicApi
    api.toDetail('detail-product', 'show')
    await nextTick()
    await nextTick()
    expect(api.getMasterNavContainer()?.getCurrentPage()?.id).toBe('detail-product')
  })

  it('shows the master in the -Popover in portrait PopoverMode, anchored at the master button that toggles it', async () => {
    mockMedia(true)
    const wrapper = mountSplit({ mode: 'PopoverMode' })
    await nextTick()
    expect(wrapper.get('#sc').classes()).toEqual(['sapMSplitContainer', 'sapMSplitContainerPortrait', 'sapMSplitContainerPopover'])
    // Only the detail is laid out in the container; the master waits hidden for the Popover.
    expect(wrapper.get('#sc-Master').attributes('style')).toContain('display: none')
    const button = wrapper.get('#detail-home #sc-MasterBtn')
    await button.trigger('click')
    for (let attempt = 0; attempt < 5; attempt++) {
      await nextTick()
      await new Promise(resolve => setTimeout(resolve, 20))
    }
    const popover = document.querySelector<HTMLElement>('#sc-Popover')!
    expect(popover.classList).toContain('sapMSplitContainerPopover')
    expect(popover.querySelector('#sc-Master.sapMSplitContainerMasterHidden')).not.toBeNull()
    expect(popover.querySelector('#master-home')).not.toBeNull()
    // The button stays in the detail header and closes the Popover again.
    await wrapper.get('#sc-MasterBtn').trigger('click')
    await nextTick()
    const api = wrapper.findComponent(Ui5SplitContainer).vm as unknown as Ui5SplitContainerPublicApi
    expect(api.isMasterShown()).toBe(false)
  })
})
