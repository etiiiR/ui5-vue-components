import { createODataV2Model, createODataV4Model, resolveODataControlMetadata } from '@ui5-vue/odata'
import { describe, expect, it } from 'vitest'
import { toGridTableColumn } from '../../packages/ui5-vue/src/odataTableColumns'
import v2Metadata from '../fixtures/cap-planning-v2.metadata.xml?raw'
import v4Metadata from '../fixtures/cap-planning-v4.metadata.xml?raw'

/**
 * `$metadata` documents captured from the SAP CAP stand-in for the RAP service
 * (cap/). The Vue metadata layer must derive RAP-style column behaviour from them.
 */

const allProperties = ['KategorieId', 'Bezeichnung', 'ParentId', 'Tiefe', 'HatKinder', 'Sortierung', 'GueltigAb', 'CreatedBy', 'LastChangedAt', 'LastChangedBy']

function byPath<T extends { path: string }>(fields: T[]) {
  return Object.fromEntries(fields.map(field => [field.path, field]))
}

describe('cAP planning service metadata', () => {
  it('derives the V4 columns, labels and importance from UI.LineItem', async () => {
    const model = createODataV4Model({ serviceUrl: '/planning', fetch: async () => new Response(v4Metadata) })
    const { fields, diagnostics } = await resolveODataControlMetadata({ version: 4, model, path: '/Kategorien' })

    expect(diagnostics).toEqual([])
    expect(fields.map(field => field.path)).toEqual(['KategorieId', 'Bezeichnung', 'ParentId', 'Tiefe', 'HatKinder', 'Sortierung', 'GueltigAb', 'LastChangedAt'])
    expect(byPath(fields).Bezeichnung).toMatchObject({ label: 'Bezeichnung', importance: 'High', required: true })
    expect(byPath(fields).Tiefe).toMatchObject({ label: 'Tiefe', readonly: true })
    expect(byPath(fields).ParentId).toMatchObject({ label: 'Übergeordnete Kategorie', textPath: '_Parent/Bezeichnung', textArrangement: 'TextFirst' })
  })

  it('reads the V4 sort and filter restrictions of the entity set', async () => {
    const model = createODataV4Model({ serviceUrl: '/planning', fetch: async () => new Response(v4Metadata) })
    const { fields } = await resolveODataControlMetadata({ version: 4, model, path: '/Kategorien', properties: allProperties })
    const fieldsByPath = byPath(fields)

    expect(fieldsByPath.ParentId).toMatchObject({ sortable: false })
    expect(fieldsByPath.ParentId?.filterable).toBeUndefined()
    expect(fieldsByPath.CreatedBy).toMatchObject({ sortable: false, filterable: false })
    expect(fieldsByPath.LastChangedBy).toMatchObject({ sortable: false, filterable: false })
    expect(fieldsByPath.Bezeichnung?.sortable).toBeUndefined()
    expect(fieldsByPath.Bezeichnung?.filterable).toBeUndefined()
  })

  it('reads the V2 sap:sortable and sap:filterable attributes', async () => {
    const model = createODataV2Model({ serviceUrl: '/planning/', fetch: async () => new Response(v2Metadata) })
    const { fields } = await resolveODataControlMetadata({ version: 2, model, path: '/Kategorien', properties: allProperties })
    const fieldsByPath = byPath(fields)

    expect(fieldsByPath.Bezeichnung).toMatchObject({ label: 'Bezeichnung', required: true })
    expect(fieldsByPath.ParentId).toMatchObject({ label: 'Übergeordnete Kategorie', sortable: false })
    expect(fieldsByPath.CreatedBy).toMatchObject({ sortable: false, filterable: false })
    expect(fieldsByPath.Tiefe).toMatchObject({ readonly: true })
    expect(fieldsByPath.Bezeichnung?.sortable).toBeUndefined()
  })

  it('only gives a column a sort or filter property when the service allows it', async () => {
    const model = createODataV4Model({ serviceUrl: '/planning', fetch: async () => new Response(v4Metadata) })
    const { fields } = await resolveODataControlMetadata({ version: 4, model, path: '/Kategorien', properties: allProperties })
    const fieldsByPath = byPath(fields)

    expect(toGridTableColumn(fieldsByPath.Bezeichnung!)).toMatchObject({ sortProperty: 'Bezeichnung', filterProperty: 'Bezeichnung' })
    expect(toGridTableColumn(fieldsByPath.ParentId!)).toMatchObject({ sortProperty: undefined, filterProperty: 'ParentId' })
    expect(toGridTableColumn(fieldsByPath.CreatedBy!)).toMatchObject({ sortProperty: undefined, filterProperty: undefined })
  })
})
