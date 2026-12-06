import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { spawn } from 'node:child_process'
import { randomUUID } from 'node:crypto'
import net from 'node:net'
import path from 'node:path'
import { after, before, describe, it } from 'node:test'

const V4 = '/planning'
const V2 = '/planning-v2'
const WERBUNG = '5a1e0000-0000-4000-8000-000000000001'
const PRINT = '5a1e0000-0000-4000-8000-000000000002'

let baseUrl
let server
let csrfToken

function freePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer()
    probe.once('error', reject)
    probe.listen(0, () => {
      const { port } = probe.address()
      probe.close(() => resolve(port))
    })
  })
}

async function request(method, url, { body, headers } = {}) {
  const response = await fetch(`${baseUrl}${url}`, {
    method,
    headers: { ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), 'Accept': 'application/json', 'Accept-Language': 'de', ...(method === 'GET' || csrfToken === undefined ? {} : { 'X-CSRF-Token': csrfToken }), ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  })
  const text = await response.text()
  const contentType = response.headers.get('content-type') ?? ''
  return { status: response.status, headers: response.headers, text, json: contentType.includes('json') && text ? JSON.parse(text) : undefined }
}

describe('PlanningService (RAP stand-in)', () => {
  before(async () => {
    const port = await freePort()
    const root = path.join(import.meta.dirname, '..')
    server = spawn(process.execPath, [path.join(root, 'node_modules/@sap/cds/bin/serve.js'), '--port', String(port)], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] })
    let output = ''
    await new Promise((resolve, reject) => {
      const onData = (chunk) => {
        output += chunk
        if (output.includes('server listening'))
          resolve()
      }
      server.stdout.on('data', onData)
      server.stderr.on('data', (chunk) => {
        output += chunk
      })
      server.once('exit', code => reject(new Error(`cds serve exited with ${code}: ${output}`)))
    })
    baseUrl = `http://localhost:${port}`
    csrfToken = (await fetch(`${baseUrl}${V4}/$metadata`, { headers: { 'X-CSRF-Token': 'Fetch' } })).headers.get('x-csrf-token') ?? undefined
  })

  after(() => {
    server.kill()
  })

  describe('catalog benchmark', () => {
    const catalog = '/catalog-benchmark'

    it('publishes product columns and the category value-list mapping', async () => {
      const { status, text } = await request('GET', `${catalog}/$metadata`, { headers: { Accept: 'application/xml' } })
      assert.equal(status, 200)
      assert.match(text, /Term="UI.LineItem"/)
      assert.match(text, /PropertyValue Property="Value" Path="WarrantyMonths"/)
      assert.match(text, /Term="Common.ValueList"[\s\S]*?<PropertyValue Property="CollectionPath" String="Categories"/)
      assert.match(text, /PropertyValue Property="ValueListProperty" String="Department"/)
    })

    it('pages 100,000 products and filters both the product and value-list collections', async () => {
      const last = await request('GET', `${catalog}/Products?$count=true&$skip=99975&$top=25&$orderby=ID`)
      assert.equal(last.status, 200)
      assert.equal(last.json['@odata.count'], 100_000)
      assert.equal(last.json.value.length, 25)
      assert.equal(last.json.value.at(-1).ID, 100_000)

      const lookup = await request('GET', `${catalog}/Categories?$select=ID,Name,Department&$filter=Department eq 'Computing'&$orderby=ID&$top=2`)
      assert.equal(lookup.status, 200)
      assert.equal(lookup.json.value.length, 2)
      assert.ok(lookup.json.value.every(row => row.Department === 'Computing'))

      const category = lookup.json.value[0].ID
      const filtered = await request('GET', `${catalog}/Products?$filter=CategoryID eq ${category}&$orderby=Price desc&$count=true&$top=3`)
      assert.equal(filtered.status, 200)
      assert.equal(filtered.json['@odata.count'], 782)
      assert.ok(filtered.json.value.every(row => row.CategoryID === category))
      assert.ok(Number(filtered.json.value[0].Price) >= Number(filtered.json.value[1].Price))
    })
  })

  describe('CSRF protection', () => {
    it('hands out a token for a Fetch request, on V4 and V2', async () => {
      assert.ok(csrfToken)
      const v2 = await fetch(`${baseUrl}${V2}/$metadata`, { headers: { 'X-CSRF-Token': 'Fetch', 'Accept-Language': 'de' } })
      assert.equal(v2.headers.get('x-csrf-token'), csrfToken)
    })

    it('rejects a write without the token and asks the client to fetch one', async () => {
      const response = await fetch(`${baseUrl}${V4}/Kategorien`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Accept-Language': 'de' },
        body: JSON.stringify({ Bezeichnung: 'ohne Token' }),
      })
      assert.equal(response.status, 403)
      assert.equal(response.headers.get('x-csrf-token'), 'Required')
    })

    it('still serves reads without a token', async () => {
      const response = await fetch(`${baseUrl}${V4}/Kategorien?$top=1`, { headers: { 'Accept-Language': 'de' } })
      assert.equal(response.status, 200)
    })
  })

  describe('V4 metadata', () => {
    let metadata
    before(async () => {
      metadata = (await request('GET', `${V4}/$metadata`, { headers: { Accept: 'application/xml' } })).text
    })

    it('publishes the entity-set sort and filter restrictions', () => {
      assert.match(metadata, /Annotations Target="PlanningService.EntityContainer\/Kategorien"/)
      assert.match(metadata, /Term="Capabilities.SortRestrictions"[\s\S]*?<PropertyPath>ParentId<\/PropertyPath>/)
      assert.match(metadata, /Term="Capabilities.FilterRestrictions"[\s\S]*?NonFilterableProperties/)
      assert.match(metadata, /Term="Core.OptimisticConcurrency"/)
    })

    it('publishes labels, value help and the UI.LineItem', () => {
      assert.match(metadata, /Term="Common.Label" String="Bezeichnung"/)
      assert.match(metadata, /Term="Common.ValueList"/)
      assert.match(metadata, /Term="UI.LineItem"/)
      assert.match(metadata, /Term="UI.SelectionFields"/)
    })

    it('publishes the qualified presentation used by the Saved Views example', () => {
      assert.match(metadata, /Term="UI.PresentationVariant" Qualifier="Alphabetical"[\s\S]*?<AnnotationPath>@UI.LineItem<\/AnnotationPath>[\s\S]*?PropertyPath="Bezeichnung"/)
    })

    it('publishes the Object Page facet collection and its header field group', () => {
      assert.match(metadata, /Term="UI.Facets"[\s\S]*?<Record Type="UI.CollectionFacet">/)
      assert.match(metadata, /Term="UI.HeaderFacets"[\s\S]*?AnnotationPath="@UI.FieldGroup#Hierarchy"/)
      assert.match(metadata, /Term="UI.FieldGroup" Qualifier="Hierarchy"/)
    })

    it('keeps the RAP property names', () => {
      for (const property of ['KategorieId', 'Bezeichnung', 'ParentId', 'Tiefe', 'HatKinder'])
        assert.match(metadata, new RegExp(`<Property Name="${property}"`))
    })
  })

  describe('V4 read', () => {
    it('sorts, filters, pages and counts on the server', async () => {
      const { status, json } = await request('GET', `${V4}/Kategorien?$orderby=Tiefe desc,Bezeichnung&$filter=Tiefe ge 1&$count=true&$top=2&$skip=1`)
      assert.equal(status, 200)
      assert.equal(json['@odata.count'], 10)
      assert.equal(json.value.length, 2)
      assert.ok(json.value.every(row => row.Tiefe >= 1))
    })

    it('publishes each row identity as @odata.id, which the Vue OData model uses to address rows', async () => {
      const { json } = await request('GET', `${V4}/Kategorien?$top=1&$select=Bezeichnung`)
      assert.equal(json.value[0]['@odata.id'], `Kategorien(${json.value[0].KategorieId})`)
      const single = await request('GET', `${V4}/Kategorien(${PRINT})`)
      assert.equal(single.json['@odata.id'], `Kategorien(${PRINT})`)
    })

    it('returns an ETag per entity', async () => {
      const { json } = await request('GET', `${V4}/Kategorien(${PRINT})`)
      assert.match(json['@odata.etag'], /^W\//)
    })
  })

  describe('V4 create, update, delete', () => {
    let id
    let etag

    it('creates with a generated key, trimmed name and derived depth', async () => {
      const { status, json } = await request('POST', `${V4}/Kategorien`, {
        body: { Bezeichnung: '  Magazin  ', ParentId: PRINT, Sortierung: 5, GueltigAb: '2025-05-01' },
        headers: { Prefer: 'return=representation' },
      })
      assert.equal(status, 201)
      assert.equal(json.Bezeichnung, 'Magazin')
      assert.equal(json.Tiefe, 2)
      assert.equal(json.HatKinder, false)
      id = json.KategorieId
      etag = json['@odata.etag']
      assert.ok(id)
    })

    it('marks the parent as having children without changing its ETag', async () => {
      const { json } = await request('GET', `${V4}/Kategorien(${PRINT})`)
      assert.equal(json.HatKinder, true)
      assert.equal(json['@odata.etag'], 'W/"2024-01-15T08:00:00.000Z"')
    })

    it('requires If-Match and rejects a stale ETag', async () => {
      assert.equal((await request('PATCH', `${V4}/Kategorien(${id})`, { body: { Sortierung: 1 } })).status, 428)
      assert.equal((await request('PATCH', `${V4}/Kategorien(${id})`, { body: { Sortierung: 1 }, headers: { 'If-Match': 'W/"1999-01-01T00:00:00.000Z"' } })).status, 412)
    })

    it('updates with the current ETag and returns a new one', async () => {
      const { status, json } = await request('PATCH', `${V4}/Kategorien(${id})`, {
        body: { Bezeichnung: 'Magazine', Sortierung: 7 },
        headers: { 'If-Match': etag, 'Prefer': 'return=representation' },
      })
      assert.equal(status, 200)
      assert.equal(json.Bezeichnung, 'Magazine')
      assert.notEqual(json['@odata.etag'], etag)
      etag = json['@odata.etag']
    })

    it('rejects a category under itself or a descendant, with a target', async () => {
      const { status, json } = await request('PATCH', `${V4}/Kategorien(${WERBUNG})`, { body: { ParentId: id }, headers: { 'If-Match': '*' } })
      assert.equal(status, 400)
      assert.equal(json.error.code, 'PARENT_ZYKLUS')
      assert.equal(json.error.target, 'ParentId')
    })

    it('rejects deleting a category that has children', async () => {
      const { status, json } = await request('DELETE', `${V4}/Kategorien(${PRINT})`, { headers: { 'If-Match': '*' } })
      assert.equal(status, 409)
      assert.equal(json.error.code, 'KATEGORIE_HAT_KINDER')
    })

    it('deletes a leaf and resets the parent flag', async () => {
      assert.equal((await request('DELETE', `${V4}/Kategorien(${id})`, { headers: { 'If-Match': etag } })).status, 204)
      assert.equal((await request('GET', `${V4}/Kategorien(${id})`)).status, 404)
      assert.equal((await request('GET', `${V4}/Kategorien(${PRINT})`)).json.HatKinder, false)
    })

    it('rejects an action line for an unknown category', async () => {
      const { status, json } = await request('POST', `${V4}/Aktionszeilen`, {
        body: { Bezeichnung: 'x', KategorieId: '5a1e0000-0000-4000-8000-0000000000ff' },
      })
      assert.equal(status, 400)
      assert.equal(json.error.target, 'KategorieId')
    })
  })

  describe('V4 $batch', () => {
    it('answers a read batch', async () => {
      const { status, json } = await request('POST', `${V4}/$batch`, {
        body: { requests: [
          { id: '1', method: 'GET', url: 'Kategorien?$top=1&$select=Bezeichnung' },
          { id: '2', method: 'GET', url: 'Aktionszeilen?$count=true&$top=0' },
        ] },
      })
      assert.equal(status, 200)
      assert.deepEqual(json.responses.map(response => response.status), [200, 200])
    })
  })

  describe('V4 drafts', () => {
    const root = '/metadata-drafts/Kategorien(KategorieId=5a1e0000-0000-4000-8000-000000000002,IsActiveEntity=true)'
    const draft = root.replace('=true)', '=false)')
    const edit = `${root}/MetadataDraftService.draftEdit`
    const activate = `${draft}/MetadataDraftService.draftActivate`
    const child = '/_Aktionszeilen(ZeileId=5a1e0000-0000-4000-8000-000000001001,IsActiveEntity=false)'
    const auth = user => `Basic ${Buffer.from(`${user}:`).toString('base64')}`
    const alice = { Authorization: auth('alice') }
    const bob = { Authorization: auth('bob') }

    it('creates a new draft by POST and only exposes the active entity after activation', async () => {
      const creation = await request('POST', '/metadata-drafts/Kategorien', { headers: alice, body: { Bezeichnung: 'Draft creation test' } })
      assert.equal(creation.status, 201, creation.text)
      assert.equal(creation.json.IsActiveEntity, false)
      const fresh = `/metadata-drafts/Kategorien(KategorieId=${creation.json.KategorieId},IsActiveEntity=false)`
      const active = fresh.replace('=false)', '=true)')
      assert.equal((await request('GET', active, { headers: alice })).status, 404)
      const activated = await request('POST', `${fresh}/MetadataDraftService.draftActivate`, {
        headers: { ...alice, 'If-Match': creation.json['@odata.etag'] },
        body: {},
      })
      assert.equal(activated.status, 201, activated.text)
      const saved = await request('GET', active, { headers: alice })
      assert.equal(saved.json.Bezeichnung, 'Draft creation test')
      const removed = await request('DELETE', active, { headers: { ...alice, 'If-Match': saved.json['@odata.etag'] } })
      assert.equal(removed.status, 204, removed.text)
    })

    it('locks an active category and saves directly without creating a draft', async (t) => {
      const original = await request('GET', root, { headers: alice })
      const lock = `${root}/MetadataDraftService.AcquireEditLock`
      const unlock = `${root}/MetadataDraftService.ReleaseEditLock`
      const aliceEdit = { ...alice, 'If-Match': original.json['@odata.etag'], 'X-Edit-Lock': randomUUID() }
      const bobEdit = { ...bob, 'If-Match': original.json['@odata.etag'], 'X-Edit-Lock': randomUUID() }
      const acquired = await request('POST', lock, { headers: aliceEdit, body: {} })
      assert.equal(acquired.status, 204, acquired.text)
      const release = () => request('POST', unlock, { headers: { ...alice, 'If-Match': '*', 'X-Edit-Lock': aliceEdit['X-Edit-Lock'] }, body: {} })
      t.after(release)
      assert.equal((await request('POST', lock, { headers: bobEdit, body: {} })).status, 423)
      assert.equal((await request('POST', unlock, { headers: bobEdit, body: {} })).status, 204)
      const blockedEdit = await request('POST', edit, { headers: bobEdit, body: { PreserveChanges: true } })
      assert.equal(blockedEdit.status, 423, blockedEdit.text)

      const competing = await request('PATCH', `${V4}/Kategorien(${PRINT})`, {
        headers: { ...bob, 'If-Match': original.json['@odata.etag'] },
        body: { Bezeichnung: 'Competing write' },
      })
      assert.equal(competing.status, 423, competing.text)
      const changed = await request('PATCH', root, { headers: aliceEdit, body: { Bezeichnung: 'Direct Save Test' } })
      assert.ok([200, 204].includes(changed.status), changed.text)
      const current = await request('GET', root, { headers: alice })
      const activeChild = root + child.replace('=false)', '=true)')
      const line = await request('GET', activeChild, { headers: alice })
      assert.equal(line.status, 200, line.text)
      const patch = (id, url, etag, description) => ({
        id,
        atomicityGroup: 'save',
        method: 'PATCH',
        url: url.replace('/metadata-drafts/', ''),
        headers: { 'content-type': 'application/json', 'if-match': etag, 'x-edit-lock': aliceEdit['X-Edit-Lock'] },
        body: { Bezeichnung: description },
      })
      const batch = childDescription => request('POST', '/metadata-drafts/$batch', {
        headers: alice,
        body: {
          requests: [
            patch('1', root, current.json['@odata.etag'], 'Direct Batch Save'),
            patch('2', activeChild, line.json['@odata.etag'], childDescription),
          ],
        },
      })
      const failedBatch = await batch(' ')
      assert.equal(failedBatch.status, 200, failedBatch.text)
      assert.ok(failedBatch.json.responses.some(response => response.status === 400), failedBatch.text)
      assert.equal((await request('GET', root, { headers: alice })).json.Bezeichnung, 'Direct Save Test')

      const savedBatch = await batch('Direct Child Save')
      assert.equal(savedBatch.status, 200, savedBatch.text)
      assert.ok(savedBatch.json.responses.every(response => [200, 204].includes(response.status)), savedBatch.text)
      assert.equal((await request('GET', activeChild, { headers: alice })).json.Bezeichnung, 'Direct Child Save')
      const active = await request('GET', root, { headers: alice })
      assert.equal(active.json.Bezeichnung, 'Direct Batch Save')
      assert.equal(active.json.HasDraftEntity, false)
      assert.equal((await request('GET', draft, { headers: alice })).status, 404)
      const released = await release()
      assert.equal(released.status, 204, released.text)

      const restored = await request('PATCH', root, {
        headers: { ...bob, 'If-Match': active.json['@odata.etag'] },
        body: { Bezeichnung: original.json.Bezeichnung },
      })
      assert.ok([200, 204].includes(restored.status), restored.text)
    })

    it('shares a draft only after an explicit invitation and lets both users edit it', async () => {
      const collabAlice = { ...alice, 'X-Demo-Collaboration': 'true', 'If-Match': '*' }
      const collabBob = { ...bob, 'X-Demo-Collaboration': 'true', 'If-Match': '*' }
      const outsider = { 'Authorization': auth('charlie'), 'X-Demo-Collaboration': 'true', 'If-Match': '*' }
      const share = `${draft}/MetadataDraftService.ShareDraft`
      const access = `${root}/MetadataDraftService.SharedDraftAccess()`
      const payload = { Users: [{ UserID: 'bob', UserAccessRole: 'O' }], ShareAll: false, IsDeltaUpdate: true }
      const editing = await request('POST', edit, { headers: collabAlice, body: { PreserveChanges: true } })
      assert.equal(editing.status, 201, editing.text)
      assert.equal((await request('GET', access, { headers: collabBob })).json.value, '')
      assert.equal((await request('GET', draft, { headers: collabBob })).status, 404)
      assert.equal((await request('POST', share, { headers: collabBob, body: payload })).status, 403)

      const noOptIn = await request('POST', share, { headers: { ...alice, 'If-Match': '*' }, body: payload })
      assert.equal(noOptIn.status, 403, noOptIn.text)
      const invited = await request('POST', share, { headers: collabAlice, body: payload })
      assert.equal(invited.status, 204, invited.text)
      assert.equal((await request('GET', access, { headers: collabBob })).json.value, 'guest')
      assert.equal((await request('GET', access, { headers: collabAlice })).json.value, 'owner')
      assert.equal((await request('GET', draft, { headers: bob })).status, 404)
      assert.equal((await request('GET', draft, { headers: outsider })).status, 404)
      const batchedRead = await request('POST', '/metadata-drafts/$batch', {
        headers: collabBob,
        body: { requests: [{ id: '1', method: 'GET', url: draft.replace('/metadata-drafts/', ''), headers: { 'x-demo-collaboration': 'true' } }] },
      })
      assert.equal(batchedRead.json.responses[0].status, 404)

      const guestRoot = await request('GET', draft, { headers: collabBob })
      assert.equal(guestRoot.status, 200, guestRoot.text)
      const guestRows = await request('GET', `${draft}/_Aktionszeilen`, { headers: collabBob })
      assert.equal(guestRows.status, 200, guestRows.text)
      assert.ok(guestRows.json.value.length > 0)
      const guestEdit = await request('PATCH', draft + child, { headers: collabBob, body: { Bezeichnung: 'Edited by Bob' } })
      assert.ok([200, 204].includes(guestEdit.status), guestEdit.text)
      const seenByAlice = await request('GET', draft + child, { headers: collabAlice })
      assert.equal(seenByAlice.json.Bezeichnung, 'Edited by Bob')
      const ownerEdit = await request('PATCH', draft + child, { headers: collabAlice, body: { Bezeichnung: 'Edited by Alice' } })
      assert.ok([200, 204].includes(ownerEdit.status), ownerEdit.text)
      assert.equal((await request('GET', draft + child, { headers: collabBob })).json.Bezeichnung, 'Edited by Alice')
      assert.equal((await request('DELETE', draft, { headers: collabBob })).status, 403)

      const saved = await request('POST', activate, { headers: collabBob, body: {} })
      assert.equal(saved.status, 200, saved.text)
      assert.equal((await request('GET', access, { headers: collabBob })).json.value, '')
      const activeRow = await request('GET', root + child.replace('=false)', '=true)'), { headers: alice })
      assert.equal(activeRow.json.Bezeichnung, 'Edited by Alice')
    })

    it('locks a category for its draft owner, activates a child edit and releases a discarded lock', async () => {
      const active = await request('GET', root, { headers: alice })
      assert.equal(active.status, 200)
      const write = (headers, etag) => ({ ...headers, 'If-Match': etag })
      const editing = await request('POST', edit, { headers: write(alice, active.json['@odata.etag']), body: { PreserveChanges: true } })
      assert.equal(editing.status, 201, editing.text)
      const locked = await request('POST', edit, { headers: write(bob, active.json['@odata.etag']), body: { PreserveChanges: true } })
      assert.equal(locked.status, 409, locked.text)
      const owner = await request('GET', `${root}?$expand=DraftAdministrativeData`, { headers: bob })
      assert.equal(owner.json.DraftAdministrativeData.InProcessByUser, 'alice')

      const invalidParent = await request('PATCH', draft, {
        headers: write(alice, editing.json['@odata.etag']),
        body: { ParentId: editing.json.KategorieId },
      })
      assert.equal(invalidParent.status, 400, invalidParent.text)
      assert.equal(invalidParent.json.error.code, 'PARENT_ZYKLUS')

      const lines = await request('GET', `${draft}/_Aktionszeilen`, { headers: alice })
      const draftRow = lines.json.value.find(row => (draft + child).endsWith(row['@odata.id']))
      assert.ok(draftRow, lines.text)
      const invalid = await request('PATCH', draft + child, {
        headers: write(alice, draftRow['@odata.etag']),
        body: { Bezeichnung: '  ' },
      })
      assert.equal(invalid.status, 400, invalid.text)
      const change = await request('PATCH', draft + child, {
        headers: write(alice, draftRow['@odata.etag']),
        body: { Bezeichnung: 'Aktualisierter Wochenflyer' },
      })
      assert.ok([200, 204].includes(change.status), change.text)
      const currentDraft = await request('GET', draft, { headers: alice })
      const saved = await request('POST', activate, { headers: write(alice, currentDraft.json['@odata.etag']), body: {} })
      assert.equal(saved.status, 200, saved.text)
      const activeRow = await request('GET', root + child.replace('=false)', '=true)'), { headers: bob })
      assert.equal(activeRow.json.Bezeichnung, 'Aktualisierter Wochenflyer')

      const second = await request('POST', edit, { headers: write(bob, saved.json['@odata.etag']), body: { PreserveChanges: true } })
      assert.equal(second.status, 201, second.text)
      const discarded = await request('DELETE', draft, { headers: write(bob, second.json['@odata.etag']) })
      assert.equal(discarded.status, 204, discarded.text)
      const released = await request('GET', root, { headers: alice })
      assert.equal(released.json.HasDraftEntity, false)
    })
  })

  describe('V2 binding', () => {
    it('publishes the sap:* restrictions a RAP V2 binding publishes', async () => {
      const { text } = await request('GET', `${V2}/$metadata`, { headers: { Accept: 'application/xml' } })
      assert.match(text, /Name="ParentId"[^>]*sap:sortable="false"/)
      assert.match(text, /Name="CreatedBy"[^>]*sap:filterable="false"/)
      assert.match(text, /Name="Tiefe"[^>]*sap:updatable="false"/)
      assert.match(text, /Name="LastChangedAt"[^>]*ConcurrencyMode="Fixed"/)
    })

    it('reads, creates and deletes through OData V2', async () => {
      const list = await request('GET', `${V2}/Kategorien?$top=2&$inlinecount=allpages&$orderby=Bezeichnung`)
      assert.equal(list.status, 200)
      assert.equal(list.json.d.results.length, 2)
      assert.equal(list.json.d.__count, '14')

      const created = await request('POST', `${V2}/Kategorien`, { body: { Bezeichnung: 'V2 Kategorie', Sortierung: 1 } })
      assert.equal(created.status, 201)
      const key = created.json.d.KategorieId
      const deleted = await request('DELETE', `${V2}/Kategorien(guid'${key}')`, { headers: { 'If-Match': '*' } })
      assert.equal(deleted.status, 204)
    })
  })
})
