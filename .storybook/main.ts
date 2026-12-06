import type { StorybookConfig } from '@storybook/vue3-vite'
import { Buffer } from 'node:buffer'
import { readdirSync } from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import Unocss from 'unocss/vite'
import { loadEnv } from 'vite'
import { resolveCapPort, sapCapServer } from './sapCapServer.ts'
import { vueStoryExamples } from './vueStoryExamples.ts'

/**
 * The live SAP service stories talk to the SAP CAP planning service in cap/ by
 * default. Set SAP_BACKEND=live to use a configured SAP service
 * instead (credentials are then read from the environment, see below).
 */
function resolveBackend(env: Record<string, string | undefined>): 'cap' | 'live' {
  return env.SAP_BACKEND === 'live' ? 'live' : 'cap'
}

function createCapProxy(prefix: string, port: number) {
  return {
    target: `http://127.0.0.1:${port}`,
    changeOrigin: true,
    rewrite: (requestPath: string) => requestPath.replace(prefix, ''),
  }
}

function resolveODataEnvDirectory() {
  return path.resolve(process.env.UI5VUE_ODATA_ENV_DIR || process.cwd())
}

function createODataProxy(prefix: string, target: string, servicePath: string, demoPath: string, authorization: string | undefined, sapClient: string | undefined, sapLanguage: string) {
  return {
    target,
    changeOrigin: true,
    secure: false,
    rewrite: (requestPath: string) => requestPath.replace(prefix + demoPath, servicePath),
    configure(proxy: { on: (event: string, handler: (request: { path: string, setHeader: (name: string, value: string) => void }) => void) => void }) {
      proxy.on('proxyReq', (request) => {
        if (authorization)
          request.setHeader('Authorization', authorization)
        request.setHeader('Accept-Encoding', 'identity')
        const upstreamUrl = new URL(request.path, 'http://storybook.local')
        if (sapClient)
          upstreamUrl.searchParams.set('sap-client', sapClient)
        upstreamUrl.searchParams.set('sap-language', sapLanguage)
        upstreamUrl.searchParams.set('saml2', 'disabled')
        request.path = `${upstreamUrl.pathname}${upstreamUrl.search}`
      })
    },
  }
}

/**
 * Dev speed switches (all optional):
 * - SB_SCOPE=Ui5Table  only index stories whose file name starts with this prefix (comma separated list allowed).
 * - SB_DOCGEN=off      skip vue-component-meta (the slowest startup step); props tables are then missing.
 */
const storyGlob = '*.stories.@(js|jsx|mjs|ts|tsx)'
const scopes = (process.env.SB_SCOPE ?? '').split(',').map(scope => scope.trim()).filter(Boolean)
const stories = scopes.length
  ? scopes.flatMap(scope => [`../src/**/${scope}${storyGlob}`, `../packages/ui5-vue/src/**/${scope}${storyGlob}`])
  : [`../src/**/${storyGlob}`, `../packages/ui5-vue/src/**/${storyGlob}`]

const notices = ['LICENSE', 'NOTICE', 'OPENUI5-LICENSE.txt', 'THIRDPARTY.md']
const staticDirs = [
  ...[...notices, 'UNICODE-LICENSE.txt'].map(name => ({ from: `../${name}`, to: `/${name}` })),
  { from: '../licenses', to: '/licenses' },
  { from: './licenses', to: '/licenses/storybook' },
  ...['core', 'odata'].flatMap((name) => {
    const directory = `../node_modules/@ui5-vue/${name}`
    return readdirSync(path.resolve(import.meta.dirname, directory))
      .filter(file => notices.includes(file) || file.endsWith('-LICENSE.txt'))
      .map(file => ({ from: `${directory}/${file}`, to: `/licenses/${name}/${file}` }))
  }),
]

const config: StorybookConfig = {
  addons: ['@storybook/addon-docs'],
  stories,
  staticDirs,
  framework: {
    name: '@storybook/vue3-vite',
    options: {
      // vue-docgen-api is deprecated; vue-component-meta ships with @storybook/vue3-vite.
      docgen: process.env.SB_DOCGEN === 'off' ? false : 'vue-component-meta',
    },
  },
  viteFinal: async (viteConfig, { configType }) => {
    const backend = resolveBackend(process.env)
    // Only the live backend needs credentials, so only then is any .env read.
    const env = backend === 'live'
      ? { ...loadEnv('development', resolveODataEnvDirectory(), ''), ...process.env }
      : process.env
    const sapClient = env.ODATA_CLIENT
    const sapLanguage = env.ODATA_LANGUAGE || 'DE'
    const username = env.ODATA_USERNAME || ''
    const password = env.ODATA_PASSWORD || ''
    const authorization = username && password
      ? `Basic ${Buffer.from(`${username}:${password}`).toString('base64')}`
      : undefined

    viteConfig.build ??= {}
    viteConfig.build.cssMinify = false
    viteConfig.build.sourcemap = false
    // The public directory holds standalone verification pages used during development.
    if (configType === 'PRODUCTION') {
      viteConfig.publicDir = false
      viteConfig.build.license = { fileName: 'licenses/preview-dependencies.md' }
    }
    viteConfig.plugins = (viteConfig.plugins ?? []).filter((plugin) => {
      if (Array.isArray(plugin))
        return plugin.every(item => !String((item as { name?: string } | null)?.name ?? '').includes('pwa'))
      return !String((plugin as { name?: string } | null)?.name ?? '').includes('pwa')
    })
    viteConfig.plugins.push(vueStoryExamples(), Unocss({ inspector: false }))
    viteConfig.resolve ??= {}
    const currentAliases = viteConfig.resolve.alias
    const aliasEntries = Array.isArray(currentAliases)
      ? currentAliases
      : Object.entries(currentAliases ?? {}).map(([find, replacement]) => ({ find, replacement }))
    viteConfig.resolve.alias = [
      ...aliasEntries,
      { find: '~/', replacement: `${path.resolve(import.meta.dirname, '../src')}/` },
      { find: /^@ui5-vue\/components$/, replacement: path.resolve(import.meta.dirname, '../packages/ui5-vue/src/index.ts') },
      { find: /^@ui5-vue\/components\/(.*)$/, replacement: path.resolve(import.meta.dirname, '../packages/ui5-vue/src/$1') },
    ]
    viteConfig.server ??= {}
    // Keep the file watcher away from folders that are not part of the stories.
    viteConfig.server.watch = {
      ...viteConfig.server.watch,
      ignored: [...(Array.isArray(viteConfig.server.watch?.ignored) ? viteConfig.server.watch.ignored : []), '**/cap/**', '**/dist/**'],
    }
    // Transform the shared preview files up front instead of on the first story visit.
    viteConfig.server.warmup = { clientFiles: ['./.storybook/preview.ts', './packages/ui5-vue/src/ui5Theme.ts'] }
    if (backend === 'cap') {
      // Only the dev server starts CAP; a static build keeps the configured port.
      const preferredPort = Number(env.CAP_PORT || 4004)
      const capPort = configType === 'DEVELOPMENT' ? await resolveCapPort(preferredPort) : preferredPort
      viteConfig.plugins = [...(viteConfig.plugins ?? []), sapCapServer({ directory: path.resolve(import.meta.dirname, '../cap'), port: capPort })]
      viteConfig.server.proxy = {
        ...viteConfig.server.proxy,
        '/__sap_odata/v2': createCapProxy('/__sap_odata/v2', capPort),
        '/__sap_odata/v4': createCapProxy('/__sap_odata/v4', capPort),
        '/__sap_cap_draft': createCapProxy('/__sap_cap_draft', capPort),
        '/__sap_cap_benchmark': createCapProxy('/__sap_cap_benchmark', capPort),
      }
    }
    else {
      if (!env.ODATA_BASE_URL || !env.ODATA_V4_PATH?.startsWith('/'))
        throw new Error('SAP_BACKEND=live requires ODATA_BASE_URL and an absolute ODATA_V4_PATH.')
      const odataTarget = new URL(env.ODATA_BASE_URL).origin
      viteConfig.server.proxy = {
        ...viteConfig.server.proxy,
        ...(env.ODATA_V2_PATH?.startsWith('/')
          ? { '/__sap_odata/v2': createODataProxy('/__sap_odata/v2', odataTarget, env.ODATA_V2_PATH.replace(/\/$/, ''), '/planning-v2', authorization, sapClient, sapLanguage) }
          : {}),
        '/__sap_odata/v4': createODataProxy('/__sap_odata/v4', odataTarget, env.ODATA_V4_PATH.replace(/\/$/, ''), '/planning', authorization, sapClient, sapLanguage),
      }
    }
    return viteConfig
  },
}

export default config
