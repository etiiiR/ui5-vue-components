/* eslint unused-imports/no-unused-vars: off -- Repository script config misclassifies runtime-used bindings. */
// Package consumer smoke test for every exported control: the built `@ui5-vue/components`
// package is type-checked from an isolated consumer, and each `Ui5*` component is mounted from
// `dist/index.js` in jsdom. Run after `pnpm build:components` (or via `pnpm test:package`).
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { pathToFileURL } from 'node:url'
import { promisify } from 'node:util'
import { JSDOM } from 'jsdom'

const root = path.resolve(import.meta.dirname, '..')
const temporary = await mkdtemp(path.join(tmpdir(), 'ui5-all-consumer-'))
const dom = new JSDOM('<div id="app"></div>', { url: 'http://localhost', pretendToBeVisual: true })
// The browser constructors Node lacks (`instanceof HTMLSpanElement`, `DOMParser` for OData metadata, ...).
const domConstructors = Object.getOwnPropertyNames(dom.window).filter(name => /^[A-Z]/.test(name) && typeof dom.window[name] === 'function' && !(name in globalThis))
const globals = [...new Set([...domConstructors, 'window', 'document', 'Element', 'HTMLElement', 'SVGElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent', 'FocusEvent', 'PointerEvent', 'MutationObserver', 'ResizeObserver', 'navigator', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame', 'matchMedia', 'CSS'])]
const previous = new Map(['fetch', ...globals].map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]))
dom.window.ResizeObserver ??= class { observe() {} unobserve() {} disconnect() {} }
dom.window.matchMedia ??= () => ({ matches: false, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} })
const failures = []
let fixtureScope
let fixtureMetadata

/**
 * Minimal props for the controls that cannot render without data, built only from the package's
 * public API: an OData V4 model answered by a local fetch with the CAP planning metadata, a card
 * manifest, an empty p13n panel list, and the NavigationList parent the list items inject.
 */
async function createFixtures(library) {
  const { effectScope } = await import('vue')
  const metadataXml = await readFile(path.resolve(root, 'test/fixtures/cap-planning-v4.metadata.xml'), 'utf8')
  const model = library.createODataV4Model({
    serviceUrl: '/planning/',
    fetch: async resource => new URL(String(resource), 'http://localhost').pathname.endsWith('/$metadata')
      ? new Response(metadataXml, { headers: { 'Content-Type': 'application/xml' } })
      : Response.json({ value: [] }),
  })
  const v2 = library.createODataV2Model({ serviceUrl: '/legacy/', useBatch: false })
  fixtureMetadata = model.getMetadata()
  const metadata = { version: 4, model, path: '/Kategorien' }
  const listReport = { model, metadata, title: 'Kategorien' }
  const field = { key: 'Bezeichnung', path: 'Bezeichnung', label: 'Bezeichnung', edmType: 'Edm.String', filterable: true }
  fixtureScope = effectScope()
  const { settings, group, editor } = fixtureScope.run(() => ({
    settings: library.useODataTableSettings([field]),
    group: library.useODataBatchGroup(model),
    editor: library.useODataDraftEditor(model, model.createContext('/Kategorien(KategorieId=1,IsActiveEntity=false)', { KategorieId: 1, Bezeichnung: 'Smoke', IsActiveEntity: false, HasActiveEntity: false }), 'Kategorien'),
  }))
  return {
    Ui5AreaMicroChart: { props: () => ({ chart: { points: [{ x: 1, y: 2 }, { x: 2, y: 5 }] } }) },
    Ui5AnalyticalTable: { props: () => ({ model: v2, entitySet: '' }) },
    Ui5BulletMicroChart: { props: () => ({ actual: { value: 7, color: 'Good' }, targetValue: 10 }) },
    Ui5ColumnMicroChart: { props: () => ({ columns: [{ value: 4 }, { value: -2 }] }) },
    Ui5ComparisonMicroChart: { props: () => ({ data: [{ title: 'A', value: 4 }] }) },
    Ui5DeltaMicroChart: { props: () => ({ value1: 4, value2: 5 }) },
    Ui5HarveyBallMicroChart: { props: () => ({ total: 8, items: [{ fraction: 6 }] }) },
    Ui5InteractiveBarChart: { props: () => ({ bars: [{ label: 'A', value: 4 }] }) },
    Ui5InteractiveDonutChart: { props: () => ({ segments: [{ label: 'A', value: 4 }] }) },
    Ui5InteractiveLineChart: { props: () => ({ points: [{ label: 'A', value: 4 }] }) },
    Ui5LineMicroChart: { props: () => ({ points: [{ x: 1, y: 2 }, { x: 2, y: 5 }] }) },
    Ui5RadialMicroChart: { props: () => ({ percentage: 75 }) },
    Ui5StackedBarMicroChart: { props: () => ({ bars: [{ value: 4 }, { value: 6 }] }) },
    Ui5FioriAnalyticalListPage: { props: () => listReport },
    Ui5FioriListReport: { props: () => listReport },
    Ui5FioriWorklist: { props: () => listReport },
    Ui5MacroTable: { props: () => ({ model, metadata, path: '/Kategorien', rowKey: 'KategorieId' }) },
    Ui5MacroFilterBar: { props: () => ({ fields: [field], settings }) },
    Ui5MetadataTableSettings: { props: () => ({ settings }) },
    Ui5ODataTableVariants: { props: () => ({ settings }) },
    Ui5ODataBatchGroup: { props: () => ({ group }) },
    Ui5ODataDraft: { props: () => ({ editor }) },
    Ui5ODataDraftCreate: { props: () => ({ model, config: { entitySet: 'Kategorien' } }) },
    Ui5IntegrationCard: { props: () => ({ manifest: { 'sap.app': { id: 'smoke.card', type: 'card' }, 'sap.card': { type: 'List', header: { title: 'Smoke' }, content: { item: { title: 'Item' } } } } }) },
    Ui5MdcChart: { props: () => ({ header: 'Chart', delegate: { fetchProperties: () => [], fetchData: () => [] } }) },
    Ui5MdcGeomap: { props: () => ({ header: 'Map', delegate: { fetchProperties: () => [], fetchRows: () => [] } }) },
    Ui5RecurringCalendarAppointment: { props: () => ({ startDate: new Date(2026, 0, 1, 9), endDate: new Date(2026, 0, 1, 10), recurrenceType: 'Daily' }) },
    Ui5SmartChart: { props: () => ({ model: v2, entitySet: '' }) },
    Ui5SmartField: { props: () => ({ property: 'Name' }) },
    Ui5SmartForm: { props: () => ({ groups: [{ key: 'product', elements: [{ fields: ['Name'] }] }] }) },
    Ui5SmartList: { props: () => ({ model: v2, entitySet: 'Products', titlePath: 'Name' }) },
    Ui5SmartMultiInput: { props: () => ({ property: 'Code' }) },
    Ui5SmartTable: { props: () => ({ model: v2, entitySet: '' }) },
    Ui5P13nDialog: { props: () => ({ panels: [] }) },
    Ui5NavigationListGroup: { parent: 'Ui5NavigationList', props: () => ({ text: 'Group' }) },
    Ui5NavigationListItem: { parent: 'Ui5NavigationList', props: () => ({ text: 'Item' }) },
  }
}
try {
  for (const name of globals) {
    if (dom.window[name] !== undefined)
      Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] })
  }
  // No network: controls that load assets (illustration SVGs from the UI5 CDN) get an empty image.
  globalThis.fetch = async resource => String(resource).endsWith('.svg')
    ? new Response('<svg xmlns="http://www.w3.org/2000/svg"/>', { headers: { 'Content-Type': 'image/svg+xml' } })
    : new Response('', { status: 404 })
  const { createApp, h, nextTick } = await import('vue')
  const library = await import(pathToFileURL(path.join(root, 'dist/index.js')).href)
  const componentNames = Object.keys(library).filter(name => /^Ui5[A-Z]/.test(name) && library[name] && typeof library[name] === 'object' && ('setup' in library[name] || 'render' in library[name]))
  assert.ok(componentNames.length > 100, `expected the package to export the control components, found ${componentNames.length}`)

  // 1. Public TypeScript contract: every runtime export is declared by dist/index.d.ts (generated from the sources
  // by build-declarations.mjs), and the declarations fit together (a model from createODataV4Model is accepted by the
  // OData controls, components take their props and expose their API).
  const exportNames = Object.keys(library).sort()
  await mkdir(path.join(temporary, 'node_modules/@ui5-vue'), { recursive: true })
  await symlink(root, path.join(temporary, 'node_modules/@ui5-vue/components'), 'junction')
  await symlink(path.resolve(root, 'node_modules/vue'), path.join(temporary, 'node_modules/vue'), 'junction')
  await writeFile(path.join(temporary, 'consumer.ts'), `import { ${exportNames.join(', ')} } from '@ui5-vue/components'
import type { ODataV4EdmTypeName, Ui5ButtonEventSource, Ui5ButtonPublicApi, Ui5FioriListReportSlotContext, Ui5GridTableEventMap, Ui5GridTableProps, Ui5GridTablePublicApi, Ui5GridTableRowRef, Ui5IntegrationCardProps, Ui5ListEventListeners, Ui5SelectEventListeners, Ui5SmartLinkNavigation, Ui5TableRowModeBase } from '@ui5-vue/components'
import { h, ref } from 'vue'

void [${exportNames.join(', ')}]
const model = createODataV4Model({ serviceUrl: '/service/' })
const metadata = { version: 4 as const, model, path: '/Products' }
const settings = useODataTableSettings([{ key: 'Name', path: 'Name', label: 'Name' }])
h(Ui5MacroTable, { model, metadata, rowKey: 'ID' })
h(Ui5FioriListReport, { model, metadata, title: 'Products' })
h(Ui5MdcChart, { header: 'Chart', delegate: { fetchProperties: () => [], fetchData: () => [] } })
h(Ui5LineMicroChart, { points: [{ x: 1, y: null }, { x: 2, y: 4 }], threshold: 3 })
h(Ui5InteractiveDonutChart, { segments: [{ label: 'Planned', value: 4 }], onSelectionChanged: event => event.selectedSegments[0]?.label })
h(Ui5MdcGeomap, { header: 'Map', delegate: { fetchProperties: () => [], fetchRows: () => [] } })
h(Ui5SmartField, { property: 'Name', editable: false })
h(Ui5SmartChart, { model: createODataV2Model({ serviceUrl: '/legacy/' }), entitySet: 'Sales', dimensions: ['Region'], measures: ['Revenue'] })
h(Ui5AnalyticalTable, { model: createODataV2Model({ serviceUrl: '/legacy/' }), entitySet: 'Sales', columns: [new Ui5AnalyticalColumn({ leadingProperty: 'Revenue', summed: true })] })
h(Ui5GridTable, { binding: model.bindList('/Products'), plugins: [new Ui5ODataV4Aggregation({ aggregation: { groupLevels: ['Name'], aggregate: { Total: { with: 'sum', grandTotal: true } } } })] })
h(Ui5SmartForm, { groups: [{ key: 'product', elements: [{ fields: ['Name'] }] }] })
h(Ui5SmartList, { model: createODataV2Model({ serviceUrl: '/legacy/' }), entitySet: 'Products', titlePath: 'Name' })
h(Ui5SmartMultiInput, { property: 'Tags/Code', initialTokens: [{ key: 'PK', text: 'Packaging', value: 'PK' }] })
h(Ui5SmartTable, { model: createODataV2Model({ serviceUrl: '/legacy/' }), entitySet: 'Products', onBeforeRebindTable: (event: Parameters<NonNullable<InstanceType<typeof Ui5SmartTable>['$props']['onBeforeRebindTable']>>[0]) => event.bindingParams.sorter.push({ path: 'Name' }) })
h(Ui5GridTable, {
  plugins: [new Ui5ODataV4Hierarchy({ model, path: '/Products', hierarchyQualifier: 'Inventory' })],
  clipboardPlugins: { cellSelector: new Ui5CellSelector(), copyProvider: new Ui5CopyProvider() },
})
h(Ui5ODataTableVariants, { settings })
h(Ui5Button, { text: 'Save', type: 'Emphasized', onPress: event => event.getSource() })
const button = ref<InstanceType<typeof Ui5Button>>()
const text: string | undefined = button.value?.getText()
const listener: Ui5SelectEventListeners['onUpdate:modelValue'] = (key: string) => key
const gridProps: Ui5GridTableProps = { rows: [{ id: 1 }] }
const api: Ui5ButtonPublicApi | undefined = button.value
// @ts-expect-error unknown prop values are rejected
h(Ui5Button, { type: 'NoSuchType' })
void [text, listener, gridProps, api]
// The derived convenience types resolve to the component shapes (an accidental never would accept nothing).
const summary: Ui5FioriListReportSlotContext['filterSummary'] = ''
const rowIndex: ReturnType<Ui5GridTableRowRef['getIndex']> = 0
const selection: Ui5GridTableEventMap['selectionChange'] = [[{ id: 1 }], [0]]
const rows: ReturnType<Ui5GridTablePublicApi['getRows']> = []
const navigation: Ui5SmartLinkNavigation = { semanticObject: 'Product' }
const card: Ui5IntegrationCardProps = { manifest: { 'sap.app': { id: 'card', type: 'card' }, 'sap.card': { type: 'List' } } }
const source: Ui5ButtonEventSource | undefined = button.value
const onSelect: Ui5ListEventListeners['onSelectionChange'] = () => undefined
const edm: ODataV4EdmTypeName = 'Decimal'
const rowMode: Ui5TableRowModeBase = { rowContentHeight: 32 }
void [summary, rowIndex, selection, rows, navigation, card, source, onSelect, edm, rowMode]
`)
  await writeFile(path.join(temporary, 'tsconfig.json'), JSON.stringify({ compilerOptions: { target: 'ESNext', module: 'ESNext', moduleResolution: 'Bundler', lib: ['ESNext', 'DOM'], strict: true, skipLibCheck: false, noEmit: true, types: [] }, include: ['consumer.ts'] }))
  try {
    await promisify(execFile)('pnpm', ['exec', 'tsc', '-p', path.join(temporary, 'tsconfig.json')], { cwd: root, maxBuffer: 64 * 1024 * 1024, shell: process.platform === 'win32' })
  }
  catch (error) {
    throw new Error(`The package declarations do not type-check from a consumer:\n${String(error.stdout || error.message).slice(0, 6000)}`)
  }

  // 2. Runtime: each control mounts from the built bundle without errors. Controls that need data
  // (required props such as an OData model or a card manifest) or a parent control get a minimal setup.
  const fixtures = await createFixtures(library)
  const unknownFixtures = Object.keys(fixtures).filter(name => !componentNames.includes(name))
  assert.deepEqual(unknownFixtures, [], 'smoke fixtures name components the package does not export')
  for (const name of componentNames) {
    const host = document.createElement('div')
    document.body.append(host)
    const errors = []
    const fixture = fixtures[name]
    const app = createApp({
      render: () => {
        const control = h(library[name], fixture?.props?.() ?? null)
        return fixture?.parent ? h(library[fixture.parent], null, { default: () => control }) : control
      },
    })
    app.config.errorHandler = error => errors.push(error)
    app.config.warnHandler = () => {}
    try {
      app.mount(host)
      await nextTick()
    }
    catch (error) {
      errors.push(error)
    }
    try {
      app.unmount()
    }
    catch (error) {
      errors.push(error)
    }
    host.remove()
    if (errors.length)
      failures.push(`${name}: ${String(errors[0]?.message ?? errors[0]).slice(0, 160)}`)
  }

  // Let the fixture model finish reading its metadata while the DOM globals still exist.
  await fixtureMetadata
  const css = await readFile(path.join(root, 'dist/style.css'), 'utf8')
  assert.match(css, /\.sapMBtn/)
  if (failures.length)
    console.error(`Failed to mount from the package:\n${failures.join('\n')}`)
  assert.equal(failures.length, 0, `${failures.length} of ${componentNames.length} components failed to mount from the package`)
  console.log(`Package consumer: all ${exportNames.length} exports are declared and type-check from @ui5-vue/components; all ${componentNames.length} exported components mount from dist/index.js; CSS is packaged.`)
}
finally {
  fixtureScope?.stop()
  dom.window.close()
  for (const name of ['fetch', ...globals]) {
    const descriptor = previous.get(name)
    if (descriptor)
      Object.defineProperty(globalThis, name, descriptor)
    else
      Reflect.deleteProperty(globalThis, name)
  }
  if (path.dirname(temporary) === path.resolve(tmpdir()) && path.basename(temporary).startsWith('ui5-all-consumer-'))
    await rm(temporary, { recursive: true, force: true })
}
