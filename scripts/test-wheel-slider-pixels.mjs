import { Buffer } from 'node:buffer'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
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
const viewport = { width: 756, height: 520, deviceScaleFactor: 1, mobile: false }
const densities = process.env.UI5_WHEEL_SLIDER_DENSITIES?.split(',') ?? ['cozy', 'compact']
const states = process.env.UI5_WHEEL_SLIDER_STATES?.split(',') ?? ['Collapsed', 'Expanded', 'NonCyclic']
const edgePath = [
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(path => path && existsSync(path))
if (!edgePath)
  throw new Error('Microsoft Edge was not found.')

const referenceHtml = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-language="en" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script><style>html,body{margin:0;overflow:hidden}body.sapUiBody{min-height:100vh}#viewport{width:20rem;height:30rem}</style></head><body class="sapUiBody"><div id="viewport"></div><script>sap.ui.getCore().attachInit(function(){window.render=function(density,state){document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');var items=Array.from({length:12},function(_,index){var text=String(index).padStart(2,'0');return new sap.ui.core.Item({key:text,text:text})});var slider=new sap.m.WheelSlider({id:'sap-wheel-slider-reference',label:'Hours',selectedKey:'03',isCyclic:state!=='noncyclic',isExpanded:state!=='collapsed',items:items});new sap.m.WheelSliderContainer({id:'sap-wheel-slider-container-reference',width:'20rem',height:'30rem',sliders:[slider]}).placeAt('viewport');sap.ui.getCore().applyChanges()}})</script></body></html>`
const server = (await import('node:http')).createServer((_request, response) => {
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
  response.end(referenceHtml)
})
const tempRoot = await mkdtemp(join(tmpdir(), 'ui5-wheel-slider-pixels-'))
const profile = join(tempRoot, 'edge-profile')
let edge
let client
try {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  edge = spawn(edgePath, ['--headless=new', '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1', `--user-data-dir=${profile}`, '--disable-extensions', '--disable-breakpad', '--disable-crash-reporter', '--no-first-run', '--no-default-browser-check', `--window-size=${viewport.width},${viewport.height}`, '--force-device-scale-factor=1', 'about:blank'], { stdio: 'ignore', windowsHide: true })
  const portFile = join(profile, 'DevToolsActivePort')
  const port = await waitFor(async () => {
    if (!existsSync(portFile))
      return false
    try {
      return Number((await readFile(portFile, 'utf8')).split(/\r?\n/, 1)[0])
    }
    catch (error) {
      if (error && typeof error === 'object' && 'code' in error && error.code === 'EBUSY')
        return false
      throw error
    }
  }, 'Edge debugging port')
  const target = await waitFor(async () => (await CDP.List({ port })).find(item => item.type === 'page'), 'Edge page')
  client = await CDP({ host: '127.0.0.1', port, target: target.id })
  await Promise.all([client.Page.enable(), client.Runtime.enable()])
  await client.Page.setDeviceMetricsOverride(viewport)
  for (const density of densities) {
    for (const state of states) {
      const stateKey = state === 'NonCyclic' ? 'noncyclic' : state.toLowerCase()
      await navigate(client, `http://127.0.0.1:${server.address().port}/`)
      await waitFor(() => evaluate(client, 'typeof window.render === "function"'), 'SAPUI5 bootstrap')
      await evaluate(client, `render(${JSON.stringify(density)},${JSON.stringify(stateKey)})`)
      await waitFor(() => evaluate(client, 'Boolean(document.querySelector("#sap-wheel-slider-reference .sapMWSItemSelected"))'), 'SAPUI5 WheelSlider')
      await waitFor(() => evaluate(client, 'document.fonts.status === "loaded"'), 'SAPUI5 fonts')
      if (process.env.UI5_WHEEL_SLIDER_DEBUG) {
        const metrics = await evaluate(client, '(() => {const root=document.querySelector("#sap-wheel-slider-reference"),container=document.querySelector("#sap-wheel-slider-container-reference"),rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}},css=e=>{const s=getComputedStyle(e);return {font:s.font,fontFamily:s.fontFamily,fontSize:s.fontSize,lineHeight:s.lineHeight,color:s.color}};return {container:rect(container),root:rect(root),label:{rect:rect(root.querySelector(".sapMWSLabel")),css:css(root.querySelector(".sapMWSLabel"))},arrows:[...root.querySelectorAll(".sapMWSArrows")].map(e=>({rect:rect(e),button:rect(e.querySelector(".sapMBtn")),icon:rect(e.querySelector(".sapMBtnIcon")),iconCss:css(e.querySelector(".sapMBtnIcon"))}))}})()')
        process.stdout.write(`SAP METRICS ${density}/${stateKey}: ${JSON.stringify(metrics)}\n`)
      }
      const reference = await capture(client, '#sap-wheel-slider-container-reference')
      await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-wheelslider--${stateKey === 'noncyclic' ? 'non-cyclic' : stateKey}&viewMode=story&globals=ui5Density:${density}`)
      await evaluate(client, 'document.documentElement.insertAdjacentHTML("beforeend", "<style>html,body{overflow:hidden!important}.vue-devtools__anchor-btn{display:none!important}</style>")')
      await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMWSItemSelected"))'), 'Vue WheelSlider')
      await waitFor(() => evaluate(client, 'document.fonts.status === "loaded"'), 'Vue fonts')
      if (process.env.UI5_WHEEL_SLIDER_DEBUG) {
        const metrics = await evaluate(client, '(() => {const root=document.querySelector(".sapMWS"),inner=root.querySelector(".sapMWSInner"),item=root.querySelector(".sapMWSItemSelected"),list=root.querySelector("ul"),container=document.querySelector(".sapMWSContainer"),rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,w:r.width,h:r.height}},css=e=>{const s=getComputedStyle(e);return {font:s.font,fontFamily:s.fontFamily,fontSize:s.fontSize,lineHeight:s.lineHeight,color:s.color}};return {root:rect(root),inner:rect(inner),item:rect(item),text:item.textContent,rootHeight:getComputedStyle(root).height,innerHeight:getComputedStyle(inner).height,scrollTop:inner.scrollTop,scrollHeight:inner.scrollHeight,clientHeight:inner.clientHeight,listPadding:getComputedStyle(list).padding,listMargin:getComputedStyle(list).margin,list:rect(list),label:{rect:rect(root.querySelector(".sapMWSLabel")),css:css(root.querySelector(".sapMWSLabel"))},arrows:[...root.querySelectorAll(".sapMWSArrows")].map(e=>({rect:rect(e),button:rect(e.querySelector(".sapMBtn")),icon:rect(e.querySelector(".sapMBtnIcon")),iconCss:css(e.querySelector(".sapMBtnIcon"))})),container:rect(container),containerPadding:getComputedStyle(container).padding,bodyClass:document.body.className,scrollingElement:document.scrollingElement?.scrollHeight,classes:[...root.classList]}})()')
        process.stdout.write(`METRICS ${density}/${stateKey}: ${JSON.stringify(metrics)}\n`)
      }
      const actual = await capture(client, '.sapMWSContainer')
      const refPng = PNG.sync.read(reference.png)
      const actualPng = PNG.sync.read(actual.png)
      const diffImage = refPng.width === actualPng.width && refPng.height === actualPng.height ? new PNG({ width: refPng.width, height: refPng.height }) : undefined
      const diff = diffImage ? pixelmatch(refPng.data, actualPng.data, diffImage.data, refPng.width, refPng.height, { threshold: 0.1 }) : -1
      if (diff !== 0 && process.env.UI5_WHEEL_SLIDER_CAPTURE_DIR) {
        const directory = process.env.UI5_WHEEL_SLIDER_CAPTURE_DIR
        await import('node:fs/promises').then(fs => fs.mkdir(directory, { recursive: true }))
        await writeFile(join(directory, `${density}-${stateKey}-sap.png`), reference.png)
        await writeFile(join(directory, `${density}-${stateKey}-vue.png`), actual.png)
        if (diffImage)
          await writeFile(join(directory, `${density}-${stateKey}-diff.png`), PNG.sync.write(diffImage))
      }
      if (Math.ceil(reference.width) !== Math.ceil(actual.width) || Math.ceil(reference.height) !== Math.ceil(actual.height))
        throw new Error(`${density}/${stateKey}: geometry differs; SAP ${reference.width}x${reference.height} vs Vue ${actual.width}x${actual.height}`)
      if (diff !== 0)
        process.stdout.write(`VISUAL REVIEW REQUIRED ${density}/${stateKey}: ${diff} differing pixels\n`)
      else
        process.stdout.write(`PASS ${density}/${stateKey}: exact pixels (${reference.width}x${reference.height})\n`)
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
  const data = await evaluate(cdp, `(() => {const el=document.querySelector(${JSON.stringify(selector)});if(!el)throw Error('Missing ${selector}');const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}})()`)
  if (!data.width || !data.height)
    throw new Error(`Control has no rendered size: ${JSON.stringify(data)}`)
  const screenshot = await cdp.Page.captureScreenshot({ format: 'png', fromSurface: true, captureBeyondViewport: false })
  const source = PNG.sync.read(Buffer.from(screenshot.data, 'base64'))
  const width = Math.ceil(data.width)
  const height = Math.ceil(data.height)
  const cropped = new PNG({ width, height })
  PNG.bitblt(source, cropped, Math.round(data.x), Math.round(data.y), width, height, 0, 0)
  return { ...data, png: PNG.sync.write(cropped) }
}
