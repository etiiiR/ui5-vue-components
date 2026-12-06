import type { Ace } from 'ace-builds'

let loadingAce: Promise<typeof import('ace-builds')> | undefined
const workerUrls: Readonly<Record<string, () => Promise<{ default: string }>>> = {
  coffee: () => import('ace-builds/src-noconflict/worker-coffee.js?url'),
  css: () => import('ace-builds/src-noconflict/worker-css.js?url'),
  html: () => import('ace-builds/src-noconflict/worker-html.js?url'),
  javascript: () => import('ace-builds/src-noconflict/worker-javascript.js?url'),
  json: () => import('ace-builds/src-noconflict/worker-json.js?url'),
  lua: () => import('ace-builds/src-noconflict/worker-lua.js?url'),
  php: () => import('ace-builds/src-noconflict/worker-php.js?url'),
  xml: () => import('ace-builds/src-noconflict/worker-xml.js?url'),
  xquery: () => import('ace-builds/src-noconflict/worker-xquery.js?url'),
  yaml: () => import('ace-builds/src-noconflict/worker-yaml.js?url'),
}
const workers = new Map<string, Promise<boolean>>()

export function loadUi5Ace() {
  loadingAce ??= (async () => {
    const module = await import('ace-builds')
    const ace = 'default' in module ? module.default as typeof module : module
    await import('ace-builds/esm-resolver.js')
    // The mode scripts register with Ace's loader and may return an empty ES module in Vite.
    const config = ace.config as Ace.Config & { dynamicModules: Record<string, () => Promise<unknown>> }
    for (const [name, load] of Object.entries(config.dynamicModules)) {
      config.setModuleLoader(name, async () => {
        const result = await load()
        return ace.require(name) || result
      })
    }
    await Promise.all([import('ace-builds/src-noconflict/ext-language_tools.js'), import('ace-builds/src-noconflict/ext-beautify.js')])
    ace.config.setModuleLoader('ace/theme/ui5_horizon', () => Promise.resolve({ cssClass: 'ace-default', isDark: false, cssText: '' }))
    return ace
  })().catch((error: unknown) => {
    loadingAce = undefined
    throw error
  })
  return loadingAce
}

export function prepareUi5AceWorker(ace: typeof import('ace-builds'), type: string) {
  const cached = workers.get(type)
  if (cached)
    return cached
  const load = workerUrls[type]
  if (!load)
    return Promise.resolve(false)
  const pending = load().then(({ default: url }) => {
    ace.config.setModuleUrl(`ace/mode/${type}_worker`, url)
    return true
  }).catch(() => {
    workers.delete(type)
    return false
  })
  workers.set(type, pending)
  return pending
}

export interface Ui5AceLanguageTools {
  textCompleter: Ace.Completer
  keyWordCompleter: Ace.Completer
  snippetCompleter: Ace.Completer
}
