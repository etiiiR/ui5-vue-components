// Versioned OpenUI5 distribution and the locale identifiers used by its Java properties resources.
export const openUi5Version = '1.153.0'
export const openUi5MessageLocales = 'ar bg ca cnr cs cy da de el en en_GB es es_MX et fi fr fr_CA hi hr hu id it iw ja kk ko lt lv mk ms nl no pl pt pt_PT ro ru sh sk sl sr sv th tr uk vi zh_CN zh_TW'.split(' ')

const pendingBundles = new Map()

function decode(value) {
  const escapes = { t: '\t', n: '\n', r: '\r', f: '\f' }
  return value.replace(/\\(?:u([a-f\d]{4})|(.))/gi, (_sequence, hex, character) =>
    hex ? String.fromCharCode(Number.parseInt(hex, 16)) : escapes[character] ?? character)
}

export function openUi5Bundle(library, locale) {
  const id = `${library}/messagebundle_${locale}.properties`
  if (!pendingBundles.has(id)) {
    pendingBundles.set(id, (async () => {
      const response = await fetch(`https://sdk.openui5.org/${openUi5Version}/resources/${id}`)
      if (response.status === 404 && locale !== 'en')
        return {}
      if (!response.ok)
        throw new Error(`OpenUI5 returned ${response.status} for ${id}`)
      const input = await response.text()
      if (input.trimStart().startsWith('<'))
        throw new Error(`Expected an OpenUI5 properties resource at ${id}`)
      return Object.fromEntries(input.split(/\r?\n/).flatMap((line) => {
        if (!line || /^[\s#!]/.test(line))
          return []
        const separator = line.indexOf('=')
        return separator < 0 ? [] : [[line.slice(0, separator).trimEnd(), decode(line.slice(separator + 1))]]
      }))
    })())
  }
  return pendingBundles.get(id)
}
