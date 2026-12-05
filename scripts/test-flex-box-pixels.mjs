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
const storybook = process.env.UI5_STORYBOOK_URL || 'http://localhost:6006'
const viewport = { width: 900, height: 640, screenWidth: 900, screenHeight: 640, deviceScaleFactor: 1, mobile: false }
const edgePath = [
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(path => path && existsSync(path))
if (!edgePath)
  throw new Error('Microsoft Edge was not found.')

const states = [
  { name: 'default', story: 'default', settings: { width: '22rem', gap: '0.5rem', alignItems: 'Center' } },
  { name: 'column', story: 'column', settings: { width: '22rem', gap: '0.5rem', alignItems: 'Start', direction: 'Column' } },
  { name: 'wrapping', story: 'wrapping', settings: { width: '12rem', gap: '0.5rem', wrap: 'Wrap' } },
  { name: 'list', story: 'list-render-type', settings: { width: '22rem', gap: '0.5rem', alignItems: 'Center', renderType: 'List' } },
  { name: 'bare', story: 'default', settings: { width: '22rem', gap: '0.5rem', alignItems: 'Center', renderType: 'Bare' }, args: 'renderType:Bare' },
]
const referenceHtml = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script><style>html,body{margin:0}body.sapUiBody{min-height:100vh}</style></head><body class="sapUiBody"><main id="mount"></main><script>sap.ui.getCore().attachInit(function(){window.render=function(density,settings){document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');if(window.flex){window.flex.destroy();sap.ui.getCore().applyChanges()}var items=['First','Second','Third'].map(text=>new sap.ui.core.HTML({content:'<div class="sample-item">'+text+'</div>'}));window.flex=new sap.m.FlexBox({id:'sap-flexbox-reference',items:items,...settings});window.flex.placeAt('mount');sap.ui.getCore().applyChanges();window.ready=true}})</script></body></html>`
const server = (await import('node:http')).createServer((_request, response) => {
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
  response.end(referenceHtml)
})
const temp = await mkdtemp(join(tmpdir(), 'ui5-flexbox-pixels-'))
const profile = join(temp, 'edge-profile')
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
  await client.Page.addScriptToEvaluateOnNewDocument({ source: `(()=>{const descriptor=Object.getOwnPropertyDescriptor(CSSStyleDeclaration.prototype,'gap');if(!descriptor?.set)return;Object.defineProperty(CSSStyleDeclaration.prototype,'gap',{configurable:descriptor.configurable,enumerable:descriptor.enumerable,get(){return descriptor.get?.call(this)},set(value){const writes=this.__ui5FlexGapWrites||(this.__ui5FlexGapWrites=[]);writes.push(String(value));descriptor.set.call(this,value)}})})()` })
  await client.Page.setDeviceMetricsOverride(viewport)
  for (const density of ['cozy', 'compact']) {
    for (const state of states) {
      await navigate(`http://127.0.0.1:${server.address().port}/`)
      await waitFor(() => evaluate('typeof window.render === "function"'), 'SAPUI5 bootstrap')
      await evaluate(`render(${JSON.stringify(density)},${JSON.stringify(state.settings)})`)
      await waitFor(() => evaluate('Boolean(document.querySelector("#sap-flexbox-reference.sapMFlexBox"))'), 'SAPUI5 FlexBox')
      await waitFor(() => evaluate('document.fonts.status === "loaded"'), 'SAPUI5 fonts')
      const sapMetrics = await evaluate('(()=>{const root=document.querySelector("#sap-flexbox-reference"),style=e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();return{tag:e.tagName,className:e.className,rect:{x:r.x,y:r.y,width:r.width,height:r.height},font:s.font,fontFamily:s.fontFamily,fontSize:s.fontSize,lineHeight:s.lineHeight,display:s.display,flexDirection:s.flexDirection,gap:s.gap,alignItems:s.alignItems,justifyContent:s.justifyContent}};return{html:root?.outerHTML,root:root&&style(root),children:[...root.children].map(style),fonts:[...document.fonts].map(f=>({family:f.family,status:f.status,weight:f.weight}))}})()')
      const sap = await capture('#sap-flexbox-reference')

      const storyArgs = state.args ?? Object.entries(state.settings).map(([name, value]) => `${name}:${value}`).join(';')
      const args = `&args=${encodeURIComponent(storyArgs)}`
      await navigate(`${storybook}/iframe.html?id=sap-m-flexbox--${state.story}&viewMode=story&globals=ui5Density:${density}${args}`)
      await waitFor(() => evaluate('Boolean(document.querySelector(".sapMFlexBox"))'), 'Vue FlexBox')
      await waitFor(() => evaluate('document.fonts.status === "loaded"'), 'Vue fonts')
      await evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
      const actual = await capture('.sapMFlexBox')
      const referencePng = PNG.sync.read(sap.png)
      const actualPng = PNG.sync.read(actual.png)
      const diffImage = referencePng.width === actualPng.width && referencePng.height === actualPng.height ? new PNG({ width: referencePng.width, height: referencePng.height }) : undefined
      const differentPixels = diffImage ? pixelmatch(referencePng.data, actualPng.data, diffImage.data, referencePng.width, referencePng.height, { threshold: 0.1 }) : -1
      if (differentPixels !== 0 || Math.ceil(sap.width) !== Math.ceil(actual.width) || Math.ceil(sap.height) !== Math.ceil(actual.height)) {
        const metrics = await evaluate('(()=>{const root=document.querySelector(".sapMFlexBox"),style=e=>{const s=getComputedStyle(e),r=e.getBoundingClientRect();return{tag:e.tagName,className:e.className,rect:{x:r.x,y:r.y,width:r.width,height:r.height},font:s.font,fontFamily:s.fontFamily,fontSize:s.fontSize,lineHeight:s.lineHeight,display:s.display,flexDirection:s.flexDirection,gap:s.gap,alignItems:s.alignItems,justifyContent:s.justifyContent}};const component=root?.__vueParentComponent,chain=[];for(let current=component;current;current=current.parent)chain.push({name:current.type?.name,props:current.props,vnodeProps:current.vnode?.props,subTreeTag:current.subTree?.el?.tagName,subTreeId:current.subTree?.el?.id,subTreeClass:current.subTree?.el?.className,subTreeStyle:current.subTree?.props?.style,exposesGap:typeof current.exposed?.getGap==="function"});return{html:root?.outerHTML,gapWrites:root?.__ui5FlexGapWrites,componentChain:chain,exposedGap:component?.exposed?.getGap?.(),root:root&&style(root),children:[...root.children].map(style),fonts:[...document.fonts].map(f=>({family:f.family,status:f.status,weight:f.weight}))}})()')
        const gapMutation = await evaluate('(async()=>{const root=document.querySelector(".sapMFlexBox"),api=root?.__vueParentComponent?.exposed,before=root?.style.gap,previous=api?.getGap?.();api?.setGap?.("1.25rem");await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));const afterApi=root?.style.gap;root.style.setProperty("gap","0.5rem");const afterManual=root?.style.gap,computed=getComputedStyle(root).gap;api?.setGap?.(previous);return{previous,before,afterApi,afterManual,computed,cssSupports:CSS.supports("gap","0.5rem")}})()')
        if (process.env.UI5_FLEXBOX_CAPTURE_DIR) {
          const directory = process.env.UI5_FLEXBOX_CAPTURE_DIR
          await mkdir(directory, { recursive: true })
          await writeFile(join(directory, `${density}-${state.name}-sap.png`), sap.png)
          await writeFile(join(directory, `${density}-${state.name}-vue.png`), actual.png)
          if (diffImage)
            await writeFile(join(directory, `${density}-${state.name}-diff.png`), PNG.sync.write(diffImage))
          await writeFile(join(directory, `${density}-${state.name}-metrics.json`), JSON.stringify({ sap: sapMetrics, vue: metrics, gapMutation }, null, 2))
        }
        throw new Error(`${density}/${state.name}: ${differentPixels} differing pixels; SAP ${sap.width}x${sap.height}, Vue ${actual.width}x${actual.height}; metrics ${JSON.stringify({ sap: sapMetrics, vue: metrics, gapMutation })}`)
      }
      process.stdout.write(`PASS ${density}/${state.name}: exact SAPUI5 pixels (${sap.width}x${sap.height})\n`)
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
  await rm(temp, { recursive: true, force: true }).catch(error => console.warn('Could not remove temporary Edge profile:', error))
}

async function navigate(url) {
  await client.Page.navigate({ url })
  await waitFor(() => evaluate('document.readyState !== "loading"'), `page ${url}`)
}

async function evaluate(expression) {
  const result = await client.Runtime.evaluate({ expression, awaitPromise: true, returnByValue: true })
  if (result.exceptionDetails)
    throw new Error(result.exceptionDetails.text || result.exceptionDetails.exception?.description || 'Browser evaluation failed')
  return result.result.value
}

async function capture(selector) {
  const rect = await evaluate(`(()=>{const r=document.querySelector(${JSON.stringify(selector)})?.getBoundingClientRect();return r&&{x:r.x,y:r.y,width:r.width,height:r.height}})()`)
  if (!rect)
    throw new Error(`Could not measure ${selector}.`)
  const screenshot = await client.Page.captureScreenshot({ format: 'png', captureBeyondViewport: true, clip: { ...rect, scale: 1 } })
  return { ...rect, png: Buffer.from(screenshot.data, 'base64') }
}

async function waitFor(callback, label) {
  for (let attempt = 0; attempt < 180; attempt++) {
    const result = await callback()
    if (result)
      return result
    await delay(100)
  }
  throw new Error(`Timed out waiting for ${label}.`)
}
