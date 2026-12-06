import cds from '@sap/cds'
import { acquireCategoryLock, guardCategoryWrite, releaseCategoryLock } from './category-locks.js'
import { refreshHierarchy, validateActionLine, validateCategory } from './planning-service.js'
import { registerSharedCategoryDrafts } from './shared-category-drafts.js'

export default class MetadataDraftService extends cds.ApplicationService {
  init() {
    const { Kategorien, Aktionszeilen } = this.entities

    this.on('AcquireEditLock', Kategorien, acquireCategoryLock)
    this.on('ReleaseEditLock', Kategorien, releaseCategoryLock)
    this.before(['EDIT', 'UPDATE', 'DELETE'], Kategorien, guardCategoryWrite)
    this.before(['CREATE', 'UPDATE', 'DELETE'], Aktionszeilen, guardCategoryWrite)

    this.before('UPDATE', Aktionszeilen, req => validateActionLine(req))
    this.before('PATCH', Kategorien.drafts, req => validateCategory(req, error => req.reject(error)))
    this.before('PATCH', Aktionszeilen.drafts, req => validateActionLine(req, error => req.reject(error)))
    this.before(['CREATE', 'UPDATE'], Kategorien, req => validateCategory(req))
    this.after(['CREATE', 'UPDATE', 'DELETE'], Kategorien, refreshHierarchy)

    // CAP's minimal metadata response omits @odata.id. An action line must be
    // edited through its category draft, so publish the full navigation path.
    this.after('READ', [Aktionszeilen, Aktionszeilen.drafts], (rows, req) => {
      for (const row of Array.isArray(rows) ? rows : [rows]) {
        if (row?.ZeileId && row.KategorieId) {
          const active = `IsActiveEntity=${row.IsActiveEntity ?? !req.target.isDraft}`
          row['@odata.id'] = `Kategorien(KategorieId=${row.KategorieId},${active})/_Aktionszeilen(ZeileId=${row.ZeileId},${active})`
        }
      }
    })

    super.init()
    registerSharedCategoryDrafts(this, Kategorien)
    return this
  }
}
