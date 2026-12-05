import cds from '@sap/cds'

const productCount = 100_000
const batchSize = 2_000
const departments = ['Audio', 'Computing', 'Home', 'Mobile', 'Office', 'Photography', 'Tools', 'Video']
const brands = ['Acme', 'Atlas', 'Meridian', 'Northwind', 'Orbit', 'Vertex']
const countries = ['CH', 'DE', 'FR', 'GB', 'IT', 'JP', 'NL', 'US']
const categories = Array.from({ length: 128 }, (_, index) => {
  const department = departments[index % departments.length]
  return { ID: index + 1, Name: `${department} ${Math.floor(index / departments.length) + 1}`, Department: department }
})

function product(id) {
  const category = categories[(id - 1) % categories.length]
  const brand = brands[(id * 7) % brands.length]
  const sku = String(id).padStart(6, '0')
  const price = ((id * 137) % 250_000 + 499) / 100
  const stock = (id * 19) % 500
  const monthAndDay = `${String(id % 12 + 1).padStart(2, '0')}-${String(id % 28 + 1).padStart(2, '0')}`
  return {
    ID: id,
    SKU: `PRD-${sku}`,
    Name: `${brand} ${category.Department} Product ${sku}`,
    CategoryID: category.ID,
    Brand: brand,
    Manufacturer: `${brand} Manufacturing`,
    Supplier: `Supplier ${id % 41 + 1}`,
    Price: price,
    Cost: Math.round(price * 65) / 100,
    Currency: 'CHF',
    Stock: stock,
    ReservedStock: Math.min(stock, id % 25),
    ReorderPoint: id % 50 + 10,
    Warehouse: `Warehouse ${id % 12 + 1}`,
    Country: countries[Math.floor(id / 13) % countries.length],
    Available: stock > 0 && id % 17 !== 0,
    Status: id % 17 === 0 ? 'Discontinued' : stock === 0 ? 'Out of stock' : 'Active',
    Rating: (20 + id % 31) / 10,
    ReviewCount: id * 11 % 2500,
    WeightGrams: 35 + id * 53 % 25000,
    WarrantyMonths: [12, 24, 36][id % 3],
    LeadTimeDays: id % 28 + 1,
    ReleaseDate: `${2020 + id % 6}-${monthAndDay}`,
    LastRestocked: `2026-${monthAndDay}`,
    Description: `${category.Department} catalog item ${sku} for the DataTable benchmark.`,
  }
}

export default class CatalogBenchmarkService extends cds.ApplicationService {
  async init() {
    const { Categories, Products } = cds.entities('benchmark')
    await cds.db.tx(async (tx) => {
      await tx.run(cds.ql.INSERT.into(Categories).entries(categories))
      for (let start = 1; start <= productCount; start += batchSize) {
        const count = Math.min(batchSize, productCount - start + 1)
        await tx.run(cds.ql.INSERT.into(Products).entries(Array.from({ length: count }, (_, index) => product(start + index))))
      }
    })
    return super.init()
  }
}
