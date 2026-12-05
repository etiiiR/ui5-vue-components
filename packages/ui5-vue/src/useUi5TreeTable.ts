import type { Ui5TableTreeRowState, Ui5TreeTableKey, Ui5TreeTableNode, Ui5TreeTablePage, Ui5TreeTableSource, Ui5TreeTableToggleEvent } from './ui5TreeTable'
import { computed, onBeforeUnmount, shallowReactive, shallowRef, watch } from 'vue'

interface VisibleNode {
  node: Ui5TreeTableNode
  level: number
  parentIndex?: number
}

export function useUi5TreeTable(options: {
  nodes: () => readonly Ui5TreeTableNode[]
  source: () => Ui5TreeTableSource | undefined
  initialLevels: () => number
  collapseRecursive: () => boolean
  onToggle: (event: Ui5TreeTableToggleEvent) => void
  onError: (cause: unknown, key: Ui5TreeTableKey | undefined) => void
}) {
  const pages = shallowReactive(new Map<Ui5TreeTableKey | undefined, Ui5TreeTablePage>())
  const failures = shallowReactive(new Map<Ui5TreeTableKey | undefined, unknown>())
  const requests = shallowReactive(new Map<Ui5TreeTableKey | undefined, AbortController>())
  const expanded = shallowReactive(new Set<Ui5TreeTableKey>())
  let expansionId = 0
  let generation = 0

  const visible = computed(() => {
    const rows: VisibleNode[] = []
    const seen = new Set<Ui5TreeTableKey>()
    function visit(nodes: readonly Ui5TreeTableNode[], level: number, parentIndex?: number) {
      for (const node of nodes) {
        if (seen.has(node.key))
          continue
        seen.add(node.key)
        const index = rows.length
        rows.push({ node, level, parentIndex })
        if (expanded.has(node.key))
          visit(node.children ?? pages.get(node.key)?.nodes ?? [], level + 1, index)
      }
    }
    visit(options.source() ? pages.get(undefined)?.nodes ?? [] : options.nodes(), 1)
    return rows
  })

  function abort(key: Ui5TreeTableKey | undefined) {
    requests.get(key)?.abort()
    requests.delete(key)
  }

  async function load(parent?: Ui5TreeTableNode, more = false) {
    const source = options.source()
    const key = parent?.key
    const previous = pages.get(key)
    if (!source || requests.has(key) || (more ? !previous?.next : Boolean(previous)))
      return
    const current = new AbortController()
    requests.set(key, current)
    failures.delete(key)
    try {
      const page = more && previous?.next ? await previous.next(current.signal) : await source.load(parent, current.signal)
      if (current.signal.aborted)
        return
      const nodes = more && previous
        ? [...new Map([...previous.nodes, ...page.nodes].map(node => [node.key, node])).values()]
        : page.nodes
      pages.set(key, { ...page, nodes })
    }
    catch (cause) {
      if (!current.signal.aborted) {
        failures.set(key, cause)
        options.onError(cause, key)
      }
    }
    finally {
      if (requests.get(key) === current)
        requests.delete(key)
    }
  }

  async function setExpanded(index: number, next: boolean) {
    const entry = visible.value[index]
    if (!entry?.node.hasChildren)
      return
    const { node } = entry
    if (expanded.has(node.key) === next)
      return
    if (next) {
      expanded.add(node.key)
    }
    else {
      const descendants = []
      for (let i = index + 1; i < visible.value.length && visible.value[i]!.level > entry.level; i++)
        descendants.push(visible.value[i]!.node.key)
      expanded.delete(node.key)
      abort(node.key)
      for (const key of descendants) {
        abort(key)
        if (options.collapseRecursive())
          expanded.delete(key)
      }
    }
    options.onToggle({ rowIndex: index, key: node.key, row: node.row, expanded: next })
    if (next && !node.children) {
      await load(node)
      if (expanded.has(node.key) && !options.collapseRecursive()) {
        const children = pages.get(node.key)?.nodes ?? []
        await Promise.all(children.filter(child => child.hasChildren && expanded.has(child.key)).map(child => load(child)))
      }
    }
  }

  async function setRowsExpanded(indices: number | readonly number[], next: boolean) {
    const indicesToChange = typeof indices === 'number' ? [indices] : indices
    const keys = indicesToChange.flatMap(index => visible.value[index] ? [visible.value[index]!.node.key] : [])
    for (const key of keys) {
      const index = visible.value.findIndex(entry => entry.node.key === key)
      await setExpanded(index, next)
    }
  }

  async function expandToLevel(level: number) {
    const current = ++expansionId
    for (let i = 1; i <= level; i++) {
      if (current !== expansionId)
        return
      const matches = visible.value.flatMap((entry, index) => entry.level === i ? [index] : []).reverse()
      if (!matches.length)
        return
      await Promise.all(matches.map(index => setExpanded(index, true)))
    }
  }

  function collapseAll() {
    expansionId++
    for (const key of expanded)
      abort(key)
    expanded.clear()
  }

  function reset() {
    generation++
    collapseAll()
    abort(undefined)
    failures.clear()
    pages.clear()
  }

  const initialized = shallowRef(false)
  watch(options.source, async (source) => {
    reset()
    const current = generation
    if (source)
      await load()
    if (current === generation) {
      initialized.value = true
      await expandToLevel(options.initialLevels())
    }
  }, { immediate: true })

  watch(options.initialLevels, (levels) => {
    if (initialized.value)
      void expandToLevel(levels)
  })
  onBeforeUnmount(reset)

  function toggle(index: number) {
    const entry = visible.value[index]
    return entry ? setExpanded(index, !expanded.has(entry.node.key)) : Promise.resolve()
  }

  const pageable = computed(() => [
    ...(pages.get(undefined)?.next ? [{ key: undefined, node: undefined }] : []),
    ...visible.value.flatMap(({ node }) => expanded.has(node.key) && pages.get(node.key)?.next ? [{ key: node.key, node }] : []),
  ])
  const errors = computed(() => [...failures].flatMap(([key, cause]) => {
    const entry = key === undefined ? undefined : visible.value.find(entry => entry.node.key === key)
    return key === undefined || (entry && expanded.has(key)) ? [{ key, cause, node: entry?.node }] : []
  }))

  function rowState(index: number): Ui5TableTreeRowState | undefined {
    const entry = visible.value[index]
    if (!entry)
      return
    const { node, level, parentIndex } = entry
    return {
      level,
      parentIndex,
      ...(node.hasChildren
        ? {
            expanded: expanded.has(node.key),
            toggle: (next?: boolean) => void setExpanded(index, next ?? !expanded.has(node.key)),
          }
        : {}),
    }
  }

  return { visible, expanded, errors, pageable, requests, load, toggle, setExpanded, setRowsExpanded, rowState, expandToLevel, collapseAll }
}
