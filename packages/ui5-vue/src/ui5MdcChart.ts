import type { ODataAnalyticalAggregationMethod } from '@ui5-vue/odata/analyticalSeries'
import type { ODataFilterDescriptor } from '@ui5-vue/odata/model'
import type { ODataV4Model } from '@ui5-vue/odata/v4'
import { odataAnalyticalAggregationMethods } from '@ui5-vue/odata/analyticalSeries'
import { formatODataSearchText, serializeODataFilterInput } from '@ui5-vue/odata/model'

interface ChartProperty {
  key: string
  label: string
  path: string
  dataType?: string
  unitPath?: string
}

export type Ui5MdcChartVisualization = 'Bar' | 'Column' | 'Line' | 'Donut' | 'Pie'

export type Ui5MdcChartProperty = (ChartProperty & { kind: 'dimension' }) | (ChartProperty & { kind: 'measure', method?: ODataAnalyticalAggregationMethod })
export type Ui5MdcChartValue = string | number | boolean | null
export type Ui5MdcChartRow = Readonly<Record<string, Ui5MdcChartValue>>

export interface Ui5MdcChartQuery {
  dimensions: readonly Extract<Ui5MdcChartProperty, { kind: 'dimension' }>[]
  measures: readonly Extract<Ui5MdcChartProperty, { kind: 'measure' }>[]
  filters?: readonly ODataFilterDescriptor[]
  searchText?: string
  signal: AbortSignal
}

export interface Ui5MdcChartDelegate {
  fetchProperties: (signal: AbortSignal) => readonly Ui5MdcChartProperty[] | Promise<readonly Ui5MdcChartProperty[]>
  fetchData: (query: Ui5MdcChartQuery) => readonly Ui5MdcChartRow[] | Promise<readonly Ui5MdcChartRow[]>
}

function pathValue(row: Record<string, unknown>, path: string) {
  return path.split('/').reduce<unknown>((source, key) => source && typeof source === 'object' ? (source as Record<string, unknown>)[key] : undefined, row)
}

const propertyPath = /^[a-z_]\w*(?:\/[a-z_]\w*)*$/i

/** OData V4 delegate for explicit group and aggregate properties. */
export function createUi5ODataV4ChartDelegate(options: {
  model: Pick<ODataV4Model, 'read'>
  path: string
  properties: Ui5MdcChartDelegate['fetchProperties']
}): Ui5MdcChartDelegate {
  return {
    fetchProperties: options.properties,
    async fetchData({ dimensions, measures, filters, searchText, signal }) {
      if ([...dimensions, ...measures].some(property => !propertyPath.test(property.path)))
        throw new TypeError('Invalid chart property path.')
      const aggregate = measures.map(({ path, method = 'sum' }, index) => {
        if (!odataAnalyticalAggregationMethods.includes(method))
          throw new TypeError('Invalid chart aggregation method.')
        return `${path} with ${method} as Ui5ChartMeasure${index}`
      })
      const search = formatODataSearchText(searchText)
      const filter = serializeODataFilterInput(filters, '4.0')
      const apply = [
        search ? `search(${search})` : '',
        filter ? `filter(${filter})` : '',
        `groupby((${dimensions.map(dimension => dimension.path).join(',')}),aggregate(${aggregate.join(',')}))`,
      ].filter(Boolean).join('/')
      const result = await options.model.read<{ value: Record<string, unknown>[] }>(options.path, { $apply: apply }, { signal })
      return result.value.map(row => Object.fromEntries([
        ...dimensions.map((dimension) => {
          const value = pathValue(row, dimension.path)
          return [dimension.key, typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean' ? value : null] as const
        }),
        ...measures.map((measure, index) => {
          const value = row[`Ui5ChartMeasure${index}`]
          return [measure.key, typeof value === 'string' || typeof value === 'number' ? value : null] as const
        }),
      ]))
    },
  }
}
