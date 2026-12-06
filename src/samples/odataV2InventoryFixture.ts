import { createODataV2Model } from '@ui5-vue/odata/v2'

const inventory = [
  { ID: 1, Name: 'Wooden pallet', Category: 'Packaging', CategoryCode: 'PK', Quantity: 21, Unit: 'EA', Available: true },
  { ID: 2, Name: 'Plastic crate', Category: 'Packaging', CategoryCode: 'PK', Quantity: 7, Unit: 'EA', Available: true },
  { ID: 3, Name: 'Pallet jack', Category: 'Equipment', CategoryCode: 'EQ', Quantity: 3, Unit: 'EA', Available: false },
]
const categories = [{ Code: 'EQ', Label: 'Equipment' }, { Code: 'PK', Label: 'Packaging' }, { Code: 'SP', Label: 'Spare parts' }]
const metadata = `<?xml version="1.0" encoding="utf-8"?>
<edmx:Edmx xmlns:edmx="http://schemas.microsoft.com/ado/2007/06/edmx" xmlns:m="http://schemas.microsoft.com/ado/2007/08/dataservices/metadata" Version="1.0">
  <edmx:DataServices>
    <Schema xmlns="http://schemas.microsoft.com/ado/2008/09/edm" xmlns:sap="http://www.sap.com/Protocols/SAPData" Namespace="Inventory">
      <EntityType Name="Product">
        <Key><PropertyRef Name="ID"/></Key>
        <Property Name="ID" Type="Edm.Int32" Nullable="false" sap:label="Identifier" sap:updatable="false"/>
        <Property Name="Name" Type="Edm.String" Nullable="false" MaxLength="48" sap:label="Product"/>
        <Property Name="Category" Type="Edm.String" sap:label="Category"/>
        <Property Name="CategoryCode" Type="Edm.String" sap:label="Category" sap:text="Category"/>
        <Property Name="Quantity" Type="Edm.Int32" sap:label="Quantity" sap:unit="Unit"/>
        <Property Name="Unit" Type="Edm.String" sap:label="Unit"/>
        <Property Name="Available" Type="Edm.Boolean" Nullable="false" sap:label="Available"/>
        <Property Name="StockDate" Type="Edm.DateTime" sap:display-format="Date" sap:label="Stock date"/>
        <NavigationProperty Name="Tags" Relationship="Inventory.ProductTags" FromRole="Product" ToRole="Tags"/>
      </EntityType>
      <EntityType Name="Category">
        <Key><PropertyRef Name="Code"/></Key>
        <Property Name="Code" Type="Edm.String" sap:text="Label"/>
        <Property Name="Label" Type="Edm.String"/>
      </EntityType>
      <EntityType Name="Tag">
        <Key><PropertyRef Name="ID"/></Key>
        <Property Name="ID" Type="Edm.Int32" Nullable="false"/>
        <Property Name="Code" Type="Edm.String" sap:label="Tags" sap:text="Label"/>
        <Property Name="Label" Type="Edm.String"/>
      </EntityType>
      <Association Name="ProductTags">
        <End Role="Product" Type="Inventory.Product" Multiplicity="1"/>
        <End Role="Tags" Type="Inventory.Tag" Multiplicity="*"/>
      </Association>
      <EntityContainer Name="Service" m:IsDefaultEntityContainer="true">
        <EntitySet Name="Products" EntityType="Inventory.Product"/>
        <EntitySet Name="Categories" EntityType="Inventory.Category"/>
        <EntitySet Name="TagAssignments" EntityType="Inventory.Tag"/>
        <AssociationSet Name="ProductTags" Association="Inventory.ProductTags">
          <End Role="Product" EntitySet="Products"/>
          <End Role="Tags" EntitySet="TagAssignments"/>
        </AssociationSet>
      </EntityContainer>
    </Schema>
    <Schema Namespace="Inventory.Annotations" xmlns="http://docs.oasis-open.org/odata/ns/edm">
      <Annotations Target="Inventory.Product">
        <Annotation Term="com.sap.vocabularies.UI.v1.HeaderInfo"><Record>
          <PropertyValue Property="Title"><Record><PropertyValue Property="Value" Path="Name"/></Record></PropertyValue>
        </Record></Annotation>
        <Annotation Term="com.sap.vocabularies.UI.v1.Facets"><Collection>
          <Record Type="com.sap.vocabularies.UI.v1.ReferenceFacet">
            <PropertyValue Property="ID" String="General"/>
            <PropertyValue Property="Label" String="General"/>
            <PropertyValue Property="Target" AnnotationPath="@com.sap.vocabularies.UI.v1.Identification"/>
          </Record>
          <Record Type="com.sap.vocabularies.UI.v1.ReferenceFacet">
            <PropertyValue Property="ID" String="Tags"/>
            <PropertyValue Property="Label" String="Tags"/>
            <PropertyValue Property="Target" AnnotationPath="Tags/@com.sap.vocabularies.UI.v1.LineItem"/>
          </Record>
        </Collection></Annotation>
        <Annotation Term="com.sap.vocabularies.UI.v1.Identification"><Collection>
          <Record><PropertyValue Property="Value" Path="Name"/></Record>
          <Record><PropertyValue Property="Value" Path="CategoryCode"/></Record>
          <Record><PropertyValue Property="Value" Path="Quantity"/></Record>
        </Collection></Annotation>
        <Annotation Term="com.sap.vocabularies.UI.v1.LineItem">
          <Collection>
            <Record Type="com.sap.vocabularies.UI.v1.DataField"><PropertyValue Property="Value" Path="Name"/></Record>
            <Record Type="com.sap.vocabularies.UI.v1.DataField"><PropertyValue Property="Value" Path="Category"/></Record>
            <Record Type="com.sap.vocabularies.UI.v1.DataField"><PropertyValue Property="Value" Path="Quantity"/></Record>
          </Collection>
        </Annotation>
        <Annotation Term="com.sap.vocabularies.UI.v1.SelectionFields"><Collection><PropertyPath>Category</PropertyPath></Collection></Annotation>
      </Annotations>
      <Annotations Target="Inventory.Tag">
        <Annotation Term="com.sap.vocabularies.UI.v1.LineItem"><Collection>
          <Record><PropertyValue Property="Value" Path="Label"/></Record>
        </Collection></Annotation>
      </Annotations>
      <Annotations Target="Inventory.Product/CategoryCode">
        <Annotation Term="com.sap.vocabularies.UI.v1.TextArrangement" EnumMember="com.sap.vocabularies.UI.v1.TextArrangementType/TextLast"/>
        <Annotation Term="com.sap.vocabularies.Common.v1.ValueList">
          <Record>
            <PropertyValue Property="CollectionPath" String="Categories"/>
            <PropertyValue Property="Label" String="Categories"/>
            <PropertyValue Property="Parameters"><Collection>
              <Record Type="com.sap.vocabularies.Common.v1.ValueListParameterInOut">
                <PropertyValue Property="LocalDataProperty" PropertyPath="CategoryCode"/>
                <PropertyValue Property="ValueListProperty" String="Code"/>
              </Record>
              <Record Type="com.sap.vocabularies.Common.v1.ValueListParameterDisplayOnly">
                <PropertyValue Property="ValueListProperty" String="Label"/>
              </Record>
            </Collection></PropertyValue>
          </Record>
        </Annotation>
      </Annotations>
      <Annotations Target="Inventory.Tag/Code">
        <Annotation Term="com.sap.vocabularies.Common.v1.ValueList">
          <Record>
            <PropertyValue Property="CollectionPath" String="Categories"/>
            <PropertyValue Property="Label" String="Categories"/>
            <PropertyValue Property="Parameters"><Collection>
              <Record Type="com.sap.vocabularies.Common.v1.ValueListParameterInOut">
                <PropertyValue Property="LocalDataProperty" PropertyPath="Code"/>
                <PropertyValue Property="ValueListProperty" String="Code"/>
              </Record>
              <Record Type="com.sap.vocabularies.Common.v1.ValueListParameterDisplayOnly">
                <PropertyValue Property="ValueListProperty" String="Label"/>
              </Record>
            </Collection></PropertyValue>
          </Record>
        </Annotation>
      </Annotations>
    </Schema>
  </edmx:DataServices>
</edmx:Edmx>`

export function createODataV2InventoryFixture(onRequest?: (url: URL, request?: RequestInit) => void) {
  const rows = inventory.map(row => ({ ...row, StockDate: '/Date(1767225600000)/', __metadata: { uri: `Products(${row.ID})`, type: 'Inventory.Product' } }))
  let tagId = 0
  function tag(ProductID: number, item: typeof categories[number]) {
    const ID = ++tagId
    return { ID, ProductID, ...item, __metadata: { uri: `TagAssignments(${ID})`, type: 'Inventory.Tag' } }
  }
  const tags = [tag(1, categories[1]!), tag(2, categories[0]!)]
  return createODataV2Model({
    serviceUrl: 'https://storybook.example.test/inventory/',
    useBatch: false,
    tokenHandling: false,
    fetch: async (resource, request) => {
      const url = new URL(String(resource))
      onRequest?.(url, request)
      if (url.pathname.endsWith('/$metadata'))
        return new Response(metadata, { headers: { 'content-type': 'application/xml' } })
      const assignment = /\/TagAssignments\((\d+)\)$/.exec(url.pathname)
      if (assignment && request?.method === 'DELETE') {
        const index = tags.findIndex(row => row.ID === Number(assignment[1]))
        if (index < 0)
          return Response.json({ error: { message: 'Tag assignment not found.' } }, { status: 404 })
        tags.splice(index, 1)
        return new Response(null, { status: 204 })
      }
      const navigation = /\/Products\((\d+)\)\/Tags$/.exec(url.pathname)
      if (navigation) {
        const product = Number(navigation[1])
        if (request?.method === 'POST') {
          const update = JSON.parse(String(request.body)) as { Code: string }
          const category = categories.find(value => value.Code === update.Code)
          if (!category)
            return Response.json({ error: { message: 'Tag code not found.' } }, { status: 400 })
          if (tags.some(row => row.ProductID === product && row.Code === category.Code))
            return Response.json({ error: { message: 'Tag already assigned.' } }, { status: 409 })
          const row = tag(product, category)
          tags.push(row)
          return Response.json({ d: row }, { status: 201 })
        }
        const matches = tags.filter(row => row.ProductID === product)
        const start = Number(url.searchParams.get('$skip') ?? 0)
        const size = Number(url.searchParams.get('$top') ?? matches.length)
        return Response.json({ d: { results: matches.slice(start, start + size), __count: String(matches.length) } })
      }
      const tagCount = /\/Products\((\d+)\)\/Tags\/\$count$/.exec(url.pathname)
      if (tagCount)
        return new Response(String(tags.filter(row => row.ProductID === Number(tagCount[1])).length))
      const item = /\/Products\((\d+)\)$/.exec(url.pathname)
      if (item) {
        const row = rows.find(row => row.ID === Number(item[1]))
        if (!row)
          return Response.json({ error: { message: 'Product not found.' } }, { status: 404 })
        if (request?.method === 'MERGE' && typeof request.body === 'string') {
          const update = JSON.parse(request.body) as Partial<typeof row>
          if (update.Name === 'Restricted') {
            const message = 'This product name is reserved.'
            return Response.json({ error: { code: 'INVENTORY_NAME_RESERVED', message: { value: message }, innererror: { errordetails: [{ code: 'INVENTORY_NAME_RESERVED', message, propertyref: 'Name', severity: 'error' }] } } }, { status: 400 })
          }
          Object.assign(row, update)
          if (update.CategoryCode)
            row.Category = categories.find(category => category.Code === update.CategoryCode)?.Label ?? update.CategoryCode
          return new Response(null, { status: 204 })
        }
        return Response.json({ d: row })
      }
      const query = url.searchParams.get('$filter') ?? ''
      if (url.pathname.endsWith('/Categories')) {
        const term = /substringof\('([^']+)'/.exec(query)?.[1]?.toLowerCase()
        const results = term ? categories.filter(item => item.Label.toLowerCase().includes(term) || item.Code.toLowerCase().includes(term)) : categories
        return Response.json({ d: { results } })
      }
      const category = /Category eq '([^']+)'/.exec(query)?.[1]
      const matches = category ? rows.filter(row => row.Category === category) : [...rows]
      const order = url.searchParams.get('$orderby') ?? ''
      if (order === 'Quantity asc' || order === 'Quantity desc')
        matches.sort((a, b) => (a.Quantity - b.Quantity) * (order.endsWith('asc') ? 1 : -1))
      if (url.pathname.endsWith('/Products/$count'))
        return new Response(String(matches.length))
      if (!url.pathname.endsWith('/Products'))
        return Response.json({ error: { message: 'Unknown inventory resource.' } }, { status: 404 })
      const offset = Number(url.searchParams.get('$skip') ?? 0)
      const count = Number(url.searchParams.get('$top') ?? matches.length)
      return Response.json({ d: { results: matches.slice(offset, offset + count), __count: String(matches.length) } })
    },
  })
}
