import type { Preview } from '@storybook/vue3-vite'
import type { Ui5ThemeChoice } from '../packages/ui5-vue/src/ui5Theme'
import { createElement, lazy, Suspense } from 'react'
import { FORCE_REMOUNT } from 'storybook/internal/core-events'
import { addons } from 'storybook/preview-api'
import { h } from 'vue'
import { applyUi5DocumentEnvironment } from '../packages/ui5-vue/src/ui5DocumentEnvironment'
import { applyUi5Theme, isUi5ThemeName, watchSystemUi5Theme } from '../packages/ui5-vue/src/ui5Theme'
import '../packages/ui5-vue/src/style.css'
import './calendar-test-utilities.css'
import './modern-horizon-docs.css'
import 'uno.css'

// One system-theme listener for the whole preview session (used while the toolbar theme is "auto").
let stopWatchingSystemTheme: (() => void) | undefined
let appliedTheme: Ui5ThemeChoice | undefined
// Many components read the document language when they render, so they cannot react to a later change.
// Switching the language therefore remounts the story (see the decorator).
let appliedLanguage: string | undefined
// The published static Storybook has no CAP service behind it (set STORYBOOK_STATIC_SITE=true when building it).
const staticSite = import.meta.env.STORYBOOK_STATIC_SITE === 'true'
const densityClasses = { compact: 'sapUiSizeCompact', condensed: 'sapUiSizeCondensed', cozy: 'sapUiSizeCozy' }
const DocumentationPage = lazy(() => import('./DocumentationPage.mdx'))

function renderDocumentation() {
  return createElement(Suspense, { fallback: null }, createElement(DocumentationPage))
}

function syncTheme(value: unknown) {
  const theme = value === 'auto' || isUi5ThemeName(value) ? value : 'sap_horizon'
  if (theme === appliedTheme)
    return
  appliedTheme = theme
  stopWatchingSystemTheme?.()
  void applyUi5Theme(theme)
  stopWatchingSystemTheme = theme === 'auto' ? watchSystemUi5Theme(next => void applyUi5Theme(next)) : undefined
}

const backendNotice = {
  name: 'SapBackendNotice',
  setup: () => () => h('div', { class: 'sapMMsgStrip sapMMsgStripInformation', role: 'note', style: 'margin: 1rem; padding: 0.75rem 1rem; display: block' }, [
    h('strong', 'This example needs the SAP CAP demo service.'),
    ' The online Storybook is static, so it has no OData backend. Clone the repository and run ',
    h('code', 'pnpm install && pnpm cap:install && pnpm storybook'),
    ' to try it locally.',
  ]),
}

const preview: Preview = {
  tags: ['autodocs'],
  initialGlobals: { ui5Language: 'en', ui5Theme: 'sap_horizon', ui5Density: 'cozy' },
  parameters: {
    layout: 'fullscreen',
    controls: { expanded: true },
    options: {
      storySort: {
        method: 'alphabetical',
        order: ['*', 'Vui5', 'Samples', 'Themes'],
        locales: 'en',
      },
    },
    docs: {
      page: renderDocumentation,
      codePanel: true,
      source: { language: 'html' },
    },
  },
  globalTypes: {
    ui5Language: {
      name: 'Language',
      description: 'Language of the component texts (sets the lang attribute of the document)',
      toolbar: {
        icon: 'globe',
        dynamicTitle: true,
        items: [
          { value: 'en', title: 'English' },
          { value: 'de', title: 'Deutsch' },
          { value: 'fr', title: 'Français' },
          { value: 'it', title: 'Italiano' },
        ],
      },
    },
    ui5Theme: {
      name: 'Theme',
      description: 'Component theme',
      toolbar: {
        icon: 'paintbrush',
        dynamicTitle: true,
        items: [
          { value: 'sap_horizon', title: 'Horizon Light' },
          { value: 'sap_horizon_dark', title: 'Horizon Dark' },
          { value: 'sap_modern_horizon_light', title: 'Modern Horizon Light' },
          { value: 'sap_modern_horizon', title: 'Modern Horizon Dark' },
          { value: 'sap_horizon_hcb', title: 'Horizon High Contrast Dark' },
          { value: 'sap_horizon_hcw', title: 'Horizon High Contrast Light' },
          { value: 'auto', title: 'Follow system' },
        ],
      },
    },
    ui5Density: {
      name: 'Density',
      description: 'SAPUI5 content density',
      toolbar: {
        icon: 'circlehollow',
        dynamicTitle: true,
        items: [
          { value: 'auto', title: 'Automatic' },
          { value: 'cozy', title: 'Cozy' },
          { value: 'compact', title: 'Compact' },
          { value: 'condensed', title: 'Condensed' },
        ],
      },
    },
  },
  decorators: [
    (story, context) => staticSite && context.parameters.sapBackend === 'cap' ? backendNotice : story(),
    (story, context) => {
      if (typeof document !== 'undefined') {
        const { documentElement, body } = document
        const density = context.globals.ui5Density ?? 'cozy'
        applyUi5DocumentEnvironment()
        // The components read the lang attribute of <html> and switch their texts when it changes.
        const language = context.globals.ui5Language ?? 'en'
        if (documentElement.lang !== language)
          documentElement.lang = language
        if (appliedLanguage !== undefined && appliedLanguage !== language) {
          appliedLanguage = language
          // After this render: the remount runs this decorator again with the language already applied.
          setTimeout(() => addons.getChannel().emit(FORCE_REMOUNT, { storyId: context.id }), 0)
        }
        appliedLanguage = language
        syncTheme(context.globals.ui5Theme)
        documentElement.classList.add('sapUI5Scope')
        for (const [name, className] of Object.entries(densityClasses)) {
          documentElement.classList.toggle(className, density === name)
          body.classList.toggle(className, density === name)
        }
        body.classList.add('sapUiBody')
      }

      return story()
    },
  ],
}

export default preview
