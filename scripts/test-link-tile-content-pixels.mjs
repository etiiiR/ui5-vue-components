import { Buffer } from 'node:buffer'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { ui5CdnOrigin } from './ui5-cdn-cache.mjs'

/* eslint unused-imports/no-unused-vars: off */
const require = createRequire(import.meta.url)
const CDP = require('chrome-remote-interface')
const pixelmatchModule = require('pixelmatch')

const pixelmatch = pixelmatchModule.default ?? pixelmatchModule
const { PNG } = require('pngjs')

const storybookUrl = process.env.UI5_STORYBOOK_URL || 'http://localhost:6006'
const viewport = { width: 756, height: 488, deviceScaleFactor: 1, mobile: false }
const edgePath = [
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(path => path && existsSync(path))
if (!edgePath)
  throw new Error('Microsoft Edge was not found.')

const html = `<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script>
<style>html,body{margin:0}body.sapUiBody{min-height:100vh}.tile{box-sizing:border-box;width:25rem;height:6rem;padding:1rem;border:1px solid var(--sapTile_BorderColor)}</style></head><body class="sapUiBody"><main id="mount"></main><script>
sap.ui.getCore().attachInit(function(){
  document.getElementById('mount').innerHTML='<div class="sapMGT sapMGTLinkTileContent tile"><span id="control"></span></div>';
  window.control=new sap.m.LinkTileContent({id:'sap-link-tile-content-reference',iconSrc:'sap-icon://world',linkText:'Explore products',linkHref:'#products'});
  window.control.getLinkTileContentInstance().placeAt('control');sap.ui.getCore().applyChanges();
  window.sapLinkTileReady=true;
});</script></body></html>`

async function waitFor(callback, description, timeout = 45_000) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    const result = await callback().catch(() => false)
    if (result)
      return result
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  throw new Error(`Timed out waiting for ${description}`)
}

async function evaluate(client, expression) {
  const result = await client.Runtime.evaluate({ expression, awaitPromise: true, returnByValue: true })
  if (result.exceptionDetails)
    throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text)
  return result.result.value
}

async function navigate(client, url) {
  await client.Page.navigate({ url })
  await waitFor(() => evaluate(client, 'document.readyState !== "loading"'), `page load ${url}`)
}

async function capture(client) {
  await evaluate(client, 'document.fonts ? document.fonts.ready : Promise.resolve()')
  await evaluate(client, 'new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve())))')
  const bounds = await evaluate(client, `(() => {const el=document.querySelector('.sapLTC');if(!el)throw Error('missing .sapLTC');const r=el.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height}})()`)
  if (!bounds.width || !bounds.height)
    throw new Error(`LinkTileContent has no rendered size: ${JSON.stringify(bounds)}`)
  const shot = await client.Page.captureScreenshot({ format: 'png', fromSurface: true, captureBeyondViewport: true, clip: { x: bounds.x, y: bounds.y, width: Math.ceil(bounds.width), height: Math.ceil(bounds.height), scale: 1 } })
  return { ...bounds, png: Buffer.from(shot.data, 'base64') }
}

const tempRoot = await mkdtemp(join(tmpdir(), 'ui5-link-tile-content-pixels-'))
const profileDir = join(tempRoot, 'edge-profile')
const referenceServer = createServer((request, response) => {
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
  response.end(html)
})
referenceServer.listen(0, '127.0.0.1')
await once(referenceServer, 'listening')
const referencePort = referenceServer.address().port
let edge
let client
let debuggingPort
try {
  edge = spawn(edgePath, ['--headless=new', '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1', `--user-data-dir=${profileDir}`, '--disable-extensions', '--no-first-run', '--no-default-browser-check', `--window-size=${viewport.width},${viewport.height}`, '--force-device-scale-factor=1', 'about:blank'], { stdio: 'ignore', windowsHide: true })
  const portFile = join(profileDir, 'DevToolsActivePort')
  debuggingPort = await waitFor(async () => {
    const port = Number((await readFile(portFile, 'utf8')).split(/\r?\n/, 1)[0])
    return Number.isInteger(port) && port > 0 ? port : false
  }, 'Edge debugging port')
  const target = await waitFor(async () => (await CDP.List({ port: debuggingPort })).find(item => item.type === 'page'), 'Edge page target')
  client = await CDP({ host: '127.0.0.1', port: debuggingPort, target: target.id })
  await Promise.all([client.Page.enable(), client.Runtime.enable()])
  await client.Page.setDeviceMetricsOverride(viewport)

  await navigate(client, `http://127.0.0.1:${referencePort}/`)
  await waitFor(() => evaluate(client, 'window.sapLinkTileReady === true'), 'SAPUI5 LinkTileContent reference and Horizon assets')
  await waitFor(() => evaluate(client, `([...document.fonts].some(face => face.family.replace(/["']/g, '') === '72' && face.status === 'loaded'))`), 'SAP Horizon text font')
  const references = new Map()
  for (const density of ['cozy', 'compact']) {
    await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');sap.ui.getCore().applyChanges()})()`)
    references.set(density, await capture(client))
  }

  for (const density of ['cozy', 'compact']) {
    await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-linktilecontent--basic&viewMode=story`)
    await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapLTC .sapMLnk"))'), 'Vue LinkTileContent Storybook story')
    await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
    const reference = references.get(density)
    const candidate = await capture(client)
    const ref = PNG.sync.read(reference.png)
    const actual = PNG.sync.read(candidate.png)
    const diff = ref.width === actual.width && ref.height === actual.height ? pixelmatch(ref.data, actual.data, undefined, ref.width, ref.height, { threshold: 0.05 }) : -1
    if (diff || reference.width !== candidate.width || reference.height !== candidate.height)
      throw new Error(`${density}: pixel diff ${diff}, SAP ${reference.width}x${reference.height}, Vue ${candidate.width}x${candidate.height}`)
    process.stdout.write(`PASS ${density}: exact LinkTileContent pixels and bounds ${reference.width}x${reference.height}\n`)
  }
}
finally {
  await client?.close().catch(() => {})
  referenceServer.close()
  if (edge && edge.exitCode == null) {
    const exited = once(edge, 'exit')
    edge.kill()
    await Promise.race([exited, new Promise(resolve => setTimeout(resolve, 5000))])
  }
  await rm(tempRoot, { recursive: true, force: true, maxRetries: 10, retryDelay: 250 })
}
