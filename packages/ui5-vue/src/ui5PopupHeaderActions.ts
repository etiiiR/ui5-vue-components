import type { InjectionKey, Ref, VNode } from 'vue'
import { cloneVNode, Comment, Fragment, isVNode } from 'vue'

/** A phone popup without its own header offers its close action to its contained Page. */
export interface Ui5PopupHeaderAction {
  enabled: Readonly<Ref<boolean>>
  render: () => VNode
}
export const ui5PopupHeaderActionKey: InjectionKey<Ui5PopupHeaderAction> = Symbol('ui5PopupHeaderAction')

export function flattenPopupNodes(nodes: VNode[]): VNode[] {
  return nodes.flatMap(node => node.type === Fragment && Array.isArray(node.children)
    ? flattenPopupNodes(node.children.filter(isVNode))
    : node.type === Comment ? [] : [node])
}

/** ResponsivePopover inserts its close action only into headers supporting contentRight. */
export function appendPopupHeaderAction(nodes: VNode[], action: () => VNode): VNode[] {
  return nodes.map((node) => {
    if (node.type === Fragment && Array.isArray(node.children)) {
      const clone = cloneVNode(node)
      clone.children = appendPopupHeaderAction(node.children.filter(isVNode), action)
      return clone
    }
    const definition = typeof node.type === 'object' ? node.type as { props?: Record<string, unknown> } : null
    if (!definition?.props || !Object.hasOwn(definition.props, 'contentRight'))
      return node
    const clone = cloneVNode(node)
    const children = node.children && !Array.isArray(node.children) && typeof node.children === 'object' ? node.children : {}
    const right = typeof children.right === 'function' ? children.right : undefined
    clone.children = { ...children, right: () => {
      const existing = right?.()
      return [...(Array.isArray(existing) ? existing : existing == null ? [] : [existing]), action()]
    } }
    return clone
  })
}
