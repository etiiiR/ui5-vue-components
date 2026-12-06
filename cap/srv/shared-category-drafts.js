import cds from '@sap/cds'

const demoUsers = new Set(['alice', 'bob'])
const invitations = new Map()
const sharedEvents = new Set(['READ', 'PATCH', 'UPDATE', 'draftPrepare', 'draftActivate'])

async function draftId(root, category) {
  const row = await cds.db.run(cds.ql.SELECT.one.from(root.drafts)
    .columns('DraftAdministrativeData_DraftUUID')
    .where({ KategorieId: category }))
  return row?.DraftAdministrativeData_DraftUUID
}

async function currentInvitation(root, category) {
  const invitation = invitations.get(category)
  if (invitation && invitation.draft === await draftId(root, category))
    return invitation
  if (invitations.get(category) === invitation)
    invitations.delete(category)
}

export function registerSharedCategoryDrafts(service, root) {
  service.on('ShareDraft', root.drafts, async (req) => {
    const category = req.params[0]?.KategorieId
    const { Users, ShareAll, IsDeltaUpdate } = req.data
    const caller = req.user.id
    if (req.headers['x-demo-collaboration'] !== 'true')
      return req.reject(403, 'Select Collaborative draft mode to invite another user.')
    if (!demoUsers.has(caller) || !category || ShareAll || !IsDeltaUpdate || !Array.isArray(Users)
      || Users.length !== 1 || Users[0].UserID === caller || !demoUsers.has(Users[0].UserID)
      || Users[0].UserAccessRole !== 'O') {
      return req.reject(400, 'Invite the other demo user as an editor.')
    }
    const draft = await draftId(root, category)
    req.on('succeeded', () => invitations.set(category, { draft, owner: caller, guest: Users[0].UserID }))
  })

  service.on('SharedDraftAccess', root, async (req) => {
    if (req.headers['x-demo-collaboration'] !== 'true')
      return ''
    const category = req.params[0]?.KategorieId
    const invitation = await currentInvitation(root, category)
    if (invitation?.owner === req.user.id)
      return 'owner'
    if (invitation?.guest === req.user.id)
      return 'guest'
    return ''
  })

  const handle = service.handle
  service.handle = async function (req) {
    const verb = req.query?.SELECT ?? req.query?.UPDATE
    const ref = verb?.from?.ref ?? verb?.entity?.ref
    const [binding, navigation] = req.params ?? []
    const rootName = ref?.[0]?.id ?? ref?.[0]
    const navigationName = ref?.[1]?.id ?? ref?.[1]
    const category = binding?.KategorieId

    // Delegate only this category's draft document and its line-item navigation.
    // Other operations, including inviting and discarding, use the caller's identity.
    if (req.headers['x-demo-collaboration'] !== 'true' || !sharedEvents.has(req.event)
      || !category || binding.IsActiveEntity !== false
      || ![root.name, root.drafts.name].includes(rootName)
      || (ref.length !== 1 && !(ref.length === 2 && navigationName === '_Aktionszeilen'))
      || (navigation?.IsActiveEntity === true)
      || req.http?.req?.path?.endsWith('/$batch') || req.http?.req?._subrequest || req._?.req?._subrequest) {
      return handle.call(this, req)
    }

    const invitation = await currentInvitation(root, category)
    if (invitation?.guest !== req.user.id)
      return handle.call(this, req)

    // CAP's draft runtime expects a single owner. Use the authorized draft
    // owner's identity for this request only, without elevating service roles.
    const context = cds.context
    const actor = req.user
    const contextUser = context.user
    const owner = new cds.User({ id: invitation.owner, roles: ['authenticated-user'] })
    context.user = req.user = owner
    try {
      return await handle.call(this, req)
    }
    finally {
      req.user = actor
      context.user = contextUser
    }
  }
}
