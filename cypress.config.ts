import process from 'node:process'
import { defineConfig } from 'cypress'
import vitePreprocessor from 'cypress-vite'

export default defineConfig({
  expose: {
    storybookUrl: process.env.STORYBOOK_URL || 'http://localhost:6006',
    appUrl: process.env.APP_URL || 'http://localhost:3333',
  },
  e2e: {
    baseUrl: process.env.STORYBOOK_URL || 'http://localhost:6006',
    chromeWebSecurity: false,
    specPattern: 'cypress/e2e/**/*.spec.*',
    supportFile: false,
    setupNodeEvents(on) {
      on('file:preprocessor', vitePreprocessor())
    },
  },
})
