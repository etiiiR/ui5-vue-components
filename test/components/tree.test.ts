import type { Ui5StandardTreeItemPublicApi } from '../../packages/ui5-vue/src/ui5StandardTreeItem'
import type { Ui5TreePublicApi } from '../../packages/ui5-vue/src/ui5Tree'
import { JsonModel } from '@ui5-vue/core/models/jsonModel'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { h, nextTick } from 'vue'
import Ui5StandardTreeItem from '../../packages/ui5-vue/src/Ui5StandardTreeItem.vue'
import Ui5Tree from '../../packages/ui5-vue/src/Ui5Tree.vue'

function createModel() {
  return new JsonModel<object>({ nodes: [
    { title: 'Products', children: [
      { title: 'Hardware', children: [{ title: 'Monitor' }] },
      { title: 'Software', children: [] },
    ] },
  ] })
}

describe('sap.m.Tree initial Vue binding', () => {
  it('renders flattened JSON tree contexts and expands from the item expander', async () => {
    const wrapper = mount(Ui5Tree, { props: { model: createModel(), path: '/nodes', arrayNames: ['children'] } })
    expect(wrapper.find('[role="tree"]').exists()).toBe(true)
    expect(wrapper.findAll('[role="treeitem"]')).toHaveLength(1)
    expect(wrapper.get('.sapMSTI .sapMLIBContent').text()).toBe('Products')

    await wrapper.get('.sapMTreeItemBaseExpander').trigger('click')
    expect(wrapper.findAll('[role="treeitem"]')).toHaveLength(3)
    expect(wrapper.findAll('[role="treeitem"]')[1]?.attributes('aria-posinset')).toBe('1')
    expect(wrapper.findAll('[role="treeitem"]')[2]?.attributes('aria-setsize')).toBe('2')
    expect(wrapper.emitted('toggleOpenState')?.[0]?.[0]).toMatchObject({ parameters: { itemIndex: 0, expanded: true } })
    expect(wrapper.findAll('.sapMSTI .sapMLIBContent').map(item => item.text())).toEqual(['Products', 'Hardware', 'Software'])
  })

  it('supports initial expansion and the public expand/collapse APIs', async () => {
    const wrapper = mount(Ui5Tree, {
      attachTo: document.body,
      props: { model: createModel(), path: '/nodes', arrayNames: ['children'], numberOfExpandedLevels: 2 },
    })
    const api = wrapper.vm as unknown as Ui5TreePublicApi
    expect(wrapper.findAll('[role="treeitem"]')).toHaveLength(4)
    expect(api.getDeepestLevel()).toBe(2)
    api.collapseAll()
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('[role="treeitem"]')).toHaveLength(1)
    api.expandToLevel(1)
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('[role="treeitem"]')).toHaveLength(3)
    expect(api.isA(['sap.m.Tree', 'sap.m.ListBase'])).toBe(true)
  })

  it('updates visible children when the bound JSON model changes', async () => {
    const model = createModel()
    const wrapper = mount(Ui5Tree, { props: { model, path: '/nodes', arrayNames: ['children'], numberOfExpandedLevels: 1 } })
    model.setProperty('/nodes/0/children/0/title', 'Machines')
    await wrapper.vm.$nextTick()
    expect(wrapper.findAll('.sapMSTI .sapMLIBContent').map(item => item.text())).toEqual(['Products', 'Machines', 'Software'])
  })

  it('matches TreeItemBase ArrowLeft behavior for collapse and parent focus', async () => {
    const wrapper = mount(Ui5Tree, {
      attachTo: document.body,
      props: { model: createModel(), path: '/nodes', arrayNames: ['children'], numberOfExpandedLevels: 2 },
    })
    const items = wrapper.findAll('[role="treeitem"]')
    const hardware = items[1]!
    const monitor = items[2]!

    ;(monitor.element as HTMLElement).focus()
    await monitor.trigger('keydown', { key: 'ArrowLeft' })
    expect(document.activeElement).toBe(hardware.element)

    ;(hardware.element as HTMLElement).focus()
    await hardware.trigger('keydown', { key: 'ArrowLeft' })
    expect(hardware.attributes('aria-expanded')).toBe('false')
    expect(document.activeElement).toBe(hardware.element)
    wrapper.unmount()
  })

  it('supports tree navigation keys and selects rows with Space', async () => {
    const wrapper = mount(Ui5Tree, {
      attachTo: document.body,
      props: { model: createModel(), path: '/nodes', arrayNames: ['children'], numberOfExpandedLevels: 2, mode: 'MultiSelect' },
    })
    const rows = wrapper.findAll('[role="treeitem"]')
    ;(rows[0]!.element as HTMLElement).focus()
    await rows[0]!.trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement).toBe(rows[1]!.element)

    await rows[1]!.trigger('keydown', { key: ' ' })
    expect((wrapper.vm as unknown as Ui5TreePublicApi).getSelectedContextPaths()).toEqual(['/nodes/0/children/0'])
    await rows[1]!.trigger('keydown', { key: 'ArrowDown' })
    expect(document.activeElement).toBe(rows[2]!.element)
    await rows[2]!.trigger('keydown', { key: 'Home' })
    expect(document.activeElement).toBe(rows[0]!.element)
    await rows[0]!.trigger('keydown', { key: 'End' })
    expect(document.activeElement).toBe(rows[3]!.element)
    wrapper.unmount()
  })

  it('selects a SingleSelectMaster row with Enter', async () => {
    const wrapper = mount(Ui5Tree, { props: { model: createModel(), path: '/nodes', arrayNames: ['children'], numberOfExpandedLevels: 1, mode: 'SingleSelectMaster' } })
    const rows = wrapper.findAll('[role="treeitem"]')

    await rows[1]!.trigger('keydown', { key: 'Enter' })

    expect((wrapper.vm as unknown as Ui5TreePublicApi).getSelectedContextPaths()).toEqual(['/nodes/0/children/0'])
    wrapper.unmount()
  })

  it('matches ListBase includeItemInSelection behavior for Enter in MultiSelect', async () => {
    const wrapper = mount(Ui5Tree, { props: { model: createModel(), path: '/nodes', arrayNames: ['children'], numberOfExpandedLevels: 1, mode: 'MultiSelect', includeItemInSelection: true } })
    const treeApi = wrapper.vm as unknown as Ui5TreePublicApi
    const row = wrapper.findAll('[role="treeitem"]')[0]!

    expect(treeApi.getIncludeItemInSelection()).toBe(true)
    await row.trigger('keydown', { key: 'Enter' })
    expect(treeApi.getSelectedContextPaths()).toEqual(['/nodes/0'])
    await row.trigger('keydown', { key: 'Enter' })
    expect(treeApi.getSelectedContextPaths()).toEqual([])

    treeApi.setIncludeItemInSelection(false)
    expect(treeApi.getIncludeItemInSelection()).toBe(false)
    expect(wrapper.emitted('update:includeItemInSelection')).toEqual([[false]])
    wrapper.unmount()
  })

  it('returns the parent item control and its model context from TreeItemBase APIs', () => {
    const wrapper = mount(Ui5Tree, { props: { model: createModel(), path: '/nodes', arrayNames: ['children'], numberOfExpandedLevels: 2 } })
    const items = wrapper.findAllComponents(Ui5StandardTreeItem)
    const hardware = items[1]!.vm as unknown as Ui5StandardTreeItemPublicApi
    const monitor = items[2]!.vm as unknown as Ui5StandardTreeItemPublicApi

    const parent = monitor.getParentNode() as Ui5StandardTreeItemPublicApi
    expect(parent.getId()).toBe(hardware.getId())
    expect(parent.isA('sap.m.StandardTreeItem')).toBe(true)
    expect(monitor.getParentNodeContext()).toBe(hardware.getItemNodeContext())
    wrapper.unmount()
  })

  it('binds MultiSelect item selection to selectedPaths and emits selectionChange', async () => {
    const wrapper = mount(Ui5Tree, { props: { model: createModel(), path: '/nodes', arrayNames: ['children'], numberOfExpandedLevels: 2, mode: 'MultiSelect' } })
    const treeApi = wrapper.vm as unknown as Ui5TreePublicApi
    const items = wrapper.findAllComponents(Ui5StandardTreeItem)
    const hardware = items[1]!.vm as unknown as Ui5StandardTreeItemPublicApi
    const hardwarePath = '/nodes/0/children/0'

    hardware.setSelected(true)
    await wrapper.vm.$nextTick()

    expect(hardware.getSelected()).toBe(true)
    expect(treeApi.getSelectedContextPaths()).toEqual([hardwarePath])
    expect(treeApi.getSelectedContexts().map(context => context.getPath())).toEqual([hardwarePath])
    expect(wrapper.emitted('update:selectedPaths')).toEqual([[[hardwarePath]]])
    expect((wrapper.emitted('selectionChange')?.[0]?.[0] as { parameters: { selected: boolean, itemContext: { getPath: () => string } } }).parameters).toMatchObject({ selected: true })
    expect((wrapper.emitted('selectionChange')?.[0]?.[0] as { parameters: { itemContext: { getPath: () => string } } }).parameters.itemContext.getPath()).toBe(hardwarePath)
    expect(wrapper.findAll('[role="treeitem"]')[1]?.attributes('aria-selected')).toBe('true')
    wrapper.unmount()
  })

  it('renders SAP ListItemBase selection controls and syncs their input events', async () => {
    const wrapper = mount(Ui5Tree, { props: { model: createModel(), path: '/nodes', arrayNames: ['children'], numberOfExpandedLevels: 1, mode: 'MultiSelect' } })
    const treeApi = wrapper.vm as unknown as Ui5TreePublicApi
    const checkboxes = wrapper.findAll('.sapMLIBSelectM')
    expect(checkboxes).toHaveLength(3)
    expect(checkboxes[0]!.classes()).toContain('sapMCb')
    await checkboxes[0]!.trigger('click')
    expect(treeApi.getSelectedContextPaths()).toEqual(['/nodes/0'])
    expect(wrapper.findAll('[role="treeitem"]')[0]?.attributes('aria-selected')).toBe('true')

    await wrapper.setProps({ mode: 'SingleSelect' })
    const radios = wrapper.findAll('.sapMLIBSelectS')
    expect(radios).toHaveLength(3)
    expect(radios[1]!.classes()).toContain('sapMRb')
    await radios[1]!.trigger('click')
    expect(treeApi.getSelectedContextPaths()).toEqual(['/nodes/0/children/0'])
    wrapper.unmount()
  })

  it('keeps SingleSelect to one selected context and syncs controlled paths', async () => {
    const wrapper = mount(Ui5Tree, { props: { model: createModel(), path: '/nodes', arrayNames: ['children'], numberOfExpandedLevels: 2, mode: 'SingleSelect' } })
    const treeApi = wrapper.vm as unknown as Ui5TreePublicApi
    const items = wrapper.findAllComponents(Ui5StandardTreeItem)
    const hardware = items[1]!.vm as unknown as Ui5StandardTreeItemPublicApi
    const software = items[3]!.vm as unknown as Ui5StandardTreeItemPublicApi

    hardware.setSelected(true)
    software.setSelected(true)
    await wrapper.vm.$nextTick()
    expect(treeApi.getSelectedContextPaths()).toEqual(['/nodes/0/children/1'])
    expect(hardware.getSelected()).toBe(false)
    expect(software.getSelected()).toBe(true)

    await wrapper.setProps({ selectedPaths: ['/nodes/0/children/0'] })
    expect(treeApi.getSelectedContextPaths()).toEqual(['/nodes/0/children/0'])
    expect(hardware.getSelected()).toBe(true)
    expect(software.getSelected()).toBe(false)
    wrapper.unmount()
  })
  it('renders the -listUl with sapMListUl and the mode class like ListBaseRenderer', () => {
    const wrapper = mount(Ui5Tree, { props: { id: 'tul', path: '/nodes' } })
    const list = wrapper.get('#tul-listUl')
    expect(list.classes()).toEqual(expect.arrayContaining(['sapMListItems', 'sapMListUl', 'sapMListShowSeparatorsAll', 'sapMListModeNone']))
    wrapper.unmount()
  })
})

describe('sap.m.Tree managed ListBase APIs', () => {
  it('updates the rendered header, toolbar, and accessibility state through the inherited API', async () => {
    const wrapper = mount(Ui5Tree, { props: { model: createModel(), path: '/nodes' } })
    const tree = wrapper.vm as unknown as Ui5TreePublicApi<object>
    expect(tree.setHeaderText('Hierarchy').setWidth('18rem')).toBe(tree.getInterface())
    await nextTick()
    expect(wrapper.get('.sapMListHdr').text()).toBe('Hierarchy')
    expect(wrapper.element.getAttribute('style')).toContain('18rem')
    tree.setHeaderToolbar(h('div', { id: 'tree-toolbar' }, 'Toolbar'))
    await nextTick()
    expect(wrapper.get('#tree-toolbar').text()).toBe('Toolbar')
    expect(tree.getAccessibilityType()).toBe('Tree')
    expect(tree.getAccessbilityPosition(tree.getItems()[0]!)).toEqual({ posinset: 1, setsize: 1 })
    tree.destroyHeaderToolbar()
    await nextTick()
    expect(wrapper.find('#tree-toolbar').exists()).toBe(false)
    wrapper.unmount()
  })

  it('binds an items aggregation through a named model and a template factory', async () => {
    const wrapper = mount(Ui5Tree)
    const tree = wrapper.vm as unknown as Ui5TreePublicApi<object>
    const factory = vi.fn((id: string, context: { getProperty: (path: string) => unknown }) =>
      h(Ui5StandardTreeItem, { id, title: `Factory ${context.getProperty('title')}` }),
    )
    tree.setModel(createModel(), 'catalog')
    tree.bindItems({ path: 'catalog>/nodes', factory })
    await nextTick()
    expect(tree.isBound('items')).toBe(true)
    expect(tree.getBindingPath('items')).toBe('/nodes')
    expect(tree.getBindingInfo('items')).toMatchObject({ path: '/nodes', model: 'catalog' })
    expect(tree.getItems()[0]?.getTitle()).toBe('Factory Products')
    expect(tree.getItems()[0]?.getBindingContext('catalog')?.getPath()).toBe('/nodes/0')
    expect(factory).toHaveBeenCalledWith(expect.any(String), expect.objectContaining({ path: '/nodes/0' }))
    tree.expand(0)
    await nextTick()
    expect(tree.getItems().map(item => item.getTitle())).toEqual(['Factory Products', 'Factory Hardware', 'Factory Software'])
    tree.unbindAggregation('items')
    await nextTick()
    expect(tree.getBinding('items')).toBeNull()
    expect(tree.getItems()).toEqual([])
    wrapper.unmount()
  })

  it('inserts and removes unbound TreeItems without accepting other controls', async () => {
    const wrapper = mount(Ui5Tree)
    const tree = wrapper.vm as unknown as Ui5TreePublicApi
    const first = h(Ui5StandardTreeItem, { id: 'first', title: 'First' })
    const second = h(Ui5StandardTreeItem, { id: 'second', title: 'Second' })
    tree.addItem(second)
    tree.insertAggregation('items', first, 0)
    expect(() => tree.addAggregation('items', h('div'))).toThrow('Tree items must use')
    await nextTick()
    expect(tree.getItems().map(item => item.getId())).toEqual(['first', 'second'])
    expect(tree.indexOfAggregation('items', second)).toBe(1)
    expect(tree.getItemDomRefs().map(item => item.id)).toEqual(['first', 'second'])
    tree.setMode('MultiSelect').setSelectedItemById('second')
    await nextTick()
    expect(tree.getSelectedItems().map(item => item.getId())).toEqual(['second'])
    expect(tree.removeAggregation('items', 'first')).toMatchObject({ getId: expect.any(Function) })
    await nextTick()
    expect(tree.getItems().map(item => item.getId())).toEqual(['second'])
    expect(tree.removeAllItems()).toHaveLength(1)
    await nextTick()
    expect(tree.getItems()).toHaveLength(0)
    wrapper.unmount()
  })

  it('dispatches Tree events to attached listeners with the Tree as the source', async () => {
    const wrapper = mount(Ui5Tree, { props: { model: createModel(), path: '/nodes', mode: 'MultiSelect' } })
    const tree = wrapper.vm as unknown as Ui5TreePublicApi<object>
    const onToggle = vi.fn()
    const onSelection = vi.fn()
    const listener = {}
    tree.attachToggleOpenState({ key: 'data' }, onToggle, listener)
    tree.attachSelectionChange(onSelection)
    await wrapper.get('.sapMTreeItemBaseExpander').trigger('click')
    expect(onToggle).toHaveBeenCalledOnce()
    expect(onToggle.mock.contexts[0]).toBe(listener)
    expect(onToggle.mock.calls[0]?.[0].getSource()).toBe(tree.getInterface())
    expect(onToggle.mock.calls[0]?.[1]).toEqual({ key: 'data' })
    tree.detachToggleOpenState(onToggle, listener)
    tree.collapse(0)
    expect(onToggle).toHaveBeenCalledOnce()
    tree.selectAll(true)
    expect(onSelection.mock.calls[0]?.[0].getSource()).toBe(tree.getInterface())
    expect(onSelection.mock.calls[0]?.[0].getParameter('selectAll')).toBe(true)
    tree.detachSelectionChange(onSelection)
    tree.removeSelections(true, true)
    expect(onSelection).toHaveBeenCalledOnce()
    wrapper.unmount()
  })

  it('fires list updates for model changes and clones the tree with its binding', async () => {
    const model = createModel()
    const wrapper = mount(Ui5Tree, { props: { id: 'original-tree', model, path: '/nodes' } })
    const tree = wrapper.vm as unknown as Ui5TreePublicApi<object>
    const started = vi.fn()
    const finished = vi.fn()
    tree.attachUpdateStarted(started).attachUpdateFinished(finished)
    await nextTick()
    started.mockClear()
    finished.mockClear()
    model.setProperty('/nodes/0/title', 'Updated')
    await nextTick()
    await nextTick()
    expect(started).toHaveBeenCalledOnce()
    expect(finished).toHaveBeenCalledOnce()
    expect(finished.mock.calls[0]?.[0].getParameter('actual')).toBe(1)
    const copy = tree.clone('copy')
    const cloned = mount({ render: () => copy })
    await nextTick()
    expect(cloned.get('#original-tree-copy').classes()).toContain('sapMTree')
    expect(cloned.text()).toBe('Updated')
    cloned.unmount()
    wrapper.unmount()
  })

  it('keeps growing disabled through both the specific and generic setters', () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {})
    const wrapper = mount(Ui5Tree, { props: { growing: true } })
    const tree = wrapper.vm as unknown as Ui5TreePublicApi
    expect(tree.getGrowing()).toBe(false)
    tree.setGrowing(true)
    tree.setProperty('growingThreshold', 5)
    expect(tree.getGrowing()).toBe(false)
    expect(tree.getGrowingThreshold()).toBe(20)
    expect(error).toHaveBeenCalledTimes(2)
    wrapper.unmount()
    error.mockRestore()
  })
})
