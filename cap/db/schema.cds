namespace demo;

/** Self-referencing category tree shared by the V2 and V4 planning demo. */
entity Kategorie {
  key KategorieId   : UUID;
      Bezeichnung   : String(80) not null;
      ParentId      : UUID;
      Tiefe         : Integer not null default 0;
      HatKinder     : Boolean not null default false;
      Sortierung    : Integer not null default 0;
      GueltigAb     : Date;
      CreatedAt     : Timestamp @cds.on.insert: $now;
      CreatedBy     : String(255) @cds.on.insert: $user;
      LastChangedAt : Timestamp @odata.etag @cds.on.insert: $now @cds.on.update: $now;
      LastChangedBy : String(255) @cds.on.insert: $user @cds.on.update: $user;
      _Parent       : Association to Kategorie
                        on _Parent.KategorieId = ParentId;
      _Aktionszeilen : Composition of many Aktionszeile
                        on _Aktionszeilen.KategorieId = KategorieId;
}

/** Stand-in for the RAP child entity of a category. */
entity Aktionszeile {
  key ZeileId       : UUID;
      KategorieId   : UUID not null;
      Bezeichnung   : String(80) not null;
      CreatedAt     : Timestamp @cds.on.insert: $now;
      CreatedBy     : String(255) @cds.on.insert: $user;
      LastChangedAt : Timestamp @odata.etag @cds.on.insert: $now @cds.on.update: $now;
      LastChangedBy : String(255) @cds.on.insert: $user @cds.on.update: $user;
      _Kategorie    : Association to Kategorie
                        on _Kategorie.KategorieId = KategorieId;
}
