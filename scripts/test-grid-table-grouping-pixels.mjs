import { Buffer } from 'node:buffer'
/* eslint unused-imports/no-unused-vars: off */
import { execFile, spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import process from 'node:process'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'
import { ui5CdnOrigin } from './ui5-cdn-cache.mjs'

const require = createRequire(import.meta.url)

const execFileAsync = promisify(execFile)
const CDP = require('chrome-remote-interface')
const pixelmatchModule = require('pixelmatch')

const pixelmatch = pixelmatchModule.default ?? pixelmatchModule
const { PNG } = require('pngjs')

const storybookUrl = process.env.UI5_STORYBOOK_URL || 'http://localhost:6006'
const viewport = { width: 756, height: 900, deviceScaleFactor: 1, mobile: false }
const scenarioFilter = process.env.UI5_GRID_TABLE_PIXEL_SCENARIO
const rows = [
  { Category: 'Notebooks', Product: 'Notebook Basic 15', Supplier: 'Very Best Screens' },
  { Category: 'Storage', Product: 'ITelO Vault', Supplier: 'Technocom' },
  { Category: 'Notebooks', Product: 'Notebook Professional 15', Supplier: 'Very Best Screens' },
  { Category: 'Storage', Product: 'Portable DVD Player', Supplier: 'Technocom' },
]
const interactiveRows = Array.from({ length: 40 }, (_, index) => ({
  ProductId: `HT-${1000 + index}`,
  Name: `Product row ${index + 1}`,
  Quantity: index + 10,
  Supplier: ['Very Best Screens', 'Technocom', 'Smartcards'][index % 3],
}))
const fixedRows = Array.from({ length: 12 }, (_, index) => ({
  ProductId: `HT-${1000 + index}`,
  Name: `Product row ${index + 1}`,
}))
const autoRows = [
  { ProductId: 'HT-1000', Name: 'First product' },
  { ProductId: 'HT-1001', Name: 'Second product' },
]

function referenceHtml() {
  return `<!doctype html>
    <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width,initial-scale=1">
        <title>SAPUI5 1.153 grouped table reference</title>
        <script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m,sap.ui.table" data-sap-ui-theme="sap_horizon" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script>
        <style>html,body{margin:0;padding:0;width:100%;min-height:100%;background:#f5f6f7}#native-table-host{width:${viewport.width}px}</style>
      </head>
      <body class="sapUiBody sapUiSizeCompact">
        <main id="native-table-host"></main>
        <script>
          sap.ui.getCore().attachInit(function () {
            const categoryColumn = new sap.ui.table.Column({
              name: 'Category',
              sortProperty: 'Category',
              grouped: true,
              width: '12rem',
              label: new sap.m.Label({ text: 'Category' }),
              template: new sap.m.Text({ text: '{Category}' })
            });
            const table = new sap.ui.table.Table({
              width: '${viewport.width}px',
              visibleRowCount: 6,
              selectionMode: 'MultiToggle',
              enableGrouping: true,
              columns: [
                categoryColumn,
                new sap.ui.table.Column({ width: '20rem', label: new sap.m.Label({ text: 'Product' }), template: new sap.m.Text({ text: '{Product}' }) }),
                new sap.ui.table.Column({ width: '18rem', label: new sap.m.Label({ text: 'Supplier' }), template: new sap.m.Text({ text: '{Supplier}' }) })
              ]
            });
            table.setModel(new sap.ui.model.json.JSONModel({ Products: ${JSON.stringify(rows)} }));
            table.bindRows('/Products');
            table.setGroupBy(categoryColumn);
            table.placeAt('native-table-host');
            sap.ui.getCore().applyChanges();
            window.sapGroupingPixelReferenceReady = true;
          });
        </script>
      </body>
    </html>`
}

function interactiveReferenceHtml() {
  return `<!doctype html>
    <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width,initial-scale=1">
        <title>SAPUI5 1.153 Interactive row mode reference</title>
        <script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m,sap.ui.table" data-sap-ui-theme="sap_horizon" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script>
        <style>html,body{margin:0;padding:0;width:100%;min-height:100%;background:#f5f6f7}#native-table-host{width:100%}</style>
      </head>
      <body class="sapUiBody sapUiSizeCompact">
        <main id="native-table-host"></main>
        <script>
          sap.ui.getCore().attachInit(function () {
            const table = new sap.ui.table.Table({
              title: 'Interactive row mode',
              width: '100%',
              selectionMode: 'None',
              rowMode: new sap.ui.table.rowmodes.Interactive({ rowCount: 10, minRowCount: 5, maxRowCount: 24 }),
              columns: [
                new sap.ui.table.Column({ width: '9rem', label: new sap.m.Label({ text: 'Product Id' }), template: new sap.m.Text({ text: '{ProductId}' }) }),
                new sap.ui.table.Column({ width: '14rem', label: new sap.m.Label({ text: 'Product' }), template: new sap.m.Text({ text: '{Name}' }) }),
                new sap.ui.table.Column({ width: '7rem', label: new sap.m.Label({ text: 'Quantity' }), template: new sap.m.Text({ text: '{Quantity}' }) }),
                new sap.ui.table.Column({ width: '13rem', label: new sap.m.Label({ text: 'Supplier' }), template: new sap.m.Text({ text: '{Supplier}' }) })
              ]
            });
            table.setModel(new sap.ui.model.json.JSONModel({ Products: ${JSON.stringify(interactiveRows)} }));
            table.bindRows('/Products');
            table.placeAt('native-table-host');
            sap.ui.getCore().applyChanges();
            window.sapInteractivePixelReferenceReady = true;
          });
        </script>
      </body>
    </html>`
}

function fixedReferenceHtml() {
  return `<!doctype html>
    <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width,initial-scale=1">
        <title>SAPUI5 1.153 Fixed row mode reference</title>
        <script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m,sap.ui.table" data-sap-ui-theme="sap_horizon" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script>
        <style>html,body{margin:0;padding:0;width:100%;min-height:100%;background:#f5f6f7}#native-table-host{width:100%}</style>
      </head>
      <body class="sapUiBody sapUiSizeCompact">
        <main id="native-table-host"></main>
        <script>
          sap.ui.getCore().attachInit(function () {
            const table = new sap.ui.table.Table({
              width: '100%',
              selectionMode: 'None',
              rowMode: new sap.ui.table.rowmodes.Fixed({ rowCount: 5, fixedTopRowCount: 1, fixedBottomRowCount: 1 }),
              columns: [
                new sap.ui.table.Column({ width: '9rem', label: new sap.m.Label({ text: 'Product Id' }), template: new sap.m.Text({ text: '{ProductId}' }) }),
                new sap.ui.table.Column({ width: '16rem', label: new sap.m.Label({ text: 'Product' }), template: new sap.m.Text({ text: '{Name}' }) })
              ]
            });
            table.setModel(new sap.ui.model.json.JSONModel({ Products: ${JSON.stringify(fixedRows)} }));
            table.bindRows('/Products');
            table.placeAt('native-table-host');
            sap.ui.getCore().applyChanges();
            window.sapFixedPixelReferenceReady = true;
          });
        </script>
      </body>
    </html>`
}

function autoHiddenReferenceHtml() {
  return `<!doctype html>
    <html lang="en">
      <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width,initial-scale=1">
        <title>SAPUI5 1.153 Auto row mode hidden rows reference</title>
        <script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.153.0/resources/sap-ui-core.js" data-sap-ui-libs="sap.m,sap.ui.table" data-sap-ui-theme="sap_horizon" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script>
        <style>html,body{margin:0;padding:0;width:100%;min-height:100%;background:#f5f6f7}#native-table-host{width:100%}</style>
      </head>
      <body class="sapUiBody sapUiSizeCozy">
        <main id="native-table-host"></main>
        <script>
          sap.ui.getCore().attachInit(function () {
            const table = new sap.ui.table.Table({
              title: 'Auto row mode with hidden empty rows',
              width: '100%',
              selectionMode: 'None',
              rowMode: new sap.ui.table.rowmodes.Auto({ minRowCount: 5, maxRowCount: 5 }).setHideEmptyRows(true),
              columns: [
                new sap.ui.table.Column({ width: '9rem', label: new sap.m.Label({ text: 'Product Id' }), template: new sap.m.Text({ text: '{ProductId}' }) }),
                new sap.ui.table.Column({ width: '14rem', label: new sap.m.Label({ text: 'Product' }), template: new sap.m.Text({ text: '{Name}' }) })
              ]
            });
            table.setModel(new sap.ui.model.json.JSONModel({ Products: ${JSON.stringify(autoRows)} }));
            table.bindRows('/Products');
            table.placeAt('native-table-host');
            sap.ui.getCore().applyChanges();
            const rowMode = table.getRowMode();
            const updateAutoRowModeState = () => {
              document.documentElement.dataset.sapAutoRowModeState = JSON.stringify({
                hideEmptyRows: rowMode.getHideEmptyRows(),
                configuredRowCount: rowMode.getConfiguredRowCount(),
                computedRowCounts: rowMode.getComputedRowCounts(),
                renderedRows: table.getRows().length,
                totalRowCount: table._getTotalRowCount(),
                placeholder: rowMode.getTableBottomPlaceholderStyles()
              });
            };
            updateAutoRowModeState();
            table.attachRowsUpdated(updateAutoRowModeState);
            const markAutoReferenceReady = () => {
              window.sapAutoHiddenPixelReferenceReady = rowMode.getHideEmptyRows()
                && rowMode.getComputedRowCounts().count === ${autoRows.length}
                && table.getRows().length === ${autoRows.length};
              if (!window.sapAutoHiddenPixelReferenceReady)
                setTimeout(markAutoReferenceReady, 50);
            };
            markAutoReferenceReady();
          });
        </script>
      </body>
    </html>`
}

function delay(milliseconds) {
  return new Promise(resolveDelay => setTimeout(resolveDelay, milliseconds))
}

async function waitFor(check, { timeout = 30_000, description = 'condition' } = {}) {
  const deadline = Date.now() + timeout
  let lastError
  while (Date.now() < deadline) {
    try {
      const result = await check()
      if (result)
        return result
    }
    catch (error) {
      lastError = error
    }
    await delay(200)
  }
  throw new Error(`Timed out waiting for ${description}${lastError ? `: ${lastError.message}` : ''}`)
}

function evaluate(client, expression) {
  return client.Runtime.evaluate({ expression, awaitPromise: true, returnByValue: true })
    .then((result) => {
      if (result.exceptionDetails)
        throw new Error(result.exceptionDetails.text || 'Browser evaluation failed')
      return result.result.value
    })
}

async function navigate(client, url) {
  await client.Page.navigate({ url })
  await waitFor(() => evaluate(client, 'document.readyState !== "loading"'), { description: `page DOM: ${url}` })
}

async function settleVisualState(client) {
  await client.Input.dispatchMouseEvent({ type: 'mouseMoved', x: viewport.width - 1, y: viewport.height - 1 })
  await evaluate(client, 'new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))')
  await delay(250)
}

async function captureTable(client) {
  const bounds = await evaluate(client, `(() => {
    const table = document.querySelector('.sapUiTable');
    if (!table) throw new Error('Missing sap.ui.table');
    const rect = table.getBoundingClientRect();
    const rows = [...table.querySelectorAll('.sapUiTableHeaderRow, .sapUiTableGroupHeaderRow, .sapUiTableContentRow')]
      .filter(row => !row.classList.contains('sapUiTableEmptyRow'))
      .map(row => {
        const box = row.getBoundingClientRect();
        return { className: row.className, y: box.y, height: box.height };
      });
    const cells = [...table.querySelectorAll('.sapUiTableCtrl tr.sapUiTableHeaderRow:first-of-type th, .sapUiTableCtrl tr.sapUiTableContentRow:not(.sapUiTableRowHidden):first-of-type td')]
      .map(cell => {
        const box = cell.getBoundingClientRect();
        const style = getComputedStyle(cell);
        return { className: cell.className, x: box.x, width: box.width, borderRightColor: style.borderRightColor, borderBottomColor: style.borderBottomColor, borderBottomWidth: style.borderBottomWidth, borderLeftWidth: style.borderLeftWidth };
      });
    const typography = ['.sapUiTableHdrTitle', '.sapUiTableHeaderCell', '.sapUiTableHeaderDataCell', '.sapUiTableHeaderDataCell > .sapUiTableCellInner', '.sapUiTableHeaderDataCell .sapMLabel', '.sapUiTableDataCell', '.sapUiTableDataCell .sapMText'].map(selector => {
      const element = document.querySelector(selector);
      if (!element) return null;
      const style = getComputedStyle(element);
      return { selector, fontFamily: style.fontFamily, fontSize: style.fontSize, fontWeight: style.fontWeight, lineHeight: style.lineHeight };
    });
    const fonts = { regular: document.fonts.check('16px "72"'), semibold: document.fonts.check('14px "72-SemiboldDuplex"'), loaded: [...document.fonts].filter(face => face.status === 'loaded').map(face => face.family) };
    const textBoxes = [...table.querySelectorAll('.sapUiTableContentRow:not(.sapUiTableRowHidden):first-of-type .sapUiTableDataCell .sapMText')].map(element => {
      const box = element.getBoundingClientRect();
      return { text: element.textContent, x: box.x, y: box.y, width: box.width, height: box.height };
    });
    const scrollbar = [...table.querySelectorAll('.sapUiTableVSbContainer, .sapUiTableVSb')].map(element => {
      const box = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      return { className: element.className, x: box.x, y: box.y, width: box.width, height: box.height, background: style.backgroundColor, borderTop: style.borderTopColor + ' ' + style.borderTopWidth, borderBottom: style.borderBottomColor + ' ' + style.borderBottomWidth, zIndex: style.zIndex };
    });
    const placeholder = [...table.querySelectorAll('.sapUiTablePlaceholder')].map(element => {
      const box = element.getBoundingClientRect();
      const style = getComputedStyle(element);
      const after = getComputedStyle(element, '::after');
      return { x: box.x, y: box.y, width: box.width, height: box.height, borderTop: style.borderTopColor + ' ' + style.borderTopWidth, borderBottom: style.borderBottomColor + ' ' + style.borderBottomWidth, borderLeft: style.borderLeftColor + ' ' + style.borderLeftWidth, borderRight: style.borderRightColor + ' ' + style.borderRightWidth, after: { content: after.content, top: after.top, borderTop: after.borderTopColor + ' ' + after.borderTopWidth, position: after.position } };
    });
    const rowAddons = [...table.querySelectorAll('.sapUiTableRowSelectionCell, .sapUiTableRowActionCell')].map(element => {
      const box = element.getBoundingClientRect();
      return { className: element.className, x: box.x, y: box.y, width: box.width, height: box.height };
    });
    const edgeSamples = [638, 640, 642, 700, 750].flatMap(x => [8, 42, 75, 108, 141, 174, 207, 231].map(y => {
      const element = document.elementFromPoint(x, y);
      return { x, y, tag: element?.tagName, className: element?.className, parentClassName: element?.parentElement?.className };
    }));
    let rowModeState = null;
    try {
      rowModeState = JSON.parse(document.documentElement.dataset.sapAutoRowModeState ?? 'null');
    } catch (error) {
      rowModeState = { error: String(error) };
    }
    return { bounds: { x: rect.x, y: rect.y, width: rect.width, height: rect.height }, rows, cells, typography, fonts, textBoxes, scrollbar, placeholder, rowAddons, edgeSamples, rowModeState };
  })()`)
  if (!bounds.bounds.width || !bounds.bounds.height)
    throw new Error(`Table has no size: ${JSON.stringify(bounds)}`)
  const result = await client.Page.captureScreenshot({
    format: 'png',
    fromSurface: true,
    captureBeyondViewport: true,
    clip: { x: Math.max(0, Math.floor(bounds.bounds.x)), y: Math.max(0, Math.floor(bounds.bounds.y)), width: Math.ceil(bounds.bounds.width), height: Math.ceil(bounds.bounds.height), scale: 1 },
  })
  return { ...bounds, png: Buffer.from(result.data, 'base64') }
}

function comparePixels(reference, candidate) {
  const refPng = PNG.sync.read(reference.png)
  const candidatePng = PNG.sync.read(candidate.png)
  if (refPng.width !== candidatePng.width || refPng.height !== candidatePng.height) {
    return { errors: [`capture sizes differ: SAP ${refPng.width}x${refPng.height}, Vue ${candidatePng.width}x${candidatePng.height}`], diff: null, diffPixels: null, pixelRatio: null }
  }
  const diff = new PNG({ width: refPng.width, height: refPng.height })
  const diffPixels = pixelmatch(refPng.data, candidatePng.data, diff.data, refPng.width, refPng.height, { threshold: 0.1 })
  const pixelRatio = diffPixels / (refPng.width * refPng.height)
  return {
    errors: diffPixels > 0 ? [`pixel difference ${(pixelRatio * 100).toFixed(3)}% (${diffPixels} pixels); expected a pixel-identical match`] : [],
    diff: PNG.sync.write(diff),
    diffPixels,
    pixelRatio,
  }
}

async function compareScenario(client, tempRoot, { id, name, html, storyReady, referenceReady }) {
  await navigate(client, `${storybookUrl}/iframe.html?id=${id}&viewMode=story`)
  try {
    await waitFor(() => evaluate(client, storyReady), { description: `${name} Vue story` })
  }
  catch (error) {
    console.error('Vue story diagnostics:', await evaluate(client, `JSON.stringify({url: location.href, title: document.title, readyState: document.readyState, tableCount: document.querySelectorAll('.sapUiTable').length, groupRows: document.querySelectorAll('.sapUiTableGroupHeaderRow').length, bodyText: document.body.innerText.slice(0, 1500), errors: [...document.querySelectorAll('[data-vue-devtools-error], .sb-errordisplay')].map(node => node.innerText)})`))
    throw error
  }
  await evaluate(client, 'document.fonts ? document.fonts.ready : Promise.resolve()')
  await evaluate(client, `(() => {
    document.documentElement.style.width = '100vw';
    document.documentElement.style.margin = '0';
    document.documentElement.style.padding = '0';
    document.body.style.width = '100vw';
    document.body.style.margin = '0';
    document.body.style.padding = '0';
    const storyRoot = document.querySelector('#storybook-root');
    if (storyRoot) {
      storyRoot.style.width = '100vw';
      storyRoot.style.margin = '0';
      storyRoot.style.padding = '0';
    }
  })()`)
  await waitFor(() => evaluate(client, 'Math.round(document.querySelector(".sapUiTable")?.getBoundingClientRect().width ?? 0) === window.innerWidth'), { description: `${name} Vue table viewport width` })
  await settleVisualState(client)
  const candidate = await captureTable(client)

  const referenceFile = join(tempRoot, `${id}.html`)
  await writeFile(referenceFile, html)
  await client.Page.navigate({ url: pathToFileURL(referenceFile).href })
  await waitFor(() => evaluate(client, 'document.readyState === "complete"'), { description: `native ${name} page load` })
  await waitFor(() => evaluate(client, referenceReady), { timeout: 90_000, description: `SAPUI5 1.153 ${name}` })
  await waitFor(() => evaluate(client, `(() => {
    const fontLoaded = [...document.fonts].some(face => face.family.replace(/["']/g, '') === '72' && face.status === 'loaded');
    return getComputedStyle(document.body).fontFamily.includes('72') && fontLoaded;
  })()`), { timeout: 90_000, description: 'SAPUI5 Horizon fonts' })
  await evaluate(client, 'document.fonts ? document.fonts.ready : Promise.resolve()')
  await settleVisualState(client)
  const reference = await captureTable(client)
  const comparison = comparePixels(reference, candidate)

  let diagnosticsDir
  if (comparison.diffPixels > 0) {
    diagnosticsDir = await mkdtemp(join(tmpdir(), `ui5-grid-table-${id.replaceAll(/[^a-z0-9-]/gi, '-')}-pixel-diff-`))
    await Promise.all([
      writeFile(join(diagnosticsDir, 'sap-reference.png'), reference.png),
      writeFile(join(diagnosticsDir, 'vue-candidate.png'), candidate.png),
      comparison.diff && writeFile(join(diagnosticsDir, 'diff.png'), comparison.diff),
    ].filter(Boolean))
  }

  if (comparison.errors.length) {
    throw new Error(`${name}: ${comparison.errors.join('; ')}. SAP metrics ${JSON.stringify({ bounds: reference.bounds, rows: reference.rows, cells: reference.cells, typography: reference.typography, fonts: reference.fonts, textBoxes: reference.textBoxes, scrollbar: reference.scrollbar, placeholder: reference.placeholder, rowAddons: reference.rowAddons, edgeSamples: reference.edgeSamples, rowModeState: reference.rowModeState })}, Vue metrics ${JSON.stringify({ bounds: candidate.bounds, rows: candidate.rows, cells: candidate.cells, typography: candidate.typography, fonts: candidate.fonts, textBoxes: candidate.textBoxes, scrollbar: candidate.scrollbar, placeholder: candidate.placeholder, rowAddons: candidate.rowAddons, edgeSamples: candidate.edgeSamples, rowModeState: candidate.rowModeState })}. Comparison images: ${diagnosticsDir}`)
  }

  console.log(`PASS SAPUI5 1.153 ${name} pixels: ${PNG.sync.read(reference.png).width}x${PNG.sync.read(reference.png).height}, ${comparison.diffPixels} differing pixels (${(comparison.pixelRatio * 100).toFixed(3)}%).${diagnosticsDir ? ` Diagnostics: ${diagnosticsDir}` : ''}`)
  if (id.includes('fixed-rows'))
    console.log(JSON.stringify({ SAP: reference.scrollbar, Vue: candidate.scrollbar }))
}

const edgeCandidates = [
  process.env['PROGRAMFILES(X86)'] && join(process.env['PROGRAMFILES(X86)'], 'Microsoft/Edge/Application/msedge.exe'),
  process.env.ProgramFiles && join(process.env.ProgramFiles, 'Microsoft/Edge/Application/msedge.exe'),
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
]
const edgePath = edgeCandidates.find(candidate => candidate && existsSync(candidate))
if (!edgePath)
  throw new Error('Microsoft Edge was not found. Set PROGRAMFILES(X86) to the Edge installation root.')

const tempRoot = await mkdtemp(join(tmpdir(), 'ui5-grid-table-grouping-pixels-'))
const profileDir = join(tempRoot, 'edge-profile')
let edge
let client
let target
let debuggingPort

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
  }, { description: 'Edge remote debugging port' })
  target = await waitFor(async () => (await CDP.List({ port: debuggingPort })).find(item => item.type === 'page'), { description: 'Edge page target' })
  client = await CDP({ host: '127.0.0.1', port: debuggingPort, target: target.id })
  await Promise.all([client.Page.enable(), client.Runtime.enable()])
  await client.Page.setDeviceMetricsOverride(viewport)

  const scenarios = [
    {
      id: 'sap-ui-table-table--grouped-rows',
      name: 'grouped JSON table',
      html: referenceHtml(),
      storyReady: 'document.querySelectorAll(".sapUiTableGroupHeaderRow").length >= 2',
      referenceReady: 'window.sapGroupingPixelReferenceReady === true && document.querySelectorAll(".sapUiTableGroupHeaderRow").length >= 2',
    },
    {
      id: 'sap-ui-table-table--interactive-rows',
      name: 'Interactive RowMode table',
      html: interactiveReferenceHtml(),
      storyReady: 'document.querySelector(".sapUiTableHeightResizer") !== null',
      referenceReady: 'window.sapInteractivePixelReferenceReady === true && document.querySelector(".sapUiTableHeightResizer") !== null',
    },
    {
      id: 'sap-ui-table-table--fixed-rows',
      name: 'Fixed RowMode table',
      html: fixedReferenceHtml(),
      storyReady: 'document.querySelectorAll(".sapUiTableRowLastFixedTop").length === 1 && document.querySelectorAll(".sapUiTableRowFirstFixedBottom").length === 1',
      referenceReady: 'window.sapFixedPixelReferenceReady === true',
    },
    {
      id: 'sap-ui-table-table--auto-rows-hide-empty',
      name: 'Auto RowMode with hidden empty rows',
      html: autoHiddenReferenceHtml(),
      storyReady: 'document.querySelectorAll(".sapUiTableContentRow:not(.sapUiTableRowHidden)").length === 2',
      referenceReady: 'window.sapAutoHiddenPixelReferenceReady === true',
    },
  ]
  const selectedScenarios = scenarioFilter ? scenarios.filter(scenario => scenario.id.includes(scenarioFilter)) : scenarios
  if (!selectedScenarios.length)
    throw new Error(`No SAP table pixel scenario matches UI5_GRID_TABLE_PIXEL_SCENARIO=${scenarioFilter}`)
  for (const scenario of selectedScenarios)
    await compareScenario(client, tempRoot, scenario)
}
finally {
  if (client)
    await client.close().catch(() => {})
  if (target && debuggingPort)
    await CDP.Close({ id: target.id, port: debuggingPort }).catch(() => {})
  if (process.platform === 'win32') {
    const apostrophe = String.fromCharCode(39)
    const profileMarker = profileDir.replaceAll(apostrophe, `${apostrophe}${apostrophe}`)
    const stopOwnedEdge = `Get-CimInstance Win32_Process | Where-Object { $_.Name -eq 'msedge.exe' -and $_.CommandLine -like '*${profileMarker}*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force }`
    await execFileAsync('powershell.exe', ['-NoLogo', '-NoProfile', '-NonInteractive', '-Command', stopOwnedEdge], { windowsHide: true }).catch((error) => {
      console.warn(`Could not close Edge processes for this temporary profile: ${error.message}`)
    })
  }
  else if (edge && edge.exitCode === null) {
    edge.kill()
  }
  if (edge && edge.exitCode === null)
    await Promise.race([new Promise(resolveClose => edge.once('close', resolveClose)), delay(3000)])
  await rm(tempRoot, { recursive: true, force: true }).catch((error) => {
    console.warn(`Could not remove temporary Edge profile ${tempRoot}: ${error.message}`)
  })
}
