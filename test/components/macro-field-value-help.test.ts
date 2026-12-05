import { createODataV2Model, createODataV4Model, formatODataControlText, requestODataControlValueHelp, requestODataControlValueHelpPage, useODataDraftEditor } from '@ui5-vue/odata'
import { flushPromises, mount } from '@vue/test-utils'
import { expect, it, vi } from 'vitest'
import { effectScope, h, shallowRef } from 'vue'
import Ui5MacroField from '../../packages/ui5-vue/src/Ui5MacroField.vue'
import Ui5MdcField from '../../packages/ui5-vue/src/Ui5MdcField.vue'
import Ui5MdcValueHelp from '../../packages/ui5-vue/src/Ui5MdcValueHelp.vue'
import Ui5MetadataForm from '../../packages/ui5-vue/src/Ui5MetadataForm.vue'
import metadata from '../fixtures/cap-planning-v4.metadata.xml?raw'

const field = {
  key: 'ParentId',
  path: 'ParentId',
  label: 'Parent category',
  edmType: 'Edm.Guid',
  textPath: '_Parent/Bezeichnung',
  textArrangement: 'TextFirst',
  valueList: {
    CollectionPath: 'Kategorien',
    Parameters: [
      { $Type: 'Common.ValueListParameterInOut', LocalDataProperty: 'ParentId', ValueListProperty: 'KategorieId' },
      { $Type: 'Common.ValueListParameterDisplayOnly', ValueListProperty: 'Bezeichnung' },
    ],
  },
} as const

it.each([2, 4] as const)('follows an opaque OData V%i continuation from the collection URL', async (version) => {
  const urls: URL[] = []
  const create = version === 4 ? createODataV4Model : createODataV2Model
  const model = create({ serviceUrl: '/planning/', fetch: async (input) => {
    const url = new URL(String(input))
    urls.push(url)
    const continued = url.searchParams.has('$skiptoken')
    const rows = continued ? [{ KategorieId: 'two', Bezeichnung: 'Second' }] : [{ KategorieId: 'one', Bezeichnung: 'First' }]
    const link = continued ? undefined : '?$skiptoken=encoded%2Bvalue'
    return Response.json(version === 4 ? { 'value': rows, '@odata.nextLink': link } : { d: { results: rows, __next: link } })
  } })
  const first = await requestODataControlValueHelpPage(model, field, { query: 'First', limit: 1 })
  expect(first.options[0]?.key).toBe('one')
  expect(urls[0]?.searchParams.get('$orderby')).toBe('KategorieId')
  const second = await first.next!()
  expect(second.options[0]?.key).toBe('two')
  expect(second.next).toBeUndefined()
  expect(urls[1]?.pathname).toBe('/planning/Kategorien')
  expect([...urls[1]!.searchParams]).toEqual([['$skiptoken', 'encoded+value']])
})

it('uses stable offsets without a server continuation and rejects a link outside the service', async () => {
  const urls: URL[] = []
  const model = createODataV4Model({ serviceUrl: '/planning/', fetch: async (input) => {
    const url = new URL(String(input))
    urls.push(url)
    const offset = Number(url.searchParams.get('$skip'))
    return Response.json(offset === 0
      ? { value: [{ KategorieId: 'one' }] }
      : { 'value': [{ KategorieId: 'two' }], '@odata.nextLink': 'https://another.example/planning/Kategorien' })
  } })
  const first = await requestODataControlValueHelpPage(model, field, { query: 'Find', limit: 1 })
  const second = await first.next!()
  expect(urls.map(url => url.searchParams.get('$skip'))).toEqual(['0', '1'])
  expect(urls[1]?.searchParams.get('$filter')).toBe(urls[0]?.searchParams.get('$filter'))
  await expect(second.next!()).rejects.toThrow('within the service origin and root path')
  expect(urls).toHaveLength(2)
})

it('loads another page and keeps a selection outside the current server search', async () => {
  const previousLanguage = document.documentElement.lang
  const option = (key: string) => ({ key, label: `Item ${key}`, value: key })
  const wrapper = mount(Ui5MdcValueHelp, {
    attachTo: document.body,
    props: {
      open: true,
      multiple: true,
      title: 'Items',
      delegate: { fetchPage: ({ query }) => query
        ? { options: [option('three')] }
        : { options: [option('one')], next: async () => ({ options: [option('one'), option('two')] }) } },
    },
  })
  const button = (label: string) => [...document.body.querySelectorAll<HTMLButtonElement>('.sapMDialog button')].find(element => element.textContent?.trim() === label)!
  const choose = (label: string) => [...document.body.querySelectorAll<HTMLElement>('.sapMDialog .sapMLIB')].find(element => element.textContent?.includes(label))?.querySelector<HTMLElement>('.sapMCbBg')?.click()
  try {
    await flushPromises()
    document.documentElement.lang = 'pt-BR'
    await vi.waitFor(() => expect(button('Mais')).toBeDefined())
    button('Mais').click()
    await flushPromises()
    document.documentElement.lang = previousLanguage
    await vi.waitFor(() => expect(document.body.querySelector('.sapMDialog input[placeholder="Search"]')).not.toBeNull())
    expect(document.body.textContent?.match(/Item one/g)).toHaveLength(1)
    expect(document.body.textContent).toContain('Item two')
    choose('Item two')
    await flushPromises()
    const input = document.body.querySelector<HTMLInputElement>('.sapMDialog input[placeholder="Search"]')!
    input.value = 'search matches a backend synonym'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await flushPromises()
    expect(document.body.textContent).toContain('Item three')
    choose('Item three')
    await flushPromises()
    button('Select').click()
    await flushPromises()
    expect(wrapper.emitted('select')?.[0]).toEqual([['two', 'three']])
  }
  finally {
    wrapper.unmount()
    document.documentElement.lang = previousLanguage
  }
})

it.each([2, 4] as const)('loads value help using OData V%i and preserves the selected key', async (version) => {
  const id = '5a1e0000-0000-4000-8000-000000000002'
  const queries: URL[] = []
  const fetcher: typeof fetch = async (input) => {
    const url = new URL(String(input))
    if (url.pathname.endsWith('/$metadata'))
      return new Response(metadata)
    queries.push(url)
    const rows = [{ KategorieId: id, Bezeichnung: 'Print' }]
    return Response.json(version === 4 ? { value: rows } : { d: { results: rows } })
  }
  const create = version === 4 ? createODataV4Model : createODataV2Model
  const model = create({ serviceUrl: '/planning/', fetch: fetcher })
  const options = await requestODataControlValueHelp(model, field, { query: 'Pri' })
  expect(options).toEqual([{ key: id, value: id, label: 'Print', description: id }])
  const query = queries[0]!.searchParams
  expect(query.get('$select')).toBe('KategorieId,Bezeichnung')
  expect(query.get('$filter')).toContain(version === 4 ? 'contains(Bezeichnung,\'Pri\')' : 'substringof(\'Pri\',Bezeichnung)')
  const context = model.createContext('/Kategorien(1)', { ParentId: id, _Parent: { Bezeichnung: 'Print' } })
  expect(formatODataControlText(field, id, context)).toBe(`Print (${id})`)
})

it('opens the annotated lookup from the native input by default', async () => {
  const model = createODataV4Model({
    serviceUrl: '/planning/',
    fetch: async (input) => {
      const url = new URL(String(input))
      if (url.pathname.endsWith('/$metadata'))
        return new Response(metadata)
      return Response.json({ value: [{ KategorieId: '5a1e0000-0000-4000-8000-000000000002', Bezeichnung: 'Print' }] })
    },
  })
  const context = model.createContext('/Kategorien(1)', { ParentId: null })
  const wrapper = mount(Ui5MacroField, { attachTo: document.body, props: { field, context } })
  try {
    await flushPromises()
    await wrapper.get('[aria-label="Show Value Help"]').trigger('click')
    await flushPromises()
    expect(document.body.querySelector('.sapMDialog')?.textContent).toContain('Print')
  }
  finally {
    wrapper.unmount()
  }
})

it('resolves relative field metadata against the supplied entity and follows context changes', async () => {
  const model = createODataV4Model({ serviceUrl: '/planning/', fetch: async () => new Response(metadata) })
  const category = model.createContext('/Kategorien(1)', { KategorieId: 'category' })
  const line = model.createContext('/Aktionszeilen(2)', { KategorieId: 'line-category' })
  const context = shallowRef(category)
  const request = { version: 4, model, path: '' } as const
  const wrapper = mount({ setup: () => () => h('div', [h(Ui5MacroField, { metadata: request, property: 'KategorieId', context: context.value, display: true })]) })
  try {
    await flushPromises()
    expect(wrapper.text()).toContain('category')
    context.value = line
    await flushPromises()
    expect(wrapper.getComponent(Ui5MdcField).props('field')?.label).toBe('Kategorie')
    expect(wrapper.getComponent(Ui5MdcField).text()).toContain('line-category')
    expect(wrapper.getComponent(Ui5MacroField).emitted('error')).toBeUndefined()
  }
  finally {
    wrapper.unmount()
  }
})

it('resolves a relative form from the current draft without a duplicate context', async () => {
  const model = createODataV4Model({ serviceUrl: '/planning/', fetch: async () => new Response(metadata) })
  const entity = model.createContext('/Kategorien(KategorieId=1,IsActiveEntity=false)', { Bezeichnung: 'Draft name', IsActiveEntity: false })
  const scope = effectScope()
  const editor = scope.run(() => useODataDraftEditor(model, entity, 'Kategorien'))!
  const wrapper = mount(Ui5MetadataForm, {
    props: {
      draft: editor.session,
      metadata: { version: 4, model, path: '', properties: ['Bezeichnung'] },
    },
  })
  try {
    await flushPromises()
    expect(wrapper.text()).toContain('Bezeichnung')
    expect(wrapper.get('input').element.value).toBe('Draft name')
    expect(wrapper.emitted('error')).toBeUndefined()
  }
  finally {
    wrapper.unmount()
    scope.stop()
  }
})

it('commits an annotated lookup to v-model when a standalone field supplies its model', async () => {
  const id = '5a1e0000-0000-4000-8000-000000000002'
  const model = createODataV4Model({
    serviceUrl: '/planning/',
    fetch: async () => Response.json({ value: [{ KategorieId: id, Bezeichnung: 'Print' }] }),
  })
  const wrapper = mount(Ui5MacroField, { attachTo: document.body, props: { field, model, modelValue: null } })
  try {
    await flushPromises()
    await wrapper.get('[aria-label="Show Value Help"]').trigger('click')
    await flushPromises()
    const option = document.body.querySelector<HTMLElement>('.sapMDialog .sapMLIB')
    expect(option?.textContent).toContain('Print')
    option?.click()
    await vi.waitFor(() => expect(wrapper.emitted('update:modelValue')).toEqual([[id]]))
  }
  finally {
    wrapper.unmount()
  }
})
