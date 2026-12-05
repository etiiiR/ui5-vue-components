/* eslint unused-imports/no-unused-vars: off -- Repository script config misclassifies runtime-used bindings. */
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
const nativeContract = JSON.parse(await readFile(path.join(root, 'test/fixtures/ui5-1.153-action-tile-api.json'), 'utf8'))
const temporary = await mkdtemp(path.join(tmpdir(), 'ui5-action-tile-consumer-'))
const globals = ['window', 'document', 'Element', 'HTMLElement', 'SVGElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent', 'MutationObserver', 'navigator', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame']
const previous = new Map(globals.map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]))
const dom = new JSDOM('<div id="app"></div>', { url: 'http://localhost', pretendToBeVisual: true })
let mounted
try {
  await mkdir(path.join(temporary, 'node_modules/@ui5-vue'), { recursive: true })
  await symlink(root, path.join(temporary, 'node_modules/@ui5-vue/components'), 'junction')
  await writeFile(path.join(temporary, 'consumer.ts'), `
import { Ui5ActionTile, ui5ActionTileMetadata } from '@ui5-vue/components'
import type { Ui5ActionTileProps, Ui5ActionTilePublicApi } from '@ui5-vue/components'
const props: Ui5ActionTileProps = { header: 'Review', enableIconFrame: true, priority: 'High', badgeValueState: 'Success', visible: true }
declare const api: Ui5ActionTilePublicApi
const nativeMethods = ${JSON.stringify(nativeContract.methods)} satisfies Array<keyof Ui5ActionTilePublicApi>
void nativeMethods
api.setHeader('Updated').setPriority('Low').setEnableIconFrame(true)
api.setPriority('Low').setEnableDynamicHeight(true)
api.bindProperty('header', '/title')
api.attachPress(event => { const id: string = event.getSource().getId(); void id })
// @ts-expect-error SAP enum properties reject arbitrary strings.
const invalid: Ui5ActionTileProps = { priority: 'Invalid' }
void [Ui5ActionTile, props, ui5ActionTileMetadata, invalid]
`)
  await writeFile(path.join(temporary, 'tsconfig.json'), JSON.stringify({ compilerOptions: { target: 'ESNext', module: 'ESNext', moduleResolution: 'Bundler', strict: true, skipLibCheck: true, noEmit: true, types: [] }, include: ['consumer.ts'] }))
  await promisify(execFile)(process.execPath, [path.join(root, 'node_modules/typescript/bin/tsc'), '-p', path.join(temporary, 'tsconfig.json')], { cwd: root })
  for (const name of globals)
    Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] })
  const { nextTick, createApp, h, ref } = await import('vue')
  const { Ui5ActionTile, JsonModel, ui5ActionTileMetadata } = await import(pathToFileURL(path.join(root, 'dist/index.js')).href)
  const control = ref()
  const app = createApp({ setup: () => () => h(Ui5ActionTile, { ref: control, id: 'consumer-messages' }) })
  app.mount(document.querySelector('#app'))
  mounted = { unmount: () => app.unmount() }
  await nextTick()
  const api = control.value
  assert.equal(ui5ActionTileMetadata.getName(), 'sap.m.ActionTile')
  assert.equal(api.getMetadata().getName(), 'sap.m.ActionTile')
  assert.equal(api.getMode(), 'ActionMode')
  assert.equal(api.getFrameType(), 'TwoByOne')
  api.setModel(new JsonModel({ title: 'Bound invoice' }))
  api.bindProperty('header', '/title')
  api.setPriority('High')
  api.setPriorityText('Urgent')
  await nextTick()
  assert.equal(document.querySelector('.sapMGTTitle').textContent, 'Bound invoice')
  assert.equal(document.querySelector('.sapMTilePriorityValue.High').textContent, 'Urgent')
  api.setState('Loading')
  await nextTick()
  assert.equal(document.querySelectorAll('.sapMATStateLoading .sapMGTContentShimmerPlaceholderRows').length, 5)
  api.setVisible(false)
  await nextTick()
  assert.equal(document.querySelector('.sapMAT'), null)
  const css = await readFile(path.join(root, 'dist/style.css'), 'utf8')
  assert.match(css, /\.sapMAT/)
  console.log('ActionTile package consumer: declarations, exports, inherited bindings, priority, loading, visibility and CSS passed.')
}
finally {
  mounted?.unmount()
  dom.window.close()
  for (const name of globals) {
    const descriptor = previous.get(name)
    if (descriptor)
      Object.defineProperty(globalThis, name, descriptor)
    else
      Reflect.deleteProperty(globalThis, name)
  }
  if (path.dirname(temporary) === path.resolve(tmpdir()) && path.basename(temporary).startsWith('ui5-action-tile-consumer-'))
    await rm(temporary, { recursive: true, force: true })
}
