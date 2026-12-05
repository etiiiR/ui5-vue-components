/* eslint unused-imports/no-unused-vars: off */
import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, resolve, sep } from 'node:path'
import process from 'node:process'
import { setTimeout as delay } from 'node:timers/promises'
import { ui5CdnOrigin } from './ui5-cdn-cache.mjs'

const require = createRequire(import.meta.url)
const CDP = require('chrome-remote-interface')
const pixelmatchModule = require('pixelmatch')

const pixelmatch = pixelmatchModule.default ?? pixelmatchModule
const { PNG } = require('pngjs')

const storybookUrl = process.env.UI5_STORYBOOK_URL || 'http://127.0.0.1:6018'
const viewport = { width: 756, height: 488, deviceScaleFactor: 1, mobile: false }
const edgePath = [
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(path => path && existsSync(path))
assert.ok(edgePath, 'Microsoft Edge was found')

const allStates = [
  { name: 'default', props: { text: 'Save', shortcutText: 'Ctrl+S' } },
  { name: 'icon', props: { text: 'Save', icon: 'sap-icon://save' } },
  { name: 'disabled', props: { text: 'Disabled item', enabled: false } },
  { name: 'submenu', props: { text: 'More options', items: [{ text: 'Nested' }] } },
  { name: 'selected', props: { text: 'Selected', selected: true } },
  { name: 'image-icon', props: { text: 'Image', icon: `${storybookUrl}/pwa-192x192.png` } },
]
const states = process.env.UI5_MENU_ITEM_STATES
  ? allStates.filter(state => process.env.UI5_MENU_ITEM_STATES.split(',').includes(state.name))
  : allStates
const densities = process.env.UI5_MENU_ITEM_DENSITIES?.split(',') ?? ['cozy', 'compact']

const referenceHtml = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script>
<style>html,body{margin:0}.sapUiBody{min-height:100vh}</style></head><body class="sapUiBody"><main id="mount"></main><script>
sap.ui.getCore().attachInit(function(){window.menuItemReferenceReady=true;});
</script></body></html>`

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
    throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text)
  return result.result.value
}

async function navigate(client, url) {
  await client.Page.navigate({ url })
  await waitFor(() => evaluate(client, 'document.readyState !== "loading"'), `page ${url}`)
}

async function capture(client) {
  await evaluate(client, 'document.fonts ? document.fonts.ready : Promise.resolve()')
  await evaluate(client, 'new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
  const rect = await evaluate(client, `(() => {const el=document.querySelector('.sapMMenuItem');if(!el)throw Error('Missing .sapMMenuItem');const r=el.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height}})()`)
  assert.ok(rect.width > 0 && rect.height > 0, `MenuItem has measurable bounds: ${JSON.stringify(rect)}`)
  const rootDetails = await evaluate(client, `(() => {const el=document.querySelector('.sapMMenuItem'),s=getComputedStyle(el),r=el.getBoundingClientRect(),parents=[el.parentElement,el.closest('.sapMMenu')].filter(Boolean).map(p=>{const c=getComputedStyle(p),b=p.getBoundingClientRect();return {tag:p.tagName,className:p.className,rect:{x:b.x,y:b.y,width:b.width,height:b.height},overflow:c.overflow,radius:c.borderRadius,background:c.backgroundColor}});return{html:el.outerHTML,focused:document.activeElement===el,outline:s.outline,background:s.backgroundColor,borderRadius:s.borderRadius,root:{x:r.x,y:r.y,width:r.width,height:r.height},parents}})()`)
  const details = await evaluate(client, `(() => [...document.querySelector('.sapMMenuItem').querySelectorAll(':scope, :scope *')].map(el => {const r=el.getBoundingClientRect(),s=getComputedStyle(el);return {tag:el.tagName,className:typeof el.className==='string'?el.className:'',text:el.textContent?.trim(),x:r.x,y:r.y,width:r.width,height:r.height,font:s.fontFamily,fontSize:s.fontSize,fontWeight:s.fontWeight,color:s.color,letterSpacing:s.letterSpacing,lineHeight:s.lineHeight,fontAvailable:document.fonts.check('14px "72"')}}))()`)
  const screenshot = await client.Page.captureScreenshot({
    format: 'png',
    fromSurface: true,
    captureBeyondViewport: true,
    clip: { x: rect.x, y: rect.y, width: Math.ceil(rect.width), height: Math.ceil(rect.height), scale: 1 },
  })
  const png = PNG.sync.read(Buffer.from(screenshot.data, 'base64'))
  return { rect, png, details, rootDetails }
}

function renderReference(state, density) {
  return `(() => {const active=${JSON.stringify(density === 'compact' ? 'sapUiSizeCompact' : 'sapUiSizeCozy')};for(const size of ['sapUiSizeCozy','sapUiSizeCompact','sapUiSizeCondensed']){document.documentElement.classList.toggle(size,size===active);document.body.classList.toggle(size,size===active);}if(window.menuItem){window.menuItem.destroy();window.menuItem=null;}if(window.menu){window.menu.destroy();window.menu=null;}document.getElementById('mount').innerHTML='<button id="menu-opener" style="position:absolute;left:12px;top:12px">Open menu</button>';const settings=${JSON.stringify(state)};if(settings.items)settings.items=settings.items.map(item=>new sap.m.MenuItem(item));window.menuItem=new sap.m.MenuItem({id:'sap-menu-item-reference',...settings});if(settings.selected){const MenuItemGroup=sap.ui.requireSync('sap/m/MenuItemGroup');const group=new MenuItemGroup({itemSelectionMode:'SingleSelect',items:[window.menuItem]});window.menu=new sap.m.Menu({items:[group]});window.menuItem.setSelected(true);}else{window.menu=new sap.m.Menu({items:[window.menuItem]});}window.menu.openBy(document.getElementById('menu-opener'));return true})()`
}

const referenceServer = (await import('node:http')).createServer((_request, response) => {
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
  response.end(referenceHtml)
})
const tempRoot = await mkdtemp(join(tmpdir(), 'ui5-menu-item-pixels-'))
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
    const candidate = Number((await readFile(portFile, 'utf8')).split(/\r?\n/, 1)[0])
    return Number.isInteger(candidate) && candidate > 0 ? candidate : false
  }, 'Edge debugging port')
  const target = await waitFor(async () => (await CDP.List({ port })).find(item => item.type === 'page'), 'Edge page')
  client = await CDP({ host: '127.0.0.1', port, target: target.id })
  await Promise.all([client.Page.enable(), client.Runtime.enable()])
  await client.Page.setDeviceMetricsOverride(viewport)
  const referenceUrl = `http://127.0.0.1:${referenceServer.address().port}/`
  const differences = []

  for (const density of densities) {
    for (const state of states) {
      await navigate(client, referenceUrl)
      await waitFor(() => evaluate(client, 'window.menuItemReferenceReady === true && Boolean(window.sap?.m?.MenuItem)'), 'SAPUI5 1.153 MenuItem')
      await evaluate(client, renderReference(state.props, density))
      await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMMenuItem")?.getBoundingClientRect().width)'), 'SAP Menu popup and MenuItem')
      await waitFor(() => evaluate(client, '(() => {const item=document.querySelector(".sapMMenuItem");return item&&getComputedStyle(item).fontFamily.includes("72")})()'), 'SAP MenuItem theme CSS')
      if (state.name === 'image-icon')
        await waitFor(() => evaluate(client, 'document.querySelector(".sapMMenuItemIcon img")?.complete && document.querySelector(".sapMMenuItemIcon img")?.naturalWidth > 0'), 'SAP MenuItem image icon')
      const reference = await capture(client)

      await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-menuitem--${state.name}&viewMode=story`)
      await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMMenuItem"))'), `Vue MenuItem ${state.name}`)
      await evaluate(client, `(() => {const active=${JSON.stringify(density === 'compact' ? 'sapUiSizeCompact' : 'sapUiSizeCozy')};for(const size of ['sapUiSizeCozy','sapUiSizeCompact','sapUiSizeCondensed']){document.documentElement.classList.toggle(size,size===active);document.body.classList.toggle(size,size===active)}})()`)
      await evaluate(client, `document.querySelector('.sapMMenu')?.classList.toggle('sapUiSizeCompact',${JSON.stringify(density === 'compact')})`)
      await evaluate(client, `document.querySelector('.sapMMenuList')?.classList.toggle('sapUiSizeCompact',${JSON.stringify(density === 'compact')})`)
      await evaluate(client, 'document.querySelector(".sapMMenuItem").focus()')
      if (state.name === 'image-icon')
        await waitFor(() => evaluate(client, 'document.querySelector(".sapMMenuItemIcon img")?.complete && document.querySelector(".sapMMenuItemIcon img")?.naturalWidth > 0'), 'Vue MenuItem image icon')
      const actual = await capture(client)
      const sameBounds = reference.png.width === actual.png.width && reference.png.height === actual.png.height
      const diff = sameBounds ? pixelmatch(reference.png.data, actual.png.data, null, reference.png.width, reference.png.height, { threshold: 0.05 }) : Math.max(reference.png.width * reference.png.height, actual.png.width * actual.png.height)
      if (process.env.KEEP_MENU_ITEM_PIXELS) {
        await writeFile(join(tempRoot, `${density}-${state.name}-sap.png`), PNG.sync.write(reference.png))
        await writeFile(join(tempRoot, `${density}-${state.name}-vue.png`), PNG.sync.write(actual.png))
        if (sameBounds) {
          const diffImage = new PNG({ width: reference.png.width, height: reference.png.height })
          pixelmatch(reference.png.data, actual.png.data, diffImage.data, reference.png.width, reference.png.height, { threshold: 0.05 })
          await writeFile(join(tempRoot, `${density}-${state.name}-diff.png`), PNG.sync.write(diffImage))
        }
        console.log(`MenuItem pixel captures retained in ${tempRoot}`)
      }
      differences.push({ density, state: state.name, reference: `${reference.png.width}x${reference.png.height}`, vue: `${actual.png.width}x${actual.png.height}`, differingPixels: diff, ...(diff ? { sap: reference.rootDetails, vueDetails: actual.rootDetails, ...(state.name === 'image-icon' ? { sapNodes: reference.details, vueNodes: actual.details } : {}) } : {}) })
      console.log(`${density}/${state.name}: ${diff} differing pixels`)
    }
  }
  const mismatches = differences.filter(result => result.differingPixels > 0)
  assert.equal(mismatches.length, 0, `SAPUI5 and Vue pixels match in every tested state: ${JSON.stringify(mismatches)}`)
  console.log(`MenuItem SAPUI5 pixel parity passed: ${differences.length} states, 0 differing pixels`)
}
finally {
  await client?.close()
  edge?.kill()
  if (edge)
    await Promise.race([once(edge, 'exit'), delay(5000)])
  await new Promise(resolve => referenceServer.close(resolve))
  if (!process.env.KEEP_MENU_ITEM_PIXELS)
    await rm(tempRoot, { recursive: true, force: true })
}
