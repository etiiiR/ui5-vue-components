import { Buffer } from 'node:buffer'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import process from 'node:process'
import { ui5CdnOrigin } from './ui5-cdn-cache.mjs'

const require = createRequire(import.meta.url)
const CDP = require('chrome-remote-interface')
const pixelmatchModule = require('pixelmatch')

const pixelmatch = pixelmatchModule.default ?? pixelmatchModule
const { PNG } = require('pngjs')

const storybookUrl = process.env.UI5_STORYBOOK_URL || 'http://localhost:6006'
const edgePath = [
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(path => path && existsSync(path))
if (!edgePath)
  throw new Error('Microsoft Edge was not found.')

const html = `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m,sap.ui.unified" data-sap-ui-theme="sap_horizon" data-sap-ui-language="de" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script>
<style>html,body{margin:0}body.sapUiBody{min-height:100vh}#mount{box-sizing:border-box;padding:16px;width:100%}</style></head><body class="sapUiBody"><main id="mount"></main><script>
sap.ui.getCore().attachInit(function(){window.datePicker=new sap.m.DatePicker({id:'sap-date-picker',value:'20260415',valueFormat:'yyyyMMdd',displayFormat:'dd.MM.yyyy',width:'20rem',minDate:new Date(2026,3,1),maxDate:new Date(2026,3,30)});datePicker.placeAt('mount');sap.ui.getCore().applyChanges();window.ready=true});
</script></body></html>`

async function waitFor(callback, label, timeout = 45000) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    const result = await callback().catch(() => false)
    if (result)
      return result
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  throw new Error(`Timed out waiting for ${label}`)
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

async function capture(client, selector) {
  const rect = await evaluate(client, `(()=>{const e=document.querySelector(${JSON.stringify(selector)});if(!e)throw Error('missing '+${JSON.stringify(selector)});const r=e.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height}})()`)
  const result = await client.Page.captureScreenshot({ format: 'png', fromSurface: true, captureBeyondViewport: true })
  const image = PNG.sync.read(Buffer.from(result.data, 'base64'))
  const x = Math.max(0, Math.floor(rect.x))
  const y = Math.max(0, Math.floor(rect.y))
  const width = Math.min(image.width - x, Math.ceil(rect.width))
  const height = Math.min(image.height - y, Math.ceil(rect.height))
  const crop = new PNG({ width, height })
  PNG.bitblt(image, crop, x, y, width, height, 0, 0)
  return { png: PNG.sync.write(crop), rect }
}

async function inspect(client, rootSelector, popupSelector) {
  return evaluate(client, `(()=>{const root=document.querySelector(${JSON.stringify(rootSelector)});const popup=document.querySelector(${JSON.stringify(popupSelector)});const rect=e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height}};const style=e=>{const s=getComputedStyle(e);return{font:s.font,color:s.color,background:s.backgroundColor,border:s.border,borderRadius:s.borderRadius,padding:s.padding,margin:s.margin,width:s.width,minWidth:s.minWidth,maxWidth:s.maxWidth}};const fields=[...popup.querySelectorAll('.sapMDPHZRow')].map(row=>({row:rect(row),label:rect(row.querySelector('.sapMLabel')),labelText:row.querySelector('.sapMLabel')?.textContent.trim(),labelClass:row.querySelector('.sapMLabel')?.className,labelFor:row.querySelector('.sapMLabel')?.htmlFor,control:rect(row.querySelector('.sapMInputBase,.sapMSlt')),controlId:row.querySelector('.sapMInputBase,.sapMSlt')?.id,controlTag:row.querySelector('.sapMInputBase,.sapMSlt')?.tagName,controlStyle:style(row.querySelector('.sapMInputBase,.sapMSlt'))}));const yearCells=[...popup.querySelectorAll('.sapUiCalYearPicker [role="gridcell"]')].map(cell=>({text:cell.textContent.trim(),selected:cell.getAttribute('aria-selected')==='true',disabled:cell.getAttribute('aria-disabled')==='true',tabIndex:cell.tabIndex,focused:document.activeElement===cell}));const footer=popup.querySelector('.sapMFooter-CTX');return{root:rect(root),popup:rect(popup),popupStyle:style(popup),popupClass:popup.className,popupContent:popup.querySelector('.sapMPopoverCont')&&rect(popup.querySelector('.sapMPopoverCont')),fields,yearCells,footer:footer&&{rect:rect(footer),className:footer.className,style:style(footer),buttons:[...footer.querySelectorAll('.sapMBtn')].map(button=>({rect:rect(button),text:button.textContent.trim(),className:button.className,style:style(button)}))},bodyScroll:document.body.scrollHeight>innerHeight,highZoom:!!popup.querySelector('.sapMDPHZInputs')}})()`)
}

const tempRoot = await mkdtemp(join(tmpdir(), 'ui5-datepicker-highzoom-'))
const captureDirectory = process.env.UI5_DATE_PICKER_CAPTURE_DIRECTORY
  ? resolve(process.cwd(), process.env.UI5_DATE_PICKER_CAPTURE_DIRECTORY)
  : tempRoot
if (captureDirectory !== tempRoot)
  await mkdir(captureDirectory, { recursive: true })
const profile = join(tempRoot, 'edge-profile')
const server = createServer((_request, response) => {
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
  response.end(html)
})
server.listen(0, '127.0.0.1')
await once(server, 'listening')
let edge
let client
let debugPort
try {
  edge = spawn(edgePath, ['--headless=new', '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1', `--user-data-dir=${profile}`, '--disable-extensions', '--no-first-run', '--no-default-browser-check', '--window-size=300,760', '--force-device-scale-factor=1', 'about:blank'], { stdio: 'ignore', windowsHide: true })
  const portFile = join(profile, 'DevToolsActivePort')
  debugPort = await waitFor(async () => {
    const port = Number((await readFile(portFile, 'utf8')).split(/\r?\n/, 1)[0])
    return Number.isInteger(port) && port > 0 ? port : false
  }, 'Edge DevTools')
  let target = (await CDP.List({ port: debugPort })).find(item => item.type === 'page')
  if (!target)
    target = await CDP.New({ port: debugPort, url: 'about:blank' })
  client = await CDP({ host: '127.0.0.1', port: debugPort, target: target.id })
  await Promise.all([client.Page.enable(), client.Runtime.enable()])
  const runtimeErrors = []
  client.Runtime.exceptionThrown(({ exceptionDetails }) => runtimeErrors.push(`${exceptionDetails.text}: ${exceptionDetails.exception?.description ?? ''}`))
  client.Runtime.consoleAPICalled(({ type, args }) => {
    if (type === 'error')
      runtimeErrors.push(args.map(arg => arg.value ?? arg.description ?? '').join(' '))
  })
  await client.Page.setDeviceMetricsOverride({ width: 300, height: 760, deviceScaleFactor: 1, mobile: false })

  await navigate(client, `http://127.0.0.1:${server.address().port}/`)
  await waitFor(() => evaluate(client, 'window.ready && sap.ui.getCore().isThemeApplied()'), 'OpenUI5 1.153')
  await waitFor(() => evaluate(client, 'document.fonts.ready.then(()=>true)'), 'OpenUI5 fonts')
  await evaluate(client, 'datePicker.openBy(datePicker.getDomRef())')
  await waitFor(() => evaluate(client, '!!document.querySelector(".sapMRPCalendar .sapMDPHZInputs")'), 'OpenUI5 high-zoom form')
  const referenceForm = await inspect(client, '#sap-date-picker', '.sapMRPCalendar')
  const referenceFormCapture = await capture(client, '.sapMRPCalendar')
  await evaluate(client, 'document.querySelector(".sapMDPHZRow .sapMInputBaseIcon")?.click()')
  await waitFor(() => evaluate(client, '!!document.querySelector(".sapMRPCalendar .sapUiCalYearPicker")'), 'OpenUI5 high-zoom year picker')
  const referenceYears = await inspect(client, '#sap-date-picker', '.sapMRPCalendar')
  const referenceYearCapture = await capture(client, '.sapMRPCalendar')

  await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-datepicker--high-zoom&viewMode=story`)
  await waitFor(() => evaluate(client, '!!document.querySelector(".sapMDatePicker")'), 'Vue DatePicker story').catch(async (error) => {
    const details = await evaluate(client, `JSON.stringify({url:location.href,title:document.title,ready:document.readyState,body:document.body?.innerText?.slice(0,500),root:document.querySelector('#storybook-root')?.innerHTML.slice(0,1000),errors:${JSON.stringify(runtimeErrors)}})`)
    throw new Error(`${error.message}: ${details}`)
  })
  await waitFor(() => evaluate(client, 'document.fonts.ready.then(()=>true)'), 'Vue fonts')
  await evaluate(client, `(()=>{document.body.style.margin='0';const story=document.querySelector('#storybook-root');if(story){story.style.padding='16px';story.style.boxSizing='border-box'}document.documentElement.classList.add('sapUiSizeCozy');document.body.classList.add('sapUiSizeCozy');const root=document.querySelector('.sapMDatePicker');root.style.width='20rem';root.querySelector('input.sapMInputBaseInner')?.click()})()`)
  await waitFor(() => evaluate(client, '!!document.querySelector(".ui5-vue-datepicker-popup .sapMDPHZInputs")'), 'Vue high-zoom form').catch(async (error) => {
    const details = await evaluate(client, `({url:location.href,innerWidth,visualViewportWidth:visualViewport?.width,root:document.querySelector('.sapMDatePicker')?.outerHTML.slice(0,1600),popup:document.querySelector('.ui5-vue-datepicker-popup')?.outerHTML.slice(0,2600)})`)
    throw new Error(`${error.message}: ${JSON.stringify(details)}`)
  })
  const candidateForm = await inspect(client, '.sapMDatePicker', '.ui5-vue-datepicker-popup')
  const candidateFormCapture = await capture(client, '.ui5-vue-datepicker-popup')
  await evaluate(client, 'document.querySelector(".ui5-vue-datepicker-popup .sapMDPHZRow .sapMInputBaseIcon")?.click()')
  await waitFor(() => evaluate(client, '!!document.querySelector(".ui5-vue-datepicker-popup .sapUiCalYearPicker")'), 'Vue high-zoom year picker')
  const candidateYears = await inspect(client, '.sapMDatePicker', '.ui5-vue-datepicker-popup')
  const candidateYearCapture = await capture(client, '.ui5-vue-datepicker-popup')

  for (const [label, expected, actual] of [['high-zoom form', referenceForm, candidateForm], ['high-zoom year picker', referenceYears, candidateYears]]) {
    process.stdout.write(`${label}: OpenUI5 ${JSON.stringify(expected)}\n${label}: Vue ${JSON.stringify(actual)}\n`)
    if (expected.fields.length !== actual.fields.length || expected.highZoom !== actual.highZoom)
      throw new Error(`${label} field count/mode differs`)
    for (let index = 0; index < expected.fields.length; index++) {
      const left = expected.fields[index]
      const right = actual.fields[index]
      if (left.labelText !== right.labelText)
        throw new Error(`${label} field label/association ${index} differs`)
    }
    if (label === 'high-zoom year picker' && JSON.stringify(expected.yearCells) !== JSON.stringify(actual.yearCells))
      throw new Error(`high-zoom year picker selection/bounds differ: OpenUI5=${JSON.stringify(expected.yearCells)} Vue=${JSON.stringify(actual.yearCells)}`)
  }
  for (const [label, expected, actual] of [['form', referenceFormCapture, candidateFormCapture], ['year picker', referenceYearCapture, candidateYearCapture]]) {
    const a = PNG.sync.read(expected.png)
    const b = PNG.sync.read(actual.png)
    if (a.width !== b.width || a.height !== b.height) {
      if (process.env.UI5_DATE_PICKER_KEEP_CAPTURE === 'true') {
        await writeFile(join(captureDirectory, `${label.replaceAll(' ', '-')}-openui5.png`), expected.png)
        await writeFile(join(captureDirectory, `${label.replaceAll(' ', '-')}-vue.png`), actual.png)
      }
      throw new Error(`${label} popup dimensions differ: OpenUI5=${a.width}x${a.height}, Vue=${b.width}x${b.height}`)
    }
    const diff = new PNG({ width: a.width, height: a.height })
    const count = pixelmatch(a.data, b.data, diff.data, a.width, a.height, { threshold: 0.1, includeAA: false })
    const percent = count / (a.width * a.height) * 100
    process.stdout.write(`${label} popup: ${count} differing pixels (${percent.toFixed(3)}%) of ${a.width}x${a.height}\n`)
    if (process.env.UI5_DATE_PICKER_KEEP_CAPTURE === 'true') {
      await writeFile(join(captureDirectory, `${label.replaceAll(' ', '-')}-openui5.png`), expected.png)
      await writeFile(join(captureDirectory, `${label.replaceAll(' ', '-')}-vue.png`), actual.png)
      await writeFile(join(captureDirectory, `${label.replaceAll(' ', '-')}-diff.png`), PNG.sync.write(diff))
    }
    if (percent > 3)
      throw new Error(`${label} popup has visible differences (${percent.toFixed(3)}%)`)
  }
}
finally {
  await client?.close().catch(() => {})
  server.close()
  if (edge && edge.exitCode == null) {
    const exited = once(edge, 'exit')
    edge.kill()
    await Promise.race([exited, new Promise(resolve => setTimeout(resolve, 5000))])
  }
  if (process.env.UI5_DATE_PICKER_KEEP_CAPTURE === 'true')
    process.stdout.write(`Captures saved under ${captureDirectory}\n`)
  if (process.env.UI5_DATE_PICKER_KEEP_CAPTURE !== 'true' || captureDirectory !== tempRoot)
    await rm(tempRoot, { recursive: true, force: true, maxRetries: 10, retryDelay: 250 })
}
