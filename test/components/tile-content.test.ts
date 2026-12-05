import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import { defineComponent, h, nextTick, provide } from 'vue'
import Ui5FeedContent from '../../packages/ui5-vue/src/Ui5FeedContent.vue'
import Ui5Text from '../../packages/ui5-vue/src/Ui5Text.vue'
import { ui5TileContentParentContextKey } from '../../packages/ui5-vue/src/ui5TileContent'
import Ui5TileContent from '../../packages/ui5-vue/src/Ui5TileContent.vue'

describe('sap.m.TileContent', () => {
  it('supports inherited Control visibility and SAP hidden placeholder rendering', async () => {
    const wrapper = mount(Ui5TileContent, { props: { id: 'visibility-tile-content', visible: false } })

    expect(wrapper.vm.getVisible()).toBe(false)
    expect(wrapper.vm.getProperty('visible')).toBe(false)
    expect(wrapper.get('.sapUiHiddenPlaceholder').attributes('data-sap-ui')).toBe('sap-ui-invisible-visibility-tile-content')
    expect(wrapper.findAll('.sapMTileCnt')).toHaveLength(0)
    expect(wrapper.vm.getDomRef()).toBeNull()

    wrapper.vm.setVisible(true)
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('.sapMTileCnt')).toHaveLength(1)
    expect(wrapper.vm.getVisible()).toBe(true)
    expect(wrapper.emitted('update:visible')).toEqual([[true]])

    wrapper.vm.setProperty('visible', false)
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('.sapMTileCnt')).toHaveLength(0)
    expect(wrapper.emitted('update:visible')).toEqual([[true], [false]])
  })

  it('renders the tile wrapper, default content aggregation, and footer', () => {
    const wrapper = mount(Ui5TileContent, {
      props: { id: 'sales-tile-content', footer: 'Sales', unit: 'EUR', frameType: 'OneByOne' },
      slots: { default: () => h(Ui5Text, { text: 'Revenue' }) },
    })
    expect(wrapper.classes()).toContain('sapMTileCnt')
    expect(wrapper.classes()).toContain('sapMFrameTypeOneByOne')
    expect(wrapper.find('.sapMTileCntContent .sapMText').text()).toBe('Revenue')
    expect(wrapper.find('.sapMTileCntFtrTxt').text()).toBe('EUR, Sales')
    expect(wrapper.vm.getMetadata().getName()).toBe('sap.m.TileContent')
    expect(wrapper.vm.getMetadata().getDefaultAggregationName()).toBe('content')
  })

  it('updates SAP properties and derives tile alternate text', async () => {
    const wrapper = mount(Ui5TileContent, { props: { footer: 'Sales', unit: 'EUR', priority: 'High', priorityText: 'Urgent' } })
    wrapper.vm.setFooter('Revenue')
    wrapper.vm.setFooterColor('Good')
    wrapper.vm.setState('Disabled')
    await wrapper.vm.$nextTick()
    expect(wrapper.vm.getFooter()).toBe('Revenue')
    expect(wrapper.vm.getFooterColor()).toBe('Good')
    expect(wrapper.vm.getProperty('state')).toBe('Disabled')
    expect(wrapper.classes()).toContain('sapMTileCntDisabled')
    expect(wrapper.vm.getAltText()).toBe('Urgent\nEUR\nRevenue')
  })

  it('renders SAP loading placeholders and supports content/footer render toggles', async () => {
    const wrapper = mount(Ui5TileContent, { props: { state: 'Loading', frameType: 'TwoByHalf' }, slots: { default: 'content' } })
    expect(wrapper.findAll('.sapMTileCntContentShimmerPlaceholderWithDescription')).toHaveLength(1)
    expect(wrapper.findAll('.sapMTileCntContentShimmerPlaceholderItemBox')).toHaveLength(0)
    wrapper.vm.setState('Loaded')
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('.sapMTileCntContent')).toHaveLength(1)
    wrapper.vm.setRenderContent(false)
    wrapper.vm.setRenderFooter(false)
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('.sapMTileCntContent')).toHaveLength(0)
    expect(wrapper.findAll('.sapMTileCntFtrTxt')).toHaveLength(0)
  })

  it('supports the default aggregation through a slot and SAP-style aggregation methods', async () => {
    const wrapper = mount(Ui5TileContent, {
      slots: { default: () => h(Ui5Text, { text: 'Slot content' }) },
    })
    expect(wrapper.find('.sapMText').text()).toBe('Slot content')
    const slotContent = wrapper.vm.getContent() as { getText: () => string }
    expect(slotContent.getText()).toBe('Slot content')

    wrapper.vm.setAggregation('content', h(Ui5Text, { text: 'Managed content' }))
    await wrapper.vm.$nextTick()
    expect(wrapper.find('.sapMText').text()).toBe('Managed content')
    expect(wrapper.vm.getAggregation('content')).toBe(wrapper.vm.getContent())
    expect(wrapper.emitted('update:content')).toHaveLength(1)
    expect((wrapper.vm.getContent() as { getText: () => string }).getText()).toBe('Managed content')

    wrapper.vm.destroyAggregation('content')
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('.sapMText')).toHaveLength(0)
    expect(wrapper.vm.getContent()).toBeNull()
  })

  it('combines child alt text with priority, unit, and footer text in SAP order', () => {
    const wrapper = mount(Ui5TileContent, {
      props: { priority: 'High', priorityText: 'Urgent', unit: 'EUR', footer: 'Sales' },
      slots: { default: () => h(Ui5FeedContent, { contentText: 'Revenue', subheader: 'Q4', value: '125' }) },
    })
    expect(wrapper.vm.getAltText()).toBe('Urgent\nRevenue\nQ4\n125\nEUR\nSales')
  })

  it('uses a child alt-text method as authoritative and ignores invisible content', () => {
    const ChildContent = defineComponent({
      props: { visible: { type: Boolean, default: true }, altText: { type: String, default: '' } },
      setup(childProps, { expose }) {
        expose({
          getVisible: () => childProps.visible,
          getAltText: () => childProps.altText,
          getTooltip_AsString: () => 'Tooltip fallback must not be used',
          getText: () => 'Action text must not be used',
        })
        return () => h('span', 'child')
      },
    })
    const wrapper = mount(Ui5TileContent, {
      props: { unit: 'EUR' },
      slots: { default: () => h(ChildContent, { altText: '' }) },
    })
    expect(wrapper.vm.getAltText()).toBe('EUR')

    const hiddenWrapper = mount(Ui5TileContent, {
      props: { unit: 'EUR' },
      slots: { default: () => h(ChildContent, { visible: false, altText: 'Hidden content' }) },
    })
    expect(hiddenWrapper.vm.getAltText()).toBe('EUR')
  })

  it('renders the ActionMode priority container and constrains Text to one line', async () => {
    const ActionTileContext = defineComponent({
      setup() {
        provide(ui5TileContentParentContextKey, { mode: 'ActionMode', frameType: 'TwoByOne' })
        return () => h(Ui5TileContent, { priority: 'High', priorityText: 'Critical', frameType: 'Auto', unit: 'EUR', footer: 'Sales' }, {
          default: () => h(Ui5Text, { text: 'Revenue increased by 8.3%' }),
        })
      },
    })
    const wrapper = mount(ActionTileContext)
    await nextTick()
    expect(wrapper.findAll('.sapMTileContainer')).toHaveLength(1)
    expect(wrapper.find('.sapMTilePriority.High .sapMTilePriorityValue').text()).toBe('Critical')
    expect(wrapper.findComponent(Ui5Text).props('maxLines')).toBe(1)
    expect(wrapper.find('.sapMTileCnt').attributes('title')).toBe('Critical\nRevenue increased by 8.3%\nEUR\nSales')
  })

  it('supports inherited layoutData aggregation access and lifecycle', () => {
    const destroyed: string[] = []
    const layoutData = { width: '25%', destroy: () => destroyed.push('layoutData') }
    const wrapper = mount(Ui5TileContent)
    const api = wrapper.vm as unknown as { getLayoutData: () => unknown, setLayoutData: (value: unknown) => unknown, getAggregation: (name: string) => unknown, setAggregation: (name: string, value: unknown) => unknown, removeAggregation: (name: string) => unknown, destroyLayoutData: () => { getId: () => string }, getId: () => string }

    expect(api.getAggregation('layoutData')).toBeNull()
    api.setAggregation('layoutData', layoutData)
    expect(api.getLayoutData()).toBe(layoutData)
    expect(api.getAggregation('layoutData')).toBe(layoutData)
    expect(wrapper.emitted('update:layoutData')).toEqual([[layoutData]])
    expect(api.removeAggregation('layoutData')).toBe(layoutData)
    api.setLayoutData(layoutData)
    expect(api.destroyLayoutData().getId()).toBe(api.getId())
    expect(api.getLayoutData()).toBeNull()
    expect(destroyed).toEqual(['layoutData'])
  })
})
