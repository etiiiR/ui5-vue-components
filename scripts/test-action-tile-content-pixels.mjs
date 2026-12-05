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
<style>html,body{margin:0}body.sapUiBody{min-height:100vh}.sapMATC{box-sizing:border-box;width:43rem}</style></head><body class="sapUiBody"><main id="mount"></main><script>
sap.ui.getCore().attachInit(function(){
  const textAttribute = (id,label,text) => new sap.m.TileAttribute({id,label,contentConfig:new sap.m.ContentConfig({type:'Text',text})});
  const buttonLinkAttribute = (id,label,text) => new sap.m.TileAttribute({id,label,contentConfig:new sap.m.ContentConfig({type:'Link',text,accessibleRole:sap.m.LinkAccessibleRole.Button})});
  window.renderActionTileContent = function(state){
    window.actionTileContent?.destroy();
    const attributes = state === 'headerLink'
      ? [textAttribute('status','Status','In progress')]
      : state === 'buttonLinkAttribute'
        ? [buttonLinkAttribute('status','Status','Open item')]
      : [textAttribute('status','Status','In progress'),textAttribute('owner','Owner','Jane Doe')];
    window.actionTileContent = new sap.m.ActionTileContent({
      id:'sap-action-tile-content',
      priority:state === 'priority' ? 'High' : 'None',
      priorityText:state === 'priority' ? 'High priority' : null,
      headerLink:state === 'headerLink' ? new sap.m.Link({text:'Open item',href:'#item'}) : null,
      attributes
    });
    window.actionTileContent.placeAt('mount');sap.ui.getCore().applyChanges();
  };
  window.renderActionTileContent('default');window.sapActionTileReady=true;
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
  const bounds = await evaluate(client, `(() => {const el=document.querySelector('.sapMATC');if(!el)throw Error('missing .sapMATC');const r=el.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height}})()`)
  if (!bounds.width || !bounds.height)
    throw new Error(`ActionTileContent has no rendered size: ${JSON.stringify(bounds)}`)
  const shot = await client.Page.captureScreenshot({ format: 'png', fromSurface: true, captureBeyondViewport: true, clip: { x: bounds.x, y: bounds.y, width: Math.ceil(bounds.width), height: Math.ceil(bounds.height), scale: 1 } })
  return { ...bounds, png: Buffer.from(shot.data, 'base64') }
}

const tempRoot = await mkdtemp(join(tmpdir(), 'ui5-action-tile-content-pixels-'))
const profileDir = join(tempRoot, 'edge-profile')
const referenceServer = createServer((_request, response) => {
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
  await waitFor(() => evaluate(client, 'window.sapActionTileReady === true'), 'SAPUI5 ActionTileContent reference and Horizon assets')
  await waitFor(() => evaluate(client, `[...document.fonts].some(face => face.family.replace(/["']/g, '') === '72' && face.status === 'loaded')`), 'SAP Horizon text font')
  const references = new Map()
  let buttonLinkReferenceSemantics
  for (const density of ['cozy', 'compact']) {
    await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');sap.ui.getCore().applyChanges()})()`)
    for (const state of ['default', 'priority', 'headerLink', 'buttonLinkAttribute']) {
      await evaluate(client, `window.renderActionTileContent(${JSON.stringify(state)})`)
      if (state === 'buttonLinkAttribute') {
        buttonLinkReferenceSemantics = await evaluate(client, `(() => {const link=document.querySelector('.sapMATC .sapMLnk');return {role:link?.getAttribute('role'),href:link?.getAttribute('href'),tabindex:link?.getAttribute('tabindex')}})()`)
      }
      references.set(`${state}:${density}`, await capture(client))
    }
  }

  const storyByState = { default: 'default', priority: 'priority', headerLink: 'with-header-link', buttonLinkAttribute: 'with-button-link-attribute' }
  for (const density of ['cozy', 'compact']) {
    for (const state of Object.keys(storyByState)) {
      await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-actiontilecontent--${storyByState[state]}&viewMode=story`)
      await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMATC"))'), `Vue ActionTileContent ${state} Storybook story`)
      await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
      if (state === 'buttonLinkAttribute') {
        const vueLinkSemantics = await evaluate(client, `(() => {const link=document.querySelector('.sapMATC .sapMLnk');return {role:link?.getAttribute('role'),href:link?.getAttribute('href'),tabindex:link?.getAttribute('tabindex')}})()`)
        if (JSON.stringify(vueLinkSemantics) !== JSON.stringify(buttonLinkReferenceSemantics))
          throw new Error(`button link attribute semantics differ: SAP ${JSON.stringify(buttonLinkReferenceSemantics)}, Vue ${JSON.stringify(vueLinkSemantics)}`)
      }
      const reference = references.get(`${state}:${density}`)
      const candidate = await capture(client)
      const ref = PNG.sync.read(reference.png)
      const actual = PNG.sync.read(candidate.png)
      const diff = ref.width === actual.width && ref.height === actual.height ? pixelmatch(ref.data, actual.data, undefined, ref.width, ref.height, { threshold: 0.05 }) : -1
      if (diff || reference.width !== candidate.width || reference.height !== candidate.height)
        throw new Error(`${state}/${density}: pixel diff ${diff}, SAP ${reference.width}x${reference.height}, Vue ${candidate.width}x${candidate.height}`)
      process.stdout.write(`PASS ${state}/${density}: exact ActionTileContent pixels and bounds ${reference.width}x${reference.height}\n`)
    }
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
