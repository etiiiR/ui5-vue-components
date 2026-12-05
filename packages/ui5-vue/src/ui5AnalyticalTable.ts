import type { ODataEntity, ODataFilterInput, ODataListParameters } from '@ui5-vue/odata/model'
import type { ODataV2Model } from '@ui5-vue/odata/v2'
import type { ODataV2AnalyticalProperty } from '@ui5-vue/odata/v2Analytical'
import type { Ui5TableColumnDefinition, Ui5TableRowMode } from './ui5Table'
import type { Ui5TreeTableNode, Ui5TreeTablePage, Ui5TreeTableSource } from './ui5TreeTable'
import { serializeODataFilterInput } from '@ui5-vue/odata/model'
import { shallowReactive } from 'vue'

export interface Ui5AnalyticalColumnOptions extends Omit<Ui5TableColumnDefinition, 'property'> {
  leadingProperty: string
  summed?: boolean
  grouped?: boolean
  inResult?: boolean
  showIfGrouped?: boolean
  groupHeaderFormatter?: (value: unknown, row: ODataEntity) => string
}

export class Ui5AnalyticalColumn {
  readonly options: Ui5AnalyticalColumnOptions

  constructor(options: Ui5AnalyticalColumnOptions) {
    this.options = shallowReactive({ ...options })
  }

  getLeadingProperty() { return this.options.leadingProperty }
  getSummed() { return this.options.summed ?? false }
  getGrouped() { return this.options.grouped ?? false }
  getInResult() { return this.options.inResult ?? false }
  getShowIfGrouped() { return this.options.showIfGrouped ?? false }
  getGroupHeaderFormatter() { return this.options.groupHeaderFormatter }

  setLeadingProperty(value: string) {
    this.options.leadingProperty = value
    return this
  }

  setSummed(value: boolean) {
    this.options.summed = value
    return this
  }

  setGrouped(value: boolean) {
    this.options.grouped = value
    return this
  }

  setInResult(value: boolean) {
    this.options.inResult = value
    return this
  }

  setShowIfGrouped(value: boolean) {
    this.options.showIfGrouped = value
    return this
  }

  setGroupHeaderFormatter(value?: Ui5AnalyticalColumnOptions['groupHeaderFormatter']) {
    this.options.groupHeaderFormatter = value
    return this
  }
}

export interface Ui5AnalyticalTableProps {
  model: ODataV2Model
  entitySet: string
  tableBindingPath?: string
  columns?: readonly (Ui5AnalyticalColumnOptions | Ui5AnalyticalColumn)[]
  groupLevels?: readonly string[]
  parameters?: ODataListParameters
  filters?: ODataFilterInput
  pageSize?: number
  rowMode?: Ui5TableRowMode
  numberOfExpandedLevels?: number
  collapseRecursive?: boolean
  sumOnTop?: boolean
  showGrandTotal?: boolean
  grandTotalLabel?: string
  ariaLabelledBy?: string[]
}

export interface Ui5AnalyticalTableColumn {
  field: ODataV2AnalyticalProperty
  options: Ui5AnalyticalColumnOptions
}

export const analyticalDetailsKey = '@$ui5.analytical'
export const analyticalRowKey = '@$ui5.analytical.key'
export interface Ui5AnalyticalRowDetails {
  kind: 'group' | 'data' | 'subtotal' | 'total'
  groupValues: readonly unknown[]
  groupProperty?: string
  units?: Readonly<Record<string, unknown>>
}

export function createUi5AnalyticalTableSource(options: {
  model: Pick<ODataV2Model, 'readList'>
  path: string
  groups: readonly ODataV2AnalyticalProperty[]
  columns: readonly Ui5AnalyticalTableColumn[]
  filters?: ODataFilterInput
  parameters?: ODataListParameters
  pageSize: number
}): Ui5TreeTableSource & { loadTotals: (signal: AbortSignal) => Promise<ODataEntity[]> } {
  const { model, path, groups, columns, pageSize, parameters = {} } = options
  if (!Number.isSafeInteger(pageSize) || pageSize <= 0)
    throw new RangeError('Analytical table page size must be a positive integer.')
  const selected = columns.filter(column => column.options.visible !== false || column.options.inResult || groups.some(group => group.path === column.field.path))
  const dimensions = selected.flatMap(column => column.field.role === 'dimension' ? [column.field] : [])
  const measures = selected.filter(column => column.field.role === 'measure')
  const totals = measures.filter(column => column.options.summed)
  const groupPaths = new Set(groups.map(group => group.path))
  const leafAddsDimension = dimensions.some(dimension => !groupPaths.has(dimension.path))

  function projection(depth: number, leaf: boolean) {
    const visibleDimensions = leaf ? [...groups, ...dimensions] : groups.slice(0, depth)
    const projectedMeasures = leaf ? measures : totals
    return [...new Set([
      ...visibleDimensions.flatMap(field => [field.path, field.textPath]),
      ...projectedMeasures.flatMap(({ field }) => [field.path, field.unitPath]),
    ].filter((value): value is string => !!value))]
  }

  function query(select: string[], groupValues: readonly unknown[], leaf: boolean, units?: Readonly<Record<string, unknown>>): ODataListParameters {
    const parent = groups.slice(0, groupValues.length).map((dimension, index) => ({
      path: dimension.path,
      edmType: dimension.edmType,
      operator: 'EQ',
      value1: groupValues[index],
    }))
    for (const [path, value1] of Object.entries(units ?? {}))
      parent.push({ path, edmType: undefined, operator: 'EQ', value1 })
    const filters = [parameters.$filter ?? parameters.filter, serializeODataFilterInput(options.filters, '2.0'), serializeODataFilterInput(parent, '2.0')].filter(Boolean)
    const orderby = leaf ? parameters.$orderby ?? parameters.orderby : undefined
    return { ...parameters, $select: select, $filter: filters.map(filter => `(${filter})`).join(' and ') || undefined, $orderby: orderby, orderby: undefined, countMode: 'Inline' }
  }

  return {
    async load(parent, signal) {
      const prior = parent?.row[analyticalDetailsKey] as Ui5AnalyticalRowDetails | undefined
      const previous = prior?.groupValues ?? []
      const depth = previous.length + 1
      const group = groups[depth - 1]
      const hasChildren = !!group && (depth < groups.length || leafAddsDimension)
      const leaf = !group || !hasChildren
      const parameters = query(projection(depth, leaf), previous, leaf, prior?.units)
      const units = (leaf ? measures : totals).flatMap(({ field }) => field.unitPath ? [field.unitPath] : [])
      const identity = [...new Set([...(group ? groups.slice(0, depth) : [...groups, ...dimensions]).map(field => field.path), ...units])]
      async function read(offset: number, nextSignal: AbortSignal, continuation?: string, seen = new Set<string>()): Promise<Ui5TreeTablePage> {
        const page = await model.readList(path, offset, pageSize, parameters, nextSignal, continuation)
        const nodes: Ui5TreeTableNode[] = page.items.map((row) => {
          const groupValues = group ? [...previous, row[group.path] ?? null] : previous
          const details: Ui5AnalyticalRowDetails = {
            kind: group ? 'group' : 'data',
            groupValues,
            groupProperty: group?.path,
            units: { ...prior?.units, ...Object.fromEntries(units.flatMap(path => row[path] == null ? [] : [[path, row[path]]])) },
          }
          const key = JSON.stringify([depth, ...groupValues, ...identity.map(field => row[field] ?? null)])
          return { key, row: { ...row, [analyticalDetailsKey]: details, [analyticalRowKey]: key }, hasChildren }
        })
        const end = offset + nodes.length
        const next = page.nextLink
        if (next && seen.has(next))
          throw new Error('The analytical service returned a repeated continuation link.')
        const more = next || (nodes.length > 0 && (page.count === undefined ? nodes.length === pageSize : end < page.count))
        return { nodes, ...(more ? { next: (moreSignal: AbortSignal) => read(end, moreSignal, next, next ? new Set([...seen, next]) : seen) } : {}) }
      }
      return read(0, signal)
    },
    async loadTotals(signal) {
      if (!totals.length)
        return []
      const select = projection(0, false)
      const params = query(select, [], false)
      const rows: ODataEntity[] = []
      const seen = new Set<string>()
      let continuation: string | undefined
      do {
        const response: Awaited<ReturnType<typeof model.readList>> = await model.readList(path, rows.length, pageSize, params, signal, continuation)
        rows.push(...response.items)
        continuation = response.nextLink
        if (continuation && seen.has(continuation))
          throw new Error('The analytical service returned a repeated continuation link.')
        if (continuation)
          seen.add(continuation)
        if (!continuation && (!response.items.length || (response.count === undefined ? response.items.length < pageSize : rows.length >= response.count)))
          break
      } while (!signal.aborted)
      signal.throwIfAborted()
      const details: Ui5AnalyticalRowDetails = { kind: 'total', groupValues: [] }
      return rows.map((row, index) => ({ ...row, [analyticalDetailsKey]: details, [analyticalRowKey]: `total:${index}` }))
    },
  }
}
