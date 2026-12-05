import type { ODataContext, ODataEntity, ODataModel } from '@ui5-vue/odata'
import { ODataRequestError } from '@ui5-vue/odata'

/**
 * Typed access to the planning service's `Kategorien` entity set (served by the local CAP demo). It keeps the
 * OData V2 and V4 wire differences (date encoding, ETag location, error
 * payloads) out of the UI.
 */

export const KATEGORIEN_ENTITY_SET = 'Kategorien'

/** Fields a user may edit. `GueltigAb` is an ISO calendar date (`YYYY-MM-DD`) or `null`. */
export interface KategorieInput {
  Bezeichnung: string
  ParentId: string | null
  Sortierung: number
  GueltigAb: string | null
}

/** A `Kategorien` row as read from either protocol. */
export interface Kategorie extends ODataEntity {
  KategorieId: string
  Bezeichnung: string
  ParentId: string | null
  Tiefe: number
  HatKinder: boolean
  Sortierung: number
  GueltigAb: string | null
}

export interface ServiceMessage {
  message: string
  /** Property the backend attached the message to (for example `ParentId`). */
  target?: string
  code?: string
}

const odataV2Date = /^\/Date\((-?\d+)(?:[+-]\d+)?\)\/$/
const isoDate = /^\d{4}-\d{2}-\d{2}$/
const isoDateTime = /^\d{4}-\d{2}-\d{2}T/

function parseODataDate(value: unknown): Date | undefined {
  const date = value instanceof Date
    ? value
    : typeof value === 'string' && odataV2Date.test(value)
      ? new Date(Number(odataV2Date.exec(value)![1]))
      : typeof value === 'string' && isoDate.test(value)
        ? new Date(`${value}T00:00:00Z`)
        : typeof value === 'string' && isoDateTime.test(value)
          ? new Date(value)
          : undefined
  return date && !Number.isNaN(date.getTime()) ? date : undefined
}

/** `YYYY-MM-DD` for an OData V2 `/Date(ms)/`, a V4 `Edm.Date`, or a `Date`; otherwise an empty string. */
export function toIsoDate(value: unknown): string {
  return parseODataDate(value)?.toISOString().slice(0, 10) ?? ''
}

/** `YYYY-MM-DD HH:mm` (UTC) for a V2 or V4 timestamp; otherwise an empty string. */
export function toDisplayDateTime(value: unknown): string {
  const iso = parseODataDate(value)?.toISOString()
  return iso ? `${iso.slice(0, 10)} ${iso.slice(11, 16)}` : ''
}

function readEtag(row: ODataEntity | undefined): string | undefined {
  const v4 = row?.['@odata.etag']
  const v2 = (row?.__metadata as { etag?: unknown } | undefined)?.etag
  return typeof v4 === 'string' ? v4 : typeof v2 === 'string' ? v2 : undefined
}

/** Message and target of a failed request; a backend message wins over the generic HTTP text. */
export function describeServiceError(error: unknown): ServiceMessage {
  if (error instanceof ODataRequestError) {
    const body = (error.payload as { error?: { message?: unknown, code?: unknown, target?: unknown } } | undefined)?.error
    // V4 carries a string; V2 carries `{ lang, value }`.
    const message = typeof body?.message === 'string'
      ? body.message
      : typeof (body?.message as { value?: unknown } | undefined)?.value === 'string'
        ? (body!.message as { value: string }).value
        : undefined
    return {
      message: message ?? `${error.status} ${error.statusText}`.trim(),
      target: typeof body?.target === 'string' ? body.target : undefined,
      code: typeof body?.code === 'string' ? body.code : undefined,
    }
  }
  return { message: error instanceof Error ? error.message : String(error) }
}

export function createKategorienService(model: ODataModel) {
  const isV2 = model.version === '2.0'

  function toWire(input: Partial<KategorieInput>): Record<string, unknown> {
    const { GueltigAb, ...rest } = input
    return {
      ...rest,
      ...(GueltigAb === undefined
        ? {}
        : { GueltigAb: GueltigAb && isV2 ? `/Date(${Date.parse(`${GueltigAb}T00:00:00Z`)})/` : GueltigAb || null }),
    }
  }

  return {
    entitySet: KATEGORIEN_ENTITY_SET,
    /** The row's current ETag, sent as `If-Match` so concurrent changes are detected. */
    etagOf: (context: ODataContext | undefined) => readEtag(context?.getObject()),

    async create(input: KategorieInput): Promise<void> {
      await model.create(KATEGORIEN_ENTITY_SET, toWire(input))
    },

    async update(context: ODataContext, input: Partial<KategorieInput>): Promise<void> {
      await model.update(context.path, toWire(input), { etag: readEtag(context.getObject()) })
    },

    async remove(context: ODataContext): Promise<void> {
      await model.delete(context.path, { etag: readEtag(context.getObject()) })
    },
  }
}

export type KategorienService = ReturnType<typeof createKategorienService>
