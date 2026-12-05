import type { ODataFilterDescriptor, ODataListParameters, ODataSorter } from '@ui5-vue/odata/model'
import type { ODataV2Model } from '@ui5-vue/odata/v2'
import type { Ui5MdcChartProperty, Ui5MdcChartVisualization } from './ui5MdcChart'
import type { Ui5SmartTableFilterBar } from './ui5SmartTable'
import { resolveODataV2AnalyticalMetadata } from '@ui5-vue/odata/v2Analytical'

export interface Ui5SmartChartProps {
  model: ODataV2Model
  entitySet: string
  chartBindingPath?: string
  chartQualifier?: string
  chartType?: Ui5MdcChartVisualization
  header?: string
  smartFilterBar?: Ui5SmartTableFilterBar | null
  filters?: readonly ODataFilterDescriptor[]
  enableAutoBinding?: boolean
  noData?: string
  pageSize?: number
  listParameters?: ODataListParameters
}

export interface Ui5SmartChartBindingParams {
  path: string
  filters: ODataFilterDescriptor[]
  sorter: ODataSorter[]
  parameters: ODataListParameters
  preventChartBind?: boolean
}

export interface Ui5SmartChartRebindEvent {
  bindingParams: Ui5SmartChartBindingParams
  preventDefault: () => void
}

export interface Ui5SmartChartMetadata {
  title?: string
  chartType: Ui5MdcChartVisualization
  dimensionKeys: string[]
  measureKeys: string[]
  properties: Ui5MdcChartProperty[]
}

const chartTerm = 'com.sap.vocabularies.UI.v1.Chart'
function record(value: unknown) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : undefined
}
function annotationString(value: unknown): string | undefined {
  if (typeof value === 'string')
    return value
  const item = record(value)
  const candidate = item?.PropertyPath ?? item?.$PropertyPath ?? item?.String ?? item?.EnumMember
  return typeof candidate === 'string' ? candidate : undefined
}
function propertyKeys(value: unknown) {
  return Array.isArray(value)
    ? value.flatMap((item) => {
        const key = annotationString(item)
        return key ? [key] : []
      })
    : []
}

export async function readUi5SmartChartMetadata(model: ODataV2Model, path: string, qualifier?: string): Promise<Ui5SmartChartMetadata> {
  const { dimensions, measures, annotations } = await resolveODataV2AnalyticalMetadata(model, path)
  const term = qualifier ? `${chartTerm}#${qualifier}` : chartTerm
  const chart = record(annotations[term])
  if (qualifier && !chart)
    throw new Error(`Chart annotation "${qualifier}" was not found on ${path}.`)
  if (!dimensions.length || !measures.length)
    throw new Error(`The analytical entity set ${path} requires at least one dimension and one measure.`)
  const dimensionKeys = propertyKeys(chart?.Dimensions).filter(key => dimensions.some(field => field.path === key))
  const measureKeys = propertyKeys(chart?.Measures).filter(key => measures.some(field => field.path === key))
  const configuredType = annotationString(chart?.ChartType)?.split('/').at(-1)
  const chartType = configuredType === 'Line' || configuredType === 'Column' || configuredType === 'Donut' ? configuredType : 'Bar'
  return {
    title: annotationString(chart?.Title),
    chartType,
    dimensionKeys: dimensionKeys.length ? dimensionKeys : [dimensions[0]!.path],
    measureKeys: measureKeys.length ? measureKeys : [measures[0]!.path],
    properties: [...dimensions, ...measures].map(field => ({ key: field.path, path: field.path, label: field.label, dataType: field.edmType, kind: field.role, unitPath: field.unitPath })),
  }
}

export async function readUi5SmartChartRows(model: ODataV2Model, query: Ui5SmartChartBindingParams, properties: readonly Ui5MdcChartProperty[], pageSize: number, signal: AbortSignal) {
  const options = query.parameters
  const configured = typeof options.$select === 'string' ? options.$select.split(',') : options.$select ?? []
  const select = [...new Set([...properties.flatMap(field => [field.path, field.unitPath].filter((path): path is string => !!path)), ...configured.map(path => path.trim()).filter(Boolean)])]
  const queryOptions: ODataListParameters = { ...options, $select: select }
  const result = []
  const continuations = new Set<string>()
  let continuation: string | undefined
  do {
    signal.throwIfAborted()
    const page: Awaited<ReturnType<typeof model.readList>> = await model.readList(query.path, result.length, pageSize, queryOptions, signal, continuation)
    result.push(...page.items)
    continuation = page.nextLink
    if (continuation && continuations.has(continuation))
      throw new Error('The analytical service returned a repeated continuation link.')
    if (continuation)
      continuations.add(continuation)
    if (!continuation && (!page.items.length || (page.count !== undefined ? result.length >= page.count : page.items.length < pageSize)))
      break
  } while (!signal.aborted)
  signal.throwIfAborted()
  const fields = [...new Set(properties.flatMap(field => [field.path, field.unitPath].filter((path): path is string => !!path)))]
  return result.map(row => Object.fromEntries(fields.map((path) => {
    const value = row[path]
    return [path, typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' ? value : null]
  })))
}
