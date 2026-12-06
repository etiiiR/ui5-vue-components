import type { ODataContext } from '@ui5-vue/odata/model'
import type { Ui5FioriObjectSection, Ui5FioriObjectSectionTransform } from '../../packages/ui5-vue/src/ui5FioriFloorplans'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h } from 'vue'
import Ui5FioriAnalyticalListPage from '../../packages/ui5-vue/src/Ui5FioriAnalyticalListPage.vue'
import Ui5FioriListReport from '../../packages/ui5-vue/src/Ui5FioriListReport.vue'
import Ui5FioriObjectPage from '../../packages/ui5-vue/src/Ui5FioriObjectPage.vue'
import Ui5MacroTable from '../../packages/ui5-vue/src/Ui5MacroTable.vue'
import { createODataV2InventoryFixture } from '../../src/samples/odataV2InventoryFixture'
import { createODataV2SalesAnalyticalFixture } from '../../src/samples/odataV2SalesAnalyticalFixture'

describe('oData V2 floorplans', () => {
  it('shares submitted filters between the macros and the paged analytical chart', async () => {
    const requests: URL[] = []
    const model = createODataV2SalesAnalyticalFixture(url => requests.push(url), 2)
    const metadata = { version: 2, model, path: '/Sales' } as const
    const wrapper = mount(Ui5FioriAnalyticalListPage, {
      props: { title: 'Sales', metadata, model, basicSearch: true, table: { listParameters: { $filter: 'Channel eq \'Online\'' } } },
      slots: {
        chart: ({ points, select }) => h('div', { class: 'chart' }, points.map((point: { category: unknown, value: number, unit?: string }) => h('button', {
          onClick: () => select(point.category),
        }, `${point.category} ${point.value} ${point.unit}`))),
      },
    })
    const salesReads = () => requests.filter(url => url.pathname.endsWith('/Sales'))
    const chartReads = () => salesReads().filter(url => url.searchParams.get('$select') === 'Region,Revenue,Currency')
    const go = () => wrapper.findAll('button').find(button => button.text() === 'Go')!.trigger('click')
    try {
      await flushPromises()
      expect(salesReads()).toHaveLength(0)
      await go()
      await vi.waitFor(() => expect(wrapper.get('.chart').text()).toContain('East 120 USD'))
      expect(chartReads().some(url => url.searchParams.has('$skiptoken'))).toBe(true)
      expect(salesReads().every(url => !url.searchParams.has('$apply'))).toBe(true)
      expect(salesReads().every(url => url.searchParams.get('$filter')?.includes('Channel eq \'Online\''))).toBe(true)

      await wrapper.get('.chart button').trigger('click')
      expect(chartReads().at(-1)?.searchParams.get('$filter')).not.toContain('Region eq')
      await go()
      await vi.waitFor(() => expect(chartReads().at(-1)?.searchParams.get('$filter')).toContain('Region eq \'North\''))
      await vi.waitFor(() => expect(salesReads().filter(url => !url.searchParams.has('$select')).at(-1)?.searchParams.get('$filter')).toContain('Region eq \'North\''))

      const search = wrapper.get('input[type="search"]')
      await search.setValue('Online')
      await go()
      await vi.waitFor(() => expect(chartReads().at(-1)?.searchParams.get('search')).toBe('Online'))
      await vi.waitFor(() => expect(salesReads().filter(url => !url.searchParams.has('$select')).at(-1)?.searchParams.get('search')).toBe('Online'))
      expect(salesReads().some(url => url.searchParams.has('$search'))).toBe(false)

      await search.setValue('')
      await go()
      await vi.waitFor(() => expect(chartReads().at(-1)?.searchParams.has('search')).toBe(false))
      await vi.waitFor(() => expect(salesReads().filter(url => !url.searchParams.has('$select')).at(-1)?.searchParams.has('search')).toBe(false))
    }
    finally {
      wrapper.unmount()
    }
  })

  it('uses a PresentationVariant chart and disables the table in chart mode', async () => {
    const requests: URL[] = []
    const model = createODataV2SalesAnalyticalFixture(url => requests.push(url))
    const metadata = { version: 2, model, path: '/Sales', term: 'PresentationVariant', qualifier: 'Channel' } as const
    const wrapper = mount(Ui5FioriAnalyticalListPage, {
      props: { title: 'Sales', metadata, model, viewMode: 'chart', liveMode: true },
    })
    try {
      await vi.waitFor(() => expect(wrapper.text()).toContain('Units by channel'))
      const reads = requests.filter(url => url.pathname.endsWith('/Sales'))
      expect(reads.map(url => url.searchParams.get('$select'))).toEqual(['Channel,Units'])
      expect(wrapper.findComponent(Ui5MacroTable).isVisible()).toBe(false)
      await wrapper.setProps({ chart: { path: '/Sales', dimension: 'Channel', measure: { path: 'Missing' }, title: 'Invalid' } })
      await vi.waitFor(() => expect(wrapper.emitted('error')?.at(-1)?.[0]).toMatchObject({ message: expect.stringContaining('one dimension and one measure') }))
      expect(wrapper.findComponent(Ui5MacroTable).exists()).toBe(true)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('opens a V2 Object Page from the list and forwards navigation from its generated child table', async () => {
    const model = createODataV2InventoryFixture()
    const metadata = { version: 2, model, path: '/Products' } as const
    const onOpen = vi.fn<(context: ODataContext) => void>()
    const list = mount(Ui5FioriListReport, {
      props: { title: 'Inventory', model, metadata, liveMode: true, table: { renderer: 'grid', navigationProperty: 'Name' }, onOpen },
    })
    let closeDetail: (() => void) | undefined
    try {
      await vi.waitFor(() => expect(list.findAll('[role="link"], a').some(link => link.text() === 'Wooden pallet')).toBe(true))
      await list.findAll('[role="link"], a').find(link => link.text() === 'Wooden pallet')!.trigger('click')
      const context = onOpen.mock.calls[0]?.[0]
      expect(context?.getPath()).toBe('/Products(1)')
      const transformSections: Ui5FioriObjectSectionTransform = sections => sections.map(section => section.key === 'Tags' ? { ...section, table: { renderer: 'grid', navigationProperty: 'Label' } } : section)
      const onTableOpen = vi.fn<(context: ODataContext, section: Ui5FioriObjectSection) => void>()
      const detail = mount(Ui5FioriObjectPage, {
        props: { context, metadata, model, transformSections, sectionNavigation: 'anchors', onTableOpen },
        slots: { 'section-General': ({ context }) => h('output', { class: 'custom-header' }, context?.getProperty('Name')) },
      })
      closeDetail = () => detail.unmount()
      await vi.waitFor(() => expect(detail.get('.custom-header').text()).toBe('Wooden pallet'))
      await vi.waitFor(() => expect(detail.findAll('[role="link"], a').some(link => link.text() === 'Packaging')).toBe(true))
      await detail.findAll('[role="link"], a').find(link => link.text() === 'Packaging')!.trigger('click')
      const opened = onTableOpen.mock.calls[0]
      expect(opened?.[0]?.getProperty('Code')).toBe('PK')
      expect(opened?.[1]?.key).toBe('Tags')
    }
    finally {
      closeDetail?.()
      list.unmount()
    }
  })
})
