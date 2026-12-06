import path from 'node:path'
import Vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'
import { ui5LazyLocalesPlugin, ui5LocaleChunkGroup } from './src/utils/ui5LazyLocalesPlugin.ts'

// App-facing subpath entry points. They share the same modules as the root entry.
const subpaths = [
  'Ui5MacroSelectDialog.vue',
  'odataTableColumns',
  'ui5Column',
  'ui5ColumnResponsive',
  'ui5CssSize',
  'ui5DocumentEnvironment',
  'ui5FioriFloorplans',
  'ui5FlexibleColumnLayout',
  'ui5GridTableMessages',
  'ui5IconRegistry',
  'ui5Input',
  'ui5LazyComponents',
  'ui5ListBase',
  'ui5MdcGeomap',
  'ui5MessageView',
  'ui5NavigationPopover',
  'ui5ODataTableVariants',
  'ui5ODataV4Hierarchy',
  'ui5ObjectStatusLocale',
  'ui5ResponsiveTable',
  'ui5Table',
  'ui5TreeTable',
  'ui5UploadSetwithTable',
  'useODataTableSettings',
  'useUi5LazyComponent',
]
const source = path.resolve(import.meta.dirname, 'packages/ui5-vue/src')
const entries = {
  index: path.join(source, 'library-entry.ts'),
  ...Object.fromEntries(subpaths.map(name => [
    `entries/${name}`,
    path.join(source, name.endsWith('.vue') ? name : `${name}.ts`),
  ])),
}

export default defineConfig({
  publicDir: false,
  // UI5 texts and CLDR data ship as one chunk per language next to index.js (English stays in index.js).
  plugins: [Vue(), ui5LazyLocalesPlugin()],
  build: {
    lib: {
      entry: entries,
      formats: ['es'],
      fileName: (_format, name) => `${name}.js`,
      cssFileName: 'style',
    },
    rollupOptions: {
      // @ui5-vue/core and @ui5-vue/odata are dependencies of the package, not bundled copies: the application and
      // the components share one language state, one model registry and one OData model.
      external: [/^vue(?:-router)?$/, /^@ui5-vue\/(?:core|odata)(?:\/|$)/, /^ace-builds(?:\/[^?]+)?$/, /^@tiptap\//],
      output: {
        globals: { vue: 'Vue' },
        comments: { legal: true },
        assetFileNames: asset => asset.name === 'style.css' ? 'style.css' : 'assets/[name]-[hash][extname]',
        codeSplitting: { groups: [ui5LocaleChunkGroup] },
      },
    },
    outDir: path.resolve(import.meta.dirname, 'dist'),
    emptyOutDir: true,
    cssCodeSplit: false,
    cssMinify: false,
  },
})
