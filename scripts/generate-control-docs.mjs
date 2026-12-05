// Regenerates docs/controls from the pinned SAPUI5 metadata and the compiled Vue components.
// The generator lives in test/docs/control-docs.test.ts so it can compile the SFCs; without
// GENERATE_CONTROL_DOCS the same test fails when the committed docs are stale.
/* eslint unused-imports/no-unused-vars: off -- Repository script config misclassifies runtime-used bindings. */
import { spawnSync } from 'node:child_process'
import process from 'node:process'

const result = spawnSync('npx', ['vitest', 'run', 'test/docs/control-docs.test.ts'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
  env: { ...process.env, GENERATE_CONTROL_DOCS: '1' },
})
process.exit(result.status ?? 1)
