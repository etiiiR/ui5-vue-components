import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, resolve, sep } from 'node:path'
import process from 'node:process'
import { setTimeout as delay } from 'node:timers/promises'
import { createGenerator, presetWind3 } from 'unocss'
import { ui5CdnOrigin } from './ui5-cdn-cache.mjs'

const require = createRequire(import.meta.url)
const CDP = require('chrome-remote-interface')

const pixelmatchModule = require('pixelmatch')

const pixelmatch = pixelmatchModule.default ?? pixelmatchModule
const { PNG } = require('pngjs')

const storybookUrl = process.env.UI5_STORYBOOK_URL || 'http://127.0.0.1:6018'
const debugDirectory = process.env.NUMERIC_CONTENT_PIXEL_DEBUG_DIRECTORY
const viewport = { width: 756, height: 488, deviceScaleFactor: 1, mobile: false }
const utilityClassNames = 'm-0 border-0 rounded-none p-0 opacity-50'
const utilityCss = (await (await createGenerator({ presets: [presetWind3()] })).generate(utilityClassNames)).css
const states = [
  { story: 'default', name: 'default', settings: { value: '1,234', scale: 'K' } },
  { story: 'good', name: 'good', settings: { value: '82.4', scale: '%', valueColor: 'Good' } },
  { story: 'critical-with-trend', name: 'critical-trend', settings: { value: '12', scale: 'M', valueColor: 'Critical', indicator: 'Up' } },
  { story: 'with-icon', name: 'icon', settings: { value: '42', scale: null, icon: 'sap-icon://world', iconDescription: 'World' } },
  { story: 'narrow-with-icon', name: 'narrow-icon', settings: { value: '42', scale: 'M', icon: 'sap-icon://world', iconDescription: 'World', width: '4rem' } },
  { story: 'loading', name: 'loading', settings: { value: '42', state: 'Loading' } },
  { story: 'disabled', name: 'disabled', settings: { value: '42', state: 'Disabled' } },
  { story: 'failed', name: 'failed', settings: { value: '42', state: 'Failed', valueColor: 'Error' } },
  { story: 'busy', name: 'busy', settings: { value: '42', scale: 'K', busy: true, busyIndicatorDelay: 0 } },
  { story: 'blocked', name: 'blocked', settings: { value: '42', scale: 'K', blocked: true } },
  { story: 'without-margin', name: 'without-margin', settings: { value: '1,234', scale: 'K', withMargin: false, width: '12rem' } },
  { story: 'formatter-value', name: 'formatter-value', settings: { value: '1.2K', formatterValue: true } },
  { story: 'formatter-value-with-scale-property', name: 'formatter-scale-property', settings: { value: '1.2', formatterValue: true, scale: 'K' } },
  { story: 'truncated-fraction', name: 'truncated-fraction', settings: { value: '12,345', truncateValueTo: 4 } },
  { story: 'focused-clickable', name: 'focused-clickable', settings: { value: '42', icon: 'sap-icon://world' }, focused: true, viewport: { ...viewport, width: 360 } },
  { story: 'tailwind-overrides', name: 'tailwind-overrides', settings: { value: '42', scale: 'K', class: 'm-0 border-0 rounded-none p-0 opacity-50', style: { margin: '0', padding: '0', border: '0', borderRadius: '0' } } },
]
const edgePath = [
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(path => path && existsSync(path))
assert.ok(edgePath, 'Microsoft Edge was found')

const referenceHtml = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script><style>html,body{margin:0}.sapUiBody{min-height:100vh}</style></head><body class="sapUiBody"><main id="mount"></main><script>sap.ui.getCore().attachInit(function(){window.numericReferenceReady=true;window.renderNumeric=function(settings,density){document.documentElement.classList.toggle('sapUiHiddenBusyIndicatorAnimation',Boolean(settings.busy));const sizeClass=density==='compact'?'sapUiSizeCompact':'sapUiSizeCozy';for(const size of ['sapUiSizeCozy','sapUiSizeCompact','sapUiSizeCondensed']){document.documentElement.classList.toggle(size,size===sizeClass);document.body.classList.toggle(size,size===sizeClass)}if(window.numeric){window.numeric.destroy();window.numeric=null}document.getElementById('mount').innerHTML='<div style="position:absolute;left:32px;top:32px"><span id="reference-numeric"></span></div>';const {class:className,style,...controlSettings}=settings;window.numeric=new sap.m.NumericContent({id:'sap-numeric-reference',animateTextChange:false,...controlSettings});window.numeric.placeAt('reference-numeric');sap.ui.getCore().applyChanges();if(className)window.numeric.addStyleClass(className);if(style)Object.assign(window.numeric.getDomRef().style,style)}})</script></body></html>`
const referenceHtmlWithUtilityRules = referenceHtml.replace('</style>', `${utilityCss}</style>`)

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
    throw new Error(result.result.exception?.description ?? result.exceptionDetails.text)
  return result.result.value
}

async function navigate(client, url) {
  await client.Page.navigate({ url })
  await waitFor(() => evaluate(client, 'document.readyState !== "loading"'), `page ${url}`)
}

async function capture(client) {
  await evaluate(client, 'document.fonts ? document.fonts.ready : Promise.resolve()')
  await evaluate(client, 'new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
  const bounds = await evaluate(client, `(() => {const e=document.querySelector('.sapMNC');if(!e)throw Error('Missing .sapMNC');const r=e.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height}})()`)
  const shot = await client.Page.captureScreenshot({ format: 'png', fromSurface: true, captureBeyondViewport: true, clip: { x: bounds.x, y: bounds.y, width: Math.ceil(bounds.width), height: Math.ceil(bounds.height), scale: 1 } })
  const buffer = Buffer.from(shot.data, 'base64')
  return { ...bounds, buffer, png: PNG.sync.read(buffer) }
}

async function disableAnimations(client) {
  await evaluate(client, `(() => {let style=document.getElementById('numeric-pixel-test-animation-style');if(!style){style=document.createElement('style');style.id='numeric-pixel-test-animation-style';style.textContent='*,*::before,*::after{animation:none!important;transition:none!important}';document.head.append(style)}})()`)
}

const referenceServer = (await import('node:http')).createServer((_request, response) => {
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
  response.end(referenceHtmlWithUtilityRules)
})
const tempRoot = await mkdtemp(join(tmpdir(), 'ui5-numeric-content-pixels-'))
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
    const value = Number((await readFile(portFile, 'utf8')).split(/\r?\n/, 1)[0])
    return Number.isInteger(value) && value > 0 ? value : false
  }, 'Edge debugging port')
  const target = await waitFor(async () => (await CDP.List({ port })).find(item => item.type === 'page'), 'Edge page')
  client = await CDP({ host: '127.0.0.1', port, target: target.id })
  await Promise.all([client.Page.enable(), client.Runtime.enable()])
  await client.Page.setDeviceMetricsOverride(viewport)
  const referenceUrl = `http://127.0.0.1:${referenceServer.address().port}/`
  const results = []
  let sapPublicMethods
  let apiInventoryAudited = false
  if (debugDirectory)
    await mkdir(debugDirectory, { recursive: true })

  for (const density of ['cozy', 'compact']) {
    for (const state of states) {
      await client.Page.setDeviceMetricsOverride(state.viewport ?? viewport)
      await navigate(client, referenceUrl)
      await waitFor(() => evaluate(client, 'window.numericReferenceReady === true && Boolean(window.sap?.m?.NumericContent)'), 'SAPUI5 1.153 NumericContent')
      await evaluate(client, `renderNumeric(${JSON.stringify(state.settings)},${JSON.stringify(density)})`)
      sapPublicMethods ??= await evaluate(client, 'window.numeric.getMetadata().getAllPublicMethods()')
      if (state.settings.busy)
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector("#sap-numeric-reference .sapUiLocalBusyIndicator"))'), 'SAP NumericContent busy indicator')
      if (state.settings.blocked)
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector("#sap-numeric-reference .sapUiBlockLayer"))'), 'SAP NumericContent blocked layer')
      if (state.focused)
        await evaluate(client, 'window.numeric.attachPress(() => {}); window.numeric.focus()')
      await disableAnimations(client)
      const expectedWidth = state.settings.width === '12rem' ? 192 : state.settings.width === '4rem' ? 64 : 144
      await waitFor(() => evaluate(client, `(() => {const r=document.querySelector(".sapMNC")?.getBoundingClientRect();return r?.width===${expectedWidth}&&r?.height===62})()`), 'styled SAP NumericContent')
      const reference = await capture(client)
      await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-numericcontent--${state.story}&viewMode=story`)
      await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMNC"))'), `Vue NumericContent ${state.name}`)
      if (!apiInventoryAudited && state.name === 'tailwind-overrides') {
        const vuePublicMethods = await evaluate(client, 'Object.keys(window.__ui5NumericContentApi ?? {}).filter(name => typeof window.__ui5NumericContentApi[name] === "function")')
        const missingMethods = sapPublicMethods.filter(name => !vuePublicMethods.includes(name))
        assert.deepEqual(missingMethods, [], `Vue NumericContent is missing SAPUI5 1.153 public methods: ${missingMethods.join(', ')}`)
        process.stdout.write(`SAPUI5 1.153 public method parity passed: ${sapPublicMethods.length} methods\n`)
        apiInventoryAudited = true
      }
      if (state.name === 'tailwind-overrides')
        await evaluate(client, `(() => {const style=document.createElement('style');style.textContent=${JSON.stringify(utilityCss)};document.head.append(style)})()`)
      await evaluate(client, `(() => {document.documentElement.classList.toggle('sapUiHiddenBusyIndicatorAnimation',Boolean(${JSON.stringify(state.settings.busy)}));const active=${JSON.stringify(density === 'compact' ? 'sapUiSizeCompact' : 'sapUiSizeCozy')};for(const size of ['sapUiSizeCozy','sapUiSizeCompact','sapUiSizeCondensed']){document.documentElement.classList.toggle(size,size===active);document.body.classList.toggle(size,size===active)}})()`)
      if (state.focused)
        await evaluate(client, 'document.querySelector(".sapMNC").focus()')
      await disableAnimations(client)
      if (state.settings.busy)
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMNC .sapUiLocalBusyIndicator"))'), 'Vue NumericContent busy indicator')
      if (state.settings.blocked)
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMNC .sapUiBlockLayer"))'), 'Vue NumericContent blocked layer')
      if (state.settings.width === '4rem') {
        await waitFor(() => evaluate(client, `document.querySelector('.sapMNCIconImage')?.style.display==='none'`), 'Vue NumericContent icon overflow handling')
      }
      if (state.name === 'tailwind-overrides')
        await waitFor(() => evaluate(client, `getComputedStyle(document.querySelector('.sapMNC')).opacity==='0.5'`), 'Tailwind opacity utility')
      const actual = await capture(client)
      const sameBounds = reference.png.width === actual.png.width && reference.png.height === actual.png.height
      const diff = sameBounds ? new PNG({ width: reference.png.width, height: reference.png.height }) : undefined
      const differences = sameBounds ? pixelmatch(reference.png.data, actual.png.data, diff.data, reference.png.width, reference.png.height, { threshold: 0.05 }) : Math.max(reference.png.width * reference.png.height, actual.png.width * actual.png.height)
      if (debugDirectory && diff && differences > 0) {
        await writeFile(join(debugDirectory, `${density}-${state.name}-sap.png`), reference.buffer)
        await writeFile(join(debugDirectory, `${density}-${state.name}-vue.png`), actual.buffer)
        await writeFile(join(debugDirectory, `${density}-${state.name}-diff.png`), PNG.sync.write(diff))
      }
      results.push({ density, state: state.name, sap: `${reference.png.width}x${reference.png.height}`, vue: `${actual.png.width}x${actual.png.height}`, differences })
      process.stdout.write(`${density}/${state.name}: ${differences} differing pixels\n`)
    }
  }
  const failures = results.filter(result => result.differences > 0)
  assert.equal(failures.length, 0, `SAPUI5 NumericContent pixel parity failed: ${JSON.stringify(failures)}`)
  process.stdout.write(`NumericContent SAPUI5 pixel parity passed: ${results.length} states, 0 differing pixels\n`)
}
finally {
  await client?.close()
  edge?.kill()
  if (edge)
    await Promise.race([once(edge, 'exit'), delay(5000)])
  await new Promise(resolve => referenceServer.close(resolve))
  await rm(tempRoot, { recursive: true, force: true })
}
