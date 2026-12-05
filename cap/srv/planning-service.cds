using demo from '../db/schema';

/**
 * Local planning demo, available over OData V4 and V2.
 */
@protocol: [
  { kind: 'odata-v4', path: '/planning' },
  { kind: 'odata-v2', path: '/planning-v2' }
]
service PlanningService {
  entity Kategorien   as projection on demo.Kategorie;

  entity Aktionszeilen as projection on demo.Aktionszeile;

  @readonly
  @cds.redirection.target: false
  @Capabilities.FilterRestrictions.RequiredProperties: [Tiefe]
  @UI.SelectionFields: [Bezeichnung]
  @UI.LineItem: [{ Value: Bezeichnung }, { Value: Tiefe }, { Value: HatKinder }]
  @UI.SelectionVariant #LevelOne: {
    SelectOptions: [{ PropertyName: Tiefe, Ranges: [{ Sign: #I, Option: #EQ, Low: 1 }] }]
  }
  @UI.LineItem #LevelSummary: [{ Value: Bezeichnung, Label: 'Category name' }, { Value: Tiefe }]
  @UI.PresentationVariant #LevelSummary: {
    Visualizations: ['@UI.LineItem#LevelSummary'],
    SortOrder: [{ Property: Bezeichnung, Descending: true }]
  }
  @UI.SelectionPresentationVariant #LevelOneSorted: {
    SelectionVariant: ![@UI.SelectionVariant#LevelOne],
    PresentationVariant: ![@UI.PresentationVariant#LevelSummary]
  }
  entity CategoriesByLevel as projection on demo.Kategorie {
    key KategorieId,
    Bezeichnung,
    Tiefe,
    HatKinder
  };
}
