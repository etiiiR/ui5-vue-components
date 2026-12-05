import type { VNode } from 'vue'
import { Comment, Fragment, isVNode, Text } from 'vue'

/**
 * The controls of a default-aggregation slot: fragments (v-for, template v-if) are flattened and comment / blank text
 * nodes dropped, so each remaining node is one aggregated control a layout renderer can wrap.
 */
export function ui5SlotChildren(nodes: readonly unknown[] | unknown | undefined): VNode[] {
  const result: VNode[] = []
  // A raw (not normalized) slot function may return a single node.
  const list = Array.isArray(nodes) ? nodes : nodes === undefined || nodes === null ? [] : [nodes]
  for (const node of list) {
    if (!isVNode(node))
      continue
    if (node.type === Fragment) {
      result.push(...ui5SlotChildren(Array.isArray(node.children) ? node.children : []))
      continue
    }
    if (node.type === Comment || (node.type === Text && typeof node.children === 'string' && !node.children.trim()))
      continue
    result.push(node)
  }
  return result
}
