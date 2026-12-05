using benchmark from '../db/catalog-benchmark';

@protocol: 'odata-v4'
@path: '/catalog-benchmark'
service CatalogBenchmarkService {
  @readonly @cds.query.limit: { default: 50, max: 500 }
  entity Products as projection on benchmark.Products;

  @readonly @cds.query.limit: { default: 50, max: 100 }
  entity Categories as projection on benchmark.Categories;
}

annotate CatalogBenchmarkService.Products with @UI.LineItem: [
  { Value: ID, Label: 'Product ID' }, { Value: Name, Label: 'Product' }, { Value: SKU },
  { Value: CategoryID }, { Value: Brand }, { Value: Price }, { Value: Stock }, { Value: Available },
  { Value: Manufacturer }, { Value: Supplier }, { Value: Cost }, { Value: Currency },
  { Value: ReservedStock }, { Value: ReorderPoint }, { Value: Warehouse }, { Value: Country },
  { Value: Status }, { Value: Rating }, { Value: ReviewCount }, { Value: WeightGrams },
  { Value: WarrantyMonths }, { Value: LeadTimeDays }, { Value: ReleaseDate },
  { Value: LastRestocked }, { Value: Description }
];

annotate CatalogBenchmarkService.Products with {
  CategoryID @Common.Label: 'Category' @Common.ValueList: {
    Label: 'Product Categories', CollectionPath: 'Categories',
    Parameters: [
      { $Type: 'Common.ValueListParameterInOut', LocalDataProperty: CategoryID, ValueListProperty: 'ID' },
      { $Type: 'Common.ValueListParameterDisplayOnly', ValueListProperty: 'Name' },
      { $Type: 'Common.ValueListParameterDisplayOnly', ValueListProperty: 'Department' }
    ]
  };
  ReservedStock  @Common.Label: 'Reserved Stock';
  ReorderPoint   @Common.Label: 'Reorder Point';
  ReviewCount    @Common.Label: 'Reviews';
  WeightGrams    @Common.Label: 'Weight (g)';
  WarrantyMonths @Common.Label: 'Warranty (months)';
  LeadTimeDays   @Common.Label: 'Lead Time (days)';
  ReleaseDate    @Common.Label: 'Release Date';
  LastRestocked  @Common.Label: 'Last Restocked';
};

annotate CatalogBenchmarkService.Categories with {
  ID         @Common.Label: 'Category ID';
  Name       @Common.Label: 'Category Name';
  Department @Common.Label: 'Department';
};
