import { Buffer } from 'node:buffer'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync, writeFileSync } from 'node:fs'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { createServer } from 'node:http'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { ui5CdnOrigin } from './ui5-cdn-cache.mjs'

const require = createRequire(import.meta.url)
const CDP = require('chrome-remote-interface')
const pixelmatchModule = require('pixelmatch')

const pixelmatch = pixelmatchModule.default ?? pixelmatchModule
const { PNG } = require('pngjs')

const storybookUrl = process.env.UI5_STORYBOOK_URL || 'http://localhost:6006'
const weekNumbering = process.env.UI5_DATE_PICKER_WEEK_NUMBERING || 'Default'
const secondaryCalendarType = process.env.UI5_DATE_PICKER_SECONDARY_CALENDAR || ''
const initialFocusedDate = process.env.UI5_DATE_PICKER_INITIAL_FOCUSED_DATE === 'true'
const rtl = process.env.UI5_DATE_PICKER_RTL === 'true'
const visualStoryId = secondaryCalendarType
  ? 'sap-m-datepicker--secondary-calendar'
  : initialFocusedDate
    ? 'sap-m-datepicker--initial-focused-date'
    : weekNumbering === 'ISO_8601' ? 'sap-m-datepicker--iso-week-numbering' : 'sap-m-datepicker--special-dates'
const valueStateStoryId = 'sap-m-datepicker--warning-state'
const viewport = { width: 900, height: 700, deviceScaleFactor: 1, mobile: false }
const edgePath = [
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(path => path && existsSync(path))
if (!edgePath)
  throw new Error('Microsoft Edge was not found.')

function referenceHtml(phoneMode = false) {
  const language = initialFocusedDate ? 'en-US' : 'de'
  return `<!doctype html><html lang="${language}"${rtl ? ' dir="rtl"' : ''}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m,sap.ui.unified" data-sap-ui-theme="sap_horizon" data-sap-ui-language="${language}"${rtl ? ' data-sap-ui-rtl="true"' : ''} data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script>
    <style>html,body{margin:0}body.sapUiBody{min-height:100vh}#mount{box-sizing:border-box;padding:16px;width:100%}</style></head>
    <body class="sapUiBody"><main id="mount"></main><script>
      sap.ui.getCore().attachInit(function(){
        if (${phoneMode}) { sap.ui.Device.system.phone=true;document.documentElement.classList.add('sap-phone');document.body.classList.add('sap-phone'); }
        window.datePicker = new sap.m.DatePicker({id:'sap-date-picker',value:${JSON.stringify(initialFocusedDate ? '' : '20260415')},valueFormat:'yyyyMMdd',displayFormat:${JSON.stringify(initialFocusedDate ? 'medium' : 'dd.MM.yyyy')},width:'20rem',showCurrentDateButton:${!initialFocusedDate},initialFocusedDateValue:${initialFocusedDate ? 'new Date(2026,3,15)' : 'undefined'},minDate:${initialFocusedDate ? 'new Date(2026,3,20)' : 'undefined'},maxDate:${initialFocusedDate ? 'new Date(2026,3,30)' : 'undefined'},secondaryCalendarType:${JSON.stringify(secondaryCalendarType || undefined)}});
        new sap.m.Label({text:'Delivery date',labelFor:datePicker}).addStyleClass('sapUiInvisibleText').placeAt('mount');
        if (!${initialFocusedDate}) {
          datePicker.addSpecialDate(new sap.ui.unified.DateTypeRange({startDate:new Date(2026,3,17),type:'Type03',tooltip:'Release'}));
          datePicker.addSpecialDate(new sap.ui.unified.DateTypeRange({startDate:new Date(2026,3,21),endDate:new Date(2026,3,23),type:'Type04',color:'#e9730c',ariaHasPopup:'Dialog'}));
        }
        if (${JSON.stringify(weekNumbering)} !== 'Default') datePicker.setCalendarWeekNumbering(${JSON.stringify(weekNumbering)});
        datePicker.placeAt('mount');sap.ui.getCore().applyChanges();window.datePickerReady=true;
        window.setDatePickerDensity=function(density){document.documentElement.classList.toggle('sapUiSizeCompact',density==='compact');document.body.classList.toggle('sapUiSizeCompact',density==='compact');sap.ui.getCore().applyChanges()};
      });
    </script></body></html>`
}

async function waitFor(callback, description, timeout = 45000) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    const result = await callback().catch(() => false)
    if (result)
      return result
    await new Promise(resolve => setTimeout(resolve, 100))
  }
  throw new Error(`Timed out waiting for ${description}`)
}

async function waitForAnimations(client, selector, description) {
  await waitFor(
    () => evaluate(client, `(() => {const target=document.querySelector(${JSON.stringify(selector)});return Boolean(target&&target.getAnimations({subtree:true}).every(animation=>animation.playState!=='running'))})()`),
    description,
  )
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
  if (rtl)
    await evaluate(client, 'document.documentElement.dir="rtl";document.body.dir="rtl";document.documentElement.classList.add("sapUiRtl");document.body.classList.add("sapUiRtl")')
}

async function metrics(client, rootSelector, popupSelector) {
  return evaluate(client, `(() => {
    const root=document.querySelector(${JSON.stringify(rootSelector)});
    if(!root) throw new Error('Missing date picker root: '+${JSON.stringify(rootSelector)});
    const input=root.querySelector('input.sapMInputBaseInner');
    const icon=root.querySelector('.sapMInputBaseIconContainer');
    const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}};
    const classNames=e=>e&&[...e.classList].sort().join(' ');
    const style=e=>{const s=getComputedStyle(e);return {left:s.left,right:s.right,top:s.top,bottom:s.bottom,border:s.border,borderRadius:s.borderRadius,background:s.backgroundColor,color:s.color,font:s.font,fontSize:s.fontSize,lineHeight:s.lineHeight,overflow:s.overflow,maxWidth:s.maxWidth,maxHeight:s.maxHeight,padding:s.padding,boxShadow:s.boxShadow}};
    const popup=document.querySelector(${JSON.stringify(popupSelector)});
    const popupContent=popup?.querySelector('.sapMPopoverCont');const popupContentMetrics=popupContent&&{rect:rect(popupContent),className:popupContent.className,inlineStyle:popupContent.getAttribute('style'),style:style(popupContent)};
    const calendar=popup?.querySelector('.sapUiCal');
    const day=[...(calendar?.querySelectorAll('.sapUiCalItem')??[])].find(e=>e.getAttribute('data-sap-day')==='20260415'||e.getAttribute('data-date')==='2026-04-15'||e.getAttribute('aria-label')?.includes('April 15, 2026')||e.getAttribute('aria-label')?.includes('15. April 2026'));
    const specialDay=date=>[...(calendar?.querySelectorAll('.sapUiCalItem')??[])].find(e=>e.getAttribute('data-sap-day')===date.replaceAll('-','')||e.getAttribute('data-date')===date);
    const specialDates=['2026-04-17','2026-04-21'].map(date=>{const item=specialDay(date);const marker=item?.querySelector('.sapUiCalSpecialDate');const markerStyle=marker&&getComputedStyle(marker);return {date,className:classNames(item),title:item?.getAttribute('title'),hasPopup:item?.getAttribute('aria-haspopup'),rect:item&&rect(item),style:item&&style(item),marker:marker&&{rect:rect(marker),background:markerStyle.backgroundColor,display:markerStyle.display,position:markerStyle.position,width:markerStyle.width,height:markerStyle.height,bottom:markerStyle.bottom,left:markerStyle.left}}});
    const head=calendar?.querySelector('.sapUiCalHead');const month=calendar?.querySelector('.sapUiCalMonthView');const monthRows=[...(month?.children??[])].filter(e=>e.getAttribute('role')==='row').map(e=>{const s=getComputedStyle(e);return {rect:rect(e),className:e.className,display:s.display,gridTemplateColumns:s.gridTemplateColumns,columns:[...e.children].slice(0,3).map(child=>({className:child.className,rect:rect(child),width:getComputedStyle(child).width,float:getComputedStyle(child).float}))}});const weekdays=[...(calendar?.querySelectorAll('.sapUiCalWH')??[])].map(e=>({text:e.textContent.trim(),rect:rect(e)}));const headButton=head?.querySelector('button');const todayButton=calendar?.querySelector('.sapUiCalHeadToday');const focused=calendar?.querySelector('.sapUiCalMonthView [tabindex="0"]');const focusedDate=focused?.getAttribute('data-date')??focused?.getAttribute('data-sap-day')?.replace(/^(\\d{4})(\\d{2})(\\d{2})$/,'$1-$2-$3');
    const weekNumbers=[...(calendar?.querySelectorAll('.sapUiCalWeekNum')??[])].map(e=>e.textContent.trim());const weekNumberCells=[...(calendar?.querySelectorAll('.sapUiCalWeekNum')??[])].map(e=>({text:e.textContent.trim(),rect:rect(e),style:style(e)}));
    const dayCells=[...(calendar?.querySelectorAll('.sapUiCalItem')??[])].map(e=>{const text=e.querySelector('.sapUiCalItemText');const secondary=e.querySelector('.sapUiCalItemSecText');const itemStyle=getComputedStyle(e);const textStyle=text&&getComputedStyle(text);return {date:e.getAttribute('data-date')??e.getAttribute('data-sap-day')?.replace(/^(\\d{4})(\\d{2})(\\d{2})$/,'$1-$2-$3'),className:classNames(e),text:text?.textContent.trim(),rect:rect(e),style:{color:itemStyle.color,background:itemStyle.backgroundColor,border:itemStyle.border,borderRadius:itemStyle.borderRadius},textRect:text&&rect(text),textStyle:textStyle&&{color:textStyle.color,font:textStyle.font,fontSize:textStyle.fontSize,lineHeight:textStyle.lineHeight,display:textStyle.display,position:textStyle.position,verticalAlign:textStyle.verticalAlign,textAlign:textStyle.textAlign,textRendering:textStyle.textRendering,textTransform:textStyle.textTransform,letterSpacing:textStyle.letterSpacing,fontKerning:textStyle.fontKerning,fontFeatureSettings:textStyle.fontFeatureSettings,fontSynthesis:textStyle.fontSynthesis,padding:textStyle.padding,margin:textStyle.margin},secondary:secondary?.textContent.trim()??''}});
    const secondary=day?.querySelector('.sapUiCalItemSecText');
    const headButtons=[...(head?.querySelectorAll('button')??[])].map(button=>({label:button.getAttribute('aria-label'),text:button.textContent.trim(),className:classNames(button),disabled:button.disabled,tabIndex:button.tabIndex,rect:rect(button),opacity:getComputedStyle(button).opacity,style:style(button)}));
    return {root:rect(root),secondaryCalendarType:root.__vueParentComponent?.props?.secondaryCalendarType,input:input&&rect(input),inputValue:input?.value,icon:icon&&rect(icon),rootStyle:style(root),inputStyle:style(input),popup:popup&&rect(popup),popupClass:popup?.className,popupStyle:popup&&style(popup),popupContent:popupContentMetrics,calendar:calendar&&rect(calendar),head:head&&rect(head),headButton:headButton&&{rect:rect(headButton),minHeight:getComputedStyle(headButton).minHeight},headButtons,todayButton:todayButton&&{rect:rect(todayButton),style:style(todayButton)},focusedDate,specialDates,weekNumbers,weekNumberCells,dayCells,month:month&&rect(month),monthClass:month?.className,monthMarkup:month?.outerHTML.slice(0,600),monthRows,weekdays,day:day&&rect(day),dayDate:day?.getAttribute('data-date'),dayLabel:day?.getAttribute('aria-label'),dayText:day?.textContent.trim(),secondaryDay:secondary&&{text:secondary.textContent.trim(),rect:rect(secondary),style:style(secondary)},dateSamples:[...(calendar?.querySelectorAll('.sapUiCalItem')??[])].slice(0,10).map(e=>({text:e.textContent.trim(),date:e.getAttribute('data-date'),sapday:e.getAttribute('data-sap-day'),label:e.getAttribute('aria-label')})),dayCount:calendar?.querySelectorAll('.sapUiCalItem').length,dayStyle:day&&style(day)};
  })()`)
}

async function captureTarget(client, selector) {
  const bounds = await evaluate(client, `(() => {const node=document.querySelector(${JSON.stringify(selector)});if(!node)return null;const r=node.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height}})()`)
  if (!bounds?.width || !bounds?.height)
    throw new Error(`Missing or empty visual target: ${selector}`)
  const screenshot = await client.Page.captureScreenshot({ format: 'png', fromSurface: true, captureBeyondViewport: true })
  const page = PNG.sync.read(Buffer.from(screenshot.data, 'base64'))
  const left = Math.max(0, Math.floor(bounds.x))
  const top = Math.max(0, Math.floor(bounds.y))
  const right = Math.min(page.width, Math.ceil(bounds.x + bounds.width))
  const bottom = Math.min(page.height, Math.ceil(bounds.y + bounds.height))
  const target = new PNG({ width: right - left, height: bottom - top })
  PNG.bitblt(page, target, left, top, target.width, target.height, 0, 0)
  return PNG.sync.write(target)
}

async function captureDateCellInteraction(client, selector, label) {
  await client.DOM.enable()
  await client.CSS.enable()

  async function forcePseudoState(forcedPseudoClasses) {
    // Calendar updates can replace a focused cell while the interaction matrix
    // is being captured. Resolve the node for each CDP operation instead of
    // reusing an id that may have been detached from the document.
    const { root } = await client.DOM.getDocument({ depth: -1 })
    const { nodeId } = await client.DOM.querySelector({ nodeId: root.nodeId, selector })
    if (!nodeId)
      throw new Error(`${label} date cell is missing`)
    await client.CSS.forcePseudoState({ nodeId, forcedPseudoClasses })
  }

  try {
    await forcePseudoState(['hover'])
    const hovered = await captureTarget(client, selector)
    const hoverStyle = await evaluate(client, `(() => {const e=document.querySelector(${JSON.stringify(selector)});const s=getComputedStyle(e);const t=e.querySelector('.sapUiCalItemText');const ts=t&&getComputedStyle(t);return {hover:e.matches(':hover'),background:s.backgroundColor,color:s.color,border:s.border,textBackground:ts?.backgroundColor,textColor:ts?.color,textWeight:ts?.fontWeight}})()`)
    if (!hoverStyle.hover)
      throw new Error(`${label} hover state was not activated by the browser`)

    await forcePseudoState(['active'])
    const pressed = await captureTarget(client, selector)
    const pressStyle = await evaluate(client, `(() => {const e=document.querySelector(${JSON.stringify(selector)});const s=getComputedStyle(e);const t=e.querySelector('.sapUiCalItemText');const ts=t&&getComputedStyle(t);return {active:e.matches(':active'),background:s.backgroundColor,color:s.color,border:s.border,textBackground:ts?.backgroundColor,textColor:ts?.color,textWeight:ts?.fontWeight}})()`)
    if (!pressStyle.active)
      throw new Error(`${label} pressed state was not activated by the browser`)

    await forcePseudoState(['focus', 'focus-visible'])
    const focused = await captureTarget(client, selector)
    const focusStyle = await evaluate(client, `(() => {const e=document.querySelector(${JSON.stringify(selector)});const s=getComputedStyle(e);return {focus:e.matches(':focus'),focusVisible:e.matches(':focus-visible'),outline:s.outline,outlineOffset:s.outlineOffset,boxShadow:s.boxShadow}})()`)
    if (!focusStyle.focus || !focusStyle.focusVisible)
      throw new Error(`${label} keyboard focus-visible state was not activated by the browser`)
    return { hovered, hoverStyle, pressed, pressStyle, focused, focusStyle }
  }
  finally {
    await forcePseudoState([]).catch(() => {})
  }
}

const tempRoot = await mkdtemp(join(tmpdir(), 'ui5-datepicker-visual-'))

function comparePixels(label, referenceBuffer, candidateBuffer, maximumDifference = 0.025) {
  const reference = PNG.sync.read(referenceBuffer)
  const candidate = PNG.sync.read(candidateBuffer)
  if (reference.width !== candidate.width || reference.height !== candidate.height)
    throw new Error(`${label} image dimensions differ: OpenUI5=${reference.width}x${reference.height} Vue=${candidate.width}x${candidate.height}`)
  const diff = new PNG({ width: reference.width, height: reference.height })
  const differingPixels = pixelmatch(reference.data, candidate.data, diff.data, reference.width, reference.height, { threshold: 0.1, includeAA: false })
  const percent = (differingPixels / (reference.width * reference.height) * 100).toFixed(3)
  let minX = reference.width
  let minY = reference.height
  let maxX = -1
  let maxY = -1
  for (let index = 0; index < diff.data.length; index += 4) {
    if (!diff.data[index + 3])
      continue
    const x = (index / 4) % reference.width
    const y = Math.floor(index / 4 / reference.width)
    minX = Math.min(minX, x)
    minY = Math.min(minY, y)
    maxX = Math.max(maxX, x)
    maxY = Math.max(maxY, y)
  }
  process.stdout.write(`${label}: ${differingPixels} differing pixels (${percent}%) of ${reference.width}x${reference.height}; diff bounds ${JSON.stringify({ minX, minY, maxX, maxY })}\n`)
  if (differingPixels && process.env.UI5_DATE_PICKER_KEEP_CAPTURE === 'true') {
    const prefix = label.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-')
    writeFileSync(join(tempRoot, `${prefix}-reference.png`), referenceBuffer)
    writeFileSync(join(tempRoot, `${prefix}-candidate.png`), candidateBuffer)
    writeFileSync(join(tempRoot, `${prefix}-diff.png`), PNG.sync.write(diff))
    process.stdout.write(`Saved ${label} comparison captures under ${tempRoot}\n`)
  }
  if (differingPixels / (reference.width * reference.height) > maximumDifference)
    throw new Error(`${label} has visible pixel differences (${percent}%)`)
}

async function valueStateMessageMetrics(client, rootSelector, messageSelector) {
  return evaluate(client, `(() => {
    const root=document.querySelector(${JSON.stringify(rootSelector)});
    const anchor=root?.querySelector('.sapMInputBaseContentWrapper');
    const message=document.querySelector(${JSON.stringify(messageSelector)});
    const rect=e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}};
    const style=e=>{const s=getComputedStyle(e);return {left:s.left,right:s.right,position:s.position,border:s.border,borderRadius:s.borderRadius,background:s.backgroundColor,color:s.color,font:s.font,fontSize:s.fontSize,lineHeight:s.lineHeight,padding:s.padding,boxShadow:s.boxShadow}};
    return {anchor:anchor&&rect(anchor),message:message&&rect(message),messageStyle:message&&style(message),messageClass:message?.className,text:message?.textContent?.trim()};
  })()`)
}

function assertClose(label, reference, candidate, tolerance = 1) {
  const delta = Math.abs(reference - candidate)
  if (delta > tolerance)
    throw new Error(`${label}: OpenUI5=${reference}px Vue=${candidate}px (delta ${delta}px)`)
}

const profileDir = join(tempRoot, 'edge-profile')
const referenceServer = createServer((request, response) => {
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
  response.end(referenceHtml(new URL(request.url, 'http://localhost').searchParams.has('phone')))
})
referenceServer.listen(0, '127.0.0.1')
await once(referenceServer, 'listening')
const referenceUrl = `http://127.0.0.1:${referenceServer.address().port}/`
let edge
let client
const runtimeErrors = []
const runtimeConsoleErrors = []
let debuggingPort
try {
  edge = spawn(edgePath, ['--headless=new', '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1', `--user-data-dir=${profileDir}`, '--disable-extensions', '--no-first-run', '--no-default-browser-check', `--window-size=${viewport.width},${viewport.height}`, '--force-device-scale-factor=1', 'about:blank'], { stdio: 'ignore', windowsHide: true })
  const portFile = join(profileDir, 'DevToolsActivePort')
  debuggingPort = await waitFor(async () => {
    const port = Number((await readFile(portFile, 'utf8')).split(/\r?\n/, 1)[0])
    return Number.isInteger(port) && port > 0 ? port : false
  }, 'Edge DevTools port')
  const target = await waitFor(async () => (await CDP.List({ port: debuggingPort })).find(item => item.type === 'page'), 'Edge page')
  client = await CDP({ host: '127.0.0.1', port: debuggingPort, target: target.id })
  await Promise.all([client.Page.enable(), client.Runtime.enable()])
  client.Runtime.exceptionThrown(({ exceptionDetails }) => runtimeErrors.push(`${exceptionDetails.text}: ${exceptionDetails.exception?.description ?? ''}`))
  client.Runtime.consoleAPICalled(({ type, args }) => {
    if (type === 'error')
      runtimeConsoleErrors.push(args.map(arg => arg.value ?? arg.description ?? '').join(' '))
  })
  await client.Page.setDeviceMetricsOverride(viewport)

  await navigate(client, referenceUrl)
  await waitFor(() => evaluate(client, 'window.datePickerReady === true'), 'OpenUI5 1.153 DatePicker').catch(async (error) => {
    const details = await evaluate(client, `({ readyState: document.readyState,title:document.title,sap:!!window.sap,body:document.body?.innerText,scripts:[...document.scripts].map(script=>({src:script.src,readyState:script.readyState})) })`)
    throw new Error(`${error.message}\nReference browser state: ${JSON.stringify(details)}`)
  })
  await waitFor(() => evaluate(client, 'sap.ui.getCore().isThemeApplied()'), 'OpenUI5 Horizon theme')
  await waitFor(() => evaluate(client, `!![...document.fonts].find(f=>f.family.replace(/["']/g,'')==='72'&&f.status==='loaded')`), 'SAP 72 font')
  await waitFor(() => evaluate(client, 'document.fonts ? document.fonts.ready.then(() => true) : true'), 'OpenUI5 icon and text fonts')
  const referenceByDensity = new Map()
  for (const density of ['cozy', 'compact']) {
    await evaluate(client, `setDatePickerDensity(${JSON.stringify(density)})`)
    const field = await metrics(client, '#sap-date-picker', '.sapMPopover')
    const originalRootStyle = await evaluate(client, 'datePicker.getDomRef().getAttribute("style")||""')
    await evaluate(client, 'new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
    const fieldPixels = await captureTarget(client, '#sap-date-picker')
    await evaluate(client, 'datePicker.openBy(datePicker.getDomRef())')
    await waitFor(() => evaluate(client, '!!document.querySelector(".sapMRPCalendar .sapUiCalItem")'), 'OpenUI5 calendar popup').catch(async (error) => {
      const details = await evaluate(client, `({popup:document.querySelector('.sapMRPCalendar')?.outerHTML.slice(0,500),calendar:document.querySelector('.sapUiCal')?.outerHTML.slice(0,500),state:datePicker.isOpen()})`)
      throw new Error(`${error.message}\nOpenUI5 popup state: ${JSON.stringify(details)}`)
    })
    await waitForAnimations(client, '.sapMRPCalendar', `${density} OpenUI5 popup animation`)
    const open = await metrics(client, '#sap-date-picker', '.sapMRPCalendar')
    await evaluate(client, 'new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
    const popupPixels = await captureTarget(client, '.sapMRPCalendar .sapUiCal')
    referenceByDensity.set(density, { field, open, fieldPixels, popupPixels })
    await evaluate(client, 'datePicker._oPopup.close();true')
    await waitFor(() => evaluate(client, '!datePicker.isOpen()'), `${density} OpenUI5 popup close before edge capture`)
    await evaluate(client, 'new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
    await evaluate(client, `(() => {const field=datePicker.getDomRef();Object.assign(field.style,{position:'fixed',right:'16px',bottom:'16px',left:'auto',top:'auto',width:'320px'});datePicker.openBy(field)})()`)
    await waitFor(() => evaluate(client, '!!document.querySelector(".sapMRPCalendar .sapUiCalItem")'), `${density} bottom-edge OpenUI5 popup`)
    const edge = await metrics(client, '#sap-date-picker', '.sapMRPCalendar')
    referenceByDensity.get(density).bottomEdge = edge
    await evaluate(client, `datePicker._oPopup.close();datePicker.getDomRef().setAttribute("style",${JSON.stringify(originalRootStyle)});sap.ui.getCore().applyChanges();true`)
    await evaluate(client, 'datePicker.openBy(datePicker.getDomRef())')
    await waitFor(() => evaluate(client, '!!document.querySelector(".sapMRPCalendar .sapUiCalItem")'), `${density} OpenUI5 interaction calendar`)
    if (!initialFocusedDate)
      referenceByDensity.get(density).cellInteraction = await captureDateCellInteraction(client, '.sapMRPCalendar .sapUiCalItemSel', `${density} OpenUI5 selected`)
    await evaluate(client, 'datePicker._oPopup.close();true')
    await waitFor(() => evaluate(client, '!datePicker.isOpen()'), `${density} OpenUI5 interaction popup close`)
  }

  const valueStateCases = [
    { state: 'Warning', text: 'Review this date before delivery.' },
    { state: 'Error', text: 'Enter a valid delivery date.' },
    { state: 'Information', text: 'Dates in the past need review.' },
  ]
  const referenceValueStateMessages = new Map()
  for (const density of ['cozy', 'compact']) {
    for (const valueState of valueStateCases) {
      await evaluate(client, `setDatePickerDensity(${JSON.stringify(density)});datePicker.setValueState(${JSON.stringify(valueState.state)}).setValueStateText(${JSON.stringify(valueState.text)});datePicker.getFocusDomRef().focus()`)
      await waitFor(() => evaluate(client, `!!document.querySelector(".sapMValueStateMessage${valueState.state}")`), `${density} OpenUI5 ${valueState.state} value-state message`)
      await waitForAnimations(client, `.sapMValueStateMessage${valueState.state}`, `${density} OpenUI5 ${valueState.state} value-state message`)
      referenceValueStateMessages.set(`${density}:${valueState.state}`, await valueStateMessageMetrics(client, '#sap-date-picker', `.sapMValueStateMessage${valueState.state}`))
      await evaluate(client, 'datePicker.getFocusDomRef().blur();datePicker.setValueState("None");true')
    }
  }

  const disabledByDensity = new Map()
  if (!initialFocusedDate) {
    for (const density of ['cozy', 'compact']) {
      await evaluate(client, `setDatePickerDensity(${JSON.stringify(density)});datePicker.setEnabled(false);sap.ui.getCore().applyChanges()`)
      const field = await metrics(client, '#sap-date-picker', '.sapMPopover')
      await evaluate(client, 'new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
      const pixels = await captureTarget(client, '#sap-date-picker')
      disabledByDensity.set(density, { field, pixels })
      await evaluate(client, 'datePicker.setEnabled(true);sap.ui.getCore().applyChanges()')
    }
  }

  for (const density of ['cozy', 'compact']) {
    await navigate(client, `${storybookUrl}/iframe.html?id=${visualStoryId}&viewMode=story`)
    await waitFor(() => evaluate(client, `!!document.querySelector('.sapMDatePicker')`), 'Vue DatePicker story').catch(async (error) => {
      const details = await evaluate(client, `({url:location.href,title:document.title,body:document.body?.innerText?.slice(0,1200),root:document.querySelector('#storybook-root')?.innerHTML.slice(0,1200)})`)
      throw new Error(`${error.message}\nVue story browser state: ${JSON.stringify(details)}\nRuntime errors: ${JSON.stringify(runtimeErrors)}\nConsole errors: ${JSON.stringify(runtimeConsoleErrors)}`)
    })
    await evaluate(client, `(() => { document.body.style.margin='0';const root=document.querySelector('#storybook-root');if(root){root.style.padding='16px';root.style.boxSizing='border-box'} })()`)
    await waitFor(() => evaluate(client, 'document.fonts ? document.fonts.ready : Promise.resolve()'), 'Vue fonts')
    await evaluate(client, `(() => {const classes=['sapUiSizeCozy','sapUiSizeCompact','sapUiSizeCondensed'];for(const element of [document.documentElement,document.body,...document.querySelectorAll('.sapUiSizeCozy,.sapUiSizeCompact,.sapUiSizeCondensed')])for(const className of classes)element?.classList.remove(className);const active='sapUiSize'+${JSON.stringify(density[0].toUpperCase() + density.slice(1))};document.documentElement.classList.add(active);document.body.classList.add(active)})()`)
    const candidate = await metrics(client, '.sapMDatePicker', '.ui5-vue-datepicker-popup')
    const reference = referenceByDensity.get(density)
    await evaluate(client, 'new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
    comparePixels(`${density} DatePicker field`, reference.fieldPixels, await captureTarget(client, '.sapMDatePicker'))
    assertClose(`${density} field width`, reference.field.root.width, candidate.root.width)
    assertClose(`${density} field height`, reference.field.root.height, candidate.root.height)
    assertClose(`${density} input height`, reference.field.input.height, candidate.input.height)
    assertClose(`${density} icon width`, reference.field.icon.width, candidate.icon.width)
    await evaluate(client, `document.querySelector('.ui5-datepicker-trigger').click()`)
    await waitFor(() => evaluate(client, '!!document.querySelector(".ui5-vue-datepicker-popup .sapUiCalItem")'), 'Vue DatePicker popup', 10000).catch(async (error) => {
      const details = await evaluate(client, `({url:location.href,title:document.title,body:document.body?.innerText?.slice(0,500),bodyHtml:document.body?.innerHTML?.slice(0,1000),popup:document.querySelector('.ui5-vue-datepicker-popup')?.outerHTML.slice(0,1600)??null,trigger:document.querySelector('.ui5-datepicker-trigger')?.outerHTML.slice(0,600)??null,root:document.querySelector('.sapMDatePicker')?.outerHTML.slice(0,1800)??null,errors:${JSON.stringify(runtimeErrors)},consoleErrors:${JSON.stringify(runtimeConsoleErrors)}})`)
      throw new Error(`${error.message}; Vue popup state: ${JSON.stringify(details)}`)
    })
    await waitForAnimations(client, '.ui5-vue-datepicker-popup', `${density} Vue popup animation`)
    await waitFor(() => evaluate(client, 'document.fonts ? document.fonts.ready : Promise.resolve()'), 'Vue calendar fonts')
    const openCandidate = await metrics(client, '.sapMDatePicker', '.ui5-vue-datepicker-popup')
    await evaluate(client, 'new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
    for (const selector of ['sapUiCalHeadPrev', 'sapUiCalHeadNext']) {
      const expected = reference.open.headButtons.find(button => button.className.split(' ').includes(selector))
      const actual = openCandidate.headButtons.find(button => button.className.split(' ').includes(selector))
      if (!expected || !actual || expected.disabled !== actual.disabled || expected.tabIndex !== actual.tabIndex || expected.opacity !== actual.opacity || expected.className.split(' ').includes('sapUiCalDsbl') !== actual.className.split(' ').includes('sapUiCalDsbl'))
        throw new Error(`${density} ${selector} boundary state differs: OpenUI5=${JSON.stringify(expected)} Vue=${JSON.stringify(actual)}`)
      for (const dimension of ['x', 'y', 'width', 'height'])
        assertClose(`${density} ${selector} header ${dimension}`, expected.rect[dimension], actual.rect[dimension])
    }
    if (reference.open.dayCount !== 42 || openCandidate.dayCount !== 42)
      throw new Error(`${density} calendar day grid is incomplete: OpenUI5=${reference.open.dayCount} Vue=${openCandidate.dayCount}`)
    const cellGeometryDifferences = reference.open.dayCells.flatMap((expected, index) => {
      const actual = openCandidate.dayCells[index]
      return actual && ['x', 'y', 'width', 'height'].some(dimension => Math.abs(expected.rect[dimension] - actual.rect[dimension]) > 0.1)
        ? [{ date: expected.date, openui5: expected.rect, vue: actual.rect }]
        : []
    })
    if (cellGeometryDifferences.length)
      process.stdout.write(`${density}: differing day-cell geometry ${JSON.stringify({ referencePopup: reference.open.popup, vuePopup: openCandidate.popup, referenceCalendar: reference.open.calendar, vueCalendar: openCandidate.calendar, referenceHead: reference.open.head, vueHead: openCandidate.head, month: reference.open.month, vueMonth: openCandidate.month, referenceFirstDateRow: reference.open.monthRows[1], vueFirstDateRow: openCandidate.monthRows[1], openui5WeekNumbers: reference.open.weekNumberCells.slice(0, 1).map(({ text, rect, style }) => ({ text, rect, width: style?.width })), vueWeekNumbers: openCandidate.weekNumberCells.slice(0, 1).map(({ text, rect, style }) => ({ text, rect, width: style?.width })), cells: cellGeometryDifferences.slice(0, 3) })}\n`)
    for (let index = 0; index < reference.open.dayCells.length; index++) {
      const expected = reference.open.dayCells[index]
      const actual = openCandidate.dayCells[index]
      if (!expected || !actual || expected.date !== actual.date || expected.text !== actual.text || expected.className !== actual.className || expected.secondary !== actual.secondary)
        throw new Error(`${density} calendar cell ${index} content/state differs: OpenUI5=${JSON.stringify(expected)} Vue=${JSON.stringify(actual)}`)
      for (const dimension of ['x', 'y', 'width', 'height']) {
        assertClose(`${density} calendar cell ${expected.date} ${dimension}`, expected.rect[dimension], actual.rect[dimension])
        assertClose(`${density} calendar cell text ${expected.date} ${dimension}`, expected.textRect[dimension], actual.textRect[dimension])
      }
      for (const property of ['color', 'background', 'border', 'borderRadius']) {
        if (expected.style[property] !== actual.style[property])
          throw new Error(`${density} calendar cell ${expected.date} ${property} differs: OpenUI5=${expected.style[property]} Vue=${actual.style[property]}`)
      }
      for (const property of Object.keys(expected.textStyle)) {
        if (expected.textStyle[property] !== actual.textStyle[property])
          throw new Error(`${density} calendar cell text ${expected.date} ${property} differs: OpenUI5=${expected.textStyle[property]} Vue=${actual.textStyle[property]}`)
      }
    }
    if (JSON.stringify(reference.open.weekNumbers) !== JSON.stringify(openCandidate.weekNumbers))
      throw new Error(`${density} week numbering differs for ${weekNumbering}: OpenUI5=${JSON.stringify(reference.open.weekNumbers)} Vue=${JSON.stringify(openCandidate.weekNumbers)}`)
    if (secondaryCalendarType) {
      if (!reference.open.monthClass.includes('sapUiCalMonthSecType') || !openCandidate.monthClass.includes('sapUiCalMonthSecType'))
        throw new Error(`${density} secondary calendar class missing: OpenUI5=${reference.open.monthClass} Vue=${openCandidate.monthClass}; Vue prop=${openCandidate.secondaryCalendarType}; month=${openCandidate.monthMarkup}`)
      if (reference.open.secondaryDay?.text !== openCandidate.secondaryDay?.text)
        throw new Error(`${density} secondary calendar day differs: OpenUI5=${JSON.stringify(reference.open.secondaryDay)} Vue=${JSON.stringify(openCandidate.secondaryDay)}`)
      for (const dimension of ['x', 'y', 'width', 'height'])
        assertClose(`${density} secondary calendar day ${dimension}`, reference.open.secondaryDay.rect[dimension], openCandidate.secondaryDay.rect[dimension])
    }
    for (const part of ['popup', 'calendar', 'head']) {
      for (const dimension of ['x', 'y', 'width', 'height'])
        assertClose(`${density} ${part} ${dimension}`, reference.open[part][dimension], openCandidate[part][dimension])
    }
    if (initialFocusedDate) {
      if (reference.open.focusedDate !== '2026-04-20' || openCandidate.focusedDate !== reference.open.focusedDate)
        throw new Error(`${density} initial focused date differs: OpenUI5=${reference.open.focusedDate} Vue=${openCandidate.focusedDate}`)
    }
    if (!reference.open.popupClass.includes('sapMRPCalendar') || !openCandidate.popupClass.includes('sapMRPCalendar'))
      throw new Error(`${density} DatePicker popup must use sapMRPCalendar: OpenUI5=${reference.open.popupClass} Vue=${openCandidate.popupClass}`)
    if (!reference.open.popupContent.className.includes('sapUiScrollDelegate') || !openCandidate.popupContent.className.includes('sapUiScrollDelegate')) {
      throw new Error(`${density} DatePicker popup scroll delegate is missing: OpenUI5=${reference.open.popupContent.className} Vue=${openCandidate.popupContent.className}`)
    }
    else if (!initialFocusedDate) {
      if (!reference.open.todayButton || !openCandidate.todayButton)
        throw new Error(`${density} Today button missing: OpenUI5=${Boolean(reference.open.todayButton)} Vue=${Boolean(openCandidate.todayButton)}`)
      for (const dimension of ['x', 'width', 'height'])
        assertClose(`${density} Today button ${dimension}`, reference.open.todayButton.rect[dimension], openCandidate.todayButton.rect[dimension])
      for (let index = 0; index < reference.open.specialDates.length; index++) {
        const referenceSpecial = reference.open.specialDates[index]
        const candidateSpecial = openCandidate.specialDates[index]
        if (!referenceSpecial || !candidateSpecial || referenceSpecial.className !== candidateSpecial.className || referenceSpecial.title !== candidateSpecial.title || referenceSpecial.hasPopup !== candidateSpecial.hasPopup || referenceSpecial.marker?.background !== candidateSpecial.marker?.background)
          throw new Error(`${density} special date ${index} state mismatch: OpenUI5=${JSON.stringify(referenceSpecial)} Vue=${JSON.stringify(candidateSpecial)}`)
        for (const dimension of ['x', 'y', 'width', 'height']) {
          try {
            assertClose(`${density} special date ${index} ${dimension}`, referenceSpecial.rect[dimension], candidateSpecial.rect[dimension])
            assertClose(`${density} special date marker ${index} ${dimension}`, referenceSpecial.marker.rect[dimension], candidateSpecial.marker.rect[dimension])
          }
          catch (error) {
            throw new Error(`${error.message}; OpenUI5 layout=${JSON.stringify({ month: reference.open.month, class: reference.open.monthClass, rows: reference.open.monthRows, weekdays: reference.open.weekdays })} Vue layout=${JSON.stringify({ month: openCandidate.month, class: openCandidate.monthClass, rows: openCandidate.monthRows, weekdays: openCandidate.weekdays })}; OpenUI5 calendar=${JSON.stringify(reference.open.calendar)} Vue calendar=${JSON.stringify(openCandidate.calendar)} OpenUI5 cell=${JSON.stringify(referenceSpecial)} Vue cell=${JSON.stringify(candidateSpecial)}`)
          }
        }
      }
    }
    for (const property of ['border', 'borderRadius', 'background', 'overflow', 'maxWidth', 'maxHeight', 'padding', 'boxShadow']) {
      if (reference.open.popupStyle[property] !== openCandidate.popupStyle[property])
        throw new Error(`${density} popup ${property} differs: OpenUI5=${reference.open.popupStyle[property]} Vue=${openCandidate.popupStyle[property]}; content OpenUI5=${JSON.stringify(reference.open.popupContent)} Vue=${JSON.stringify(openCandidate.popupContent)}`)
    }
    for (const dimension of ['x', 'y', 'width', 'height'])
      assertClose(`${density} popup content ${dimension}`, reference.open.popupContent.rect[dimension], openCandidate.popupContent.rect[dimension])
    for (const property of ['border', 'borderRadius', 'background', 'color', 'font', 'fontSize', 'lineHeight', 'overflow', 'maxWidth', 'maxHeight', 'padding', 'boxShadow']) {
      if (reference.open.popupContent.style[property] !== openCandidate.popupContent.style[property])
        throw new Error(`${density} popup content ${property} differs: OpenUI5=${JSON.stringify(reference.open.popupContent)} Vue=${JSON.stringify(openCandidate.popupContent)}; popup roots OpenUI5=${reference.open.popupClass} Vue=${openCandidate.popupClass}`)
    }
    comparePixels(`${density} DatePicker calendar`, reference.popupPixels, await captureTarget(client, '.ui5-vue-datepicker-popup .sapUiCal'))
    process.stdout.write(`${density}: field OpenUI5 ${JSON.stringify(reference.field.root)}, Vue ${JSON.stringify(candidate.root)}; popup OpenUI5 ${JSON.stringify(reference.open.popup)}, Vue ${JSON.stringify(openCandidate.popup)}; calendar OpenUI5 ${JSON.stringify(reference.open.calendar)} Vue ${JSON.stringify(openCandidate.calendar)}; header OpenUI5 ${JSON.stringify(reference.open.head)} Vue ${JSON.stringify(openCandidate.head)}; ${initialFocusedDate ? `initial focused date ${openCandidate.focusedDate} matches` : `Today button OpenUI5 ${JSON.stringify(reference.open.todayButton.rect)}, Vue ${JSON.stringify(openCandidate.todayButton.rect)}; special-date states/classes/colors and cell bounds match`}${secondaryCalendarType ? `; ${secondaryCalendarType} secondary label/geometry match` : ''}; day grid ${reference.open.dayCount}/${openCandidate.dayCount} cells\n`)
    await evaluate(client, 'document.querySelector(".ui5-datepicker-trigger")?.click()')
    await evaluate(client, `(() => {const root=document.querySelector('.sapMDatePicker');Object.assign(root.style,{position:'fixed',right:'16px',bottom:'16px',left:'auto',top:'auto',width:'320px'});document.querySelector('.ui5-datepicker-trigger')?.click()})()`)
    await waitFor(() => evaluate(client, '!!document.querySelector(".ui5-vue-datepicker-popup .sapUiCalItem")'), `${density} bottom-edge Vue popup`)
    const bottomEdgeCandidate = await metrics(client, '.sapMDatePicker', '.ui5-vue-datepicker-popup')
    process.stdout.write(`${density}: bottom-edge roots OpenUI5 ${JSON.stringify(reference.bottomEdge.root)}, Vue ${JSON.stringify(bottomEdgeCandidate.root)}; popups OpenUI5 ${JSON.stringify(reference.bottomEdge.popup)} (${JSON.stringify(reference.bottomEdge.popupStyle)}), Vue ${JSON.stringify(bottomEdgeCandidate.popup)} (${JSON.stringify(bottomEdgeCandidate.popupStyle)})\n`)
    for (const dimension of ['x', 'y', 'width', 'height'])
      assertClose(`${density} bottom-edge popup ${dimension}`, reference.bottomEdge.popup[dimension], bottomEdgeCandidate.popup[dimension])
    await evaluate(client, 'document.querySelector(".ui5-datepicker-trigger")?.click();document.querySelector(".sapMDatePicker").style.cssText=""')
    await evaluate(client, 'document.querySelector(".ui5-datepicker-trigger")?.click()')
    await waitFor(() => evaluate(client, '!!document.querySelector(".ui5-vue-datepicker-popup .sapUiCalItem")'), `${density} Vue interaction calendar`)
    if (!initialFocusedDate) {
      const cellInteraction = await captureDateCellInteraction(client, '.ui5-vue-datepicker-popup .sapUiCalItemSel', `${density} OpenUI5 selected`)
      for (const state of ['hover', 'press', 'focus']) {
        const expected = reference.cellInteraction
        const actual = cellInteraction
        const expectedStyle = state === 'hover' ? expected.hoverStyle : state === 'press' ? expected.pressStyle : expected.focusStyle
        const actualStyle = state === 'hover' ? actual.hoverStyle : state === 'press' ? actual.pressStyle : actual.focusStyle
        if (JSON.stringify(expectedStyle) !== JSON.stringify(actualStyle))
          throw new Error(`${density} selected-cell ${state} style differs: OpenUI5=${JSON.stringify(expectedStyle)} Vue=${JSON.stringify(actualStyle)}`)
        const expectedPixels = state === 'hover' ? expected.hovered : state === 'press' ? expected.pressed : expected.focused
        const actualPixels = state === 'hover' ? actual.hovered : state === 'press' ? actual.pressed : actual.focused
        // A second calendar label adds a second antialiased text line to this
        // small cell. Computed text styles and both label geometries are checked
        // exactly above; allow only the observed glyph rasterization residual.
        comparePixels(`${density} selected-cell ${state}`, expectedPixels, actualPixels, secondaryCalendarType ? 0.05 : 0.03)
      }
      process.stdout.write(`${density}: selected date hover, pressed and keyboard focus ring match OpenUI5\n`)
    }
  }

  await navigate(client, `${storybookUrl}/iframe.html?id=${valueStateStoryId}&viewMode=story`)
  await waitFor(() => evaluate(client, `!!document.querySelector('.sapMDatePicker')`), 'Vue DatePicker value-state story')
  await waitFor(() => evaluate(client, '!!window.__ui5DatePickerApi?.setValueState'), 'Vue DatePicker value-state API')
  await waitFor(() => evaluate(client, 'document.fonts ? document.fonts.ready : Promise.resolve()'), 'Vue fonts for value-state comparison')
  for (const density of ['cozy', 'compact']) {
    for (const valueState of valueStateCases) {
      await evaluate(client, `(() => {const compact=${JSON.stringify(density)}==='compact';document.documentElement.classList.toggle('sapUiSizeCompact',compact);document.body.classList.toggle('sapUiSizeCompact',compact);const input=document.querySelector('.sapMDatePicker input.sapMInputBaseInner');input?.blur();input?.dispatchEvent(new FocusEvent('blur'));window.__ui5DatePickerApi.setWidth('20rem').setValueState(${JSON.stringify(valueState.state)}).setValueStateText(${JSON.stringify(valueState.text)});window.__ui5DatePickerApi.focus();input?.dispatchEvent(new FocusEvent('focus'))})()`)
      await waitFor(() => evaluate(client, `(() => {const root=document.querySelector(".sapMDatePicker");const anchor=root?.querySelector(".sapMInputBaseContentWrapper");const message=document.querySelector(".ui5-vue-datepicker-value-state-message.sapMValueStateMessage${valueState.state}");return Boolean(anchor&&message&&Math.abs(Number.parseFloat(message.style.top)-anchor.getBoundingClientRect().bottom)<1)})()`), `${density} Vue ${valueState.state} value-state message`, 8000).catch(async (error) => {
        const details = await evaluate(client, `(() => {const root=document.querySelector('.sapMDatePicker');const input=root?.querySelector('input');const anchor=root?.querySelector('.sapMInputBaseContentWrapper');const message=document.querySelector('.ui5-vue-datepicker-value-state-message');const api=window.__ui5DatePickerApi;return {url:location.href,root:root?.className,inputValue:input?.value,inputFocused:document.activeElement===input,anchor:anchor&&[anchor.getBoundingClientRect().y,anchor.getBoundingClientRect().height],messageTop:message?.style.top,expanded:input?.getAttribute('aria-expanded'),focusDomMatches:api?.getFocusDomRef?.()===input,valueState:api?.getValueState?.(),valueStateText:api?.getValueStateText?.(),showMessage:api?.getShowValueStateMessage?.(),messages:[...document.querySelectorAll('[class*=ValueStateMessage]')].map(e=>({className:e.className,text:e.textContent})),inputAriaInvalid:input?.getAttribute('aria-invalid')}})()`)
        throw new Error(`${error.message}; Vue state ${JSON.stringify(details)}`)
      })
      await waitForAnimations(client, `.ui5-vue-datepicker-value-state-message.sapMValueStateMessage${valueState.state}`, `${density} Vue ${valueState.state} value-state message`)
      const referenceMessage = referenceValueStateMessages.get(`${density}:${valueState.state}`)
      const candidateMessage = await valueStateMessageMetrics(client, '.sapMDatePicker', `.ui5-vue-datepicker-value-state-message.sapMValueStateMessage${valueState.state}`)
      if (!referenceMessage?.message || !candidateMessage.message)
        throw new Error(`${density} ${valueState.state} value-state message is missing: OpenUI5=${JSON.stringify(referenceMessage)} Vue=${JSON.stringify(candidateMessage)}`)
      for (const part of ['anchor', 'message']) {
        for (const dimension of ['x', 'y', 'width', 'height']) {
          try {
            assertClose(`${density} ${valueState.state} value-state ${part} ${dimension}`, referenceMessage[part][dimension], candidateMessage[part][dimension])
          }
          catch (error) {
            throw new Error(`${error.message}; OpenUI5=${JSON.stringify(referenceMessage)} Vue=${JSON.stringify(candidateMessage)}`)
          }
        }
      }
      if (referenceMessage.messageClass.includes('sapMValueStateMessageBottom') !== candidateMessage.messageClass.includes('sapMValueStateMessageBottom'))
        throw new Error(`${density} ${valueState.state} value-state docking differs: OpenUI5=${referenceMessage.messageClass} Vue=${candidateMessage.messageClass}`)
      if (referenceMessage.text !== candidateMessage.text)
        throw new Error(`${density} ${valueState.state} value-state text differs: OpenUI5=${referenceMessage.text} Vue=${candidateMessage.text}`)
      for (const property of ['borderRadius', 'background', 'color', 'fontSize', 'lineHeight', 'padding', 'boxShadow']) {
        if (referenceMessage.messageStyle[property] !== candidateMessage.messageStyle[property])
          throw new Error(`${density} ${valueState.state} value-state ${property} differs: OpenUI5=${referenceMessage.messageStyle[property]} Vue=${candidateMessage.messageStyle[property]}`)
      }
      process.stdout.write(`${density}: ${valueState.state} value-state geometry, Horizon styles, docking and text match OpenUI5 ${JSON.stringify(candidateMessage.message)}\n`)
      await evaluate(client, `(() => {const input=document.querySelector('.sapMDatePicker input.sapMInputBaseInner');input?.blur();input?.dispatchEvent(new FocusEvent('blur'))})()`)
    }
  }

  if (!initialFocusedDate) {
    for (const density of ['cozy', 'compact']) {
      await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-datepicker--disabled&viewMode=story`)
      await waitFor(() => evaluate(client, `!!document.querySelector('.sapMDatePicker input.sapMInputBaseInner')`), 'Vue disabled DatePicker story')
      await evaluate(client, `(() => { document.body.style.margin='0';const root=document.querySelector('#storybook-root');if(root){root.style.padding='16px';root.style.boxSizing='border-box'}document.documentElement.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact');document.body.classList.toggle('sapUiSizeCompact',${JSON.stringify(density)}==='compact') })()`)
      await waitFor(() => evaluate(client, 'document.fonts ? document.fonts.ready : Promise.resolve()'), 'Vue disabled DatePicker fonts')
      const expected = disabledByDensity.get(density)
      const actual = await metrics(client, '.sapMDatePicker', '.ui5-vue-datepicker-popup')
      const disabled = await evaluate(client, '(() => {const root=document.querySelector(".sapMDatePicker");const input=root?.querySelector("input");return {inputDisabled:input?.disabled,rootDisabled:root?.classList.contains("sapMInputBaseDisabled"),iconCount:root?.querySelectorAll(".sapMInputBaseIconContainer").length}})()')
      if (!disabled.inputDisabled || !disabled.rootDisabled)
        throw new Error(`${density} disabled DatePicker state differs: ${JSON.stringify(disabled)}`)
      for (const part of ['root', 'input']) {
        for (const dimension of ['x', 'y', 'width', 'height'])
          assertClose(`${density} disabled DatePicker ${part} ${dimension}`, expected.field[part][dimension], actual[part][dimension])
      }
      comparePixels(`${density} disabled DatePicker field`, expected.pixels, await captureTarget(client, '.sapMDatePicker'))
      process.stdout.write(`${density}: disabled DatePicker input/state, geometry and Horizon appearance match OpenUI5; calendar icons OpenUI5=${expected.field.icon ? 1 : 0} Vue=${disabled.iconCount}\n`)
    }
  }

  await client.Network.enable()
  await client.Network.setUserAgentOverride({
    userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36',
    platform: 'Android',
  })
  await client.Emulation.setTouchEmulationEnabled({ enabled: true, configuration: 'mobile' })
  await client.Page.setDeviceMetricsOverride({ width: 360, height: 800, deviceScaleFactor: 1, mobile: true })
  const phoneInfo = selector => `(() => {
    const root=document.querySelector(${JSON.stringify(selector)});
    const rect=e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height}};
    const calendar=root?.querySelector('.sapUiCal');
    const content=root?.querySelector('.sapMPopoverCont');
    const footer=root?.querySelector('.sapMDialogFooter');
    const style=e=>e&&{width:getComputedStyle(e).width,minWidth:getComputedStyle(e).minWidth,flex:getComputedStyle(e).flex,padding:getComputedStyle(e).padding};
    return {
      className:root?.className,role:root?.getAttribute('role'),modal:root?.getAttribute('aria-modal'),root:root&&rect(root),
      header:root?.querySelector('.sapMDialogTitle')?.textContent.trim(),footer:footer?.innerText.trim().replace(/\\s+/g,' '),
      footerRect:footer&&rect(footer),footerStyle:style(footer),
      buttons:['.sapMDialogBeginButton','.sapMDialogEndButton'].map(selector=>{const button=root?.querySelector(selector);return button&&{className:button.className,rect:rect(button),minWidth:getComputedStyle(button).minWidth}}),
      content:content&&rect(content),contentStyle:style(content),calendar:calendar&&rect(calendar),calendarStyle:style(calendar),
      dayCount:calendar?.querySelectorAll('.sapUiCalItem').length,
      bottomCenterElements:document.elementsFromPoint(180,778).slice(0,4).map(element=>({tag:element.tagName,className:element.className,text:element.textContent?.trim().slice(0,40)}))
    };
  })()`
  await navigate(client, `${referenceUrl}?phone=1`)
  await waitFor(() => evaluate(client, 'window.datePickerReady === true'), 'OpenUI5 phone DatePicker')
  await waitFor(() => evaluate(client, 'sap.ui.getCore().isThemeApplied()'), 'OpenUI5 phone Horizon theme')
  for (const density of ['cozy', 'compact']) {
    await navigate(client, `${referenceUrl}?phone=1`)
    await waitFor(() => evaluate(client, 'window.datePickerReady === true'), `${density} OpenUI5 phone DatePicker`)
    await evaluate(client, `setDatePickerDensity(${JSON.stringify(density)});datePicker.openBy(datePicker.getDomRef())`)
    await waitFor(() => evaluate(client, 'document.querySelector(".sapMRPCalendar.sapMDialogPhone .sapUiCal")'), `${density} OpenUI5 phone dialog`)
    await waitForAnimations(client, '.sapMRPCalendar', `${density} OpenUI5 phone dialog animation`)
    const referenceInfo = await evaluate(client, phoneInfo('.sapMRPCalendar'))
    const referencePixels = await captureTarget(client, '.sapMRPCalendar')
    await evaluate(client, 'datePicker._oPopup.close();true')

    await navigate(client, `${storybookUrl}/iframe.html?id=${visualStoryId}&viewMode=story`)
    await waitFor(() => evaluate(client, 'document.querySelector(".sapMDatePicker")'), 'Vue phone DatePicker story')
    await evaluate(client, `(() => {const compact=${JSON.stringify(density)}==='compact';document.documentElement.classList.toggle('sapUiSizeCompact',compact);document.body.classList.toggle('sapUiSizeCompact',compact);const root=document.querySelector('#storybook-root');if(root){root.style.padding='0';root.style.boxSizing='border-box'}document.body.style.margin='0';const debugUi=document.createElement('style');debugUi.textContent='.vue-devtools__anchor-btn{display:none!important}';document.head.append(debugUi)})()`)
    await evaluate(client, 'document.fonts?.ready')
    await evaluate(client, 'document.querySelector(".ui5-datepicker-trigger")?.click()')
    await waitFor(() => evaluate(client, 'document.querySelector(".ui5-vue-datepicker-phone-dialog .sapUiCal")'), `${density} Vue phone dialog`, 15000).catch(async (error) => {
      const details = await evaluate(client, `(() => ({ua:navigator.userAgent,platform:navigator.platform,touch:navigator.maxTouchPoints,root:document.querySelector('.sapMDatePicker')?.className,trigger:document.querySelector('.ui5-datepicker-trigger')?.outerHTML,popup:document.querySelector('.ui5-vue-datepicker-popup')?.outerHTML.slice(0,500),errors:${JSON.stringify(runtimeErrors)},consoleErrors:${JSON.stringify(runtimeConsoleErrors)}}))()`)
      throw new Error(`${error.message}; phone Vue state ${JSON.stringify(details)}`)
    })
    const vueInfo = await evaluate(client, phoneInfo('.ui5-vue-datepicker-phone-dialog'))
    process.stdout.write(`${density} phone geometry ${JSON.stringify({ openui5: referenceInfo, vue: vueInfo })}\n`)
    if (!referenceInfo.className.includes('sapMDialogPhone') || !vueInfo.className.includes('sapMDialogPhone') || referenceInfo.dayCount !== 42 || vueInfo.dayCount !== 42)
      throw new Error(`${density} phone dialog semantics differ: OpenUI5=${JSON.stringify(referenceInfo)} Vue=${JSON.stringify(vueInfo)}`)
    for (const dimension of ['x', 'y', 'width', 'height']) {
      assertClose(`${density} phone dialog ${dimension}`, referenceInfo.root[dimension], vueInfo.root[dimension])
      assertClose(`${density} phone calendar ${dimension}`, referenceInfo.calendar[dimension], vueInfo.calendar[dimension])
    }
    for (const [index, buttonName] of ['begin', 'end'].entries()) {
      const referenceButton = referenceInfo.buttons[index]
      const vueButton = vueInfo.buttons[index]
      if (!referenceButton || !vueButton)
        throw new Error(`${density} phone dialog ${buttonName} action button is missing`)
      assertClose(`${density} phone dialog ${buttonName} action width`, referenceButton.rect.width, vueButton.rect.width)
    }
    if (referenceInfo.header !== vueInfo.header || referenceInfo.footer !== vueInfo.footer)
      throw new Error(`${density} phone dialog title/actions differ: OpenUI5=${JSON.stringify(referenceInfo)} Vue=${JSON.stringify(vueInfo)}`)
    comparePixels(`${density} phone DatePicker dialog`, referencePixels, await captureTarget(client, '.ui5-vue-datepicker-phone-dialog'))
    process.stdout.write(`${density}: phone DatePicker renders a full-screen dialog with matching title, actions and calendar geometry\n`)
  }
}
finally {
  await client?.close().catch(() => {})
  referenceServer.close()
  if (edge && edge.exitCode == null) {
    const exited = once(edge, 'exit')
    edge.kill()
    await Promise.race([exited, new Promise(resolve => setTimeout(resolve, 5000))])
  }
  if (process.env.UI5_DATE_PICKER_KEEP_CAPTURE !== 'true')
    await rm(tempRoot, { recursive: true, force: true, maxRetries: 10, retryDelay: 250 })
}
