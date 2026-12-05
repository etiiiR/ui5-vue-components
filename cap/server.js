import { randomUUID } from 'node:crypto'
import cds from '@sap/cds'

/**
 * CSRF protection as an SAP Gateway / RAP service binding enforces it, so the
 * Vue OData models can be developed against CAP with their token handling on:
 *
 * - a request with `X-CSRF-Token: Fetch` is answered with a token header;
 * - a write (POST, PUT, PATCH, MERGE, DELETE) without that token gets
 *   `403 Forbidden` plus `X-CSRF-Token: Required`, which makes a client fetch
 *   a token and retry.
 *
 * CAP itself has no CSRF tokens (it relies on its auth strategy), and the token
 * here is one per process, which is enough for a local stand-in.
 */
const token = randomUUID()
const writeMethods = new Set(['POST', 'PUT', 'PATCH', 'MERGE', 'DELETE'])

cds.on('bootstrap', (app) => {
  app.use((req, res, next) => {
    const sent = req.get('x-csrf-token')
    if (sent?.toLowerCase() === 'fetch')
      res.set('x-csrf-token', token)
    if (writeMethods.has(req.method) && sent !== token) {
      res.set('x-csrf-token', 'Required')
      res.status(403).json({ error: { code: 'CSRF_TOKEN_REQUIRED', message: 'CSRF token validation failed' } })
      return
    }
    next()
  })
})
