import { createUi5ODataV2TreeSource } from '@ui5-vue/components/ui5TreeTable'
import { createODataV2Model } from '@ui5-vue/odata/v2'

export function createTreeTableSampleSource() {
  const rows = [
    { NodeID: 'factory', ParentID: null, HierarchyLevel: 0, DrillState: 'collapsed', Name: 'Factory', Department: 'Operations' },
    { NodeID: 'packing', ParentID: 'factory', HierarchyLevel: 1, DrillState: 'leaf', Name: 'Packing', Department: 'Operations' },
    { NodeID: 'quality', ParentID: 'factory', HierarchyLevel: 1, DrillState: 'collapsed', Name: 'Quality control', Department: 'Operations' },
    { NodeID: 'lab', ParentID: 'quality', HierarchyLevel: 2, DrillState: 'leaf', Name: 'Materials lab', Department: 'Research' },
    { NodeID: 'office', ParentID: null, HierarchyLevel: 0, DrillState: 'leaf', Name: 'Office', Department: 'Administration' },
  ]
  const model = createODataV2Model({
    serviceUrl: 'https://storybook.example.test/tree/',
    useBatch: false,
    fetch: async (resource, init) => {
      const { pathname, searchParams } = new URL(String(resource))
      if (pathname !== '/tree/Nodes')
        return Response.json({ error: { message: 'Unknown tree resource.' } }, { status: 404 })
      await new Promise(resolve => setTimeout(resolve, 220))
      init?.signal?.throwIfAborted()
      const filter = searchParams.get('$filter') ?? ''
      const root = /HierarchyLevel eq (\d+)/.exec(filter)
      const parent = /ParentID eq '([^']+)'/.exec(filter)
      const matches = root
        ? rows.filter(row => row.HierarchyLevel === Number(root[1]))
        : rows.filter(row => row.ParentID === parent?.[1])
      const start = Number(searchParams.get('$skip') ?? 0)
      const count = Number(searchParams.get('$top') ?? 100)
      return Response.json({ d: { results: matches.slice(start, start + count), __count: String(matches.length) } })
    },
  })
  return createUi5ODataV2TreeSource({
    model,
    path: '/Nodes',
    pageSize: 1,
    treeAnnotationProperties: {
      hierarchyNodeFor: 'NodeID',
      hierarchyParentNodeFor: 'ParentID',
      hierarchyLevelFor: 'HierarchyLevel',
      hierarchyDrillStateFor: 'DrillState',
    },
    parameters: { countMode: 'Inline' },
  })
}
