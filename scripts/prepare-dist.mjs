import { Buffer } from 'node:buffer'
import { createHash } from 'node:crypto'
import { copyFile, mkdir, readdir, readFile, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const packageRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const distDirectory = path.join(packageRoot, 'dist')
const fontsDirectory = path.join(distDirectory, 'fonts')
await mkdir(fontsDirectory, { recursive: true })

await import('./build-declarations.mjs')

const sourceFonts = path.join(packageRoot, 'assets/openui5-horizon/fonts')
for (const name of await readdir(sourceFonts))
  await copyFile(path.join(sourceFonts, name), path.join(fontsDirectory, name))

const cssFile = path.join(distDirectory, 'style.css')
const css = await readFile(cssFile, 'utf8')
const fontByHash = new Map()
for (const filename of await readdir(fontsDirectory)) {
  const font = await readFile(path.join(fontsDirectory, filename))
  fontByHash.set(createHash('sha256').update(font).digest('base64'), filename)
}

const portableCss = css
  .replace(/url\((['"]?)data:font\/[^;,]+;base64,([^'")]+)\1\)/g, (_match, quote, base64) => {
    const filename = fontByHash.get(createHash('sha256').update(Buffer.from(base64, 'base64')).digest('base64'))
    if (!filename)
      throw new Error('Font data in the component CSS does not match a font shipped with the package')
    return `url(${quote}./fonts/${filename}${quote})`
  })
  .replace(/url\((['"]?)([^'")]*)\/([^/'")]+\.(?:woff2?|ttf))\1\)/g, (_match, quote, _directory, filename) => {
    return `url(${quote}./fonts/${filename}${quote})`
  })
const availableFonts = new Set(await readdir(fontsDirectory))
const fontFaces = portableCss.match(/@font-face\s*\{[^}]*\}/g) ?? []
for (const fontFace of fontFaces) {
  for (const [, , fontUrl] of fontFace.matchAll(/url\((['"]?)([^)'"]+)\1\)/g)) {
    if (fontUrl.startsWith('data:'))
      continue
    const filename = path.basename(fontUrl)
    if (!fontUrl.startsWith('./fonts/') || !availableFonts.has(filename))
      throw new Error(`Font face references a font that is not shipped with the component package: ${fontUrl}`)
  }
}

await writeFile(cssFile, portableCss)

// Lists the public component names, for example for component auto-import resolvers.
const indexSource = await readFile(path.join(packageRoot, 'packages/ui5-vue/src/index.ts'), 'utf8')
const componentNames = [...indexSource.matchAll(/export \{ default as (\w+) \} from ['"][^'"]+\.vue['"]/g)]
  .map(([, name]) => name)
  .sort()
await writeFile(path.join(distDirectory, 'component-names.json'), `${JSON.stringify(componentNames)}\n`)
