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
const temporary = await mkdtemp(path.join(tmpdir(), 'ui5-popover-consumer-'))
const globals = ['window', 'document', 'Element', 'HTMLElement', 'SVGElement', 'Node', 'Event', 'MouseEvent', 'KeyboardEvent', 'MutationObserver', 'navigator', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame']
const previous = new Map(globals.map(name => [name, Object.getOwnPropertyDescriptor(globalThis, name)]))
const dom = new JSDOM('<div id="app"></div>', { url: 'http://localhost', pretendToBeVisual: true })
let mounted
try {
  await mkdir(path.join(temporary, 'node_modules/@ui5-vue'), { recursive: true })
  await symlink(root, path.join(temporary, 'node_modules/@ui5-vue/components'), 'junction')
  await writeFile(path.join(temporary, 'consumer.ts'), `
import { Ui5Popover, mountUi5Popover, ui5PopoverMetadata } from '@ui5-vue/components'
import type { Ui5PopoverProps, Ui5PopoverPublicApi } from '@ui5-vue/components'
const props: Ui5PopoverProps = { placement: 'Bottom', busy: true, busyIndicatorDelay: 0 }
declare const api: Ui5PopoverPublicApi
api.setBusy(false).setBlocked(true).setProperty('title', 'Customer')
api.bindProperty('title', '/title').unbindProperty('title')
api.attachEventOnce('afterOpen', () => {}).fireAfterOpen()
api.removeAllAriaLabelledBy()
void [Ui5Popover, props, ui5PopoverMetadata, mountUi5Popover]
`)
  await writeFile(path.join(temporary, 'tsconfig.json'), JSON.stringify({ compilerOptions: { target: 'ESNext', module: 'ESNext', moduleResolution: 'Bundler', strict: true, skipLibCheck: true, noEmit: true, types: [] }, include: ['consumer.ts'] }))
  await promisify(execFile)('pnpm', ['exec', 'tsc', '-p', path.join(temporary, 'tsconfig.json')], { cwd: root, shell: process.platform === 'win32' })
  for (const name of globals)
    Object.defineProperty(globalThis, name, { configurable: true, value: dom.window[name] })
  const { nextTick } = await import('vue')
  const { mountUi5Popover, JsonModel, ui5PopoverMetadata } = await import(pathToFileURL(path.join(root, 'dist/index.js')).href)
  assert.equal(ui5PopoverMetadata.getName(), 'sap.m.Popover')
  mounted = mountUi5Popover(document.querySelector('#app'), { id: 'consumer-popover', title: 'Customer' })
  const api = mounted.control
  const model = new JsonModel({ title: 'Northwind' })
  api.setModel(model).bindProperty('title', '/title')
  const trigger = document.createElement('button')
  document.body.append(trigger)
  api.openBy(trigger)
  await nextTick()
  assert.equal(api.getTitle(), 'Northwind')
  assert.ok(document.querySelector('#consumer-popover.sapMPopover'))
  api.setBusyIndicatorDelay(0).setBusy(true)
  await nextTick()
  assert.ok(document.querySelector('#consumer-popover .sapUiLocalBusyIndicator'))
  api.setBusy(false).close()
  await nextTick()
  assert.equal(document.querySelector('#consumer-popover'), null)
  const css = await readFile(path.join(root, 'dist/style.css'), 'utf8')
  assert.match(css, /\.sapMPopover/)
  assert.match(css, /\.\/fonts\//)
  console.log('Popover package consumer: declarations, exports, bindings, popup, busy state and CSS passed.')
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
  if (path.dirname(temporary) === path.resolve(tmpdir()) && path.basename(temporary).startsWith('ui5-popover-consumer-'))
    await rm(temporary, { recursive: true, force: true })
}
