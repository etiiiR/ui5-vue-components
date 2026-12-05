import { createODataV2Model, createODataV4Model, ODataContext, resolveODataControlMetadata, useODataControlMetadata, useODataDraftSession } from '@ui5-vue/odata'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { effectScope, h, nextTick, ref } from 'vue'
import { toGridTableColumn, toResponsiveTableColumn } from '../../packages/ui5-vue/src/odataTableColumns'
import Ui5GridTable from '../../packages/ui5-vue/src/Ui5GridTable.vue'
import Ui5MdcField from '../../packages/ui5-vue/src/Ui5MdcField.vue'
import Ui5MdcFilterField from '../../packages/ui5-vue/src/Ui5MdcFilterField.vue'
import Ui5MdcMultiValueField from '../../packages/ui5-vue/src/Ui5MdcMultiValueField.vue'
import Ui5MdcValueHelp from '../../packages/ui5-vue/src/Ui5MdcValueHelp.vue'
import Ui5ResponsiveTable from '../../packages/ui5-vue/src/Ui5ResponsiveTable.vue'

const metadata = `<edmx:Edmx Version="4.0" xmlns:edmx="http://docs.oasis-open.org/odata/ns/edmx">
  <edmx:DataServices><Schema Namespace="Example" xmlns="http://docs.oasis-open.org/odata/ns/edm">
    <EntityType Name="Order">
      <NavigationProperty Name="_Items" Type="Collection(Example.Item)" ContainsTarget="true"/>
    </EntityType>
    <EntityType Name="BaseItem">
      <Property Name="Amount" Type="Edm.Decimal" Nullable="false" Scale="2"/>
    </EntityType>
    <EntityType Name="Item" BaseType="Example.BaseItem">
      <NavigationProperty Name="_Product" Type="Example.Product"/>
      <Annotation Term="com.sap.vocabularies.UI.v1.LineItem" Qualifier="Detail">
        <Collection>
          <Record><PropertyValue Property="Value" Path="_Product/Name"/></Record>
          <Record><PropertyValue Property="Value" Path="Amount"/></Record>
          <Record Type="com.sap.vocabularies.UI.v1.DataFieldForAction"><PropertyValue Property="Action" String="Example.Edit"/></Record>
        </Collection>
      </Annotation>
    </EntityType>
    <EntityType Name="Product">
      <Property Name="Name" Type="Edm.String">
        <Annotation Term="com.sap.vocabularies.Common.v1.Label" String="Product"/>
        <Annotation Term="com.sap.vocabularies.Common.v1.Text" Path="Description"/>
        <Annotation Term="com.sap.vocabularies.UI.v1.TextArrangement" EnumMember="com.sap.vocabularies.UI.v1.TextArrangementType/TextFirst"/>
      </Property>
      <Property Name="Description" Type="Edm.String"/>
    </EntityType>
    <EntityContainer Name="Service"><EntitySet Name="Orders" EntityType="Example.Order"/></EntityContainer>
  </Schema></edmx:DataServices>
</edmx:Edmx>`

const root = '/Orders(ID=1,IsActiveEntity=false)'
const path = `${root}/_Items(ID=2,IsActiveEntity=false)`

describe('oData control metadata', () => {
  it('resolves a qualified line item on a draft child, preserving paths and facets', async () => {
    const model = createODataV4Model({ serviceUrl: '/demo', fetch: async () => new Response(metadata) })
    const context = new ODataContext(root, { IsActiveEntity: false })
    const { fields, diagnostics, version, dataPath, contextPath } = await resolveODataControlMetadata({
      version: 4,
      model,
      context,
      path: '_Items',
      qualifier: 'Detail',
    })
    expect(fields).toMatchObject([
      { key: '_Product/Name', path: '_Product/Name', label: 'Product', textPath: 'Description', textArrangement: 'TextFirst' },
      { key: 'Amount', edmType: 'Edm.Decimal', required: true, facets: { scale: 2 } },
    ])
    expect(diagnostics).toEqual([expect.stringContaining('unsupported field or action')])
    expect({ version, dataPath, contextPath }).toEqual({ version: 4, dataPath: `${root}/_Items`, contextPath: root })
    expect(toGridTableColumn(fields[0]!)).toMatchObject({
      template: '_Product/Name',
      sortProperty: '_Product/Name',
      filterProperty: '_Product/Name',
    })
    expect(toGridTableColumn(fields[0]!, { filterProperty: null }).filterProperty).toBeNull()
    expect(toResponsiveTableColumn(fields[0]!)).toMatchObject({ key: '_Product/Name', path: '_Product/Name' })
    expect(context.getPath()).toBe(root)
  })

  it('discovers direct scalar properties through inherited V4 entity types', async () => {
    const xml = metadata.replace('<EntityType Name="Item" BaseType="Example.BaseItem">', `
      <EntityType Name="Item" BaseType="Example.BaseItem">
        <Property Name="Internal" Type="Edm.String">
          <Annotation Term="com.sap.vocabularies.UI.v1.HiddenFilter" Bool="true"/>
        </Property>
        <Property Name="Values" Type="Collection(Edm.String)"/>
    `)
    const model = createODataV4Model({ serviceUrl: '/demo', fetch: async () => new Response(xml) })
    const { fields } = await resolveODataControlMetadata({ version: 4, model, path: '/Orders/_Items', discoverProperties: true })
    expect(fields.map(field => field.path)).toEqual(['Internal', 'Amount'])
    expect(fields[0]).toMatchObject({ hiddenFilter: true })
  })

  it('assigns qualified side-effect targets only to their source field', async () => {
    const xml = metadata.replace('<EntityType Name="Item" BaseType="Example.BaseItem">', `
      <EntityType Name="Item" BaseType="Example.BaseItem">
        <Annotation Term="com.sap.vocabularies.Common.v1.SideEffects" Qualifier="Reprice">
          <Record>
            <PropertyValue Property="SourceProperties"><Collection><PropertyPath>Amount</PropertyPath></Collection></PropertyValue>
            <PropertyValue Property="TargetProperties"><Collection><PropertyPath>Amount</PropertyPath><PropertyPath>Amount</PropertyPath></Collection></PropertyValue>
            <PropertyValue Property="TargetEntities"><Collection><NavigationPropertyPath>_Product</NavigationPropertyPath></Collection></PropertyValue>
          </Record>
        </Annotation>
    `)
    const model = createODataV4Model({ serviceUrl: '/demo', fetch: async () => new Response(xml) })
    const { fields } = await resolveODataControlMetadata({ version: 4, model, path: '/Orders/_Items', qualifier: 'Detail' })
    expect(fields.find(field => field.path === 'Amount')?.sideEffects).toEqual([
      { $PropertyPath: 'Amount' },
      { $NavigationPropertyPath: '_Product' },
    ])
    expect(fields.find(field => field.path === '_Product/Name')?.sideEffects).toBeUndefined()
  })

  it('reads decimal default literals without treating a path expression as a constant', async () => {
    const xml = metadata
      .replace('<Property Name="Amount" Type="Edm.Decimal" Nullable="false" Scale="2"/>', `
        <Property Name="Amount" Type="Edm.Decimal" Nullable="false" Scale="2">
          <Annotation Term="com.sap.vocabularies.Common.v1.FilterDefaultValue" Decimal="9007199254740993.25"/>
        </Property>
      `)
      .replace('<Annotation Term="com.sap.vocabularies.Common.v1.Label" String="Product"/>', `
        <Annotation Term="com.sap.vocabularies.Common.v1.Label" String="Product"/>
        <Annotation Term="com.sap.vocabularies.Common.v1.FilterDefaultValue" Path="Description"/>
      `)
    const model = createODataV4Model({ serviceUrl: '/demo', fetch: async () => new Response(xml) })
    const { fields } = await resolveODataControlMetadata({ version: 4, model, path: '/Orders/_Items', qualifier: 'Detail' })
    expect(fields.find(field => field.path === 'Amount')?.filterDefaultValue).toBe('9007199254740993.25')
    expect(fields.find(field => field.path === '_Product/Name')?.filterDefaultValue).toBeUndefined()
  })

  it('uses V2 labels and types through the V2 metadata adapter', async () => {
    const xml = `<edmx:Edmx Version="1.0" xmlns:edmx="http://schemas.microsoft.com/ado/2007/06/edmx">
      <edmx:DataServices><Schema Namespace="Example" xmlns="http://schemas.microsoft.com/ado/2008/09/edm" xmlns:sap="http://www.sap.com/Protocols/SAPData">
        <EntityType Name="Item"><Key><PropertyRef Name="ID"/></Key><Property Name="ID" Type="Edm.Int32" Nullable="false" sap:label="Identifier" sap:filter-restriction="single-value" sap:required-in-filter="true"/></EntityType>
        <EntityContainer Name="Service"><EntitySet Name="Items" EntityType="Example.Item"/></EntityContainer>
      </Schema></edmx:DataServices>
    </edmx:Edmx>`
    const model = createODataV2Model({ serviceUrl: '/demo', fetch: async () => new Response(xml) })
    const result = await resolveODataControlMetadata({ version: 2, model, path: '/Items', properties: ['ID'] })
    expect(result.fields).toMatchObject([{ path: 'ID', label: 'Identifier', edmType: 'Edm.Int32', required: true, filterRequired: true, filterExpression: 'SingleValue' }])
  })

  it('maps V4 AllowedExpressions from entity-set metadata', async () => {
    const xml = metadata.replace('<EntitySet Name="Orders" EntityType="Example.Order"/>', `
      <EntitySet Name="Orders" EntityType="Example.Order">
        <Annotation Term="Org.OData.Capabilities.V1.FilterRestrictions">
          <Record>
            <PropertyValue Property="FilterExpressionRestrictions">
              <Collection><Record>
                <PropertyValue Property="Property" PropertyPath="Code"/>
                <PropertyValue Property="AllowedExpressions" String="MultiValue"/>
              </Record></Collection>
            </PropertyValue>
          </Record>
        </Annotation>
      </EntitySet>`).replace('<EntityType Name="Order">', '<EntityType Name="Order"><Property Name="Code" Type="Edm.String"/>')
    const model = createODataV4Model({ serviceUrl: '/demo', fetch: async () => new Response(xml) })
    const result = await resolveODataControlMetadata({ version: 4, model, path: '/Orders', properties: ['Code'] })
    expect(result.fields).toMatchObject([{ path: 'Code', filterExpression: 'MultiValue' }])
  })

  it('reads V2 line items, presentation defaults and fields inherited from a base type', async () => {
    const xml = `<edmx:Edmx Version="1.0" xmlns:edmx="http://schemas.microsoft.com/ado/2007/06/edmx">
      <edmx:DataServices><Schema Namespace="Example" xmlns="http://schemas.microsoft.com/ado/2008/09/edm">
        <EntityType Name="BaseItem">
          <Key><PropertyRef Name="ID"/></Key>
          <Property Name="ID" Type="Edm.Int32" Nullable="false"/>
          <Property Name="Name" Type="Edm.String" MaxLength="45"/>
        </EntityType>
        <EntityType Name="Item" BaseType="Example.BaseItem"/>
        <EntityContainer Name="Service"><EntitySet Name="Items" EntityType="Example.Item"/></EntityContainer>
      </Schema></edmx:DataServices>
    </edmx:Edmx>`
    const annotations = `<edmx:Edmx Version="4.0" xmlns:edmx="http://docs.oasis-open.org/odata/ns/edmx">
      <edmx:DataServices><Schema Namespace="Application" xmlns="http://docs.oasis-open.org/odata/ns/edm">
        <Annotations Target="Example.BaseItem">
          <Annotation Term="com.sap.vocabularies.UI.v1.PresentationVariant">
            <Record>
              <PropertyValue Property="Visualizations"><Collection><AnnotationPath>@com.sap.vocabularies.UI.v1.LineItem</AnnotationPath></Collection></PropertyValue>
              <PropertyValue Property="SortOrder"><Collection><Record>
                <PropertyValue Property="Property" PropertyPath="Name"/>
                <PropertyValue Property="Descending" Bool="true"/>
              </Record></Collection></PropertyValue>
            </Record>
          </Annotation>
          <Annotation Term="com.sap.vocabularies.UI.v1.LineItem">
            <Collection><Record Type="com.sap.vocabularies.UI.v1.DataField">
              <PropertyValue Property="Value" Path="Name"/>
            </Record></Collection>
          </Annotation>
        </Annotations>
        <Annotations Target="Example.BaseItem/Name">
          <Annotation Term="com.sap.vocabularies.Common.v1.Label" String="Product name"/>
        </Annotations>
      </Schema></edmx:DataServices>
    </edmx:Edmx>`
    const model = createODataV2Model({
      serviceUrl: 'https://example.test/demo/',
      annotationURI: '/annotations.xml',
      fetch: async input => new Response(String(input).endsWith('$metadata') ? xml : annotations),
    })
    const result = await resolveODataControlMetadata({ version: 2, model, path: '/Items' })
    expect(result).toMatchObject({
      version: 2,
      dataPath: '/Items',
      diagnostics: [],
      defaultSorters: [{ path: 'Name', descending: true }],
      fields: [{
        path: 'Name',
        label: 'Product name',
        edmType: 'Edm.String',
        facets: { maxLength: '45' },
        annotation: { target: '/dataServices/schema/0/entityType/0' },
      }],
    })
  })

  it('uses the standalone field slot to commit a manual value', async () => {
    const wrapper = mount(Ui5MdcField, {
      props: { field: { key: 'Name', path: 'Name', label: 'Name' }, modelValue: 'Lamp' },
      slots: { default: ({ commit, text }) => h('button', { onClick: () => commit('Desk lamp') }, text) },
    })
    await flushPromises()
    expect(wrapper.text()).toContain('Lamp')
    await wrapper.get('button').trigger('click')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual(['Desk lamp'])
    wrapper.unmount()
  })

  it('keeps empty, null and range values distinct in FilterField', async () => {
    const initial = { operator: 'BT', values: ['Start', 'End'] }
    const wrapper = mount(Ui5MdcFilterField, {
      props: { modelValue: initial, field: { key: 'Name', path: 'Name', label: 'Product' } },
      slots: {
        default: ({ commit, setCondition }: { commit: (value: unknown) => void, setCondition: (value: undefined) => void }) => [
          h('button', { onClick: () => commit('') }, 'Empty'),
          h('button', { onClick: () => commit(null) }, 'Null'),
          h('button', { onClick: () => setCondition(undefined) }, 'Clear'),
        ],
      },
    })
    try {
      for (const button of wrapper.findAll('button'))
        await button.trigger('click')
      expect(wrapper.emitted('update:modelValue')).toEqual([
        [{ operator: 'BT', values: ['', 'End'] }],
        [{ operator: 'BT', values: [null, 'End'] }],
        [undefined],
      ])
    }
    finally {
      wrapper.unmount()
    }
  })

  it('preserves token identity when a custom multi-value editor removes a duplicate value', async () => {
    const initialTokens = [{ id: 'first', key: 'A', text: 'Alpha' }, { id: 'second', key: 'A', text: 'Alpha' }]
    const wrapper = mount(Ui5MdcMultiValueField, {
      props: { modelValue: initialTokens, label: 'Products' },
      slots: {
        default: ({ tokens, update }) =>
          h('button', { onClick: () => update(tokens.filter(token => token.id !== 'first')) }, 'Remove first'),
      },
    })
    try {
      await wrapper.get('button').trigger('click')
      expect(wrapper.emitted('update:modelValue')).toEqual([[[initialTokens[1]]]])
    }
    finally {
      wrapper.unmount()
    }
  })

  it('passes the exact lookup context to the value-help delegate and cancels stale queries', async () => {
    const context = new ODataContext(path, {})
    const field = { key: 'Product', path: '_Product/Name', label: 'Product' }
    let finishFirst: (items: { key: string, label: string, value: number }[]) => void = () => {}
    const fetchOptions = vi.fn(({ query }: { query: string }) => query
      ? Promise.resolve([{ key: 'new', label: 'Current', value: 42 }])
      : new Promise<{ key: string, label: string, value: number }[]>(resolve => finishFirst = resolve))
    const wrapper = mount(Ui5MdcValueHelp, {
      props: { open: true, title: 'Product', field, context, delegate: { fetchOptions } },
      slots: {
        default: ({ options, search, confirm }: {
          options: readonly { key: string, label: string }[]
          search: (query: string) => void
          confirm: (keys: string[]) => void
        }) => [
          h('button', { onClick: () => search('Current') }, 'Search'),
          ...options.map(option => h('button', { onClick: () => confirm([option.key]) }, option.label)),
        ],
      },
    })
    try {
      const first = fetchOptions.mock.calls[0]?.[0] as { query: string, signal: AbortSignal, context: ODataContext }
      expect(first.context).toBe(context)
      await wrapper.get('button').trigger('click')
      await flushPromises()
      expect(first.signal.aborted).toBe(true)
      finishFirst([{ key: 'old', label: 'Stale', value: 1 }])
      await flushPromises()
      expect(wrapper.text()).not.toContain('Stale')
      await wrapper.findAll('button')[1]!.trigger('click')
      expect(wrapper.emitted('select')).toEqual([[[42]]])
      expect(wrapper.emitted('update:open')).toEqual([[false]])
    }
    finally {
      wrapper.unmount()
    }
  })

  it('retains delegated option values until the selection dialog confirms after closing', async () => {
    let applyOpen: (open: boolean) => void = () => {}
    const wrapper = mount(Ui5MdcValueHelp, {
      attachTo: document.body,
      props: {
        'open': true,
        'onUpdate:open': (open: boolean) => applyOpen(open),
        'title': 'Supplier',
        'delegate': { fetchOptions: () => [{ key: 'orion', label: 'Orion', value: 17 }] },
      },
    })
    applyOpen = open => void wrapper.setProps({ open })
    try {
      await flushPromises()
      const option = document.querySelector<HTMLElement>('[role="dialog"] .sapMLIBFocusable')
      expect(option?.textContent).toContain('Orion')
      option?.click()
      await flushPromises()
      expect(wrapper.emitted('select')).toEqual([[[17]]])
      expect(wrapper.emitted('update:open')?.at(-1)).toEqual([false])
    }
    finally {
      wrapper.unmount()
    }
  })

  it('uses an explicit empty field list without fetching metadata', async () => {
    const fetch = vi.fn(async () => new Response(metadata))
    const model = createODataV4Model({ serviceUrl: '/demo', fetch })
    const options = ref({ fields: [] })
    const scope = effectScope()
    const result = scope.run(() => useODataControlMetadata({ version: 4, model, path: '/Orders' }, options))!
    await nextTick()
    expect(result.fields.value).toEqual([])
    expect(fetch).not.toHaveBeenCalled()
    scope.stop()
  })

  it('merges application defaults and field overrides before applying explicit column settings', async () => {
    const model = createODataV4Model({ serviceUrl: '/demo', fetch: async () => new Response(metadata) })
    const context = model.createContext(path, {})
    const scope = effectScope()
    const result = scope.run(() => useODataControlMetadata({ version: 4, model, context, path: '', qualifier: 'Detail' }, {
      defaults: { label: 'Default label', hidden: true },
      overrides: { Amount: { label: 'Amount override', hidden: false } },
    }))!
    try {
      await flushPromises()
      expect(result.fields.value).toMatchObject([
        { key: '_Product/Name', label: 'Default label', hidden: true },
        { key: 'Amount', label: 'Amount override', hidden: false },
      ])
      expect(toGridTableColumn(result.fields.value[1]!, { label: 'Explicit amount' }).label).toBe('Explicit amount')
    }
    finally {
      scope.stop()
    }
  })

  it('provides the exact child context and nested value to the responsive cell slot', () => {
    const context = new ODataContext(path, { _Product: { Name: 'Lamp' } })
    const renderCell = vi.fn(({ value }) => String(value))
    const wrapper = mount(Ui5ResponsiveTable, {
      props: { bindingContexts: [context], columns: [{ key: 'name', path: '_Product/Name', header: 'Product' }] },
      slots: { cell: renderCell },
    })
    expect(wrapper.text()).toContain('Lamp')
    expect(renderCell.mock.calls[0]?.[0]).toMatchObject({ value: 'Lamp' })
    expect(renderCell.mock.calls[0]?.[0].bindingContext).toBe(context)
    wrapper.unmount()
  })

  it('renders grid metadata with scoped header and cell slots and keeps manual columns available', async () => {
    const model = createODataV4Model({ serviceUrl: '/demo', fetch: async () => new Response(metadata) })
    const context = model.createContext(path, { _Product: { Name: 'Desk lamp' }, Amount: '70.00' })
    const { fields } = await resolveODataControlMetadata({
      version: 4,
      model,
      context,
      path: '',
      qualifier: 'Detail',
    })
    const renderCell = vi.fn(({ value }) => h('strong', String(value)))
    const wrapper = mount(Ui5GridTable, {
      props: {
        bindingContexts: [context],
        visibleRowCount: 1,
        fixedColumnCount: 1,
        columnDefinitions: [
          toGridTableColumn(fields[0]!, { label: 'Order product', width: '12rem' }),
          { property: 'Amount', label: 'Manual amount', cell: ({ value }) => h('em', String(value)) },
        ],
      },
      slots: {
        columnHeader: ({ label }: { label: string }) => h('span', { 'data-test': 'column-label' }, label),
        cell: renderCell,
      },
    })
    try {
      expect(wrapper.findAll('[data-test="column-label"]').map(header => header.text())).toEqual(['Order product', 'Manual amount'])
      expect(wrapper.get('strong').text()).toBe('Desk lamp')
      expect(wrapper.get('em').text()).toBe('70.00')
      expect(renderCell.mock.calls[0]?.[0].bindingContext).toBe(context)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('keeps a canonical child from a bound draft collection in the same draft session', async () => {
    const canonicalPath = '/Items(ID=2,IsActiveEntity=false)'
    const model = createODataV4Model({
      serviceUrl: 'https://example.test/demo/',
      fetch: async (input) => {
        if (String(input).endsWith('$metadata'))
          return new Response(metadata)
        return Response.json({ value: [{ '@odata.id': canonicalPath.slice(1), 'Amount': '10', 'IsActiveEntity': false }] })
      },
    })
    const parent = model.createContext(root, { IsActiveEntity: false })
    const list = model.bindList(`${root}/_Items`)
    const [child] = await list.requestContexts(0, 1)
    const scope = effectScope()
    const session = scope.run(() => useODataDraftSession(model, parent, 'Orders'))!
    expect(child?.getPath()).toBe(canonicalPath)
    expect(session.bindProperty('Amount', {}, child).context).toBe(child)
    scope.stop()
    list.destroy()
  })

  it('writes to the exact draft child and rejects an active sibling', async () => {
    const model = createODataV4Model({ serviceUrl: '/demo', fetch: async () => new Response(metadata) })
    const parent = new ODataContext(root, { IsActiveEntity: false })
    const child = new ODataContext(path, { Amount: '10', IsActiveEntity: false })
    const active = new ODataContext('/Orders(ID=1,IsActiveEntity=true)/_Items(ID=2,IsActiveEntity=true)', { IsActiveEntity: true })
    const scope = effectScope()
    const session = scope.run(() => useODataDraftSession(model, parent, 'Orders'))!
    const update = vi.spyOn(model, 'update').mockResolvedValue(undefined)
    const binding = session.bindProperty('Amount', { mode: 'TwoWay' }, child)
    expect(binding.context).toBe(child)
    await binding.typeReady
    await binding.setExternalValue('12.50')
    expect(update).toHaveBeenCalledWith(path, { Amount: '12.50' }, expect.any(Object))
    expect(() => session.bindProperty('Amount', {}, active)).toThrow('current draft')
    scope.stop()
  })
})
