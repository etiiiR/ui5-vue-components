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
const storybookUrl = process.env.UI5_STORYBOOK_URL || 'http://localhost:6006'
const viewport = { width: Number(process.env.UI5_DYNAMIC_PAGE_WIDTH || 1024), height: 768, deviceScaleFactor: 1, mobile: false }
const footerOnly = process.argv.includes('--footer-only')
const headerContentPaddingBottom = 16
const edgePath = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(path => path && existsSync(path))
if (!edgePath)
  throw new Error('Microsoft Edge was not found.')

const referenceHtml = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.f,sap.m" data-sap-ui-theme="sap_horizon" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script><style>html,body{width:100%;height:100%;margin:0;overflow:hidden}#viewport{height:40rem;width:100%}</style></head><body class="sapUiBody"><div id="viewport"></div><script>sap.ui.getCore().attachInit(function(){window.render=function(density,expanded){document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');if(window.control){window.control.destroy();sap.ui.getCore().applyChanges()}document.getElementById('viewport').innerHTML='';window.control=new sap.f.DynamicPage({id:'sap-dynamic-page-reference',title:new sap.f.DynamicPageTitle({heading:new sap.m.Title({text:'Sales Orders',level:'H1'})}),header:new sap.f.DynamicPageHeader({content:[new sap.m.Label({text:'Customer'}),new sap.m.Input({value:'All customers'})]}),content:new sap.ui.core.HTML({content:'<section style="min-height:36rem;padding:1rem 0">Page content</section>'}),footer:new sap.m.Bar({design:'Footer',contentRight:[new sap.m.Button({text:'Save',type:'Emphasized'})]}),showFooter:true,headerExpanded:expanded});window.control.placeAt('viewport');sap.ui.getCore().applyChanges();window.controlReady=true}})</script></body></html>`
const server = (await import('node:http')).createServer((_request, response) => {
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
  response.end(footerOnly ? referenceHtml.replace('min-height:36rem', 'min-height:0').replace('new sap.m.Bar({design:\'Footer\',contentRight:[new sap.m.Button({text:\'Save\',type:\'Emphasized\'})]})', 'new sap.m.OverflowToolbar({content:[new sap.m.ToolbarSpacer(),new sap.m.Button({text:\'Save\',type:\'Emphasized\'})]})') : referenceHtml)
})
const tempRoot = await mkdtemp(join(tmpdir(), 'ui5-dynamic-page-pixels-'))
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
  for (const density of ['cozy', 'compact']) {
    for (const expanded of footerOnly ? [true] : [true, false]) {
      await navigate(client, `http://127.0.0.1:${server.address().port}/`)
      await waitFor(() => evaluate(client, 'typeof window.render === "function"'), 'SAPUI5 bootstrap')
      await evaluate(client, `render(${JSON.stringify(density)},${expanded})`)
      await waitFor(() => evaluate(client, 'Boolean(document.querySelector("#sap-dynamic-page-reference .sapFDynamicPageContentWrapper"))'), 'SAPUI5 DynamicPage')
      await waitFor(() => evaluate(client, 'document.fonts.status === "loaded"'), 'SAPUI5 fonts')
      const reference = await capture(client, footerOnly ? '.sapFDynamicPageActualFooterControl' : '#sap-dynamic-page-reference')
      const referenceFooter = footerOnly ? await footerMetrics(client) : null
      if (footerOnly)
        await assertFooterAnchored(client, `${density} SAP`)

      const storyId = footerOnly ? 'layout-dynamicpage--minimal-footer' : expanded ? 'layout-dynamicpage--expanded' : 'layout-dynamicpage--collapsed'
      await navigate(client, `${storybookUrl}/iframe.html?id=${storyId}&viewMode=story`)
      await waitFor(() => evaluate(client, 'Boolean(document.querySelector(".sapFDynamicPageContentWrapper"))'), 'Vue DynamicPage story')
      await waitFor(() => evaluate(client, 'document.fonts.status === "loaded"'), 'Vue fonts')
      await evaluate(client, `(() => {for(const node of [document.documentElement,document.body])node.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');if(!${expanded}){const scroller=document.querySelector('.sapFDynamicPageContentWrapper');const header=document.querySelector('.sapFDynamicPageHeader');if(scroller&&header)scroller.scrollTop=Math.max(0,Math.ceil(header.getBoundingClientRect().height)-${headerContentPaddingBottom})}})()`)
      const actual = await capture(client, footerOnly ? '.sapFDynamicPageActualFooterControl' : '.sapFDynamicPage')
      if (!footerOnly)
        assertIndicatorDoesNotOverlapFollowingContent(actual.metrics, expanded)
      if (footerOnly) {
        const actualFooter = await footerMetrics(client)
        process.stdout.write(`${density} footer: SAP ${JSON.stringify(referenceFooter)} Vue ${JSON.stringify(actualFooter)}\n`)
        for (const key of Object.keys(referenceFooter)) {
          if (Math.abs(referenceFooter[key] - actualFooter[key]) > 0.5)
            throw new Error(`${density} footer ${key}: SAP ${referenceFooter[key]}, Vue ${actualFooter[key]}`)
        }
        await assertFooterAnchored(client, `${density} Vue`)
      }
      const refPng = PNG.sync.read(reference.png)
      const actualPng = PNG.sync.read(actual.png)
      const diffImage = refPng.width === actualPng.width && refPng.height === actualPng.height ? new PNG({ width: refPng.width, height: refPng.height }) : undefined
      const diff = diffImage ? pixelmatch(refPng.data, actualPng.data, diffImage.data, refPng.width, refPng.height, { threshold: 0.1 }) : -1
      if (process.env.UI5_DYNAMIC_PAGE_CAPTURE_DIR) {
        const captureDirectory = process.env.UI5_DYNAMIC_PAGE_CAPTURE_DIR
        await mkdir(captureDirectory, { recursive: true })
        const name = `${expanded ? 'expanded' : 'collapsed'}-${density}`
        await writeFile(join(captureDirectory, `${name}-sap.png`), reference.png)
        await writeFile(join(captureDirectory, `${name}-vue.png`), actual.png)
        if (diffImage)
          await writeFile(join(captureDirectory, `${name}-diff.png`), PNG.sync.write(diffImage))
      }
      const pixelPercent = diffImage ? (diff / (refPng.width * refPng.height) * 100).toFixed(3) : 'size-mismatch'
      if (footerOnly && (!diffImage || diff !== 0))
        throw new Error(`${density} footer visual difference: ${pixelPercent}%`)
      process.stdout.write(`${expanded ? 'expanded' : 'collapsed'}/${density}: pixels=${diff} (${pixelPercent}%), SAP ${reference.width}x${reference.height}, Vue ${actual.width}x${actual.height}\n`)
      process.stdout.write(`SAP geometry ${JSON.stringify(reference.metrics)}\nVue geometry ${JSON.stringify(actual.metrics)}\n`)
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
  await rm(tempRoot, { recursive: true, force: true }).catch(error => console.warn('Could not remove temporary Edge profile:', error))
}

async function footerMetrics(client) {
  return evaluate(client, `(()=>{
    const bar=document.querySelector('.sapFDynamicPageActualFooterControl');
    const button=bar.querySelector('.sapMBtn'),inner=button.querySelector('.sapMBtnInner');
    const b=bar.getBoundingClientRect(),r=button.getBoundingClientRect(),i=inner.getBoundingClientRect();
    return {height:b.height,width:b.width,buttonTop:r.top-b.top,buttonHeight:r.height,innerTop:i.top-b.top,innerHeight:i.height};
  })()`)
}

async function assertFooterAnchored(client, label) {
  const before = await evaluate(client, `document.querySelector('.sapFDynamicPageActualFooterControl').getBoundingClientRect().top`)
  await evaluate(client, `(()=>{
    const content=document.querySelector('.sapFDynamicPageContent');
    const filler=document.createElement('div');filler.style.height='1600px';content.append(filler);
  })()`)
  await delay(100)
  await evaluate(client, `document.querySelector('.sapFDynamicPageContentWrapper').scrollTop=800`)
  await delay(100)
  const after = await evaluate(client, `({top:document.querySelector('.sapFDynamicPageActualFooterControl').getBoundingClientRect().top,scroll:document.querySelector('.sapFDynamicPageContentWrapper').scrollTop})`)
  if (after.scroll < 500 || Math.abs(before - after.top) > 0.5)
    throw new Error(`${label} footer moved while content scrolled: ${JSON.stringify({ before, ...after })}`)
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
  for (let attempt = 0; attempt < 300; attempt++) {
    const result = await callback().catch(() => false)
    if (result)
      return result
    await delay(100)
  }
  throw new Error(`Timed out waiting for ${label}`)
}

async function capture(cdp, selector) {
  const data = await evaluate(cdp, `(() => {const el=document.querySelector(${JSON.stringify(selector)});if(!el)throw Error('Missing ${selector}');const node=s=>el.querySelector(s);const box=s=>{const n=node(s);if(!n)return null;const r=n.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height}};const style=s=>{const n=node(s);if(!n)return null;const c=getComputedStyle(n);return{position:c.position,width:c.width,height:c.height,left:c.left,right:c.right,bottom:c.bottom,marginLeft:c.marginLeft,marginRight:c.marginRight,marginBottom:c.marginBottom,paddingTop:c.paddingTop}};const r=el.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height,metrics:{titleArea:box('.sapFDynamicPageTitleWrapper'),title:box('.sapFDynamicPageTitle'),titleIndicator:box('.sapFDynamicPageTitle .sapFDynamicPageToggleHeaderIndicator'),header:box('.sapFDynamicPageHeaderWrapper'),headerContent:box('.sapFDynamicPageHeader'),headerIndicator:box('.sapFDynamicPageHeader .sapFDynamicPageToggleHeaderIndicator'),headerLabel:box('.sapMLabel'),headerInput:box('.sapMInputBase'),contentWrapper:box('.sapFDynamicPageContentWrapper'),content:box('.sapFDynamicPageContent'),footer:box('.sapFDynamicPageActualFooterControl'),footerStyle:style('.sapFDynamicPageActualFooterControl'),contentStyle:style('.sapFDynamicPageContent'),classes:el.className}}})()`)
  if (!data.width || !data.height)
    throw new Error(`DynamicPage has no rendered size: ${JSON.stringify(data)}`)
  const screenshot = await cdp.Page.captureScreenshot({ format: 'png', fromSurface: true, captureBeyondViewport: true, clip: { x: data.x, y: data.y, width: Math.ceil(data.width), height: Math.ceil(data.height), scale: 1 } })
  return { ...data, png: Buffer.from(screenshot.data, 'base64') }
}

function assertIndicatorDoesNotOverlapFollowingContent(metrics, expanded) {
  const indicator = expanded ? metrics.headerIndicator : metrics.titleIndicator
  const content = metrics.content
  const contentStyle = metrics.contentStyle
  if (!indicator || !content || !contentStyle)
    throw new Error(`Missing DynamicPage ${expanded ? 'collapse' : 'expand'} indicator geometry.`)
  const contentPaddingTop = Number.parseFloat(contentStyle.paddingTop)
  if (!Number.isFinite(contentPaddingTop))
    throw new Error(`Missing DynamicPage ${expanded ? 'collapse' : 'expand'} content padding.`)
  const boundaryBottom = content.y + contentPaddingTop
  const indicatorBottom = indicator.y + indicator.height
  if (indicatorBottom > boundaryBottom + 0.5) {
    throw new Error(`DynamicPage ${expanded ? 'collapse' : 'expand'} indicator overlaps following content by ${(indicatorBottom - boundaryBottom).toFixed(1)}px.`)
  }
}
