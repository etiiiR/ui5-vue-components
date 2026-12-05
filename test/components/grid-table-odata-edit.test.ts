import type { JsonModel } from '@ui5-vue/core/models/jsonModel'
import type { Ui5ModelBindingContext } from '@ui5-vue/core/ui5ModelContext'
import type { ODataContext, ODataDraftSession, ODataModel } from '@ui5-vue/odata'
import type { PropType } from 'vue'
import type { Ui5TableColumnDefinition } from '../../packages/ui5-vue/src/ui5Table'
import { createJsonModel, useJsonProperty } from '@ui5-vue/core/models/jsonModel'
import { createODataV2Model, createODataV2PropertyType, createODataV4Model, createODataV4PropertyType, useODataDraftSession, useODataProperty, useODataV2DraftSession } from '@ui5-vue/odata'
import { mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { defineComponent, h, nextTick, onMounted, ref, toRef } from 'vue'
import { Ui5DataStateIndicator } from '../../packages/ui5-vue/src/ui5DataStateIndicator'
import Ui5GridTable from '../../packages/ui5-vue/src/Ui5GridTable.vue'
import Ui5Input from '../../packages/ui5-vue/src/Ui5Input.vue'

interface EditableEntity {
  [key: string]: unknown
  ID: number
  Name: string
  IsActiveEntity?: boolean
}

interface CapturedRequest {
  url: URL
  method: string
  body: string | undefined
}

let lastDraftCellWrite: Promise<unknown> | undefined

const EditableODataCell = defineComponent({
  props: {
    model: { type: Object as PropType<ODataModel>, required: true },
    context: { type: Object as PropType<ODataContext<EditableEntity>>, required: true },
    protocol: { type: String as PropType<'2.0' | '4.0'>, required: true },
  },
  setup(props) {
    const property = useODataProperty<string, ODataContext<EditableEntity>>(props.model, toRef(props, 'context'), 'Name', {
      mode: 'TwoWay',
      type: props.protocol === '2.0'
        ? createODataV2PropertyType('Edm.String')
        : createODataV4PropertyType('Edm.String'),
    })

    return () => h(Ui5Input, {
      'modelValue': String(property.externalValue.value ?? ''),
      'valueState': property.valueState.value,
      'valueStateText': property.valueStateText.value,
      'aria-label': 'Product name',
      'onUpdate:modelValue': (value: string) => { void property.setExternalValue(value) },
    })
  },
})

const EditableDraftODataCell = defineComponent({
  props: {
    session: { type: Object as PropType<ODataDraftSession<EditableEntity>>, required: true },
    protocol: { type: String as PropType<'2.0' | '4.0'>, default: '4.0' },
  },
  setup(props) {
    const property = props.session.bindProperty<string>('Name', {
      ...(props.protocol === '4.0' ? { groupId: '$direct' } : {}),
      mode: 'TwoWay',
      type: props.protocol === '2.0'
        ? createODataV2PropertyType('Edm.String')
        : createODataV4PropertyType('Edm.String'),
    })

    return () => h(Ui5Input, {
      'modelValue': String(property.externalValue.value ?? ''),
      'valueState': property.valueState.value,
      'valueStateText': property.valueStateText.value,
      'aria-label': 'Draft product name',
      'onUpdate:modelValue': (value: string) => { lastDraftCellWrite = property.setExternalValue(value) },
    })
  },
})

type ProductJsonModel = JsonModel<{ Products: EditableEntity[] }>

const EditableJsonCell = defineComponent({
  props: {
    model: { type: Object as PropType<ProductJsonModel>, required: true },
    context: { type: Object as PropType<Ui5ModelBindingContext>, required: true },
  },
  setup(props) {
    const name = useJsonProperty<string, { Products: EditableEntity[] }>(props.model, 'Name', toRef(props, 'context'), { mode: 'TwoWay' })

    return () => h(Ui5Input, {
      'modelValue': String(name.value ?? ''),
      'aria-label': 'Product name',
      'onUpdate:modelValue': (value: string) => { name.value = value },
    })
  },
})

const testCases = [
  {
    name: 'OData V2 entity',
    protocol: '2.0' as const,
    path: '/Products(1)',
    entity: { ID: 1, Name: 'Before edit' },
  },
  {
    name: 'OData V4 active entity',
    protocol: '4.0' as const,
    path: '/Products(ID=1,IsActiveEntity=true)',
    entity: { ID: 1, Name: 'Before edit', IsActiveEntity: true },
  },
  {
    name: 'OData V4 draft entity',
    protocol: '4.0' as const,
    path: '/Products(ID=1,IsActiveEntity=false)',
    entity: { ID: 1, Name: 'Before edit', IsActiveEntity: false },
  },
]

describe('ui5GridTable OData editable cells', () => {
  it.each(testCases)('updates a $name through a Vue bound cell', async ({ protocol, path, entity }) => {
    const requests: CapturedRequest[] = []
    const fetcher = async (input: RequestInfo | URL, init: RequestInit = {}) => {
      requests.push({
        url: new URL(input.toString()),
        method: init.method ?? 'GET',
        body: typeof init.body === 'string' ? init.body : undefined,
      })
      return new Response(null, { status: 204 })
    }
    const model = protocol === '2.0'
      ? createODataV2Model({ serviceUrl: 'https://example.test/odata', csrfToken: 'test-token', useBatch: false, fetch: fetcher })
      : createODataV4Model({ serviceUrl: 'https://example.test/odata', csrfToken: 'test-token', updateGroupId: '$direct', fetch: fetcher })
    const context = model.createContext<EditableEntity>(path, entity)
    const binding = {
      getLength: () => 1,
      getContexts: (start = 0, length = 1) => start === 0 && length > 0 ? [context] : [],
      getContextByIndex: (index: number) => index === 0 ? context : undefined,
    }
    const column: Ui5TableColumnDefinition = {
      property: 'Name',
      label: 'Product name',
      cell: ({ bindingContext }) => h(EditableODataCell, {
        model,
        protocol,
        context: bindingContext as ODataContext<EditableEntity>,
      }),
    }
    const wrapper = mount(Ui5GridTable, {
      props: { binding, columnDefinitions: [column], selectionMode: 'None', visibleRowCount: 1 },
    })

    try {
      const input = wrapper.get('input[aria-label="Product name"]')
      expect((input.element as HTMLInputElement).value).toBe('Before edit')
      await input.setValue('Edited in table')

      await vi.waitFor(() => expect(requests).toHaveLength(1))
      expect(context.getProperty('Name')).toBe('Edited in table')
      expect(requests[0]?.url.pathname).toBe(`/odata${path}`)
      expect(requests[0]?.method).toBe(protocol === '2.0' ? 'MERGE' : 'PATCH')
      expect(JSON.parse(requests[0]?.body ?? '{}')).toEqual({ Name: 'Edited in table' })
    }
    finally {
      wrapper.unmount()
    }
  })

  it.each([
    { name: 'OData V2', protocol: '2.0' as const },
    { name: 'OData V4', protocol: '4.0' as const },
  ])('applies server-side sorting/filtering and keeps client-only grouping inactive for $name', async ({ protocol }) => {
    const products = [
      { ID: 1, Category: 'Notebooks', Name: 'Notebook Basic' },
      { ID: 2, Category: 'Storage', Name: 'Storage Case' },
      { ID: 3, Category: 'Notebooks', Name: 'Notebook Pro' },
    ]
    const requests: URL[] = []
    const fetcher = async (input: RequestInfo | URL) => {
      const url = new URL(input.toString())
      requests.push(url)

      const filterExpression = url.searchParams.get('$filter') ?? ''
      const rows = products
        .filter(product => !filterExpression.includes('Notebook') || product.Name.includes('Notebook'))
        .toSorted((left, right) => {
          const result = left.Name.localeCompare(right.Name)
          return url.searchParams.get('$orderby')?.includes('desc') ? -result : result
        })
      if (protocol === '2.0') {
        return new Response(JSON.stringify({
          d: {
            results: rows.map(product => ({
              ...product,
              __metadata: { uri: `https://example.test/odata/Products(${product.ID})`, type: 'Demo.Product' },
            })),
            __count: String(rows.length),
          },
        }), { headers: { 'content-type': 'application/json' } })
      }
      return new Response(JSON.stringify({
        'value': rows.map(product => ({
          ...product,
          '@odata.id': `https://example.test/odata/Products(ID=${product.ID})`,
        })),
        '@odata.count': rows.length,
      }), { headers: { 'content-type': 'application/json' } })
    }
    const model = protocol === '2.0'
      ? createODataV2Model({ serviceUrl: 'https://example.test/odata', csrfToken: 'test-token', useBatch: false, fetch: fetcher })
      : createODataV4Model({ serviceUrl: 'https://example.test/odata', csrfToken: 'test-token', updateGroupId: '$direct', fetch: fetcher })
    const binding = model.bindList<EditableEntity>('/Products', { $count: false, pageSize: 3 })
    const wrapper = mount(Ui5GridTable, {
      props: {
        binding,
        columnDefinitions: [
          { property: 'Category', label: 'Category', sortProperty: 'Category' },
          { property: 'Name', label: 'Product', sortProperty: 'Name', filterProperty: 'Name' },
        ],
        enableGrouping: true,
        selectionMode: 'None',
        visibleRowCount: 3,
        threshold: 0,
      },
    })

    try {
      const requestsForList = () => requests.filter(url => url.pathname.endsWith('/Products'))
      const applyTableQuery = async (action: () => void, matches: (url: URL) => boolean) => {
        const requestCount = requestsForList().length
        action()
        let matchingRequest: URL | undefined
        await vi.waitFor(() => {
          matchingRequest = requestsForList().slice(requestCount).find(matches)
          expect(matchingRequest).toBeDefined()
        })
        return matchingRequest!
      }
      await vi.waitFor(() => expect(requestsForList()).toHaveLength(1))
      expect(wrapper.text()).toContain('Storage Case')

      const sortedRequest = await applyTableQuery(
        () => { (wrapper.vm as any).sort('Name', 'Descending') },
        url => url.searchParams.get('$orderby') === 'Name desc',
      )
      expect(sortedRequest.searchParams.get('$orderby')).toBe('Name desc')
      await vi.waitFor(() => expect(wrapper.text().indexOf('Storage Case')).toBeLessThan(wrapper.text().indexOf('Notebook Pro')))

      const filteredRequest = await applyTableQuery(
        () => { (wrapper.vm as any).filter('Name', 'Notebook') },
        url => Boolean(url.searchParams.get('$filter')?.includes('Notebook')),
      )
      expect(filteredRequest.searchParams.get('$filter')).toContain('Notebook')
      expect(filteredRequest.searchParams.get('$orderby')).toBe('Name desc')
      await vi.waitFor(() => {
        expect(wrapper.text()).toContain('Notebook Pro')
        expect(wrapper.text()).not.toContain('Storage Case')
      })

      const clearedSortRequest = await applyTableQuery(
        () => { (wrapper.vm as any).sort() },
        url => !url.searchParams.has('$orderby') && Boolean(url.searchParams.get('$filter')?.includes('Notebook')),
      )
      expect(clearedSortRequest.searchParams.get('$orderby')).toBeNull()
      expect(clearedSortRequest.searchParams.get('$filter')).toContain('Notebook')

      const clearedFilterRequest = await applyTableQuery(
        () => { (wrapper.vm as any).filter('Name', '') },
        url => !url.searchParams.has('$filter'),
      )
      expect(clearedFilterRequest.searchParams.get('$filter')).toBeNull()
      await vi.waitFor(() => expect(wrapper.text()).toContain('Storage Case'))

      const requestCountBeforeGrouping = requestsForList().length
      ;(wrapper.vm as any).setGroupBy('Category')
      await nextTick()
      expect((wrapper.vm as any).getGroupBy()).toBe('Category')
      expect(requestsForList()).toHaveLength(requestCountBeforeGrouping)
      expect(requestsForList().some(url => url.searchParams.has('$apply'))).toBe(false)
      expect(wrapper.findAll('.sapUiTableGroupHeaderRow')).toHaveLength(0)
    }
    finally {
      wrapper.unmount()
      binding.destroy()
    }
  })

  it('shows and clears target-specific OData V4 messages in a table cell', async () => {
    const model = createODataV4Model({
      serviceUrl: 'https://example.test/odata',
      csrfToken: 'test-token',
      updateGroupId: '$direct',
      fetch: async () => new Response(null, {
        status: 204,
        headers: {
          'sap-messages': JSON.stringify([
            { code: 'DUPLICATE_NAME', message: 'This product name is already in use', target: 'Name', numericSeverity: 4 },
          ]),
        },
      }),
    })
    const path = '/Products(1)'
    const context = model.createContext<EditableEntity>(path, { ID: 1, Name: 'Keyboard' })
    const binding = {
      getLength: () => 1,
      getContexts: (start = 0, length = 1) => start === 0 && length > 0 ? [context] : [],
      getContextByIndex: (index: number) => index === 0 ? context : undefined,
    }
    const column: Ui5TableColumnDefinition = {
      property: 'Name',
      label: 'Product name',
      cell: ({ bindingContext }) => h(EditableODataCell, {
        model,
        protocol: '4.0',
        context: bindingContext as ODataContext<EditableEntity>,
      }),
    }
    const wrapper = mount(Ui5GridTable, {
      props: { binding, columnDefinitions: [column], selectionMode: 'None', visibleRowCount: 1 },
    })

    try {
      const input = wrapper.get('input[aria-label="Product name"]')
      await input.setValue('Mouse')

      await vi.waitFor(() => {
        expect(input.attributes('aria-invalid')).toBe('true')
        expect(wrapper.get('.sapMInputBaseContentWrapper').classes()).toContain('sapMInputBaseContentWrapperError')
      })
      expect(wrapper.text()).toContain('This product name is already in use')

      model.clearMessages(`${path}/Name`)
      await vi.waitFor(() => {
        expect(input.attributes('aria-invalid')).toBeUndefined()
        expect(wrapper.get('.sapMInputBaseContentWrapper').classes()).not.toContain('sapMInputBaseContentWrapperError')
      })
    }
    finally {
      wrapper.unmount()
    }
  })

  it('edits an active V4 entity through a draft-bound table cell and activates the saved draft', async () => {
    const requests: CapturedRequest[] = []
    const model = createODataV4Model({
      serviceUrl: 'https://example.test/odata',
      csrfToken: 'draft-table-token',
      updateGroupId: '$direct',
      fetch: async (input: RequestInfo | URL, init: RequestInit = {}) => {
        const url = new URL(input.toString())
        const method = init.method ?? 'GET'
        requests.push({ url, method, body: typeof init.body === 'string' ? init.body : undefined })
        if (url.pathname.endsWith('/com.example.Edit'))
          return new Response(JSON.stringify({ ID: 1, Name: 'Before edit', IsActiveEntity: false }), { headers: { 'content-type': 'application/json' } })
        if (method === 'PATCH') {
          return new Response(null, {
            status: 204,
            headers: {
              'sap-messages': JSON.stringify([
                { code: 'DUPLICATE_NAME', message: 'This draft product name is already in use', target: 'Name', numericSeverity: 4 },
              ]),
            },
          })
        }
        if (url.pathname.endsWith('/com.example.Activate'))
          return new Response(JSON.stringify({ ID: 1, Name: 'Edited in draft', IsActiveEntity: true }), { headers: { 'content-type': 'application/json' } })
        throw new Error(`Unexpected OData request: ${url}`)
      },
    })
    const activeContext = model.createContext<EditableEntity>(
      '/Products(ID=1,IsActiveEntity=true)',
      { ID: 1, Name: 'Before edit', IsActiveEntity: true },
    )
    let session!: ODataDraftSession<EditableEntity>
    const DraftTable = defineComponent({
      setup() {
        session = useODataDraftSession(model, activeContext, 'Products', {
          actions: { edit: 'com.example.Edit', activate: 'com.example.Activate' },
        })
        const ready = ref(false)
        const binding = {
          getLength: () => 1,
          getContexts: (start = 0, length = 1) => start === 0 && length > 0 && session.context.value ? [session.context.value] : [],
          getContextByIndex: (index: number) => index === 0 ? session.context.value : undefined,
        }
        const column: Ui5TableColumnDefinition = {
          property: 'Name',
          label: 'Product name',
          cell: () => h(EditableDraftODataCell, { session }),
        }

        onMounted(async () => {
          await session.edit()
          ready.value = true
        })

        return () => ready.value
          ? h(Ui5GridTable, {
              binding,
              columnDefinitions: [column],
              selectionMode: 'None',
              visibleRowCount: 1,
            })
          : null
      },
    })
    const wrapper = mount(DraftTable)

    try {
      await vi.waitFor(() => expect(wrapper.find('.sapUiTable').exists()).toBe(true))
      const input = wrapper.get('input[aria-label="Draft product name"]')
      expect((input.element as HTMLInputElement).value).toBe('Before edit')
      expect(session.state.value).toBe('editing')
      expect(session.context.value?.path).toBe('/Products(ID=1,IsActiveEntity=false)')

      await input.setValue('Edited in draft')
      await vi.waitFor(() => expect(requests.some(request => request.method === 'PATCH')).toBe(true))
      expect(session.context.value?.getProperty('Name')).toBe('Edited in draft')
      expect(input.attributes('aria-invalid')).toBe('true')
      expect(wrapper.get('.sapMInputBaseContentWrapper').classes()).toContain('sapMInputBaseContentWrapperError')
      expect(wrapper.text()).toContain('This draft product name is already in use')

      await session.activate()
      expect(session.state.value).toBe('active')
      expect(session.context.value?.path).toBe('/Products(ID=1,IsActiveEntity=true)')
      expect(requests.map(request => request.url.pathname)).toEqual([
        '/odata/Products(ID=1,IsActiveEntity=true)/com.example.Edit',
        '/odata/Products(ID=1,IsActiveEntity=false)',
        '/odata/Products(ID=1,IsActiveEntity=false)/com.example.Activate',
      ])
      expect(requests[1]?.method).toBe('PATCH')
      expect(JSON.parse(requests[1]?.body ?? '{}')).toEqual({ Name: 'Edited in draft' })
    }
    finally {
      wrapper.unmount()
    }
  })

  it('keeps a real V4 list-bound table cell on its entity while editing and activating a draft', async () => {
    const requests: CapturedRequest[] = []
    const model = createODataV4Model({
      serviceUrl: 'https://example.test/odata',
      csrfToken: 'list-draft-table-token',
      updateGroupId: '$direct',
      fetch: async (input: RequestInfo | URL, init: RequestInit = {}) => {
        const url = new URL(input.toString())
        const method = init.method ?? 'GET'
        requests.push({ url, method, body: typeof init.body === 'string' ? init.body : undefined })
        if (method === 'GET' && url.pathname.endsWith('/Products')) {
          return new Response(JSON.stringify({
            'value': [{
              '@odata.id': 'https://example.test/odata/Products(ID=1,IsActiveEntity=true)',
              'ID': 1,
              'Name': 'Before list-bound draft',
              'IsActiveEntity': true,
            }],
            '@odata.count': '1',
          }), { headers: { 'content-type': 'application/json' } })
        }
        if (url.pathname.endsWith('/com.example.Edit')) {
          return new Response(JSON.stringify({ ID: 1, Name: 'Before list-bound draft', IsActiveEntity: false }), {
            headers: { 'content-type': 'application/json' },
          })
        }
        if (method === 'PATCH') {
          return new Response(null, { status: 204 })
        }
        if (url.pathname.endsWith('/com.example.Activate')) {
          return new Response(JSON.stringify({ ID: 1, Name: 'Edited in list-bound draft', IsActiveEntity: true }), {
            headers: { 'content-type': 'application/json' },
          })
        }
        throw new Error(`Unexpected OData request: ${url}`)
      },
    })
    let session!: ODataDraftSession<EditableEntity>
    const ListBoundDraftCell = defineComponent({
      props: {
        context: { type: Object as PropType<ODataContext<EditableEntity>>, required: true },
      },
      setup(props) {
        session = useODataDraftSession(model, props.context, 'Products', {
          actions: { edit: 'com.example.Edit', activate: 'com.example.Activate' },
        })
        onMounted(() => {
          void session.edit()
        })
        return () => session.state.value === 'editing'
          ? h(EditableDraftODataCell, { session })
          : h('span', { 'aria-label': 'Loading draft' })
      },
    })
    const column: Ui5TableColumnDefinition = {
      property: 'Name',
      label: 'Product name',
      cell: ({ bindingContext }) => h(ListBoundDraftCell, { context: bindingContext as ODataContext<EditableEntity> }),
    }
    const wrapper = mount(Ui5GridTable, {
      props: {
        columnDefinitions: [column],
        selectionMode: 'None',
        visibleRowCount: 1,
        rowHeight: 33,
        threshold: 0,
      },
    })
    const api = wrapper.vm as any
    api.setModel(model)
    api.bindAggregation('rows', { path: '/Products', parameters: { $count: true, pageSize: 1 } })

    try {
      await vi.waitFor(() => expect(wrapper.find('.sapUiTableContentRow:not(.sapUiTableEmptyRow)').exists()).toBe(true))
      const input = wrapper.get('input[aria-label="Draft product name"]')
      await vi.waitFor(() => expect(session.state.value).toBe('editing'))
      expect((input.element as HTMLInputElement).value).toBe('Before list-bound draft')
      expect(requests.filter(request => request.method === 'GET').map(request => request.url.pathname)).toEqual(['/odata/Products'])
      expect(session.context.value?.path).toBe('/Products(ID=1,IsActiveEntity=false)')

      await input.setValue('Edited in list-bound draft')
      await vi.waitFor(() => expect(requests.some(request => request.method === 'PATCH')).toBe(true))
      expect(session.context.value?.getProperty('Name')).toBe('Edited in list-bound draft')

      await session.activate()
      expect(session.state.value).toBe('active')
      expect(session.context.value?.path).toBe('/Products(ID=1,IsActiveEntity=true)')
      expect(requests.find(request => request.url.pathname.endsWith('/com.example.Edit'))?.method).toBe('POST')
      expect(requests.find(request => request.method === 'PATCH')?.url.pathname).toBe('/odata/Products(ID=1,IsActiveEntity=false)')
      expect(JSON.parse(requests.find(request => request.method === 'PATCH')?.body ?? '{}')).toEqual({ Name: 'Edited in list-bound draft' })
      expect(requests.find(request => request.url.pathname.endsWith('/com.example.Activate'))?.method).toBe('POST')
    }
    finally {
      wrapper.unmount()
    }
  })

  it('edits and activates a draft from a real V2 list-bound table row', async () => {
    const requests: CapturedRequest[] = []
    let serverProductName = 'Before V2 list draft'
    const metadata = `<?xml version="1.0"?>
      <edmx:Edmx xmlns:edmx="http://schemas.microsoft.com/ado/2007/06/edmx" xmlns:m="http://schemas.microsoft.com/ado/2007/08/dataservices/metadata" xmlns:sap="http://www.sap.com/Protocols/SAPData" xmlns:edm="http://schemas.microsoft.com/ado/2008/09/edm" Version="1.0">
        <edmx:DataServices m:DataServiceVersion="2.0"><edm:Schema Namespace="Demo" Alias="Example">
          <edm:EntityType Name="Product"><edm:Key><edm:PropertyRef Name="ID" /></edm:Key><edm:Property Name="ID" Type="Edm.Int32" /><edm:Property Name="Name" Type="Edm.String" /><edm:Property Name="IsActiveEntity" Type="Edm.Boolean" /></edm:EntityType>
          <edm:EntityContainer Name="Container" m:IsDefaultEntityContainer="true">
            <edm:EntitySet Name="Products" EntityType="Example.Product" />
            <edm:FunctionImport Name="Edit" ReturnType="Demo.Product" EntitySet="Products" m:HttpMethod="POST" sap:action-for="Demo.Product"><edm:Parameter Name="ID" Type="Edm.Int32" Mode="In" /></edm:FunctionImport>
            <edm:FunctionImport Name="Activate" ReturnType="Demo.Product" EntitySet="Products" m:HttpMethod="POST" sap:action-for="Demo.Product"><edm:Parameter Name="ID" Type="Edm.Int32" Mode="In" /><edm:Parameter Name="SideEffectsQualifier" Type="Edm.String" Mode="In" Nullable="true" /></edm:FunctionImport>
          </edm:EntityContainer>
          <edm:Annotations Target="Example.Container/Products"><edm:Annotation Term="Common.DraftRoot"><edm:Record><edm:PropertyValue Property="EditAction" String="Example.Container/Edit" /><edm:PropertyValue Property="ActivationAction" String="Example.Container/Activate" /></edm:Record></edm:Annotation></edm:Annotations>
        </edm:Schema></edmx:DataServices>
      </edmx:Edmx>`
    const model = createODataV2Model({
      serviceUrl: 'https://example.test/odata',
      csrfToken: 'v2-list-draft-token',
      useBatch: false,
      defaultCountMode: 'None',
      fetch: async (input: RequestInfo | URL, init: RequestInit = {}) => {
        const url = new URL(input.toString())
        const method = init.method ?? 'GET'
        requests.push({ url, method, body: typeof init.body === 'string' ? init.body : undefined })
        if (url.pathname.endsWith('/$metadata'))
          return new Response(metadata, { headers: { 'content-type': 'application/xml' } })
        if (method === 'GET' && url.pathname.endsWith('/Products')) {
          return new Response(JSON.stringify({ d: { results: [{
            __metadata: { uri: 'https://example.test/odata/Products(1)', type: 'Demo.Product' },
            ID: 1,
            Name: serverProductName,
            IsActiveEntity: true,
          }], __count: '1' } }), { headers: { 'content-type': 'application/json' } })
        }
        if (url.pathname.endsWith('/Edit'))
          return new Response(JSON.stringify({ d: { ID: 1, Name: 'Before V2 list draft', IsActiveEntity: false, __metadata: { uri: 'https://example.test/odata/Products(1)' } } }), { headers: { 'content-type': 'application/json' } })
        if (method === 'MERGE' && url.pathname.endsWith('/Products(1)')) {
          serverProductName = JSON.parse(String(init.body ?? '{}')).Name
          return new Response(null, { status: 204 })
        }
        if (url.pathname.endsWith('/Activate'))
          return new Response(JSON.stringify({ d: { ID: 1, Name: 'Edited V2 list draft', IsActiveEntity: true, __metadata: { uri: 'https://example.test/odata/Products(1)' } } }), { headers: { 'content-type': 'application/json' } })
        throw new Error(`Unexpected OData V2 request: ${url}`)
      },
    })
    let session!: ODataDraftSession<EditableEntity>
    const ListBoundDraftCell = defineComponent({
      props: {
        context: { type: Object as PropType<ODataContext<EditableEntity>>, required: true },
      },
      setup(props) {
        session = useODataV2DraftSession(model, props.context, 'Products', {
          actions: { edit: 'Edit', activate: 'Activate' },
        })
        onMounted(() => {
          void session.edit()
        })
        return () => session.state.value === 'editing'
          ? h(EditableDraftODataCell, { session, protocol: '2.0' })
          : h('span', { 'aria-label': 'Loading draft' })
      },
    })
    const column: Ui5TableColumnDefinition = {
      property: 'Name',
      label: 'Product name',
      cell: ({ bindingContext }) => h(ListBoundDraftCell, { context: bindingContext as ODataContext<EditableEntity> }),
    }
    const wrapper = mount(Ui5GridTable, {
      props: {
        columnDefinitions: [column],
        selectionMode: 'None',
        visibleRowCount: 1,
        rowHeight: 33,
        threshold: 0,
      },
    })
    const api = wrapper.vm as any
    api.setModel(model)
    api.bindAggregation('rows', { path: '/Products', parameters: { countMode: 'None', pageSize: 1 } })

    try {
      await vi.waitFor(() => expect(wrapper.find('.sapUiTableContentRow:not(.sapUiTableEmptyRow)').exists()).toBe(true))
      const input = wrapper.get('input[aria-label="Draft product name"]')
      await vi.waitFor(() => expect(session.state.value).toBe('editing'))
      const draftSession = session
      expect((input.element as HTMLInputElement).value).toBe('Before V2 list draft')
      expect(requests.filter(request => request.method === 'GET').map(request => request.url.pathname)).toContain('/odata/Products')
      expect(draftSession.context.value?.getProperty('IsActiveEntity')).toBe(false)
      expect(draftSession.context.value?.getPath()).toBe('/Products(1)')

      await input.setValue('Edited V2 list draft')
      expect(await lastDraftCellWrite).toBe(true)
      await vi.waitFor(() => expect(requests.some(request => request.method === 'MERGE' && request.url.pathname.endsWith('/Products(1)'))).toBe(true))
      expect(draftSession.context.value?.getProperty('Name')).toBe('Edited V2 list draft')

      await draftSession.activate()
      expect(draftSession.state.value).toBe('active')
      expect(draftSession.context.value?.getProperty('IsActiveEntity')).toBe(true)
      expect(requests.find(request => request.url.pathname.endsWith('/Edit'))?.method).toBe('POST')
      expect(requests.find(request => request.url.pathname.endsWith('/Products(1)'))?.method).toBe('MERGE')
      expect(requests.find(request => request.url.pathname.endsWith('/Products(1)'))?.url.pathname).toBe('/odata/Products(1)')
      expect(JSON.parse(requests.find(request => request.url.pathname.endsWith('/Products(1)'))?.body ?? '{}')).toEqual({ Name: 'Edited V2 list draft' })
      expect(requests.find(request => request.url.pathname.endsWith('/Activate'))?.method).toBe('POST')
    }
    finally {
      wrapper.unmount()
    }
  })

  it('updates a JSON model property through a Vue bound cell and reflects external changes', async () => {
    const model = createJsonModel<{ Products: EditableEntity[] }>({
      Products: [
        { ID: 1, Name: 'Before edit' },
        { ID: 2, Name: 'Second product' },
      ],
    })
    const column: Ui5TableColumnDefinition = {
      property: 'Name',
      label: 'Product name',
      cell: ({ bindingContext }) => h(EditableJsonCell, {
        model,
        context: bindingContext as Ui5ModelBindingContext,
      }),
    }
    const wrapper = mount(Ui5GridTable, {
      props: { model, rowsPath: '/Products', columnDefinitions: [column], selectionMode: 'None', visibleRowCount: 1, rowHeight: 33 },
    })

    try {
      const input = wrapper.get('input[aria-label="Product name"]')
      expect((input.element as HTMLInputElement).value).toBe('Before edit')
      await input.setValue('Edited in table')

      expect(model.getProperty('/Products/0/Name')).toBe('Edited in table')
      model.setProperty('/Products/0/Name', 'Changed outside the cell')
      await vi.waitFor(() => expect((input.element as HTMLInputElement).value).toBe('Changed outside the cell'))

      await wrapper.setProps({ firstVisibleRow: 1 })
      await vi.waitFor(() => expect((input.element as HTMLInputElement).value).toBe('Second product'))
      await input.setValue('Edited after virtual scroll')
      expect(model.getProperty('/Products/1/Name')).toBe('Edited after virtual scroll')
    }
    finally {
      wrapper.unmount()
    }
  })

  it('keeps OData row contexts aligned after the virtual window moves', async () => {
    const requests: CapturedRequest[] = []
    const model = createODataV4Model({
      serviceUrl: 'https://example.test/odata',
      csrfToken: 'test-token',
      updateGroupId: '$direct',
      fetch: async (input: RequestInfo | URL, init: RequestInit = {}) => {
        requests.push({
          url: new URL(input.toString()),
          method: init.method ?? 'GET',
          body: typeof init.body === 'string' ? init.body : undefined,
        })
        return new Response(null, { status: 204 })
      },
    })
    const contexts = Array.from({ length: 12 }, (_, ID) => model.createContext<EditableEntity>(
      `/Products(ID=${ID})`,
      { ID, Name: `Product ${ID}` },
    ))
    const binding = {
      getLength: () => contexts.length,
      getContexts: (start = 0, length = contexts.length) => contexts.slice(start, start + length),
      getContextByIndex: (index: number) => contexts[index],
    }
    const column: Ui5TableColumnDefinition = {
      property: 'Name',
      label: 'Product name',
      cell: ({ bindingContext }) => h(EditableODataCell, {
        model,
        protocol: '4.0',
        context: bindingContext as ODataContext<EditableEntity>,
      }),
    }
    const wrapper = mount(Ui5GridTable, {
      props: {
        binding,
        columnDefinitions: [column],
        firstVisibleRow: 2,
        visibleRowCount: 2,
        rowHeight: 33,
        rowKey: 'ID',
        selectionMode: 'None',
      },
    })

    try {
      const inputs = () => wrapper.findAll('input[aria-label="Product name"]')
      await vi.waitFor(() => expect(inputs().map(input => (input.element as HTMLInputElement).value)).toEqual(['Product 2', 'Product 3']))

      await wrapper.setProps({ firstVisibleRow: 6 })
      expect((wrapper.vm as unknown as { getFirstVisibleRow: () => number }).getFirstVisibleRow()).toBe(6)
      await vi.waitFor(() => expect(inputs().map(input => (input.element as HTMLInputElement).value)).toEqual(['Product 6', 'Product 7']))
      await inputs()[1]!.setValue('Edited after scroll')

      await vi.waitFor(() => expect(requests).toHaveLength(1))
      expect(contexts[7]?.getProperty('Name')).toBe('Edited after scroll')
      expect(requests[0]?.url.pathname).toBe('/odata/Products(ID=7)')
      expect(requests[0]?.method).toBe('PATCH')
      expect(JSON.parse(requests[0]?.body ?? '{}')).toEqual({ Name: 'Edited after scroll' })
    }
    finally {
      wrapper.unmount()
    }
  })

  it('keeps the requested first row while an OData V4 binding has no contexts yet', async () => {
    const requests: URL[] = []
    const model = createODataV4Model({
      serviceUrl: 'https://example.test/odata',
      fetch: async (input: RequestInfo | URL) => {
        const url = new URL(input.toString())
        requests.push(url)
        const start = Number(url.searchParams.get('$skip') ?? 0)
        const length = Number(url.searchParams.get('$top') ?? 2)
        const value = Array.from({ length }, (_, offset) => {
          const ID = start + offset
          return { '@odata.id': `https://example.test/odata/Products(ID=${ID})`, ID, 'Name': `Product ${ID}` }
        })
        return new Response(JSON.stringify({ value, '@odata.count': '12' }), {
          headers: { 'content-type': 'application/json' },
        })
      },
    })
    const binding = model.bindList<EditableEntity>('/Products', { $count: true, pageSize: 2 })
    const wrapper = mount(Ui5GridTable, {
      props: {
        binding,
        columnDefinitions: [{ property: 'Name', label: 'Product' }],
        visibleRowCount: 2,
        threshold: 0,
        selectionMode: 'None',
      },
    })
    const api = wrapper.vm as unknown as { setFirstVisibleRow: (index: number) => unknown, getFirstVisibleRow: () => number }

    try {
      api.setFirstVisibleRow(6)
      expect(api.getFirstVisibleRow()).toBe(6)
      await vi.waitFor(() => expect(wrapper.text()).toContain('Product 6'))
      expect(requests.map(url => url.searchParams.get('$skip'))).toContain('6')
    }
    finally {
      wrapper.unmount()
      binding.destroy()
    }
  })

  it('loads and edits a later page through a real OData V4 list binding', async () => {
    const requests: CapturedRequest[] = []
    const model = createODataV4Model({
      serviceUrl: 'https://example.test/odata',
      csrfToken: 'test-token',
      updateGroupId: '$direct',
      fetch: async (input: RequestInfo | URL, init: RequestInit = {}) => {
        const url = new URL(input.toString())
        const method = init.method ?? 'GET'
        requests.push({ url, method, body: typeof init.body === 'string' ? init.body : undefined })

        if (method === 'PATCH')
          return new Response(null, { status: 204 })

        const start = Number(url.searchParams.get('$skip') ?? 0)
        const length = Number(url.searchParams.get('$top') ?? 2)
        const value = Array.from({ length }, (_, offset) => {
          const ID = start + offset
          return {
            '@odata.id': `https://example.test/odata/Products(ID=${ID})`,
            ID,
            'Name': `Product ${ID}`,
          }
        })
        return new Response(JSON.stringify({ value, '@odata.count': '12' }), {
          headers: { 'content-type': 'application/json' },
        })
      },
    })
    const binding = model.bindList<EditableEntity>('/Products', { $count: true, pageSize: 2 })
    const column: Ui5TableColumnDefinition = {
      property: 'Name',
      label: 'Product name',
      cell: ({ bindingContext }) => h(EditableODataCell, {
        model,
        protocol: '4.0',
        context: bindingContext as ODataContext<EditableEntity>,
      }),
    }
    const wrapper = mount(Ui5GridTable, {
      props: {
        binding,
        columnDefinitions: [column],
        visibleRowCount: 2,
        firstVisibleRow: 0,
        rowHeight: 33,
        threshold: 0,
        selectionMode: 'None',
      },
    })

    try {
      const inputs = () => wrapper.findAll('input[aria-label="Product name"]')
      await vi.waitFor(() => expect(inputs().map(input => (input.element as HTMLInputElement).value)).toEqual(['Product 0', 'Product 1']))

      await wrapper.setProps({ firstVisibleRow: 6 })
      await vi.waitFor(() => expect(inputs().map(input => (input.element as HTMLInputElement).value)).toEqual(['Product 6', 'Product 7']))
      await inputs()[1]!.setValue('Edited on later page')

      await vi.waitFor(() => expect(requests.some(request => request.method === 'PATCH')).toBe(true))
      expect(requests.filter(request => request.method === 'GET').map(request => request.url.searchParams.get('$skip'))).toEqual(['0', '6'])
      expect(requests.find(request => request.method === 'PATCH')?.url.pathname).toBe('/odata/Products(ID=7)')
      expect(JSON.parse(requests.find(request => request.method === 'PATCH')?.body ?? '{}')).toEqual({ Name: 'Edited on later page' })
    }
    finally {
      wrapper.unmount()
      binding.destroy()
    }
  })

  it.each([
    { protocol: '2.0' as const, name: 'OData V2' },
    { protocol: '4.0' as const, name: 'OData V4' },
  ])('requests only missing contexts for $name when viewport requests overlap', async ({ protocol }) => {
    const requests: URL[] = []
    const fetcher = async (input: RequestInfo | URL) => {
      const url = new URL(input.toString())
      requests.push(url)
      const start = Number(url.searchParams.get('$skip') ?? 0)
      const length = Number(url.searchParams.get('$top') ?? 0)
      const rows = Array.from({ length }, (_, offset) => {
        const ID = start + offset
        return { ID, Name: `Product ${ID}` }
      })
      const payload = protocol === '2.0'
        ? { d: { results: rows.map(row => ({ ...row, __metadata: { uri: `https://example.test/odata/Products(${row.ID})`, type: 'Demo.Product' } })) } }
        : { 'value': rows.map(row => ({ ...row, '@odata.id': `https://example.test/odata/Products(ID=${row.ID})` })), '@odata.count': 12 }
      return new Response(JSON.stringify(payload), {
        headers: { 'content-type': 'application/json' },
      })
    }
    const model = protocol === '2.0'
      ? createODataV2Model({ serviceUrl: 'https://example.test/odata', defaultCountMode: 'None', fetch: fetcher })
      : createODataV4Model({ serviceUrl: 'https://example.test/odata', fetch: fetcher })
    const binding = model.bindList<EditableEntity>('/Products', protocol === '2.0'
      ? { countMode: 'None', pageSize: 2 }
      : { $count: true, pageSize: 2 })
    const wrapper = mount(Ui5GridTable, {
      props: {
        binding,
        columnDefinitions: [{ property: 'Name', label: 'Product' }],
        visibleRowCount: 2,
        rowHeight: 33,
        threshold: 1,
        scrollThreshold: 4,
        selectionMode: 'None',
      },
    })

    try {
      await vi.waitFor(() => expect(wrapper.text()).toContain('Product 1'))
      const listRequests = () => requests.filter(url => url.pathname.endsWith('/Products'))
      expect(listRequests().map(url => [url.searchParams.get('$skip'), url.searchParams.get('$top')])).toEqual([['0', '4']])

      const wheel = new WheelEvent('wheel', {
        deltaY: 33,
        deltaMode: WheelEvent.DOM_DELTA_PIXEL,
        bubbles: true,
        cancelable: true,
      })
      wrapper.get('.ui5-grid-table-scroll').element.dispatchEvent(wheel)
      await new Promise<void>(resolve => requestAnimationFrame(() => resolve()))
      await vi.waitFor(() => expect(wrapper.vm.getFirstVisibleRow()).toBe(1))
      await vi.waitFor(() => expect(wrapper.text()).toContain('Product 2'))
      await vi.waitFor(() => expect(listRequests()).toHaveLength(2))

      expect(listRequests().map(url => [url.searchParams.get('$skip'), url.searchParams.get('$top')])).toEqual([
        ['0', '4'],
        ['4', '3'],
      ])
    }
    finally {
      wrapper.unmount()
      binding.destroy()
    }
  })

  it('loads and edits a later page through a real OData V2 list binding', async () => {
    const requests: CapturedRequest[] = []
    const model = createODataV2Model({
      serviceUrl: 'https://example.test/odata',
      csrfToken: 'test-token',
      useBatch: false,
      fetch: async (input: RequestInfo | URL, init: RequestInit = {}) => {
        const url = new URL(input.toString())
        const method = init.method ?? 'GET'
        requests.push({ url, method, body: typeof init.body === 'string' ? init.body : undefined })

        if (url.pathname.endsWith('/$count'))
          return new Response('12', { headers: { 'content-type': 'text/plain' } })
        if (method === 'MERGE')
          return new Response(null, { status: 204 })

        const start = Number(url.searchParams.get('$skip') ?? 0)
        const length = Number(url.searchParams.get('$top') ?? 2)
        const results = Array.from({ length }, (_, offset) => {
          const ID = start + offset
          return {
            __metadata: { uri: `https://example.test/odata/Products(${ID})`, type: 'Demo.Product' },
            ID,
            Name: `Product ${ID}`,
          }
        })
        return new Response(JSON.stringify({ d: { results, __count: '12' } }), {
          headers: { 'content-type': 'application/json' },
        })
      },
    })
    const binding = model.bindList<EditableEntity>('/Products', { countMode: 'Request', pageSize: 2 })
    const column: Ui5TableColumnDefinition = {
      property: 'Name',
      label: 'Product name',
      cell: ({ bindingContext }) => h(EditableODataCell, {
        model,
        protocol: '2.0',
        context: bindingContext as ODataContext<EditableEntity>,
      }),
    }
    const wrapper = mount(Ui5GridTable, {
      props: {
        binding,
        columnDefinitions: [column],
        visibleRowCount: 2,
        firstVisibleRow: 0,
        rowHeight: 33,
        threshold: 0,
        selectionMode: 'None',
      },
    })

    try {
      const inputs = () => wrapper.findAll('input[aria-label="Product name"]')
      await vi.waitFor(() => expect(inputs().map(input => (input.element as HTMLInputElement).value)).toEqual(['Product 0', 'Product 1']))

      await wrapper.setProps({ firstVisibleRow: 6 })
      await vi.waitFor(() => expect(inputs().map(input => (input.element as HTMLInputElement).value)).toEqual(['Product 6', 'Product 7']))
      const productPages = requests.filter(request => request.method === 'GET' && request.url.pathname.endsWith('/Products'))
      expect(productPages.map(request => request.url.searchParams.get('$skip'))).toEqual(['0', '6'])
      await inputs()[1]!.setValue('Edited on V2 later page')

      await vi.waitFor(() => expect(requests.some(request => request.method === 'MERGE')).toBe(true))
      expect(requests.find(request => request.method === 'MERGE')?.url.pathname).toBe('/odata/Products(7)')
      expect(JSON.parse(requests.find(request => request.method === 'MERGE')?.body ?? '{}')).toEqual({ Name: 'Edited on V2 later page' })
    }
    finally {
      wrapper.unmount()
      binding.destroy()
    }
  })

  it('reflects a server-side OData sort in the table busy state', async () => {
    let requestCount = 0
    const requestedUrls: URL[] = []
    let releaseSortRequest: (() => void) | undefined
    const sortRequestGate = new Promise<void>((resolve) => {
      releaseSortRequest = resolve
    })
    const model = createODataV4Model({
      serviceUrl: 'https://example.test/odata',
      fetch: async (input: RequestInfo | URL) => {
        const url = new URL(input.toString())
        requestedUrls.push(url)
        requestCount++
        if (requestCount > 1)
          await sortRequestGate
        const value = [{
          '@odata.id': 'https://example.test/odata/Products(ID=1)',
          'ID': 1,
          'Name': url.searchParams.get('$orderby') ? 'Sorted product' : 'Product 1',
        }]
        return new Response(JSON.stringify({ value, '@odata.count': '1' }), {
          headers: { 'content-type': 'application/json' },
        })
      },
    })
    const binding = model.bindList<EditableEntity>('/Products', { $count: true, pageSize: 1 })
    const wrapper = mount(Ui5GridTable, {
      props: {
        binding,
        columnDefinitions: [{ property: 'Name', label: 'Product', sortProperty: 'Name' }],
        enableBusyIndicator: true,
        visibleRowCount: 1,
        threshold: 0,
        selectionMode: 'None',
      },
    })

    try {
      const table = wrapper.get('.sapUiTable')
      await vi.waitFor(() => expect(wrapper.text()).toContain('Product 1'))
      await vi.waitFor(() => expect(binding.loading.value).toBe(false))

      ;(wrapper.vm as unknown as { sort: (column: string, order: 'Descending') => unknown }).sort('Name', 'Descending')
      await vi.waitFor(() => expect(binding.loading.value).toBe(true))
      await vi.waitFor(() => expect(table.attributes('aria-busy')).toBe('true'))
      expect(wrapper.emitted('busyStateChanged')?.at(-1)).toEqual([{ busy: true }])

      releaseSortRequest?.()
      await vi.waitFor(() => expect(binding.loading.value).toBe(false))
      await vi.waitFor(() => expect(table.attributes('aria-busy')).toBeUndefined())
      expect(wrapper.emitted('busyStateChanged')?.at(-1)).toEqual([{ busy: false }])
      expect(requestCount).toBe(2)
      expect(requestedUrls[1]?.searchParams.get('$orderby')).toBe('Name desc')
      expect(wrapper.text()).toContain('Sorted product')
    }
    finally {
      releaseSortRequest?.()
      wrapper.unmount()
      binding.destroy()
    }
  })

  it.each(['2.0', '4.0'] as const)('filters real OData %s table rows on the server and restores them when cleared', async (protocol) => {
    const requestedUrls: URL[] = []
    const fetcher = async (input: RequestInfo | URL) => {
      const url = new URL(input.toString())
      requestedUrls.push(url)
      const filter = url.searchParams.get('$filter') ?? ''
      const entities = filter
        ? [{ ID: 2, Name: 'Phone' }]
        : [{ ID: 1, Name: 'Alpha' }, { ID: 2, Name: 'Phone' }]

      if (protocol === '2.0') {
        return new Response(JSON.stringify({
          d: {
            results: entities.map(entity => ({
              ...entity,
              __metadata: { uri: `https://example.test/odata/Products(${entity.ID})`, type: 'Demo.Product' },
            })),
            __count: String(entities.length),
          },
        }), { headers: { 'content-type': 'application/json' } })
      }

      return new Response(JSON.stringify({
        'value': entities.map(entity => ({
          ...entity,
          '@odata.id': `https://example.test/odata/Products(ID=${entity.ID})`,
        })),
        '@odata.count': String(entities.length),
      }), { headers: { 'content-type': 'application/json' } })
    }
    const model = protocol === '2.0'
      ? createODataV2Model({ serviceUrl: 'https://example.test/odata', defaultCountMode: 'InlineRepeat', fetch: fetcher })
      : createODataV4Model({ serviceUrl: 'https://example.test/odata', fetch: fetcher })
    const binding = model.bindList<EditableEntity>('/Products', protocol === '2.0'
      ? { countMode: 'InlineRepeat', pageSize: 2 }
      : { $count: true, pageSize: 2 })
    const wrapper = mount(Ui5GridTable, {
      props: {
        binding,
        columnDefinitions: [{ property: 'Name', label: 'Product', filterProperty: 'Name' }],
        visibleRowCount: 2,
        threshold: 0,
        selectionMode: 'None',
      },
    })

    try {
      const cellTexts = () => wrapper.findAll('[role="gridcell"]').map(cell => cell.text())
      await vi.waitFor(() => expect(cellTexts()).toEqual(['Alpha', 'Phone']))

      ;(wrapper.vm as unknown as { filter: (column: string, value: string) => unknown }).filter('Name', 'Phone')
      const expectedFilter = protocol === '2.0'
        ? '(substringof(\'Phone\',Name))'
        : '(contains(Name,\'Phone\'))'
      await vi.waitFor(() => expect(requestedUrls.map(url => url.searchParams.get('$filter'))).toContain(expectedFilter))
      await vi.waitFor(() => expect(binding.loading.value).toBe(false))
      await vi.waitFor(() => expect(wrapper.findAll('.sapUiTableCtrl .sapUiTableContentRow')).toHaveLength(2))
      expect(cellTexts()).toEqual(['Phone'])
      expect(requestedUrls.filter(url => url.searchParams.get('$filter') === expectedFilter).map(url => url.searchParams.get('$skip'))).toEqual(['0'])

      ;(wrapper.vm as unknown as { filter: (column: string, value: string) => unknown }).filter('Name', '')
      await vi.waitFor(() => expect(cellTexts()).toEqual(['Alpha', 'Phone']))
      expect(requestedUrls.at(-1)?.searchParams.has('$filter')).toBe(false)
    }
    finally {
      wrapper.unmount()
      binding.destroy()
    }
  })

  it('keeps failed server-side table sorts in the OData binding error state', async () => {
    let requestCount = 0
    const model = createODataV4Model({
      serviceUrl: 'https://example.test/odata',
      fetch: async () => {
        requestCount++
        if (requestCount > 1) {
          return new Response(JSON.stringify({ error: { message: 'Sort service unavailable' } }), {
            status: 503,
            headers: { 'content-type': 'application/json' },
          })
        }
        return new Response(JSON.stringify({
          'value': [{ '@odata.id': 'https://example.test/odata/Products(ID=1)', 'ID': 1, 'Name': 'Product 1' }],
          '@odata.count': '1',
        }), { headers: { 'content-type': 'application/json' } })
      },
    })
    const binding = model.bindList<EditableEntity>('/Products', { $count: true, pageSize: 1 })
    const wrapper = mount(Ui5GridTable, {
      props: {
        binding,
        columnDefinitions: [{ property: 'Name', label: 'Product', sortProperty: 'Name' }],
        visibleRowCount: 1,
        threshold: 0,
        selectionMode: 'None',
      },
    })

    try {
      await vi.waitFor(() => expect(wrapper.text()).toContain('Product 1'))
      await vi.waitFor(() => expect(binding.loading.value).toBe(false))

      ;(wrapper.vm as unknown as { sort: (column: string, order: 'Descending') => unknown }).sort('Name', 'Descending')
      await vi.waitFor(() => expect(binding.error.value?.message).toContain('Sort service unavailable'))
      expect(binding.loading.value).toBe(false)
      expect(requestCount).toBe(2)
    }
    finally {
      wrapper.unmount()
      binding.destroy()
    }
  })

  it('loads a replacement binding while the previous binding query is still pending', async () => {
    let releaseProductSort: (() => void) | undefined
    const requestedPaths: string[] = []
    const productSortGate = new Promise<void>((resolve) => {
      releaseProductSort = resolve
    })
    const model = createODataV4Model({
      serviceUrl: 'https://example.test/odata',
      fetch: async (input: RequestInfo | URL) => {
        const url = new URL(input.toString())
        requestedPaths.push(url.pathname)
        if (url.pathname.endsWith('/Products') && url.searchParams.has('$orderby'))
          await productSortGate
        const isCategory = url.pathname.endsWith('/Categories')
        const name = isCategory ? 'Category 1' : url.searchParams.has('$orderby') ? 'Sorted product' : 'Product 1'
        const entitySet = isCategory ? 'Categories' : 'Products'
        return new Response(JSON.stringify({
          'value': [{ '@odata.id': `https://example.test/odata/${entitySet}(ID=1)`, 'ID': 1, 'Name': name }],
          '@odata.count': '1',
        }), { headers: { 'content-type': 'application/json' } })
      },
    })
    const products = model.bindList<EditableEntity>('/Products', { $count: true, pageSize: 1 })
    const categories = model.bindList<EditableEntity>('/Categories', { $count: true, pageSize: 1 })
    const wrapper = mount(Ui5GridTable, {
      props: {
        binding: products,
        columnDefinitions: [{ property: 'Name', label: 'Product', sortProperty: 'Name' }],
        visibleRowCount: 1,
        threshold: 0,
        selectionMode: 'None',
      },
    })

    try {
      await vi.waitFor(() => expect(wrapper.text()).toContain('Product 1'))
      await vi.waitFor(() => expect(products.loading.value).toBe(false))

      ;(wrapper.vm as unknown as { sort: (column: string, order: 'Descending') => unknown }).sort('Name', 'Descending')
      await vi.waitFor(() => expect(products.loading.value).toBe(true))
      ;(wrapper.vm as unknown as { bindRows: (binding: typeof categories) => unknown }).bindRows(categories)
      await vi.waitFor(() => expect(requestedPaths).toContain('/odata/Categories'))
      await vi.waitFor(() => expect(wrapper.text()).toContain('Category 1'))
      expect(products.loading.value).toBe(true)
    }
    finally {
      releaseProductSort?.()
      wrapper.unmount()
      products.destroy()
      categories.destroy()
    }
  })

  it('clears table busy state after a bound request fails without enabling an opt-in data-state plugin', async () => {
    let rejectRequest: (cause: Error) => void = () => undefined
    const request = new Promise<never>((_resolve, reject) => {
      rejectRequest = reject
    })
    const binding = {
      error: { value: undefined as Error | undefined },
      getLength: () => 1,
      requestContexts: async () => {
        try {
          await request
          return []
        }
        catch (cause) {
          binding.error.value = cause as Error
          throw cause
        }
      },
    }
    const wrapper = mount(Ui5GridTable, {
      props: { binding, enableBusyIndicator: true, visibleRowCount: 1 },
    })

    try {
      const table = wrapper.get('.sapUiTable')
      await vi.waitFor(() => expect(table.attributes('aria-busy')).toBe('true'))
      expect(wrapper.emitted('busyStateChanged')).toEqual([[{ busy: true }]])
      expect(wrapper.find('.sapMMsgStrip').exists()).toBe(false)

      rejectRequest(new Error('Service unavailable'))
      await vi.waitFor(() => expect(table.attributes('aria-busy')).toBeUndefined())

      expect(binding.error.value?.message).toBe('Service unavailable')
      expect(wrapper.find('.sapMMsgStrip').exists()).toBe(false)
      expect(wrapper.emitted('busyStateChanged')).toEqual([[{ busy: true }], [{ busy: false }]])
    }
    finally {
      wrapper.unmount()
    }
  })

  it('keeps the table busy until every overlapping visible-context request settles', async () => {
    const releaseRequests = new Map<number, () => void>()
    const binding = {
      contexts: { value: Array.from({ length: 10 }, (_, ID) => ({ getPath: () => `/Products/${ID}`, getObject: () => ({ ID, Name: `Product ${ID}` }) })) },
      getLength: () => 10,
      requestContexts: (start = 0) => new Promise<[]>((resolve) => {
        releaseRequests.set(start, () => resolve([]))
      }),
    }
    const wrapper = mount(Ui5GridTable, {
      props: {
        binding,
        enableBusyIndicator: true,
        visibleRowCount: 1,
        threshold: 0,
      },
    })

    try {
      const table = wrapper.get('.sapUiTable')
      await vi.waitFor(() => expect(releaseRequests.has(0)).toBe(true))
      expect(table.attributes('aria-busy')).toBe('true')

      await wrapper.setProps({ firstVisibleRow: 1 })
      await vi.waitFor(() => expect(releaseRequests.has(1)).toBe(true))
      expect(table.attributes('aria-busy')).toBe('true')

      // Resolve the newer viewport first. The older request still owns a pending response.
      releaseRequests.get(1)?.()
      await new Promise(resolve => setTimeout(resolve, 20))
      expect(table.attributes('aria-busy')).toBe('true')

      releaseRequests.get(0)?.()
      await vi.waitFor(() => expect(table.attributes('aria-busy')).toBeUndefined())
    }
    finally {
      for (const release of releaseRequests.values())
        release()
      wrapper.unmount()
    }
  })

  it('tracks external binding dataRequested and dataReceived events', async () => {
    const requestedHandlers: Array<() => void> = []
    const receivedHandlers: Array<() => void> = []
    const binding = {
      contexts: { value: [{ getPath: () => '/Products/0', getObject: () => ({ ID: 0, Name: 'Product 0' }) }] },
      loading: ref(false),
      getLength: () => 1,
      attachDataRequested: (handler: () => void) => {
        requestedHandlers.push(handler)
        return binding
      },
      detachDataRequested: (handler: () => void) => {
        requestedHandlers.splice(requestedHandlers.indexOf(handler), 1)
        return binding
      },
      attachDataReceived: (handler: () => void) => {
        receivedHandlers.push(handler)
        return binding
      },
      detachDataReceived: (handler: () => void) => {
        receivedHandlers.splice(receivedHandlers.indexOf(handler), 1)
        return binding
      },
    }
    const wrapper = mount(Ui5GridTable, {
      props: { binding, enableBusyIndicator: true, visibleRowCount: 1 },
    })

    try {
      const table = wrapper.get('.sapUiTable')
      expect(requestedHandlers).toHaveLength(1)
      expect(receivedHandlers).toHaveLength(1)

      requestedHandlers[0]?.()
      await nextTick()
      expect(table.attributes('aria-busy')).toBe('true')

      receivedHandlers[0]?.()
      await vi.waitFor(() => expect(table.attributes('aria-busy')).toBeUndefined())
    }
    finally {
      wrapper.unmount()
    }

    expect(requestedHandlers).toHaveLength(0)
    expect(receivedHandlers).toHaveLength(0)
  })

  it('renders reactive binding messages through the optional DataStateIndicator plugin', async () => {
    const messages = ref([{
      id: 'name-required',
      code: 'NAME_REQUIRED',
      message: 'Name is required',
      target: 'Products(1)/Name',
      additionalTargets: [],
      severity: 'Error' as const,
      technical: false,
      persistent: false,
      source: 'body' as const,
      requestPath: 'Products',
      status: 400,
    }])
    const binding = {
      messages,
      error: ref(undefined as Error | undefined),
      getPath: () => '/Products',
      getLength: () => 1,
    }
    const indicator = new Ui5DataStateIndicator()
    const close = vi.fn()
    indicator.attachClose(close)
    const wrapper = mount(Ui5GridTable, {
      props: { binding, plugins: [indicator] },
    })

    try {
      const strip = wrapper.get('.sapMMsgStrip')
      expect(strip.classes()).toContain('sapMMsgStripError')
      expect(strip.text()).toContain('Name is required')
      expect(wrapper.get('.sapUiTable').attributes('aria-labelledby')).toContain(strip.attributes('id'))

      indicator.setFilter(() => false)
      await vi.waitFor(() => expect(wrapper.find('.sapMMsgStrip').exists()).toBe(false))
      indicator.setFilter(undefined)
      await vi.waitFor(() => expect(wrapper.find('.sapMMsgStrip').exists()).toBe(true))
      indicator.setEnabled(false)
      await vi.waitFor(() => expect(wrapper.find('.sapMMsgStrip').exists()).toBe(false))
      indicator.setEnabled(true)
      await vi.waitFor(() => expect(wrapper.find('.sapMMsgStrip').exists()).toBe(true))

      await wrapper.get('.sapMMsgStripCloseButton').trigger('click')
      expect(wrapper.find('.sapMMsgStrip').exists()).toBe(false)
      expect(close).toHaveBeenCalledTimes(1)

      indicator.refresh()
      await vi.waitFor(() => expect(wrapper.find('.sapMMsgStrip').exists()).toBe(true))
      messages.value = []
      await vi.waitFor(() => expect(wrapper.find('.sapMMsgStrip').exists()).toBe(false))
    }
    finally {
      wrapper.unmount()
    }
  })

  it('lets dataStateChange listeners inspect or cancel the displayed binding messages', async () => {
    const messages = ref([{
      id: 'name-warning',
      code: 'NAME_WARNING',
      message: 'Name needs review',
      target: 'Products(1)/Name',
      additionalTargets: [],
      severity: 'Warning' as const,
      technical: false,
      persistent: false,
      source: 'body' as const,
      requestPath: 'Products',
      status: 200,
    }, {
      id: 'name-required',
      code: 'NAME_REQUIRED',
      message: 'Name is required',
      target: 'Products(1)/Name',
      additionalTargets: [],
      severity: 'Error' as const,
      technical: false,
      persistent: false,
      source: 'body' as const,
      requestPath: 'Products',
      status: 400,
    }])
    const binding = { messages, error: ref(undefined as Error | undefined), getPath: () => '/Products', getLength: () => 1 }
    const indicator = new Ui5DataStateIndicator().setFilter(() => false)
    const onDataStateChange = vi.fn((event: { getParameter: (name: string) => unknown, preventDefault: () => void }) => {
      const filteredMessages = event.getParameter('filteredMessages') as Array<{ message: string }>
      expect(filteredMessages).toEqual([])
      const dataState = event.getParameter('dataState') as { getProperty: (name: string) => unknown, getMessages: () => unknown[], getModelMessages: () => unknown[], getChanges: () => { messages: { value: unknown[], oldValue: unknown[] }, modelMessages: { value: unknown[], oldValue: unknown[] } } }
      expect(dataState.getProperty('messages')).toEqual([])
      expect(dataState.getMessages()).toEqual([messages.value[1], messages.value[0]])
      expect(dataState.getModelMessages()).toEqual(messages.value)
      expect(dataState.getChanges().messages).toEqual({ value: [messages.value[1], messages.value[0]], oldValue: [] })
      expect(dataState.getChanges().modelMessages).toEqual({ value: messages.value, oldValue: [] })
      event.preventDefault()
    })
    indicator.attachDataStateChange(onDataStateChange)
    const wrapper = mount(Ui5GridTable, { props: { binding, plugins: [indicator] } })

    try {
      await nextTick()
      expect(onDataStateChange).toHaveBeenCalledOnce()
      expect(wrapper.find('.sapMMsgStrip').exists()).toBe(false)

      indicator.detachDataStateChange(onDataStateChange)
      indicator.setFilter(message => message.severity === 'Error')
      indicator.refresh()
      await vi.waitFor(() => expect(wrapper.get('.sapMMsgStrip').text()).toContain('Name is required'))

      messages.value = []
      await vi.waitFor(() => expect(wrapper.find('.sapMMsgStrip').exists()).toBe(false))
    }
    finally {
      wrapper.unmount()
    }
  })

  it('applies and clears OData message filters from the DataStateIndicator link', async () => {
    const applyMessageFilter = vi.fn(async () => [])
    const clearMessageFilter = vi.fn(async () => [])
    const messages = ref([{
      id: 'name-required',
      code: 'NAME_REQUIRED',
      message: 'Name is required',
      target: 'Products(ID=1)/Name',
      additionalTargets: [],
      severity: 'Error' as const,
      technical: false,
      persistent: false,
      source: 'body' as const,
      requestPath: 'Products',
      status: 400,
    }])
    const requestFilterForMessages = vi.fn(async (filterMessage?: (message: typeof messages.value[number]) => boolean) => messages.value.some(message => !filterMessage || filterMessage(message))
      ? { path: 'ID', operator: 'EQ', value1: 1 }
      : null)
    const binding = {
      messages,
      error: ref(undefined as Error | undefined),
      getPath: () => '/Products',
      getLength: () => 1,
      requestFilterForMessages,
      applyMessageFilter,
      clearMessageFilter,
    }
    const indicator = new Ui5DataStateIndicator().setEnableFiltering(true)
    const wrapper = mount(Ui5GridTable, { props: { binding, plugins: [indicator] } })

    try {
      expect(wrapper.get('.sapMMsgStrip').text()).toContain('Filter Items')
      await wrapper.get('.sapMMsgStrip .sapMLnk').trigger('click')
      expect(requestFilterForMessages).toHaveBeenCalledOnce()
      expect(applyMessageFilter).toHaveBeenCalledWith({ path: 'ID', operator: 'EQ', value1: 1 })
      expect(indicator.isFiltering()).toBe(true)
      expect(wrapper.get('.sapMMsgStrip').text()).toContain('Clear Filter')
      expect(wrapper.get('.sapMMsgStrip').attributes('data-sap-ui-ms-closable')).toBe('false')
      expect(wrapper.find('.sapUiTableExt .sapMTB-Info-CTX').exists()).toBe(true)

      await wrapper.get('.sapMMsgStrip .sapMLnk').trigger('click')
      expect(clearMessageFilter).toHaveBeenCalledOnce()
      expect(indicator.isFiltering()).toBe(false)
      expect(wrapper.find('.sapUiTableExt .sapMTB-Info-CTX').exists()).toBe(false)

      await wrapper.get('.sapMMsgStrip .sapMLnk').trigger('click')
      expect(indicator.isFiltering()).toBe(true)
      messages.value = []
      await vi.waitFor(() => expect(indicator.isFiltering()).toBe(false))
      expect(clearMessageFilter).toHaveBeenCalledTimes(2)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('honors cancelable DataStateIndicator applyFilter and clearFilter events', async () => {
    const applyMessageFilter = vi.fn(async () => [])
    const clearMessageFilter = vi.fn(async () => [])
    const messages = ref([{
      id: 'name-required',
      code: 'NAME_REQUIRED',
      message: 'Name is required',
      target: 'Products(ID=1)/Name',
      additionalTargets: [],
      severity: 'Error' as const,
      technical: false,
      persistent: false,
      source: 'body' as const,
      requestPath: 'Products',
      status: 400,
    }])
    const binding = {
      messages,
      error: ref(undefined as Error | undefined),
      getPath: () => '/Products',
      getLength: () => 1,
      requestFilterForMessages: vi.fn(async () => ({ path: 'ID', operator: 'EQ', value1: 1 })),
      applyMessageFilter,
      clearMessageFilter,
    }
    const indicator = new Ui5DataStateIndicator().setEnableFiltering(true)
    const onApplyFilter = vi.fn((event: { getParameter: (name: string) => unknown, preventDefault: () => void }) => {
      expect(event.getParameter('filter')).toEqual({ path: 'ID', operator: 'EQ', value1: 1 })
      event.preventDefault()
    })
    const onClearFilter = vi.fn((event: { preventDefault: () => void }) => event.preventDefault())
    indicator.attachApplyFilter(onApplyFilter)
    indicator.attachClearFilter(onClearFilter)
    const wrapper = mount(Ui5GridTable, { props: { binding, plugins: [indicator] } })

    try {
      await wrapper.get('.sapMMsgStrip .sapMLnk').trigger('click')
      expect(onApplyFilter).toHaveBeenCalledOnce()
      expect(indicator.isFiltering()).toBe(true)
      expect(applyMessageFilter).not.toHaveBeenCalled()

      await wrapper.get('.sapMMsgStrip .sapMLnk').trigger('click')
      expect(onClearFilter).toHaveBeenCalledOnce()
      expect(indicator.isFiltering()).toBe(false)
      expect(clearMessageFilter).not.toHaveBeenCalled()
    }
    finally {
      wrapper.unmount()
    }
  })

  it('retries a failed OData V4 visible-context request after the viewport changes', async () => {
    const requests: CapturedRequest[] = []
    let pageRequestCount = 0
    const model = createODataV4Model({
      serviceUrl: 'https://example.test/odata',
      fetch: async (input: RequestInfo | URL, init: RequestInit = {}) => {
        const url = new URL(input.toString())
        const method = init.method ?? 'GET'
        requests.push({ url, method, body: typeof init.body === 'string' ? init.body : undefined })
        pageRequestCount++
        if (pageRequestCount === 1) {
          return new Response(JSON.stringify({ error: { message: 'Temporarily unavailable' } }), {
            status: 503,
            headers: { 'content-type': 'application/json' },
          })
        }

        const start = Number(url.searchParams.get('$skip') ?? 0)
        const length = Number(url.searchParams.get('$top') ?? 2)
        const value = Array.from({ length }, (_, offset) => {
          const ID = start + offset
          return { '@odata.id': `https://example.test/odata/Products(ID=${ID})`, ID, 'Name': `Product ${ID}` }
        })
        return new Response(JSON.stringify({ value, '@odata.count': '4' }), {
          headers: { 'content-type': 'application/json' },
        })
      },
    })
    const dataStateIndicator = new Ui5DataStateIndicator()
    const wrapper = mount(Ui5GridTable, {
      props: { plugins: [dataStateIndicator], enableBusyIndicator: true, visibleRowCount: 1, threshold: 0, selectionMode: 'None' },
    })
    const api = wrapper.vm as any
    api.setModel(model)
    api.bindAggregation('rows', { path: '/Products', parameters: { $count: true, pageSize: 1 } })
    const binding = api.getBinding('rows')

    try {
      const table = wrapper.get('.sapUiTable')
      await vi.waitFor(() => expect(binding.error.value?.message).toContain('Temporarily unavailable'))
      await vi.waitFor(() => expect(table.attributes('aria-busy')).toBeUndefined())
      expect(wrapper.get('.sapMMsgStrip').text()).toContain('Temporarily unavailable')
      expect(wrapper.get('.sapMMsgStrip').classes()).toContain('sapMMsgStripError')
      expect(wrapper.emitted('busyStateChanged')).toEqual([[{ busy: true }], [{ busy: false }]])

      await wrapper.setProps({ visibleRowCount: 2 })
      await vi.waitFor(() => expect(binding.error.value).toBeUndefined())
      await vi.waitFor(() => expect(binding.contexts.value[0]?.getProperty('Name')).toBe('Product 0'))
      expect(wrapper.get('.sapMMsgStrip').text()).toContain('Temporarily unavailable')
      expect(binding.messages.value.some((message: { message?: string, persistent?: boolean }) => message.message === 'Temporarily unavailable' && message.persistent)).toBe(true)

      expect(requests.filter(request => request.method === 'GET')).toHaveLength(2)
      expect(requests[0]?.url.pathname).toBe('/odata/Products')
      expect(requests[1]?.url.pathname).toBe('/odata/Products')
      expect(wrapper.emitted('busyStateChanged')).toEqual([
        [{ busy: true }],
        [{ busy: false }],
        [{ busy: true }],
        [{ busy: false }],
      ])
    }
    finally {
      wrapper.unmount()
    }
  })

  it('retries a failed OData V2 visible-context request after the viewport changes', async () => {
    const requests: CapturedRequest[] = []
    let pageRequestCount = 0
    const model = createODataV2Model({
      serviceUrl: 'https://example.test/odata',
      defaultCountMode: 'None',
      useBatch: false,
      fetch: async (input: RequestInfo | URL, init: RequestInit = {}) => {
        const url = new URL(input.toString())
        const method = init.method ?? 'GET'
        requests.push({ url, method, body: typeof init.body === 'string' ? init.body : undefined })
        pageRequestCount++
        if (pageRequestCount === 1) {
          return new Response(JSON.stringify({ error: { message: { value: 'Temporarily unavailable' } } }), {
            status: 503,
            headers: { 'content-type': 'application/json' },
          })
        }

        const start = Number(url.searchParams.get('$skip') ?? 0)
        const length = Number(url.searchParams.get('$top') ?? 2)
        const results = Array.from({ length }, (_, offset) => {
          const ID = start + offset
          return {
            __metadata: { uri: `https://example.test/odata/Products(${ID})`, type: 'Demo.Product' },
            ID,
            Name: `Product ${ID}`,
          }
        })
        return new Response(JSON.stringify({ d: { results } }), {
          headers: { 'content-type': 'application/json' },
        })
      },
    })
    const dataStateIndicator = new Ui5DataStateIndicator()
    const wrapper = mount(Ui5GridTable, {
      props: { plugins: [dataStateIndicator], enableBusyIndicator: true, visibleRowCount: 1, threshold: 0, selectionMode: 'None' },
    })
    const api = wrapper.vm as any
    api.setModel(model)
    api.bindAggregation('rows', { path: '/Products', parameters: { pageSize: 1 } })
    const binding = api.getBinding('rows')

    try {
      const table = wrapper.get('.sapUiTable')
      await vi.waitFor(() => expect(binding.error.value?.message).toContain('Temporarily unavailable'))
      await vi.waitFor(() => expect(table.attributes('aria-busy')).toBeUndefined())
      expect(wrapper.get('.sapMMsgStrip').text()).toContain('Temporarily unavailable')
      expect(wrapper.get('.sapMMsgStrip').classes()).toContain('sapMMsgStripError')
      expect(wrapper.emitted('busyStateChanged')).toEqual([[{ busy: true }], [{ busy: false }]])

      await wrapper.setProps({ visibleRowCount: 2 })
      await vi.waitFor(() => expect(binding.error.value).toBeUndefined())
      await vi.waitFor(() => expect(wrapper.find('.sapMMsgStrip').exists()).toBe(false))
      await vi.waitFor(() => expect(binding.contexts.value[0]?.getProperty('Name')).toBe('Product 0'))
      expect(binding.messages.value.some((message: { message?: string }) => message.message === 'Temporarily unavailable')).toBe(false)

      expect(requests.filter(request => request.method === 'GET')).toHaveLength(2)
      expect(requests.map(request => request.url.pathname)).toEqual(['/odata/Products', '/odata/Products'])
      expect(wrapper.emitted('busyStateChanged')).toEqual([
        [{ busy: true }],
        [{ busy: false }],
        [{ busy: true }],
        [{ busy: false }],
      ])
    }
    finally {
      wrapper.unmount()
    }
  })
})
