import type { ODataV4DataAggregation } from '@ui5-vue/odata/model'
import { createODataV4Model } from '@ui5-vue/odata/v4'

const sales = [
  { Region: 'North', Channel: 'Online', Revenue: 60, Units: 3 },
  { Region: 'North', Channel: 'Store', Revenue: 140, Units: 7 },
  { Region: 'South', Channel: 'Online', Revenue: 200, Units: 10 },
]
export function createSalesAggregation(group: 'Region' | 'Channel'): ODataV4DataAggregation {
  return {
    group: { Region: {}, Channel: {} },
    groupLevels: [group],
    aggregate: {
      Revenue: { with: 'sum', unit: 'Currency', subtotals: true, grandTotal: true },
      Units: { with: 'sum', subtotals: false },
    },
  }
}

export function createODataV4AggregationFixture(onRead?: (url: URL) => void) {
  return createODataV4Model({
    serviceUrl: 'https://storybook.example.test/v4-sales/',
    fetch: async (input) => {
      const url = new URL(String(input))
      onRead?.(url)
      const apply = url.searchParams.get('$apply') ?? ''
      const filter = url.searchParams.get('$filter') ?? apply.split(/\/aggregate\(/, 1)[0] ?? ''
      const criteria = [...filter.matchAll(/(Region|Channel) eq '([^']+)'/g)]
      const dimensions = (apply.match(/groupby\(\(([^)]+)\)/)?.[1]?.split(',') ?? []).filter((path): path is 'Region' | 'Channel' => path === 'Region' || path === 'Channel')
      const groups = new Map<string, { Revenue: number, Units: number }>()
      for (const row of sales) {
        if (criteria.some(([, path, value]) => row[path as 'Region' | 'Channel'] !== value))
          continue
        const key = JSON.stringify(dimensions.map(path => row[path]))
        const group = groups.get(key) ?? { Revenue: 0, Units: 0 }
        group.Revenue += row.Revenue
        group.Units += row.Units
        groups.set(key, group)
      }
      const rows = [...groups].map(([key, row]) => {
        const values = JSON.parse(key) as string[]
        return {
          ...Object.fromEntries(dimensions.map((dim, index) => [dim, values[index]])),
          ...(apply.includes('Revenue') ? { Revenue: row.Revenue, Currency: 'USD' } : {}),
          ...(apply.includes('Units') ? { Units: row.Units } : {}),
        }
      })
      const offset = Number(url.searchParams.get('$skip') ?? 0)
      const size = Number(url.searchParams.get('$top') ?? rows.length)
      return Response.json({ 'value': rows.slice(offset, offset + size), '@odata.count': rows.length })
    },
  })
}
