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
import { isDeepStrictEqual } from 'node:util'
import { createServer } from 'vite'
import { sapBehaviorFixture, vueBehaviorFixture } from './sapui5-154-behavior-fixtures.mjs'
import { ui5CdnOrigin } from './ui5-cdn-cache.mjs'

const require = createRequire(import.meta.url)
const CDP = require('chrome-remote-interface')
const { PNG } = require('pngjs')
const pixelmatch = require('pixelmatch').default

const behaviorOnly = process.argv.includes('--behavior')
const filters = behaviorOnly ? [] : process.argv[2]?.split(',') ?? []

const browserPath = [
  process.env.UI5_BROWSER_PATH,
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/chromium',
  '/usr/bin/google-chrome',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
].find(candidate => candidate && existsSync(candidate))
if (!browserPath)
  throw new Error('Set UI5_BROWSER_PATH to a Chromium executable.')

const scenarios = [
  { name: 'object-number-default', control: 'ObjectNumber', props: { number: '1,234.56', unit: 'EUR' } },
  { name: 'object-number-currency', control: 'ObjectNumber', props: { number: '1234.567', unit: 'EUR', displayMode: 'Currency' } },
  { name: 'object-number-currency-code', control: 'ObjectNumber', props: { number: '1234.567', unit: 'JPY', displayMode: 'Currency', maxPrecision: 3, useSymbol: false } },
  { name: 'object-number-unit', control: 'ObjectNumber', props: { number: '1234.567', unit: 'kg', displayMode: 'Unit', maxPrecision: 1 } },
  { name: 'object-number-rtl-currency', control: 'ObjectNumber', props: { number: '-1234.567', unit: 'EUR', displayMode: 'Currency', textDirection: 'RTL', state: 'Error' } },
  { name: 'object-number-empty-unit', control: 'ObjectNumber', props: { number: '', unit: 'kg', displayMode: 'Unit', emptyIndicatorMode: 'On' } },
  { name: 'numeric-input-basic', control: 'NumericInput', props: { value: 1234.56, width: '15rem', displayValuePrecision: 2 } },
  { name: 'numeric-input-description', control: 'NumericInput', props: { value: 2, width: '15rem', description: 'kg' } },
  { name: 'numeric-input-error', control: 'NumericInput', props: { value: 2, width: '15rem', valueState: 'Error' } },
  { name: 'numeric-input-disabled', control: 'NumericInput', props: { value: -2, width: '15rem', enabled: false } },
  { name: 'numeric-input-read-only', control: 'NumericInput', props: { value: -2, width: '15rem', description: 'kg', editable: false } },
  { name: 'simple-form-editable', control: 'SimpleForm', props: { title: 'Address', width: '44rem', editable: true } },
  { name: 'simple-form-display', control: 'SimpleForm', props: { title: 'Address', width: '44rem', editable: false } },
  { name: 'simple-form-narrow', control: 'SimpleForm', props: { title: 'Address', width: '20rem', editable: true } },
  { name: 'code-editor-javascript', control: 'CodeEditor', props: { value: 'const total = 2 * 3\nconsole.log(total)', width: '32rem', height: '10rem' } },
  { name: 'code-editor-json', control: 'CodeEditor', props: { type: 'json', value: '{\n  "status": "Ready"\n}', editable: false, width: '32rem', height: '10rem' } },
  { name: 'micro-process-flow-status', control: 'MicroProcessFlow', props: { width: '14rem' }, items: [{ title: 'Received', state: 'Success' }, { title: 'Review', state: 'Warning', showIntermediary: true }, { title: 'Dispatch' }] },
  { name: 'barcode-trigger', control: 'BarcodeScannerButton', props: {} },
  { name: 'barcode-trigger-width', control: 'BarcodeScannerButton', props: { width: '4rem' } },
  { name: 'timeline-entries', control: 'Timeline', props: { width: '28rem', showHeaderBar: false, growing: false, sortOldestFirst: true }, items: [{ title: 'Requested', dateTime: 'Dec 1, 2026', text: 'Order submitted', icon: 'sap-icon://add' }, { title: 'Dispatched', dateTime: 'Dec 2, 2026', text: 'Order shipped', icon: 'sap-icon://shipping-status' }] },
  { name: 'rich-text-read-only', control: 'RichTextEditor', props: { width: '28rem', height: '8rem', editable: false, value: '<p><strong>Delivery</strong> is scheduled for Thursday.</p>' } },
  { name: 'rich-text-editable', control: 'RichTextEditor', props: { width: '28rem', height: '8rem', value: '<p><strong>Delivery</strong> is scheduled for Thursday.</p>' } },
  { name: 'process-flow-two-lanes', control: 'ProcessFlow', props: { width: '40rem', scrollable: false, lanes: [{ laneId: 'received', position: 0, text: 'Received' }, { laneId: 'send', position: 1, text: 'Dispatch' }], nodes: [{ nodeId: 'a', laneId: 'received', title: 'Order received', state: 'Positive', children: ['b'] }, { nodeId: 'b', laneId: 'send', title: 'Ready to ship', state: 'Neutral' }] } },
  { name: 'network-graph-connected', control: 'NetworkGraph', props: { width: '40rem', height: '20rem', nodes: [{ key: 'source', title: 'Receiving' }, { key: 'target', title: 'Dispatch' }], lines: [{ from: 'source', to: 'target', arrowPosition: 'End' }] } },
  { name: 'gantt-planning', control: 'GanttChartWithTable', props: { width: '44rem', height: '18rem', startTime: '2026-12-07', endTime: '2026-12-14', rows: [{ id: 'intake', title: 'Intake', shapes: [{ id: 'a', title: 'Receive', startTime: '2026-12-07', endTime: '2026-12-09' }] }, { id: 'shipping', title: 'Shipping', shapes: [{ id: 'b', title: 'Ship', startTime: '2026-12-10', endTime: '2026-12-12' }] }] } },
  { name: 'viz-frame-columns', control: 'VizFrame', props: { width: '36rem', height: '20rem', vizType: 'column', dataset: { dimensions: [{ name: 'Team', value: '{team}' }], measures: [{ name: 'Orders', value: '{orders}' }], data: [{ team: 'Intake', orders: 4 }, { team: 'Dispatch', orders: 7 }, { team: 'Returns', orders: 2 }] }, feeds: [{ uid: 'categoryAxis', type: 'Dimension', values: ['Team'] }, { uid: 'valueAxis', type: 'Measure', values: ['Orders'] }], vizProperties: { plotArea: { animation: { dataLoading: false, dataUpdating: false } }, title: { text: 'Orders by team', visible: true }, legend: { visible: false } } } },
].filter(({ name }) => !filters.length || filters.some(prefix => name.startsWith(prefix)))
if (!scenarios.length)
  throw new Error('No scenario matches the supplied name.')

const vueFixture = `
  import { createApp, h } from 'vue'
  import '/packages/ui5-vue/src/style.css'
  const controls = {
    ObjectNumber: () => import('/packages/ui5-vue/src/Ui5ObjectNumber.vue'),
    NumericInput: () => import('/packages/ui5-vue/src/Ui5NumericInput.vue'),
    SimpleForm: () => import('/packages/ui5-vue/src/Ui5SimpleForm.vue'),
    CodeEditor: () => import('/packages/ui5-vue/src/Ui5CodeEditor.vue'),
    MicroProcessFlow: () => import('/packages/ui5-vue/src/Ui5MicroProcessFlow.vue'),
    BarcodeScannerButton: () => import('/packages/ui5-vue/src/Ui5BarcodeScannerButton.vue'),
    Timeline: () => import('/packages/ui5-vue/src/Ui5Timeline.vue'),
    RichTextEditor: () => import('/packages/ui5-vue/src/Ui5RichTextEditor.vue'),
    ProcessFlow: () => import('/packages/ui5-vue/src/Ui5ProcessFlow.vue'),
    NetworkGraph: () => import('/packages/ui5-vue/src/Ui5NetworkGraph.vue'),
    GanttChartWithTable: () => import('/packages/ui5-vue/src/Ui5GanttChartWithTable.vue'),
    VizFrame: () => import('/packages/ui5-vue/src/Ui5VizFrame.vue'),
  }
  let app
  window.renderFixture = async ({ control, props, items }) => {
    app?.unmount()
    const { default: Component } = await controls[control]()
    let content
    if (control === 'MicroProcessFlow') {
      const { default: Item } = await import('/packages/ui5-vue/src/Ui5MicroProcessFlowItem.vue')
      content = () => items.map(item => h(Item, item))
    }
    if (control === 'SimpleForm') {
      const [Title, Label, Field] = await Promise.all([
        import('/packages/ui5-vue/src/Ui5Title.vue'),
        import('/packages/ui5-vue/src/Ui5Label.vue'),
        props.editable ? import('/packages/ui5-vue/src/Ui5Input.vue') : import('/packages/ui5-vue/src/Ui5Text.vue'),
      ]).then(modules => modules.map(module => module.default))
      content = () => [['Contact', 'Name', 'Lina Keller'], ['Delivery', 'City', 'Zurich']].flatMap(([title, label, value]) => [
        h(Title, { text: title }), h(Label, { text: label }), h(Field, props.editable ? { value } : { text: value }),
      ])
    }
    if (control === 'CodeEditor') {
      await new Promise((resolve, reject) => {
        app = createApp({ render: () => h(Component, { id: 'fixture', ...props, onReady: resolve }) })
        app.config.errorHandler = reject
        app.mount('#mount')
      }).then(editor => {
        editor.resize(true)
        editor.renderer.updateFull(true)
      })
    } else {
      app = createApp({ render: () => h(Component, { id: 'fixture', ...props, ...(control === 'Timeline' ? { data: items } : {}) }, content) })
      app.mount('#mount')
    }
  }
`

const includesCodeEditor = scenarios.some(scenario => scenario.control === 'CodeEditor')
const extraLibraries = [
  scenarios.some(scenario => ['MicroProcessFlow', 'Timeline', 'ProcessFlow', 'NetworkGraph'].includes(scenario.control)) && 'sap.suite.ui.commons',
  scenarios.some(scenario => scenario.control === 'BarcodeScannerButton') && 'sap.ndc',
  scenarios.some(scenario => scenario.control === 'RichTextEditor') && 'sap.ui.richtexteditor',
  scenarios.some(scenario => scenario.control === 'GanttChartWithTable') && 'sap.gantt',
  scenarios.some(scenario => scenario.control === 'VizFrame') && 'sap.viz',
].filter(Boolean)
const sapFixture = `
  sap.ui.require(['sap/m/ObjectNumber', 'sap/m/NumericInput', 'sap/ui/layout/form/SimpleForm', 'sap/ui/core/Title', 'sap/m/Label', 'sap/m/Input', 'sap/m/Text'${includesCodeEditor ? ', \'sap/ui/codeeditor/CodeEditor\'' : ''}],
    (ObjectNumber, NumericInput, SimpleForm, Title, Label, Input, Text, CodeEditor) => {
      let fixture
      const load = paths => new Promise((resolve, reject) => sap.ui.require(paths, (...modules) => resolve(modules), reject))
      window.renderFixture = async ({ control, props, items }) => {
        fixture?.destroy()
        let Component = { ObjectNumber, NumericInput, SimpleForm, CodeEditor }[control]
        const settings = { ...props }
        if (control === 'MicroProcessFlow') {
          const [Flow, Item] = await load(['sap/suite/ui/commons/MicroProcessFlow', 'sap/suite/ui/commons/MicroProcessFlowItem'])
          Component = Flow
          settings.content = items.map(item => new Item(item))
        }
        if (control === 'BarcodeScannerButton')
          [Component] = await load(['sap/ndc/BarcodeScannerButton'])
        if (control === 'Timeline') {
          const [Timeline, Item] = await load(['sap/suite/ui/commons/Timeline', 'sap/suite/ui/commons/TimelineItem'])
          Component = Timeline
          settings.content = items.map(item => new Item(item))
        }
        if (control === 'RichTextEditor')
          [Component] = await load(['sap/ui/richtexteditor/RichTextEditor'])
        if (control === 'NetworkGraph') {
          const [Graph, Node, Line] = await load(['sap/suite/ui/commons/networkgraph/Graph', 'sap/suite/ui/commons/networkgraph/Node', 'sap/suite/ui/commons/networkgraph/Line'])
          Component = Graph
          settings.nodes = props.nodes.map(node => new Node(node))
          settings.lines = props.lines.map(line => new Line(line))
        }
        if (control === 'VizFrame') {
          const [VizFrame, Dataset, Feed, JSONModel] = await load(['sap/viz/ui5/controls/VizFrame', 'sap/viz/ui5/data/FlattenedDataset', 'sap/viz/ui5/controls/common/feeds/FeedItem', 'sap/ui/model/json/JSONModel'])
          Component = VizFrame
          const { dimensions, measures, data } = props.dataset
          settings.dataset = new Dataset({ dimensions, measures, data: { path: '/' } })
          settings.dataset.setModel(new JSONModel(data))
          settings.feeds = props.feeds.map(feed => new Feed(feed))
        }
        if (control === 'GanttChartWithTable') {
          const [Gantt, Table, Column, RowSettings, Rectangle, ProportionZoomStrategy, TimeHorizon, JSONModel] = await load([
            'sap/gantt/simple/GanttChartWithTable', 'sap/ui/table/Table', 'sap/ui/table/Column',
            'sap/gantt/simple/GanttRowSettings', 'sap/gantt/simple/BaseRectangle',
            'sap/gantt/axistime/ProportionZoomStrategy', 'sap/gantt/config/TimeHorizon', 'sap/ui/model/json/JSONModel',
          ])
          Component = Gantt
          const table = new Table({
            visibleRowCount: 2,
            selectionMode: 'None',
            columns: [new Column({ label: new Label({ text: 'Tasks' }), template: new Text({ text: '{title}' }) })],
            rowSettingsTemplate: new RowSettings({
              rowId: '{id}',
              shapes1: {
                path: 'shapes',
                template: new Rectangle({ shapeId: '{id}', title: '{title}', time: '{startTime}', endTime: '{endTime}', height: 20 }),
              },
            }),
            rows: { path: '/rows' },
          })
          const rows = props.rows.map(row => ({
            ...row,
            shapes: row.shapes.map(shape => ({ ...shape, startTime: new Date(shape.startTime), endTime: new Date(shape.endTime) })),
          }))
          table.setModel(new JSONModel({ rows }))
          const timestamps = { startTime: props.startTime.replaceAll('-', '') + '000000', endTime: props.endTime.replaceAll('-', '') + '000000' }
          delete settings.rows
          delete settings.startTime
          delete settings.endTime
          settings.table = table
          settings.axisTimeStrategy = new ProportionZoomStrategy({
            totalHorizon: new TimeHorizon(timestamps),
            visibleHorizon: new TimeHorizon(timestamps),
          })
        }
        if (control === 'ProcessFlow') {
          const [Flow, Node, Lane] = await load(['sap/suite/ui/commons/ProcessFlow', 'sap/suite/ui/commons/ProcessFlowNode', 'sap/suite/ui/commons/ProcessFlowLaneHeader'])
          Component = Flow
          delete settings.width
          document.getElementById('mount').style.width = props.width
          settings.lanes = props.lanes.map(lane => new Lane(lane))
          settings.nodes = props.nodes.map(node => new Node(node))
        } else {
          document.getElementById('mount').style.width = ''
        }
        if (control === 'SimpleForm') {
          settings.content = [['Contact', 'Name', 'Lina Keller'], ['Delivery', 'City', 'Zurich']].flatMap(([title, label, value]) => [
            new Title({ text: title }), new Label({ text: label }), props.editable ? new Input({ value }) : new Text({ text: value }),
          ])
        }
        if (control === 'CodeEditor' || control === 'RichTextEditor')
          delete settings.value
        fixture = new Component('fixture', settings)
        if (control === 'CodeEditor' || control === 'RichTextEditor')
          fixture.setValue(props.value)
        const readyEvent = { RichTextEditor: 'ready', NetworkGraph: 'graphReady', VizFrame: 'renderComplete' }[control]
        const ready = readyEvent ? new Promise(resolve => fixture.attachEventOnce(readyEvent, resolve)) : undefined
        fixture.placeAt('mount')
        if (control === 'GanttChartWithTable') {
          fixture.rebindTableRows({ path: '/rows' })
          fixture.setModel(settings.table.getModel())
        }
        sap.ui.getCore().applyChanges()
        if (ready)
          await ready
        if (control === 'CodeEditor') {
          await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
          const editor = fixture.getAceEditor()
          if (editor.getValue() !== props.value)
            throw new Error('Reference CodeEditor value mismatch: ' + JSON.stringify({ property: fixture.getValue(), rendered: editor.getValue(), expected: props.value }))
          editor.resize(true)
          editor.renderer.updateFull(true)
        }
      }
    })
`

function fixturePage(engine, density) {
  const compact = density === 'compact' ? 'sapUiSizeCompact' : ''
  const libraries = behaviorOnly ? 'sap.m' : ['sap.m', 'sap.ui.layout', ...(includesCodeEditor ? ['sap.ui.codeeditor'] : []), ...extraLibraries].join(',')
  const script = engine === 'sap'
    ? `<script id="sap-ui-bootstrap" src="${ui5CdnOrigin}/1.154.0/resources/sap-ui-core.js" data-sap-ui-libs="${libraries}" data-sap-ui-theme="sap_horizon" data-sap-ui-language="en" data-sap-ui-compat-version="edge" data-sap-ui-async="false"></script><script>${behaviorOnly ? sapBehaviorFixture : sapFixture}</script>`
    : '<script type="module" src="/ui5-pixel-fixture.js"></script>'
  return `<!doctype html><html lang="en" class="${compact}"><meta charset="utf-8"><style>html,body{margin:0}#mount{position:absolute;top:24px;left:24px;display:inline-block}</style><body class="sapUiBody ${compact}"><div id="mount"></div>${script}</body></html>`
}

const server = await createServer({
  server: { host: '127.0.0.1', port: 0, hmr: false },
  optimizeDeps: { noDiscovery: true, include: ['vue', 'ace-builds'] },
  plugins: [{
    name: 'ui5-sapui5-154-pixel-fixtures',
    resolveId(id) {
      return id === '/ui5-pixel-fixture.js' ? id : undefined
    },
    load(id) {
      return id === '/ui5-pixel-fixture.js' ? (behaviorOnly ? vueBehaviorFixture : vueFixture) : undefined
    },
    configureServer(server) {
      server.middlewares.use((request, response, next) => {
        const url = new URL(request.url, 'http://localhost')
        if (url.pathname !== '/ui5-pixel-fixture.html') {
          next()
          return
        }
        response.setHeader('content-type', 'text/html; charset=utf-8')
        response.end(fixturePage(url.searchParams.get('engine'), url.searchParams.get('density')))
      })
    },
  }],
})

const tempRoot = await mkdtemp(join(tmpdir(), 'ui5-sapui5-154-pixels-'))
const portFile = join(tempRoot, 'DevToolsActivePort')
let browser
let client
const failures = []
const browserErrors = []

async function waitFor(callback, description, timeout = 90000) {
  const deadline = Date.now() + timeout
  do {
    const result = await callback().catch(() => null)
    if (result)
      return result
    await delay(100)
  } while (Date.now() < deadline)
  throw new Error(`Timed out waiting for ${description}`)
}

async function evaluate(expression) {
  const { result, exceptionDetails } = await client.Runtime.evaluate({ expression, awaitPromise: true, returnByValue: true, timeout: 30000 })
  if (exceptionDetails)
    throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
  return result.value
}

async function capture(origin, engine, density, scenario) {
  const url = `${origin}/ui5-pixel-fixture.html?engine=${engine}&density=${density}&scenario=${scenario.name}`
  if (await evaluate('location.href') !== url) {
    await client.Page.navigate({ url })
    await waitFor(() => evaluate(`location.href === ${JSON.stringify(url)} && typeof window.renderFixture === 'function'`), `${engine} fixture`)
  }
  if (engine === 'sap')
    await waitFor(() => evaluate('sap.ui.version === "1.154.0" && sap.ui.getCore().isThemeApplied()'), 'SAPUI5 1.154.0 theme')
  if (scenario.control === 'VizFrame')
    await evaluate(`Promise.all([document.fonts.load('12px "72"'), document.fonts.load('bold 16px "72"')])`)
  await evaluate(`window.renderFixture(${JSON.stringify(scenario)})`)
  await waitFor(() => evaluate('Boolean(document.getElementById("fixture"))'), `${engine} ${scenario.name} control`)
  if (engine === 'sap' && scenario.control === 'GanttChartWithTable') {
    await waitFor(() => evaluate('document.getElementById("fixture")?.textContent?.includes("Intake")'), 'native Gantt table rows', 8000)
  }
  // VizFrame continues to lay out its SVG after renderComplete.
  if (engine === 'sap' && scenario.control === 'VizFrame')
    await delay(1100)
  if (engine === 'sap' && scenario.control === 'RichTextEditor') {
    await waitFor(() => evaluate(`(() => {
      const editor = document.querySelector('#fixture .tox-tinymce');
      return editor && getComputedStyle(editor).visibility === 'visible' && editor.querySelector('iframe')?.contentDocument?.body?.textContent?.includes('Delivery');
    })()`), 'native rich text editor skin and content')
    await evaluate(`Promise.all(document.querySelector('#fixture .tox-editor-header').getAnimations().map(animation => animation.finished.catch(() => {})))`)
  }
  if (scenario.control === 'CodeEditor') {
    try {
      await waitFor(() => evaluate('Boolean(document.querySelector("#fixture .ace_line span"))'), `${engine} code editor syntax`, 10000)
      await evaluate('Promise.allSettled(document.getElementById("fixture").getAnimations({ subtree: true }).filter(animation => Number.isFinite(animation.effect?.getComputedTiming().endTime)).map(animation => animation.finished))')
    }
    catch (error) {
      const editorState = await evaluate(`(() => {
        const element = document.querySelector('#fixture-editor');
        const editor = element?.env?.editor;
        return { value: editor?.getValue(), mode: editor?.session?.$mode?.$id, bounds: element?.getBoundingClientRect(), textLayer: element?.querySelector('.ace_text-layer')?.outerHTML.slice(0, 400) };
      })()`)
      throw new Error(`${error.message}: ${JSON.stringify(editorState)}`, { cause: error })
    }
  }
  await evaluate('document.fonts.ready.then(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))')
  const bounds = await evaluate(`(() => {
    const element = document.getElementById('fixture');
    const {x, y, width, height} = element.getBoundingClientRect();
    return {x, y, width, height, text: element.textContent, value: element.querySelector('input')?.value, html: element.outerHTML.slice(0, 900)};
  })()`)
  if (process.env.UI5_PIXEL_LAYOUT_DIR) {
    const layout = await evaluate(`(() => {
      const root = document.getElementById('fixture');
      const { x, y } = root.getBoundingClientRect();
      const properties = ['display', 'position', 'boxSizing', 'margin', 'padding', 'border', 'borderRadius', 'fontFamily', 'fontSize', 'fontWeight', 'lineHeight', 'color', 'backgroundColor', 'boxShadow', 'overflow', 'transform', 'fill', 'stroke'];
      return [root, ...root.querySelectorAll('*')].map(element => {
        const bounds = element.getBoundingClientRect();
        const style = getComputedStyle(element);
        return { tag: element.localName, className: element.getAttribute('class'), icon: element.getAttribute('data-sap-ui-icon-content'), svg: element instanceof SVGElement ? element.outerHTML.slice(0, 440) : undefined, x: bounds.x - x, y: bounds.y - y, width: bounds.width, height: bounds.height, style: Object.fromEntries(properties.map(key => [key, style[key]])) };
      });
    })()`)
    await mkdir(process.env.UI5_PIXEL_LAYOUT_DIR, { recursive: true })
    await writeFile(join(process.env.UI5_PIXEL_LAYOUT_DIR, `${density}-${scenario.name}-${engine}.json`), JSON.stringify(layout, null, 2))
  }
  const { x, y, width, height } = bounds
  const image = await client.Page.captureScreenshot({ format: 'png', clip: { x, y, width: Math.ceil(width), height: Math.ceil(height), scale: 1 } })
  return { ...bounds, image: PNG.sync.read(Buffer.from(image.data, 'base64')) }
}

try {
  await server.listen()
  const origin = `http://127.0.0.1:${server.httpServer.address().port}`
  browser = spawn(browserPath, [
    '--headless=new',
    '--remote-debugging-port=0',
    '--remote-debugging-address=127.0.0.1',
    `--user-data-dir=${tempRoot}`,
    '--disable-extensions',
    '--no-first-run',
    '--no-default-browser-check',
    '--force-device-scale-factor=1',
    '--lang=en-US',
    'about:blank',
  ], { stdio: 'ignore' })
  const port = await waitFor(async () => Number((await readFile(portFile, 'utf8')).split('\n')[0]), 'browser debugging port')
  client = await waitFor(async () => {
    const target = (await CDP.List({ port })).find(target => target.type === 'page')
    return target ? CDP({ port, target: target.id }) : undefined
  }, 'browser tab connection')
  await client.Page.enable()
  await client.Runtime.enable()
  client.Runtime.exceptionThrown(({ exceptionDetails }) => browserErrors.push(exceptionDetails.exception?.description ?? exceptionDetails.text))
  client.Runtime.consoleAPICalled(({ type, args }) => {
    if (type === 'error')
      browserErrors.push(args.map(arg => arg.value ?? arg.description).join(' '))
  })
  await client.Emulation.setTimezoneOverride({ timezoneId: 'UTC' })
  await client.Emulation.setDeviceMetricsOverride({ width: 800, height: 540, deviceScaleFactor: 1, mobile: false })

  if (behaviorOnly) {
    const results = []
    for (const engine of ['sap', 'vue']) {
      const url = `${origin}/ui5-pixel-fixture.html?engine=${engine}&density=cozy`
      await client.Page.navigate({ url })
      await waitFor(() => evaluate(`location.href === ${JSON.stringify(url)} && typeof renderBehaviorFixture === 'function'`), `${engine} behavior fixture`)
      await evaluate(`void renderBehaviorFixture().then(value => { window.fixtureResult = { value } }, error => { window.fixtureResult = { error: String(error?.stack ?? error) } })`)
      const result = await waitFor(() => evaluate('window.fixtureResult'), `${engine} behavior results`, 120000).catch((error) => {
        throw new Error(`${error.message}\n${browserErrors.slice(-10).join('\n')}`, { cause: error })
      })
      if (result.error)
        throw new Error(`${engine} fixture: ${result.error}`)
      results.push(result.value)
    }
    const [expected, actual] = results
    for (const key of ['timeline', 'microProcessFlow', 'processFlow', 'networkGraph', 'gantt', 'barcode', 'richText', 'vizFrame']) {
      if (expected[key] === undefined || !isDeepStrictEqual(expected[key], actual[key])) {
        failures.push(key)
        process.stderr.write(`FAIL ${key}: SAP ${JSON.stringify(expected[key])} / Vue ${JSON.stringify(actual[key])}\n`)
      }
      else {
        process.stdout.write(`PASS ${key}: SAPUI5 1.154.0 behavior fixture\n`)
      }
    }
  }

  for (const density of behaviorOnly ? [] : ['cozy', 'compact']) {
    const references = []
    for (const scenario of scenarios)
      references.push(await capture(origin, 'sap', density, scenario))
    for (const [index, scenario] of scenarios.entries()) {
      const reference = references[index]
      const actual = await capture(origin, 'vue', density, scenario)
      const { width, height } = reference.image
      const diff = width === actual.image.width && height === actual.image.height ? new PNG({ width, height }) : null
      const changed = diff ? pixelmatch(reference.image.data, actual.image.data, diff.data, width, height, { threshold: 0, includeAA: true }) : -1
      const name = `${density}/${scenario.name}`
      if (changed === 0) {
        process.stdout.write(`PASS ${name}: ${width}x${height}, zero differing pixels\n`)
        continue
      }
      const captureDirectory = process.env.UI5_PIXEL_CAPTURE_DIR
      if (captureDirectory) {
        await mkdir(captureDirectory, { recursive: true })
        const file = suffix => join(captureDirectory, `${density}-${scenario.name}-${suffix}.png`)
        await writeFile(file('sap'), PNG.sync.write(reference.image))
        await writeFile(file('vue'), PNG.sync.write(actual.image))
        if (diff)
          await writeFile(file('diff'), PNG.sync.write(diff))
      }
      const details = result => `${result.width}x${result.height} ${JSON.stringify(result.value ?? result.text)} ${result.html}`
      failures.push(name)
      process.stderr.write(`FAIL ${name}: differing pixels=${changed}\n  SAP ${details(reference)}\n  Vue ${details(actual)}\n`)
    }
  }
  if (failures.length)
    throw new Error(`${failures.length} ${behaviorOnly ? 'behavior' : 'pixel'} comparisons failed.`)
}
finally {
  if (client) {
    await client.Browser.close().catch(() => {})
    await client.close()
  }
  if (browser && browser.exitCode === null && browser.signalCode === null) {
    const exit = once(browser, 'exit')
    browser.kill()
    await Promise.race([exit, delay(3000)])
  }
  await server.close()
  await rm(tempRoot, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
}
