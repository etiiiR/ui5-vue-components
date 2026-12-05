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
const temporary = await mkdtemp(path.join(tmpdir(), 'ui5-multi-combo-box-consumer-'))
const globals = ['window', 'document', 'Element', 'HTMLElement', 'SVGElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent', 'MutationObserver', 'navigator', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame']
const previous = new Map(globals.map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]))
const dom = new JSDOM('<div id="app"></div>', { url: 'http://localhost', pretendToBeVisual: true })
let mounted
try {
  await mkdir(path.join(temporary, 'node_modules/@ui5-vue'), { recursive: true })
  await symlink(root, path.join(temporary, 'node_modules/@ui5-vue/components'), 'junction')
  await writeFile(path.join(temporary, 'consumer.ts'), `
import { Ui5MultiComboBox, ui5MultiComboBoxMetadata } from '@ui5-vue/components'
import type { Ui5MultiComboBoxProps, Ui5MultiComboBoxPublicApi } from '@ui5-vue/components'
const props: Ui5MultiComboBoxProps = { selectedKeys: ['a'], items: [{ key: 'a', text: 'Alpha' }], showSelectAll: true }
declare const api: Ui5MultiComboBoxPublicApi
api.setSelectedKeys(['a']).addSelectedItem({ key: 'b', text: 'Beta' })
api.bindItems('/rows', { key: '{key}', text: '{text}' }).unbindItems()
api.attachSelectionChange(event => { const selected: boolean = event.getParameter('selected'); void selected })
const properties: ['value', 'selectedKeys'] = api.getFormObservingProperties()
void [Ui5MultiComboBox, props, ui5MultiComboBoxMetadata, properties]
`)
  await writeFile(path.join(temporary, 'tsconfig.json'), JSON.stringify({ compilerOptions: { target: 'ESNext', module: 'ESNext', moduleResolution: 'Bundler', strict: true, skipLibCheck: true, noEmit: true, types: [] }, include: ['consumer.ts'] }))
  await promisify(execFile)(process.execPath, [path.join(root, 'node_modules/typescript/bin/tsc'), '-p', path.join(temporary, 'tsconfig.json')], { cwd: root })
  for (const name of globals)
    Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] })
  const { nextTick, createApp, h, ref } = await import('vue')
  const { Ui5MultiComboBox, JsonModel, ui5MultiComboBoxMetadata } = await import(pathToFileURL(path.join(root, 'dist/index.js')).href)
  const control = ref()
  const app = createApp({ setup: () => () => h(Ui5MultiComboBox, { ref: control, id: 'consumer-multi', selectedKeys: ['a'] }) })
  app.mount(document.querySelector('#app'))
  mounted = { unmount: () => app.unmount() }
  await nextTick()
  await new Promise(resolve => setImmediate(resolve))
  const api = control.value
  assert.equal(ui5MultiComboBoxMetadata.getName(), 'sap.m.MultiComboBox')
  api.setModel(new JsonModel({ rows: [{ key: 'a', text: 'Alpha' }, { key: 'b', text: 'Beta' }] }))
  api.bindItems('/rows', { key: '{key}', text: '{text}' })
  await nextTick()
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(document.querySelector('.sapMToken')?.textContent.includes('Alpha'), true)
  assert.deepEqual(api.getSelectedKeys(), ['a'])
  api.addSelectedKeys(['b'])
  await nextTick()
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(api.getFormFormattedValue(), 'Alpha, Beta')
  assert.equal(document.querySelectorAll('.sapMToken').length, 2)
  api.open()
  await nextTick()
  await new Promise(resolve => setImmediate(resolve))
  assert.ok(document.querySelector('.sapMMultiComboBoxPicker'))
  assert.equal(document.querySelector('#consumer-multi-inner').getAttribute('aria-haspopup'), 'dialog')
  api.close()
  await nextTick()
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(document.querySelector('.sapMMultiComboBoxPicker'), null)
  const css = await readFile(path.join(root, 'dist/style.css'), 'utf8')
  assert.match(css, /\.sapMMultiComboBox/)
  console.log('MultiComboBox package consumer: declarations, exports, bindings, selection, popup, ARIA and CSS passed.')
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
  if (path.dirname(temporary) === path.resolve(tmpdir()) && path.basename(temporary).startsWith('ui5-multi-combo-box-consumer-'))
    await rm(temporary, { recursive: true, force: true })
}
