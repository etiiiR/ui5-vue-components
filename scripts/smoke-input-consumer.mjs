/* eslint unused-imports/no-unused-vars: off -- Repository script config misclassifies runtime-used bindings. */
import assert from 'node:assert/strict'
import { execFile } from 'node:child_process'
import { mkdir, mkdtemp, rm, symlink, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { promisify } from 'node:util'
import { JSDOM } from 'jsdom'
import { build } from 'vite'

const packageRoot = path.resolve(import.meta.dirname, '..')
const temporary = await mkdtemp(path.join(tmpdir(), 'ui5-input-consumer-'))
const dom = new JSDOM('<div id="app"></div>', { url: 'http://localhost', pretendToBeVisual: true })
const globals = ['window', 'document', 'Element', 'HTMLElement', 'SVGElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent', 'FocusEvent', 'MutationObserver', 'navigator', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame']
const descriptors = new Map(globals.map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]))
let consumer
try {
  await mkdir(path.join(temporary, 'node_modules/@ui5-vue'), { recursive: true })
  await symlink(packageRoot, path.join(temporary, 'node_modules/@ui5-vue/components'), 'junction')
  await symlink(path.resolve(packageRoot, 'node_modules/vue'), path.join(temporary, 'node_modules/vue'), 'junction')
  await writeFile(path.join(temporary, 'main.ts'), `
import { createApp, h, nextTick, ref } from 'vue'
import { Ui5Input } from '@ui5-vue/components'
import type { Ui5InputPublicApi } from '@ui5-vue/components'
import '@ui5-vue/components/style.css'
export const input = ref<Ui5InputPublicApi>()
export const requests: Array<{ fromKeyboard?: boolean }> = []
let selections = 0
export const selectedCount = () => selections
export const app = createApp({ render: () => h(Ui5Input, {
  id: 'packaged-input', ref: input, modelValue: 'Notebook', showSuggestion: true, showValueHelp: true,
  suggestionItems: [{ id: 'notebook', key: 'P-1', text: 'Notebook' }],
  onValueHelpRequest: (event: { fromKeyboard?: boolean }) => requests.push(event),
  onSuggestionItemSelected: () => selections++,
}) })
export { nextTick }
app.mount('#app')
`)
  await writeFile(path.join(temporary, 'tsconfig.json'), JSON.stringify({ compilerOptions: { target: 'ESNext', module: 'ESNext', moduleResolution: 'Bundler', lib: ['DOM', 'ESNext'], strict: true, skipLibCheck: true, noEmit: true, types: [] }, files: [path.resolve(packageRoot, 'node_modules/vite/client.d.ts')], include: ['main.ts'] }))
  await promisify(execFile)(process.execPath, [fileURLToPath(import.meta.resolve('typescript/bin/tsc')), '--project', path.join(temporary, 'tsconfig.json')])
  await build({
    configFile: false,
    root: temporary,
    logLevel: 'error',
    resolve: { alias: { vue: path.resolve(packageRoot, 'node_modules/vue/dist/vue.esm-bundler.js') } },
    define: { 'process.env.NODE_ENV': '"production"', '__VUE_OPTIONS_API__': true, '__VUE_PROD_DEVTOOLS__': false, '__VUE_PROD_HYDRATION_MISMATCH_DETAILS__': false },
    build: { lib: { entry: path.join(temporary, 'main.ts'), formats: ['es'], cssFileName: 'consumer', fileName: () => 'consumer.mjs' }, minify: false },
  })
  for (const name of globals) {
    if (dom.window[name] !== undefined)
      Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] })
  }
  consumer = await import(pathToFileURL(path.join(temporary, 'dist/consumer.mjs')).href)
  const api = consumer.input.value
  const field = document.getElementById('packaged-input-inner')
  assert.ok(field)
  assert.equal(api.getMetadata().getName(), 'sap.m.Input')
  assert.equal(api.getSuggestionItems().length, 1)
  api.showItems()
  await consumer.nextTick()
  await consumer.nextTick()
  assert.equal(document.activeElement, field)
  assert.equal(field.getAttribute('aria-expanded'), 'true')
  assert.ok(document.querySelector('body > .ui5-input-suggestions'))
  api.closeSuggestions()
  for (const [key, altKey] of [['F4', false], ['ArrowDown', true], ['ArrowUp', true]]) {
    const event = new KeyboardEvent('keydown', { key, altKey, bubbles: true, cancelable: true })
    field.dispatchEvent(event)
    assert.equal(event.defaultPrevented, true)
  }
  assert.equal(consumer.requests.length, 3)
  assert.ok(consumer.requests.every(event => event.fromKeyboard === true))
  api.setEnabled(false)
  api.showItems()
  field.dispatchEvent(new KeyboardEvent('keydown', { key: 'F4', bubbles: true }))
  assert.equal(api._getIsSuggestionPopupOpen(), false)
  assert.equal(consumer.requests.length, 3)
  api.setEnabled(true)
  api.showItems()
  await consumer.nextTick()
  field.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true, cancelable: true }))
  field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true }))
  await consumer.nextTick()
  assert.equal(api.getSelectedKey(), 'P-1')
  assert.equal(consumer.selectedCount(), 1)
  assert.equal(field.value, 'Notebook')
  console.log('Input package consumer passed: public types, packaged CSS, popup focus/ARIA, value-help shortcuts, disabled guards, and suggestion selection.')
}
finally {
  consumer?.app.unmount()
  dom.window.close()
  for (const name of globals) {
    const descriptor = descriptors.get(name)
    if (descriptor)
      Object.defineProperty(globalThis, name, descriptor)
    else
      Reflect.deleteProperty(globalThis, name)
  }
  await rm(temporary, { recursive: true, force: true })
}
