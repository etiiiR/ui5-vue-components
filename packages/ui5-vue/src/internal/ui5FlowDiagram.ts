export interface Ui5DiagramItem {
  key: string
  title: string
  description?: string
  abbreviation?: string
  state?: string
  x: number
  y: number
}

export interface Ui5DiagramConnection {
  from: string
  to: string
  label?: string
  dashed?: boolean
  arrow?: boolean
}

export const ui5DiagramNodeWidth = 168
export const ui5DiagramNodeHeight = 82

export function ui5DiagramRanks(keys: readonly string[], lines: readonly Ui5DiagramConnection[]) {
  const ranks = new Map(keys.map(key => [key, 0]))
  const incoming = new Map(keys.map(key => [key, 0]))
  const successors = new Map(keys.map(key => [key, [] as string[]]))
  for (const { from, to } of lines) {
    if (!ranks.has(from) || !ranks.has(to) || from === to)
      continue
    incoming.set(to, (incoming.get(to) ?? 0) + 1)
    successors.get(from)?.push(to)
  }
  const queue = keys.filter(key => incoming.get(key) === 0)
  for (let index = 0; index < queue.length; index++) {
    const key = queue[index]!
    for (const to of successors.get(key) ?? []) {
      ranks.set(to, Math.max(ranks.get(to) ?? 0, (ranks.get(key) ?? 0) + 1))
      const remaining = (incoming.get(to) ?? 1) - 1
      incoming.set(to, remaining)
      if (remaining === 0)
        queue.push(to)
    }
  }
  return ranks
}
