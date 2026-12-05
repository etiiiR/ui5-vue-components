import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const cldrDirectory = process.env.UI5_CLDR_DIR ?? path.join(repositoryRoot, 'references/openui5/src/sap.ui.core/src/sap/ui/core/cldr')
const outputFile = path.join(repositoryRoot, 'packages/ui5-vue/src/ui5TimeFormatLocaleData.ts')
const timeLocales = {}

for (const fileName of fs.readdirSync(cldrDirectory).filter(name => name.endsWith('.json')).sort()) {
  const locale = path.basename(fileName, '.json')
  const cldr = JSON.parse(fs.readFileSync(path.join(cldrDirectory, fileName), 'utf8'))
  timeLocales[locale] = {
    timeFormats: cldr['ca-gregorian']?.timeFormats,
    dayPeriods: cldr['ca-gregorian']?.dayPeriods?.format?.abbreviated,
  }
}

const header = `/* Modified from pinned OpenUI5 1.153.0 Unicode CLDR bundles. See UNICODE-LICENSE.txt. */\n`
fs.writeFileSync(outputFile, `${header}export const ui5TimeFormatLocaleData = ${JSON.stringify(timeLocales)} as const\n`)
console.log(`Generated time-format locale data for ${Object.keys(timeLocales).length} CLDR locales.`)
