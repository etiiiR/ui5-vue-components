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
const edgePath = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
const storybook = process.env.UI5_STORYBOOK_URL || 'http://localhost:6006'
const rtl = process.env.UI5_CHECKBOX_RTL === '1'
const viewport = { width: 1000, height: 560, screenWidth: 1000, screenHeight: 560, deviceScaleFactor: 1, mobile: false }
const states = [
  { id: 'unchecked', text: 'Heavy Weight' },
  { id: 'selected', text: 'Heavy Weight', selected: true },
  { id: 'partial', text: 'Heavy Weight', selected: true, partiallySelected: true },
  { id: 'disabled', text: 'Heavy Weight', enabled: false },
  { id: 'readonly', text: 'Heavy Weight', editable: false },
  { id: 'required-error', text: 'Heavy Weight', required: true, valueState: 'Error', valueStateText: 'Required field', tooltip: 'Weight' },
]
if (!edgePath)
  throw new Error('Microsoft Edge was not found.')

const sharedStyle = 'html,body{margin:0;width:100%;height:100%;overflow:hidden}body.sapUiBody{min-height:100vh}#target{padding:24px}.row{height:40px;display:flex;align-items:center}'
const reference = `<!doctype html><html lang="en" dir="${rtl ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-language="en" data-sap-ui-rtl="${rtl}" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script><style>${sharedStyle}</style></head><body class="sapUiBody"><div id="target"></div><script>sap.ui.getCore().attachInit(function(){window.render=function(density){document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');document.getElementById('target').innerHTML='';var states=${JSON.stringify(states)};states.forEach(function(s){var row=document.createElement('div');row.className='row';row.id='row-sap-'+s.id;document.getElementById('target').append(row);new sap.m.CheckBox(Object.assign({},s,{id:'sap-'+s.id})).placeAt(row)});sap.ui.getCore().applyChanges()}}) </script></body></html>`
const component = await fetch(new URL('/packages/ui5-vue/src/Ui5CheckBox.vue', storybook)).then(response => response.text())
const vueRuntimeImport = component.match(/from "([^"]+\/vue\.js(?:\?[^"]*)?)"/)?.[1]
if (!vueRuntimeImport)
  throw new Error('Could not resolve Vue runtime from the active Storybook Vite transform.')
const vuePage = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>${sharedStyle}</style></head><body class="sapUiBody"><div id="app"></div><script type="module">import {createApp,h} from ${JSON.stringify(vueRuntimeImport)};import Ui5CheckBox from '/packages/ui5-vue/src/Ui5CheckBox.vue';import '/packages/ui5-vue/src/style.css';const states=${JSON.stringify(states)};const density=new URLSearchParams(location.search).get('density')||'cozy';document.documentElement.dir=${JSON.stringify(rtl ? 'rtl' : 'ltr')};document.body.dir=${JSON.stringify(rtl ? 'rtl' : 'ltr')};document.documentElement.classList.toggle('sapUiRtl',${rtl});document.body.classList.toggle('sapUiRtl',${rtl});document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');createApp({render:()=>h('div',{id:'target'},states.map(state=>h('div',{class:'row',id:'row-vue-'+state.id},[h(Ui5CheckBox,{...state,id:'vue-'+state.id})])))}).mount('#app');</script></body></html>`

const server = (await import('node:http')).createServer(async (request, response) => {
  const pathname = new URL(request.url || '/', 'http://localhost').pathname
  if (pathname === '/reference.html' || pathname === '/') {
    response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
    response.end(reference)
    return
  }
  if (pathname === '/vue.html') {
    response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
    response.end(vuePage)
    return
  }
  try {
    const upstream = await fetch(new URL(request.url || '/', storybook))
    const headers = new Headers(upstream.headers)
    headers.delete('content-encoding')
    headers.delete('content-length')
    response.writeHead(upstream.status, Object.fromEntries(headers))
    response.end(Buffer.from(await upstream.arrayBuffer()))
  }
  catch (error) {
    response.writeHead(502, { 'content-type': 'text/plain' })
    response.end(String(error))
  }
})
const temp = await mkdtemp(join(tmpdir(), 'ui5-checkbox-pixels-'))
const profile = join(temp, 'edge-profile')
let edge
let client
try {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  edge = spawn(edgePath, ['--headless=new', '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1', `--user-data-dir=${profile}`, '--disable-extensions', '--disable-breakpad', '--disable-crash-reporter', '--no-first-run', '--no-default-browser-check', `--window-size=${viewport.width},${viewport.height}`, '--force-device-scale-factor=1', 'about:blank'], { stdio: 'ignore', windowsHide: true })
  const portFile = join(profile, 'DevToolsActivePort')
  const port = await waitFor(async () => existsSync(portFile) ? Number((await readFile(portFile, 'utf8')).split(/\r?\n/, 1)[0]) : false, 'Edge debugging port')
  const target = await waitFor(async () => (await CDP.List({ port })).find(item => item.type === 'page'), 'Edge page')
  client = await CDP({ host: '127.0.0.1', port, target: target.id })
  await Promise.all([client.Page.enable(), client.Runtime.enable()])
  client.Runtime.exceptionThrown(({ exceptionDetails }) => process.stderr.write(`BROWSER ERROR ${exceptionDetails.exception?.description || exceptionDetails.text}\n`))
  await client.Page.setDeviceMetricsOverride(viewport)

  for (const density of ['cozy', 'compact']) {
    await navigate(`http://127.0.0.1:${server.address().port}/reference.html`)
    await waitFor(() => evaluate('typeof window.render === "function"'), 'SAPUI5 bootstrap')
    await evaluate(`render(${JSON.stringify(density)})`)
    await waitFor(() => evaluate('Boolean(document.querySelector("#sap-unchecked.sapMCb"))'), 'SAPUI5 CheckBox')
    await waitFor(() => evaluate('document.fonts.status === "loaded"'), 'SAPUI5 fonts')
    const referenceMetrics = await evaluate(`(${JSON.stringify(states.map(s => s.id))}).map(id=>{const e=document.querySelector('#sap-'+id),r=e.getBoundingClientRect(),label=e.querySelector('.sapMCbLabel'),required=label.querySelector('.sapMLabelColonAndRequired'),box=e.querySelector('.sapMCbBg'),after=getComputedStyle(required,'::after');return {id,x:r.x,y:r.y,width:r.width,height:r.height,accessKey:e.getAttribute('data-ui5-accesskey'),padding:getComputedStyle(e).padding,labelWidth:label.getBoundingClientRect().width,labelStyle:{width:getComputedStyle(label).width,padding:getComputedStyle(label).padding,boxSizing:getComputedStyle(label).boxSizing,after:{content:after.content,font:after.font,fontFamily:after.fontFamily,fontSize:after.fontSize,fontWeight:after.fontWeight,margin:after.margin,color:after.color}},boxX:box.getBoundingClientRect().x}})`)
    const referenceImages = new Map()
    for (const state of states)
      referenceImages.set(state.id, await capture(`#sap-${state.id}`))

    await navigate(`http://127.0.0.1:${server.address().port}/vue.html?density=${density}`)
    await waitFor(() => evaluate('Boolean(document.querySelector("#vue-unchecked.sapMCb"))'), 'Vue CheckBox')
    await waitFor(() => evaluate('document.fonts.status === "loaded"'), 'Vue fonts')
    await delay(100)
    await client.Input.dispatchMouseEvent({ type: 'mouseMoved', x: viewport.width - 4, y: viewport.height - 4 })
    const vueMetrics = await evaluate(`(${JSON.stringify(states.map(s => s.id))}).map(id=>{const e=document.querySelector('#vue-'+id),r=e.getBoundingClientRect(),label=e.querySelector('.sapMCbLabel'),required=label.querySelector('.sapMLabelColonAndRequired'),box=e.querySelector('.sapMCbBg'),after=getComputedStyle(required,'::after');return {id,x:r.x,y:r.y,width:r.width,height:r.height,accessKey:e.getAttribute('data-ui5-accesskey'),padding:getComputedStyle(e).padding,labelWidth:label.getBoundingClientRect().width,labelStyle:{width:getComputedStyle(label).width,padding:getComputedStyle(label).padding,boxSizing:getComputedStyle(label).boxSizing,after:{content:after.content,font:after.font,fontFamily:after.fontFamily,fontSize:after.fontSize,fontWeight:after.fontWeight,margin:after.margin,color:after.color}},boxX:box.getBoundingClientRect().x}})`)
    for (let index = 0; index < states.length; index++) {
      const state = states[index]
      const ref = referenceMetrics[index]
      const actual = vueMetrics[index]
      const refImage = PNG.sync.read(referenceImages.get(state.id).png)
      const vueImage = PNG.sync.read((await capture(`#vue-${state.id}`)).png)
      const diffImage = refImage.width === vueImage.width && refImage.height === vueImage.height ? new PNG({ width: refImage.width, height: refImage.height }) : undefined
      const diff = diffImage ? pixelmatch(refImage.data, vueImage.data, diffImage.data, refImage.width, refImage.height, { threshold: 0.1 }) : -1
      if (diff !== 0 || ref.accessKey !== actual.accessKey || Math.ceil(ref.width) !== Math.ceil(actual.width) || Math.ceil(ref.height) !== Math.ceil(actual.height) || Math.abs(ref.x - actual.x) > 0.5 || Math.abs(ref.y - actual.y) > 0.5) {
        if (process.env.UI5_CHECKBOX_CAPTURE_DIR) {
          const directory = process.env.UI5_CHECKBOX_CAPTURE_DIR
          await mkdir(directory, { recursive: true })
          await writeFile(join(directory, `checkbox-${rtl ? 'rtl' : 'ltr'}-${density}-${state.id}-sap.png`), referenceImages.get(state.id).png)
          await writeFile(join(directory, `checkbox-${rtl ? 'rtl' : 'ltr'}-${density}-${state.id}-vue.png`), (await capture(`#vue-${state.id}`)).png)
          if (diffImage)
            await writeFile(join(directory, `checkbox-${rtl ? 'rtl' : 'ltr'}-${density}-${state.id}-diff.png`), PNG.sync.write(diffImage))
        }
        throw new Error(`${density}/${state.id}: diff=${diff}; SAP=${JSON.stringify(ref)} Vue=${JSON.stringify(actual)}`)
      }
      process.stdout.write(`PASS ${rtl ? 'rtl/' : ''}${density}/${state.id}: exact SAPUI5 pixels (${ref.width}x${ref.height})\n`)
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

async function navigate(url) {
  await client.Page.navigate({ url })
  await waitFor(() => evaluate('document.readyState !== "loading"'), `page ${url}`)
}

async function evaluate(expression) {
  const { result, exceptionDetails } = await client.Runtime.evaluate({ expression, awaitPromise: true, returnByValue: true })
  if (exceptionDetails)
    throw new Error(exceptionDetails.text || exceptionDetails.exception?.description || 'Browser evaluation failed.')
  return result.value
}

async function capture(selector) {
  const metrics = await evaluate(`(()=>{const r=document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}})()`)
  const { data } = await client.Page.captureScreenshot({ format: 'png', captureBeyondViewport: true, clip: { ...metrics, scale: 1 } })
  return { ...metrics, png: Buffer.from(data, 'base64') }
}

async function waitFor(predicate, label, timeout = 30000) {
  const end = Date.now() + timeout
  while (Date.now() < end) {
    const value = await predicate()
    if (value)
      return value
    await delay(100)
  }
  throw new Error(`Timed out waiting for ${label}.`)
}
