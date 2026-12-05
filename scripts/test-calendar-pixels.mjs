import { Buffer } from 'node:buffer'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { dirname, join, relative, resolve, sep } from 'node:path'
import process from 'node:process'
import { setTimeout as delay } from 'node:timers/promises'
import { fileURLToPath } from 'node:url'
import { ui5CdnOrigin } from './ui5-cdn-cache.mjs'

const require = createRequire(import.meta.url)
const CDP = require('chrome-remote-interface')
const pixelmatchModule = require('pixelmatch')

const pixelmatch = pixelmatchModule.default ?? pixelmatchModule
const { PNG } = require('pngjs')

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const storybookUrl = process.env.UI5_STORYBOOK_URL || 'http://localhost:6006'
const viewport = { width: 756, height: 488, deviceScaleFactor: 1, mobile: false }
const edgePath = [
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(path => path && existsSync(path))
if (!edgePath)
  throw new Error('Microsoft Edge was not found.')

const referenceHtml = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.ui.unified" data-sap-ui-theme="sap_horizon" data-sap-ui-language="en" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script><style>html,body{margin:0;width:100%;height:100%;overflow:hidden}body.sapUiBody{min-height:100vh}#reference-calendar{box-sizing:border-box;width:756px;height:488px;padding:0;background:#fff}</style></head><body class="sapUiBody"><main id="reference-calendar"></main><script>sap.ui.getCore().attachInit(function(){const calendar=new sap.ui.unified.Calendar("sap-calendar",{selectedDates:[new sap.ui.unified.DateRange({startDate:new Date(2026,3,15)})]});calendar.placeAt("reference-calendar");window.calendarReady=true;});</script></body></html>`
const legendReferenceHtml = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.ui.unified" data-sap-ui-theme="sap_horizon" data-sap-ui-language="en" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script><style>html,body{margin:0;width:100%;height:100%;overflow:hidden}body.sapUiBody{min-height:100vh}#legend-fixture{box-sizing:border-box;width:756px;padding:0;background:#fff}</style></head><body class="sapUiBody"><main id="legend-fixture"></main><script>sap.ui.getCore().attachInit(function(){const legend=new sap.ui.unified.CalendarLegend("sap-legend",{items:[new sap.ui.unified.CalendarLegendItem({text:"Release",type:sap.ui.unified.CalendarDayType.Type03}),new sap.ui.unified.CalendarLegendItem({text:"Maintenance",type:sap.ui.unified.CalendarDayType.Type04})]});const calendar=new sap.ui.unified.Calendar("sap-calendar",{selectedDates:[new sap.ui.unified.DateRange({startDate:new Date(2026,3,15)})],specialDates:[new sap.ui.unified.DateTypeRange({startDate:new Date(2026,3,17),type:sap.ui.unified.CalendarDayType.Type03,tooltip:"Release date"}),new sap.ui.unified.DateTypeRange({startDate:new Date(2026,3,22),type:sap.ui.unified.CalendarDayType.Type04,tooltip:"Maintenance"})],legend:legend.getId()});legend._setParent(calendar);calendar.placeAt("legend-fixture");legend.placeAt("legend-fixture");window.legendReady=true;});</script></body></html>`

// The CDP session, shared by the helpers below and opened once Edge runs.
let browser
let client
let target

async function waitFor(predicate, description, timeout = 60000) {
  const end = Date.now() + timeout
  while (Date.now() < end) {
    if (await predicate())
      return
    await delay(100)
  }
  let diagnostic = ''
  if (client) {
    try {
      diagnostic = await evaluate('JSON.stringify({ href: location.href, viewport: [innerWidth, innerHeight, visualViewport?.width], calendar: (() => { const node=document.querySelector("#sap-calendar"); return node ? { className:node.className, html:node.innerHTML.slice(0,1200), datePicker:!!node.querySelector(".sapMDatePicker"), input:!!node.querySelector(".sapMInputBase"), day:!!node.querySelector(".sapUiCalItem") } : null })(), vueCalendar: (() => { const node=document.querySelector(".ui5-vue-calendar"); return node ? { className:node.className, html:node.innerHTML.slice(0,1800), pickers:[...node.querySelectorAll(".sapUiCalMonthPicker,.sapUiCalYearPicker")].map(p=>({className:p.className,roleDescription:p.getAttribute("aria-roledescription")})) } : null })(), body: document.body?.innerText?.slice(0,300) })')
    }
    catch {}
  }
  throw new Error(`Timed out waiting for ${description}${diagnostic ? `: ${diagnostic}` : ''}`)
}

async function readFileWhenUnlocked(path, timeout = 5000) {
  const end = Date.now() + timeout
  while (true) {
    try {
      return await readFile(path, 'utf8')
    }
    catch (error) {
      if (error.code !== 'EBUSY' || Date.now() >= end)
        throw error
      await delay(50)
    }
  }
}

async function removeTempDirWhenUnlocked(path, timeout = 10000) {
  const end = Date.now() + timeout
  while (true) {
    try {
      await rm(path, { recursive: true, force: true, maxRetries: 3, retryDelay: 100 })
      return
    }
    catch (error) {
      if (!['EBUSY', 'EPERM'].includes(error.code) || Date.now() >= end)
        throw error
      await delay(100)
    }
  }
}

const tempDir = await mkdtemp(join(root, '.tmp-calendar-pixels-'))
const relativeTemp = relative(root, tempDir)
if (!relativeTemp || relativeTemp.startsWith(`..${sep}`) || relativeTemp === '..')
  throw new Error('Refusing to use a temporary directory outside the repository.')
let keepCaptures = false

async function evaluate(expression) {
  const result = await client.Runtime.evaluate({ expression, awaitPromise: true, returnByValue: true })
  if (result.exceptionDetails)
    throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text)
  return result.result.value
}

async function capture(selector, maxHeight, maxWidth) {
  const bounds = await evaluate(`(() => { const rect=document.querySelector(${JSON.stringify(selector)})?.getBoundingClientRect(); return rect ? {x:rect.x,y:rect.y,width:rect.width,height:rect.height} : null; })()`)
  if (!bounds?.width || !bounds?.height)
    throw new Error(`Missing or empty visual target: ${selector}`)
  const screenshot = await client.Page.captureScreenshot({ format: 'png', fromSurface: true, captureBeyondViewport: true })
  const page = PNG.sync.read(Buffer.from(screenshot.data, 'base64'))
  const left = Math.max(0, Math.floor(bounds.x))
  const top = Math.max(0, Math.floor(bounds.y))
  const right = Math.min(page.width, Math.ceil(bounds.x + bounds.width), maxWidth === undefined ? page.width : Math.ceil(maxWidth))
  const bottom = Math.min(page.height, Math.ceil(bounds.y + bounds.height), maxHeight === undefined ? page.height : Math.ceil(bounds.y + maxHeight))
  const png = new PNG({ width: right - left, height: bottom - top })
  PNG.bitblt(page, png, left, top, png.width, png.height, 0, 0)
  return PNG.sync.write(png)
}

const visualStates = [
  { name: 'focus', story: 'standard', selectedDates: [[15]], focus: true },
  { name: 'range', story: 'date-range', selectedDates: [[12, 19]], intervalSelection: true },
  { name: 'multiple', story: 'multiple-selection', selectedDates: [[12], [15], [22]], singleSelection: false },
  { name: 'disabled', story: 'disabled-dates', selectedDates: [[15]], minDate: 10, maxDate: 28, disabledDates: [[18, 20]] },
  { name: 'special', story: 'special-dates', selectedDates: [[15]], specialDates: [[17, 'Type03'], [22, 'Type04']] },
  { name: 'alternate-calendar', story: 'alternate-calendar', selectedDates: [[15]], primaryCalendarType: 'Japanese', secondaryCalendarType: 'Gregorian' },
  { name: 'alternate-calendar-month-picker', story: 'alternate-calendar', selectedDates: [[15]], primaryCalendarType: 'Japanese', secondaryCalendarType: 'Gregorian', picker: 'month' },
  { name: 'alternate-calendar-month-picker-cross-month', story: 'alternate-islamic-calendar', selectedDates: [[15]], primaryCalendarType: 'Islamic', secondaryCalendarType: 'Gregorian', picker: 'month' },
  { name: 'rtl', story: 'standard', selectedDates: [[15]], rtl: true },
  { name: 'class-style-overrides', story: 'caller-class-and-style', selectedDates: [[15]], classStyleOverride: true },
  { name: 'today', story: 'today', selectedDates: [], showCurrentDateButton: true },
  { name: 'multiple-months', story: 'multiple-months', selectedDates: [[15]], months: 2, width: '40rem' },
  { name: 'multiple-months-three', story: 'multiple-months-three', selectedDates: [[15]], months: 3, width: '64rem', viewportWidth: 1280 },
  { name: 'multiple-months-four', story: 'multiple-months-four', selectedDates: [[15]], months: 4, viewportWidth: 1280, viewportHeight: 900, clipToViewport: true },
  { name: 'multiple-months-thirteen', story: 'multiple-months-thirteen', selectedDates: [[15]], months: 13, viewportWidth: 1280, viewportHeight: 900, clipToViewport: true },
  { name: 'multiple-months-phone', story: 'multiple-months-four', selectedDates: [[15]], months: 4, viewportWidth: 360, viewportHeight: 640, mobile: true },
]
const selectedVisualState = process.env.UI5_CALENDAR_STATE_ONLY
const selectedDensity = process.env.UI5_CALENDAR_DENSITY_ONLY

function visualStateReferenceHtml(state, density) {
  const config = JSON.stringify(state)
  const containerWidth = state.viewportWidth ?? viewport.width
  const containerHeight = state.viewportHeight ?? viewport.height
  const densityClass = density === 'compact' ? 'sapUiSizeCompact' : 'sapUiSizeCozy'
  return `<!doctype html><html lang="en" class="${densityClass}"${state.rtl ? ' dir="rtl"' : ''}><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.ui.unified" data-sap-ui-theme="sap_horizon" data-sap-ui-language="en"${state.rtl ? ' data-sap-ui-rtl="true"' : ''} data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script><style>html,body{margin:0;width:100%;height:100%;overflow:hidden}body.sapUiBody{min-height:100vh}#reference-calendar{box-sizing:border-box;width:${containerWidth}px;height:${containerHeight}px;padding:0;background:#fff}</style></head><body class="sapUiBody ${densityClass}"><main id="reference-calendar"></main><script>sap.ui.getCore().attachInit(function(){const state=${config};if(state.mobile){sap.ui.Device.system.phone=true;document.documentElement.classList.add("sap-phone");}const range=value=>new sap.ui.unified.DateRange({startDate:new Date(2026,3,value[0]),endDate:value[1]?new Date(2026,3,value[1]):null});const settings={selectedDates:state.selectedDates.map(range)};if(state.intervalSelection)settings.intervalSelection=true;if(state.singleSelection===false)settings.singleSelection=false;if(state.minDate)settings.minDate=new Date(2026,3,state.minDate);if(state.maxDate)settings.maxDate=new Date(2026,3,state.maxDate);if(state.disabledDates)settings.disabledDates=state.disabledDates.map(range);if(state.specialDates)settings.specialDates=state.specialDates.map(value=>new sap.ui.unified.DateTypeRange({startDate:new Date(2026,3,value[0]),type:value[1]}));if(state.primaryCalendarType)settings.primaryCalendarType=state.primaryCalendarType;if(state.secondaryCalendarType)settings.secondaryCalendarType=state.secondaryCalendarType;if(state.months)settings.months=state.months;if(state.width)settings.width=state.width;if(state.showCurrentDateButton)settings.showCurrentDateButton=true;const calendar=new sap.ui.unified.Calendar("sap-calendar",settings);calendar.placeAt("reference-calendar");window.calendarReady=true;});</script></body></html>`
}

async function compareVisualState(density, state, capturesDir) {
  await client.Page.setDeviceMetricsOverride({ ...viewport, width: state.viewportWidth ?? viewport.width, height: state.viewportHeight ?? viewport.height, mobile: state.mobile ?? viewport.mobile })
  await client.Emulation.setTouchEmulationEnabled({ enabled: Boolean(state.mobile), configuration: 'mobile' })
  await client.Page.navigate({ url: `${storybookUrl}/iframe.html?id=sap-ui-unified-calendar--${state.story}&viewMode=story&globals=ui5Density:${density}` })
  const expectedMonthCount = state.mobile ? 1 : state.months ?? 1
  await waitFor(() => evaluate(`document.querySelectorAll(".ui5-vue-calendar .sapUiCalMonthView").length >= ${expectedMonthCount}`), `${density} Vue Calendar ${state.name}`)
  if (state.picker === 'month') {
    await evaluate('document.querySelector(".ui5-vue-calendar .sapUiCalHeadB1")?.click()')
    await waitFor(() => evaluate('Boolean(document.querySelector(".ui5-vue-calendar .sapUiCalMonthPicker"))'), `${density} Vue month picker ${state.name}`)
  }
  const vueLayout = await evaluate('JSON.stringify((() => { const root=document.querySelector(".ui5-vue-calendar");const content=root?.querySelector(".sapUiCalContent");const style=content&&getComputedStyle(content);const rect=content?.getBoundingClientRect();return{months:root?.querySelectorAll(".sapUiCalMonthView").length,root:root&&[root.getBoundingClientRect().width,root.getBoundingClientRect().height],content:rect&&[rect.width,rect.height,content.scrollHeight,content.clientHeight],display:style?.display,columns:style?.gridTemplateColumns,overflow:style?.overflow} })())')
  await evaluate(`document.documentElement.classList.toggle("sapUiSizeCompact", ${density === 'compact'}); document.body?.classList.toggle("sapUiSizeCompact", ${density === 'compact'}); document.documentElement.classList.toggle("sapUiSizeCozy", ${density === 'cozy'}); document.body?.classList.toggle("sapUiSizeCozy", ${density === 'cozy'})`)
  if (state.rtl)
    await evaluate('const calendar=document.querySelector(".ui5-vue-calendar"); calendar.dir="rtl"; calendar.classList.add("sapUiRTL")')
  if (state.rtl)
    await evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
  if (state.focus)
    await evaluate('document.querySelector(".ui5-vue-calendar [data-date=\\"2026-04-15\\"]")?.focus()')
  if (state.classStyleOverride) {
    const callerStyles = JSON.parse(await evaluate('JSON.stringify((()=>{const node=document.querySelector(".ui5-vue-calendar");const style=getComputedStyle(node);return{classes:node.className,borderRadius:style.borderRadius,outlineStyle:style.outlineStyle,outlineColor:style.outlineColor}})())'))
    if (!callerStyles.classes.includes('rounded-md') || callerStyles.borderRadius !== '6px' || callerStyles.outlineStyle !== 'solid' || callerStyles.outlineColor !== 'rgb(170, 8, 8)')
      throw new Error(`Caller class/style override was not applied: ${JSON.stringify(callerStyles)}`)
    console.log(`PASS ${density} Calendar caller class/style computed styles ${JSON.stringify(callerStyles)}`)
  }
  await evaluate('document.fonts?.ready')
  const vueBuffer = await capture('.ui5-vue-calendar', state.clipToViewport ? state.viewportHeight : undefined)
  await evaluate(`document.open();document.write(${JSON.stringify(visualStateReferenceHtml(state, density))});document.close()`)
  await waitFor(() => evaluate(`window.calendarReady === true && document.querySelectorAll("#sap-calendar .sapUiCalMonthView").length >= ${expectedMonthCount}`), `${density} SAPUI5 Calendar ${state.name}`)
  await waitFor(() => evaluate('Boolean(document.querySelector("#sap-calendar"))'), `${density} SAPUI5 Calendar root ${state.name}`)
  await evaluate(`document.documentElement.classList.toggle("sapUiSizeCompact", ${density === 'compact'}); document.body?.classList.toggle("sapUiSizeCompact", ${density === 'compact'}); document.documentElement.classList.toggle("sapUiSizeCozy", ${density === 'cozy'}); document.body?.classList.toggle("sapUiSizeCozy", ${density === 'cozy'})`)
  await evaluate('document.fonts?.ready')
  await evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
  if (state.picker === 'month') {
    await evaluate('document.querySelector("#sap-calendar .sapUiCalHeadB1")?.click()')
    await waitFor(() => evaluate('Boolean(document.querySelector("#sap-calendar .sapUiCalMonthPicker"))'), `${density} SAPUI5 month picker ${state.name}`)
  }
  await evaluate('document.fonts?.ready')
  await evaluate(`document.documentElement.classList.toggle("sapUiSizeCompact", ${density === 'compact'}); document.body?.classList.toggle("sapUiSizeCompact", ${density === 'compact'}); document.documentElement.classList.toggle("sapUiSizeCozy", ${density === 'cozy'}); document.body?.classList.toggle("sapUiSizeCozy", ${density === 'cozy'})`)
  const sapLayout = await evaluate('JSON.stringify((() => { const root=document.querySelector("#sap-calendar");const content=root?.querySelector(".sapUiCalContent");const style=content&&getComputedStyle(content);const rect=content?.getBoundingClientRect();const control=sap.ui.getCore().byId("sap-calendar");return{months:root?.querySelectorAll(".sapUiCalMonthView").length,root:root&&[root.getBoundingClientRect().width,root.getBoundingClientRect().height],classes:root?.className,content:rect&&[rect.width,rect.height,content.scrollHeight,content.clientHeight],display:style?.display,columns:style?.gridTemplateColumns,overflow:style?.overflow,phone:sap.ui.Device.system.phone,ui5Columns:control?._iColumns,monthRects:[...root.querySelectorAll(".sapUiCalMonthView")].map(node=>({rect:[node.getBoundingClientRect().x,node.getBoundingClientRect().y,node.getBoundingClientRect().width,node.getBoundingClientRect().height],width:node.style.width,display:getComputedStyle(node).display}))} })())')
  if (state.focus)
    await evaluate('document.querySelector("#sap-calendar .sapUiCalItem[id$=\\"20260415\\"]")?.focus()')
  if (state.classStyleOverride)
    await evaluate('const node=document.querySelector("#sap-calendar");node.style.borderRadius="0.375rem";node.style.outline="1px solid #aa0808";node.style.outlineOffset="1px"')
  await waitFor(() => evaluate('(() => { const rect=document.querySelector("#sap-calendar")?.getBoundingClientRect(); return Boolean(rect?.width && rect?.height); })()'), `${density} SAPUI5 Calendar geometry ${state.name}`)
  const sapBuffer = await capture('#sap-calendar', state.clipToViewport ? state.viewportHeight : undefined)
  const sap = PNG.sync.read(sapBuffer)
  const vue = PNG.sync.read(vueBuffer)
  let ratio = 1
  let error = ''
  let diffBuffer
  if (sap.width !== vue.width || sap.height !== vue.height) {
    error = `capture size differs: SAP ${sap.width}x${sap.height}, Vue ${vue.width}x${vue.height}`
  }
  else {
    const diff = new PNG({ width: sap.width, height: sap.height })
    const diffPixels = pixelmatch(sap.data, vue.data, diff.data, sap.width, sap.height, { threshold: 0.1 })
    ratio = diffPixels / (sap.width * sap.height)
    if (ratio > 0.003)
      error = `pixel difference ${(ratio * 100).toFixed(2)}% exceeds 0.30% (${diffPixels} pixels)`
    diffBuffer = PNG.sync.write(diff)
  }
  for (const [prefix, buffer] of [['sap', sapBuffer], ['vue', vueBuffer]])
    await writeFile(join(capturesDir, `${prefix}-${state.name}-${density}.png`), buffer)
  if (diffBuffer)
    await writeFile(join(capturesDir, `diff-${state.name}-${density}.png`), diffBuffer)
  console.log(`${(error ? 'FAIL ' : 'PASS ') + density} Calendar ${state.name} ${vue.width}x${vue.height}, pixel diff ${(ratio * 100).toFixed(2)}${error ? `: ${error}` : ''}`)
  if (error)
    console.log(`Calendar layout details: ${JSON.stringify({ vue: JSON.parse(vueLayout), sap: JSON.parse(sapLayout) })}`)
  await client.Emulation.setTouchEmulationEnabled({ enabled: false, configuration: 'mobile' })
  await client.Page.setDeviceMetricsOverride(viewport)
  return error ? `${density} ${state.name}: ${error}` : ''
}

async function compareResponsiveViewport(density, width, capturesDir, rangeMode = false) {
  const zoomMode = width <= 320
  const story = rangeMode ? 'date-range' : 'standard'
  await client.Emulation.setTouchEmulationEnabled({ enabled: false, configuration: 'mobile' })
  await client.Page.setDeviceMetricsOverride({ ...viewport, width })
  await client.Page.navigate({ url: `${storybookUrl}/iframe.html?id=sap-ui-unified-calendar--${story}&viewMode=story&globals=ui5Density:${density}` })
  const vueTarget = zoomMode
    ? rangeMode ? '.ui5-vue-calendar .sapMInputBase' : '.ui5-vue-calendar .sapMDatePicker'
    : '.ui5-vue-calendar .sapUiCalItem'
  const sapTarget = zoomMode ? '#sap-calendar .sapMInputBase' : '#sap-calendar .sapUiCalItem'
  await waitFor(() => evaluate(`Boolean(document.querySelector(${JSON.stringify(vueTarget)}))`), `${density} Vue Calendar at ${width}px`)
  await evaluate(`document.documentElement.classList.toggle("sapUiSizeCompact", ${density === 'compact'}); document.body?.classList.toggle("sapUiSizeCompact", ${density === 'compact'}); document.documentElement.classList.toggle("sapUiSizeCozy", ${density === 'cozy'}); document.body?.classList.toggle("sapUiSizeCozy", ${density === 'cozy'})`)
  await evaluate('document.fonts?.ready')
  await evaluate('new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
  const vueGeometry = await evaluate('JSON.stringify((()=>{const root=document.querySelector(".ui5-vue-calendar");const picker=root?.querySelector(".sapMDatePicker,.sapMInputBase");return{root:root&&[root.getBoundingClientRect().width,root.getBoundingClientRect().height],picker:picker&&[picker.getBoundingClientRect().width,picker.getBoundingClientRect().height],pickerStyle:picker&&{width:getComputedStyle(picker).width,minWidth:getComputedStyle(picker).minWidth,boxSizing:getComputedStyle(picker).boxSizing},viewport:[innerWidth,visualViewport?.width]}})())')
  const vueBuffer = await capture('.ui5-vue-calendar', undefined, width)
  const responsiveFixture = rangeMode
    ? visualStateReferenceHtml({ selectedDates: [[12, 19]], intervalSelection: true })
    : referenceHtml
  const responsiveReference = responsiveFixture
    .replace('data-sap-ui-libs="sap.ui.unified"', `data-sap-ui-libs="sap.ui.unified${zoomMode ? ',sap.m' : ''}"`)
    .replace('width:756px', `width:${width}px`)
  await evaluate(`document.open();document.write(${JSON.stringify(responsiveReference)});document.close()`)
  await waitFor(() => evaluate('window.calendarReady === true && Boolean(document.querySelector("#sap-calendar"))'), `${density} SAPUI5 Calendar mounted at ${width}px`)
  await waitFor(() => evaluate('(() => { const rect=document.querySelector("#sap-calendar")?.getBoundingClientRect(); return Boolean(rect?.width && rect?.height); })()'), `${density} SAPUI5 responsive Calendar geometry at ${width}px`)
  await waitFor(() => evaluate(`Boolean(document.querySelector(${JSON.stringify(sapTarget)}))`), `${density} SAPUI5 responsive content at ${width}px`, zoomMode ? 10000 : 30000)
  await evaluate('document.fonts?.ready')
  await evaluate(`document.documentElement.classList.toggle("sapUiSizeCompact", ${density === 'compact'}); document.body.classList.toggle("sapUiSizeCompact", ${density === 'compact'}); document.documentElement.classList.toggle("sapUiSizeCozy", ${density === 'cozy'}); document.body.classList.toggle("sapUiSizeCozy", ${density === 'cozy'})`)
  const sapGeometry = await evaluate('JSON.stringify((()=>{const root=document.querySelector("#sap-calendar");const picker=root?.querySelector(".sapMDatePicker,.sapMInputBase");return{root:root&&[root.getBoundingClientRect().width,root.getBoundingClientRect().height],picker:picker&&[picker.getBoundingClientRect().width,picker.getBoundingClientRect().height],pickerStyle:picker&&{width:getComputedStyle(picker).width,minWidth:getComputedStyle(picker).minWidth,boxSizing:getComputedStyle(picker).boxSizing},viewport:[innerWidth,visualViewport?.width]}})())')
  const sapBuffer = await capture('#sap-calendar', undefined, width)
  const sap = PNG.sync.read(sapBuffer)
  const vue = PNG.sync.read(vueBuffer)
  let ratio = 1
  let error = ''
  let diffBuffer
  if (sap.width !== vue.width || sap.height !== vue.height) {
    error = `capture size differs: SAP ${sap.width}x${sap.height}, Vue ${vue.width}x${vue.height}`
  }
  else {
    const diff = new PNG({ width: sap.width, height: sap.height })
    const diffPixels = pixelmatch(sap.data, vue.data, diff.data, sap.width, sap.height, { threshold: 0.1 })
    ratio = diffPixels / (sap.width * sap.height)
    if (ratio > 0.003)
      error = `pixel difference ${(ratio * 100).toFixed(2)}% exceeds 0.30% (${diffPixels} pixels)`
    diffBuffer = PNG.sync.write(diff)
  }
  const stateName = rangeMode ? 'range-' : ''
  for (const [prefix, buffer] of [['sap', sapBuffer], ['vue', vueBuffer]])
    await writeFile(join(capturesDir, `${prefix}-responsive-${stateName}${width}-${density}.png`), buffer)
  if (diffBuffer)
    await writeFile(join(capturesDir, `diff-responsive-${stateName}${width}-${density}.png`), diffBuffer)
  console.log(`${(error ? 'FAIL ' : 'PASS ') + density} Calendar ${rangeMode ? 'range ' : ''}responsive ${width}px ${vue.width}x${vue.height}, pixel diff ${(ratio * 100).toFixed(2)}${error ? `: ${error}` : ''}`)
  if (error)
    console.log(`Responsive layout details: ${JSON.stringify({ vue: JSON.parse(vueGeometry), sap: JSON.parse(sapGeometry) })}`)
  await client.Page.setDeviceMetricsOverride(viewport)
  return error ? `${density} responsive ${width}px: ${error}` : ''
}

async function compareDensity(density, capturesDir) {
  await client.Emulation.setTouchEmulationEnabled({ enabled: false, configuration: 'mobile' })
  await client.Page.setDeviceMetricsOverride(viewport)
  const vueUrl = `${storybookUrl}/iframe.html?id=sap-ui-unified-calendar--standard&viewMode=story&globals=ui5Density:${density}`
  await client.Page.navigate({ url: vueUrl })
  await waitFor(() => evaluate('Boolean(document.querySelector(".ui5-vue-calendar .sapUiCalItem"))'), `${density} Vue Calendar`)
  await evaluate(`document.documentElement.classList.toggle("sapUiSizeCompact", ${density === 'compact'}); document.body.classList.toggle("sapUiSizeCompact", ${density === 'compact'}); document.documentElement.classList.toggle("sapUiSizeCozy", ${density === 'cozy'}); document.body.classList.toggle("sapUiSizeCozy", ${density === 'cozy'})`)
  await evaluate('document.fonts?.ready')
  const vuePngBuffer = await capture('.ui5-vue-calendar')
  const vuePickerPngs = {}
  await evaluate('document.querySelector(".sapUiCalHeadContent button:first-child").click()')
  await waitFor(() => evaluate('Boolean(document.querySelector(".ui5-vue-calendar .sapUiCalMonthPicker"))'), `${density} Vue month picker`)
  vuePickerPngs.month = await capture('.ui5-vue-calendar')
  await evaluate('document.querySelector(".sapUiCalHeadContent button:last-child").click()')
  await waitFor(() => evaluate('document.querySelector(".ui5-vue-calendar .sapUiCalYearPicker")?.getAttribute("aria-roledescription") === "Year Picker"'), `${density} Vue year picker`)
  vuePickerPngs.year = await capture('.ui5-vue-calendar')
  await evaluate('document.querySelector(".sapUiCalHeadContent button:last-child").click()')
  await waitFor(() => evaluate('document.querySelector(".ui5-vue-calendar .sapUiCalYearPicker")?.getAttribute("aria-roledescription") === "Year Range Picker"'), `${density} Vue year range picker`)
  vuePickerPngs.yearRange = await capture('.ui5-vue-calendar')

  await evaluate(`document.open();document.write(${JSON.stringify(referenceHtml)});document.close()`)
  await waitFor(() => evaluate('window.calendarReady === true && Boolean(document.querySelector("#sap-calendar .sapUiCalItem"))'), `${density} SAPUI5 Calendar`)
  await evaluate('document.fonts?.ready')
  await evaluate(`document.documentElement.classList.toggle("sapUiSizeCompact", ${density === 'compact'}); document.body.classList.toggle("sapUiSizeCompact", ${density === 'compact'}); document.documentElement.classList.toggle("sapUiSizeCozy", ${density === 'cozy'}); document.body.classList.toggle("sapUiSizeCozy", ${density === 'cozy'})`)
  const sapPngBuffer = await capture('#sap-calendar')
  const sapControl = 'sap.ui.getCore().byId("sap-calendar")'
  await evaluate(`${sapControl}._showMonthPicker(); sap.ui.getCore().applyChanges()`)
  const sapPickerPngs = { month: await capture('#sap-calendar') }
  await evaluate(`${sapControl}._showYearPicker(); sap.ui.getCore().applyChanges()`)
  sapPickerPngs.year = await capture('#sap-calendar')
  await evaluate(`${sapControl}._showYearRangePicker(); sap.ui.getCore().applyChanges()`)
  sapPickerPngs.yearRange = await capture('#sap-calendar')
  const sap = PNG.sync.read(sapPngBuffer)
  const vue = PNG.sync.read(vuePngBuffer)
  let ratio = 1
  let error = ''
  let diffBuffer
  if (sap.width !== vue.width || sap.height !== vue.height) {
    error = `capture size differs: SAP ${sap.width}x${sap.height}, Vue ${vue.width}x${vue.height}`
  }
  else {
    const diff = new PNG({ width: sap.width, height: sap.height })
    const diffPixels = pixelmatch(sap.data, vue.data, diff.data, sap.width, sap.height, { threshold: 0.1 })
    ratio = diffPixels / (sap.width * sap.height)
    if (ratio > 0.003)
      error = `pixel difference ${(ratio * 100).toFixed(2)}% exceeds 0.30% (${diffPixels} pixels)`
    diffBuffer = PNG.sync.write(diff)
  }
  await writeFile(join(capturesDir, `sap-${density}.png`), sapPngBuffer)
  await writeFile(join(capturesDir, `vue-${density}.png`), vuePngBuffer)
  if (diffBuffer)
    await writeFile(join(capturesDir, `diff-${density}.png`), diffBuffer)
  console.log(`${(error ? 'FAIL ' : 'PASS ') + density} Calendar ${vue.width}x${vue.height}, pixel diff ${(ratio * 100).toFixed(2)}${error ? `: ${error}` : ''}`)
  const errors = error ? [error] : []
  for (const mode of ['month', 'year', 'yearRange']) {
    const pickerSapBuffer = sapPickerPngs[mode]
    const pickerVueBuffer = vuePickerPngs[mode]
    const pickerSap = PNG.sync.read(pickerSapBuffer)
    const pickerVue = PNG.sync.read(pickerVueBuffer)
    let pickerRatio = 1
    let pickerError = ''
    let pickerDiffBuffer
    if (pickerSap.width !== pickerVue.width || pickerSap.height !== pickerVue.height) {
      pickerError = `capture size differs: SAP ${pickerSap.width}x${pickerSap.height}, Vue ${pickerVue.width}x${pickerVue.height}`
    }
    else {
      const diff = new PNG({ width: pickerSap.width, height: pickerSap.height })
      const diffPixels = pixelmatch(pickerSap.data, pickerVue.data, diff.data, pickerSap.width, pickerSap.height, { threshold: 0.1 })
      pickerRatio = diffPixels / (pickerSap.width * pickerSap.height)
      if (pickerRatio > 0.003)
        pickerError = `pixel difference ${(pickerRatio * 100).toFixed(2)}% exceeds 0.30% (${diffPixels} pixels)`
      pickerDiffBuffer = PNG.sync.write(diff)
    }
    await writeFile(join(capturesDir, `sap-${mode}-${density}.png`), pickerSapBuffer)
    await writeFile(join(capturesDir, `vue-${mode}-${density}.png`), pickerVueBuffer)
    if (pickerDiffBuffer)
      await writeFile(join(capturesDir, `diff-${mode}-${density}.png`), pickerDiffBuffer)
    console.log(`${(pickerError ? 'FAIL ' : 'PASS ') + density} Calendar ${mode} picker ${pickerVue.width}x${pickerVue.height}, pixel diff ${(pickerRatio * 100).toFixed(2)}${pickerError ? `: ${pickerError}` : ''}`)
    if (pickerError)
      errors.push(`${density} ${mode} picker: ${pickerError}`)
  }

  const vueLegendUrl = `${storybookUrl}/iframe.html?id=sap-ui-unified-calendarlegend--standard&viewMode=story&globals=ui5Density:${density}`
  await client.Page.navigate({ url: vueLegendUrl })
  await waitFor(() => evaluate('Boolean(document.querySelector(".calendar-legend-fixture .sapUiUnifiedLegendItem"))'), `${density} Vue CalendarLegend`)
  await evaluate(`document.documentElement.classList.toggle("sapUiSizeCompact", ${density === 'compact'}); document.body.classList.toggle("sapUiSizeCompact", ${density === 'compact'}); document.documentElement.classList.toggle("sapUiSizeCozy", ${density === 'cozy'}); document.body.classList.toggle("sapUiSizeCozy", ${density === 'cozy'})`)
  await evaluate('document.fonts?.ready')
  const vueLegendBuffer = await capture('.calendar-legend-fixture')
  await evaluate(`document.open();document.write(${JSON.stringify(legendReferenceHtml)});document.close()`)
  await waitFor(() => evaluate('window.legendReady === true && Boolean(document.querySelector("#sap-legend .sapUiUnifiedLegendItem"))'), `${density} SAPUI5 CalendarLegend`)
  await evaluate('document.fonts?.ready')
  await evaluate(`document.documentElement.classList.toggle("sapUiSizeCompact", ${density === 'compact'}); document.body.classList.toggle("sapUiSizeCompact", ${density === 'compact'}); document.documentElement.classList.toggle("sapUiSizeCozy", ${density === 'cozy'}); document.body.classList.toggle("sapUiSizeCozy", ${density === 'cozy'})`)
  const sapLegendBuffer = await capture('#legend-fixture')
  const sapLegend = PNG.sync.read(sapLegendBuffer)
  const vueLegend = PNG.sync.read(vueLegendBuffer)
  let legendRatio = 1
  let legendError = ''
  let legendDiffBuffer
  if (sapLegend.width !== vueLegend.width || sapLegend.height !== vueLegend.height) {
    legendError = `capture size differs: SAP ${sapLegend.width}x${sapLegend.height}, Vue ${vueLegend.width}x${vueLegend.height}`
  }
  else {
    const diff = new PNG({ width: sapLegend.width, height: sapLegend.height })
    const diffPixels = pixelmatch(sapLegend.data, vueLegend.data, diff.data, sapLegend.width, sapLegend.height, { threshold: 0.1 })
    legendRatio = diffPixels / (sapLegend.width * sapLegend.height)
    if (legendRatio > 0.003)
      legendError = `pixel difference ${(legendRatio * 100).toFixed(2)}% exceeds 0.30% (${diffPixels} pixels)`
    legendDiffBuffer = PNG.sync.write(diff)
  }
  await writeFile(join(capturesDir, `sap-legend-${density}.png`), sapLegendBuffer)
  await writeFile(join(capturesDir, `vue-legend-${density}.png`), vueLegendBuffer)
  if (legendDiffBuffer)
    await writeFile(join(capturesDir, `diff-legend-${density}.png`), legendDiffBuffer)
  console.log(`${(legendError ? 'FAIL ' : 'PASS ') + density} CalendarLegend ${vueLegend.width}x${vueLegend.height}, pixel diff ${(legendRatio * 100).toFixed(2)}${legendError ? `: ${legendError}` : ''}`)
  if (legendError)
    errors.push(`${density} CalendarLegend: ${legendError}`)
  for (const state of visualStates.filter(state => !selectedVisualState || state.name === selectedVisualState)) {
    const stateError = await compareVisualState(density, state, capturesDir)
    if (stateError)
      errors.push(stateError)
  }
  for (const responsiveWidth of [360, 320, 300]) {
    const responsiveError = await compareResponsiveViewport(density, responsiveWidth, capturesDir)
    if (responsiveError)
      errors.push(responsiveError)
    if (responsiveWidth <= 320) {
      const responsiveRangeError = await compareResponsiveViewport(density, responsiveWidth, capturesDir, true)
      if (responsiveRangeError)
        errors.push(responsiveRangeError)
    }
  }
  return errors.length ? errors.join('; ') : ''
}

async function verifyAccessibleName() {
  await client.Page.setDeviceMetricsOverride(viewport)
  await client.Page.navigate({ url: `${storybookUrl}/iframe.html?id=sap-ui-unified-calendar--standard&viewMode=story&globals=ui5Density:cozy` })
  await waitFor(() => evaluate('Boolean(document.querySelector(".ui5-vue-calendar"))'), 'Vue Calendar accessible name')
  await evaluate('(() => { const label=document.createElement("span");label.id="calendar-accessible-label";label.textContent="Release calendar";label.style.cssText="position:absolute;left:-10000px;width:1px;height:1px;overflow:hidden";document.body.append(label);const calendar=document.querySelector(".ui5-vue-calendar");calendar.setAttribute("aria-labelledby",label.id);return new Promise(resolve=>requestAnimationFrame(()=>resolve(calendar.getAttribute("aria-labelledby")))) })()')
  const document = await client.DOM.getDocument({ depth: 1 })
  const queried = await client.DOM.querySelector({ nodeId: document.root.nodeId, selector: '.ui5-vue-calendar' })
  if (!queried.nodeId)
    throw new Error('Calendar root is missing from the browser DOM tree')
  const tree = await client.Accessibility.getPartialAXTree({ nodeId: queried.nodeId, fetchRelatives: false })
  const calendarNode = tree.nodes.find(node => node.role?.value === 'group')
  const accessibleName = calendarNode?.name?.value
  if (accessibleName !== 'Release calendar')
    throw new Error(`Calendar accessible name mismatch: ${JSON.stringify({ role: calendarNode?.role?.value, name: accessibleName })}`)
  console.log(`PASS Calendar browser accessibility name: ${accessibleName}`)
}

try {
  browser = spawn(edgePath, [
    '--headless=new',
    '--disable-gpu',
    '--no-sandbox',
    '--disable-dev-shm-usage',
    '--disable-extensions',
    '--disable-sync',
    '--no-first-run',
    '--no-default-browser-check',
    '--disable-features=msEdgeFirstRunExperience,msEdgeOnboarding',
    `--window-size=${viewport.width},${viewport.height}`,
    '--force-device-scale-factor=1',
    `--user-data-dir=${join(tempDir, 'edge-profile')}`,
    '--remote-debugging-port=0',
    'about:blank',
  ], { stdio: 'ignore', windowsHide: true })
  const activePort = join(tempDir, 'edge-profile', 'DevToolsActivePort')
  await waitFor(() => existsSync(activePort), 'Edge remote debugging port')
  const debuggingPort = Number((await readFileWhenUnlocked(activePort)).split(/\r?\n/, 1)[0])
  await waitFor(async () => (await CDP.List({ port: debuggingPort })).some(page => page.type === 'page'), 'Edge page target')
  target = (await CDP.List({ port: debuggingPort })).find(page => page.type === 'page')
  client = await CDP({ host: '127.0.0.1', port: debuggingPort, target: target.id })
  await Promise.all([client.Page.enable(), client.Runtime.enable(), client.DOM.enable(), client.Accessibility.enable()])
  client.Runtime.exceptionThrown(({ exceptionDetails }) => console.error(`Browser exception: ${exceptionDetails.exception?.description ?? exceptionDetails.text}`))
  client.Runtime.consoleAPICalled(({ type, args }) => {
    if (type === 'error')
      console.error(`Browser console error: ${args.map(argument => argument.value ?? argument.description ?? '').join(' ')}`)
  })
  await client.Page.setDeviceMetricsOverride(viewport)

  const capturesDir = join(tempDir, 'captures')
  await (await import('node:fs/promises')).mkdir(capturesDir)
  const failures = []
  for (const density of ['cozy', 'compact'].filter(value => !selectedDensity || value === selectedDensity)) {
    if (selectedVisualState) {
      for (const state of visualStates.filter(state => state.name === selectedVisualState)) {
        const error = await compareVisualState(density, state, capturesDir)
        if (error)
          failures.push(error)
      }
      continue
    }
    const responsiveOnlyWidth = Number(process.env.UI5_CALENDAR_RESPONSIVE_ONLY)
    const error = responsiveOnlyWidth > 0
      ? await compareResponsiveViewport(density, responsiveOnlyWidth, capturesDir, process.env.UI5_CALENDAR_RESPONSIVE_RANGE === 'true')
      : await compareDensity(density, capturesDir)
    if (error)
      failures.push(error)
  }
  await verifyAccessibleName()
  if (failures.length) {
    keepCaptures = true
    console.error(`Calendar captures retained at ${capturesDir}`)
    process.exitCode = 1
  }
}
finally {
  if (client)
    await client.close().catch(() => {})
  if (target)
    await CDP.Close({ id: target.id }).catch(() => {})
  if (browser && browser.exitCode === null && browser.signalCode === null) {
    const exited = once(browser, 'exit')
    browser.kill()
    await Promise.race([exited, delay(5000)])
  }
  if (!keepCaptures)
    await removeTempDirWhenUnlocked(tempDir)
}
