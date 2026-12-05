import { Buffer } from 'node:buffer'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import process from 'node:process'
import { ui5CdnOrigin } from './ui5-cdn-cache.mjs'

const require = createRequire(import.meta.url)
const CDP = require('chrome-remote-interface')
const pixelmatchModule = require('pixelmatch')

const pixelmatch = pixelmatchModule.default ?? pixelmatchModule
const { PNG } = require('pngjs')

const storybookUrl = process.env.UI5_STORYBOOK_URL || 'http://localhost:6006'
const edgePath = [
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(path => path && existsSync(path))
if (!edgePath)
  throw new Error('Microsoft Edge was not found.')

const allStates = [
  { story: 'responsive', responsive: true, fullScreenOptimized: true },
  { story: 'classic', responsive: false, fullScreenOptimized: false },
  { story: 'condensed', responsive: false, condensed: true, numberState: 'Success' },
]
const requestedStates = process.env.UI5_OBJECT_HEADER_STATES?.split(',').map(value => value.trim()).filter(Boolean)
const states = requestedStates?.length ? allStates.filter(state => requestedStates.includes(state.story)) : allStates
const densities = process.env.UI5_OBJECT_HEADER_DENSITY ? [process.env.UI5_OBJECT_HEADER_DENSITY] : ['cozy', 'compact']
const directions = process.env.UI5_OBJECT_HEADER_DIRECTION ? [process.env.UI5_OBJECT_HEADER_DIRECTION] : ['ltr', 'rtl']
if (requestedStates?.length && states.length !== requestedStates.length)
  throw new Error(`Unknown ObjectHeader states: ${requestedStates.filter(name => !allStates.some(state => state.story === name)).join(', ')}`)
const referenceHtml = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-language="en" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script><style>html,body{margin:0}body.sapUiBody{min-height:100vh}#mount{position:absolute;left:0;top:0;width:800px}</style></head><body class="sapUiBody"><main id="mount"></main><script>sap.ui.getCore().attachInit(function(){window.renderSap=function(state,density,direction){for(const node of [document.documentElement,document.body]){node.dir=direction;node.classList.toggle('sapUiSizeCompact',density==='compact');node.classList.toggle('sapUiSizeCozy',density==='cozy')}window.control?.destroy();document.getElementById('mount').innerHTML='';window.control=new sap.m.ObjectHeader({id:'sap-object-header-reference',title:'Sales Order 500001234',intro:'In Process',number:'12,450.00',numberUnit:'EUR',responsive:state.responsive,fullScreenOptimized:state.fullScreenOptimized,condensed:!!state.condensed,numberState:state.numberState||'None'});window.control.addAttribute(new sap.m.ObjectAttribute({text:'Customer: Northwind Traders'}));window.control.addAttribute(new sap.m.ObjectAttribute({text:'Created: 19 Oct 2026'}));window.control.addStatus(new sap.m.ObjectStatus({text:'In Process',state:'Information'}));window.control.addStatus(new sap.m.ObjectStatus({text:'Payment received',state:'Success'}));window.control.placeAt('mount');sap.ui.getCore().applyChanges();document.fonts?.ready.then(()=>window.sapFontsReady=true)};window.sapObjectHeaderReady=true})</script></body></html>`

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
async function capture(client, selector) {
  await evaluate(client, 'new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
  const bounds = await evaluate(client, `(()=>{const el=document.querySelector(${JSON.stringify(selector)});if(!el)throw Error('Missing '+${JSON.stringify(selector)});const r=el.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height}})()`)
  const shot = await client.Page.captureScreenshot({ format: 'png', fromSurface: true, captureBeyondViewport: true, clip: { ...bounds, width: Math.ceil(bounds.width), height: Math.ceil(bounds.height), scale: 1 } })
  return { ...bounds, png: Buffer.from(shot.data, 'base64') }
}
async function inspect(client, selector) {
  return evaluate(client, `(()=>{const root=document.querySelector(${JSON.stringify(selector)});const rect=e=>{const r=e?.getBoundingClientRect();return r?{x:r.x,y:r.y,width:r.width,height:r.height}:null};const style=e=>{if(!e)return null;const s=getComputedStyle(e);return{font:s.font,fontFamily:s.fontFamily,fontWeight:s.fontWeight,padding:s.padding,margin:s.margin,lineHeight:s.lineHeight,whiteSpace:s.whiteSpace,overflowWrap:s.overflowWrap,textOverflow:s.textOverflow,overflow:s.overflow}};const states=root?.querySelector('.sapMOHRStates');const title=root?.querySelector('.sapMOHRTitle');const number=root?.querySelector('.sapMOHNumberDiv');const attrs=[...(states?.querySelectorAll('.sapMOHRAttr')||[])];const parts=[...root.querySelectorAll('.sapMOHRTitleNumberDiv,.sapMOHRTitleDiv,.sapMOHRTitleDivInner,.sapMOHRTitle,.sapMOHRIntro,.sapMOHRStates')];return{viewportWidth:innerWidth,rootClass:root?.className,root:rect(root),rootStyle:style(root),parts:parts.map(e=>({className:e.className,rect:rect(e),style:style(e)})),statesClass:states?.className,states:rect(states),columns:[...(states?.children||[])].map(column=>({className:column.className,rect:rect(column),items:[...column.children].map(item=>({className:item.className,rect:rect(item),text:item.textContent.trim(),style:style(item.firstElementChild)}))})),attributes:attrs.map(attr=>({text:attr.textContent.trim(),rect:rect(attr),style:style(attr)})),title:{rect:rect(title),style:style(title)},number:{rect:rect(number),style:style(number)}}})()`)
}

const tempRoot = await mkdtemp(join(tmpdir(), 'ui5-object-header-pixels-'))
const profile = join(tempRoot, 'edge-profile')
const captureDirectory = process.env.UI5_OBJECT_HEADER_CAPTURE_DIRECTORY ? resolve(process.cwd(), process.env.UI5_OBJECT_HEADER_CAPTURE_DIRECTORY) : undefined
if (captureDirectory)
  await mkdir(captureDirectory, { recursive: true })
const server = createServer((_request, response) => {
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
  response.end(referenceHtml)
})
server.listen(0, '127.0.0.1')
await once(server, 'listening')
let edge
let client
try {
  edge = spawn(edgePath, ['--headless=new', '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1', `--user-data-dir=${profile}`, '--disable-extensions', '--no-first-run', '--no-default-browser-check', '--window-size=1440,900', '--force-device-scale-factor=1', 'about:blank'], { stdio: 'ignore', windowsHide: true })
  const portFile = join(profile, 'DevToolsActivePort')
  const port = await waitFor(async () => existsSync(portFile) ? Number((await readFile(portFile, 'utf8')).split(/\r?\n/, 1)[0]) : false, 'Edge debugging port')
  const target = await waitFor(async () => (await CDP.List({ port })).find(item => item.type === 'page'), 'Edge page')
  client = await CDP({ host: '127.0.0.1', port, target: target.id })
  await Promise.all([client.Page.enable(), client.Runtime.enable()])
  await client.Page.setDeviceMetricsOverride({ width: 1440, height: 900, deviceScaleFactor: 1, mobile: false })
  await client.Page.navigate({ url: `http://127.0.0.1:${server.address().port}/` })
  await waitFor(() => evaluate(client, 'document.readyState !== "loading" && window.sapObjectHeaderReady'), 'SAPUI5 ObjectHeader bootstrap')

  let failures = 0
  for (const density of densities) {
    for (const direction of directions) {
      for (const state of states) {
        await client.Page.navigate({ url: `http://127.0.0.1:${server.address().port}/` })
        await waitFor(() => evaluate(client, 'document.readyState !== "loading" && window.sapObjectHeaderReady'), 'SAPUI5 ObjectHeader bootstrap')
        await evaluate(client, `window.renderSap(${JSON.stringify(state)},${JSON.stringify(density)},${JSON.stringify(direction)})`)
        await evaluate(client, 'document.fonts?.ready')
        const referenceSelector = state.responsive ? '#sap-object-header-reference .sapMOHR, #sap-object-header-reference.sapMOHR' : '#sap-object-header-reference .sapMOH, #sap-object-header-reference.sapMOH'
        const reference = await capture(client, referenceSelector)
        const referenceDetails = await inspect(client, referenceSelector)
        await client.Page.navigate({ url: `${storybookUrl}/iframe.html?id=sap-m-objectheader--${state.story}&viewMode=story` })
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMOH, .sapMOHR"))'), `Vue ObjectHeader ${state.story}`)
        await evaluate(client, `(()=>{for(const node of [document.documentElement,document.body]){node.dir=${JSON.stringify(direction)};node.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');node.classList.toggle('sapUiSizeCozy',${JSON.stringify(density)}==='cozy')}document.documentElement.classList.add('sapUI5Scope','sapUiTheme-sap_horizon');document.body.classList.add('sapUiBody');const root=document.querySelector('#storybook-root');if(root)root.style.width='800px'})()`)
        await evaluate(client, 'document.fonts?.ready')
        const actual = await capture(client, state.responsive ? '#storybook-root .sapMOHR' : '#storybook-root .sapMOH')
        const label = `${state.story}/${density}/${direction}`
        const captureLabel = label.replaceAll('/', '-')
        if (reference.width !== actual.width || reference.height !== actual.height) {
          failures++
          process.stdout.write(`${label}: dimensions SAP ${reference.width}x${reference.height}, Vue ${actual.width}x${actual.height}\n`)
          process.stdout.write(`  SAP ${JSON.stringify(referenceDetails)}\n`)
          process.stdout.write(`  Vue ${JSON.stringify(await inspect(client, state.responsive ? '#storybook-root .sapMOHR' : '#storybook-root .sapMOH'))}\n`)
          if (captureDirectory) {
            await writeFile(join(captureDirectory, `${captureLabel}-sap.png`), reference.png)
            await writeFile(join(captureDirectory, `${captureLabel}-vue.png`), actual.png)
          }
          continue
        }
        const expected = PNG.sync.read(reference.png)
        const candidate = PNG.sync.read(actual.png)
        const different = pixelmatch(candidate.data, expected.data, undefined, expected.width, expected.height, { threshold: 0.1 })
        process.stdout.write(`${label}: ${different}/${expected.width * expected.height} pixels differ\n`)
        if (different && process.env.UI5_OBJECT_HEADER_INSPECT === '1') {
          process.stdout.write(`  SAP ${JSON.stringify(referenceDetails)}\n`)
          process.stdout.write(`  Vue ${JSON.stringify(await inspect(client, state.responsive ? '#storybook-root .sapMOHR' : '#storybook-root .sapMOH'))}\n`)
        }
        if (different)
          failures++
        if (different && captureDirectory) {
          await writeFile(join(captureDirectory, `${captureLabel}-sap.png`), reference.png)
          await writeFile(join(captureDirectory, `${captureLabel}-vue.png`), actual.png)
        }
      }
    }
  }
  if (failures)
    process.exitCode = 1
  else if (captureDirectory)
    process.stdout.write(`No diffs. Captures are under ${captureDirectory}\n`)
}
finally {
  await client?.close().catch(() => {})
  server.close()
  if (edge) {
    edge.kill()
    await new Promise(resolve => setTimeout(resolve, 250))
  }
  await rm(tempRoot, { recursive: true, force: true, maxRetries: 10, retryDelay: 250 })
}
