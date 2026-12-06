import type { Ui5DataTableSection, Ui5DataTableSectionPreferences } from '../ui5DataTable'

type DataRow = Record<string, unknown>
const emptyRows: readonly DataRow[] = []

export function copySectionPreferences(preferences: Ui5DataTableSectionPreferences): Ui5DataTableSectionPreferences {
  const { sorters, columnOrder, columns, fixedColumnCount } = preferences
  return {
    ...(sorters && { sorters: sorters.map(({ path, descending }) => ({ path, descending: Boolean(descending) })) }),
    ...(columnOrder && { columnOrder: [...columnOrder] }),
    ...(columns && { columns: Object.fromEntries(Object.entries(columns).map(([key, column]) => [key, { ...column }])) }),
    ...(fixedColumnCount !== undefined && { fixedColumnCount }),
  }
}

export interface Ui5DataTableSectionMatch {
  section: Ui5DataTableSection
  rows: readonly DataRow[]
  children: Ui5DataTableSectionMatch[]
  matchCount: number
  countKnown: boolean
  remote: boolean
}

export function matchDataTableSections(
  sections: readonly Ui5DataTableSection[],
  matches: ((row: DataRow) => boolean) | undefined,
  remoteCounts: ReadonlyMap<string, number> | undefined,
): Ui5DataTableSectionMatch[] {
  return sections.flatMap((section) => {
    const remote = Boolean(section.odataPath && remoteCounts)
    const source = remote ? emptyRows : section.rows ?? emptyRows
    const rows = matches ? source.filter(matches) : source
    const children = section.children ? matchDataTableSections(section.children, matches, remoteCounts) : []
    const ownCount = remote ? remoteCounts?.get(section.odataPath!) : rows.length
    const matchCount = children.reduce((count, child) => count + child.matchCount, ownCount ?? 0)
    const countKnown = ownCount !== undefined && children.every(child => child.countKnown)
    return matches && countKnown && matchCount === 0 ? [] : [{ section, rows, children, matchCount, countKnown, remote }]
  })
}

export function* dataTableSectionPaths(sections: readonly Ui5DataTableSection[]): Generator<string> {
  for (const section of sections) {
    if (section.odataPath)
      yield section.odataPath
    if (section.children)
      yield* dataTableSectionPaths(section.children)
  }
}

export function* dataTableSectionRows(sections: readonly Ui5DataTableSection[]): Generator<DataRow> {
  for (const section of sections) {
    if (section.rows)
      yield* section.rows
    if (section.children)
      yield* dataTableSectionRows(section.children)
  }
}
