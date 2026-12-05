import { Buffer } from 'node:buffer'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { ui5CdnOrigin } from './ui5-cdn-cache.mjs'

/* eslint import/newline-after-import: off, unused-imports/no-unused-vars: off, style/quotes: off */
const require = createRequire(import.meta.url)
const CDP = require('chrome-remote-interface')
const pixelmatchModule = require('pixelmatch')
const pixelmatch = pixelmatchModule.default ?? pixelmatchModule
const { PNG } = require('pngjs')
const storybook = process.env.UI5_STORYBOOK_URL || 'http://localhost:6007'
const viewport = { width: 900, height: 640, screenWidth: 900, screenHeight: 640, deviceScaleFactor: 1, mobile: false }
const edgePath = [
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(path => path && existsSync(path))
if (!edgePath)
  throw new Error('Microsoft Edge was not found.')

const referenceHtml = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script><style>html,body{margin:0}body.sapUiBody{min-height:100vh}</style></head><body class="sapUiBody"><main id="mount"></main><script>sap.ui.getCore().attachInit(function(){window.render=function(density,active,design,busy){document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');if(window.sapToolbar){window.sapToolbar.destroy();sap.ui.getCore().applyChanges()}window.sapToolbar=new sap.m.Toolbar({id:'sap-toolbar-reference',width:'360px',active,design,style:design==='Transparent'?'Clear':'Standard',busy,busyIndicatorDelay:0,content:[new sap.m.Button({text:'Create',type:'Emphasized'}),new sap.m.ToolbarSpacer(),new sap.m.ToolbarSeparator(),new sap.m.Button({text:'Settings',icon:'sap-icon://action-settings'})]});window.sapToolbar.placeAt('mount');sap.ui.getCore().applyChanges();document.documentElement.setAttribute('data-sap-ui-animation-mode','none');window.ready=true}})</script></body></html>`

const server = (await import('node:http')).createServer((_request, response) => {
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
  response.end(referenceHtml)
})
const temp = await mkdtemp(join(tmpdir(), 'ui5-toolbar-pixels-'))
const profile = join(temp, 'edge-profile')
let edge
let client
try {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  edge = spawn(edgePath, ['--headless=new', '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1', `--user-data-dir=${profile}`, '--disable-extensions', '--no-first-run', '--no-default-browser-check', `--window-size=${viewport.width},${viewport.height}`, '--force-device-scale-factor=1', 'about:blank'], { stdio: 'ignore', windowsHide: true })
  const portFile = join(profile, 'DevToolsActivePort')
  const port = await waitFor(async () => {
    try {
      const value = Number((await readFile(portFile, 'utf8')).split(/\r?\n/, 1)[0])
      return Number.isInteger(value) && value > 0 ? value : false
    }
    catch {
      return false
    }
  }, 'Edge debugging port')
  const target = await waitFor(async () => (await CDP.List({ port })).find(item => item.type === 'page'), 'Edge page')
  client = await CDP({ host: '127.0.0.1', port, target: target.id })
  await Promise.all([client.Page.enable(), client.Runtime.enable()])
  await client.Page.setDeviceMetricsOverride(viewport)

  for (const density of ['cozy', 'compact']) {
    for (const state of [{ name: 'default', active: false, design: 'Auto' }, { name: 'active', active: true, design: 'Auto' }, { name: 'info', active: false, design: 'Info' }, { name: 'transparent', active: false, design: 'Transparent' }, { name: 'busy', active: false, design: 'Auto', busy: true }]) {
      await navigate(`http://127.0.0.1:${server.address().port}/`)
      await waitFor(() => evaluate('typeof window.render === "function"'), 'SAPUI5 Toolbar renderer')
      await evaluate(`render(${JSON.stringify(density)},${state.active},${JSON.stringify(state.design)},${Boolean(state.busy)})`)
      const referenceStyles = await evaluate('(()=>{const e=document.querySelector(".sapMTB"),s=getComputedStyle(e),r=e.getBoundingClientRect();return{className:e.className,rect:{x:r.x,y:r.y,width:r.width,height:r.height},height:s.height,padding:s.padding,minHeight:s.minHeight,boxSizing:s.boxSizing,lineHeight:s.lineHeight,cssHeight:s.getPropertyValue("--sapElement_LineHeight"),toolbarHeight:s.getPropertyValue("--_sap_m_Toolbar_Height")}})()')
      const referenceChildren = await evaluate('([...document.querySelectorAll(".sapMTB .sapMBarChild")]).map(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e),inner=e.querySelector(".sapMBtnInner"),text=e.querySelector(".sapMBtnContent"),bs=inner&&getComputedStyle(inner),ts=text&&getComputedStyle(text);return{tag:e.tagName,className:e.className,text:e.textContent?.trim(),x:r.x,width:r.width,marginLeft:s.marginLeft,marginRight:s.marginRight,button:inner&&{width:inner.getBoundingClientRect().width,font:bs.font,fontSize:bs.fontSize,padding:bs.padding,border:bs.border,textFont:ts.font,textLineHeight:ts.lineHeight}}})')
      const reference = await capture('.sapMTB')

      await navigate(`${storybook}/iframe.html?id=sap-m-toolbar--${state.name}&viewMode=story`)
      await waitFor(() => evaluate('Boolean(document.querySelector(".sapMTB .sapMBtn"))'), 'Vue Toolbar Storybook story')
      await evaluate(`(() => {const root=document.querySelector('.sapMTB');document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.documentElement.setAttribute('data-sap-ui-animation-mode','none');root.style.width='360px'})()`)
      await evaluate('document.fonts ? document.fonts.ready : Promise.resolve()')
      const actual = await capture('.sapMTB')
      const actualChildren = await evaluate('([...document.querySelectorAll(".sapMTB .sapMBarChild")]).map(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e),inner=e.querySelector(".sapMBtnInner"),text=e.querySelector(".sapMBtnContent"),bs=inner&&getComputedStyle(inner),ts=text&&getComputedStyle(text);return{tag:e.tagName,className:e.className,text:e.textContent?.trim(),x:r.x,width:r.width,marginLeft:s.marginLeft,marginRight:s.marginRight,button:inner&&{width:inner.getBoundingClientRect().width,font:bs.font,fontSize:bs.fontSize,padding:bs.padding,border:bs.border,textFont:ts.font,textLineHeight:ts.lineHeight}}})')
      const sap = PNG.sync.read(reference.png)
      const vue = PNG.sync.read(actual.png)
      const diff = sap.width === vue.width && sap.height === vue.height ? new PNG({ width: sap.width, height: sap.height }) : undefined
      const differentPixels = diff ? pixelmatch(sap.data, vue.data, diff.data, sap.width, sap.height, { threshold: 0.05 }) : -1
      if (differentPixels || reference.width !== actual.width || reference.height !== actual.height) {
        const styles = await evaluate('(()=>[...document.querySelectorAll(".sapMTB")].map(e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();return{className:e.className,rect:{x:r.x,y:r.y,width:r.width,height:r.height},height:s.height,padding:s.padding,minHeight:s.minHeight,boxSizing:s.boxSizing,lineHeight:s.lineHeight,cssHeight:s.getPropertyValue("--sapElement_LineHeight"),toolbarHeight:s.getPropertyValue("--_sap_m_Toolbar_Height")}}))()')
        const busyOverlay = state.busy ? await evaluate('(()=>[...document.querySelectorAll(".sapUiBlockLayer.sapUiLocalBusyIndicator")].map(e=>{const r=e.getBoundingClientRect(),s=getComputedStyle(e);return{className:e.className,id:e.id,rect:{x:r.x,y:r.y,width:r.width,height:r.height},position:s.position,inset:[s.top,s.right,s.bottom,s.left],background:s.backgroundColor,opacity:s.opacity,zIndex:s.zIndex,role:e.getAttribute("role"),label:e.getAttribute("aria-label"),valueText:e.getAttribute("aria-valuetext")}}))()') : undefined
        if (process.env.UI5_TOOLBAR_CAPTURE_DIR) {
          const { mkdir, writeFile } = await import('node:fs/promises')
          await mkdir(process.env.UI5_TOOLBAR_CAPTURE_DIR, { recursive: true })
          await writeFile(join(process.env.UI5_TOOLBAR_CAPTURE_DIR, `toolbar-${density}-${state.name}-sap.png`), reference.png)
          await writeFile(join(process.env.UI5_TOOLBAR_CAPTURE_DIR, `toolbar-${density}-${state.name}-vue.png`), actual.png)
          if (diff)
            await writeFile(join(process.env.UI5_TOOLBAR_CAPTURE_DIR, `toolbar-${density}-${state.name}-diff.png`), PNG.sync.write(diff))
        }
        throw new Error(`${density}/${state.name}: ${differentPixels} differing pixels; SAP ${sap.width}x${sap.height} ${JSON.stringify({ ...referenceStyles, children: referenceChildren })}, Vue ${vue.width}x${vue.height} ${JSON.stringify({ ...styles[0], children: actualChildren })}, busy overlays ${JSON.stringify(busyOverlay)}`)
      }
      process.stdout.write(`PASS ${density}/${state.name}: exact SAPUI5 pixels (${sap.width}x${sap.height})\n`)
    }
  }
}
finally {
  await client?.close().catch(() => {})
  server.close()
  if (edge && edge.exitCode == null) {
    const exited = once(edge, 'exit')
    edge.kill()
    await Promise.race([exited, new Promise(resolve => setTimeout(resolve, 3000))])
  }
  await rm(temp, { recursive: true, force: true, maxRetries: 10, retryDelay: 250 }).catch(() => {})
}

async function navigate(url) {
  await client.Page.navigate({ url })
  await waitFor(() => evaluate('document.readyState !== "loading"'), `page ${url}`)
}

async function evaluate(expression) {
  const result = await client.Runtime.evaluate({ expression, awaitPromise: true, returnByValue: true })
  if (result.exceptionDetails)
    throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text)
  return result.result.value
}

async function capture(selector) {
  await evaluate('document.fonts ? document.fonts.ready : Promise.resolve()')
  await evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
  const bounds = await evaluate(`(() => {const r=document.querySelector(${JSON.stringify(selector)})?.getBoundingClientRect();return r&&{x:r.x,y:r.y,width:r.width,height:r.height}})()`)
  if (!bounds?.width || !bounds?.height)
    throw new Error(`Could not measure ${selector}.`)
  const result = await client.Page.captureScreenshot({ format: 'png', fromSurface: true, captureBeyondViewport: true, clip: { ...bounds, scale: 1 } })
  return { ...bounds, png: Buffer.from(result.data, 'base64') }
}

async function waitFor(callback, label, timeout = 45_000) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    const result = await callback().catch(() => false)
    if (result)
      return result
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  throw new Error(`Timed out waiting for ${label}.`)
}
