import { Buffer } from 'node:buffer'
/* eslint unused-imports/no-unused-vars: off */
import { execFile, spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { promisify } from 'node:util'
import { ui5CdnOrigin } from './ui5-cdn-cache.mjs'

const require = createRequire(import.meta.url)
const CDP = require('chrome-remote-interface')
const pixelmatchModule = require('pixelmatch')

const pixelmatch = pixelmatchModule.default ?? pixelmatchModule
const { PNG } = require('pngjs')

const execFileAsync = promisify(execFile)
const viewport = { width: 900, height: 600, deviceScaleFactor: 1, mobile: false }
const storybookUrl = process.env.UI5_STORYBOOK_URL || 'http://localhost:6006'
const edgePath = [
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(path => path && existsSync(path))

if (!edgePath)
  throw new Error('Microsoft Edge was not found.')

const referenceHtml = `<!doctype html><html lang="en"><head>
  <meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
  <script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m,sap.ui.table" data-sap-ui-theme="sap_horizon" data-sap-ui-language="en" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script>
  <style>html,body{margin:0;width:100%;height:100%;overflow:hidden}#host{width:384px;height:320px}</style>
  </head><body class="sapUiBody sapUiSizeCompact"><div id="host"></div><script>
  sap.ui.getCore().attachInit(function(){
    const table=new sap.ui.table.Table({width:'384px',visibleRowCount:4,selectionMode:'None',fixedColumnCount:1,columns:[
      new sap.ui.table.Column({visible:false,width:'12rem',label:new sap.m.Label({text:'Hidden'}),template:new sap.m.Text({text:'{hidden}'})}),
      new sap.ui.table.Column({width:'12rem',label:new sap.m.Label({text:'First visible'}),template:new sap.m.Text({text:'{first}'})}),
      new sap.ui.table.Column({width:'12rem',label:new sap.m.Label({text:'Second visible'}),template:new sap.m.Text({text:'{second}'})}),
      new sap.ui.table.Column({width:'12rem',label:new sap.m.Label({text:'Third visible'}),template:new sap.m.Text({text:'{third}'})}),
      new sap.ui.table.Column({width:'12rem',label:new sap.m.Label({text:'Fourth visible'}),template:new sap.m.Text({text:'{fourth}'})})
    ]});
    table.setModel(new sap.ui.model.json.JSONModel({rows:Array.from({length:4},(_,i)=>({hidden:'Hidden '+(i+1),first:'First '+(i+1),second:'Second '+(i+1),third:'Third '+(i+1),fourth:'Fourth '+(i+1)}))}));
    table.bindRows('/rows');table.placeAt('host');sap.ui.getCore().applyChanges();window.sapHiddenFixedReady=table;
  });</script></body></html>`

const profileDir = await mkdtemp(join(tmpdir(), 'ui5-hidden-fixed-columns-'))
let edge
let client
let target
let debuggingPort

function delay(milliseconds) {
  return new Promise(resolve => setTimeout(resolve, milliseconds))
}

async function waitFor(check, description, timeout = 90_000) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    const result = await check()
    if (result)
      return result
    await delay(100)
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
  await waitFor(() => evaluate('document.readyState !== "loading"'), `page load: ${url}`)
}

async function scrollMetrics(kind) {
  const selector = kind === 'sap' ? '.sapUiTableHSb' : '.ui5-grid-table-scroll'
  const cellSelector = kind === 'sap'
    ? '.sapUiTableCtrlScroll .sapUiTableDataCell'
    : '.sapUiTableDataCell[data-ui5-column-index="1"]'
  return evaluate(`(() => {
    const table = document.querySelector('.sapUiTable');
    const scroller = document.querySelector(${JSON.stringify(selector)});
    const cell = [...document.querySelectorAll(${JSON.stringify(cellSelector)})].find(item => item.textContent.trim() === 'First 1');
    if (!scroller || !cell) return null;
    const lastCell = document.querySelector(${JSON.stringify(kind === 'sap' ? '.sapUiTableCtrlScroll .sapUiTableTr > td:last-child' : '.ui5-grid-table-scroll .sapUiTableTr > td:last-child')});
    const bounds = cell.getBoundingClientRect();
    const style = getComputedStyle(scroller);
    return {
      cellX: bounds.x,
      cellWidth: bounds.width,
      lastCellBorderRightWidth: lastCell ? getComputedStyle(lastCell).borderRightWidth : null,
      scrollerWidth: scroller.getBoundingClientRect().width,
      scrollWidth: scroller.scrollWidth,
      clientWidth: scroller.clientWidth,
      scrollLeft: scroller.scrollLeft,
      scrollerClass: scroller.className,
      overflowX: style.overflowX,
      scrollbarColor: style.scrollbarColor,
      backgroundColor: style.backgroundColor,
      scrollbarCornerColor: getComputedStyle(scroller, '::-webkit-scrollbar-corner').backgroundColor,
      scrollbarButtonIncrement: {
        background: getComputedStyle(scroller, '::-webkit-scrollbar-button:horizontal:increment').backgroundColor,
        color: getComputedStyle(scroller, '::-webkit-scrollbar-button:horizontal:increment').color,
        width: getComputedStyle(scroller, '::-webkit-scrollbar-button:horizontal:increment').width,
        height: getComputedStyle(scroller, '::-webkit-scrollbar-button:horizontal:increment').height,
      },
      tableBorders: table && {
        right: getComputedStyle(table).borderRight,
        bottom: getComputedStyle(table).borderBottom,
        background: getComputedStyle(table).backgroundColor,
      },
      scrollportBorders: {
        right: style.borderRight,
        bottom: style.borderBottom,
      },
      tableClass: table?.className,
      sapFixedCount: window.sapHiddenFixedReady?.getComputedFixedColumnCount?.() ?? null,
      sapSizes: window.sapHiddenFixedReady?._collectTableSizes?.() ?? null,
    };
  })()`)
}

async function captureTable() {
  const bounds = await evaluate(`(() => {
    const table = document.querySelector('.sapUiTable');
    const rect = table?.getBoundingClientRect();
    const scrollport = table?.querySelector('.sapUiTableHSb');
    const scrollbarHeight = scrollport ? scrollport.offsetHeight - scrollport.clientHeight : 0;
    return rect && { x: rect.x, y: rect.y, width: rect.width, height: rect.height - scrollbarHeight, scrollbarHeight };
  })()`)
  if (!bounds || bounds.width <= 0 || bounds.height <= 0)
    throw new Error(`Table has no visible bounds: ${JSON.stringify(bounds)}`)
  await evaluate('document.fonts?.ready ?? Promise.resolve()')
  await evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
  const clip = {
    x: Math.max(0, Math.floor(bounds.x)),
    y: Math.max(0, Math.floor(bounds.y)),
    width: Math.ceil(bounds.width),
    height: Math.ceil(bounds.height),
    scale: 1,
  }
  const contentScreenshot = await client.Page.captureScreenshot({ format: 'png', fromSurface: true, captureBeyondViewport: false, clip: { ...clip, height: Math.ceil(bounds.height) } })
  const fullScreenshot = await client.Page.captureScreenshot({ format: 'png', fromSurface: true, captureBeyondViewport: false, clip: { ...clip, height: Math.ceil(bounds.height + bounds.scrollbarHeight) } })
  return {
    bounds,
    png: Buffer.from(contentScreenshot.data, 'base64'),
    fullPng: Buffer.from(fullScreenshot.data, 'base64'),
  }
}

function compareTables(reference, candidate) {
  const sap = PNG.sync.read(reference.png)
  const vue = PNG.sync.read(candidate.png)
  if (sap.width !== vue.width || sap.height !== vue.height)
    return { errors: [`capture sizes differ: SAP ${sap.width}x${sap.height}, Vue ${vue.width}x${vue.height}`], diff: null, diffPixels: null }
  const diff = new PNG({ width: sap.width, height: sap.height })
  const diffPixels = pixelmatch(sap.data, vue.data, diff.data, sap.width, sap.height, { threshold: 0.1 })
  return { errors: diffPixels ? [`${diffPixels} differing pixels`] : [], diff: PNG.sync.write(diff), diffPixels, width: sap.width, height: sap.height }
}

function findDiffLocations(reference, candidate, limit = 10) {
  const sap = PNG.sync.read(reference.png)
  const vue = PNG.sync.read(candidate.png)
  if (sap.width !== vue.width || sap.height !== vue.height)
    return []
  const diff = new PNG({ width: sap.width, height: sap.height })
  pixelmatch(sap.data, vue.data, diff.data, sap.width, sap.height, { threshold: 0.1 })
  const locations = []
  for (let y = 0; y < sap.height && locations.length < limit; y++) {
    for (let x = 0; x < sap.width && locations.length < limit; x++) {
      const offset = (y * sap.width + x) * 4
      if (diff.data[offset] === 255 && diff.data[offset + 1] === 0 && diff.data[offset + 2] === 0) {
        locations.push({
          x,
          y,
          sap: [...sap.data.subarray(offset, offset + 4)],
          vue: [...vue.data.subarray(offset, offset + 4)],
        })
      }
    }
  }
  return locations
}

async function reportPixelDifference(state, reference, candidate, comparison) {
  if (!comparison.errors.length)
    return
  const diagnosticsDir = await mkdtemp(join(tmpdir(), 'ui5-hidden-fixed-pixel-diff-'))
  await Promise.all([
    writeFile(join(diagnosticsDir, 'sap-reference.png'), reference.png),
    writeFile(join(diagnosticsDir, 'vue-candidate.png'), candidate.png),
    comparison.diff && writeFile(join(diagnosticsDir, 'diff.png'), comparison.diff),
    writeFile(join(diagnosticsDir, 'metrics.json'), JSON.stringify({ state, sap: reference.bounds, vue: candidate.bounds, errors: comparison.errors, diffPixels: comparison.diffPixels, width: comparison.width, height: comparison.height }, null, 2)),
  ].filter(Boolean))
  throw new Error(`Hidden-column ${state} pixel mismatch: ${comparison.errors.join('; ')}. Diagnostics: ${diagnosticsDir}`)
}

try {
  edge = spawn(edgePath, [
    '--headless=new',
    '--remote-debugging-port=0',
    '--remote-debugging-address=127.0.0.1',
    `--user-data-dir=${profileDir}`,
    '--disable-extensions',
    '--no-first-run',
    '--no-default-browser-check',
    `--window-size=${viewport.width},${viewport.height}`,
    '--force-device-scale-factor=1',
    'about:blank',
  ], { stdio: 'ignore', windowsHide: true })

  debuggingPort = await waitFor(async () => {
    const content = await readFile(join(profileDir, 'DevToolsActivePort'), 'utf8').catch(() => '')
    const port = Number(content.split(/\r?\n/, 1)[0])
    return Number.isInteger(port) && port > 0 ? port : false
  }, 'Edge remote debugging port')
  target = await waitFor(async () => (await CDP.List({ port: debuggingPort })).find(page => page.type === 'page'), 'Edge page target')
  client = await CDP({ host: '127.0.0.1', port: debuggingPort, target: target.id })
  await Promise.all([client.Page.enable(), client.Runtime.enable(), client.Network.enable()])
  client.Runtime.exceptionThrown(({ exceptionDetails }) => process.stderr.write(`BROWSER EXCEPTION ${exceptionDetails.text || exceptionDetails.exception?.description}\n`))
  client.Runtime.consoleAPICalled(({ type, args }) => {
    if (type === 'error')
      process.stderr.write(`BROWSER CONSOLE ${args.map(argument => argument.value || argument.description || '').join(' ')}\n`)
  })
  client.Network.loadingFailed(({ errorText, requestId }) => process.stderr.write(`BROWSER REQUEST FAILED ${requestId} ${errorText}\n`))
  await client.Page.setDeviceMetricsOverride(viewport)

  await navigate(`${storybookUrl}/iframe.html?id=sap-ui-table-table--fixed-column-after-hidden-column&viewMode=story`)
  await evaluate(`document.open();document.write(${JSON.stringify(referenceHtml)});document.close()`)
  await waitFor(() => evaluate(`(() => {
    const table = window.sapHiddenFixedReady;
    const scroller = document.querySelector('.sapUiTableHSb');
    return Boolean(table && document.querySelector('.sapUiTable') && scroller && table._collectTableSizes().tableCtrlScrollWidth > 0);
  })()`), 'visible SAPUI5 1.153 hidden-column table').catch(async (error) => {
    const state = await evaluate(`(() => ({
      href: location.href,
      readyState: document.readyState,
      title: document.title,
      sapAvailable: Boolean(window.sap),
      tableReady: Boolean(window.sapHiddenFixedReady),
      tableCount: document.querySelectorAll('.sapUiTable').length,
      tableRect: document.querySelector('.sapUiTable')?.getBoundingClientRect().toJSON() ?? null,
      bodyText: document.body?.innerText?.slice(0, 400) ?? '',
      scriptUrls: [...document.scripts].map(script => script.src),
      htmlLength: document.documentElement.outerHTML.length,
    }))()`)
    throw new Error(`${error.message}; browser state: ${JSON.stringify(state)}`)
  })
  await waitFor(() => evaluate(`(() => {
    const scroller = document.querySelector('.sapUiTableHSb');
    return Boolean(scroller && scroller.scrollWidth > scroller.clientWidth && !scroller.classList.contains('sapUiTableHidden'));
  })()`), 'SAPUI5 horizontal scrollbar sizing')
  const sapBeforePixels = await captureTable()
  const sapBefore = await scrollMetrics('sap')
  await evaluate(`(() => { const bar=document.querySelector('.sapUiTableHSb'); bar.scrollLeft=160; bar.dispatchEvent(new Event('scroll')); })()`)
  await evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
  const sapAfter = await scrollMetrics('sap')
  const sapAfterPixels = await captureTable()
  const sapDelta = sapAfter.cellX - sapBefore.cellX
  await evaluate(`(() => { const bar=document.querySelector('.sapUiTableHSb'); bar.scrollLeft=bar.scrollWidth-bar.clientWidth; bar.dispatchEvent(new Event('scroll')); })()`)
  await evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
  const sapAtEnd = await scrollMetrics('sap')
  const sapAtEndPixels = await captureTable()

  await navigate(`${storybookUrl}/iframe.html?id=sap-ui-table-table--fixed-column-after-hidden-column&viewMode=story`)
  await waitFor(() => evaluate(`(() => { const scroller=document.querySelector('.ui5-grid-table-scroll'); return Boolean(scroller && scroller.scrollWidth > scroller.clientWidth && document.querySelector('.sapUiTableDataCell[data-ui5-column-index="1"]')); })()`), 'Vue table horizontal overflow', 60_000).catch(async (error) => {
    const state = await evaluate(`(() => {
      const scroller = document.querySelector('.ui5-grid-table-scroll');
      return {
        href: location.href,
        readyState: document.readyState,
        title: document.title,
        tableCount: document.querySelectorAll('.sapUiTable').length,
        scroller: scroller && { clientWidth: scroller.clientWidth, scrollWidth: scroller.scrollWidth, rect: scroller.getBoundingClientRect().toJSON(), className: scroller.className },
        dataCell: document.querySelector('.sapUiTableDataCell[data-ui5-column-index="1"]')?.getBoundingClientRect().toJSON() ?? null,
        bodyText: document.body?.innerText?.slice(0, 500) ?? '',
        errors: [...document.querySelectorAll('vite-error-overlay')].map(node => node.shadowRoot?.textContent?.slice(0, 1000) ?? ''),
        scripts: [...document.scripts].map(script => script.src),
        htmlLength: document.documentElement.outerHTML.length,
      };
    })()`)
    throw new Error(`${error.message}; browser state: ${JSON.stringify(state)}`)
  })
  const vueBeforePixels = await captureTable()
  const vueBefore = await scrollMetrics('vue')
  await evaluate(`(() => { const scroller=document.querySelector('.ui5-grid-table-scroll'); if (!scroller) throw new Error(JSON.stringify({ href: location.href, title: document.title, tables: document.querySelectorAll('.sapUiTable').length, bodyText: document.body?.innerText?.slice(0,300) })); scroller.scrollLeft=160; })()`)
  await evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
  const vueAfter = await scrollMetrics('vue')
  const vueAfterPixels = await captureTable()
  const vueDelta = vueAfter.cellX - vueBefore.cellX
  await evaluate(`(() => { const scroller=document.querySelector('.ui5-grid-table-scroll'); scroller.scrollLeft=scroller.scrollWidth-scroller.clientWidth; scroller.dispatchEvent(new Event('scroll')); })()`)
  await evaluate('new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
  const vueAtEnd = await scrollMetrics('vue')
  const vueAtEndPixels = await captureTable()

  const comparison = {
    sap: { before: sapBefore, after: sapAfter, atEnd: sapAtEnd, deltaX: sapDelta },
    vue: { before: vueBefore, after: vueAfter, atEnd: vueAtEnd, deltaX: vueDelta },
  }
  console.log(JSON.stringify(comparison, null, 2))
  if (sapBefore.clientWidth !== vueBefore.clientWidth || sapAfter.clientWidth !== vueAfter.clientWidth || sapAtEnd.clientWidth !== vueAtEnd.clientWidth)
    throw new Error(`Hidden-column scrollport width mismatch: SAP ${sapBefore.clientWidth}px → ${sapAfter.clientWidth}px, Vue ${vueBefore.clientWidth}px → ${vueAfter.clientWidth}px`)
  if (sapBefore.lastCellBorderRightWidth !== vueBefore.lastCellBorderRightWidth)
    throw new Error(`Hidden-column trailing-cell border mismatch: SAP ${sapBefore.lastCellBorderRightWidth}, Vue ${vueBefore.lastCellBorderRightWidth}`)
  if (sapBefore.scrollWidth !== vueBefore.scrollWidth || sapAfter.scrollWidth !== vueAfter.scrollWidth || sapAtEnd.scrollWidth !== vueAtEnd.scrollWidth)
    throw new Error(`Hidden-column content scroll width mismatch: SAP ${sapBefore.scrollWidth}px / ${sapAfter.scrollWidth}px, Vue ${vueBefore.scrollWidth}px / ${vueAfter.scrollWidth}px`)
  const beforePixels = compareTables(sapBeforePixels, vueBeforePixels)
  const afterPixels = compareTables(sapAfterPixels, vueAfterPixels)
  const sapBeforeFull = { ...sapBeforePixels, png: sapBeforePixels.fullPng }
  const vueBeforeFull = { ...vueBeforePixels, png: vueBeforePixels.fullPng }
  const sapAfterFull = { ...sapAfterPixels, png: sapAfterPixels.fullPng }
  const vueAfterFull = { ...vueAfterPixels, png: vueAfterPixels.fullPng }
  const beforeFullPixels = compareTables(sapBeforeFull, vueBeforeFull)
  const afterFullPixels = compareTables(sapAfterFull, vueAfterFull)
  const endPixels = compareTables(sapAtEndPixels, vueAtEndPixels)
  const endFullPixels = compareTables(
    { ...sapAtEndPixels, png: sapAtEndPixels.fullPng },
    { ...vueAtEndPixels, png: vueAtEndPixels.fullPng },
  )
  if (beforeFullPixels.diffPixels || afterFullPixels.diffPixels || endFullPixels.diffPixels) {
    const fullCaptureDir = await mkdtemp(join(tmpdir(), 'ui5-hidden-fixed-scrollbar-diff-'))
    await Promise.all([
      writeFile(join(fullCaptureDir, 'sap-before.png'), sapBeforeFull.png),
      writeFile(join(fullCaptureDir, 'vue-before.png'), vueBeforeFull.png),
      writeFile(join(fullCaptureDir, 'diff-before.png'), beforeFullPixels.diff),
    ])
    console.log(`Full-capture diagnostics: ${fullCaptureDir}`)
    console.log('Full-capture scrollbar pixel differences:', JSON.stringify({
      before: findDiffLocations({ ...sapBeforePixels, png: sapBeforePixels.fullPng }, { ...vueBeforePixels, png: vueBeforePixels.fullPng }),
      after: findDiffLocations({ ...sapAfterPixels, png: sapAfterPixels.fullPng }, { ...vueAfterPixels, png: vueAfterPixels.fullPng }),
      atEnd: findDiffLocations({ ...sapAtEndPixels, png: sapAtEndPixels.fullPng }, { ...vueAtEndPixels, png: vueAtEndPixels.fullPng }),
    }))
  }
  await reportPixelDifference('before scroll', sapBeforePixels, vueBeforePixels, beforePixels)
  await reportPixelDifference('after scroll', sapAfterPixels, vueAfterPixels, afterPixels)
  await reportPixelDifference('at end of scroll', sapAtEndPixels, vueAtEndPixels, endPixels)
  if (Math.abs(sapBefore.cellX - vueBefore.cellX) > 1 || Math.abs(sapAfter.cellX - vueAfter.cellX) > 1)
    throw new Error(`Hidden-column cell position mismatch: SAP ${sapBefore.cellX}px → ${sapAfter.cellX}px, Vue ${vueBefore.cellX}px → ${vueAfter.cellX}px`)
  if (Math.abs(sapBefore.cellWidth - vueBefore.cellWidth) > 1 || Math.abs(sapAfter.cellWidth - vueAfter.cellWidth) > 1)
    throw new Error(`Hidden-column cell width mismatch: SAP ${sapBefore.cellWidth}px, Vue ${vueBefore.cellWidth}px`)
  if (Math.abs(sapDelta - vueDelta) > 1)
    throw new Error(`Hidden-column horizontal movement mismatch: SAP ${sapDelta}px, Vue ${vueDelta}px`)
  if (Math.abs(sapAtEnd.cellX - vueAtEnd.cellX) > 1 || Math.abs(sapAtEnd.scrollLeft - vueAtEnd.scrollLeft) > 1)
    throw new Error(`Hidden-column end position mismatch: SAP x=${sapAtEnd.cellX}px / scrollLeft=${sapAtEnd.scrollLeft}px, Vue x=${vueAtEnd.cellX}px / scrollLeft=${vueAtEnd.scrollLeft}px`)
  if (beforeFullPixels.diffPixels > 1 || afterFullPixels.diffPixels > 1 || endFullPixels.diffPixels > 1)
    throw new Error(`Hidden-column full-table pixel mismatch including scrollbar: ${beforeFullPixels.diffPixels} before, ${afterFullPixels.diffPixels} after, ${endFullPixels.diffPixels} at end`)
  console.log(`PASS SAPUI5 1.153.0 vs Vue hidden-column scrollport: ${sapBefore.clientWidth}px / ${vueBefore.clientWidth}px; content width ${sapBefore.scrollWidth}px / ${vueBefore.scrollWidth}px.`)
  console.log(`PASS SAPUI5 1.153.0 vs Vue hidden-column horizontal movement: ${sapDelta}px / ${vueDelta}px.`)
  console.log(`PASS SAPUI5 1.153.0 vs Vue hidden-column pixels: ${beforePixels.width}x${beforePixels.height}, ${beforePixels.diffPixels} before-scroll and ${afterPixels.diffPixels} after-scroll differing pixels.`)
  console.log(`PASS SAPUI5 1.153.0 vs Vue hidden-column end pixels: ${endPixels.diffPixels} differing pixels; full-capture diff including scrollbar: ${endFullPixels.diffPixels}.`)
  console.log(`INFO hidden-column full-table pixels including scrollbar: ${beforeFullPixels.diffPixels} before-scroll and ${afterFullPixels.diffPixels} after-scroll differing pixels.`)
}
finally {
  if (client)
    await client.close().catch(() => {})
  if (target && debuggingPort)
    await CDP.Close({ id: target.id, port: debuggingPort }).catch(() => {})
  if (process.platform === 'win32') {
    const escapedProfile = profileDir.replaceAll(String.fromCharCode(39), String.fromCharCode(39, 39))
    const stopOwnedEdge = `Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'msedge.exe' -and $_.CommandLine -like '*${escapedProfile}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }`
    await execFileAsync('powershell.exe', ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', stopOwnedEdge], { windowsHide: true }).catch(() => {})
  }
  else if (edge && edge.exitCode === null) {
    edge.kill()
  }
  await rm(profileDir, { recursive: true, force: true }).catch((error) => {
    console.warn(`Could not remove temporary Edge profile ${profileDir}: ${error.message}`)
  })
}
