import { Buffer } from 'node:buffer'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { setTimeout as delay } from 'node:timers/promises'
import { ui5CdnOrigin } from './ui5-cdn-cache.mjs'

/* eslint unused-imports/no-unused-vars: off */
const require = createRequire(import.meta.url)
const CDP = require('chrome-remote-interface')
const pixelmatchModule = require('pixelmatch')

const pixelmatch = pixelmatchModule.default ?? pixelmatchModule
const { PNG } = require('pngjs')

const storybook = process.env.UI5_STORYBOOK_URL || 'http://localhost:6006'
const viewport = { width: 756, height: 488, deviceScaleFactor: 1, mobile: false }
const edgePath = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
if (!edgePath)
  throw new Error('Microsoft Edge was not found.')

const component = await fetch(new URL('/packages/ui5-vue/src/Ui5ToolbarSpacer.vue', storybook)).then(response => response.text())
const vueRuntimeImport = component.match(/from "([^"]+\/vue\.js(?:\?[^"]*)?)"/)?.[1]
if (!vueRuntimeImport)
  throw new Error('Could not resolve Vue runtime from the active Storybook Vite transform.')

const reference = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-language="en" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script><style>html,body{margin:0}body.sapUiBody{min-height:100vh}.spacer-example{display:flex;width:24rem;align-items:center;border:1px solid var(--sapToolbar_BorderColor);padding:.5rem}#spacer-slot{display:contents}</style></head><body class="sapUiBody"><main id="mount"></main><script>sap.ui.getCore().attachInit(function(){window.render=function(density,width){document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');document.getElementById('mount').innerHTML='<div class="spacer-example"><span>Start</span><span id="spacer-slot"></span><span>End</span></div>';const spacer=new sap.m.ToolbarSpacer({width});spacer.placeAt('spacer-slot');sap.ui.getCore().applyChanges()}})</script></body></html>`
const vuePage = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0}body.sapUiBody{min-height:100vh}.spacer-example{display:flex;width:24rem;align-items:center;border:1px solid var(--sapToolbar_BorderColor);padding:.5rem}</style></head><body class="sapUiBody"><main id="mount"></main><script type="module">import {createApp,h} from ${JSON.stringify(vueRuntimeImport)};import Ui5ToolbarSpacer from '/packages/ui5-vue/src/Ui5ToolbarSpacer.vue';import '/packages/ui5-vue/src/style.css';const q=new URLSearchParams(location.search),density=q.get('density'),width=q.get('width')||'';document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');createApp({render:()=>h('div',{class:'spacer-example'},[h('span','Start'),h(Ui5ToolbarSpacer,{width}),h('span','End')])}).mount('#mount');</script></body></html>`

const server = (await import('node:http')).createServer(async (request, response) => {
  const pathname = new URL(request.url || '/', 'http://localhost').pathname
  if (pathname === '/reference.html' || pathname === '/vue.html') {
    response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
    response.end(pathname === '/reference.html' ? reference : vuePage)
    return
  }
  const upstream = await fetch(new URL(request.url || '/', storybook))
  const headers = new Headers(upstream.headers)
  headers.delete('content-encoding')
  headers.delete('content-length')
  response.writeHead(upstream.status, Object.fromEntries(headers))
  response.end(Buffer.from(await upstream.arrayBuffer()))
})
const temp = await mkdtemp(join(tmpdir(), 'ui5-toolbar-spacer-pixels-'))
const profile = join(temp, 'edge-profile')
let edge
let client
try {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  edge = spawn(edgePath, ['--headless=new', '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1', `--user-data-dir=${profile}`, '--disable-extensions', '--no-first-run', '--no-default-browser-check', `--window-size=${viewport.width},${viewport.height}`, '--force-device-scale-factor=1', 'about:blank'], { stdio: 'ignore', windowsHide: true })
  const portFile = join(profile, 'DevToolsActivePort')
  const port = await waitFor(async () => existsSync(portFile) ? Number((await readFile(portFile, 'utf8')).split(/\r?\n/, 1)[0]) : false, 'Edge debugging port')
  const target = await waitFor(async () => (await CDP.List({ port })).find(item => item.type === 'page'), 'Edge page')
  client = await CDP({ host: '127.0.0.1', port, target: target.id })
  await Promise.all([client.Page.enable(), client.Runtime.enable(), client.Network.enable(), client.Page.setDeviceMetricsOverride(viewport)])
  client.Runtime.exceptionThrown(({ exceptionDetails }) => process.stderr.write(`BROWSER ERROR ${exceptionDetails.text}: ${exceptionDetails.exception?.description || ''}\n`))
  client.Network.loadingFailed(({ requestId, errorText }) => process.stderr.write(`NETWORK ERROR ${requestId}: ${errorText}\n`))
  for (const density of ['cozy', 'compact']) {
    for (const width of ['', '4rem']) {
      const referenceImage = await render('reference.html', density, width)
      const vueImage = await render('vue.html', density, width)
      const differentPixels = referenceImage.width === vueImage.width && referenceImage.height === vueImage.height
        ? pixelmatch(referenceImage.data, vueImage.data, undefined, referenceImage.width, referenceImage.height, { threshold: 0.05 })
        : -1
      const state = width ? 'fixed-width' : 'flexible'
      if (differentPixels !== 0)
        process.exitCode = 1
      process.stdout.write(`${differentPixels === 0 ? 'PASS' : 'DIFF'} ${density}/${state}: ${differentPixels} differing pixels\n`)
    }
  }
}
finally {
  if (client)
    await client.close()
  if (edge && !edge.killed) {
    edge.kill()
    await Promise.race([once(edge, 'exit'), delay(3000)])
  }
  server.close()
  await rm(temp, { recursive: true, force: true }).catch(error => console.warn('Could not remove temporary Edge profile:', error))
}

async function render(page, density, width) {
  const url = new URL(`/${page}`, `http://127.0.0.1:${server.address().port}`)
  url.searchParams.set('density', density)
  url.searchParams.set('width', width)
  await client.Page.navigate({ url: url.href })
  await waitFor(async () => evaluate('document.readyState !== "loading"'), `${page} load`)
  if (page === 'reference.html') {
    await waitFor(async () => evaluate('typeof window.render === "function"'), 'SAPUI5 bootstrap')
    await evaluate(`render(${JSON.stringify(density)},${JSON.stringify(width)})`)
  }
  await waitFor(async () => evaluate('Boolean(document.querySelector(".spacer-example .sapMTBSpacer"))'), `${page} ToolbarSpacer`)
  await evaluate('document.fonts.ready')
  await delay(100)
  const bounds = await evaluate('(()=>{const r=document.querySelector(".spacer-example").getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height}})()')
  const screenshot = await client.Page.captureScreenshot({ format: 'png', fromSurface: true, captureBeyondViewport: true, clip: { ...bounds, scale: 1 } })
  return PNG.sync.read(Buffer.from(screenshot.data, 'base64'))
}

async function evaluate(expression) {
  const result = await client.Runtime.evaluate({ expression, awaitPromise: true, returnByValue: true })
  if (result.exceptionDetails)
    throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text)
  return result.result.value
}

async function waitFor(callback, label) {
  const deadline = Date.now() + 45_000
  while (Date.now() < deadline) {
    const result = await callback().catch(() => false)
    if (result)
      return result
    await delay(100)
  }
  throw new Error(`Timed out waiting for ${label}`)
}
