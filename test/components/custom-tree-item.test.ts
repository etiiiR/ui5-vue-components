import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import Ui5CheckBox from '../../packages/ui5-vue/src/Ui5CheckBox.vue'
import Ui5CustomTreeItem from '../../packages/ui5-vue/src/Ui5CustomTreeItem.vue'

describe('sap.m.CustomTreeItem', () => {
  it('moves focus to its visible parent for ArrowLeft on a leaf', async () => {
    const tree = document.createElement('ul')
    tree.setAttribute('role', 'tree')
    const parent = document.createElement('li')
    parent.setAttribute('role', 'treeitem')
    parent.setAttribute('aria-level', '1')
    parent.tabIndex = -1
    tree.append(parent)
    document.body.append(tree)

    const wrapper = mount(Ui5CustomTreeItem, {
      attachTo: tree,
      props: { visible: true, treeContext: { level: 1, leaf: true } },
    })
    const item = wrapper.element as HTMLElement
    item.focus()

    await wrapper.trigger('keydown', { key: 'ArrowLeft' })

    expect(document.activeElement).toBe(parent)
    wrapper.unmount()
    tree.remove()
  })

  it('uses the shared SAP checkbox control for MultiSelect mode', async () => {
    const informSelectedChange = vi.fn()
    const wrapper = mount(Ui5CustomTreeItem, {
      props: { treeContext: { mode: 'MultiSelect', informSelectedChange } },
    })
    const selectionControl = wrapper.findComponent(Ui5CheckBox)

    expect(selectionControl.exists()).toBe(true)
    expect(selectionControl.classes()).toContain('sapMLIBSelectM')
    await selectionControl.trigger('click')

    expect(informSelectedChange).toHaveBeenCalledWith(true)
    wrapper.unmount()
  })

  it('toggles Tree selection from Space when the row has focus', async () => {
    const informSelectedChange = vi.fn()
    const wrapper = mount(Ui5CustomTreeItem, {
      props: { treeContext: { mode: 'MultiSelect', informSelectedChange } },
    })

    await wrapper.trigger('keydown', { key: ' ' })

    expect(informSelectedChange).toHaveBeenCalledWith(true)
    wrapper.unmount()
  })
})
