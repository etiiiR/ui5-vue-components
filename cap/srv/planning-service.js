import cds from '@sap/cds'
import { guardCategoryWrite } from './category-locks.js'

/**
 * Business rules for the category planning demo:
 * validations that answer with a target-bound error message, and determinations
 * that keep the derived hierarchy fields (Tiefe, HatKinder) consistent.
 */
export default class PlanningService extends cds.ApplicationService {
  init() {
    const { Kategorien, Aktionszeilen } = this.entities

    this.before(['UPDATE', 'DELETE'], Kategorien, guardCategoryWrite)
    this.before(['CREATE', 'UPDATE', 'DELETE'], Aktionszeilen, guardCategoryWrite)
    this.before(['CREATE', 'UPDATE'], Kategorien, req => validateCategory(req))

    this.before('DELETE', Kategorien, async (req) => {
      const kategorieId = req.params.at(-1)?.KategorieId ?? req.params.at(-1)
      if (!kategorieId)
        return
      const [{ count }] = await cds.db.run('SELECT COUNT(*) AS count FROM demo_Kategorie WHERE ParentId = ?', [kategorieId])
      if (count > 0)
        req.reject({ status: 409, code: 'KATEGORIE_HAT_KINDER', message: 'Eine Kategorie mit Unterkategorien kann nicht gelöscht werden.' })
    })

    this.before(['CREATE', 'UPDATE'], Aktionszeilen, req => validateActionLine(req))

    this.after(['CREATE', 'UPDATE', 'DELETE'], Kategorien, refreshHierarchy)

    // RAP publishes each row's identity as @odata.id; the Vue OData model uses it to address rows.
    this.after('READ', [Kategorien, Aktionszeilen], (rows, req) => {
      const entitySet = req.target.name.split('.').pop()
      const key = entitySet === 'Kategorien' ? 'KategorieId' : 'ZeileId'
      for (const row of Array.isArray(rows) ? rows : [rows]) {
        if (row?.[key])
          row['@odata.id'] = `${entitySet}(${row[key]})`
      }
    })

    return super.init()
  }
}

async function exists(kategorieId) {
  const rows = await cds.db.run('SELECT 1 AS found FROM demo_Kategorie WHERE KategorieId = ?', [kategorieId])
  return rows.length > 0
}

async function isSelfOrDescendant(candidateId, kategorieId) {
  const rows = await cds.db.run('SELECT KategorieId, ParentId FROM demo_Kategorie')
  const parentOf = new Map(rows.map(row => [row.KategorieId, row.ParentId]))
  for (let id = candidateId, guard = 0; id && guard <= rows.length; id = parentOf.get(id), guard++) {
    if (id === kategorieId)
      return true
  }
  return false
}

/**
 * Recomputes Tiefe and HatKinder. It writes with plain SQL so that these
 * derived values do not bump LastChangedAt, which is the entity's ETag: a
 * client holding a parent's ETag must not fail just because a child was added.
 */
export async function refreshHierarchy() {
  const rows = await cds.db.run('SELECT KategorieId, ParentId, Tiefe, HatKinder FROM demo_Kategorie')
  const byId = new Map(rows.map(row => [row.KategorieId, row]))
  const parents = new Set(rows.flatMap(row => row.ParentId && byId.has(row.ParentId) ? [row.ParentId] : []))
  const depthOf = (row, seen = new Set()) => {
    const parent = row.ParentId && !seen.has(row.KategorieId) ? byId.get(row.ParentId) : undefined
    return parent ? depthOf(parent, seen.add(row.KategorieId)) + 1 : 0
  }
  for (const row of rows) {
    const tiefe = depthOf(row)
    const hatKinder = parents.has(row.KategorieId) ? 1 : 0
    if (row.Tiefe !== tiefe || Number(row.HatKinder) !== hatKinder)
      await cds.db.run('UPDATE demo_Kategorie SET Tiefe = ?, HatKinder = ? WHERE KategorieId = ?', [tiefe, hatKinder, row.KategorieId])
  }
}

function validateDescription(req, report = error => req.error(error)) {
  if ('Bezeichnung' in req.data) {
    req.data.Bezeichnung = String(req.data.Bezeichnung ?? '').trim()
    if (!req.data.Bezeichnung)
      report({ status: 400, code: 'BEZEICHNUNG_LEER', message: 'Die Bezeichnung darf nicht leer sein.', target: 'Bezeichnung' })
  }
}

export async function validateCategory(req, report = error => req.error(error)) {
  const { data } = req
  validateDescription(req, report)
  if ('ParentId' in data && data.ParentId) {
    const kategorieId = data.KategorieId ?? req.params.at(-1)?.KategorieId ?? req.params.at(-1)
    if (!await exists(data.ParentId))
      report({ status: 400, code: 'PARENT_UNBEKANNT', message: 'Die übergeordnete Kategorie existiert nicht.', target: 'ParentId' })
    else if (kategorieId && await isSelfOrDescendant(data.ParentId, kategorieId))
      report({ status: 400, code: 'PARENT_ZYKLUS', message: 'Eine Kategorie kann nicht unter sich selbst oder einer Unterkategorie liegen.', target: 'ParentId' })
  }
}

export async function validateActionLine(req, report = error => req.error(error)) {
  const { data } = req
  validateDescription(req, report)
  if ((req.event === 'CREATE' || 'KategorieId' in data) && (!data.KategorieId || !await exists(data.KategorieId)))
    report({ status: 400, code: 'KATEGORIE_UNBEKANNT', message: 'Die Kategorie existiert nicht.', target: 'KategorieId' })
}
