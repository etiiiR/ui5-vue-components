import { createODataV4Model } from '@ui5-vue/odata/v4'

/** Product rows for the Ui5DataTable samples: names, categories, prices, stock, availability and release dates. */
export function createDataTableProducts(count = 240) {
  const categories = ['Laptops', 'Monitors', 'Printers', 'Accessories', 'Tablets']
  const names = ['Notebook Basic', 'Ergo Screen', 'Laser Allround', 'Comfort Mouse', 'Smart Tablet', 'Flat Watch', 'Power Station']
  return Array.from({ length: count }, (_, index) => {
    const id = index + 1
    return {
      ID: id,
      Name: `${names[index % names.length]} ${10 + (index % 17)}`,
      Category: categories[index % categories.length]!,
      Price: Math.round(((index * 37) % 1900 + 49.99) * 100) / 100,
      Stock: (index * 13) % 120,
      Available: index % 3 !== 0,
      ReleaseDate: new Date(Date.UTC(2024, index % 12, (index % 27) + 1)).toISOString().slice(0, 10),
    }
  })
}

const metadata = `<?xml version="1.0" encoding="utf-8"?>
<edmx:Edmx Version="4.0" xmlns:edmx="http://docs.oasis-open.org/odata/ns/edmx">
  <edmx:Reference Uri="https://sap.github.io/odata-vocabularies/vocabularies/Common.xml">
    <edmx:Include Alias="Common" Namespace="com.sap.vocabularies.Common.v1"/>
  </edmx:Reference>
  <edmx:Reference Uri="https://sap.github.io/odata-vocabularies/vocabularies/UI.xml">
    <edmx:Include Alias="UI" Namespace="com.sap.vocabularies.UI.v1"/>
  </edmx:Reference>
  <edmx:DataServices>
    <Schema Namespace="CatalogService" xmlns="http://docs.oasis-open.org/odata/ns/edm">
      <EntityContainer Name="EntityContainer">
        <EntitySet Name="Products" EntityType="CatalogService.Products"/>
        <EntitySet Name="Campaigns" EntityType="CatalogService.Campaign">
          <NavigationPropertyBinding Path="Alternatives" Target="Products"/>
        </EntitySet>
      </EntityContainer>
      <EntityType Name="Campaign">
        <Key><PropertyRef Name="ID"/></Key>
        <Property Name="ID" Type="Edm.Int32" Nullable="false"/>
        <Property Name="Name" Type="Edm.String"/>
        <Property Name="Subtitle" Type="Edm.String"/>
        <NavigationProperty Name="Products" Type="Collection(CatalogService.Products)" ContainsTarget="true"/>
        <NavigationProperty Name="Alternatives" Type="Collection(CatalogService.Products)"/>
      </EntityType>
      <EntityType Name="Products">
        <Key><PropertyRef Name="ID"/></Key>
        <Property Name="ID" Type="Edm.Int32" Nullable="false"/>
        <Property Name="Name" Type="Edm.String" MaxLength="60"/>
        <Property Name="Category" Type="Edm.String" MaxLength="30"/>
        <Property Name="Price" Type="Edm.Decimal" Precision="9" Scale="2"/>
        <Property Name="Stock" Type="Edm.Int32"/>
        <Property Name="Available" Type="Edm.Boolean"/>
        <Property Name="ReleaseDate" Type="Edm.Date"/>
      </EntityType>
      <Annotations Target="CatalogService.Products/ID"><Annotation Term="Common.Label" String="Product ID"/></Annotations>
      <Annotations Target="CatalogService.Products/Name"><Annotation Term="Common.Label" String="Product"/></Annotations>
      <Annotations Target="CatalogService.Products/Category"><Annotation Term="Common.Label" String="Category"/></Annotations>
      <Annotations Target="CatalogService.Products/Price"><Annotation Term="Common.Label" String="Price"/></Annotations>
      <Annotations Target="CatalogService.Products/Stock"><Annotation Term="Common.Label" String="In Stock"/></Annotations>
      <Annotations Target="CatalogService.Products/Available"><Annotation Term="Common.Label" String="Available"/></Annotations>
      <Annotations Target="CatalogService.Products/ReleaseDate"><Annotation Term="Common.Label" String="Release Date"/></Annotations>
      <Annotations Target="CatalogService.Products">
        <Annotation Term="UI.LineItem">
          <Collection>
            <Record Type="UI.DataField"><PropertyValue Property="Value" Path="ID"/></Record>
            <Record Type="UI.DataField"><PropertyValue Property="Value" Path="Name"/></Record>
            <Record Type="UI.DataField"><PropertyValue Property="Value" Path="Category"/></Record>
            <Record Type="UI.DataField"><PropertyValue Property="Value" Path="Price"/></Record>
            <Record Type="UI.DataField"><PropertyValue Property="Value" Path="Stock"/></Record>
            <Record Type="UI.DataField"><PropertyValue Property="Value" Path="Available"/></Record>
            <Record Type="UI.DataField"><PropertyValue Property="Value" Path="ReleaseDate"/></Record>
          </Collection>
        </Annotation>
      </Annotations>
    </Schema>
  </edmx:DataServices>
</edmx:Edmx>`

/**
 * An in-memory OData V4 catalog service for the Ui5DataTable samples: metadata with UI.LineItem and labels, and a
 * Products set answering `$skip`, `$top`, `$count` and `$orderby`. `onRequest` sees each query (for example to show
 * the `$filter` the table sends). Optional navigation collections support the nested demo's Product ID equality filter.
 */
export function createDataTableProductsService(
  onRequest?: (query: URLSearchParams) => void,
  collections?: Readonly<Record<string, ReturnType<typeof createDataTableProducts>>>,
  campaigns: readonly { ID: number, Name: string, Subtitle?: string }[] = [],
) {
  const products = createDataTableProducts()
  return createODataV4Model({
    serviceUrl: 'https://storybook.example.test/catalog/',
    fetch: async (resource) => {
      const url = new URL(String(resource))
      if (url.pathname.endsWith('/$metadata'))
        return new Response(metadata, { headers: { 'content-type': 'application/xml' } })
      onRequest?.(url.searchParams)
      const isCount = url.pathname.endsWith('/$count')
      const collectionPath = url.pathname.slice('/catalog'.length).replace(/\/\$count$/, '')
      if (collectionPath === '/Campaigns')
        return Response.json({ value: campaigns })
      const source = collections && collectionPath !== '/Products' ? collections[collectionPath] ?? [] : products
      const id = collections && url.searchParams.get('$filter')?.match(/\bID eq (\d+)\b/)?.[1]
      const filtered = id ? source.filter(row => row.ID === Number(id)) : source
      if (isCount)
        return new Response(String(filtered.length), { headers: { 'content-type': 'text/plain' } })
      const [path, direction] = (url.searchParams.get('$orderby') ?? '').split(' ') as [keyof typeof products[number] | '', string | undefined]
      const sorted = path ? [...filtered].sort((a, b) => (a[path] > b[path] ? 1 : a[path] < b[path] ? -1 : 0) * (direction === 'desc' ? -1 : 1)) : filtered
      const skip = Number(url.searchParams.get('$skip') ?? 0)
      const top = Number(url.searchParams.get('$top') ?? sorted.length)
      return Response.json({ '@odata.count': sorted.length, 'value': sorted.slice(skip, skip + top) })
    },
  })
}
