import { Ui5ODataV4Hierarchy } from '@ui5-vue/components/ui5ODataV4Hierarchy'
import { createODataV4Model } from '@ui5-vue/odata/v4'

const metadata = `<?xml version="1.0" encoding="utf-8"?>
<edmx:Edmx xmlns:edmx="http://docs.oasis-open.org/odata/ns/edmx" Version="4.0">
  <edmx:DataServices><Schema xmlns="http://docs.oasis-open.org/odata/ns/edm" Namespace="Warehouse">
    <EntityType Name="Node">
      <Key><PropertyRef Name="ID"/></Key>
      <Property Name="ID" Type="Edm.String" Nullable="false"/>
      <Property Name="Name" Type="Edm.String"/>
      <Property Name="State" Type="Edm.String"/>
      <NavigationProperty Name="Parent" Type="Warehouse.Node"/>
      <Annotation Term="Org.OData.Aggregation.V1.RecursiveHierarchy" Qualifier="Org">
        <Record><PropertyValue Property="NodeProperty" PropertyPath="ID"/><PropertyValue Property="ParentNavigationProperty" NavigationPropertyPath="Parent"/></Record>
      </Annotation>
      <Annotation Term="com.sap.vocabularies.Hierarchy.v1.RecursiveHierarchy" Qualifier="Org">
        <Record><PropertyValue Property="DrillState" Path="State"/></Record>
      </Annotation>
    </EntityType>
    <EntityContainer Name="Service"><EntitySet Name="Nodes" EntityType="Warehouse.Node"/></EntityContainer>
  </Schema></edmx:DataServices>
</edmx:Edmx>`

export function createWarehouseHierarchyFixture(options: { onRead?: (url: URL) => void, failFirstChild?: boolean } = {}) {
  let failed = false
  const model = createODataV4Model({
    serviceUrl: 'https://storybook.example.test/hierarchy/',
    groupId: '$direct',
    fetch: async (resource) => {
      const url = new URL(String(resource))
      options.onRead?.(url)
      if (url.pathname.endsWith('/$metadata'))
        return new Response(metadata, { headers: { 'content-type': 'application/xml' } })
      const apply = url.searchParams.get('$apply') ?? ''
      if (url.searchParams.get('$skiptoken') === 'root-2')
        return Response.json({ value: [{ ID: 'west', Name: 'West warehouse', State: 'leaf' }] })
      if (apply.includes('.TopLevels(')) {
        return Response.json({
          '@odata.nextLink': 'Nodes?$skiptoken=root-2',
          'value': [{ ID: 'central', Name: 'Central warehouse', State: 'collapsed' }],
        })
      }
      if (apply.includes('filter(ID eq \'central\')')) {
        if (options.failFirstChild && !failed) {
          failed = true
          return Response.json({ error: { message: 'Could not load warehouse aisles.' } }, { status: 503 })
        }
        return Response.json({ '@odata.count': 1, 'value': [{ ID: 'a', Name: 'Aisle A', State: 'leaf' }] })
      }
      return Response.json({ error: { message: 'Unexpected hierarchy query.' } }, { status: 400 })
    },
  })
  return new Ui5ODataV4Hierarchy({ model, path: '/Nodes', hierarchyQualifier: 'Org', pageSize: 1, select: ['Name'] })
}
