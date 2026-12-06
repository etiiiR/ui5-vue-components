import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { execFile, spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import { mkdir, mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { extname, join, resolve, sep } from 'node:path'
import process from 'node:process'
import { setTimeout as delay } from 'node:timers/promises'
import { promisify } from 'node:util'
import { createServer } from 'vite'

const require = createRequire(import.meta.url)
const CDP = require('chrome-remote-interface')

const exec = promisify(execFile)
const root = resolve(import.meta.dirname, '..')
const runtimes = {
  '1.52.48': 'ZILHR7iiJ7iD0mRqWL/2Hi/PnR8mGOzYrc4wZl6XvMqfMntGgkEwOI3CpTQiP3IwweVJOGxPS7Avf317a3NQVw==',
  '1.54.0': 'kORTKvTgsb5XKSHf4hExLckmDR3Uzoyk+IxQkUgyjnfV5LRmkG15JejZl0YmW/a8bIoZ8H5VuWZvRGzDxAo8ww==',
  '1.153.0': 'kJQLIqfDCURHSNpUTJBgDEVCuH31FmXyc8xDvV/JwATQgyJGKMp3t1KIeUyLaOfSh5ux+iA7vHznSPZ0DVsNsA==',
}
const scenarios = [
  { runtime: '1.52.48', adapterRequests: 1 },
  { runtime: '1.54.0', adapterRequests: 0 },
  { runtime: '1.153.0', adapterRequests: 0 },
  // The public OpenUI5 releases jump from 1.52 to 1.54. Override only the reported version.
  { runtime: '1.54.0', versionOverride: '1.53.0', adapterRequests: 0 },
]
const products = [{ ID: 1, Name: 'First product' }, { ID: 2, Name: 'Second product' }]

const entityType = `<EntityType Name="Product">
  <Key><PropertyRef Name="ID"/></Key>
  <Property Name="ID" Type="Edm.Int32" Nullable="false"/>
  <Property Name="Name" Type="Edm.String"/>
</EntityType>`
const entitySet = '<EntitySet Name="Products" EntityType="Testing.Product"/>'
const metadata = {
  v2: `<?xml version="1.0" encoding="utf-8"?>
<edmx:Edmx Version="1.0" xmlns:edmx="http://schemas.microsoft.com/ado/2007/06/edmx">
  <edmx:DataServices xmlns:m="http://schemas.microsoft.com/ado/2007/08/dataservices/metadata" m:DataServiceVersion="2.0">
    <Schema Namespace="Testing" xmlns="http://schemas.microsoft.com/ado/2008/09/edm">
      ${entityType}
      <EntityContainer Name="Service" m:IsDefaultEntityContainer="true">${entitySet}</EntityContainer>
    </Schema>
  </edmx:DataServices>
</edmx:Edmx>`,
  v4: `<?xml version="1.0" encoding="utf-8"?>
<edmx:Edmx Version="4.0" xmlns:edmx="http://docs.oasis-open.org/odata/ns/edmx">
  <edmx:DataServices>
    <Schema Namespace="Testing" xmlns="http://docs.oasis-open.org/odata/ns/edm">
      ${entityType}
      <EntityContainer Name="Service">${entitySet}</EntityContainer>
    </Schema>
  </edmx:DataServices>
</edmx:Edmx>`,
}

async function downloadRuntime(temporary, version, integrity) {
  const response = await fetch(`https://registry.npmjs.org/@openui5/sap.ui.core/-/sap.ui.core-${version}.tgz`, {
    signal: AbortSignal.timeout(30_000),
  })
  assert.ok(response.ok, `OpenUI5 ${version} download returned HTTP ${response.status}`)
  const bytes = Buffer.from(await response.arrayBuffer())
  assert.equal(createHash('sha512').update(bytes).digest('base64'), integrity, `OpenUI5 ${version} archive integrity`)
  const archive = join(temporary, `${version}.tgz`)
  const directory = join(temporary, version)
  await writeFile(archive, bytes)
  await mkdir(directory)
  await exec('tar', ['-xf', archive, '-C', directory, '--strip-components=2', 'package/src'])
}

function send(response, type, body) {
  response.setHeader('Content-Type', type)
  response.end(body)
}

function serveOData(response, url, match, requests) {
  const [, protocol, control, resource] = match
  const v2 = protocol === 'v2'
  const base = `/services/${protocol}/${control}`
  requests.push({ protocol, control, resource })
  response.setHeader(v2 ? 'DataServiceVersion' : 'OData-Version', v2 ? '2.0' : '4.0')
  if (resource === '$metadata') {
    send(response, 'application/xml', metadata[protocol])
    return
  }
  if (resource === 'Products/$count') {
    send(response, 'text/plain', String(products.length))
    return
  }
  if (resource !== 'Products') {
    response.writeHead(404).end()
    return
  }

  const start = Number(url.searchParams.get('$skip') ?? 0)
  const limit = Number(url.searchParams.get('$top') ?? products.length)
  const page = products.slice(start, start + limit)
  const body = v2
    ? { d: { __count: String(products.length), results: page.map(row => ({ ...row, __metadata: { uri: `${base}/Products(${row.ID})`, type: 'Testing.Product' } })) } }
    : { '@odata.context': `${base}/$metadata#Products`, '@odata.count': products.length, 'value': page }
  send(response, 'application/json', JSON.stringify(body))
}

function fixtureServer(temporary, requests) {
  return {
    name: 'native-ui5-odata-fixtures',
    configureServer({ middlewares }) {
      middlewares.use((request, response, next) => {
        const url = new URL(request.url, 'http://localhost')
        const runtime = /^\/ui5\/([^/]+)\/(.+)$/.exec(url.pathname)
        if (runtime) {
          const [, version, resource] = runtime
          const directory = join(temporary, version)
          const file = resolve(directory, resource)
          if (!Object.hasOwn(runtimes, version) || !file.startsWith(directory + sep)) {
            response.writeHead(404).end()
            return
          }
          const type = { '.js': 'application/javascript', '.json': 'application/json', '.css': 'text/css' }[extname(file)]
          void readFile(file).then(
            body => send(response, type ?? 'application/octet-stream', body),
            () => response.writeHead(404).end(),
          )
          return
        }
        const service = /^\/services\/(v2|v4)\/(grid|list)\/(.*)$/.exec(url.pathname)
        if (service) {
          serveOData(response, url, service, requests)
          return
        }
        if (url.pathname === '/native-odata-browser.html') {
          const version = url.searchParams.get('runtime')
          if (!Object.hasOwn(runtimes, version)) {
            response.writeHead(404).end()
            return
          }
          send(response, 'text/html', `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>Native UI5 OData compatibility</title>
  <script id="sap-ui-bootstrap" src="/ui5/${version}/sap-ui-core.js"
    data-sap-ui-theme="sap_belize" data-sap-ui-language="en"
    data-sap-ui-preload="off" data-sap-ui-compatVersion="edge"></script>
</head>
<body>
  <script type="module" src="/test/fixtures/native-odata-browser.mjs"></script>
</body>
</html>`)
          return
        }
        next()
      })
    },
  }
}

async function waitFor(check, label) {
  const deadline = Date.now() + 20_000
  while (Date.now() < deadline) {
    const value = await check()
    if (value)
      return value
    await delay(75)
  }
  throw new Error(`Timed out waiting for ${label}`)
}

async function evaluate(client, expression) {
  const { result, exceptionDetails } = await client.Runtime.evaluate({ expression, awaitPromise: true, returnByValue: true })
  if (exceptionDetails)
    throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text)
  return result.value
}

async function runScenarios(client, address, adapter, requests) {
  await client.Page.enable()
  await client.Runtime.enable()
  await client.Network.enable()
  await client.Network.setCacheDisabled({ cacheDisabled: true })

  const errors = []
  const adapterRequests = []
  client.Runtime.exceptionThrown(event => errors.push(event.exceptionDetails.exception?.description ?? event.exceptionDetails.text))
  client.Network.requestWillBeSent(({ request }) => {
    if (new URL(request.url).pathname === `/dist/${adapter}`)
      adapterRequests.push(request.url)
  })

  for (const { runtime, versionOverride, adapterRequests: expectedRequests } of scenarios) {
    const label = versionOverride ? `${runtime} reporting ${versionOverride}` : runtime
    const page = new URL('/native-odata-browser.html', address)
    page.searchParams.set('runtime', runtime)
    if (versionOverride)
      page.searchParams.set('versionOverride', versionOverride)

    const errorStart = errors.length
    const adapterStart = adapterRequests.length
    const serviceStart = requests.length
    try {
      const { errorText } = await client.Page.navigate({ url: page.href })
      assert.equal(errorText, undefined)
      await waitFor(
        () => evaluate(client, `(() => {
          if (location.href !== ${JSON.stringify(page.href)}) return false
          if (window.nativeODataTestError) throw new Error(window.nativeODataTestError)
          return Boolean(window.nativeODataTest)
        })()`),
        `OpenUI5 ${label} and the component package`,
      )
      assert.equal(adapterRequests.length - adapterStart, 0, `${label} adapter requests before binding`)
      const version = await evaluate(client, `(() => {
        const test = window.nativeODataTest
        test.bind(${JSON.stringify(versionOverride)})
        return { runtime: test.runtimeVersion, atBind: test.versionAtBind, classes: test.classes }
      })()`)
      assert.deepEqual(version, {
        runtime,
        atBind: versionOverride ?? runtime,
        classes: ['sap.ui.model.odata.v2.ODataModel', 'sap.ui.model.odata.v4.ODataModel'],
      })

      const bindings = await waitFor(
        () => evaluate(client, `(() => {
          const bindings = window.nativeODataTest.read()
          return bindings.length === 4 && bindings.every(binding => binding.rows.length > 0) ? bindings : null
        })()`),
        `native V2 and V4 list and grid rows on ${label}`,
      )
      const serviceCalls = requests.slice(serviceStart)
      for (const { protocol, control, rows } of bindings) {
        assert.deepEqual(rows, products.map(product => product.Name), `${label} ${protocol} ${control} rows`)
        for (const resource of ['$metadata', 'Products']) {
          assert.ok(
            serviceCalls.some(call => call.protocol === protocol && call.control === control && call.resource === resource),
            `${label} ${protocol} ${control} requested ${resource}`,
          )
        }
      }
      assert.equal(adapterRequests.length - adapterStart, expectedRequests, `${label} adapter requests after binding`)
      assert.deepEqual(errors.slice(errorStart), [], `${label} browser runtime errors`)
      console.log(`OpenUI5 ${label}: V2 and V4 list and grid rows loaded, ${expectedRequests} adapter request(s)`)
    }
    catch (error) {
      const state = await evaluate(client, 'window.nativeODataTest?.read()').catch(() => undefined)
      console.error(`OpenUI5 ${label} diagnostics:`, { state, errors: errors.slice(errorStart), requests: requests.slice(serviceStart) })
      throw error
    }
  }
}

const assets = await readdir(join(root, 'dist')).catch(() => [])
const adapters = assets.filter(name => /^legacyUi5ODataListAdapter-.*\.js$/.test(name))
assert.ok(assets.includes('index.js'), 'Run pnpm build before the native OData browser test')
assert.equal(adapters.length, 1, 'The package must emit a separate legacy OData adapter chunk')

const temporary = await mkdtemp(join(tmpdir(), 'ui5-native-odata-'))
const requests = []
let server
let browser
let browserExit
let client
try {
  await Promise.all(Object.entries(runtimes).map(([version, integrity]) => downloadRuntime(temporary, version, integrity)))
  server = await createServer({
    root,
    configFile: false,
    cacheDir: join(temporary, 'vite-cache'),
    publicDir: false,
    server: { host: '127.0.0.1', port: 0, hmr: false },
    optimizeDeps: {
      entries: ['test/fixtures/native-odata-browser.mjs'],
    },
    plugins: [fixtureServer(temporary, requests)],
  })
  await server.listen()
  const { port } = server.httpServer.address()
  const profile = join(temporary, 'chrome-profile')
  const chrome = process.env.UI5_BROWSER_PATH ?? (process.platform === 'darwin'
    ? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
    : 'google-chrome')
  browser = spawn(chrome, [
    '--headless=new',
    '--remote-debugging-port=0',
    '--remote-debugging-address=127.0.0.1',
    `--user-data-dir=${profile}`,
    '--no-first-run',
    '--disable-background-networking',
    'about:blank',
  ], { stdio: ['ignore', 'ignore', 'pipe'] })
  let browserLog = ''
  browser.stderr.on('data', (chunk) => {
    browserLog = (browserLog + chunk).slice(-4000)
  })
  browserExit = new Promise((resolve) => {
    browser.once('exit', resolve)
    browser.once('error', resolve)
  })
  await once(browser, 'spawn')
  const debugPort = await waitFor(async () => {
    if (browser.exitCode !== null || browser.signalCode !== null)
      throw new Error(`Chrome exited before startup:\n${browserLog}`)
    const activePort = await readFile(join(profile, 'DevToolsActivePort'), 'utf8').catch(() => '')
    return Number(activePort.split('\n')[0])
  }, 'Chrome remote debugging')
  const target = await waitFor(
    async () => (await CDP.List({ port: debugPort })).find(page => page.type === 'page'),
    'the initial Chrome tab',
  )
  client = await CDP({ port: debugPort, target: target.id })
  await runScenarios(client, `http://127.0.0.1:${port}`, adapters[0], requests)
}
finally {
  await client?.close()
  browser?.kill()
  await browserExit
  await server?.close()
  await rm(temporary, { recursive: true, force: true, maxRetries: 3 })
}
