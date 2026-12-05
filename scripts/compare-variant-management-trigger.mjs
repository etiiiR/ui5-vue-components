import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { setTimeout as delay } from 'node:timers/promises'

/* eslint import/newline-after-import: off, unused-imports/no-unused-vars: off, antfu/if-newline: off, style/max-statements-per-line: off, node/prefer-global/buffer: off */
const require = createRequire(import.meta.url)
const CDP = require('chrome-remote-interface')
const pixelmatchModule = require('pixelmatch')
const pixelmatch = pixelmatchModule.default ?? pixelmatchModule
const { PNG } = require('pngjs')
const edgePath = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync)
const [viewportWidth, viewportHeight] = process.env.UI5_VARIANT_VIEWPORT?.split('x').map(Number) ?? [1000, 720]
const viewport = { width: viewportWidth, height: viewportHeight, screenWidth: viewportWidth, screenHeight: viewportHeight, deviceScaleFactor: 1, mobile: false }
const storybook = process.env.UI5_STORYBOOK_URL || 'http://localhost:6007'
const densities = process.env.UI5_VARIANT_DENSITIES?.split(',') ?? ['cozy', 'compact']
const rtl = process.env.UI5_VARIANT_RTL === '1'
const busyVariant = process.env.UI5_VARIANT_BUSY === '1'
const errorState = process.env.UI5_VARIANT_ERROR_STATE === '1'
const managementDialog = process.env.UI5_VARIANT_COMPARE_MANAGEMENT === '1' || process.argv.includes('--management')
const roleContexts = process.env.UI5_VARIANT_ROLE_CONTEXTS === '1'
const saveAsFromPopover = process.argv.includes('--save-as-from-popover')
const saveAsDialog = process.argv.includes('--save-as') || saveAsFromPopover
const variantPopover = errorState || process.env.UI5_VARIANT_COMPARE_POPOVER === '1' || process.argv.includes('--popover')
if (!edgePath)
  throw new Error('Microsoft Edge was not found.')

const reference = `<!doctype html><html lang="en" dir="${rtl ? 'rtl' : 'ltr'}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script id="sap-ui-bootstrap" src="https://sapui5.hana.ondemand.com/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m,sap.ui.core" data-sap-ui-theme="sap_horizon" data-sap-ui-language="en" data-sap-ui-compat-version="edge" data-sap-ui-rtl="${rtl}" data-sap-ui-async="false"></script><style>html,body{margin:0;width:100%;height:100%;overflow:hidden}body.sapUiBody{min-height:100vh}#target{position:absolute;left:24px;top:24px}</style></head><body class="sapUiBody"><div id="target"></div><script>sap.ui.getCore().attachInit(function(){window.render=function(density){sap.ui.getCore().getConfiguration().setRTL(${rtl});document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');var control=new sap.m.VariantManagement({items:[new sap.m.VariantItem({key:'standard',title:'Standard',favorite:true,contexts:{role:[]}}),new sap.m.VariantItem({key:'personal',title:'My View',favorite:true,remove:true,contexts:${roleContexts ? '{role:[\'finance\']}' : 'undefined'}}),new sap.m.VariantItem({key:'quarterly',title:'Quarterly Analysis',favorite:false})],selectedKey:'personal',defaultKey:'standard',supportContexts:${roleContexts},modified:true,inErrorState:${errorState}});control.placeAt('target');sap.ui.getCore().applyChanges();window.control=control;if(${roleContexts}){var RolesComponent=sap.ui.core.UIComponent.extend('sap.m.VariantManagementRoleCompareComponent',{createContent:function(){return new sap.m.CheckBox({text:'Finance access',selected:true})}});var rolesComponent=new RolesComponent();rolesComponent.getSelectedContexts=function(){return{role:['finance']}};rolesComponent.setSelectedContexts=function(contexts){this._contexts=contexts};rolesComponent.hasErrorsAndShowErrorMessage=function(){return false};window.rolesContainer=new sap.ui.core.ComponentContainer();window.rolesContainer.setComponent(rolesComponent);window.openManageForCompare=function(){control.openManagementDialog(false,'key-user',rolesContainer);sap.ui.getCore().applyChanges()}}}})</script></body></html>`
const variantComponent = await fetch(new URL('/packages/ui5-vue/src/Ui5VariantManagement.vue', storybook)).then(response => response.text())
const vueRuntimeImport = variantComponent.match(/from "([^"]+\/vue\.js(?:\?[^"]*)?)"/)?.[1]
if (!vueRuntimeImport)
  throw new Error('Could not resolve Vue runtime from the active Storybook Vite transform.')
const vuePage = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><style>html,body{margin:0;width:100%;height:100%;overflow:hidden}body.sapUiBody{min-height:100vh}#target{position:absolute;left:24px;top:24px}</style></head><body class="sapUiBody"><div id="target"></div><script type="module">import {createApp} from ${JSON.stringify(vueRuntimeImport)};import Ui5VariantManagement from '/packages/ui5-vue/src/Ui5VariantManagement.vue';import '/packages/ui5-vue/src/style.css';const density=new URLSearchParams(location.search).get('density')||'cozy';document.documentElement.classList.add('sap-desktop');document.documentElement.dir=${JSON.stringify(rtl ? 'rtl' : 'ltr')};document.body.dir=${JSON.stringify(rtl ? 'rtl' : 'ltr')};document.documentElement.classList.toggle('sapUiRtl',${rtl});document.body.classList.toggle('sapUiRtl',${rtl});document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');document.documentElement.classList.toggle('sapUiSizeCondensed',density==='condensed');document.body.classList.toggle('sapUiSizeCondensed',density==='condensed');document.documentElement.classList.toggle('sapUiSizeCozy',density==='cozy');document.body.classList.toggle('sapUiSizeCozy',density==='cozy');createApp(Ui5VariantManagement,{supportContexts:${roleContexts},selectedKey:'personal',defaultKey:'standard',modified:true,inErrorState:${errorState},items:[{key:'standard',title:'Standard',favorite:true,contexts:{role:[]}},{key:'personal',title:'My View',favorite:true,remove:true,contexts:${roleContexts ? '{role:[\'finance\']}' : '{role:[]}'}},{key:'quarterly',title:'Quarterly Analysis',favorite:false}]}).mount('#target');window.variantApi=document.querySelector('.sapMVarMngmt').__vueParentComponent.exposed;window.vueRolesAdapter={selected:{role:['finance']},getSelectedContexts(){return this.selected},setSelectedContexts(contexts){this.selected=contexts},hasErrorsAndShowErrorMessage(){return false}};</script></body></html>`
const busyReference = busyVariant
  ? reference.replace('document.body.classList.toggle(\'sapUiSizeCompact\',density===\'compact\');var control=', 'document.body.classList.toggle(\'sapUiSizeCompact\',density===\'compact\');document.documentElement.setAttribute(\'data-sap-ui-animation-mode\',\'none\');var control=').replace('control.placeAt(\'target\')', 'control.setBusyIndicatorDelay(0);control.setBusy(true);control.placeAt(\'target\')')
  : reference
const busyVuePage = busyVariant
  ? vuePage.replace('document.body.classList.toggle(\'sapUiSizeCompact\',density===\'compact\');document.documentElement.classList.toggle', 'document.body.classList.toggle(\'sapUiSizeCompact\',density===\'compact\');document.documentElement.setAttribute(\'data-sap-ui-animation-mode\',\'none\');document.documentElement.classList.toggle').replace('{selectedKey:\'personal\'', '{busy:true,busyIndicatorDelay:0,selectedKey:\'personal\'')
  : vuePage
const server = (await import('node:http')).createServer(async (request, response) => {
  const pathname = new URL(request.url || '/', 'http://localhost').pathname
  if (pathname === '/reference.html' || pathname === '/') {
    response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
    response.end(busyReference)
    return
  }
  if (pathname === '/vue.html') {
    response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
    response.end(busyVuePage)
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
const temp = await mkdtemp(join(tmpdir(), 'ui5-variant-pixels-'))
const profile = join(temp, 'edge-profile')
let edge
let client
try {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  edge = spawn(edgePath, ['--headless=new', '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1', `--user-data-dir=${profile}`, '--disable-extensions', '--disable-breakpad', '--disable-crash-reporter', '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows', '--no-first-run', '--no-default-browser-check', `--window-size=${viewport.width},${viewport.height}`, '--force-device-scale-factor=1', 'about:blank'], { stdio: 'ignore', windowsHide: true })
  const portFile = join(profile, 'DevToolsActivePort')
  const port = await waitFor(async () => {
    if (!existsSync(portFile)) return false
    try { return Number((await readFile(portFile, 'utf8')).split(/\r?\n/, 1)[0]) }
    catch (error) { if (error && typeof error === 'object' && 'code' in error && error.code === 'EBUSY') return false; throw error }
  }, 'Edge debugging port')
  const target = await waitFor(async () => (await CDP.List({ port })).find(item => item.type === 'page'), 'Edge page')
  client = await CDP({ host: '127.0.0.1', port, target: target.id })
  await Promise.all([client.Page.enable(), client.Runtime.enable(), client.Network.enable()])
  client.Network.loadingFailed(({ requestId, errorText }) => process.stderr.write(`NETWORK ERROR ${requestId}: ${errorText}\n`))
  client.Runtime.exceptionThrown(({ exceptionDetails }) => process.stderr.write(`BROWSER ERROR ${JSON.stringify({ text: exceptionDetails.text, exception: exceptionDetails.exception?.description, url: exceptionDetails.url, line: exceptionDetails.lineNumber, stack: exceptionDetails.exception?.stackTrace })}\n`))
  client.Runtime.consoleAPICalled(({ type, args }) => {
    if (type === 'error') process.stderr.write(`BROWSER CONSOLE ${args.map(arg => arg.value || arg.description || '').join(' ')}\n`)
  })
  await client.Page.setDeviceMetricsOverride(viewport)

  for (const density of densities) {
    await navigate(`http://127.0.0.1:${server.address().port}/reference.html`)
    await waitFor(() => evaluate('typeof window.render === "function"'), 'SAPUI5 bootstrap')
    await evaluate(`render(${JSON.stringify(density)})`)
    await waitFor(() => evaluate('Boolean(document.querySelector(".sapMVarMngmt .sapMVarMngmtLayout"))'), 'SAPUI5 VariantManagement')
    if (busyVariant)
      await waitFor(() => evaluate('Boolean(document.querySelector("#sap-ui-variantmanagement-busyIndicator,.sapMVarMngmt .sapUiLocalBusyIndicator"))'), 'SAPUI5 VariantManagement busy indicator')
    await waitFor(() => evaluate('document.fonts.status === "loaded"'), 'SAPUI5 fonts')
    if (managementDialog) {
      if (roleContexts) {
        await evaluate('openManageForCompare()')
      }
      else {
        await evaluate('document.querySelector(".sapMVarMngmtTitle")?.click()')
        await waitFor(() => evaluate('Boolean(document.querySelector(".sapMVarMngmtPopover"))'), 'SAPUI5 variant list popover before Manage Views')
        await evaluate('control.oVariantManageBtn.firePress();sap.ui.getCore().applyChanges()')
      }
      await waitFor(() => evaluate('Boolean(document.querySelector(".sapMDialogOpen"))'), 'SAPUI5 Manage Views dialog')
    }
    else if (saveAsDialog) {
      if (saveAsFromPopover) {
        await evaluate('document.querySelector(".sapMVarMngmtTitle")?.click()')
        await waitFor(() => evaluate('Boolean(document.querySelector(".sapMVarMngmtPopover"))'), 'SAPUI5 variant list popover before Save As')
        await evaluate('control.oVariantSaveAsBtn.firePress();sap.ui.getCore().applyChanges()')
      }
      else {
        await evaluate('control.openSaveAsDialog();sap.ui.getCore().applyChanges()')
      }
      await waitFor(() => evaluate('Boolean(document.querySelector(".sapMDialogOpen"))'), 'SAPUI5 Save As dialog')
    }
    else if (variantPopover) {
      await evaluate('document.querySelector(".sapMVarMngmt").click()')
      await waitFor(() => evaluate(`Boolean(document.querySelector("${errorState ? '.sapMPopover' : '.sapMVarMngmtPopover'}"))`), 'SAPUI5 variant list popover')
    }
    await evaluate('Promise.all([document.fonts.load(\'14px "72"\'),document.fonts.load(\'16px "SAP-icons"\')])')
    await evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
    await delay(900)
    const popoverCaptureSelector = errorState ? '.sapMPopover' : '.sapMVarMngmtPopover'
    const sap = await captureStable(managementDialog || saveAsDialog ? '.sapMDialogOpen' : variantPopover ? popoverCaptureSelector : '.sapMVarMngmt')
    const sapScrollbar = managementDialog && process.env.UI5_VARIANT_DEBUG_LAYOUT === '1' ? await evaluate('(()=>{const e=document.querySelector(".sapMDialogOpen .sapMDialogSection"),s=e&&getComputedStyle(e),r=e?.getBoundingClientRect();return{htmlClasses:document.documentElement.className,color:s?.scrollbarColor,width:r?.width,height:r?.height,clientWidth:e?.clientWidth,scrollWidth:e?.scrollWidth,clientHeight:e?.clientHeight,scrollHeight:e?.scrollHeight}})()') : undefined
    const sapLayout = managementDialog && process.env.UI5_VARIANT_DEBUG_LAYOUT === '1' ? await measureDialog() : saveAsDialog && process.env.UI5_VARIANT_DEBUG_LAYOUT === '1' ? await measureSaveAsDialog() : undefined
    const sapTextLayout = managementDialog && process.env.UI5_VARIANT_DEBUG_LAYOUT === '1' ? await measureDialogText() : undefined
    const sapControls = managementDialog && process.env.UI5_VARIANT_DEBUG_LAYOUT === '1' ? await measureDialogControls() : undefined
    const sapPopoverLayout = variantPopover && process.env.UI5_VARIANT_DEBUG_LAYOUT === '1' ? await measurePopover() : undefined
    const sapRadioLayout = managementDialog && process.env.UI5_VARIANT_DEBUG_LAYOUT === '1' ? await measureRadioButtons() : undefined
    const sapIconMetrics = managementDialog && process.env.UI5_VARIANT_DEBUG_LAYOUT === '1' ? await evaluate('([...document.querySelectorAll(".sapMDialogOpen .sapMListTbl tbody .sapUiIcon")]).map(icon=>{const r=icon.getBoundingClientRect(),s=getComputedStyle(icon),p=icon.parentElement.getBoundingClientRect();return{content:icon.getAttribute("data-sap-ui-icon-content"),box:{x:r.x,y:r.y,width:r.width,height:r.height},cell:{x:p.x,y:p.y,width:p.width,height:p.height},font:s.font,lineHeight:s.lineHeight,margin:s.margin,color:s.color}})') : undefined
    const sapResizeMetrics = managementDialog && process.env.UI5_VARIANT_DEBUG_LAYOUT === '1' ? await evaluate('(()=>{const handle=document.querySelector(".sapMDialogOpen .sapMDialogResizeHandle"),icon=handle?.querySelector(".sapUiIcon");return{handle:handle&&(()=>{const r=handle.getBoundingClientRect(),s=getComputedStyle(handle);return{box:{x:r.x,y:r.y,width:r.width,height:r.height},position:s.position,right:s.right,bottom:s.bottom,width:s.width,height:s.height}})(),icon:icon&&(()=>{const r=icon.getBoundingClientRect(),s=getComputedStyle(icon);return{box:{x:r.x,y:r.y,width:r.width,height:r.height},content:icon.getAttribute("data-sap-ui-icon-content"),font:s.font,color:s.color,margin:s.margin}})()}})()') : undefined

    await navigate(`http://127.0.0.1:${server.address().port}/vue.html?density=${density}`)
    await waitFor(() => evaluate('Boolean(document.querySelector(".sapMVarMngmt .sapMVarMngmtLayout"))'), 'Vue VariantManagement')
    if (busyVariant)
      await waitFor(() => evaluate('Boolean(document.querySelector(".sapMVarMngmt .sapUiLocalBusyIndicator"))'), 'Vue VariantManagement busy indicator')
    await waitFor(() => evaluate('document.fonts.status === "loaded"'), 'Vue fonts')
    if (managementDialog) {
      if (roleContexts) {
        await evaluate('variantApi.openManagementDialog(false,"key-user",vueRolesAdapter)')
      }
      else {
        await evaluate('document.querySelector(".sapMVarMngmtTitle")?.click()')
        await waitFor(() => evaluate('Boolean(document.querySelector(".sapMVarMngmtPopover"))'), 'Vue variant list popover before Manage Views')
        await evaluate('[...document.querySelectorAll(".sapMVarMngmtFooter button")].find(button=>button.textContent.trim()==="Manage")?.click()')
      }
      await waitFor(() => evaluate('Boolean(document.querySelector(".sapMDialogOpen"))'), 'Vue Manage Views dialog')
    }
    else if (saveAsDialog) {
      if (saveAsFromPopover) {
        await evaluate('document.querySelector(".sapMVarMngmtTitle")?.click()')
        await waitFor(() => evaluate('Boolean(document.querySelector(".sapMPopover"))'), 'Vue variant list popover before Save As')
        await evaluate('[...document.querySelectorAll(".sapMVarMngmtFooter button")].find(button=>button.textContent.includes("Save As"))?.click()')
      }
      else {
        await evaluate('document.querySelector(".sapMVarMngmt").__vueParentComponent.exposed.openSaveAsDialog()')
      }
      await waitFor(() => evaluate('Boolean(document.querySelector(".sapMDialogOpen"))'), 'Vue Save As dialog')
    }
    else if (variantPopover) {
      await evaluate('document.querySelector(".sapMVarMngmtLayout button")?.click()')
      await waitFor(() => evaluate('Boolean(document.querySelector(".sapMPopover"))'), 'Vue variant list popover')
    }
    await evaluate('Promise.all([document.fonts.load(\'14px "72"\'),document.fonts.load(\'16px "SAP-icons"\')])')
    await delay(600)
    if (managementDialog || saveAsDialog)
      await waitFor(() => evaluate('(()=>{const dialog=document.querySelector(".sapMDialogOpen"),style=getComputedStyle(dialog);return style.transform!=="none"&&style.left.endsWith("px")&&style.top.endsWith("px")})()'), `Vue ${saveAsDialog ? 'Save As' : 'Manage Views'} final placement`)
    const vue = await captureStable(managementDialog || saveAsDialog ? '.sapMDialogOpen' : variantPopover ? '.sapMPopover' : '.sapMVarMngmt')
    const vueScrollbar = managementDialog && process.env.UI5_VARIANT_DEBUG_LAYOUT === '1' ? await evaluate('(()=>{const e=document.querySelector(".sapMDialogOpen .sapMDialogSection"),s=e&&getComputedStyle(e),r=e?.getBoundingClientRect();return{htmlClasses:document.documentElement.className,color:s?.scrollbarColor,width:r?.width,height:r?.height,clientWidth:e?.clientWidth,scrollWidth:e?.scrollWidth,clientHeight:e?.clientHeight,scrollHeight:e?.scrollHeight}})()') : undefined
    const vueLayout = managementDialog && process.env.UI5_VARIANT_DEBUG_LAYOUT === '1' ? await measureDialog() : saveAsDialog && process.env.UI5_VARIANT_DEBUG_LAYOUT === '1' ? await measureSaveAsDialog() : undefined
    const vueTextLayout = managementDialog && process.env.UI5_VARIANT_DEBUG_LAYOUT === '1' ? await measureDialogText() : undefined
    const vueControls = managementDialog && process.env.UI5_VARIANT_DEBUG_LAYOUT === '1' ? await measureDialogControls() : undefined
    const vuePopoverLayout = variantPopover && process.env.UI5_VARIANT_DEBUG_LAYOUT === '1' ? await measurePopover() : undefined
    const vueViewport = managementDialog && process.env.UI5_VARIANT_DEBUG_LAYOUT === '1' ? await evaluate('({width:innerWidth,height:innerHeight,screenWidth:screen.width,screenHeight:screen.height,dialogStyle:(()=>{const e=document.querySelector(".sapMDialogOpen"),s=getComputedStyle(e);return{left:e.style.left,top:e.style.top,width:s.width,height:s.height,inlineTransform:e.style.transform,transform:s.transform}})()})') : undefined
    const vueRadioLayout = managementDialog && process.env.UI5_VARIANT_DEBUG_LAYOUT === '1' ? await measureRadioButtons() : undefined
    const vueIconMetrics = managementDialog && process.env.UI5_VARIANT_DEBUG_LAYOUT === '1' ? await evaluate('([...document.querySelectorAll(".sapMDialogOpen .sapMListTbl tbody .sapUiIcon")]).map(icon=>{const r=icon.getBoundingClientRect(),s=getComputedStyle(icon),p=icon.parentElement.getBoundingClientRect();return{content:icon.getAttribute("data-sap-ui-icon-content"),box:{x:r.x,y:r.y,width:r.width,height:r.height},cell:{x:p.x,y:p.y,width:p.width,height:p.height},font:s.font,lineHeight:s.lineHeight,margin:s.margin,color:s.color}})') : undefined
    const vueResizeMetrics = managementDialog && process.env.UI5_VARIANT_DEBUG_LAYOUT === '1' ? await evaluate('(()=>{const handle=document.querySelector(".sapMDialogOpen .sapMDialogResizeHandle"),icon=handle?.querySelector(".sapUiIcon");return{handle:handle&&(()=>{const r=handle.getBoundingClientRect(),s=getComputedStyle(handle);return{box:{x:r.x,y:r.y,width:r.width,height:r.height},position:s.position,right:s.right,bottom:s.bottom,width:s.width,height:s.height}})(),icon:icon&&(()=>{const r=icon.getBoundingClientRect(),s=getComputedStyle(icon);return{box:{x:r.x,y:r.y,width:r.width,height:r.height},content:icon.getAttribute("data-sap-ui-icon-content"),font:s.font,color:s.color,margin:s.margin}})()}})()') : undefined
    const sapImage = PNG.sync.read(sap.png)
    const vueImage = PNG.sync.read(vue.png)
    const width = Math.max(sapImage.width, vueImage.width)
    const height = Math.max(sapImage.height, vueImage.height)
    const diff = new PNG({ width, height })
    const left = new PNG({ width, height })
    const right = new PNG({ width, height })
    PNG.bitblt(sapImage, left, 0, 0, sapImage.width, sapImage.height, 0, 0)
    PNG.bitblt(vueImage, right, 0, 0, vueImage.width, vueImage.height, 0, 0)
    const differentPixels = pixelmatch(left.data, right.data, diff.data, width, height, { threshold: 0.1 })
    const geometryMatches = ['x', 'y', 'width', 'height'].every(key => Math.abs(sap.box[key] - vue.box[key]) < 0.01)
    const passed = differentPixels === 0 && geometryMatches && sapImage.width === vueImage.width && sapImage.height === vueImage.height
    process.stdout.write(`${passed ? 'PASS' : 'DIFF'} ${JSON.stringify({ density, sap: { ...sap.box, crop: [sapImage.width, sapImage.height], layout: sapLayout ?? sapPopoverLayout, text: sapTextLayout, controls: sapControls, radios: managementDialog ? sapRadioLayout : undefined, icons: sapIconMetrics, resize: sapResizeMetrics, scrollbar: sapScrollbar }, vue: { ...vue.box, crop: [vueImage.width, vueImage.height], viewport: vueViewport, layout: vueLayout ?? vuePopoverLayout, text: vueTextLayout, controls: vueControls, radios: managementDialog ? vueRadioLayout : undefined, icons: vueIconMetrics, resize: vueResizeMetrics, scrollbar: vueScrollbar }, differentPixels, geometryMatches })}\n`)
    if (process.env.UI5_VARIANT_CAPTURE_DIR) {
      const { mkdir, writeFile } = await import('node:fs/promises')
      await mkdir(process.env.UI5_VARIANT_CAPTURE_DIR, { recursive: true })
      await writeFile(join(process.env.UI5_VARIANT_CAPTURE_DIR, `variant-${density}-sap.png`), sap.png)
      await writeFile(join(process.env.UI5_VARIANT_CAPTURE_DIR, `variant-${density}-vue.png`), vue.png)
      await writeFile(join(process.env.UI5_VARIANT_CAPTURE_DIR, `variant-${density}-diff.png`), PNG.sync.write(diff))
    }
    if (!passed) process.exitCode = 1
  }
}
finally {
  if (client) await client.close()
  if (edge && !edge.killed) { edge.kill(); await Promise.race([once(edge, 'exit'), delay(3000)]) }
  server.close()
  await rm(temp, { recursive: true, force: true }).catch(error => console.warn('Could not remove temporary Edge profile:', error))
}

async function navigate(url) {
  await client.Page.navigate({ url })
  const expected = new URL(url)
  await waitFor(() => evaluateTop(`location.origin === ${JSON.stringify(expected.origin)} && location.pathname === ${JSON.stringify(expected.pathname)}`), `navigation to ${url}`)
}
async function evaluate(expression, inStory = false) {
  const wrapped = inStory
    ? `(()=>{const frame=document.querySelector("#storybook-preview-iframe");return frame?.contentWindow?.eval(${JSON.stringify(expression)})})()`
    : expression
  return evaluateTop(wrapped)
}
async function evaluateTop(expression) {
  const result = await client.Runtime.evaluate({ expression, awaitPromise: true, returnByValue: true })
  if (result.exceptionDetails) throw new Error(result.exceptionDetails.text || result.exceptionDetails.exception?.description || 'Browser evaluation failed')
  return result.result.value
}
async function waitFor(callback, label) {
  for (let attempt = 0; attempt < 600; attempt++) { const result = await callback(); if (result) return result; await delay(100) }
  const diagnostic = await evaluate('(()=>{const root=document.querySelector(".sapMVarMngmt"),instance=root?.__vueParentComponent,child=instance?.refs?.popover;return JSON.stringify({href:location.href,readyState:document.readyState,title:document.title,body:document.body?.innerText.slice(0,1200),bodyHtml:document.body?.innerHTML.slice(0,2500),vue:{openState:instance?.setupState?.openState,childVisible:child?.getVisible?.(),childOpen:child?.isOpen?.(),childOpenProp:child?.$props?.open,childVisibleProp:child?.$props?.visible,childDom:!!child?.getDomRef?.()},frames:[...document.querySelectorAll("iframe")].map(frame=>({src:frame.src,readyState:frame.contentDocument?.readyState,body:frame.contentDocument?.body?.innerText.slice(0,500),html:frame.contentDocument?.body?.innerHTML.slice(0,1800)})),resources:performance.getEntriesByType("resource").slice(-12).map(entry=>entry.name)})})()').catch(() => '')
  throw new Error(`Timed out waiting for ${label}: ${diagnostic}`)
}
async function capture(selector, inStory = false) {
  const box = selector === '.sapMDialogOpen'
    ? await evaluate('(()=>{const dialog=document.querySelector(".sapMDialogOpen"),title=dialog.querySelector(".sapMDialogTitleGroup").getBoundingClientRect(),footer=dialog.querySelector(".sapMDialogFooter").getBoundingClientRect(),frame=window.frameElement?.getBoundingClientRect();return{x:Math.round(title.x+(frame?.x??0)),y:Math.round(title.y+(frame?.y??0)),width:Math.round(title.width),height:Math.round(footer.bottom-title.y)}})()', inStory)
    : await evaluate(`(()=>{const e=document.querySelector(${JSON.stringify(selector)}),r=e.getBoundingClientRect(),frame=window.frameElement?.getBoundingClientRect();return{x:r.x+(frame?.x??0),y:r.y+(frame?.y??0),width:r.width,height:r.height}})()`, inStory)
  const result = await client.Page.captureScreenshot({ format: 'png', fromSurface: true, captureBeyondViewport: false, clip: { ...box, scale: 1 } })
  return { box, png: Buffer.from(result.data, 'base64') }
}
async function captureStable(selector, inStory = false) {
  let previous = await capture(selector, inStory)
  for (let attempt = 0; attempt < 8; attempt++) {
    await evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))', inStory)
    await delay(100)
    const current = await capture(selector, inStory)
    const before = PNG.sync.read(previous.png)
    const after = PNG.sync.read(current.png)
    if (before.width === after.width && before.height === after.height) {
      const diff = new PNG({ width: before.width, height: before.height })
      if (pixelmatch(before.data, after.data, diff.data, before.width, before.height, { threshold: 0.1 }) === 0)
        return current
    }
    previous = current
  }
  return previous
}

async function measureDialog(inStory = false) {
  return evaluate('(()=>{const dialog=document.querySelector(".sapMDialogOpen"),table=dialog.querySelector(".sapMListTbl"),selectors={header:".sapMDialogHeader",titleGroup:".sapMDialogTitleGroup",subHeader:".sapMDialogSubHeader",section:".sapMDialogSection",scroll:".sapMDialogScroll",scrollContent:".sapMDialogScrollCont",list:".sapMVarMngmtManageList",table:".sapMListTbl",tableHeader:".sapMListTbl thead",firstDataRow:".sapMListTbl tbody tr",footer:".sapMDialogFooter"},rect=e=>{const r=e?.getBoundingClientRect();return r&&{x:r.x,y:r.y,width:r.width,height:r.height}},style=e=>({padding:getComputedStyle(e).padding,minWidth:getComputedStyle(e).minWidth,width:getComputedStyle(e).width,boxSizing:getComputedStyle(e).boxSizing,whiteSpace:getComputedStyle(e).whiteSpace,color:getComputedStyle(e).color,font:getComputedStyle(e).font,lineHeight:getComputedStyle(e).lineHeight,textAlign:getComputedStyle(e).textAlign,direction:getComputedStyle(e).direction,opacity:getComputedStyle(e).opacity});const scrollable=[...dialog.querySelectorAll("*")].filter(el=>{const s=getComputedStyle(el);return ["auto","scroll"].includes(s.overflowY)&&el.scrollHeight>el.clientHeight}).map(el=>({className:typeof el.className==="string"?el.className:"",box:rect(el),scrollbarColor:getComputedStyle(el).scrollbarColor,scrollbarWidth:getComputedStyle(el).scrollbarWidth,overflowY:getComputedStyle(el).overflowY,scrollHeight:el.scrollHeight,clientHeight:el.clientHeight})),rows=[...table.querySelectorAll("tr")].map(row=>({className:typeof row.className==="string"?row.className:"",box:rect(row)})),title=dialog.querySelector(".sapMDialogTitle")||dialog.querySelector(".sapMTitle"),firstRow=table.querySelector("tbody tr"),firstCell=firstRow?.querySelector("td"),rowRect=firstRow?.getBoundingClientRect(),hits=rowRect?document.elementsFromPoint(rowRect.x+Math.min(20,rowRect.width/2),rowRect.y+rowRect.height/2).slice(0,6).map(el=>({tag:el.tagName,className:typeof el.className==="string"?el.className:"",opacity:getComputedStyle(el).opacity,visibility:getComputedStyle(el).visibility,background:getComputedStyle(el).backgroundColor,zIndex:getComputedStyle(el).zIndex})):[];return {htmlDir:document.documentElement.getAttribute("dir"),bodyDir:document.body.getAttribute("dir"),hits,scrollable,rows,...Object.fromEntries(Object.entries(selectors).map(([name,selector])=>[name,rect(dialog.querySelector(selector))])),titleText:title&&{text:title.innerText,box:rect(title),style:{fontFamily:getComputedStyle(title).fontFamily,fontSize:getComputedStyle(title).fontSize,fontWeight:getComputedStyle(title).fontWeight,lineHeight:getComputedStyle(title).lineHeight,letterSpacing:getComputedStyle(title).letterSpacing,color:getComputedStyle(title).color}},tableLayout:getComputedStyle(table).tableLayout,ancestorStack:(()=>{const a=[];for(let n=dialog;n&&n!==document.body;n=n.parentElement){const s=getComputedStyle(n);a.push({tag:n.tagName,className:typeof n.className==="string"?n.className:"",opacity:s.opacity,filter:s.filter,visibility:s.visibility});}return a})(),columns:[...table.querySelectorAll("col")].map(col=>({className:col.className,box:rect(col),style:style(col)})),headerCells:[...table.querySelectorAll("thead th")].map(cell=>({text:cell.innerText,box:rect(cell),style:style(cell)})),radios:[...table.querySelectorAll(".sapMRb")].map(el=>({root:rect(el),style:{direction:getComputedStyle(el).direction,overflow:getComputedStyle(el).overflow},span:rect(el.querySelector(".sapMRbB")),svg:rect(el.querySelector(".sapMRbSvg")),circles:[...el.querySelectorAll("circle")].map(circle=>({attrs:{cx:circle.getAttribute("cx"),cy:circle.getAttribute("cy"),r:circle.getAttribute("r")},box:rect(circle),style:{cx:getComputedStyle(circle).cx,cy:getComputedStyle(circle).cy,transform:getComputedStyle(circle).transform}}))})),popinRows:[...table.querySelectorAll(".sapMListTblSubRow")].map(row=>({box:rect(row),cells:[...row.querySelectorAll(".sapMListTblSubCntRow")].map(cell=>({box:rect(cell),text:cell.innerText,parts:[...cell.children].map(part=>({className:typeof part.className==="string"?part.className:"",box:rect(part),font:getComputedStyle(part).font,color:getComputedStyle(part).color,lineHeight:getComputedStyle(part).lineHeight}))}))})),firstRowCells:[...dialog.querySelectorAll(".sapMListTbl tbody tr:first-child td")].map(cell=>({box:rect(cell),style:style(cell),pseudo:{content:getComputedStyle(cell,"::before").content,color:getComputedStyle(cell,"::before").color,font:getComputedStyle(cell,"::before").font,lineHeight:getComputedStyle(cell,"::before").lineHeight},children:[...cell.children].map(child=>({tag:child.tagName,cls:child.className,box:rect(child),style:{...style(child),height:getComputedStyle(child).height}}))}))}})()', inStory)
}

async function measureSaveAsDialog(inStory = false) {
  return evaluate('(()=>{const dialog=document.querySelector(".sapMDialogOpen"),rect=e=>{const r=e?.getBoundingClientRect();return r&&{x:r.x,y:r.y,width:r.width,height:r.height}},style=e=>e&&{width:getComputedStyle(e).width,height:getComputedStyle(e).height,minHeight:getComputedStyle(e).minHeight,padding:getComputedStyle(e).padding,margin:getComputedStyle(e).margin,boxSizing:getComputedStyle(e).boxSizing,display:getComputedStyle(e).display,flex:getComputedStyle(e).flex,overflow:getComputedStyle(e).overflow,position:getComputedStyle(e).position,borderTop:getComputedStyle(e).borderTopWidth,borderBottom:getComputedStyle(e).borderBottomWidth,clientHeight:e.clientHeight,offsetHeight:e.offsetHeight,scrollHeight:e.scrollHeight,font:getComputedStyle(e).font,lineHeight:getComputedStyle(e).lineHeight,color:getComputedStyle(e).color,fontWeight:getComputedStyle(e).fontWeight,letterSpacing:getComputedStyle(e).letterSpacing,textTransform:getComputedStyle(e).textTransform,textRendering:getComputedStyle(e).textRendering,textShadow:getComputedStyle(e).textShadow,webkitTextFillColor:getComputedStyle(e).webkitTextFillColor,fontKerning:getComputedStyle(e).fontKerning,fontFeatureSettings:getComputedStyle(e).fontFeatureSettings};const input=dialog.querySelector(".sapMInputBaseInner"),label=dialog.querySelector("label"),title=dialog.querySelector(".sapMDialogTitle"),buttons=[...dialog.querySelectorAll(".sapMDialogFooter button")],selectionStyle={background:getComputedStyle(input,"::selection").backgroundColor,color:getComputedStyle(input,"::selection").color};return{className:dialog?.className,fonts:[...document.fonts].map(font=>({family:font.family,status:font.status,weight:font.weight})),root:{rect:rect(dialog),style:style(dialog)},section:{rect:rect(dialog.querySelector(".sapMDialogSection")),style:style(dialog.querySelector(".sapMDialogSection"))},scroll:{rect:rect(dialog.querySelector(".sapMDialogScroll")),style:style(dialog.querySelector(".sapMDialogScroll"))},content:{rect:rect(dialog.querySelector(".sapMDialogScrollCont")),style:style(dialog.querySelector(".sapMDialogScrollCont"))},title:{text:title?.textContent,rect:rect(title),style:style(title)},form:{rect:rect(dialog.querySelector(".sapMVarMngmtSaveAsForm")),style:style(dialog.querySelector(".sapMVarMngmtSaveAsForm"))},label:{text:label?.textContent,className:label?.className,rect:rect(label),style:style(label)},input:{rect:rect(dialog.querySelector(".sapMInputBase")),style:style(dialog.querySelector(".sapMInputBase")),text:rect(input),innerStyle:style(input),value:input?.value,focused:document.activeElement===input,selectionStart:input?.selectionStart,selectionEnd:input?.selectionEnd,selection:getSelection()?.toString(),selectionStyle},checkboxes:[...dialog.querySelectorAll(".sapMCb")].map(e=>({text:e.textContent,rect:rect(e),style:style(e),label:rect(e.querySelector(".sapMCbLabel")),labelStyle:style(e.querySelector(".sapMCbLabel"))})),buttons:buttons.map(button=>({text:button.textContent,rect:rect(button),buttonStyle:style(button),innerStyle:style(button.querySelector(".sapMBtnInner"))})),footer:{rect:rect(dialog.querySelector(".sapMDialogFooter")),style:style(dialog.querySelector(".sapMDialogFooter"))}}})()', inStory)
}

async function measureRadioButtons(inStory = false) {
  return evaluate('(()=>{const rect=e=>{const r=e?.getBoundingClientRect();return r&&{x:r.x,y:r.y,width:r.width,height:r.height}},style=e=>e&&{display:getComputedStyle(e).display,width:getComputedStyle(e).width,flex:getComputedStyle(e).flex,direction:getComputedStyle(e).direction,margin:getComputedStyle(e).margin,overflow:getComputedStyle(e).overflow};return [...document.querySelectorAll(".sapMDialogOpen .sapMRb")].map(root=>({root:rect(root),rootStyle:style(root),cell:rect(root.parentElement),cellStyle:style(root.parentElement),radioBox:rect(root.querySelector(".sapMRbB")),radioBoxStyle:style(root.querySelector(".sapMRbB")),svg:rect(root.querySelector(".sapMRbSvg")),svgStyle:style(root.querySelector(".sapMRbSvg"))}))})()', inStory)
}

async function measureDialogText(inStory = false) {
  return evaluate('(()=>{const dialog=document.querySelector(".sapMDialogOpen"),rect=e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height}},style=e=>{const s=getComputedStyle(e);return{display:s.display,font:s.font,color:s.color,lineHeight:s.lineHeight,textAlign:s.textAlign,direction:s.direction,whiteSpace:s.whiteSpace,wordBreak:s.wordBreak,hyphens:s.hyphens,opacity:s.opacity,transform:s.transform}};return [...dialog.querySelectorAll(".sapMDialogTitle,.sapMSF input,.sapMColumnHeaderContent,.sapMListTbl tbody td *, .sapMDialogFooter button")].filter(e=>{const r=e.getBoundingClientRect();return r.width&&r.height&&(e.children.length===0||e.matches("input,button"))&&((e.innerText||e.value||"").trim())}).map(e=>({tag:e.tagName,className:typeof e.className==="string"?e.className:"",text:(e.innerText||e.value||"").trim(),rect:rect(e),style:style(e),parent:e.parentElement&&{className:typeof e.parentElement.className==="string"?e.parentElement.className:"",rect:rect(e.parentElement)}}))})()', inStory)
}

async function measureDialogControls(inStory = false) {
  return evaluate('(()=>{const dialog=document.querySelector(".sapMDialogOpen"),rect=e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height}},style=e=>{const s=getComputedStyle(e);return{display:s.display,position:s.position,direction:s.direction,textAlign:s.textAlign,flex:s.flex,flexDirection:s.flexDirection,alignItems:s.alignItems,rowGap:s.rowGap,margin:s.margin,padding:s.padding,width:s.width,height:s.height,font:s.font,color:s.color,background:s.backgroundColor,border:s.border,transform:s.transform,content:getComputedStyle(e,"::after").content,iconFont:getComputedStyle(e,"::after").fontFamily,iconSize:getComputedStyle(e,"::after").fontSize}};const search=dialog.querySelector(".sapMSF"),resize=dialog.querySelector(".sapMDialogResizeHandle"),cells=[...dialog.querySelectorAll(".sapMVarMngmtManageSharingCell,.sapMVarMngmtManageDefaultCell,.sapMVarMngmtManageExecuteCell")].map(e=>({className:e.className,row:e.closest(".sapMListTblRow")?.rowIndex,rect:rect(e),style:style(e),before:{content:getComputedStyle(e,"::before").content,transform:getComputedStyle(e,"::before").transform,font:getComputedStyle(e,"::before").font,color:getComputedStyle(e,"::before").color},children:[...e.querySelectorAll(".sapMText,.sapMRb,.sapMCb,.sapMListTblSubCntHdr,.sapMListTblSubCntVal")].map(child=>({className:typeof child.className==="string"?child.className:"",tag:child.tagName,text:(child.innerText||"").trim(),rect:rect(child),style:style(child)}))})),parts=[...dialog.querySelectorAll(".sapMRb,.sapMCb,.sapMListTblSubCntHdr,.sapMListTblSubCntVal")].map(e=>({className:typeof e.className==="string"?e.className:"",row:e.closest(".sapMListTblRow")?.rowIndex,text:(e.innerText||"").trim(),rect:rect(e),style:style(e)}));return{parts,cells,search:search&&{rect:rect(search),style:style(search),parts:[...search.querySelectorAll("*")].map(e=>({className:typeof e.className==="string"?e.className:"",tag:e.tagName,rect:rect(e),style:style(e),placeholder:e.getAttribute("placeholder"),placeholderStyle:e.matches("input")?{color:getComputedStyle(e,"::placeholder").color,font:getComputedStyle(e,"::placeholder").font,textAlign:getComputedStyle(e,"::placeholder").textAlign}:undefined}))},resize:resize&&{rect:rect(resize),style:style(resize),icon:(()=>{const e=resize.firstElementChild;return e&&{rect:rect(e),style:style(e)}})()}}})()', inStory)
}

async function measurePopover(inStory = false) {
  return evaluate('(()=>{const popover=document.querySelector(".sapMVarMngmtPopover,.sapMPopover"),selectors={header:".sapMPopoverHeader",subHeader:".sapMPopoverSubHeader",content:".sapMPopoverCont",scroll:".sapMPopoverScroll",items:".sapMVarMngmtItems,.sapMSelectList",firstItem:".sapMVarMngmtItem,.sapMSelectListItemBase",footer:".sapMPopoverFooter",footerContent:".sapMVarMngmtFooter",resizeHandle:".sapMPopoverResizeHandle",resizeIcon:".sapMPopoverResizeHandleIcon"},rect=e=>{const r=e?.getBoundingClientRect();return r&&{x:r.x,y:r.y,width:r.width,height:r.height}},style=e=>e&&{display:getComputedStyle(e).display,flex:getComputedStyle(e).flex,marginTop:getComputedStyle(e).marginTop,padding:getComputedStyle(e).padding,height:getComputedStyle(e).height,alignItems:getComputedStyle(e).alignItems,background:getComputedStyle(e).backgroundColor,font:getComputedStyle(e).font,textAlign:getComputedStyle(e).textAlign};const root=getComputedStyle(popover),error=popover.querySelector(".sapMVarMngmtErrorPopover");return{className:popover?.className,style:{width:root.width,height:root.height,border:root.border,borderRadius:root.borderRadius,boxShadow:root.boxShadow,background:root.background},error:error&&{rect:rect(error),style:style(error),children:[...error.children].map(e=>({className:e.className,rect:rect(e),style:style(e),text:e.innerText,children:[...e.children].map(child=>({className:child.className,rect:rect(child),style:style(child),text:child.innerText}))}))},...Object.fromEntries(Object.entries(selectors).map(([name,selector])=>[name,{rect:rect(popover.querySelector(selector)),style:style(popover.querySelector(selector)),content:popover.querySelector(selector)?.getAttribute("data-sap-ui-icon-content")}])),buttons:[...popover.querySelectorAll("button")].map(button=>{const inner=button.querySelector(".sapMBtnInner");return{text:button.innerText,disabled:button.disabled,className:button.className,innerClass:inner?.className,color:getComputedStyle(button).color,background:inner?getComputedStyle(inner).backgroundColor:null}}),text:popover?.innerText}})()', inStory)
}
