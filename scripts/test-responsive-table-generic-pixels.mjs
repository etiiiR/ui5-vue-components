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
const requestedViewportWidth = Number(process.env.UI5_RESPONSIVE_TABLE_VIEWPORT_WIDTH)
const viewportWidths = requestedViewportWidth ? [requestedViewportWidth] : [400, 600, 756, 1024]
const hiddenColumn = process.env.UI5_RESPONSIVE_TABLE_HIDDEN_COLUMN === '1'
const rtl = process.env.UI5_RESPONSIVE_TABLE_RTL === '1'
const styleOverride = process.env.UI5_RESPONSIVE_TABLE_STYLE_OVERRIDE === '1'
const viewport = { width: viewportWidths[0], height: 488, deviceScaleFactor: 1, mobile: false }
const edgePath = [
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(path => path && existsSync(path))
if (!edgePath)
  throw new Error('Microsoft Edge was not found.')

const referenceHtml = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script><style>html,body{margin:0}body.sapUiBody{min-height:100vh}.text-red-500{color:rgb(239,68,68)}</style></head><body class="sapUiBody"><main id="mount"></main><script>sap.ui.require(['sap/m/Table','sap/m/Column','sap/m/Label','sap/m/ColumnListItem','sap/m/Text'],function(Table,Column,Label,ColumnListItem,Text){window.render=function(density){document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');if(window.table){window.table.destroy();sap.ui.getCore().applyChanges()}document.getElementById('mount').innerHTML='';window.table=new Table({id:'sap-responsive-table-reference',width:'100%',columns:[new Column({width:'8rem',header:new Label({text:'Product ID'})}),new Column({minScreenWidth:'Tablet',demandPopin:true,header:new Label({text:'Product'})}),new Column({minScreenWidth:'Tablet',demandPopin:true,importance:'Low',visible:${hiddenColumn ? 'false' : 'true'},styleClass:${styleOverride ? '\'text-red-500\'' : 'null'},header:new Label({text:'Category'})}),new Column({hAlign:'End',header:new Label({text:'Price'})})],items:[new ColumnListItem({cells:[new Text({text:'1000'}),new Text({text:'Notebook Basic 15'}),new Text({text:'Computers'}),new Text({text:'956'})]}),new ColumnListItem({cells:[new Text({text:'1001'}),new Text({text:'Notebook Basic 17'}),new Text({text:'Computers'}),new Text({text:'1249'})]})]});window.table.placeAt('mount');sap.ui.getCore().applyChanges();window.tableReady=true}})</script></body></html>`
  .replace('data-sap-ui-async="false"', `data-sap-ui-async="false" data-sap-ui-rtl="${rtl}"`)
const server = (await import('node:http')).createServer((_request, response) => {
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
  response.end(referenceHtml)
})
const tempRoot = await mkdtemp(join(tmpdir(), 'ui5-responsive-table-pixels-'))
const profile = join(tempRoot, 'edge-profile')
const captureDirectory = process.env.UI5_RESPONSIVE_TABLE_CAPTURE_DIR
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

  for (const width of viewportWidths) {
    const activeViewport = { ...viewport, width }
    await client.Page.setDeviceMetricsOverride(activeViewport)
    for (const density of ['cozy', 'compact']) {
      await navigate(client, `http://127.0.0.1:${server.address().port}/`)
      try {
        await waitFor(() => evaluate(client, 'typeof window.render === "function"'), 'SAPUI5 bootstrap')
      }
      catch {
        const bootstrapState = await evaluate(client, '({readyState:document.readyState,sap:Boolean(window.sap),ui:Boolean(window.sap?.ui),render:typeof window.render,resources:performance.getEntriesByType("resource").filter(entry=>entry.name.includes("sap-ui-core")||entry.name.includes("sap-ui-core-dbg")).map(entry=>({name:entry.name,duration:entry.duration,transferSize:entry.transferSize})),errors:performance.getEntriesByType("resource").filter(entry=>entry.responseStatus>=400).map(entry=>({name:entry.name,status:entry.responseStatus})),body:document.body.innerText.slice(0,500)})')
        throw new Error(`SAPUI5 bootstrap did not initialize: ${JSON.stringify(bootstrapState)}`)
      }
      await evaluate(client, `render(${JSON.stringify(density)})`)
      await waitFor(() => evaluate(client, 'Boolean(document.querySelector("#sap-responsive-table-reference.sapMListTblCnt .sapMListTbl"))'), 'SAPUI5 Table')
      await waitFor(() => evaluate(client, 'document.fonts.status === "loaded"'), 'SAPUI5 fonts')
      await client.Input.dispatchMouseEvent({ type: 'mouseMoved', x: width - 4, y: viewport.height - 4 })
      const reference = await capture(client, '#sap-responsive-table-reference')

      const storyState = `${hiddenColumn ? '-hidden-column' : ''}${styleOverride ? '-styled' : ''}${rtl ? '-rtl' : ''}` || ''
      const storyId = `sap-m-table--generic${storyState}`
      await navigate(client, `${storybookUrl}/iframe.html?id=${storyId}&viewMode=story`)
      try {
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMList.sapMTable:not(.sapMTableSample) .sapMListTbl"))'), 'Vue generic Table story')
      }
      catch {
        const errorState = await evaluate(client, '({title:document.title,body:document.body.innerText.slice(0,2000),root:document.querySelector(".sapMList.sapMTable")?.outerHTML,errors:[...document.querySelectorAll("vite-error-overlay")].map(error=>error.shadowRoot?.innerText)})')
        throw new Error(`Vue generic Table story did not render: ${JSON.stringify(errorState)}`)
      }
      await waitFor(() => evaluate(client, 'document.fonts.status === "loaded"'), 'Vue fonts')
      await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact')})()`)
      await waitFor(() => evaluate(client, 'document.querySelector(".sapMList.sapMTable:not(.sapMTableSample)")?.getBoundingClientRect().width > 0'), 'Vue Table layout')
      await client.Input.dispatchMouseEvent({ type: 'mouseMoved', x: width - 4, y: viewport.height - 4 })
      const actual = await capture(client, '.sapMList.sapMTable:not(.sapMTableSample)')
      const rawReference = PNG.sync.read(reference.png)
      const rawActual = PNG.sync.read(actual.png)
      const imageWidth = Math.max(rawReference.width, rawActual.width)
      const imageHeight = Math.max(rawReference.height, rawActual.height)
      const refPng = new PNG({ width: imageWidth, height: imageHeight })
      const actualPng = new PNG({ width: imageWidth, height: imageHeight })
      for (let index = 0; index < refPng.data.length; index += 4) {
        refPng.data[index] = 255
        refPng.data[index + 1] = 255
        refPng.data[index + 2] = 255
        refPng.data[index + 3] = 255
        actualPng.data[index] = 255
        actualPng.data[index + 1] = 255
        actualPng.data[index + 2] = 255
        actualPng.data[index + 3] = 255
      }
      PNG.bitblt(rawReference, refPng, 0, 0, rawReference.width, rawReference.height, 0, 0)
      PNG.bitblt(rawActual, actualPng, 0, 0, rawActual.width, rawActual.height, 0, 0)
      const diffImage = new PNG({ width: imageWidth, height: imageHeight })
      const diff = pixelmatch(refPng.data, actualPng.data, diffImage.data, imageWidth, imageHeight, { threshold: 0.1 })
      if (diff !== 0 && captureDirectory) {
        await mkdir(captureDirectory, { recursive: true })
        await writeFile(join(captureDirectory, `responsive-table-${width}-${density}-sap.png`), reference.png)
        await writeFile(join(captureDirectory, `responsive-table-${width}-${density}-vue.png`), actual.png)
        await writeFile(join(captureDirectory, `responsive-table-${width}-${density}-diff.png`), PNG.sync.write(diffImage))
      }
      const geometryDelta = Math.max(Math.abs(reference.width - actual.width), Math.abs(reference.height - actual.height))
      if (diff !== 0 || geometryDelta > 0.1) {
        const summary = value => ({
          direction: value.direction,
          size: `${value.width}x${value.height}`,
          headers: value.metrics.headers.map(item => ({ text: item.text, x: item.x, width: item.width, height: item.height, padding: item.padding, textAlign: item.textAlign, justifyContent: item.justifyContent })),
          rows: value.metrics.rows.map(item => ({ x: item.x, y: item.y, width: item.width, height: item.height })),
          cells: value.metrics.cells.map(item => ({ text: item.text, x: item.x, width: item.width, height: item.height, padding: item.padding, textAlign: item.textAlign })),
        })
        throw new Error(`${width}px ${density}: pixels=${diff}; SAP ${JSON.stringify(summary(reference))} vs Vue ${JSON.stringify(summary(actual))}`)
      }
      process.stdout.write(`PASS ${width}px ${density}: ${diff} differing pixels; root geometry delta ${geometryDelta.toFixed(4)}px (${reference.width}x${reference.height})\n`)
    }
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
  for (let attempt = 0; attempt < 300; attempt++) {
    const result = await callback()
    if (result)
      return result
    await delay(100)
  }
  throw new Error(`Timed out waiting for ${label}`)
}

async function capture(cdp, selector) {
  const data = await evaluate(cdp, `(() => {const el=document.querySelector(${JSON.stringify(selector)});if(!el)throw Error('Missing ${selector}');const rect=n=>{const r=n.getBoundingClientRect(),s=getComputedStyle(n);return {tag:n.tagName,className:n.className,text:n.textContent.trim(),x:r.x,y:r.y,width:r.width,height:r.height,direction:s.direction,fontFamily:s.fontFamily,fontSize:s.fontSize,fontWeight:s.fontWeight,lineHeight:s.lineHeight,color:s.color,padding:s.padding,margin:s.margin,textAlign:s.textAlign,justifyContent:s.justifyContent}};const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,direction:getComputedStyle(el).direction,metrics:{root:rect(el),headers:[...el.querySelectorAll('thead th')].map(rect),rows:[...el.querySelectorAll('tbody tr')].map(rect),cells:[...el.querySelectorAll('td')].map(rect)}}})()`)
  if (!data.width || !data.height)
    throw new Error(`Control has no rendered size: ${JSON.stringify(data)}`)
  const screenshot = await cdp.Page.captureScreenshot({ format: 'png', fromSurface: true, captureBeyondViewport: true, clip: { x: data.x, y: data.y, width: Math.ceil(data.width), height: Math.ceil(data.height), scale: 1 } })
  return { ...data, png: Buffer.from(screenshot.data, 'base64') }
}
