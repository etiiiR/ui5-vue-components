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
const storybookUrl = process.env.UI5_STORYBOOK_URL || 'http://localhost:6006'
const viewSettingsPage = process.env.UI5_VIEW_SETTINGS_PAGE || 'sort'
const viewSettingsTab = viewSettingsPage.startsWith('filter:') ? 'filter' : viewSettingsPage
const filterDetailText = viewSettingsPage.startsWith('filter:') ? viewSettingsPage.slice('filter:'.length) : null
const viewport = { width: 756, height: 560, deviceScaleFactor: 1, mobile: false }
const densities = process.env.UI5_VIEW_SETTINGS_DENSITIES?.split(',') ?? ['cozy', 'compact']
const edgePath = [
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(path => path && existsSync(path))
if (!edgePath)
  throw new Error('Microsoft Edge was not found.')

const referenceHtml = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-language="en" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script><style>html,body{margin:0;width:100%;height:100%;overflow:hidden}body.sapUiBody{min-height:100vh}</style></head><body class="sapUiBody"><script>sap.ui.getCore().attachInit(function(){window.render=function(density,page){document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');var sorts=[new sap.m.ViewSettingsItem({key:'name',text:'Name'}),new sap.m.ViewSettingsItem({key:'price',text:'Price'})];var groups=[new sap.m.ViewSettingsItem({key:'category',text:'Category'}),new sap.m.ViewSettingsItem({key:'supplier',text:'Supplier'})];var presets=[new sap.m.ViewSettingsItem({key:'available',text:'Available products'})];var filters=[new sap.m.ViewSettingsFilterItem({key:'category',text:'Category',items:[new sap.m.ViewSettingsItem({key:'accessories',text:'Accessories'}),new sap.m.ViewSettingsItem({key:'displays',text:'Displays'})]}),new sap.m.ViewSettingsFilterItem({key:'supplier',text:'Supplier',items:[new sap.m.ViewSettingsItem({key:'cedar',text:'Cedar'}),new sap.m.ViewSettingsItem({key:'other',text:'Other'})]})];var dialog=new sap.m.ViewSettingsDialog({id:'sap-view-settings-reference',title:'View Settings',sortItems:sorts,groupItems:groups,presetFilterItems:presets,filterItems:filters});dialog.open(page);sap.ui.getCore().applyChanges();window.viewSettingsDialog=dialog}})</script></body></html>`
const server = (await import('node:http')).createServer((_request, response) => {
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
  response.end(referenceHtml)
})
const tempRoot = await mkdtemp(join(tmpdir(), 'ui5-view-settings-pixels-'))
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
    await navigate(client, `http://127.0.0.1:${server.address().port}/`)
    await waitFor(() => evaluate(client, 'typeof window.render === "function"'), 'SAPUI5 bootstrap')
    await evaluate(client, `render(${JSON.stringify(density)},${JSON.stringify(viewSettingsTab === 'sort' ? undefined : viewSettingsTab)})`)
    await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMDialog"))'), 'SAPUI5 ViewSettingsDialog')
    if (filterDetailText) {
      await evaluate(client, `(() => {const d=window.viewSettingsDialog,item=d.getFilterItems().find(candidate=>candidate.getText()===${JSON.stringify(filterDetailText)});if(!item)throw Error('Missing SAP filter item ${filterDetailText}');d._switchToPage(3,item);d._getNavContainer().to(d.getId()+'-page2','show');sap.ui.getCore().applyChanges()})()`)
      await waitFor(() => evaluate(client, 'Boolean(window.viewSettingsDialog?._filterDetailList)'), 'SAPUI5 filter detail')
    }
    await waitFor(() => evaluate(client, 'document.fonts.status === "loaded"'), 'SAPUI5 fonts')
    await delay(250)
    await waitForStableDialog(client, 'SAPUI5')
    if (process.env.UI5_VIEW_SETTINGS_DEBUG) {
      const referenceTop = await evaluate(client, '(() => {const d=document.querySelector(".sapMDialog"),rect=e=>{const r=e?.getBoundingClientRect();return r&&{x:r.x,y:r.y,w:r.width,h:r.height}},css=e=>{const s=getComputedStyle(e);return {font:s.font,color:s.color,background:s.backgroundColor,padding:s.padding,margin:s.margin,gap:s.gap,border:s.border,borderRadius:s.borderRadius,display:s.display,alignItems:s.alignItems}};return [...d.querySelectorAll(".sapMBar,.sapMTitle,.sapMInputBase,.sapMSearchField,.sapMViewSettingsDialogFilterToolbar,.sapMViewSettingsDialogSelectAll,.sapMList,.sapMListItems,.sapMLIB,.sapMBtn,.sapUiIcon")].map(e=>({tag:e.tagName,class:e.className,text:e.innerText?.trim(),rect:rect(e),style:css(e)})).filter(e=>e.rect&&e.rect.y<d.getBoundingClientRect().y+190)})()')
      process.stdout.write(`SAP DETAIL LAYOUT ${density}: ${JSON.stringify(referenceTop)}\n`)
      const referenceControls = await evaluate(client, '(() => {const d=document.querySelector(".sapMDialog"),rect=e=>{const r=e?.getBoundingClientRect();return r&&{x:r.x,y:r.y,w:r.width,h:r.height}},css=e=>{const s=getComputedStyle(e);return {font:s.font,color:s.color,background:s.backgroundColor,padding:s.padding,margin:s.margin,border:s.border,borderRadius:s.borderRadius,boxSizing:s.boxSizing}};return [...d.querySelectorAll(".sapMTitle,.sapMInputBase input,.sapMSF input,.sapMSFI,.sapMCb,.sapMCbBg,.sapMCbLabel,.sapMLIB,.sapMLIBContent,.sapMSLITitleOnly,.sapMLIBTitle")].map(e=>({tag:e.tagName,class:e.className,text:e.innerText?.trim(),rect:rect(e),style:css(e)})).filter(e=>e.rect&&e.rect.y<d.getBoundingClientRect().y+230)})()')
      process.stdout.write(`SAP DETAIL CONTROLS ${density}: ${JSON.stringify(referenceControls)}\n`)
      const referenceSearchMetrics = await evaluate(client, '(() => {const d=document.querySelector(".sapMDialog"),rect=e=>{const r=e?.getBoundingClientRect();return r&&{x:r.x,y:r.y,w:r.width,h:r.height}},style=e=>{const s=getComputedStyle(e);return {font:s.font,fontSize:s.fontSize,lineHeight:s.lineHeight,color:s.color,padding:s.padding,margin:s.margin,width:s.width,height:s.height,border:s.border}},pseudo=e=>{const s=getComputedStyle(e,"::after");return {font:s.font,fontSize:s.fontSize,lineHeight:s.lineHeight,color:s.color,content:s.content}};return [...d.querySelectorAll(".sapMSF,.sapMSFF,.sapMSFI,.sapMSFB")].map(e=>({class:e.className,rect:rect(e),style:style(e),after:pseudo(e)}))})()')
      process.stdout.write(`SAP SEARCH METRICS ${density}: ${JSON.stringify(referenceSearchMetrics)}\n`)
    }
    const reference = await capture(client, '.sapMDialog')
    const referenceDetails = process.env.UI5_VIEW_SETTINGS_DEBUG ? await measureDialog(client) : undefined

    await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-viewsettingsdialog--basic&viewMode=story&globals=ui5Density:${density}`)
    await evaluate(client, 'document.documentElement.insertAdjacentHTML("beforeend", "<style>html,body{overflow:hidden!important}.vue-devtools__anchor-btn{display:none!important}</style>")')
    await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMViewSettingsDialog"))'), 'Vue ViewSettingsDialog')
    if (viewSettingsTab !== 'sort') {
      const pageTitle = viewSettingsTab.charAt(0).toUpperCase() + viewSettingsTab.slice(1)
      await evaluate(client, `document.querySelector('.sapMVSDSeg [title="${pageTitle}"]')?.click()`)
      await waitFor(() => evaluate(client, `document.querySelector('.sapMVSDSeg .sapMSegBBtnSel[title="${pageTitle}"]') !== null`), `Vue ${viewSettingsTab} page selection`)
      await delay(450)
    }
    if (filterDetailText) {
      await evaluate(client, `(() => {const item=[...document.querySelectorAll('.sapMViewSettingsDialogFilterNavigation')].find(element=>element.innerText.trim()===${JSON.stringify(filterDetailText)});item?.click()})()`)
      await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapMViewSettingsDialogFilterDetail input"))'), 'Vue filter detail')
      await delay(450)
    }
    await waitFor(() => evaluate(client, 'document.fonts.status === "loaded"'), 'Vue fonts')
    await delay(250)
    await waitForStableDialog(client, 'Vue')
    if (process.env.UI5_VIEW_SETTINGS_DEBUG) {
      const details = await evaluate(client, '(() => {const dialog=document.querySelector(".sapMDialog"),order=dialog.querySelector(".sapMViewSettingsDialogOrder"),title=dialog.querySelector(".sapMVSDTitle"),tabs=dialog.querySelector(".sapMVSDSeg"),rect=e=>{const r=e?.getBoundingClientRect();return r&&{x:r.x,y:r.y,w:r.width,h:r.height}},css=e=>e&&{display:getComputedStyle(e).display,visibility:getComputedStyle(e).visibility,font:getComputedStyle(e).font,padding:getComputedStyle(e).padding,margin:getComputedStyle(e).margin,border:getComputedStyle(e).border,boxSizing:getComputedStyle(e).boxSizing};return {text:dialog.innerText,order:rect(order),orderCss:css(order),title:rect(title),titleCss:css(title),header:rect(dialog.querySelector(".sapMDialogHeader")),subHeader:rect(dialog.querySelector(".sapMDialogSubHeader")),section:rect(dialog.querySelector(".sapMDialogSection")),tabs:rect(tabs),tabsCss:css(tabs),tabButtons:[...dialog.querySelectorAll(".sapMVSDSeg .sapMSegBBtn, .sapMVSDSeg button")].map(e=>({rect:rect(e),css:css(e)}))}})()')
      process.stdout.write(`VUE DETAILS ${density}: ${JSON.stringify(details)}\n`)
      const pageLayout = await evaluate(client, '(() => {const rect=e=>{const r=e?.getBoundingClientRect();return r&&{x:r.x,y:r.y,w:r.width,h:r.height}},css=e=>e&&{display:getComputedStyle(e).display,minHeight:getComputedStyle(e).minHeight,margin:getComputedStyle(e).margin,padding:getComputedStyle(e).padding};const list=document.querySelector(".sapMList");return {page:rect(document.querySelector(".sapMViewSettingsDialogFilter")),wrapper:rect(document.querySelector(".sapMViewSettingsDialogList")),list:rect(list),ul:rect(document.querySelector(".sapMListItems")),children:[...list.children].map(e=>({tag:e.tagName,class:e.className,rect:rect(e),css:css(e)})),pageCss:css(document.querySelector(".sapMViewSettingsDialogFilter")),wrapperCss:css(document.querySelector(".sapMViewSettingsDialogList")),listCss:css(list),ulCss:css(document.querySelector(".sapMListItems"))}})()')
      process.stdout.write(`FILTER PAGE ${density}: ${JSON.stringify(pageLayout)}\n`)
    }
    const actual = await capture(client, '.sapMDialog')
    const actualDetails = process.env.UI5_VIEW_SETTINGS_DEBUG ? await measureDialog(client) : undefined
    if (process.env.UI5_VIEW_SETTINGS_DEBUG)
      process.stdout.write(`LAYOUT ${density}: ${JSON.stringify({ reference: referenceDetails, vue: actualDetails })}\n`)
    if (process.env.UI5_VIEW_SETTINGS_DEBUG) {
      const detailLayout = await evaluate(client, '(() => {const d=document.querySelector(".sapMDialog"),rect=e=>{const r=e?.getBoundingClientRect();return r&&{x:r.x,y:r.y,w:r.width,h:r.height}},css=e=>{const s=getComputedStyle(e);return {font:s.font,color:s.color,background:s.backgroundColor,padding:s.padding,margin:s.margin,gap:s.gap,border:s.border,borderRadius:s.borderRadius,display:s.display,alignItems:s.alignItems}};return [...d.querySelectorAll(".sapMBar,.sapMTitle,.sapMInputBase,.sapMSearchField,.sapMViewSettingsDialogFilterToolbar,.sapMViewSettingsDialogSelectAll,.sapMList,.sapMListItems,.sapMLIB,.sapMBtn,.sapUiIcon")].map(e=>({tag:e.tagName,class:e.className,text:e.innerText?.trim(),rect:rect(e),style:css(e),children:[...e.children].map(c=>({tag:c.tagName,class:c.className,text:c.innerText?.trim(),rect:rect(c),style:css(c)}))})).filter(e=>e.rect&&e.rect.y<d.getBoundingClientRect().y+190)})()')
      process.stdout.write(`DETAIL LAYOUT ${density}: ${JSON.stringify(detailLayout)}\n`)
      const vueControls = await evaluate(client, '(() => {const d=document.querySelector(".sapMDialog"),rect=e=>{const r=e?.getBoundingClientRect();return r&&{x:r.x,y:r.y,w:r.width,h:r.height}},css=e=>{const s=getComputedStyle(e);return {font:s.font,color:s.color,background:s.backgroundColor,padding:s.padding,margin:s.margin,border:s.border,borderRadius:s.borderRadius,boxSizing:s.boxSizing}};return [...d.querySelectorAll(".sapMTitle,.sapMInputBase input,.sapMSF input,.sapMSFI,.sapMCb,.sapMCbBg,.sapMCbLabel,.sapMLIB,.sapMLIBContent,.sapMSLITitleOnly,.sapMLIBTitle")].map(e=>({tag:e.tagName,class:e.className,text:e.innerText?.trim(),rect:rect(e),style:css(e)})).filter(e=>e.rect&&e.rect.y<d.getBoundingClientRect().y+230)})()')
      process.stdout.write(`VUE DETAIL CONTROLS ${density}: ${JSON.stringify(vueControls)}\n`)
      const searchMetrics = await evaluate(client, '(() => {const d=document.querySelector(".sapMDialog"),rect=e=>{const r=e?.getBoundingClientRect();return r&&{x:r.x,y:r.y,w:r.width,h:r.height}},style=e=>{const s=getComputedStyle(e);return {font:s.font,fontSize:s.fontSize,lineHeight:s.lineHeight,color:s.color,padding:s.padding,margin:s.margin,width:s.width,height:s.height,border:s.border}},pseudo=e=>{const s=getComputedStyle(e,"::after");return {font:s.font,fontSize:s.fontSize,lineHeight:s.lineHeight,color:s.color,content:s.content}};return [...d.querySelectorAll(".sapMSF,.sapMSFF,.sapMSFI,.sapMSFB")].map(e=>({class:e.className,rect:rect(e),style:style(e),after:pseudo(e)}))})()')
      process.stdout.write(`SEARCH METRICS ${density}: ${JSON.stringify(searchMetrics)}\n`)
    }
    const refPng = PNG.sync.read(reference.png)
    const actualPng = PNG.sync.read(actual.png)
    const diffImage = refPng.width === actualPng.width && refPng.height === actualPng.height ? new PNG({ width: refPng.width, height: refPng.height }) : undefined
    const diff = diffImage ? pixelmatch(refPng.data, actualPng.data, diffImage.data, refPng.width, refPng.height, { threshold: 0.1 }) : -1
    if (process.env.UI5_VIEW_SETTINGS_DEBUG && diffImage) {
      const rows = []
      for (let y = 0; y < diffImage.height; y += 20) {
        let count = 0
        for (let row = y; row < Math.min(y + 20, diffImage.height); row++) {
          for (let x = 0; x < diffImage.width; x++) {
            const offset = (row * diffImage.width + x) * 4
            if (diffImage.data[offset] > 150 && diffImage.data[offset + 1] < 130 && diffImage.data[offset + 2] < 130)
              count++
          }
        }
        rows.push(count)
      }
      process.stdout.write(`DIFF ROWS ${density}: ${JSON.stringify(rows)}\n`)
      const areas = [[0, 44], [44, 92], [92, 136], [136, 224], [224, diffImage.height]].map(([start, end]) => {
        let count = 0
        for (let y = start; y < Math.min(end, diffImage.height); y++) {
          for (let x = 0; x < diffImage.width; x++) {
            const offset = (y * diffImage.width + x) * 4
            if (diffImage.data[offset] > 150 && diffImage.data[offset + 1] < 130 && diffImage.data[offset + 2] < 130)
              count++
          }
        }
        return { y: [start, end], pixels: count }
      })
      process.stdout.write(`DIFF AREAS ${density}: ${JSON.stringify(areas)}\n`)
    }
    if (diff !== 0 && process.env.UI5_VIEW_SETTINGS_CAPTURE_DIR) {
      const { mkdir, writeFile } = await import('node:fs/promises')
      const directory = process.env.UI5_VIEW_SETTINGS_CAPTURE_DIR
      await mkdir(directory, { recursive: true })
      await writeFile(join(directory, `view-settings-${density}-sap.png`), reference.png)
      await writeFile(join(directory, `view-settings-${density}-vue.png`), actual.png)
      if (diffImage)
        await writeFile(join(directory, `view-settings-${density}-diff.png`), PNG.sync.write(diffImage))
    }
    const metrics = { sap: { x: reference.x, y: reference.y, width: reference.width, height: reference.height, position: reference.position, inset: reference.inset, transform: reference.transform, margin: reference.margin, background: reference.background }, vue: { x: actual.x, y: actual.y, width: actual.width, height: actual.height, position: actual.position, inset: actual.inset, transform: actual.transform, margin: actual.margin, background: actual.background }, differentPixels: diff }
    if (Math.ceil(reference.width) !== Math.ceil(actual.width) || Math.ceil(reference.height) !== Math.ceil(actual.height) || diff !== 0)
      throw new Error(`${density}: SAP/Vue dialog mismatch ${JSON.stringify(metrics)}`)
    process.stdout.write(`PASS ${density}: exact SAPUI5 pixels (${reference.width}x${reference.height})\n`)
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

async function waitForStableDialog(cdp, label) {
  let previous = ''
  let stableReadings = 0
  for (let attempt = 0; attempt < 40; attempt++) {
    const layout = await evaluate(cdp, `(() => {const d=document.querySelector('.sapMDialog'), rect=e=>{const r=e?.getBoundingClientRect();return r&&[r.x,r.y,r.width,r.height]};return JSON.stringify([rect(d),rect(d?.querySelector('.sapMDialogHeader')),rect(d?.querySelector('.sapMDialogSubHeader')),rect(d?.querySelector('.sapMDialogSection')),rect(d?.querySelector('.sapMDialogFooter'))])})()`)
    if (layout === previous)
      stableReadings++
    else
      stableReadings = 0
    if (stableReadings >= 3)
      return
    previous = layout
    await delay(100)
  }
  throw new Error(`${label} ViewSettingsDialog layout did not stabilize`)
}

async function capture(cdp, selector) {
  const data = await evaluate(cdp, `(() => {const el=document.querySelector(${JSON.stringify(selector)});if(!el)throw Error('Missing ${selector}');const r=el.getBoundingClientRect(),s=getComputedStyle(el);return {x:r.x,y:r.y,width:r.width,height:r.height,position:s.position,inset:s.inset,transform:s.transform,margin:s.margin,background:s.backgroundColor,backgroundImage:s.backgroundImage}})()`)
  if (!data.width || !data.height)
    throw new Error(`Control has no rendered size: ${JSON.stringify(data)}`)
  const screenshot = await cdp.Page.captureScreenshot({
    format: 'png',
    fromSurface: true,
    captureBeyondViewport: true,
    clip: { x: data.x, y: data.y, width: data.width, height: data.height, scale: 1 },
  })
  return { ...data, png: Buffer.from(screenshot.data, 'base64') }
}

async function measureDialog(cdp) {
  return evaluate(cdp, `(() => {const d=document.querySelector('.sapMDialog'), rect=e=>{const r=e?.getBoundingClientRect();return r&&{x:r.x,y:r.y,width:r.width,height:r.height}}, style=e=>e&&{color:getComputedStyle(e).color,background:getComputedStyle(e).backgroundColor,font:getComputedStyle(e).font,lineHeight:getComputedStyle(e).lineHeight,padding:getComputedStyle(e).padding,width:getComputedStyle(e).width,minWidth:getComputedStyle(e).minWidth,flex:getComputedStyle(e).flex,flexBasis:getComputedStyle(e).flexBasis,boxSizing:getComputedStyle(e).boxSizing,border:getComputedStyle(e).border,borderRadius:getComputedStyle(e).borderRadius,boxShadow:getComputedStyle(e).boxShadow};return{dialog:rect(d),title:rect(d.querySelector('.sapMTitle')),titleStyle:style(d.querySelector('.sapMTitle')),subHeader:rect(d.querySelector('.sapMDialogSubHeader')),tabs:rect(d.querySelector('.sapMVSDSeg')),section:rect(d.querySelector('.sapMDialogSection')),content:rect(d.querySelector('.sapMDialogScrollCont')),page:rect(d.querySelector('.sapMViewSettingsDialogFilter')),presetWrapper:rect(d.querySelector('.sapMViewSettingsDialogList')),lists:[...d.querySelectorAll('.sapMList')].map(e=>({rect:rect(e),style:style(e)})),segments:[...d.querySelectorAll('.sapMVSDSeg .sapMSegBBtn')].map(e=>({text:e.innerText,rect:rect(e),style:style(e),inner:e.innerHTML,innerRect:rect(e.querySelector('.sapMSegBBtnInner')),innerStyle:style(e.querySelector('.sapMSegBBtnInner')),icon:rect(e.querySelector('.sapUiIcon')),iconStyle:style(e.querySelector('.sapUiIcon'))})),listRows:[...d.querySelectorAll('.sapMListItems .sapMLIB')].map(e=>({text:e.innerText,rect:rect(e),style:style(e),className:e.className,content:rect(e.querySelector('.sapMLIBContent')),title:rect(e.querySelector('.sapMGHLITitle')),titleStyle:style(e.querySelector('.sapMGHLITitle')),selection:rect(e.querySelector('.sapMLIBSelectS'))})),radioControls:[...d.querySelectorAll('.sapMRb')].map(e=>({text:e.innerText,rect:rect(e),style:style(e)})),buttons:[...d.querySelectorAll('.sapMVSDSeg button')].map(e=>({rect:rect(e),style:style(e),icon:rect(e.querySelector('.sapUiIcon')),iconStyle:style(e.querySelector('.sapUiIcon')),inner:e.innerHTML})),groups:[...d.querySelectorAll('.sapMViewSettingsDialogGroupHeader')].map(e=>({text:e.textContent,rect:rect(e),style:style(e),content:rect(e.querySelector('.sapMLIBContent')),title:rect(e.querySelector('.sapMGHLITitle')),titleStyle:style(e.querySelector('.sapMGHLITitle'))})),radios:[...d.querySelectorAll('.sapMViewSettingsDialogRadioRow')].map(e=>({text:e.textContent,rect:rect(e),style:style(e),selected:e.className,icon:rect(e.querySelector('.sapMRbSvg'))})),footer:[...d.querySelectorAll('.sapMDialogFooter .sapMBtn')].map(e=>({text:e.textContent,rect:rect(e),style:style(e)}))}})()`)
}
