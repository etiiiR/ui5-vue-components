import type { ODataV4Model } from '@ui5-vue/odata/v4'
import type { Ui5TablePluginAdapter, Ui5TablePluginHost } from './ui5Table'
import type { Ui5TreeTableNode, Ui5TreeTablePage, Ui5TreeTableSource } from './ui5TreeTable'
import { serializeODataFilterInput } from '@ui5-vue/odata/model'
import { getODataV4MetaPath } from '@ui5-vue/odata/v4Metadata'
import { markRaw, shallowRef } from 'vue'

const aggregationTerm = 'Org.OData.Aggregation.V1.RecursiveHierarchy'
const hierarchyTerm = 'com.sap.vocabularies.Hierarchy.v1.RecursiveHierarchy'
const propertyPath = /^[a-z_]\w*(?:\/[a-z_]\w*)*$/i

export interface Ui5ODataV4HierarchyOptions {
  model: Pick<ODataV4Model, 'getMetaModel' | 'readList'>
  path: string
  hierarchyQualifier: string
  pageSize?: number
  select?: readonly string[]
  enabled?: boolean
}

interface HierarchyMetadata { node: string, drillState: string, edmType?: string }
function annotationPath(value: unknown): string | undefined {
  if (typeof value === 'string')
    return value
  if (value && typeof value === 'object') {
    const { $PropertyPath, $Path } = value as { $PropertyPath?: string, $Path?: string }
    return $PropertyPath ?? $Path
  }
}
function propertyValue(row: Record<string, unknown>, path: string) {
  return path.split('/').reduce<unknown>((value, part) => value && typeof value === 'object' ? (value as Record<string, unknown>)[part] : undefined, row)
}

function createHierarchySource(options: Ui5ODataV4HierarchyOptions): Ui5TreeTableSource {
  const { model, hierarchyQualifier: qualifier, pageSize = 100 } = options
  const path = `/${options.path.replace(/^\/+|\/+$/g, '')}`
  if (!/^[a-z_]\w*$/i.test(qualifier) || !propertyPath.test(path.slice(1)))
    throw new TypeError('A hierarchy qualifier and a valid OData collection path are required.')
  if (!Number.isSafeInteger(pageSize) || pageSize < 1)
    throw new RangeError('Hierarchy page size must be a positive integer.')
  let metadata: Promise<HierarchyMetadata> | undefined
  function getHierarchyMetadata() {
    metadata ??= (async () => {
      const metaModel = model.getMetaModel()
      const metaPath = getODataV4MetaPath(path)
      const [aggregation, hierarchy] = await Promise.all([
        metaModel.requestObject<Record<string, unknown>>(`${metaPath}/@${aggregationTerm}#${qualifier}`),
        metaModel.requestObject<Record<string, unknown>>(`${metaPath}/@${hierarchyTerm}#${qualifier}`),
      ])
      const node = annotationPath(aggregation?.NodeProperty)
      const drillState = annotationPath(hierarchy?.DrillStateProperty ?? hierarchy?.DrillState)
      if (!node || !drillState || !propertyPath.test(node) || !propertyPath.test(drillState))
        throw new Error(`Recursive hierarchy "${qualifier}" is missing node or drill-state metadata on ${path}.`)
      const property = await metaModel.requestObject<{ $Type?: string }>(`${metaPath}/${node}`)
      return { node, drillState, edmType: property?.$Type }
    })().catch((error) => {
      metadata = undefined
      throw error
    })
    return metadata
  }

  return {
    async load(parent, signal) {
      const { node, drillState, edmType } = await getHierarchyMetadata()
      signal.throwIfAborted()
      const filter = parent ? serializeODataFilterInput([{ path: node, value1: parent.key, operator: 'EQ', edmType }], '4.0') : undefined
      const apply = parent
        ? `descendants($root${path},${qualifier},${node},filter(${filter}),1)`
        : `com.sap.vocabularies.Hierarchy.v1.TopLevels(HierarchyNodes=$root${path},HierarchyQualifier='${qualifier}',NodeProperty='${node}',Levels=1)`
      const select = options.select && [...new Set([...options.select, node, drillState])]
      async function page(offset: number, pageSignal: AbortSignal, continuation?: string): Promise<Ui5TreeTablePage> {
        const result = await model.readList(path, offset, pageSize, { $apply: apply, $count: true, $select: select }, pageSignal, continuation)
        const nodes: Ui5TreeTableNode[] = result.items.map((row) => {
          const key = propertyValue(row, node)
          if (typeof key !== 'string' && typeof key !== 'number')
            throw new TypeError(`Hierarchy rows must include the node property "${node}".`)
          const state = propertyValue(row, drillState)
          return { key, row, hasChildren: typeof state === 'string' && !/(?:^|\/)leaf$/i.test(state) }
        })
        const nextOffset = offset + nodes.length
        const more = result.nextLink || (nodes.length > 0 && (result.count === undefined ? nodes.length === pageSize : nextOffset < result.count))
        return { nodes, ...(more ? { next: (nextSignal: AbortSignal) => page(nextOffset, nextSignal, result.nextLink) } : {}) }
      }
      return page(0, signal)
    },
  }
}

/** A GridTable plugin backed by a qualified OData V4 recursive hierarchy. */
export class Ui5ODataV4Hierarchy implements Ui5TablePluginAdapter {
  readonly type = 'sap.ui.table.plugins.ODataV4Hierarchy'
  readonly source: Ui5TreeTableSource
  private readonly enabledState = shallowRef(true)

  constructor(options: Ui5ODataV4HierarchyOptions) {
    markRaw(this)
    this.enabledState.value = options.enabled ?? true
    this.source = createHierarchySource(options)
  }

  getEnabled() { return this.enabledState.value }
  setEnabled(value: boolean) {
    this.enabledState.value = value
    return this
  }

  isApplicable(table: Ui5TablePluginHost) {
    return Boolean(table.setHierarchySource)
  }

  onActivate(table: Ui5TablePluginHost) {
    table.setHierarchySource?.(this.source)
  }

  onDeactivate(table: Ui5TablePluginHost) {
    table.setHierarchySource?.(undefined, this.source)
  }
}
