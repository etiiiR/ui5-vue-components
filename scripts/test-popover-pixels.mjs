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

/* eslint import/newline-after-import: off, unused-imports/no-unused-vars: off */
const require = createRequire(import.meta.url)
const CDP = require('chrome-remote-interface')
const pixelmatchModule = require('pixelmatch')
const pixelmatch = pixelmatchModule.default ?? pixelmatchModule
const { PNG } = require('pngjs')
const edgePath = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
const [width, height] = process.env.UI5_POPOVER_VIEWPORT?.split('x').map(Number) ?? [1000, 720]
const viewport = { width, height, screenWidth: width, screenHeight: height, deviceScaleFactor: 1, mobile: false }
const storybook = process.env.UI5_STORYBOOK_URL || 'http://localhost:6006'
const densities = process.env.UI5_POPOVER_DENSITIES?.split(',') ?? ['cozy', 'compact']
const direction = process.env.UI5_POPOVER_DIRECTION === 'rtl' ? 'rtl' : 'ltr'
const allPlacements = process.env.UI5_POPOVER_CUSTOM_HEADER_ONLY
  ? [{ name: 'custom-header', placement: 'Right', customHeader: true }]
  : [
      { name: 'standard', placement: 'Right' },
      { name: 'left', placement: 'Left' },
      { name: 'top', placement: 'Top' },
      { name: 'bottom', placement: 'Bottom' },
      ...['Vertical', 'VerticalPreferredTop', 'VerticalPreferredBottom', 'Horizontal', 'HorizontalPreferredLeft', 'HorizontalPreferredRight', 'PreferredLeftOrFlip', 'PreferredRightOrFlip', 'PreferredTopOrFlip', 'PreferredBottomOrFlip', 'Auto'].map(placement => ({ name: 'standard', placement, storyArgs: `placement:${placement}` })),
    ]
const placements = process.env.UI5_POPOVER_PLACEMENTS
  ? allPlacements.filter(placement => process.env.UI5_POPOVER_PLACEMENTS.split(',').includes(placement.placement))
  : allPlacements
if (!edgePath)
  throw new Error('Microsoft Edge was not found.')

const reference = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-language="en" data-sap-ui-rtl="${direction === 'rtl'}" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script><style>html,body{margin:0;width:100%;height:100%;overflow:hidden}body.sapUiBody{min-height:100vh}#popover-target{padding:8rem}#popover-trigger{width:80px;height:40px}</style></head><body class="sapUiBody"><div id="popover-target"><button id="popover-trigger" type="button">Customer</button></div><script>sap.ui.getCore().attachInit(function(){window.render=function(density,placement,customHeader){document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');var header=new sap.m.Bar({contentMiddle:[new sap.m.Title({text:'Customer details'})],contentRight:[new sap.m.Button({text:'Open profile'})]});var popover=new sap.m.Popover({id:'sap-popover-reference',title:customHeader?null:'Customer details',showHeader:!customHeader,customHeader:customHeader?header:null,placement:sap.m.PlacementType[placement],contentWidth:'20rem',content:[new sap.m.Text({text:'Northwind Traders'})],endButton:customHeader?null:new sap.m.Button({text:'Open profile'})});popover.openBy(document.getElementById('popover-trigger'));sap.ui.getCore().applyChanges();window.popover=popover}})</script></body></html>`
const server = (await import('node:http')).createServer((_request, response) => {
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
  response.end(reference)
})
const temp = await mkdtemp(join(tmpdir(), 'ui5-popover-pixels-'))
const profile = join(temp, 'edge-profile')
let edge
let client
let audited = false
let referencePublicMethods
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
  client.Runtime.exceptionThrown(({ exceptionDetails }) => process.stderr.write(`BROWSER ERROR ${exceptionDetails.text || exceptionDetails.exception?.description}\n`))
  await client.Page.setDeviceMetricsOverride(viewport)
  if (direction === 'rtl') {
    await client.Page.addScriptToEvaluateOnNewDocument({ source: `if(location.pathname==='/iframe.html'){(()=>{const apply=()=>{document.documentElement?.setAttribute('dir','rtl');document.documentElement?.classList.add('sapUiRtl');if(document.body){document.body.setAttribute('dir','rtl');document.body.classList.add('sapUiRtl')}};apply();new MutationObserver(apply).observe(document,{childList:true,subtree:true})})()}` })
  }

  for (const density of densities) {
    for (const placement of placements) {
      await navigate(`http://127.0.0.1:${server.address().port}/`)
      await waitFor(() => evaluate('typeof window.render === "function"'), 'SAPUI5 bootstrap')
      await evaluate(`render(${JSON.stringify(density)},${JSON.stringify(placement.placement)},${Boolean(placement.customHeader)})`)
      await waitFor(() => evaluate('Boolean(document.querySelector(".sapMPopover"))'), 'SAPUI5 Popover')
      if (process.env.UI5_POPOVER_API_AUDIT && !audited)
        referencePublicMethods = await evaluate('popover.getMetadata().getAllPublicMethods().filter(name => typeof popover[name] === "function")')
      await waitFor(() => evaluate('document.fonts.status === "loaded"'), 'SAPUI5 fonts')
      await evaluate('Promise.all([document.fonts.load("16px \'SAP-icons\'"), document.fonts.load("14px \'72\'")])')
      await delay(350)
      const sap = await capture('.sapMPopover')
      process.stdout.write(`Captured SAP ${density}\n`)

      const args = placement.storyArgs ? `&args=${encodeURIComponent(placement.storyArgs)}` : ''
      await navigate(`${storybook}/iframe.html?id=sap-m-popover--${placement.name}&viewMode=story&globals=ui5Density:${density}${args}`)
      process.stdout.write(`Loaded Storybook ${density}\n`)
      await waitFor(() => evaluate('Boolean(document.querySelector(".sapMPopover"))'), 'Vue Popover')
      if (referencePublicMethods && !audited) {
        const vueMethods = await evaluate('Object.keys(document.querySelector(".sapMPopover").__vueParentComponent?.exposed ?? {})')
        process.stdout.write(`API_AUDIT ${JSON.stringify({ referencePublicMethods, missing: referencePublicMethods.filter(name => !vueMethods.includes(name)) })}\n`)
        audited = true
      }
      await waitFor(() => evaluate('document.fonts.status === "loaded"'), 'Vue fonts')
      await evaluate('Promise.all([document.fonts.load("16px \'SAP-icons\'"), document.fonts.load("14px \'72\'")])')
      await delay(500)
      const vue = await capture('.sapMPopover')
      const geometryDiff = Object.keys(sap.box).filter(key => Math.abs(sap.box[key] - vue.box[key]) > 0.25)
      const sapImage = PNG.sync.read(sap.png)
      const vueImage = PNG.sync.read(vue.png)
      const imageWidth = Math.max(sapImage.width, vueImage.width)
      const imageHeight = Math.max(sapImage.height, vueImage.height)
      const sapCanvas = new PNG({ width: imageWidth, height: imageHeight })
      const vueCanvas = new PNG({ width: imageWidth, height: imageHeight })
      const diff = new PNG({ width: imageWidth, height: imageHeight })
      PNG.bitblt(sapImage, sapCanvas, 0, 0, sapImage.width, sapImage.height, 0, 0)
      PNG.bitblt(vueImage, vueCanvas, 0, 0, vueImage.width, vueImage.height, 0, 0)
      const differentPixels = pixelmatch(sapCanvas.data, vueCanvas.data, diff.data, imageWidth, imageHeight, { threshold: 0.1 })
      process.stdout.write(`${differentPixels === 0 && geometryDiff.length === 0 ? 'PASS' : 'DIFF'} ${JSON.stringify({ density, direction, placement: placement.placement, sap: { ...sap.box, crop: [sapImage.width, sapImage.height], ...(differentPixels || geometryDiff.length ? { root: sap.root, ...(process.env.UI5_POPOVER_DEBUG === '1' ? { metrics: sap.metrics } : {}) } : {}) }, vue: { ...vue.box, crop: [vueImage.width, vueImage.height], ...(differentPixels || geometryDiff.length ? { root: vue.root, ...(process.env.UI5_POPOVER_DEBUG === '1' ? { metrics: vue.metrics } : {}) } : {}) }, differentPixels, geometryDiff })}\n`)
      if (process.env.UI5_POPOVER_CAPTURE_DIR) {
        const { mkdir, writeFile } = await import('node:fs/promises')
        await mkdir(process.env.UI5_POPOVER_CAPTURE_DIR, { recursive: true })
        await writeFile(join(process.env.UI5_POPOVER_CAPTURE_DIR, `popover-${density}-${placement.name}-sap.png`), sap.png)
        await writeFile(join(process.env.UI5_POPOVER_CAPTURE_DIR, `popover-${density}-${placement.name}-vue.png`), vue.png)
        await writeFile(join(process.env.UI5_POPOVER_CAPTURE_DIR, `popover-${density}-${placement.name}-diff.png`), PNG.sync.write(diff))
      }
      if (differentPixels || geometryDiff.length)
        process.exitCode = 1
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
  const expected = new URL(url)
  await waitFor(() => evaluate(`location.pathname === ${JSON.stringify(expected.pathname)}`), `navigation to ${url}`)
  await waitFor(() => evaluate('document.readyState === "complete"'), `page ${url}`)
}

async function evaluate(expression) {
  const result = await client.Runtime.evaluate({ expression, awaitPromise: true, returnByValue: true })
  if (result.exceptionDetails)
    throw new Error(result.exceptionDetails.exception?.description || result.exceptionDetails.text)
  return result.result.value
}

async function capture(selector) {
  const details = await evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)}),r=e?.getBoundingClientRect();if(!r)return null;const selectors=['.sapMPopoverHeader','.sapMPopoverHeader .sapMBar','.sapMPopoverHeader .sapMBarMiddle','.sapMPopoverHeader .sapMBarMiddle .sapMBarContainer','.sapMPopoverHeader .sapMBarLeft','.sapMPopoverHeader .sapMBarRight','.sapMPopoverHeader .sapMTitle','.sapMPopoverHeaderTitle','.sapMPopoverHeader .sapMBtn','.sapMPopoverHeader .sapMBtnContent','.sapMPopoverCont','.sapMPopoverScroll','.sapMText'];return{box:{x:r.x,y:r.y,width:r.width,height:r.height},root:{className:e.className,inline:e.style.cssText,computed:{left:getComputedStyle(e).left,right:getComputedStyle(e).right,position:getComputedStyle(e).position,direction:getComputedStyle(e).direction,placement:window.popover?._getCalculatedPlacement?.()},anchor:(()=>{const a=document.querySelector("#popover-trigger"),b=a?.getBoundingClientRect();return b&&{x:b.x,y:b.y,width:b.width,height:b.height}})()},metrics:selectors.map(s=>{const n=e.querySelector(s),b=n?.getBoundingClientRect(),c=n&&getComputedStyle(n);return{selector:s,className:n?.className,text:n?.textContent,fontWeight:c?.fontWeight,letterSpacing:c?.letterSpacing,textShadow:c?.textShadow,box:b&&{x:b.x-r.x,y:b.y-r.y,width:b.width,height:b.height},scrollWidth:n?.scrollWidth,clientWidth:n?.clientWidth,font:c?.font,fontFamily:c?.fontFamily,fontSize:c?.fontSize,lineHeight:c?.lineHeight,display:c?.display,verticalAlign:c?.verticalAlign,padding:c?.padding,margin:c?.margin,boxShadow:c?.boxShadow}}).filter(m=>m.box)}})()`)
  const box = details?.box
  if (!box)
    throw new Error(`Cannot capture missing ${selector}`)
  const screenshot = await client.Page.captureScreenshot({ format: 'png', fromSurface: true, captureBeyondViewport: false })
  const source = PNG.sync.read(Buffer.from(screenshot.data, 'base64'))
  const imageWidth = Math.ceil(box.width)
  const imageHeight = Math.ceil(box.height)
  const cropped = new PNG({ width: imageWidth, height: imageHeight })
  PNG.bitblt(source, cropped, Math.max(0, Math.round(box.x)), Math.max(0, Math.round(box.y)), imageWidth, imageHeight, 0, 0)
  return { box, root: details.root, metrics: details.metrics, png: PNG.sync.write(cropped) }
}

async function waitFor(predicate, label, timeout = 60000) {
  const started = Date.now()
  while (Date.now() - started < timeout) {
    const result = await predicate()
    if (result)
      return result
    await delay(100)
  }
  throw new Error(`Timed out waiting for ${label}`)
}
