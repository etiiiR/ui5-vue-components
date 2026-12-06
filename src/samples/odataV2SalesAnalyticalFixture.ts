import { createODataV2Model } from '@ui5-vue/odata/v2'

const sales = [
  { Region: 'North', Channel: 'Online', Revenue: 160, Units: 8 },
  { Region: 'North', Channel: 'Store', Revenue: 240, Units: 12 },
  { Region: 'South', Channel: 'Online', Revenue: 100, Units: 5 },
  { Region: 'South', Channel: 'Store', Revenue: 180, Units: 9 },
  { Region: 'East', Channel: 'Online', Revenue: 120, Units: 6 },
  { Region: 'East', Channel: 'Store', Revenue: 200, Units: 10 },
]
const metadata = `<?xml version="1.0" encoding="utf-8"?>
<edmx:Edmx xmlns:edmx="http://schemas.microsoft.com/ado/2007/06/edmx" xmlns:m="http://schemas.microsoft.com/ado/2007/08/dataservices/metadata" Version="1.0">
  <edmx:DataServices>
    <Schema Namespace="Sales" xmlns="http://schemas.microsoft.com/ado/2008/09/edm" xmlns:sap="http://www.sap.com/Protocols/SAPData">
      <EntityType Name="Sale" sap:semantics="aggregate">
        <Key><PropertyRef Name="ID"/></Key>
        <Property Name="ID" Type="Edm.String" Nullable="false"/>
        <Property Name="Region" Type="Edm.String" sap:aggregation-role="dimension" sap:label="Region"/>
        <Property Name="Channel" Type="Edm.String" sap:aggregation-role="dimension" sap:label="Channel"/>
        <Property Name="Revenue" Type="Edm.Decimal" Precision="12" Scale="2" sap:aggregation-role="measure" sap:unit="Currency" sap:label="Revenue"/>
        <Property Name="Currency" Type="Edm.String" sap:semantics="currency-code"/>
        <Property Name="Units" Type="Edm.Int32" sap:aggregation-role="measure" sap:label="Units sold"/>
      </EntityType>
      <EntityContainer Name="Service" m:IsDefaultEntityContainer="true"><EntitySet Name="Sales" EntityType="Sales.Sale"/></EntityContainer>
    </Schema>
    <Schema Namespace="Sales.Annotations" xmlns="http://docs.oasis-open.org/odata/ns/edm">
      <Annotations Target="Sales.Sale">
        <Annotation Term="com.sap.vocabularies.UI.v1.Chart">
          <Record>
            <PropertyValue Property="Title" String="Sales by region"/>
            <PropertyValue Property="ChartType" EnumMember="com.sap.vocabularies.UI.v1.ChartType/Column"/>
            <PropertyValue Property="Dimensions"><Collection><PropertyPath>Region</PropertyPath></Collection></PropertyValue>
            <PropertyValue Property="Measures"><Collection><PropertyPath>Revenue</PropertyPath></Collection></PropertyValue>
          </Record>
        </Annotation>
        <Annotation Term="com.sap.vocabularies.UI.v1.Chart" Qualifier="ByChannel">
          <Record>
            <PropertyValue Property="Title" String="Units by channel"/>
            <PropertyValue Property="ChartType" EnumMember="com.sap.vocabularies.UI.v1.ChartType/Donut"/>
            <PropertyValue Property="Dimensions"><Collection><PropertyPath>Channel</PropertyPath></Collection></PropertyValue>
            <PropertyValue Property="Measures"><Collection><PropertyPath>Units</PropertyPath></Collection></PropertyValue>
          </Record>
        </Annotation>
        <Annotation Term="com.sap.vocabularies.UI.v1.PresentationVariant" Qualifier="Channel">
          <Record><PropertyValue Property="Visualizations"><Collection>
            <AnnotationPath>@com.sap.vocabularies.UI.v1.Chart#ByChannel</AnnotationPath>
            <AnnotationPath>@com.sap.vocabularies.UI.v1.LineItem</AnnotationPath>
          </Collection></PropertyValue></Record>
        </Annotation>
        <Annotation Term="com.sap.vocabularies.UI.v1.LineItem"><Collection>
          <Record><PropertyValue Property="Value" Path="Region"/></Record>
          <Record><PropertyValue Property="Value" Path="Channel"/></Record>
          <Record><PropertyValue Property="Value" Path="Revenue"/></Record>
          <Record><PropertyValue Property="Value" Path="Units"/></Record>
        </Collection></Annotation>
        <Annotation Term="com.sap.vocabularies.UI.v1.SelectionFields"><Collection><PropertyPath>Region</PropertyPath></Collection></Annotation>
      </Annotations>
    </Schema>
  </edmx:DataServices>
</edmx:Edmx>`

export function createODataV2SalesAnalyticalFixture(onRead?: (url: URL) => void, maxPageSize?: number) {
  return createODataV2Model({
    serviceUrl: 'https://storybook.example.test/analytics/',
    defaultCountMode: 'Inline',
    useBatch: false,
    tokenHandling: false,
    async fetch(input) {
      const url = new URL(String(input))
      onRead?.(url)
      if (url.pathname.endsWith('/$metadata'))
        return new Response(metadata, { headers: { 'content-type': 'application/xml' } })
      if (!url.pathname.endsWith('/Sales'))
        return Response.json({ error: { message: 'Unknown analytical collection.' } }, { status: 404 })
      const query = url.searchParams
      const select = query.get('$select')?.split(',') ?? ['Region', 'Channel', 'Revenue', 'Units', 'Currency']
      const dimensions = (['Region', 'Channel'] as const).filter(field => select.includes(field))
      const filter = query.get('$filter') ?? ''
      const filters = [...filter.matchAll(/(Region|Channel) eq '([^']+)'/g)]
      const search = query.get('search')?.toLowerCase()
      const groups = new Map<string, { Revenue: number, Units: number }>()
      for (const row of sales) {
        if (filters.some(([, field, value]) => row[field as 'Region' | 'Channel'] !== value)
          || (search && ![row.Region, row.Channel].some(value => value.toLowerCase().includes(search)))) {
          continue
        }
        const key = JSON.stringify(dimensions.map(field => row[field]))
        const group = groups.get(key) ?? { Revenue: 0, Units: 0 }
        group.Revenue += row.Revenue
        group.Units += row.Units
        groups.set(key, group)
      }
      const rows = [...groups].map(([key, values], index) => {
        const categories = JSON.parse(key) as string[]
        return {
          __metadata: { uri: `Sales('${index}')`, type: 'Sales.Sale' },
          ...Object.fromEntries(dimensions.map((name, index) => [name, categories[index]])),
          ...(select.includes('Revenue') ? { Revenue: values.Revenue.toFixed(2) } : {}),
          ...(select.includes('Units') ? { Units: values.Units } : {}),
          ...(select.includes('Currency') ? { Currency: 'USD' } : {}),
        }
      })
      const offset = Number(query.get('$skiptoken') ?? query.get('$skip') ?? 0)
      const requestedSize = Number(query.get('$top') ?? 100)
      const size = Math.min(requestedSize, maxPageSize ?? requestedSize)
      const results = rows.slice(offset, offset + size)
      const next = new URL(url)
      next.searchParams.delete('$skip')
      next.searchParams.set('$skiptoken', String(offset + size))
      return Response.json({ d: { results, __count: String(rows.length), ...(offset + size < rows.length ? { __next: next.href } : {}) } })
    },
  })
}
