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

const viewport = { width: 756, height: 488, deviceScaleFactor: 1, mobile: false }
const storybookUrl = process.env.UI5_STORYBOOK_URL || 'http://localhost:6006'
const edgePath = [
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(path => path && existsSync(path))
if (!edgePath)
  throw new Error('Microsoft Edge was not found.')

const referenceHtml = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script><style>html,body{margin:0}body.sapUiBody{min-height:100vh}</style></head><body class="sapUiBody"><div id="mount"></div><script>sap.ui.getCore().attachInit(function(){window.render=function(density){document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');if(window.paging){window.paging.destroy();sap.ui.getCore().applyChanges()}document.getElementById('mount').innerHTML='';window.paging=new sap.m.PagingButton({id:'sap-paging-button-reference',count:5,position:2});window.paging.placeAt('mount');sap.ui.getCore().applyChanges();window.pagingReferenceReady=true}})</script></body></html>`

const server = (await import('node:http')).createServer((_request, response) => {
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
  response.end(referenceHtml)
})
const tempRoot = await mkdtemp(join(tmpdir(), 'ui5-paging-button-pixels-'))
const profile = join(tempRoot, 'edge-profile')
let edge
let client
const browserErrors = []
try {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  edge = spawn(edgePath, ['--headless=new', '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1', `--user-data-dir=${profile}`, '--disable-extensions', '--no-first-run', '--no-default-browser-check', `--window-size=${viewport.width},${viewport.height}`, '--force-device-scale-factor=1', 'about:blank'], { stdio: 'ignore', windowsHide: true })
  const portFile = join(profile, 'DevToolsActivePort')
  const port = await waitFor(async () => existsSync(portFile) ? Number((await readFile(portFile, 'utf8')).split(/\r?\n/, 1)[0]) : false, 'Edge debugging port')
  const target = await waitFor(async () => (await CDP.List({ port })).find(item => item.type === 'page'), 'Edge page')
  client = await CDP({ host: '127.0.0.1', port, target: target.id })
  await Promise.all([client.Page.enable(), client.Runtime.enable()])
  client.Runtime.exceptionThrown(({ exceptionDetails }) => browserErrors.push(exceptionDetails.exception?.description || exceptionDetails.text))
  client.Runtime.consoleAPICalled(({ type, args }) => {
    if (type === 'error')
      browserErrors.push(args.map(argument => argument.value || argument.description).join(' '))
  })
  await client.Page.setDeviceMetricsOverride(viewport)

  for (const density of ['cozy', 'compact']) {
    await navigate(client, `http://127.0.0.1:${server.address().port}/`)
    await waitFor(() => evaluate(client, 'typeof window.render === "function"'), 'SAPUI5 bootstrap')
    await evaluate(client, `render(${JSON.stringify(density)})`)
    await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMPagingButton .sapMBtn"))'), 'SAPUI5 PagingButton')
    const reference = await capture(client, '.sapMPagingButton')

    await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-pagingbutton--visual-parity-matrix&viewMode=story`)
    await waitFor(() => evaluate(client, 'document.querySelectorAll(".sapMPagingButton").length >= 2'), 'Vue PagingButton story')
    await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
    const actual = await capture(client, '.sapMPagingButton')
    const refPng = PNG.sync.read(reference.png)
    const actualPng = PNG.sync.read(actual.png)
    const diff = refPng.width === actualPng.width && refPng.height === actualPng.height
      ? pixelmatch(refPng.data, actualPng.data, undefined, refPng.width, refPng.height, { threshold: 0.05 })
      : -1
    if (diff !== 0 || reference.width !== actual.width || reference.height !== actual.height)
      throw new Error(`${density}: pixels=${diff}; SAP ${reference.width}x${reference.height} ${JSON.stringify(reference.details)} vs Vue ${actual.width}x${actual.height} ${JSON.stringify(actual.details)}`)
    process.stdout.write(`PASS ${density}: SAPUI5 and Vue PagingButton match exactly (${reference.width}x${reference.height})\n`)
  }
}
finally {
  if (client) {
    await client.Browser.close().catch(() => {})
    await client.close()
  }
  if (edge && !edge.killed) {
    edge.kill()
    await Promise.race([once(edge, 'exit'), delay(3000)])
  }
  server.close()
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      await rm(tempRoot, { recursive: true, force: true })
      break
    }
    catch (error) {
      if (error.code !== 'EBUSY') {
        console.error('Could not remove the temporary Edge test profile:', error)
        process.exitCode = 1
        break
      }
      if (attempt === 4) {
        console.warn(`Edge still holds its temporary test profile open: ${tempRoot}`)
        break
      }
      await delay(250)
    }
  }
}

async function navigate(cdp, url) {
  await cdp.Page.navigate({ url })
  await waitFor(() => evaluate(cdp, 'document.readyState !== "loading"'), `page ${url}`)
}

async function evaluate(cdp, expression) {
  const result = await cdp.Runtime.evaluate({ expression, awaitPromise: true, returnByValue: true })
  if (result.exceptionDetails)
    throw new Error(result.exceptionDetails.text || result.exceptionDetails.exception?.description || 'Browser evaluation failed')
  return result.result.value
}

async function waitFor(callback, label) {
  for (let attempt = 0; attempt < 180; attempt++) {
    const result = await callback()
    if (result)
      return result
    await delay(100)
  }
  const details = await evaluate(client, 'JSON.stringify({body:document.body?.innerText,html:document.body?.innerHTML.slice(0,2500)})').catch(() => 'unavailable')
  throw new Error(`Timed out waiting for ${label}; browser errors=${JSON.stringify(browserErrors)}; page=${details}`)
}

async function capture(cdp, selector) {
  await evaluate(cdp, 'document.fonts.ready.then(() => true)')
  const data = await evaluate(cdp, `(() => {const el=document.querySelector(${JSON.stringify(selector)});if(!el)throw Error('Missing ${selector}');const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,details:{display:getComputedStyle(el).display,children:[...el.children].map(child=>{const bounds=child.getBoundingClientRect();return {className:child.className,width:bounds.width,height:bounds.height}})}}})()`)
  if (!data.width || !data.height)
    throw new Error(`Control has no rendered size: ${JSON.stringify(data)}`)
  const shot = await cdp.Page.captureScreenshot({ format: 'png', fromSurface: true, captureBeyondViewport: true, clip: { x: data.x, y: data.y, width: Math.ceil(data.width), height: Math.ceil(data.height), scale: 1 } })
  return { ...data, png: Buffer.from(shot.data, 'base64') }
}
