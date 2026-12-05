/* eslint unused-imports/no-unused-vars: off */
import { Buffer } from 'node:buffer'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, resolve, sep } from 'node:path'
import process from 'node:process'
import { ui5CdnOrigin } from './ui5-cdn-cache.mjs'

const require = createRequire(import.meta.url)
const CDP = require('chrome-remote-interface')
const pixelmatchModule = require('pixelmatch')

const pixelmatch = pixelmatchModule.default ?? pixelmatchModule
const { PNG } = require('pngjs')

const viewport = { width: 756, height: 488, deviceScaleFactor: 1, mobile: false }
const storybookUrl = process.env.UI5_STORYBOOK_URL || 'http://127.0.0.1:6006'
const keepDebugOutput = process.env.UI5_KEEP_INTERACTIVE_RESIZER_PIXELS === '1'
const edgePath = [
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(path => path && existsSync(path))
if (!edgePath)
  throw new Error('Microsoft Edge was not found.')

const referenceHtml = `<!doctype html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m,sap.ui.table" data-sap-ui-theme="sap_horizon" data-sap-ui-language="en" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script>
<style>html,body{margin:0}body.sapUiBody{min-height:100vh}#page{box-sizing:border-box;width:756px;height:488px;padding:0 16px;background:#f5f6f7}#table{width:672px}</style></head>
<body class="sapUiBody sapUiSizeCompact"><main id="page"><div id="table"></div></main><script>sap.ui.getCore().attachInit(function(){
const table=new sap.ui.table.Table({width:'672px',title:'Interactive row mode',selectionMode:'None',rowMode:new sap.ui.table.rowmodes.Interactive({rowCount:10,minRowCount:5,maxRowCount:24}),columns:[
new sap.ui.table.Column({width:'9rem',label:new sap.m.Label({text:'Product Id'}),template:new sap.m.Text({text:'{ProductId}'})}),
new sap.ui.table.Column({width:'14rem',label:new sap.m.Label({text:'Product'}),template:new sap.m.Text({text:'{Name}'})}),
new sap.ui.table.Column({width:'7rem',label:new sap.m.Label({text:'Quantity'}),template:new sap.m.Text({text:'{Quantity}'})}),
new sap.ui.table.Column({width:'13rem',label:new sap.m.Label({text:'Supplier'}),template:new sap.m.Text({text:'{Supplier}'})})
]});window.referenceTable=table;table.setModel(new sap.ui.model.json.JSONModel({rows:Array.from({length:40},(_,i)=>({ProductId:'HT-'+(1000+i),Name:'Product row '+(i+1),Quantity:i+10,Supplier:['Very Best Screens','Technocom','Smartcards'][i%3]}))}));table.bindRows('/rows');table.placeAt('table');sap.ui.getCore().applyChanges();window.resizerReferenceReady=true;
});</script></body></html>`

const tempRoot = await mkdtemp(join(tmpdir(), 'ui5-row-resizer-pixels-'))
const profileDir = join(tempRoot, 'edge-profile')
let edge
let client
let debuggingPort
let target

function wait(milliseconds) {
  return new Promise(resolveWait => setTimeout(resolveWait, milliseconds))
}
async function waitFor(check, description, timeout = 90_000) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    const result = await check()
    if (result)
      return result
    await wait(100)
  }
  throw new Error(`Timed out waiting for ${description}`)
}
async function evaluate(expression) {
  const { result, exceptionDetails } = await client.Runtime.evaluate({ expression, awaitPromise: true, returnByValue: true })
  if (exceptionDetails)
    throw new Error(exceptionDetails.exception?.description || exceptionDetails.text)
  return result.value
}
async function navigate(url) {
  await client.Page.navigate({ url })
  await waitFor(async () => {
    const page = (await CDP.List({ port: debuggingPort })).find(candidate => candidate.type === 'page' && candidate.url === url)
    if (!page)
      return false
    if (page.id !== target.id) {
      await client.close()
      target = page
      client = await CDP({ host: '127.0.0.1', port: debuggingPort, target: target.id })
      await Promise.all([client.Page.enable(), client.Runtime.enable()])
      await client.Page.setDeviceMetricsOverride(viewport)
    }
    return evaluate('document.readyState !== "loading"')
  }, `page load ${url}`)
}
async function capture(selector, label) {
  await evaluate('document.fonts ? document.fonts.ready : Promise.resolve()')
  const rect = await evaluate(`(() => {
    const element=[...document.querySelectorAll(${JSON.stringify(selector)})].find(node=>{const r=node.getBoundingClientRect();return r.width>0&&r.height>0&&getComputedStyle(node).display!=='none'});
    if(!element)return null;const r=element.getBoundingClientRect();const style=getComputedStyle(element);
    const grip=element.querySelector('.sapUiTableHeightResizerGripIcon');const g=grip?.getBoundingClientRect();const gs=grip?getComputedStyle(grip):null;
    const icon=grip?.querySelector('.sapUiIcon')??grip;const is=icon?getComputedStyle(icon):null;const before=element.querySelector('.sapUiTableHeightResizerDecorationBefore');const after=element.querySelector('.sapUiTableHeightResizerDecorationAfter');
    const ir=icon?.getBoundingClientRect();
    return {x:r.x,y:r.y,width:r.width,height:r.height,box:{background:style.backgroundColor,borderTop:style.borderTop,borderBottom:style.borderBottom},grip:g?{x:g.x-r.x,y:g.y-r.y,width:g.width,height:g.height,border:gs.border,borderRadius:gs.borderRadius,background:gs.backgroundColor,icon:ir?{x:ir.x-r.x,y:ir.y-r.y,width:ir.width,height:ir.height,color:is?.color,font:is?.font,fontFamily:is?.fontFamily,fontSize:is?.fontSize,lineHeight:is?.lineHeight,content:getComputedStyle(icon,'::before').content}:null,before:getComputedStyle(before).backgroundImage,after:getComputedStyle(after).backgroundImage}:null};
  })()`)
  if (!rect)
    throw new Error(`Could not find visible ${label} (${selector}).`)
  const clip = { x: Math.max(0, Math.floor(rect.x)), y: Math.max(0, Math.floor(rect.y - 4)), width: Math.ceil(rect.width), height: Math.ceil(rect.height + 8), scale: 1 }
  await evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
  const screenshot = await client.Page.captureScreenshot({ format: 'png', fromSurface: true, captureBeyondViewport: true, clip })
  return { png: Buffer.from(screenshot.data, 'base64'), rect }
}
async function removeTempRoot() {
  const tempBase = resolve(tmpdir())
  const resolvedTempRoot = resolve(tempRoot)
  if (!resolvedTempRoot.startsWith(`${tempBase}${sep}`))
    throw new Error(`Refusing to remove output outside OS temp: ${resolvedTempRoot}`)
  for (let attempt = 0; attempt < 12; attempt++) {
    try {
      await rm(resolvedTempRoot, { recursive: true, force: true })
      return
    }
    catch (error) {
      if (attempt === 11 || !['EBUSY', 'EPERM', 'EACCES'].includes(error?.code))
        throw error
      await wait(250)
    }
  }
}

try {
  edge = spawn(edgePath, ['--headless=new', '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1', `--user-data-dir=${profileDir}`, '--disable-extensions', '--no-first-run', '--no-default-browser-check', `--window-size=${viewport.width},${viewport.height}`, '--force-device-scale-factor=1', '--disable-crash-reporter', '--disable-breakpad', 'about:blank'], { stdio: 'ignore', windowsHide: true })
  debuggingPort = await waitFor(async () => {
    const content = await readFile(join(profileDir, 'DevToolsActivePort'), 'utf8').catch(() => '')
    const port = Number(content.split(/\r?\n/, 1)[0])
    return Number.isInteger(port) && port > 0 ? port : false
  }, 'Edge remote debugging port')
  target = await CDP.New({ port: debuggingPort, url: 'about:blank' })
  client = await CDP({ host: '127.0.0.1', port: debuggingPort, target: target.id })
  await Promise.all([client.Page.enable(), client.Runtime.enable()])
  await client.Page.setDeviceMetricsOverride(viewport)

  await navigate(`${storybookUrl}/iframe.html?id=sap-ui-table-table--interactive-rows&viewMode=story`)
  await waitFor(async () => evaluate('Boolean(document.querySelector(".sapUiTableHeightResizer"))'), 'Vue interactive row resizer')
  await evaluate(`(() => {
    document.body.style.margin='0';
    const storyRoot=document.querySelector('#storybook-root');
    if(storyRoot){Object.assign(storyRoot.style,{boxSizing:'border-box',width:'756px',maxWidth:'none',minHeight:'488px',margin:'0',padding:'0 16px',background:'#f5f6f7'});}
    const fixtureStyle=document.createElement('style');
    fixtureStyle.textContent='.sapUiTable{width:672px!important}';
    document.head.append(fixtureStyle);
    const table=document.querySelector('.sapUiTable');
    if(!table)throw new Error('Vue GridTable root is unavailable');
  })()`)
  await waitFor(async () => evaluate('document.querySelector(".sapUiTable")?.getBoundingClientRect().width===672'), 'Vue table width normalization')
  const vue = await capture('.sapUiTableHeightResizer', 'Vue Interactive row resizer')

  await evaluate(`document.open();document.write(${JSON.stringify(referenceHtml)});document.close()`)
  await waitFor(async () => evaluate('window.resizerReferenceReady===true'), 'SAPUI5 1.153 Interactive row mode', 30_000)
  await waitFor(async () => evaluate(`(() => [...document.fonts].some(font=>font.family.replace(/["']/g,'')==='72'&&font.status==='loaded'))()`), 'SAP Horizon font')
  const sap = await capture('.sapUiTableHeightResizer', 'SAPUI5 Interactive row resizer')

  const sapPng = PNG.sync.read(sap.png)
  const vuePng = PNG.sync.read(vue.png)
  const comparableGeometry = rect => ({ x: rect.x, y: rect.y, width: rect.width, height: rect.height, box: rect.box, grip: rect.grip })
  if (JSON.stringify(comparableGeometry(sap.rect)) !== JSON.stringify(comparableGeometry(vue.rect)))
    throw new Error(`Interactive row resizer geometry/styles differ: SAP ${JSON.stringify(sap.rect)}; Vue ${JSON.stringify(vue.rect)}`)
  if (sapPng.width !== vuePng.width || sapPng.height !== vuePng.height)
    throw new Error(`Interactive row resizer screenshot size differs: SAP ${sapPng.width}x${sapPng.height}; Vue ${vuePng.width}x${vuePng.height}`)
  const diff = new PNG({ width: sapPng.width, height: sapPng.height })
  const differingPixels = pixelmatch(sapPng.data, vuePng.data, diff.data, sapPng.width, sapPng.height, { threshold: 0.25 })
  const ratio = differingPixels / (sapPng.width * sapPng.height)
  console.log(`Interactive row resizer: ${sapPng.width}x${sapPng.height}, ${differingPixels} differing pixels (${(ratio * 100).toFixed(3)}%); SAP ${JSON.stringify(sap.rect)}; Vue ${JSON.stringify(vue.rect)}`)
  if (keepDebugOutput) {
    await writeFile(join(tempRoot, 'sap-resizer.png'), sap.png)
    await writeFile(join(tempRoot, 'vue-resizer.png'), vue.png)
    await writeFile(join(tempRoot, 'resizer-diff.png'), PNG.sync.write(diff))
    console.log(`Debug captures: ${tempRoot}`)
  }
  if (ratio > 0.0025)
    throw new Error('Interactive row resizer exceeds the 0.25% pixel-difference threshold.')
}
finally {
  await client?.close().catch(() => {})
  if (target)
    await CDP.Close({ id: target.id, port: debuggingPort }).catch(() => {})
  if (edge && edge.exitCode === null) {
    edge.kill()
    await new Promise(resolveExit => edge.once('exit', resolveExit))
  }
  if (!keepDebugOutput)
    await removeTempRoot()
}
