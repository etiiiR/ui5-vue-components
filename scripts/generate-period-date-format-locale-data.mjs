// The CLDR "yM" skeleton pattern per locale (LocaleData#getCustomDateTimePattern("yM")) of the sap.ui.comp
// PeriodDateFormat (fiscal and calendar period values such as "001/2024"). UI5_CLDR_DIR: the OpenUI5 1.153.0
// sap/ui/core/cldr JSON files.
import fs from 'node:fs'
import path from 'node:path'
import process from 'node:process'
import { fileURLToPath } from 'node:url'

const repositoryRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const cldrDirectory = process.env.UI5_CLDR_DIR ?? path.join(repositoryRoot, 'references/openui5/src/sap.ui.core/src/sap/ui/core/cldr')
const outputFile = path.join(repositoryRoot, 'packages/ui5-vue/src/ui5PeriodDateFormatLocaleData.ts')
const patterns = {}
for (const fileName of fs.readdirSync(cldrDirectory).filter(name => name.endsWith('.json')).sort()) {
  const cldr = JSON.parse(fs.readFileSync(path.join(cldrDirectory, fileName), 'utf8'))
  const pattern = cldr['ca-gregorian']?.dateTimeFormats?.availableFormats?.yM
  if (typeof pattern === 'string')
    patterns[path.basename(fileName, '.json')] = pattern
}
const header = `/* Modified from OpenUI5 1.153.0 Unicode CLDR bundles (scripts/generate-period-date-format-locale-data.mjs). See UNICODE-LICENSE.txt. */\n`
fs.writeFileSync(outputFile, `${header}export const ui5PeriodDateFormatLocaleData: Readonly<Record<string, string>> = ${JSON.stringify(patterns)}\n`)
console.log(`Generated the period date patterns of ${Object.keys(patterns).length} CLDR locales.`)
