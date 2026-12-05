import type { InjectionKey, Ref, VNode } from 'vue'
import { cloneVNode, Fragment, isVNode } from 'vue'

/**
 * SplitContainer#_setMasterButton: in portrait ShowHide, Hide and portrait Popover mode the container puts its
 * "-MasterBtn" into the left content of the current detail Page header. The detail NavContainer provides this,
 * the master NavContainer provides null so master pages never get the button.
 */
export interface Ui5SplitContainerMasterButton {
  visible: Readonly<Ref<boolean>>
  render: () => VNode
}
export const ui5SplitContainerMasterButtonKey: InjectionKey<Ui5SplitContainerMasterButton | null> = Symbol('ui5SplitContainerMasterButton')

/** For a customHeader Bar, the button is inserted at index 0 of contentLeft (SplitContainer._getHeaderButtonAggregation). */
export function prependSplitContainerMasterButton(nodes: VNode[], button: () => VNode): VNode[] {
  return nodes.map((node) => {
    if (node.type === Fragment && Array.isArray(node.children)) {
      const clone = cloneVNode(node)
      clone.children = prependSplitContainerMasterButton(node.children.filter(isVNode), button)
      return clone
    }
    const definition = typeof node.type === 'object' ? node.type as { props?: Record<string, unknown> } : null
    if (!definition?.props || !Object.hasOwn(definition.props, 'contentLeft'))
      return node
    const clone = cloneVNode(node)
    const children = node.children && !Array.isArray(node.children) && typeof node.children === 'object' ? node.children : {}
    const left = typeof children.left === 'function' ? children.left : undefined
    clone.children = { ...children, left: () => {
      const existing = left?.()
      return [button(), ...(Array.isArray(existing) ? existing : existing == null ? [] : [existing])]
    } }
    return clone
  })
}
