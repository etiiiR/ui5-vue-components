import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, resolve, sep } from 'node:path'
import process from 'node:process'
import { setTimeout as delay } from 'node:timers/promises'
import { ui5CdnOrigin } from './ui5-cdn-cache.mjs'

const require = createRequire(import.meta.url)
const CDP = require('chrome-remote-interface')
const pixelmatchModule = require('pixelmatch')

const pixelmatch = pixelmatchModule.default ?? pixelmatchModule
const { PNG } = require('pngjs')

const viewport = { width: 756, height: 488, deviceScaleFactor: 1, mobile: false }
const storybookUrl = process.env.UI5_STORYBOOK_URL || 'http://127.0.0.1:6018'
const edgePath = [
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(path => path && existsSync(path))
assert.ok(edgePath, 'Microsoft Edge was found')

const states = [
  { name: 'default', args: { value: 3.5 }, story: 'default' },
  { name: 'empty', args: { value: 0 }, story: 'empty' },
  { name: 'full', args: { value: 4, visualMode: 'Full' }, story: 'full' },
  { name: 'display-only', args: { value: 3.5, displayOnly: true }, story: 'display-only' },
  { name: 'disabled', args: { value: 3.5, enabled: false }, story: 'disabled' },
  { name: 'read-only', args: { value: 3.5, editable: false }, story: 'read-only' },
  { name: 'focused', args: { value: 3.5 }, story: 'focused', focused: true },
  { name: 'custom-size', args: { value: 4, iconSize: '2rem' }, story: 'custom-size' },
]

const referenceHtml = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script>
<style>html,body{margin:0}.sapUiBody{min-height:100vh}</style></head><body class="sapUiBody"><main id="mount"></main><script>
sap.ui.getCore().attachInit(function(){window.ratingReferenceReady=true;});
</script></body></html>`

async function waitFor(predicate, description, timeout = 90000) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    const result = await predicate()
    if (result)
      return result
    await delay(100)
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
  await waitFor(() => evaluate(client, 'document.readyState !== "loading"'), `page ${url}`)
}

async function prepareFrame(client, density) {
  await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density === 'compact')});document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density === 'compact')});return document.fonts ? document.fonts.ready : Promise.resolve()})()`)
  await evaluate(client, 'new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
}

async function capture(client, padding = 0) {
  await evaluate(client, 'document.fonts ? document.fonts.ready : Promise.resolve()')
  await evaluate(client, 'new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
  const rect = await evaluate(client, `(() => {const el=document.querySelector('.sapMRI');if(!el)throw Error('Missing .sapMRI');const r=el.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height}})()`)
  assert.ok(rect.width > 0 && rect.height > 0, `RatingIndicator has measurable bounds: ${JSON.stringify(rect)}`)
  const screenshot = await client.Page.captureScreenshot({
    format: 'png',
    fromSurface: true,
    captureBeyondViewport: true,
    clip: { x: Math.max(0, rect.x - padding), y: Math.max(0, rect.y - padding), width: Math.ceil(rect.width + padding * 2), height: Math.ceil(rect.height + padding * 2), scale: 1 },
  })
  const png = PNG.sync.read(Buffer.from(screenshot.data, 'base64'))
  return { rect, png }
}

function renderSapRating(state, density) {
  return `(() => {try{document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density === 'compact')});document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density === 'compact')});const mount=document.getElementById('mount');if(!mount)throw Error('mount missing on '+location.href);if(window.rating){window.rating.destroy();sap.ui.getCore().applyChanges();}mount.innerHTML='';window.rating=new sap.m.RatingIndicator({id:'sap-rating-reference',...${JSON.stringify(state)}});window.rating.placeAt('mount');sap.ui.getCore().applyChanges();return true}catch(error){return JSON.stringify({message:error.message,stack:error.stack})}})()`
}

const referenceServer = (await import('node:http')).createServer((_request, response) => {
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
  response.end(referenceHtml)
})
const tempRoot = await mkdtemp(join(tmpdir(), 'ui5-rating-pixels-'))
assert.ok(resolve(tempRoot).startsWith(`${resolve(tmpdir())}${sep}`), 'Edge profile is isolated under the OS temp directory')
const profile = join(tempRoot, 'edge-profile')
let edge
let client

try {
  referenceServer.listen(0, '127.0.0.1')
  await once(referenceServer, 'listening')
  edge = spawn(edgePath, ['--headless=new', '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1', `--user-data-dir=${profile}`, '--disable-extensions', '--no-first-run', '--no-default-browser-check', `--window-size=${viewport.width},${viewport.height}`, '--force-device-scale-factor=1', 'about:blank'], { stdio: 'ignore', windowsHide: true })
  const portFile = join(profile, 'DevToolsActivePort')
  const port = await waitFor(async () => {
    if (!existsSync(portFile))
      return false
    const candidate = Number((await readFile(portFile, 'utf8')).split(/\r?\n/, 1)[0])
    return Number.isInteger(candidate) && candidate > 0 ? candidate : false
  }, 'Edge debugging port')
  const target = await waitFor(async () => (await CDP.List({ port })).find(item => item.type === 'page'), 'Edge page')
  client = await CDP({ host: '127.0.0.1', port, target: target.id })
  await Promise.all([client.Page.enable(), client.Runtime.enable()])
  await client.Page.setDeviceMetricsOverride(viewport)
  const referenceUrl = `http://127.0.0.1:${referenceServer.address().port}/`
  await navigate(client, referenceUrl)
  await waitFor(() => evaluate(client, 'window.ratingReferenceReady === true && Boolean(window.sap?.m?.RatingIndicator)'), 'SAPUI5 1.153 RatingIndicator')
  const differences = []

  for (const density of ['cozy', 'compact']) {
    for (const state of states) {
      await navigate(client, referenceUrl)
      await waitFor(() => evaluate(client, 'window.ratingReferenceReady === true && Boolean(window.sap?.m?.RatingIndicator)'), 'SAPUI5 1.153 RatingIndicator')
      const renderResult = await evaluate(client, renderSapRating(state.args, density))
      if (typeof renderResult === 'string')
        throw new Error(`SAP renderer failed for ${density}/${state.name}: ${renderResult}`)
      await waitFor(() => evaluate(client, 'document.querySelector(".sapMRI")?.getBoundingClientRect().width > 0'), `SAP reference ${density}/${state.name}`)
      if (state.focused)
        await evaluate(client, 'window.rating.focus()')
      const focusPadding = state.focused ? 4 : 0
      const reference = await capture(client, focusPadding)

      await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-ratingindicator--${state.story}&viewMode=story`)
      await waitFor(() => evaluate(client, 'document.querySelector(".sapMRI")?.getBoundingClientRect().width > 0'), `Vue story ${density}/${state.name}`)
      await prepareFrame(client, density)
      if (state.focused)
        await evaluate(client, 'document.querySelector(".sapMRI").focus()')
      const actual = await capture(client, focusPadding)
      const sameBounds = reference.png.width === actual.png.width && reference.png.height === actual.png.height
      const diff = sameBounds ? pixelmatch(reference.png.data, actual.png.data, null, reference.png.width, reference.png.height, { threshold: 0.1 }) : Math.max(reference.png.width * reference.png.height, actual.png.width * actual.png.height)
      differences.push({ density, state: state.name, reference: `${reference.png.width}x${reference.png.height}`, vue: `${actual.png.width}x${actual.png.height}`, differingPixels: diff })
      assert.equal(diff, 0, `SAPUI5 and Vue pixels match for ${density}/${state.name}; ${JSON.stringify(differences.at(-1))}`)
    }
  }

  console.log(`RatingIndicator SAPUI5 pixel parity passed: ${differences.length} states, 0 differing pixels`)
}
finally {
  await client?.close()
  edge?.kill()
  if (edge)
    await Promise.race([once(edge, 'exit'), delay(5000)])
  await new Promise(resolve => referenceServer.close(resolve))
  await rm(tempRoot, { recursive: true, force: true })
}
