using { PlanningService } from './planning-service';

@protocol: 'odata-v4'
@path: '/metadata-drafts'
@requires: 'authenticated-user'
service MetadataDraftService {
  @odata.draft.enabled
  entity Kategorien as projection on PlanningService.Kategorien;

  entity Aktionszeilen as projection on PlanningService.Aktionszeilen;
}

annotate MetadataDraftService.Kategorien with @Common.SideEffects #NormalizeDescription: {
  SourceProperties: [Bezeichnung],
  TargetProperties: [Bezeichnung],
};
