/* eslint unused-imports/no-unused-vars: off */
import { Buffer } from 'node:buffer'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { existsSync } from 'node:fs'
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
const viewport = { width: 900, height: 700, deviceScaleFactor: 1, mobile: false }
const browserPath = [
  process.env.CHROME_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Google/Chrome/Application/chrome.exe'),
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
].find(path => path && existsSync(path))
if (!browserPath)
  throw new Error('Chrome or Edge was not found. Set CHROME_PATH to its executable.')

function referenceHtml(phone = false) {
  return `<!doctype html><html lang="en-US"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m,sap.ui.unified" data-sap-ui-theme="sap_horizon" data-sap-ui-language="en-US" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script>
    <style>html,body{margin:0}body.sapUiBody{min-height:100vh}#mount{box-sizing:border-box;width:100%}</style></head>
    <body class="sapUiBody"><main id="mount"></main><script>
      sap.ui.getCore().attachInit(function(){
        if (${phone}) { sap.ui.Device.system.phone=true; document.documentElement.classList.add('sap-phone'); document.body.classList.add('sap-phone'); }
        window.dateRange = new sap.m.DateRangeSelection({
          id:'sap-date-range-selection', dateValue:new Date(2014,1,16), secondDateValue:new Date(2014,1,27),
          displayFormat:'yyyy/MM/dd', delimiter:'#', width:'20rem', showCurrentDateButton:true
        });
        dateRange.placeAt('mount'); sap.ui.getCore().applyChanges(); window.dateRangeReady=true;
        window.setDensity=function(density){
          for(const name of ['sapUiSizeCozy','sapUiSizeCompact']) for(const element of [document.documentElement,document.body]) element.classList.remove(name);
          const name=density==='compact'?'sapUiSizeCompact':'sapUiSizeCozy';
          document.documentElement.classList.add(name); document.body.classList.add(name); sap.ui.getCore().applyChanges();
        };
      });
    </script></body></html>`
}

async function waitFor(callback, label, timeout = 30000) {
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

async function metrics(client, rootSelector, popupSelector) {
  return evaluate(client, `(()=>{
    const root=document.querySelector(${JSON.stringify(rootSelector)});
    if(!root) throw Error('missing root '+${JSON.stringify(rootSelector)});
    const popup=document.querySelector(${JSON.stringify(popupSelector)});
    const input=root.querySelector('input.sapMInputBaseInner');
    const calendar=popup?.querySelector('.sapUiCal');
    const rect=e=>{const r=e.getBoundingClientRect();return{x:r.x,y:r.y,width:r.width,height:r.height}};
    const cells=[...(calendar?.querySelectorAll('.sapUiCalItem')??[])];
    return {
      root:rect(root), input:input&&rect(input), inputValue:input?.value,
      inputRole:input?.getAttribute('role'), inputHasPopup:input?.getAttribute('aria-haspopup'), inputExpanded:input?.getAttribute('aria-expanded'),
      rootClass:root.className, inputClass:input?.className,
      popup:popup&&rect(popup), popupClass:popup?.className, popupRole:popup?.getAttribute('role'),
      calendar:calendar&&rect(calendar), dayCount:cells.length,
      selectedDates:cells.filter(cell=>cell.classList.contains('sapUiCalItemSel')).map(cell=>cell.getAttribute('data-date')??cell.getAttribute('data-sap-day')),
      focusedDate:calendar?.querySelector('.sapUiCalMonthView [tabindex="0"]')?.getAttribute('data-date')??null,
      footer:popup?.querySelector('.sapMFooter-CTX')&&rect(popup.querySelector('.sapMFooter-CTX')),
    };
  })()`)
}

function compareGeometry(label, expected, actual) {
  if (!expected || !actual)
    throw new Error(`${label} is missing: OpenUI5=${JSON.stringify(expected)} Vue=${JSON.stringify(actual)}`)
  for (const dimension of ['x', 'y', 'width', 'height']) {
    if (Math.abs(expected[dimension] - actual[dimension]) > 0.5)
      throw new Error(`${label} ${dimension} differs: OpenUI5=${expected[dimension]} Vue=${actual[dimension]}`)
  }
}

function comparePixels(label, expected, actual, threshold = 3) {
  const left = PNG.sync.read(expected.png)
  const right = PNG.sync.read(actual.png)
  if (left.width !== right.width || left.height !== right.height)
    throw new Error(`${label} dimensions differ: OpenUI5=${left.width}x${left.height} Vue=${right.width}x${right.height}`)
  const diff = new PNG({ width: left.width, height: left.height })
  const count = pixelmatch(left.data, right.data, diff.data, left.width, left.height, { threshold: 0.1, includeAA: false })
  const percent = count / (left.width * left.height) * 100
  process.stdout.write(`${label}: ${count} differing pixels (${percent.toFixed(3)}%) of ${left.width}x${left.height}\n`)
  if (percent > threshold)
    throw new Error(`${label} exceeds ${threshold}% pixel difference (${percent.toFixed(3)}%)`)
}

async function waitForFonts(client) {
  await waitFor(() => evaluate(client, 'document.fonts ? document.fonts.ready.then(()=>true) : true'), 'fonts')
}

async function focusNextField(client) {
  await client.Input.dispatchKeyEvent({ type: 'rawKeyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 })
  await client.Input.dispatchKeyEvent({ type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 })
}

async function clickElement(client, selector) {
  const point = await evaluate(client, `(()=>{const element=document.querySelector(${JSON.stringify(selector)});if(!element)throw Error('missing '+${JSON.stringify(selector)});const rect=element.getBoundingClientRect();return{x:rect.left+rect.width/2,y:rect.top+rect.height/2}})()`)
  await client.Input.dispatchMouseEvent({ type: 'mouseMoved', ...point })
  await client.Input.dispatchMouseEvent({ type: 'mousePressed', ...point, button: 'left', clickCount: 1 })
  await client.Input.dispatchMouseEvent({ type: 'mouseReleased', ...point, button: 'left', clickCount: 1 })
}

async function capturePointerStates(client, selector) {
  const point = await evaluate(client, `(()=>{const element=document.querySelector(${JSON.stringify(selector)});if(!element)throw Error('missing '+${JSON.stringify(selector)});const rect=element.getBoundingClientRect();return{x:rect.left+rect.width/2,y:rect.top+rect.height/2}})()`)
  await client.Input.dispatchMouseEvent({ type: 'mouseMoved', ...point })
  await evaluate(client, 'new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
  const hover = await capture(client, selector)
  await client.Input.dispatchMouseEvent({ type: 'mousePressed', ...point, button: 'left', clickCount: 1 })
  await evaluate(client, 'new Promise(resolve=>requestAnimationFrame(resolve))')
  const pressed = await capture(client, selector)
  await client.Input.dispatchMouseEvent({ type: 'mouseReleased', ...point, button: 'left', clickCount: 1 })
  return { hover, pressed }
}

async function verifyRangeSelection(client, expectedValue, selectors, openExpression, label) {
  await evaluate(client, openExpression)
  await waitFor(() => evaluate(client, `!!document.querySelector(${JSON.stringify(`${selectors.popup} .sapUiCalItem`)})`), `${label} popup open`)
  const initialValue = await evaluate(client, `document.querySelector(${JSON.stringify(selectors.input)})?.value`)
  await clickElement(client, `${selectors.popup} ${selectors.start}`)
  await waitFor(() => evaluate(client, selectors.openState), `${label} first date selection keeps popup open`)
  const interimValue = await evaluate(client, `document.querySelector(${JSON.stringify(selectors.input)})?.value`)
  if (interimValue !== initialValue)
    throw new Error(`${label} committed after the first date: ${interimValue}`)
  await clickElement(client, `${selectors.popup} ${selectors.end}`)
  const completed = await waitFor(() => evaluate(client, `document.querySelector(${JSON.stringify(selectors.input)})?.value===${JSON.stringify(expectedValue)} && !(${selectors.openState})`), `${label} completed range and closed popup`, 4000).catch(() => false)
  if (!completed) {
    const actual = await evaluate(client, `(()=>{const input=document.querySelector(${JSON.stringify(selectors.input)});return{value:input?.value,popupOpen:(${selectors.openState}),selected:[...document.querySelectorAll(${JSON.stringify(`${selectors.popup} .sapUiCalItemSel`)})].map(e=>e.getAttribute("data-sap-day")||e.getAttribute("data-date")),dateValue:window.dateRange?.getDateValue?.()?.toISOString?.(),secondDateValue:window.dateRange?.getSecondDateValue?.()?.toISOString?.()}})()`)
    throw new Error(`${label} failed to commit selected range: ${JSON.stringify(actual)}`)
  }
  const focus = await evaluate(client, `(()=>{const input=document.querySelector(${JSON.stringify(selectors.input)});const active=document.activeElement;return active===input?'input':active?.tagName??'none'})()`)
  process.stdout.write(`${label} focus after pointer selection: ${focus}\n`)
  if (focus !== 'input')
    throw new Error(`${label} did not restore focus to the input after selecting a range`)
  await new Promise(resolve => setTimeout(resolve, 300))
}

const temporaryRoot = await mkdtemp(join(tmpdir(), 'ui5-date-range-visual-'))
const profile = join(temporaryRoot, 'chrome-profile')
const referenceServer = createServer((request, response) => {
  const phone = new URL(request.url ?? '/', 'http://localhost').searchParams.has('phone')
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
  response.end(referenceHtml(phone))
})
referenceServer.listen(0, '127.0.0.1')
await once(referenceServer, 'listening')
const referenceUrl = `http://127.0.0.1:${referenceServer.address().port}/`
let browser
let client
let debugPort
try {
  browser = spawn(browserPath, ['--headless=new', '--remote-debugging-port=0', '--remote-debugging-address=127.0.0.1', `--user-data-dir=${profile}`, '--disable-extensions', '--no-first-run', '--no-default-browser-check', `--window-size=${viewport.width},${viewport.height}`, '--force-device-scale-factor=1', 'about:blank'], { stdio: 'ignore' })
  const portFile = join(profile, 'DevToolsActivePort')
  debugPort = await waitFor(async () => {
    const port = Number((await readFile(portFile, 'utf8')).split(/\r?\n/, 1)[0])
    return Number.isInteger(port) && port > 0 ? port : false
  }, 'Chrome DevTools')
  const target = await waitFor(async () => (await CDP.List({ port: debugPort })).find(item => item.type === 'page'), 'Chrome page')
  client = await CDP({ host: '127.0.0.1', port: debugPort, target: target.id })
  await Promise.all([client.Page.enable(), client.Runtime.enable()])
  const runtimeErrors = []
  client.Runtime.exceptionThrown(({ exceptionDetails }) => runtimeErrors.push(`${exceptionDetails.text}: ${exceptionDetails.exception?.description ?? ''}`))
  await client.Page.setDeviceMetricsOverride(viewport)

  await navigate(client, referenceUrl)
  await waitFor(() => evaluate(client, 'window.dateRangeReady===true'), 'OpenUI5 1.153 DateRangeSelection')
  await waitFor(() => evaluate(client, 'sap.ui.getCore().isThemeApplied()'), 'OpenUI5 Horizon theme')
  await waitForFonts(client)
  const referenceStates = new Map()
  for (const density of ['cozy', 'compact']) {
    await evaluate(client, `setDensity(${JSON.stringify(density)})`)
    await evaluate(client, 'document.activeElement?.blur();true')
    await evaluate(client, 'new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
    const field = await metrics(client, '#sap-date-range-selection', '.sapMRPCalendar')
    const fieldPixels = await capture(client, '#sap-date-range-selection')
    await evaluate(client, 'dateRange.openBy(dateRange.getDomRef())')
    await waitFor(() => evaluate(client, '!!document.querySelector(".sapMRPCalendar .sapUiCalItem")'), `${density} OpenUI5 popup`)
    const popup = await metrics(client, '#sap-date-range-selection', '.sapMRPCalendar')
    const popupPixels = await capture(client, '.sapMRPCalendar')
    referenceStates.set(density, { field, fieldPixels, popup, popupPixels })
    await evaluate(client, 'dateRange._oPopup.close();true')
    await verifyRangeSelection(client, '2014/02/20 # 2014/02/25', {
      input: '#sap-date-range-selection input.sapMInputBaseInner',
      popup: '.sapMRPCalendar',
      start: '[data-sap-day="20140220"]',
      end: '[data-sap-day="20140225"]',
      openState: 'dateRange._oPopup.isOpen()',
    }, 'dateRange.openBy(dateRange.getDomRef());true', `${density} OpenUI5`)
    await evaluate(client, 'dateRange.setDateValue(new Date(2014,1,16)).setSecondDateValue(new Date(2014,1,27));sap.ui.getCore().applyChanges();true')
  }

  for (const density of ['cozy', 'compact']) {
    const url = `${storybookUrl}/iframe.html?id=sap-m-daterangeselection--reference-range&viewMode=story&globals=ui5Density%3A${density}`
    await navigate(client, url)
    await waitFor(() => evaluate(client, '!!document.querySelector(".sapMDateRangeSelection input.sapMInputBaseInner")'), 'Vue DateRangeSelection story')
    await waitForFonts(client)
    await evaluate(client, 'document.activeElement?.blur();true')
    await evaluate(client, 'document.body.style.margin="0";const root=document.querySelector("#storybook-root");if(root){root.style.margin="0";root.style.padding="0";root.style.boxSizing="border-box"}')
    await evaluate(client, 'new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
    const actualField = await metrics(client, '.sapMDateRangeSelection', '.ui5-vue-date-range-selection-popup')
    const expected = referenceStates.get(density)
    if (actualField.inputValue !== expected.field.inputValue)
      throw new Error(`${density} formatted range differs: OpenUI5=${expected.field.inputValue} Vue=${actualField.inputValue}`)
    compareGeometry(`${density} root`, expected.field.root, actualField.root)
    compareGeometry(`${density} input`, expected.field.input, actualField.input)
    comparePixels(`${density} DateRangeSelection field`, expected.fieldPixels, await capture(client, '.sapMDateRangeSelection'))

    await evaluate(client, 'document.querySelector(".ui5-date-range-selection-trigger")?.click()')
    await waitFor(() => evaluate(client, '!!document.querySelector(".ui5-vue-date-range-selection-popup .sapUiCalItem")'), `${density} Vue range popup`)
    const actualPopup = await metrics(client, '.sapMDateRangeSelection', '.ui5-vue-date-range-selection-popup')
    compareGeometry(`${density} popup`, expected.popup.popup, actualPopup.popup)
    compareGeometry(`${density} calendar`, expected.popup.calendar, actualPopup.calendar)
    if (expected.popup.dayCount !== 42 || actualPopup.dayCount !== 42)
      throw new Error(`${density} calendar day count differs: OpenUI5=${expected.popup.dayCount} Vue=${actualPopup.dayCount}`)
    if (actualPopup.selectedDates.length !== expected.popup.selectedDates.length)
      throw new Error(`${density} selected range length differs: OpenUI5=${expected.popup.selectedDates.length} Vue=${actualPopup.selectedDates.length}`)
    comparePixels(`${density} DateRangeSelection popup`, expected.popupPixels, await capture(client, '.ui5-vue-date-range-selection-popup'))
    await evaluate(client, 'document.querySelector(".ui5-vue-date-range-selection-popup")?.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}))')
    await waitFor(() => evaluate(client, '!document.querySelector(".ui5-vue-date-range-selection-popup")'), `${density} Vue popup close`)
    await verifyRangeSelection(client, '2014/02/20 # 2014/02/25', {
      input: '.sapMDateRangeSelection input.sapMInputBaseInner',
      popup: '.ui5-vue-date-range-selection-popup',
      start: '[data-date="2014-02-20"]',
      end: '[data-date="2014-02-25"]',
      openState: '!!document.querySelector(".ui5-vue-date-range-selection-popup")',
    }, 'document.querySelector(".ui5-date-range-selection-trigger")?.click();true', `${density} Vue`)
  }

  for (const density of ['cozy', 'compact']) {
    await navigate(client, referenceUrl)
    await waitFor(() => evaluate(client, 'window.dateRangeReady===true'), `OpenUI5 ${density} pointer states`)
    await evaluate(client, `setDensity(${JSON.stringify(density)});document.activeElement?.blur();dateRange.openBy(dateRange.getDomRef());true`)
    await waitFor(() => evaluate(client, '!!document.querySelector(".sapMRPCalendar .sapUiCalItem")'), `OpenUI5 ${density} pointer state popup`)
    const referenceStates = await capturePointerStates(client, '.sapMRPCalendar [data-sap-day="20140210"]')

    const url = `${storybookUrl}/iframe.html?id=sap-m-daterangeselection--reference-range&viewMode=story&globals=ui5Density%3A${density}`
    await navigate(client, url)
    await waitFor(() => evaluate(client, '!!document.querySelector(".sapMDateRangeSelection input.sapMInputBaseInner")'), `Vue ${density} pointer states`)
    await evaluate(client, 'document.body.style.margin="0";const root=document.querySelector("#storybook-root");if(root){root.style.margin="0";root.style.padding="0";root.style.boxSizing="border-box"};document.querySelector(".ui5-date-range-selection-trigger")?.click();true')
    await waitFor(() => evaluate(client, '!!document.querySelector(".ui5-vue-date-range-selection-popup .sapUiCalItem")'), `Vue ${density} pointer state popup`)
    const vueStates = await capturePointerStates(client, '.ui5-vue-date-range-selection-popup [data-date="2014-02-10"]')
    comparePixels(`${density} calendar day hover`, referenceStates.hover, vueStates.hover)
    comparePixels(`${density} calendar day pressed`, referenceStates.pressed, vueStates.pressed)
  }

  const stateCases = [
    { id: 'sap-m-daterangeselection--disabled', state: 'disabled', reference: 'dateRange.setDelimiter("-").setWidth("100%").setDisplayFormat("medium").setDateValue(new Date(2026,9,19)).setSecondDateValue(new Date(2026,9,24)).setEnabled(false)' },
    { id: 'sap-m-daterangeselection--warning-state', state: 'warning', reference: 'dateRange.setDelimiter("-").setWidth("100%").setDisplayFormat("medium").setDateValue(new Date(2026,9,19)).setSecondDateValue(new Date(2026,9,24)).setValueState("Warning").setValueStateText("Please review the selected dates.")' },
  ]
  for (const density of ['cozy', 'compact']) {
    for (const state of stateCases) {
      await navigate(client, referenceUrl)
      await waitFor(() => evaluate(client, 'window.dateRangeReady===true'), `OpenUI5 ${state.state} state`)
      await evaluate(client, `setDensity(${JSON.stringify(density)});${state.reference};true`)
      if (state.state === 'warning')
        await focusNextField(client)
      if (state.state === 'warning')
        await waitFor(() => evaluate(client, '!!document.querySelector(".sapMValueStateMessageWarning")'), `${density} OpenUI5 warning message`)
      await waitForFonts(client)
      const expectedField = await metrics(client, '#sap-date-range-selection', '.sapMRPCalendar')
      const expectedPixels = await capture(client, '#sap-date-range-selection')
      let expectedMessage
      if (state.state === 'warning')
        expectedMessage = await capture(client, '.sapMValueStateMessageWarning')

      await navigate(client, `${storybookUrl}/iframe.html?id=${state.id}&viewMode=story&globals=ui5Density%3A${density}`)
      await waitFor(() => evaluate(client, '!!document.querySelector(".sapMDateRangeSelection input.sapMInputBaseInner")'), `Vue ${state.state} story`)
      await waitForFonts(client)
      await evaluate(client, 'document.body.style.margin="0";const root=document.querySelector("#storybook-root");if(root){root.style.margin="0";root.style.padding="0";root.style.boxSizing="border-box"}')
      if (state.state === 'warning')
        await focusNextField(client)
      if (state.state === 'warning')
        await waitFor(() => evaluate(client, '!!document.querySelector(".ui5-vue-date-range-selection-value-state-message.sapMValueStateMessageWarning,.sapMValueStateMessageWarning")'), `${density} Vue warning message`, 3000)
      const actualField = await metrics(client, '.sapMDateRangeSelection', '.ui5-vue-date-range-selection-popup')
      if (expectedField.inputValue !== actualField.inputValue)
        throw new Error(`${density} ${state.state} formatted range differs: OpenUI5=${expectedField.inputValue} Vue=${actualField.inputValue}`)
      compareGeometry(`${density} ${state.state} root`, expectedField.root, actualField.root)
      compareGeometry(`${density} ${state.state} input`, expectedField.input, actualField.input)
      comparePixels(`${density} ${state.state} field`, expectedPixels, await capture(client, '.sapMDateRangeSelection'))
      if (state.state === 'warning') {
        const selector = '.ui5-vue-date-range-selection-value-state-message.sapMValueStateMessageWarning,.sapMValueStateMessageWarning'
        const actualMessage = await capture(client, selector)
        comparePixels(`${density} warning message`, expectedMessage, actualMessage)
      }
      process.stdout.write(`${density}: ${state.state} field matches OpenUI5 1.153.0\n`)
    }
  }

  await client.Network.enable()
  await client.Network.setUserAgentOverride({
    userAgent: 'Mozilla/5.0 (Linux; Android 15; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36',
    platform: 'Android',
  })
  await navigate(client, `${referenceUrl}?phone=1`)
  await waitFor(() => evaluate(client, 'window.dateRangeReady===true'), 'OpenUI5 phone DateRangeSelection')
  await waitFor(() => evaluate(client, 'sap.ui.getCore().isThemeApplied()'), 'OpenUI5 phone theme')
  await client.Emulation.setTouchEmulationEnabled({ enabled: true, configuration: 'mobile' })
  await client.Page.setDeviceMetricsOverride({ width: 360, height: 800, deviceScaleFactor: 1, mobile: true })
  await client.Input.dispatchMouseEvent({ type: 'mouseMoved', x: -10, y: -10 })
  await evaluate(client, 'setDensity("cozy");dateRange.openBy(dateRange.getDomRef())')
  await waitFor(() => evaluate(client, '!!document.querySelector(".sapMRPCalendar.sapMDialogPhone .sapUiCal")'), 'OpenUI5 phone range dialog')
  await new Promise(resolve => setTimeout(resolve, 400))
  const referencePhone = await metrics(client, '#sap-date-range-selection', '.sapMRPCalendar')
  const referencePhonePixels = await capture(client, '.sapMRPCalendar')

  await navigate(client, `${storybookUrl}/iframe.html?id=sap-m-daterangeselection--reference-range&viewMode=story&globals=ui5Density%3Acozy`)
  await waitFor(() => evaluate(client, '!!document.querySelector(".sapMDateRangeSelection input.sapMInputBaseInner")'), 'Vue phone range story')
  await waitForFonts(client)
  await client.Input.dispatchMouseEvent({ type: 'mouseMoved', x: -10, y: -10 })
  await evaluate(client, 'document.body.style.margin="0";const root=document.querySelector("#storybook-root");if(root){root.style.margin="0";root.style.padding="0";root.style.boxSizing="border-box"}')
  await evaluate(client, 'document.querySelector(".ui5-date-range-selection-trigger")?.click()')
  await waitFor(() => evaluate(client, '!!document.querySelector(".ui5-vue-date-range-selection-phone .sapUiCal")'), 'Vue phone range dialog')
  await evaluate(client, `document.querySelector('#__vue-devtools-container__')?.remove();true`)
  await new Promise(resolve => setTimeout(resolve, 400))
  const vuePhone = await metrics(client, '.sapMDateRangeSelection', '.ui5-vue-date-range-selection-phone')
  compareGeometry('phone popup', referencePhone.popup, vuePhone.popup)
  compareGeometry('phone calendar', referencePhone.calendar, vuePhone.calendar)
  const vuePhonePixels = await capture(client, '.ui5-vue-date-range-selection-phone')
  comparePixels('phone DateRangeSelection dialog', referencePhonePixels, vuePhonePixels)

  if (runtimeErrors.length)
    throw new Error(`Browser runtime errors: ${JSON.stringify(runtimeErrors)}`)
}
finally {
  await client?.close().catch(() => {})
  referenceServer.close()
  if (browser && browser.exitCode == null) {
    const exited = once(browser, 'exit')
    browser.kill()
    await Promise.race([exited, new Promise(resolve => setTimeout(resolve, 5000))])
  }
  await rm(temporaryRoot, { recursive: true, force: true, maxRetries: 10, retryDelay: 250 })
}
