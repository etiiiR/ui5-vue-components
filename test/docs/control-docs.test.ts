/**
 * Public SAP-to-Vue API documentation for every control, generated from the pinned SAPUI5 1.153
 * metadata and the compiled Vue components (props, emits, slots).
 *
 * The test fails when a document is stale. Regenerate with `pnpm docs:controls`
 * (GENERATE_CONTROL_DOCS=1 vitest run test/docs/control-docs.test.ts).
 */
import type { Component } from 'vue'
import type { Ui5ManagedObjectMetadata, Ui5MetadataEntry } from '../../packages/ui5-vue/src/ui5InputBaseMetadata'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import process from 'node:process'
import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'
import Ui5GenericTile from '../../packages/ui5-vue/src/Ui5GenericTile.vue'
import { getUi5SingularName } from '../../packages/ui5-vue/src/ui5InputBaseMetadata'
import { Ui5LinkData } from '../../packages/ui5-vue/src/ui5NavigationPopover'
import { ui5LinkDataMetadata, ui5NavigationPopoverMetadata } from '../../packages/ui5-vue/src/ui5NavigationPopoverMetadata'
import actionTileNativeApi from '../fixtures/ui5-1.153-action-tile-api.json'
import messageViewNativeApi from '../fixtures/ui5-1.153-message-view-api.json'

import treeNativeApi from '../fixtures/ui5-1.153-tree-api.json'

const root = join(__dirname, '..', '..')
const docsDir = join(root, 'docs', 'controls')
const generate = process.env.GENERATE_CONTROL_DOCS === '1'

const components = import.meta.glob<{ default: Component }>('../../packages/ui5-vue/src/Ui5*.vue')
const metadataModules = import.meta.glob<Record<string, unknown>>(['../../packages/ui5-vue/src/ui5*Metadata.ts', '../../packages/ui5-vue/src/ui5StepInput.ts'])

/** Component file → metadata module, where the names do not follow `ui5<Name>Metadata.ts`. */
const metadataFileOverrides: Record<string, string> = { StepInput: 'ui5StepInput.ts' }

/** Known, intentional limits of the Vue implementation, documented per SAPUI5 class. */
const limits: Record<string, string[]> = {
  'sap.m.Tree': [
    'Growing is unsupported by SAPUI5 Tree. The inherited setters report the unsupported operation and leave the tree unchanged.',
    'Tree binding uses the Vue JSON model. Use a Vue TreeItem VNode or factory for templates, or edit the model to modify bound items.',
    'Unbound items can be managed through the default slot and ref methods. `getItems()` returns controls. Use `getItemDomRefs()` for DOM access.',
  ],
  'sap.m.ActionTileContent': ['SAPUI5 1.153 treats the inherited TileContent rendering setters as protected. Its ActionTileContent renderer always renders attributes and has no footer.'],
  'sap.m.IconTabBar': ['SAPUI5 1.153 keeps `setSelectedItem` private. Use `setSelectedKey` for programmatic selection.'],
  'sap.m.MaskInput': ['`useEnabledPropagator` is an internal InputBase hook.'],
  'sap.m.NotificationListItem': ['SAPUI5 1.153 uses `getList` internally to find the owning ListBase.'],
  'sap.m.ObjectIdentifier': ['SAPUI5 1.153 restricts the title-control accessors to sap.ui.comp.'],
  'sap.m.PDFViewer': ['SAPUI5 1.153 exposes `open` and handles dismissal through its popup. It does not expose a viewer `close` method.'],
  'sap.m.QuickViewPage': ['SAPUI5 1.153 keeps `getPageContent` private. The Vue component renders the page from its props and slots.'],
  'sap.m.SinglePlanningCalendar': ['`calendarWeekNumbering` is stored and reported, but week numbers are not rendered yet.'],
  'sap.m.GenericTile': ['The default `backgroundColor` resolves from the theme parameter `--sapLegendColor9`, like SAPUI5; without a loaded theme it falls back to `#5b738b`.'],
  'sap.m.Table': ['Rows are ListBase items rendered as `<tr>`; after `setShowOverlay(false)` focus returns to the table and ListBase item navigation forwards it to a row.', 'The SAPUI5 "Products" demo is a sample app: `src/samples/ResponsiveTableProductsSample.vue`.'],
  'sap.m.SelectDialogBase': ['Abstract in SAPUI5: use `Ui5SelectDialog` or `Ui5TableSelectDialog`, which both implement this contract.'],
  'sap.ui.table.Table': ['Prototype-only helpers that are not part of the documented public API (`refreshRows`, `updateRows`, `invalidateRowsAggregation`, …) are intentionally not exposed.'],
}

const capitalize = (name: string) => name[0]!.toUpperCase() + name.slice(1)
const code = (value: string) => `\`${value}\``
function formatDefault(value: unknown) {
  if (value === undefined)
    return '—'
  if (typeof value === 'string')
    return value ? code(`'${value}'`) : code(`''`)
  return code(JSON.stringify(value))
}
function slotsOf(source: string) {
  const names = new Set<string>()
  for (const match of source.matchAll(/<slot\b([^>]*)>/g)) {
    const name = /\bname="([^"]+)"/.exec(match[1] ?? '')?.[1]
    names.add(name ?? 'default')
  }
  return names
}

interface ControlInfo { file: string, metadataFile: string, component: Component, metadata: Ui5ManagedObjectMetadata, source: string, missingMethods: string[] }

function documentedMethods(metadata: Ui5ManagedObjectMetadata) {
  if (metadata.getName() === treeNativeApi.className)
    return treeNativeApi.methods
  const exclusions: Record<string, string[]> = {
    'sap.m.ActionTileContent': ['setRenderContent', 'setRenderFooter'],
    'sap.m.MaskInput': ['useEnabledPropagator'],
  }
  return metadata.getAllPublicMethods().filter(method => !method.startsWith('_') && !exclusions[metadata.getName()]?.includes(method))
}

async function loadControls(): Promise<ControlInfo[]> {
  const controls: ControlInfo[] = []
  for (const [componentPath, load] of Object.entries(components)) {
    const name = /Ui5(\w+)\.vue$/.exec(componentPath)![1]!
    const metadataFile = metadataFileOverrides[name] ?? `ui5${name}Metadata.ts`
    const metadataLoader = metadataModules[`../../packages/ui5-vue/src/${metadataFile}`]
    if (!metadataLoader)
      continue
    const module = await metadataLoader()
    const metadata = name === 'NavigationPopover' ? ui5NavigationPopoverMetadata : Object.values(module).find(value => typeof (value as Ui5ManagedObjectMetadata | null)?.getAllPublicMethods === 'function') as Ui5ManagedObjectMetadata | undefined
    if (!metadata)
      continue
    const component = (await load()).default
    // The documented method coverage is measured on a mounted instance, not assumed.
    let missingMethods: string[] = []
    try {
      const wrapper = mount(component)
      const api = wrapper.vm as unknown as Record<string, unknown>
      // `_`-prefixed names are private by UI5 convention and not part of the public contract.
      missingMethods = documentedMethods(metadata).filter(method => typeof api[method] !== 'function')
      wrapper.unmount()
    }
    catch {
      missingMethods = ['(could not be mounted without props)']
    }
    controls.push({ file: `Ui5${name}.vue`, metadataFile, component, metadata, missingMethods, source: readFileSync(join(root, 'packages', 'ui5-vue', 'src', `Ui5${name}.vue`), 'utf8') })
  }
  return controls.sort((a, b) => a.metadata.getName().localeCompare(b.metadata.getName()))
}

function renderDoc({ file, metadataFile, component, metadata, source, missingMethods }: ControlInfo) {
  const sapName = metadata.getName()
  const vueName = file.replace('.vue', '')
  const props = new Set(Object.keys((component as { props?: Record<string, unknown> }).props ?? {}))
  const emitsOption = ((sapName === 'sap.m.ActionTile' ? Ui5GenericTile : component) as { emits?: string[] | Record<string, unknown> }).emits ?? []
  const emits = new Set(Array.isArray(emitsOption) ? emitsOption : Object.keys(emitsOption))
  const slots = slotsOf(source)
  const ownProperties = metadata.getProperties()
  const lines: string[] = []

  lines.push(`# ${code(sapName)} → ${code(vueName)}`, '')
  const version = ['Ui5NumericInput.vue', 'Ui5ObjectNumber.vue'].includes(file) ? '1.154' : '1.153'
  lines.push(`Generated from the pinned SAPUI5 ${version} metadata (${code(`packages/ui5-vue/src/${metadataFile}`)}) and the compiled Vue component (${code(`packages/ui5-vue/src/${file}`)}). Regenerate with ${code('pnpm docs:controls')}.`, '')
  const parent = metadata.getParent()
  if (parent)
    lines.push(`Inherits from ${code(parent.getName())}. Rendering is native Vue; no SAPUI5 runtime is required.`, '')

  if (sapName === 'sap.m.ActionTile')
    lines.push('The constructor uses `mode=ActionMode` and `frameType=TwoByOne`, as in UI5 init. Vue event and v-model listeners pass through to the inherited control.', '')

  const propertyRow = (name: string, entry: Ui5MetadataEntry) => {
    const vue = props.has(name)
      ? emits.has(`update:${name}`) ? `prop ${code(name)}, ${code(`v-model:${name}`)}` : `prop ${code(name)}`
      : `ref API ${code(`get${capitalize(name)}()`)} / ${code(`set${capitalize(name)}()`)}`
    const deprecated = entry.deprecatedSince ? ` (deprecated since ${entry.deprecatedSince})` : entry.deprecated ? ' (deprecated)' : ''
    return `| ${code(name)}${deprecated} | ${code(entry.type)} | ${formatDefault(metadata.getPropertyDefaults()[name])} | ${vue} |`
  }
  const allProperties = metadata.getAllProperties()
  lines.push('## Properties', '', '| SAPUI5 property | Type | Default | Vue binding |', '| --- | --- | --- | --- |')
  for (const [name, entry] of Object.entries(ownProperties))
    lines.push(propertyRow(name, entry))
  const inherited = Object.entries(allProperties).filter(([name]) => !(name in ownProperties))
  if (inherited.length) {
    lines.push('', '<details><summary>Inherited properties</summary>', '', '| SAPUI5 property | Type | Default | Vue binding |', '| --- | --- | --- | --- |')
    for (const [name, entry] of inherited)
      lines.push(propertyRow(name, entry))
    lines.push('', '</details>')
  }

  const aggregations = Object.entries(metadata.getAllAggregations())
  if (aggregations.length) {
    lines.push('', '## Aggregations', '', '| SAPUI5 aggregation | Type | Cardinality | Vue binding |', '| --- | --- | --- | --- |')
    const defaultAggregation = metadata.getDefaultAggregationName()
    for (const [name, entry] of aggregations) {
      const singular = capitalize(getUi5SingularName({ ...entry, name }))
      const bindings: string[] = []
      if (slots.has(name))
        bindings.push(`slot ${code(name)}`)
      else if (name === defaultAggregation && slots.has('default'))
        bindings.push('default slot')
      if (props.has(name))
        bindings.push(`prop ${code(name)}`)
      bindings.push(entry.multiple
        ? `ref API ${code(`get${capitalize(name)}()`)}, ${code(`add${singular}()`)}, ${code(`insert${singular}()`)}, ${code(`remove${singular}()`)}`
        : `ref API ${code(`get${capitalize(name)}()`)} / ${code(`set${capitalize(name)}()`)}`)
      lines.push(`| ${code(name)} | ${code(entry.type)} | ${entry.multiple ? '0..n' : '0..1'} | ${bindings.join('; ')} |`)
    }
  }

  const associations = Object.entries(metadata.getAllAssociations())
  if (associations.length) {
    lines.push('', '## Associations', '', '| SAPUI5 association | Type | Cardinality | Vue binding |', '| --- | --- | --- | --- |')
    for (const [name, entry] of associations) {
      const vue = props.has(name) ? `prop ${code(name)} (control IDs)` : `ref API ${code(`get${capitalize(name)}()`)}`
      lines.push(`| ${code(name)} | ${code(entry.type)} | ${entry.multiple ? '0..n' : '0..1'} | ${vue} |`)
    }
  }

  const events = Object.entries(metadata.getAllEvents())
  if (events.length) {
    lines.push('', '## Events', '', '| SAPUI5 event | Parameters | Vue |', '| --- | --- | --- |')
    for (const [name, entry] of events) {
      const parameters = Object.keys(entry.parameters ?? {}).map(code).join(', ') || '—'
      const vue = [emits.has(name) ? `emit ${code(name)}` : null, `ref API ${code(`attach${capitalize(name)}()`)} / ${code(`detach${capitalize(name)}()`)}`].filter(Boolean).join('; ')
      lines.push(`| ${code(name)}${entry.allowPreventDefault ? ' (preventable)' : ''} | ${parameters} | ${vue} |`)
    }
  }

  const methods = (sapName === 'sap.m.MessageView' ? messageViewNativeApi.methods : sapName === 'sap.m.ActionTile' ? actionTileNativeApi.methods : documentedMethods(metadata)).filter(method => !method.startsWith('_'))
  if (sapName === 'sap.m.MessageView')
    lines.push('', 'The built-in long-text callback is used when `asyncDescriptionHandler` is omitted; set it to `null` to disable loading. Use a Vue VNode or the `headerButton` slot for the header action, and a Link VNode for a MessageItem link.')
  lines.push('', '## Methods', '')
  const callable = methods.length - missingMethods.length
  lines.push(missingMethods.length
    ? `${callable} of ${methods.length} public and inherited SAPUI5 methods are callable on the component's template ref; the missing ones are listed under Limits.`
    : `All ${methods.length} public and inherited SAPUI5 methods are callable on the component's template ref.`)
  lines.push('', `Setters return the ref for chaining and emit the matching ${code('update:*')} event; the ref's TypeScript type is ${code(`${vueName}PublicApi`)} where exported.`)

  lines.push('', '## Limits', '')
  lines.push('- Rendering, lifecycle and DOM ownership are Vue\'s: `placeAt` moves the rendered root, `clone` returns a Vue VNode, and `rerender` schedules a Vue update.')
  lines.push('- Drag-and-drop configuration is stored, but no SAPUI5 drag-and-drop runtime executes it.')
  for (const note of limits[sapName] ?? [])
    lines.push(`- ${note}`)
  if (missingMethods.length)
    lines.push(`- Not implemented yet: ${missingMethods.map(code).join(', ')}.`)
  lines.push('')
  return lines.join('\n')
}

function docFileName(sapName: string) {
  return `${sapName.replace(/\./g, '-').replace(/^sap-/, 'sap-')}.md`
}

describe('control API documentation', async () => {
  const controls = await loadControls()

  it('documents every control with SAPUI5 metadata', () => {
    expect(controls.length).toBeGreaterThan(100)
  })

  it('keeps docs/controls in sync with the metadata and Vue components', () => {
    const stale: string[] = []
    if (generate)
      mkdirSync(docsDir, { recursive: true })
    const index = ['# Control API documentation', '', 'Generated SAP-to-Vue mappings for every control. Regenerate with `pnpm docs:controls`.', '', '| SAPUI5 class | Vue component |', '| --- | --- |']
    for (const control of controls) {
      const fileName = docFileName(control.metadata.getName())
      index.push(`| [${code(control.metadata.getName())}](${fileName}) | ${code(control.file.replace('.vue', ''))} |`)
      const content = renderDoc(control)
      const target = join(docsDir, fileName)
      if (generate)
        writeFileSync(target, content)
      else if (!existsSync(target) || readFileSync(target, 'utf8').replace(/\r\n/g, '\n') !== content)
        stale.push(fileName)
    }
    const linkDataPath = docFileName(ui5LinkDataMetadata.getName())
    const linkData = new Ui5LinkData()
    const linkMethods = Object.getOwnPropertyNames(Ui5LinkData.prototype).filter(name => name !== 'constructor' && typeof Reflect.get(linkData, name) === 'function').sort()
    const linkDataContent = [
      '# sap.ui.comp.navpopover.LinkData',
      '',
      'Use `Ui5LinkData` to supply navigation targets to the Vue NavigationPopover.',
      'This data object exposes the link API directly. It has no component ref.',
      '',
      '## Methods',
      '',
      ...linkMethods.map(name => `- ${code(name)}`),
      '',
      'Use `Ui5LinkData.convert2Json` to serialize an array of links.',
      '',
    ].join('\n')
    const linkDataTarget = join(docsDir, linkDataPath)
    index.push(`| [${code(ui5LinkDataMetadata.getName())}](${linkDataPath}) | ${code('Ui5LinkData')} |`)
    if (generate)
      writeFileSync(linkDataTarget, linkDataContent)
    else if (!existsSync(linkDataTarget) || readFileSync(linkDataTarget, 'utf8') !== linkDataContent)
      stale.push(linkDataPath)
    index.push('')
    const indexContent = index.join('\n')
    const indexTarget = join(docsDir, 'README.md')
    if (generate)
      writeFileSync(indexTarget, indexContent)
    else if (!existsSync(indexTarget) || readFileSync(indexTarget, 'utf8').replace(/\r\n/g, '\n') !== indexContent)
      stale.push('README.md')
    expect(stale, 'Run `pnpm docs:controls` to regenerate the control docs.').toEqual([])
  })
})
