export type Ui5WorkflowNodeKind = 'start' | 'task' | 'decision' | 'end'

export interface Ui5WorkflowNode {
  id: string
  kind: Ui5WorkflowNodeKind
  label: string
  x: number
  y: number
  description?: string
}

export interface Ui5WorkflowConnection {
  id: string
  source: string
  target: string
  condition?: string
}

export interface Ui5Workflow {
  nodes: readonly Ui5WorkflowNode[]
  connections: readonly Ui5WorkflowConnection[]
}

export interface Ui5WorkflowBuilderProps {
  title?: string
  height?: string
  readonly?: boolean
}

export function validateUi5Workflow(workflow: Ui5Workflow): string[] {
  const errors: string[] = []
  const byId = new Map(workflow.nodes.map(node => [node.id, node]))
  const starts = workflow.nodes.filter(node => node.kind === 'start')
  const ends = workflow.nodes.filter(node => node.kind === 'end')
  if (starts.length !== 1)
    errors.push('Add exactly one start step.')
  if (!ends.length)
    errors.push('Add an end step.')
  if (byId.size !== workflow.nodes.length || new Set(workflow.connections.map(link => link.id)).size !== workflow.connections.length)
    errors.push('Step and connection IDs must be unique.')

  const outgoing = new Map<string, Ui5WorkflowConnection[]>()
  const incoming = new Map<string, number>()
  const routes = new Set<string>()
  for (const link of workflow.connections) {
    const source = byId.get(link.source)
    const target = byId.get(link.target)
    if (!source || !target) {
      errors.push('A connection refers to a step that no longer exists.')
      continue
    }
    if (source.kind === 'end' || target.kind === 'start')
      errors.push(`“${source.label}” cannot connect to “${target.label}”.`)
    const route = JSON.stringify([link.source, link.target])
    if (routes.has(route))
      errors.push(`“${source.label}” already connects to “${target.label}”.`)
    routes.add(route)
    const links = outgoing.get(link.source) ?? []
    links.push(link)
    outgoing.set(link.source, links)
    incoming.set(link.target, (incoming.get(link.target) ?? 0) + 1)
  }

  for (const node of workflow.nodes) {
    const links = outgoing.get(node.id) ?? []
    if (!node.label.trim())
      errors.push('Give each step a name.')
    if (node.kind === 'decision') {
      const conditions = links.map(link => link.condition?.trim().toLocaleLowerCase())
      if (links.length < 2 || conditions.some(condition => !condition) || new Set(conditions).size !== conditions.length)
        errors.push(`“${node.label}” needs at least two branches with distinct conditions.`)
    }
    else if (node.kind !== 'end' && links.length !== 1) {
      errors.push(`“${node.label}” needs exactly one outgoing connection.`)
    }
  }

  const queue = [...byId.keys()].filter(id => !incoming.get(id))
  for (let index = 0; index < queue.length; index++) {
    for (const link of outgoing.get(queue[index]!) ?? []) {
      const remaining = (incoming.get(link.target) ?? 1) - 1
      incoming.set(link.target, remaining)
      if (!remaining)
        queue.push(link.target)
    }
  }
  if (queue.length < byId.size)
    errors.push('Remove cycles from the workflow.')

  if (starts[0]) {
    const reachable = new Set([starts[0].id])
    const paths = [starts[0].id]
    for (let index = 0; index < paths.length; index++) {
      for (const link of outgoing.get(paths[index]!) ?? []) {
        if (reachable.has(link.target))
          continue
        reachable.add(link.target)
        paths.push(link.target)
      }
    }
    if (reachable.size !== byId.size)
      errors.push('Connect every step to a path from the start.')
  }
  return [...new Set(errors)]
}
