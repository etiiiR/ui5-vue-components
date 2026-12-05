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
import { setTimeout as delay } from 'node:timers/promises'
import { ui5CdnOrigin } from './ui5-cdn-cache.mjs'

/* eslint unused-imports/no-unused-vars: off */
const require = createRequire(import.meta.url)
const CDP = require('chrome-remote-interface')
const pixelmatchModule = require('pixelmatch')

const pixelmatch = pixelmatchModule.default ?? pixelmatchModule
const { PNG } = require('pngjs')

const storybookUrl = process.env.UI5_STORYBOOK_URL || 'http://localhost:6006'
const viewport = { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false }
const edgePath = [
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(path => path && existsSync(path))
if (!edgePath)
  throw new Error('Microsoft Edge was not found.')

const defaultItems = [
  { key: 'day', text: 'Day' },
  { key: 'week', text: 'Week' },
  { key: 'month', text: 'Month' },
]
const cases = [
  { story: 'basic', selectedKey: 'week', items: defaultItems },
  { key: 'focused', story: 'basic', selectedKey: 'week', items: defaultItems, focused: true },
  { story: 'content-fit', contentMode: 'ContentFit', selectedKey: 'day', items: defaultItems },
  { story: 'disabled', selectedKey: 'week', enabled: false, items: defaultItems },
  { story: 'hidden-item', selectedKey: 'week', items: [{ ...defaultItems[0], visible: false }, ...defaultItems.slice(1)] },
  { story: 'icons', selectedKey: 'grid', items: [{ key: 'grid', icon: 'sap-icon://table-view', tooltip: 'Grid view' }, { key: 'chart', icon: 'sap-icon://bar-chart', tooltip: 'Chart view' }] },
  { story: 'narrow-fit', selectedKey: 'week', items: defaultItems, parentWidth: '6rem' },
  { story: 'overflow', selectedKey: 'week', items: defaultItems, overflow: true },
  { story: 'open-ui-5-parity', selectedKey: 'test-one', items: [{ id: 'item7', key: 'test-one', text: 'test' }, { id: 'item8', key: 'test-two', text: 'test' }] },
]
const requestedCases = process.env.UI5_SEGMENTED_BUTTON_STATES?.split(',').map(value => value.trim()).filter(Boolean)
const selectedCases = requestedCases?.length ? cases.filter(state => requestedCases.includes(state.key ?? state.story)) : cases
if (requestedCases?.length && selectedCases.length !== requestedCases.length)
  throw new Error(`Unknown SegmentedButton states: ${requestedCases.filter(name => !cases.some(state => (state.key ?? state.story) === name)).join(', ')}`)

const referenceHtml = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-language="en" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script>
<style>html,body{margin:0}body.sapUiBody{min-height:100vh}#mount{position:absolute;left:0;top:0;width:100%}</style></head><body class="sapUiBody"><main id="mount"></main><script>
sap.ui.getCore().attachInit(function(){sap.ui.require(['sap/m/SegmentedButton','sap/m/Button'],function(SegmentedButton,Button){window.renderSap=function(state,density,direction){
  for(const element of [document.documentElement,document.body]){element.dir=direction;element.classList.toggle('sapUiSizeCompact',density==='compact');element.classList.toggle('sapUiSizeCozy',density==='cozy')}
  window.control?.destroy();document.getElementById('mount').innerHTML='';
  const buttons=state.items.map((item,index)=>new Button({id:item.id||'sap-segment-'+index,text:item.text||'',icon:item.icon,tooltip:item.tooltip,enabled:item.enabled!==false,visible:item.visible!==false,width:item.width,textDirection:item.textDirection||'Inherit'}));
  const settings={id:'sap-segmented-button-reference',buttons,selectedKey:state.selectedKey||'',contentMode:state.contentMode||'EqualSized',enabled:state.enabled!==false};
  if(state.width)settings.width=state.width;
  document.getElementById('mount').style.width=state.parentWidth||'100%';window.control=new SegmentedButton(settings);const selectedIndex=state.items.findIndex(item=>item.key===state.selectedKey);if(selectedIndex>=0)window.control.setSelectedButton(buttons[selectedIndex].getId());window.control.placeAt('mount');sap.ui.getCore().applyChanges();if(state.overflow){window.control._toSelectMode();sap.ui.getCore().applyChanges()}
  document.fonts?.ready.then(()=>window.sapFontsReady=true);
};window.sapSegmentedButtonReady=true;});});</script></body></html>`

const server = createServer((_request, response) => {
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
  response.end(referenceHtml)
})
const tempRoot = await mkdtemp(join(tmpdir(), 'ui5-segmented-button-pixels-'))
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
  await navigate(client, `http://127.0.0.1:${server.address().port}/`)
  await waitFor(() => evaluate(client, 'window.sapSegmentedButtonReady === true'), 'SAPUI5 SegmentedButton bootstrap')

  let failures = 0
  for (const density of ['cozy', 'compact']) {
    for (const direction of ['ltr', 'rtl']) {
      for (const state of selectedCases) {
        await navigate(client, `http://127.0.0.1:${server.address().port}/`)
        await waitFor(() => evaluate(client, 'window.sapSegmentedButtonReady === true'), 'SAPUI5 SegmentedButton bootstrap')
        await evaluate(client, `window.renderSap(${JSON.stringify(state)},${JSON.stringify(density)},${JSON.stringify(direction)})`)
        const selector = state.overflow ? '.sapMSegBSelectWrapper' : '.sapMSegB'
        const referenceSelector = `#sap-segmented-button-reference${selector}`
        await waitFor(() => evaluate(client, `Boolean(document.querySelector(${JSON.stringify(referenceSelector)}))`), 'SAP SegmentedButton')
        if (state.focused)
          await evaluate(client, 'document.querySelector(".sapMSegBBtnSel")?.focus()')
        await evaluate(client, 'document.fonts?.ready')
        const reference = await capture(client, selector)
        const referenceDetails = await geometry(client, selector)

        await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-segmentedbutton--${state.story}&viewMode=story`)
        await waitFor(() => evaluate(client, `Boolean(document.querySelector(${JSON.stringify(selector)}))`), `Vue SegmentedButton ${state.story}`)
        await evaluate(client, `(() => {for(const element of [document.documentElement,document.body]){element.dir=${JSON.stringify(direction)};element.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');element.classList.toggle('sapUiSizeCozy',${JSON.stringify(density)}==='cozy')}document.documentElement.classList.add('sapUI5Scope','sapUiTheme-sap_horizon');document.body.classList.add('sapUiBody')})()`)
        if (state.focused)
          await evaluate(client, 'document.querySelector(".sapMSegBBtnSel")?.focus()')
        await evaluate(client, 'document.fonts?.ready')
        const actual = await capture(client, selector)
        if (reference.width !== actual.width || reference.height !== actual.height) {
          failures++
          process.stderr.write(`${state.story}/${density}/${direction}: dimensions SAP ${reference.width}x${reference.height} ${JSON.stringify(referenceDetails)}, Vue ${actual.width}x${actual.height} ${JSON.stringify(await geometry(client, selector))}\n`)
          continue
        }
        const expected = PNG.sync.read(reference.png)
        const candidate = PNG.sync.read(actual.png)
        const differentPixels = pixelmatch(candidate.data, expected.data, undefined, expected.width, expected.height, { threshold: 0.1 })
        process.stdout.write(`${state.story}/${density}/${direction}: ${differentPixels}/${expected.width * expected.height} pixels differ\n`)
        if (differentPixels) {
          failures++
          if (state.overflow)
            process.stderr.write(`${state.story}/${density}/${direction}: SAP ${JSON.stringify(referenceDetails)} Vue ${JSON.stringify(await geometry(client, selector))}\n`)
        }
      }
    }
  }
  if (failures)
    throw new Error(`SegmentedButton has ${failures} visual mismatches against SAPUI5 1.153.0.`)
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
  await waitFor(() => evaluate(cdp, 'document.readyState !== "loading"'), `document ready: ${url}`)
}

async function evaluate(cdp, expression) {
  const result = await cdp.Runtime.evaluate({ expression, awaitPromise: true, returnByValue: true })
  if (result.exceptionDetails)
    throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text)
  return result.result.value
}

async function capture(cdp, selector) {
  await evaluate(cdp, 'new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
  const bounds = await evaluate(cdp, `(() => {const el=document.querySelector(${JSON.stringify(selector)});if(!el)throw Error('missing SegmentedButton ${selector}');const rect=el.getBoundingClientRect();return{x:rect.x,y:rect.y,width:rect.width,height:rect.height}})()`)
  if (!bounds.width || !bounds.height)
    throw new Error(`SegmentedButton has no rendered size: ${JSON.stringify(bounds)}`)
  const shot = await cdp.Page.captureScreenshot({ format: 'png', fromSurface: true, captureBeyondViewport: true, clip: { x: bounds.x, y: bounds.y, width: Math.ceil(bounds.width), height: Math.ceil(bounds.height), scale: 1 } })
  return { ...bounds, png: Buffer.from(shot.data, 'base64') }
}

async function geometry(cdp, selector) {
  return evaluate(cdp, `(() => {const root=document.querySelector(${JSON.stringify(selector)});const style=getComputedStyle(root);return {className:root.className,width:style.width,height:style.height,fontFamily:style.fontFamily,fontSize:style.fontSize,children:[...root.children].map(child=>{const rect=child.getBoundingClientRect();const childStyle=getComputedStyle(child);return {tag:child.tagName,className:child.className,text:child.textContent,width:rect.width,height:rect.height,background:childStyle.backgroundColor,color:childStyle.color,children:[...child.children].map(inner=>{const innerRect=inner.getBoundingClientRect();return {tag:inner.tagName,className:inner.className,text:inner.textContent,width:innerRect.width,height:innerRect.height}})}}),items:[...root.querySelectorAll('.sapMSegBBtn')].map(item=>{const inner=item.querySelector('.sapMSegBBtnInner');const rect=item.getBoundingClientRect();const innerRect=inner.getBoundingClientRect();const itemStyle=getComputedStyle(item);const innerStyle=getComputedStyle(inner);return {text:item.textContent,width:rect.width,styleWidth:item.style.width,padding:[itemStyle.paddingLeft,itemStyle.paddingRight],innerWidth:innerRect.width,innerPadding:[innerStyle.paddingLeft,innerStyle.paddingRight],font:itemStyle.fontSize,innerFont:innerStyle.fontSize}})}})()`)
}

async function waitFor(callback, description, timeout = 45_000) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    const result = await callback().catch(() => false)
    if (result)
      return result
    await delay(100)
  }
  throw new Error(`Timed out waiting for ${description}`)
}
