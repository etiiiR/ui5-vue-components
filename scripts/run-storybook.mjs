/**
 * Starts the Storybook CLI with a larger Node heap. The library has several hundred large components and
 * Storybook's dev server and build run out of Node's default heap (about 4 GB) with
 * "FATAL ERROR: Ineffective mark-compacts near heap limit".
 *
 * Usage: node scripts/run-storybook.mjs dev -p 6006   |   node scripts/run-storybook.mjs build
 * Override the size (MB) with STORYBOOK_MAX_OLD_SPACE_SIZE; a --max-old-space-size already set in
 * NODE_OPTIONS wins.
 */
/* eslint unused-imports/no-unused-vars: off */
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import process from 'node:process'

const require = createRequire(import.meta.url)
const cli = join(dirname(require.resolve('storybook/package.json')), 'dist', 'bin', 'dispatcher.js')

const options = process.env.NODE_OPTIONS ?? ''
const heap = options.includes('--max-old-space-size')
  ? options
  : `${options} --max-old-space-size=${process.env.STORYBOOK_MAX_OLD_SPACE_SIZE ?? '8192'}`.trim()

const child = spawn(process.execPath, [cli, ...process.argv.slice(2)], {
  stdio: 'inherit',
  env: { ...process.env, NODE_OPTIONS: heap },
})

for (const signal of ['SIGINT', 'SIGTERM'])
  process.on(signal, () => child.kill(signal))
child.on('exit', (code, signal) => process.exit(code ?? (signal ? 1 : 0)))
