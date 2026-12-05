import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import Ui5TreeTable from '../../packages/ui5-vue/src/Ui5TreeTable.vue'
import { createTreeTableSampleSource } from '../../src/samples/treeTableSampleFixture'

const columnDefinitions = [{ property: 'Name', label: 'Name' }]
const rowMode = { type: 'Fixed' as const, rowCount: 6 }

describe('tree table', () => {
  it('supports keyboard expansion, level navigation and nested JSON rows', async () => {
    const wrapper = mount(Ui5TreeTable, {
      attachTo: document.body,
      props: {
        rows: [{ id: 1, Name: 'Parent', children: [{ id: 2, Name: 'Child' }] }, { id: 3, Name: 'Sibling' }],
        columnDefinitions,
        rowMode,
      },
    })
    const dataCell = (index: number) => wrapper.get<HTMLTableCellElement>(`td[data-ui5-row-index="${index}"][data-ui5-column-index="0"]`)
    try {
      await flushPromises()
      const root = dataCell(0)
      root.element.focus()
      expect(wrapper.find('[role="treegrid"]').exists()).toBe(true)
      expect(root.element.closest('tr')?.getAttribute('aria-expanded')).toBe('false')
      expect(wrapper.text()).not.toContain('Child')
      await root.trigger('keydown', { key: 'ArrowRight' })
      expect(dataCell(0).element.closest('tr')?.getAttribute('aria-expanded')).toBe('true')
      expect(dataCell(1).element.closest('tr')?.getAttribute('aria-level')).toBe('2')
      expect(wrapper.emitted('toggleOpenState')?.[0]?.[0]).toMatchObject({ key: 1, rowIndex: 0, expanded: true })

      await dataCell(0).trigger('keydown', { key: 'ArrowRight' })
      expect(document.activeElement).toBe(dataCell(1).element)
      await dataCell(1).trigger('keydown', { key: 'ArrowLeft' })
      expect(document.activeElement).toBe(dataCell(0).element)
      await dataCell(0).trigger('keydown', { key: 'ArrowLeft' })
      expect(wrapper.text()).not.toContain('Child')

      await wrapper.vm.expandToLevel(1)
      expect(wrapper.vm.getNodeByIndex(1)?.key).toBe(2)
      wrapper.vm.collapseAll()
      expect(wrapper.vm.getNodeByIndex(1)?.key).toBe(3)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('loads OData V2 roots and lazily pages each expanded branch', async () => {
    const wrapper = mount(Ui5TreeTable, { props: { source: createTreeTableSampleSource(), columnDefinitions, rowMode } })
    const button = (text: string) => wrapper.findAll('button').find(button => button.text() === text)!
    try {
      await vi.waitFor(() => expect(wrapper.text()).toContain('Factory'))
      expect(wrapper.text()).not.toContain('Packing')
      await wrapper.get('.ui5-grid-table-tree-toggle[type="button"]').trigger('click')
      await vi.waitFor(() => expect(wrapper.text()).toContain('Packing'))
      expect(wrapper.text()).not.toContain('Quality control')
      await button('Load more in Factory').trigger('click')
      await vi.waitFor(() => expect(wrapper.text()).toContain('Quality control'))
      expect(wrapper.text()).not.toContain('Office')
      await button('Load more rows').trigger('click')
      await vi.waitFor(() => expect(wrapper.text()).toContain('Office'))
    }
    finally {
      wrapper.unmount()
    }
  })
  it('reports a branch failure and retries without replacing the root rows', async () => {
    const load = vi.fn()
      .mockResolvedValueOnce({ nodes: [{ key: 'parent', row: { Name: 'Parent' }, hasChildren: true }] })
      .mockRejectedValueOnce(new Error('Service temporarily unavailable'))
      .mockResolvedValueOnce({ nodes: [{ key: 'child', row: { Name: 'Child' }, hasChildren: false }] })
    const wrapper = mount(Ui5TreeTable, { props: { source: { load }, columnDefinitions, rowMode } })
    try {
      await flushPromises()
      await wrapper.vm.expand(0)
      await flushPromises()
      expect(wrapper.get('[role="alert"]').text()).toBe('Service temporarily unavailable')
      expect(wrapper.emitted('loadError')?.[0]?.[0]).toMatchObject({ key: 'parent' })
      const retry = wrapper.findAll('button').find(button => button.text() === 'Retry loading Parent')
      expect(retry).toBeDefined()
      await retry!.trigger('click')
      await flushPromises()
      expect(wrapper.text()).toContain('Parent')
      expect(wrapper.text()).toContain('Child')
      expect(wrapper.find('[role="alert"]').exists()).toBe(false)
    }
    finally {
      wrapper.unmount()
    }
  })
})
