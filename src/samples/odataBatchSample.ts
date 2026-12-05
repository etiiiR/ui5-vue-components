import { createODataV4Model } from '@ui5-vue/odata/v4'

export interface SampleOrderLine {
  ID: number
  Quantity: number
  Note: string
}

interface BatchUpdate {
  contentId: string
  id: number
  delta: Partial<SampleOrderLine>
}

function readFixtureUpdates(body: string): BatchUpdate[] {
  // The sample only accepts one change set of PATCH requests for these two fixture rows.
  return body.split(/(?:^|\r\n)--changeset_[^\r\n]+\r\n/).flatMap((part) => {
    const match = /^Content-ID: ([\w.-]+)\r\n\r\nPATCH OrderLines\(([12])\) HTTP\/1\.1\r\n(?:[^\r\n]+\r\n)*\r\n(\{[^\r\n]+\})/m.exec(part)
    if (!match)
      return []
    return [{ contentId: match[1]!, id: Number(match[2]), delta: JSON.parse(match[3]!) as Partial<SampleOrderLine> }]
  })
}

function changeSetResponse(updates: BatchUpdate[], invalid?: BatchUpdate) {
  const responses = (invalid ? [invalid] : updates).flatMap(update => [
    '--changeset_fixture',
    'Content-Type: application/http',
    'Content-Transfer-Encoding: binary',
    `Content-ID: ${update.contentId}`,
    '',
    invalid ? 'HTTP/1.1 400 Bad Request' : 'HTTP/1.1 204 No Content',
    ...(invalid
      ? ['Content-Type: application/json', '', JSON.stringify({
          error: { code: 'INVALID_QUANTITY', message: 'Quantity must be at least 1.', target: 'Quantity' },
        })]
      : ['']),
    '',
  ])
  return new Response([
    '--batch_fixture',
    'Content-Type: multipart/mixed; boundary=changeset_fixture',
    '',
    ...responses,
    '--changeset_fixture--',
    '--batch_fixture--',
    '',
  ].join('\r\n'), { headers: { 'content-type': 'multipart/mixed; boundary=batch_fixture' } })
}

export function createODataBatchSample() {
  const rows: SampleOrderLine[] = [
    { ID: 1, Quantity: 3, Note: 'Loading dock' },
    { ID: 2, Quantity: 5, Note: 'Main reception' },
  ]
  return createODataV4Model({
    serviceUrl: 'https://storybook.example.test/odata/',
    groupId: '$direct',
    csrfToken: 'storybook-token',
    fetch: async (resource, request) => {
      const path = new URL(String(resource)).pathname
      if (path.endsWith('/OrderLines') && request?.method === 'GET')
        return Response.json({ value: rows })
      if (!path.endsWith('/$batch') || typeof request?.body !== 'string')
        return Response.json({ error: { message: 'Unknown batch sample request.' } }, { status: 404 })

      const updates = readFixtureUpdates(request.body)
      if (!updates.length)
        return Response.json({ error: { message: 'The sample expected a PATCH change set.' } }, { status: 400 })
      const invalid = updates.find(({ delta }) => delta.Quantity !== undefined && delta.Quantity < 1)
      if (!invalid) {
        for (const { id, delta } of updates) {
          const row = rows.find(line => line.ID === id)
          Object.assign(row!, delta)
        }
      }
      return changeSetResponse(updates, invalid)
    },
  })
}
