import path from 'node:path'
import Vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [Vue()],
  resolve: {
    alias: [
      { find: '~/', replacement: `${path.resolve(import.meta.dirname, 'src')}/` },
      { find: /^@ui5-vue\/components$/, replacement: path.resolve(import.meta.dirname, 'packages/ui5-vue/src/index.ts') },
      { find: /^@ui5-vue\/components\/(.*)$/, replacement: path.resolve(import.meta.dirname, 'packages/ui5-vue/src/$1') },
    ],
    dedupe: ['vue'],
  },
  test: {
    include: ['test/**/*.test.ts'],
    environment: 'jsdom',
    alias: [{ find: /^\.\/ui5LazyComponents$/, replacement: path.resolve(import.meta.dirname, 'test/support/ui5LazyComponents.ts') }],
  },
})
