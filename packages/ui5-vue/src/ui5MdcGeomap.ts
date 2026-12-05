export interface Ui5MdcGeomapProperty {
  key: string
  path: string
  label: string
  role: 'id' | 'label' | 'latitude' | 'longitude'
}

export interface Ui5MdcGeomapItem {
  propertyKey: string
  label?: string
}

export type Ui5MdcGeomapRow = Readonly<Record<string, unknown>>
export type Ui5MdcGeomapCoordinate = readonly [longitude: number, latitude: number]

export interface Ui5MdcGeomapLocation {
  id: string
  label: string
  latitude: number
  longitude: number
  row: Ui5MdcGeomapRow
}

export interface Ui5MdcGeomapDelegate {
  fetchProperties: (signal: AbortSignal) => readonly Ui5MdcGeomapProperty[] | Promise<readonly Ui5MdcGeomapProperty[]>
  fetchRows: (request: { properties: readonly Ui5MdcGeomapProperty[], signal: AbortSignal }) => readonly Ui5MdcGeomapRow[] | Promise<readonly Ui5MdcGeomapRow[]>
}

function readValue(row: Ui5MdcGeomapRow, path: string) {
  return path.split('/').reduce<unknown>((value, key) => value && typeof value === 'object' && Object.hasOwn(value, key) ? (value as Ui5MdcGeomapRow)[key] : undefined, row)
}

function numeric(value: unknown) {
  return typeof value === 'number' || (typeof value === 'string' && value.trim()) ? Number(value) : Number.NaN
}

export function ui5GeomapLocations(rows: readonly Ui5MdcGeomapRow[], properties: readonly Ui5MdcGeomapProperty[], items?: readonly Ui5MdcGeomapItem[]): Ui5MdcGeomapLocation[] {
  const fields = items?.length
    ? items.flatMap((item) => {
        const property = properties.find(entry => entry.key === item.propertyKey)
        return property ? [{ ...property, label: item.label ?? property.label }] : []
      })
    : properties
  const id = fields.find(field => field.role === 'id')
  const label = fields.find(field => field.role === 'label')
  const latitude = fields.find(field => field.role === 'latitude')
  const longitude = fields.find(field => field.role === 'longitude')
  if (!latitude || !longitude)
    return []
  const seen = new Set<string>()
  return rows.flatMap((row) => {
    const lat = numeric(readValue(row, latitude.path))
    const lon = numeric(readValue(row, longitude.path))
    if (!Number.isFinite(lat) || Math.abs(lat) > 90 || !Number.isFinite(lon) || Math.abs(lon) > 180)
      return []
    const key = String((id && readValue(row, id.path)) ?? `${lat},${lon}`)
    if (seen.has(key))
      return []
    seen.add(key)
    return [{ id: key, label: String((label && readValue(row, label.path)) ?? key), latitude: lat, longitude: lon, row }]
  })
}
