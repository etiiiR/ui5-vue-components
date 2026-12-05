import { createODataV4Model } from '@ui5-vue/odata/v4'

export interface SampleOrder {
  'ID': number
  'Note': string
  'Priority': string
  '@odata.etag': string
}

export const orderPath = '/Orders(1)'

export function createODataConflictSample() {
  let revision = 1
  let order: SampleOrder = {
    'ID': 1,
    'Note': 'Inspect packaging',
    'Priority': 'Normal',
    '@odata.etag': 'W/"1"',
  }
  const model = createODataV4Model({
    serviceUrl: 'https://storybook.example.test/odata/',
    groupId: '$direct',
    csrfToken: 'storybook-token',
    fetch: async (resource, request) => {
      if (!String(resource).endsWith(orderPath))
        return Response.json({ error: { message: 'Unknown sample resource.' } }, { status: 404 })
      if (!request?.method || request.method === 'GET')
        return Response.json(order)
      if (request.method !== 'PATCH' || typeof request.body !== 'string')
        return Response.json({ error: { message: 'The sample only supports GET and PATCH.' } }, { status: 405 })

      const ifMatch = new Headers(request.headers).get('If-Match')
      if (ifMatch !== order['@odata.etag']) {
        return Response.json({
          error: { code: 'ETAG_MISMATCH', message: 'Another editor saved this order first.' },
        }, { status: 412, statusText: 'Precondition Failed' })
      }

      const delta = JSON.parse(request.body) as Partial<Pick<SampleOrder, 'Note' | 'Priority'>>
      order = { ...order, ...delta, '@odata.etag': `W/"${++revision}"` }
      return new Response(null, { status: 204, headers: { ETag: order['@odata.etag'] } })
    },
  })
  return model
}
