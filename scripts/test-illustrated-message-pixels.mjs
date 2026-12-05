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
const viewport = { width: 800, height: 520, deviceScaleFactor: 1, mobile: false }
const edgePath = [
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(path => path && existsSync(path))
if (!edgePath)
  throw new Error('Microsoft Edge was not found.')

const cases = [
  { story: 'default', size: 'Spot', width: 480, title: '', description: '', button: true },
  { story: 'dot', size: 'Dot', width: 480, title: 'No data', description: 'No items are available.', button: false },
  { story: 'base', size: 'Base', width: 480, title: 'No data', description: 'No items are available.', button: false },
  { story: 'formatted-description', size: 'Spot', width: 480, title: 'No results found', description: 'Try <strong>changing</strong> your search criteria.', formatted: true, button: true },
  { story: 'dialog', size: 'Dialog', width: 480, title: 'No data', description: 'No items are available.', button: false },
  { story: 'scene', size: 'Scene', width: 480, title: 'All done', description: 'Your work is ready.', button: false },
  { story: 'auto', size: 'Auto', width: 480, title: 'No data', description: 'No items are available.', button: false },
  { story: 'busy', size: 'Spot', width: 480, title: '', description: '', button: true, busy: true, busyIndicatorDelay: 0 },
  { story: 'blocked', size: 'Spot', width: 480, title: '', description: '', button: true, blocked: true },
  { story: 'auto-narrow', size: 'Auto', width: 240, title: 'No data', description: 'No items are available.', button: false },
  { story: 'auto-vertical-base', key: 'auto-vertical-base', size: 'Auto', width: 480, height: 80, expectedMedia: 'Base', vertical: true, title: 'No data', description: 'No items are available.', button: false, style: { height: '80px' } },
  { story: 'auto-vertical-dot', key: 'auto-vertical-dot', size: 'Auto', width: 480, height: 120, expectedMedia: 'Dot', vertical: true, title: 'No data', description: 'No items are available.', button: false, style: { height: '120px' } },
  { story: 'auto-vertical-spot', key: 'auto-vertical-spot', size: 'Auto', width: 480, height: 200, expectedMedia: 'Spot', vertical: true, title: 'No data', description: 'No items are available.', button: false, style: { height: '200px' } },
  { story: 'auto-vertical-dialog', key: 'auto-vertical-dialog', size: 'Auto', width: 480, height: 350, expectedMedia: 'Dialog', vertical: true, title: 'No data', description: 'No items are available.', button: false, style: { height: '350px' } },
  { story: 'auto-vertical-scene', key: 'auto-vertical-scene', size: 'Auto', width: 720, height: 500, expectedMedia: 'Scene', vertical: true, title: 'No data', description: 'No items are available.', button: false, style: { width: '720px', height: '500px' } },
  { story: 'class-style', size: 'Spot', width: 480, title: 'No data', description: 'No items are available.', className: 'illustrated-message-caller-class', style: { outline: '2px solid rgb(170, 8, 8)', borderRadius: '8px' }, button: false },
]
const casesToCompare = process.env.UI5_ILLUSTRATED_MESSAGE_API_ONLY === '1'
  ? cases.filter(state => state.story === 'class-style')
  : process.env.UI5_ILLUSTRATED_MESSAGE_OVERLAYS_ONLY === '1'
    ? cases.filter(state => state.busy || state.blocked)
    : process.env.UI5_ILLUSTRATED_MESSAGE_VERTICAL_ONLY === '1'
      ? cases.filter(state => state.vertical)
      : cases

const referenceHtml = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-language="en" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script>
<style>html,body{margin:0}body.sapUiBody{min-height:100vh}#mount{position:absolute;left:0;top:0;width:480px}</style></head><body class="sapUiBody"><main id="mount"></main><script>
sap.ui.getCore().attachInit(function(){sap.ui.require(['sap/m/IllustratedMessage','sap/m/Button'],function(IllustratedMessage,Button){window.renderSap=function(state,density){
  document.documentElement.classList.toggle('sapUiHiddenBusyIndicatorAnimation',Boolean(state.busy));
  document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');
  window.message?.destroy();document.getElementById('mount').innerHTML='';
  document.getElementById('mount').style.width=state.width+'px';
  window.message=new IllustratedMessage({id:'sap-illustrated-message-reference',illustrationSize:state.size,illustrationType:'sapIllus-NoSearchResults',title:state.title,description:state.description,enableFormattedText:Boolean(state.formatted),enableVerticalResponsiveness:Boolean(state.vertical),busy:Boolean(state.busy),busyIndicatorDelay:state.busyIndicatorDelay,blocked:Boolean(state.blocked)});
  if(state.button)window.message.addAdditionalContent(new Button({text:'Clear filters',type:'Emphasized'}));
  window.message.placeAt('mount');sap.ui.getCore().applyChanges();
  if(state.className)window.message.addStyleClass(state.className);
  Object.assign(window.message.getDomRef().style,state.style||{});
};window.sapIllustratedMessageReady=true;});});</script></body></html>`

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
  const bounds = await evaluate(client, `(() => {const el=document.getElementById(${JSON.stringify(id)});if(!el)throw Error('missing IllustratedMessage #${id}');const r=el.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height}})()`)
  if (!bounds.width || !bounds.height)
    throw new Error(`IllustratedMessage has no rendered size: ${JSON.stringify(bounds)}`)
  const shot = await client.Page.captureScreenshot({ format: 'png', fromSurface: true, captureBeyondViewport: true, clip: { x: bounds.x, y: bounds.y, width: Math.ceil(bounds.width), height: Math.ceil(bounds.height), scale: 1 } })
  return { ...bounds, png: Buffer.from(shot.data, 'base64') }
}
async function waitForIllustration(client, rootSelector, description) {
  await waitFor(() => evaluate(client, `(() => {
    const use = document.querySelector(${JSON.stringify(`${rootSelector} use`)});
    const href = use?.getAttribute('href') || use?.getAttributeNS('http://www.w3.org/1999/xlink', 'href');
    return Boolean(href?.startsWith('#') && document.getElementById(href.slice(1)));
  })()`), description)
}

const tempRoot = await mkdtemp(join(tmpdir(), 'ui5-illustrated-message-pixels-'))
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
  await waitFor(() => evaluate(client, 'window.sapIllustratedMessageReady === true'), 'SAPUI5 IllustratedMessage initialization')

  const reference = new Map()
  let sapPublicMethods
  let apiInventoryAudited = false
  for (const density of ['cozy', 'compact']) {
    for (const direction of ['ltr', 'rtl']) {
      for (const state of casesToCompare) {
        await evaluate(client, `document.documentElement.dir=${JSON.stringify(direction)};document.body.dir=${JSON.stringify(direction)};window.renderSap(${JSON.stringify(state)},${JSON.stringify(density)})`)
        if (state.size !== 'Base')
          await waitForIllustration(client, '#sap-illustrated-message-reference .sapMIllustration', 'SAP Horizon illustration asset')
        if (state.busy)
          await waitFor(() => evaluate(client, 'Boolean(document.querySelector("#sap-illustrated-message-reference .sapUiLocalBusyIndicator"))'), 'SAP IllustratedMessage busy indicator')
        if (state.blocked)
          await waitFor(() => evaluate(client, 'Boolean(document.querySelector("#sap-illustrated-message-reference .sapUiBlockLayer"))'), 'SAP IllustratedMessage blocked layer')
        if (state.expectedMedia) {
          const className = `sapMIllustratedMessage-${state.expectedMedia}`
          await waitFor(() => evaluate(client, `Boolean(document.querySelector('#sap-illustrated-message-reference')?.classList.contains(${JSON.stringify(className)}))`), `SAP ${state.key} breakpoint`)
        }
        sapPublicMethods ??= await evaluate(client, 'window.message.getMetadata().getAllPublicMethods()')
        reference.set(`${state.key ?? state.story}:${density}:${direction}`, await capture(client, 'sap-illustrated-message-reference'))
      }
    }
  }

  let failed = false
  for (const density of ['cozy', 'compact']) {
    for (const direction of ['ltr', 'rtl']) {
      for (const state of casesToCompare) {
        await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-illustratedmessage--${state.story}&viewMode=story`)
        await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMIllustratedMessage"))'), `Vue IllustratedMessage ${state.story} story`)
        if (!apiInventoryAudited && state.story === 'class-style') {
          await waitFor(() => evaluate(client, 'Boolean(window.__ui5IllustratedMessageApi)'), 'Vue IllustratedMessage public API ref')
          const vuePublicMethods = await evaluate(client, 'Object.keys(window.__ui5IllustratedMessageApi).filter(name => typeof window.__ui5IllustratedMessageApi[name] === "function")')
          const missingMethods = sapPublicMethods.filter(name => !vuePublicMethods.includes(name))
          if (missingMethods.length)
            throw new Error(`Vue IllustratedMessage is missing SAPUI5 1.153 public methods: ${missingMethods.join(', ')}`)
          process.stdout.write(`SAPUI5 1.153 public method parity passed: ${sapPublicMethods.length} methods\n`)
          apiInventoryAudited = true
        }
        await evaluate(client, `(() => {document.documentElement.dir=${JSON.stringify(direction)};document.body.dir=${JSON.stringify(direction)};document.documentElement.classList.add('sapUI5Scope');document.documentElement.classList.add('sapUiTheme-sap_horizon');document.documentElement.classList.toggle('sapUiHiddenBusyIndicatorAnimation',Boolean(${JSON.stringify(state.busy)}));document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.add('sapUiBody');const root=document.querySelector('#storybook-root');if(root)root.style.width=${JSON.stringify(`${state.width}px`)}})()`)
        if (state.size !== 'Base')
          await waitForIllustration(client, '#illustrated-message-illustration', `Vue ${state.story} illustration asset`)
        if (state.busy)
          await waitFor(() => evaluate(client, 'Boolean(document.querySelector("#illustrated-message .sapUiLocalBusyIndicator"))'), 'Vue IllustratedMessage busy indicator')
        if (state.blocked)
          await waitFor(() => evaluate(client, 'Boolean(document.querySelector("#illustrated-message .sapUiBlockLayer"))'), 'Vue IllustratedMessage blocked layer')
        if (state.expectedMedia) {
          const className = `sapMIllustratedMessage-${state.expectedMedia}`
          if (process.env.UI5_ILLUSTRATED_MESSAGE_DEBUG_BREAKPOINTS === '1') {
            await new Promise(resolve => setTimeout(resolve, 300))
            const details = await evaluate(client, `(() => {const el=document.querySelector('#illustrated-message');const r=el.getBoundingClientRect();return {className:el.className,style:el.getAttribute('style'),width:r.width,height:r.height,offsetWidth:el.offsetWidth,offsetHeight:el.offsetHeight,observer:typeof ResizeObserver}})()`)
            process.stdout.write(`${JSON.stringify({ side: 'vue', key: state.key, details })}\n`)
          }
          await waitFor(() => evaluate(client, `Boolean(document.querySelector('#illustrated-message')?.classList.contains(${JSON.stringify(className)}))`), `Vue ${state.key} breakpoint`)
        }
        const candidate = await capture(client, 'illustrated-message')
        const expected = reference.get(`${state.key ?? state.story}:${density}:${direction}`)
        if (candidate.width !== expected.width || candidate.height !== expected.height)
          throw new Error(`${state.story}/${density}/${direction} size differs: SAP ${expected.width}x${expected.height}, Vue ${candidate.width}x${candidate.height}`)
        const actual = PNG.sync.read(candidate.png)
        const baseline = PNG.sync.read(expected.png)
        const diff = new PNG({ width: actual.width, height: actual.height })
        const differentPixels = pixelmatch(actual.data, baseline.data, diff.data, actual.width, actual.height, { threshold: 0.1 })
        const ratio = differentPixels / (actual.width * actual.height)
        console.log(`${state.key ?? state.story}/${density}/${direction}: ${differentPixels}/${actual.width * actual.height} pixels differ (${(ratio * 100).toFixed(3)}%)`)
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
