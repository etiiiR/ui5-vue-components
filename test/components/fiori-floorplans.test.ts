import type { ODataControlMetadataRequest } from '@ui5-vue/odata/controlMetadata'
import type { Ui5FioriObjectPageProps } from '../../packages/ui5-vue/src/ui5FioriFloorplans'
import type { ODataTableVariantCollection } from '../../packages/ui5-vue/src/ui5ODataTableVariants'
import type { Ui5TableColumnDefinition } from '../../packages/ui5-vue/src/ui5Table'
import { createODataV4Model, resolveODataControlMetadata, resolveODataObjectPageMetadata, useODataDraftEditor } from '@ui5-vue/odata'
import { flushPromises, mount } from '@vue/test-utils'
import { describe, expect, it, vi } from 'vitest'
import { effectScope, h, shallowRef } from 'vue'
import Ui5FioriAnalyticalListPage from '../../packages/ui5-vue/src/Ui5FioriAnalyticalListPage.vue'
import Ui5FioriListReport from '../../packages/ui5-vue/src/Ui5FioriListReport.vue'
import Ui5FioriObjectPage from '../../packages/ui5-vue/src/Ui5FioriObjectPage.vue'
import Ui5FioriWorklist from '../../packages/ui5-vue/src/Ui5FioriWorklist.vue'
import Ui5GridTable from '../../packages/ui5-vue/src/Ui5GridTable.vue'
import Ui5MacroFilterBar from '../../packages/ui5-vue/src/Ui5MacroFilterBar.vue'
import Ui5MetadataForm from '../../packages/ui5-vue/src/Ui5MetadataForm.vue'
import Ui5ODataTableVariants from '../../packages/ui5-vue/src/Ui5ODataTableVariants.vue'
import Ui5ResponsiveTable from '../../packages/ui5-vue/src/Ui5ResponsiveTable.vue'
import Ui5Select from '../../packages/ui5-vue/src/Ui5Select.vue'
import Ui5VariantManagement from '../../packages/ui5-vue/src/Ui5VariantManagement.vue'
import xml from '../fixtures/cap-planning-v4.metadata.xml?raw'

// A Windows checkout has CRLF line endings; the replacements below match LF.
const metadata = xml.replaceAll('\r\n', '\n').replace('<Annotation Term="UI.Identification">', `
  <Annotation Term="UI.Facets">
    <Collection>
      <Record Type="UI.ReferenceFacet">
        <PropertyValue Property="ID" String="General"/>
        <PropertyValue Property="Label" String="Overview"/>
        <PropertyValue Property="Target" AnnotationPath="@UI.Identification"/>
      </Record>
      <Record Type="UI.ReferenceFacet">
        <PropertyValue Property="ID" String="ActionLines"/>
        <PropertyValue Property="Label" String="Action lines"/>
        <PropertyValue Property="Target" AnnotationPath="_Aktionszeilen/@UI.LineItem"/>
      </Record>
    </Collection>
  </Annotation>
  <Annotation Term="UI.Identification">`)

const presentationMetadata = metadata.replace('<Annotations Target="PlanningService.Kategorien">', `
  <Annotations Target="PlanningService.Kategorien">
    <Annotation Term="UI.LineItem" Qualifier="Compact">
      <Collection>
        <Record Type="UI.DataField">
          <PropertyValue Property="Value" Path="Bezeichnung"/>
          <PropertyValue Property="Label" String="Category title"/>
        </Record>
      </Collection>
    </Annotation>
    <Annotation Term="UI.PresentationVariant">
      <Record>
        <PropertyValue Property="Visualizations">
          <Collection><AnnotationPath>@UI.LineItem#Compact</AnnotationPath></Collection>
        </PropertyValue>
        <PropertyValue Property="SortOrder">
          <Collection>
            <Record><PropertyValue Property="Property" PropertyPath="Bezeichnung"/><PropertyValue Property="Descending" Bool="true"/></Record>
            <Record><PropertyValue Property="Property" PropertyPath="Tiefe"/></Record>
            <Record><PropertyValue Property="Property" PropertyPath="ParentId"/></Record>
          </Collection>
        </PropertyValue>
      </Record>
    </Annotation>`)

const requiredFilterMetadata = metadata
  .replace('            <PropertyPath>Tiefe</PropertyPath>', '')
  .replace('<PropertyValue Property="Filterable" Bool="true"/>', `
    <PropertyValue Property="Filterable" Bool="true"/>
    <PropertyValue Property="RequiredProperties"><Collection><PropertyPath>Tiefe</PropertyPath></Collection></PropertyValue>
  `)

const fieldDefaultMetadata = metadata
  .replace('<Annotations Target="PlanningService.Kategorien/Bezeichnung">', `
    <Annotations Target="PlanningService.Kategorien/Bezeichnung">
      <Annotation Term="Common.FilterDefaultValue" String="00123"/>
  `)
  .replace('<Annotations Target="PlanningService.Kategorien/HatKinder">', `
    <Annotations Target="PlanningService.Kategorien/HatKinder">
      <Annotation Term="Common.FilterDefaultValue" Bool="false"/>
  `)

const selectionDefaultMetadata = fieldDefaultMetadata.replace('<Annotations Target="PlanningService.Kategorien">', `
  <Annotations Target="PlanningService.Kategorien">
    <Annotation Term="UI.SelectionVariant" Qualifier="Levels">
      <Record>
        <PropertyValue Property="SelectOptions"><Collection>
          <Record>
            <PropertyValue Property="PropertyName" PropertyPath="Tiefe"/>
            <PropertyValue Property="Ranges"><Collection><Record>
              <PropertyValue Property="Sign" EnumMember="UI.SelectionRangeSignType/I"/>
              <PropertyValue Property="Option" EnumMember="UI.SelectionRangeOptionType/BT"/>
              <PropertyValue Property="Low" Int="1"/>
              <PropertyValue Property="High" Int="3"/>
            </Record></Collection></PropertyValue>
          </Record>
          <Record>
            <PropertyValue Property="PropertyName" PropertyPath="Bezeichnung"/>
            <PropertyValue Property="Ranges"><Collection><Record>
              <PropertyValue Property="Sign" EnumMember="UI.SelectionRangeSignType/E"/>
              <PropertyValue Property="Option" EnumMember="UI.SelectionRangeOptionType/EQ"/>
              <PropertyValue Property="Low" String="Online"/>
            </Record></Collection></PropertyValue>
          </Record>
        </Collection></PropertyValue>
      </Record>
    </Annotation>
`)

const combinedPresentationMetadata = selectionDefaultMetadata
  .replace('<Annotations Target="PlanningService.Kategorien">', `
    <Annotations Target="PlanningService.Kategorien">
      <Annotation Term="UI.SelectionPresentationVariant" Qualifier="Sales">
        <Record>
          <PropertyValue Property="SelectionVariant" Path="@UI.SelectionVariant#Levels"/>
          <PropertyValue Property="PresentationVariant" AnnotationPath="@UI.PresentationVariant#Summary"/>
        </Record>
      </Annotation>
      <Annotation Term="UI.PresentationVariant" Qualifier="Summary">
        <Record>
          <PropertyValue Property="Visualizations"><Collection><AnnotationPath>@UI.LineItem#Summary</AnnotationPath></Collection></PropertyValue>
          <PropertyValue Property="SortOrder"><Collection><Record>
            <PropertyValue Property="Property" PropertyPath="Tiefe"/>
            <PropertyValue Property="Descending" Bool="true"/>
          </Record></Collection></PropertyValue>
        </Record>
      </Annotation>
      <Annotation Term="UI.LineItem" Qualifier="Summary">
        <Collection><Record Type="UI.DataField">
          <PropertyValue Property="Value" Path="Bezeichnung"/>
          <PropertyValue Property="Label" String="Sales category"/>
        </Record></Collection>
      </Annotation>
  `)
  .replace('Alias="UI"', 'Alias="RAP_UI"')
  .replace(/\bUI\.(?!v1\b)/g, 'RAP_UI.')

function setup(document = metadata, aggregateRows?: Record<string, unknown>[]) {
  const queries: URL[] = []
  const row = { 'KategorieId': '5a1e0000-0000-4000-8000-000000000002', 'Bezeichnung': 'Print', '@odata.id': 'Kategorien(5a1e0000-0000-4000-8000-000000000002)' }
  const model = createODataV4Model({
    serviceUrl: '/planning/',
    fetch: async (resource) => {
      const url = new URL(String(resource))
      if (url.pathname.endsWith('/$metadata'))
        return new Response(document)
      queries.push(url)
      return Response.json({ value: url.searchParams.has('$apply') && aggregateRows ? aggregateRows : [row] })
    },
  })
  return { model, queries, row, request: { version: 4, model, path: '/Kategorien' } as const }
}

describe('fiori floorplans', () => {
  it('applies a saved group and width to the responsive List Report and restores Standard', async () => {
    const { model, queries, request } = setup()
    const wrapper = mount(Ui5FioriListReport, {
      props: {
        title: 'Categories',
        model,
        metadata: request,
        liveMode: true,
        table: { renderer: 'responsive', columnOverrides: { Bezeichnung: { responsive: { width: '8rem' } } } },
        variants: {
          defaultKey: 'grouped',
          items: [{ key: 'grouped', name: 'Grouped', state: { columns: [], filters: {}, sorters: [], groupPath: 'Bezeichnung', widths: { Bezeichnung: '175px' } } }],
        },
      },
    })
    try {
      const width = () => {
        const column = wrapper.getComponent(Ui5ResponsiveTable).props('columns')?.find(item => item.key === 'Bezeichnung')
        return column && 'width' in column ? column.width : undefined
      }
      await vi.waitFor(() => expect(wrapper.text()).toContain('Bezeichnung: Print'))
      expect(queries[0]?.searchParams.get('$orderby')).toBe('Bezeichnung asc')
      expect(width()).toBe('175px')
      wrapper.getComponent(Ui5ODataTableVariants).vm.select('standard')
      await vi.waitFor(() => expect(queries.at(-1)?.searchParams.get('$orderby')).toBeNull())
      expect(wrapper.text()).not.toContain('Bezeichnung: Print')
      expect(width()).toBe('8rem')
    }
    finally {
      wrapper.unmount()
    }
  })

  it('captures a grid resize in the page view and restores the configured width with Standard', async () => {
    const { model, request } = setup()
    const wrapper = mount(Ui5FioriListReport, {
      props: { title: 'Categories', model, metadata: request, table: { columnOverrides: { Bezeichnung: { grid: { width: '12rem' } } } } },
    })
    try {
      const grid = wrapper.getComponent(Ui5GridTable)
      const column = () => grid.props('columnDefinitions')?.find((item: Ui5TableColumnDefinition) => item.property === 'Bezeichnung')
      await vi.waitFor(() => expect(column()?.width).toBe('12rem'))
      const views = wrapper.getComponent(Ui5ODataTableVariants)
      grid.vm.setColumnWidth('Bezeichnung', '210px')
      await flushPromises()
      expect(column()?.width).toBe('210px')
      expect(views.vm.modified).toBe(true)
      views.vm.select('standard')
      await flushPromises()
      expect(column()?.width).toBe('12rem')
      expect(views.vm.modified).toBe(false)
    }
    finally {
      wrapper.unmount()
    }
  })

  it.each([false, true])('persists Editing Status in a variant and applies it in live mode %s', async (liveMode) => {
    const draftMetadata = metadata.replace('<EntityType Name="Kategorien">', `<EntityType Name="DraftAdministrativeData">
        <Property Name="InProcessByUser" Type="Edm.String" />
      </EntityType>
      <EntityType Name="Kategorien">
        <Property Name="IsActiveEntity" Type="Edm.Boolean" />
        <Property Name="HasDraftEntity" Type="Edm.Boolean" />
        <NavigationProperty Name="SiblingEntity" Type="PlanningService.Kategorien" />
        <NavigationProperty Name="DraftAdministrativeData" Type="PlanningService.DraftAdministrativeData" />`)
    const { model, queries, request } = setup(draftMetadata)
    const wrapper = mount(Ui5FioriListReport, { props: {
      title: 'Categories',
      metadata: request,
      model,
      liveMode,
      table: { renderer: 'responsive' },
      variants: {
        defaultKey: 'own',
        items: [{ key: 'own', name: 'My drafts', state: { columns: [], sorters: [], filters: { $draftEditingStatus: 'ownDraft' } } }],
      },
    } })
    const go = () => wrapper.findAll('button').find(button => button.text() === 'Go')!.trigger('click')
    const filters = () => queries.map(url => url.searchParams.get('$filter'))
    const originalLanguage = document.documentElement.lang
    try {
      await flushPromises()
      if (!liveMode) {
        expect(queries).toHaveLength(0)
        await go()
        await flushPromises()
      }
      expect(filters().at(-1)).toContain('IsActiveEntity eq false')
      const status = wrapper.findAllComponents(Ui5Select).find(select => select.props('items')?.some(item => typeof item !== 'string' && item.key === 'ownDraft'))!
      expect(status.props('modelValue')).toBe('ownDraft')
      const previous = queries.length
      status.vm.$emit('update:modelValue', 'locked')
      await flushPromises()
      if (!liveMode) {
        expect(queries).toHaveLength(previous)
        await go()
      }
      await vi.waitFor(() => expect(filters().at(-1)).toContain('DraftAdministrativeData/InProcessByUser ne \'\''))
      expect(filters().at(-1)).toContain('SiblingEntity/IsActiveEntity eq null')
      wrapper.getComponent(Ui5ODataTableVariants).vm.select('standard')
      await flushPromises()
      if (!liveMode)
        await go()
      await vi.waitFor(() => expect(filters().at(-1)).toContain('IsActiveEntity eq false or SiblingEntity/IsActiveEntity eq null'))
      const beforeLanguageChange = queries.length
      document.documentElement.lang = 'es-MX'
      await vi.waitFor(() => expect(status.props('items')).toContainEqual({ key: 'ownDraft', text: 'Mi borrador' }))
      expect(status.props('ariaLabel')).toBe('Estado de edición')
      expect(status.props('items')).toContainEqual({ key: '', text: 'Todo' })
      expect(queries).toHaveLength(beforeLanguageChange)
    }
    finally {
      wrapper.unmount()
      document.documentElement.lang = originalLanguage
    }
  })

  it.each(['grid', 'responsive'] as const)('shows draft states in the %s table and preserves the caller projection', async (renderer) => {
    const draftMetadata = metadata
      .replace('<EntityType Name="Kategorien">', `<EntityType Name="DraftAdministrativeData">
        <Property Name="InProcessByUser" Type="Edm.String"/>
      </EntityType>
      <EntityType Name="Kategorien">
        <Property Name="IsActiveEntity" Type="Edm.Boolean"/>
        <Property Name="HasDraftEntity" Type="Edm.Boolean"/>
        <NavigationProperty Name="DraftAdministrativeData" Type="PlanningService.DraftAdministrativeData"/>`)
    const admin = [null, { DraftIsProcessedByMe: true, InProcessByUser: 'alice' }, { InProcessByUser: 'bob', InProcessByUserDescription: 'Bob' }, { InProcessByUser: '', LastChangedByUser: 'charlie' }, null]
    const rows = admin.map((data, index) => ({
      'KategorieId': `5a1e0000-0000-4000-8000-00000000000${index}`,
      'Bezeichnung': `Category ${index}`,
      'IsActiveEntity': index !== 0,
      'HasDraftEntity': index > 0 && index < 4,
      'DraftAdministrativeData': data,
      '@odata.id': `Kategorien(KategorieId=5a1e0000-0000-4000-8000-00000000000${index},IsActiveEntity=${index !== 0})`,
    }))
    const requests: URL[] = []
    const model = createODataV4Model({ serviceUrl: '/planning/', fetch: async (resource) => {
      const url = new URL(String(resource))
      if (url.pathname.endsWith('/$metadata'))
        return new Response(draftMetadata)
      requests.push(url)
      return Response.json({ 'value': rows, '@odata.count': rows.length })
    } })
    const table = { renderer, rowKey: 'KategorieId', listParameters: { $select: 'KategorieId,Bezeichnung', $expand: '_Parent($select=Bezeichnung)' } }
    const wrapper = mount(Ui5FioriListReport, { props: { title: 'Categories', model, metadata: { version: 4, model, path: '/Kategorien' }, table } })
    const originalLanguage = document.documentElement.lang
    try {
      await flushPromises()
      expect(requests).toHaveLength(0)
      await wrapper.findAll('button').find(button => button.text() === 'Go')!.trigger('click')
      await flushPromises()
      expect(requests[0]?.searchParams.get('$select')).toBe('KategorieId,Bezeichnung,IsActiveEntity,HasDraftEntity')
      expect(requests[0]?.searchParams.get('$expand')).toBe('_Parent($select=Bezeichnung),DraftAdministrativeData')
      expect(wrapper.findAll('.ui5-draft-row-status .sapMObjStatusText').map(status => status.text())).toEqual(['Draft', 'Draft', 'Locked by Bob', 'Unsaved Changes'])
      document.documentElement.lang = 'pt-BR'
      await vi.waitFor(() => expect(wrapper.findAll('.ui5-draft-row-status .sapMObjStatusText').map(status => status.text())).toEqual(['Rascunho', 'Rascunho', 'Bloqueado por Bob', 'Alterações não salvas']))
      expect(wrapper.findAll('.ui5-draft-row-status [title]').map(status => status.attributes('title'))).toContain('Última alteração por charlie')
      const existingExpand = '_Parent($select=Bezeichnung),DraftAdministrativeData($select=InProcessByUser)'
      await wrapper.setProps({ table: { ...table, listParameters: { ...table.listParameters, $expand: existingExpand } } })
      await flushPromises()
      expect(requests.at(-1)?.searchParams.get('$expand')).toBe(existingExpand)
      await wrapper.setProps({ table: { ...table, draftRowStatus: false } })
      await flushPromises()
      expect(requests.at(-1)?.searchParams.get('$expand')).toBe('_Parent($select=Bezeichnung)')
      expect(wrapper.find('.ui5-draft-row-status').exists()).toBe(false)
    }
    finally {
      wrapper.unmount()
      document.documentElement.lang = originalLanguage
    }
  })

  it.each([
    ['grid', false],
    ['grid', true],
    ['responsive', false],
    ['responsive', true],
  ] as const)('runs a LineItem action on a %s row with refresh failure %s', async (renderer, refreshFailed) => {
    const actionMetadata = presentationMetadata
      .replace('<Annotation Term="UI.LineItem" Qualifier="Compact">\n      <Collection>', `<Annotation Term="UI.LineItem" Qualifier="Compact"><Collection>
        <Record Type="UI.DataFieldForAction">
          <PropertyValue Property="Action" String="PlanningService.Prioritize"/>
          <PropertyValue Property="Label" String="Prioritize selected"/>
        </Record>`)
      .replace('</Schema>', `<Action Name="Prioritize" IsBound="true">
        <Parameter Name="entity" Type="PlanningService.Kategorien" Nullable="false"/>
        <Parameter Name="position" Type="Edm.Int32">
          <Annotation Term="Common.FieldControl" EnumMember="Common.FieldControlType/Mandatory"/>
        </Parameter>
        <Annotation Term="Org.OData.Core.V1.OperationAvailable" Path="entity/HatKinder"/>
      </Action></Schema>`)
    const rows = ['11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222'].map((id, index) => ({
      'KategorieId': id,
      'Bezeichnung': index ? 'Available' : 'Unavailable',
      'HatKinder': Boolean(index),
      '@odata.id': `Kategorien(${id})`,
      '@odata.etag': `W/"${index}"`,
    }))
    const writes: { path: string, etag: string | null, body: unknown }[] = []
    const reads: URL[] = []
    const model = createODataV4Model({
      serviceUrl: '/planning/',
      fetch: async (resource, init) => {
        const url = new URL(String(resource))
        if (url.pathname.endsWith('/$metadata'))
          return new Response(actionMetadata, { headers: { 'x-csrf-token': 'demo' } })
        if (init?.method === 'POST') {
          writes.push({ path: url.pathname, etag: new Headers(init.headers).get('If-Match'), body: JSON.parse(String(init.body)) })
          return new Response(null, { status: 204 })
        }
        reads.push(url)
        if (refreshFailed && writes.length)
          return Response.json({ error: { message: 'Demo service read error' } }, { status: 500 })
        return Response.json({ 'value': rows, '@odata.count': rows.length })
      },
    })
    const wrapper = mount(Ui5FioriListReport, {
      attachTo: document.body,
      props: { title: 'Categories', model, metadata: { version: 4, model, path: '/Kategorien' }, table: { renderer, rowKey: 'KategorieId' } },
    })
    const button = (text: string) => wrapper.findAll('button').find(button => button.text() === text)!
    const select = (index: number) => renderer === 'grid'
      ? wrapper.get(`.sapUiTableRowSelectionCell[data-ui5-row-index="${index}"]`).trigger('click')
      : wrapper.findAll('tbody [role="radio"]')[index]!.trigger('click')
    const previousLanguage = document.documentElement.lang
    try {
      await flushPromises()
      expect(reads).toHaveLength(0)
      await wrapper.get('input[aria-label="Bezeichnung"]').setValue('Available')
      await button('Go').trigger('click')
      await flushPromises()
      expect(reads[0]?.searchParams.get('$filter')).toContain('contains(Bezeichnung,\'Available\')')
      expect(button('Prioritize selected').attributes('disabled')).toBeDefined()
      await select(0)
      expect(button('Prioritize selected').attributes('disabled')).toBeDefined()
      await select(1)
      expect(button('Prioritize selected').attributes('disabled')).toBeUndefined()
      const initialReads = reads.length
      await button('Prioritize selected').trigger('click')
      await flushPromises()
      const dialog = document.body.querySelector('.sapMDialog')!
      const input = dialog.querySelector<HTMLInputElement>('input[aria-label="position"]')!
      const confirm = [...dialog.querySelectorAll('button')].find(button => button.textContent?.trim() === 'Prioritize selected')!
      expect(input.getAttribute('aria-required')).toBe('true')
      confirm.click()
      await flushPromises()
      expect(writes).toEqual([])
      input.value = '0'
      input.dispatchEvent(new Event('input', { bubbles: true }))
      await flushPromises()
      confirm.click()
      await flushPromises()
      expect(writes).toEqual([{ path: `/planning/${rows[1]!['@odata.id']}/PlanningService.Prioritize`, etag: 'W/"1"', body: { position: 0 } }])
      expect(reads.length).toBeGreaterThan(initialReads)
      expect(button('Prioritize selected').attributes('disabled')).toBeDefined()
      expect(wrapper.emitted('tableActionExecuted')).toHaveLength(1)
      if (refreshFailed) {
        expect(wrapper.text()).toContain('The action completed. Refresh failed. Demo service read error')
        document.documentElement.lang = 'es-MX'
        await vi.waitFor(() => expect(wrapper.text()).toContain('La acción se completó. No se pudieron actualizar los datos. Demo service read error'))
        expect(writes).toHaveLength(1)
      }
      else {
        expect(wrapper.emitted('error')).toBeUndefined()
      }
    }
    finally {
      wrapper.unmount()
      document.documentElement.lang = previousLanguage
    }
  })

  it.each([false, true])('executes an annotated Object Page action and reloads the entity with custom parameters %s', async (custom) => {
    const actionMetadata = metadata
      .replace('<Annotation Term="UI.Identification">\n          <Collection>', `<Annotation Term="UI.Identification"><Collection>
        <Record Type="UI.DataFieldForAction">
          <PropertyValue Property="Action" String="PlanningService.Prioritize"/>
          <PropertyValue Property="Label" String="Prioritize"/>
        </Record>
        <Record Type="UI.DataFieldForAction">
          <PropertyValue Property="Action" String="PlanningService.Prioritize"/>
          <PropertyValue Property="Determining" Bool="true"/>
          <PropertyValue Property="Label" String="Confirm priority"/>
        </Record>`)
      .replace('</Schema>', `<Action Name="Prioritize" IsBound="true">
        <Parameter Name="entity" Type="PlanningService.Kategorien" Nullable="false"/>
        <Parameter Name="position" Type="Edm.Int32">
          <Annotation Term="Org.OData.Core.V1.OptionalParameter"><Record/></Annotation>
        </Parameter>
      </Action>
      <Annotations Target="PlanningService.Prioritize/position">
        <Annotation Term="Common.FieldControl"><EnumMember>Common.FieldControlType/Mandatory</EnumMember></Annotation>
      </Annotations>
      <Annotations Target="PlanningService.Prioritize(PlanningService.Kategorien)">
        <Annotation Term="Org.OData.Core.V1.OperationAvailable" Path="entity/HatKinder"/>
      </Annotations></Schema>`)
    const path = '/Kategorien(5a1e0000-0000-4000-8000-000000000002)'
    const original = { 'Bezeichnung': 'Print', 'HatKinder': false, '@odata.etag': 'W/"1"' }
    const traffic: { path: string, method: string, etag: string | null, body: unknown }[] = []
    const model = createODataV4Model({
      serviceUrl: '/planning/',
      fetch: async (resource, init) => {
        const url = new URL(String(resource))
        if (url.pathname.endsWith('/$metadata'))
          return new Response(actionMetadata, { headers: { 'x-csrf-token': 'demo' } })
        const headers = new Headers(init?.headers)
        if (headers.get('x-csrf-token') === 'Fetch')
          return new Response(null, { headers: { 'x-csrf-token': 'demo' } })
        const method = init?.method ?? 'GET'
        traffic.push({ path: url.pathname, method, etag: headers.get('If-Match'), body: init?.body ? JSON.parse(String(init.body)) : undefined })
        if (method === 'POST')
          return new Response(null, { status: 204 })
        return Response.json({ ...original, Bezeichnung: 'Print first', HatKinder: true })
      },
    })
    const context = model.createContext(path, original)
    let validParameters = false
    const wrapper = mount(Ui5FioriObjectPage, {
      attachTo: document.body,
      props: {
        context,
        metadata: { version: 4, model, path: '/Kategorien' },
        sections: [],
        actionParameters: custom
          ? ({ action }) => {
              if (action.parameters[0]?.name !== 'position')
                return null
              expect(action.parameters[0]).toMatchObject({ mandatory: true, nullable: true, optional: true })
              const values: Record<string, unknown> = validParameters ? { position: 0 } : {}
              return values
            }
          : undefined,
      },
    })
    const button = () => wrapper.findAll('button').find(button => button.text() === 'Prioritize')!
    const previousLanguage = document.documentElement.lang
    try {
      await flushPromises()
      expect(button().attributes('disabled')).toBeDefined()
      expect(wrapper.get('.sapFDynamicPageFooter').text()).toContain('Confirm priority')
      context.object.value = { ...original, HatKinder: true }
      await flushPromises()
      expect(button().attributes('disabled')).toBeUndefined()
      if (custom)
        document.documentElement.lang = 'es-MX'
      await button().trigger('click')
      await flushPromises()
      if (custom) {
        expect(traffic).toEqual([])
        expect(wrapper.emitted('error')?.[0]?.[0]).toMatchObject({ message: 'Introduce un valor para position.' })
        expect(wrapper.get('[role="alert"]').text()).toContain('Introduce un valor para position.')
        document.documentElement.lang = 'pt-BR'
        await vi.waitFor(() => expect(wrapper.get('[role="alert"]').text()).toContain('Insira um valor para position.'))
        validParameters = true
        await button().trigger('click')
        await flushPromises()
      }
      else {
        const confirm = [...document.body.querySelectorAll('.sapMDialog button')].find(button => button.textContent?.trim() === 'Prioritize') as HTMLButtonElement
        confirm.click()
        await flushPromises()
        expect(document.body.querySelector('.sapMDialog [role="alert"]')?.textContent).toContain('Enter a value')
        expect(traffic).toEqual([])
        const input = document.body.querySelector<HTMLInputElement>('.sapMDialog input[aria-label="position"]')!
        expect(input.getAttribute('aria-required')).toBe('true')
        expect(document.body.querySelector(`.sapMDialog label[for="${input.id}"].sapMLabelRequired`)?.textContent).toContain('position')
        input.value = '0'
        input.dispatchEvent(new Event('input', { bubbles: true }))
        await flushPromises()
        confirm.click()
        await flushPromises()
      }
      expect(wrapper.emitted('error')?.length ?? 0).toBe(custom ? 1 : 0)
      expect(traffic).toEqual([
        { path: `/planning${path}/PlanningService.Prioritize`, method: 'POST', etag: 'W/"1"', body: { position: 0 } },
        { path: `/planning${path}`, method: 'GET', etag: null, body: undefined },
      ])
      expect(wrapper.emitted('actionExecuted')?.[0]?.[0]).toMatchObject({ name: 'PlanningService.Prioritize', availablePath: 'HatKinder' })
      expect(wrapper.get('h1').text()).toBe('Print first')
    }
    finally {
      wrapper.unmount()
      document.documentElement.lang = previousLanguage
    }
  })

  it.each([false, true])('preserves annotation defaults and parameter facets with a custom action dialog %s', async (custom) => {
    const actionMetadata = metadata
      .replace('<Annotation Term="UI.Identification">\n          <Collection>', `<Annotation Term="UI.Identification"><Collection>
        <Record Type="UI.DataFieldForAction">
          <PropertyValue Property="Action" String="PlanningService.Configure"/>
          <PropertyValue Property="Label" String="Configure"/>
        </Record>`)
      .replace('</Schema>', `
        <Action Name="Configure" IsBound="true">
          <Parameter Name="_it" Type="PlanningService.Kategorien"/>
          <Parameter Name="code" Type="Edm.String" Nullable="false" MaxLength="4">
            <Annotation Term="UI.ParameterDefaultValue" String="001"/>
          </Parameter>
          <Parameter Name="amount" Type="Edm.Decimal" Nullable="false" Precision="5" Scale="2"/>
          <Parameter Name="source" Type="Edm.String" Nullable="false">
            <Annotation Term="UI.ParameterDefaultValue" Path="_it/_Parent/Bezeichnung"/>
          </Parameter>
          <Parameter Name="enabled" Type="Edm.Boolean" Nullable="false">
            <Annotation Term="UI.ParameterDefaultValue"><Bool>false</Bool></Annotation>
            <Annotation Term="UI.Hidden"><Bool>true</Bool></Annotation>
          </Parameter>
          <Parameter Name="note" Type="Edm.String">
            <Annotation Term="UI.ParameterDefaultValue"><Null/></Annotation>
          </Parameter>
          <Parameter Name="tag" Type="Edm.String" Nullable="false">
            <Annotation Term="UI.ParameterDefaultValue" String=""/>
          </Parameter>
          <Parameter Name="priority" Type="Edm.Int32" Nullable="false"/>
          <Annotation Term="Common.DefaultValuesFunction" String="PlanningService.GetDefaults"/>
        </Action>
        <Annotations Target="PlanningService.Configure(PlanningService.Kategorien,Edm.String,Edm.Decimal,Edm.String,Edm.Boolean,Edm.String,Edm.String,Edm.Int32)/amount">
          <Annotation Term="Common.Label" String="Amount"/>
          <Annotation Term="UI.ParameterDefaultValue"><Decimal>12.30</Decimal></Annotation>
        </Annotations>
        <Function Name="GetDefaults" IsBound="true">
          <Parameter Name="_it" Type="PlanningService.Kategorien"/>
          <Parameter Name="code" Type="Edm.String"/>
          <ReturnType Type="PlanningService.ConfigDefaults"/>
        </Function>
        <ComplexType Name="ConfigDefaults">
          <Property Name="code" Type="Edm.String"/>
          <Property Name="amount" Type="Edm.Decimal"/>
          <Property Name="note" Type="Edm.String"/>
          <Property Name="priority" Type="Edm.Int32"/>
        </ComplexType>
      </Schema>`)
    const requests: string[] = []
    const writes: unknown[] = []
    const model = createODataV4Model({
      serviceUrl: '/planning/',
      csrfToken: 'demo',
      fetch: async (resource, init) => {
        const url = new URL(String(resource))
        if (url.pathname.endsWith('/$metadata'))
          return new Response(actionMetadata)
        requests.push(decodeURIComponent(url.pathname))
        if (init?.method === 'POST') {
          writes.push(JSON.parse(String(init.body)))
          return new Response(null, { status: 204 })
        }
        return Response.json({ code: 'SERVER', amount: '99.99', note: 'SERVER', priority: 7 })
      },
    })
    const context = model.createContext('/Kategorien(5a1e0000-0000-4000-8000-000000000002)', {
      Bezeichnung: 'Category',
      _Parent: { Bezeichnung: 'Root' },
    })
    const expected = { code: '001', amount: '12.30', source: 'Root', enabled: false, note: null, tag: '', priority: 7 }
    const consumeDefaults = vi.fn<NonNullable<Ui5FioriObjectPageProps['actionParameters']>>(({ action, defaults }) => {
      expect(action.parameters).toContainEqual(expect.objectContaining({ name: 'amount', label: 'Amount', facets: expect.objectContaining({ precision: 5, scale: 2 }) }))
      expect(action.parameters).toContainEqual(expect.objectContaining({ name: 'enabled', hidden: true }))
      expect(defaults).toEqual(expected)
      return { priority: 0 }
    })
    const wrapper = mount(Ui5FioriObjectPage, {
      attachTo: document.body,
      props: {
        context,
        metadata: { version: 4, model, path: '/Kategorien' },
        sections: [],
        refreshAfterAction: false,
        actionParameters: custom ? consumeDefaults : undefined,
      },
    })
    try {
      await flushPromises()
      await wrapper.findAll('button').find(button => button.text() === 'Configure')!.trigger('click')
      await flushPromises()
      expect(requests[0]).toContain('PlanningService.GetDefaults(code=\'001\')')
      if (!custom) {
        const code = document.body.querySelector<HTMLInputElement>('.sapMDialog input[aria-label="code"]')!
        const amount = document.body.querySelector<HTMLInputElement>('.sapMDialog input[aria-label="Amount"]')!
        expect(document.body.querySelector('.sapMDialog [aria-label="enabled"]')).toBeNull()
        expect(code.value).toBe('001')
        expect(code.maxLength).toBe(4)
        expect(amount.value).toBe('12.30')
        const confirm = [...document.body.querySelectorAll<HTMLButtonElement>('.sapMDialog button')].find(button => button.textContent?.trim() === 'Configure')!
        amount.value = '12.345'
        amount.dispatchEvent(new Event('input', { bubbles: true }))
        await flushPromises()
        confirm.click()
        await flushPromises()
        expect(document.body.querySelector('.sapMDialog [role="alert"]')?.textContent).toContain('no more than 2 fractional digits')
        expect(writes).toEqual([])
        amount.value = '12.30'
        amount.dispatchEvent(new Event('input', { bubbles: true }))
        await flushPromises()
        confirm.click()
        await flushPromises()
      }
      else {
        expect(consumeDefaults).toHaveBeenCalledOnce()
      }
      expect(writes).toEqual([{ ...expected, priority: custom ? 0 : 7 }])
      expect(wrapper.emitted('actionExecuted')).toHaveLength(1)
      expect(wrapper.emitted('error')).toBeUndefined()
    }
    finally {
      wrapper.unmount()
    }
  })

  it.each([
    { hidden: false, hasDefault: true },
    { hidden: true, hasDefault: true },
    { hidden: true, hasDefault: false },
  ])('handles a bound hidden action parameter with hidden=$hidden and default=$hasDefault', async ({ hidden, hasDefault }) => {
    const actionMetadata = metadata
      .replace('<Annotation Term="UI.Identification">\n          <Collection>', `<Annotation Term="UI.Identification"><Collection>
        <Record Type="UI.DataFieldForAction">
          <PropertyValue Property="Action" String="PlanningService.Route"/>
          <PropertyValue Property="Label" String="Route"/>
        </Record>`)
      .replace('</Schema>', `
        <Action Name="Route" IsBound="true">
          <Parameter Name="_it" Type="PlanningService.Kategorien"/>
          <Parameter Name="category" Type="Edm.String"/>
        </Action>
        <Annotations Target="PlanningService.Route(PlanningService.Kategorien,Edm.String)/category">
          <Annotation Term="UI.Hidden" Path="_it/HatKinder"/>
          <Annotation Term="Common.FieldControl" EnumMember="Common.FieldControlType/Mandatory"/>
          ${hasDefault ? '<Annotation Term="UI.ParameterDefaultValue" Path="_it/Bezeichnung"/>' : ''}
        </Annotations>
      </Schema>`)
    const writes: unknown[] = []
    const model = createODataV4Model({
      serviceUrl: '/planning/',
      csrfToken: 'demo',
      fetch: async (resource, init) => {
        if (new URL(String(resource)).pathname.endsWith('/$metadata'))
          return new Response(actionMetadata)
        if (init?.method === 'POST')
          writes.push(JSON.parse(String(init.body)))
        return new Response(null, { status: 204 })
      },
    })
    const context = model.createContext('/Kategorien(5a1e0000-0000-4000-8000-000000000002)', { Bezeichnung: 'Print', HatKinder: hidden })
    const previousLanguage = document.documentElement.lang
    document.documentElement.lang = 'es-MX'
    const wrapper = mount(Ui5FioriObjectPage, {
      attachTo: document.body,
      props: { context, metadata: { version: 4, model, path: '/Kategorien' }, sections: [], refreshAfterAction: false },
    })
    try {
      await flushPromises()
      await wrapper.findAll('button').find(button => button.text() === 'Route')!.trigger('click')
      await flushPromises()
      const dialog = document.querySelector('.sapMDialog')
      if (hidden) {
        expect(dialog).toBeNull()
      }
      else {
        expect(writes).toEqual([])
        expect(dialog?.querySelector<HTMLInputElement>('input[aria-label="category"]')?.value).toBe('Print')
        const confirm = [...dialog!.querySelectorAll('button')].find(button => button.textContent?.trim() === 'Route')!
        confirm.click()
        await flushPromises()
      }
      expect(writes).toEqual(hasDefault ? [{ category: 'Print' }] : [])
      if (hasDefault) {
        expect(wrapper.emitted('actionExecuted')).toHaveLength(1)
        expect(wrapper.emitted('error')).toBeUndefined()
      }
      else {
        expect(wrapper.emitted('actionExecuted')).toBeUndefined()
        expect(wrapper.get('[role="alert"]').text()).toContain('No hay un valor predeterminado para el parámetro oculto category.')
      }
    }
    finally {
      wrapper.unmount()
      document.documentElement.lang = previousLanguage
    }
  })

  it.each([false, true])('groups visible action parameters with an ungrouped parameter %s', async (withUngrouped) => {
    const signature = `PlanningService.Assign(PlanningService.Kategorien,Edm.String,Edm.String${withUngrouped ? ',Edm.String' : ''})`
    const sourceParameter = withUngrouped
      ? `<Parameter Name="source" Type="Edm.String" Nullable="false">
           <Annotation Term="UI.ParameterDefaultValue" String="web"/>
         </Parameter>`
      : ''
    const actionMetadata = metadata
      .replace('<Annotation Term="UI.Identification">\n          <Collection>', `<Annotation Term="UI.Identification"><Collection>
        <Record Type="UI.DataFieldForAction">
          <PropertyValue Property="Action" String="PlanningService.Assign"/>
          <PropertyValue Property="Label" String="Assign"/>
        </Record>`)
      .replace('</Schema>', `
        <Action Name="Assign" IsBound="true">
          <Parameter Name="_it" Type="PlanningService.Kategorien"/>
          <Parameter Name="mode" Type="Edm.String" Nullable="false">
            <Annotation Term="UI.ParameterDefaultValue" String="automatic"/>
          </Parameter>
          <Parameter Name="detail" Type="Edm.String" Nullable="false">
            <Annotation Term="UI.ParameterDefaultValue" String="default detail"/>
          </Parameter>
          ${sourceParameter}
        </Action>
        <Annotations Target="PlanningService.Assign(PlanningService.Kategorien)">
          <Annotation Term="UI.OperationParameterFacets">
            <Collection>
              <Record Type="UI.ReferenceFacet">
                <PropertyValue Property="Label" String="Mode options"/>
                <PropertyValue Property="Target" AnnotationPath="@UI.FieldGroup#Mode"/>
              </Record>
              <Record Type="UI.ReferenceFacet">
                <PropertyValue Property="Label" String="Details"/>
                <PropertyValue Property="Target" AnnotationPath="@UI.FieldGroup#Detail"/>
              </Record>
              <Record Type="UI.ReferenceFacet">
                <PropertyValue Property="Label" String="Invalid group"/>
                <PropertyValue Property="Target" AnnotationPath="@UI.FieldGroup#Missing"/>
              </Record>
            </Collection>
          </Annotation>
        </Annotations>
        <Annotations Target="${signature}">
          <Annotation Term="UI.FieldGroup" Qualifier="Mode">
            <Record><PropertyValue Property="Data"><Collection>
              <Record Type="UI.DataField"><PropertyValue Property="Value" Path="mode"/></Record>
            </Collection></PropertyValue></Record>
          </Annotation>
          <Annotation Term="UI.FieldGroup" Qualifier="Detail">
            <Record><PropertyValue Property="Data"><Collection>
              <Record Type="UI.DataField"><PropertyValue Property="Value" Path="detail"/></Record>
              <Record Type="UI.DataField"><PropertyValue Property="Value" Path="mode"/></Record>
              <Record Type="UI.DataField"><PropertyValue Property="Value" Path="notAParameter"/></Record>
            </Collection></PropertyValue></Record>
          </Annotation>
        </Annotations>
        <Annotations Target="${signature}/detail">
          <Annotation Term="UI.Hidden">
            <If>
              <And>
                <Eq><Path>mode</Path><String>manual</String></Eq>
                <Not><Path>_it/HatKinder</Path></Not>
              </And>
              <Bool>false</Bool>
              <Bool>true</Bool>
            </If>
          </Annotation>
        </Annotations>
      </Schema>`)
    const writes: unknown[] = []
    const model = createODataV4Model({
      serviceUrl: '/planning/',
      csrfToken: 'demo',
      fetch: async (resource, init) => {
        if (new URL(String(resource)).pathname.endsWith('/$metadata'))
          return new Response(actionMetadata)
        if (init?.method === 'POST')
          writes.push(JSON.parse(String(init.body)))
        return new Response(null, { status: 204 })
      },
    })
    const context = model.createContext('/Kategorien(5a1e0000-0000-4000-8000-000000000002)', { Bezeichnung: 'Print', HatKinder: false })
    const wrapper = mount(Ui5FioriObjectPage, {
      attachTo: document.body,
      props: { context, metadata: { version: 4, model, path: '/Kategorien' }, sections: [], refreshAfterAction: false },
    })
    const input = (name: string) => document.querySelector<HTMLInputElement>(`.sapMDialog input[aria-label="${name}"]`)
    const groupTitles = () => [...document.querySelectorAll('.sapMDialog .sapUiFormTitle')].map(title => title.textContent?.trim())
    async function setInput(name: string, value: string) {
      const control = input(name)!
      control.value = value
      control.dispatchEvent(new Event('input', { bubbles: true }))
      await flushPromises()
    }
    try {
      await flushPromises()
      await wrapper.findAll('button').find(button => button.text() === 'Assign')!.trigger('click')
      await flushPromises()
      expect(input('mode')?.value).toBe('automatic')
      expect(input('detail')).toBeNull()
      expect(input('source')?.value).toBe(withUngrouped ? 'web' : undefined)
      expect(groupTitles()).toEqual(['Mode options'])

      const mode = input('mode')!
      mode.focus()
      await setInput('mode', 'manual')
      expect(input('detail')?.value).toBe('default detail')
      expect(document.activeElement).toBe(mode)
      expect(groupTitles()).toEqual(['Mode options', 'Details'])
      expect(document.querySelectorAll('.sapMDialog input[aria-label="mode"]')).toHaveLength(1)
      await setInput('detail', 'entered detail')
      context.setProperty('HatKinder', true)
      await flushPromises()
      expect(input('detail')).toBeNull()
      context.setProperty('HatKinder', false)
      await flushPromises()
      expect(input('detail')?.value).toBe('entered detail')

      await setInput('mode', 'automatic')
      expect(input('detail')).toBeNull()
      expect(groupTitles()).toEqual(['Mode options'])
      const confirm = [...document.querySelectorAll<HTMLButtonElement>('.sapMDialog button')].find(button => button.textContent?.trim() === 'Assign')!
      confirm.click()
      await flushPromises()
      expect(writes).toEqual([{ mode: 'automatic', detail: 'default detail', ...(withUngrouped ? { source: 'web' } : {}) }])
      expect(wrapper.emitted('actionExecuted')).toHaveLength(1)
      expect(wrapper.emitted('actionExecuted')?.[0]?.[0]).toMatchObject({
        parameterGroups: [
          { label: 'Mode options', parameters: ['mode'] },
          { label: 'Details', parameters: ['detail'] },
        ],
      })
    }
    finally {
      wrapper.unmount()
    }
  })

  it('uses current action parameter values to filter value help and only writes on action confirmation', async () => {
    const actionMetadata = metadata
      .replace('<Annotation Term="UI.Identification">\n          <Collection>', `<Annotation Term="UI.Identification"><Collection>
        <Record Type="UI.DataFieldForAction">
          <PropertyValue Property="Action" String="PlanningService.AssignRegion"/>
          <PropertyValue Property="Label" String="Assign region"/>
        </Record>`)
      .replace('</Schema>', `
        <Action Name="AssignRegion" IsBound="true">
          <Parameter Name="_it" Type="PlanningService.Kategorien"/>
          <Parameter Name="country" Type="Edm.String" Nullable="false">
            <Annotation Term="UI.ParameterDefaultValue" String="DE"/>
          </Parameter>
          <Parameter Name="region" Type="Edm.String" Nullable="false"/>
        </Action>
        <Annotations Target="PlanningService.AssignRegion/region">
          <Annotation Term="Common.ValueList">
            <Record>
              <PropertyValue Property="CollectionPath" String="Regions"/>
              <PropertyValue Property="Label" String="Regions"/>
              <PropertyValue Property="Parameters"><Collection>
                <Record Type="Common.ValueListParameterInOut">
                  <PropertyValue Property="LocalDataProperty" PropertyPath="region"/>
                  <PropertyValue Property="ValueListProperty" String="Code"/>
                </Record>
                <Record Type="Common.ValueListParameterIn">
                  <PropertyValue Property="LocalDataProperty" PropertyPath="country"/>
                  <PropertyValue Property="ValueListProperty" String="Country"/>
                </Record>
                <Record Type="Common.ValueListParameterDisplayOnly">
                  <PropertyValue Property="ValueListProperty" String="Name"/>
                </Record>
              </Collection></PropertyValue>
            </Record>
          </Annotation>
        </Annotations>
      </Schema>`)
    const lookups: URL[] = []
    const writes: unknown[] = []
    const model = createODataV4Model({
      serviceUrl: '/planning/',
      csrfToken: 'demo',
      fetch: async (resource, init) => {
        const url = new URL(String(resource))
        if (url.pathname.endsWith('/$metadata'))
          return new Response(actionMetadata)
        if (url.pathname.endsWith('/Regions')) {
          lookups.push(url)
          return Response.json({ value: [{ Code: 'ZH', Name: 'Zürich' }] })
        }
        if (init?.method === 'POST')
          writes.push(JSON.parse(String(init.body)))
        return new Response(null, { status: 204 })
      },
    })
    const context = model.createContext('/Kategorien(5a1e0000-0000-4000-8000-000000000002)', { country: 'US' })
    const wrapper = mount(Ui5FioriObjectPage, {
      attachTo: document.body,
      props: { context, metadata: { version: 4, model, path: '/Kategorien' }, sections: [], refreshAfterAction: false },
    })
    try {
      await flushPromises()
      await wrapper.findAll('button').find(button => button.text() === 'Assign region')!.trigger('click')
      await flushPromises()
      const dialog = document.body.querySelector('.sapMDialog')!
      const country = dialog.querySelector<HTMLInputElement>('input[aria-label="country"]')!
      const region = dialog.querySelector<HTMLInputElement>('input[aria-label="region"]')!
      country.value = 'CH'
      country.dispatchEvent(new Event('input', { bubbles: true }))
      await flushPromises()
      expect(lookups).toEqual([])
      dialog.querySelector<HTMLElement>('[aria-label="Show Value Help"]')!.click()
      await flushPromises()
      expect(lookups[0]?.searchParams.get('$filter')).toContain('Country eq \'CH\'')
      const option = [...document.body.querySelectorAll<HTMLElement>('.sapMDialog .sapMLIB')].find(item => item.textContent?.includes('Zürich'))
      expect(option).toBeDefined()
      option!.click()
      await vi.waitFor(() => expect(region.value).toBe('ZH'))
      expect(writes).toEqual([])
      expect(context.getProperty('region')).toBeUndefined()

      const confirm = [...dialog.querySelectorAll('button')].find(button => button.textContent?.trim() === 'Assign region')!
      confirm.click()
      await flushPromises()
      expect(writes).toEqual([{ country: 'CH', region: 'ZH' }])
      expect(wrapper.emitted('actionExecuted')).toHaveLength(1)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('shows the page variant selector by default and honors explicit table-only and disabled configurations', async () => {
    const { model, request } = setup()
    const wrapper = mount(Ui5FioriListReport, { props: { title: 'Categories', metadata: request, model } })
    try {
      await flushPromises()
      expect(wrapper.findAllComponents(Ui5ODataTableVariants)).toHaveLength(1)
      expect(wrapper.getComponent(Ui5ODataTableVariants).element.closest('.sapFDynamicPageTitle')).toBeTruthy()
      await wrapper.setProps({ variantManagement: false, variants: { items: [] } })
      expect(wrapper.findComponent(Ui5ODataTableVariants).exists()).toBe(false)
      await wrapper.setProps({ variants: undefined, variantManagement: undefined, table: { variantManagement: true } })
      expect(wrapper.findAllComponents(Ui5ODataTableVariants)).toHaveLength(1)
      expect(wrapper.getComponent(Ui5ODataTableVariants).element.closest('.sapFDynamicPageTitle')).toBeNull()
    }
    finally {
      wrapper.unmount()
    }
  })

  it('inherits page variant management on a worklist', async () => {
    const { model, request } = setup()
    const wrapper = mount(Ui5FioriWorklist, { props: { title: 'Categories', metadata: request, model } })
    try {
      await flushPromises()
      expect(wrapper.getComponent(Ui5ODataTableVariants).vm.selectedKey).toBe('standard')
      await wrapper.setProps({ variantManagement: false })
      expect(wrapper.findComponent(Ui5ODataTableVariants).exists()).toBe(false)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('loads and updates the bound variants when the selector is in the table toolbar', async () => {
    const { model, queries, request } = setup()
    const variants: ODataTableVariantCollection = {
      defaultKey: 'print',
      items: [{
        key: 'print',
        name: 'Print',
        state: { columns: [], filters: { Bezeichnung: 'Print' }, sorters: [] },
      }],
    }
    const updateVariants = vi.fn<(value: ODataTableVariantCollection | undefined) => void>()
    const wrapper = mount(Ui5FioriListReport, {
      props: {
        'title': 'Categories',
        'metadata': request,
        'model': model,
        'liveMode': true,
        'table': { variantManagement: true, renderer: 'responsive' },
        'variants': variants,
        'onUpdate:variants': updateVariants,
      },
    })
    try {
      await flushPromises()
      expect(wrapper.findAllComponents(Ui5ODataTableVariants)).toHaveLength(1)
      const manager = wrapper.getComponent(Ui5ODataTableVariants)
      expect(manager.element.closest('.sapFDynamicPageTitle')).toBeNull()
      expect(manager.vm.selectedKey).toBe('print')
      expect(queries[0]?.searchParams.get('$filter')).toContain('contains(Bezeichnung,\'Print\')')
      manager.getComponent(Ui5VariantManagement).vm.$emit('manage', { parameters: { renamed: [{ key: 'print', name: 'Print categories' }] } })
      await flushPromises()
      const saved = updateVariants.mock.lastCall?.[0]
      expect(saved).toMatchObject({ items: [{ key: 'print', name: 'Print categories' }] })
      await wrapper.setProps({ variants: saved })
      expect(manager.text()).toContain('Print categories')
      await wrapper.setProps({ variantManagement: true })
      expect(wrapper.findAllComponents(Ui5ODataTableVariants)).toHaveLength(1)
      expect(wrapper.getComponent(Ui5ODataTableVariants).element.closest('.sapFDynamicPageTitle')).toBeTruthy()
    }
    finally {
      wrapper.unmount()
    }
  })

  it('keeps an Object Page table view when navigating between sections', async () => {
    const { model, request, row } = setup()
    const context = model.createContext(row['@odata.id'], row)
    const wrapper = mount(Ui5FioriObjectPage, {
      attachTo: document.body,
      props: { metadata: request, model, context, section: 'ActionLines' },
    })
    try {
      await flushPromises()
      expect(wrapper.getComponent(Ui5ODataTableVariants).vm.selectedKey).toBe('standard')
      wrapper.getComponent(Ui5VariantManagement).vm.openSaveAsDialog()
      await flushPromises()
      const name = document.querySelector<HTMLInputElement>('[id$="-save-as-name-inner"]')!
      name.value = 'My action lines'
      name.dispatchEvent(new Event('input', { bubbles: true }))
      name.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
      await flushPromises()
      expect(wrapper.emitted('update:tableVariants')?.at(-1)?.[0]).toMatchObject({
        '/ActionLines': { items: [{ key: 'view-1', name: 'My action lines' }] },
      })
      await wrapper.setProps({ section: 'General' })
      expect(wrapper.findComponent(Ui5ODataTableVariants).exists()).toBe(false)
      await wrapper.setProps({ section: 'ActionLines' })
      await flushPromises()
      expect(wrapper.getComponent(Ui5ODataTableVariants).vm.selectedKey).toBe('view-1')
      await wrapper.setProps({ variantManagement: false })
      expect(wrapper.findComponent(Ui5ODataTableVariants).exists()).toBe(false)
    }
    finally {
      wrapper.unmount()
    }
  })

  it.each(['grid', 'responsive'] as const)('uses the presentation annotation on the first %s table request', async (renderer) => {
    const { model, queries, request } = setup(presentationMetadata)
    const wrapper = mount(Ui5FioriListReport, {
      props: { title: 'Kategorien', metadata: request, model, liveMode: true, table: { rowKey: 'KategorieId', renderer } },
    })
    try {
      await flushPromises()
      expect(queries.map(url => url.searchParams.get('$orderby'))).toEqual(['Bezeichnung desc,Tiefe asc'])
      const header = wrapper.findAll('[role="columnheader"]').find(column => column.text() === 'Category title')
      expect(header?.attributes('aria-sort')).toBe('descending')
      expect(wrapper.findAll('[role="columnheader"]').map(column => column.text())).not.toContain('Kategorie-ID')
    }
    finally {
      wrapper.unmount()
    }
  })

  it('honors a saved unsorted view and returns to the annotated standard order', async () => {
    const { model, queries, request } = setup(presentationMetadata)
    const wrapper = mount(Ui5FioriListReport, {
      props: {
        title: 'Kategorien',
        metadata: request,
        model,
        liveMode: true,
        table: { renderer: 'responsive', rowKey: 'KategorieId' },
        variants: {
          defaultKey: 'unsorted',
          items: [{ key: 'unsorted', name: 'Unsorted', state: { columns: [], sorters: [], filters: {} } }],
        },
      },
    })
    try {
      await flushPromises()
      expect(queries.map(url => url.searchParams.get('$orderby'))).toEqual([null])
      wrapper.getComponent(Ui5ODataTableVariants).vm.select('standard')
      await flushPromises()
      expect(queries.at(-1)?.searchParams.get('$orderby')).toBe('Bezeichnung desc,Tiefe asc')
    }
    finally {
      wrapper.unmount()
    }
  })

  it('lets an application specify its initial order while keeping the annotated columns', async () => {
    const { model, queries, request } = setup(presentationMetadata)
    const wrapper = mount(Ui5FioriListReport, {
      props: { title: 'Kategorien', metadata: request, model, liveMode: true, table: { renderer: 'responsive', listParameters: { $orderby: 'Tiefe desc' } } },
    })
    try {
      await flushPromises()
      expect(queries.map(url => url.searchParams.get('$orderby'))).toEqual(['Tiefe desc'])
      expect(wrapper.findAll('[role="columnheader"]').map(column => column.text())).toContain('Category title')
    }
    finally {
      wrapper.unmount()
    }
  })

  it.each([false, true])('uses one selection presentation variant for columns, sort, and filters in live mode %s', async (liveMode) => {
    const document = liveMode
      ? combinedPresentationMetadata
      : combinedPresentationMetadata.replace('Term="RAP_UI.SelectionPresentationVariant" Qualifier="Sales"', 'Term="RAP_UI.SelectionPresentationVariant"')
    const { model, queries, request } = setup(document)
    const currentMetadata = shallowRef<ODataControlMetadataRequest>(liveMode ? { ...request, term: 'SelectionPresentationVariant', qualifier: 'Sales' } : request)
    const wrapper = mount({
      setup: () => () => h(Ui5FioriListReport, {
        title: 'Categories',
        metadata: currentMetadata.value,
        model,
        liveMode,
        table: { renderer: 'responsive' },
      }),
    })
    try {
      await flushPromises()
      expect(wrapper.findAll('[role="columnheader"]').map(column => column.text())).toEqual(['Sales category'])
      if (!liveMode) {
        expect(queries).toEqual([])
        await wrapper.findAll('button').find(button => button.text() === 'Go')!.trigger('click')
        await flushPromises()
      }
      expect(queries).toHaveLength(1)
      expect(queries[0]?.searchParams.get('$orderby')).toBe('Tiefe desc')
      expect(queries[0]?.searchParams.get('$filter')).toContain('Tiefe ge 1 and Tiefe le 3')
      expect(queries[0]?.searchParams.get('$filter')).toContain('Bezeichnung ne \'Online\'')
      expect(queries[0]?.searchParams.get('$filter')).not.toContain('HatKinder')
      expect(wrapper.getComponent(Ui5ODataTableVariants).vm.modified).toBe(false)
      if (!liveMode) {
        currentMetadata.value = { ...request, term: 'LineItem', qualifier: 'Summary' }
        await flushPromises()
        expect(queries).toHaveLength(1)
        // Before the first Go: the sap.fe BeforeSearch IllustratedMessage (its title keeps the last words with a no-break space).
        expect(wrapper.text().replaceAll('\u00A0', ' ')).toContain('Let’s get some results')
      }
    }
    finally {
      wrapper.unmount()
    }
  })

  it('reports an incomplete explicit selection presentation variant and falls back for an implicit one', async () => {
    const document = combinedPresentationMetadata
      .replace('Path="@RAP_UI.SelectionVariant#Levels"', 'Path="@RAP_UI.SelectionVariant#Missing"')
      .replace('Term="RAP_UI.SelectionPresentationVariant" Qualifier="Sales"', 'Term="RAP_UI.SelectionPresentationVariant"')
    const { request, queries, model } = setup(document)
    const implicit = await resolveODataControlMetadata(request)
    expect(implicit.fields.length).toBeGreaterThan(1)
    expect(implicit.fields.some(field => field.label === 'Sales category')).toBe(false)
    expect(implicit.selectionVariantConditions).toBeUndefined()
    const wrapper = mount(Ui5FioriListReport, {
      props: { title: 'Categories', metadata: { ...request, term: 'SelectionPresentationVariant' }, model, liveMode: true, table: { renderer: 'responsive' } },
    })
    try {
      await flushPromises()
      expect(queries).toEqual([])
      expect(wrapper.emitted('error')?.[0]?.[0]).toMatchObject({ message: expect.stringContaining('must reference a SelectionVariant and a PresentationVariant') })
    }
    finally {
      wrapper.unmount()
    }
  })

  it('supports a qualified PresentationVariant target on an Object Page collection facet', async () => {
    const document = metadata.replace('_Aktionszeilen/@UI.LineItem', '_Aktionszeilen/@UI.PresentationVariant#ByTitle')
      .replace('<Annotations Target="PlanningService.Aktionszeilen">', `
        <Annotations Target="PlanningService.Aktionszeilen">
          <Annotation Term="UI.PresentationVariant" Qualifier="ByTitle">
            <Record>
              <PropertyValue Property="Visualizations"><Collection><AnnotationPath>@UI.LineItem</AnnotationPath></Collection></PropertyValue>
              <PropertyValue Property="SortOrder"><Collection><Record><PropertyValue Property="Property" PropertyPath="Bezeichnung"/></Record></Collection></PropertyValue>
            </Record>
          </Annotation>`)
    const { model, request, row } = setup(document)
    const page = await resolveODataObjectPageMetadata(request)
    const facet = page.facets.find(item => item.key === 'ActionLines')
    expect(facet).toMatchObject({ path: '_Aktionszeilen', term: 'PresentationVariant', qualifier: 'ByTitle' })
    const context = model.createContext(row['@odata.id'], row)
    const table = await resolveODataControlMetadata({ ...request, context, path: facet!.path, term: facet!.term, qualifier: facet!.qualifier })
    expect(table.fields.some(field => field.path === 'Bezeichnung')).toBe(true)
    expect(table.defaultSorters).toEqual([{ path: 'Bezeichnung', descending: false }])
  })

  it('applies an inline selection presentation variant to an Object Page collection section', async () => {
    const document = metadata.replace('_Aktionszeilen/@UI.LineItem', '_Aktionszeilen/@UI.SelectionPresentationVariant#ByTitle')
      .replace('<Annotations Target="PlanningService.Aktionszeilen">', `
        <Annotations Target="PlanningService.Aktionszeilen">
          <Annotation Term="UI.SelectionPresentationVariant" Qualifier="ByTitle">
            <Record>
              <PropertyValue Property="SelectionVariant"><Record>
                <PropertyValue Property="SelectOptions"><Collection><Record>
                  <PropertyValue Property="PropertyName" PropertyPath="Bezeichnung"/>
                  <PropertyValue Property="Ranges"><Collection><Record>
                    <PropertyValue Property="Sign" EnumMember="UI.SelectionRangeSignType/I"/>
                    <PropertyValue Property="Option" EnumMember="UI.SelectionRangeOptionType/EQ"/>
                    <PropertyValue Property="Low" String="Article"/>
                  </Record></Collection></PropertyValue>
                </Record></Collection></PropertyValue>
              </Record></PropertyValue>
              <PropertyValue Property="PresentationVariant"><Record>
                <PropertyValue Property="Visualizations"><Collection><AnnotationPath>@UI.LineItem</AnnotationPath></Collection></PropertyValue>
                <PropertyValue Property="SortOrder"><Collection><Record><PropertyValue Property="Property" PropertyPath="Bezeichnung"/></Record></Collection></PropertyValue>
              </Record></PropertyValue>
            </Record>
          </Annotation>`)
    const { model, queries, request, row } = setup(document)
    const context = model.createContext(row['@odata.id'], row)
    const wrapper = mount(Ui5FioriObjectPage, { props: { metadata: request, model, context, section: 'ActionLines' } })
    try {
      await flushPromises()
      const collection = queries.filter(url => url.pathname.endsWith('/_Aktionszeilen'))
      expect(collection).toHaveLength(1)
      expect(collection[0]?.searchParams.get('$orderby')).toBe('Bezeichnung asc')
      expect(collection[0]?.searchParams.get('$filter')).toContain('Bezeichnung eq \'Article\'')
    }
    finally {
      wrapper.unmount()
    }
  })

  it('combines SelectionFields, a result table and replaceable result actions', async () => {
    const { model, queries, request } = setup()
    const wrapper = mount(Ui5FioriListReport, {
      props: { title: 'Kategorien', metadata: request, model, table: { navigationProperty: 'Bezeichnung', rowKey: 'KategorieId', renderer: 'responsive' } },
      slots: { tableActions: () => h('button', { id: 'custom-action' }, 'Export') },
    })
    try {
      await flushPromises()
      expect(wrapper.get('h1').text()).toBe('Kategorien')
      expect(wrapper.get('#custom-action').text()).toBe('Export')
      expect(queries).toHaveLength(0)
      await wrapper.get('input[aria-label="Bezeichnung"]').setValue('Print')
      await wrapper.findAll('button').find(button => button.text() === 'Go')!.trigger('click')
      await flushPromises()
      expect(queries.some(url => url.searchParams.get('$filter')?.includes('contains(Bezeichnung,\'Print\')'))).toBe(true)
      // The whole row is the navigation target, not a link in one cell.
      expect(wrapper.find('.sapMListTblCell .sapMLnk').exists()).toBe(false)
      await wrapper.get('tr.sapMListTblRow:not(.sapMListTblHeader)').trigger('click')
      await vi.waitFor(() => expect(wrapper.emitted('open')?.[0]?.[0]).toBeDefined())
    }
    finally {
      wrapper.unmount()
    }
  })

  it.each(['grid', 'responsive'] as const)('loads the manual %s table only after Go and stages subsequent edits', async (renderer) => {
    const { model, queries, request } = setup()
    const wrapper = mount(Ui5FioriListReport, { props: { title: 'Categories', metadata: request, model, table: { renderer } } })
    const press = (text: string) => wrapper.findAll('button').find(button => button.text() === text)!.trigger('click')
    try {
      await flushPromises()
      // Before the first Go: the sap.fe BeforeSearch IllustratedMessage (its title keeps the last words with a no-break space).
      expect(wrapper.text().replaceAll('\u00A0', ' ')).toContain('Let’s get some results')
      expect(wrapper.text()).not.toContain('Categories (1)')
      expect(wrapper.find('button[title="Filter"]').exists()).toBe(false)
      const input = wrapper.get('input[aria-label="Bezeichnung"]')
      await input.setValue('Print')
      await input.trigger('change')
      await flushPromises()
      expect(queries).toHaveLength(0)
      await press('Go')
      await flushPromises()
      expect(queries).toHaveLength(1)
      expect(queries[0]?.searchParams.get('$filter')).toContain('contains(Bezeichnung,\'Print\')')
      expect(wrapper.text()).toContain('Categories (1)')
      await wrapper.get('button[aria-label="Collapse Header"]').trigger('click')
      const summary = wrapper.get('.sapFDynamicPageTitleSnapped')
      expect(summary.classes()).not.toContain('sapUiHidden')
      expect(summary.text()).toContain('Filters (1)')
      expect(summary.text()).toContain('Bezeichnung')
      await wrapper.get('button[aria-label="Expand Header"]').trigger('click')
      await press('Go')
      await flushPromises()
      expect(queries.length).toBeGreaterThan(1)
      expect(queries.at(-1)?.searchParams.get('$filter')).toContain('contains(Bezeichnung,\'Print\')')
      const afterRepeat = queries.length
      await press('Clear')
      await flushPromises()
      expect(queries).toHaveLength(afterRepeat)
      expect(summary.text()).toContain('Filters (1)')
      await press('Go')
      await flushPromises()
      expect(queries.length).toBeGreaterThan(afterRepeat)
      expect(queries.at(-1)?.searchParams.get('$filter')).toBeNull()
      expect(wrapper.find('.sapFDynamicPageTitleSnapped').exists()).toBe(false)
    }
    finally {
      wrapper.unmount()
    }
  })

  it.each([false, true])('applies basic search with filters and saved views in live mode %s', async (liveMode) => {
    const { model, queries, request } = setup()
    const wrapper = mount(Ui5FioriListReport, {
      props: {
        title: 'Categories',
        metadata: request,
        model,
        liveMode,
        table: { renderer: 'responsive', listParameters: { $search: 'Planning' } },
        variants: {
          defaultKey: 'print',
          items: [{ key: 'print', name: 'Print', state: { columns: [], sorters: [], filters: { Bezeichnung: 'Print' }, searchText: 'brochure' } }],
        },
      },
    })
    const press = (text: string) => wrapper.findAll('button').find(button => button.text() === text)!.trigger('click')
    const latestSearch = () => queries.at(-1)?.searchParams.get('$search')
    try {
      await flushPromises()
      const input = wrapper.get('input[role="searchbox"]')
      expect(input.element).toHaveProperty('value', 'brochure')
      if (!liveMode) {
        expect(queries).toHaveLength(0)
        await press('Go')
        await flushPromises()
      }
      expect(latestSearch()).toBe('(Planning) AND "brochure"')
      expect(queries.at(-1)?.searchParams.get('$filter')).toContain('contains(Bezeichnung,\'Print\')')

      const previous = queries.length
      await input.setValue('OR "catalog"')
      if (!liveMode) {
        await input.trigger('keydown', { key: 'Enter' })
        await wrapper.get('.sapMSFF').trigger('submit')
        await flushPromises()
        expect(queries).toHaveLength(previous)
        await press('Go')
      }
      await vi.waitFor(() => expect(latestSearch()).toBe('(Planning) AND "OR \\"catalog\\""'))
      expect(wrapper.getComponent(Ui5ODataTableVariants).vm.modified).toBe(true)

      await press('Clear')
      if (!liveMode) {
        expect(latestSearch()).toBe('(Planning) AND "OR \\"catalog\\""')
        await press('Go')
      }
      await vi.waitFor(() => expect(latestSearch()).toBe('Planning'))
      expect(queries.at(-1)?.searchParams.get('$filter')).toBeNull()
    }
    finally {
      wrapper.unmount()
    }
  })

  it('hides basic search when metadata excludes it or the page disables it', async () => {
    const restricted = metadata.replaceAll('<PropertyValue Property="Searchable" Bool="true"/>', '<PropertyValue Property="Searchable" Bool="false"/>')
    const { model, request } = setup(restricted)
    const wrapper = mount(Ui5FioriListReport, { props: { title: 'Categories', metadata: request, model } })
    try {
      await flushPromises()
      expect(wrapper.find('input[role="searchbox"]').exists()).toBe(false)
      await wrapper.setProps({ basicSearch: true })
      expect(wrapper.find('input[role="searchbox"]').exists()).toBe(true)
      await wrapper.setProps({ basicSearch: false })
      expect(wrapper.find('input[role="searchbox"]').exists()).toBe(false)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('stages typed property defaults for Go even with variant management disabled', async () => {
    const { model, queries, request } = setup(fieldDefaultMetadata)
    const wrapper = mount(Ui5FioriListReport, {
      props: { title: 'Categories', metadata: request, model, variantManagement: false, table: { renderer: 'responsive' } },
    })
    const press = (text: string) => wrapper.findAll('button').find(button => button.text() === text)!.trigger('click')
    try {
      await flushPromises()
      expect(wrapper.text()).toContain('=00123')
      expect(queries).toHaveLength(0)
      await press('Go')
      await flushPromises()
      expect(queries).toHaveLength(1)
      const filter = queries[0]?.searchParams.get('$filter')
      expect(filter).toContain('Bezeichnung eq \'00123\'')
      expect(filter).toContain('HatKinder eq false')
      await press('Clear')
      await press('Go')
      await flushPromises()
      expect(queries.at(-1)?.searchParams.get('$filter')).toBeNull()
    }
    finally {
      wrapper.unmount()
    }
  })

  it('keeps a saved view independent and restores qualified selection defaults for live chart and table', async () => {
    const { model, queries, request } = setup(selectionDefaultMetadata)
    const wrapper = mount(Ui5FioriAnalyticalListPage, {
      props: {
        title: 'Categories',
        metadata: { ...request, selectionVariant: 'Levels' },
        model,
        liveMode: true,
        chart: { path: '/Kategorien', dimension: 'Tiefe', title: 'Categories by level' },
        table: { renderer: 'responsive' },
        variants: {
          defaultKey: 'top',
          items: [{ key: 'top', name: 'Top level', state: { columns: [], sorters: [], filters: { Tiefe: '0' } } }],
        },
      },
    })
    try {
      await flushPromises()
      expect(queries).toHaveLength(2)
      expect(queries.every(url => (url.searchParams.get('$apply') ?? url.searchParams.get('$filter'))?.includes('Tiefe eq 0'))).toBe(true)
      const manager = wrapper.getComponent(Ui5ODataTableVariants)
      expect(manager.vm.selectedKey).toBe('top')
      manager.vm.select('standard')
      await flushPromises()
      expect(queries).toHaveLength(4)
      for (const url of queries.slice(2)) {
        const criteria = url.searchParams.get('$apply') ?? url.searchParams.get('$filter')
        expect(criteria).toContain('Tiefe ge 1 and Tiefe le 3')
        expect(criteria).toContain('Bezeichnung ne \'Online\'')
        expect(criteria).not.toContain('HatKinder')
      }
      expect(manager.vm.modified).toBe(false)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('keeps a required filter visible outside SelectionFields and only runs Go with a valid value', async () => {
    const { model, queries, request } = setup(requiredFilterMetadata)
    const wrapper = mount(Ui5FioriListReport, {
      attachTo: document.body,
      props: {
        title: 'Categories',
        metadata: request,
        model,
        table: { renderer: 'responsive' },
        variants: {
          defaultKey: 'empty',
          items: [{ key: 'empty', name: 'Empty view', state: { columns: [], sorters: [], filters: {}, filterFieldPaths: [] } }],
        },
      },
    })
    const press = (text: string) => wrapper.findAll('button').find(button => button.text() === text)!.trigger('click')
    try {
      await flushPromises()
      expect(wrapper.get('label.sapMLabelRequired').text()).toContain('Tiefe')
      expect(wrapper.text().replaceAll('\u00A0', ' ')).toContain('Enter the required filters to load results')
      expect(queries).toHaveLength(0)
      const input = wrapper.get('input[aria-label="Tiefe"]')
      await press('Go')
      expect(input.attributes('aria-invalid')).toBe('true')
      await input.setValue('invalid')
      await press('Go')
      await flushPromises()
      expect(queries).toHaveLength(0)

      await press('Adapt Filters')
      await flushPromises()
      // AdaptFiltersPanelContent: a required filter has no Remove button and keeps its visibility until it has a value.
      const item = [...document.body.querySelectorAll('li.sapMCLI')].find(node => node.textContent?.includes('Tiefe'))!
      expect(item.querySelector('button[id*="-listView-delete-"]')).toBeNull()
      expect(item.querySelector('button[id*="-listView-visibility-"]')?.getAttribute('disabled')).toBe('disabled')
      const cancel = [...document.body.querySelectorAll('button')].find(button => button.textContent?.trim() === 'Cancel')!
      cancel.click()
      await flushPromises()

      await input.setValue('0')
      expect(queries).toHaveLength(0)
      await press('Go')
      await flushPromises()
      expect(queries).toHaveLength(1)
      expect(queries[0]?.searchParams.get('$filter')).toContain('Tiefe eq 0')

      await press('Clear')
      await press('Go')
      await flushPromises()
      expect(queries).toHaveLength(1)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('blocks both live analytical reads until a required filter is valid and suspends them for an incomplete view', async () => {
    const { model, queries, request } = setup(requiredFilterMetadata)
    const wrapper = mount(Ui5FioriAnalyticalListPage, {
      props: {
        title: 'Categories',
        metadata: request,
        model,
        liveMode: true,
        table: { renderer: 'responsive' },
        chart: { path: '/Kategorien', dimension: 'Tiefe', title: 'Categories by level' },
        variants: {
          defaultKey: 'invalid',
          items: [{ key: 'invalid', name: 'Invalid level', state: { columns: [], sorters: [], filters: { Tiefe: 'invalid' } } }],
        },
      },
    })
    try {
      await flushPromises()
      expect(queries).toHaveLength(0)
      expect(wrapper.findAll('button').some(button => button.text() === 'Go')).toBe(false)
      await wrapper.get('input[aria-label="Tiefe"]').setValue('1')
      await vi.waitFor(() => expect(queries).toHaveLength(2))
      expect(queries.find(url => url.searchParams.has('$apply'))?.searchParams.get('$apply')).toContain('filter(Tiefe eq 1)')
      expect(queries.find(url => !url.searchParams.has('$apply'))?.searchParams.get('$filter')).toContain('Tiefe eq 1')
      wrapper.getComponent(Ui5ODataTableVariants).vm.select('standard')
      await flushPromises()
      expect(queries.slice(2).map(url => url.href)).toEqual([])
      expect(wrapper.text().replaceAll('\u00A0', ' ')).toContain('Enter the required filters to load results')
      expect(wrapper.text()).not.toContain('Categories by level')
    }
    finally {
      wrapper.unmount()
    }
  })

  it('loads immediately and searches as live text changes without submitting or consuming it', async () => {
    const { model, queries, request } = setup()
    const wrapper = mount(Ui5FioriListReport, { props: { title: 'Categories', metadata: request, model, liveMode: true, table: { renderer: 'responsive' } } })
    try {
      await flushPromises()
      expect(queries).toHaveLength(1)
      expect(wrapper.findAll('button').some(button => button.text() === 'Go')).toBe(false)
      const input = wrapper.get('input[aria-label="Bezeichnung"]')
      await input.setValue('Pri')
      await input.setValue('Print')
      await vi.waitFor(() => expect(queries).toHaveLength(2))
      expect(queries.at(-1)?.searchParams.get('$filter')).toContain('contains(Bezeichnung,\'Print\')')
      expect(input.element).toHaveProperty('value', 'Print')
      await wrapper.findAll('button').find(button => button.text() === 'Clear')!.trigger('click')
      await vi.waitFor(() => expect(queries).toHaveLength(3))
      expect(queries.at(-1)?.searchParams.get('$filter')).toBeNull()
    }
    finally {
      wrapper.unmount()
    }
  })

  it('marks the page view modified by staged filter bar values and applies a view automatically', async () => {
    const { model, queries, request } = setup()
    const wrapper = mount(Ui5FioriListReport, { props: { title: 'Categories', metadata: request, model, table: { renderer: 'responsive' } } })
    try {
      await flushPromises()
      const variants = wrapper.findComponent(Ui5ODataTableVariants)
      expect(variants.props('supportApplyAutomatically')).toBe(true)
      expect(variants.vm.modified).toBe(false)
      // A staged value (not yet Go) changes the view (SmartFilterBar#fetchVariant).
      wrapper.findComponent(Ui5MacroFilterBar).vm.applyFilterData({ filters: { Bezeichnung: 'Print' } })
      await flushPromises()
      expect(variants.vm.modified).toBe(true)
      expect(queries).toHaveLength(0)
      wrapper.findComponent(Ui5VariantManagement).vm.$emit('save', { parameters: { name: 'Print', overwrite: false, execute: true } })
      await flushPromises()
      const collection = wrapper.emitted('update:variants')?.at(-1)?.[0] as ODataTableVariantCollection
      expect(collection.items[0]).toMatchObject({ executeOnSelect: true, state: { filters: { Bezeichnung: 'Print' } } })
      await wrapper.setProps({ variants: collection })
      variants.vm.select('standard')
      await flushPromises()
      expect(queries).toHaveLength(0)
      variants.vm.select(collection.items[0]!.key)
      await flushPromises()
      expect(queries).toHaveLength(1)
      expect(queries[0]?.searchParams.get('$filter')).toContain('Print')
    }
    finally {
      wrapper.unmount()
    }
  })

  it('lets a custom picker submit validated conditions through the default filter bar', async () => {
    const { model, queries, request } = setup()
    const wrapper = mount(Ui5FioriListReport, {
      props: { title: 'Categories', metadata: request, model, table: { renderer: 'responsive' } },
      slots: {
        filterValueHelp: ({ open, field, apply }) => {
          if (!open)
            return null
          return h('button', {
            type: 'button',
            onClick: () => apply([{ operator: 'EQ', value: 'Print', label: 'Print category' }]),
          }, `Pick ${field.label}`)
        },
      },
    })
    try {
      await flushPromises()
      const field = wrapper.get<HTMLInputElement>('input[aria-label="Bezeichnung"]').element.closest('.sapUiMdcFilterBarLayoutItem')
      field?.querySelector<HTMLElement>('[aria-label="Show Value Help"]')?.click()
      await flushPromises()
      await wrapper.findAll('button').find(button => button.text() === 'Pick Bezeichnung')!.trigger('click')
      expect(wrapper.get('.sapMTokenText').text()).toBe('Print category')
      expect(queries).toHaveLength(0)
      await wrapper.findAll('button').find(button => button.text() === 'Go')!.trigger('click')
      await flushPromises()
      expect(queries[0]?.searchParams.get('$filter')).toContain('Bezeichnung eq \'Print\'')
    }
    finally {
      wrapper.unmount()
    }
  })

  it.each([false, true])('lets a List Report replace its filter field, actions and Adapt Filters dialog in live mode %s', async (liveMode) => {
    const { model, queries, request } = setup()
    const wrapper = mount(Ui5FioriListReport, {
      props: { title: 'Categories', metadata: request, model, liveMode, table: { renderer: 'responsive' } },
      slots: {
        'filterField-Bezeichnung': ({ field, controlId, enabled, setConditions }) => h('button', {
          id: controlId,
          disabled: !enabled,
          onClick: () => setConditions([{ operator: 'EQ', value: 'Print' }]),
        }, `Set ${field.label}`),
        'filterActions': ({ apply, openAdaptFilters, enabled, liveMode: live }) => [
          ...(!live ? [h('button', { disabled: !enabled, onClick: apply }, 'Run report')] : []),
          h('button', { onClick: openAdaptFilters }, 'Choose fields'),
        ],
        'adaptFiltersDialog': ({ open, selectedPaths, setOpen }) => open
          ? h('button', { onClick: () => setOpen(false) }, `Close fields: ${selectedPaths.join(', ')}`)
          : null,
      },
    })
    try {
      const button = (text: string) => wrapper.findAll('button').find(candidate => candidate.text().startsWith(text))
      await vi.waitFor(() => expect(button('Set Bezeichnung')).toBeDefined())
      expect(wrapper.find('input[aria-label="Bezeichnung"]').exists()).toBe(false)
      if (liveMode)
        await vi.waitFor(() => expect(queries.length).toBeGreaterThan(0))
      await button('Choose fields')!.trigger('click')
      expect(button('Close fields:')?.text()).toContain('Bezeichnung')
      await button('Close fields:')!.trigger('click')
      expect(button('Close fields:')).toBeUndefined()
      await button('Set Bezeichnung')!.trigger('click')
      if (liveMode) {
        expect(button('Run report')).toBeUndefined()
      }
      else {
        expect(queries).toHaveLength(0)
        await button('Run report')!.trigger('click')
      }
      await vi.waitFor(() => expect(queries.at(-1)?.searchParams.get('$filter')).toContain('Bezeichnung eq \'Print\''))
    }
    finally {
      wrapper.unmount()
    }
  })

  it('infers header and navigation facets and allows a specific section to be replaced', async () => {
    const { model, request, row } = setup()
    const context = model.createContext(row['@odata.id'], row)
    const result = await resolveODataObjectPageMetadata({ ...request, context })
    expect(result.titlePath).toBe('Bezeichnung')
    expect(result.facets).toMatchObject([
      { key: 'General', label: 'Overview', term: 'Identification' },
      { key: 'ActionLines', path: '_Aktionszeilen', term: 'LineItem' },
    ])
    const wrapper = mount(Ui5FioriObjectPage, {
      props: { metadata: request, model, context },
      slots: { 'section-General': () => h('p', { id: 'replacement' }, 'Custom details') },
    })
    try {
      await flushPromises()
      expect(wrapper.get('h1').text()).toBe('Print')
      expect(wrapper.get('#replacement').text()).toBe('Custom details')
    }
    finally {
      wrapper.unmount()
    }
  })

  it('renders annotation collections as subsections and allows replacing each body and header facet', async () => {
    const groupedMetadata = metadata.replace(/<Annotation Term="UI.Facets">[\s\S]*?<\/Annotation>/, `
      <Annotation Term="UI.Facets">
        <Collection>
          <Record Type="UI.CollectionFacet">
            <PropertyValue Property="ID" String="Order"/>
            <PropertyValue Property="Label" String="Order details"/>
            <PropertyValue Property="Facets">
              <Collection>
                <Record Type="UI.ReferenceFacet">
                  <PropertyValue Property="ID" String="General"/>
                  <PropertyValue Property="Label" String="Overview"/>
                  <PropertyValue Property="Target" AnnotationPath="@UI.Identification"/>
                </Record>
                <Record Type="UI.ReferenceFacet">
                  <PropertyValue Property="ID" String="ActionLines"/>
                  <PropertyValue Property="Label" String="Action lines"/>
                  <PropertyValue Property="Target" AnnotationPath="_Aktionszeilen/@UI.LineItem"/>
                  <Annotation Term="UI.Hidden" Path="HideLines"/>
                </Record>
              </Collection>
            </PropertyValue>
          </Record>
        </Collection>
      </Annotation>
      <Annotation Term="UI.HeaderFacets">
        <Collection>
          <Record Type="UI.ReferenceFacet">
            <PropertyValue Property="ID" String="Status"/>
            <PropertyValue Property="Label" String="Header summary"/>
            <PropertyValue Property="Target" AnnotationPath="@UI.Identification"/>
          </Record>
        </Collection>
      </Annotation>`)
    const { model, request, row } = setup(groupedMetadata)
    const context = model.createContext(row['@odata.id'], row)
    const result = await resolveODataObjectPageMetadata({ ...request, context })
    expect(result.sectionGroups).toMatchObject([{ key: 'Order', kind: 'collection', facets: [{ key: 'General' }, { key: 'ActionLines', hiddenPaths: ['HideLines'] }] }])
    expect(result.headerGroups).toMatchObject([{ key: 'Status', facets: [{ term: 'Identification' }] }])

    const wrapper = mount(Ui5FioriObjectPage, {
      props: { metadata: request, model, context },
      slots: {
        'subSection-ActionLines': ({ subSection }) => h('p', { id: 'line-replacement' }, subSection.title),
        'headerFacet-Status': ({ facet }) => h('p', { id: 'header-replacement' }, facet.title),
      },
    })
    try {
      await flushPromises()
      expect(wrapper.get('#header-replacement').text()).toBe('Header summary')
      expect(wrapper.get('[aria-labelledby] #line-replacement').text()).toBe('Action lines')
      expect(wrapper.findAll('h2').map(heading => heading.text())).toContain('Overview')
      context.setProperty('HideLines', true)
      await wrapper.vm.$nextTick()
      expect(wrapper.find('#line-replacement').exists()).toBe(false)
      expect(wrapper.findAll('h2').map(heading => heading.text())).toContain('Overview')
    }
    finally {
      wrapper.unmount()
    }
  })

  it('lets a consumer replace navigation while retaining the section-selection contract', async () => {
    const wrapper = mount(Ui5FioriObjectPage, {
      props: { sections: [{ key: 'overview', title: 'Overview' }, { key: 'items', title: 'Items' }] },
      slots: {
        navigation: ({ panelId, select }) => h('button', { 'id': 'navigate-items', 'aria-controls': panelId, 'onClick': () => select('items') }, 'Show items'),
        section: ({ section }) => h('p', { id: 'selected-section' }, section.title),
      },
    })
    try {
      expect(wrapper.get('#selected-section').text()).toBe('Overview')
      expect(wrapper.find('[role=tablist]').exists()).toBe(false)
      const button = wrapper.get('#navigate-items')
      expect(wrapper.find(`[id="${button.attributes('aria-controls')}"]`).exists()).toBe(true)
      await button.trigger('click')
      expect(wrapper.emitted('update:section')?.at(-1)).toEqual(['items'])
      expect(wrapper.get('#selected-section').text()).toBe('Items')
    }
    finally {
      wrapper.unmount()
    }
  })

  it.each(['tabs', 'anchors'] as const)('extends generated Object Page sections and forms in %s mode', async (sectionNavigation) => {
    const { model, request, row } = setup()
    const context = model.createContext(row['@odata.id'], row)
    const fieldLabel = shallowRef('Category name')
    const readMetadata = vi.spyOn(model.getMetaModel(), 'requestObject')
    const wrapper = mount(Ui5FioriObjectPage, {
      props: {
        metadata: request,
        context,
        sectionNavigation,
        variantManagement: false,
        transformSections: (sections, { area, context }) => {
          if (area === 'header')
            return [...sections, { key: 'Summary', title: String(context?.getProperty('Bezeichnung')) }]
          return [
            { key: 'Notes', title: 'Notes' },
            ...sections.map(section => section.key === 'General'
              ? { ...section, title: 'Category details', form: { overrides: { Bezeichnung: { label: fieldLabel.value } } } }
              : section),
          ]
        },
      },
      slots: {
        'section-Notes': () => h('p', { id: 'custom-notes' }, 'Custom notes'),
        'headerFacet-Summary': ({ facet }) => h('p', { id: 'custom-summary' }, facet.title),
      },
    })
    try {
      await flushPromises()
      expect(wrapper.get('#custom-summary').text()).toBe('Print')
      expect(wrapper.get('#custom-notes').text()).toBe('Custom notes')
      const tabs = wrapper.findAll('[role="tab"]')
      expect(tabs.map(tab => tab.text())).toEqual(['Notes', 'Category details', 'Action lines'])
      await tabs[1]!.trigger('click')
      await flushPromises()
      const form = wrapper.getComponent(Ui5MetadataForm)
      expect(form.text()).toContain('Category name')
      expect(form.text()).toContain('Print')
      expect(wrapper.emitted('update:section')?.at(-1)).toEqual(['General'])
      const metadataReads = readMetadata.mock.calls.length
      fieldLabel.value = 'Updated category name'
      await flushPromises()
      expect(form.text()).toContain('Updated category name')
      expect(readMetadata).toHaveBeenCalledTimes(metadataReads)
    }
    finally {
      wrapper.unmount()
      readMetadata.mockRestore()
    }
  })

  it('uses one scrolling Object Page with addressable sections and overridable content in anchor mode', async () => {
    const wrapper = mount(Ui5FioriObjectPage, {
      props: {
        title: 'Category',
        sectionNavigation: 'anchors',
        sections: [
          { key: 'overview', title: 'Overview' },
          { key: 'items', title: 'Items', subSections: [{ key: 'open', title: 'Open items' }, { key: 'closed', title: 'Closed items' }] },
        ],
      },
      slots: {
        'section-overview': () => h('input', { 'aria-label': 'Overview entry' }),
        'subSection': ({ subSection }) => h('p', { 'data-subsection': subSection.key }, subSection.title),
        'subSectionHeading': ({ subSection }) => `Heading for ${subSection.title}`,
      },
    })
    try {
      const tab = (text: string) => wrapper.findAll('[role="tab"]').find(item => item.text().includes(text))!
      const entry = wrapper.get('input[aria-label="Overview entry"]')
      await entry.setValue('Preserved')
      expect(wrapper.get('[data-subsection="open"]').text()).toBe('Open items')
      expect(wrapper.get('[data-subsection="closed"]').text()).toBe('Closed items')
      expect(wrapper.text()).toContain('Heading for Closed items')
      await tab('Items').trigger('click')
      expect(wrapper.emitted('update:section')?.at(-1)).toEqual(['items'])
      expect(tab('Items').attributes('aria-selected')).toBe('true')
      expect(wrapper.get<HTMLInputElement>('input[aria-label="Overview entry"]').element.value).toBe('Preserved')
      await wrapper.setProps({ section: 'overview' })
      expect(tab('Overview').attributes('aria-selected')).toBe('true')
    }
    finally {
      wrapper.unmount()
    }
  })

  it('applies the default saved view to the first result request and restores Standard', async () => {
    const { model, queries, request } = setup()
    const wrapper = mount(Ui5FioriListReport, {
      props: {
        title: 'Kategorien',
        metadata: request,
        model,
        liveMode: true,
        table: { renderer: 'responsive', rowKey: 'KategorieId', listParameters: { $filter: 'HatKinder eq true' } },
        variants: {
          defaultKey: 'print-view',
          items: [{
            key: 'print-view',
            name: 'Print',
            state: {
              columns: [{ key: 'KategorieId', visible: false }],
              filters: { Bezeichnung: 'Print' },
              sorters: [{ path: 'Bezeichnung', descending: true }],
            },
          }],
        },
      },
    })
    try {
      await flushPromises()
      expect(queries[0]?.searchParams.get('$filter')).toContain('contains(Bezeichnung,\'Print\')')
      expect(queries[0]?.searchParams.get('$filter')).toContain('HatKinder eq true')
      expect(queries[0]?.searchParams.get('$orderby')).toBe('Bezeichnung desc')
      expect(wrapper.get('.sapMMultiInput .sapMToken').text()).toContain('*Print*')
      expect(wrapper.findAll('th').map(header => header.text())).not.toContain('Kategorie-ID')
      const views = wrapper.findComponent(Ui5ODataTableVariants).vm
      await wrapper.get('input[aria-label="Bezeichnung"]').setValue('Unapplied change')
      const originalRequestCount = queries.length
      views.select('print-view')
      await flushPromises()
      expect(wrapper.get('.sapMMultiInput .sapMToken').text()).toContain('*Print*')
      expect(queries).toHaveLength(originalRequestCount)
      views.select('standard')
      await flushPromises()
      expect(queries.at(-1)?.searchParams.get('$filter')).toBe('(HatKinder eq true)')
      expect(queries.at(-1)?.searchParams.get('$orderby')).toBeNull()
      expect(wrapper.get('input[aria-label="Bezeichnung"]').element).toHaveProperty('value', '')
    }
    finally {
      wrapper.unmount()
    }
  })
  it('loads the chart selected by a presentation variant with the same submitted filters as the table', async () => {
    const document = combinedPresentationMetadata
      .replace('<AnnotationPath>@RAP_UI.LineItem#Summary</AnnotationPath>', '<AnnotationPath>@RAP_UI.LineItem#Summary</AnnotationPath><AnnotationPath>@RAP_UI.Chart#ByLevel</AnnotationPath>')
      .replace('<Annotations Target="PlanningService.Kategorien">', `
        <Annotations Target="PlanningService.Kategorien">
          <Annotation Term="com.sap.vocabularies.Analytics.v1.AggregatedProperty" Qualifier="Distinct">
            <Record>
              <PropertyValue Property="AggregationMethod" String="countdistinct"/>
              <PropertyValue Property="AggregatableProperty" PropertyPath="KategorieId"/>
            </Record>
          </Annotation>
          <Annotation Term="RAP_UI.Chart" Qualifier="ByLevel">
            <Record>
              <PropertyValue Property="Title" String="Unique categories by level"/>
              <PropertyValue Property="ChartType" EnumMember="RAP_UI.ChartType/Bar"/>
              <PropertyValue Property="Dimensions"><Collection><PropertyPath>Tiefe</PropertyPath></Collection></PropertyValue>
              <PropertyValue Property="DynamicMeasures"><Collection><AnnotationPath>@com.sap.vocabularies.Analytics.v1.AggregatedProperty#Distinct</AnnotationPath></Collection></PropertyValue>
            </Record>
          </Annotation>
      `)
    const { model, queries, request } = setup(document, [{ Tiefe: 2, AggregateValue: 8 }])
    const wrapper = mount(Ui5FioriAnalyticalListPage, {
      props: { title: 'Categories', metadata: { ...request, term: 'SelectionPresentationVariant', qualifier: 'Sales' }, model },
      slots: { chart: ({ chart, points }) => h('div', { 'data-testid': 'custom-chart' }, `${chart.title} (${chart.chartType}): ${points[0]?.value}`) },
    })
    try {
      await flushPromises()
      expect(queries).toHaveLength(0)
      await wrapper.findAll('button').find(button => button.text() === 'Go')!.trigger('click')
      await flushPromises()
      const apply = queries.find(url => url.searchParams.has('$apply'))?.searchParams.get('$apply')
      expect(apply).toContain('groupby((Tiefe),aggregate(KategorieId with countdistinct as AggregateValue))')
      expect(apply).toContain('Tiefe ge 1 and Tiefe le 3')
      const table = queries.find(url => !url.searchParams.has('$apply'))
      expect(table?.searchParams.get('$filter')).toContain('Tiefe ge 1 and Tiefe le 3')
      expect(wrapper.get('[data-testid="custom-chart"]').text()).toBe('Unique categories by level (Bar): 8')
    }
    finally {
      wrapper.unmount()
    }
  })

  it('uses a custom aggregate and metadata-supported search on the first live requests', async () => {
    const document = metadata.replace('<Annotations Target="PlanningService.Kategorien">', `
      <Annotations Target="PlanningService.Kategorien">
        <Annotation Term="Org.OData.Aggregation.V1.ApplySupported"><Record>
          <PropertyValue Property="Transformations"><Collection><String>search</String></Collection></PropertyValue>
        </Record></Annotation>
        <Annotation Term="Org.OData.Aggregation.V1.CustomAggregate" Qualifier="CategoryCount" String="Edm.Int64"/>
        <Annotation Term="UI.Chart" Qualifier="Counts"><Record>
          <PropertyValue Property="Dimensions"><Collection><PropertyPath>Bezeichnung</PropertyPath></Collection></PropertyValue>
          <PropertyValue Property="Measures"><Collection><PropertyPath>CategoryCount</PropertyPath></Collection></PropertyValue>
        </Record></Annotation>
    `)
    const { model, queries, request } = setup(document, [{ Bezeichnung: 'Print', CategoryCount: '4' }])
    const wrapper = mount(Ui5FioriAnalyticalListPage, {
      props: {
        title: 'Categories',
        metadata: { ...request, chartQualifier: 'Counts' },
        model,
        liveMode: true,
        variants: { defaultKey: 'print', items: [{ key: 'print', name: 'Print', state: { columns: [], sorters: [], filters: {}, searchText: 'Print' } }] },
      },
    })
    try {
      await flushPromises()
      expect(queries).toHaveLength(2)
      expect(queries.find(url => url.searchParams.has('$apply'))?.searchParams.get('$apply'))
        .toBe('search("Print")/groupby((Bezeichnung),aggregate(CategoryCount))')
      expect(queries.find(url => !url.searchParams.has('$apply'))?.searchParams.get('$search')).toBe('"Print"')
      const chart = wrapper.get('.ui5-fiori-chart')
      expect(chart.text()).toContain('4')
      await chart.get('button').trigger('click')
      await flushPromises()
      expect(queries.filter(url => !url.searchParams.has('$apply')).at(-1)?.searchParams.get('$filter')).toContain('Bezeichnung eq \'Print\'')
    }
    finally {
      wrapper.unmount()
    }
  })

  it('loads only visible analytical results and keeps Go criteria when switching views', async () => {
    const { model, queries, request } = setup(metadata, [{ Tiefe: 1, AggregateValue: 3 }])
    const wrapper = mount(Ui5FioriAnalyticalListPage, {
      props: {
        title: 'Categories',
        metadata: request,
        model,
        viewMode: 'chart',
        chart: { path: '/Kategorien', dimension: 'Tiefe', title: 'Categories by level' },
        table: { renderer: 'responsive' },
      },
    })
    const press = (text: string) => wrapper.findAll('button').find(button => button.text() === text)!.trigger('click')
    const switchTo = (text: string) => wrapper.get('[aria-label="Results view"]').findAll('[role="option"]').find(item => item.text() === text)!.trigger('click')
    const chartReads = () => queries.filter(url => url.searchParams.has('$apply'))
    const tableReads = () => queries.filter(url => !url.searchParams.has('$apply'))
    try {
      await flushPromises()
      expect(queries).toEqual([])
      // Before the first Go: the sap.fe BeforeSearch IllustratedMessage (its title keeps the last words with a no-break space).
      expect(wrapper.text().replaceAll('\u00A0', ' ')).toContain('Let’s get some results')
      await press('Go')
      await flushPromises()
      expect(chartReads()).toHaveLength(1)
      expect(tableReads()).toHaveLength(0)

      await switchTo('Table only')
      await flushPromises()
      expect(wrapper.emitted('update:viewMode')?.at(-1)).toEqual(['table'])
      expect(wrapper.find('.ui5-fiori-chart').exists()).toBe(false)
      expect(chartReads()).toHaveLength(1)
      expect(tableReads()).toHaveLength(1)

      await wrapper.get('input[aria-label="Bezeichnung"]').setValue('Online')
      await switchTo('Chart + table')
      await flushPromises()
      expect(chartReads()).toHaveLength(2)
      expect(tableReads()).toHaveLength(1)
      expect(chartReads().at(-1)?.searchParams.get('$apply')).not.toContain('Online')
      await press('Go')
      await flushPromises()
      expect(chartReads().at(-1)?.searchParams.get('$apply')).toContain('contains(Bezeichnung,\'Online\')')
      expect(tableReads().at(-1)?.searchParams.get('$filter')).toContain('contains(Bezeichnung,\'Online\')')
    }
    finally {
      wrapper.unmount()
    }
  })

  it('lets a custom switcher activate the chart with the latest live filters', async () => {
    const { model, queries, request } = setup(metadata, [{ Tiefe: 1, AggregateValue: 3 }])
    const wrapper = mount(Ui5FioriAnalyticalListPage, {
      props: {
        title: 'Categories',
        metadata: request,
        model,
        liveMode: true,
        viewMode: 'table',
        chart: { path: '/Kategorien', dimension: 'Tiefe', title: 'Categories by level' },
      },
      slots: {
        viewSwitcher: ({ mode, select }) => h('button', { onClick: () => select('chart') }, mode),
      },
    })
    try {
      await flushPromises()
      expect(queries).toHaveLength(1)
      await wrapper.get('input[aria-label="Bezeichnung"]').setValue('Online')
      await vi.waitFor(() => expect(queries.at(-1)?.searchParams.get('$filter')).toContain('contains(Bezeichnung,\'Online\')'))
      expect(queries.every(url => !url.searchParams.has('$apply'))).toBe(true)
      const tableRequestCount = queries.length

      await wrapper.findAll('button').find(button => button.text() === 'table')!.trigger('click')
      await flushPromises()
      expect(queries).toHaveLength(tableRequestCount + 1)
      expect(queries.at(-1)?.searchParams.get('$apply')).toContain('contains(Bezeichnung,\'Online\')')
      expect(wrapper.find('[aria-label="Results view"]').exists()).toBe(false)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('restores a default analytical variant before the first live query and saves the selected result mode', async () => {
    const { model, queries, request } = setup(metadata, [{ Tiefe: 1, AggregateValue: 3 }])
    const wrapper = mount(Ui5FioriAnalyticalListPage, {
      props: {
        title: 'Categories',
        metadata: request,
        model,
        liveMode: true,
        viewMode: 'table',
        chart: { path: '/Kategorien', dimension: 'Tiefe', title: 'Categories by level' },
        variants: {
          defaultKey: 'chart',
          items: [
            { key: 'chart', name: 'Chart results', state: { columns: [], sorters: [], filters: { Bezeichnung: 'Print' }, viewMode: 'chart' } },
            { key: 'legacy', name: 'Older view', state: { columns: [], sorters: [], filters: {} } },
          ],
        },
        table: { renderer: 'responsive' },
      },
    })
    const choose = (label: string) => wrapper.get('[aria-label="Results view"]').findAll('[role="option"]').find(item => item.text() === label)!.trigger('click')
    try {
      await flushPromises()
      expect(queries).toHaveLength(1)
      expect(queries[0]?.searchParams.get('$apply')).toContain('contains(Bezeichnung,\'Print\')')
      const manager = wrapper.getComponent(Ui5ODataTableVariants)
      expect(manager.vm.modified).toBe(false)

      await choose('Chart + table')
      await flushPromises()
      expect(manager.vm.modified).toBe(true)
      manager.getComponent(Ui5VariantManagement).vm.$emit('save', { parameters: { name: 'Combined results', overwrite: false } })
      await flushPromises()
      expect(wrapper.emitted('update:variants')?.at(-1)?.[0]).toMatchObject({
        items: expect.arrayContaining([{ key: expect.any(String), name: 'Combined results', favorite: true, state: expect.objectContaining({ viewMode: 'hybrid', filters: { Bezeichnung: 'Print' } }) }]),
      })
      const saved = wrapper.emitted('update:variants')?.at(-1)?.[0] as ODataTableVariantCollection
      expect(manager.vm.selectedKey).toBe(saved.items.find(variant => variant.name === 'Combined results')?.key)

      manager.vm.select('legacy')
      await flushPromises()
      expect(wrapper.find('.ui5-fiori-chart').exists()).toBe(false)
      expect(manager.vm.modified).toBe(false)
      const previousReads = queries.length
      manager.vm.select('chart')
      await flushPromises()
      expect(wrapper.find('.ui5-fiori-chart').exists()).toBe(true)
      expect(queries.slice(previousReads).map(url => url.searchParams.get('$apply') ?? url.href)).toEqual([expect.stringContaining('groupby')])
      expect(queries.at(-1)?.searchParams.get('$apply')).toContain('contains(Bezeichnung,\'Print\')')
      const chartRequestCount = queries.filter(url => url.searchParams.has('$apply')).length
      manager.vm.select('standard')
      await flushPromises()
      expect(wrapper.find('.ui5-fiori-chart').exists()).toBe(false)
      expect(queries.filter(url => url.searchParams.has('$apply'))).toHaveLength(chartRequestCount)
      expect(manager.vm.modified).toBe(false)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('keeps the table usable when an annotated chart has unsupported dimensions', async () => {
    const document = metadata.replace('<Annotations Target="PlanningService.Kategorien">', `
      <Annotations Target="PlanningService.Kategorien">
        <Annotation Term="UI.Chart"><Record>
          <PropertyValue Property="Dimensions">
            <Collection><PropertyPath>Tiefe</PropertyPath><PropertyPath>Bezeichnung</PropertyPath></Collection>
          </PropertyValue>
        </Record></Annotation>
    `)
    const { model, queries, request } = setup(document)
    const wrapper = mount(Ui5FioriAnalyticalListPage, { props: { title: 'Categories', metadata: request, model, liveMode: true } })
    try {
      await flushPromises()
      expect(wrapper.text()).toContain('This chart requires one dimension')
      expect(wrapper.emitted('error')?.[0]?.[0]).toMatchObject({ message: expect.stringContaining('This chart requires one dimension') })
      expect(queries).toHaveLength(1)
      expect(queries[0]?.searchParams.has('$apply')).toBe(false)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('uses the default filter bar and Adapt Filters on the Analytical List Page', async () => {
    const { model, queries, request } = setup()
    const wrapper = mount(Ui5FioriAnalyticalListPage, {
      props: { title: 'Kategorien', metadata: request, model, chart: { path: '/Kategorien', dimension: 'Tiefe', title: 'Categories by level' } },
    })
    try {
      await flushPromises()
      expect(wrapper.getComponent(Ui5ODataTableVariants).vm.selectedKey).toBe('standard')
      expect(wrapper.find('input[aria-label="Bezeichnung"]').exists()).toBe(true)
      expect(wrapper.findAll('button').some(button => button.text() === 'Adapt Filters')).toBe(true)
      await wrapper.get('input[aria-label="Bezeichnung"]').setValue('Print')
      expect(queries).toHaveLength(0)
      await wrapper.findAll('button').find(button => button.text() === 'Go')!.trigger('click')
      await flushPromises()
      expect(queries.find(url => url.searchParams.has('$apply'))?.searchParams.get('$apply')).toContain('filter(contains(Bezeichnung,\'Print\'))')
      expect(queries.find(url => !url.searchParams.has('$apply'))?.searchParams.get('$filter')).toContain('contains(Bezeichnung,\'Print\')')
      await wrapper.setProps({ adaptFilters: false })
      expect(wrapper.findAll('button').some(button => button.text() === 'Adapt Filters')).toBe(false)
    }
    finally {
      wrapper.unmount()
    }
  })

  it('starts a live analytical search with its saved view filters and updates both results automatically', async () => {
    const { model, queries, request } = setup()
    const wrapper = mount(Ui5FioriAnalyticalListPage, {
      props: {
        title: 'Categories',
        metadata: request,
        model,
        liveMode: true,
        chart: { path: '/Kategorien', dimension: 'Tiefe', title: 'Categories by level', supportsSearch: true },
        variants: {
          defaultKey: 'print',
          items: [{ key: 'print', name: 'Print', state: { columns: [], filters: { Bezeichnung: 'Print' }, sorters: [], searchText: 'Book' } }],
        },
      },
    })
    const chartQueries = () => queries.filter(url => url.searchParams.has('$apply'))
    const tableQueries = () => queries.filter(url => !url.searchParams.has('$apply'))
    try {
      await flushPromises()
      expect(wrapper.findAll('button').some(button => button.text() === 'Go')).toBe(false)
      expect(chartQueries().map(url => url.searchParams.get('$apply'))).toEqual([
        expect.stringContaining('search("Book")/filter(contains(Bezeichnung,\'Print\'))'),
      ])
      expect(tableQueries().map(url => url.searchParams.get('$filter'))).toEqual([
        expect.stringContaining('contains(Bezeichnung,\'Print\')'),
      ])
      expect(tableQueries()[0]?.searchParams.get('$search')).toBe('"Book"')

      await wrapper.findAll('button').find(button => button.text() === 'Clear')!.trigger('click')
      await wrapper.get('input[aria-label="Bezeichnung"]').setValue('Digital')
      await vi.waitFor(() => {
        expect(chartQueries().at(-1)?.searchParams.get('$apply')).toContain('filter(contains(Bezeichnung,\'Digital\'))')
        expect(tableQueries().at(-1)?.searchParams.get('$filter')).toContain('contains(Bezeichnung,\'Digital\')')
      })
    }
    finally {
      wrapper.unmount()
    }
  })

  it('uses the metadata type name and shows draft status for a newly created object without a name', async () => {
    const { model, request, row } = setup()
    const context = model.createContext('/Kategorien(KategorieId=1,IsActiveEntity=false)', {
      ...row,
      Bezeichnung: '',
      IsActiveEntity: false,
      HasActiveEntity: false,
    })
    const scope = effectScope()
    const editor = scope.run(() => useODataDraftEditor(model, context, 'Kategorien'))!
    const wrapper = mount(Ui5FioriObjectPage, { props: { model, metadata: request, editor } })
    try {
      await flushPromises()
      expect(wrapper.get('h1').text()).toBe('New: Kategorie')
      expect(wrapper.get('.sapFDynamicPageTitle .sapMObjStatusText').text()).toBe('Draft')
      context.setProperty('Bezeichnung', 'New name')
      await flushPromises()
      expect(wrapper.get('h1').text()).toBe('New name')
    }
    finally {
      wrapper.unmount()
      scope.stop()
    }
  })

  it.each(['/Kategorien', ''])('preserves Object Page metadata across draft transitions with metadata path %j', async (path) => {
    const key = '5a1e0000-0000-4000-8000-000000000002'
    const activePath = `/Kategorien(KategorieId=${key},IsActiveEntity=true)`
    const draftPath = activePath.replace('=true', '=false')
    const row = { KategorieId: key, Bezeichnung: 'Print', IsActiveEntity: true }
    const model = createODataV4Model({
      serviceUrl: '/planning/',
      csrfToken: 'draft-token',
      fetch: async (resource) => {
        const url = new URL(String(resource))
        if (url.pathname.endsWith('/$metadata'))
          return new Response(metadata)
        if (url.pathname.endsWith('/PlanningService.draftEdit'))
          return Response.json({ ...row, IsActiveEntity: false })
        if (url.pathname.endsWith('/PlanningService.draftActivate'))
          return Response.json({ ...row, Bezeichnung: 'Updated category' })
        return Response.json({ '@odata.count': 0, 'value': [] })
      },
    })
    const context = model.createContext(activePath, row)
    const scope = effectScope()
    const editor = scope.run(() => useODataDraftEditor(model, context, 'Kategorien', {
      actions: { edit: 'PlanningService.draftEdit', activate: 'PlanningService.draftActivate' },
    }))!
    const readMetadata = vi.spyOn(model.getMetaModel(), 'requestObject')
    const bindList = vi.spyOn(model, 'bindList')
    const wrapper = mount(Ui5FioriObjectPage, {
      attachTo: document.body,
      props: { metadata: { version: 4, model, path }, editor, sectionNavigation: 'anchors', variantManagement: false },
    })
    const form = () => wrapper.getComponent(Ui5MetadataForm)
    const fields = () => form().findAll('.sapUiFormCLElement')
    const schemaReads = () => readMetadata.mock.calls.map(([path]) => path).filter(path =>
      path === '/Kategorien' || path === '/Kategorien/_Aktionszeilen')
    const lineBindings = () => bindList.mock.calls.map(([path]) => path).filter(path => path.endsWith('/_Aktionszeilen'))
    try {
      await flushPromises()
      const formElement = form().element
      const fieldCount = fields().length
      const initialSchemaReads = schemaReads()
      expect(fieldCount).toBeGreaterThan(0)
      expect(initialSchemaReads).toContain('/Kategorien')
      expect(lineBindings()).toEqual([`${activePath}/_Aktionszeilen`])

      await editor.edit()
      await flushPromises()
      expect(form().element).toBe(formElement)
      expect(fields()).toHaveLength(fieldCount)
      expect(lineBindings()).toEqual([`${activePath}/_Aktionszeilen`, `${draftPath}/_Aktionszeilen`])
      expect(schemaReads()).toEqual(initialSchemaReads)
      const name = form().findAll('input').find(input => input.element.value === 'Print')!
      name.element.focus()
      context.setProperty('Bezeichnung', 'Updated category')
      await flushPromises()
      expect(document.activeElement).toBe(name.element)
      expect(wrapper.get('h1').text()).toBe('Updated category')
      expect(schemaReads()).toEqual(initialSchemaReads)

      await editor.activate()
      await flushPromises()
      expect(form().element).toBe(formElement)
      expect(fields()).toHaveLength(fieldCount)
      expect(schemaReads()).toEqual(initialSchemaReads)
      expect(lineBindings()).toEqual([`${activePath}/_Aktionszeilen`, `${draftPath}/_Aktionszeilen`, `${activePath}/_Aktionszeilen`])
    }
    finally {
      wrapper.unmount()
      scope.stop()
    }
  })

  it('keeps draft lifecycle events and lock state when the Object Page controls are replaced', async () => {
    const { row } = setup()
    const requests: string[] = []
    const batches: string[] = []
    let edits = 0
    let activations = 0
    const model = createODataV4Model({
      serviceUrl: '/planning/',
      csrfToken: 'draft-token',
      fetch: async (resource, init) => {
        const url = new URL(String(resource))
        if (url.pathname.endsWith('/$metadata'))
          return new Response(xml)
        requests.push(`${init?.method} ${url.pathname}`)
        if (url.pathname.endsWith('/PlanningService.draftEdit'))
          return ++edits === 1 ? Response.json({ error: { message: 'Draft locked' } }, { status: 409 }) : Response.json({ ...row, IsActiveEntity: false })
        if (url.pathname.endsWith('/PlanningService.draftActivate'))
          return ++activations === 1 ? Response.json({ error: { message: 'Name is reserved' } }, { status: 400 }) : Response.json({ ...row, IsActiveEntity: true })
        if (url.pathname.endsWith('/$batch')) {
          batches.push(String(init?.body))
          return new Response([
            '--batchresponse',
            'Content-Type: multipart/mixed; boundary=changesetresponse',
            '',
            '--changesetresponse',
            'Content-Type: application/http',
            'Content-Transfer-Encoding: binary',
            'Content-ID: 1',
            '',
            'HTTP/1.1 204 No Content',
            '',
            '',
            '--changesetresponse--',
            '--batchresponse--',
            '',
          ].join('\r\n'), { headers: { 'content-type': 'multipart/mixed; boundary=batchresponse' } })
        }
        return new Response(null, { status: 204 })
      },
    })
    const entity = model.createContext(`/Kategorien(KategorieId=${row.KategorieId},IsActiveEntity=true)`, {
      ...row,
      IsActiveEntity: true,
      DraftAdministrativeData: { InProcessByUser: 'Bob' },
    })
    const scope = effectScope()
    const editor = scope.run(() => useODataDraftEditor(model, entity, 'Kategorien', {
      actions: { edit: 'PlanningService.draftEdit', activate: 'PlanningService.draftActivate' },
      discardMethod: 'DELETE',
      updateGroupId: 'draftChanges',
    }))!
    let previousEdit: (() => Promise<void>) | undefined
    const wrapper = mount(Ui5FioriObjectPage, {
      props: { editor, title: 'Category' },
      slots: {
        draftEdit: ({ draft }) => {
          previousEdit ??= () => draft.run('edit')
          return h('button', { id: 'custom-edit', disabled: !draft.canRun('edit'), onClick: () => Promise.all([draft.run('edit'), draft.run('edit')]) }, draft.labels.edit)
        },
        draftMessage: ({ draft }) => h('p', { id: 'custom-message' }, draft.lockedBy ?? draft.error?.message),
        draftIndicator: ({ draft }) => h('span', { id: 'custom-indicator' }, draft.indicator),
        draftActions: ({ draft }) => [
          h('button', { id: 'custom-save', disabled: !draft.canRun('activate'), onClick: () => draft.run('activate') }, draft.labels.activate),
          h('button', { id: 'custom-discard', disabled: !draft.canRun('discard'), onClick: () => draft.run('discard') }, draft.labels.discard),
          h('button', { id: 'custom-submit', disabled: !draft.canRun('submit'), onClick: () => draft.run('submit') }, draft.labels.submit),
          h('button', { id: 'custom-reset', disabled: !draft.canRun('reset'), onClick: () => draft.run('reset') }, draft.labels.reset),
        ],
      },
    })
    const press = async (selector: string) => {
      await wrapper.get(selector).trigger('click')
      await flushPromises()
    }
    try {
      const editText = wrapper.get('#custom-edit').text()
      await press('#custom-edit')
      expect(wrapper.get('#custom-message').text()).toBe('Bob')
      expect(wrapper.get('#custom-edit').text()).not.toBe(editText)
      expect(requests).toHaveLength(1)
      expect(wrapper.emitted('error')).toBeUndefined()

      await press('#custom-edit')
      expect(wrapper.get('#custom-indicator').text()).toBe('Clear')
      expect(wrapper.find('#custom-edit').exists()).toBe(false)
      const field = editor.session.bindProperty<string>('Bezeichnung')
      expect(wrapper.get('#custom-submit').attributes('disabled')).toBeDefined()
      const dropped = expect(field.setValue('Reset pending')).rejects.toThrow('draftChanges')
      await flushPromises()
      await press('#custom-reset')
      await dropped
      expect(entity.getProperty('Bezeichnung')).toBe(row.Bezeichnung)
      expect(batches).toHaveLength(0)
      const submitted = field.setValue('Updated draft')
      await flushPromises()
      await press('#custom-submit')
      await submitted
      expect(batches[0]).toContain('Updated draft')
      expect(editor.session.state.value).toBe('editing')
      expect(wrapper.emitted('activated')).toBeUndefined()

      await press('#custom-save')
      expect(wrapper.emitted('error')?.[0]?.[0]).toMatchObject({ message: 'Name is reserved' })
      expect(wrapper.get('#custom-message').text()).toBe('Name is reserved')
      await press('#custom-save')
      const activated = wrapper.emitted<[typeof entity]>('activated')?.[0]?.[0]
      expect(activated?.getProperty('IsActiveEntity')).toBe(true)
      expect(activated?.getPath()).toContain('IsActiveEntity=true')

      await press('#custom-edit')
      await press('#custom-discard')
      expect(wrapper.emitted('discarded')).toEqual([[]])
      expect(requests.at(-1)).toMatch(/^DELETE .*IsActiveEntity=false\)$/)

      const replacementContext = model.createContext('/Kategorien(KategorieId=5a1e0000-0000-4000-8000-000000000001,IsActiveEntity=true)', { ...row, IsActiveEntity: true })
      const replacementEditor = scope.run(() => useODataDraftEditor(model, replacementContext, 'Kategorien', { actions: { edit: 'PlanningService.draftEdit' } }))!
      await wrapper.setProps({ editor: replacementEditor })
      await previousEdit?.()
      expect(replacementEditor.session.state.value).toBe('active')
      expect(edits).toBe(3)
      expect(activations).toBe(2)
    }
    finally {
      wrapper.unmount()
      scope.stop()
    }
  })
})
