import type { Ui5PaletteCommand } from '../../packages/ui5-vue/src/ui5CommandPalette'
import type { Ui5Workflow } from '../../packages/ui5-vue/src/ui5WorkflowBuilder'
import { flushPromises, mount } from '@vue/test-utils'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, ref } from 'vue'
import Ui5ChangeReview from '../../packages/ui5-vue/src/Ui5ChangeReview.vue'
import Ui5CommandPalette from '../../packages/ui5-vue/src/Ui5CommandPalette.vue'
import { normalizeUi5DockLayout } from '../../packages/ui5-vue/src/ui5DockingWorkspace'
import Ui5DockingWorkspace from '../../packages/ui5-vue/src/Ui5DockingWorkspace.vue'
import { parseUi5ImportTable, previewUi5Import, suggestUi5ImportMapping } from '../../packages/ui5-vue/src/ui5ImportMapper'
import Ui5ImportMapper from '../../packages/ui5-vue/src/Ui5ImportMapper.vue'
import { validateUi5Workflow } from '../../packages/ui5-vue/src/ui5WorkflowBuilder'
import Ui5WorkflowBuilder from '../../packages/ui5-vue/src/Ui5WorkflowBuilder.vue'

function button(wrapper: ReturnType<typeof mount>, text: string) {
  const match = wrapper.findAll('button').find(item => item.text() === text)
  if (!match)
    throw new Error(`Button not found: ${text}`)
  return match
}

afterEach(() => {
  vi.useRealTimers()
})

describe('command palette', () => {
  it('opens from the shortcut, filters keywords, and skips unavailable commands on the keyboard', async () => {
    const commands = [
      { id: 'unavailable', label: 'Find orders', disabled: true },
      { id: 'orders', label: 'Purchase orders', keywords: ['find'] },
    ]
    const wrapper = mount(Ui5CommandPalette, { props: { commands }, attachTo: document.body })
    try {
      const shortcut = new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, cancelable: true })
      window.dispatchEvent(shortcut)
      await flushPromises()
      expect(shortcut.defaultPrevented).toBe(true)
      const input = document.querySelector<HTMLInputElement>('input[role="combobox"]')!
      input.value = 'find'
      input.dispatchEvent(new Event('input', { bubbles: true }))
      await nextTick()
      expect(document.getElementById(input.getAttribute('aria-activedescendant')!)?.textContent).toContain('Purchase orders')
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
      expect(wrapper.emitted('execute')).toEqual([[commands[1]]])
    }
    finally {
      wrapper.unmount()
    }
  })

  it('cancels an older request and shows the current provider result', async () => {
    vi.useFakeTimers()
    const providers: { signal: AbortSignal, resolve: (commands: Ui5PaletteCommand[]) => void }[] = []
    const wrapper = mount(Ui5CommandPalette, {
      attachTo: document.body,
      props: { open: true, search: (_query, signal) => new Promise(resolve => providers.push({ signal, resolve })) },
    })
    try {
      await nextTick()
      const input = document.querySelector<HTMLInputElement>('input[role="combobox"]')!
      for (const query of ['stale', 'PO 10']) {
        input.value = query
        input.dispatchEvent(new Event('input', { bubbles: true }))
        await nextTick()
        await vi.advanceTimersByTimeAsync(160)
      }
      expect(providers[0]?.signal.aborted).toBe(true)
      providers[1]?.resolve([{ id: '10', label: 'Order number 10' }])
      providers[0]?.resolve([{ id: 'old', label: 'Stale response' }])
      await nextTick()
      await nextTick()
      expect(document.querySelector('[role="listbox"]')?.textContent).toContain('Order number 10')
      expect(document.querySelector('[role="listbox"]')?.textContent).not.toContain('Stale response')
    }
    finally {
      wrapper.unmount()
    }
  })
})

describe('change review', () => {
  const changes = [
    { id: 'site', label: 'Site', before: 'Zurich', after: 'Bern' },
    { id: 'amount', label: 'Amount', before: 4, after: 7 },
  ]

  it('applies per-field decisions and invalidates an edited proposal', async () => {
    const wrapper = mount(Ui5ChangeReview, { props: { changes } })
    await wrapper.get('[aria-label="Accept Site"]').trigger('click')
    expect(button(wrapper, 'Confirm review').attributes('disabled')).toBeDefined()
    await wrapper.get('[aria-label="Reject Amount"]').trigger('click')
    await button(wrapper, 'Confirm review').trigger('click')
    expect(wrapper.emitted('apply')).toEqual([[{ accepted: [changes[0]], rejected: [changes[1]], pending: [] }]])
    await wrapper.setProps({ changes: [{ ...changes[0]!, after: 'Basel' }, changes[1]!] })
    expect(wrapper.get('[aria-label="Accept Site"]').attributes('aria-pressed')).toBe('false')
    expect(wrapper.get('[aria-label="Reject Amount"]').attributes('aria-pressed')).toBe('true')
  })
})

describe('workflow builder', () => {
  const workflow: Ui5Workflow = {
    nodes: [
      { id: 'start', kind: 'start', label: 'Start', x: 10, y: 20 },
      { id: 'task', kind: 'task', label: 'Review', x: 180, y: 20 },
      { id: 'end', kind: 'end', label: 'End', x: 350, y: 20 },
    ],
    connections: [{ id: 'first', source: 'start', target: 'task' }],
  }

  it('edits steps, creates a connection, and saves only a valid workflow', async () => {
    const wrapper = mount(Ui5WorkflowBuilder, { props: { modelValue: workflow } })
    await button(wrapper, 'Save workflow').trigger('click')
    expect(wrapper.emitted('save')).toBeUndefined()
    expect(wrapper.text()).toContain('“Review” needs exactly one outgoing connection.')
    const task = wrapper.findAll('.ui5-workflow-builder__node')[1]!
    await task.trigger('click')
    await task.trigger('keydown', { key: 'ArrowDown' })
    expect(task.attributes('style')).toContain('top: 28px')
    await wrapper.get('.ui5-workflow-builder__connection-form select').setValue('end')
    await button(wrapper, 'Connect').trigger('click')
    await button(wrapper, 'Save workflow').trigger('click')
    expect(wrapper.emitted('save')?.at(-1)?.[0]).toMatchObject({
      connections: [{ source: 'start', target: 'task' }, { source: 'task', target: 'end' }],
    })
  })

  it('reports cycles and unreachable steps', () => {
    const errors = validateUi5Workflow({
      ...workflow,
      connections: [...workflow.connections, { id: 'return', source: 'task', target: 'start' }],
    })
    expect(errors).toContain('Remove cycles from the workflow.')
    expect(errors).toContain('Connect every step to a path from the start.')
  })
})

describe('docking workspace', () => {
  const panels = [
    { id: 'queue', title: 'Queue', region: 'start' as const, closable: false },
    { id: 'case', title: 'Case' },
  ]

  it('normalizes stored layouts for removed and newly added panels', () => {
    const layout = normalizeUi5DockLayout({
      groups: { main: { tabs: ['old', 'case', 'case'], active: 'old' } },
      closed: ['queue'],
    }, panels)
    expect(layout.closed).toEqual([])
    expect(layout.groups.main).toEqual({ tabs: ['case'], active: 'case' })
    expect(layout.groups.start.tabs).toEqual(['queue'])
  })

  it('moves a panel with its Vue state and restores the saved layout', async () => {
    const Counter = defineComponent({
      setup() {
        const count = ref(0)
        return () => h('button', { onClick: () => {
          count.value++
        } }, `Count ${count.value}`)
      },
    })
    const configuration = {
      props: { panels, storageKey: 'ui5-extensions-dock-test' },
      slots: { panel: () => h(Counter) },
      attachTo: document.body,
    }
    window.localStorage.removeItem(configuration.props.storageKey)
    const wrapper = mount(Ui5DockingWorkspace, configuration)
    try {
      await flushPromises()
      await wrapper.get('[aria-label="Main pane"] [role="tabpanel"] button').trigger('click')
      await wrapper.get('[aria-label="Move panel from main pane"]').setValue('end')
      await flushPromises()
      expect(wrapper.get('[aria-label="End pane"] [role="tabpanel"]').text()).toBe('Count 1')
      expect(wrapper.vm.getLayout().groups.end.active).toBe('case')
    }
    finally {
      wrapper.unmount()
    }
    const restored = mount(Ui5DockingWorkspace, configuration)
    try {
      await flushPromises()
      expect(restored.vm.getLayout().groups.end.active).toBe('case')
    }
    finally {
      restored.unmount()
      window.localStorage.removeItem(configuration.props.storageKey)
    }
  })
})

describe('import mapper', () => {
  const fields = [
    { key: 'sku', label: 'SKU', required: true },
    { key: 'quantity', label: 'Quantity', type: 'number' as const, required: true },
  ]

  it('handles quoted multiline cells and prevents duplicate update keys', () => {
    const table = parseUi5ImportTable('\uFEFFSKU;Quantity\r\n"AX;\r\n80";4\r\n"AX;\r\n80";5')
    expect(table.records).toEqual([
      { line: 2, cells: ['AX;\n80', '4'] },
      { line: 4, cells: ['AX;\n80', '5'] },
    ])
    const mapping = suggestUi5ImportMapping(table.headers, fields)
    const preview = previewUi5Import(table, fields, mapping, 'sku', [{ sku: 'AX;\n80', quantity: 1 }])
    expect(preview.every(row => row.operation === 'update' && row.errors.length > 0)).toBe(true)
    expect(() => parseUi5ImportTable('SKU,Quantity\n"AX,4')).toThrow('not closed')
  })

  it('reviews creates and updates and emits only selected valid rows', async () => {
    const wrapper = mount(Ui5ImportMapper, { props: { fields, matchField: 'sku', existingRows: [{ sku: 'AX', quantity: 10 }] } })
    wrapper.vm.loadText('SKU,Quantity\nAX,12\nBX,4\nCX,invalid', 'adjustments.csv')
    await nextTick()
    await button(wrapper, 'Map fields').trigger('click')
    await button(wrapper, 'Review import').trigger('click')
    expect(wrapper.text()).toContain('1 to create · 1 to update · 1 invalid')
    expect(wrapper.get('del').text()).toBe('10')
    expect(wrapper.get('ins').text()).toBe('12')
    expect(wrapper.get('[aria-label="Include line 4"]').attributes('disabled')).toBeDefined()
    await wrapper.get('[aria-label="Include line 3"]').setValue(false)
    await button(wrapper, 'Import 1 row').trigger('click')
    expect(wrapper.emitted('import')?.[0]?.[0]).toMatchObject({
      fileName: 'adjustments.csv',
      rows: [{ line: 2, operation: 'update', values: { sku: 'AX', quantity: 12 } }],
    })
  })
})
