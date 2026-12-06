import { addons } from 'storybook/manager-api'
import { create } from 'storybook/theming/create'
import logo from '../src/assets/logo.svg'

// Replaces the Storybook logo in the sidebar with the project logo.
addons.setConfig({
  sidebar: { showRoots: false },
  theme: create({
    base: 'light',
    brandTitle: 'Vui5 — Vue meets UI5',
    brandImage: logo,
    brandTarget: '_self',
  }),
})
