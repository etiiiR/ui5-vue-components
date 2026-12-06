import cds from '@sap/cds'

const leaseMs = 120_000
const locks = new Map()
const activeWrites = new Map()

function getLock(id) {
  const lock = locks.get(id)
  if (lock && lock.expires <= Date.now()) {
    locks.delete(id)
    return
  }
  return lock
}

function token(req) {
  return req.headers['x-edit-lock']
}

function ownsLock(req, lock) {
  return lock?.user === req.user.id && lock.token === token(req)
}

function categoryId(req) {
  return req.params.find(parameters => parameters?.KategorieId)?.KategorieId
}

function rejectLocked(req, lock) {
  const message = lock ? `Object is locked by ${lock.user}.` : 'The object is currently being updated.'
  return req.reject({ status: 423, code: 'OBJECT_LOCKED', message })
}

export function acquireCategoryLock(req) {
  const id = categoryId(req)
  const key = token(req)
  if (!id || typeof key !== 'string' || !/^[\da-f-]{36}$/i.test(key))
    return req.reject(400, 'A category and X-Edit-Lock UUID are required.')
  const existing = getLock(id)
  if ((existing && !ownsLock(req, existing)) || activeWrites.has(id))
    return rejectLocked(req, existing)

  const lock = { token: key, user: req.user.id, expires: Date.now() + leaseMs }
  locks.set(id, lock)
  setTimeout(() => {
    if (locks.get(id) === lock)
      locks.delete(id)
  }, leaseMs).unref()
}

export function releaseCategoryLock(req) {
  const id = categoryId(req)
  const lock = getLock(id)
  // A retry with a stale token cannot release another owner's lock.
  if (ownsLock(req, lock)) {
    if (activeWrites.has(id))
      return rejectLocked(req, lock)
    locks.delete(id)
  }
}

export async function guardCategoryWrite(req) {
  let id = categoryId(req)
  if (!id) {
    const lineId = req.params.at(-1)?.ZeileId ?? req.data.ZeileId
    if (lineId && req.event !== 'CREATE') {
      const line = await cds.db.run(cds.ql.SELECT.one.from('demo.Aktionszeile').columns('KategorieId').where({ ZeileId: lineId }))
      id = line?.KategorieId
    }
  }
  const affected = new Set([id, req.data.KategorieId].filter(Boolean))
  for (const category of affected) {
    const lock = getLock(category)
    if ((lock || token(req)) && !ownsLock(req, lock))
      return rejectLocked(req, lock)
  }
  for (const category of affected) {
    activeWrites.set(category, (activeWrites.get(category) ?? 0) + 1)
    req.on('done', () => {
      const remaining = activeWrites.get(category) - 1
      if (remaining > 0)
        activeWrites.set(category, remaining)
      else
        activeWrites.delete(category)
    })
  }
}
