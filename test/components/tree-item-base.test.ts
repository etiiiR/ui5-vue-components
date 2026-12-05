import { describe, expect, it, vi } from 'vitest'
import { handleUi5TreeItemBaseKeydown } from '../../packages/ui5-vue/src/ui5TreeItemBase'

function setup() {
  const tree = document.createElement('ul')
  tree.setAttribute('role', 'tree')
  tree.innerHTML = '<li role="treeitem" aria-level="1" tabindex="-1">A</li><li role="treeitem" aria-level="2" tabindex="-1">B<input></li><li role="treeitem" aria-level="2" tabindex="-1">C</li>'
  document.body.append(tree)
  const [parent, child, sibling] = [...tree.querySelectorAll<HTMLElement>('li')]
  return { tree, parent: parent!, child: child!, sibling: sibling! }
}

function key(target: HTMLElement, currentTarget: HTMLElement, value: string) {
  const event = new KeyboardEvent('keydown', { key: value, cancelable: true })
  Object.defineProperty(event, 'target', { value: target })
  Object.defineProperty(event, 'currentTarget', { value: currentTarget })
  return event
}

describe('sap.m.TreeItemBase keyboard', () => {
  it('expands with ArrowRight, moves down when expanded and collapses or focuses the parent with ArrowLeft', () => {
    const { tree, parent, child, sibling } = setup()
    const informTree = vi.fn()
    handleUi5TreeItemBaseKeydown(key(parent, parent, 'ArrowRight'), { leaf: false, expanded: false, topLevel: true, informTree })
    expect(informTree).toHaveBeenLastCalledWith('ExpanderPressed', true)
    handleUi5TreeItemBaseKeydown(key(parent, parent, 'ArrowRight'), { leaf: false, expanded: true, topLevel: true, informTree })
    expect(document.activeElement).toBe(child)
    handleUi5TreeItemBaseKeydown(key(parent, parent, 'ArrowLeft'), { leaf: false, expanded: true, topLevel: true, informTree })
    expect(informTree).toHaveBeenLastCalledWith('ExpanderPressed', false)
    handleUi5TreeItemBaseKeydown(key(sibling, sibling, 'ArrowLeft'), { leaf: true, expanded: false, topLevel: false, informTree })
    expect(document.activeElement).toBe(parent)
    child.focus()
    handleUi5TreeItemBaseKeydown(key(child, child, 'Backspace'), { leaf: true, expanded: false, topLevel: false, informTree })
    expect(document.activeElement).toBe(parent)
    tree.remove()
  })

  it('ignores navigation keys from content controls but handles plus/minus without preventing typing', () => {
    const { tree, child } = setup()
    const input = child.querySelector('input')!
    const informTree = vi.fn()
    expect(handleUi5TreeItemBaseKeydown(key(input, child, 'ArrowLeft'), { leaf: false, expanded: true, topLevel: false, informTree })).toBe(false)
    expect(informTree).not.toHaveBeenCalled()
    const plus = key(input, child, '+')
    expect(handleUi5TreeItemBaseKeydown(plus, { leaf: false, expanded: false, topLevel: false, informTree })).toBe(true)
    expect(informTree).toHaveBeenLastCalledWith('ExpanderPressed', true)
    expect(plus.defaultPrevented).toBe(false)
    tree.remove()
  })
})
