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
const viewport = { width: 480, height: 360, deviceScaleFactor: 1, mobile: false }
const edgePath = [
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(path => path && existsSync(path))
if (!edgePath)
  throw new Error('Microsoft Edge was not found.')

const cases = [
  { story: 'default', set: 'sapIllus', media: 'Spot', type: 'NoData', width: 128, height: 128 },
  { story: 'decorative', set: 'sapIllus', media: 'Spot', type: 'NoData', width: 128, height: 128, decorative: true },
  { story: 'scene', set: 'sapIllus', media: 'Scene', type: 'NoData', width: 256, height: 256 },
  { story: 'class-style', set: 'sapIllus', media: 'Spot', type: 'NoData', className: 'illustration-caller-class', style: { width: '128px', height: '128px', borderRadius: '8px', outline: '2px solid rgb(170, 8, 8)' } },
  { story: 'legacy-class-colors', set: 'sapIllus', media: 'Spot', type: 'SuccessBalloon', width: 128, height: 128 },
  { story: 'masked-shape', set: 'sapIllus', media: 'Dialog', type: 'AddColumn', width: 256, height: 256 },
  { story: 'multiply-blend', set: 'sapIllus', media: 'Scene', type: 'BalloonSky', width: 256, height: 256 },
  { story: 'highlight-pattern', set: 'sapIllus', media: 'Scene', type: 'SuccessBalloon', width: 256, height: 256 },
]
const referenceHtml = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-language="en" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script>
<style>html,body{margin:0}body.sapUiBody{min-height:100vh}#mount{position:absolute;left:16px;top:16px}</style></head><body class="sapUiBody"><main id="mount"></main><script>
sap.ui.getCore().attachInit(function(){sap.ui.require(['sap/m/Illustration'],function(Illustration){window.renderSap=function(state,density){
  document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');
  window.illustration?.destroy();document.getElementById('mount').innerHTML='';
  window.illustration=new Illustration({id:'sap-illustration-reference',set:state.set,media:state.media,type:state.type,decorative:Boolean(state.decorative)});
  window.illustration.placeAt('mount');sap.ui.getCore().applyChanges();
  if(state.className)window.illustration.addStyleClass(state.className);
  Object.assign(window.illustration.getDomRef().style,state.style||{width:state.width+'px',height:state.height+'px'});
};window.sapIllustrationReady=true;});});</script></body></html>`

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
async function capture(client, id) {
  await evaluate(client, 'new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
  const bounds = await evaluate(client, `(() => {const el=document.getElementById(${JSON.stringify(id)});if(!el)throw Error('missing Illustration #${id}');const r=el.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height}})()`)
  if (!bounds.width || !bounds.height)
    throw new Error(`Illustration has no rendered size: ${JSON.stringify(bounds)}`)
  const shot = await client.Page.captureScreenshot({ format: 'png', fromSurface: true, captureBeyondViewport: true, clip: { x: bounds.x, y: bounds.y, width: Math.ceil(bounds.width), height: Math.ceil(bounds.height), scale: 1 } })
  return { ...bounds, png: Buffer.from(shot.data, 'base64') }
}

const tempRoot = await mkdtemp(join(tmpdir(), 'ui5-illustration-pixels-'))
const profileDir = join(tempRoot, 'edge-profile')
const server = createServer((_request, response) => {
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
  response.end(referenceHtml)
})
server.listen(0, '127.0.0.1')
await once(server, 'listening')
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
  client.Runtime.exceptionThrown(({ exceptionDetails }) => console.error(exceptionDetails.exception?.description ?? exceptionDetails.text))
  client.Runtime.consoleAPICalled(({ type, args }) => {
    if (type === 'error')
      console.error(...args.map(argument => argument.value ?? argument.description ?? ''))
  })
  await client.Page.setDeviceMetricsOverride(viewport)

  await navigate(client, `http://127.0.0.1:${server.address().port}/`)
  await waitFor(() => evaluate(client, 'window.sapIllustrationReady === true'), 'SAPUI5 Illustration initialization')
  const reference = new Map()
  for (const density of ['cozy', 'compact']) {
    for (const direction of ['ltr', 'rtl']) {
      for (const state of cases) {
        await evaluate(client, `document.documentElement.dir=${JSON.stringify(direction)};document.body.dir=${JSON.stringify(direction)};window.renderSap(${JSON.stringify(state)},${JSON.stringify(density)})`)
        const assetId = `${state.set}-${state.media}-${state.type}`
        await waitFor(() => evaluate(client, `Boolean(document.querySelector('#sap-ui-illustration-pool #${assetId}'))`), `SAP Horizon ${assetId} asset`)
        reference.set(`${state.story}:${density}:${direction}`, await capture(client, 'sap-illustration-reference'))
      }
    }
  }

  let failed = false
  for (const density of ['cozy', 'compact']) {
    for (const direction of ['ltr', 'rtl']) {
      for (const state of cases) {
        await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-illustration--${state.story}&viewMode=story`)
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMIllustration"))'), `Vue Illustration ${state.story} story`)
        await evaluate(client, `(() => {document.documentElement.dir=${JSON.stringify(direction)};document.body.dir=${JSON.stringify(direction)};document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
        const assetId = `${state.set}-${state.media}-${state.type}`
        const expectedHref = `#${assetId}`
        const actualHref = await evaluate(client, 'document.querySelector(".sapMIllustration use")?.getAttribute("href")')
        if (actualHref !== expectedHref)
          throw new Error(`${state.story} rendered ${actualHref}; expected ${expectedHref}`)
        await waitFor(() => evaluate(client, `Boolean(document.querySelector('#sap-ui-illustration-pool #${assetId}'))`), `Vue Illustration ${assetId} asset`)
        const candidate = await capture(client, 'illustration')
        const expected = reference.get(`${state.story}:${density}:${direction}`)
        if (candidate.width !== expected.width || candidate.height !== expected.height)
          throw new Error(`${state.story}/${density}/${direction} size differs: SAP ${expected.width}x${expected.height}, Vue ${candidate.width}x${candidate.height}`)
        const actual = PNG.sync.read(candidate.png)
        const baseline = PNG.sync.read(expected.png)
        const diff = new PNG({ width: actual.width, height: actual.height })
        const differentPixels = pixelmatch(actual.data, baseline.data, diff.data, actual.width, actual.height, { threshold: 0.1 })
        const ratio = differentPixels / (actual.width * actual.height)
        console.log(`${state.story}/${density}/${direction}: ${differentPixels}/${actual.width * actual.height} pixels differ (${(ratio * 100).toFixed(3)}%)`)
        if (differentPixels)
          failed = true
      }
    }
  }
  if (failed)
    process.exitCode = 1
}
finally {
  await client?.close().catch(() => {})
  if (debuggingPort) {
    await fetch(`http://127.0.0.1:${debuggingPort}/json/close`).catch(() => {})
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  server.close()
  if (edge && edge.exitCode == null) {
    const exited = once(edge, 'exit')
    edge.kill()
    await Promise.race([exited, new Promise(resolve => setTimeout(resolve, 5000))])
  }
  await rm(tempRoot, { recursive: true, force: true, maxRetries: 10, retryDelay: 250 })
}
