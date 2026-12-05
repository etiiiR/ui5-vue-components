import process from 'node:process'

process.env.UI5_PIXEL_CONTROL = 'generic-tag'
await import('./test-formatted-text-pixels.mjs')
