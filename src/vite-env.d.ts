interface ImportMetaEnv {
  readonly VITE_SPA?: string
  /** The route a build opens instead of `/`. */
  readonly VITE_APP_START_ROUTE?: string
  /** 'true' in the published Storybook, which has no CAP demo service. */
  readonly STORYBOOK_STATIC_SITE?: string
}

declare module 'ace-builds/esm-resolver.js'
declare module 'ace-builds/src-noconflict/ext-language_tools.js'
declare module 'ace-builds/src-noconflict/ext-beautify.js'
