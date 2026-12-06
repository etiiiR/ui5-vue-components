import type { ODataEntity, ODataModel } from '@ui5-vue/odata/model'
import type { ODataV2Model } from '@ui5-vue/odata/v2'
import type { ODataV4Model } from '@ui5-vue/odata/v4'
import type { Ui5DataTableODataSections, Ui5DataTableSection } from '../ui5DataTable'
import { readUi5DataTableCollection } from './readUi5DataTableCollection'

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : undefined
}

function text(value: unknown): string | undefined {
  return typeof value === 'string' && value.trim() ? value : typeof value === 'number' ? String(value) : undefined
}

async function readV4SectionMetadata(model: ODataV4Model, path: string) {
  const meta = model.getMetaModel()
  const metaPath = meta.getMetaPath(path)
  const source = await meta.requestObject<Record<string, unknown>>(metaPath)
  if (source?.$kind !== 'EntitySet' || typeof source.$Type !== 'string')
    throw new TypeError(`No OData V4 entity set found at "${path}".`)

  const navigations = new Map<string, string>()
  const seen = new Set<string>()
  let type: string | undefined = source.$Type
  while (type && !seen.has(type)) {
    seen.add(type)
    const metadata: Record<string, unknown> | undefined = await meta.requestObject<Record<string, unknown>>(`/${type}`)
    for (const [name, value] of Object.entries(metadata ?? {})) {
      const navigation = asRecord(value)
      if (navigation?.$kind === 'NavigationProperty' && navigation.$Collection === true && !navigations.has(name)) {
        const annotations = meta.getObjectIfLoaded<Record<string, unknown>>(`${metaPath}/${name}@`)
        navigations.set(name, text(annotations?.['@com.sap.vocabularies.Common.v1.Label']) ?? name)
      }
    }
    const baseType: unknown = metadata?.$BaseType
    type = typeof baseType === 'string' ? baseType : undefined
  }

  return {
    navigations,
    entityPath: async (entity: ODataEntity) => {
      const key = await model.requestKeyPredicate(metaPath, entity)
      if (!key)
        throw new Error(`A parent entity from "${path}" is missing its OData key.`)
      return `${path}${key}`
    },
  }
}

async function readV2SectionMetadata(model: ODataV2Model, path: string) {
  const meta = model.getMetaModel()
  await meta.loaded()
  const entityType = meta.getMetaContext(path)?.getObject<Record<string, unknown>>()
  if (!entityType)
    throw new TypeError(`No OData V2 entity set found at "${path}".`)

  const navigations = new Map<string, string>()
  const seen = new Set<Record<string, unknown>>()
  let metadata: Record<string, unknown> | null | undefined = entityType
  while (metadata && !seen.has(metadata)) {
    seen.add(metadata)
    for (const value of Array.isArray(metadata.navigationProperty) ? metadata.navigationProperty : []) {
      const navigation = asRecord(value)
      const name = navigation?.name
      if (typeof name === 'string' && !navigations.has(name) && meta.getODataAssociationEnd(entityType, name)?.multiplicity === '*')
        navigations.set(name, text(navigation?.['sap:label']) ?? name)
    }
    metadata = typeof metadata.baseType === 'string' ? meta.getODataEntityType(metadata.baseType) : undefined
  }
  return { navigations, entityPath: (entity: ODataEntity) => model.createKey(path, entity) }
}

export async function loadUi5DataTableODataSections(model: ODataModel, source: Ui5DataTableODataSections, signal: AbortSignal): Promise<Ui5DataTableSection[]> {
  const path = source.path.replace(/\/$/, '')
  if (!/^\/[A-Z_][\w.]*$/i.test(path))
    throw new TypeError('The OData section source requires an absolute parent entity set path.')

  const { navigations, entityPath } = model.version === '4.0'
    ? await readV4SectionMetadata(model as ODataV4Model, path)
    : await readV2SectionMetadata(model as ODataV2Model, path)
  const names = source.navigationProperties ? [...new Set(source.navigationProperties)] : [...navigations.keys()]
  if (!names.length || names.some(name => !navigations.has(name)))
    throw new TypeError(`Select a to-many navigation property on "${path}" to build sections.`)
  signal.throwIfAborted()
  const entities = await readUi5DataTableCollection(model, path, signal)
  return Promise.all(entities.map(async (entity) => {
    signal.throwIfAborted()
    const key = await entityPath(entity)
    const title = (source.titleProperty ? text(entity[source.titleProperty]) : text(entity.Title) ?? text(entity.Name)) ?? key
    const subtitle = source.subtitleProperty ? text(entity[source.subtitleProperty]) : undefined
    const section = { key, title, subtitle, entity }
    if (names.length === 1)
      return { ...section, odataPath: `${key}/${names[0]}` }
    return {
      ...section,
      children: names.map(name => ({
        key: `${key}/${name}`,
        title: navigations.get(name)!,
        entity,
        odataPath: `${key}/${name}`,
      })),
    }
  }))
}
