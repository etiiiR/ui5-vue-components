import { Buffer } from 'node:buffer'
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { pathToFileURL } from 'node:url'
import { ui5CdnOrigin } from './ui5-cdn-cache.mjs'

/* eslint unused-imports/no-unused-vars: off */
const require = createRequire(import.meta.url)

const CDP = require('chrome-remote-interface')
const pixelmatchModule = require('pixelmatch')

const pixelmatch = pixelmatchModule.default ?? pixelmatchModule
const { PNG } = require('pngjs')

const viewport = { width: 756, height: 280, deviceScaleFactor: 1, mobile: false }
const storybookUrl = process.env.UI5_STORYBOOK_URL || 'http://localhost:6006'
const storyId = 'sap-ui-table-table--data-state-indicator'
const filteringStoryId = 'sap-ui-table-table--data-state-indicator-filtering'

function referenceHtml() {
  return `<!doctype html>
    <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width,initial-scale=1">
        <title>SAPUI5 DataStateIndicator MessageStrip reference</title>
        <script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m,sap.ui.table" data-sap-ui-theme="sap_horizon" data-sap-ui-language="en" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script>
        <style>html,body{margin:0;padding:0;width:100%;min-height:100%;background:#f5f6f7}#native-table-host{width:36rem}</style>
      </head>
      <body class="sapUiBody sapUiSizeCompact">
        <main id="native-table-host"></main>
        <script>
          sap.ui.getCore().attachInit(function () {
            const table = new sap.ui.table.Table({
              width: '36rem',
              visibleRowCount: 2,
              selectionMode: 'None',
              columns: [
                new sap.ui.table.Column({ width: '12rem', label: new sap.m.Label({ text: 'Product Id' }), template: new sap.m.Text({ text: '{ProductId}' }) }),
                new sap.ui.table.Column({ width: '24rem', label: new sap.m.Label({ text: 'Product' }), template: new sap.m.Text({ text: '{Name}' }) })
              ]
            });
            const indicator = new sap.m.plugins.DataStateIndicator();
            table.addDependent(indicator);
            table.setModel(new sap.ui.model.json.JSONModel({ Products: [
              { ProductId: 'HT-1000', Name: 'Notebook Basic 15' },
              { ProductId: 'HT-1001', Name: 'Notebook Basic 17' }
            ] }));
            table.bindRows('/Products');
            table.placeAt('native-table-host');
            sap.ui.getCore().applyChanges();
            indicator.setEnableFiltering(true);
            indicator.showMessage('Name is required', 'Error');
            window.sapDataStatePixelReferenceReady = true;
            window.enableSapMessageFiltering = function () {
              indicator._sCombinedType = 'Error';
              indicator._setLinkText('Filter Items');
              const timer = setInterval(function () {
                if (indicator._oLink) {
                  clearInterval(timer);
                  window.sapDataStateFilterLinkReady = true;
                }
              }, 20);
            };
            window.activateSapMessageFiltering = function () {
              indicator._bFiltering = true;
              indicator._showFilterInfo();
              const timer = setInterval(function () {
                if (indicator._oInfoToolbar && indicator._oInfoToolbar.getParent()) {
                  clearInterval(timer);
                  window.sapDataStateFilterActive = true;
                }
              }, 20);
            };
          });
        </script>
      </body>
    </html>`
}

function delay(ms) {
  return new Promise(resolve => setTimeout(resolve, ms))
}

async function waitFor(check, description, timeout = 90_000) {
  const deadline = Date.now() + timeout
  while (Date.now() < deadline) {
    try {
      const result = await check()
      if (result)
        return result
    }
    catch {}
    await delay(100)
  }
  throw new Error(`Timed out waiting for ${description}`)
}

function evaluate(client, expression) {
  return client.Runtime.evaluate({ expression, awaitPromise: true, returnByValue: true }).then((result) => {
    if (result.exceptionDetails)
      throw new Error(result.exceptionDetails.text)
    return result.result.value
  })
}

async function navigate(client, url) {
  await client.Page.navigate({ url })
  await waitFor(() => evaluate(client, 'document.readyState === "complete"'), 'document load')
}

async function captureStrip(client) {
  const bounds = await evaluate(client, `(() => {
    const strip = document.querySelector('.sapUiTableBefore > .sapMMsgStrip');
    if (!strip) return null;
    const rect = strip.getBoundingClientRect();
    const style = getComputedStyle(strip);
    return {
      x: rect.x, y: rect.y, width: rect.width, height: rect.height,
      border: style.border, radius: style.borderRadius, padding: style.padding,
      font: style.font, text: strip.querySelector('.sapMMsgStripMessage')?.textContent,
      close: strip.querySelector('.sapMMsgStripCloseButton') ? getComputedStyle(strip.querySelector('.sapMMsgStripCloseButton')).width : 'none'
    };
  })()`)
  if (!bounds)
    throw new Error('DataStateIndicator MessageStrip is missing')
  const { data } = await client.Page.captureScreenshot({
    format: 'png',
    captureBeyondViewport: true,
    clip: { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height, scale: 1 },
  })
  return { bounds, png: Buffer.from(data, 'base64') }
}

async function captureElement(client, selector) {
  const bounds = await evaluate(client, `(() => {
    const element = document.querySelector(${JSON.stringify(selector)});
    if (!element) return null;
    const rect = element.getBoundingClientRect();
    const style = getComputedStyle(element);
    const text = element.querySelector('.sapMText');
    const textStyle = text && getComputedStyle(text);
    const textRect = text?.getBoundingClientRect();
    return {
      x: rect.x, y: rect.y, width: rect.width, height: rect.height, font: style.font, text: element.textContent?.trim(),
      background: style.backgroundColor, color: style.color, padding: style.padding, border: style.border,
      textColor: textStyle?.color, textFont: textStyle?.font, textLineHeight: textStyle?.lineHeight,
      textMargin: textStyle?.margin, textRect: textRect ? { x: textRect.x, y: textRect.y, width: textRect.width, height: textRect.height } : null,
      textClasses: text?.className,
    };
  })()`)
  if (!bounds)
    throw new Error(`Missing reference element: ${selector}`)
  const { data } = await client.Page.captureScreenshot({
    format: 'png',
    captureBeyondViewport: true,
    clip: { x: bounds.x, y: bounds.y, width: bounds.width, height: bounds.height, scale: 1 },
  })
  return { bounds, png: Buffer.from(data, 'base64') }
}

async function comparePixels(reference, candidate, description, tempRoot) {
  const sap = PNG.sync.read(reference.png)
  const vue = PNG.sync.read(candidate.png)
  if (sap.width !== vue.width || sap.height !== vue.height)
    throw new Error(`${description} bounds differ: SAP ${sap.width}x${sap.height}, Vue ${vue.width}x${vue.height}; SAP ${JSON.stringify(reference.bounds)}, Vue ${JSON.stringify(candidate.bounds)}`)
  const diff = new PNG({ width: sap.width, height: sap.height })
  const diffPixels = pixelmatch(sap.data, vue.data, diff.data, sap.width, sap.height, { threshold: 0.1 })
  const ratio = diffPixels / (sap.width * sap.height)
  if (ratio > 0.003) {
    const safeName = description.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-')
    await Promise.all([
      writeFile(join(tempRoot, `${safeName}-sap.png`), reference.png),
      writeFile(join(tempRoot, `${safeName}-vue.png`), candidate.png),
      writeFile(join(tempRoot, `${safeName}-diff.png`), PNG.sync.write(diff)),
    ])
    throw new Error(`${description} pixel difference ${(ratio * 100).toFixed(3)}% (${diffPixels}px); SAP ${JSON.stringify(reference.bounds)}, Vue ${JSON.stringify(candidate.bounds)}.`)
  }
  return { width: sap.width, height: sap.height, diffPixels, ratio }
}

const edgeCandidates = [
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
]
const edgePath = edgeCandidates.find(candidate => candidate && existsSync(candidate))
if (!edgePath)
  throw new Error('Microsoft Edge was not found. Set PROGRAMFILES(X86) to the Edge installation root.')

const tempRoot = await mkdtemp(join(tmpdir(), 'ui5-grid-table-data-state-pixels-'))
const profileDir = join(tempRoot, 'edge-profile')
let edge
let client
let debuggingPort
let passed = false

try {
  edge = spawn(edgePath, [
    '--headless=new',
    '--remote-debugging-port=0',
    '--remote-debugging-address=127.0.0.1',
    `--user-data-dir=${profileDir}`,
    '--disable-gpu',
    '--disable-extensions',
    '--allow-file-access-from-files',
    '--no-first-run',
    '--no-default-browser-check',
    `--window-size=${viewport.width},${viewport.height}`,
    '--force-device-scale-factor=1',
    'about:blank',
  ], { stdio: 'ignore', windowsHide: true })

  const activePortFile = join(profileDir, 'DevToolsActivePort')
  debuggingPort = await waitFor(async () => {
    const content = await readFile(activePortFile, 'utf8')
    const port = Number(content.split(/\r?\n/, 1)[0])
    return Number.isInteger(port) && port > 0 ? port : false
  }, 'Edge debugging port', 30_000)
  const target = await waitFor(async () => (await CDP.List({ port: debuggingPort })).find(item => item.type === 'page'), 'Edge page target', 30_000)
  client = await CDP({ host: '127.0.0.1', port: debuggingPort, target: target.id })
  await Promise.all([client.Page.enable(), client.Runtime.enable()])
  await client.Page.setDeviceMetricsOverride(viewport)

  await navigate(client, `${storybookUrl}/iframe.html?id=${storyId}&viewMode=story`)
  await waitFor(() => evaluate(client, `document.querySelector('.sapUiTableBefore > .sapMMsgStrip') !== null`), 'Vue DataStateIndicator story')
  await evaluate(client, 'document.fonts ? document.fonts.ready : Promise.resolve()')
  await delay(200)
  const candidate = await captureStrip(client)

  const referenceFile = join(tempRoot, 'sap-data-state-reference.html')
  await writeFile(referenceFile, referenceHtml())
  await navigate(client, pathToFileURL(referenceFile).href)
  await waitFor(() => evaluate(client, 'window.sapDataStatePixelReferenceReady === true && document.querySelector(".sapUiTableBefore > .sapMMsgStrip") !== null'), 'SAPUI5 1.153 DataStateIndicator')
  await waitFor(() => evaluate(client, `(() => [...document.fonts].some(face => face.family.replace(/["']/g, '') === '72' && face.status === 'loaded'))()`), 'SAP Horizon fonts')
  await evaluate(client, 'document.fonts ? document.fonts.ready : Promise.resolve()')
  await delay(200)
  const reference = await captureStrip(client)

  const sap = PNG.sync.read(reference.png)
  const vue = PNG.sync.read(candidate.png)
  if (sap.width !== vue.width || sap.height !== vue.height)
    throw new Error(`MessageStrip bounds differ: SAP ${sap.width}x${sap.height}, Vue ${vue.width}x${vue.height}; SAP ${JSON.stringify(reference.bounds)}, Vue ${JSON.stringify(candidate.bounds)}`)
  const diff = new PNG({ width: sap.width, height: sap.height })
  const diffPixels = pixelmatch(sap.data, vue.data, diff.data, sap.width, sap.height, { threshold: 0.1 })
  const ratio = diffPixels / (sap.width * sap.height)
  if (ratio > 0.003) {
    await Promise.all([
      writeFile(join(tempRoot, 'sap-message-strip.png'), reference.png),
      writeFile(join(tempRoot, 'vue-message-strip.png'), candidate.png),
      writeFile(join(tempRoot, 'diff.png'), PNG.sync.write(diff)),
    ])
    throw new Error(`SAP MessageStrip pixel difference ${(ratio * 100).toFixed(3)}% (${diffPixels}px); SAP ${JSON.stringify(reference.bounds)}, Vue ${JSON.stringify(candidate.bounds)}. Diagnostics: ${tempRoot}`)
  }
  console.log(`PASS SAPUI5 1.153 DataStateIndicator MessageStrip pixels: ${sap.width}x${sap.height}, ${diffPixels} differing pixels (${(ratio * 100).toFixed(3)}%).`)
  console.log(`SAP metrics ${JSON.stringify(reference.bounds)}; Vue metrics ${JSON.stringify(candidate.bounds)}.`)

  await evaluate(client, 'window.enableSapMessageFiltering()')
  await waitFor(() => evaluate(client, 'window.sapDataStateFilterLinkReady === true'), 'SAP message filter link')
  const filterLinkReference = await captureStrip(client)
  await navigate(client, `${storybookUrl}/iframe.html?id=${filteringStoryId}&viewMode=story`)
  await waitFor(() => evaluate(client, `document.querySelector('.sapUiTableBefore > .sapMMsgStrip .sapMLnk')?.textContent === 'Filter Items'`), 'Vue message filter link')
  await evaluate(client, 'document.fonts ? document.fonts.ready : Promise.resolve()')
  await delay(150)
  const filterLinkCandidate = await captureStrip(client)
  const filterLinkResult = await comparePixels(filterLinkReference, filterLinkCandidate, 'DataStateIndicator filter link', tempRoot)
  console.log(`PASS SAPUI5 1.153 DataStateIndicator filter link pixels: ${filterLinkResult.width}x${filterLinkResult.height}, ${filterLinkResult.diffPixels} differing pixels (${(filterLinkResult.ratio * 100).toFixed(3)}%).`)

  await evaluate(client, `document.querySelector('.sapUiTableBefore > .sapMMsgStrip .sapMLnk').click()`)
  await waitFor(() => evaluate(client, `document.querySelector('.sapUiTableExt .sapMTB-Info-CTX') !== null`), 'Vue message-filter info toolbar')
  await delay(100)
  const activeFilterCandidate = await captureStrip(client)
  const activeToolbarCandidate = await captureElement(client, '.sapUiTableExt .sapMTB-Info-CTX')

  await navigate(client, pathToFileURL(referenceFile).href)
  await waitFor(() => evaluate(client, 'window.sapDataStatePixelReferenceReady === true && document.querySelector(".sapUiTableBefore > .sapMMsgStrip") !== null'), 'SAPUI5 filtered reference table')
  await evaluate(client, 'document.fonts ? document.fonts.ready : Promise.resolve()')
  await evaluate(client, 'window.enableSapMessageFiltering()')
  await waitFor(() => evaluate(client, 'window.sapDataStateFilterLinkReady === true'), 'SAP filtered-state link')
  await evaluate(client, 'window.activateSapMessageFiltering()')
  await waitFor(() => evaluate(client, 'window.sapDataStateFilterActive === true'), 'SAP filtered-state info toolbar')
  await delay(150)
  const activeFilterReference = await captureStrip(client)
  const activeToolbarReference = await captureElement(client, '.sapUiTableExt .sapMTB-Info-CTX')
  console.log(`Toolbar metrics SAP ${JSON.stringify(activeToolbarReference.bounds)}; Vue ${JSON.stringify(activeToolbarCandidate.bounds)}.`)
  const activeStripResult = await comparePixels(activeFilterReference, activeFilterCandidate, 'Filtered DataStateIndicator MessageStrip', tempRoot)
  const activeToolbarResult = await comparePixels(activeToolbarReference, activeToolbarCandidate, 'DataStateIndicator info toolbar', tempRoot)
  console.log(`PASS filtered MessageStrip pixels: ${activeStripResult.width}x${activeStripResult.height}, ${activeStripResult.diffPixels} differing pixels (${(activeStripResult.ratio * 100).toFixed(3)}%).`)
  console.log(`PASS DataStateIndicator info toolbar pixels: ${activeToolbarResult.width}x${activeToolbarResult.height}, ${activeToolbarResult.diffPixels} differing pixels (${(activeToolbarResult.ratio * 100).toFixed(3)}%).`)
  passed = true
}
finally {
  if (client)
    await client.close().catch(() => undefined)
  if (edge && edge.exitCode === null) {
    edge.kill()
    await Promise.race([new Promise(resolve => edge.once('exit', resolve)), delay(5_000)])
  }
  if (passed)
    await rm(tempRoot, { recursive: true, force: true })
}
