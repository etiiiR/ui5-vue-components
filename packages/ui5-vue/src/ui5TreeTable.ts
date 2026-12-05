import type { ODataEntity, ODataListParameters } from '@ui5-vue/odata/model'
import type { ODataV2Model } from '@ui5-vue/odata/v2'
import { serializeODataFilterInput } from '@ui5-vue/odata/model'

export type Ui5TreeTableKey = string | number

export interface Ui5TreeTableNode {
  key: Ui5TreeTableKey
  row: ODataEntity
  /** A non-leaf can have loaded children or acquire them from its source. */
  hasChildren: boolean
  children?: readonly Ui5TreeTableNode[]
}

export interface Ui5TreeTablePage {
  nodes: readonly Ui5TreeTableNode[]
  next?: (signal: AbortSignal) => Promise<Ui5TreeTablePage>
}

export interface Ui5TreeTableSource {
  load: (parent: Ui5TreeTableNode | undefined, signal: AbortSignal) => Promise<Ui5TreeTablePage>
}

/** SAP OData V2 hierarchy annotations, or their explicit names from treeAnnotationProperties. */
export interface Ui5ODataV2TreeAnnotationProperties {
  hierarchyLevelFor: string
  hierarchyNodeFor: string
  hierarchyParentNodeFor: string
  hierarchyDrillStateFor: string
}

export interface Ui5ODataV2TreeSourceOptions {
  model: Pick<ODataV2Model, 'readList'>
  path: string
  treeAnnotationProperties: Ui5ODataV2TreeAnnotationProperties
  rootLevel?: number
  pageSize?: number
  parameters?: ODataListParameters
}

export interface Ui5TableTreeRowState {
  level: number
  expanded?: boolean
  parentIndex?: number
  toggle?: (expanded?: boolean) => void
}

export interface Ui5TreeTableToggleEvent {
  rowIndex: number
  row: ODataEntity
  key: Ui5TreeTableKey
  expanded: boolean
}

function readPath(row: ODataEntity, path: string): unknown {
  return path.split('/').reduce<unknown>((value, part) =>
    value && typeof value === 'object' ? (value as Record<string, unknown>)[part] : undefined, row)
}

export function ui5TreeTableNodes(
  rows: readonly ODataEntity[],
  keyPath: string,
  childPaths: readonly string[],
  ancestors = new Set<ODataEntity>(),
): Ui5TreeTableNode[] {
  return rows.flatMap((row) => {
    if (ancestors.has(row))
      return []
    const key = readPath(row, keyPath)
    if (typeof key !== 'string' && typeof key !== 'number')
      throw new TypeError(`A tree table row must have a string or number at "${keyPath}".`)
    ancestors.add(row)
    const children = childPaths.flatMap((path) => {
      const values = readPath(row, path)
      return Array.isArray(values)
        ? ui5TreeTableNodes(values.filter((value): value is ODataEntity => !!value && typeof value === 'object' && !Array.isArray(value)), keyPath, childPaths, ancestors)
        : []
    })
    ancestors.delete(row)
    return [{ key, row, hasChildren: children.length > 0, children }]
  })
}

/** Reads child entities using the standard parent-node and drill-state properties. */
export function createUi5ODataV2TreeSource(options: Ui5ODataV2TreeSourceOptions): Ui5TreeTableSource {
  const { model, path, treeAnnotationProperties: hierarchy, parameters = {}, rootLevel = 0 } = options
  const size = options.pageSize ?? parameters.pageSize ?? 100
  if (!Number.isSafeInteger(size) || size < 1)
    throw new TypeError('The tree table page size must be a positive integer.')
  if (!Number.isSafeInteger(rootLevel) || rootLevel < 0)
    throw new TypeError('The tree table root level must be a non-negative integer.')

  return {
    load(parent, signal) {
      const condition = parent
        ? { path: hierarchy.hierarchyParentNodeFor, value1: parent.key, operator: 'EQ' }
        : { path: hierarchy.hierarchyLevelFor, value1: rootLevel, operator: 'EQ' }
      const hierarchyFilter = serializeODataFilterInput([condition], '2.0')
      const filters = [parameters.$filter ?? parameters.filter, hierarchyFilter].filter(Boolean)
      const select = parameters.$select ?? parameters.select
      const query: ODataListParameters = {
        ...parameters,
        $filter: filters.map(filter => `(${filter})`).join(' and '),
        ...(select ? { $select: [...new Set([...(Array.isArray(select) ? select : select.split(',').map(value => value.trim())), ...Object.values(hierarchy)])] } : {}),
      }

      async function page(offset: number, pageSignal: AbortSignal, continuation?: string): Promise<Ui5TreeTablePage> {
        const result = await model.readList(path, offset, size, query, pageSignal, continuation)
        const nodes = result.items.map((row) => {
          const key = readPath(row, hierarchy.hierarchyNodeFor)
          if (typeof key !== 'string' && typeof key !== 'number')
            throw new TypeError(`Missing hierarchy node ID at "${hierarchy.hierarchyNodeFor}".`)
          return { key, row, hasChildren: readPath(row, hierarchy.hierarchyDrillStateFor) !== 'leaf' }
        })
        const nextOffset = offset + nodes.length
        const more = result.nextLink || (nodes.length > 0 && (result.count !== undefined ? nextOffset < result.count : nodes.length === size))
        return { nodes, ...(more ? { next: (nextSignal: AbortSignal) => page(nextOffset, nextSignal, result.nextLink) } : {}) }
      }
      return page(0, signal)
    },
  }
}
