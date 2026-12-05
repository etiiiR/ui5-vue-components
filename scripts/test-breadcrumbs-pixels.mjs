import { Buffer } from 'node:buffer'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { setTimeout as delay } from 'node:timers/promises'
import { ui5CdnOrigin } from './ui5-cdn-cache.mjs'

/* eslint import/newline-after-import: off, unused-imports/no-unused-vars: off */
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

const referenceHtml = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script><style>html,body{margin:0}body.sapUiBody{min-height:100vh}</style></head><body class="sapUiBody"><main id="mount"></main><script>sap.ui.getCore().attachInit(function(){window.render=function(density){document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');if(window.control){window.control.destroy();sap.ui.getCore().applyChanges()}document.getElementById('mount').innerHTML='';window.control=new sap.m.Breadcrumbs({id:'sap-breadcrumbs-reference',links:[new sap.m.Link({id:'sap-home',text:'Home',href:'#home'}),new sap.m.Link({id:'sap-products',text:'Products',href:'#products'})],currentLocationText:'Product details'});window.control.placeAt('mount');sap.ui.getCore().applyChanges();window.controlReady=true}})</script></body></html>`
const server = (await import('node:http')).createServer((_request, response) => {
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
  response.end(referenceHtml)
})
const tempRoot = await mkdtemp(join(tmpdir(), 'ui5-breadcrumbs-pixels-'))
const profile = join(tempRoot, 'edge-profile')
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
  await Promise.all([client.Page.enable(), client.Runtime.enable()])
  await client.Page.setDeviceMetricsOverride(viewport)

  for (const density of ['cozy', 'compact']) {
    await navigate(client, `http://127.0.0.1:${server.address().port}/`)
    await waitFor(() => evaluate(client, 'typeof window.render === "function"'), 'SAPUI5 bootstrap')
    await evaluate(client, `render(${JSON.stringify(density)})`)
    await waitFor(() => evaluate(client, 'Boolean(document.querySelector("#sap-breadcrumbs-reference.sapMBreadcrumbs .sapMBreadcrumbsCurrentLocation"))'), 'SAPUI5 Breadcrumbs')
    await waitFor(() => evaluate(client, 'document.fonts.status === "loaded"'), 'SAPUI5 fonts')
    await client.Input.dispatchMouseEvent({ type: 'mouseMoved', x: viewport.width - 4, y: viewport.height - 4 })
    const reference = await capture(client, '#sap-breadcrumbs-reference')

    await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-breadcrumbs--basic&viewMode=story`)
    try {
      await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMBreadcrumbs .sapMBreadcrumbsCurrentLocation"))'), 'Vue Breadcrumbs story')
    }
    catch {
      const errorState = await evaluate(client, '({title:document.title,body:document.body.innerText.slice(0,2000),root:document.querySelector(".sapMBreadcrumbs")?.outerHTML,errors:[...document.querySelectorAll("vite-error-overlay")].map(error=>error.shadowRoot?.innerText)})')
      throw new Error(`Vue Breadcrumbs story did not render: ${JSON.stringify(errorState)}`)
    }
    await waitFor(() => evaluate(client, 'document.fonts.status === "loaded"'), 'Vue fonts')
    await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
    await client.Input.dispatchMouseEvent({ type: 'mouseMoved', x: viewport.width - 4, y: viewport.height - 4 })
    const actual = await capture(client, '.sapMBreadcrumbs')
    const refPng = PNG.sync.read(reference.png)
    const actualPng = PNG.sync.read(actual.png)
    const diffImage = refPng.width === actualPng.width && refPng.height === actualPng.height ? new PNG({ width: refPng.width, height: refPng.height }) : undefined
    const diff = diffImage ? pixelmatch(refPng.data, actualPng.data, diffImage.data, refPng.width, refPng.height, { threshold: 0.1 }) : -1
    if (diff !== 0 && process.env.UI5_BREADCRUMBS_CAPTURE_DIR) {
      const captureDirectory = process.env.UI5_BREADCRUMBS_CAPTURE_DIR
      await mkdir(captureDirectory, { recursive: true })
      await writeFile(join(captureDirectory, `breadcrumbs-${density}-sap.png`), reference.png)
      await writeFile(join(captureDirectory, `breadcrumbs-${density}-vue.png`), actual.png)
      if (diffImage)
        await writeFile(join(captureDirectory, `breadcrumbs-${density}-diff.png`), PNG.sync.write(diffImage))
    }
    if (diff !== 0 || Math.ceil(reference.width) !== Math.ceil(actual.width) || Math.ceil(reference.height) !== Math.ceil(actual.height))
      throw new Error(`${density}: pixels=${diff}; SAP ${reference.width}x${reference.height} ${JSON.stringify(reference.metrics)} vs Vue ${actual.width}x${actual.height} ${JSON.stringify(actual.metrics)}`)
    process.stdout.write(`PASS ${density}: SAPUI5 and Vue Breadcrumbs match (${reference.width}x${reference.height})\n`)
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
  await rm(tempRoot, { recursive: true, force: true }).catch(error => console.warn('Could not remove temporary Edge profile:', error))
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
  throw new Error(`Timed out waiting for ${label}`)
}

async function capture(cdp, selector) {
  const data = await evaluate(cdp, `(() => {const el=document.querySelector(${JSON.stringify(selector)});if(!el)throw Error('Missing ${selector}');const rect=n=>{const r=n.getBoundingClientRect(),s=getComputedStyle(n);return {tag:n.tagName,className:n.className,text:n.textContent.trim(),x:r.x,y:r.y,width:r.width,height:r.height,fontFamily:s.fontFamily,fontSize:s.fontSize,fontWeight:s.fontWeight,lineHeight:s.lineHeight,color:s.color,letterSpacing:s.letterSpacing,textDecoration:s.textDecoration,padding:s.padding,margin:s.margin}};const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,metrics:{root:rect(el),items:[...el.querySelectorAll('.sapMBreadcrumbsItem')].map(item=>({item:rect(item),child:rect(item.firstElementChild),separator:item.querySelector('.sapMBreadcrumbsSeparator')&&rect(item.querySelector('.sapMBreadcrumbsSeparator'))}))}}})()`)
  if (!data.width || !data.height)
    throw new Error(`Control has no rendered size: ${JSON.stringify(data)}`)
  const screenshot = await cdp.Page.captureScreenshot({ format: 'png', fromSurface: true, captureBeyondViewport: true, clip: { x: data.x, y: data.y, width: Math.ceil(data.width), height: Math.ceil(data.height), scale: 1 } })
  return { ...data, png: Buffer.from(screenshot.data, 'base64') }
}
