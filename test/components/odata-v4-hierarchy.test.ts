import { flushPromises, mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import Ui5GridTable from '../../packages/ui5-vue/src/Ui5GridTable.vue'
import { createWarehouseHierarchyFixture } from '../../src/samples/odataV4HierarchyFixture'

it('uses V4 metadata for a grid hierarchy, retries child errors and follows server continuation links', async () => {
  const calls: URL[] = []
  const plugin = createWarehouseHierarchyFixture({ onRead: url => calls.push(url), failFirstChild: true })
  const wrapper = mount(Ui5GridTable, {
    attachTo: document.body,
    props: {
      rows: [{ ID: 'flat', Name: 'Flat fallback' }],
      rowKey: 'ID',
      rowMode: { type: 'Fixed', rowCount: 4 },
      columnDefinitions: [{ property: 'Name', label: 'Location' }],
      plugins: [plugin],
    },
  })
  const button = (label: string) => wrapper.findAll('button').find(button => button.text() === label)!
  try {
    await vi.waitFor(() => expect(wrapper.text()).toContain('Central warehouse'))
    expect(wrapper.find('[role="treegrid"]').exists()).toBe(true)
    expect(wrapper.text()).not.toContain('Flat fallback')
    expect(calls.find(url => url.searchParams.has('$apply'))?.searchParams.get('$apply')).toBe('com.sap.vocabularies.Hierarchy.v1.TopLevels(HierarchyNodes=$root/Nodes,HierarchyQualifier=\'Org\',NodeProperty=\'ID\',Levels=1)')
    expect(calls.find(url => url.searchParams.has('$apply'))?.searchParams.get('$select')).toBe('Name,ID,State')
    const root = wrapper.get('td.sapUiTableDataCell[data-ui5-row-index="0"]')
    await root.trigger('keydown', { key: 'ArrowRight' })
    await vi.waitFor(() => expect(wrapper.get('[role="alert"]').text()).toContain('Could not load warehouse aisles.'))
    expect(calls.at(-1)?.searchParams.get('$apply')).toBe('descendants($root/Nodes,Org,ID,filter(ID eq \'central\'),1)')
    await button('Retry loading Central warehouse').trigger('click')
    await vi.waitFor(() => expect(wrapper.text()).toContain('Aisle A'))
    expect(wrapper.emitted('hierarchyToggle')?.[0]?.[0]).toMatchObject({ key: 'central', expanded: true })
    await button('Load more rows').trigger('click')
    await vi.waitFor(() => expect(wrapper.text()).toContain('West warehouse'))
    expect(calls.at(-1)?.searchParams.get('$skiptoken')).toBe('root-2')
    plugin.setEnabled(false)
    await flushPromises()
    expect(wrapper.find('[role="treegrid"]').exists()).toBe(false)
    expect(wrapper.text()).toContain('Flat fallback')
  }
  finally {
    wrapper.unmount()
  }
})
