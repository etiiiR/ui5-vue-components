import { createODataV4Model, useODataDraftSession } from '@ui5-vue/odata'
import { flushPromises, mount } from '@vue/test-utils'
import { expect, it } from 'vitest'
import Ui5GridTable from '../../packages/ui5-vue/src/Ui5GridTable.vue'
import Ui5MacroTable from '../../packages/ui5-vue/src/Ui5MacroTable.vue'
import metadataXml from '../fixtures/cap-planning-v4.metadata.xml?raw'

const rows = Array.from({ length: 23 }, (_, index) => ({
  KategorieId: `5a1e0000-0000-4000-8000-${String(index + 1).padStart(12, '0')}`,
  Bezeichnung: `Category ${index + 1}`,
  Tiefe: index,
}))

it.each([
  { renderer: 'grid', header: '.sapUiTableHeaderDataCell', dataRow: '.sapUiTableTr', footer: '' },
  { renderer: 'responsive', header: '.sapMListTblHeaderCell', dataRow: '.sapMListTblRow[data-list-index]', footer: '.sapMGrowingList [role="button"]' },
] as const)('uses the native $renderer header menu and sorts the OData binding', async ({ renderer, header, dataRow, footer }) => {
  const queries: URLSearchParams[] = []
  const model = createODataV4Model({
    serviceUrl: '/planning/',
    fetch: async (resource) => {
      const url = new URL(String(resource))
      if (url.pathname.endsWith('/$metadata'))
        return new Response(metadataXml)
      queries.push(url.searchParams)
      const skip = Number(url.searchParams.get('$skip'))
      const take = Number(url.searchParams.get('$top'))
      const data = url.searchParams.get('$orderby') === 'Bezeichnung desc' ? [...rows].reverse() : rows
      return Response.json({
        ...(url.searchParams.get('$count') === 'true' ? { '@odata.count': rows.length } : {}),
        value: data.slice(skip, skip + take),
      })
    },
  })
  const metadata = { version: 4, model, path: '/Kategorien' } as const
  const wrapper = mount(Ui5MacroTable, {
    attachTo: document.body,
    props: { renderer, model, metadata, path: '/Kategorien', rowKey: 'KategorieId', title: 'Kategorien', pageSize: 5 },
  })
  try {
    await flushPromises()
    expect(queries.some(query => query.get('$count') === 'true')).toBe(true)
    const grid = wrapper.findComponent(Ui5GridTable)
    if (grid.exists()) {
      grid.vm.setFirstVisibleRow(12)
      await flushPromises()
      expect(wrapper.find(dataRow).text()).toContain('Category 13')
      expect(queries.some(query => Number(query.get('$skip')) > 0)).toBe(true)
    }
    const name = () => wrapper.findAll(header).find(cell => cell.text() === 'Bezeichnung')!
    await name().trigger('click')
    await flushPromises()

    const button = document.querySelector<HTMLElement>('[role="option"][aria-label="Descending"]')
    expect(button).toBeTruthy()
    button?.click()
    await flushPromises()
    expect(name().attributes('aria-sort')).toBe('descending')
    if (renderer === 'grid')
      expect(name().classes()).toContain('sapUiTableColSortedD')
    expect(queries.some(query => query.get('$orderby') === 'Bezeichnung desc')).toBe(true)
    expect(wrapper.find(dataRow).text()).toContain('Category 23')

    if (footer) {
      await wrapper.get(footer).trigger('click')
      await flushPromises()
      expect(wrapper.findAll(dataRow)).toHaveLength(10)
      expect(queries.some(query => query.get('$skip') === '5' && query.get('$orderby') === 'Bezeichnung desc')).toBe(true)
    }
  }
  finally {
    wrapper.unmount()
  }
})

it('keeps a pending draft edit and save error when its grid cell is recycled', async () => {
  const category = rows[0]!
  const rootPath = `/Kategorien(KategorieId=${category.KategorieId},IsActiveEntity=false)`
  const path = `${rootPath}/_Aktionszeilen`
  const lines = rows.map(row => ({
    'ZeileId': row.KategorieId,
    'KategorieId': category.KategorieId,
    'Bezeichnung': row.Bezeichnung,
    'IsActiveEntity': false,
    '@odata.id': `${path.slice(1)}(ZeileId=${row.KategorieId},IsActiveEntity=false)`,
  }))
  const batches: string[] = []
  const model = createODataV4Model({
    serviceUrl: '/planning/',
    csrfToken: 'draft-token',
    fetch: async (resource, init) => {
      const url = new URL(String(resource))
      if (url.pathname.endsWith('/$metadata'))
        return new Response(metadataXml)
      if (url.pathname.endsWith('/$batch')) {
        batches.push(String(init?.body))
        if (batches.length === 1)
          return Response.json({ error: { message: 'Name is reserved' } }, { status: 400 })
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
      const skip = Number(url.searchParams.get('$skip'))
      const take = Number(url.searchParams.get('$top'))
      return Response.json({ '@odata.count': lines.length, 'value': lines.slice(skip, skip + take) })
    },
  })
  const context = model.createContext(rootPath, { ...category, IsActiveEntity: false })
  const draft = useODataDraftSession(model, context, 'Kategorien', { updateGroupId: 'drafts' })
  const wrapper = mount(Ui5MacroTable, {
    attachTo: document.body,
    props: {
      metadata: { version: 4, model, path: '/Aktionszeilen' },
      model,
      path,
      draft,
      editable: field => field.path === 'Bezeichnung',
      rowKey: 'ZeileId',
      pageSize: 2,
    },
  })
  const grid = wrapper.getComponent(Ui5GridTable)
  const field = () => wrapper.get<HTMLInputElement>('input[aria-label="Bezeichnung"]')
  async function scrollTo(index: number) {
    grid.vm.setFirstVisibleRow(index)
    await flushPromises()
  }
  try {
    await flushPromises()
    expect(field().element.value).toBe('Category 1')
    await field().setValue('Pending title')
    await flushPromises()
    expect(model.getBatchGroupState('drafts').queued).toBe(1)

    await scrollTo(8)
    expect(field().element.value).toBe('Category 9')
    expect(draft.pending.value).toBe(true)
    await scrollTo(0)
    expect(field().element.value).toBe('Pending title')
    const list = wrapper.vm.binding!
    const oldContext = list.getAllCurrentContexts()[0]
    await list.refresh()
    await flushPromises()
    expect(list.getAllCurrentContexts()[0]).not.toBe(oldContext)
    expect(field().element.value).toBe('Pending title')

    await scrollTo(8)
    await expect(draft.submitChanges()).rejects.toThrow('Name is reserved')
    expect(batches[0]).toContain('Pending title')

    await scrollTo(0)
    expect(field().element.value).toBe('Category 1')
    expect(field().attributes('aria-invalid')).toBe('true')
    await field().setValue('Corrected title')
    await flushPromises()
    await draft.submitChanges()
    expect(batches[1]).toContain('Corrected title')
    expect(list.getAllCurrentContexts()[0]?.getProperty('Bezeichnung')).toBe('Corrected title')
    expect(draft.saveError.value).toBeUndefined()
    expect(field().attributes('aria-invalid')).toBeUndefined()
  }
  finally {
    wrapper.unmount()
  }
})
