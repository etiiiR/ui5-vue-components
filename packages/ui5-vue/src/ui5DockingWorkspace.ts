export const ui5DockRegions = ['start', 'main', 'end'] as const
export type Ui5DockRegion = typeof ui5DockRegions[number]

export interface Ui5DockPanel {
  id: string
  title: string
  region?: Ui5DockRegion
  closable?: boolean
}

export interface Ui5DockGroup {
  tabs: string[]
  active?: string
}

export interface Ui5DockLayout {
  groups: Record<Ui5DockRegion, Ui5DockGroup>
  closed: string[]
  sizes?: { start: number, end: number }
}

export interface Ui5DockingWorkspaceProps {
  panels: readonly Ui5DockPanel[]
  title?: string
  height?: string
  storageKey?: string
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function strings(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((item): item is string => typeof item === 'string') : []
}

export function normalizeUi5DockLayout(input: unknown, panels: readonly Ui5DockPanel[]): Ui5DockLayout {
  const source = isObject(input) ? input : {}
  const byId = new Map(panels.map(panel => [panel.id, panel]))
  const closed = [...new Set(strings(source.closed).filter(id => byId.get(id)?.closable !== false && byId.has(id)))]
  const placed = new Set(closed)
  const sources = isObject(source.groups) ? source.groups : {}
  const groups: Ui5DockLayout['groups'] = { start: { tabs: [] }, main: { tabs: [] }, end: { tabs: [] } }

  for (const region of ui5DockRegions) {
    const stored = sources[region]
    if (!isObject(stored))
      continue
    const group = groups[region]
    for (const id of strings(stored.tabs)) {
      if (byId.has(id) && !placed.has(id)) {
        group.tabs.push(id)
        placed.add(id)
      }
    }
    if (typeof stored.active === 'string' && group.tabs.includes(stored.active))
      group.active = stored.active
  }

  for (const panel of panels) {
    if (!placed.has(panel.id)) {
      groups[panel.region ?? 'main'].tabs.push(panel.id)
      placed.add(panel.id)
    }
  }
  for (const group of Object.values(groups))
    group.active ??= group.tabs[0]

  const sizes = source.sizes
  if (isObject(sizes) && typeof sizes.start === 'number' && typeof sizes.end === 'number'
    && Number.isFinite(sizes.start) && Number.isFinite(sizes.end)
    && sizes.start >= 0 && sizes.end >= 0 && sizes.start + sizes.end < 100) {
    return { groups, closed, sizes: { start: sizes.start, end: sizes.end } }
  }
  return { groups, closed }
}
