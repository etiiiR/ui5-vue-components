using { PlanningService } from './planning-service';

@protocol: 'odata-v4'
@path: '/metadata-drafts'
@requires: 'authenticated-user'
service MetadataDraftService {
  type DraftShareUser {
    UserID         : String;
    UserAccessRole : String;
  }

  @odata.draft.enabled
  entity Kategorien as projection on PlanningService.Kategorien actions {
    action AcquireEditLock();
    action ReleaseEditLock();
    action ShareDraft(Users: many DraftShareUser, ShareAll: Boolean, IsDeltaUpdate: Boolean);
    function SharedDraftAccess() returns String;

  };

  entity Aktionszeilen as projection on PlanningService.Aktionszeilen;
}

annotate MetadataDraftService.Kategorien with @Common.DraftRoot.ShareAction: 'MetadataDraftService.ShareDraft';

annotate MetadataDraftService.Kategorien with @Common.SideEffects #NormalizeDescription: {
  SourceProperties: [Bezeichnung],
  TargetProperties: [Bezeichnung],
};
