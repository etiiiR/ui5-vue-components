/* eslint unused-imports/no-unused-vars: off -- Repository script config misclassifies runtime-used bindings. */
// Generates the package's TypeScript declarations from the sources: vue-tsc emits the declarations of
// `src/index.ts` and everything it exports into dist/types, and dist/index.d.ts re-exports them. Every runtime
// export is declared with the types of its source (props, emits, slots and `defineExpose` of each component).
import { execFile } from 'node:child_process'
import { readdir, readFile, rm, writeFile } from 'node:fs/promises'
import path from 'node:path'
import process from 'node:process'
import { promisify } from 'node:util'

const packageRoot = path.resolve(import.meta.dirname, '..')
const repositoryRoot = packageRoot
const typesDirectory = path.join(packageRoot, 'dist/types')
await rm(typesDirectory, { recursive: true, force: true })
await promisify(execFile)('pnpm', ['exec', 'vue-tsc', '-p', path.join(packageRoot, 'tsconfig.declarations.json')], {
  cwd: repositoryRoot,
  env: { ...process.env, NODE_OPTIONS: [process.env.NODE_OPTIONS, '--max-old-space-size=8192'].filter(Boolean).join(' ') },
  maxBuffer: 64 * 1024 * 1024,
  shell: process.platform === 'win32',
})
// Stylesheet imports of the components (`import '../styles/illustration.css'`) carry no types; the CSS ships in style.css.
for (const entry of await readdir(typesDirectory, { recursive: true, withFileTypes: true })) {
  if (!entry.isFile() || !entry.name.endsWith('.d.ts'))
    continue
  const file = path.join(entry.parentPath, entry.name)
  const source = await readFile(file, 'utf8')
  const stripped = source.replace(/^import ['"][^'"]+\.css['"];?\n/gm, '')
  if (stripped !== source)
    await writeFile(file, stripped)
}
await writeFile(path.join(packageRoot, 'dist/index.d.ts'), `export * from './types/packages/ui5-vue/src/index'\n`)
