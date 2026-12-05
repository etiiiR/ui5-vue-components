/* eslint unused-imports/no-unused-vars: off */
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import process from 'node:process'

const root = resolve(import.meta.dirname, '..')
const artifact = resolve(process.argv[2] ?? join(root, 'storybook-static', 'index.json'))
const scratch = mkdtempSync(join(tmpdir(), 'ui5-storybook-index-'))

function readStories(file) {
  const { entries } = JSON.parse(readFileSync(file, 'utf8'))
  return new Map(Object.values(entries).filter(entry => entry.type === 'story').map(entry => [entry.id, entry.title]))
}

try {
  const source = join(scratch, 'index.json')
  execFileSync(process.execPath, [join(root, 'scripts', 'run-storybook.mjs'), 'index', '--disable-telemetry', '--logfile', join(scratch, 'storybook.log'), '--output-file', source], {
    cwd: root,
    env: { ...process.env, SB_SCOPE: '' },
    stdio: 'inherit',
  })
  const expected = readStories(source)
  const actual = readStories(artifact)
  const removed = [...expected].filter(([id, title]) => actual.get(id) !== title).map(([id]) => id)
  const extra = [...actual.keys()].filter(id => !expected.has(id))
  const representative = [
    'sap-ui-integration-integration-card--inline-manifest',
    'sap-ui-unified-calendartimeinterval--navigation-bounds',
    'samples-simpleform-migration--supplier-address',
    'samples-odata-v4-concurrency--recover-from-stale-e-tag',
  ]
  const absent = representative.filter(id => !actual.has(id))
  if (removed.length || extra.length || absent.length) {
    throw new Error([
      `Storybook output has ${actual.size}/${expected.size} stories.`,
      `Missing or moved (${removed.length}): ${removed.slice(0, 10).join(', ')}`,
      `Unexpected (${extra.length}): ${extra.slice(0, 10).join(', ')}`,
      `Absent representative stories: ${absent.join(', ')}`,
    ].join('\n'))
  }
  process.stdout.write(`Verified ${actual.size} built stories across ${new Set(actual.values()).size} sections against the full source index.\n`)
}
finally {
  rmSync(scratch, { recursive: true, force: true })
}
