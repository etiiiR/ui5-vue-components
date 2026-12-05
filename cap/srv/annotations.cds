using PlanningService as service from './planning-service';

/*
 * Metadata a RAP service binding publishes in $metadata: Capabilities
 * restrictions (sort, filter, search, CRUD), Common labels/text/value help and
 * UI.LineItem / SelectionFields / HeaderInfo.
 */

annotate service.Kategorien with @(
  Common.Label       : 'Kategorie',
  Common.SemanticKey : [KategorieId],

  Capabilities.InsertRestrictions : { Insertable : true },
  Capabilities.UpdateRestrictions : { Updatable  : true },
  Capabilities.DeleteRestrictions : { Deletable  : true },
  Capabilities.CountRestrictions  : { Countable  : true },
  Capabilities.TopSupported       : true,
  Capabilities.SkipSupported      : true,
  Capabilities.SearchRestrictions : { Searchable : true },
  Capabilities.SortRestrictions   : {
    Sortable              : true,
    NonSortableProperties : [ParentId, CreatedBy, LastChangedBy]
  },
  Capabilities.FilterRestrictions : {
    Filterable              : true,
    NonFilterableProperties : [CreatedBy, LastChangedBy]
  },
  Capabilities.ExpandRestrictions : { Expandable : true },

  UI.HeaderInfo : {
    TypeName       : 'Kategorie',
    TypeNamePlural : 'Kategorien',
    Title          : { Value : Bezeichnung },
    Description    : { Value : KategorieId }
  },
  UI.SelectionFields : [Bezeichnung, Tiefe, HatKinder, GueltigAb],
  UI.Chart : {
    Title: 'Categories by level',
    ChartType: #Bar,
    Dimensions: [Tiefe],
    DynamicMeasures: ['@Analytics.AggregatedProperty#CategoryCount']
  },
  Analytics.AggregatedProperty #CategoryCount : {
    Name: 'CategoryCount',
    AggregationMethod: 'countdistinct',
    AggregatableProperty: KategorieId
  },
  UI.PresentationVariant #Alphabetical : {
    Visualizations : ['@UI.LineItem'],
    SortOrder      : [{ Property : Bezeichnung }]
  },
  UI.LineItem : [
    { $Type : 'UI.DataField', Value : KategorieId,   ![@UI.Importance] : #Low },
    { $Type : 'UI.DataField', Value : Bezeichnung,   ![@UI.Importance] : #High },
    { $Type : 'UI.DataField', Value : ParentId,      ![@UI.Importance] : #Medium },
    { $Type : 'UI.DataField', Value : Tiefe,         ![@UI.Importance] : #Medium },
    { $Type : 'UI.DataField', Value : HatKinder,     ![@UI.Importance] : #Medium },
    { $Type : 'UI.DataField', Value : Sortierung,    ![@UI.Importance] : #Low },
    { $Type : 'UI.DataField', Value : GueltigAb,     ![@UI.Importance] : #Low },
    { $Type : 'UI.DataField', Value : LastChangedAt, ![@UI.Importance] : #Low }
  ],
  UI.Facets : [
    { $Type : 'UI.CollectionFacet', ID : 'General', Label : 'Allgemein', Facets : [
      { $Type : 'UI.ReferenceFacet', ID : 'Identification', Label : 'Kategoriedaten', Target : '@UI.Identification' },
      { $Type : 'UI.ReferenceFacet', ID : 'Hierarchy', Label : 'Hierarchie', Target : '@UI.FieldGroup#Hierarchy' }
    ] },
    { $Type : 'UI.ReferenceFacet', ID : 'ActionLines', Label : 'Aktionszeilen', Target : '_Aktionszeilen/@UI.LineItem' }
  ],
  UI.HeaderFacets : [
    { $Type : 'UI.ReferenceFacet', ID : 'Summary', Label : 'Status', Target : '@UI.FieldGroup#Hierarchy' }
  ],
  UI.FieldGroup #Hierarchy : { Data : [
    { $Type : 'UI.DataField', Value : Tiefe },
    { $Type : 'UI.DataField', Value : HatKinder }
  ] },
  UI.Identification : [
    { $Type : 'UI.DataField', Value : Bezeichnung },
    { $Type : 'UI.DataField', Value : ParentId },
    { $Type : 'UI.DataField', Value : Sortierung },
    { $Type : 'UI.DataField', Value : GueltigAb }
  ]
);

annotate service.Kategorien with {
  KategorieId   @Common.Label : 'Kategorie-ID'       @Core.Computed;
  Bezeichnung   @Common.Label : 'Bezeichnung'        @Common.FieldControl : #Mandatory;
  ParentId      @Common.Label : 'Übergeordnete Kategorie'
                @Common.Text : _Parent.Bezeichnung
                @Common.Text.@UI.TextArrangement : #TextFirst
                @Common.ValueList : {
                  $Type          : 'Common.ValueListType',
                  CollectionPath : 'Kategorien',
                  Label          : 'Kategorien',
                  Parameters     : [
                    { $Type : 'Common.ValueListParameterInOut',      LocalDataProperty : ParentId, ValueListProperty : 'KategorieId' },
                    { $Type : 'Common.ValueListParameterDisplayOnly', ValueListProperty : 'Bezeichnung' }
                  ]
                };
  Tiefe         @Common.Label : 'Tiefe'              @Common.FieldControl : #ReadOnly @Core.Computed;
  HatKinder     @Common.Label : 'Hat Unterkategorien' @Common.FieldControl : #ReadOnly @Core.Computed;
  Sortierung    @Common.Label : 'Sortierung';
  GueltigAb     @Common.Label : 'Gültig ab';
  CreatedAt     @Common.Label : 'Erstellt am'        @Core.Computed;
  CreatedBy     @Common.Label : 'Erstellt von'       @Core.Computed;
  LastChangedAt @Common.Label : 'Geändert am'        @Core.Computed;
  LastChangedBy @Common.Label : 'Geändert von'       @Core.Computed;
};

annotate service.Aktionszeilen with @(
  Common.Label       : 'Aktionszeile',
  Common.SemanticKey : [ZeileId],

  Capabilities.InsertRestrictions : { Insertable : true },
  Capabilities.UpdateRestrictions : { Updatable  : true },
  Capabilities.DeleteRestrictions : { Deletable  : true },
  Capabilities.CountRestrictions  : { Countable  : true },
  Capabilities.TopSupported       : true,
  Capabilities.SkipSupported      : true,
  Capabilities.SearchRestrictions : { Searchable : true },
  Capabilities.SortRestrictions   : {
    Sortable              : true,
    NonSortableProperties : [CreatedBy, LastChangedBy]
  },
  Capabilities.FilterRestrictions : {
    Filterable              : true,
    NonFilterableProperties : [CreatedBy, LastChangedBy]
  },

  UI.HeaderInfo : {
    TypeName       : 'Aktionszeile',
    TypeNamePlural : 'Aktionszeilen',
    Title          : { Value : Bezeichnung },
    Description    : { Value : ZeileId }
  },
  UI.SelectionFields : [Bezeichnung, KategorieId],
  UI.LineItem : [
    { $Type : 'UI.DataField', Value : ZeileId,     ![@UI.Importance] : #Low },
    { $Type : 'UI.DataField', Value : Bezeichnung, ![@UI.Importance] : #High },
    { $Type : 'UI.DataField', Value : KategorieId, ![@UI.Importance] : #Medium }
  ]
);

annotate service.Aktionszeilen with {
  ZeileId       @Common.Label : 'Zeilen-ID'          @Core.Computed;
  KategorieId   @Common.Label : 'Kategorie'
                @Common.Text : _Kategorie.Bezeichnung
                @Common.Text.@UI.TextArrangement : #TextFirst;
  Bezeichnung   @Common.Label : 'Bezeichnung'        @Common.FieldControl : #Mandatory;
  CreatedAt     @Common.Label : 'Erstellt am'        @Core.Computed;
  CreatedBy     @Common.Label : 'Erstellt von'       @Core.Computed;
  LastChangedAt @Common.Label : 'Geändert am'        @Core.Computed;
  LastChangedBy @Common.Label : 'Geändert von'       @Core.Computed;
};

/*
 * OData V2 (sap:*) attributes. RAP V2 service bindings publish the same
 * restrictions as sap:sortable / sap:filterable / sap:updatable / sap:label
 * attributes, which CAP only emits from explicit @sap.* annotations. They are
 * ignored by the V4 protocol, where the Capabilities annotations apply.
 */
annotate service.Kategorien with {
  KategorieId   @sap.label : 'Kategorie-ID'            @sap.updatable : false;
  Bezeichnung   @sap.label : 'Bezeichnung';
  ParentId      @sap.label : 'Übergeordnete Kategorie' @sap.sortable : false;
  Tiefe         @sap.label : 'Tiefe'                   @sap.updatable : false;
  HatKinder     @sap.label : 'Hat Unterkategorien'     @sap.updatable : false;
  Sortierung    @sap.label : 'Sortierung';
  GueltigAb     @sap.label : 'Gültig ab';
  CreatedAt     @sap.label : 'Erstellt am'             @sap.updatable : false;
  CreatedBy     @sap.label : 'Erstellt von'            @sap.updatable : false @sap.sortable : false @sap.filterable : false;
  LastChangedAt @sap.label : 'Geändert am'             @sap.updatable : false;
  LastChangedBy @sap.label : 'Geändert von'            @sap.updatable : false @sap.sortable : false @sap.filterable : false;
};

annotate service.Aktionszeilen with {
  ZeileId       @sap.label : 'Zeilen-ID'               @sap.updatable : false;
  KategorieId   @sap.label : 'Kategorie';
  Bezeichnung   @sap.label : 'Bezeichnung';
  CreatedAt     @sap.label : 'Erstellt am'             @sap.updatable : false;
  CreatedBy     @sap.label : 'Erstellt von'            @sap.updatable : false @sap.sortable : false @sap.filterable : false;
  LastChangedAt @sap.label : 'Geändert am'             @sap.updatable : false;
  LastChangedBy @sap.label : 'Geändert von'            @sap.updatable : false @sap.sortable : false @sap.filterable : false;
};
