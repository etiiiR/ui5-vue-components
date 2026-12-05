namespace benchmark;

entity Categories {
  key ID         : Integer;
      Name       : String(60);
      Department : String(40);
}

entity Products {
  key ID             : Integer;
      SKU            : String(24);
      Name           : String(80);
      CategoryID     : Integer;
      Brand          : String(40);
      Manufacturer   : String(60);
      Supplier       : String(60);
      Price          : Decimal(12, 2);
      Cost           : Decimal(12, 2);
      Currency       : String(3);
      Stock          : Integer;
      ReservedStock  : Integer;
      ReorderPoint   : Integer;
      Warehouse      : String(30);
      Country        : String(2);
      Available      : Boolean;
      Status         : String(20);
      Rating         : Decimal(3, 1);
      ReviewCount    : Integer;
      WeightGrams    : Integer;
      WarrantyMonths : Integer;
      LeadTimeDays   : Integer;
      ReleaseDate    : Date;
      LastRestocked  : Date;
      Description    : String(160);
}
